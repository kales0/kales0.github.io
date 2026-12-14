// THE STEEL ON THE ICE PIERS (Leviathan Sound / Wake: props `pierhead` and `piergirder`; round 13).
//
// Why: the GPU review after round 12 (issues/wake-gpu2.md, part V) found WAKE-G10 "DOES NOT HOLD": "`pierhead` is unchanged: a
// bare beam on two discs and two struts". Seen in the world on the card it was worse than plain: the girder was 12.6 m long
// under a deck 26-31 m wide, so the deck's outer halves stood on nothing; the deck's underside hung 1.25 m clear of the girder
// with nothing between (the road floating over its own pier); and the clamp collar sat where the column is still wide and
// rough, so the ice came through it in white teeth. The owner's bar: "no mistakes like .. parts floating / disconnected that
// should be connected, or missing supports or finer details on things.. mechanicaly stuff need to LOOK functional, and have
// layers and depth".
//
// What it is now. A HAMMERHEAD of riveted plate: a box girder across the road, deep over the column (2.4 m) and haunched down
// to 1 m at its ends, its webs stiffened every 1.6 m, spliced with cover plates, flanged top and bottom; on its top, four
// BEARINGS (sole plate, dark elastomer pad, top plate, keeper bolts) that the deck truly rests on; under it, two raking tube
// struts from a clamp at the column's head out to the girder's quarter points, with gusset plates at both ends. The column
// (`pier`, Leviathan.js) now ends 2.6 m under the girder's top, its last quarter straight, and the clamp is a banded sleeve
// round that straight part with a bearing plinth on top under the girder's middle. Frost lies on what faces up; icicles hang
// from the bottom flange; a caged amber lamp under each end (a warning light for whatever flies the Sound low).
//
// Two props because the girder is drawn as long as the deck is wide (`piergirder` is stretched in X only, 1 to 1.25 times, by
// the deck's half-width: it is all boxes and plates along X, which stretch true), while the sleeve and its bolts are round
// and must not be (`pierhead`, drawn its own size). Origin of both: the top of the girder at the road's centre line, X across
// the road; the deck's underside is 1.25 m over it.
import { BoxGeometry, BufferAttribute, BufferGeometry, ConeGeometry, CylinderGeometry, Vector3 } from 'three';

const ST = 0x6c7480, // the steel, painted (a grey-blue that has seen weather)
  DS = 0x3c424c, // shadowed/darker plate
  PAD = 0x22252b, // elastomer
  SNOW = 0xfff4f6,
  ICE = 0xd8f0f6,
  LAMP = [3.2, 1.7, 0.6];

// the girder's half-length as built (it is stretched by the deck's half-width / HALF), its depth over the column and at its ends
export const HALF = 12.4;
const D0 = 2.4,
  D1 = 1.0,
  HC = 2.4, // (half-length of the deep middle, over the column)
  BW = 0.5; // (half-width of the box)
const depth = (x) => {
  const a = Math.abs(x);
  return a <= HC ? D0 : D0 + (D1 - D0) * Math.min(1, (a - HC) / (HALF - HC));
};

// a prism: a convex outline in X-Y (counter-clockwise seen from +Z) pushed from z0 to z1
function prism(pts, z0, z1) {
  const pos = [],
    n = pts.length,
    tri = (a, b, c) => pos.push(...a, ...b, ...c);
  for (let i = 1; i < n - 1; i++) {
    tri([...pts[0], z1], [...pts[i], z1], [...pts[i + 1], z1]);
    tri([...pts[0], z0], [...pts[i + 1], z0], [...pts[i], z0]);
  }
  for (let i = 0; i < n; i++) {
    const [ax, ay] = pts[i],
      [bx, by] = pts[(i + 1) % n];
    tri([ax, ay, z0], [bx, by, z0], [bx, by, z1]);
    tri([ax, ay, z0], [bx, by, z1], [ax, ay, z1]);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.computeVertexNormals();
  return g;
}

// a tube from A to B (both [x, y] in the X-Y plane at z), radius r: turned about Z only (no skew)
function tube(s, A, B, z, r, col, seg = 8) {
  const dx = B[0] - A[0],
    dy = B[1] - A[1],
    L = Math.hypot(dx, dy);
  s.add(new CylinderGeometry(r, r, L, seg, 1, false), col, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, z, 0, 0, -Math.atan2(dx, dy));
}

/** The girder (stretched in X by the deck's half-width / HALF where placed). */
export function pierGirder(s, g) {
  s._settled = true; // (stretched: its layers are kept apart by hand, as the column's are)
  s.surf('metal');
  // the box: one closed prism, webs and flanges in one, its underside haunched
  s.add(
    prism(
      [
        [-HALF, -D1],
        [-HC, -D0],
        [HC, -D0],
        [HALF, -D1],
        [HALF, -0.07],
        [-HALF, -0.07],
      ],
      -BW,
      BW,
    ),
    DS,
  );
  // top flange, wider than the box, and the bottom flange plates following the haunch (proud of the box by their thickness)
  s.box(HALF * 2 + 0.2, 0.07, BW * 2 + 0.5, 0, -0.07, 0, ST);
  s.box(HC * 2, 0.06, BW * 2 + 0.3, 0, -D0 - 0.06, 0, ST);
  for (const k of [-1, 1]) {
    const ax = k * HC,
      bx = k * HALF,
      L = Math.hypot(bx - ax, D0 - D1),
      a = Math.atan2(D0 - D1, HALF - HC);
    s.add(new BoxGeometry(L, 0.06, BW * 2 + 0.3), ST, (ax + bx) / 2, -(D0 + D1) / 2 - 0.06 * Math.cos(a), 0, 0, 0, k * a);
  }
  // the web stiffeners, both faces, every 1.6 m, each as deep as the web is there; the end diaphragm plates
  for (let x = -HALF + 0.8; x <= HALF - 0.79; x += 1.6) {
    if (Math.abs(Math.abs(x) - (HC + 2.2)) < 0.6) continue; // (the splice cover plates stand there)
    const d = depth(x) - 0.13;
    for (const k of [-1, 1]) s.box(0.09, d, 0.14, x, -depth(x) + 0.005, k * (BW + 0.07), ST);
  }
  for (const k of [-1, 1]) s.box(0.06, D1 + 0.06, BW * 2 + 0.36, k * (HALF + 0.03), -D1 - 0.03, 0, ST);
  // splice cover plates on the webs, where the girder was bolted together from three lengths, with their bolt rows
  for (const x of [-HC - 2.2, HC + 2.2])
    for (const k of [-1, 1]) {
      const d = depth(x);
      s.box(0.9, d - 0.25, 0.05, x, -d + 0.12, k * (BW + 0.015), DS); // (let 1 cm into the web, never flush on it)
      // (its bolt rows: round 14, a `rivets` decal down each side of the plate, the bolt heads and the plate's lap line drawn,
      //  where two raised strips stood (24 triangles for 4); laid on the cover plate's face, turned to run up it)
      const L = d - 0.45;
      for (const bx of [-0.3, 0.3])
        s.decal('rivets', L, 0.1, x + bx, -d + 0.22 + L / 2, k * (BW + 0.04), {
          n: [0, 0, k],
          rot: Math.PI / 2,
          rep: [Math.max(1, Math.round(L / 0.1)), 1],
          col: DS,
        });
    }
  // the BEARINGS the deck rests on: sole plate, pad, top plate, the keeper blocks each side; their tops in the deck's underside
  for (const x of [-(HALF - 1.3), -3.8, 3.8, HALF - 1.3]) {
    s.box(1.5, 0.08, 1.1, x, -0.01, 0, ST);
    s.surf('paint').box(1.2, 0.5, 0.86, x, 0.07, 0, PAD);
    s.surf('metal').box(1.4, 0.1, 1.0, x, 0.57, 0, ST);
    s.box(1.0, 0.62, 0.8, x, 0.67, 0, DS); // (the deck's own seating block, up into its underside)
    for (const k of [-1, 1]) s.box(0.14, 0.42, 0.5, x + k * 0.7, 0.07, 0, DS);
  }
  // frost on the top flange each side of the bearings, and on the haunch flanges' upper faces is not seen: only on top
  s.surf('snow');
  for (const [a, b] of [
    [-HALF + 0.1, -HALF + 0.5],
    [-HALF + 2.1, -4.6],
    [-3.0, 3.0],
    [4.6, HALF - 2.1],
    [HALF - 0.5, HALF - 0.1],
  ])
    s.box(b - a, 0.06, BW * 2 + 0.3, (a + b) / 2, -0.005, 0, SNOW);
  // icicles from the bottom flange's edges, longer where the haunch drips to its low ends
  s.surf('paint');
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 18; i++) {
    const x = (rnd() * 2 - 1) * (HALF - 0.6),
      k = i % 2 ? 1 : -1,
      l = 0.25 + rnd() * (0.4 + Math.abs(x) / HALF);
    if (Math.abs(x) < HC + 0.4) continue;
    s.add(new ConeGeometry(0.05 + rnd() * 0.05, l, 5), ICE, x, -depth(x) - 0.08 - l / 2, k * (BW + 0.12), Math.PI, 0, 0);
  }
  // the lamps under each end: a cage of four bars round a lens, on a bracket from the end diaphragm
  s.surf('metal');
  for (const k of [-1, 1]) {
    const x = k * (HALF - 0.5);
    s.box(0.12, 0.5, 0.12, x, -D1 - 0.5, 0, DS);
    s.box(0.42, 0.06, 0.42, x, -D1 - 0.56, 0, DS);
    for (const [cx, cz] of [
      [-0.16, -0.16],
      [0.16, -0.16],
      [-0.16, 0.16],
      [0.16, 0.16],
    ])
      s.box(0.03, 0.34, 0.03, x + cx, -D1 - 0.9, cz, DS);
    s.box(0.36, 0.05, 0.36, x, -D1 - 0.95, 0, DS);
    if (g) g.ball(0.13, x, -D1 - 0.74, 0, LAMP, 1, 1.25, 1, 8);
  }
  s.surf(null);
}

/** The clamp at the column's head, the plinth under the girder's middle and the struts (drawn its own size). */
export function pierHead(s) {
  s._settled = true;
  const R = 2.16; // (the column's straight head is 1.95 at most; the sleeve clears it)
  s.surf('metal');
  // the plinth on the column's top, under the girder's deep middle: masonry plate, pad, sole plate
  s.box(3.4, 0.07, 1.9, 0, -2.68, 0, DS);
  s.surf('paint').box(2.6, 0.08, 1.3, 0, -2.61, 0, PAD);
  s.surf('metal').box(3.0, 0.08, 1.6, 0, -2.53, 0, ST);
  // the sleeve, in two bands with bolted rims, round the straight head of the column
  s.cyl(R, R, 0.7, 0, -3.35, 0, DS, 16);
  s.cyl(R, R, 0.6, 0, -4.05, 0, DS, 16);
  for (const y of [-2.72, -3.4, -4.1]) s.cyl(R + 0.08, R + 0.08, 0.07, 0, y, 0, ST, 16);
  // the bolts through the rims: square heads, ten round
  for (const y of [-2.69])
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 6.2832 + 0.15;
      s.add(new BoxGeometry(0.12, 0.1, 0.1), ST, Math.cos(a) * (R + 0.12), y, Math.sin(a) * (R + 0.12), 0, -a, 0);
    }
  // the struts: from lugs on the sleeve's foot out to the girder's underside at its quarter points (X ±6.6 on the unstretched
  // girder: the girder's stretch moves its quarter points 0 to 1.6 m further, and the gusset there is long enough to take it)
  for (const k of [-1, 1]) {
    const xs = k * (R + 0.1),
      ys = -4.0,
      xe = k * 6.6,
      ye = -depth(6.6) - 0.06;
    for (const z of [-0.32, 0.32]) {
      tube(s, [xs, ys], [xe, ye], z, 0.13, ST, 8);
      // collars at each end of the tube
      const dx = xe - xs,
        dy = ye - ys;
      for (const t of [0.06, 0.94]) s.add(new CylinderGeometry(0.17, 0.17, 0.12, 8), DS, xs + dx * t, ys + dy * t, z, 0, 0, -Math.atan2(dx, dy));
    }
    // the lug on the sleeve and the long gusset under the girder
    s.box(0.5, 0.7, 0.9, k * (R + 0.2), -4.0, 0, DS);
    {
      const a = Math.atan2(D0 - D1, HALF - HC);
      s.add(new BoxGeometry(2.6, 0.3, 0.9), DS, k * 7.0, -depth(7.0) - 0.1, 0, 0, 0, k * a);
    }
    // a tie between the two tubes, halfway
    s.box(0.1, 0.1, 0.64, (xs + xe) / 2, (ys + ye) / 2, 0, DS);
  }
  s.surf(null);
}

/** The deck's half-width → the girder's stretch in X (1 to 1.25). */
export const girderStretch = (hw) => Math.min(1.25, Math.max(1, (hw - 0.4) / HALF));
void Vector3;
