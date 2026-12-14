// THE LAGOON'S WORKING THINGS (Jade Rapids, s 360-900: RAP-10, "wide open river, nothing near the road"; the GPU review: "nothing
// stands near the road for about 300 m"). The lap's first open water was a wide sheet with a few low sampans on it and nothing
// that stood up against the sky. A river people fish and trade on has these out on the water, and each of them is tall:
//   - `fishnet`: a lift-net platform on stilts. A deck of planks on nine teak stilts, cross-braced, with a thatched shelter at
//     its back; a counterpoised boom on an A-frame at its front, the net hung square under four spars from the boom's head, a
//     basket of stones on ropes at the boom's heel to lift it; lamps for night fishing at the boom's head and under the eave.
//   - `junk`: a trading junk riding at anchor. A planked hull with a high, square stern and a raked bow, wales along it, a
//     deck house aft under a curved roof, two masts with their battened sails furled down on their booms, lifts and halyards,
//     an anchor cable out over the bow, a lantern on the stern.
//   - `marker`: a channel pylon. Three stone drums on a rubble foot, a painted band, an iron cage on top with a lamp in it.
// Each is built once, here; the scenery file keeps the `def` lines and puts them on the water (`Rapids._lagoon`).
// Builders are (s, g, far): `far` leaves out cords, nets and small fittings and keeps every outline (stilts, deck, roof, boom,
// spars, masts, hull, house), so the far one swaps without a change of shape.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Euler, Quaternion, Shape, ExtrudeGeometry, Vector3 } from 'three';

const TEAK = 0x8a5632,
  DTEAK = 0x55331f,
  BAMBOO = 0xcdb85c,
  THATCH = 0xbf9a4c,
  CORD = 0x5a4632,
  STONE = 0x93a096,
  DSTONE = 0x5f6e66,
  RED = 0xd8352a,
  WHITE = 0xf6f2e6,
  SAIL = 0xa8462e,
  IRON = 0x3a3a38;
const LAMP = [3.4, 1.7, 0.5];

const Yv = new Vector3(0, 1, 0),
  _q = new Quaternion(),
  _e = new Euler(),
  _d = new Vector3();
/** A round rod from a to b (a pole, a brace, a cord), closed at its ends. */
function rod(s, col, a, b, r, seg = 5, open = false) {
  _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const L = _d.length();
  if (L < 1e-4) return;
  _q.setFromUnitVectors(Yv, _d.multiplyScalar(1 / L));
  _e.setFromQuaternion(_q, 'XYZ');
  s.add(new CylinderGeometry(r, r, L, seg, 1, open), col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, _e.x, _e.y, _e.z);
}

/** The lift-net platform. y = 0 is the water; the deck 6 m square at y 2.6, the net out at +Z. About 9 m high. */
export function fishnet(s, g, far) {
  const D = 2.6, // deck height
    H = 2.9; // half the stilt spacing
  s.surf('wood');
  // the stilts, driven into the bed, each a little out of true; and the cross-braces on the four outer faces
  for (const x of [-H, 0, H]) for (const z of [-H, 0, H]) s.cyl(0.13, 0.17, D + 3.6, x + ((x * 7 + z * 3) % 0.12), -3.6, z, TEAK, far ? 5 : 6); // (down 3.6 m: to the bank or the bed)
  for (const k of [-1, 1]) {
    rod(s, DTEAK, [k * H, -1.2, -H], [k * H, D - 0.3, H], 0.06, 4);
    rod(s, DTEAK, [-H, -1.2, k * H], [H, D - 0.3, k * H], 0.06, 4);
  }
  // the deck: three bearers along X, then planks across them with a finger's gap between
  for (const z of [-H, 0, H]) s.box(2 * H + 0.6, 0.22, 0.24, 0, D - 0.22, z, DTEAK);
  for (let i = 0; i < 12; i++) s.box(0.5, 0.07, 2 * H + 0.5, -H - 0.05 + i * 0.53, D, 0, i % 3 ? TEAK : 0x7a4a2a);
  // the shelter at the back: four posts, woven walls on three sides, a hipped roof of thatch on a ridge
  const hy = D + 0.07;
  for (const [x, z] of [
    [-2.2, -2.6],
    [2.2, -2.6],
    [-2.2, -0.4],
    [2.2, -0.4],
  ])
    s.box(0.14, 2.3, 0.14, x, hy, z, DTEAK);
  s.surf('thatch');
  if (!far) {
    s.box(4.3, 1.5, 0.06, 0, hy + 0.1, -2.62, BAMBOO);
    for (const k of [-1, 1]) s.box(0.06, 1.5, 2.1, k * 2.22, hy + 0.1, -1.5, BAMBOO);
    // (the weave: a darker course every fourth hand)
    for (let y = 0.35; y < 1.5; y += 0.38) s.box(4.32, 0.05, 0.07, 0, hy + 0.1 + y, -2.6, 0x9c8a46);
  } else s.box(4.3, 1.5, 2.1, 0, hy + 0.1, -1.5, BAMBOO);
  s.add(new ConeGeometry(3.6, 1.9, 4, 1).rotateY(Math.PI / 4), THATCH, 0, hy + 2.3 + 0.95, -1.5, 0, 0, 0, 1, 1, 0.62); // (turned before it is squeezed: a hipped roof, not a rhombus)
  s.surf('wood');
  s.box(0.12, 0.12, 0.6, 0, hy + 3.2, -1.5, DTEAK); // (the ridge's finial)
  // the A-frame at the front edge and the boom across it: heel inboard over the shelter, head out over the net
  const pv = [0, D + 5.4, H + 0.2],
    heel = [0, D + 4.1, -H - 0.6],
    head = [0, D + 6.8, H + 7.4];
  for (const k of [-1, 1]) rod(s, BAMBOO, [k * 1.6, D, H], [k * 0.12, pv[1] + 0.1, pv[2]], 0.11, 6);
  rod(s, DTEAK, [-0.5, pv[1] - 0.15, pv[2]], [0.5, pv[1] - 0.15, pv[2]], 0.08, 5); // (the pin it turns on)
  rod(s, BAMBOO, heel, head, 0.16, 6);
  rod(s, BAMBOO, [heel[0], heel[1] - 0.25, heel[2] + 1.0], [head[0], head[1] - 0.25, head[2] - 2.0], 0.1, 5); // (a second cane lashed under it)
  // the net's four spars, bent canes from the boom's head down to the net's corners; the net square between their tips
  const C = [0, 1.4, H + 7.4],
    W = 4.2,
    corners = [
      [-W, 1.4, C[2] - W],
      [W, 1.4, C[2] - W],
      [W, 1.4, C[2] + W],
      [-W, 1.4, C[2] + W],
    ];
  for (const c of corners) {
    const m = [(head[0] + c[0]) * 0.5 + c[0] * 0.12, (head[1] + c[1]) * 0.5 + 0.5, (head[2] + c[2]) * 0.5 + (c[2] - C[2]) * 0.12];
    rod(s, BAMBOO, head, m, 0.07, 5);
    rod(s, BAMBOO, m, c, 0.06, 5);
  }
  s.surf('cloth');
  // (r16, the review of round 15: "the far version loses the net: the boom and its ropes end in the air over nothing". The net
  //  IS the prop. Far off it is kept, coarser (four meshes a side, its cords thicker), with the ropes that hold the boom and
  //  the counterpoise, which hung in the air without them.)
  {
    // the net: cords both ways, sagging to its middle; its edge rope heavier
    const sag = (x, z) => 1.15 * (1 - (x / W) ** 2) * (1 - ((z - C[2]) / W) ** 2);
    const N = far ? 4 : 6,
      M = far ? 2 : 4,
      TH = far ? [0.07, 0.04] : [0.035, 0.018];
    for (let i = 0; i <= N; i++) {
      const t = -W + (2 * W * i) / N,
        edge = i === 0 || i === N;
      for (let j = 0; j < M; j++) {
        const a = -W + (2 * W * j) / M,
          b = -W + (2 * W * (j + 1)) / M;
        rod(s, CORD, [a, 1.4 - sag(a, C[2] + t), C[2] + t], [b, 1.4 - sag(b, C[2] + t), C[2] + t], TH[edge ? 0 : 1], 3, true);
        rod(s, CORD, [t, 1.4 - sag(t, C[2] + a), C[2] + a], [t, 1.4 - sag(t, C[2] + b), C[2] + b], TH[edge ? 0 : 1], 3, true);
      }
    }
    // the lifting cords and the stays from the A-frame's head to the boom
    rod(s, CORD, [0, pv[1] + 0.1, pv[2]], [0, head[1] - 0.1, head[2] - 3], 0.025, 3);
    rod(s, CORD, [0, pv[1] + 0.1, pv[2]], [0, heel[1] + 0.1, heel[2] + 2], 0.025, 3);
    // the counterpoise at the heel: a basket of stones on three ropes
    for (const k of [-1, 0, 1]) rod(s, CORD, [heel[0], heel[1] - 0.1, heel[2] + 0.3], [k * 0.35, heel[1] - 1.4, heel[2] + 0.3 + (k ? 0 : 0.3)], 0.02, 3);
  }
  s.surf('wood');
  s.cyl(0.42, 0.34, 0.5, 0, heel[1] - 1.9, heel[2] + 0.4, BAMBOO, far ? 6 : 8); // (the basket)
  s.surf('rock');
  if (!far) for (let i = 0; i < 4; i++) s.rock(0.18, -0.2 + (i % 2) * 0.4, heel[1] - 1.4, heel[2] + 0.25 + (i >> 1) * 0.3, DSTONE, 1, 0.8, 1, 40 + i, 0, 0.3);
  // a ladder from the water to the deck at the side, and a sampan's mooring post
  s.surf('wood');
  if (!far) {
    for (const k of [-0.25, 0.25]) s.box(0.07, D + 3.0, 0.07, H + 0.35, -2.4, k, BAMBOO);
    for (let y = 0.2; y < D; y += 0.42) s.box(0.06, 0.05, 0.56, H + 0.35, y, 0, BAMBOO);
  }
  // the lamps: one hung from the boom's head, one under the eave
  s.surf(null);
  s.cyl(0.2, 0.24, 0.12, head[0], head[1] - 0.9, head[2], DTEAK, 6);
  s.cyl(0.24, 0.2, 0.12, 0, D + 1.95, 0.0, DTEAK, 6);
  rod(s, CORD, [head[0], head[1] - 0.1, head[2]], [head[0], head[1] - 0.75, head[2]], far ? 0.04 : 0.015, 3); // (r16: kept far off: the lamp hung from nothing)
  if (!far) s.cyl(0.18, 0.18, 0.08, head[0], head[1] - 1.5, head[2], DTEAK, 6);
  if (g) {
    g.ball(0.26, head[0], head[1] - 1.2, head[2], LAMP, 1, 1.3, 1, 7);
    g.ball(0.24, 0, D + 1.7, 0.0, LAMP, 1, 1.3, 1, 7);
  }
}

/** The junk at anchor. y = 0 is the water; bow at +Z, about 17 m long, 4.6 wide; the mainmast 14 m. */
export function junk(s, g, far) {
  const L = 8.4,
    half = (a) => (a < 0 ? 2.3 * (1 - 0.45 * (-a) ** 3) : 2.3 * Math.pow(Math.max(0, 1 - a ** 2.6), 0.5)) + 0.05, // (the stern square, the bow fine)
    bot = (a) => -0.9 + 0.5 * Math.abs(a) ** 2.2,
    top = (a) => (a < 0 ? 1.3 + 1.7 * (-a) ** 2.4 : 1.3 + 0.9 * a ** 2.6), // (a high square stern, a lower raked bow)
    at = (z) => Math.max(-1, Math.min(1, z / L));
  // the hull: a box of a few segments bent to shape (as the sampan's), its sheer and floor following the lines above
  s.surf('wood');
  const hull = new BoxGeometry(1, 1, 1, 2, far ? 2 : 3, far ? 10 : 16),
    p = hull.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) * 2,
      h = p.getY(i) + 0.5,
      z = p.getZ(i) * 2 * L,
      a = at(z),
      w = half(a) * (0.55 + 0.45 * Math.sqrt(h));
    p.setXYZ(i, x * w, bot(a) + h * (top(a) - bot(a)), z);
  }
  hull.computeVertexNormals();
  s.add(hull, 0x4a2e1c);
  // the wales: a rubbing strake each side along the sheer and one lower, standing out of the planking
  for (const k of [-1, 1])
    for (const [dy, th] of [
      [-0.05, 0.16],
      [-0.75, 0.1],
    ]) {
      const n = far ? 5 : 9;
      for (let i = 0; i < n; i++) {
        const z0 = -L * 0.92 + (1.84 * L * i) / n,
          z1 = -L * 0.92 + (1.84 * L * (i + 1)) / n,
          a0 = at(z0),
          a1 = at(z1);
        rod(s, i % 2 ? DTEAK : 0x3a2416, [k * (half(a0) + 0.03), top(a0) + dy, z0], [k * (half(a1) + 0.03), top(a1) + dy, z1], th, 4);
      }
    }
  // the deck house aft, a curved roof over it; the transom's painted board; the rudder post
  s.box(3.2, 1.6, 4.0, 0, 1.25, -5.0, TEAK);
  s.surf('tile');
  s.add(new CylinderGeometry(2.6, 2.6, 4.4, far ? 6 : 10, 1, false, -0.75, 1.5), 0x3d3a34, 0, 2.03, -5.0, -Math.PI / 2, 0, 0, 1, 1, 0.42); // (an arc of a drum, flattened: its eaves on the house's top at 2.85)
  s.surf('paint');
  s.box(2.2, 1.2, 0.08, 0, top(-1) - 1.3, -L - 0.05, RED);
  s.surf('wood');
  s.box(0.3, 2.6, 0.3, 0, -0.9, -L - 0.26, DTEAK);
  // the masts, each with its sail furled down on its boom; the lifts and halyard from the head
  for (const [z, h, sw] of [
    [1.6, 14, 6.6],
    [5.6, 9.5, 4.4],
  ]) {
    const y0 = top(at(z)) - 0.8;
    s.cyl(0.13, 0.22, h, 0, y0, z, TEAK, far ? 6 : 8);
    // the furled sail: the boom, the bundle of cloth on it and the ends of its battens through the bundle
    rod(s, BAMBOO, [0, y0 + 2.2, z - sw * 0.25], [0, y0 + 2.2, z + sw * 0.75], 0.09, 5);
    s.surf('cloth');
    s.add(new CylinderGeometry(0.42, 0.42, sw * 0.9, far ? 6 : 8), SAIL, 0, y0 + 2.62, z + sw * 0.25, Math.PI / 2, 0, 0, 0.8, 1, 1);
    s.surf('wood');
    if (!far) {
      for (let i = 0; i < 5; i++) rod(s, DTEAK, [0, y0 + 2.4 + i * 0.12, z - sw * 0.2], [0, y0 + 2.4 + i * 0.12, z + sw * 0.7], 0.035, 3);
      s.surf('cloth');
      rod(s, CORD, [0, y0 + h - 0.2, z], [0, y0 + 2.7, z + sw * 0.6], 0.02, 3); // (the lift)
      rod(s, CORD, [0, y0 + h - 0.2, z], [0, y0 + 2.7, z - sw * 0.15], 0.02, 3); // (the halyard)
      rod(s, CORD, [0, y0 + h - 0.4, z], [1.9, top(at(z)) - 0.1, z - 1.5], 0.018, 3); // (the shrouds)
      rod(s, CORD, [0, y0 + h - 0.4, z], [-1.9, top(at(z)) - 0.1, z - 1.5], 0.018, 3);
      s.surf('wood');
    }
    // its pennant at the head
    s.surf('cloth');
    s.add(new BoxGeometry(0.03, 0.5, 1.4), RED, 0, y0 + h - 0.35, z - 0.75);
    s.surf('wood');
  }
  // the anchor cable out over the bow, down into the water
  if (!far) {
    s.surf('cloth');
    rod(s, CORD, [0, top(1) - 0.2, L - 0.2], [0, -0.3, L + 5], 0.05, 4);
    s.surf('wood');
    s.box(0.5, 0.35, 0.5, 0, top(0.95) - 0.25, L - 0.9, DTEAK); // (the windlass block)
  }
  // the stern lantern
  s.surf(null);
  s.box(0.06, 1.0, 0.06, 0, top(-1) - 0.2, -L + 0.4, DTEAK);
  s.cyl(0.22, 0.26, 0.1, 0, top(-1) + 0.8, -L + 0.4, DTEAK, 6);
  if (g) g.ball(0.26, 0, top(-1) + 0.55, -L + 0.4, LAMP, 1, 1.3, 1, 7);
}

/** A channel marker. y = 0 the water; about 6.5 m high. */
export function marker(s, g, far) {
  s.surf('rock');
  for (let i = 0; i < (far ? 3 : 6); i++) {
    const a = i * 1.05 + 0.3;
    s.rock(0.9, Math.cos(a) * 1.3, -0.5, Math.sin(a) * 1.3, i % 2 ? STONE : DSTONE, 1, 0.7, 1, 50 + i, 0, 0.35);
  }
  s.surf('masonry');
  s.cyl(1.05, 1.25, 1.6, 0, -0.6, 0, DSTONE, far ? 7 : 9);
  s.cyl(0.85, 1.0, 1.7, 0, 1.0, 0, STONE, far ? 7 : 9);
  s.cyl(0.66, 0.8, 1.6, 0, 2.7, 0, STONE, far ? 7 : 9);
  // the painted band and the cap stone
  s.surf('paint');
  s.cyl(0.925, 0.97, 0.5, 0, 1.6, 0, RED, far ? 7 : 9); // (a hand proud of the drum it is painted round: inside it, it was not seen)
  s.cyl(0.905, 0.93, 0.35, 0, 2.1, 0, WHITE, far ? 7 : 9);
  s.surf('masonry');
  s.cyl(0.78, 0.78, 0.2, 0, 4.3, 0, DSTONE, far ? 7 : 9);
  // the iron cage on top, the lamp in it, its cap
  s.surf('iron');
  for (let i = 0; i < (far ? 3 : 4); i++) {
    const a = (i * Math.PI * 2) / (far ? 3 : 4) + 0.4;
    s.box(0.06, 1.1, 0.06, Math.cos(a) * 0.36, 4.5, Math.sin(a) * 0.36, IRON);
  }
  s.cyl(0.46, 0.4, 0.1, 0, 4.5, 0, IRON, 8);
  s.add(new ConeGeometry(0.5, 0.45, 8), IRON, 0, 5.82, 0);
  s.surf(null);
  if (g) g.ball(0.24, 0, 5.05, 0, LAMP, 1, 1.4, 1, 7);
  void Shape;
  void ExtrudeGeometry;
}
