// THE STALWART — the icebreaker frozen in at the mouth of the Sound, and the road goes through her: in at a slipway cut in
// her stern, up to the deck between her two houses and under her bridge, down again through the foredeck and out of her bow,
// which stands open (the visor is up on its hinge towers, as it was the day the ice took her).
//
// Ship's axes: the deck is y = 0, the bow is +Z, and the road runs down the centre line. `floor(z)` is the height of the
// underside of the road above the deck at z (0 amidships, falling away to the ice at both ends), so the slot the road runs
// in is cut to the road and not the road to the ship. `yw` is the waterline.
import { spent, slots } from '../core/Slice.js';
import { BufferAttribute, BufferGeometry } from 'three';
import { Geo } from './Geo.js';

const SL = slots(45); // (one count for each loop below that asks whether its time is up: core/Slice.js)

const TAR = [0.115, 0.108, 0.135],
  TAR2 = [0.15, 0.14, 0.17],
  RED = [0.62, 0.15, 0.11],
  BOOT = [0.9, 0.88, 0.84],
  WHITE = [0.93, 0.92, 0.89],
  SHADE = [0.74, 0.74, 0.76];
const YEL = 0xf4b62a,
  FRED = 0xd8392c,
  STEEL = 0x4a5560,
  DSTEEL = 0x30343e,
  DECK = 0x5d6068,
  GREEN = 0x2f6b55,
  ORANGE = 0xe8742a,
  SNOW = 0xfff4f6,
  ICE = 0xd8f0f6,
  HWHITE = 0xf6f4f0,
  HTAR = 0x2c2a32;
const WARM = [3.2, 2.2, 1.0],
  AMBER = [3.4, 1.7, 0.3],
  BEACON = [3.6, 0.5, 0.4],
  PORT = [3.4, 0.4, 0.3],
  STBD = [0.3, 3.0, 0.9],
  COLD = [2.2, 2.6, 3.0];

export const HB = 33,
  SLOT = 15.6,
  STERN = -135,
  STEM = 135,
  CUT = 96,
  HINGE = [12, 94],
  LIFT = -0.96;

const sm = (t) => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};

/** Flat-shaded quads that are always the right way out: each is turned to face `out`, so nothing here can be inside out. */
class Shell {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
  }
  quad(a, b, c, d, col, out, inner = null) {
    let nx = 0,
      ny = 0,
      nz = 0;
    const P = [a, b, c, d]; // (Newell's: right for a quad that is a triangle at one corner, too)
    for (let i = 0; i < 4; i++) {
      const u = P[i],
        v = P[(i + 1) % 4];
      nx += (u[1] - v[1]) * (u[2] + v[2]);
      ny += (u[2] - v[2]) * (u[0] + v[0]);
      nz += (u[0] - v[0]) * (u[1] + v[1]);
    }
    const l = Math.hypot(nx, ny, nz);
    if (l < 1e-6) return;
    nx /= l;
    ny /= l;
    nz /= l;
    const flip = nx * out[0] + ny * out[1] + nz * out[2] < 0,
      put = (pts, n, cc) => {
        for (const q of pts) {
          this.p.push(q[0], q[1], q[2]);
          this.n.push(n[0], n[1], n[2]);
          this.c.push(cc[0], cc[1], cc[2]);
        }
      };
    const N = flip ? [-nx, -ny, -nz] : [nx, ny, nz];
    put(flip ? [a, d, c, a, c, b] : [a, b, c, a, c, d], N, col);
    if (inner) put(flip ? [a, b, c, a, c, d] : [a, d, c, a, c, b], [-N[0], -N[1], -N[2]], inner);
  }
  /** A quad with a normal of its own at each corner (a curved plate, not a facet). `inner`: a second face looking the other way. */
  smooth(P, N, col, inner = null) {
    const [a, b, c, d] = P,
      ux = c[0] - a[0],
      uy = c[1] - a[1],
      uz = c[2] - a[2],
      vx = d[0] - b[0],
      vy = d[1] - b[1],
      vz = d[2] - b[2],
      gx = uy * vz - uz * vy,
      gy = uz * vx - ux * vz,
      gz = ux * vy - uy * vx;
    if (Math.hypot(gx, gy, gz) < 1e-9) return;
    const flip = gx * (N[0][0] + N[1][0] + N[2][0] + N[3][0]) + gy * (N[0][1] + N[1][1] + N[2][1] + N[3][1]) + gz * (N[0][2] + N[1][2] + N[2][2] + N[3][2]) < 0;
    const put = (order, sg, cc) => {
      for (const q of order) {
        this.p.push(P[q][0], P[q][1], P[q][2]);
        this.n.push(sg * N[q][0], sg * N[q][1], sg * N[q][2]);
        this.c.push(cc[0], cc[1], cc[2]);
      }
    };
    put(flip ? [0, 3, 2, 0, 2, 1] : [0, 1, 2, 0, 2, 3], 1, col);
    if (inner) put(flip ? [0, 1, 2, 0, 2, 3] : [0, 3, 2, 0, 2, 1], -1, inner);
  }
  /** Turn everything so far about the visor's hinge. */
  hinge(a, [hy, hz]) {
    const c = Math.cos(a),
      s = Math.sin(a);
    for (let i = 0; i < this.p.length; i += 3) {
      const y = this.p[i + 1] - hy,
        z = this.p[i + 2] - hz;
      this.p[i + 1] = hy + y * c - z * s;
      this.p[i + 2] = hz + y * s + z * c;
      const ny = this.n[i + 1],
        nz = this.n[i + 2];
      this.n[i + 1] = ny * c - nz * s;
      this.n[i + 2] = ny * s + nz * c;
    }
    return this;
  }
  build() {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.c), 3));
    return g;
  }
}

// 5 × 7 letters for her name, a row to a string
const FONT = {
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
};

export function buildStalwart(floor, yw) {
  const g = buildStalwartSteps(floor, yw);
  let r;
  while (!(r = g.next()).done);
  return r.value;
}
/** The same in pieces (hull, visor, houses, then the two meshes), letting the frame go between them. */
export function* buildStalwartSteps(floor, yw) {
  if (spent()) yield;

  // (it lets the frame go every few milliseconds inside its loops: see tools/add-yields.py)
  if (spent()) yield;
  const KEEL = yw - 7,
    s = new Geo(),
    g = new Geo(),
    d = new Geo(), // (the fittings of her working inside, WAKE-G2: drawn, lit and shaded, but casting no shadow of their own; see the end)
    H = new Shell();
  if (spent()) yield;
  const sheer = (z) => 5.5 * sm((z - 60) / 60); // the foredeck rises to the forecastle
  if (spent()) yield;
  const stem = (y) => (y >= yw ? 112 + (STEM - 112) * Math.pow(Math.min(1, (y - yw) / -yw), 0.8) : 112 - (yw - y) * 4.2); // an icebreaker's bow: it rides up on the ice
  if (spent()) yield;
  const stern = (y) => (y >= yw ? STERN : STERN + (yw - y) * 4.5);
  /** Half her breadth at z, at height y. */
  if (spent()) yield;
  const half = (z, y) => {
    let b = HB;
    const zs = stem(y),
      za = stern(y);
    if (z >= zs || z <= za - 1e-6) return 0;
    if (z > 50) {
      const t = (z - 50) / (zs - 50);
      b *= Math.pow(1 - Math.pow(t, 2.2), 0.72);
    }
    if (z < -100) {
      const t = (-100 - z) / 35;
      b -= 6 * t * t;
      if (y < yw) {
        const q = Math.min(1, (-100 - z) / Math.max(1, -100 - za));
        b *= Math.sqrt(Math.max(0, 1 - q * q * q));
      }
    }
    if (y < yw) {
      const q = (yw - y) / (yw - KEEL);
      b *= 1 - 0.34 * q * q;
    }
    return Math.max(0, b);
  };
  // the height of each band of her side, and what it is painted
  if (spent()) yield;
  const BANDS = [
    [KEEL, yw - 3, RED],
    [yw - 3, yw + 1.5, RED],
    [yw + 1.5, yw + 2.4, BOOT],
    [yw + 2.4, -12, TAR],
    [-12, -3.6, TAR],
    [-3.6, -2.5, BOOT],
    [-2.5, 0, TAR],
    [0, 1.3, TAR],
  ];
  const ZS = [];
  for (let z = STERN; z <= STEM + 0.01; z += z < -96 || z > 46 ? 3 : 10) {
    if (spent(SL[24])) yield;
    ZS.push(Math.min(z, STEM));
  }
  if (spent()) yield;
  const plate = (i, j) => 0.92 + 0.16 * (((i * 7 + j * 13) % 5) / 4); // (plating: no two strakes quite the same black)
  if (spent()) yield;
  const tint = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  /** The shell between two heights that may depend on z, both sides of her. `sh` is where it goes (the hull, or the visor). */
  if (spent()) yield;
  const shell = (sh, za, zb, lo, hi, col, jj, inner = null, inset = 0) => {
    // (inset: the inside face of a plate that thick, looking inward)
    for (let i = 0; i < ZS.length - 1; i++) {
      const z0 = ZS[i],
        z1 = ZS[i + 1];
      if (z1 <= za + 1e-6 || z0 >= zb - 1e-6) continue;
      const zm = (z0 + z1) / 2,
        l0 = lo(z0, zm),
        h0 = hi(z0, zm),
        l1 = lo(z1, zm),
        h1 = hi(z1, zm);
      if (h0 <= l0 + 1e-4 && h1 <= l1 + 1e-4) continue;
      const hf = (z, y) => Math.max(0, half(z, y) - inset),
        sg = inset ? -1 : 1;
      for (const k of [1, -1]) {
        const P = [
          [k * hf(z0, l0), l0, z0],
          [k * hf(z1, l1), l1, z1],
          [k * hf(z1, Math.max(l1, h1)), Math.max(l1, h1), z1],
          [k * hf(z0, Math.max(l0, h0)), Math.max(l0, h0), z0],
        ];
        // (forward of where she begins to narrow, each plate carries the curve's own normal: flat, the bow was a fan of facets)
        if (!inset && z0 >= 46 && z1 < stem(Math.min(l0, l1)) - 0.5)
          sh.smooth(
            P,
            [skinN(k, [z0, l0]), skinN(k, [z1, l1]), skinN(k, [z1, Math.max(l1, h1)]), skinN(k, [z0, Math.max(l0, h0)])],
            tint(col, plate(i, jj)),
            inner,
          );
        else sh.quad(P[0], P[1], P[2], P[3], tint(col, plate(i, jj)), [sg * k, sg * 0.15, sg * (z0 > 50 ? 0.5 : z0 < -110 ? -0.3 : 0)], inner);
      }
    }
  };
  if (spent()) yield;
  const top = (z) => sheer(z) + 1.3; // the bulwark stands 1.3 m over the deck
  // HER BOW IS DRAWN ALONG ITS OWN LINES (see the visor, below, for why): what these are for
  const NC = 30,
    UU = Array.from({ length: NC + 1 }, (_, i) => 1 - Math.pow(1 - i / NC, 2.2));
  /** Which way her side faces in plan at (z, y), starboard: [outboard, forward]. */
  const planN = (z, y) => {
    const zs = stem(y);
    if (z >= zs - 1e-4) return [0, 1];
    const e = Math.min(0.02, (zs - z) * 0.5),
      dx = (half(z + e, y) - half(z - e, y)) / (2 * e),
      l = Math.hypot(1, dx);
    return [1 / l, -dx / l];
  };
  /** Half the breadth, at z and y, of a surface `dd` inside her skin (measured square to the skin, as a plate's thickness is). */
  const inner = (z, y, dd) => {
    const zs = stem(y);
    let zo = Math.min(zs, z + dd * 0.5),
      n = planN(zo, y);
    for (let q = 0; q < 14; q++) {
      zo = Math.min(zs, 0.5 * (zo + z + dd * n[1]));
      n = planN(zo, y);
    }
    return Math.max(0, half(zo, y) - dd * n[0]);
  };
  /** The point of her skin a fraction u of the way from the cut to the stem along the line whose height is rowY(z). */
  const onRow = (rowY, u) => {
    let z = CUT + (STEM - CUT) * u,
      y = rowY(z);
    for (let q = 0; q < 8; q++) {
      z = CUT + (stem(y) - CUT) * u;
      y = rowY(z);
    }
    return [z, y];
  };
  const skinPt = (k, [z, y]) => [k * half(z, y), y, z],
    skinN = (k, [z, y]) => {
      const n = planN(z, y),
        hy = Math.max(-0.6, Math.min(0.6, (half(z, y + 0.05) - half(z, y - 0.05)) / 0.1)) * n[0],
        l = Math.hypot(n[0], hy, n[1]);
      return [(k * n[0]) / l, -hy / l, n[1] / l];
    };
  // the hull: everything abaft the cut, and under the road forward of it
  if (spent()) yield;
  BANDS.forEach(([a, b, col], j) => {
    const cl = (y, z, zm) => Math.min(Math.max(y, KEEL), zm > CUT ? floor(z) : 1e9);
    const lo = (z, zm) => cl(j >= 5 ? a + sheer(z) : a, z, zm),
      hi = (z, zm) => cl(j >= 4 ? b + sheer(z) : b, z, zm);
    shell(H, STERN, j === 0 ? STEM : CUT, lo, hi, col, j, j === 7 ? SHADE : null);
    if (j === 0) return; // (her bottom, under the ice: the stations will do)
    // …forward of the cut, the bow under the road: every strake runs to its own stem
    const fl = (y, z) => Math.min(Math.max(y, KEEL), floor(z)),
      rl = (z) => fl(j >= 5 ? a + sheer(z) : a, z),
      rh = (z) => fl(j >= 4 ? b + sheer(z) : b, z),
      L = UU.map((u) => onRow(rl, u)),
      Hh = UU.map((u) => onRow(rh, u));
    for (let i = 0; i < NC; i++) {
      if (Hh[i][1] <= L[i][1] + 1e-4 && Hh[i + 1][1] <= L[i + 1][1] + 1e-4) continue;
      const cc = tint(col, plate(Math.floor((L[i][0] + L[i + 1][0]) / 6), j));
      for (const k of [1, -1])
        H.smooth(
          [skinPt(k, L[i]), skinPt(k, L[i + 1]), skinPt(k, Hh[i + 1]), skinPt(k, Hh[i])],
          [skinN(k, L[i]), skinN(k, L[i + 1]), skinN(k, Hh[i + 1]), skinN(k, Hh[i])],
          cc,
        );
    }
  });
  // …her decks: the two side decks, and the floor of the slot (which is the deck amidships, and the top of the fore-foot forward of the cut)
  if (spent()) yield;
  for (let i = 0; i < ZS.length - 1; i++) {
    if (spent(SL[0])) yield;
    const z0 = ZS[i],
      z1 = ZS[i + 1],
      f0 = floor(z0),
      f1 = floor(z1),
      dk = [0.36, 0.37, 0.41],
      fl = [0.25, 0.25, 0.29];
    if (z0 < CUT) {
      const e1 = Math.min(z1, CUT);
      for (const k of [1, -1]) {
        if (spent(SL[1])) yield;
        H.quad(
          [k * SLOT, sheer(z0), z0],
          [k * Math.max(SLOT, half(z0, sheer(z0)) - 0.25), sheer(z0), z0],
          [k * Math.max(SLOT, half(e1, sheer(e1)) - 0.25), sheer(e1), e1],
          [k * SLOT, sheer(e1), e1],
          dk,
          [0, 1, 0],
        );
        // the bulwark's inboard face and its cap
        const b0 = Math.max(SLOT, half(z0, sheer(z0)) - 0.25),
          b1 = Math.max(SLOT, half(e1, sheer(e1)) - 0.25);
        H.quad([k * b0, sheer(z0), z0], [k * b1, sheer(e1), e1], [k * b1, top(e1), e1], [k * b0, top(z0), z0], SHADE, [-k, 0, 0]);
        H.quad([k * b0, top(z0), z0], [k * b1, top(e1), e1], [k * (b1 + 0.25), top(e1), e1], [k * (b0 + 0.25), top(z0), z0], WHITE, [0, 1, 0]);
        // (the walls of the slot, where the road is below the deck, are drawn in strakes with the ship's insides: see WAKE-G2 below)
      }
      H.quad([-SLOT, f0, z0], [SLOT, f0, z0], [SLOT, floor(e1), e1], [-SLOT, floor(e1), e1], fl, [0, 1, 0]);
    }
  }
  {
    // (the top of the fore-foot, forward of the cut: to the same columns as the skin it meets, so no gap opens between them)
    const F = UU.map((u) => onRow((z) => floor(z), u));
    for (let i = 0; i < NC; i++) {
      const [z0, y0] = F[i],
        [z1, y1] = F[i + 1],
        w0 = half(z0, y0),
        w1 = half(z1, y1);
      H.quad([-w0, y0, z0], [w0, y0, z0], [w1, y1, z1], [-w1, y1, z1], [0.25, 0.25, 0.29], [0, 1, 0]);
    }
  }
  // …her transom, either side of the slipway, and the bulkhead the visor shuts against
  if (spent()) yield;
  for (const k of [1, -1]) {
    if (spent(SL[2])) yield;
    for (const [a, b, col] of BANDS) {
      if (spent(SL[3])) yield;
      if (b <= yw) continue;
      const lo = Math.max(a, yw),
        w0 = half(STERN + 0.01, lo),
        w1 = half(STERN + 0.01, b);
      H.quad([k * SLOT, lo, STERN], [k * w0, lo, STERN], [k * w1, b, STERN], [k * SLOT, b, STERN], col, [0, 0, -1]);
    }
    if (k > 0) H.quad([-SLOT, yw, STERN], [SLOT, yw, STERN], [SLOT, floor(STERN), STERN], [-SLOT, floor(STERN), STERN], TAR2, [0, 0, -1]);
    const f = floor(CUT),
      t = top(CUT);
    H.quad([k * SLOT, f, CUT], [k * half(CUT, f), f, CUT], [k * half(CUT, t), t, CUT], [k * SLOT, t, CUT], [0.2, 0.2, 0.24], [0, 0, 1]);
  }
  if (spent()) yield;
  s.add(H.build(), 0xffffff);

  if (spent()) yield;
  yield;
  // THE VISOR: the whole of her bow above the road, in one piece, swung up on its hinge. You drive out under it.
  {
    const V = new Shell(),
      IN = [0.42, 0.2, 0.16],
      EDGE = [0.2, 0.19, 0.22],
      TH = 1.5,
      CEIL = 1.1; // (red lead inside, as the inside of a bow door is)
    // It is a door a metre and a half thick, not a sheet: an outer skin, an inner one, and steel between them wherever an edge shows.
    // HER BOW IS DRAWN ALONG ITS OWN LINES, NOT ALONG THE HULL'S STATIONS. (The owner, 14 December, of the raised tip: "has this
    //  weird really thin part and it flickers as I move.. the top used to look smoother it is the raised up front of the ship but
    //  it has liek weird jagged shapes now at the tip there". What he saw: the hull's stations stand 3 m apart, and each strake
    //  came to the stem at whichever station was next, so the stem was a staircase of slivers and the last 3 m of each side one
    //  flat facet; and the bulwark round the forecastle was a single sheet with nothing behind it. Now every waterline runs to
    //  ITS OWN stem in columns that close up toward it, the plates carry the curve's own normal, and the bulwark and the door are
    //  true thicknesses all the way round the nose.)
    const BW = 0.45, // (the bulwark's thickness)
      dk = [0.36, 0.37, 0.41];
    // the outer skin, strake by strake
    for (let j = 0; j < BANDS.length; j++) {
      if (spent(SL[4])) yield;
      const [a, b, col] = BANDS[j],
        lo = (z) => Math.max(j >= 5 ? a + sheer(z) : a, floor(z)),
        hi = (z) => Math.max(j >= 4 ? b + sheer(z) : b, floor(z)),
        L = UU.map((u) => onRow(lo, u)),
        Hh = UU.map((u) => onRow(hi, u));
      for (let i = 0; i < NC; i++) {
        if (Hh[i][1] <= L[i][1] + 1e-4 && Hh[i + 1][1] <= L[i + 1][1] + 1e-4) continue;
        const cc = tint(col, plate(Math.floor((L[i][0] + L[i + 1][0]) / 6), j));
        for (const k of [1, -1])
          V.smooth(
            [skinPt(k, L[i]), skinPt(k, L[i + 1]), skinPt(k, Hh[i + 1]), skinPt(k, Hh[i])],
            [skinN(k, L[i]), skinN(k, L[i + 1]), skinN(k, Hh[i + 1]), skinN(k, Hh[i])],
            cc,
          );
      }
    }
    if (spent()) yield;
    // the bulwark: its cap, its inboard face, and the forecastle deck inside it
    {
      const O = UU.map((u) => onRow(top, u)),
        ZI = UU.map((u) => CUT + (STEM - BW - CUT) * u),
        XI = ZI.map((z) => inner(z, top(z), BW)),
        nIn = (k, i) => {
          const e = 0.02,
            z = ZI[i],
            dx = i === NC ? -1e6 : (inner(Math.min(z + e, STEM - BW), top(z), BW) - inner(z - e, top(z), BW)) / (Math.min(z + e, STEM - BW) - (z - e)),
            l = Math.hypot(1, dx);
          return [-k / l, 0, dx / l];
        };
      for (let i = 0; i < NC; i++) {
        if (spent(SL[25])) yield;
        const z0 = ZI[i],
          z1 = ZI[i + 1];
        V.quad([-XI[i], sheer(z0), z0], [XI[i], sheer(z0), z0], [XI[i + 1], sheer(z1), z1], [-XI[i + 1], sheer(z1), z1], dk, [0, 1, 0]); // the forecastle deck
        for (const k of [1, -1]) {
          V.quad(skinPt(k, O[i]), skinPt(k, O[i + 1]), [k * XI[i + 1], top(z1), z1], [k * XI[i], top(z0), z0], WHITE, [0, 1, 0]);
          V.smooth(
            [
              [k * XI[i], sheer(z0), z0],
              [k * XI[i + 1], sheer(z1), z1],
              [k * XI[i + 1], top(z1), z1],
              [k * XI[i], top(z0), z0],
            ],
            [nIn(k, i), nIn(k, i + 1), nIn(k, i + 1), nIn(k, i)],
            SHADE,
          );
        }
      }
    }
    if (spent()) yield;
    // the inside of the door: its red skin a metre and a half in from the plating, the underside of the forecastle, and the
    // steel between the two skins along its bottom edge
    const cy = (z) => Math.max(floor(z), sheer(z) - CEIL),
      hi2 = (z, y) => inner(z, y, TH);
    {
      const ZC = UU.map((u) => CUT + (STEM - TH - CUT) * u),
        XC = ZC.map((z) => hi2(z, cy(z)));
      // (at the level of the road her stem is further aft than at the deck, so the red skin's foot stops short of its head: it
      //  has columns of its own. Run to the deck's length, its foot stood out through the plating as a fan of slivers.)
      let zf = STEM - TH;
      for (let q = 0; q < 12; q++) zf = stem(floor(zf)) - TH;
      const ZF = UU.map((u) => CUT + (zf - CUT) * u),
        XF = ZF.map((z) => hi2(z, floor(z))),
        nIn = (k, i, yOf, X, Z) => {
          const z = Z[i],
            zb = Math.min(z + 0.03, Z[NC]),
            dx = i === NC ? -1e6 : (hi2(zb, yOf(zb)) - hi2(z - 0.03, yOf(z - 0.03))) / (zb - (z - 0.03)),
            l = Math.hypot(1, dx);
          return X[i] <= 1e-4 ? [0, 0, -1] : [-k / l, 0, dx / l];
        };
      for (let i = 0; i < NC; i++) {
        if (spent(SL[26])) yield;
        const z0 = ZC[i],
          z1 = ZC[i + 1];
        V.quad([-XC[i], cy(z0), z0], [XC[i], cy(z0), z0], [XC[i + 1], cy(z1), z1], [-XC[i + 1], cy(z1), z1], tint(IN, 0.8), [0, -1, 0]); // the underside of the forecastle
        if (XC[i] <= 1e-4 && XC[i + 1] <= 1e-4) continue;
        for (const k of [1, -1])
          V.smooth(
            [
              [k * XF[i], floor(ZF[i]), ZF[i]],
              [k * XF[i + 1], floor(ZF[i + 1]), ZF[i + 1]],
              [k * XC[i + 1], cy(z1), z1],
              [k * XC[i], cy(z0), z0],
            ],
            [nIn(k, i, floor, XF, ZF), nIn(k, i + 1, floor, XF, ZF), nIn(k, i + 1, cy, XC, ZC), nIn(k, i, cy, XC, ZC)],
            tint(IN, plate(Math.floor(z0 / 6), 3)),
          );
      }
      // …the bottom edge, from the plating in to the red skin (and solid steel across the nose, where the two sides have met)
      const F = UU.map((u) => onRow(floor, u));
      for (let i = 0; i < NC; i++)
        for (const k of [1, -1])
          V.quad(skinPt(k, F[i]), skinPt(k, F[i + 1]), [k * XF[i + 1], floor(ZF[i + 1]), ZF[i + 1]], [k * XF[i], floor(ZF[i]), ZF[i]], EDGE, [0, -1, 0]);
      // a ring frame every six metres: a web a quarter of a metre thick standing 1.1 m in from the skin on each side, and a beam
      // under the forecastle joining the two. (They were single sheets, and from under the door they read as dark slivers.)
      const FT = 0.125,
        WEB = tint(IN, 0.8),
        FACE = tint(IN, 0.68);
      for (let z0 = CUT + 3; z0 < STEM - TH - 4; z0 += 6) {
        if (spent(SL[26])) yield;
        const f0 = floor(z0),
          c0 = cy(z0);
        if (hi2(z0, c0) < 2.4) break;
        const xo = (y) => hi2(z0, y) + 0.12, // (its root is let into the skin)
          xi = (y) => Math.max(0, hi2(z0, y) - 1.1);
        for (const k of [1, -1]) {
          for (let y = f0; y < c0 - 0.01; y += 2) {
            const y1 = Math.min(c0, y + 2);
            for (const [dz, out] of [
              [-FT, -1],
              [FT, 1],
            ])
              V.quad([k * xo(y), y, z0 + dz], [k * xi(y), y, z0 + dz], [k * xi(y1), y1, z0 + dz], [k * xo(y1), y1, z0 + dz], WEB, [0, 0, out]);
            V.quad([k * xi(y), y, z0 - FT], [k * xi(y), y, z0 + FT], [k * xi(y1), y1, z0 + FT], [k * xi(y1), y1, z0 - FT], FACE, [-k, 0, 0]);
          }
          V.quad([k * xo(f0), f0, z0 - FT], [k * xo(f0), f0, z0 + FT], [k * xi(f0), f0, z0 + FT], [k * xi(f0), f0, z0 - FT], FACE, [0, -1, 0]);
        }
        const xb = xi(c0),
          yb = c0 - 0.7;
        for (const [dz, out] of [
          [-FT, -1],
          [FT, 1],
        ])
          V.quad([-xb, yb, z0 + dz], [xb, yb, z0 + dz], [xb, c0 + 0.02, z0 + dz], [-xb, c0 + 0.02, z0 + dz], WEB, [0, 0, out]);
        V.quad([-xb, yb, z0 - FT], [xb, yb, z0 - FT], [xb, yb, z0 + FT], [-xb, yb, z0 + FT], FACE, [0, -1, 0]);
      }
    }
    // the after edge: the face that shuts against the bulkhead, all the way round
    {
      const z = CUT,
        f = floor(z),
        c = sheer(z) - CEIL,
        t = top(z);
      for (const k of [1, -1]) {
        if (spent(SL[5])) yield;
        for (let y = f; y < c - 0.01; y += 2.4) {
          if (spent(SL[6])) yield;
          const y1 = Math.min(c, y + 2.4);
          V.quad([k * half(z, y), y, z], [k * hi2(z, y), y, z], [k * hi2(z, y1), y1, z], [k * half(z, y1), y1, z], EDGE, [0, 0, -1]);
        }
        V.quad([k * hi2(z, c), c, z], [k * half(z, c), c, z], [k * half(z, t), t, z], [k * inner(z, t, BW), t, z], EDGE, [0, 0, -1]);
        V.quad([0, c, z], [k * hi2(z, c), c, z], [k * inner(z, t, BW), sheer(z), z], [0, sheer(z), z], EDGE, [0, 0, -1]);
      }
    }
    s.add(V.hinge(LIFT, HINGE).build(), 0xffffff);
    // (things that ride on it are put through the same turn)
    const c = Math.cos(LIFT),
      sn = Math.sin(LIFT),
      at = (y, z) => [HINGE[0] + (y - HINGE[0]) * c - (z - HINGE[1]) * sn, HINGE[1] + (y - HINGE[0]) * sn + (z - HINGE[1]) * c];
    for (const k of [1, -1]) {
      if (spent(SL[7])) yield;
      // the arms it swings on, the rams that push it, and a lamp on each corner of the mouth
      const [ay, az] = at(sheer(CUT) + 1.3, CUT + 1),
        len = Math.hypot(ay - HINGE[0], az - HINGE[1]);
      s.beam(1.6, 1.8, len + 2, k * 20.5, (ay + HINGE[0]) / 2, (az + HINGE[1]) / 2, YEL, Math.atan2(-(ay - HINGE[0]), az - HINGE[1]));
      const [ry, rz] = at(sheer(108) + 0.5, 108),
        by = sheer(70) + 1,
        bz = 70,
        rl = Math.hypot(ry - by, rz - bz),
        ra = Math.atan2(-(ry - by), rz - bz);
      s.beam(1.5, 1.5, rl * 0.55, k * 23.6, by + (ry - by) * 0.28, bz + (rz - bz) * 0.28, STEEL, ra);
      s.beam(0.8, 0.8, rl * 0.5, k * 23.6, by + (ry - by) * 0.75, bz + (rz - bz) * 0.75, 0xc8ccd4, ra);
      s.box(3, 2.2, 3.6, k * 23.6, sheer(70), 70, DSTEEL);
      const [ly, lz] = at(floor(CUT) + 1.2, CUT + 0.6);
      g.ball(0.7, k * (half(CUT, floor(CUT)) - 1.2), ly, lz, AMBER, 1, 1, 1, 6);
      const [my, mz] = at(sheer(126) + 3, 126);
      if (k > 0) {
        s.cyl(0.2, 0.3, 9, 0, my - 1, mz, STEEL, 5);
        g.ball(0.6, 0, my + 8.4, mz, BEACON, 1, 1, 1, 6);
      }
    }
  }
  // the hinge towers and the girder across them, over the road
  if (spent()) yield;
  for (const k of [1, -1]) {
    if (spent(SL[8])) yield;
    const y0 = sheer(HINGE[1]),
      hh = HINGE[0] - y0,
      x = k * 20.5,
      bl = Math.hypot(hh, 11);
    s.box(1.7, hh + 1.2, 1.7, x, y0, HINGE[1], STEEL);
    s.beam(1.3, 1.3, bl, x, y0 + hh / 2, HINGE[1] - 5.5, STEEL, Math.atan2(-hh, 11));
    s.box(4.4, 1.0, 14, x, y0, HINGE[1] - 5, DSTEEL);
    s.beam(0.6, 0.6, 5.6, x, y0 + hh * 0.5, HINGE[1] - 2.7, STEEL);
    s.cyl(1.7, 1.7, 3.4, x, HINGE[0], HINGE[1], DSTEEL, 10, 0, Math.PI / 2);
    s.box(0.26, 7, 0.26, x, HINGE[0] + 1.2, HINGE[1], STEEL);
  }
  if (spent()) yield;
  s.beam(46, 1.6, 1.6, 0, HINGE[0] + 0.2, HINGE[1], STEEL);
  if (spent()) yield;
  for (let x = -18; x <= 18; x += 6) {
    if (spent(SL[27])) yield;
    g.box(1.6, 0.4, 0.3, x, HINGE[0] - 1, HINGE[1] + 0.9, AMBER);
  }
  // black and yellow round the mouth and round the slipway
  if (spent()) yield;
  for (const [z, f, dir] of [
    [CUT + 0.06, floor(CUT), 1],
    [STERN - 0.06, floor(STERN), -1],
  ]) {
    if (spent(SL[28])) yield;
    for (const k of [1, -1]) {
      if (spent()) yield;
      for (let y = f + 0.4, q = 0; y < sheer(z) + 0.6; y += 1.5, q++)
        s.beam(1.5, 1.05, 0.1, k * (SLOT + 1), y + 0.55, z, q % 2 ? YEL : HTAR, 0, 0, k * dir * 0.5);
      g.ball(0.55, k * (SLOT + 1), sheer(z) + 2.2, z, AMBER, 1, 1, 1, 6);
      s.cyl(0.16, 0.2, 2, k * (SLOT + 1), sheer(z) + 0.2, z - dir * 0.3, STEEL, 5);
    }
  }

  if (spent()) yield;
  yield;
  // ── THE SHIP'S WORKING INSIDE, WHERE THE ROAD RUNS THROUGH HER (round 12, WAKE-G2) ──
  // The review on the card: "inside the ship the walls either side are flat white with rows of glowing rectangles and flat yellow
  // panels above ... two big plain grey slab walls stand either side of the road: both read as untextured boxes at speed". The
  // coordinator: make it read as the inside of a working icebreaker. So, where the road runs down her slipway between the walls
  // of the slot (her own hull cut open, seen from inside): her FRAMES, every 2.4 m and a deep web frame every third, each with its
  // face plate; her plating in strakes, a seam between each; the pipe runs along her side on brackets (fire main red, sea water
  // green, a grey service line), passing through the webs as pipes do; a CATWALK of grating along each wall with its rail, on
  // knees, where there is headroom over the road; watertight DOORS onto it; and CAGED LAMPS along it, each throwing a pool of
  // warm light on the plating round it (the plating painted lighter there: the pool is part of the wall). On the houses' faces
  // toward the road: frames round the lit windows, pilasters at the plate butts, the walkway's rail, doors at the deck with a
  // caged lamp over each, downpipes. The under-bridge lamps get their housings and guards; the funnels their plate seams.
  if (spent()) yield;
  const WALL = [0.3, 0.31, 0.35],
    FRAME = [0.25, 0.26, 0.3],
    GRATE = [0.2, 0.2, 0.22],
    RAIL = 0xe0b020,
    FIRE = [0.55, 0.09, 0.07],
    SEA = [0.13, 0.33, 0.2],
    SERV = [0.42, 0.44, 0.47],
    DOOR = [0.2, 0.22, 0.26],
    LEAF = [0.34, 0.36, 0.41],
    LAMPG = [3.4, 2.4, 1.2];
  /** A pool of lamplight on a wall that faces -k (the plane x = px), centred at (cy, cz): a fan whose middle is the warm lit colour
   *  and whose rim is the wall's own, so it shades off into the plating; 2 cm proud of it. */
  const pool = (px, cy, cz, k, R, wall, hot) => {
    const n = 14,
      P = [px, cy, cz],
      N = [-k, 0, 0],
      C = [...hot],
      I = [],
      mid = [0, 1, 2].map((i) => wall[i] * 0.45 + hot[i] * 0.55);
    for (const [rr, col] of [
      [0.45, mid],
      [1, wall],
    ])
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.2832;
        P.push(px, cy + Math.sin(a) * R * rr * 0.85, cz + Math.cos(a) * R * rr);
        N.push(-k, 0, 0);
        C.push(...col);
      }
    const tri = (a, b, c) => (k > 0 ? I.push(a, b, c) : I.push(a, c, b));
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      tri(0, 1 + i, 1 + j);
      tri(1 + i, 1 + n + i, 1 + n + j);
      tri(1 + i, 1 + n + j, 1 + j);
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
    geo.setAttribute('normal', new BufferAttribute(new Float32Array(N), 3));
    geo.setAttribute('color', new BufferAttribute(new Float32Array(C), 3));
    geo.setIndex(I);
    d.add(geo, 0xffffff);
  };
  /** A caged bulkhead lamp on a wall facing -k at (px, y, z): a back plate, a glass globe lit inside, a guard of four bars and two
   *  hoops, a cap; with its pool of light on the wall when `wall` is given. */
  const cagedLamp = (px, y, z, k, wall) => {
    const x = px - k * 0.04;
    d.box(0.06, 0.42, 0.3, x, y - 0.21, z, DSTEEL);
    const cx = px - k * 0.24;
    d.add(new Geo().cyl(0.15, 0.15, 0.06, 0, -0.27, 0, DSTEEL, 8).cyl(0.17, 0.14, 0.08, 0, 0.19, 0, DSTEEL, 8).build(), 0xffffff, cx, y, z);
    d.beam(0.2, 0.06, 0.06, px - k * 0.12, y + 0.2, z, DSTEEL);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * 6.2832 + 0.785;
      d.box(0.022, 0.46, 0.022, cx + Math.cos(a) * 0.15, y - 0.24, z + Math.sin(a) * 0.15, DSTEEL);
    }
    d.torus(0.15, 0.014, cx, y - 0.05, z, DSTEEL, Math.PI / 2, 0, 6.2832, 10);
    d.torus(0.15, 0.014, cx, y + 0.1, z, DSTEEL, Math.PI / 2, 0, 6.2832, 10);
    g.ball(0.11, cx, y - 0.02, z, LAMPG, 1, 1.3, 1, 8);
    if (wall) pool(px - k * 0.02, y - 0.2, z, k, 2.6, wall, [0.95, 0.78, 0.5]);
  };
  /** A watertight door in a wall facing -k, its sill at y: frame with rounded head, leaf, six dogs, a hand wheel, a sign over it. */
  const wtDoor = (px, y, z, k, sign = true) => {
    d.box(0.12, 2.15, 1.15, px - k * 0.04, y, z, DOOR);
    d.box(0.1, 1.75, 0.82, px - k * 0.12, y + 0.18, z, LEAF);
    d.box(0.14, 0.18, 1.15, px - k * 0.06, y - 0.02, z, DOOR); // (the coaming it is stepped over)
    for (const dz of [-0.47, 0.47]) for (const dy of [0.45, 1.05, 1.6]) d.box(0.1, 0.07, 0.12, px - k * 0.19, y + dy, z + dz, DSTEEL);
    d.torus(0.16, 0.022, px - k * 0.2, y + 1.05, z, DSTEEL, 0, Math.PI / 2, 6.2832, 12);
    if (!sign) return;
    d.box(0.04, 0.3, 0.62, px - k * 0.02, y + 2.2, z, WHITE); // (its plate: who may go in)
    d.box(0.03, 0.08, 0.66, px - k * 0.045, y + 2.08, z, YEL);
  };
  // the walls of the slot: plating in strakes with their seams, then the frames, pipes, catwalk, doors and lamps
  {
    const BAND = 2.0,
      HW = new Shell();
    for (let i = 0; i < ZS.length - 1; i++) {
      if (spent(SL[42])) yield;
      const z0 = ZS[i],
        z1 = Math.min(ZS[i + 1], CUT);
      if (z0 >= CUT) break;
      const f0 = floor(z0),
        f1 = floor(z1),
        t0 = sheer(z0),
        t1 = sheer(z1);
      if (t0 - f0 < 0.05 && t1 - f1 < 0.05) continue;
      for (const k of [1, -1])
        for (let b = 0; b < 8; b++) {
          // (band b: from deck - (b+1)*BAND to deck - b*BAND, cut off at the slot's floor)
          const h0 = t0 - b * BAND,
            h1 = t1 - b * BAND,
            l0 = Math.max(f0, h0 - BAND),
            l1 = Math.max(f1, h1 - BAND);
          if (h0 <= f0 && h1 <= f1) break;
          const col = tint(WALL, plate(i, b)),
            x = k * (SLOT - 0.01);
          HW.quad([x, l0, z0], [x, l1, z1], [x, Math.max(l1, h1), z1], [x, Math.max(l0, h0), z0], col, [-k, 0, 0]);
          // the seam at its foot: a welded strap a hand wide, standing proud
          if (l0 > f0 + 0.05 && l1 > f1 + 0.05) {
            const len = Math.hypot(z1 - z0, l1 - l0);
            d.beam(0.04, 0.07, len + 0.02, k * (SLOT - 0.03), (l0 + l1) / 2, (z0 + z1) / 2, FRAME, -Math.atan2(l1 - l0, z1 - z0));
          }
        }
    }
    // frames, every 2.4 m from the transom forward, a deep web every third
    let n = 0;
    for (let z = STERN + 1.4; z < CUT - 0.5; z += 2.4, n++) {
      if (spent(SL[43])) yield;
      const f = floor(z),
        top = sheer(z),
        h = top - f;
      if (h < 0.8) continue;
      const deep = n % 3 === 0,
        w = deep ? 0.75 : 0.42;
      for (const k of [1, -1]) {
        d.box(w, h + 0.03, 0.18, k * (SLOT - w / 2 + 0.03), f, z, FRAME);
        d.box(0.05, h + 0.03, deep ? 0.6 : 0.42, k * (SLOT - w - 0.0), f, z, DSTEEL); // (its face plate)
        if (deep) d.box(w - 0.1, 0.5, 0.06, k * (SLOT - w / 2), top - 1.2, z + 0.12, FRAME); // (a bracket at the deck's edge)
      }
    }
    // pipe runs: where the wall stands high enough for them, along it at a fixed depth under the deck, on brackets at the frames
    const RUNS = [
      [0.5, 0.16, FIRE, 0.95],
      [0.82, 0.12, SEA, 0.95],
      [1.08, 0.09, SERV, 0.9],
      [5.2, 0.14, SEA, 0.95],
      [5.55, 0.1, FIRE, 0.9],
    ];
    for (const [dep, r, col, off] of RUNS) {
      if (spent(SL[44])) yield;
      let za = null;
      const end = (zb) => {
        if (za !== null && zb - za > 3)
          for (const k of [1, -1]) {
            const y = (z) => sheer(z) - dep,
              ya = y(za),
              yb = y(zb),
              len = Math.hypot(zb - za, yb - ya);
            d.cyl(r, r, len, k * (SLOT - off), (ya + yb) / 2, (za + zb) / 2, col, 8, Math.PI / 2 - Math.atan2(yb - ya, zb - za), 0);
            // the brackets, at each frame along the run; a flange every 6 m
            for (let z = STERN + 1.4; z < zb; z += 2.4)
              if (z > za + 0.3) d.box(off - 0.4, 0.08, 0.1, k * (SLOT - 0.4 - (off - 0.4) / 2), y(z) - r - 0.08, z + 0.15, DSTEEL);
            for (let z = za + 3; z < zb - 1; z += 6) d.cyl(r + 0.04, r + 0.04, 0.08, k * (SLOT - off), y(z), z, col, 8, Math.PI / 2, 0);
          }
        za = null;
      };
      for (let z = STERN + 0.5; z < CUT - 0.5; z += 1) {
        const ok = sheer(z) - dep - r > floor(z) + 2.6; // (clear of the road and the cars by a metre and a half and more)
        if (ok && za === null) za = z;
        if (!ok && za !== null) end(z - 1);
      }
      end(CUT - 0.5);
    }
    // the catwalk, its knees and rail, with doors onto it and caged lamps over it, where the wall is high enough
    const CW = 3.4; // (its grating 3.4 m under the deck)
    let za = null;
    const walk = (zb) => {
      if (za === null || zb - za < 6) return (za = null);
      const y = (z) => sheer(z) - CW,
        L = zb - za,
        zm = (za + zb) / 2,
        ym = (y(za) + y(zb)) / 2,
        tilt = -Math.atan2(y(zb) - y(za), L);
      for (const k of [1, -1]) {
        d.beam(1.3, 0.08, L, k * (SLOT - 0.7), ym, zm, GRATE, tilt);
        d.beam(0.03, 0.16, L, k * (SLOT - 1.34), ym + 0.06, zm, GRATE, tilt); // (the toe plate)
        for (const dy of [0.55, 1.05]) d.beam(0.05, 0.05, L, k * (SLOT - 1.32), ym + dy, zm, RAIL, tilt);
        for (let z = za + 0.2; z < zb; z += 1.2) d.box(0.05, 1.08, 0.05, k * (SLOT - 1.32), y(z), z, RAIL);
        for (let z = STERN + 1.4; z < zb; z += 2.4) if (z > za) d.beam(0.08, 1.3, 0.1, k * (SLOT - 0.55), y(z) - 0.5, z - 0.12, FRAME, 0, 0, k * 0.78);
        // midway between frames (m counts the bays from the transom): a door every sixth bay, a lamp every second, never the same
        for (let m = 0; ; m++) {
          const z = STERN + 2.6 + 2.4 * m;
          if (z >= zb - 1) break;
          if (z < za + 1) continue;
          if (m % 6 === 2) wtDoor(k * SLOT, y(z) + 0.04, z, k);
          if (m % 2 === 1) cagedLamp(k * SLOT, y(z) + 1.75, z, k, tint(WALL, 1)); // (under the pipe runs, so they stand in its light)
        }
      }
      za = null;
    };
    for (let z = STERN + 0.5; z < CUT - 0.5; z += 1) {
      const ok = sheer(z) - CW > floor(z) + 5.2; // (headroom over the road: five metres and more)
      if (ok && za === null) za = z;
      if (!ok && za !== null) walk(z - 1);
    }
    walk(CUT - 0.5);
    // where the wall is too low for the catwalk, lamps on it under the deck's edge all the same
    for (let z = STERN + 2.6 + 2.4; z < CUT - 1; z += 4.8) {
      const f = floor(z),
        top = sheer(z);
      if (top - CW > f + 5.2 || top - f < 3.6) continue;
      for (const k of [1, -1]) cagedLamp(k * SLOT, top - 1.75, z, k, tint(WALL, 1));
    }
    s.add(HW.build(), 0xffffff);
  }
  // THE HOUSES: one each side of the road, two decks of house and four of tower, and the bridge across the pair of them
  // (each lit window in its frame: a dark surround a hand proud of the plating, the glass standing in it)
  const win = (x, y, z0, z1, k, step = 3.4, w = 1.5, h = 1.0) => {
    for (let z = z0 + step / 2; z < z1; z += step) {
      g.box(0.16, h, w, x + k * 0.04, y, z, ((z * 3) | 0) % 7 === 0 ? [0.5, 0.42, 0.3] : WARM);
      d.box(0.08, h + 0.28, w + 0.28, x + k * 0.02, y - 0.14, z, HTAR);
    }
  };
  if (spent()) yield;
  const winX = (z, y, x0, x1, dir, step = 3.2) => {
    for (let x = x0 + step / 2; x < x1; x += step) {
      g.box(1.5, 1.0, 0.16, x, y, z + dir * 0.04, WARM);
      d.box(1.78, 1.28, 0.08, x, y - 0.14, z + dir * 0.02, HTAR);
    }
  };
  if (spent()) yield;
  for (const k of [1, -1]) {
    if (spent(SL[9])) yield;
    const xi = k * 17.6,
      xo = k * 30.8,
      xc = (xi + xo) / 2,
      w = Math.abs(xo - xi);
    s.box(w, 7, 72, xc, 0, -44, HWHITE);
    s.box(w + 1.6, 0.35, 73.6, xc, 7, -44, DECK);
    s.box(w + 1.2, 0.3, 73, xc, 3.4, -44, 0xd8d6d2);
    for (const y of [1.4, 4.8]) {
      if (spent(SL[10])) yield;
      win(xo, y, -80, -8, k);
      win(xi, y, -80, -8, -k);
    }
    winX(-8, 4.8, Math.min(xi, xo) + 0.6, Math.max(xi, xo) - 0.6, 1);
    winX(-80, 4.8, Math.min(xi, xo) + 0.6, Math.max(xi, xo) - 0.6, -1);
    // rail round the house top
    for (let z = -80; z <= -8; z += 4) {
      if (spent(SL[29])) yield;
      for (const x of [xi, xo]) s.box(0.12, 1.1, 0.12, x + Math.sign(x) * (x === xo ? 0.5 : -0.5) * k * k, 7.35, z, STEEL);
    }
    for (const x of [xi - k * 0.5, xo + k * 0.5]) {
      if (spent(SL[30])) yield;
      s.box(0.1, 0.1, 72, x, 8.4, -44, STEEL);
    }
    // her face toward the road (WAKE-G2): pilasters at the plate butts, a pipe run under the walkway, the walkway's rail, and
    // doors at the deck with a caged lamp over each (in the gaps between the windows, every other one a door or a pilaster)
    for (let m = 0; m < 21; m++) {
      if (spent(SL[29])) yield;
      const z = -80 + 3.4 * (m + 1);
      if (m % 6 === 3) {
        wtDoor(xi, 0.02, z, k, false);
        cagedLamp(xi, 2.62, z, k, null);
      } else if (m % 2 === 0) d.box(0.22, 7.0, 0.32, xi - k * 0.09, 0, z, 0xe2e0da);
    }
    d.cyl(0.09, 0.09, 72, xi - k * 0.3, 3.25, -44, SERV, 8, Math.PI / 2, 0);
    d.cyl(0.06, 0.06, 72, xi - k * 0.3, 3.08, -44, FIRE, 6, Math.PI / 2, 0);
    for (let z = -79; z <= -9; z += 3.4) d.box(0.34, 0.06, 0.08, xi - k * 0.17, 2.96, z, DSTEEL);
    for (let z = -79.6; z <= -8.4; z += 1.6) d.box(0.05, 1.05, 0.05, xi - k * 0.55, 3.7, z, STEEL);
    for (const dy of [0.55, 1.02]) d.box(0.05, 0.05, 72, xi - k * 0.55, 3.7 + dy, -44, STEEL);
    // the tower, each deck set in a little from the one below, with a walkway round it
    for (let d = 0; d < 4; d++) {
      if (spent(SL[11])) yield;
      const tw = w - 1.6 - d * 0.5,
        tz = 30 - d * 1.4,
        y = 7.35 + d * 3;
      s.box(tw, 3, tz, xc - k * 0.3, y, -27 - d * 0.4, HWHITE);
      s.box(tw + 1.8, 0.24, tz + 1.8, xc - k * 0.3, y + 2.9, -27 - d * 0.4, DECK);
      win(xc - k * 0.3 + (k * tw) / 2, y + 1.1, -27 - d * 0.4 - tz / 2 + 1, -27 - d * 0.4 + tz / 2 - 1, k, 2.8, 1.3, 0.9);
      win(xc - k * 0.3 - (k * tw) / 2, y + 1.1, -27 - d * 0.4 - tz / 2 + 1, -27 - d * 0.4 + tz / 2 - 1, -k, 2.8, 1.3, 0.9);
      winX(-27 - d * 0.4 + tz / 2, y + 1.1, xc - k * 0.3 - tw / 2 + 0.8, xc - k * 0.3 + tw / 2 - 0.8, 1, 2.8);
      winX(-27 - d * 0.4 - tz / 2, y + 1.1, xc - k * 0.3 - tw / 2 + 0.8, xc - k * 0.3 + tw / 2 - 0.8, -1, 2.8);
    }
    // THE FUNNEL: raked, oval, yellow, with her two red bands and a black top; the pipes stand out of it
    {
      const fx = k * 24.2,
        fz = -62,
        rk = -0.14;
      // (WAKE-G2: from the road it was a flat yellow drum. Now its plating shows: a welded seam round it every three metres,
      //  standing proud, soot down from the top, and the ladder up its inboard side to the whistle platform)
      const fun = new Geo(),
        fr = (y) => 4.2 - (0.9 * y) / 22;
      for (const y of [3, 6.2, 9.4, 17.6]) fun.cyl(fr(y) + 0.035, fr(y + 0.12) + 0.035, 0.12, 0, y, 0, 0xd49a1c, 14);
      for (let y = 0.6; y < 18.5; y += 0.42) fun.box(0.7, 0.05, 0.05, -k * (fr(y) + 0.2), y, 0, DSTEEL, Math.PI / 2);
      for (const dz of [-0.36, 0.36]) fun.beam(0.06, 18.4, 0.06, -k * (fr(9.3) + 0.22), 9.3, dz, DSTEEL, 0, 0, k * 0.04);
      fun.box(1.6, 0.1, 1.4, -k * (fr(18.6) + 0.6), 18.6, 0, DSTEEL);
      d.add(fun.build(), 0xffffff, fx, 7.3, fz, rk, 0, 0, 1, 1, 1.55);
      s.add(
        new Geo()
          .cyl(3.3, 4.2, 22, 0, 0, 0, YEL, 14, 0, 0, 0xc89a40)
          .cyl(3.7, 3.77, 1.5, 0, 12.4, 0, FRED, 14)
          .cyl(3.59, 3.65, 1.5, 0, 15.2, 0, FRED, 14)
          .cyl(3.36, 3.48, 3.0, 0, 19.2, 0, HTAR, 14)
          .cyl(1.1, 1.1, 3, -0.2, 21.6, 0.9, DSTEEL, 8)
          .cyl(0.7, 0.7, 2.4, 0.4, 21.6, -1.6, DSTEEL, 7)
          .build(),
        0xffffff,
        fx,
        7.3,
        fz,
        rk,
        0,
        0,
        1,
        1,
        1.55,
      );
      s.box(8, 2.2, 13, fx, 7.3, fz + 0.5, 0xd8d6d2);
      g.ball(0.5, fx, 31, fz - 4.6, BEACON, 1, 1, 1, 6);
      for (const a of [-1, 1]) {
        if (spent(SL[31])) yield;
        s.beam(0.16, 0.16, 17, fx + a * 4.6, 16, fz + 3.5, STEEL, 0.5, 0, a * 0.26);
      }
    }
    // lifeboats in their davits along the outboard side
    for (const z of [-74, -64, -50]) {
      if (spent(SL[12])) yield;
      s.ball(1.5, xo + k * 2.3, 9.6, z, ORANGE, 1, 0.95, 2.5, 8);
      s.box(2.2, 1.0, 3.2, xo + k * 2.3, 10.2, z, ORANGE);
      s.box(1.7, 0.5, 2.2, xo + k * 2.3, 11.2, z, HWHITE);
      for (const dz of [-2.6, 2.6]) {
        s.beam(0.3, 5.2, 0.3, xo + k * 0.9, 9.8, z + dz, STEEL, 0, 0, -k * 0.34);
        s.beam(2.6, 0.3, 0.3, xo + k * 2.0, 12.3, z + dz, STEEL);
        s.beam(0.08, 1.2, 0.08, xo + k * 2.6, 11.7, z + dz, HTAR);
      }
    }
    // ventilators, a winch and the bitts on the after deck; hatches and a crane forward
    for (const z of [-92, -100]) {
      if (spent(SL[13])) yield;
      s.cyl(0.7, 0.8, 2.6, k * 27, 0, z, HWHITE, 8);
      s.ball(1.15, k * 27, 3.1, z, HWHITE, 1, 0.8, 1, 8);
      s.cyl(0.9, 0.9, 0.3, k * 27, 2.9, z + 0.8, FRED, 8, Math.PI / 2);
    }
    for (const z of [-118, -126]) {
      if (spent(SL[32])) yield;
      for (const dx of [-1, 1]) s.cyl(0.5, 0.6, 1.3, k * (26 + dx * 1.2), 0, z, DSTEEL, 7);
    }
    for (const [z, wd] of [
      [14, 11],
      [34, 11],
      [56, 9.5],
    ]) {
      if (spent(SL[14])) yield;
      s.box(wd, 1.5, 14, k * (17.8 + wd / 2 + 0.6), sheer(z), z, 0x8a3a30);
      s.box(wd + 0.5, 0.3, 14.5, k * (17.8 + wd / 2 + 0.6), sheer(z) + 1.5, z, 0x9c4438);
      for (let q = -5; q <= 5; q += 2.5) s.box(wd + 0.6, 0.5, 0.3, k * (17.8 + wd / 2 + 0.6), sheer(z) + 1.6, z + q, 0x6e2c26);
    }
    {
      const cz = 24,
        cx = k * 29.6;
      s.cyl(1.3, 1.6, 9, cx, 0, cz, YEL, 10);
      s.box(3.6, 3, 4.4, cx, 9, cz, HWHITE);
      g.box(0.14, 1.1, 3, cx - k * 1.84, 10.2, cz, WARM);
      const bl = 30,
        ba = 0.5,
        by = 11.4 + (Math.sin(ba) * bl) / 2,
        bz = cz + 1 + (Math.cos(ba) * bl) / 2;
      s.beam(1.1, 1.1, bl, cx - k * 1.2, by, bz, YEL, -ba, 0, 0);
      s.beam(0.5, 0.5, bl * 0.9, cx - k * 1.2, by + 1.2, bz - 1, STEEL, -ba - 0.05);
      const ty = 11.4 + Math.sin(ba) * bl,
        tz = cz + 1 + Math.cos(ba) * bl;
      s.box(0.1, 9, 0.1, cx - k * 1.2, ty - 9, tz, HTAR);
      s.box(0.9, 1.3, 0.5, cx - k * 1.2, ty - 10.2, tz, DSTEEL);
      g.ball(0.35, cx - k * 1.2, ty + 0.8, tz, BEACON, 1, 1, 1, 5);
    }
    // snow that has lain since autumn: against the houses and the bulwarks
    for (const [x, z, r, sd] of [
      [23.5, -84, 3.4, 3],
      [29, 2, 4.2, 5],
      [30.2, 44, 3.4, 8],
      [23.5, 66, 3.0, 11],
      [30, -108, 4.4, 14],
      [23, -120, 3, 17],
      [28.6, 80, 3.2, 21],
    ]) {
      if (spent(SL[33])) yield;
      s.rock(r, k * x, sheer(z) + 0.1, z, SNOW, 1.5, 0.3, 1.9, sd + (k > 0 ? 0 : 40), 1, 0.3, ICE);
    }
    s.rock(2.2, xc, 7.5, -62, SNOW, w / 5.6, 0.16, 5, 31 + (k > 0 ? 0 : 9), 1, 0.25, ICE);
    // her side: scuttles lit in two rows, a rubbing strake, and the anchor in its pocket
    for (let z = -98; z <= 46; z += 6) {
      if (spent(SL[15])) yield;
      if (z < -46 || z > 12) g.box(0.14, 0.8, 0.8, k * (HB + 0.05), -6.4, z, WARM);
      if (((z / 6) | 0) % 2 === 0) g.box(0.14, 0.7, 0.7, k * (HB + 0.05), -14.4, z + 2, WARM);
    }
    s.box(0.5, 0.6, 148, k * (HB + 0.2), -11.8, -26, DSTEEL);
    {
      const z = 66,
        x = k * (half(z, -5) + 0.3);
      s.box(0.5, 3.4, 3.2, x, -7.6, z, DSTEEL, k * -0.3);
      s.beam(0.4, 3, 0.4, x + k * 0.35, -6.2, z, STEEL);
      s.beam(0.4, 0.4, 2.6, x + k * 0.35, -7.6, z, STEEL, 0, k * -0.3);
    }
    // her name, both sides, in white a man could stand up in
    {
      const word = 'STALWART',
        px = 0.72,
        z0 = k > 0 ? 6 : -6 - (word.length * 6 - 1) * px;
      [...word].forEach((ch, n) =>
        FONT[ch].forEach((row, r) =>
          [...row].forEach((bit, cI) => {
            if (bit === '#') s.box(0.12, px, px, k * (HB + 0.06), -5.2 - (r + 1) * px + 1.0, k > 0 ? z0 - (n * 6 + cI) * px : z0 + (n * 6 + cI) * px, HWHITE);
          }),
        ),
      );
    }
    // navigation lights on the bridge wings
    g.ball(0.5, k * 34.6, 21.4, -22, k > 0 ? STBD : PORT, 1, 1, 1, 6);
  }
  // the bridge: right across her, over the road, glass the whole way round and a wing out over each side
  if (spent()) yield;
  {
    const y = 19.6,
      z = -27;
    s.box(64, 0.6, 15, 0, y - 0.6, z, DECK);
    s.box(58, 4.2, 11, 0, y, z, HWHITE);
    s.box(66, 0.5, 14, 0, y + 4.2, z, 0xd8d6d2);
    s.box(70, 1.2, 4, 0, y, z + 2, HWHITE);
    for (let x = -27.6; x <= 27.6; x += 2.4) {
      if (spent(SL[16])) yield;
      g.beam(2.0, 1.7, 0.16, x, y + 2.6, z + 5.56, WARM, 0.2);
      g.box(2.0, 1.5, 0.16, x, y + 1.9, z - 5.56, WARM);
    }
    for (const k of [1, -1]) {
      if (spent(SL[35])) yield;
      for (let q = -4; q <= 4; q += 2.6) {
        if (spent(SL[34])) yield;
        g.box(0.16, 1.5, 2.0, k * 29.06, y + 1.9, z + q, WARM);
      }
    }
    // under it, over the road: the girders it stands on, and the lamps that light the deck
    for (const q of [-4.5, 0, 4.5]) {
      if (spent(SL[36])) yield;
      s.box(35, 1.4, 0.7, 0, y - 2, z + q, DSTEEL);
    }
    for (let x = -15; x <= 15; x += 5) {
      if (spent(SL[37])) yield;
      s.beam(0.5, 0.5, 10.4, x, y - 1.6, z, STEEL, 0, ((x / 5) | 0) % 2 ? 0.5 : -0.5);
    }
    for (const x of [-9, -3, 3, 9]) {
      if (spent(SL[39])) yield;
      for (const q of [-4.5, 4.5]) {
        if (spent(SL[38])) yield;
        g.box(2.6, 0.24, 0.5, x, y - 2.3, z + q, COLD);
        d.box(2.9, 0.16, 0.72, x, y - 2.08, z + q, DSTEEL); // (its housing, and the guard bars under the glass)
        for (const dq of [-0.18, 0, 0.18]) d.box(2.7, 0.04, 0.03, x, y - 2.36, z + q + dq, DSTEEL);
      }
    }
    // the mast: four legs, two yards, the scanners and a crow's nest, and her light at the truck
    for (const a of [-1, 1]) {
      if (spent(SL[41])) yield;
      for (const c of [-1, 1]) {
        if (spent(SL[40])) yield;
        s.beam(0.34, 22.4, 0.34, a * 1.5, y + 15.8, z + c * 1.5, STEEL, -c * 0.06, 0, a * 0.06);
      }
    }
    for (let q = 0; q < 6; q++) {
      if (spent(SL[17])) yield;
      const yy = y + 6 + q * 3.2,
        hw = 2.3 - q * 0.33;
      for (const a of [-1, 1]) {
        if (spent(SL[18])) yield;
        s.beam(0.18, 0.18, hw * 2.2, a * hw, yy, z, STEEL, (q % 2 ? 1 : -1) * 0.6);
        s.beam(hw * 2.2, 0.18, 0.18, 0, yy, z + a * hw, STEEL, 0, 0, (q % 2 ? 1 : -1) * 0.6);
      }
    }
    s.box(15, 0.3, 0.3, 0, y + 14, z, STEEL);
    s.box(9, 0.3, 0.3, 0, y + 19, z, STEEL);
    s.cyl(1.9, 1.5, 1.6, 0, y + 9.4, z, HWHITE, 9);
    s.box(5.4, 0.5, 0.8, 0, y + 16.2, z + 1.2, HWHITE, 0.5);
    s.box(3.6, 0.4, 0.6, 0, y + 21.2, z - 0.8, HWHITE, -0.9);
    for (const a of [-1, 1]) {
      if (spent(SL[19])) yield;
      s.cyl(0.05, 0.08, 6, a * 7, y + 14.2, z, HTAR, 4);
      g.ball(0.3, a * 7.4, y + 14.5, z, COLD, 1, 1, 1, 5);
    }
    s.rock(2.2, 0, y + 4.75, z - 2, SNOW, 9, 0.14, 1.7, 77, 1, 0.25, ICE);
    s.cyl(0.14, 0.2, 5, 0, y + 27, z, STEEL, 5);
    g.ball(0.7, 0, y + 32.4, z, BEACON, 1, 1, 1, 6);
    g.ball(0.4, 0, y + 24.2, z + 1.8, COLD, 1, 1, 1, 5);
    // searchlights on the wings, turned on the road
    for (const k of [1, -1]) {
      if (spent(SL[20])) yield;
      s.cyl(0.9, 0.9, 1.2, k * 26, y + 5.3, z + 4, DSTEEL, 8, 1.2, 0);
      g.cyl(0.74, 0.74, 0.1, k * 26, y + 5.0, z + 4.62, COLD, 8, 1.2, 0);
      s.box(0.4, 1, 0.4, k * 26, y + 4.2, z + 4, STEEL);
    }
  }
  // dressed overall: signal flags from the truck down to the hinge towers and to the stern, made fast at both ends
  if (spent()) yield;
  {
    const F = new Shell(),
      COLS = [0xd8392c, 0xf4b62a, 0xf6f4f0, 0x2a9a9a, 0xff9ec4, 0x2b4fa8],
      mast = [0, 19.6 + 31.6, -27];
    for (const end of [
      [20.5, HINGE[0] + 8, HINGE[1]],
      [-20.5, HINGE[0] + 8, HINGE[1]],
      [26.5, 7, STERN + 2],
      [-26.5, 7, STERN + 2],
    ]) {
      if (spent(SL[21])) yield;
      const dx = end[0] - mast[0],
        dy = end[1] - mast[1],
        dz = end[2] - mast[2],
        L = Math.hypot(dx, dy, dz),
        n = Math.floor(L / 3.1);
      let prev = null;
      for (let q = 0; q <= n; q++) {
        if (spent(SL[22])) yield;
        const t = q / n,
          sag = -Math.sin(t * Math.PI) * L * 0.045,
          p = [mast[0] + dx * t, mast[1] + dy * t + sag, mast[2] + dz * t];
        if (prev) {
          const out = [dz, 0, -dx],
            dn = (v, h) => [v[0], v[1] - h, v[2]],
            col = COLS[(q * 5 + (end[0] > 0 ? 0 : 3)) % 6]
              .toString(16)
              .padStart(6, '0')
              .match(/../g)
              .map((h) => (parseInt(h, 16) / 255) ** 2.2);
          F.quad(prev, p, dn(p, 0.1), dn(prev, 0.1), TAR, out, TAR);
          if (q > 1 && q < n) {
            const a = [prev[0] + (p[0] - prev[0]) * 0.18, prev[1] + (p[1] - prev[1]) * 0.18 - 0.1, prev[2] + (p[2] - prev[2]) * 0.18],
              b = [prev[0] + (p[0] - prev[0]) * 0.82, prev[1] + (p[1] - prev[1]) * 0.82 - 0.1, prev[2] + (p[2] - prev[2]) * 0.82];
            F.quad(a, b, dn(b, 1.5), dn(a, 1.5), col, out, col);
          }
        }
        prev = p;
      }
    }
    for (const k of [1, -1]) {
      if (spent(SL[42])) yield;
      s.cyl(0.14, 0.2, 7, k * 26.5, 0, STERN + 2, STEEL, 5);
    }
    s.add(F.build(), 0xffffff);
  }
  // the helicopter deck on the port quarter (and what came on the last ship before the ice: still lashed down to starboard)
  if (spent()) yield;
  {
    const x = -24,
      z = -112,
      y = 6.4;
    s.cyl(7.8, 7.4, 0.5, x, y, z, GREEN, 8);
    s.torus(5.0, 0.22, x, y + 0.54, z, HWHITE, Math.PI / 2, 0, Math.PI * 2, 20);
    s.box(0.5, 0.06, 4.2, x - 1.5, y + 0.5, z, HWHITE);
    s.box(0.5, 0.06, 4.2, x + 1.5, y + 0.5, z, HWHITE);
    s.box(3, 0.06, 0.5, x, y + 0.5, z, HWHITE);
    for (let a = 0; a < 8; a++) {
      if (spent(SL[23])) yield;
      const ca = Math.cos(a * 0.785 + 0.39),
        sa = Math.sin(a * 0.785 + 0.39);
      g.ball(0.22, x + ca * 7.5, y + 0.6, z + sa * 7.5, a % 2 ? AMBER : STBD, 1, 1, 1, 5);
    }
    for (const [ax, az] of [
      [-4, -5],
      [4, -5],
      [-4, 5],
      [4, 5],
    ]) {
      if (spent(SL[43])) yield;
      s.box(0.5, y, 0.5, x + ax, 0, z + az, STEEL);
    }
    for (const az of [-5, 5]) {
      if (spent(SL[44])) yield;
      s.beam(10.2, 0.3, 0.3, x, y * 0.5, z + az, STEEL, 0, 0, 0.68).beam(10.2, 0.3, 0.3, x, y * 0.5, z + az, STEEL, 0, 0, -0.68);
    }
    // THE CONTAINERS (round 13, WAKE-H16; the GPU review after round 12: "flat-coloured boxes with faint ribbing, no doors,
    // corner castings or labels"). Each a forty-foot box as they are: a frame of corner posts and rails with a casting at each
    // corner; its sides and front of corrugated sheet (a trapezoid every 0.36 m, real faces, so the light falls in stripes);
    // at the fore end two doors in a frame, each with two locking bars and their handles and keepers, hinges, the rubber seal
    // dark round them, the safety-approval plate and the box's number; on each side the owner's mark on a white panel near the
    // top; rust bleeding down from the top rail and the castings; snow on the roof. Between tiers the twistlocks; lashing rods
    // from the deck to the upper boxes' bottom corners. The plain box is the solid (it casts the shadow); the sheet, frame and
    // fittings are the ship's `detail` (no shadow of their own: the start line sees this deck).
    const BOX = [0xb8352a, 0x2a8a8a, 0xd8a028, 0x2b4fa8, 0xd8682a],
      RUST = 0x6a3a26,
      CW = 2.44,
      CH = 2.59,
      CL = 12.19;
    const container = (bx, by, bz, ci, top) => {
      const col = BOX[ci],
        hx = CW / 2,
        hz = CL / 2;
      // the shell (shadow), a few centimetres inside the sheet
      s.box(CW - 0.12, CH - 0.06, CL - 0.12, bx, by + 0.03, bz, col);
      // the sheet: two sides and the after end. (Round 14, JOB 1: each side was a trapezoid every 0.36 m in real faces, 264
      //  triangles a side; seen from the road and the grid the pressing reads as faint stripes either way. Now a `ribs` decal on
      //  the shell's face between the posts, 4 triangles a side, its pitch 0.39 m: the light still falls in stripes.)
      const SW = CL - 0.36,
        SH = CH - 0.32,
        sx = hx - 0.06; // (the shell's face)
      for (const k of [-1, 1]) d.decal('ribs', SW, SH, bx + k * sx, by + 0.16 + SH / 2, bz, { n: [k, 0, 0], rep: [Math.round(SW / SH), 1], col });
      d.decal('ribs', CW - 0.3, SH, bx, by + 0.16 + SH / 2, bz - (hz - 0.06), { n: [0, 0, -1], rep: [1, 1], col });
      // the frame: four corner posts, the top and bottom rails along the sides, the rails across the ends
      for (const kx of [-1, 1])
        for (const kz of [-1, 1]) {
          d.box(0.17, CH, 0.17, bx + kx * (hx - 0.085), by, bz + kz * (hz - 0.085), col);
          // the corner castings, top and bottom, grey where the paint has gone from them
          for (const y of [by, by + CH - 0.13]) d.box(0.2, 0.13, 0.2, bx + kx * (hx - 0.09), y, bz + kz * (hz - 0.09), 0x5a5652);
        }
      for (const kx of [-1, 1]) {
        d.box(0.14, 0.16, CL - 0.3, bx + kx * (hx - 0.07), by, bz, col);
        d.box(0.14, 0.12, CL - 0.3, bx + kx * (hx - 0.07), by + CH - 0.12, bz, col);
        // rust bleeding down from the top rail, in three runs
        for (const q of [-3.7, 0.9, 4.2]) d.box(0.02, 0.5 + Math.abs(q) * 0.06, 0.16, bx + kx * (hx - 0.05), by + CH - 0.62 - Math.abs(q) * 0.06, bz + q, RUST); // (proud of the shell's face by a centimetre)
        // the owner's mark: a white panel near the top at the door end, the letters on it
        // (the box's code, four letters and six figures, narrow and close as painted, not squares: squares read as windows)
        // (round 14: the ten letters were ten dark boxes, 120 triangles, and read as a row of little windows; now a `stencil4` decal,
        //  two lines of figures painted on the panel, 4 triangles)
        d.box(0.06, 0.46, 2.9, bx + kx * (hx - 0.04), by + CH - 0.8, bz + hz - 1.85, 0xeceae4);
        d.decal('stencil4', 2.56, 0.32, bx + kx * (hx - 0.01), by + CH - 0.57, bz + hz - 1.85, { n: [kx, 0, 0], rep: [2, 1], col: 0x22252c });
      }
      for (const kz of [-1, 1]) {
        d.box(CW - 0.3, 0.16, 0.14, bx, by, bz + kz * (hz - 0.07), col);
        d.box(CW - 0.3, 0.22, 0.14, bx, by + CH - 0.22, bz + kz * (hz - 0.07), col);
      }
      // the doors at the fore end (toward the road as it comes aft along the deck): two leaves proud of the shell, the seal dark round them
      const zd = bz + hz - 0.06;
      d.box(CW - 0.32, CH - 0.42, 0.04, bx, by + 0.18, zd - 0.01, 0x1a1a1e); // (the seal, behind the leaves)
      for (const k of [-1, 1]) {
        const xc = bx + k * (CW / 4 - 0.06);
        d.box(CW / 2 - 0.22, CH - 0.5, 0.06, xc, by + 0.22, zd + 0.05, col);
        // the leaf's own ribs (three pressed bands across)
        for (const y of [0.55, 1.3, 2.05]) d.box(CW / 2 - 0.3, 0.1, 0.04, xc, by + y, zd + 0.075, col);
        // two locking bars on each leaf, with their keepers top and bottom and a handle
        for (const dx of [-0.26, 0.26]) {
          d.cyl(0.028, 0.028, CH - 0.3, xc + dx, by + 0.15, zd + 0.12, 0x8a8c90, 5);
          for (const y of [0.24, CH - 0.32]) d.box(0.12, 0.1, 0.08, xc + dx, by + y, zd + 0.1, 0x6a6c70);
          d.box(0.06, 0.48, 0.06, xc + dx + 0.07, by + 1.05, zd + 0.17, 0x8a8c90, 0, 0, 0.35);
        }
        // the hinges on the outer edge
        for (const y of [0.3, 1.0, 1.7, 2.3]) d.box(0.1, 0.14, 0.1, bx + k * (hx - 0.2), by + y, zd + 0.08, 0x5a5652);
      }
      d.box(0.36, 0.22, 0.02, bx - CW / 4, by + 1.6, zd + 0.085, 0xd8d6d0); // (the safety-approval plate)
      d.box(0.9, 0.18, 0.02, bx + CW / 4, by + CH - 0.5, zd + 0.085, 0xeceae4); // (the box's number)
      // the snow on the roof (lying in the dish, over the rails' tops)
      s.box(CW - 0.1, 0.09, CL - 0.2, bx, by + CH - 0.02, bz, SNOW);
      // twistlocks under the castings where it stands on another
      if (by > 0) for (const kx of [-1, 1]) for (const kz of [-1, 1]) d.box(0.14, 0.08, 0.2, bx + kx * (hx - 0.09), by - 0.04, bz + kz * (hz - 0.09), 0x2a2a2e);
      // lashing rods across each end of the stack, from the deck up to the upper box's bottom castings
      if (top)
        for (const kz of [-1, 1])
          for (const kx of [-1, 1]) d.beam(0.035, 3.27, 0.035, bx + kx * (hx - 0.09 - 0.95), by - 1.27, bz + kz * (hz + 0.05), 0x9a9ca0, 0, 0, -kx * 0.62);
    };
    [
      [20.4, 0, -122, 0],
      [20.4, 2.6, -122, 1],
      [24, 0, -122, 2],
      [27.6, 0, -122, 3],
      [27.6, 2.6, -122, 4],
      [22.2, 0, -108, 3],
      [22.2, 2.6, -108.6, 0],
      [25.8, 0, -108, 1],
    ].forEach(([bx, by, bz, c]) => container(bx, by, bz, c, by > 0));
  }
  if (spent()) yield;
  const funnels = [1, -1].map((k) => [k * 24.2, 7.3 + 24.5, -62 - 3.4]);
  if (spent()) yield;
  yield;
  const solid = s.build();
  if (spent()) yield;
  yield;
  const glow = g.build();
  if (spent()) yield;
  // (the fittings apart: drawn into no shadow map. Measured on the card: in her one mesh they cost the start line a hundred thousand
  //  triangles, her whole length being drawn into the shadow cascades from three hundred metres behind the grid)
  const detail = d.build();
  if (spent()) yield;
  return { solid, glow, detail, funnels };
}
