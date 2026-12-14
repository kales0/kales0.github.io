// THE MINERS' MACHINES ON OLD POCKMARK (Dreadnought.js; r13, DRE-R1 and DRE-H9).
// DRE-R1, the round-12 helpers' own verdict: "from the inverted Keelhaul the rock's top is still one broad smooth surface: it
// needs SHAPE (craters with rims and ejecta, boulder fields, fracture scarps, a worked quarry face with benches and machines by
// the auger)". DRE-H9, the reviewer from the seat at s 6480-7500: "one kilometre of the same picture ... nothing stands within
// about sixty metres of the road" (the banks hide what lies on the ground: what is seen over them has to be tall, and have a
// reason to be there). The owner: "always think of what the prop represents, what it is thematically, and if it's position
// makes sense"; "mechanical stuff need to LOOK functional, and have layers and depth, we want subtle lighting integrated".
// These are the mine's own machines: the haul truck and the face shovel working the benches of the quarry face beside the
// auger's cut (props/rockface.js lays the face), the light towers over the face, the prospectors' drill derrick out on the
// Ejecta Field and their survey masts staked along the road. Each is built once with a `far` flag (the far pass leaves out
// the small fittings and keeps every outline: the same numbers).
//
// haulTruck: a rigid dump truck, 13.4 m long, facing +Z, wheels on y = 0.
// faceShovel: a hydraulic face shovel on tracks, its bucket resting on the floor ahead of it (+Z), 15 m to the bucket's lip.
// lightTower: a trailer light tower, lamps 11 m up looking along +Z and down.
// drillDerrick: a lattice drill mast 34 m tall on its substructure, with its doghouse and pipe rack.
// surveyMast: a guyed triangular lattice mast 16 m tall with a lamp, a prism and a solar panel.
import { BoxGeometry, CylinderGeometry, Quaternion, Vector3 } from 'three';

const YEL = 0xc9a43a, // (mine yellow, dusted)
  DYEL = 0x9c7f2c,
  STEEL = 0x7c858f,
  DARK = 0x343a42,
  BLACK = 0x16181c,
  RUB = 0x1d1d1f,
  GLASS = 0x1c2630,
  RED = 0xb8322a,
  WHITE = 0xd8d6cf;
const LAMP = [3.4, 3.2, 2.7],
  CAB = [1.3, 1.05, 0.7],
  AMBER = [3.6, 1.9, 0.5],
  REDL = [3.4, 0.5, 0.3];
const UP = new Vector3(0, 1, 0);

// a square bar from a to b (w x d), and a round tube
const bar = (s, col, a, b, w, d = w) => {
  const v = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    L = v.length(),
    geo = new BoxGeometry(w, L, d);
  geo.translate(0, L / 2, 0);
  geo.applyQuaternion(new Quaternion().setFromUnitVectors(UP, v.normalize()));
  geo.translate(a[0], a[1], a[2]);
  s.add(geo, col);
};
const tube = (s, col, a, b, r, n = 6) => {
  const v = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    L = v.length(),
    geo = new CylinderGeometry(r, r, L, n);
  geo.translate(0, L / 2, 0);
  geo.applyQuaternion(new Quaternion().setFromUnitVectors(UP, v.normalize()));
  geo.translate(a[0], a[1], a[2]);
  s.add(geo, col);
};
// a tyre on an axle along X: the carcass, its two sidewall bulges, the tread lugs (near), the rim and hub
const tyre = (s, x, y, z, r, w, far) => {
  s.surf('cloth');
  s.cyl(r, r, w, x, y, z, RUB, far ? 12 : 20, 0, Math.PI / 2);
  s.cyl(r * 0.94, r * 0.94, w + 0.16, x, y, z, RUB, far ? 12 : 20, 0, Math.PI / 2);
  if (!far)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      s.beam(w * 0.42, 0.12, 0.34, x + (i % 2 ? 0.22 : -0.22) * w, y + Math.cos(a) * (r + 0.03), z + Math.sin(a) * (r + 0.03), RUB, a);
    }
  s.surf('metal');
  s.cyl(r * 0.52, r * 0.52, w + 0.2, x, y, z, YEL, far ? 10 : 14, 0, Math.PI / 2);
  s.cyl(r * 0.22, r * 0.22, w + 0.36, x, y, z, DARK, far ? 6 : 10, 0, Math.PI / 2);
  s.surf(null);
};

export function haulTruck(s, g, far) {
  s.surf('metal');
  // the chassis: two box rails, the front and rear axle housings
  for (const x of [-1.15, 1.15]) s.box(0.5, 0.8, 11.2, x, 1.25, -0.4, DARK);
  s.box(5.2, 0.7, 0.9, 0, 1.4, 4.3, DARK);
  s.box(4.6, 0.9, 1.1, 0, 1.3, -3.0, DARK); // (the rear axle's diff housing)
  s.cyl(0.55, 0.55, 2.0, 0, 1.75, -3.0, BLACK, 10, Math.PI / 2);
  // the wheels: two at the front, duals at the back
  for (const x of [-2.75, 2.75]) tyre(s, x, 1.75, 4.3, 1.75, 1.15, far);
  for (const x of [-2.45, -3.75, 2.45, 3.75]) tyre(s, x, 1.75, -3.0, 1.75, 1.15, far);
  // fenders over the front wheels, and the deck they carry
  s.surf('paint');
  for (const x of [-2.75, 2.75]) s.box(1.7, 0.18, 4.0, x, 3.6, 4.3, YEL);
  s.box(7.2, 0.22, 3.4, 0, 3.55, 5.0, YEL); // (the upper deck the cab stands on)
  // the engine and its radiator grille at the front, between the wheels; the bumper
  s.box(2.6, 1.9, 2.2, 0, 1.75, 5.6, YEL);
  s.surf('metal');
  s.box(2.4, 1.6, 0.1, 0, 1.9, 6.72, BLACK);
  for (let i = 0; i < 7; i++) s.box(2.3, 0.07, 0.12, 0, 2.0 + i * 0.21, 6.8, STEEL); // (kept far too: the grille is the truck's face from the road, r15)
  s.box(3.4, 0.5, 0.5, 0, 1.0, 6.55, DARK);
  // the cab, on the left of the deck, with its glass and a lit dash; a door; the handrail along the deck
  s.surf('paint');
  s.box(2.0, 2.0, 2.2, -2.4, 3.77, 5.2, YEL);
  s.box(2.2, 0.16, 2.4, -2.4, 5.77, 5.2, DYEL);
  s.surf('metal');
  s.box(1.8, 1.0, 0.06, -2.4, 4.75, 6.33, GLASS);
  s.box(0.06, 1.0, 1.6, -3.42, 4.75, 5.3, GLASS);
  s.box(0.06, 1.0, 1.6, -1.38, 4.75, 5.3, GLASS);
  g.box(1.5, 0.12, 0.05, -2.4, 4.75, 6.37, CAB);
  if (!far) {
    for (const z of [3.6, 4.6, 5.6, 6.5]) tube(s, YEL, [3.5, 3.77, z], [3.5, 4.8, z], 0.04, 4);
    tube(s, YEL, [3.5, 4.8, 3.6], [3.5, 4.8, 6.5], 0.04, 4);
    tube(s, YEL, [-0.9, 4.8, 6.6], [3.5, 4.8, 6.6], 0.04, 4);
    // the boarding ladder down the front, left of the grille
    for (const x of [-1.55, -0.95]) bar(s, STEEL, [x, 0.6, 7.1], [x, 3.6, 6.6], 0.06);
    for (let i = 0; i < 6; i++) s.box(0.6, 0.05, 0.18, -1.25, 0.8 + i * 0.5, 7.05 - i * 0.08, STEEL);
  }
  // the headlamps on the bumper's ends and the deck's front
  for (const x of [-1.4, 1.4]) {
    s.box(0.5, 0.35, 0.2, x, 1.08, 6.85, DARK);
    g.box(0.38, 0.24, 0.05, x, 1.13, 6.96, LAMP);
  }
  for (const x of [1.0, 2.6]) {
    s.box(0.4, 0.3, 0.2, x, 3.8, 6.72, DARK);
    g.box(0.3, 0.2, 0.05, x, 3.85, 6.83, LAMP);
  }
  // the dump body: a floor sloping up to the canopy, high sides with their ribs, the canopy out over the cab
  s.surf('paint');
  s.add(new BoxGeometry(7.2, 0.3, 9.0), YEL, 0, 2.75, -1.6, -0.06, 0, 0);
  for (const x of [-3.55, 3.55]) {
    s.add(new BoxGeometry(0.16, 2.6, 9.2), YEL, x, 4.05, -1.6, -0.06, 0, 0);
    s.box(0.34, 0.3, 9.3, x, 5.2, -1.85, DYEL); // (its top rail)
    for (let i = 0; i < 6; i++) s.box(0.34, 2.4, 0.22, x + Math.sign(x) * 0.1, 2.9 + i * 0.05, -5.2 + i * 1.5, DYEL);
  }
  s.box(7.4, 3.0, 0.2, 0, 2.9, 2.9, YEL); // (its front wall)
  s.box(7.6, 0.24, 3.4, 0, 5.95, 4.4, YEL); // (the canopy)
  if (!far) for (const x of [-2.6, 0, 2.6]) s.box(0.24, 0.24, 3.2, x, 5.72, 4.4, DYEL);
  // the hoist rams under the body, and a load of broken rock in it
  s.surf('metal');
  for (const x of [-1.6, 1.6]) tube(s, STEEL, [x, 1.9, -0.6], [x, 2.75, -2.2], 0.18, 8);
  s.surf('rock');
  s.add(new BoxGeometry(6.6, 1.4, 7.6), 0x6a5a4c, 0, 4.0, -1.8, -0.06, 0, 0);
  // (far too, a coarser stone each: the heaped load is what is seen of the body from above and afar, r15)
  for (let i = 0; i < 5; i++) s.rock(0.8 + (i % 2) * 0.3, -2.4 + i * 1.2, 4.9, -4.5 + (i % 3) * 2.2, 0x5d4c3e, 1, 0.7, 1, i + 3, far ? 0 : 1);
  s.surf(null);
  // the amber beacon on the canopy
  s.cyl(0.18, 0.18, 0.1, -3.1, 6.19, 5.6, DARK, 8);
  g.cyl(0.14, 0.14, 0.24, -3.1, 6.29, 5.6, AMBER, 8);
}

export function faceShovel(s, g, far) {
  s.surf('metal');
  // the tracks: frames with idler and sprocket at the ends, rollers, the pads (near)
  for (const x of [-2.7, 2.7]) {
    s.box(1.5, 1.44, 7.2, x, 0.12, 0, DARK); // (round 17: down to the lower pads' backs, 0.12; it stood 13 cm over them)
    for (const z of [-3.6, 3.6]) s.cyl(0.78, 0.78, 1.5, x, 0.85, z, BLACK, far ? 8 : 14, 0, Math.PI / 2);
    if (!far) {
      for (let i = 0; i < 22; i++) s.box(1.6, 0.12, 0.26, x, 1.56, -3.3 + i * 0.31, BLACK);
      for (let i = 0; i < 22; i++) s.box(1.6, 0.12, 0.26, x, 0.0, -3.3 + i * 0.31, BLACK);
      for (let i = 0; i < 5; i++) s.cyl(0.32, 0.32, 1.56, x, 0.42, -2.4 + i * 1.2, STEEL, 8, 0, Math.PI / 2);
    }
  }
  s.box(3.9, 1.0, 4.0, 0, 0.9, 0, DARK); // (the carbody between them)
  s.cyl(2.1, 2.1, 0.5, 0, 1.9, 0, BLACK, far ? 12 : 20);
  // the house: the engine bay with its vents, the counterweight at the back, the walkway and its rail
  s.surf('paint');
  s.box(5.6, 3.0, 6.6, 0, 2.4, -0.8, YEL);
  s.box(5.8, 2.4, 1.6, 0, 2.5, -4.6, DYEL); // (the counterweight)
  s.surf('metal');
  if (!far) {
    for (const x of [-2.82, 2.82]) for (let i = 0; i < 6; i++) s.box(0.08, 1.4, 0.16, x, 3.2, -3.2 + i * 0.45, BLACK);
    for (let i = 0; i < 6; i++) tube(s, YEL, [-2.9 + i * 1.16, 5.4, -4.0], [-2.9 + i * 1.16, 6.4, -4.0], 0.04, 4);
    tube(s, YEL, [-2.9, 6.4, -4.0], [2.9, 6.4, -4.0], 0.04, 4);
    for (let i = 0; i < 7; i++) s.box(0.7, 0.05, 0.2, 2.3, 0.6 + i * 0.6, 2.85 - i * 0.12, STEEL); // (the ladder up the front right)
  }
  s.box(1.2, 0.9, 1.2, 1.6, 5.4, -2.0, DARK); // (the exhaust stack's silencer box: no smoke drawn, there is no air)
  // the cab, front left, lit
  s.surf('paint');
  s.box(1.9, 2.2, 2.0, -1.75, 5.4, 1.6, YEL);
  s.box(2.1, 0.16, 2.2, -1.75, 7.6, 1.6, DYEL);
  s.surf('metal');
  s.box(1.7, 1.2, 0.06, -1.75, 6.3, 2.62, GLASS);
  s.box(0.06, 1.2, 1.5, -2.72, 6.3, 1.6, GLASS);
  g.box(1.4, 0.14, 0.05, -1.75, 6.3, 2.66, CAB);
  // the boom: two side plates from the house's front up and out, a cross tube; its rams
  const B0 = [0, 4.2, 2.2],
    B1 = [0, 10.6, 8.0],
    S1 = [0, 4.6, 12.2];
  for (const x of [-0.75, 0.75]) {
    bar(s, YEL, [x, B0[1], B0[2]], [x, B1[1], B1[2]], 0.5, 1.2);
    bar(s, YEL, [x, B1[1], B1[2]], [x, S1[1], S1[2]], 0.45, 1.0); // (the stick)
    tube(s, STEEL, [x * 1.9, 2.6, 2.6], [x * 1.25, 7.3, 5.0], 0.22, 8); // (the boom rams)
    tube(s, STEEL, [x * 1.25, 7.6, 4.6], [x * 1.1, 10.4, 9.6], 0.17, 8); // (the stick ram)
  }
  s.cyl(0.4, 0.4, 2.0, B1[0], B1[1], B1[2], DARK, 10, 0, Math.PI / 2);
  s.cyl(0.32, 0.32, 1.8, B0[0], B0[1], B0[2], DARK, 10, 0, Math.PI / 2);
  // THE BUCKET'S HINGE AND ITS RAMS (round 17; round 16 found "its stick stops above the bucket, the bucket is joined to
  // nothing"). The stick ends in a pin through two lugs that rise from the bucket's back; a ram each side from a clevis on the
  // stick's flank down to a lug low on the bucket's back tips it. Near and far alike: these hold the bucket on.
  s.cyl(0.26, 0.26, 2.5, S1[0], S1[1], S1[2], DARK, far ? 8 : 10, 0, Math.PI / 2); // (the pin, through stick and lugs)
  const RT = [7.9, 9.9], // (the rams' top: on the stick, a little under half way down it)
    RB = [2.75, 11.62]; // (and their foot, on a lug on the bucket's back)
  for (const x of [-1.15, 1.15]) {
    bar(s, DYEL, [x, 3.15, 11.9], [x, S1[1], S1[2]], 0.18, 0.7); // (a lug: from the bucket's back up round the pin)
    s.box(0.34, 0.5, 0.5, x * 0.9, RT[0] - 0.25, RT[1], DARK); // (the clevis on the stick)
    s.box(0.3, 0.45, 0.32, x, RB[0] - 0.3, 11.62, DARK); // (the lug low on the bucket's back)
    const mid = [x, RT[0] + (RB[0] - RT[0]) * 0.58, RT[1] + (RB[1] - RT[1]) * 0.58];
    tube(s, STEEL, [x, RT[0], RT[1]], mid, 0.17, far ? 6 : 8); // (its barrel)
    tube(s, 0xc8ccd0, mid, [x, RB[0], RB[1]], 0.09, far ? 5 : 6); // (its rod, bright)
  }
  // the bucket at the stick's end, resting on the floor: back, floor, sides, the lip and its teeth
  s.surf('metal');
  s.box(3.2, 2.4, 0.3, 0, 1.0, 11.9, DYEL);
  s.box(3.2, 0.3, 2.6, 0, 0.4, 13.1, DYEL);
  for (const x of [-1.6, 1.6]) s.box(0.2, 2.2, 2.6, x, 0.6, 13.1, DYEL);
  s.box(3.4, 0.3, 0.3, 0, 0.4, 14.4, DARK);
  if (!far) for (let i = 0; i < 6; i++) s.box(0.24, 0.2, 0.55, -1.35 + i * 0.54, 0.44, 14.75, STEEL);
  s.surf('rock');
  s.add(new BoxGeometry(2.8, 0.9, 2.1), 0x5d4c3e, 0, 1.0, 13.1, 0.2, 0, 0); // (a bite of rock in it)
  s.surf(null);
  // the work lamps on the house's front and the boom
  for (const x of [-2.4, 2.4]) {
    s.box(0.4, 0.3, 0.24, x, 5.45, 2.6, DARK);
    g.box(0.3, 0.2, 0.05, x, 5.5, 2.74, LAMP);
  }
  s.box(0.4, 0.3, 0.3, 0, 8.6, 6.7, DARK);
  g.box(0.3, 0.2, 0.05, 0, 8.65, 6.87, LAMP);
  g.cyl(0.13, 0.13, 0.22, 2.2, 5.4, -2.0, AMBER, 8);
}

export function lightTower(s, g, far) {
  s.surf('metal');
  // the trailer: its chassis box (the generator), the axle and two wheels, the drawbar, four outrigger legs to pads
  s.surf('paint');
  s.box(1.5, 1.1, 3.0, 0, 0.7, 0, YEL);
  s.surf('metal');
  if (!far) for (let i = 0; i < 5; i++) s.box(0.06, 0.7, 0.12, 0.77, 0.9, -1.0 + i * 0.5, BLACK);
  for (const x of [-0.95, 0.95]) {
    s.surf('cloth');
    s.cyl(0.42, 0.42, 0.28, x, 0.42, -0.4, RUB, far ? 8 : 12, 0, Math.PI / 2);
    s.surf('metal');
  }
  bar(s, DARK, [0, 0.55, 1.5], [0, 0.35, 2.6], 0.12);
  for (const [x, z] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    bar(s, DARK, [x * 0.7, 0.9, z * 1.3], [x * 1.6, 0.12, z * 1.9], 0.1);
    s.box(0.36, 0.08, 0.36, x * 1.6, 0.04, z * 1.9, DARK);
  }
  // the mast: three telescoped square sections, its hinge bracket and a cable
  s.box(0.32, 4.2, 0.32, 0, 1.8, -0.9, STEEL);
  s.box(0.24, 3.6, 0.24, 0, 5.9, -0.9, STEEL);
  s.box(0.17, 2.4, 0.17, 0, 9.4, -0.9, STEEL);
  s.box(0.5, 0.6, 0.5, 0, 1.75, -0.9, DARK);
  // the lamp bar: four hooded lamps looking out and down
  s.box(2.6, 0.14, 0.14, 0, 11.4, -0.9, DARK);
  for (const x of [-0.95, -0.32, 0.32, 0.95]) {
    s.add(new BoxGeometry(0.52, 0.42, 0.26), DARK, x, 11.2, -0.72, 0.5, 0, 0);
    g.add(new BoxGeometry(0.42, 0.32, 0.04), LAMP, x, 11.14, -0.6, 0.5, 0, 0);
  }
  if (!far) s.box(0.04, 9.6, 0.04, 0.2, 1.4, -0.72, BLACK);
  s.surf(null);
}

export function drillDerrick(s, g, far) {
  s.surf('metal');
  // the substructure: four posts, braced, under the drill floor
  for (const [x, z] of [
    [-4, -4],
    [4, -4],
    [-4, 4],
    [4, 4],
  ])
    s.box(0.6, 5, 0.6, x, 0, z, DARK);
  for (const z of [-4, 4]) {
    bar(s, DARK, [-4, 0.3, z], [4, 4.6, z], 0.25);
    bar(s, DARK, [4, 0.3, z], [-4, 4.6, z], 0.25);
  }
  for (const x of [-4, 4]) bar(s, DARK, [x, 0.3, -4], [x, 4.6, 4], 0.25);
  s.box(9.4, 0.45, 9.4, 0, 5, 0, STEEL); // (the drill floor)
  // the mast: four legs tapering from the floor's corners to the crown, girts every 3.6 m, a diagonal in each bay
  const H = 34,
    leg = (i, y) => {
      const t = (y - 5.4) / (H - 5.4),
        w = 3.5 + (1.0 - 3.5) * t;
      return [i & 1 ? w : -w, y, i & 2 ? w : -w];
    },
    ring = [0, 1, 3, 2];
  s.surf('paint');
  for (let i = 0; i < 4; i++) tube(s, RED, leg(i, 5.4), leg(i, H), 0.2, far ? 4 : 6);
  const bays = Math.floor((H - 5.4) / 3.6);
  for (let b = 0; b <= bays; b++) {
    const y = 5.4 + b * 3.6,
      y2 = Math.min(H, y + 3.6),
      col = b % 2 ? WHITE : RED;
    for (let k = 0; k < 4; k++) {
      const p = ring[k],
        q = ring[(k + 1) % 4];
      if (!far || b % 2 === 0) bar(s, col, leg(p, y), leg(q, y), 0.14);
      if (!far && b < bays) bar(s, col, leg(p, y), leg(q, y2), 0.09);
    }
  }
  s.surf('metal');
  // the crown block and its sheaves, the travelling block hung on its lines, the kelly and the pipe going down
  s.box(2.8, 1.4, 2.8, 0, H, 0, DARK);
  s.cyl(0.6, 0.6, 2.2, 0, H + 0.7, 0, STEEL, 10, 0, Math.PI / 2);
  s.box(1.1, 2.4, 0.9, 0, 18, 0, YEL);
  s.cyl(0.4, 0.4, 1.0, 0, 20.4, 0, STEEL, 8, 0, Math.PI / 2);
  for (const x of [-0.35, -0.12, 0.12, 0.35]) s.box(0.04, H - 20.6, 0.04, x, 20.6, 0, BLACK);
  tube(s, STEEL, [0, 5.4, 0], [0, 18, 0], 0.16, 8);
  // the draw-works on the floor, the doghouse with its lit window, the stair down
  s.box(3.0, 1.8, 1.8, 0, 5.45, -3.4, DARK);
  s.cyl(0.7, 0.7, 2.6, 0, 6.3, -3.4, STEEL, 12, 0, Math.PI / 2);
  s.surf('paint');
  s.box(4.0, 3.0, 3.2, 6.6, 0, -2.6, 0x5c636c);
  s.box(4.3, 0.2, 3.5, 6.6, 3.0, -2.6, DARK);
  s.surf('metal');
  s.box(1.6, 0.8, 0.06, 6.6, 1.7, -0.98, GLASS);
  g.box(1.4, 0.6, 0.05, 6.6, 1.8, -0.94, CAB);
  bar(s, STEEL, [4.6, 5.0, 3.2], [8.6, 0.0, 3.2], 0.3, 1.0);
  // the pipe rack: lengths of drill pipe on two sleepers
  for (const z of [-9, -14]) s.box(4.4, 0.4, 0.5, 0, 0, z, DARK);
  for (let i = 0; i < 7; i++) s.cyl(0.2, 0.2, 9.2, -1.6 + i * 0.52, 0.6 + (i % 2) * 0.05, -11.5, STEEL, far ? 5 : 8, Math.PI / 2);
  // the floodlights halfway up and the obstruction lamp on the crown
  for (const x of [-1, 1]) {
    s.box(0.5, 0.4, 0.4, x * 2.4, 14.5, 2.5, DARK);
    g.add(new BoxGeometry(0.4, 0.3, 0.05), LAMP, x * 2.4, 14.65, 2.73, 0.4, 0, 0);
  }
  s.cyl(0.2, 0.2, 0.2, 0, H + 1.4, 0, DARK, 8);
  g.cyl(0.18, 0.18, 0.4, 0, H + 1.6, 0, REDL, 8);
  s.surf(null);
}

export function surveyMast(s, g, far) {
  s.surf('metal');
  const H = 16,
    R = 0.32,
    leg = (i, y) => [Math.cos((i * 2 * Math.PI) / 3) * R, y, Math.sin((i * 2 * Math.PI) / 3) * R];
  // the foot: a plate pinned to the rock, the equipment box beside it
  s.box(1.6, 0.18, 1.6, 0, 0, 0, DARK);
  s.surf('paint');
  s.box(0.7, 0.9, 0.5, 0.95, 0, 0.6, YEL);
  s.surf('metal');
  // the mast: three legs, laced (near), and its rings every two metres
  for (let i = 0; i < 3; i++) tube(s, STEEL, leg(i, 0.18), leg(i, H), 0.04, far ? 3 : 5);
  for (let y = 2; y <= H; y += 2) for (let i = 0; i < 3; i++) bar(s, STEEL, leg(i, y), leg((i + 1) % 3, y), 0.04);
  if (!far) for (let y = 0.2; y < H - 0.5; y += 1) for (let i = 0; i < 3; i++) bar(s, STEEL, leg(i, y), leg((i + 1) % 3, y + 1), 0.025);
  // the guys: three to anchors on the rock, from two thirds of the way up
  // (r16: kept far off, a little thicker: they are what holds the mast up)
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3 + 0.5,
      p = [Math.cos(a) * 7.5, 0, Math.sin(a) * 7.5];
    tube(s, BLACK, [Math.cos(a) * R, H * 0.68, Math.sin(a) * R], p, far ? 0.035 : 0.02, 3);
    s.box(0.3, 0.3, 0.3, p[0], -0.1, p[2], DARK);
  }
  // the solar panel at three metres, the prism on its arm, the lamp head on top with its red band
  s.box(1.3, 0.05, 0.9, 0, 3.2, -0.75, GLASS, 0, 0.6, 0);
  s.box(0.1, 0.1, 0.6, 0, 3.0, -0.35, DARK);
  s.box(0.08, 0.08, 0.9, 0, H - 2, 0.45, DARK);
  s.cyl(0.18, 0.18, 0.12, 0, H - 2.05, 0.95, WHITE, 10, Math.PI / 2);
  s.cyl(0.42, 0.42, 0.3, 0, H, 0, DARK, 10);
  s.surf('paint');
  s.cyl(0.4, 0.4, 0.22, 0, H + 0.3, 0, RED, 10);
  s.surf('metal');
  s.cyl(0.24, 0.24, 0.14, 0, H + 0.92, 0, DARK, 8);
  g.cyl(0.22, 0.22, 0.4, 0, H + 0.52, 0, AMBER, 10);
  s.surf(null);
}
