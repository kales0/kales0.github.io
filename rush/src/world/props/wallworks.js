// THE WORKS ON THE WALLS (the Deeps' props `wallpipe`, `pipeclamp`, `pipevalve`, `cablestation`, `gondola`, `cablelamp`,
// placed by `_works` in scenery/Deeps.js).
//
// The fault (GPU review 2, DEEPS-H5 / H11, and the round-12 helpers' own DEE-R2 / R3): from the driver's seat whole stretches of
// the canyon (s 3480-4060, 6120-6300, 7140-7380, 10380-10740, between the Cauldron and the Firefall, and the road out over the
// Drop) had "nothing near the road": bare dark ground, the lava trench, plain dark walls and houses only high on them. The
// ground there has no room (the trench of fire runs beside the road), so what is added uses the walls and the air, each thing
// for a reason a town living in the rock of a planet of fire would have:
//   `wallpipe` / `pipeclamp` / `pipevalve`: the town's HEAT MAINS. The rock under the canyon floor is hot; the town drinks that
//     heat (and the steam it makes of what water it has) through pairs of flanged iron pipes that come out of the rock at the
//     foot of the wall, run up its face on clamps bolted into the stone, and go back into the rock up where the houses are.
//     `wallpipe` is one length (one unit in X: scaled to the length of a piece, about three metres), `pipeclamp` the bracket
//     that holds the pair off the rock, `pipevalve` the end of a run where it turns into the rock (an elbow, a gate valve on
//     each pipe with its hand wheel, and the concrete collar it is let in through).
//   `cablestation` / `gondola`: the CABLEWAY. Nobody walks from one wall of the canyon to the other across a lake of fire: a
//     cable car crosses it, sixty metres up, from a station bolted to the rock of each wall (a steel deck on two trusses, the
//     bull wheel the haul rope runs round, the winding house against the rock, rails and a lamp). The cabins hang from the
//     rope on a grip and a hanger.
//   `cablelamp`: the course's LAMP LINES: an enamelled shade with its lamp, on a short drop from a messenger cable strung wall
//     to wall over the road (the cable itself is the scenery's `cord`).
// Frames: pipes and clamps in the run's own basis (X along the pipe, Y out of the rock, Z across: the pair at z = +-0.3, y = 0,
// the rock at y = -0.75); the valve with X into the rock (the rock face at x = 0.75), Y up; the station with its origin on the
// rock face at the height of the rope, +Z out over the canyon, the rope leaving the bull wheel at x = +-2.2, z = 6.4; the
// gondola and the lamp hung from their origin on the rope, X along it.
import { BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { bake } from './fronts.js';

const C = {
  pipe: 0xa8a6ae, // (the mains are lagged and clad in sheet aluminium, as hot lines are: pale, dulled, catching the fire's light)
  pipe2: 0x9c9aa4,
  band: 0x6c6a74, // (the laps of the cladding sheets, and the straps that hold them)
  flange: 0x2e2a30,
  steel: 0x3a3a44, // (painted structural steel, dark)
  steel2: 0x4c4a56,
  conc: 0x7c7076, // (concrete made with the canyon's own grit: greyed mauve)
  bolt: 0x24222a,
  wheel: 0xb0342a, // (hand wheels painted red)
  plank: 0x6a4a3a,
  cab: 0xc8a050, // (the cabins: the town's ochre)
  cab2: 0x8a3a30,
  glass: 0x1a1824,
};
const HOUSE = 0xa8845a,
  LAMP = [3.6, 1.9, 0.75],
  WARM = [2.6, 1.3, 0.45];

// a rod between two points (round, `r`), any direction
function rod(s, col, a, b, r, seg = 6) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    dz = b[2] - a[2],
    l = Math.hypot(dx, dy, dz);
  if (l < 1e-4) return;
  const g = new CylinderGeometry(r, r, l, seg, 1, false);
  // (a cylinder stands on Y: turn Y on to the rod's direction)
  const yaw = Math.atan2(dx, dz),
    pitch = Math.acos(Math.max(-1, Math.min(1, dy / l)));
  g.rotateX(pitch);
  g.rotateY(yaw);
  s.add(g, col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
}

/** One length of the pair of heat mains: one unit along X. A flange pair at its start end (every joint: one per length). */
export function wallpipe(s) {
  const far = !!s.far;
  s.surf('metal');
  for (const z of [-0.3, 0.3]) {
    // the pipe (open ended: each length runs into the next one's flange)
    s.add(new CylinderGeometry(0.17, 0.17, 1.0, far ? 6 : 10, 1, true), z < 0 ? C.pipe : C.pipe2, 0.5, 0, z, 0, 0, Math.PI / 2);
    if (far) continue;
    // the flange pair at the joint: two plates bolted face to face (each 3 cm thick at a 3 m length: thin in X by the scale)
    s.add(new CylinderGeometry(0.27, 0.27, 0.012, 12), C.flange, 0.006, 0, z, 0, 0, Math.PI / 2);
    s.add(new CylinderGeometry(0.25, 0.25, 0.012, 12), C.flange, 0.019, 0, z, 0, 0, Math.PI / 2);
    // (round 14, decals: the six bolt heads through the pair (72 triangles) are a `boltring` on each outer face: 4. Thin in X by
    //  the scale like the plates, so the least lift)
    for (const [x, nx, d] of [
      [0.0, -1, 0.54],
      [0.025, 1, 0.5],
    ])
      s.decal('boltring', d, d, x, 0, z, { n: [nx, 0, 0], col: C.flange, lift: 0.01 });
    // the laps of the cladding (a sheet every metre) and a stencilled band of paint (which pipe is which: the hot one red)
    for (const x of [0.2, 0.5]) s.add(new CylinderGeometry(0.18, 0.18, 0.012, 10, 1, true), C.band, x, 0, z, 0, 0, Math.PI / 2);
    s.add(new CylinderGeometry(0.175, 0.175, 0.05, 10, 1, true), z < 0 ? 0x9a2a22 : 0x2a6a8a, 0.78, 0, z, 0, 0, Math.PI / 2);
  }
  // the cable conduit that runs up with them, on the outside
  if (!far) s.add(new CylinderGeometry(0.05, 0.05, 1.0, 5, 1, true), 0x2a2830, 0.5, -0.12, 0.62, 0, 0, Math.PI / 2);
  s.surf(null);
}

/** The bracket that holds the pair off the rock: a plate bolted into the stone, two arms, a cross bar and a strap round each pipe. */
export function pipeclamp(s, g) {
  const far = !!s.far;
  s.surf('metal');
  // the plate on the rock (its back a hand's breadth into it: the rock is not flat)
  s.add(new BoxGeometry(0.36, 0.2, 1.3), C.steel, 0, -0.78, 0);
  if (!far)
    for (const z of [-0.5, 0.5])
      for (const x of [-0.11, 0.11]) {
        s.add(new CylinderGeometry(0.04, 0.04, 0.07, 6), C.bolt, x, -0.66, z);
        s.add(new BoxGeometry(0.06, 0.05, 0.06), C.bolt, x, -0.61, z);
      }
  // two arms out from it, braced, and the bar across under the pipes
  for (const z of [-0.52, 0.52]) {
    s.add(new BoxGeometry(0.12, 0.6, 0.1), C.steel2, 0, -0.42, z);
    if (!far) rod(s, C.steel2, [0.16, -0.66, z], [0.03, -0.3, z * 0.8], 0.03, 5);
  }
  s.add(new BoxGeometry(0.16, 0.1, 1.26), C.steel2, 0, -0.19, 0);
  // a saddle and a strap round each pipe, a bolt either side
  for (const z of [-0.3, 0.3]) {
    s.add(new BoxGeometry(0.15, 0.06, 0.3), C.steel, 0, -0.16, z);
    s.add(new TorusGeometry(0.195, 0.022, 4, far ? 6 : 10, Math.PI), C.steel, 0, -0.14, z, 0, Math.PI / 2, 0);
    if (!far) for (const k of [-1, 1]) s.add(new BoxGeometry(0.05, 0.07, 0.05), C.bolt, 0, -0.12, z + k * 0.2);
  }
  // the line's lamp at every bracket, on the outer arm under a little hood: at night the mains are lines of amber points up the rock
  s.add(new BoxGeometry(0.16, 0.05, 0.16), C.steel, 0.06, -0.12, 0.72);
  s.add(new BoxGeometry(0.06, 0.06, 0.2), C.steel, 0.06, -0.19, 0.6);
  g.add(new SphereGeometry(0.075, 6, 4), [3.8, 1.5, 0.3], 0.06, -0.21, 0.72);
  s.surf(null);
}

/** The end of a run: the elbow, a gate valve on each pipe with its hand wheel, and the collar it goes into the rock through. X into the rock. */
export function pipevalve(s, g) {
  const far = !!s.far;
  s.surf('metal');
  for (const z of [-0.3, 0.3]) {
    // the elbow (where the run up the wall turns in) and the pipe on into the rock
    s.add(new SphereGeometry(0.2, far ? 6 : 10, far ? 4 : 7), z < 0 ? C.pipe : C.pipe2, 0, 0, z);
    s.add(new CylinderGeometry(0.17, 0.17, 1.6, far ? 6 : 10, 1, true), z < 0 ? C.pipe : C.pipe2, 0.8, 0, z, 0, 0, Math.PI / 2);
    // the gate valve: its body, flanged both sides, the bonnet up and the hand wheel on its spindle
    s.add(new SphereGeometry(0.26, far ? 6 : 10, far ? 4 : 7), C.flange, 0.36, 0, z, 0, 0, 0, 1, 0.9, 0.85);
    if (far) continue;
    for (const x of [0.12, 0.6]) s.add(new CylinderGeometry(0.27, 0.27, 0.05, 12), C.flange, x, 0, z, 0, 0, Math.PI / 2);
    s.add(new CylinderGeometry(0.1, 0.13, 0.36, 8), C.flange, 0.36, 0.38, z);
    s.add(new CylinderGeometry(0.025, 0.025, 0.3, 5), C.bolt, 0.36, 0.66, z);
    s.add(new TorusGeometry(0.17, 0.022, 4, 12), C.wheel, 0.36, 0.76, z, Math.PI / 2, 0, 0);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      s.add(new BoxGeometry(0.17, 0.025, 0.025), C.wheel, 0.36 + Math.cos(a) * 0.085, 0.76, z + Math.sin(a) * 0.085, 0, -a, 0);
    }
  }
  // the collar in the rock face: a block of concrete round both pipes, chamfered, a steel frame let into its face
  s.surf('concrete');
  s.add(new BoxGeometry(1.0, 1.1, 1.5), C.conc, 1.15, 0, 0);
  s.add(new BoxGeometry(0.2, 0.9, 1.3), C.conc, 0.6, 0, 0);
  s.surf('metal');
  // (r16: the bracket the lamp hangs from, kept far off: the near lamp's light is drawn with the far version too, and hung in the air)
  s.add(new BoxGeometry(0.3, 0.06, 0.18), C.steel, 0.42, 0.62, 0);
  if (!far) {
    s.add(new BoxGeometry(0.06, 1.14, 0.08), C.steel, 0.66, 0, -0.68);
    s.add(new BoxGeometry(0.06, 1.14, 0.08), C.steel, 0.66, 0, 0.68);
    s.add(new BoxGeometry(0.06, 0.08, 1.44), C.steel, 0.66, 0.56, 0);
    // a stencilled plate on the collar and a small lamp over it (it is looked at by someone walking the line)
    s.add(new BoxGeometry(0.03, 0.22, 0.4), 0xd8c038, 0.49, 0.32, 0);
    g.add(new CylinderGeometry(0.06, 0.08, 0.12, 6), WARM, 0.36, 0.53, 0);
  }
  s.surf(null);
}

/** A cableway's station on the wall: origin on the rock face at the height of the rope, +Z out over the canyon. */
export function cablestation(s, g) {
  const far = !!s.far,
    D = 7.6, // (how far the deck reaches out)
    W = 7.2;
  s.surf('metal');
  // the two trusses under the deck: a top chord (the deck's own beam), a bottom chord raking back down to a foot in the rock, and
  // the web between them
  for (const x of [-W / 2 + 0.4, W / 2 - 0.4]) {
    s.add(new BoxGeometry(0.34, 0.5, D + 1.2), C.steel, x, -1.45, D / 2 - 0.6);
    rod(s, C.steel, [x, -7.2, -0.3], [x, -1.7, D - 0.3], 0.18, 6);
    // (the web is kept in the far version, four-sided: seen against the lit rock it is what says "truss" from across the canyon)
    for (let i = 0; i < 4; i++) {
      const z0 = 0.6 + i * 1.8,
        y0 = -7.2 + ((z0 + 0.3) / D) * 5.5;
      rod(s, C.steel2, [x, y0, z0], [x, -1.7, z0 + 1.8], 0.07, far ? 4 : 5);
      rod(s, C.steel2, [x, y0, z0], [x, -1.7, z0], 0.07, far ? 4 : 5);
    }
    // its foot: a plate and a block of concrete let into the rock
    s.surf('concrete');
    s.add(new BoxGeometry(1.0, 1.4, 1.4), C.conc, x, -7.5, -0.8);
    s.surf('metal');
  }
  // cross beams, the deck of chequer plate, a kick plate round it
  for (const z of [0.6, D / 2, D - 0.5]) s.add(new BoxGeometry(W, 0.32, 0.26), C.steel2, 0, -1.4, z);
  s.add(new BoxGeometry(W, 0.12, D + 1.0), C.steel2, 0, -1.1, D / 2 - 0.5);
  if (!far) for (let i = 0; i < 9; i++) s.add(new BoxGeometry(W - 0.2, 0.025, 0.04), C.steel, 0, -1.03, 0.0 + i * 0.85);
  // the rails: posts, top and mid rail round the open three sides
  // (the far version keeps the rails and their end posts: the line of them along the deck's edges is seen from far off)
  for (const [x0, z0, x1, z1] of [
    [-W / 2, 0.2, -W / 2, D],
    [W / 2, 0.2, W / 2, D],
  ]) {
    for (let i = 0; i <= 4; i++) if (!far || i === 0 || i === 4) s.add(new BoxGeometry(0.06, 1.1, 0.06), C.steel, x0, -0.5, z0 + ((z1 - z0) * i) / 4);
    rod(s, C.steel, [x0, 0.05, z0], [x1, 0.05, z1], 0.035, far ? 4 : 5);
    rod(s, C.steel, [x0, -0.45, z0], [x1, -0.45, z1], 0.025, far ? 4 : 5);
  }
  if (!far) {
    s.add(new BoxGeometry(0.03, 0.18, D), C.steel, -W / 2, -0.95, D / 2 + 0.1);
    s.add(new BoxGeometry(0.03, 0.18, D), C.steel, W / 2, -0.95, D / 2 + 0.1);
  }
  // THE BULL WHEEL at the outer end, lying flat, on a frame up from the deck: rim, spokes, hub on its shaft
  const wz = D - 1.2;
  s.add(new TorusGeometry(2.2, 0.13, far ? 4 : 6, far ? 14 : 24), C.steel2, 0, 0, wz, Math.PI / 2, 0, 0);
  if (!far)
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI;
      s.add(new BoxGeometry(4.3, 0.08, 0.1), C.steel, 0, 0, wz, 0, a, 0);
    }
  s.add(new CylinderGeometry(0.32, 0.32, 0.5, 10), C.flange, 0, -0.1, wz);
  s.add(new CylinderGeometry(0.14, 0.14, 1.3, 8), C.flange, 0, -0.8, wz);
  for (const x of [-0.7, 0.7]) rod(s, C.steel, [x, -1.05, wz - 0.7], [0, -0.45, wz], 0.07, 5);
  rod(s, C.steel, [0, -1.05, wz + 0.8], [0, -0.45, wz], 0.07, 5);
  // the rope round it (the two strands leave at x = +-2.2 out over the canyon): a ring of rope in the wheel's groove
  s.surf('cloth');
  s.add(new TorusGeometry(2.24, 0.05, 4, far ? 14 : 24), 0x2a2420, 0, 0.0, wz, Math.PI / 2, 0, 0);
  for (const x of [-2.2, 2.2]) s.add(new CylinderGeometry(0.05, 0.05, 1.4, 5), 0x2a2420, x, 0, wz + 0.7, Math.PI / 2, 0, 0);
  s.surf(null);
  // THE WINDING HOUSE against the rock: walls of plate on a frame, a pitched roof, a door to the deck, a lit window
  s.surf('metal');
  // (round 14, DEEPS JOB 2 "cableway stations small and dark": the house was a dark box. It is painted the town's ochre, as the
  //  cabins are, clad in ribbed plate, its windows lit on every side the road sees, its name lit over its door, floodlit from
  //  its eaves, and the machine that turns the wheel stands out on the deck where it can be seen: motor, gearbox, shaft)
  s.add(new BoxGeometry(5.4, 3.2, 3.0), HOUSE, 0, -1.0, 1.3);
  s.add(new BoxGeometry(5.8, 0.2, 3.5), C.steel, 0, 2.3, 1.3);
  s.add(new BoxGeometry(5.9, 0.16, 1.9), C.steel2, 0, 2.62, 0.55, -0.32, 0, 0);
  s.add(new BoxGeometry(5.9, 0.16, 1.9), C.steel2, 0, 2.62, 2.05, 0.32, 0, 0);
  // (round 15: the far version, drawn past its swap distance, keeps the lit front: the door, the window with its frame and light,
  //  the lamp on its bracket, the red lamp on its post, the vent stack; it leaves out the corner posts, the cladding's battens
  //  and the handle. Its lights are every one of the near version's: `far` leaves the glow to the near builder, see Deeps.js)
  if (!far) {
    for (const x of [-2.72, 2.72]) s.add(new BoxGeometry(0.14, 3.3, 0.14), C.steel, x, -1.0, 2.82);
    for (const x of [-1.8, -0.6, 0.6, 1.8]) s.add(new BoxGeometry(0.05, 3.0, 0.03), C.steel, x, -0.9, 2.82);
    s.add(new BoxGeometry(0.06, 0.06, 0.06), 0xb8a060, 1.25, -0.1, 2.9);
    s.add(new BoxGeometry(0.04, 0.72, 0.04), C.steel, -1.2, 0.29, 2.89);
  }
  s.add(new BoxGeometry(1.0, 2.0, 0.08), C.steel, 1.6, -1.0, 2.84); // the door
  s.add(new BoxGeometry(1.5, 0.9, 0.06), C.steel, -1.2, 0.2, 2.83); // the window frame
  g.add(new BoxGeometry(1.3, 0.72, 0.02), WARM, -1.2, 0.29, 2.87);
  // the motor's vent stack through the roof
  s.add(new CylinderGeometry(0.16, 0.16, 1.4, far ? 6 : 8), C.flange, -2.0, 2.5, 0.8);
  s.add(new CylinderGeometry(0.26, 0.2, 0.18, far ? 6 : 8), C.flange, -2.0, 3.9, 0.8);
  // the lamp out over the deck on a bracket
  s.add(new BoxGeometry(0.08, 0.08, 1.6), C.steel, 2.4, 2.0, 3.4);
  s.add(new CylinderGeometry(0.1, 0.32, 0.22, far ? 6 : 8), C.steel, 2.4, 1.78, 4.15);
  g.add(new SphereGeometry(0.13, 8, 5), LAMP, 2.4, 1.68, 4.15);
  // the red lamp at the wheel's frame (the cabins come in by it)
  s.add(new BoxGeometry(0.06, 1.6, 0.06), C.steel, 0, -0.4, wz + 2.35);
  g.add(new SphereGeometry(0.12, 6, 4), [3.6, 0.3, 0.12], 0, 0.5, wz + 2.35);
  // the house's cladding (ribbed plate on its three seen faces), its windows lit on both ends, the name board over the front
  s.decal('ribs', 5.4, 3.2, 0, 0.6, 2.8, { rep: [6, 3], col: HOUSE, lift: 0.01 });
  for (const k of [-1, 1]) {
    s.decal('ribs', 3.0, 3.2, k * 2.7, 0.6, 1.3, { n: [k, 0, 0], rep: [3, 3], col: HOUSE, lift: 0.01 });
    s.decal('window', 1.6, 1.0, k * 2.7, 0.75, 1.3, { n: [k, 0, 0], col: C.steel2 });
    g.decal('windowlit', 1.6, 1.0, k * 2.7, 0.75, 1.3, { n: [k, 0, 0], col: WARM, lift: 0.03, window: false });
  }
  s.add(new BoxGeometry(4.2, 0.62, 0.1), C.steel2, 0, 2.85, 3.1);
  g.decal('stencil4', 3.6, 0.45, 0, 2.85, 3.15, { rep: [2, 1], col: [2.4, 1.5, 0.5], window: false });
  if (!far) {
    // the drive: a motor on its bed, a gearbox, the shaft out under the wheel to the bevel box at its foot
    s.add(new BoxGeometry(2.6, 0.18, 1.0), C.steel, -0.2, -0.95, 3.55);
    s.add(new CylinderGeometry(0.42, 0.42, 1.5, 10), 0x3c5a6a, -0.85, -0.42, 3.55, 0, 0, Math.PI / 2);
    for (const k of [-1, 1]) s.add(new CylinderGeometry(0.45, 0.45, 0.08, 10), C.steel2, -0.85 + k * 0.78, -0.42, 3.55, 0, 0, Math.PI / 2);
    s.decal('fan', 0.7, 0.7, -1.67, -0.42, 3.55, { n: [-1, 0, 0], col: C.steel2, lift: 0.01 });
    s.add(new BoxGeometry(0.9, 0.95, 0.9), 0x3c5a6a, 0.55, -0.86, 3.55);
    s.decal('boltring', 0.6, 0.6, 0.55, -0.86, 4.0, { col: 0x3c5a6a });
    s.decal('stencil3', 0.4, 0.4, 0.55, -0.7, 3.1, { n: [0, 0, -1], col: 0xd8c038 });
    s.add(new CylinderGeometry(0.09, 0.09, 2.3, 6), C.flange, 0.55, -0.85, 5.1, Math.PI / 2, 0, 0);
    s.add(new BoxGeometry(1.4, 0.5, 0.7), 0x3c5a6a, 0.3, -1.0, wz);
    for (const k of [-1, 1])
      s.decal('hazard', D - 0.2, 0.18, k * (W / 2 + 0.02), -0.86, D / 2 + 0.1, { n: [k, 0, 0], rep: [Math.round((D - 0.2) / 0.4), 1], col: 0xd8b030 });
  }
  // floodlamps under the eaves at both front corners, looking down at the deck (near and far)
  for (const k of [-1, 1]) {
    s.add(new BoxGeometry(0.36, 0.26, 0.3), C.steel, k * 2.3, 1.85, 3.0);
    g.add(new BoxGeometry(0.3, 0.06, 0.24), LAMP, k * 2.3, 1.82, 3.0);
  }
  // the light of its lamps on the deck, the machine and the house front (props/fronts.js `bake`)
  bake(s, [
    [-2.3, 1.7, 3.1, 5.5, 1.1],
    [2.3, 1.7, 3.1, 5.5, 1.1],
    [2.4, 1.6, 4.15, 4.5, 0.9],
    [0, 0.5, wz + 2.35, 2.5, 0.5],
  ]);
  // anchors: four rock bolts with their plates at the back of the deck, and the tie rods up to the rock over the house
  for (const x of [-W / 2 + 0.4, W / 2 - 0.4]) {
    s.add(new BoxGeometry(0.5, 0.6, 0.3), C.steel, x, -1.6, -0.05);
    rod(s, C.steel, [x, 4.6, -0.2], [x * 0.95, -0.9, D - 0.4], 0.06, 5);
    s.add(new BoxGeometry(0.5, 0.5, 0.3), C.steel, x, 4.4, -0.1);
  }
  s.surf(null);
}

/** A cabin of the cableway, hung from the rope at its origin: X along the rope, the cabin 4.4 m under it. */
export function gondola(s, g) {
  const far = !!s.far;
  s.surf('metal');
  // the grip: two sheaves on the rope in a carriage, the hanger down from it bent out round the cabin's roof
  s.add(new BoxGeometry(1.4, 0.3, 0.22), C.steel, 0, -0.32, 0.18);
  if (!far)
    for (const x of [-0.45, 0.45]) {
      s.add(new CylinderGeometry(0.2, 0.2, 0.12, 10), C.flange, x, 0, 0.06, Math.PI / 2, 0, 0);
      s.add(new CylinderGeometry(0.05, 0.05, 0.32, 5), C.bolt, x, 0, 0.12, Math.PI / 2, 0, 0);
    }
  rod(s, C.steel2, [0, -0.45, 0.2], [0, -1.6, 0.9], 0.07, 6);
  rod(s, C.steel2, [0, -1.6, 0.9], [0, -2.25, 0.25], 0.07, 6);
  s.add(new BoxGeometry(1.6, 0.14, 0.14), C.steel2, 0, -2.28, 0.0);
  for (const x of [-0.75, 0.75]) rod(s, C.steel2, [x, -2.28, 0], [x * 1.2, -2.66, 0], 0.045, 5);
  // the cabin: a roof cap, the body (ochre below the waist rail, windows above), a skirt and a floor
  s.add(new BoxGeometry(2.3, 0.14, 1.9), C.cab2, 0, -2.72, 0);
  s.add(new BoxGeometry(2.1, 0.2, 1.7), C.cab2, 0, -2.6, 0);
  s.add(new BoxGeometry(2.2, 1.2, 1.8), C.cab, 0, -4.98, 0);
  s.add(new BoxGeometry(2.24, 0.1, 1.84), C.cab2, 0, -4.36, 0);
  s.add(new BoxGeometry(2.16, 0.2, 1.76), C.steel, 0, -5.66, 0);
  // the glass band: corner posts and mullions round a dark pane, lit from inside
  for (const x of [-1.07, 1.07]) for (const z of [-0.87, 0.87]) s.add(new BoxGeometry(0.08, 1.5, 0.08), C.cab2, x, -3.57, z);
  s.add(new BoxGeometry(2.0, 1.44, 1.6), C.glass, 0, -3.6, 0);
  if (!far) {
    for (const x of [-0.36, 0.36]) for (const z of [-0.86, 0.86]) s.add(new BoxGeometry(0.06, 1.44, 0.06), C.cab2, x, -3.6, z * 0.95);
    for (const z of [-0.5, 0, 0.5]) for (const x of [-1.03, 1.03]) s.add(new BoxGeometry(0.06, 1.44, 0.06), C.cab2, x, -3.6, z);
    g.add(new BoxGeometry(2.04, 0.6, 1.64), WARM, 0, -3.22, 0); // (the light inside, seen through the upper panes)
    // a door line and handle on each long side, and the number board
    for (const z of [-0.91, 0.91]) {
      s.add(new BoxGeometry(0.03, 1.1, 0.02), C.cab2, 0.3, -4.98, z);
      s.add(new BoxGeometry(0.12, 0.04, 0.03), 0xd0c090, 0.5, -4.7, z * 1.01);
    }
    s.add(new BoxGeometry(0.4, 0.28, 0.02), 0xf0e0c0, -0.6, -4.8, 0.912);
    s.add(new BoxGeometry(0.4, 0.28, 0.02), 0xf0e0c0, -0.6, -4.8, -0.912);
    // a lamp under the floor (seen from the road below)
    g.add(new SphereGeometry(0.1, 6, 4), LAMP, 0, -5.82, 0);
  }
  s.surf(null);
}

/** A lamp of the course's lamp lines, hung from its origin on the messenger cable. */
export function cablelamp(s, g) {
  s.surf('metal');
  s.add(new BoxGeometry(0.14, 0.12, 0.12), C.steel, 0, -0.02, 0); // the clamp on the cable
  s.add(new CylinderGeometry(0.018, 0.018, 0.7, 4), C.bolt, 0, -0.42, 0); // the drop
  s.add(new CylinderGeometry(0.06, 0.08, 0.14, 6), C.flange, 0, -0.82, 0); // the lamp holder
  // the enamelled shade, white inside: a shallow cone
  s.add(new CylinderGeometry(0.1, 0.42, 0.24, 10, 1, true), 0x2a3a34, 0, -0.98, 0);
  s.add(new CylinderGeometry(0.42, 0.44, 0.03, 10, 1, true), 0x2a3a34, 0, -1.11, 0);
  s.surf(null);
  g.add(new CylinderGeometry(0.098, 0.4, 0.2, 10, 1, true), [1.6, 1.0, 0.5], 0, -0.995, 0); // (the inside of the shade, lit)
  g.add(new SphereGeometry(0.11, 8, 5), LAMP, 0, -1.04, 0);
}
