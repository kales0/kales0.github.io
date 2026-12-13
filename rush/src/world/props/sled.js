// THE FREIGHT SLED (the Deeps' prop `sled`): a hauler's flat-bed lifter, flown by the show along its lanes (shows/deeps.js).
//
// What it replaced (round 13): a box hull bent at the nose, a box cabin, four boxes of load, two tubs on boxes for lifters
// burning out of a glowing CONE each. From the seat after the big ramp (s 11160-11280) the owner's GPU reviews saw "orange flat
// squares drift in the sky" (DEEPS-G21, round 11 and again in round 12): it read as nothing at all, and fire drawn as a cone is
// against the standing rules ("no fire, smoke or exhaust as polygons").
//
// What it is now, so that it reads as a working craft from below and from the side at a hundred metres:
//   the HULL: a long hull with a raked nose and a shallow V keel, its belly in dark plate and its sides in the hauliers' orange,
//     a rubbing strake along each side and a dark band of plating along the waterline it never sees;
//   the BED: a deck plate with tie-down rails down both edges, the load on it: crates of three sizes and a drum, each strapped
//     down with two bands, the straps standing proud of the crates;
//   the CABIN aft: battered in at the top, its windscreen lit from inside, a roof with a mast and a beacon;
//   the LIFTERS: a stub wing either side, deeper at the root, carrying a nacelle: a drum with an intake ring round its top and
//     a nozzle ring under it; what burns in it is a disc of light set up inside the nozzle (never a cone), and the warm of it
//     on the nacelle's skirt;
//   two small fins aft, navigation lamps red and green on the nacelles, a keel lamp line and a lamp under the nose.
// Nose towards +X, deck at about y = 0.4, origin in the middle of the hull. About 1700 triangles, five of them in the air at once.
import { BoxGeometry, CylinderGeometry, TorusGeometry } from 'three';

const ORANGE = 0xd8683a,
  BELLY = 0x3a3440,
  DECK = 0x5a5660,
  IRON = 0x2c2832,
  STRAP = 0x1e1a20,
  CAB = 0x2a2e38;

export function sled(s, g) {
  // the hull: a box of 12 x 2 x 4 cells, its nose raked in and up, its bottom drawn down into a shallow V
  const hull = new BoxGeometry(7.2, 0.9, 2.8, 12, 2, 4),
    P = hull.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i) / 3.6,
      y = P.getY(i),
      z = P.getZ(i),
      nose = Math.max(0, x);
    let yy = y,
      zz = z * (1 - 0.5 * nose * nose);
    if (y < 0) yy = y * (1 - 0.6 * nose * nose) - 0.16 * (1 - Math.abs(z) / 1.4) * (1 - nose); // (the V of the keel)
    P.setXYZ(i, P.getX(i), yy, zz);
  }
  hull.computeVertexNormals();
  s.surf('paint');
  s.add(hull, BELLY, 0, 0, 0, 0, 0, 0, 1, 1, 1, ORANGE); // (dark under, orange above: the belly plate is what is seen from the road)
  // rubbing strakes along the parallel part of each side, standing 4 cm proud
  for (const k of [-1, 1]) s.box(3.6, 0.12, 0.1, -1.6, 0.12, k * 1.44, IRON);
  // the bed: the deck plate a hand above the hull top, tie-down rails along both edges on short posts
  s.surf('metal');
  s.box(6.6, 0.1, 2.5, -0.3, 0.42, 0, DECK);
  for (const k of [-1, 1]) {
    s.add(new CylinderGeometry(0.035, 0.035, 5.2, 5), IRON, -0.6, 0.78, k * 1.18, 0, 0, Math.PI / 2);
    for (let i = 0; i < 5; i++) s.box(0.05, 0.28, 0.05, -3.0 + i * 1.2, 0.52, k * 1.18, IRON);
  }
  // the load: crates and a drum, each strapped down to the rails with two bands
  s.surf('wood');
  for (const [x, z, w, h, d, c] of [
    [-0.7, -0.55, 1.1, 0.8, 1.0, 0xb9735a],
    [-0.6, 0.6, 1.0, 0.95, 1.0, 0x22b8b0],
    [0.6, -0.1, 1.3, 1.05, 1.9, 0xd8c038],
    [1.75, 0.45, 0.8, 0.7, 0.9, 0x8a4f40],
  ]) {
    s.box(w, h, d, x, 0.52, z, c);
    for (const dx of [-w * 0.28, w * 0.28]) {
      s.box(0.07, 0.03, d + 0.04, x + dx, 0.52 + h, z, STRAP); // (over the top…)
      for (const k of [-1, 1]) s.box(0.07, h, 0.03, x + dx, 0.52, z + k * (d / 2 + 0.015), STRAP); // (…and down both sides)
    }
  }
  s.surf('metal');
  s.cyl(0.36, 0.36, 0.9, 1.8, 0.52, -0.6, 0x4a5a5e, 10);
  for (const y of [0.66, 1.26]) s.add(new TorusGeometry(0.37, 0.025, 4, 10), IRON, 1.8, y, -0.6, Math.PI / 2, 0, 0);
  // the cabin aft: battered in at the top; its windscreen lit; the roof with a mast and a beacon
  s.surf('paint');
  const cab = new BoxGeometry(1.6, 1.2, 2.2),
    C = cab.attributes.position;
  for (let i = 0; i < C.count; i++) if (C.getY(i) > 0) C.setXYZ(i, C.getX(i) * 0.82 - 0.08, C.getY(i), C.getZ(i) * 0.86);
  cab.computeVertexNormals();
  s.add(cab, CAB, -2.5, 1.07, 0);
  s.box(1.2, 0.08, 1.8, -2.56, 1.66, 0, ORANGE);
  s.cyl(0.03, 0.03, 0.9, -2.8, 1.74, 0.5, IRON, 4);
  g.box(0.12, 0.12, 0.12, -2.8, 2.64, 0.5, [3.2, 1.2, 0.3]);
  // (the windscreen: a pane leaning with the cabin's front, three centimetres proud of it, framed)
  g.add(new BoxGeometry(0.04, 0.62, 1.66), [0.5, 1.4, 1.6], -1.8 + 0.05, 1.2, 0, 0, 0, 0.18);
  for (const z of [-0.86, 0, 0.86]) s.add(new BoxGeometry(0.07, 0.7, 0.07), IRON, -1.8 + 0.07, 1.2, z, 0, 0, 0.18);
  // two small fins aft, raked
  for (const k of [-1, 1]) s.add(new BoxGeometry(0.9, 0.7, 0.08), ORANGE, -3.3, 0.85, k * 1.2, 0, 0, 0.35); // (their feet let 2 cm into the deck)
  // THE LIFTERS: a stub wing either side, a nacelle on its end
  for (const k of [-1, 1]) {
    s.surf('paint');
    const w = new BoxGeometry(1.4, 0.24, 1.3),
      W = w.attributes.position;
    for (let i = 0; i < W.count; i++) if (W.getZ(i) * k > 0) W.setXYZ(i, W.getX(i) * 0.7, W.getY(i) * 0.6, W.getZ(i)); // (deeper and longer at the root)
    w.computeVertexNormals();
    s.add(w, BELLY, -0.4, -0.05, k * 2.05);
    s.surf('metal');
    const nx = -0.4,
      nz = k * 2.95;
    s.cyl(0.62, 0.62, 1.0, nx, -0.75, nz, 0x3a3e4a, 12); // (the drum)
    s.add(new TorusGeometry(0.62, 0.08, 5, 12), IRON, nx, 0.28, nz, Math.PI / 2, 0, 0); // (the intake ring round its top)
    s.cyl(0.5, 0.5, 0.06, nx, 0.22, nz, 0x1e2026, 12); // (the intake grille, set down inside it)
    s.add(new TorusGeometry(0.6, 0.1, 5, 12), IRON, nx, -0.84, nz, Math.PI / 2, 0, 0); // (the nozzle's lip, under the drum)
    // what burns in it: a disc of light set up inside the nozzle, and the hotter core of it (no cone of fire)
    g.cyl(0.5, 0.5, 0.04, nx, -0.79, nz, [0.4, 2.0, 2.4], 12);
    g.cyl(0.24, 0.24, 0.04, nx, -0.81, nz, [1.6, 3.0, 3.2], 8);
    // a navigation lamp on the outboard face, red to port and green to starboard, on a little hood
    s.box(0.18, 0.06, 0.18, nx + 0.1, -0.12, nz + k * 0.63, IRON);
    g.box(0.12, 0.12, 0.12, nx + 0.1, -0.3, nz + k * 0.64, k > 0 ? [0.4, 3.2, 0.8] : [3.4, 0.5, 0.4]);
  }
  // seen mostly from underneath: a keel lamp line, a lamp under the nose; the stern lamp
  g.box(4.6, 0.06, 0.16, -0.4, -0.66, 0, [0.4, 2.0, 2.4]);
  g.box(0.4, 0.08, 0.4, 2.6, -0.42, 0, [3.0, 2.3, 1.2]);
  g.box(0.06, 0.4, 1.2, -3.63, 0.05, 0, [3.0, 0.9, 0.12]);
  s.surf(null);
}
