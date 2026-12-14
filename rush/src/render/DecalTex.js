// DECALS: the sheet of flat detail that a prop's builder lays on its faces with `s.decal(…)` (world/Geo.js) instead of
// modelling it: louvres, grilles, rivet rows, hatches, window frames, stripes, lettering. Each is two triangles in the prop's
// own geometry, drawn in the same draw call with the same material; the shader lines that draw them are in
// render/SurfaceTex.js (`applySurface`, `applyWindows`). This file makes the sheet, by arithmetic, when the first prop that
// has a decal is put in the world (a circuit with none pays nothing).
//
// One layer a cell, 256 x 256, four numbers a texel:
//   R  tone (0.5: the decal's colour `col` exactly; 0: black; 1: twice as light)    G  roughness (absolute)
//   B  height (the light is bent by its slope, as the surface grain does)           A  coverage (under 0.5: cut out)
// Each cell's relief depth (a part of the cell's width) and how metal its shiny parts are: D_DEPTH, D_METAL below.
// Every cell is drawn in neutral greys so that `col` tints it; where a cell lies on a painted face, give it that face's
// colour and its flat parts are the face (0.5 is "as painted").
import {
  DataArrayTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshDepthMaterial,
  RGBADepthPacking,
  RGBAFormat,
  RepeatWrapping,
  UnsignedByteType,
} from 'three';
import { DECAL_NAMES, DECAL_COUNT } from '../world/Surface.js';

const N = 256,
  E = 1 / N; // (one texel: the width of every edge, so edges are smooth and not stair-stepped)

// ── small tools ──
const hash = (x, y, s) => {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
const sm = (t) => t * t * (3 - 2 * t);
const vn = (u, v, fx, fy, s) => {
  const x = u * fx,
    y = v * fy,
    x0 = Math.floor(x),
    y0 = Math.floor(y),
    tx = sm(x - x0),
    ty = sm(y - y0),
    X0 = ((x0 % fx) + fx) % fx,
    X1 = (X0 + 1) % fx,
    Y0 = ((y0 % fy) + fy) % fy,
    Y1 = (Y0 + 1) % fy,
    a = hash(X0, Y0, s),
    b = hash(X1, Y0, s),
    c = hash(X0, Y1, s),
    d = hash(X1, Y1, s);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
};
const fbm = (u, v, f, oct, s) => {
  let t = 0,
    a = 0.5,
    n = 0;
  for (let i = 0; i < oct; i++) {
    t += vn(u, v, f << i, f << i, s + i * 17) * a;
    n += a;
    a *= 0.5;
  }
  return t / n;
};
const fr = (x) => x - Math.floor(x),
  cl = (x) => (x < 0 ? 0 : x > 1 ? 1 : x),
  ss = (a, b, x) => sm(cl((x - a) / (b - a))),
  /** inside a shape whose signed distance is d (negative inside): 1 inside, 0 outside, one texel of edge */
  inn = (d, w = E) => cl(0.5 - d / w),
  /** signed distance to a box (centre cx, cy; half sizes hw, hh) */
  box = (x, y, cx, cy, hw, hh) => {
    const dx = Math.abs(x - cx) - hw,
      dy = Math.abs(y - cy) - hh;
    return dx > 0 || dy > 0 ? Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) : Math.max(dx, dy);
  },
  rbox = (x, y, cx, cy, hw, hh, r) => box(x, y, cx, cy, hw - r, hh - r) - r,
  circ = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) - r,
  /** distance to a segment */
  seg = (x, y, ax, ay, bx, by) => {
    const px = x - ax,
      py = y - ay,
      dx = bx - ax,
      dy = by - ay,
      h = cl((px * dx + py * dy) / (dx * dx + dy * dy || 1));
    return Math.hypot(px - dx * h, py - dy * h);
  },
  /** a dome: height 0..1 over a disc of radius r at distance d from its centre */
  dome = (d, r) => (d >= r ? 0 : Math.sqrt(1 - (d / r) * (d / r))),
  /** the distance to the nearest line of n lines a tile (0 .. 0.5/n) */
  near = (x, n) => {
    const f = fr(x * n);
    return Math.min(f, 1 - f) / n;
  },
  /** a fine grain of wear: the paint of a thing that has been used (0.5 on average, about ±0.5) */
  wear = (u, v, s) => (vn(u, v, 16, 16, s) + vn(u, v, 48, 48, s + 1) * 0.5) / 1.5 - 0.5;

/**
 * A BOLT OR RIVET HEAD at distance d of radius r, on a face of height h0: [height, tone]. A dome with a dark ring round its
 * foot (where it meets the plate, the light does not reach) and a washer just wider; relief lights its top edge.
 */
const head = (d, r, h0, t0) => {
  const dm = dome(d, r),
    ring = d > r * 0.9 && d < r * 1.35 ? 1 - Math.abs(d - r * 1.1) / (r * 0.25) : 0;
  return [h0 + dm * 0.4, t0 + dm * 0.1 - cl(ring) * 0.25, dm > 0 || ring > 0];
};

// ── the stencil alphabet: INVENTED figures (these worlds are not Earth; the owner asked for "alien lettering .. numbering,
//    company names, important mechanical info .. more circles in the lettering, and some curved lines"). Round 15 drew them
//    cleaner (the old ones were "somewhat crude"): every figure is a few strokes of ONE even weight, laid round centre lines in a
//    box 0.6 wide and 1 high (y up): a spine, a ring or an arc that closes where it should, a bar, a dot. Two families: NUMERALS
//    (one body, perhaps a spine: they read as a number) and NAME figures (two or three parts: they read as a word) ──
const Lx = 0.08,
  Rx = 0.52,
  Bt = 0.08,
  Tp = 0.92;
/** distance to a circular arc, centre cx, cy, radius r, from angle a0 anticlockwise to a1 (degrees) */
const arc = (x, y, cx, cy, r, a0, a1) => {
  let a = (Math.atan2(y - cy, x - cx) * 180) / Math.PI;
  while (a < a0) a += 360;
  while (a >= a0 + 360) a -= 360;
  if (a <= a1) return Math.abs(Math.hypot(x - cx, y - cy) - r);
  const r0 = (a0 * Math.PI) / 180,
    r1 = (a1 * Math.PI) / 180;
  return Math.min(Math.hypot(x - cx - r * Math.cos(r0), y - cy - r * Math.sin(r0)), Math.hypot(x - cx - r * Math.cos(r1), y - cy - r * Math.sin(r1)));
};
const S_ = (ax, ay, bx, by) => ['l', ax, ay, bx, by],
  A_ = (cx, cy, r, a0, a1) => ['a', cx, cy, r, a0, a1],
  D_ = (x, y) => ['l', x, y, x, y]; // (a dot: a stroke of no length, as round as the stroke is wide)
// the parts figures are made of
const SPINES = [[], [S_(Lx, Bt, Lx, Tp)], [S_(0.3, Bt, 0.3, Tp)], [S_(Rx, Bt, Rx, Tp)], [S_(Lx, Bt, Lx, 0.5)], [S_(Rx, 0.5, Rx, Tp)]];
const BODIES = [
  [A_(0.3, 0.7, 0.2, 0, 360)], // ring high
  [A_(0.3, 0.3, 0.2, 0, 360)], // ring low
  [S_(Lx, 0.3, Lx, 0.7), S_(Rx, 0.3, Rx, 0.7), A_(0.3, 0.7, 0.22, 0, 180), A_(0.3, 0.3, 0.22, 180, 360)], // a tall ring
  [A_(0.3, 0.5, 0.22, 0, 360)], // ring in the middle
  [A_(0.3, 0.3, 0.22, 0, 180)], // arch low (open below)
  [A_(0.3, 0.7, 0.22, 180, 360)], // cup high (open above)
  [A_(0.3, 0.5, 0.22, 90, 270)], // arc opening right
  [A_(0.3, 0.5, 0.22, -90, 90)], // arc opening left
  [A_(0.3, 0.71, 0.21, -90, 180), A_(0.3, 0.29, 0.21, 0, 270)], // two arcs, a wave
  [A_(0.3, 0.3, 0.22, 0, 360), S_(0.3, 0.52, 0.3, Tp)], // ring on a stem
];
const EXTRAS = [
  [],
  [S_(Lx, Tp, Rx, Tp)], // bar on top
  [S_(Lx, Bt, Rx, Bt)], // bar at the foot
  [S_(Lx, 0.5, Rx, 0.5)], // bar across the middle
  [S_(Lx, Bt, Rx, Tp)], // a diagonal
  [D_(0.3, Tp)], // dot over
  [D_(Rx, Bt)], // dot at the foot
  [D_(0.3, 0.5)], // dot in the middle (in a ring: an eye)
];
/** the strokes of figure `ch`: numerals 0-11 (a body and perhaps a spine), name figures 12+ (two or three parts) */
const FIG = (ch) => {
  const k = (i) => hash(ch, i, 705);
  if (ch < 12) {
    // (a body that fills the height stands alone; a smaller one is given a spine, so every numeral is as tall as the line)
    const b = ch % BODIES.length;
    return [...BODIES[b], ...(b === 2 || b === 8 || b === 9 ? [] : SPINES[1 + ((ch * 7 + 3) % 3)])];
  }
  return [...SPINES[Math.floor(k(2) * SPINES.length)], ...BODIES[Math.floor(k(3) * BODIES.length)], ...EXTRAS[1 + Math.floor(k(4) * (EXTRAS.length - 1))]];
};
const FIGS = Array.from({ length: 36 }, (_, i) => FIG(i));
/** the distance from x, y (glyph box: 0..0.6 across, 0..1 up) to the centre lines of figure `ch` */
function glyphD(ch, x, y) {
  let d = 9;
  for (const k of FIGS[ch]) d = Math.min(d, k[0] === 'l' ? seg(x, y, k[1], k[2], k[3], k[4]) : arc(x, y, k[1], k[2], k[3], k[4], k[5]));
  return d;
}
/**
 * A line of `count` figures in the box x0..x1, y0..y1 (cell units): coverage, worn. `letters`: how many of the first figures
 * are name figures (the rest numerals). `ax`: how many times longer a unit of u is than a unit of v on the quad (stencil4 is laid
 * on a 4:1 quad: 4), so the figures are not stretched and every stroke is the same weight across and up.
 */
function line(u, v, x0, x1, y0, y1, count, seed, stroke, letters = 0, ax = 1) {
  if (u < x0 || u > x1 || v < y0 || v > y1) return 0;
  const pitch = ((x1 - x0) / count) * ax, // (real width of one figure's place, in units of v)
    hg = Math.min(y1 - y0, (pitch * 0.82) / 0.6), // (the figure's height: as tall as the line, or as its place allows)
    i = Math.floor((u - x0) / ((x1 - x0) / count)),
    px = (u - x0) * ax - i * pitch, // (across this figure's place, units of v)
    gx = (px - (pitch - 0.6 * hg) / 2) / hg,
    gy = (v - (y0 + y1) / 2) / hg + 0.5;
  if (gx < -0.2 || gx > 0.8 || gy < -0.2 || gy > 1.2) return 0;
  const ch = i < letters ? 12 + Math.floor(hash(i, seed, 703) * 24) : Math.floor(hash(i, seed, 701) * 12);
  return inn((glyphD(ch, gx, gy) - stroke) * hg, E * 1.2);
}

// ── the cells: each gives [tone, rough, height, coverage] for a point (u across, v up, both 0..1) ──
const MAKE = {
  // LOUVRE: horizontal slats in a frame. Real size about 0.6 m square (a cabinet vent) to 1.5 m (a plant-room louvre).
  louvre: (u, v) => {
    const F = 0.075,
      dOut = -box(u, v, 0.5, 0.5, 0.5, 0.5), // (distance in from the cell's edge)
      dIn = -box(u, v, 0.5, 0.5, 0.5 - F, 0.5 - F), // (into the opening)
      open = inn(-dIn);
    // the frame: a raised, rounded border with a dark seam where it meets the face, and a seam at the opening
    const fh = 0.62 + 0.18 * ss(0, 0.03, dOut) - 0.1 * ss(0.03, 0, -dIn + 0.0),
      ft = 0.52 + 0.06 * ss(0.0, 0.02, dOut) - 0.3 * (1 - ss(0, 0.008, dOut)),
      edge = 1 - ss(0, 0.006, Math.abs(dIn));
    // the slats: eight to the opening, each a blade tilted down and out: its upper edge stands forward and catches the light,
    // its lower part is in the shade of the blade above, and between blades the dark of the duct shows
    const t = fr(((v - F) / (1 - 2 * F)) * 8),
      gap = 1 - ss(0.1, 0.16, t),
      sh = 1 - ss(0.0, 0.03, (1 - 2 * F) * 0.5 - Math.abs(v - 0.5)) * 0.0,
      top = 1 - ss(0, 0.04, 0.5 - F - (v - 0.5)), // (just under the frame's top: in its shade)
      blade = 0.24 + 0.62 * t,
      bt = 0.3 + 0.36 * t + (t > 0.88 ? 0.12 : 0) - top * 0.18,
      st = gap * 0.05 + (1 - gap) * bt * sh,
      shh = gap * 0.08 + (1 - gap) * blade;
    return [
      ft * (1 - open) + st * open - edge * 0.25 + wear(u, v, 3) * 0.06,
      0.55 - (1 - open) * 0.1 + gap * open * 0.3,
      fh * (1 - open) + shh * open * 0.8,
      1,
    ];
  },
  // GRILLE: a perforated plate in a frame (round holes in staggered rows). About 0.5 to 1.2 m square.
  grille: (u, v) => {
    const F = 0.06,
      dOut = -box(u, v, 0.5, 0.5, 0.5, 0.5),
      dIn = -box(u, v, 0.5, 0.5, 0.5 - F, 0.5 - F),
      open = inn(-dIn),
      R = 18, // (rows)
      row = Math.floor(v * R),
      x = fr(u * R + (row % 2) * 0.5) - 0.5,
      y = fr(v * R) - 0.5,
      dh = Math.hypot(x, y) / R,
      hole = inn(dh - 0.3 / R) * open,
      rim = (1 - ss(0.3 / R, 0.42 / R, dh)) * (1 - hole) * open;
    return [
      0.52 +
        0.08 * ss(0, 0.025, dOut) -
        0.28 * (1 - ss(0, 0.007, dOut)) -
        0.2 * (1 - ss(0, 0.006, Math.abs(dIn))) -
        hole * 0.46 -
        rim * 0.06 +
        wear(u, v, 5) * 0.05,
      0.5 + rim * 0.1,
      0.55 + 0.2 * (1 - open) * ss(0, 0.03, dOut) - hole * 0.45 + rim * 0.06,
      1,
    ];
  },
  // RIBS: pressed vertical ribbing (a container's side, a roller door laid upright, a hopper). Six ribs to a cell; tiles both
  // ways. About 0.6 to 1.2 m a cell.
  ribs: (u, v) => {
    const x = fr(u * 6),
      p = cl(1 - Math.abs(x - 0.5) / 0.32),
      prof = sm(p),
      flank = p > 0 && p < 1 ? (x < 0.5 ? 1 : -1) : 0;
    return [0.47 + prof * 0.06 + flank * 0.04 - (1 - ss(0, 0.08, p)) * 0.05 + wear(u, v, 7) * 0.06, 0.5, 0.3 + prof * 0.5, 1];
  },
  // RIVETS: a lap joint: the edge of the upper plate (a lit bevel with the dark line of its shadow under it) and a row of two
  // rivet heads a cell above it. Tiles along u; give rep [length / height, 1] so the heads stay round. Cut out everywhere
  // else, so it lies on any plate. About 0.1 to 0.2 m a cell (heads 15 to 30 mm).
  rivets: (u, v) => {
    const shadow = v > 0.36 && v < 0.4 ? 1 : 0,
      lap = v >= 0.4 && v < 0.46 ? 1 : 0,
      bev = (v - 0.4) / 0.06,
      dx = near(u - 0.25, 2),
      d = Math.hypot(dx, v - 0.62),
      [hh, ht, on] = head(d, 0.075, 0.6, 0.55),
      cov = Math.max(inn(Math.abs(v - 0.43) - 0.07), on ? inn(d - 0.1) : 0);
    return [
      on ? ht : shadow ? 0.18 + (v - 0.36) * 2 : lap ? 0.5 + bev * 0.14 : 0.5,
      on ? 0.32 : lap ? 0.38 : 0.6,
      on ? hh : shadow ? 0.45 : lap ? 0.5 + bev * 0.1 : 0.6,
      cov,
    ];
  },
  // BOLTRING: a round blind flange: a raised ring with eight hex bolts on washers, a boss in the middle, the dark seam where it
  // meets what it is bolted to. Cut out round. About 0.3 to 1 m across.
  boltring: (u, v) => {
    const x = u - 0.5,
      y = v - 0.5,
      r = Math.hypot(x, y),
      a = Math.atan2(y, x);
    if (r > 0.49) return [0.5, 0.6, 0.5, 0];
    const k = Math.round((a / (Math.PI * 2)) * 8),
      ba = (k / 8) * Math.PI * 2,
      bx = Math.cos(ba) * 0.39 - x,
      by = Math.sin(ba) * 0.39 - y,
      bd = Math.hypot(bx, by),
      // (a hexagon: the bolt head)
      hx = Math.max(Math.abs(bx) * 0.866 + Math.abs(by) * 0.5, Math.abs(by)),
      bolt = inn(hx - 0.034),
      washer = inn(bd - 0.048) * (1 - bolt),
      ring = r > 0.3 ? 1 : 0,
      edgeO = 1 - ss(0.47, 0.485, r),
      seam = ss(0.465, 0.48, r),
      groove = 1 - ss(0, 0.008, Math.abs(r - 0.3)),
      boss = dome(r, 0.1);
    return [
      0.5 +
        ring * 0.02 -
        seam * 0.32 -
        groove * 0.22 +
        bolt * 0.08 +
        washer * 0.04 -
        (1 - ss(0.03, 0.045, bd)) * (1 - bolt) * (1 - washer) * 0.2 +
        boss * 0.06 +
        wear(u, v, 9) * 0.05,
      0.42 - bolt * 0.12,
      0.5 + ring * 0.12 * edgeO + bolt * (0.3 + 0.05 * ss(0.034, 0, hx)) + washer * 0.18 - groove * 0.1 + boss * 0.2,
      inn(r - 0.485),
    ];
  },
  // HATCH: a door in its frame: the seam round it, two hinges on the left with their pins, a pressed panel, a handle on the right
  // with its two mounts and its shadow. About 0.8 x 1.8 m for a door (stretch the cell), 0.6 m square for an inspection hatch.
  hatch: (u, v) => {
    const dDoor = box(u, v, 0.5, 0.5, 0.4, 0.44),
      door = inn(dDoor),
      seam = 1 - ss(0.002, 0.009, Math.abs(dDoor)),
      dPan = box(u, v, 0.52, 0.5, 0.28, 0.34),
      bevel = 1 - ss(0, 0.012, Math.abs(dPan)),
      panel = inn(dPan),
      h1 = rbox(u, v, 0.1, 0.24, 0.04, 0.055, 0.008),
      h2 = rbox(u, v, 0.1, 0.76, 0.04, 0.055, 0.008),
      hinge = inn(Math.min(h1, h2)),
      pin = hinge * (1 - ss(0, 0.012, Math.abs(u - 0.1))),
      hd = rbox(u, v, 0.83, 0.5, 0.011, 0.085, 0.008),
      handle = inn(hd),
      mounts = inn(Math.min(circ(u, v, 0.83, 0.42, 0.02), circ(u, v, 0.83, 0.58, 0.02))),
      shadow = (1 - ss(0, 0.02, rbox(u - 0.012, v + 0.014, 0.83, 0.5, 0.011, 0.085, 0.008))) * (1 - handle);
    return [
      0.5 +
        door * 0.02 -
        seam * 0.36 -
        bevel * (u < 0.52 ? -0.06 : 0.08) +
        hinge * 0.06 +
        pin * 0.1 +
        handle * 0.1 -
        shadow * 0.18 +
        mounts * 0.04 +
        wear(u, v, 11) * 0.06,
      0.6 - handle * 0.25 - hinge * 0.15,
      0.5 + door * 0.05 - seam * 0.3 + panel * 0.04 + bevel * 0.04 + hinge * 0.25 + pin * 0.15 + handle * 0.35 + mounts * 0.2,
      1,
    ];
  },
  // PANEL: a plate with a pressed border and a fixing in each corner (a slotted screw head), its edge a dark seam. About 0.5 to 2 m.
  panel: (u, v) => {
    const dOut = -box(u, v, 0.5, 0.5, 0.5, 0.5),
      seam = 1 - ss(0.0, 0.008, dOut),
      ridge = Math.exp(-(((dOut - 0.07) / 0.012) ** 2)),
      cx = u < 0.5 ? 0.045 : 0.955,
      cy = v < 0.5 ? 0.045 : 0.955,
      sd = Math.hypot(u - cx, v - cy),
      [sh, st, on] = head(sd, 0.018, 0.55, 0.52),
      slot = on && sd < 0.018 && Math.abs(u - cx - (v - cy)) < 0.004 ? 1 : 0;
    return [
      (on ? st : 0.5 + ridge * (u + v > 1 ? -0.03 : 0.04)) - seam * 0.34 - slot * 0.25 + wear(u, v, 13) * 0.05,
      on ? 0.35 : 0.55,
      (on ? sh : 0.5 + ridge * 0.25) - seam * 0.25 - slot * 0.2,
      1,
    ];
  },
  // FAN: a round vent: a housing ring, seven swept blades round a hub behind a guard of rings and four spokes, the dark of the
  // duct between blades. Cut out round. About 0.4 to 1.2 m across.
  fan: (u, v) => {
    const x = u - 0.5,
      y = v - 0.5,
      r = Math.hypot(x, y),
      a = Math.atan2(y, x);
    if (r > 0.49) return [0.5, 0.6, 0.5, 0];
    const housing = ss(0.41, 0.42, r),
      lip = Math.exp(-(((r - 0.44) / 0.015) ** 2)),
      bt = fr((a / (Math.PI * 2)) * 7 + r * 0.9),
      blade = (bt < 0.58 ? 1 : 0) * (1 - housing) * ss(0.1, 0.11, r),
      bshade = blade * (0.3 + bt * 0.45),
      hub = inn(r - 0.1),
      guardR = (1 - ss(0.0045, 0.0085, near(r, 10))) * (r < 0.41 ? 1 : 0) * (r > 0.03 ? 1 : 0),
      spoke = (1 - ss(0.005, 0.009, Math.min(Math.abs(x), Math.abs(y)))) * (r < 0.41 ? 1 : 0),
      guard = Math.max(guardR, spoke);
    const t = (1 - housing) * (blade ? 0.22 + bt * 0.22 : 0.05) + housing * (0.48 + lip * 0.1) + hub * 0.4;
    return [
      guard ? 0.56 : cl(t) - (1 - ss(0.47, 0.485, r)) * 0 - ss(0.475, 0.488, r) * 0.3,
      guard ? 0.35 : 0.5,
      guard ? 0.85 : housing * (0.55 + lip * 0.25) + (1 - housing) * (blade ? 0.25 + bshade * 0.2 : 0.05) + hub * 0.4,
      inn(r - 0.485),
    ];
  },
  // WINDOW: a frame, a mullion and a transom, four panes of dark glass with the sky faint in them, the dark line of the putty
  // at every pane, the shade of the head over the top. Solid. About 1.2 x 1.4 m (stretch the cell for other shapes).
  window: (u, v) => {
    const g = glass(u, v),
      [pane, frameD, putty] = g;
    const sky = 0.1 + v * 0.07 + 0.05 * ss(0.15, 0.0, Math.abs(u - v * 0.6 - 0.15)) + 0.03 * ss(0.08, 0.0, Math.abs(u - v * 0.6 - 0.42)),
      head = (1 - ss(0, 0.06, 0.93 - v)) * pane;
    return [
      pane ? sky - head * 0.05 - putty * 0.05 : 0.56 + 0.05 * ss(0, 0.02, frameD) - 0.3 * (1 - ss(0, 0.006, frameD)) - putty * 0.3,
      pane ? 0.06 : 0.5,
      pane ? 0.35 : 0.62 + 0.15 * ss(0, 0.02, frameD) - putty * 0.2,
      1,
    ];
  },
  // WINDOWLIT: the same window's panes only, as light (for `g.decal`, laid over a `window` in the solid at the same place: the
  // frame and bars stay the solid's). Each pane a little brighter at the top.
  windowlit: (u, v) => {
    const [pane] = glass(u, v);
    return [0.42 + v * 0.12, 0.5, 0.5, pane];
  },
  // PLANKS: five boards to a cell running along u, each its own tone and grain, a dark gap between, nail heads at the ends.
  // Tiles both ways. About 0.75 m a cell (boards 15 cm).
  planks: (u, v) => {
    const b = Math.floor(v * 5),
      t = fr(v * 5),
      gap = 1 - ss(0.0, 0.06, Math.min(t, 1 - t)),
      tone = hash(b, 0, 141),
      off = hash(b, 1, 142),
      g1 = 0.5 + 0.5 * Math.sin((t * 4.5 + vn(fr(u + off), v, 4, 10, 143 + b) * 1.6 + off * 7) * 6.2832), // (grain: lines along the board, wavering round knots)
      g2 = vn(fr(u + off * 3), v, 12, 40, 144),
      nd = Math.min(Math.hypot(near(u, 1), (t - 0.3) / 5), Math.hypot(near(u, 1), (t - 0.7) / 5)),
      nail = inn(nd - 0.008),
      end = 1 - ss(0, 0.004, near(u + off * 0, 1));
    return [
      0.5 + (tone - 0.5) * 0.22 + (g1 - 0.5) * 0.12 + (g2 - 0.5) * 0.08 - gap * 0.4 - end * 0.25 - nail * 0.15,
      0.66 + (g1 - 0.5) * 0.2 - nail * 0.3,
      0.55 + (g1 - 0.5) * 0.05 - gap * 0.45 - end * 0.3 + nail * 0.1,
      1,
    ];
  },
  // HAZARD: diagonal stripes, two of the colour and two near black to a cell, worn at the edges. Tiles both ways. About 0.4 m
  // a cell (stripes 10 cm across). Give `col` the warning colour (yellow, red, white).
  hazard: (u, v) => {
    const s = fr((u + v) * 2),
      lit = inn(Math.abs(s - 0.25) - 0.25, E * 2.8),
      chip = ss(0.62, 0.72, fbm(u, v, 12, 3, 151));
    return [0.06 + lit * 0.44 - chip * lit * 0.12 + wear(u, v, 152) * 0.04, 0.55 + chip * 0.15, 0.5 - chip * 0.03, 1];
  },
  // CHEVRON: two arrowheads pointing along +u (light) on near black; tiles along u. About 0.6 m a cell. `col` the light colour.
  chevron: (u, v) => {
    const x = 1 - fr(u * 2),
      d = Math.abs(x - 0.25 - Math.abs(v - 0.5) * 0.9 + 0.2) - 0.11,
      lit = inn(d, E * 2.5) * inn(Math.abs(v - 0.5) - 0.44);
    return [0.06 + lit * 0.44 + wear(u, v, 161) * 0.04, 0.55, 0.5, 1];
  },
  // STENCIL1: three big figures (a hull number). Square; about 0.5 to 3 m. Cut out: `col` is the paint.
  stencil1: (u, v) => {
    const c = line(u, v, 0.04, 0.96, 0.2, 0.8, 3, 1, 0.075);
    return [0.5 + wear(u, v, 171) * 0.12, 0.6, 0.5, c > 0 ? c * stain(u, v, 172) : 0];
  },
  // STENCIL2: two lines of six small figures. Square; about 0.3 to 1 m.
  stencil2: (u, v) => {
    const c = Math.max(line(u, v, 0.04, 0.96, 0.56, 0.86, 6, 2, 0.08, 2), line(u, v, 0.04, 0.72, 0.14, 0.44, 4, 3, 0.08));
    return [0.5 + wear(u, v, 173) * 0.12, 0.6, 0.5, c > 0 ? c * stain(u, v, 174) : 0];
  },
  // STENCIL3: a label: a box outline, a line of four figures in it and a bar under them. Square; about 0.2 to 0.6 m.
  stencil3: (u, v) => {
    const frame = inn(Math.abs(box(u, v, 0.5, 0.5, 0.44, 0.38)) - 0.014),
      t = line(u, v, 0.12, 0.88, 0.42, 0.78, 4, 4, 0.08, 1),
      bar = inn(box(u, v, 0.4, 0.27, 0.28, 0.03));
    return [0.5 + wear(u, v, 175) * 0.1, 0.6, 0.5, frame + t + bar > 0 ? Math.max(frame, t, bar) * stain(u, v, 176) : 0];
  },
  // STENCIL4: one line of six figures filling the cell: made for a quad FOUR TIMES AS WIDE AS IT IS HIGH (w = 4 h). About
  // 0.6 x 0.15 m to 4 x 1 m.
  stencil4: (u, v) => {
    const c = line(u, v, 0.02, 0.98, 0.1, 0.9, 6, 5, 0.075, 2, 4);
    return [0.5 + wear(u, v, 177) * 0.12, 0.6, 0.5, c > 0 ? c * stain(u, v, 178) : 0];
  },
  // SEAM: a panel line across the middle (a groove with a lit lower lip) and a fastener every half cell above it. Tiles along
  // u; give rep [length / height, 1]. Cut out elsewhere. About 0.15 m a cell.
  seam: (u, v) => {
    const dv = v - 0.5,
      groove = 1 - ss(0.008, 0.016, Math.abs(dv)),
      lip = dv < 0 && dv > -0.03 ? 1 : 0,
      d = Math.hypot(near(u - 0.25, 2), v - 0.62),
      [hh, ht, on] = head(d, 0.045, 0.55, 0.52),
      cross = on && d < 0.04 && (Math.abs(near(u - 0.25, 2)) < 0.006 || Math.abs(v - 0.62) < 0.006) ? 1 : 0,
      cov = Math.max(inn(Math.abs(dv) - 0.035), on ? inn(d - 0.06) : 0);
    return [on ? ht - cross * 0.2 : 0.5 - groove * 0.36 + lip * 0.05, on ? 0.35 : 0.55, on ? hh - cross * 0.1 : 0.55 - groove * 0.35 + lip * 0.04, cov];
  },
  // LADDER: two rails and a rung (round bars, lit along the top). Tiles along v: give rep [1, rungs]. Cut out. About 0.5 m
  // wide and 0.3 m a rung.
  ladder: (u, v) => {
    const r1 = Math.abs(u - 0.1) / 0.05,
      r2 = Math.abs(u - 0.9) / 0.05,
      rail = Math.min(r1, r2),
      rung = Math.abs(v - 0.5) / 0.045,
      onR = rail < 1,
      onG = !onR && rung < 1 && u > 0.1 && u < 0.9;
    const prof = onR ? Math.sqrt(1 - rail * rail) : onG ? Math.sqrt(1 - rung * rung) : 0;
    return [
      0.4 + prof * 0.14 + (onG ? (v - 0.5) * 1.2 : 0) + wear(u, v, 181) * 0.05,
      0.4,
      0.3 + prof * 0.6,
      Math.max(inn((rail - 1) * 0.05), onR ? 1 : inn((rung - 1) * 0.045) * (u > 0.09 && u < 0.91 ? 1 : 0)),
    ];
  },
  // LATTICE: one bay of a truss: top and bottom chords, a post at each end (half at each edge, so bays join), two diagonals
  // crossing, a gusset plate at every joint. Tiles along u; give rep [bays, 1]. Cut out. For far versions above all: a
  // lattice mast or a gantry's side as two triangles. A bay about as wide as it is high.
  lattice: (u, v) => {
    const W = 0.04,
      chord = Math.min(Math.abs(v - 0.04), Math.abs(v - 0.96)) - W,
      post = near(u, 1) - W * 0.8,
      d1 = seg(u, v, 0, 0.04, 1, 0.96) - W * 0.6,
      d2 = seg(u, v, 0, 0.96, 1, 0.04) - W * 0.6,
      gus = Math.min(circ(u, v, 0.5, 0.5, 0.06), circ(near(u, 1), Math.min(v, 1 - v), 0, 0, 0.1)),
      dd = Math.min(chord, post, d1, d2, gus),
      // (angle iron: one flange lit, one in shade)
      flange = (chord < 0 && v > 0.5 ? v < 0.96 : v < 0.04) || (post < 0 && fr(u) < 0.5) ? 1 : 0;
    return [0.44 + flange * 0.12 + wear(u, v, 191) * 0.06, 0.5, 0.5 + (gus < 0 ? 0.1 : 0.2) + flange * 0.1, inn(dd)];
  },
  // GRASSTUFT (asked for by the Rapids): a clump of nine blades from one root, seen from the side, darker at the root, two
  // blades straw-pale. Cut out. About 1.0 m wide x 0.9 m tall; `col` the green (the straw is the same hue, paler).
  grasstuft: (u, v) => {
    let best = 9,
      bt = 0,
      straw = 0;
    for (let i = 0; i < 9; i++) {
      const a = (hash(i, 1, 201) - 0.5) * 1.6,
        h = 0.6 + hash(i, 2, 202) * 0.35,
        bend = (hash(i, 3, 203) - 0.5) * 0.5 + a * 0.25,
        t = cl((v - 0.02) / h);
      if (v > 0.02 + h + 0.02) continue;
      const cx = 0.5 + a * 0.18 * t + bend * t * t,
        w = 0.022 * (1 - t) + 0.002,
        d = Math.abs(u - cx) - w;
      if (d < best) {
        best = d;
        bt = t;
        straw = i === 2 || i === 6 ? 1 : 0;
      }
    }
    return [0.24 + bt * 0.3 + straw * (0.3 + bt * 0.1), 0.7, 0.5, inn(best, E * 1.5) * (v > 0.015 ? 1 : 0)];
  },
  // SOLARCELLS (Starfall): one photovoltaic module, made for 8 x 6.5 m: wafers 0.5 m square in a dark blue-black, a pale busbar
  // down each column of wafers, a faint line between wafers, a 0.25 m dark border so rep [n, m] makes a grid of modules. Glossy.
  // `col` the blue-violet.
  solarcells: (u, v) => {
    const X = u * 8,
      Y = v * 6.5,
      edge = Math.min(X, 8 - X, Y, 6.5 - Y),
      inside = ss(0.22, 0.25, edge),
      bus = 1 - ss(0.012, 0.024, Math.abs(fr(X / 0.5) - 0.5) * 0.5),
      gap = 1 - ss(0.0, 0.02, Math.min(near(X, 2), near(Y, 2)) * 1),
      fine = 1 - ss(0.0, 0.006, near(Y, 20) * 1);
    return [
      inside ? 0.42 - gap * 0.1 + bus * 0.45 + fine * 0.05 + (vn(u, v, 16, 13, 211) - 0.5) * 0.04 : 0.12,
      inside ? 0.16 + bus * 0.15 : 0.6,
      0.5 + inside * 0.04 + bus * 0.03 - gap * 0.04,
      1,
    ];
  },
  // CHAIN (Wake): a hanging chain side-on, one link face-on and one edge-on a cell: made for 0.12 x 0.72 m (rep [1, n] for 2n
  // links). Round iron, darker where links pass. Cut out. `col` tarred iron.
  chain: (u, v) => {
    const X = (u - 0.5) * 0.12,
      Y = v * 0.72,
      t = 0.026,
      // face-on: a stadium ring centred at 0.18 m, edge-on: a bar centred at 0.54 m (each long enough to pass through the next)
      q1 = Math.max(Math.abs(Y - 0.18) - 0.13, 0),
      d1 = Math.abs(Math.hypot(X, q1) - 0.047) - t / 2,
      yy = Y - 0.54,
      wrap = yy > 0.36 ? yy - 0.72 : yy < -0.36 ? yy + 0.72 : yy,
      d2 = box(X, wrap, 0, 0, t / 2, 0.2),
      on2 = d2 < 0,
      prof = on2 ? Math.sqrt(cl(1 - (X / (t / 2)) ** 2)) : d1 < 0 ? Math.sqrt(cl(1 - ((d1 + t / 2) / (t / 2)) ** 2)) : 0;
    return [0.3 + prof * 0.3 + wear(u, v, 221) * 0.08, 0.55, 0.3 + prof * 0.5 + (on2 ? 0.15 : 0), inn(Math.min(d1, d2), E * 0.12)];
  },
  // HELIPAD (Solstice): the painted ring of a landing pad, made for 7 m across, with the four short bars at its quarters. Cut out
  // (transparent inside and out): lay `helih` in it for the H (its own colour). `col` the paint (white).
  helipad: (u, v) => {
    const r = Math.hypot(u - 0.5, v - 0.5),
      ring = inn(Math.abs(r - 0.455) - 0.03),
      a = Math.atan2(v - 0.5, u - 0.5),
      tick = Math.min(inn(Math.abs(r - 0.36) - 0.045), inn(Math.abs(Math.sin(a * 2)) * r * 0.5 - 0.012));
    return [0.5 + wear(u, v, 231) * 0.08, 0.7, 0.5, Math.max(ring, tick) * stain(u, v, 232)];
  },
  // HELIH: the H of a landing pad, made to be laid square in a `helipad` (2.4 m tall in a 3 m decal). Cut out. `col` the paint.
  helih: (u, v) => {
    const d = Math.min(box(u, v, 0.27, 0.5, 0.075, 0.4), box(u, v, 0.73, 0.5, 0.075, 0.4), box(u, v, 0.5, 0.5, 0.2, 0.065));
    return [0.5 + wear(u, v, 233) * 0.08, 0.7, 0.5, inn(d)];
  },
  // CRACKGLOW (Cinder, for `g.decal`): a glowing crack meandering along u (tiles along it) with branches, a white-hot core and a
  // dim red fringe. Cut out. About 1 m a cell; `col` the orange.
  crackglow: (u, v) => {
    const path = (x) => 0.5 + Math.sin(x * 6.2832) * 0.12 + Math.sin(x * 6.2832 * 3 + 1.3) * 0.05 + Math.sin(x * 6.2832 * 7 + 0.4) * 0.02;
    let d = Math.abs(v - path(u)) * 0.85;
    for (let b = 0; b < 4; b++) {
      const x0 = (b + hash(b, 1, 241)) / 4,
        y0 = path(x0),
        dir = hash(b, 2, 241) > 0.5 ? 1 : -1,
        L = 0.16 + hash(b, 3, 241) * 0.2,
        x1 = x0 + (hash(b, 4, 241) - 0.5) * 0.2,
        y1 = y0 + dir * L;
      d = Math.min(d, seg(u, v, x0, y0, x1, y1) + 0.006 * (Math.hypot(u - x0, v - y0) / L) * 3);
    }
    const core = 1 - ss(0.004, 0.012, d),
      fringe = 1 - ss(0.012, 0.04, d);
    return [0.12 + fringe * 0.25 + core * 0.6, 0.6, 0.5, inn(d - 0.03, E * 2)];
  },
  // ASHLAR (Deeps): one course of dressed stone, made for 1.2 x 0.42 m: two blocks a cell, joints sunk and dark, each face tooled
  // and its arrises worn; rep [n, 1] along a band (rep [n, m] courses are not staggered: lay courses as separate decals moved
  // 0.3 m). `col` the pale stone.
  ashlar: (u, v) => {
    const X = u * 1.2,
      Y = v * 0.42,
      jx = near(X / 1.2, 2) * 1.2,
      jy = Math.min(Y, 0.42 - Y),
      j = Math.min(jx, jy),
      joint = 1 - ss(0.008, 0.016, j),
      arris = 1 - ss(0.016, 0.04, j),
      blk = Math.floor(u * 2),
      tool = fbm(u, v, 12, 3, 251 + blk),
      tone = hash(blk, 0, 252);
    return [
      0.5 + (tone - 0.5) * 0.12 + (tool - 0.5) * 0.12 - joint * 0.3 - arris * 0.04,
      0.75,
      0.6 + (tool - 0.5) * 0.1 - joint * 0.45 - arris * 0.1 * (1 - joint),
      1,
    ];
  },
  // STUD (the road): one hex bolt head on its washer, the dark ring where the washer meets the plate. Cut out round. 3 to 8 cm
  // across; for a row use `rivets` or `seam`, for many in a grid one decal each costs two triangles.
  stud: (u, v) => {
    const x = u - 0.5,
      y = v - 0.5,
      r = Math.hypot(x, y),
      hx = Math.max(Math.abs(x) * 0.866 + Math.abs(y) * 0.5, Math.abs(y)),
      bolt = inn(hx - 0.27, E * 1.5),
      washer = inn(r - 0.4, E * 1.5) * (1 - bolt),
      ring = (1 - ss(0.38, 0.47, r)) * (1 - washer) * (1 - bolt),
      cham = bolt * ss(0.2, 0.27, hx);
    return [0.5 + bolt * 0.06 - cham * 0.08 + washer * 0.03 - ring * 0.35, 0.35, 0.5 + bolt * (0.45 - cham * 0.15) + washer * 0.2, inn(r - 0.47)];
  },
  // LAMP (for `g`): a small round lamp: a hot middle fading to its lens's edge, a dark rim round it. Cut out round. 5 to 30 cm
  // across; `col` the light.
  lamp: (u, v) => {
    const r = Math.hypot(u - 0.5, v - 0.5),
      lens = 1 - ss(0.33, 0.36, r),
      hot = Math.exp(-((r / 0.2) ** 2));
    return [lens * (0.35 + hot * 0.65) + (1 - lens) * 0.08, 0.5, 0.5, inn(r - 0.46)];
  },
  // ── round 15 ("render") ──
  // LEAFCARD (Solstice's trees): a spray of broad leaves on a branching twig, seen flat, made for 1.2 m square: about twenty
  // pointed oval leaves 15-25 cm long, each its own shade, a pale midrib and faint side veins, a darker rim, the shade an upper
  // leaf throws on the one under it; the twig darker. Cut out (nothing reaches the card's edge). Laid as crossed cards on a
  // crown to break its outline; `col` the leaf green (the twig is the same hue, dark). Single-sided: lay one each way.
  leafcard: (u, v) => {
    let top = -1,
      td = 9,
      tt = 0,
      ts = 0;
    const [GL, GT] = LGRID[Math.min(LG - 1, Math.floor(v * LG)) * LG + Math.min(LG - 1, Math.floor(u * LG))];
    for (const i of GL) {
      const L = LEAVES[i];
      if (u < L.bb[0] || v < L.bb[1] || u > L.bb[2] || v > L.bb[3]) continue;
      const px = u - L.x,
        py = v - L.y,
        t = (px * L.c + py * L.s) / L.l,
        s = -px * L.s + py * L.c,
        d = leafD(t, s, L);
      if (d < 0.002) {
        // (later leaves lie on top; a leaf's edge is smoothed over one texel against the one under it)
        if (d < 0 || top < 0) {
          top = i;
          td = d;
          tt = t;
          ts = s;
        }
      }
    }
    // the twig and the leaf stalks, under every leaf
    let tw = 9;
    for (const [ax, ay, bx, by, w] of GT) {
      if (u < Math.min(ax, bx) - 0.02 || u > Math.max(ax, bx) + 0.02 || v < Math.min(ay, by) - 0.02 || v > Math.max(ay, by) + 0.02) continue;
      tw = Math.min(tw, seg(u, v, ax, ay, bx, by) - w);
    }
    if (top < 0 || (td > 0 && tw < td)) {
      if (tw > E) return [0.3, 0.8, 0.5, top < 0 ? inn(tw) : Math.max(inn(tw), inn(td))];
      return [0.2 + wear(u, v, 261) * 0.06, 0.8, 0.55, Math.max(inn(tw), top < 0 ? 0 : inn(td))];
    }
    const L = LEAVES[top],
      sh = leafShade(u + 0.012, v + 0.016, top), // (an upper leaf's shadow falls down and to the right)
      rim = ss(-0.01, 0.0, td),
      mid = (1 - ss(0.002, 0.005, Math.abs(ts))) * (tt < 0.92 ? 1 : 0),
      vein = (1 - ss(0.0, 0.004, Math.abs(fr((tt * L.l * 0.9 - Math.abs(ts) * 0.7) * 22) - 0.5) * 0.045)) * (1 - mid) * 0.5,
      fold = ts * L.side > 0 ? 0.05 : -0.03;
    return [
      L.tone + fold + mid * 0.12 - vein * 0.05 - rim * 0.1 - sh * 0.16 + (vn(u, v, 24, 24, 262) - 0.5) * 0.05,
      0.62 - mid * 0.08,
      0.5 + (0.5 - Math.abs(ts) / (L.w + 1e-3)) * 0.2 + mid * 0.05,
      inn(td),
    ];
  },
  // LANCET: a pointed-arch window made for a quad TWICE AS HIGH AS WIDE (0.9 x 1.8 m; rep [1, 1]): a dressed stone surround
  // with a chamfer, the sill, two lancet lights under a roundel in plate tracery, a mullion, dark glass in diamond leading with
  // the sky faint in it. Cut out round the arch (the wall shows above the springing). `col` the stone.
  lancet: (u, v) => {
    const X = u - 0.5,
      Y = v * 2,
      outer = archD(X, Y, 0.5, 1.13),
      [glassD, lead] = lancetGlass(X, Y);
    if (outer > E * 2) return [0.5, 0.7, 0.5, 0];
    const band = -outer, // (in from the outer edge)
      cham = ss(0.0, 0.012, band) * (1 - ss(0.05, 0.068, band)), // (the chamfer: lit where it faces up and left)
      joint = (1 - ss(0.0, 0.004, Math.abs(fr(Y * 3.2 + (X > 0 ? 0.5 : 0)) - 0.5) * 0.3)) * (glassD > 0 ? 1 : 0) * (band < 0.07 ? 1 : 0),
      seamO = 1 - ss(0.0, 0.006, band);
    if (glassD < 0) {
      const sky = 0.1 + v * 0.07 + 0.05 * ss(0.15, 0.0, Math.abs(u - v * 0.6 - 0.15)) + 0.025 * ss(0.06, 0.0, Math.abs(u - v * 0.6 - 0.45)),
        putty = 1 - ss(0.0, 0.006, -glassD);
      return [sky - lead * 0.07 - putty * 0.06 + (vn(u, v, 6, 12, 271) - 0.5) * 0.03, 0.06 + lead * 0.4, 0.35 + lead * 0.08, inn(outer)];
    }
    const tool = fbm(u, v, 10, 3, 272),
      reveal = 1 - ss(0.0, 0.02, glassD); // (the stone's inner edge, toward the glass: in shade)
    return [
      0.52 + (tool - 0.5) * 0.1 + cham * 0.05 * (X < 0 ? 1 : -1) - joint * 0.2 - reveal * 0.14 - seamO * 0.25,
      0.78,
      0.62 + (tool - 0.5) * 0.06 - cham * 0.08 - joint * 0.2 - reveal * 0.15,
      inn(outer),
    ];
  },
  // LANCETLIT: the same window's GLASS only, as light (for `g.decal` over a `lancet` at the same place, lift 0.03): the leading
  // stays as darker lines of the light, so far off the panes are one even glow. A little brighter at the top.
  lancetlit: (u, v) => {
    const X = u - 0.5,
      Y = v * 2,
      [glassD, lead] = lancetGlass(X, Y);
    return [0.4 + v * 0.1 - lead * 0.2, 0.5, 0.5, inn(glassD)];
  },
  // BATTEN: board-and-batten cladding: one vertical board a cell with a raised batten 6 cm wide over the joint (the cell's
  // middle), its left edge lit and its right throwing a thin shadow on the board, a nail in it; grain along the boards. Tiles
  // both ways; made for 0.3 m a cell (rep [w / 0.3, h / 0.3]). Solid. `col` the wood or its paint.
  batten: (u, v) => {
    const x = u - 0.5,
      onB = Math.abs(x) < 0.1,
      ex = 0.1 - Math.abs(x), // (in from the batten's edge)
      g1 = 0.5 + 0.5 * Math.sin((u * 17 + vn(u, v, 3, 1, 281) * 2.2 + vn(u, v, 8, 2, 285) * 0.4) * 6.2832),
      g2 = vn(u, v, 64, 4, 282),
      bg = 0.5 + 0.5 * Math.sin((u * 40 + vn(u, v, 3, 1, 283) * 2.0) * 6.2832),
      shadow = !onB && x > 0 ? 1 - ss(0.0, 0.035, x - 0.1) : 0,
      gap = !onB ? 1 - ss(0.0, 0.006, Math.abs(x) - 0.1) : 0,
      edge = onB ? 1 - ss(0.0, 0.014, ex) : 0,
      nd = Math.hypot(x, (fr(v) - 0.5) * 1),
      nail = inn(nd - 0.012);
    if (onB)
      return [0.52 + (bg - 0.5) * 0.1 + (g2 - 0.5) * 0.06 + edge * (x < 0 ? 0.08 : -0.1) - nail * 0.2, 0.66 - nail * 0.3, 0.85 - edge * 0.2 + nail * 0.05, 1];
    return [0.46 + (g1 - 0.5) * 0.12 + (g2 - 0.5) * 0.08 - shadow * 0.2 - gap * 0.25 + wear(u, v, 284) * 0.04, 0.7, 0.35 + (g1 - 0.5) * 0.04 - gap * 0.2, 1];
  },
  // TUFTGREEN + TUFTSTRAW: a grass tuft in TWO decals (a cell takes one tint): `tuftgreen` the seven green blades, `tuftstraw`
  // the two dry ones, drawn to lie exactly together. Lay both at the same place and size, straw with lift 0.01 more:
  //   s.decal('tuftgreen', 1.0, 0.9, x, y, z, { n, col: <green> }); s.decal('tuftstraw', 1.0, 0.9, x, y, z, { n, col: <straw>, lift: <+0.01> })
  // Even tone (only a little darker at the root), so it does not read as shaded or lit. Cut out. 1.0 m wide x 0.9 m tall.
  tuftgreen: (u, v) => tuft(u, v, 0),
  tuftstraw: (u, v) => tuft(u, v, 1),
  // ── round 17 ("card", asked by "rapids") ──
  // FROND + FRONDDRY: one coconut-palm frond seen flat from above, made for a quad FOUR TIMES AS LONG AS IT IS WIDE (4-6 m x
  // 1-1.5 m; rep [1, 1]). The rachis runs along u from the root (u 0, v 0.5) to the tip (u 1), a pale midrib 2-3 % of the card
  // high, tapering; about 45 pairs of narrow pointed leaflets spring from it at 55 degrees toward the tip, bowing a little
  // toward it, longest (0.45 of the card's height each side) at u 0.3-0.5 and shortening to the tip; open gaps between them
  // (cut out: the edge is feathered); each leaflet its own shade with a faint pale midline and a darker rim; a few split down
  // the middle or broken off short. `frondDry`: the same shape for a dead frond, a few leaflets missing, more split and broken,
  // its shades more uneven. Cut out. Single-sided: lay one face up (and one face down under it to be seen from below).
  // `col` the leaf green (or the dead brown). E.g. a 5 m frond: s.decal('frond', 5, 1.25, x, y, z, { n: [0, 1, 0], up: [0, 0, 1], col })
  // (u runs along the quad's width, so the root is at the quad's -x end with n up and `up` +z; turn it with `rot`).
  frond: (u, v) => frond(u, v, 0),
  frondDry: (u, v) => frond(u, v, 1),
  // STAIN (r18, the cliff town's walls): rain runs down plaster from under a ledge or a spout: six runs of different widths and
  // lengths hanging from the TOP edge (v = 1), each fading and narrowing as it falls, under a broad wash of soot along the top.
  // Soft: the alpha is the stain's strength. Made for about 1.6 m wide by 2.5 to 3.5 m tall. `col` the dirt (a dark brown).
  stain: (u, v) => {
    let a = 0;
    for (let i = 0; i < 6; i++) {
      const cx = 0.1 + 0.16 * i + (hash(i, 1, 811) - 0.5) * 0.1,
        wd = 0.025 + hash(i, 2, 811) * 0.05,
        len = 0.35 + hash(i, 3, 811) * 0.6,
        t = (1 - v) / len;
      if (t > 1) continue;
      const d = Math.abs(u - cx - (vn(v, 0.5, 6, 1, 820 + i) - 0.5) * 0.03),
        w = wd * (1 - 0.6 * t);
      a = Math.max(a, (1 - ss(w * 0.4, w, d)) * Math.pow(1 - t, 0.8));
    }
    const wash = (1 - ss(0, 0.25, 1 - v)) * 0.55 * fbm(u, v, 8, 2, 830),
      side = ss(0, 0.06, u) * ss(0, 0.06, 1 - u);
    return [0.5 + (fbm(u, v, 16, 2, 831) - 0.5) * 0.15, 0.9, 0.5, Math.min(1, a * 0.5 + wash * 0.8) * side];
  },
  // BRICKPATCH (r18): where the plaster has fallen: a ragged hole with seven courses of mud brick in it, the joints paler and sunk,
  // each brick its own tone, the broken edge of the plaster in shadow. Cut out to its ragged outline. About 1.5 x 1.1 m. `col`
  // the brick.
  brickpatch: (u, v) => {
    const r = Math.hypot((u - 0.5) * 1.84, (v - 0.5) * 2),
      edge = 0.62 + (fbm(u, v, 5, 3, 840) - 0.5) * 0.5,
      inside = 1 - ss(edge - 0.03, edge, r),
      lip = ss(edge - 0.16, edge - 0.03, r),
      row = Math.floor(v * 7),
      X = u * 3.5 + (row % 2) * 0.5,
      bx = X - Math.floor(X),
      by = v * 7 - row,
      joint = Math.max(1 - ss(0.03, 0.07, Math.min(bx, 1 - bx)), 1 - ss(0.06, 0.14, Math.min(by, 1 - by))),
      tone = hash(Math.floor(X), row, 841);
    return [0.5 + (tone - 0.5) * 0.24 + joint * 0.2 - lip * 0.26, 0.92, 0.36 - joint * 0.08, inside];
  },
};
// ── round 17 helpers ──
/** the frond (dry 0 / 1): [tone, rough, height, coverage]. Worked in real proportions: X along it 0..4, Y across it -0.5..0.5 */
function frond(u, v, dry) {
  const X = u * 4,
    Y = v - 0.5,
    aY = Math.abs(Y),
    side = Y < 0 ? 0 : 1,
    x = u,
    rw = 0.013 * (1 - 0.7 * x) + 0.002, // (the rachis' half height, tapering to the tip)
    C = Math.cos(0.96),
    S = Math.sin(0.96), // (55 degrees)
    N = 45,
    X0 = 0.16,
    DX = (3.86 - X0) / (N - 1),
    W = 4 * E; // (an edge as soft as one texel ALONG the card, where a texel is four times as long: no stair-steps on the slanted leaflets)
  // the rachis
  const rd = aY - rw;
  // the leaflet a point may lie on: run it back along 55 degrees to the rachis and look at the three nearest roots
  const back = X - (aY * C) / S,
    k0 = Math.round((back - X0) / DX);
  let best = 9,
    bt = 0,
    bp = 0,
    bi = -1;
  for (let k = k0 - 2; k <= k0 + 2; k++) {
    if (k < 0 || k >= N) continue;
    const h1 = hash(k, side, 301 + dry * 7),
      h2 = hash(k, side, 302 + dry * 7),
      h3 = hash(k, side, 303 + dry * 7);
    if (dry && h3 < 0.14) continue; // (a dead frond has lost a few)
    const bx = X0 + k * DX + (h1 - 0.5) * DX * 0.35,
      fx = bx / 4,
      prof = fx < 0.3 ? 0.3 + 0.7 * ss(0.0, 0.3, fx) : fx < 0.5 ? 1 : 1 - 0.82 * Math.pow((fx - 0.5) / 0.5, 1.15),
      broken = h2 < (dry ? 0.14 : 0.05),
      L = ((0.55 * prof * (0.9 + 0.2 * h1)) / 1.0) * (broken ? 0.55 + 0.2 * h3 : 1),
      px = X - bx,
      py = aY - rw * 0.5,
      t = px * C + py * S, // along the leaflet
      q = t / (0.55 * prof + 1e-4);
    if (t < -0.01 || t > L + 0.02) continue;
    // it bows toward the tip: the farther out, the more it leans along the rachis
    const bow = (dry ? 0.1 : 0.06) * 0.55 * prof * q * q,
      p = -px * S + py * C + bow, // across the leaflet
      hw = (0.028 * Math.pow(cl(1 - t / (L + 1e-4)), broken ? 0.15 : 0.7) * ss(-0.01, 0.06, t) + 0.0015) * (dry ? 0.85 : 1),
      tipD = broken ? t - L : -1, // (a broken one ends blunt)
      d = Math.max(Math.abs(p) - hw, tipD, -t - 0.004);
    // split down the middle from part way out
    const split = h3 > (dry ? 0.72 : 0.88) && t > L * (0.35 + 0.3 * h1) ? 0.0025 - Math.abs(p) : -1,
      dd = Math.max(d, split);
    if (dd < best) {
      best = dd;
      bt = t / (L + 1e-4);
      bp = p / (hw + 1e-4);
      bi = k * 2 + side;
    }
  }
  if (rd < best && rd < W) {
    // the midrib: pale, rounded, a little shine
    const r = cl(aY / (rw + 1e-4));
    return [0.72 - r * 0.1 + (vn(u, v, 64, 4, 311) - 0.5) * 0.04, 0.5, 0.5 + (1 - r * r) * 0.45, Math.max(inn(rd, W), best < 9 ? inn(best, W) : 0)];
  }
  if (best > W) return [0.5, 0.6, 0.5, 0];
  const own = hash(bi, 0, 321 + dry * 5) - 0.5,
    rim = ss(0.55, 1.0, Math.abs(bp)),
    mid = 1 - ss(0.0, 0.18, Math.abs(bp)),
    wilt = dry ? (vn(u, v, 24, 6, 331) - 0.5) * 0.18 + bt * 0.06 : 0;
  return [
    0.5 + own * (dry ? 0.2 : 0.13) + mid * 0.06 - rim * 0.1 - bt * 0.04 + wilt + (vn(u, v, 48, 12, 341) - 0.5) * 0.04,
    dry ? 0.75 : 0.55,
    0.5 + (1 - Math.abs(bp)) * 0.25 + mid * 0.05,
    Math.max(inn(best, W), inn(rd, W)),
  ];
}
// ── round 15 helpers ──
/** the tuft's blades: [tone, rough, height, coverage] of the green ones (which 0) or the straw ones (1) */
function tuft(u, v, which) {
  let best = 9,
    bt = 0,
    mine = 0;
  for (let i = 0; i < 9; i++) {
    const a = (hash(i, 1, 291) - 0.5) * 1.6,
      h = 0.6 + hash(i, 2, 292) * 0.35,
      bend = (hash(i, 3, 293) - 0.5) * 0.5 + a * 0.25,
      t = cl((v - 0.02) / h);
    if (v > 0.02 + h + 0.02) continue;
    const cx = 0.5 + a * 0.18 * t + bend * t * t,
      w = 0.024 * (1 - t) + 0.003,
      d = Math.abs(u - cx) - w,
      straw = i === 2 || i === 6 ? 1 : 0;
    // (a straw blade is drawn on top of the green: where they cross the green is cut so the two decals never fight)
    if (straw === which && d < best) {
      best = d;
      bt = t;
      mine = 1;
    }
    if (which === 0 && straw && d < 0) return [0.5, 0.75, 0.5, 0];
  }
  if (!mine) return [0.5, 0.75, 0.5, 0];
  return [0.42 + bt * 0.1, 0.75, 0.5, inn(best, E * 1.5) * (v > 0.015 ? 1 : 0)];
}
/** a pointed arch's signed distance: straight sides at x = ±hw up to the springing ys, then two arcs of radius 2 hw, sill at y 0 */
function archD(x, y, hw, ys) {
  const side = Math.abs(x) - hw,
    head = y > ys ? Math.max(Math.hypot(x - hw, y - ys) - 2 * hw, Math.hypot(x + hw, y - ys) - 2 * hw) : side;
  return Math.max(y > ys ? head : side, -y);
}
/** the lancet's glass (x -0.5..0.5, y 0..2): [signed distance to the glass (negative inside), leading 0..1] */
function lancetGlass(x, y) {
  const F = 0.07, // (the surround)
    M = 0.028, // (half a tracery bar)
    l1 = archD(x + 0.23, y - 0.1, 0.2 - M, 1.18),
    l2 = archD(x - 0.23, y - 0.1, 0.2 - M, 1.18),
    ro = Math.hypot(x, y - 1.66) - 0.15,
    lights = Math.min(l1, l2, ro),
    gd = Math.max(lights, archD(x, y, 0.5 - F, 1.13)),
    // diamond quarries in the lights, a ring and four spokes of lead in the roundel
    q = Math.min(near(x * 1.0 + y * 0.5, 9), near(-x * 1.0 + y * 0.5, 9)),
    rr = Math.hypot(x, y - 1.66),
    rl = ro < 0 ? Math.min(Math.abs(rr - 0.075), Math.min(Math.abs(x), Math.abs(y - 1.66)) + (rr < 0.075 ? 9 : 0)) : q,
    lead = gd < 0 ? 1 - ss(0.003, 0.007, rl) : 0;
  return [gd, lead];
}
/** the leaves of the spray, and its twig: made once, by a seeded walk (all inside the card) */
const LEAVES = [],
  TWIGS = [],
  LG = 16, // (a 16 x 16 grid over the card: which leaves and twigs reach each square)
  LGRID = [];
{
  // (round 15, as Solstice asked: a rounded clump with a ragged outline, gaps between the leaves, no stalk showing at the foot)
  // 130 small ovate leaves (10-13 cm) strewn over a disc whose edge wavers, each pointing roughly outward on its own short
  // stalk, with a few twig ends among them; drawn from the rim inward, so the heart of the clump is in front, and paler there
  // and higher up (lit tops), darker at the rim and the foot (undersides, shade)
  let n = 0;
  const R = (i) => hash(i, 7, 263);
  const rim = (a) => 0.4 * (0.82 + 0.22 * Math.sin(a * 3 + 0.7) * Math.sin(a * 5 + 2.1) + 0.08 * Math.sin(a * 11));
  const pts = [];
  for (let i = 0; i < 130; i++) {
    const a = R(i * 5) * Math.PI * 2,
      r = Math.sqrt(R(i * 5 + 1)) * rim(a),
      x = 0.5 + Math.cos(a) * r,
      y = 0.5 + Math.sin(a) * r * 0.92;
    pts.push({ a, r: r / rim(a), x, y, i });
  }
  pts.sort((p, q) => q.r - p.r);
  for (const p of pts) {
    const ang = p.a + (R(p.i * 5 + 2) - 0.5) * 2.4,
      len = 0.085 + R(p.i * 5 + 3) * 0.03,
      c = Math.cos(ang),
      s = Math.sin(ang),
      lit = cl(0.25 + (1 - p.r) * 0.45 + (p.y - 0.5) * 0.6 + (R(p.i * 5 + 4) - 0.5) * 0.35);
    // (the leaf's base sits back along its own line, so the leaf covers the point and its stalk runs into the clump)
    const bx = p.x - c * len * 0.45,
      by = p.y - s * len * 0.45;
    TWIGS.push([bx - c * 0.02, by - s * 0.02, bx, by, 0.0022]);
    LEAVES.push({ x: bx, y: by, c, s, l: len, w: len * (0.4 + R(n++ + 900) * 0.08), tone: 0.32 + lit * 0.24, side: R(n++ + 900) > 0.5 ? 1 : -1 });
    if (p.i % 9 === 0 && p.r > 0.3) TWIGS.push([p.x - (p.x - 0.5) * 0.35, p.y - (p.y - 0.5) * 0.35, bx, by, 0.004]);
  }
  // (the whole clump scaled about the card's middle to fit inside it, nothing reaching the edge)
  let x0 = 1,
    x1 = 0,
    y0 = 1,
    y1 = 0;
  const pt = (x, y) => ((x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y)));
  for (const T of TWIGS) pt(T[2], T[3]);
  for (const L of LEAVES)
    for (let k = 0; k <= 8; k++) {
      const t = k / 8,
        hw = L.w * Math.pow(t, 0.55) * Math.pow(1 - t, 0.85) * 1.9 * 0.85;
      pt(L.x + L.c * L.l * t - L.s * hw, L.y + L.s * L.l * t + L.c * hw);
      pt(L.x + L.c * L.l * t + L.s * hw, L.y + L.s * L.l * t - L.c * hw);
    }
  const k = Math.min(0.47 / Math.max(0.5 - x0, x1 - 0.5), 0.47 / Math.max(0.5 - y0, y1 - 0.5));
  for (const T of TWIGS) for (const i of [0, 2]) ((T[i] = 0.5 + (T[i] - 0.5) * k), (T[i + 1] = 0.5 + (T[i + 1] - 0.5) * k), (T[4] = i ? T[4] : T[4] * k));
  for (const L of LEAVES) ((L.x = 0.5 + (L.x - 0.5) * k), (L.y = 0.5 + (L.y - 0.5) * k), (L.l *= k), (L.w *= k));
  // (each leaf's box, so a texel far from it is not tested: the cell is made in a few milliseconds)
  for (const L of LEAVES) {
    const r = L.w + 0.01,
      tx = L.x + L.c * L.l,
      ty = L.y + L.s * L.l;
    L.bb = [Math.min(L.x, tx) - r, Math.min(L.y, ty) - r, Math.max(L.x, tx) + r, Math.max(L.y, ty) + r];
  }
  for (const T of TWIGS) T.bb = [Math.min(T[0], T[2]) - 0.02, Math.min(T[1], T[3]) - 0.02, Math.max(T[0], T[2]) + 0.02, Math.max(T[1], T[3]) + 0.02];
  for (let g = 0; g < LG * LG; g++) {
    const x0 = (g % LG) / LG,
      y0 = Math.floor(g / LG) / LG,
      hit = (b) => b[0] <= x0 + 1 / LG && b[2] >= x0 && b[1] <= y0 + 1 / LG && b[3] >= y0;
    LGRID.push([LEAVES.map((L, i) => (hit(L.bb) ? i : -1)).filter((i) => i >= 0), TWIGS.filter((T) => hit(T.bb))]);
  }
}
/** a leaf's signed distance at t (0 stalk .. 1 tip, along) and s (across, cell units): a pointed oval, broadest a third along */
function leafD(t, s, L) {
  if (t <= 0 || t >= 1) return Math.max(-t * L.l, (t - 1) * L.l, Math.abs(s) - 0.001) + 0.002;
  const f = Math.pow(t, 0.55) * Math.pow(1 - t, 0.85) * 1.9;
  return (Math.abs(s) - L.w * f * 0.85) * 0.9;
}
/** 1 where a leaf drawn above leaf `i` covers u, v (its shadow), else 0 */
function leafShade(u, v, i) {
  const GL = LGRID[Math.min(LG - 1, Math.max(0, Math.floor(v * LG))) * LG + Math.min(LG - 1, Math.max(0, Math.floor(u * LG)))][0];
  for (const j of GL) {
    if (j <= i) continue;
    const L = LEAVES[j];
    if (u < L.bb[0] || v < L.bb[1] || u > L.bb[2] || v > L.bb[3]) continue;
    const px = u - L.x,
      py = v - L.y,
      t = (px * L.c + py * L.s) / L.l,
      s = -px * L.s + py * L.c;
    if (leafD(t, s, L) < 0) return 1;
  }
  return 0;
}
/** the window's layout: [inside a pane?, distance in from the frame's edge, the putty line] */
function glass(u, v) {
  const F = 0.075,
    M = 0.022,
    frameD = -box(u, v, 0.5, 0.5, 0.5, 0.5),
    inO = -box(u, v, 0.5, 0.5, 0.5 - F, 0.5 - F),
    dm = Math.min(Math.abs(u - 0.5), Math.abs(v - 0.62)) - M,
    pd = Math.min(inO, dm),
    pane = pd > 0 ? 1 : 0,
    putty = 1 - ss(0, 0.007, Math.abs(pd));
  return [pane, frameD, putty];
}
/** paint that is worn: patches where it has gone thin */
const stain = (u, v, s) => 1 - ss(0.74, 0.82, fbm(u, v, 8, 3, s)) * 0.45;

// relief depth of each cell (a part of the cell's width) and how metal its glossy parts are
const DEPTH = {
    louvre: 0.05,
    grille: 0.012,
    ribs: 0.03,
    rivets: 0.02,
    boltring: 0.03,
    hatch: 0.02,
    panel: 0.012,
    fan: 0.05,
    window: 0.03,
    windowlit: 0,
    planks: 0.012,
    hazard: 0.002,
    chevron: 0.002,
    seam: 0.02,
    ladder: 0.05,
    lattice: 0.03,
    grasstuft: 0.0,
    solarcells: 0.002,
    chain: 0.02,
    helipad: 0.001,
    helih: 0.001,
    crackglow: 0,
    ashlar: 0.02,
    stud: 0.06,
    lamp: 0,
    leafcard: 0.01,
    lancet: 0.03,
    lancetlit: 0,
    batten: 0.03,
    tuftgreen: 0,
    tuftstraw: 0,
    frond: 0.006,
    frondDry: 0.006,
    stain: 0,
    brickpatch: 0.03,
  },
  METAL = {
    louvre: 0.3,
    grille: 0.35,
    ribs: 0.25,
    rivets: 0.6,
    boltring: 0.55,
    hatch: 0.3,
    panel: 0.35,
    fan: 0.4,
    window: 0.15,
    seam: 0.4,
    ladder: 0.5,
    lattice: 0.4,
    lancet: 0.15,
  };
export const D_DEPTH = DECAL_NAMES.map((n) => DEPTH[n] ?? 0.004),
  D_METAL = DECAL_NAMES.map((n) => METAL[n] ?? 0);
export const DECAL_N = N;

let SHEET = null,
  DATA = null,
  MADE = 0; // (cells made so far)
const T0 = () => (typeof performance !== 'undefined' ? performance.now() : 0);
/** Make cell L into the data. */
function makeCell(L) {
  const f = MAKE[DECAL_NAMES[L]],
    D = DATA;
  let o = L * N * N * 4;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const t = f ? f((x + 0.5) / N, (y + 0.5) / N) : [0.5, 0.6, 0.5, 0];
      D[o++] = cl(t[0]) * 255;
      D[o++] = cl(t[1]) * 255;
      D[o++] = cl(t[2]) * 255;
      D[o++] = cl(t[3]) * 255;
    }
}
let SPENT = 0;
function finish() {
  SHEET = new DataArrayTexture(DATA, N, N, DECAL_COUNT);
  SHEET.format = RGBAFormat;
  SHEET.type = UnsignedByteType;
  SHEET.wrapS = SHEET.wrapT = RepeatWrapping;
  SHEET.minFilter = LinearMipmapLinearFilter;
  SHEET.magFilter = LinearFilter;
  SHEET.generateMipmaps = true;
  SHEET.anisotropy = 8;
  SHEET.needsUpdate = true;
  SHEET.userData.keep = true;
  SHEET.userData.ms = SPENT;
  globalThis.__decalSheetMs = SPENT; // (what making it cost, all cells together, for tools)
  return SHEET;
}
/** The sheet, made at once (tools; the game uses `useDecals`, which makes it a cell at a time). */
export function decalSheet() {
  if (SHEET) return SHEET;
  if (!DATA) DATA = new Uint8Array(N * N * 4 * DECAL_COUNT);
  const t0 = T0();
  while (MADE < DECAL_COUNT) makeCell(MADE++);
  SPENT += T0() - t0;
  return finish();
}
/** (for tools: one cell's texels, as [tone, rough, height, coverage] arrays of N*N) */
export const decalCell = (name, u, v) => MAKE[name](u, v);

// Until a prop with a decal is put in the world the shaders are given a one-texel stand-in (nothing samples it: no vertex is
// a decal), so a circuit without decals never makes the sheet.
const STAND_IN = (() => {
  const t = new DataArrayTexture(new Uint8Array([128, 150, 128, 0]), 1, 1, 1);
  t.format = RGBAFormat;
  t.type = UnsignedByteType;
  t.needsUpdate = true;
  t.userData.keep = true;
  return t;
})();
export const DECAL_U = { uDecal: { value: STAND_IN }, uDecalMS: { value: 1 }, uDecalPull: { value: [0, 4.0e-7] }, uDecalOff: { value: 0 } };
/**
 * How far a decal is pulled toward the eye: [metres a metre, metres a metre squared], on top of 4 mm (render/SurfaceTex.js).
 * The old 24-bit depth buffer's step grows with the square of the distance (d * d / 10 million m), so it needs four of them;
 * the REVERSED float buffer (render/Graphics.js, `reversed`) keeps nearly the same part of the distance at every distance, so a
 * pull that grows with the distance itself, 2 cm a kilometre, is ample, and nothing far off is pulled through what stands in
 * front of it.
 */
export const setDecalDepth = (reversed) => {
  const v = DECAL_U.uDecalPull.value;
  v[0] = reversed ? 2.0e-5 : 0;
  v[1] = reversed ? 0 : 4.0e-7;
};
/**
 * A geometry with decals is about to be drawn: the sheet is made and given to every shader. NOT ALL AT ONCE: a cell is a few
 * milliseconds of arithmetic and there are twenty-odd, so one cell is made each time the page is free (a timer), never holding
 * a frame of the build; until the last is made the decals are not drawn (the stand-in covers nothing). It is ready long before
 * the start: a circuit takes seconds to build.
 */
let STARTED = false;
export function useDecals() {
  if (STARTED || SHEET) return;
  STARTED = true;
  if (!DATA) DATA = new Uint8Array(N * N * 4 * DECAL_COUNT);
  const step = () => {
    const t0 = T0();
    // (cells until four milliseconds have gone, then the page has its turn)
    do makeCell(MADE++);
    while (MADE < DECAL_COUNT && T0() - t0 < 4);
    SPENT += T0() - t0;
    if (MADE < DECAL_COUNT) setTimeout(step, 0);
    else DECAL_U.uDecal.value = finish();
  };
  setTimeout(step, 0);
}
/** Is the picture being drawn into multisampled (then a decal's edge is smoothed by alpha-to-coverage)? */
export const setDecalMsaa = (n) => (DECAL_U.uDecalMS.value = n > 0 ? 1 : 0);

/**
 * A DECAL CASTS NO SHADOW. What draws a mesh with decals into the shadow maps (`customDepthMaterial`): the depth material three
 * uses for every shadow, with each decal vertex sent off the edge of the picture, so the decal's triangles are not drawn at all.
 * (Without it a decal 2 cm off its face would shade the face showing through its own cut-outs.) One for every mesh.
 */
let DEPTH_MAT = null;
export function decalDepthMat() {
  if (DEPTH_MAT) return DEPTH_MAT;
  DEPTH_MAT = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  DEPTH_MAT.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aDecal;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n  if (aDecal.w < 0.5) gl_Position = vec4(4.0, 4.0, 4.0, 1.0);');
  };
  DEPTH_MAT.customProgramCacheKey = () => 'decaldepth';
  DEPTH_MAT.userData.keep = true;
  return DEPTH_MAT;
}
/** Give a mesh whose geometry has decals what it needs: the sheet made, and no shadow from its decals. Returns the mesh. */
export function decalMesh(mesh) {
  if (mesh && mesh.geometry && mesh.geometry.attributes.aDecal) {
    useDecals();
    mesh.customDepthMaterial = decalDepthMat();
  }
  return mesh;
}
