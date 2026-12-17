// THE INTERCEPTOR: the space fighter parked on Solstice's fort and carrier (`jet`) and on the Dreadnought fleet's carrier
// (`fighter`, and `fighterfly` on patrol).
//
// The owner, 12 December: "the fighter jets could be spacey", then, of the first one built (a white dart): it did not have
// the feel he was after: he wants a craft of that family (broad, low, grey, military, plainly a space fighter), "similar not
// a copy", "I wanted forward swept wings .. they are cool", "the wings should be angled downward toward the ground", and of
// a second try with a narrow body and tall fins: "design 1 was closer .. you simply changed too much". So: the first design
// (one broad blended skin from tip to tip, thick through the middle and thin at the tips, a slot drive in the stern, a small
// fin canted out over each tip) with its outer wings SWEPT FORWARD and LEANING DOWN to their tips. The leading edge runs back
// from a spade nose to the shoulders and then forward along each wing; the trailing edge runs forward from the drive block
// all the way to the tip. Gunmetal over a dark heat-shield belly, a signal belt across each wing. A faceted canopy of dark
// glass on a sill with its frame, a dorsal spine back to the drive, radiator slats either side of it. THE DRIVE is a wide
// slot in an eight-sided housing with a vernier bell each side: cold with a dull line of heat when she is parked; in flight
// the slot is white and throws a flat tongue of flame, and the verniers burn. A thruster pod on each wingtip with its
// running light, attitude jets by the nose, two stores under each wing, marker lamps along the leading edges.
// HER GEAR: three legs with skids, each folding forward into a bay in her belly between two doors. Parked (`gear`): the
// bays open, the doors hanging; in flight: the doors shut flush, nothing below her skin but their seams. "I intend to have
// these flying around later so consider how the landing gear can tick up clean too and how engines would look when on."
// Nose to -z (`flip`: to +z), y = 0 the ground under her skids; 12.8 m across, 14.5 m long.
import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Quaternion,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';

export const INTERCEPTOR = {
  solstice: {
    hull: 0x717a86,
    hull2: 0x626b77,
    belt: 0xd8343a,
    belly: 0x2a2c33,
    dark: 0x3b424d,
    steel: 0x8b97a3,
    glass: 0x141c26,
    mark: 0xfdf8ee,
    drive: [0.7, 1.7, 3.6],
    idle: [0.1, 0.26, 0.6],
    plume: [0.32, 0.6, 1.0],
    form: [0.5, 1.5, 1.9],
  },
  fleet: {
    hull: 0x5c636c,
    hull2: 0x4f565f,
    belt: 0xb8322a,
    belly: 0x1f2126,
    dark: 0x343a42,
    steel: 0x7c858f,
    glass: 0x10151c,
    mark: 0xe6e0d2,
    drive: [3.2, 0.7, 2.7],
    idle: [0.5, 0.1, 0.42],
    plume: [1.0, 0.3, 0.86],
    form: [1.9, 0.6, 1.7],
    // (her skin is painted, not bare plate: bare plate shows mostly the sky it reflects, and the anchorage's sky light was cut
    //  2.3 to 0.8 on 16 December by the night rule, so the fighters went dark; paint takes the sun. The owner, 17 December: "I
    //  have trouble seeing the fighters in dreadnaught .. a old screenshot I had shows they used to pick up light from the sun")
    skin: 'paint',
  },
};
const W = 6.4, // (half her span)
  Y0 = 1.86; // (the middle of her skin on the centreline, parked)
const lerp = (a, b, t) => a + (b - a) * t,
  tab = (T) => (u) => {
    if (u <= T[0][0]) return T[0][1];
    for (let i = 1; i < T.length; i++) if (u <= T[i][0]) return lerp(T[i - 1][1], T[i][1], (u - T[i - 1][0]) / (T[i][0] - T[i - 1][0]));
    return T[T.length - 1][1];
  };
// across the span, u = 0 at the centreline and 1 at the tip: where the leading and trailing edges are, how thick she is, how high
const LE = tab([
    [0, -8.0],
    [0.03, -7.4],
    [0.1, -6.0],
    [0.2, -4.0],
    [0.38, -0.6],
    [1, -2.6],
  ]),
  TE = tab([
    [0, 6.3],
    [0.2, 6.3],
    [0.38, 3.6],
    [1, -0.2],
  ]),
  TH = tab([
    [0, 1.5],
    [0.2, 1.22],
    [0.38, 0.55],
    [1, 0.2],
  ]),
  // (her wings lean DOWN to their tips from the body's sides)
  YC = (u) => Y0 - (u > 0.2 ? (1.1 * (u - 0.2)) / 0.8 : 0),
  // …and along the chord, c = 0 at the leading edge and 1 at the trailing: how much of that thickness there is
  VAL = tab([
    [0, 0],
    [0.05, 0.4],
    [0.14, 0.68],
    [0.35, 1],
    [0.65, 0.85],
    [0.9, 0.4],
    [1, 0.1],
  ]);
const CH = [0, 0.05, 0.14, 0.35, 0.65, 0.9, 1];
const top = (x, z) => {
    const u = Math.min(1, Math.abs(x) / W);
    return YC(u) + 0.6 * TH(u) * VAL(Math.max(0, Math.min(1, (z - LE(u)) / (TE(u) - LE(u)))));
  },
  bot = (x, z) => {
    const u = Math.min(1, Math.abs(x) / W);
    return YC(u) - 0.4 * TH(u) * VAL(Math.max(0, Math.min(1, (z - LE(u)) / (TE(u) - LE(u)))));
  };
// A SKIN through rows of points (each row the same number): smooth, and turned so that it faces the way `ny` says (up, down)
// or, with `nz`, aft
const skin = (rows, ny, nz = 0, ctr = null) => {
  const n = rows[0].length,
    pos = [],
    idx = [];
  for (const r of rows) for (const p of r) pos.push(p[0], p[1], p[2]);
  for (let j = 0; j < rows.length - 1; j++)
    for (let i = 0; i < n - 1; i++) {
      const a = j * n + i,
        b = a + 1,
        c = a + n,
        d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const nor = g.attributes.normal;
  let sum = 0;
  // (`ctr`: a closed tube round the line through this point along z: it faces away from that line)
  for (let k = 0; k < nor.count; k++)
    sum += ctr ? nor.getX(k) * (pos[k * 3] - ctr[0]) + nor.getY(k) * (pos[k * 3 + 1] - ctr[1]) : nor.getY(k) * ny + nor.getZ(k) * nz;
  if (sum < 0) {
    for (let k = 0; k < idx.length; k += 3) {
      const t = idx[k + 1];
      idx[k + 1] = idx[k + 2];
      idx[k + 2] = t;
    }
    g.setIndex(idx);
    g.computeVertexNormals();
  }
  return g;
};
const box = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => {
  const g = new BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  if (rz) g.rotateZ(rz);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return g;
};
const ball = (sx, sy, sz, x, y, z, ws = 8, hs = 6) => {
  const g = new SphereGeometry(1, ws, hs);
  g.scale(sx, sy, sz);
  g.translate(x, y, z);
  return g;
};
// a round bar from one point to another (r at the first end, r2 at the second)
const bar = (a, b, r, seg = 6, r2 = r) => {
  const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    len = d.length(),
    g = new CylinderGeometry(r2, r, len, seg);
  g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.divideScalar(len)));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return g;
};
// a flat piece cut to an outline [z, y] and given a thickness (through x, half each side)
const fin = (outline, thick) => {
  const g = new ExtrudeGeometry(new Shape(outline.map(([z, y]) => new Vector2(z, y))), { depth: thick, bevelEnabled: false, steps: 1, curveSegments: 1 });
  g.translate(0, 0, -thick / 2);
  g.rotateY(-Math.PI / 2); // (the outline's z along z, its thickness along x)
  return g;
};

/** @param o far: the distant version; gear: parked on her legs (false: in flight, drives alight); pal: her colours; flip: nose to +z */
export function interceptor(s, g, o = {}) {
  const far = !!o.far,
    gear = o.gear !== false,
    C = typeof o.pal === 'object' ? o.pal : INTERCEPTOR[o.pal || 'solstice'],
    lit = !!g && !far,
    S = (geo, col) => {
      if (o.flip) geo.rotateY(Math.PI);
      s.add(geo, col);
    },
    G = (geo, col) => {
      if (!lit) return geo.dispose();
      if (o.flip) geo.rotateY(Math.PI);
      g.add(geo, col);
    };
  // ── THE SKIN ──────────────────────────────────────────────────────────────
  // (a row of points across the chord at each station of the span; the upper skin in panels of two greys with the belt across
  //  each wing, the belly in one, and the blunt trailing edge)
  const row = (su, from, to, side) => {
    const u = Math.abs(su),
      x = su * W,
      le = LE(u),
      te = TE(u),
      r = [];
    for (let i = from; i <= to; i++) r.push([x, YC(u) + side * (side > 0 ? 0.6 : 0.4) * TH(u) * VAL(CH[i]), lerp(le, te, CH[i])]);
    return r;
  };
  const span = (u0, u1) => {
    const all = far
      ? [-1, -0.8, -0.58, -0.5, -0.38, -0.2, -0.1, 0, 0.1, 0.2, 0.38, 0.5, 0.58, 0.8, 1]
      : [-1, -0.8, -0.58, -0.5, -0.38, -0.3, -0.2, -0.1, -0.03, 0, 0.03, 0.1, 0.2, 0.3, 0.38, 0.5, 0.58, 0.8, 1];
    return all.filter((u) => u >= u0 - 1e-6 && u <= u1 + 1e-6);
  };
  const SKIN = C.skin || 'metal';
  s.surf(SKIN);
  for (const [u0, u1, col] of [
    [-1, -0.8, C.hull2],
    [-0.8, -0.58, C.hull],
    [-0.58, -0.5, C.belt],
    [-0.5, -0.2, C.hull2],
    [-0.2, 0.2, C.hull],
    [0.2, 0.5, C.hull2],
    [0.5, 0.58, C.belt],
    [0.58, 0.8, C.hull],
    [0.8, 1, C.hull2],
  ]) {
    if (col === C.belt) s.surf('paint');
    S(
      skin(
        span(u0, u1).map((u) => row(u, 0, 6, 1)),
        1,
      ),
      col,
    );
    if (col === C.belt) s.surf(SKIN);
  }
  s.surf('iron');
  S(
    skin(
      span(-1, 1).map((u) => row(u, 0, 6, -1)),
      -1,
    ),
    C.belly,
  );
  S(
    skin(
      span(-1, 1).map((u) => [row(u, 6, 6, 1)[0], row(u, 6, 6, -1)[0]]),
      0,
      1,
    ),
    C.dark,
  );
  // ── WHAT RIDES ON HER BACK ────────────────────────────────────────────────
  // the canopy: dark glass in facets on a steel sill, a frame over it, the pilot's lamp inside
  s.surf('metal');
  S(ball(0.74, 0.16, 2.05, 0, top(0, -3.5) - 0.02, -3.5, far ? 6 : 10, 4), C.steel);
  s.surf('iron');
  S(ball(0.6, 0.52, 1.85, 0, top(0, -3.5) + 0.02, -3.5, 6, 4), C.glass);
  if (!far) {
    s.surf('metal');
    for (const z of [-4.35, -3.3, -2.4]) {
      // (a hoop of the frame over the glass, the shape of the glass where it stands)
      const f = Math.sqrt(Math.max(0, 1 - ((z + 3.5) / 1.85) ** 2)),
        hoop = new TorusGeometry(0.6 * f + 0.012, 0.035, 4, 8, Math.PI);
      hoop.scale(1, 0.52 / 0.6, 1);
      hoop.translate(0, top(0, -3.5) + 0.02, z);
      S(hoop, C.dark);
    }
    for (const k of [-1, 1]) G(box(0.04, 0.04, 1.7, k * 0.72, top(0, -3.5) + 0.08, -3.5), [0.4, 1.3, 1.6]);
  }
  // the spine, back to the drive
  s.surf('metal');
  S(ball(0.5, 0.36, 3.3, 0, top(0, 1.8) - 0.02, 1.9, far ? 6 : 8, 4), C.hull);
  // radiator slats either side of it, dull red along their roots
  if (!far)
    for (const k of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const z = 2.6 + i * 0.34,
          x = k * 1.45;
        s.surf('iron');
        S(box(1.1, 0.07, 0.2, x, top(x, z) + 0.05, z, -0.35), C.dark);
        if (i % 2 === 0) G(box(1.0, 0.03, 0.05, x, top(x, z) + 0.035, z + 0.16), [1.1, 0.32, 0.1]);
      }
  // ── THE DRIVE ─────────────────────────────────────────────────────────────
  // an armoured block in the stern with the slot in it, a steel lip round the slot, a vernier bell each side
  {
    const y = YC(0) + 0.08;
    // (the housing: eight-sided, growing out of her back and belly from ahead of the trailing edge to the slot's frame)
    const ring = (z, w, h) => {
      const c = Math.min(w, h) * 0.45,
        r = [
          [w - c, h],
          [w, h - c],
          [w, -h + c],
          [w - c, -h],
          [-w + c, -h],
          [-w, -h + c],
          [-w, h - c],
          [-w + c, h],
        ].map(([px, py]) => [px, y + py, z]);
      r.push(r[0]);
      return r;
    };
    s.surf('metal');
    S(skin([ring(3.9, 0.8, 0.2), ring(5.0, 1.2, 0.38), ring(6.0, 1.3, 0.43), ring(6.7, 1.3, 0.43)], 0, 0, [0, y]), C.dark);
    // the slot: a steel lip round it, vanes across it, dark inside
    for (const k of [-1, 1]) {
      S(box(2.62, 0.1, 0.5, 0, y + k * 0.38, 6.62), C.hull2);
      S(box(0.1, 0.86, 0.5, k * 1.26, y, 6.62), C.hull2);
      if (!far) S(box(0.08, 0.6, 0.34, k * 0.42, y, 6.66), C.dark);
    }
    s.surf('iron');
    S(box(2.4, 0.62, 0.06, 0, y, 6.72), 0x0c0d10);
    // (cold: a dull line of the drive's own colour low in the slot. Alight: the slot full of it from side to side with a white
    //  core. What comes OUT of it is not modelled here: it is the game's engine exhaust, render/Plume.js, hung on the craft
    //  where it flies: see `interceptorPlumes`. The owner, of flame tongues modelled here: "low effort and unfinished, why
    //  is it just some polygon cones? it even is clipping through the engines".)
    if (gear) G(box(2.2, 0.1, 0.05, 0, y - 0.2, 6.77), C.idle);
    else {
      G(box(2.36, 0.56, 0.05, 0, y, 6.77), C.drive);
      G(box(2.2, 0.2, 0.05, 0, y, 6.79), [3.4, 3.3, 3.5]);
    }
    // a vernier bell each side of the housing
    for (const k of [-1, 1]) {
      const bell = new CylinderGeometry(0.36, 0.24, 0.8, far ? 6 : 10);
      bell.rotateX(Math.PI / 2);
      bell.translate(k * 1.5, y - 0.02, 5.9);
      s.surf('metal');
      S(bell, C.steel);
      const disc = new CylinderGeometry(0.3, 0.3, 0.04, far ? 6 : 10);
      disc.rotateX(Math.PI / 2);
      disc.translate(k * 1.5, y - 0.02, 6.3);
      s.surf('iron');
      S(disc, 0x0c0d10);
      const glow = new CylinderGeometry(gear ? 0.1 : 0.26, gear ? 0.1 : 0.26, 0.04, 8);
      glow.rotateX(Math.PI / 2);
      glow.translate(k * 1.5, y - 0.02, 6.33);
      G(glow, gear ? C.idle : C.drive);
    }
  }
  // ── HER TIPS AND HER FINS ─────────────────────────────────────────────────
  for (const k of [-1, 1]) {
    const x = k * W,
      y = YC(1),
      zt = (LE(1) + TE(1)) / 2;
    // the thruster pod that closes the tip, its jets, its running light (red to port, green to starboard) and a white one aft
    s.surf('metal');
    S(ball(0.34, 0.32, 1.75, x, y, zt, far ? 6 : 8, far ? 4 : 6), C.dark);
    if (!far) {
      s.surf('iron');
      for (const [dy, dz] of [
        [0.3, -0.6],
        [-0.3, -0.6],
        [0.3, 0.8],
        [-0.3, 0.8],
      ])
        S(bar([x, y + dy * 0.7, zt + dz], [x + k * 0.12, y + dy * 1.25, zt + dz], 0.09, 5, 0.12), 0x0c0d10);
    }
    G(box(0.14, 0.14, 0.3, x + k * 0.26, y, zt - 1.0), k > 0 ? [0.5, 3.0, 0.9] : [3.2, 0.3, 0.2]);
    G(box(0.12, 0.12, 0.12, x, y, zt + 1.72), [2.6, 2.4, 2.0]);
    // a small fin over each tip, canted up and out, its root let into the skin
    const fx = k * (W - 0.5),
      f = fin(
        [
          [-2.1, -0.08],
          [0.15, -0.08],
          [0.65, 0.95],
          [-0.75, 0.95],
        ],
        0.12,
      );
    f.rotateZ(-k * 0.5);
    f.translate(fx, top(fx, -1.0) + 0.02, 0);
    s.surf('metal');
    S(f, C.hull);
  }
  // ── HER FORMATION LIGHTS ──────────────────────────────────────────────────
  // (so that she can be seen at night: the owner, "I really cannot see our fighters here at all at night". Strips of soft
  //  light let into her skin, as craft that fly together in the dark carry: one down each side of her nose, one along each
  //  wing's upper skin inboard of the belt and one outboard, one on each side of the spine, and one up each fin)
  if (lit)
    for (const k of [-1, 1]) {
      const strip = (u0, z0, u1, z1, w = 0.09) => {
        const x0 = k * u0 * W,
          x1 = k * u1 * W,
          a = [x0, top(x0, z0) + 0.012, z0],
          b = [x1, top(x1, z1) + 0.012, z1],
          len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
          geo = new BoxGeometry(w, 0.025, len);
        geo.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()));
        geo.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
        G(geo, C.form);
      };
      strip(0.1, -5.6, 0.16, -3.7);
      strip(0.26, 0.6, 0.46, 0.9);
      strip(0.62, 0.1, 0.9, -0.9);
      strip(0.22, 3.6, 0.22, 5.4, 0.07);
      G(box(0.05, 0.4, 0.9, k * (W - 0.5) + k * 0.24, top(k * (W - 0.5), -1.0) + 0.42, -0.55, 0, 0, -k * 0.5), C.form);
    }
  // ── UNDER HER ─────────────────────────────────────────────────────────────
  // two stores on pylons under each wing
  for (const k of [-1, 1])
    for (const [u, z] of [
      [0.44, 1.3],
      [0.72, 0.0],
    ]) {
      const x = k * u * W,
        yb = bot(x, z);
      s.surf('metal');
      S(box(0.14, 0.34, 1.1, x, yb - 0.12, z), C.dark);
      S(ball(0.2, 0.2, 1.2, x, yb - 0.44, z - 0.1, far ? 5 : 7, 4), C.steel);
      if (!far) {
        s.surf('paint');
        const band = new CylinderGeometry(0.2, 0.2, 0.14, 7);
        band.rotateX(Math.PI / 2);
        band.translate(x, yb - 0.44, z - 0.55);
        S(band, C.belt); // (a band of the belt's colour round its shoulder)
      }
    }
  // attitude jets either side of the nose, and marker lamps along the leading edges
  if (!far)
    for (const k of [-1, 1]) {
      s.surf('iron');
      S(box(0.3, 0.14, 0.5, k * 0.62, top(k * 0.62, -5.6) + 0.02, -5.6), 0x0c0d10);
      for (const u of [0.32, 0.52, 0.72, 0.9])
        G(box(0.12, 0.07, 0.3, k * u * W, YC(u) + 0.02, LE(u) + 0.12, 0, k * Math.atan2(0.04 * W, LE(u + 0.02) - LE(u - 0.02))), [3.0, 1.1, 0.25]);
      s.surf('paint');
      S(box(0.16, 0.02, 0.9, k * 0.78, top(k * 0.78, -1.3) + 0.012, -1.3), C.mark); // (a chevron of her number's colour on each shoulder)
    }
  // ── HER GEAR ──────────────────────────────────────────────────────────────
  // (each leg folds forward into a bay between two doors. Down: the bay open and dark, the doors hanging either side of it,
  //  the leg, its drag strut and its skid. Up: the doors shut flush with her belly: only their seams show.)
  for (const [x, z, len] of [
    [0, -4.9, 1.0],
    [-2.2, 2.6, 1.5],
    [2.2, 2.6, 1.5],
  ]) {
    const yb = bot(x, z),
      bl = len + 0.5; // (the bay's length: the leg lies in it, skid and all)
    if (!gear) {
      if (far) continue;
      s.surf('metal');
      for (const k of [-1, 0, 1]) S(box(0.03, 0.02, bl, x + k * 0.3, bot(x + k * 0.3, z - 0.4) - 0.006, z - 0.4), C.dark);
      for (const dz of [-bl / 2, bl / 2]) S(box(0.63, 0.02, 0.03, x, bot(x, z - 0.4 + dz) - 0.006, z - 0.4 + dz), C.dark);
      continue;
    }
    s.surf('iron');
    S(box(0.56, 0.05, bl, x, yb + 0.03, z - 0.4), 0x0c0d10); // (the open bay)
    s.surf('metal');
    S(bar([x, yb + 0.1, z], [x, 0.16, z], far ? 0.1 : 0.12, far ? 4 : 6, far ? 0.1 : 0.08), C.steel);
    s.surf('iron');
    S(box(0.46, 0.14, len, x, 0.07, z), C.dark); // (the skid)
    if (far) continue;
    s.surf('metal');
    S(bar([x, yb + 0.05, z - 0.9], [x, 0.34, z - 0.05], 0.05, 4), C.steel); // (the drag strut it folds forward on)
    S(box(0.3, 0.2, 0.3, x, 0.22, z), C.steel);
    S(box(0.26, 0.16, 0.2, x, yb - 0.02, z), C.steel); // (its trunnion)
    for (const k of [-1, 1]) S(box(0.04, 0.3, bl, x + k * 0.3, yb - 0.14, z - 0.4), C.hull2); // (the doors, hanging open)
  }
  s.surf(null);
}

/**
 * What burns behind her when she flies, for render/Plume.js, in her own frame (hang the plumes on the thing that carries her):
 * the slot's flat column and the two verniers'. `flip`: her nose is to +z.
 */
export function interceptorPlumes(pal = 'solstice', flip = false) {
  const C = typeof pal === 'object' ? pal : INTERCEPTOR[pal],
    k = flip ? -1 : 1,
    y = Y0 + 0.08;
  return [
    { p: new Vector3(0, y, 6.82 * k), d: new Vector3(0, 0, k), x: new Vector3(1, 0, 0), r: 1.15, r2: 0.34, len: 7, tint: C.plume },
    { p: new Vector3(1.5 * k, y - 0.02, 6.36 * k), d: new Vector3(0, 0, k), r: 0.24, len: 2.6, tint: C.plume },
    { p: new Vector3(-1.5 * k, y - 0.02, 6.36 * k), d: new Vector3(0, 0, k), r: 0.24, len: 2.6, tint: C.plume },
  ];
}
