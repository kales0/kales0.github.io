// A FLOATING GRANDSTAND (Solstice `hoverstand`, Props.js; placed by scenery/Solstice.js `_hover` / `_stand` beside the Solar
// Crown, the Plunge, the Sky Ladder, the Cliffhanger and the Upside-Down Mile, facing the road, its crowd seated by `seats`).
//
// r13, the GPU review SOL-G12: from the road at s 900-1060 it read as "a thin flat panel with an orange outline floats in the sky
// next to the airship … a brown deck or platform with an orange edge, hanging in the air". It was a slab on an upturned cone:
// four tiers on a box deck, a lathed bowl under it, three nacelles with lit cones, and a strip of amber light all round the deck's
// edge, which is what drew the outline. The owner's bar: "basic polygonal shapes are not acceptable, things need smaller details
// … mechanical stuff need to LOOK functional, and have layers and depth, we want subtle lighting integrated into designs"; and a
// thing that hovers needs visible cues (what holds it up).
//
// Now, so it reads as a grandstand that flies, from the seat (seen from beside and below, 50 m off) and close:
//   - a HULL under the deck, lofted like a ship's: a flat bottom with a keel and frames across it, the sides raking up to a rolled
//     deck edge in cream, the ends chamfered;
//   - the TIERS stepped right down to the deck (they stood on nothing behind their risers), seat backs in rows broken by two
//     aisles with their steps, stepped end walls, a back wall with its pilasters;
//   - a ROOF: four masts through the back, beams cantilevered forward under the sheeting, tie rods from the mast heads, a fascia
//     with the lamps under it lighting the crowd (warm, the only light along the top);
//   - four LIFT PODS at its corners, hung from drums let into the hull: the same ducted fans as the sky-carrier's
//     (props/liftdrive.js, smaller), their blue light deep in the ducts, pulsing (`throb`: the hover cue). (A cone of light
//     under each, tried first, drew as a solid cyan cone: left out.)
//   - navigation lights at the corners in place of the amber strip.
// The crowd sits where it always did: tier i's top at y = 1.1 (i + 1), its middle at z = -1 - 2i (scenery `seats.hoverstand`).
// Front (the road) is +z.
import { BoxGeometry, CircleGeometry, CylinderGeometry, PlaneGeometry } from 'three';
import { liftDrive } from './liftdrive.js';

export function hoverstand(s, g, far, { P, G, loft, bar, pipe }) {
  // ---- the hull: one section [z, y] lofted along x, the ends drawn in
  const SEC = [
      [6.3, 0],
      [6.75, -0.5],
      [5.0, -2.4],
      [1.5, -4.2],
      [-4.0, -4.2],
      [-8.2, -2.4],
      [-9.65, -0.5],
      [-9.3, 0],
    ],
    // (loft runs along its own z with outlines in (x, y); turned a quarter about y after, so its z is our x and its x our -z)
    ring = (w, k) => ({ z: w, pts: SEC.map(([z, y]) => [-(-1.6 + (z + 1.6) * k), -1.4 + (y + 1.4) * k]) });
  s.surf('metal');
  s.add(loft([ring(-16.6, 0.86), ring(-15.4, 1), ring(15.4, 1), ring(16.6, 0.86)]).rotateY(Math.PI / 2), P.dsteel);
  // the rolled deck edge, cream, standing proud of the hull's top all round
  const EDGE = [
      [6.95, 0.12],
      [7.05, -0.45],
      [6.7, -0.7],
      [-9.6, -0.7],
      [-9.95, -0.45],
      [-9.85, 0.12],
    ],
    eRing = (w, k) => ({ z: w, pts: EDGE.map(([z, y]) => [-(-1.45 + (z + 1.45) * k), y]) });
  s.add(loft([eRing(-16.7, 0.9), eRing(-15.6, 1), eRing(15.6, 1), eRing(16.7, 0.9)]).rotateY(Math.PI / 2), P.cream);
  // the keel and the frames across the flat bottom (clear of the pods' drums)
  s.box(30, 0.55, 0.7, 0, -4.7, -1.25, P.black);
  if (!far)
    for (let x = -14.4; x <= 14.4; x += 3.2) {
      if (Math.abs(Math.abs(x) - 11) < 3.2) continue;
      s.box(0.3, 0.32, 5.4, x, -4.45, -1.25, P.steel);
    }
  // a belt of plating down each raking side, standing proud
  // (each square to its face: the front face rakes at 47 degrees, the back at 53; centred 4 cm out, so half its thickness is proud)
  for (const [z, y, rx] of [
    [5.905, -1.477, -0.827],
    [-8.957, -1.474, 0.919],
  ])
    s.add(new BoxGeometry(30.6, 0.18, 0.5), P.steel, 0, y, z, rx, 0, 0);

  // ---- the lift pods: a drum let into the hull, the flange, the ducted fan under it, the downwash
  const yH = -5.0,
    K = 0.55;
  for (const x of [-11, 11])
    for (const z of [2.5, -5.5]) {
      s.surf('metal');
      s.cyl(2.38, 2.38, 3.3, x, -5.3, z, P.dsteel, far ? 8 : 10);
      if (far) {
        // (far: the pod as its outline only: the cowl a drum flaring to its lip, the duct's mouth dark)
        s.cyl(2.72, 2.5, 1.7, x, -6.55, z, 0x30353d, 8);
        s.cyl(1.9, 1.9, 0.05, x, -6.6, z, P.black, 8);
        continue;
      }
      s.cyl(2.62, 2.62, 0.26, x, -4.92, z, P.steel, 10);
      s.cyl(2.46, 2.46, 0.12, x, -4.5, z, P.black, 10);
      liftDrive(s, g, x, z, yH, { far, k: K, seg: 10, light: [0.55, 1.9, 3.6] });
    }

  // ---- the tiers, stepped down to the deck; seat backs broken at two aisles; the aisles' steps
  const AISLE = [-7, 7];
  for (let i = 0; i < 4; i++) {
    s.surf('concrete').box(28, (i + 1) * 1.1, 2, 0, 0, -1 - i * 2, i % 2 ? P.teal : P.cream);
    s.surf('paint');
    // (far: each tier's band of seat backs in one length, the same colours at the same height)
    if (far) s.box(27.6, 0.42, 0.12, 0, i * 1.1 + 1.1, -1 - i * 2 - 0.9, i % 2 ? P.red : P.gold);
    else
      for (const [a, b] of [
        [-13.8, AISLE[0] - 0.8],
        [AISLE[0] + 0.8, AISLE[1] - 0.8],
        [AISLE[1] + 0.8, 13.8],
      ])
        s.box(b - a, 0.42, 0.12, (a + b) / 2, i * 1.1 + 1.1, -1 - i * 2 - 0.9, i % 2 ? P.red : P.gold);
    if (!far)
      for (const x of AISLE) {
        s.surf('concrete').box(1.4, 0.55, 1.0, x, i * 1.1, -i * 2 + 0.5, P.concrete);
        s.surf('metal').box(0.06, 0.9, 0.06, x + 0.75, i * 1.1 + 0.55, -i * 2, P.steel);
      }
  }
  // the end walls, stepped with the tiers, and their copings
  s.surf('metal');
  for (const k of [-1, 1])
    for (let i = 0; i < 4; i++) {
      s.box(0.3, (i + 1) * 1.1 + 1.0, 2, k * 14.15, 0, -1 - i * 2, P.dsteel);
      if (!far) s.box(0.42, 0.1, 2.04, k * 14.15, (i + 1) * 1.1 + 1.0, -1 - i * 2, P.steel);
    }
  // the back wall and its pilasters
  s.box(30, 7.4, 0.4, 0, 0, -8.2, P.dsteel);
  s.box(30.2, 0.3, 0.6, 0, 7.4, -8.2, P.steel);
  if (!far) for (const x of [-9, 0, 9]) s.box(0.5, 7.2, 0.4, x, 0, -8.55, P.steel);

  // ---- the front: the apron's plating, the glass parapet in its rail, lamps at its foot
  s.box(30, 0.08, 6, 0, 0.12, 3.05, P.steel);
  s.box(30, 1.1, 0.25, 0, 0, 5.8, P.gold);
  g && g.box(29.4, 0.9, 0.06, 0, 1.15, 5.8, [0.2, 0.36, 0.44]);
  s.box(30, 0.08, 0.12, 0, 2.1, 5.8, P.steel);
  for (let x = -14.7; x <= 14.8; x += 4.9) s.box(0.1, 1.0, 0.1, x, 1.1, 5.8, P.steel);
  if (g && !far) for (let x = -12; x <= 12; x += 4) g.box(0.3, 0.12, 0.12, x, 0.2, 5.5, G.warm);

  // ---- the roof: masts through the back, beams forward under the sheeting, ties from the mast heads, the fascia and its lamps
  s.surf('metal');
  for (const x of [-13.5, -4.5, 4.5, 13.5]) {
    s.cyl(0.3, 0.34, 12.4, x, 0, -8.75, P.dsteel, far ? 6 : 8);
    // (the beam under the sheeting, which rises 0.6 m from the back to the front edge)
    bar(s, P.dsteel, [x, 8.38, -8.75], [x, 8.98, 2.7], 0.45, 0.6);
    if (!far) pipe(s, P.steel, [x, 12.2, -8.75], [x, 9.5, 2.3], 0.07, 4);
  }
  s.add(new BoxGeometry(31, 0.28, 11.6), 0x66707c, 0, 9.12, -2.85, -0.052, 0, 0);
  // (the sheeting in runs, a standing seam every 1.6 m, and a cream band along its front edge: from above, where the road looks
  //  down on a stand, it read as a pale board)
  // (r14: tried as 'seam' decals: from above the strips' lit tops read as lines and the decals hardly at all: kept as strips)
  if (!far) for (let x = -14.4; x <= 14.41; x += 3.2) s.add(new BoxGeometry(0.1, 0.12, 11.5), P.steel, x, 9.3, -2.85, -0.052, 0, 0);
  s.add(new BoxGeometry(31, 0.1, 1.0), P.cream, 0, 9.55, 2.4, -0.052, 0, 0);
  // (r13 round 2, issues/solstice-r13.md SOL-R2: "hoverstands seen from directly above at The Plunge are mostly plain roof": the
  //  roof as the road looks down on it. The festival's sun painted on the sheeting in the middle, gold on a cream ground with
  //  twelve rays; a skylight each side of it, lit from the stand below; four mushroom vents along the back; a gutter hung under
  //  the back edge; amber marker lamps along the front band. Each part placed in the sheeting's own tilted frame, `onRoof`:
  //  `h` above its top face.)
  {
    const A = -0.052,
      c = Math.cos(A),
      sn = Math.sin(A),
      onRoof = (geo, col, x, zl, h, ry = 0, G2 = s) => {
        const yl = 0.14 + h;
        G2.add(geo, col, x, 9.12 + yl * c - zl * sn, -2.85 + yl * sn + zl * c, A, ry, 0);
      };
    s.surf('paint');
    // (r14: the paint as paint: the discs and rays their top faces only, where the boards 4 cm thick were: no rims, no undersides)
    // (THE FAR VERSION KEEPS THE SUN'S TWO DISCS: without them the roof lost its sun at the swap, a cream and gold patch
    //  eight metres across going plain grey: seen on the card, near beside far. Its rays and the roof's fittings are near only.)
    onRoof(new CircleGeometry(3.9, far ? 14 : 24).rotateX(-Math.PI / 2), P.cream, 0, 0, 0.03);
    onRoof(new CircleGeometry(1.9, far ? 12 : 20).rotateX(-Math.PI / 2), P.gold, 0, 0, 0.07);
    if (!far)
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2,
          r = 2.85;
        onRoof(new PlaneGeometry(0.42, 1.5).rotateX(-Math.PI / 2), i % 2 ? 0xe8a92a : P.gold, Math.sin(a) * r, Math.cos(a) * r, 0.07, a);
      }
    s.surf('metal');
    if (!far)
      for (const x of [-6.4, 6.4]) {
        onRoof(new BoxGeometry(2.6, 0.16, 3.4), P.dsteel, x, 0.4, 0.06);
        onRoof(new BoxGeometry(2.2, 0.06, 3.0), 0x1f2a3a, x, 0.4, 0.16);
        if (g) onRoof(new BoxGeometry(2.0, 0.02, 2.8), [0.9, 0.75, 0.5], x, 0.4, 0.2, 0, g);
      }
    if (!far)
      for (const x of [-10, -3.2, 3.2, 10]) {
        onRoof(new CylinderGeometry(0.32, 0.32, 0.55, 8), P.steel, x, -4.2, 0.26);
        onRoof(new CylinderGeometry(0.62, 0.5, 0.18, 8), P.steel, x, -4.2, 0.6);
      }
    if (!far) onRoof(new BoxGeometry(31, 0.28, 0.32), P.dsteel, 0, -5.9, -0.3);
    if (g && !far) for (let x = -14.4; x <= 14.41; x += 3.2) onRoof(new BoxGeometry(0.3, 0.1, 0.3), G.amber, x + 1.6, 5.3, 0.05, 0, g);
  }
  s.box(31.2, 0.9, 0.3, 0, 8.45, 2.8, P.dsteel);
  for (let x = -12; x <= 12; x += 6) {
    s.box(2.6, 0.3, 0.7, x, 8.93, 1.5, P.dsteel);
    g && g.box(2.4, 0.12, 0.5, x, 8.85, 1.5, G.white);
  }

  // ---- navigation lights at the corners: red to port, green to starboard, white at the roof's ends
  if (g) {
    for (const z of [6.4, -9.4]) {
      g.ball(0.22, -16.0, 0.3, z, G.red, 1, 1, 1, 5);
      g.ball(0.22, 16.0, 0.3, z, G.green, 1, 1, 1, 5);
    }
    for (const x of [-15.6, 15.6]) g.ball(0.18, x, 8.3, 2.8, G.white, 1, 1, 1, 5);
  }
  s.surf(null);
}
