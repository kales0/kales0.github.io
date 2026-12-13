// THE TOWERS OF THE CHAIRLIFT CLIMB (scenery/Frostbite.js `_climb`: one mesh for all of them, each built to its own height).
//
// The fault (FRO-3, and the GPU review's FROST-G18): from s 8650 to 9050 the road goes up the headwall as "a lift track, not a
// road" at thirty degrees, 20 to 147 m over the snow, and nothing held it up: the world's trestles are left out wherever
// another road is near underneath, and the Low Road runs 21 m to its left on the valley floor, so the deck was a ribbon in the
// air with hoops on it; and from the seat, nothing at all at the road's own height for 400 m.
// What it is now: every 48 m a lattice tower of dark steel either side of the deck, as a lift line has (the lift's own towers
// are this kind), standing on concrete footings in the snow, braced to each other at every third panel, carrying a box girder
// the deck sits on; the two columns go on up past the deck and are joined over it by a truss, eleven metres over the road,
// with the sheave trains the haul rope runs over in the middle, two floodlights looking down the climb and the red lamp on
// top. From the seat the portals step up the climb one behind another with their lamps, and the haul rope runs up over the
// road between them; the columns are seen going down out of sight past the deck's edges.
// Origin: the ground under the road's centre line; x across (the columns at +-X), y up, z up the climb. H: from the ground to
// the girder's top (the underside of the deck). D: how far the road surface is over the girder's top. Built exactly to H,
// panels of about six metres. The Low Road passes 13 m out on the left at its nearest: the columns are 1.8 m wide.
import { BoxGeometry, CylinderGeometry, SphereGeometry, ConeGeometry } from 'three';

export const CLIMB = { X: 11.5, head: 13.5 }; // (the truss's top over the road: the haul rope then runs a metre over the hoops' crowns)
const C = {
  steel: 0x3c4552,
  steel2: 0x2e3540,
  conc: 0x8c9096,
  snow: 0xf4f9ff,
  iron: 0x1e2228,
  navy: 0x1f2f4f,
  wheel: 0x9aa4ae,
  lamp: 0x2a2e36,
};
const GF = [3.0, 3.1, 3.2],
  GR = [3.4, 0.25, 0.15];

function rod(s, col, a, b, th = 0.3, tz = th) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    dz = b[2] - a[2],
    L = Math.hypot(dx, dy, dz);
  s.add(new BoxGeometry(th, L, tz), col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(dz, dy), 0, -Math.asin(dx / L));
}

/** One tower: H ground to girder top, D girder top to the road surface (the head stands that much higher), `slope` the climb's tan. */
export function climbTower(s, g, H, D, slope, far = false, one = 0) {
  // (`one`: +1 or -1 where only that side has room for a column (the Low Road climbs its headwall close by the other): the
  //  girder and the truss are then carried out from the one column as cantilevers, a strut under each, as a hammerhead pier.)
  const X = CLIMB.X,
    TOP = H + D + CLIMB.head, // (the truss over the road)
    half = (y) => 0.9 - Math.min(1, y / (H + 1)) * 0.3; // (the column's half width: 0.9 at the foot, 0.6 at the deck and on up)
  for (const k of one ? [one] : [-1, 1]) {
    const x0 = k * X;
    // the footing and the snow drifted on it
    s.surf('concrete');
    s.box(3.0, 1.8, 3.0, x0, -1.3, 0, C.conc);
    s.surf('snow');
    s.add(new SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), C.snow, x0, -0.2, -1.2, 0, 0, 0, 2.2, 0.75, 1.6);
    s.surf('metal');
    // the four chords, in two runs: foot to deck (tapering) and deck to the truss (straight)
    for (const [cx, cz] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      rod(s, C.steel, [x0 + cx * half(0), 0.5, cz * half(0)], [x0 + cx * half(H), H, cz * half(H)], 0.24);
      rod(s, C.steel, [x0 + cx * half(H), H - 0.1, cz * half(H)], [x0 + cx * half(H), TOP + 0.2, cz * half(H)], 0.22);
    }
    // panels: girts round, a diagonal across each face, alternating
    const panel = (y0, y1, i) => {
      const faces = [
        [
          [-1, -1],
          [1, -1],
        ],
        [
          [1, -1],
          [1, 1],
        ],
        [
          [1, 1],
          [-1, 1],
        ],
        [
          [-1, 1],
          [-1, -1],
        ],
      ];
      for (const [p, q] of faces) {
        const A = (y, c) => [x0 + c[0] * half(y) * 0.97, y, c[1] * half(y) * 0.97];
        rod(s, C.steel2, A(y0, p), A(y0, q), 0.12);
        if (!far) {
          const o = i % 2 ? [p, q] : [q, p],
            B = (y, c) => [x0 + c[0] * half(y) * 1.05, y, c[1] * half(y) * 1.05];
          rod(s, C.steel2, B(y0, o[0]), B(y1, o[1]), 0.09);
        }
      }
    };
    const n = Math.max(3, Math.round(H / 6));
    for (let i = 0; i < n; i++) panel(0.6 + (i * (H - 0.6)) / n, 0.6 + ((i + 1) * (H - 0.6)) / n, i);
    const m = Math.max(2, Math.round((TOP - H) / 4.5));
    for (let i = 0; i < m; i++) panel(H + (i * (TOP - H)) / m, H + ((i + 1) * (TOP - H)) / m, i + n);
  }
  // between the columns, under the deck: a girt and a cross of bracing every third panel (none in the top 3 m: the girder is there)
  if (!one) {
    const n = Math.max(3, Math.round(H / 6));
    for (let i = 3; i < n; i += 3) {
      const y = 0.6 + (i * (H - 0.6)) / n,
        y2 = 0.6 + (Math.max(0, i - 3) * (H - 0.6)) / n;
      if (y > H - 3) break;
      for (const z of [-0.5, 0.5]) rod(s, C.steel2, [-X + 0.6, y, z], [X - 0.6, y, z], 0.2);
      if (!far) {
        rod(s, C.steel2, [-X + 0.6, y2 + 0.3, 0], [X - 0.6, y - 0.3, 0], 0.14);
        rod(s, C.steel2, [X - 0.6, y2 + 0.3, 0.12], [-X + 0.6, y - 0.3, 0.12], 0.14);
      }
    }
  }
  // the box girder the deck sits on, laid to the climb along z so the deck bears on it across its width, and its bearing pads
  s.surf('metal');
  if (one) {
    // the cantilevered girder, out to just past the deck's far edge (8.6 m), deepest at the column; a strut up to it from the
    // column, and the arm over the road out to the middle with its strut
    const xa = -one * 9.0,
      xb = one * (X + 0.9),
      L = Math.abs(xb - xa);
    s.add(new BoxGeometry(L, 1.3, 1.6), C.navy, (xa + xb) / 2, H - 0.65, 0, -Math.atan(slope), 0, 0);
    rod(s, C.steel, [one * (X - 0.7), H - 9, 0], [-one * 2.0, H - 1.3, 0], 0.5, 0.6);
  } else s.add(new BoxGeometry(2 * X + 1.8, 1.3, 1.6), C.navy, 0, H - 0.65, 0, -Math.atan(slope), 0, 0);
  if (!far) for (const x of [-6, -2, 2, 6]) s.add(new BoxGeometry(0.9, 0.12, 0.9), C.iron, x, H + 0.04, 0, -Math.atan(slope), 0, 0);
  // the truss over the road: two chords and the diagonals between them, the sheave trains, the lamps
  const yT = TOP - 1.2,
    xL = one ? -one * 2.6 : -X - 0.6, // (the truss's far end: over the road's middle where it is a cantilever)
    xR = one ? one * (X + 0.6) : X + 0.6;
  for (const z of [-0.45, 0.45]) {
    rod(s, C.steel, [xL, yT, z], [xR, yT, z], 0.26);
    rod(s, C.steel, [xL, TOP, z], [xR, TOP, z], 0.26);
    if (one) rod(s, C.steel, [one * (X - 0.6), yT - 6, z], [one * 1.0, yT - 0.15, z], 0.2); // (the arm's strut)
  }
  if (!far && !one)
    for (let i = 0; i < 8; i++) {
      const x0 = -X + (i * 2 * X) / 8,
        x1 = -X + ((i + 1) * 2 * X) / 8;
      for (const z of [-0.45, 0.45]) rod(s, C.steel2, i % 2 ? [x0, yT, z] : [x0, TOP, z], i % 2 ? [x1, TOP, z] : [x1, yT, z], 0.1);
    }
  // (the haul rope runs over the middle, under the truss: a hanger down to each sheave train, the train laid to the climb)
  s.surf('iron');
  for (const x of [-1.2, 1.2]) {
    rod(s, C.iron, [x, yT, 0], [x, yT - 1.4, 0], 0.16);
    s.add(new BoxGeometry(0.3, 0.24, 3.4), C.navy, x, yT - 1.5, 0, -Math.atan(slope), 0, 0);
    if (!far)
      for (const z of [-1.1, -0.37, 0.37, 1.1])
        s.add(new CylinderGeometry(0.28, 0.28, 0.12, 10), C.wheel, x, yT - 1.62 - z * slope * 0.9, z * 0.9, 0, 0, Math.PI / 2);
  }
  // floodlights on brackets either side of the middle, looking down the climb (toward -z) and down
  if (one && !far)
    for (let i = 0; i < 5; i++) {
      const x0 = xL + ((xR - xL) * i) / 5,
        x1 = xL + ((xR - xL) * (i + 1)) / 5;
      for (const z of [-0.45, 0.45]) rod(s, C.steel2, i % 2 ? [x0, yT, z] : [x0, TOP, z], i % 2 ? [x1, TOP, z] : [x1, yT, z], 0.1);
    }
  for (const x of one ? [one * 5] : [-5, 5]) {
    rod(s, C.iron, [x, yT, 0], [x, yT - 0.6, -0.4], 0.07);
    s.add(new BoxGeometry(0.75, 0.55, 0.5), C.lamp, x, yT - 0.8, -0.55, 0.7, 0, 0);
    g.add(new BoxGeometry(0.6, 0.42, 0.03), GF, x, yT - 0.8 - 0.26 * Math.sin(0.7), -0.55 - 0.26 * Math.cos(0.7), 0.7, 0, 0);
  }
  for (const k of one ? [one] : [-1, 1]) {
    s.cyl(0.05, 0.05, 0.8, k * X, TOP + 0.13, 0, C.steel, 5);
    g.add(new SphereGeometry(0.13, 6, 4), GR, k * X, TOP + 1.05, 0);
    s.add(new ConeGeometry(0.16, 0.12, 6), C.iron, k * X, TOP + 1.22, 0);
  }
}
