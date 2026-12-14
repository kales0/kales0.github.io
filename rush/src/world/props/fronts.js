// THE BAZAAR'S SHOP FRONTS AND WALL FURNITURE (the Deeps' props `front_arch`, `front_shutter`, `front_round`, `upwin`,
// `cornice`, `balcony`, `wallwear`). Each is hung on a terrace wall that is somebody else's (Deeps.js `_bazaar`: one long skin
// lofted along the street): local +Z is out into the street, the wall is the plane z = 0, X runs along the wall, y = 0 is the
// street at the wall's foot (for `upwin` and `balcony`, the sill five and a half metres up; for `cornice`, the wall's head).
// NOTHING BELOW FOUR AND A HALF METRES STANDS OUT FURTHER THAN 0.43 M (the shelf the walls are set back by: a car may be hard
// against the wall), and every ground-floor front keeps within 1.8 m of its middle (two to a ten-metre house, a pilaster and
// its downpipe between them).
//
// What they replaced (round 12): flat boxes. The owner's GPU review, DEEPS-G1, the worst item on the circuit: "Buildings stand
// right at the road edge. ... the car runs centimetres from a flat orange plank wall that fills the left half of the view. ...
// The facades are big flat colour panels (yellow, orange) with a few round windows; up close they show no relief." And G18: "In
// `front_round` the round window sits on top of a plank block, joined only at one corner." His bar: "basic polygonal shapes are
// not acceptable, things need smaller details ... layers and depth ... subtle lighting integrated into designs".
//
// What they are now: built as the street is seen from a car going by at arm's length. Every opening is RECESSED: a surround of
// dressed stone (quoins, voussoirs, a keystone, an architrave with a sill on corbels) stands 0.25-0.36 m proud of the wall, and
// the door, the shelves, the glass are set at the back of it, so its reveals and soffits show and shade. Doors are framed and
// panelled, studded and hung on strap hinges; the shop's shutter is boards on ledges and braces, propped up on iron stays, a
// lamp under it; the upper windows have casements and louvred shutters folded back; a balcony stands on corbels. Each front
// has its own rendered panel, painted the house's colour (the tint where it is placed), and its own lamp, whose light is baked
// into the colours round it (`bake`, as Narrows.js does for the cliff houses), so a front reads by its own lamplight.
import {
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  LatheGeometry,
  PlaneGeometry,
  RingGeometry,
  TorusGeometry,
  Vector2,
} from 'three';

// (colours: what is tinted where it is placed is near white, so the tint is its paint; stone and iron are their own)
const STONE = [0.62, 0.56, 0.48],
  STONE2 = [0.5, 0.45, 0.4],
  STONEK = [0.7, 0.64, 0.55], // (the keystone, the paler stone they keep for it)
  PANEL = [0.86, 0.82, 0.76],
  PAINT = [0.62, 0.6, 0.58], // (doors and shutters: the house's colour, deeper)
  WOODC = [0.34, 0.2, 0.13],
  DWOODC = [0.2, 0.12, 0.08],
  IRONC = [0.07, 0.06, 0.075],
  DARK = [0.03, 0.025, 0.03],
  CLAY = [0.52, 0.24, 0.15],
  CLAY2 = [0.34, 0.14, 0.1],
  LAMP = [3.2, 1.9, 0.7],
  ROOM = [1.3, 0.8, 0.36];

/** convex rings of points (each [x, y, z], the same count in every ring) → a closed solid with flat faces, all looking out */
export function ringsGeo(rings, caps = true) {
  const P = [],
    cen = (r) => r.reduce((a, p) => [a[0] + p[0] / r.length, a[1] + p[1] / r.length, a[2] + p[2] / r.length], [0, 0, 0]),
    C = rings.map(cen),
    all = cen(C),
    tri = (a, b, c, o) => {
      const ux = b[0] - a[0],
        uy = b[1] - a[1],
        uz = b[2] - a[2],
        vx = c[0] - a[0],
        vy = c[1] - a[1],
        vz = c[2] - a[2],
        nx = uy * vz - uz * vy,
        ny = uz * vx - ux * vz,
        nz = ux * vy - uy * vx,
        mx = (a[0] + b[0] + c[0]) / 3 - o[0],
        my = (a[1] + b[1] + c[1]) / 3 - o[1],
        mz = (a[2] + b[2] + c[2]) / 3 - o[2];
      if (nx * nx + ny * ny + nz * nz < 1e-14) return;
      if (nx * mx + ny * my + nz * mz < 0) P.push(...a, ...c, ...b);
      else P.push(...a, ...b, ...c);
    };
  for (let i = 0; i + 1 < rings.length; i++) {
    const A = rings[i],
      B = rings[i + 1],
      o = [(C[i][0] + C[i + 1][0]) / 2, (C[i][1] + C[i + 1][1]) / 2, (C[i][2] + C[i + 1][2]) / 2],
      n = A.length;
    for (let k = 0; k < n; k++) {
      const k2 = (k + 1) % n;
      tri(A[k], A[k2], B[k], o);
      tri(A[k2], B[k2], B[k], o);
    }
  }
  if (caps)
    for (const r of [rings[0], rings[rings.length - 1]]) {
      // (a cap looks away from the middle of the whole solid)
      for (let k = 1; k + 1 < r.length; k++) tri(r[0], r[k], r[k + 1], all);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  return g;
}
/** a flat outline [[x, y]…] (convex) stood out from z0 to z1 */
export const prism = (pts, z0, z1) => ringsGeo([pts.map(([x, y]) => [x, y, z0]), pts.map(([x, y]) => [x, y, z1])]);
/** a dressed block w x h, d deep (its back at z = 0), its face edges taken off `ch`: centred on x, y */
export const block = (w, h, d, ch = 0.03) => {
  const r = (a, b, z) => [
    [-a, -b, z],
    [a, -b, z],
    [a, b, z],
    [-a, b, z],
  ];
  return ringsGeo([r(w / 2, h / 2, 0), r(w / 2, h / 2, d - ch), r(w / 2 - ch, h / 2 - ch, d)]);
};
/** one stone of an arch round (0, 0): radii r1..r2, angles a0..a1, z0..z1 */
const vous = (r1, r2, a0, a1, z0, z1) =>
  prism(
    [
      [r1 * Math.cos(a0), r1 * Math.sin(a0)],
      [r2 * Math.cos(a0), r2 * Math.sin(a0)],
      [r2 * Math.cos(a1), r2 * Math.sin(a1)],
      [r1 * Math.cos(a1), r1 * Math.sin(a1)],
    ],
    z0,
    z1,
  );
/** a jar turned on a wheel, closed over at its mouth (what is in it), k its size */
const jar = (k, seg = 7) =>
  new LatheGeometry(
    [
      [0, 0],
      [0.2, 0],
      [0.33, 0.24],
      [0.27, 0.52],
      [0.15, 0.62],
      [0.16, 0.7],
      [0, 0.68],
    ].map(([r, y]) => new Vector2(r * k, y * k)),
    seg,
  );
/**
 * LAMPLIGHT BAKED INTO THE COLOURS (Narrows.js `bakeLamps`): every vertex near a lamp ([x, y, z, reach, strength]) and facing it is
 * made lighter and warmer. Call it last.
 */
export const bake = (s, lamps) => {
  const P3 = s.p,
    N3 = s.n,
    C3 = s.c;
  for (let i = 0; i < P3.length; i += 3) {
    let k = 0;
    for (const [x, y, z, r, st = 1] of lamps) {
      const dx = x - P3[i],
        dy = y - P3[i + 1],
        dz = z - P3[i + 2],
        d = Math.hypot(dx, dy, dz);
      if (d >= r) continue;
      const face = d > 1e-3 ? (N3[i] * dx + N3[i + 1] * dy + N3[i + 2] * dz) / d : 1;
      if (face < -0.2) continue;
      k += st * (1 - d / r) ** 2 * (0.35 + 0.65 * Math.max(0, face));
    }
    if (k <= 0) continue;
    k = Math.min(k, 1.6);
    C3[i] = C3[i] * (1 + 1.25 * k) + 0.3 * k;
    C3[i + 1] = C3[i + 1] * (1 + 0.85 * k) + 0.16 * k;
    C3[i + 2] = C3[i + 2] * (1 + 0.35 * k) + 0.05 * k;
  }
};
// THE HOUSE'S PANEL: the render round a front, painted the house's colour, cut into a grid so the lamp's pool has corners to sit
// on, 2 cm proud of the wall, with a drip moulding along its head
const panel = (s, w, y0, y1) => {
  // (the face only, a grid of 8 x 6: the wall is behind it; a raised border round it closes its edges)
  s.surf('plaster');
  // (DEE-R4, the town street seen every 30 m from the seat: the car runs a hand's width from these, and the render was a flat
  //  plane of one colour, which at speed is a smear of one colour. Now the render is laid by hand: uneven, a couple of
  //  centimetres in and out over the face, so that it takes the lamplight in patches; and it is WEATHERED where a street
  //  weathers a wall: a damp band up from the foot with a ragged top edge, darker splash below a metre, streaks run down from
  //  the head, blotches. Light and dark at car height, which reads as a surface even when it is blurred.)
  const H = y1 - y0 - 0.1,
    pg = new PlaneGeometry(w - 0.1, H, 16, 10),
    pp = pg.attributes.position,
    cols = [];
  let hs = Math.round(w * 131 + y0 * 977);
  const rnd = () => (hs = (hs * 9301 + 49297) % 233280) / 233280,
    streak = [rnd(), rnd(), rnd()].map((v) => (v - 0.5) * (w - 0.6));
  for (let i = 0; i < pp.count; i++) {
    const x = pp.getX(i),
      yl = pp.getY(i),
      y = yl + H / 2 + 0.05, // (metres up the panel from its foot)
      edge = Math.abs(x) > w / 2 - 0.1 || Math.abs(yl) > H / 2 - 0.01;
    if (!edge) pp.setZ(i, (Math.sin(x * 5.1 + y * 2.3) * 0.5 + Math.sin(x * 11.7 - y * 7.9) * 0.3 + (rnd() - 0.5) * 0.4) * 0.018);
    const damp = 0.42 + 0.12 * Math.sin(x * 3.7) + 0.08 * Math.sin(x * 9.1 + 1.3), // (the ragged top of the rising damp)
      k1 = y < damp ? 0.66 + 0.1 * (y / damp) : 1 - 0.12 * Math.exp(-(y - damp) * 6),
      st = streak.reduce((a, sx) => a + Math.exp(-(((x - sx) / 0.12) ** 2)) * 0.16 * Math.max(0, (y - 1.2) / (H - 1.2)), 0),
      blot = (rnd() - 0.5) * 0.08,
      k = Math.max(0.5, k1 - st + blot);
    cols.push(k, k * 0.98, k * 0.97);
  }
  pg.setAttribute('color', new Float32BufferAttribute(cols, 3));
  pg.computeVertexNormals();
  s.add(pg, PANEL, 0, (y0 + y1) / 2, 0.035);
  for (const k of [-1, 1]) s.add(block(0.08, y1 - y0, 0.06, 0.02), PANEL, k * (w / 2 - 0.04), (y0 + y1) / 2, 0.0);
  s.add(block(w + 0.12, 0.09, 0.11, 0.025), STONE, 0, y1 + 0.03, 0.0);
};
// A WALL LAMP: a rose on the wall, a scrolled arm out to `out`, a lantern hung from it (four posts, glass, a cap and a finial)
const wallLamp = (s, g, x, y, out = 0.3) => {
  s.surf('iron');
  s.add(new CylinderGeometry(0.09, 0.11, 0.04, 8), IRONC, x, y + 0.2, 0.045, Math.PI / 2, 0, 0);
  s.box(0.035, 0.035, out, x, y + 0.2, out / 2 + 0.02, IRONC);
  s.add(new CylinderGeometry(0.02, 0.07, 0.07, 6), IRONC, x, y + 0.13, out + 0.02);
  s.add(new CylinderGeometry(0.035, 0.15, 0.1, 6), IRONC, x, y + 0.05, out + 0.02);
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
    s.box(0.018, 0.3, 0.018, x + Math.cos(a) * 0.09, y - 0.3, out + 0.02 + Math.sin(a) * 0.09, IRONC);
  }
  s.add(new CylinderGeometry(0.12, 0.05, 0.08, 6), IRONC, x, y - 0.34, out + 0.02);
  s.add(new CylinderGeometry(0.012, 0.03, 0.08, 5), IRONC, x, y - 0.42, out + 0.02);
  s.surf(null);
  g.add(new CylinderGeometry(0.085, 0.075, 0.28, 6), LAMP, x, y - 0.15, out + 0.02);
};

/**
 * FACES NO CAMERA CAN SEE (round 14, decals pass, "(c) leave it out where it cannot be seen"): every triangle that looks
 * straight INTO the wall (its face toward -z, all of it within `back` of the wall plane z = 0) or straight DOWN at the street
 * (toward -y, all of it at or under `floor`). A camera is always in the street, in front of the wall and above the cobbles, so
 * the GPU culled these every frame anyway: dropping them changes nothing that is drawn and saves their vertices. The backs of
 * the stones, boards, plates and plinths hung on the wall, the feet of the plinths. Call it last (after `bake`). Decals kept.
 */
export function cullUnseen(s, { back = 0.3, floor = 0.005 } = {}) {
  const P = s.p,
    I = s.i,
    D = s.d,
    out = [],
    map = new Int32Array(I.length + 1);
  for (let k = 0; k < I.length; k += 3) {
    map[k] = map[k + 1] = map[k + 2] = out.length;
    const a = I[k] * 3,
      b = I[k + 1] * 3,
      c = I[k + 2] * 3;
    let drop = false;
    if (!(D && D[I[k] * 4 + 3] === 0)) {
      const ux = P[b] - P[a],
        uy = P[b + 1] - P[a + 1],
        uz = P[b + 2] - P[a + 2],
        vx = P[c] - P[a],
        vy = P[c + 1] - P[a + 1],
        vz = P[c + 2] - P[a + 2],
        nx = uy * vz - uz * vy,
        ny = uz * vx - ux * vz,
        nz = ux * vy - uy * vx,
        L = Math.hypot(nx, ny, nz);
      if (L > 1e-12) {
        if (nz / L < -0.97 && Math.max(P[a + 2], P[b + 2], P[c + 2]) <= back) drop = true;
        else if (ny / L < -0.97 && Math.max(P[a + 1], P[b + 1], P[c + 1]) <= floor) drop = true;
      }
    }
    if (!drop) out.push(I[k], I[k + 1], I[k + 2]);
  }
  map[I.length] = out.length;
  for (const part of s.parts) {
    part[3] = map[part[3]];
    part[4] = map[part[4]];
  }
  s.i = out;
}
/** a builder with its unseen faces left out (`cullUnseen`) */
export const unseen =
  (fn, o) =>
  (s, g, ...a) => {
    fn(s, g, ...a);
    cullUnseen(s, o);
  };

/** `front_arch`: a round-headed doorway in rusticated stone, a fanlight over the doors, a lamp by it, jars at the step */
export function frontArch(s, g) {
  const SPR = 2.86, // (where the arch springs)
    OPEN = 1.05;
  panel(s, 3.7, 0.62, 3.86);
  // the jambs: a plinth block each side and five courses of long and short quoins over it, an impost moulding on top
  s.surf('plaster');
  for (const k of [-1, 1]) {
    s.add(block(0.64, 0.62, 0.38, 0.04), STONE2, k * (OPEN + 0.32), 0.31, 0.0);
    for (let j = 0; j < 5; j++) {
      const w = j % 2 ? 0.44 : 0.62;
      s.add(block(w, 0.4, 0.3 + (j % 2) * 0.02, 0.035), j === 2 ? STONEK : STONE, k * (OPEN + w / 2), 0.62 + j * 0.42 + 0.21, 0.02);
    }
    s.add(block(0.72, 0.13, 0.36, 0.03), STONEK, k * (OPEN + 0.32), SPR - 0.075, 0.0);
  }
  // the arch: nine voussoirs, a joint between each, the keystone longer, proud, and carrying the house's mark
  for (let i = 0; i < 9; i++) {
    const a0 = (i * Math.PI) / 9 + 0.01,
      a1 = ((i + 1) * Math.PI) / 9 - 0.01,
      key = i === 4;
    s.add(vous(OPEN, key ? 1.8 : 1.6, a0, a1, 0.02, key ? 0.4 : 0.32), key ? STONEK : i % 2 ? STONE2 : STONE, 0, SPR, 0);
  }
  g.add(new BoxGeometry(0.14, 0.2, 0.03), LAMP, 0, SPR + 1.5, 0.405);
  // the fanlight: lit glass behind, a semicircular frame, glazing bars fanning from a hub
  g.add(new CircleGeometry(OPEN - 0.02, 12, 0, Math.PI), ROOM, 0, SPR + 0.06, 0.05);
  s.surf('wood');
  s.add(new TorusGeometry(OPEN - 0.06, 0.04, 4, 12, Math.PI), DWOODC, 0, SPR + 0.06, 0.08);
  s.add(new CylinderGeometry(0.18, 0.18, 0.08, 8, 1, false, -Math.PI / 2, Math.PI), DWOODC, 0, SPR + 0.06, 0.08, -Math.PI / 2, 0, 0);
  for (let i = 1; i < 5; i++) {
    const a = (i * Math.PI) / 5;
    s.add(
      new BoxGeometry(0.035, OPEN - 0.2, 0.04),
      DWOODC,
      Math.cos(a) * (OPEN / 2 + 0.06),
      SPR + 0.06 + Math.sin(a) * (OPEN / 2 + 0.06),
      0.08,
      0,
      0,
      a - Math.PI / 2,
    );
  }
  // the transom the doors shut against
  s.box(2.12, 0.12, 0.12, 0, SPR - 0.06, 0.1, DWOODC);
  // the doors: two leaves, each a board with a frame of stiles and rails standing on it (the panels between read sunk), studs
  // along the middle rails, strap hinges, a ring to pull; the light of the room in the crack between them
  for (const k of [-1, 1]) {
    const x = k * 0.515,
      h = SPR - 0.24;
    s.surf('wood');
    s.box(1.0, h, 0.06, x, 0.18, 0.09, PAINT);
    for (const dx of [-0.43, 0.43]) s.box(0.14, h, 0.05, x + dx, 0.18, 0.145, PAINT);
    for (const [y, hh] of [
      [0.18, 0.18],
      [1.0, 0.14],
      [1.9, 0.14],
      [h + 0.18 - 0.18, 0.18],
    ])
      s.box(0.72, hh, 0.05, x, y, 0.145, PAINT);
    s.surf('iron');
    // (round 14: the three studs on the middle rail, boxes of 12 triangles, are `stud` decals: a hex head on its washer, 2 each)
    for (const dx of [-0.24, 0, 0.24]) s.decal('stud', 0.06, 0.06, x + dx, 1.07, 0.195, { col: IRONC });
    for (const y of [0.45, 2.3]) s.box(0.5, 0.06, 0.016, x + k * 0.22, y, 0.178, IRONC);
    s.add(new TorusGeometry(0.075, 0.014, 3, 6), IRONC, x - k * 0.33, 1.42, 0.19);
  }
  s.surf(null);
  g.box(0.022, SPR - 0.36, 0.02, 0, 0.24, 0.07, ROOM);
  // the step: a worn block of the darker stone
  s.surf('plaster');
  s.add(block(2.5, 0.18, 0.42, 0.04), STONE2, 0, 0.09, 0.0);
  // a jar by the door, and a smaller one under the lamp
  s.add(jar(0.62), CLAY, -1.98, 0, 0.22);
  s.add(jar(0.5), CLAY2, 2.0, 0, 0.22);
  s.surf(null);
  wallLamp(s, g, 1.9, 2.75, 0.24);
  bake(s, [
    [1.9, 2.6, 0.3, 2.9, 1.2],
    [0, SPR + 0.4, 0.3, 1.6, 0.5],
  ]);
}

/** `front_shutter`: a shop: a counter of stone on corbels, goods on shelves in the lit room behind, the name board over it, and
 * the shutter that closes it propped up over the street on iron stays, a lamp under it */
export function frontShutter(s, g, signCols) {
  panel(s, 3.7, 0.62, 3.86);
  // the frame: two timber posts on stone pads, a lintel over them
  s.surf('plaster');
  for (const k of [-1, 1]) s.add(block(0.38, 0.62, 0.36, 0.04), STONE2, k * 1.72, 0.31, 0.0);
  s.surf('wood');
  for (const k of [-1, 1]) {
    s.box(0.24, 2.7, 0.27, k * 1.72, 0.62, 0.155, WOODC);
    s.box(0.3, 0.1, 0.3, k * 1.72, 3.12, 0.16, DWOODC); // (the post's cap under the lintel)
  }
  s.box(3.92, 0.3, 0.31, 0, 3.22, 0.165, WOODC);
  // the name board: a board, a moulded frame round it, the letters of a hand nobody here reads, lit
  s.box(3.5, 0.66, 0.06, 0, 3.6, 0.07, DWOODC);
  for (const y of [3.58, 4.24]) s.box(3.62, 0.06, 0.06, 0, y, 0.12, WOODC);
  for (const x of [-1.78, 1.78]) s.box(0.06, 0.72, 0.06, x, 3.58, 0.12, WOODC);
  s.surf(null);
  const col = signCols[0],
    col2 = signCols[1];
  for (let i = 0; i < 9; i++) {
    const w = 0.14 + ((i * 7) % 3) * 0.08,
      x = -1.4 + i * 0.35;
    g.box(w, 0.12, 0.03, x, 3.94 + ((i * 5) % 2) * 0.1, 0.11, col);
    if (i % 3 !== 1) g.box(0.08, 0.2, 0.03, x + w / 2, 3.74, 0.11, col);
  }
  g.box(2.9, 0.035, 0.03, 0, 3.7, 0.11, col2);
  // the hinge rail for the shutter
  s.surf('wood');
  s.box(3.8, 0.1, 0.11, 0, 4.3, 0.08, DWOODC);
  // the counter: a slab of stone on two corbels, the stall riser under it boarded in a frame
  s.surf('plaster');
  s.add(block(3.6, 0.11, 0.43, 0.025), STONEK, 0, 1.0, 0.0);
  for (const x of [-1.15, 1.15]) {
    s.add(block(0.2, 0.13, 0.34, 0.02), STONE, x, 0.88, 0.0);
    s.add(block(0.2, 0.14, 0.2, 0.02), STONE, x, 0.745, 0.0);
  }
  s.surf('wood');
  s.box(3.2, 0.32, 0.05, 0, 0.63, 0.065, PAINT);
  for (let i = 0; i < 7; i++) s.box(0.05, 0.32, 0.03, -1.5 + i * 0.5, 0.63, 0.105, DWOODC);
  // the room: its back wall of dark boards, a door through to the back lit, a lamp hung inside under the lintel (its light is on the
  // goods and the boards: `bake`); two shelves into the posts, on brackets, goods on them; baskets on the counter. (It was one
  // lit panel the size of the opening: from the seat, a flat yellow wall)
  s.surf('wood');
  s.box(3.24, 2.0, 0.04, 0, 1.06, 0.06, DWOODC);
  // (round 14, decals: the six joint strips over the boards (72 triangles) are a `planks` decal on the back wall: 2)
  s.decal('planks', 3.24, 2.0, 0, 2.06, 0.08, { rep: [4, 3], col: DWOODC });
  s.surf(null);
  g.box(0.72, 1.62, 0.03, 1.05, 1.08, 0.09, ROOM);
  s.box(0.06, 0.25, 0.03, -0.5, 2.97, 0.25, IRONC);
  g.add(new CylinderGeometry(0.06, 0.12, 0.14, 6), LAMP, -0.5, 2.84, 0.25);
  s.surf('wood');
  for (const y of [1.75, 2.45]) {
    s.box(3.3, 0.045, 0.26, 0, y, 0.22, WOODC);
    for (const x of [-1.0, 0, 1.0]) s.box(0.04, 0.16, 0.18, x, y - 0.16, 0.18, DWOODC);
  }
  s.surf(null);
  const GOODS = [
    [0.86, 0.56, 0.3],
    [0.2, 0.5, 0.48],
    [0.62, 0.22, 0.32],
    [0.7, 0.62, 0.3],
    [0.36, 0.26, 0.6],
  ];
  for (let r = 0; r < 2; r++)
    for (let i = 0; i < 6; i++) {
      const y = r ? 2.495 : 1.795,
        x = -1.35 + i * 0.54 + (r ? 0.12 : 0),
        c = GOODS[(i + r * 2) % 5],
        kind = (i + r) % 3;
      if (kind === 0) s.add(new CylinderGeometry(0.1, 0.12, 0.26, 6), c, x, y + 0.13, 0.2);
      else if (kind === 1) s.box(0.26, 0.2 + (i % 2) * 0.08, 0.2, x, y, 0.2, c);
      else s.add(new CylinderGeometry(0.075, 0.075, 0.36, 6), c, x, y + 0.075, 0.24, 0, 0, Math.PI / 2);
    }
  s.surf('wood');
  for (const [x, c] of [
    [-0.9, GOODS[0]],
    [0.45, GOODS[3]],
  ]) {
    s.add(new CylinderGeometry(0.2, 0.16, 0.16, 8), [0.42, 0.3, 0.16], x, 1.135, 0.24);
    s.surf(null);
    s.add(new IcosahedronGeometry(0.16, 0), c, x, 1.22, 0.24, 0, 0, 0, 1, 0.5, 1);
    s.surf('wood');
  }
  // THE SHUTTER: six boards on three ledges and four braces (they are under it, and that is the side a driver sees), strap hinges
  // over it; hung at the rail and propped up and out at twenty degrees; the lamp along its underside lights the front
  const q = new s.constructor(),
    L = 2.0,
    A = -0.36; // (its tilt: the far edge up)
  q.surf('wood');
  for (let i = 0; i < 6; i++) q.box(0.585, 0.045, L - (i % 2) * 0.03, -1.475 + i * 0.59, -0.045, L / 2, PAINT);
  for (const z of [0.25, 1.0, 1.75]) q.box(3.4, 0.05, 0.14, 0, -0.095, z, PAINT);
  for (const [x0, z0, x1, z1] of [
    [-1.55, 0.33, -0.25, 0.92],
    [0.25, 0.33, 1.55, 0.92],
    [-1.55, 1.08, -0.25, 1.67],
    [0.25, 1.08, 1.55, 1.67],
  ]) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    q.add(new BoxGeometry(0.11, 0.04, len), PAINT, (x0 + x1) / 2, -0.065, (z0 + z1) / 2, 0, Math.atan2(x1 - x0, z1 - z0), 0);
  }
  q.surf('iron');
  for (const x of [-1.2, 1.2]) {
    q.box(0.07, 0.012, 0.95, x, 0, 0.5, IRONC);
    q.add(new CylinderGeometry(0.03, 0.03, 0.16, 6), IRONC, x, -0.02, 0.0, 0, 0, Math.PI / 2);
  }
  // (the lamp: a channel of iron under the outer ledge, the tube in it)
  q.box(3.0, 0.05, 0.08, 0, -0.17, 1.6, IRONC);
  const shut = q.build();
  s.surf(null);
  s.add(shut, [1, 1, 1], 0, 4.3, 0.12, A, 0, 0);
  const ca = Math.cos(A),
    sa = Math.sin(A),
    W = (y, z) => [4.3 + y * ca - z * sa, 0.12 + y * sa + z * ca];
  const [ty, tz] = W(-0.215, 1.6);
  g.add(new CylinderGeometry(0.028, 0.028, 2.9, 6), [0.3, 2.8, 2.4], 0, ty, tz, 0, 0, Math.PI / 2);
  // the stays: iron rods from the posts' heads up to the outer ledge, an eye at each end
  s.surf('iron');
  for (const k of [-1, 1]) {
    const [y1, z1] = W(-0.12, 1.75),
      x0 = k * 1.62,
      y0 = 3.52,
      z0 = 0.33,
      x1 = k * 1.62,
      len = Math.hypot(x1 - x0, y1 - y0, z1 - z0);
    s.add(new CylinderGeometry(0.02, 0.02, len, 5), IRONC, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.atan2(z1 - z0, y1 - y0), 0, 0);
    s.box(0.08, 0.08, 0.04, x0, y0 - 0.04, z0 - 0.02, IRONC);
  }
  s.surf(null);
  bake(s, [
    [0, ty - 0.2, tz, 3.6, 1.1],
    [-0.5, 2.8, 0.3, 2.4, 0.9],
    [1.05, 1.6, 0.3, 1.2, 0.4],
  ]);
}

/** `front_round`: a house door in a stone frame, a round window over a wall fountain beside it (G18: it was a disc on a plank
 * block, joined at one corner) */
export function frontRound(s, g) {
  panel(s, 3.7, 0.62, 3.86);
  // the door: jambs and a lintel of stone with a cornice on it, a door of planks on two iron straps, a step
  const DX = -1.02;
  s.surf('plaster');
  for (const dx of [-0.6, 0.6]) s.add(block(0.2, 2.62, 0.24, 0.025), STONE, DX + dx, 1.31, 0.0);
  s.add(block(1.5, 0.3, 0.28, 0.03), STONEK, DX, 2.77, 0.0);
  s.add(block(1.66, 0.08, 0.34, 0.02), STONE2, DX, 2.96, 0.0);
  s.add(block(1.3, 0.18, 0.38, 0.03), STONE2, DX, 0.09, 0.0);
  s.surf('wood');
  for (let i = 0; i < 4; i++) s.box(0.243, 2.44, 0.05, DX - 0.375 + i * 0.25, 0.18, 0.06, i % 2 ? PAINT : [0.56, 0.54, 0.52]);
  s.surf('iron');
  for (const y of [0.55, 2.05]) s.box(0.92, 0.06, 0.016, DX, y, 0.093, IRONC);
  s.add(new TorusGeometry(0.07, 0.014, 3, 6), IRONC, DX + 0.36, 1.3, 0.1);
  s.surf(null);
  // bills pasted on the wall at car height beside the door, one over another, the oldest torn half away (DEE-R4)
  s.surf('cloth');
  for (const [x, y, bw, bh, c, c2, rz, z] of [
    [0.62, 1.1, 0.52, 0.55, [0.86, 0.8, 0.62], [0.7, 0.16, 0.12], 0.03, 0.088],
    [1.24, 0.98, 0.44, 0.6, [0.2, 0.5, 0.56], [0.92, 0.82, 0.3], -0.05, 0.088],
    [0.82, 1.3, 0.34, 0.22, [0.82, 0.74, 0.66], [0.25, 0.2, 0.22], 0.12, 0.108],
  ]) {
    // (round 14: a bill was four boxes of 8 mm paper, 48 triangles: now the sheet's face (its 8 mm edges never read) and its print
    //  laid on it as a decal: a heading box, a line of figures and a bar, in the bill's ink. 4 triangles)
    s.add(new PlaneGeometry(bw, bh), c, x, y + bh / 2, z + 0.004, 0, 0, rz);
    s.decal('stencil3', bw * 0.86, bh * 0.86, x, y + bh / 2, z + 0.004, { rot: rz, col: c2, lift: 0.012 });
  }
  s.surf(null);
  // the round window: twelve voussoirs round it and a keystone, lit glass deep in it, a grille of a ring and four bars
  const OX = 0.78,
    OY = 2.62,
    R1 = 0.6;
  s.surf('plaster');
  for (let i = 0; i < 12; i++) {
    const a0 = (i / 12) * Math.PI * 2 + 0.012 + Math.PI / 12,
      a1 = ((i + 1) / 12) * Math.PI * 2 - 0.012 + Math.PI / 12,
      key = i === 2;
    s.add(vous(R1, key ? 1.06 : 0.94, a0, a1, 0.02, key ? 0.32 : 0.27), key ? STONEK : i % 2 ? STONE2 : STONE, OX, OY, 0);
  }
  s.surf(null);
  g.add(new CircleGeometry(R1 + 0.01, 14), ROOM, OX, OY, 0.05);
  s.surf('iron');
  s.add(new TorusGeometry(0.42, 0.025, 4, 14), IRONC, OX, OY, 0.15);
  for (let i = 0; i < 4; i++) s.add(new BoxGeometry(0.035, R1 * 2, 0.03), IRONC, OX, OY, 0.13, 0, 0, (i * Math.PI) / 4);
  s.add(new CylinderGeometry(0.07, 0.07, 0.06, 8), IRONC, OX, OY, 0.15, Math.PI / 2, 0, 0);
  s.surf(null);
  // the fountain under it: a carved back stone, a bronze spout, a basin on a pedestal, water in it and running from the spout
  s.surf('plaster');
  s.add(block(1.0, 0.86, 0.1, 0.03), STONEK, OX, 1.18, 0.0);
  s.add(block(1.12, 0.1, 0.16, 0.025), STONE2, OX, 1.66, 0.0);
  s.add(block(0.42, 0.62, 0.3, 0.03), STONE2, OX, 0.31, 0.0);
  const bas = ringsGeo([
    [
      [-0.62, 0.62, 0],
      [0.62, 0.62, 0],
      [0.5, 0.62, 0.34],
      [-0.5, 0.62, 0.34],
    ],
    [
      [-0.66, 0.96, 0],
      [0.66, 0.96, 0],
      [0.56, 0.96, 0.42],
      [-0.56, 0.96, 0.42],
    ],
  ]);
  s.add(bas, STONE, OX, 0, 0.0);
  s.surf('metal');
  s.add(new BoxGeometry(1.06, 0.02, 0.32), [0.04, 0.07, 0.09], OX, 0.97, 0.2);
  s.add(new CylinderGeometry(0.035, 0.05, 0.24, 6), [0.36, 0.26, 0.12], OX, 1.3, 0.13, Math.PI / 2, 0, 0);
  s.add(new CylinderGeometry(0.06, 0.06, 0.06, 6), [0.36, 0.26, 0.12], OX, 1.3, 0.04, Math.PI / 2, 0, 0);
  s.add(new CylinderGeometry(0.014, 0.022, 0.33, 5), [0.5, 0.62, 0.7], OX, 1.12, 0.245);
  s.surf(null);
  // a caged lamp over the door
  s.surf('iron');
  s.box(0.05, 0.05, 0.26, DX, 3.22, 0.15, IRONC);
  s.add(new CylinderGeometry(0.11, 0.11, 0.05, 6), IRONC, DX, 3.2, 0.3);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    s.box(0.015, 0.22, 0.015, DX + Math.cos(a) * 0.09, 2.96, 0.3 + Math.sin(a) * 0.09, IRONC);
  }
  s.surf(null);
  g.add(new IcosahedronGeometry(0.075, 0), LAMP, DX, 3.07, 0.3);
  bake(s, [
    [DX, 3.05, 0.3, 2.5, 1.1],
    [OX, OY, 0.2, 1.5, 0.4],
  ]);
}

/** `upwin`: a window of the upper storey, origin at its sill: an architrave with a keystone and a hood, a sill on corbels, the
 * casement deep in it, lit, a curtain, two louvred shutters folded back against the wall, a pot on the sill */
export function upwin(s, g) {
  s.surf('plaster');
  for (const k of [-1, 1]) s.add(block(0.2, 2.06, 0.21, 0.025), STONE, k * 0.86, 0.99, 0.0);
  s.add(block(2.0, 0.24, 0.24, 0.03), STONE, 0, 2.08, 0.0);
  s.add(
    prism(
      [
        [-0.13, -0.1],
        [0.13, -0.1],
        [0.17, 0.2],
        [-0.17, 0.2],
      ],
      0.0,
      0.3,
    ),
    STONEK,
    0,
    2.04,
    0,
  );
  s.add(block(2.24, 0.08, 0.34, 0.02), STONE2, 0, 2.28, 0.0);
  s.add(block(1.96, 0.12, 0.36, 0.025), STONEK, 0, -0.08, 0.0);
  for (const x of [-0.6, 0.6]) s.add(block(0.16, 0.2, 0.26, 0.02), STONE, x, -0.24, 0.0);
  // the opening: dark at the back of it, the lit glass, the casement's frame, mullion, transom and bars in front of that
  s.surf(null);
  s.box(1.52, 1.96, 0.03, 0, 0.0, 0.015, DARK);
  g.box(1.4, 1.84, 0.03, 0, 0.06, 0.045, ROOM);
  s.surf('wood');
  for (const x of [-0.71, 0.71]) s.box(0.08, 1.96, 0.06, x, 0.0, 0.09, DWOODC);
  for (const y of [0.0, 1.9]) s.box(1.5, 0.07, 0.06, 0, y, 0.09, DWOODC);
  s.box(0.06, 1.9, 0.05, 0, 0.05, 0.1, DWOODC);
  s.box(1.42, 0.05, 0.05, 0, 1.3, 0.1, DWOODC);
  for (const x of [-0.35, 0.35]) s.box(0.025, 1.24, 0.03, x, 0.06, 0.1, DWOODC);
  s.surf('cloth');
  s.box(0.34, 1.6, 0.02, -0.5, 0.24, 0.068, [0.6, 0.3, 0.36]);
  // the shutters: a frame and ten slats each, folded back flat a hand off the wall, a dog holding each
  s.surf('wood');
  for (const k of [-1, 1]) {
    const x = k * 1.34;
    for (const dx of [-0.33, 0.33]) s.box(0.06, 1.98, 0.05, x + dx, -0.02, 0.05, PAINT);
    for (const y of [-0.02, 1.82]) s.box(0.6, 0.14, 0.05, x, y, 0.05, PAINT);
    // (round 14, decals: the ten slats (120 triangles a leaf) are a `louvre` decal in the frame, three panels of it up the leaf: 2)
    s.decal('louvre', 0.6, 1.7, x, 0.97, 0.04, { rep: [1, 3], col: PAINT });
    s.surf('iron');
    s.box(0.04, 0.12, 0.06, x + k * 0.38, 0.3, 0.04, IRONC);
    s.surf('wood');
  }
  s.surf(null);
  // the pot on the sill, and what grows in it
  s.surf('plaster');
  s.add(new CylinderGeometry(0.14, 0.1, 0.24, 7), CLAY, 0.5, 0.14, 0.2);
  s.surf('foliage');
  s.add(new IcosahedronGeometry(0.2, 0), [0.24, 0.12, 0.32], 0.5, 0.36, 0.2, 0, 0, 0, 1, 0.8, 0.9);
  s.surf(null);
  g.box(0.1, 0.1, 0.1, 0.56, 0.5, 0.26, [1.5, 3.0, 0.5]);
}

/** a round tube out of a wall (z = 0) to z = len at (x, y), six-sided: its side, its end face a rim of `col` round a heart of `endCol` (radius r2) */
const tubeEnd = (s, r, r2, len, col, endCol, x, y) => {
  s.add(new CylinderGeometry(r, r, len, 6, 1, true), col, x, y, len / 2, Math.PI / 2, 0, 0);
  // (turned a quarter so their corners meet the tube's: the tube's first corner is straight down)
  s.add(new RingGeometry(r2, r, 6, 1), col, x, y, len, 0, 0, Math.PI / 2);
  s.add(new CircleGeometry(r2, 6), endCol, x, y, len, 0, 0, Math.PI / 2);
};
/** `cornice`: under the parapet of every bay, five metres of it, origin at the wall's head: a corona under the parapet's oversail,
 * the round ends of the roof beams with their checked ends and dentils between them, a bed moulding in two steps, a clay spout */
export function cornice(s) {
  s.surf('plaster');
  s.add(block(5.0, 0.1, 0.44, 0.03), STONE, 0, -0.33, 0.0);
  s.add(block(5.0, 0.08, 0.22, 0.02), STONE2, 0, -0.66, 0.0);
  s.add(block(5.0, 0.06, 0.13, 0.015), PANEL, 0, -0.73, 0.0);
  for (let i = 0; i < 12; i++) {
    const x = -2.3 + i * 0.42;
    if (Math.abs(x + 1.8) < 0.2 || Math.abs(x) < 0.2 || Math.abs(x - 1.8) < 0.2) continue;
    s.add(block(0.11, 0.12, 0.16, 0.015), STONE, x, -0.56, 0.0);
  }
  // (round 14: a beam end and the spout are an open tube with their end face painted IN it: a pale rim and the checked dark heart,
  //  no end inside the wall, no dark disc standing 2 cm proud of the end (it fought the end from far off). 48 triangles each: 30.)
  s.surf('wood');
  for (let i = 0; i < 3; i++) tubeEnd(s, 0.12, 0.1, 0.68, DWOODC, [0.1, 0.06, 0.04], -1.8 + i * 1.8, -0.5);
  // (the spout that throws the roof's water clear: a clay pipe out of the parapet, a dark mouth at its end)
  s.surf('plaster');
  tubeEnd(s, 0.08, 0.055, 0.6, CLAY, DARK, 0.9, -0.18);
  s.surf(null);
}

/** `cornice`'s far version (round 14), drawn past 120 m where a dentil is a pixel: the corona, the bed moulding and the fillet
 * from the same numbers, the dentils one band as deep as they are, the beam ends and the spout square; backs left out */
export function corniceFar(s) {
  s.surf('plaster');
  s.add(block(5.0, 0.1, 0.44, 0.03), STONE, 0, -0.33, 0.0);
  s.add(block(5.0, 0.08, 0.22, 0.02), STONE2, 0, -0.66, 0.0);
  s.add(block(5.0, 0.06, 0.13, 0.015), PANEL, 0, -0.73, 0.0);
  s.add(block(4.7, 0.12, 0.16, 0.015), STONE, 0, -0.56, 0.0);
  s.surf('wood');
  for (let i = 0; i < 3; i++) s.add(new BoxGeometry(0.22, 0.22, 0.68), DWOODC, -1.8 + i * 1.8, -0.5, 0.34);
  s.surf('plaster');
  s.add(new BoxGeometry(0.15, 0.15, 0.6), CLAY, 0.9, -0.18, 0.3);
  s.surf(null);
  cullUnseen(s, { floor: -Infinity });
}

/** `balcony`: origin at its floor, five and a half metres up: a slab on three stepped corbels, an iron railing, a door in an
 * architrave behind, lit, a rug hung over the rail to air, pots */
export function balcony(s, g) {
  s.surf('plaster');
  s.add(block(2.2, 0.16, 0.92, 0.03), STONEK, 0, -0.08, 0.0);
  for (const x of [-0.85, 0, 0.85]) {
    s.add(block(0.22, 0.18, 0.78, 0.03), STONE, x, -0.25, 0.0);
    s.add(block(0.22, 0.18, 0.52, 0.03), STONE, x, -0.43, 0.0);
    s.add(block(0.22, 0.16, 0.26, 0.03), STONE, x, -0.6, 0.0);
  }
  // the door behind: jambs, head, keystone; glass doors with a frame and bars
  for (const k of [-1, 1]) s.add(block(0.2, 2.5, 0.2, 0.025), STONE, k * 0.76, 1.25, 0.0);
  s.add(block(1.8, 0.24, 0.24, 0.03), STONE, 0, 2.6, 0.0);
  s.add(block(0.28, 0.32, 0.3, 0.03), STONEK, 0, 2.62, 0.0);
  s.surf(null);
  s.box(1.32, 2.46, 0.03, 0, 0.0, 0.015, DARK);
  g.box(1.2, 2.3, 0.03, 0, 0.06, 0.045, ROOM);
  s.surf('wood');
  for (const x of [-0.62, 0, 0.62]) s.box(0.08, 2.44, 0.06, x, 0.0, 0.09, DWOODC);
  for (const y of [0.0, 0.9, 2.38]) s.box(1.3, 0.07, 0.06, 0, y, 0.09, DWOODC);
  // the railing: posts, a top rail and a bottom rail, balusters, the returns back to the wall
  s.surf('iron');
  // (r16: the far version kept none of it and the rug hung in the air: the posts, the top rail and its returns are HELD)
  s.held(() => {
    for (const x of [-1.02, 1.02]) {
      s.box(0.05, 0.98, 0.05, x, 0.0, 0.82, IRONC);
      s.box(0.04, 0.04, 0.82, x, 0.94, 0.41, IRONC);
    }
    s.box(2.1, 0.05, 0.06, 0, 0.94, 0.82, IRONC);
  });
  for (const x of [-1.02, 1.02]) {
    s.box(0.03, 0.03, 0.82, x, 0.1, 0.41, IRONC);
    for (const z of [0.25, 0.5]) s.box(0.02, 0.84, 0.02, x, 0.1, z, IRONC);
  }
  s.box(2.06, 0.03, 0.03, 0, 0.1, 0.82, IRONC);
  for (let i = 0; i < 13; i++) s.add(new CylinderGeometry(0.012, 0.012, 0.84, 4), IRONC, -0.9 + i * 0.15, 0.52, 0.82);
  s.surf('cloth');
  s.add(new BoxGeometry(0.8, 0.74, 0.025), [0.62, 0.32, 0.24], -0.35, 0.62, 0.86);
  s.add(new BoxGeometry(0.8, 0.12, 0.08), [0.62, 0.32, 0.24], -0.35, 0.99, 0.82);
  s.surf('plaster');
  s.add(jar(0.6), CLAY, 0.7, 0.0, 0.5);
  s.surf('foliage');
  s.add(new IcosahedronGeometry(0.22, 0), [0.24, 0.12, 0.32], 0.7, 0.5, 0.5, 0, 0, 0, 1, 0.9, 1);
  s.surf(null);
  g.box(0.12, 0.12, 0.12, 0.62, 0.66, 0.56, [3.2, 0.5, 1.9]);
}

/** `wallwear`: where the plaster has come away from the wall and the stone under it shows: the broken edge of the render
 * standing proud of the wall round it (feathered out to nothing at its outer edge), the mortar set back, the stones of the
 * wall bulging out of that. Tinted the wall's own colour where it is put (the render is the wall). Origin on the wall. */
export function wallwear(s, g, seed = 3) {
  let h = seed * 9301 + 49297;
  const R = () => (h = (h * 9301 + 49297) % 233280) / 233280,
    N = 14,
    out = [],
    inn = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2,
      ro = 0.72 + R() * 0.16,
      ri = ro - 0.1 - R() * 0.14;
    out.push([Math.cos(a) * ro * 1.15, Math.sin(a) * ro * 0.8]);
    inn.push([Math.cos(a) * ri * 1.15, Math.sin(a) * ri * 0.8]);
  }
  // the render's broken edge: a ring, from the wall's face at its outer edge up to 5 cm at the break, then straight down
  const P = [];
  const q = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N,
      o0 = [...out[i], 0.0],
      o1 = [...out[j], 0.0],
      i0 = [...inn[i], 0.05],
      i1 = [...inn[j], 0.05],
      d0 = [...inn[i], 0.025],
      d1 = [...inn[j], 0.025];
    q(o0, o1, i1, i0);
    q(i0, i1, d1, d0);
  }
  const rim = new BufferGeometry();
  rim.setAttribute('position', new Float32BufferAttribute(P, 3));
  rim.computeVertexNormals();
  s.surf('plaster');
  s.add(rim, [1.08, 1.08, 1.07]);
  // the mortar, set back 2.5 cm from the break (a slab sunk into the wall)
  s.surf('masonry');
  s.add(prism(inn, -0.05, 0.03), [0.36, 0.32, 0.3]);
  // the stones: rough, flattish, each its own shade, laid in courses
  const SH = [
    [0.52, 0.46, 0.42],
    [0.44, 0.4, 0.38],
    [0.6, 0.52, 0.44],
    [0.4, 0.34, 0.34],
  ];
  s.surf('rock');
  let n = 0;
  for (let row = -1; row <= 1; row++)
    for (let c = -2; c <= 2; c++) {
      const x = c * 0.32 + (row % 2) * 0.16 + (R() - 0.5) * 0.06,
        y = row * 0.27 + (R() - 0.5) * 0.04;
      if ((x / 0.78) ** 2 + (y / 0.52) ** 2 > 0.62) continue;
      // (GPU review 2, DEEPS-H20: they were twelve-sided lumps, "hexagon bumps". The wall under the render is coursed rubble:
      //  squared stones, each its own size and shade, their arrises knocked off, a little proud or sunk of each other)
      s.add(block(0.27 + R() * 0.05, 0.2 + R() * 0.04, 0.07 + R() * 0.03, 0.022), SH[n++ % 4], x, y, 0.025 + R() * 0.02, 0, 0, (R() - 0.5) * 0.12);
    }
  s.surf(null);
}

/**
 * A WINDOW for a curved wall or a small one (the drums at the ends of the terraces, `apse`): w x h, origin at the middle of its
 * sill on the wall's face. An architrave of jambs and a head, a sill on two corbels, dark in the opening, the lit glass behind a
 * casement's bars. Built into `s` and `g` as given (the caller turns and places it).
 */
export function smallWin(s, g, w, h) {
  s.surf('plaster');
  for (const k of [-1, 1]) s.add(block(0.16, h + 0.1, 0.18, 0.02), STONE, k * (w / 2 + 0.08), h / 2, 0.0);
  s.add(block(w + 0.46, 0.2, 0.21, 0.025), STONEK, 0, h + 0.1, 0.0);
  s.add(block(w + 0.38, 0.1, 0.28, 0.02), STONEK, 0, -0.05, 0.0);
  for (const k of [-1, 1]) s.add(block(0.12, 0.16, 0.18, 0.015), STONE, k * (w / 2 - 0.02), -0.18, 0.0);
  s.surf(null);
  s.box(w, h, 0.03, 0, 0, 0.015, DARK);
  g.box(w - 0.08, h - 0.08, 0.03, 0, 0.04, 0.045, ROOM);
  s.surf('wood');
  s.box(0.05, h, 0.04, 0, 0, 0.08, DWOODC);
  s.box(w, 0.05, 0.04, 0, h * 0.62, 0.08, DWOODC);
  s.surf(null);
}
