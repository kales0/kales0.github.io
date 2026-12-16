// THE WORKS ON THE WALLS (the Deeps' props: the steam mains, `cablestation`, `gondola`, `cablelamp`; placed by `_works` and
// `_mains` in scenery/Deeps.js).
//
// The fault (GPU review 2, DEEPS-H5 / H11, and the round-12 helpers' own DEE-R2 / R3): from the driver's seat whole stretches of
// the canyon (s 3480-4060, 6120-6300, 7140-7380, 10380-10740, between the Cauldron and the Firefall, and the road out over the
// Drop) had "nothing near the road": bare dark ground, the lava trench, plain dark walls and houses only high on them. The
// ground there has no room (the trench of fire runs beside the road), so what is added uses the walls and the air, each thing
// for a reason a town living in the rock of a planet of fire would have:
//   the STEAM MAINS (`wallpipe`, `pipeclamp`, `pipearm`, `pipecorbel`, `pipevalve`, `pipeloop`, `pipeend`, `pipehouse`,
//     `pipeone`, `branchtee`): see "THE STEAM MAINS" below, which says what they are and why each part is as it is.
//   `cablestation` / `gondola`: the CABLEWAY. Nobody walks from one wall of the canyon to the other across a lake of fire: a
//     cable car crosses it, sixty metres up, from a station bolted to the rock of each wall (a steel deck on two trusses, the
//     bull wheel the haul rope runs round, the winding house against the rock, rails and a lamp). The cabins hang from the
//     rope on a grip and a hanger.
//   `cablelamp`: the course's LAMP LINES: an enamelled shade with its lamp, on a short drop from a messenger cable strung wall
//     to wall over the road (the cable itself is the scenery's `cord`).
// Frames: the mains in the run's own frame (X along it, Y out of the rock, Z up: see below); the station with its origin on the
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

// ── THE STEAM MAINS ──────────────────────────────────────────────────────────
// (The owner, 14 December, at about 7168 m: "there pipes are much too small, this is a big tall canyon and I am driving fast,
// they could be way larger and more important looking, given real space .. also they are clipping into the rock and poorly
// placed". They were a pair of pipes 0.7 m across running straight up the rock every fifty metres from nothing to nothing, on
// clamps of one fixed reach whatever the rock did.)
//
// WHAT THEY ARE (his rule: "every level needs a narritive and all prop decisions stem from it"). The canyon has too much of one
// thing and almost none of another: fire, and water. The town takes its water out of the night air on the mesa (the catchers,
// condensers and tanks on every roof) and what it does not drink it BOILS, in boiler houses built into the foot of the walls
// where the rock is hot from the river of fire. Steam is what moves everything in this town that is not moved by hand: the
// winding engines of the cableway, the hoists on the walls, the hammers of the foundry at the Elbow, the gear of the Great
// Wheel. It is carried along the walls in TRUNK MAINS, and nothing so precious is let go: beside every steam main runs the
// RETURN that brings the condensed water back to the kettles. The town's smiths made the pipe; its masons, who build in basalt,
// cut the corbels and footings it stands on.
// So, and this is what decides every size and fitting here:
//   - the LIVE MAIN is big (2.3 m over its lagging: it feeds a town) and hot: lagged and clad in pale sheet, strapped every
//     metre and a half, bare only at its flanges, where the steel is blued and browned by the heat and the cladding is sooted;
//   - the RETURN (1.1 m) hangs under it, cooler, the same build;
//   - they run ALONG a wall, at one height over the road, in straight lengths of six metres flanged together, from a BOILER
//     HOUSE to where they turn into the rock for the works they feed;
//   - a line that hot grows a hand's breadth for every hundred metres when steam is let into it, so every run has EXPANSION
//     LOOPS, and beside a loop a VALVE on each pipe to shut the run off (a gate valve with a rising stem and a hand wheel
//     you turn with both arms, a bypass round it to warm the line through before it is opened);
//   - they are carried every twelve metres on a BENT: a steel frame with a saddle and a strap for each pipe, two beams tied
//     back into the rock and a raking strut down to it, each ending in a block of dressed basalt let into the wall;
//   - BRANCHES leave the top of the live main through a valve and climb the rock to the houses above.
// Frames. Everything on a trunk is built in the run's own frame: X along the run, Y out of the rock (level), Z up. The live
// main's axis is the X axis; the return's is `MAINS.DZ` under it. Whatever reaches to the rock is not in these models, because
// the rock is never the same distance away twice: `pipearm` (a beam one unit long, in Y) and `pipeone` (a single lagged pipe
// one unit long and one unit in radius, in X) are scaled to what is measured, and `pipecorbel` is set where the rock is found.
// scenery/Deeps.js `_mains` routes, measures and places; tools/pipe-audit.mjs measures what was built.
export const MAINS = {
  // (d6, 15 December: every part below is built at the sizes written here and LAID at K times them, all three ways: the owner
  //  sees these from forty to a hundred and thirty metres off at speed. K = 1.35 makes the live main 3.1 m over its cladding)
  K: 1.35,
  R: 1.15, // the live main, over its cladding
  r: 0.55, // the return
  DZ: 2.6, // the return's axis, below the live main's
  PIECE: 6, // a length of main, flange to flange
  ARM: [-1.35, -3.35], // the top of each tie beam of a bent (z, from the live main's axis): the underside of each pipe's saddle
  OUT: 0.9, // a tie beam runs this far out past the mains' axis
  STRUT: [0.75, -3.95], // where the raking strut takes hold of the bent (y, z): under the outer end of the lower beam
  LOOP: { W: 11, H: 7, Rb: 2, rb: 1 }, // an expansion loop: the length of run it takes, how high it stands, the radius of its bends (live, return)
  END: { Rb: 2, rb: 1 }, // where a run turns into the rock: the radius of the bends
  HOUSE: { L: 11, back: 5.2, front: 2.2, floor: -7.6, roof: -2.05 }, // the boiler house: how far it runs back along the line from the run's first flange; how deep behind the axis; how far in front; its floor and its roof (z)
  BR: 0.32, // a branch
};
const TWO_PI = Math.PI * 2;
// a pipe along X from x0 to x1 (radius `r` at x0, `r1` at x1), open ended unless `cap`. Round its section, 0 is the top (+z), a
// quarter turn on is the side to the rock (-y), half way round is the underside.
const alongX = (r, x0, x1, seg, cap = false, th0 = 0, thL = TWO_PI, r1 = r) =>
  new CylinderGeometry(r1, r, x1 - x0, seg, 1, !cap, th0, thL).rotateZ(-Math.PI / 2).translate((x0 + x1) / 2, 0, 0);
const alongZ = (r, z0, z1, seg, cap = false, r1 = r) => new CylinderGeometry(r1, r, z1 - z0, seg, 1, !cap).rotateX(Math.PI / 2).translate(0, 0, (z0 + z1) / 2);
const alongY = (r, y0, y1, seg, cap = false, r1 = r) => new CylinderGeometry(r1, r, y1 - y0, seg, 1, !cap).translate(0, (y0 + y1) / 2, 0);
// a ring round the X axis (a strap, a flange's rim): radius `R`, of round bar `r`; `arc` of it, starting at the canyon side and going over the top
const ringX = (R, r, seg, arc = TWO_PI) => new TorusGeometry(R, r, 4, seg, arc).rotateY(Math.PI / 2).rotateX(Math.PI / 2);
// a quarter bend of pipe in the plane of the wall (X and Z), `q` quarter turns on from the one that goes from +X round to +Z
const bendXZ = (Rb, r, q, tube, arc) => new TorusGeometry(Rb, r, tube, arc, Math.PI / 2).rotateZ((q * Math.PI) / 2).rotateX(Math.PI / 2);
// …and one in the level plane (X and Y)
const bendXY = (Rb, r, q, tube, arc) => new TorusGeometry(Rb, r, tube, arc, Math.PI / 2).rotateZ((q * Math.PI) / 2);
const HEAT = [0x7a5c34, 0x55304a, 0x2e3a66]; // (steel that has been hot: straw, plum, blue, outward from the hottest)
const SOOT = 0x4e4850,
  BASALT = 0x3a3846,
  BASALT2 = 0x2e2c38,
  LIVE = 0x9a2a22, // (the band of paint that says which pipe is which: the live main red, the return blue)
  RET = 0x2a6a8a;

// a flange pair on a pipe of radius r at x, with the bare neck either side of it where the lagging stops, heat-tinted (the hotter
// the nearer the joint); `k`: how thick, as a share of the usual (a length of main is squeezed to one unit: its joint with it)
function joint(s, r, x, z, k, far, seg) {
  const t = 0.11 * k;
  s.add(alongX(r + 0.22, x - t, x + t, far ? 8 : seg, true), C.flange, 0, 0, z);
  if (far) return;
  // (the gap between the two plates: a dark line round the rim; and the bolts, a ring of them on each outer face)
  s.add(alongX(r + 0.225, x - t * 0.12, x + t * 0.12, seg), C.bolt, 0, 0, z);
  for (const d of [-1, 1]) {
    s.decal('boltring', (r + 0.22) * 2, (r + 0.22) * 2, x + d * (t + 0.004 * k), 0, z, { n: [d, 0, 0], col: C.flange, lift: 0.004 * k });
    // the bare neck, in three tints, and the end of the lagging (a cone down on to the pipe), sooted
    {
      const p = x + d * t,
        q = x + d * (t + 0.3 * k);
      s.add(alongX(r - 0.13, Math.min(p, q), Math.max(p, q), seg), HEAT[0], 0, 0, z);
    }
    s.add(
      alongX(d > 0 ? r - 0.13 : r, x + d * (t + 0.3 * k) - 0.04 * k, x + d * (t + 0.3 * k) + 0.04 * k, seg, false, 0, TWO_PI, d > 0 ? r : r - 0.13),
      SOOT,
      0,
      0,
      z,
    );
  }
}

/** One length of the two mains, flange to flange: one unit along X (made six metres long, squeezed to one). Its joint is at its start. */
export function wallpipe(s) {
  const far = !!s.far,
    { R, r, DZ, PIECE: L } = MAINS,
    k = 1 / L; // (metres along → units)
  s.surf('metal');
  if (far) {
    s.add(alongX(R, 0, 1, 8), C.pipe, 0, 0, 0);
    s.add(alongX(r, 0, 1, 6), C.pipe2, 0, 0, -DZ);
    joint(s, R, 0, 0, k, true, 8);
    s.surf(null);
    return;
  }
  // THE LIVE MAIN: its cladding between the bare necks (sooted for the first half metre from each joint, where the heat gets
  // out), the straps round it, the red band; the stain down its underside where the wet runs to and the dust sticks
  const a = 0.45 * k,
    b = 1 - 0.45 * k;
  s.add(alongX(R, a, a + 0.6 * k, 16), 0x8e8a92, 0, 0, 0);
  s.add(alongX(R, a + 0.6 * k, b - 0.6 * k, 16), C.pipe, 0, 0, 0);
  s.add(alongX(R, b - 0.6 * k, b, 16), 0x8e8a92, 0, 0, 0);
  s.add(alongX(R + 0.012, a, b, 5, false, Math.PI - 0.62, 1.24), 0x6e6468, 0, 0, 0);
  for (const x of [1.5, 3, 4.5]) s.add(alongX(R + 0.03, (x - 0.07) * k, (x + 0.07) * k, 14), C.band, 0, 0, 0);
  joint(s, R, 0, 0, k, false, 14);
  // THE RETURN under it
  s.add(alongX(r, 0.4 * k, 1 - 0.4 * k, 12), C.pipe2, 0, 0, -DZ);
  s.add(alongX(r + 0.01, 0.4 * k, 1 - 0.4 * k, 4, false, Math.PI - 0.6, 1.2), 0x645c62, 0, 0, -DZ);
  for (const x of [2, 4]) s.add(alongX(r + 0.025, (x - 0.06) * k, (x + 0.06) * k, 10), C.band, 0, 0, -DZ);
  joint(s, r, 0, -DZ, k, false, 10);
  // the instrument conduit that runs with them, clipped under the live main on the canyon side
  s.add(alongX(0.06, 0, 1, 5), C.bolt, 0, 0.55, -R - 0.14);
  s.surf(null);
}

/**
 * A BENT: what carries the two mains, every twelve metres. The part of it that is at the pipes: two posts behind them, a saddle
 * and a strap for each, the cleats the tie beams and the strut are bolted to, and the line's lamp. (The beams, the strut and the
 * blocks in the rock are `pipearm` and `pipecorbel`, as long as the rock is far.)
 */
export function pipeclamp(s, g) {
  const far = !!s.far,
    { R, r, DZ, ARM, OUT, STRUT } = MAINS;
  s.surf('metal');
  // the two posts, behind the pipes, from under the lower beam to over the live main's middle
  for (const x of [-0.3, 0.3]) s.add(new BoxGeometry(0.2, 0.24, 4.6), C.steel, x, -R - 0.34, -2.0);
  // a saddle under each pipe (a block cut to the round of it: a bed and two cheeks) and a strap over it, drawn down by a bolt each side
  for (const [rr, z] of [
    [R, 0],
    [r, -DZ],
  ]) {
    s.add(new BoxGeometry(0.7, rr * 1.5, 0.2), C.steel2, 0, 0, z - rr - 0.1);
    for (const d of [-1, 1]) {
      s.add(new BoxGeometry(0.7, rr * 0.55, 0.22), C.steel2, 0, d * rr * 0.72, z - rr * 0.74, -d * 0.72, 0, 0);
      if (!far) s.add(new BoxGeometry(0.16, 0.14, rr * 0.9), C.bolt, 0, d * (rr + 0.09), z - rr * 0.45);
    }
    s.add(ringX(rr + 0.04, 0.05, far ? 6 : 12, Math.PI), C.steel, 0, 0, z);
  }
  // the cleats: where each tie beam comes through between the posts and out under its pipe, and where the strut takes hold
  for (const z of ARM) s.add(new BoxGeometry(0.76, 0.5, 0.5), C.steel, 0, -R - 0.34, z - 0.2);
  s.add(new BoxGeometry(0.5, 0.36, 0.5), C.steel, 0, STRUT[0], STRUT[1] - 0.05);
  if (!far) {
    // a plate across the posts' heads and the bolts of the cleats
    s.add(new BoxGeometry(0.9, 0.3, 0.08), C.steel2, 0, -R - 0.34, 0.34);
    for (const z of ARM) for (const x of [-0.28, 0.28]) s.add(new BoxGeometry(0.1, 0.56, 0.1), C.bolt, x, -R - 0.34, z - 0.2);
    // the lamp's bracket out from the end of the upper beam, and its hood
    s.add(new BoxGeometry(0.08, 0.5, 0.08), C.steel, 0, OUT + 0.25, ARM[0] - 0.1);
    s.add(new BoxGeometry(0.34, 0.34, 0.06), C.steel, 0, OUT + 0.5, ARM[0] - 0.06);
  }
  // the line's lamp at every bent: at night the mains are a line of amber points along the wall
  g.add(new SphereGeometry(0.15, 6, 4), [3.8, 1.5, 0.3], 0, OUT + 0.5, ARM[0] - 0.24);
  s.surf(null);
}

/** A beam, one unit long in Y from the rock (y = 0) out to its end, its top at z = 0: a tie beam of a bent, its strut, a stay. Scaled to the reach. */
export function pipearm(s) {
  s.surf('metal');
  if (s.far) s.add(new BoxGeometry(0.3, 1, 0.4), C.steel, 0, 0.5, -0.2);
  else {
    s.add(new BoxGeometry(0.34, 1, 0.06), C.steel, 0, 0.5, -0.03);
    s.add(new BoxGeometry(0.07, 1, 0.3), C.steel2, 0, 0.5, -0.2);
    s.add(new BoxGeometry(0.34, 1, 0.06), C.steel, 0, 0.5, -0.37);
  }
  s.surf(null);
}

/**
 * WHAT A BEAM ENDS IN: a block of dressed basalt let into the rock (2.2 m of it behind the rock's face, half a metre proud), a
 * steel bearing plate bolted on its face. Its origin is where the beam meets the rock's face, Y out. (Scaled up, it is the
 * collar a pipe goes into the rock through.)
 */
export function pipecorbel(s) {
  const far = !!s.far;
  s.surf('masonry');
  s.add(new BoxGeometry(1.2, 2.75, 1.1), BASALT, 0, -0.825, -0.2);
  if (!far) {
    // (its top weathered off to shed the water, a drip course under it, the joints of its stones)
    s.add(new BoxGeometry(1.3, 0.5, 0.14), BASALT2, 0, 0.32, 0.36, 0.2, 0, 0);
    s.add(new BoxGeometry(1.28, 0.44, 0.12), BASALT2, 0, 0.36, -0.78);
    s.decal('ashlar', 1.2, 1.1, 0, 0.556, -0.2, { n: [0, 1, 0], up: [0, 0, 1], rep: [1, 2], col: BASALT });
  }
  s.surf('metal');
  s.add(new BoxGeometry(0.74, 0.07, 0.74), C.steel, 0, 0.585, -0.2);
  if (!far) s.decal('boltring', 0.7, 0.7, 0, 0.625, -0.2, { n: [0, 1, 0], up: [0, 0, 1], col: C.steel2, lift: 0.004 });
  s.surf(null);
}

/** A single lagged pipe, one unit long in X and one unit in radius: a branch, the stub a main ends in. A flange and a lagged bend's box at its start. */
export function pipeone(s) {
  s.surf('metal');
  if (s.far) {
    s.add(alongX(1, 0, 1, 6), C.pipe, 0, 0, 0);
    s.surf(null);
    return;
  }
  s.add(alongX(1, 0, 1, 10), C.pipe, 0, 0, 0);
  s.add(alongX(1.02, 0, 1, 4, false, Math.PI - 0.6, 1.2), 0x6e6468, 0, 0, 0);
  s.add(alongX(1.06, 0.47, 0.53, 10), C.band, 0, 0, 0);
  // (where it starts: the box of lagging over a bend or a joint, which is what a lagged line has at every turn, and its strap)
  // (thin in X: a piece is squeezed to one unit of length, and a box of lagging is about as long as it is wide)
  s.add(new SphereGeometry(1.16, 10, 7), 0x8e8a92, 0, 0, 0, 0, 0, 0, 0.13, 1, 1);
  s.add(alongX(1.2, 0.05, 0.11, 10), C.band, 0, 0, 0);
  s.surf(null);
}

/**
 * A VALVE ON EACH MAIN, where a run can be shut off. The live main's: a cast body flanged into the line, its bonnet and yoke
 * standing up out of it, the stem rising through a hand wheel a metre and three quarters across, a bypass round it with its own
 * small valve. The return's: the same, smaller, its wheel out to the canyon side. A tag and a lamp, for whoever walks the line.
 */
export function pipevalve(s, g) {
  const far = !!s.far,
    { R, r, DZ } = MAINS;
  s.surf('metal');
  // the live main's valve
  s.add(new SphereGeometry(1, far ? 6 : 12, far ? 4 : 8), C.flange, 0, 0, 0, 0, 0, 0, 1.25, R + 0.34, R + 0.34);
  for (const x of [-1.35, 1.35]) joint(s, R, x, 0, 1.4, far, 14);
  s.add(alongZ(0.62, R * 0.8, R + 1.3, far ? 6 : 10, false, 0.46), C.flange, 0, 0, 0);
  s.add(alongZ(0.6, R + 1.3, R + 1.44, far ? 6 : 10, true), C.steel, 0, 0, 0);
  for (const x of [-0.4, 0.4]) s.add(new BoxGeometry(0.12, 0.16, 1.5), C.steel, x, 0, R + 2.19);
  s.add(new BoxGeometry(1.0, 0.3, 0.16), C.steel, 0, 0, R + 2.94);
  s.add(alongZ(0.07, R + 1.44, R + 4.0, 5, true), 0xb8b4bc, 0, 0, 0);
  s.add(new TorusGeometry(0.86, 0.07, 5, far ? 8 : 16), C.wheel, 0, 0, R + 3.14);
  if (!far) {
    for (let i = 0; i < 4; i++) s.add(new BoxGeometry(1.72, 0.07, 0.07), C.wheel, 0, 0, R + 3.14, 0, 0, (i * Math.PI) / 4);
    s.add(new BoxGeometry(0.34, 0.34, 0.3), C.steel2, 0, 0, R + 3.14);
    // the bypass: out of the main upstream of the valve, round it on the canyon side through its own valve, and in again
    for (const x of [-2.2, 2.2]) s.add(alongY(0.14, R - 0.1, R + 0.6, 6), C.pipe2, x, 0, 0);
    s.add(alongX(0.14, -2.2, 2.2, 6), C.pipe2, 0, R + 0.6, 0);
    for (const x of [-2.2, 2.2]) s.add(new SphereGeometry(0.19, 6, 4), SOOT, x, R + 0.6, 0);
    s.add(new SphereGeometry(0.3, 8, 5), C.flange, 0, R + 0.6, 0);
    s.add(alongZ(0.04, 0.2, 0.75, 4), C.bolt, 0, R + 0.6, 0);
    s.add(new TorusGeometry(0.28, 0.04, 4, 10), C.wheel, 0, R + 0.6, 0.75);
    // the tag on the body, and its lamp
    s.decal('stencil3', 0.7, 0.5, 0, R + 0.36, -0.2, { n: [0, 1, 0], up: [0, 0, 1], col: 0xd8c038 });
  }
  // the return's valve, its stem and wheel out to the canyon side
  s.add(new SphereGeometry(1, far ? 6 : 10, far ? 4 : 7), C.flange, 0, 0, -DZ, 0, 0, 0, 0.85, r + 0.26, r + 0.26);
  for (const x of [-0.9, 0.9]) joint(s, r, x, -DZ, 1.1, far, 10);
  s.add(alongY(0.3, r * 0.7, r + 0.75, far ? 5 : 8, false, 0.22), C.flange, 0, 0, -DZ);
  s.add(alongY(0.045, r + 0.75, r + 1.5, 4, true), 0xb8b4bc, 0, 0, -DZ);
  s.add(new TorusGeometry(0.5, 0.05, 4, far ? 8 : 12).rotateX(Math.PI / 2), C.wheel, 0, r + 1.3, -DZ);
  if (!far) for (let i = 0; i < 3; i++) s.add(new BoxGeometry(1.0, 0.05, 0.05), C.wheel, 0, r + 1.3, -DZ, 0, (i * Math.PI) / 3, 0);
  g.add(new SphereGeometry(0.13, 6, 4), WARM, 0.9, R + 0.5, -R - 0.3);
  s.add(new BoxGeometry(0.3, 0.3, 0.06), C.steel, 0.9, R + 0.5, -R - 0.14);
  s.add(new BoxGeometry(0.06, 0.5, 0.06), C.steel, 0.9, R + 0.26, -R - 0.14);
  s.surf(null);
}

/**
 * AN EXPANSION LOOP: both mains stand up out of the line in a U and come down into it again, eleven metres on. When steam is let
 * into a cold run it grows, and the loop's legs bend to take it. In the plane of the wall. The live main's loop is `LOOP.H` high;
 * the return's stands inside it. Flanged into the run at both ends.
 */
export function pipeloop(s) {
  const far = !!s.far,
    { R, r, DZ, LOOP } = MAINS,
    { W, H, Rb, rb } = LOOP,
    tb = far ? 6 : 16,
    ab = far ? 4 : 12;
  s.surf('metal');
  const U = (rr, bend, x0, x1, z0, top, col, seg) => {
    // in along the line, a bend up, a leg, a bend over, the top, a bend down, a leg, a bend out, on along the line
    const xa = x0 + bend,
      xb = x1 - bend;
    if (x0 > 0) s.add(alongX(rr, 0, x0, seg), col, 0, 0, z0);
    if (x1 < W) s.add(alongX(rr, x1, W, seg), col, 0, 0, z0);
    s.add(bendXZ(bend, rr, 3, tb, ab), col, x0, 0, z0 + bend);
    s.add(bendXZ(bend, rr, 1, tb, ab), col, xa + bend, 0, top - bend);
    s.add(bendXZ(bend, rr, 0, tb, ab), col, xb - bend, 0, top - bend);
    s.add(bendXZ(bend, rr, 2, tb, ab), col, x1, 0, z0 + bend);
    if (top - z0 > 2 * bend + 0.01)
      for (const x of [xa, xb]) {
        s.add(alongZ(rr, z0 + bend, top - bend, seg), col, x, 0, 0);
        if (!far) s.add(alongZ(rr + 0.03, (z0 + top) / 2 - 0.07, (z0 + top) / 2 + 0.07, seg), C.band, x, 0, 0);
      }
    if (xb - xa > 2 * bend + 0.01) s.add(alongX(rr, xa + bend, xb - bend, seg), col, 0, 0, top);
    // (a strap where every bend meets a straight: a lagged bend is made of gores, and ends in a band)
    if (!far)
      for (const [x, z, up] of [
        [x0, z0, 0],
        [xa, z0 + bend, 1],
        [xa, top - bend, 1],
        [xa + bend, top, 0],
        [xb - bend, top, 0],
        [xb, top - bend, 1],
        [xb, z0 + bend, 1],
        [x1, z0, 0],
      ])
        s.add(up ? alongZ(rr + 0.03, -0.06, 0.06, seg) : alongX(rr + 0.03, -0.06, 0.06, seg), C.band, x, 0, z);
  };
  U(R, Rb, 0, W, 0, H, C.pipe, far ? 8 : 14);
  U(r, rb, 3.2, W - 3.2, -DZ, H - 3, C.pipe2, far ? 6 : 10);
  joint(s, R, 0, 0, 1, far, 14);
  joint(s, R, W, 0, 1, far, 14);
  if (!far) {
    joint(s, r, 0, -DZ, 1, false, 10);
    joint(s, r, W, -DZ, 1, false, 10);
    s.add(alongX(R + 0.016, W / 2 - 0.3, W / 2 + 0.3, 14), LIVE, 0, 0, H);
    s.add(alongX(r + 0.014, W / 2 - 0.2, W / 2 + 0.2, 10), RET, 0, 0, H - 3);
  }
  s.surf(null);
}

/**
 * WHERE A RUN ENDS: each main turns through a quarter bend towards the rock (the stub on into it, and its collar, are `pipeone`
 * and `pipecorbel`, as long as the rock is far). `start`: the same at a run's start, the bends the other way (from the rock out
 * along +X), where a run has no boiler house and comes out of the rock from the works it is fed by.
 */
function endBends(s, m) {
  const far = !!s.far,
    { R, r, DZ, END } = MAINS,
    q = m > 0 ? 0 : 1;
  s.surf('metal');
  // (near: a bend of twelve gores round a tube of sixteen; laid at K = 1.35 the live main's bend is 5.4 m across and fewer read as facets)
  s.add(bendXY(END.Rb, R, q, far ? 6 : 16, far ? 4 : 12), C.pipe, 0, -END.Rb, 0);
  s.add(bendXY(END.rb, r, q, far ? 5 : 10, far ? 3 : 8), C.pipe2, 0, -END.rb, -DZ);
  joint(s, R, 0, 0, 1, far, 14);
  if (!far) {
    joint(s, r, 0, -DZ, 1, false, 10);
    s.add(alongY(R + 0.03, -END.Rb - 0.06, -END.Rb + 0.06, 14), C.band, m * END.Rb, 0, 0);
    s.add(alongY(r + 0.03, -END.rb - 0.06, -END.rb + 0.06, 10), C.band, m * END.rb, 0, -DZ);
  }
  s.surf(null);
}
export function pipeend(s) {
  endBends(s, 1);
}
export function pipestart(s) {
  endBends(s, -1);
}

/**
 * THE BOILER HOUSE a run begins at: built of basalt into the foot of the wall, behind the run's first flange (it lies along -X from
 * the origin). The steam drum lies on its roof on two saddles, in line with the live main, which leaves its end; the return
 * goes in through the end wall under it. A stack at the far end; a row of tall windows and a door on to a walkway on the canyon
 * side; courses of stone stepped back under its floor to the rock.
 */
export function pipehouse(s, g) {
  const far = !!s.far,
    { R, r, DZ, HOUSE } = MAINS,
    { L, back, front, floor, roof } = HOUSE,
    x0 = -L,
    x1 = -0.7,
    xm = (x0 + x1) / 2,
    len = x1 - x0,
    dep = back + front,
    ym = (front - back) / 2,
    tall = roof - floor;
  s.surf('masonry');
  // the house: its walls (leaning nowhere: basalt is cut square), the string course, the roof slab and its kerb
  s.add(new BoxGeometry(len, dep, tall), BASALT, xm, ym, (roof + floor) / 2);
  s.add(new BoxGeometry(len + 0.3, dep + 0.3, 0.3), BASALT2, xm, ym, roof - 0.15);
  s.add(new BoxGeometry(len + 0.16, dep + 0.16, 0.22), BASALT2, xm, ym, floor + 0.11);
  // THE PLINTH it stands on, down to the rock: masonry battered back towards the wall as it goes down (the walls lean back at
  // fifty to sixty degrees: going down, the rock comes out to meet it), so the house never stands in the air on a slope
  {
    const H = 10,
      g = new BoxGeometry(len - 0.2, dep - 0.6, H),
      P = g.attributes.position;
    for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) - (H / 2 - P.getZ(i)) * 0.62);
    s.add(g, BASALT2, xm, ym - 0.3, floor - H / 2 + 0.01);
  }
  // the footing: three courses stepped back under the floor towards the rock, as a corbel is built
  for (let i = 0; i < 3; i++)
    s.add(new BoxGeometry(len - 0.4 - i * 0.5, dep - (i + 1) * 1.3, 0.9), i % 2 ? BASALT : BASALT2, xm, ym - (i + 1) * 0.65, floor - 0.45 - i * 0.9);
  if (!far) {
    s.decal('ashlar', len, tall, xm, front + 0.012, (roof + floor) / 2, { n: [0, 1, 0], up: [0, 0, 1], rep: [len / 2.4, tall / 1.3], col: BASALT });
    s.decal('ashlar', dep, tall, x1 + 0.012, ym, (roof + floor) / 2, { n: [1, 0, 0], up: [0, 0, 1], rep: [dep / 2.4, tall / 1.3], col: BASALT });
    s.decal('ashlar', dep, tall, x0 - 0.012, ym, (roof + floor) / 2, { n: [-1, 0, 0], up: [0, 0, 1], rep: [dep / 2.4, tall / 1.3], col: BASALT });
  }
  // three tall windows on the canyon side, lit by the fires inside, and the door at the stack end
  for (const x of [x1 - 1.6, x1 - 3.7, x1 - 5.8]) {
    s.decal('lancet', 1.1, 3.0, x, front + 0.02, floor + 2.6, { n: [0, 1, 0], up: [0, 0, 1], col: C.steel2 });
    g.decal('lancetlit', 1.1, 3.0, x, front + 0.02, floor + 2.6, { n: [0, 1, 0], up: [0, 0, 1], col: [3.4, 1.5, 0.45], lift: 0.03, window: false });
  }
  s.surf('metal');
  s.add(new BoxGeometry(1.2, 0.1, 2.3), C.steel, x0 + 1.5, front + 0.05, floor + 1.4);
  // the walkway along the front: plate on brackets, a rail
  s.add(new BoxGeometry(len + 0.6, 1.3, 0.1), C.steel2, xm, front + 0.65, floor + 0.05);
  for (let x = x0 + 0.3; x <= x1 + 0.01; x += (len - 0.6) / 4) {
    s.add(new BoxGeometry(0.14, 1.3, 0.2), C.steel, x, front + 0.65, floor - 0.1);
    s.add(new BoxGeometry(0.08, 0.08, 1.1), C.steel, x, front + 1.26, floor + 0.65);
  }
  s.add(new BoxGeometry(len + 0.6, 0.07, 0.07), C.steel, xm, front + 1.26, floor + 1.2);
  if (!far) s.add(new BoxGeometry(len + 0.6, 0.05, 0.05), C.steel, xm, front + 1.26, floor + 0.65);
  // THE STEAM DRUM on the roof: a lagged shell with dished ends on two saddles, in line with the live main; two safety valves
  // on it with their levers and weights; the live main out of its end
  const d0 = x0 + 3.4,
    d1 = x1 - 0.5,
    DR = R + 0.42;
  s.add(alongX(DR, d0, d1, far ? 8 : 16), C.pipe, 0, 0, 0);
  for (const [x, k] of [
    [d0, -1],
    [d1, 1],
  ])
    s.add(new SphereGeometry(DR, far ? 8 : 16, far ? 3 : 5, 0, TWO_PI, 0, Math.PI / 2).rotateZ((-k * Math.PI) / 2), 0x8e8a92, x, 0, 0, 0, 0, 0, 0.45, 1, 1);
  for (const x of [d0 + 0.9, d1 - 0.9]) {
    s.add(new BoxGeometry(0.6, DR * 1.7, 0.5 - DR - roof), C.steel, x, 0, (roof + 0.5 - DR) / 2);
    if (!far) s.add(alongX(DR + 0.03, x - 0.1, x + 0.1, 16), C.band, 0, 0, 0);
  }
  s.add(alongX(R, d1, 0, far ? 8 : 14), C.pipe, 0, 0, 0);
  if (!far) {
    s.add(alongX(DR + 0.012, d0, d1, 5, false, Math.PI - 0.62, 1.24), 0x6e6468, 0, 0, 0);
    for (const x of [d0 + 2.2, d0 + 3.6]) {
      s.add(alongZ(0.22, DR - 0.05, DR + 0.7, 8, false, 0.16), C.flange, x, 0, 0);
      s.add(new BoxGeometry(1.3, 0.07, 0.07), C.steel, x + 0.45, 0, DR + 0.74);
      s.add(new BoxGeometry(0.24, 0.24, 0.3), C.bolt, x + 1.05, 0, DR + 0.6);
    }
    s.add(alongX(DR + 0.016, (d0 + d1) / 2 - 0.35, (d0 + d1) / 2 + 0.35, 16), LIVE, 0, 0, 0);
  }
  // the return, in through the end wall under the drum; its collar
  s.add(alongX(r, x1 - 0.3, 0, far ? 6 : 10), C.pipe2, 0, 0, -DZ);
  s.surf('masonry');
  s.add(new BoxGeometry(0.4, r * 2 + 1.0, r * 2 + 1.0), BASALT2, x1 + 0.1, 0, -DZ);
  // THE STACK at the far end: a round basalt shaft through the roof, banded with iron, a cowl; a red lamp on it
  s.add(alongZ(1.0, roof, roof + 8.5, far ? 6 : 10, false, 0.72), BASALT, x0 + 1.5, ym - 0.6, 0);
  s.surf('metal');
  s.add(alongZ(0.8, roof + 8.5, roof + 8.9, far ? 6 : 10, true, 0.95), C.steel, x0 + 1.5, ym - 0.6, 0);
  if (!far) for (const z of [roof + 2.4, roof + 5.4]) s.add(alongZ(0.94 - (z - roof) * 0.033, z - 0.08, z + 0.08, 10), C.steel, x0 + 1.5, ym - 0.6, 0);
  g.add(new SphereGeometry(0.2, 6, 4), [3.6, 0.3, 0.12], x0 + 1.5, ym - 0.6, roof + 9.15);
  // a lamp over the door and one at the walkway's end, and their light on the stone
  g.add(new SphereGeometry(0.14, 6, 4), LAMP, x0 + 1.5, front + 0.3, floor + 2.9);
  s.add(new BoxGeometry(0.3, 0.4, 0.06), C.steel, x0 + 1.5, front + 0.2, floor + 3.06);
  s.surf(null);
  bake(s, [
    [x0 + 1.5, front + 0.5, floor + 2.9, 5, 1.0],
    [x1 - 1.6, front + 0.8, floor + 2.6, 4, 0.7],
    [x1 - 3.7, front + 0.8, floor + 2.6, 4, 0.7],
    [x1 - 5.8, front + 0.8, floor + 2.6, 4, 0.7],
  ]);
}

/** WHERE A BRANCH LEAVES THE LIVE MAIN: a nozzle out of its top, flanged, a valve with its wheel out to the canyon side, and the branch on up from it. */
export function branchtee(s) {
  const far = !!s.far,
    { R, BR } = MAINS;
  s.surf('metal');
  s.add(alongZ(BR + 0.08, R - 0.15, R + 0.5, far ? 5 : 8), SOOT, 0, 0, 0);
  s.add(alongZ(BR + 0.2, R + 0.5, R + 0.62, far ? 5 : 8, true), C.flange, 0, 0, 0);
  s.add(new SphereGeometry(BR + 0.26, far ? 5 : 8, far ? 3 : 6), C.flange, 0, 0, R + 1.05);
  s.add(alongZ(BR + 0.2, R + 1.48, R + 1.6, far ? 5 : 8, true), C.flange, 0, 0, 0);
  s.add(alongY(0.16, BR, BR + 0.7, 6, false, 0.12), C.flange, 0, 0, R + 1.05);
  s.add(alongY(0.035, BR + 0.7, BR + 1.2, 4, true), 0xb8b4bc, 0, 0, R + 1.05);
  s.add(new TorusGeometry(0.36, 0.04, 4, far ? 6 : 10).rotateX(Math.PI / 2), C.wheel, 0, BR + 1.05, R + 1.05);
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
