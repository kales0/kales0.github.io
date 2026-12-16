// What the Crossroads circuits add to a world that was built for a narrower, single road: supports under the routes,
// the things standing (and sliding) about in the open stretches, the holes in the ice, and something worth jumping over
// in every gap. One small kit of props per world, in that world's own colours; everything else is placement.
import { normalsSteps } from './NormalsSteps.js';
import { spent, slots } from '../core/Slice.js';
import { BufferGeometry, BufferAttribute, TorusGeometry, BoxGeometry, ConeGeometry, CylinderGeometry, Matrix4, Mesh, Quaternion, Vector3 } from 'three';
import { tubeGeo } from './ShowTools.js';
import { crabsSetup } from './Crabs.js';
import { CREATURE, creaturesSetup } from './Creatures.js';
import { mammothsSetup } from './Mammoths.js';
import { SURF } from './Surface.js';
import { propKit } from './SceneryBase.js';
import { Geo, rgb } from './Geo.js';
import { Sparks } from '../render/Particles.js';
import { TrackFrame } from '../track/Track.js';
import { TF, UP, lean } from './KitTools.js';
import { KITS } from './kits/index.js';

const SL = slots(14); // (one count for each loop below that asks whether its time is up: core/Slice.js)

/** The kit a circuit's extras name; one that is not there (its file deleted) is an empty kit, said once. */
const NO_KIT = { traits: {}, props() {} },
  told = new Set();
function kitOf(x) {
  const k = KITS[x.kit];
  if (!k && x.kit && !told.has(x.kit)) {
    told.add(x.kit);
    console.warn(`[extras] there is no kit '${x.kit}' (world/kits): its props are left out`);
  }
  return k || NO_KIT;
}

const OBST = {
  fountain: 'x_fountain',
  boat: 'x_boat',
  dragon: 'x_dragon',
  koi: 'x_koi',
  stall: 'x_stall',
  hut: 'x_hut',
  stone: 'x_stone',
  mammoth: 'x_mammoth',
  serac: 'x_serac',
  stalag: 'x_stalag',
  vent: 'x_vent',
  crab: 'x_crab',
  nest: 'x_nest',
  crate: 'x_crate',
  drone: 'x_drone',
  hauler: 'x_hauler',
  shuttle: 'x_shuttle',
  turret: 'x_turret',
  shells: 'x_shells',
  loader: 'x_loader',
  sampan: 'x_sampan',
  turtle: 'x_turtle',
  cistern: 'x_cistern',
  drake: 'x_drake',
  ridge: 'x_ridge',
  fin: 'x_fin',
};

// ---- THE PIER'S SHAPES (round 13) ----
/** A colour made darker (f < 1) or lighter. */
const mul = (hex, f) => {
  const ch = (k) => Math.max(0, Math.min(255, Math.round(((hex >> k) & 255) * f)));
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
};
/**
 * A closed outline in plan, [x, z, smooth] a point, stood up from y0 to y1: scaled k0 about the axis at its foot and k1 at its head,
 * with its own normals (smooth round a curve, sharp at a corner), and a lid at the foot or the head where asked. Every triangle is
 * wound to face out (it is checked against the face's own normal as it is made).
 */
function prismGeo(pts, y0, y1, k0 = 1, k1 = 1, capB = false, capT = false) {
  let A = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i],
      b = pts[(i + 1) % pts.length];
    A += a[0] * b[1] - b[0] * a[1];
  }
  if (A < 0) pts = pts.slice().reverse();
  const n = pts.length,
    P = [],
    N = [],
    en = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i],
      b = pts[(i + 1) % n],
      dx = b[0] - a[0],
      dz = b[1] - a[1],
      l = Math.hypot(dx, dz) || 1;
    en.push([dz / l, 0, -dx / l]);
  }
  const vn = pts.map((p, i) => {
    const e0 = en[(i - 1 + n) % n],
      e1 = en[i],
      x = e0[0] + e1[0],
      z = e0[2] + e1[2],
      l = Math.hypot(x, z) || 1;
    return [x / l, 0, z / l];
  });
  const tri = (a, b, c, na, nb, nc, ref) => {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2],
      vx = c[0] - a[0],
      vy = c[1] - a[1],
      vz = c[2] - a[2];
    if ((uy * vz - uz * vy) * ref[0] + (uz * vx - ux * vz) * ref[1] + (ux * vy - uy * vx) * ref[2] < 0) {
      P.push(...a, ...c, ...b);
      N.push(...na, ...nc, ...nb);
    } else {
      P.push(...a, ...b, ...c);
      N.push(...na, ...nb, ...nc);
    }
  };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n,
      a = pts[i],
      b = pts[j],
      na = a[2] ? vn[i] : en[i],
      nb = b[2] ? vn[j] : en[i],
      A0 = [a[0] * k0, y0, a[1] * k0],
      B0 = [b[0] * k0, y0, b[1] * k0],
      A1 = [a[0] * k1, y1, a[1] * k1],
      B1 = [b[0] * k1, y1, b[1] * k1];
    tri(A0, B0, B1, na, nb, nb, en[i]);
    tri(A0, B1, A1, na, nb, na, en[i]);
  }
  let cx = 0,
    cz = 0;
  for (const p of pts) {
    cx += p[0] / n;
    cz += p[1] / n;
  }
  for (const [on, y, k, ny] of [
    [capB, y0, k0, -1],
    [capT, y1, k1, 1],
  ]) {
    if (!on) continue;
    const C = [cx * k, y, cz * k],
      nn = [0, ny, 0];
    for (let i = 0; i < n; i++) {
      const a = pts[i],
        b = pts[(i + 1) % n];
      tri(C, [a[0] * k, y, a[1] * k], [b[0] * k, y, b[1] * k], nn, nn, nn, nn);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(N), 3));
  return g;
}
/**
 * A pier's section: two flats 2L long between round ends of radius R (a stadium, the long way across the road). `fl`: two vertical
 * flutes this deep in each flat; `nose`: each round end drawn out to a point this far (a cutwater, to part water or ice).
 */
function stadium(L, R, seg = 8, fl = 0, nose = 0) {
  const out = [];
  for (const sd of [1, -1]) {
    for (let i = 0; i <= seg; i++) {
      const a = -Math.PI / 2 + (i / seg) * Math.PI,
        c = Math.cos(a);
      out.push([sd * (L + R * c + nose * Math.pow(Math.max(0, c), 3)), sd * R * Math.sin(a), nose && i * 2 === seg ? 0 : 1]);
    }
    if (fl)
      for (const cx of [L * 0.45, -L * 0.45])
        for (const [dx, dz] of [
          [0.11, 0],
          [0.07, fl],
          [-0.07, fl],
          [-0.11, 0],
        ])
          out.push([sd * (cx + dx), sd * (R - dz), 0]);
  }
  return out;
}
/** A rectangle w by d with its corners cut back by ch. */
const rectC = (w, d, ch) => {
  const a = w / 2,
    b = d / 2;
  return [
    [a, -b + ch, 0],
    [a, b - ch, 0],
    [a - ch, b, 0],
    [-a + ch, b, 0],
    [-a, b - ch, 0],
    [-a, -b + ch, 0],
    [-a + ch, -b, 0],
    [a - ch, -b, 0],
  ];
};

/**
 * A chord of steel angle (legs 0.1 m, 0.022 thick), its outer corner at the origin and its legs back along −x and −z, from y0 to
 * y1: black, or striped yellow and black every 0.24 m from the road (y −0.06) up to `band`. One geometry with its own colours.
 */
const ANGLE = [
  [0.011, 0.011, 0],
  [-0.089, 0.011, 0],
  [-0.089, -0.011, 0],
  [-0.011, -0.011, 0],
  [-0.011, -0.089, 0],
  [0.011, -0.089, 0],
];
function chordGeo(y0, y1, band) {
  const cuts = [y0];
  if (band !== null) for (let y = Math.max(y0, -0.06); y < band - 1e-6; y += 0.24) if (y > y0 + 1e-6) cuts.push(y);
  if (band !== null && band > y0 && band < y1) cuts.push(band);
  cuts.push(y1);
  const P = [],
    N = [],
    C = [],
    dk = rgb(0x2a2e38),
    hz = rgb(0xf2b632);
  for (let i = 0; i + 1 < cuts.length; i++) {
    const g = prismGeo(ANGLE, cuts[i], cuts[i + 1]),
      striped = band !== null && cuts[i] >= -0.06 - 1e-6 && cuts[i + 1] <= band + 1e-6 && Math.round((cuts[i] + 0.06) / 0.24) % 2 === 0,
      col = striped ? hz : dk,
      pa = g.attributes.position.array,
      na = g.attributes.normal.array;
    for (let k = 0; k < pa.length; k += 3) {
      P.push(pa[k], pa[k + 1], pa[k + 2]);
      N.push(na[k], na[k + 1], na[k + 2]);
      C.push(...col);
    }
    g.dispose();
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(N), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(C), 3));
  return g;
}

/** The props a kit adds, ready to merge into a world's own. */
// what a route stands on: one unit tall, scaled to the drop
// (what each kit's own obstacles, hoops and heads are made of, unless a colour of theirs says otherwise: world/Surface.js)
const MADE = { cinder: 'rock', deeps: 'rock', dreadnought: 'metal', frostbite: 'snow', rapids: 'wood', solstice: 'plaster', starfall: 'metal', wake: 'snow' };
export function extraProps(x) {
  const [K, def] = propKit(),
    kit = kitOf(x);
  const made = MADE[x.kit || ''];
  kit.props(made ? (name, fn, opts = {}) => def(name, fn, { surf: made, ...opts }) : def);
  const [c, d] = kit.traits.pier || [0xe8d6b8, 0xc9a25a];
  // OVER A FORK: a gantry in four props. The BEAM, one unit wide and stretched to span all the roads (so everything in it is thin
  // across); a LEG under each end, one unit tall and stretched to the height from what it stands on to the beam; the FOOT each leg
  // stands in, not stretched: clamped to the road's own deck where the road is a deck (in space, over a drop), or a plinth where
  // the ground is right there; and over the beam a board for each road on its own post. (The legs used to be one with the beam,
  // 27.6 m long and dropped 16 m below the road wherever it was: on Starfall's Twin fork the leg hung past the road's edge into
  // empty space and the beam's other end stood on nothing. STAR-G15.)
  const DK = 0x2a2e38,
    ST = 0x8b97a3,
    HZ = 0xf2b632,
    BOLT = 0x5d6670;
  // a strut from one point to another in the x-y plane (z fixed)
  const strut = (s, x1, y1, x2, y2, z, w, d, col) =>
    s.beam(Math.hypot(x2 - x1, y2 - y1), w, d, (x1 + x2) / 2, (y1 + y2) / 2, z, col, 0, 0, Math.atan2(y2 - y1, x2 - x1));
  def(
    'x_gantry',
    (s, g) => {
      s.surf('metal');
      for (const x of [-0.5, 0.5]) {
        // the headstock where the beam sits on each leg, a red lamp on its head
        s.box(0.026, 1.5, 0.78, x, 9.95, 0, DK);
        s.box(0.03, 0.12, 0.84, x, 9.83, 0, ST);
        g.box(0.014, 0.3, 0.3, x, 11.7, 0, [3.2, 0.3, 0.2]);
        // a knee from the leg up to the beam
        const k = x < 0 ? 1 : -1;
        for (const z of [-0.26, 0.26]) s.add(new BoxGeometry(0.008, 2.6, 0.1), DK, x + k * 0.04, 9.2, z, 0, 0, -k * 0.031);
      }
      // the beam: a truss of four chords, posts and diagonals in both faces, ties across the top
      for (const y of [10.2, 11.3]) for (const z of [-0.26, 0.26]) s.box(1.012, 0.16, 0.16, 0, y, z, DK);
      const N = 12;
      for (let i = 0; i <= N; i++) {
        const x = -0.5 + i / N;
        for (const z of [-0.26, 0.26]) s.box(0.005, 1.0, 0.1, x, 10.3, z, DK);
        s.box(0.005, 0.08, 0.5, x, 11.36, 0, DK);
        if (i < N) {
          const up = i % 2 ? 1 : -1;
          for (const z of [-0.26, 0.26]) s.add(new BoxGeometry(0.005, 1.02, 0.08), ST, x + 0.5 / N, 10.83, z, 0, 0, up * Math.atan2(1 / N, 1.0));
        }
      }
      // a line of light under it, a cable tray along its back, and a walkway rail along its top
      g.beam(1, 0.08, 0.08, 0, 10.14, -0.3, [2.4, 2.4, 2.2]);
      s.box(1.0, 0.1, 0.22, 0, 10.42, 0.4, ST);
      for (const z of [-0.3, 0.3]) s.box(1.0, 0.05, 0.05, 0, 12.2, z, ST);
      for (let i = 0; i <= N; i += 2) for (const z of [-0.3, 0.3]) s.box(0.003, 0.8, 0.05, -0.5 + i / N, 11.45, z, ST);
    },
    { cast: true, glowAnim: 'sign' },
  );
  // A LATTICE COLUMN, as the legs are built: four corner chords of steel angle, a batten across each face at each panel point and a
  // diagonal in each face of each panel, zig-zagging up. `ys`: how thick a level member is drawn (in a leg made one unit tall and
  // stretched it must be thin: 0.012 there is about a tenth of a metre); `band`: the chords striped yellow and black up to there.
  const lattice = (s, y0, y1, panels, ys, band = null) => {
    const X = 0.21,
      Z = 0.27,
      H = y1 - y0,
      bt = 0.07 * ys;
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        // (one piece of angle a chord, its stripes in its own colours: stripes made of separate pieces fought where they met)
        s.add(chordGeo(y0, y1, band), 0xffffff, sx * X, 0, sz * Z, 0, 0, 0, sx, 1, sz);
      }
    for (let i = 0; i <= panels; i++) {
      const y = y0 + (i / panels) * H - bt / 2;
      for (const sd of [-1, 1]) {
        s.box(0.022, bt, 2 * Z - 0.04, sd * (X - 0.03), y, 0, ST);
        s.box(2 * X - 0.04, bt, 0.022, 0, y, sd * (Z - 0.03), ST);
      }
    }
    for (let i = 0; i < panels; i++) {
      const ya = y0 + (i / panels) * H,
        yb = y0 + ((i + 1) / panels) * H,
        up = i % 2 ? 1 : -1,
        my = (ya + yb) / 2;
      for (const sd of [-1, 1]) {
        // in the faces across x, and in the faces across z
        const lz = 2 * Z - 0.08,
          lx = 2 * X - 0.08;
        // (the braces across x of one panel and the next meet in a V at the panel's line: in one plane they fought, and the cure
        //  for that (world/Geo.js `_settle`) stepped them out a little more at every pass, until one stood 3 mm off the chord's
        //  face and fought that. Every other panel's brace is 2 cm further in, so they never share a plane.)
        s.add(new BoxGeometry(0.02, 0.05 * ys, Math.hypot(lz, yb - ya)), ST, sd * (X - 0.052 - (i % 2) * 0.02), my, 0, -up * Math.atan2(yb - ya, lz), 0, 0);
        s.add(new BoxGeometry(Math.hypot(lx, yb - ya), 0.05 * ys, 0.02), ST, 0, my, sd * (Z - 0.052), 0, 0, up * Math.atan2(yb - ya, lx));
      }
    }
  };
  // the leg: a lattice column, one unit tall (stretched to 7-10 m: everything level in it thin), a cable conduit up one face
  def(
    'x_gantryleg',
    (s) => {
      s.surf('metal');
      lattice(s, 0, 1, 6, 0.12);
      s.box(0.07, 1.0, 0.07, 0.29, 0, -0.2, BOLT);
      for (const y of [0.2, 0.5, 0.8]) s.box(0.1, 0.008, 0.06, 0.255, y, -0.2, ST);
    },
    { cast: true, lod: false },
  );
  // the base of a leg, not stretched: a base plate with a gusset at each chord and its bolts, the column's foot striped where it
  // stands beside a road
  const legFoot = (s, yb, top, band) => {
    s.box(0.9, 0.14, 0.9, 0, yb, 0, ST);
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        // (each bolt a `stud` decal on the plate: a hex head on its washer, 2 triangles where a six-sided drum was 24)
        s.decal('stud', 0.1, 0.1, sx * 0.34, yb + 0.14, sz * 0.34, { n: [0, 1, 0], col: BOLT });
      }
    lattice(s, yb + 0.14, top, Math.max(2, Math.round((top - yb) / 0.7)), 1, band);
  };
  // its foot on a DECK: the stub of the leg, banded in yellow at the road, a base plate, and two arms that reach in under the road's
  // edge and are bolted up to its belly; a junction box with its lamp. Local -x is toward the road; y 0 is the road's surface.
  def(
    'x_gantryfoot',
    (s, g) => {
      s.surf('metal');
      legFoot(s, -1.54, 2.0, 1.25);
      for (const z of [-0.36, 0.36]) {
        s.box(2.0, 0.32, 0.18, -0.85, -1.26, z, DK); // (top at −0.94: in contact with the belly, which is at −0.95)
        s.box(0.7, 0.04, 0.3, -1.55, -0.95, z, ST); // (the bolting plate, pressed against the belly)
        strut(s, -0.21, -1.35, -0.05, -0.2, z * 0.75, 0.12, 0.12, DK);
        // (its bolts were drums standing up inside the deck, where nothing sees them; the nuts are on the plate's face now)
        for (const x of [-1.75, -1.35]) s.decal('stud', 0.09, 0.09, x, -0.95, z, { n: [0, -1, 0], up: [1, 0, 0], col: BOLT });
      }
      s.box(0.26, 0.5, 0.34, 0.38, 0.5, 0.05, ST);
      g.box(0.04, 0.08, 0.08, 0.52, 0.86, 0.05, [0.4, 2.6, 0.8]);
    },
    { cast: true, lod: false },
  );
  // its foot on the GROUND: a plinth sunk in it, a base plate bolted down, the stub banded in yellow
  def(
    'x_gantrypad',
    (s, g) => {
      s.surf('concrete');
      s.box(1.9, 1.3, 1.9, 0, -0.8, 0, 0x8d8f92);
      s.box(1.5, 0.12, 1.5, 0, 0.5, 0, 0x7b7e82);
      s.surf('metal');
      legFoot(s, 0.6, 3.0, 1.85);
      s.box(0.26, 0.5, 0.34, 0.38, 0.9, 0.05, ST);
      g.box(0.04, 0.08, 0.08, 0.52, 1.26, 0.05, [0.4, 2.6, 0.8]);
    },
    { cast: true, lod: false },
  );
  // a board: a dark face in a steel frame under a hood, its arrow in light on both faces, a row of lamps along its foot
  const board = (name, col) =>
    def(
      name,
      (s, g) => {
        s.surf('metal');
        s.box(4.2, 4.2, 0.3, 0, -2.1, 0, 0x0e1014);
        for (const y of [-2.17, 2.03]) s.box(4.48, 0.14, 0.42, 0, y, 0, ST);
        for (const x of [-2.17, 2.17]) s.box(0.14, 4.2, 0.42, x, -2.1, 0, ST);
        s.box(4.7, 0.1, 0.9, 0, 2.17, 0, DK); // (the hood)
        for (const z of [-0.2, 0.2]) {
          for (const y of [-1.25, 0.15]) for (const sg of [-1, 1]) g.beam(1.9, 0.42, 0.12, sg * 0.62, y + 0.55, z, col, 0, 0, -sg * 0.75);
          // (the lamps along its foot: round `lamp` decals on the face, lens and rim, where each was a lit box of 12 triangles)
          for (let i = -3; i <= 3; i++) g.decal('lamp', 0.14, 0.14, i * 0.55, -1.94, z * 0.75, { n: [0, 0, Math.sign(z)], col: [2.6, 2.4, 2.0] });
        }
      },
      { glowAnim: 'sign' },
    );
  board('x_ahead', [0.7, 2.6, 3.0]);
  board('x_fork', [3.4, 2.3, 0.6]);
  // WHAT A BOARD STANDS ON (its top is the board's middle; the board is in front of it, toward −z). A shoe bolted across the beam's
  // top chords; a mast of two square posts spliced at mid-height and braced across in an X; a slewing hub at the head that the
  // board turns on, with a cross-arm and clamps behind the board; two stays from the shoe to the arm; a cable down the mast to a
  // junction box with its lamp. (It was a box post, a flat disc and two sticks: DRE-G13, STAR-G18.)
  def(
    'x_boardpost',
    (s, g) => {
      s.surf('metal');
      const Z = 0.36,
        B = -4.82;
      // the shoe: a flange across both top chords, stiffened, bolted
      s.box(1.5, 0.1, 0.78, 0, B - 0.1, 0.06, ST);
      for (const x of [-0.42, 0.42]) s.box(0.08, 0.34, 0.6, x, B, 0.06, DK);
      for (const x of [-0.62, 0.62]) for (const z of [-0.24, 0.36]) s.decal('stud', 0.1, 0.1, x, B, z, { n: [0, 1, 0], col: BOLT });
      // the mast
      for (const x of [-0.3, 0.3]) {
        s.box(0.2, -B - 0.25, 0.2, x, B, Z, DK);
        s.box(0.3, 0.07, 0.3, x, -2.45, Z, ST); // (the splice: a flange each side of the joint)
        s.box(0.3, 0.07, 0.3, x, -2.35, Z, ST);
      }
      for (const [y0, y1] of [
        [B + 0.15, -2.55],
        [-2.25, -0.5],
      ]) {
        strut(s, -0.3, y0, 0.3, y1, Z, 0.08, 0.06, ST);
        strut(s, 0.3, y0, -0.3, y1, Z, 0.08, 0.06, ST);
      }
      // the head: a slewing hub (the board turns on it), the cross-arm behind the board, clamps reaching to the board's back
      s.cyl(0.62, 0.62, 0.14, 0, 0, 0.27, ST, 12, Math.PI / 2);
      s.cyl(0.42, 0.42, 0.1, 0, 0, 0.39, DK, 10, Math.PI / 2);
      s.box(3.0, 0.22, 0.2, 0, -0.45, Z + 0.1, DK);
      for (const x of [-1.3, 1.3]) {
        s.box(0.24, 0.3, 0.2, x, -0.49, 0.26, ST);
        strut(s, x * 0.8, B + 0.05, x, -0.55, Z + 0.1, 0.09, 0.09, ST);
      }
      // the cable down the mast to its box
      s.box(0.06, -B - 0.9, 0.06, 0.43, B + 0.4, Z + 0.06, BOLT);
      s.box(0.3, 0.42, 0.22, 0.52, B + 0.02, Z + 0.06, ST);
      g.box(0.05, 0.07, 0.04, 0.52, B + 0.32, Z + 0.18, [0.4, 2.6, 0.8]);
    },
    { cast: true },
  );
  // (`cell`: every part of the piers is cut into 400 m squares, so a square out of view is not drawn: as one batch each, all of
  //  them were drawn from anywhere, in every pass)
  // A PIER UNDER A ROUTE (round 13: rebuilt as a bridge pier; the owner's reviewers called the last one octagon slabs and a beam on
  // two discs). In parts, so that nothing level is ever stretched:
  // - the SHAFT is stacked from LIFTS (as it was poured), each one unit tall, stretched to about 12 m, each a little narrower than the
  //   one under it (the taper): a section with round ends and two flutes in each face, the joint between pours at its foot, a cable
  //   conduit with its clamps up the back, and on every other pier a service ladder up the front (its rungs 0.43 m apart);
  // - the FOOT, not stretched, one of three for what it stands in: on ROCK or ground a spread footing with rubble against it, the
  //   shaft's own section a size up as a plinth with a steel door into the pier, its hood and lamp; in ICE a steel ice-breaker collar
  //   drawn out to a point both ways, rime up the shaft, heaved plates of ice leaning on it, icicles under its seam; in the SEA a
  //   cutwater with a weed line and barnacles at the tide, fenders on its noses, a ladder down into the water and bollards;
  // - the HEAD, not stretched, hanging from the deck's underside: four laminated bearings on plinths that the deck sits on, shear
  //   keys at the ends, a hammerhead crosshead with a curved soffit, the capital the shaft goes up into, a service platform with
  //   rails under it where the ladder arrives, a downpipe, lamps under the arms and red lights on the ends.
  const PL = 1.0,
    PR = 1.3,
    SH = stadium(PL, PR, 8, 0.07),
    PLAIN = stadium(PL, PR, 8),
    CW = stadium(PL, PR, 8, 0, 1.2),
    RUB = 0x1c1d21,
    lift = mul(c, 0.82),
    rockCol = { cinder: 0x2e2826, frostbite: 0x7e848d, solstice: 0x9c8b70 }[x.kit] ?? 0x7a7068,
    snowy = x.kit === 'frostbite' || x.kit === 'wake';
  // (a rung is a square bar with no ends: eight triangles; all of a lift's rungs are one geometry)
  const rungs = (() => {
    const P = [],
      N = [],
      n = 28,
      hw = 0.24,
      t = 0.0014,
      d = 0.0175,
      z0 = PR + 0.27;
    for (let i = 0; i < n; i++) {
      const y = (i + 0.5) / n;
      for (const [ya, za, yb, zb, ny, nz] of [
        [y + t, z0 - d, y + t, z0 + d, 1, 0],
        [y - t, z0 + d, y - t, z0 - d, -1, 0],
        [y + t, z0 + d, y - t, z0 + d, 0, 1],
        [y - t, z0 - d, y + t, z0 - d, 0, -1],
      ]) {
        // the face from (ya, za) to (yb, zb) along the bar; wound to face (0, ny, nz)
        const q = [
          [-hw, ya, za],
          [hw, ya, za],
          [hw, yb, zb],
          [-hw, yb, zb],
        ];
        const ux = q[1][0] - q[0][0],
          uy = q[1][1] - q[0][1],
          uz = q[1][2] - q[0][2],
          vx = q[2][0] - q[0][0],
          vy = q[2][1] - q[0][1],
          vz = q[2][2] - q[0][2],
          ok = (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz > 0,
          o = ok ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
        for (const k of o) {
          P.push(...q[k]);
          N.push(0, ny, nz);
        }
      }
    }
    return [P, N];
  })();
  const segment = (s, ladder, far) => {
    s.surf('concrete');
    // the joint between pours (its own colour, a band at the foot of the lift), the lift, its head closed
    s.add(prismGeo(far ? PLAIN : SH, 0, 0.022, 1, 1, false, false), lift);
    s.add(prismGeo(far ? PLAIN : SH, 0.022, 1, 1, 1, false, true), c);
    if (far) return;
    s.surf('metal');
    // the cable conduit up the back, clamped
    s.add(new CylinderGeometry(0.07, 0.07, 1, 6, 1, true), DK, 0, 0.5, -(PR + 0.09));
    for (const y of [0.12, 0.37, 0.62, 0.87]) s.box(0.24, 0.006, 0.14, 0, y, -(PR + 0.05), ST);
    if (!ladder) return;
    // the ladder up the front: two rails on stand-off brackets, a rung every 0.43 m
    for (const x of [-0.24, 0.24]) {
      s.box(0.06, 1, 0.06, x, 0, PR + 0.27, ST);
      for (const y of [0.18, 0.68]) s.box(0.05, 0.004, 0.32, x, y, PR + 0.12, ST);
    }
    const rg = new BufferGeometry();
    rg.setAttribute('position', new BufferAttribute(new Float32Array(rungs[0]), 3));
    rg.setAttribute('normal', new BufferAttribute(new Float32Array(rungs[1]), 3));
    s.add(rg, ST);
  };
  def('x_pier', (s) => segment(s, false, false), { cast: true, cell: 400, far: (s) => segment(s, false, true) });
  def('x_pierlad', (s) => segment(s, true, false), { cast: true, cell: 400, far: (s) => segment(s, true, true) });
  // ON ROCK OR GROUND
  const footRock = (s, g, far) => {
    s.surf('concrete');
    // the spread footing, its top laid to a fall so it sheds water; the plinth on it
    s.add(prismGeo(rectC(8.6, 6.6, 0.9), -1.6, 0.35, 1, 1, true, true), mul(c, 0.86));
    s.add(prismGeo(rectC(8.6, 6.6, 0.9), 0.35, 0.7, 1, 0.84, false, true), mul(c, 0.8));
    s.add(prismGeo(PLAIN, 0.5, 3.15, 1.14, 1.14, false, false), c);
    s.add(prismGeo(PLAIN, 3.15, 3.4, 1.14, 1.06, false, true), lift);
    if (!far) {
      // the door into the pier: a steel frame, the leaf with its hinges and handle, a hood over it with its lamp, a step
      const Z = -PR * 1.14;
      s.surf('metal');
      s.box(1.3, 2.3, 0.14, 0, 0.8, Z - 0.03, DK);
      s.box(1.0, 2.05, 0.06, 0, 0.88, Z - 0.12, 0x4a5058);
      for (const y of [1.2, 2.45]) s.box(0.08, 0.2, 0.06, -0.52, y, Z - 0.13, BOLT);
      s.box(0.06, 0.2, 0.06, 0.36, 1.8, Z - 0.17, ST);
      s.box(1.5, 0.08, 0.5, 0, 3.08, Z - 0.22, DK);
      s.box(0.36, 0.08, 0.16, 0, 3.0, Z - 0.3, ST);
      g.box(0.26, 0.03, 0.1, 0, 2.97, Z - 0.3, [2.4, 1.8, 1.0]);
      s.surf('concrete');
      s.box(1.6, 0.18, 0.7, 0, 0.6, Z - 0.42, mul(c, 0.78));
      // a meter cabinet on the far end, its conduit into the ground
      s.surf('metal');
      s.box(0.5, 0.75, 0.36, (PL + PR) * 1.14 + 0.17, 1.0, 0, ST);
      s.box(0.54, 0.05, 0.4, (PL + PR) * 1.14 + 0.17, 1.75, 0, DK);
      s.add(new CylinderGeometry(0.06, 0.06, 0.5, 6), DK, (PL + PR) * 1.14 + 0.17, 0.75, 0);
      g.box(0.03, 0.05, 0.05, (PL + PR) * 1.14 + 0.43, 1.55, 0.08, [0.4, 2.6, 0.8]);
    }

    // rubble and boulders banked against the footing (the ground it was dug into)
    s.surf(null);
    const R = [
      [4.4, 1.6, 1.1, 0.7],
      [4.1, -2.0, 0.8, 0.6],
      [-4.5, 0.9, 1.3, 0.6],
      [-4.0, -2.4, 0.9, 0.7],
      [1.6, 3.5, 1.0, 0.55],
      [2.6, -3.5, 1.2, 0.5],
    ];
    R.forEach(([x, z, r, sy], i) => s.rock(r, x, 0.05, z, rockCol, 1.2, sy, 1, i * 3.7 + 1, far ? 0 : 1, 0.3, snowy ? 0xeef3f6 : null));
  };
  def('x_pierfoot', (s, g) => footRock(s, g, false), { cast: true, cell: 400, far: (s) => footRock(s, null, true) });
  // IN ICE
  const footIce = (s, g, far) => {
    s.surf('metal');
    // the ice-breaker collar in two strakes with a seam between, its top a ledge; icicles hang under the seam
    s.add(prismGeo(CW, -1.6, 1.0, 1.45, 1.31, false, false), 0x4a535d);
    s.add(prismGeo(CW, 1.0, 1.13, 1.335, 1.335, true, true), 0x343a42);
    s.add(prismGeo(CW, 1.13, 2.6, 1.3, 1.14, false, true), 0x56616c);
    s.add(prismGeo(CW, 2.6, 2.7, 1.16, 1.16, false, true), 0x343a42);
    if (!far) {
      for (let i = 0; i < 14; i++) {
        const p = CW[Math.round((i / 14) * CW.length) % CW.length],
          k = 1.335;
        s.add(new ConeGeometry(0.05 + (i % 3) * 0.015, 0.35 + (i % 4) * 0.12, 5), 0xe6f6fb, p[0] * k, 0.85 - (i % 4) * 0.06, p[1] * k, Math.PI, 0, 0);
      }
    }

    // rime up the shaft above it
    s.surf('snow');
    s.add(prismGeo(PLAIN, 2.6, 4.6, 1.05, 1.02, false, true), 0xf2f8fb, 0, 0, 0, 0, 0, 0, 1, 1, 1, mul(c, 1.05));
    // the lake's ice heaved up round it: plates broken and leaning on the collar, a low ridge of rubble ice
    s.surf('paint');
    s.rock(1, 0, -0.25, 0, 0xd2e8ef, 5.6, 0.45, 3.6, 7, 1, 0.3);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.2832 + 0.3,
        rx = Math.cos(a) * 4.7,
        rz = Math.sin(a) * 2.7;
      s.add(new BoxGeometry(1.5 + (i % 3) * 0.4, 0.24, 1.1 + (i % 2) * 0.3), i % 2 ? 0xc6e2ec : 0xdcf0f5, rx, 0.25, rz, 0, -a, -0.32 - (i % 3) * 0.08);
    }
  };
  def('x_pierfootice', (s, g) => footIce(s, g, false), { cast: true, cell: 400, far: (s) => footIce(s, null, true) });
  // IN THE SEA (placed at the water's surface)
  const footSea = (s, g, far) => {
    s.surf('concrete');
    s.add(prismGeo(CW, -40, -0.8, 1.35, 1.35, false, false), mul(c, 0.55));
    s.add(prismGeo(CW, -0.8, 0.5, 1.35, 1.35, false, false), 0x2d3a2c);
    s.add(prismGeo(CW, 0.5, 1.5, 1.35, 1.35, false, false), 0xa29e8a, 0, 0, 0, 0, 0, 0, 1, 1, 1, mul(c, 0.9));
    s.add(prismGeo(CW, 1.5, 3.0, 1.35, 1.35, false, false), c);
    s.add(prismGeo(CW, 3.0, 3.25, 1.35, 1.28, false, true), lift);
    if (!far) {
      // fenders on the noses, a ladder down into the water, bollards on the ledge, a light on one nose
      const tip = (PL + PR + 1.2) * 1.35;
      s.surf('metal');
      for (const sd of [-1, 1]) {
        s.box(0.4, 4.2, 0.4, sd * (tip + 0.06), -1.2, 0, RUB);
        s.cyl(0.17, 0.2, 0.45, sd * 3.3, 3.2, 0, DK, 10);
        s.cyl(0.24, 0.24, 0.06, sd * 3.3, 3.62, 0, DK, 10);
      }
      for (const x of [-0.24, 0.24]) s.box(0.06, 5.0, 0.06, x, -1.8, PR * 1.35 + 0.22, ST);
      for (let i = 0; i < 16; i++) s.box(0.48, 0.035, 0.035, 0, -1.6 + i * 0.3, PR * 1.35 + 0.22, ST);
      for (const y of [-1.0, 2.6]) for (const x of [-0.24, 0.24]) s.box(0.05, 0.05, 0.26, x, y, PR * 1.35 + 0.1, ST);
      s.cyl(0.06, 0.06, 1.3, tip - 0.6, 3.2, 0, DK, 6);
      s.cyl(0.12, 0.12, 0.08, tip - 0.6, 4.5, 0, DK, 8);
      g.cyl(0.08, 0.08, 0.18, tip - 0.6, 4.58, 0, [0.3, 2.6, 0.6], 8);
    }
  };
  def('x_pierfootsea', (s, g) => footSea(s, g, false), { cast: true, cell: 400, far: (s) => footSea(s, null, true) });
  // THE HEAD: its top (y 0) is the deck's underside
  const CAP = [];
  for (const sd of [1, -1]) {
    // (x, height) round the crosshead's face, from the top at one end, down the end and along the curved soffit to the middle
    const half = [
      [9.35, -0.55, 0],
      [9.5, -0.7, 0],
      [9.5, -1.75, 0],
      [9.35, -1.9, 0],
    ];
    for (let i = 1; i <= 7; i++) {
      const t = (i / 7) * (Math.PI / 2);
      half.push([2.4 + 6.95 * Math.cos(t), -1.9 - 1.5 * Math.sin(t), i < 7 ? 1 : 0]);
    }
    if (sd > 0) CAP.push(...half);
    else CAP.push(...half.reverse().map(([a, b, f]) => [-a, b, f]));
  }
  const pierHead = (s, g, far) => {
    s.surf('concrete');
    // the crosshead: its face drawn in plan as (x, −height), stood up 3.4 m deep and laid down along the road
    s.add(
      prismGeo(
        CAP.map(([a, b, f]) => [a, -b, f]),
        -1.7,
        1.7,
        1,
        1,
        true,
        true,
      ),
      c,
      0,
      0,
      0,
      Math.PI / 2,
      0,
      0,
    );
    // the capital the shaft goes up into, chamfered under
    s.add(prismGeo(PLAIN, -5.7, -3.0, 1.25, 1.25, false, true), mul(c, 0.94));
    s.add(prismGeo(PLAIN, -5.95, -5.7, 1.14, 1.25, true, false), lift);
    // (far off, each bearing and its plinth one block, so the deck is still seen to sit on something)
    if (far) for (const x of [-7.4, -2.6, 2.6, 7.4]) s.box(1.1, 0.6, 1.2, x, -0.58, 0, d);
    if (!far) {
      // the bearings: a plinth, a sole plate bolted down, rubber in three layers with steel between, the top plate, the plate in the deck
      for (const x of [-7.4, -2.6, 2.6, 7.4]) {
        s.surf('concrete');
        s.box(1.2, 0.24, 1.3, x, -0.58, 0, d);
        s.surf('metal');
        s.box(1.0, 0.05, 1.1, x, -0.34, 0, DK);
        for (const [y, h, col, w] of [
          [-0.29, 0.1, RUB, 0.8],
          [-0.19, 0.02, ST, 0.86],
          [-0.17, 0.112, RUB, 0.8],
        ])
          s.box(w, h, w + 0.1, x, y, 0, col);
        s.box(1.05, 0.06, 1.15, x, -0.058, 0, DK);
        s.box(0.9, 0.06, 1.0, x, 0.0, 0, ST);
      }
      // shear keys at the ends, standing short of the deck
      s.surf('concrete');
      for (const sd of [-1, 1]) s.box(0.5, 0.45, 1.2, sd * 8.9, -0.58, 0, d);
      s.surf('metal');
      for (const sd of [-1, 1]) {
        // a lamp under each arm, on its bracket, shining down the shaft
        s.box(0.08, 0.35, 0.5, sd * 8.0, -2.85, 0, DK);
        s.box(0.7, 0.28, 0.55, sd * 8.0, -3.1, 0, DK);
        s.box(0.74, 0.04, 0.6, sd * 8.0, -2.86, 0, ST);
        g.box(0.55, 0.04, 0.42, sd * 8.0, -3.135, 0, [2.2, 1.6, 0.9]);
        // a red light on each end
        s.cyl(0.13, 0.13, 0.2, sd * 9.6, -1.2, 0, DK, 8, 0, Math.PI / 2);
        g.box(0.06, 0.16, 0.16, sd * 9.73, -1.2, 0, [3.0, 0.25, 0.15]);
      }
      // the downpipe from a scupper on the top, down the back of the crosshead and the capital, clamped, out at its foot
      const PZ = -1.84;
      s.cyl(0.1, 0.1, 5.4, 1.0, -6.0, PZ, DK, 8);
      s.box(0.3, 0.1, 0.36, 1.0, -0.62, PZ + 0.1, DK);
      for (const y of [-1.4, -2.8, -4.2, -5.4]) s.box(0.26, 0.08, 0.3, 1.0, y, PZ + 0.13, ST);
      s.cyl(0.1, 0.1, 0.5, 1.0, -6.05, PZ - 0.22, DK, 8, Math.PI / 2);
      // the service platform where the ladder arrives: grating, toe boards, rails on posts, knee braces down to the shaft
      const Y = -6.0;
      s.box(3.2, 0.08, 1.75, 0, Y - 0.08, 1.85, 0x3a4048);
      s.box(3.2, 0.14, 0.03, 0, Y, 2.71, ST);
      for (const sd of [-1, 1]) s.box(0.03, 0.14, 1.75, sd * 1.585, Y, 1.85, ST);
      for (const [px, pz] of [
        [-1.57, 2.7],
        [0, 2.7],
        [1.57, 2.7],
        [-1.57, 1.1],
        [1.57, 1.1],
      ])
        s.box(0.05, 1.05, 0.05, px, Y, pz, ST);
      for (const y of [Y + 0.55, Y + 1.03]) {
        s.box(3.14, 0.045, 0.045, 0, y, 2.7, ST); // (its ends inside the corner posts: ends flush with the posts' faces fought them)
        for (const sd of [-1, 1]) s.box(0.045, 0.045, 1.65, sd * 1.57, y, 1.9, ST);
      }
      for (const sd of [-1, 1]) {
        const z1 = 2.55,
          y1 = Y - 0.1,
          z2 = 0.9,
          y2 = Y - 1.6;
        s.add(new BoxGeometry(0.08, 0.08, Math.hypot(z1 - z2, y1 - y2)), DK, sd * 1.2, (y1 + y2) / 2, (z1 + z2) / 2, -Math.atan2(y1 - y2, z1 - z2), 0, 0);
      }
    }
  };
  def('x_pierhead', (s, g) => pierHead(s, g, false), { cast: true, cell: 400, far: (s) => pierHead(s, null, true) });
  return K;
}

function frameOn(path, u) {
  path.frameAt(u, TF);
  return {
    p: new Vector3(TF.px, TF.py, TF.pz),
    t: new Vector3(TF.tx, TF.ty, TF.tz),
    n: new Vector3(TF.nx, TF.ny, TF.nz),
    r: new Vector3(TF.rx, TF.ry, TF.rz),
    hw: TF.halfWidth,
    flags: TF.flags,
    kc: TF.kc,
  };
}

/** Supports under every route, wherever it is clear of the ground and the right way up. */
export function* routesStep(S) {
  if (spent()) yield;

  S.sc.group('routes');
  if (spent()) yield;
  const x = S.ctx.theme.extras,
    liq = S.liquids().filter((L) => L.kind === 'water'),
    icy = x.kit === 'frostbite' || x.kit === 'wake';
  let nPier = 0;
  const stood = [];
  for (const r of S.track.routes) {
    if (spent(SL[0])) yield;
    if (r.under || x.noPiers) continue;
    for (let u = 6, k = 0; u < r.count - 6; u += 24, k++) {
      if (spent(SL[1])) yield;
      if (k % 10 === 9) yield;
      const f = frameOn(r, u);
      if (f.n.y < 0.75 || f.kc > 1e-3 || !(f.flags & 1)) continue;
      const top = f.p.y - 1.25 - Math.abs(f.r.y) * Math.max(f.hw * 0.75, x.pier ? 5.4 : 0) - (x.pier ? Math.abs(f.t.y) * 2.6 : 0),
        g = S.groundAt(f.p.x, f.p.z, S.ctx.theme.floor ?? 0),
        gap = top - g;
      if (gap < 9 || gap > 400) continue;
      if (
        S.occ.roadAbove(f.p.x, f.p.z, 8) < f.p.y - 9 &&
        (through(f.p.x, f.p.z, g, top, f, r, u - 30, u + 30) || held(f.p.x, f.p.z, top, Math.max(0.6, f.hw / 11)))
      )
        continue;
      {
        const m = frameOn(S.track, r.toMain(u)),
          dx = f.p.x - m.p.x,
          dy = f.p.y - m.p.y,
          dz = f.p.z - m.p.z;
        if (Math.abs(dx * m.r.x + dy * m.r.y + dz * m.r.z) < m.hw + 4 && Math.abs(dx * m.t.x + dy * m.t.y + dz * m.t.z) < 30) continue;
      } // the circuit is right underneath
      pier(f, top, g, gap);
    }
  }
  // UNDER EVERY LANDING (the shared NOT DONE of round 14: "landing trusses do not reach their supports"). A landing's deck end is
  // carried by two trussed girders, deepest at the nose (render/TrackMesh.js, `_buildNoses`), and the scenery's columns stand
  // well back from a gap or not at all (SceneryBase `_pylonsSteps` leaves 14 samples clear of it: Leviathan Wake's landing at
  // s 1152 stood on nothing). Now a pier stands under the girders' second panel point, four metres in from the nose, its head's
  // bearings under the cross strut there, wherever the landing is high over open ground and right way up.
  for (const T of [S.track, ...S.track.routes]) {
    if (spent(SL[0])) yield;
    if (x.noPiers || T.under) continue;
    const n = T.count,
      surf = (i) => (T.open && (i < 0 || i >= n) ? false : !!(T.flags[T._ix(i)] & 1)),
      kc = (i) => T.kc[T._ix(i)] > 1e-4;
    for (let i = 0; i < n; i++) {
      if (spent(SL[1])) yield;
      if (!surf(i) || surf(i - 1) || (T.open && i === 0) || kc(i)) continue;
      // (the same reading of the landing as TrackMesh's: its length in flat rows, at most fifteen, and from it the girder's depth)
      let len = 15;
      for (let r = 1; r <= 15; r++)
        if (!surf(i + r) || kc(i + r)) {
          len = r - 1;
          break;
        }
      if (len < 4) continue;
      const rp = Math.min(4, len - 1),
        span = Math.min(len, 14),
        rr = 2,
        dep = rr <= rp ? 0.46 + (1.9 - 0.46) * Math.pow(rr / rp, 0.7) : 0.95,
        depth = 0.25 + 2.75 * Math.pow(Math.max(0, 1 - rr / span), 0.85),
        f = frameOn(T, i + rr);
      if (f.n.y < 0.75) continue;
      const w = Math.max(0.6, f.hw / 11),
        // (the strut's underside, on the lower side of a banked deck under the outer bearings)
        top = f.p.y - f.n.y * (dep + depth + 0.11) - Math.abs(f.r.y) * 7.4 * w,
        g = S.groundAt(f.p.x, f.p.z, S.ctx.theme.floor ?? 0),
        gap = top - g;
      if (gap < 9 || gap > 400) continue;
      if (S.occ.roadAbove(f.p.x, f.p.z, 8) < f.p.y - 9 && through(f.p.x, f.p.z, g, top, f, T, i - 30, i + 45)) continue;
      if (T !== S.track) {
        const m = frameOn(S.track, T.toMain(i + rr)),
          dx = f.p.x - m.p.x,
          dy = f.p.y - m.p.y,
          dz = f.p.z - m.p.z;
        if (Math.abs(dx * m.r.x + dy * m.r.y + dz * m.r.z) < m.hw + 4 && Math.abs(dx * m.t.x + dy * m.t.y + dz * m.t.z) < 30) continue;
      }
      if (held(f.p.x, f.p.z, top, w)) continue;
      pier(f, top, g, gap);
    }
  }
  if (spent()) yield;
  yield;

  // (does a road pass through where the pier would stand? `roadAbove` asks only whether any road within two 16 m squares is
  //  lower than the deck, and so it also refused piers where the lower road is the deck's own descent or a road beside, never under,
  //  the pier (round 16's engine log: "may hide piers on other circuits"; round 17 counted Solstice 5, Cinder 7, Rapids 1, Deeps 23).
  //  This is the exact question, asked only where roadAbove refuses: any sample of any road, but the deck's own rows i0..i1, within
  //  its half width and the pier's foot of the shaft's axis, and between the ground and the pier's head. Asked of a world's own
  //  piers too (`extras.pier`: Deeps' viaduct piers, Rapids'): Deeps stands 23 more (the owner, 14 December: "Add all 23"))
  function through(px, pz, g, top, f, T0, i0, i1) {
    const w = Math.max(0.6, f.hw / 11),
      rad = 2.3 * 1.4 * Math.min(1.45 * w, Math.max(w, (top - g) / 45)) + 1;
    for (const t of [S.track, ...S.track.routes])
      for (let k = 0; k < t.count; k++) {
        if (t === T0 && k >= i0 && k <= i1) continue;
        const j = k * 3,
          hw = t.halfWidth[k] + rad,
          dx = t.pos[j] - px,
          dz = t.pos[j + 2] - pz,
          y = t.pos[j + 1];
        if (dx * dx + dz * dz < hw * hw && y > g - 2 && y < top - 1) return true;
      }
    return false;
  }
  // (is something of the scenery already standing under that deck end, up near its underside: a ship it lands on (Solstice's
  //  carrier at s 6840), a tower, a trestle? Then that carries it, and a pier would stand through it.)
  function held(px, pz, top, w) {
    const r0 = 9.6 * w + 2;
    for (const [key, b] of S.sc.batches) {
      if (key.startsWith('routes/') || /tree|palm|pine|bush|grass|fern|reed|moss|flower|crowd|cloud|bird|balloon/.test(b.prop)) continue;
      const d = S.sc.props[b.prop],
        bb = d && d.solid && (d.solid.boundingBox || (d.solid.computeBoundingBox(), d.solid.boundingBox));
      if (!bb) continue;
      const M = b.mats,
        rx = Math.max(-bb.min.x, bb.max.x, -bb.min.z, bb.max.z);
      for (let k = 0; k < M.length; k += 16) {
        const sx = Math.hypot(M[k], M[k + 1], M[k + 2]),
          sy = Math.hypot(M[k + 4], M[k + 5], M[k + 6]),
          dx = M[k + 12] - px,
          dz = M[k + 14] - pz,
          R = rx * sx + r0;
        if (dx * dx + dz * dz > R * R) continue;
        const y0 = M[k + 13] + bb.min.y * sy,
          y1 = M[k + 13] + bb.max.y * sy;
        if (y1 > top - 20 && y0 < top + 2) return true;
      }
    }
    return false;
  }

  function pier(f, top, g, gap) {
    // (never two piers in one place: a route's support and a landing's pier can fall within a few metres of each other)
    for (const q of stood) if (Math.hypot(q[0] - f.p.x, q[1] - f.p.z) < 9 && Math.abs(q[2] - top) < 12) return;
    stood.push([f.p.x, f.p.z, top]);
    // (a world may have piers of its own: `extras.pier = { shaft, head }`, props of its kit; the head is not stretched)
    const ry = Math.atan2(f.t.x, f.t.z),
      w = Math.max(0.6, f.hw / 11);
    if (x.pier) {
      S.sc.add(x.pier.shaft, f.p.x, g, f.p.z, ry, w, null, gap);
      if (x.pier.head) S.sc.add(x.pier.head, f.p.x, top, f.p.z, ry, w);
    } else {
      // (a tall pier is a stouter one: an 80 m shaft as thick as a 10 m one was a needle. The shaft stops in the head's
      //  capital, which is as wide as the deck asks; the foot is the shaft's size.)
      const ws = Math.min(1.45 * w, Math.max(w, gap / 45));
      // (the shaft in lifts of about 12 m, each narrower than the last: a fifth narrower at the head of a tall one, less on a short)
      const H = gap - 2.0 * w,
        N = Math.max(1, Math.round(H / 12)),
        h = H / N,
        T = 0.2 * Math.min(1, H / 50),
        lad = nPier++ % 2 === 0 ? 'x_pierlad' : 'x_pier';
      for (let i = 0; i < N; i++) S.sc.add(lad, f.p.x, g + i * h, f.p.z, ry, ws * (1 - (T * i) / N), null, h);
      // (what it stands in: the sea where there is water over the ground (the foot at the surface), ice on a frozen world's low
      //  ground, rock or earth anywhere else)
      let wl = null;
      for (const L of liq) if (!L.where || L.where(f.p.x, f.p.z)) wl = L.level;
      if (wl !== null && wl > g + 0.6) S.sc.add('x_pierfootsea', f.p.x, wl, f.p.z, ry, ws);
      else if (icy && g < (S.ctx.theme.floor ?? 0) + 6) S.sc.add('x_pierfootice', f.p.x, g, f.p.z, ry, ws);
      else S.sc.add('x_pierfoot', f.p.x, g, f.p.z, ry, ws);
      S.sc.add('x_pierhead', f.p.x, top, f.p.z, ry, w);
    }
  }
}

/** Over the start of every announced fork: a gantry across both roads, an arrow for each. Seen from a long way back. */
export function* forksStep(S) {
  if (spent()) yield;
  S.sc.group('forks');
  if (spent()) yield;
  // Roads that leave the circuit at the same place stand under ONE frame, with its legs outside all of them. (Each fork used to get
  // a frame of its own from the far kerb of the circuit to the far kerb of its road: where a road leaves each side at once, as at
  // the Trident, that is two frames with a leg each in the middle of the road. The owner drove into the picture of one.)
  const forks = [];
  for (const r of S.track.routes) {
    if (spent(SL[2])) yield;
    if (r.secret || !r.entry || !(r.flags[0] & 1)) continue; // (not a road that begins in the air beside a jump: there is no fork to stand a gantry over)
    const j = Math.round(r.jIn * 0.55),
      f = frameOn(r, j),
      u = r.toMain(j),
      m = frameOn(S.track, u),
      s = r.side;
    const lat = (f.p.x - m.p.x) * m.r.x + (f.p.y - m.p.y) * m.r.y + (f.p.z - m.p.z) * m.r.z,
      at = { r, m, f, s, lat, u, a0: Math.min(-s * (m.hw + 1.6), lat + s * (f.hw + 1.6)), a1: Math.max(-s * (m.hw + 1.6), lat + s * (f.hw + 1.6)) },
      g = forks.find((q) => Math.abs(q[0].u - u) < 45);
    if (g) g.push(at);
    else forks.push([at]);
  }
  for (const g of forks) {
    if (spent()) yield;
    // (all of them hang from the frame of the first; its legs go where the outermost kerbs of all of them are there)
    const m = g[0].m,
      rel = (q) => (q.m.p.x - m.p.x) * m.r.x + (q.m.p.y - m.p.y) * m.r.y + (q.m.p.z - m.p.z) * m.r.z;
    // each end of the beam over the edge of one road: the circuit's far kerb, or a route's outer kerb, whichever is outermost
    const ends = [];
    for (const q of g) {
      ends.push({ a: -q.s * (q.m.hw + 1.6) + rel(q), fr: q.m, side: -q.s });
      ends.push({ a: q.lat + q.s * (q.f.hw + 1.6) + rel(q), fr: q.f, side: q.s });
    }
    const e0 = ends.reduce((x, y) => (y.a < x.a ? y : x)),
      e1 = ends.reduce((x, y) => (y.a > x.a ? y : x)),
      a0 = e0.a,
      a1 = e1.a,
      P = m.p.clone().addScaledVector(m.r, (a0 + a1) / 2);
    S.sc.addBasis('x_gantry', P.x, P.y, P.z, m.r, m.n, m.t, a1 - a0, 1, 1);
    // a leg under each end, standing on that road
    for (const e of [e0, e1]) {
      const fr = e.fr,
        hw = fr === m ? m.hw : fr.hw,
        // (the foot: beside that road's own kerb, at its own height)
        F = fr.p.clone().addScaledVector(fr.r, e.side * (hw + 1.6)),
        top = m.p.clone().addScaledVector(m.r, e.a).addScaledVector(m.n, 10.2),
        gr = S.groundAt(F.x, F.z, S.ctx.theme.floor ?? 0),
        X = m.r.clone().multiplyScalar(e.side),
        Zt = m.t.clone().multiplyScalar(e.side);
      if (F.y - gr < 3 && F.y - gr > -3) {
        // the ground is right there: a plinth in it
        const base = new Vector3(F.x, gr, F.z),
          L = (top.x - base.x) * m.n.x + (top.y - base.y) * m.n.y + (top.z - base.z) * m.n.z - 3.0;
        S.sc.addBasis('x_gantrypad', base.x, base.y, base.z, X, m.n, Zt, 1, 1, 1);
        const st = base.clone().addScaledVector(m.n, 3.0);
        if (L > 0.5) S.sc.addBasis('x_gantryleg', st.x, st.y, st.z, X, m.n, Zt, 1, L, 1);
      } else {
        // a deck: clamped to it
        S.sc.addBasis('x_gantryfoot', F.x, F.y, F.z, X, fr.n, Zt, 1, 1, 1);
        const st = F.clone().addScaledVector(fr.n, 2.0),
          L = (top.x - st.x) * m.n.x + (top.y - st.y) * m.n.y + (top.z - st.z) * m.n.z;
        if (L > 0.5) S.sc.addBasis('x_gantryleg', st.x, st.y, st.z, X, m.n, Zt, 1, L, 1);
      }
    }
    // (the boards' middles stand 16.2 m over the road: the lowest corner of a leaning one clears the beam's rail)
    const up = m.p.clone().addScaledVector(m.n, 16.2);
    S.sc.addBasis('x_ahead', up.x, up.y, up.z, m.r, m.n, m.t, 1.6, 1.6, 1);
    S.sc.addBasis('x_boardpost', up.x, up.y, up.z, m.r, m.n, m.t, 1, 1, 1);
    for (const q of g) {
      if (spent(SL[13])) yield;
      // the other road's arrow leans the way that road goes
      const c = Math.cos(0.6),
        k = Math.sin(0.6) * q.s,
        X = m.r.clone().multiplyScalar(c).addScaledVector(m.n, -k),
        Y = m.n.clone().multiplyScalar(c).addScaledVector(m.r, k),
        at = up.clone().addScaledVector(m.r, q.lat + rel(q));
      S.sc.addBasis('x_fork', at.x, at.y, at.z, X, Y, m.t, 1.6, 1.6, 1);
      S.sc.addBasis('x_boardpost', at.x, at.y, at.z, m.r, m.n, m.t, 1, 1, 1);
    }
    yield;
  }
}

/**
 * A road underneath the circuit gets a roof and walls: seen from inside, the underside of the ice with the daylight coming
 * through it, brightest under each hole. It stops where the road climbs back out.
 */
export function* underStep(S) {
  if (spent()) yield;

  const x = S.ctx.theme.extras,
    lit = x.under || [0.3, 0.78, 0.95],
    dark = x.underDark || [0.012, 0.07, 0.13];
  for (const r of S.track.routes) {
    if (spent(SL[3])) yield;
    if (!r.under || r.hidden) continue; // (a road that is not drawn as a road: the circuit's own scenery draws what it runs through)
    const st = [],
      holes = r.holes.map((h) => ({ j: r.fromMain(h.u), a: h.a, r: h.r })),
      open = r.holes.some((h) => h.open);
    const ramp = []; // the same, carried on up the ramp out for as long as the road is below the lake: walls there too
    for (let j = 0; j < r.count; j += 3) {
      if (spent(SL[4])) yield;
      const f = frameOn(r, j),
        m = frameOn(S.track, r.toMain(j)),
        H = m.p.y - f.p.y - 1.5,
        row = { p: f.p, a: f.r, b: f.n, hw: f.hw + 1.6, H, j };
      if (H < 4.2) {
        if (st.length && H > -1.2 && ramp.length === (j - ramp.j0) / 3) ramp.push(row);
        if (st.length) continue;
        continue;
      }
      if (ramp.length) continue;
      st.push(row);
      ramp.j0 = j + 3;
    }
    if (st.length < 3) continue;
    yield;
    // under a lake of clear ice there is no roof to build: the ice is the roof. Two walls, up to it
    // and one across the upstream end, where the space under the ice begins: without it you turned round down there and looked out at the world
    if (open) {
      const s0 = st[0],
        T = frameOn(r, s0.j).t,
        q = (lat, up) => s0.p.clone().addScaledVector(s0.a, lat).addScaledVector(s0.b, up).addScaledVector(T, -1.2),
        A = q(-s0.hw, -1),
        B = q(s0.hw, -1),
        C = q(s0.hw, s0.H + 1.45),
        D = q(-s0.hw, s0.H + 1.45),
        pos = [],
        col = [];
      for (const v of [A, B, C, A, C, D, A, C, B, A, D, C]) {
        if (spent(SL[5])) yield;
        pos.push(v.x, v.y, v.z);
        col.push(...dark);
      }
      const bg = new BufferGeometry();
      bg.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
      bg.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
      yield* normalsSteps(bg);
      const bw = new Mesh(bg, S.glowMat);
      bw.matrixAutoUpdate = false;
      S.group.add(bw);
    }
    if (open)
      for (const k of [-1, 1]) {
        if (spent()) yield;
        const w = new Mesh(
          S._loft(st.concat(ramp), (i, s) =>
            k < 0
              ? [
                  [-s.hw, s.H + 1.45, ...dark],
                  [-s.hw, -1, ...dark],
                ]
              : [
                  [s.hw, -1, ...dark],
                  [s.hw, s.H + 1.45, ...dark],
                ],
          ),
          S.glowMat,
        );
        w.matrixAutoUpdate = false;
        S.group.add(w);
      }
    // floor edge, wall, roof (five across, so the glow under a hole lands on the right part of it), wall, floor edge
    const g = open
      ? null
      : S._loft(st, (i, s) => {
          const out = [
            [-s.hw, -1, ...dark],
            [-s.hw, s.H * 0.55, ...dark],
          ];
          for (let k = 0; k <= 6; k++) {
            const a = -s.hw + (2 * s.hw * k) / 6;
            let glow = 0.16 + 0.05 * Math.sin(s.j * 0.21 + k * 1.7);
            for (const h of holes) {
              const d = Math.hypot((s.j - h.j) * r.ds, a - h.a);
              glow = Math.max(glow, 1.5 * Math.exp(-(d * d) / (2.2 * h.r * h.r)));
            }
            out.push([a, s.H, lit[0] * glow + dark[0], lit[1] * glow + dark[1], lit[2] * glow + dark[2]]);
          }
          out.push([s.hw, s.H * 0.55, ...dark], [s.hw, -1, ...dark]);
          return out.reverse(); // wound so its face is the inside
        });
    if (g) {
      const mesh = new Mesh(g, S.glowMat);
      mesh.matrixAutoUpdate = false;
      S.group.add(mesh);
    } // the glow material every world already has: no new shader
    yield;
    // light down through each hole, and things that live down here
    for (const h of open ? [] : holes) {
      if (spent(SL[6])) yield;
      const f = frameOn(r, h.j),
        s0 = st.find((s) => s.j >= h.j) || st[st.length - 1],
        p = f.p.clone().addScaledVector(f.r, h.a);
      S.sc.addBasis('x_shaft', p.x, p.y, p.z, f.r, f.n, f.t, h.r, s0.H, h.r);
    }
    // (not under clear ice, where there is no water for them to be in: there they were lights hanging in the air)
    if (!open)
      for (let i = 2, k = 0; i < st.length - 2; i += 5, k++) {
        if (spent()) yield;
        const s = st[i],
          side = k % 2 ? 1 : -1,
          p = s.p
            .clone()
            .addScaledVector(s.a, side * (s.hw - 0.7))
            .addScaledVector(s.b, 1.2 + (k % 3) * 1.4);
        S.sc.addBasis('x_fish', p.x, p.y, p.z, s.a, s.b, frameOn(r, s.j).t, 1, 1, 1);
      }
    yield;
  }
}

/** Everything on the road that is not road: placed here if it stays put, handed to skyLife if it moves. */
export function* obstaclesStep(S) {
  if (spent()) yield;

  S.sc.group('obstacles');
  if (spent()) yield;
  S._xMove = [];
  S._mamList = [];
  for (const path of [S.track, ...S.track.routes]) {
    if (spent(SL[7])) yield;
    for (const o of path.obstacles) {
      if (spent(SL[8])) yield;
      if (o.ghost) continue; // part of something longer, drawn with its middle
      if (o.wall) continue; // a wall in the road is the scenery's own building (a terrace of shops): it draws it
      const f = frameOn(path, o.u),
        prop = OBST[o.kind] || 'x_crate',
        sc = o.r * (o.kind === 'hut' || o.kind === 'crate' ? 1.15 : 1);
      if (o.kind === 'crab' && path === S.track) {
        (S._crabs = S._crabs || []).push({ o, f });
        continue;
      } // these are creatures: see Crabs.js
      if (o.kind === 'mammoth' && path === S.track) {
        S._mamList.push({ o, f, sc });
        continue;
      } // these walk: see Mammoths.js
      if (CREATURE(o.kind) && path === S.track) {
        const B = S._beasts || (S._beasts = {});
        (B[o.kind] = B[o.kind] || []).push({ o, f });
        continue;
      } // and so are these: see Creatures.js
      if (o.amp) {
        S._xMove.push({ o, f, prop, sc, path });
        continue;
      }
      const p = f.p.clone().addScaledVector(f.r, o.a);
      S.sc.addBasis(prop, p.x, p.y, p.z, f.r, f.n, f.t.clone().negate(), sc, sc, sc);
    }
    yield;
  }
  if (spent()) yield;
  for (const h of S.track.holes) {
    if (spent(SL[9])) yield;
    if (h.open) continue;
    const f = frameOn(S.track, h.u),
      p = f.p.clone().addScaledVector(f.r, h.a);
    S.sc.addBasis('x_hole', p.x, p.y, p.z, f.r, f.n, f.t.clone().negate(), h.r, 1, h.r);
  }
  if (spent()) yield;
  yield;
}

/**
 * One ring in a jump gap, the whole circle of it, round the line of flight. Each world's does something of its own: the
 * serpent turns with its tail in its mouth, the ice ring turns slowly and breathes, the basalt hoop stands still and burns,
 * the station ring has a second one turning against it, just inside. All of them flare, and throw off what they are made of, when the
 * player goes through (Shows.js sees to that, and to the fire).
 */
/** A hoop over a gap. `kit` is the kit's hoop style: 'fire' stands still and burns, 'ember' and 'frost' turn, 'warp' has a second ring inside it. */
function hoop(S, kit, k, p, X, T, R) {
  const base = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(X, UP, T)),
    q = new Quaternion(),
    AZ = new Vector3(0, 0, 1),
    AX = new Vector3(1, 0, 0),
    AY = new Vector3(0, 1, 0);
  const H = { p: p.clone(), T: T.clone(), X: X.clone(), R, kit, fired: false, flash: 0 };
  (S._hoops = S._hoops || []).push(H);
  if (kit === 'fire') {
    // (it turns, slowly, under its fire, which stays where it is: nothing hangs still in the air. The review of 11 December.)
    S._mover('x_hoop', (o, time) => {
      H.flash = Math.max(0, H.flash - 2.1 * Math.min(0.1, Math.max(0, time - (H.t ?? time)))); // (by the clock, not by the frame)
      H.t = time;
      o.quaternion.copy(base).multiply(q.setFromAxisAngle(AZ, time * (k % 2 ? -0.16 : 0.16) + k * 2.1));
      o.scale.setScalar(R * (1 + H.flash * 0.1));
    }).position.copy(p);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.2832;
      (S._hoopFlames = S._hoopFlames || []).push({
        p: p
          .clone()
          .addScaledVector(X, Math.cos(a) * R)
          .addScaledVector(UP, Math.sin(a) * R),
        s: R * 0.075,
      });
    }
    return;
  }
  const spin = kit === 'ember' ? (k % 2 ? -0.5 : 0.5) : kit === 'frost' ? (k % 2 ? -0.2 : 0.2) : 0.12;
  S._mover('x_hoop', (o, time) => {
    H.flash = Math.max(0, H.flash - 2.1 * Math.min(0.1, Math.max(0, time - (H.t ?? time)))); // (by the clock, not by the frame)
    H.t = time;
    o.quaternion.copy(base).multiply(q.setFromAxisAngle(AZ, time * spin + k * 2.1));
    o.scale.setScalar(R * (kit === 'frost' ? 1 + 0.045 * Math.sin(time * 1.3 + k * 2) : 1) * (1 + H.flash * 0.1));
  }).position.copy(p);
  // the inner ring turns the other way in the same plane. (It used to tumble end over end, which swung it straight through the car.)
  if (kit === 'warp')
    S._mover('x_hoop2', (o, time) => {
      o.quaternion.copy(base).multiply(q.setFromAxisAngle(AZ, -(time * 0.4 + k * 1.3)));
      o.scale.setScalar(R * 0.9 * (1 + H.flash * 0.1));
    })
      .position.copy(p)
      .addScaledVector(T, R * 0.05);
}

/**
 * Every gap gets something to jump: two rings across the flight path (three over a gap of more than 260 m; a kit with no hoop
 * of its own gets coils of the thing), its head off to one side of the take-off, and spouts either side unless the circuit
 * says `noSpouts`.
 */
export function* gapsStep(S) {
  if (spent()) yield;

  S.sc.group('gaps');
  if (spent()) yield;
  const t = S.track,
    x = S.ctx.theme.extras,
    floor = S.ctx.theme.floor ?? null;
  S._xSpouts = [];
  for (const f of t.features) {
    if (spent(SL[10])) yield;
    if (f.type !== 'jump' || (x.noGap && x.noGap.includes(f.name))) continue;
    const len = (f.u1 - f.u0) * t.ds,
      n = len > 260 ? 3 : 2;
    for (let k = 0; k < n; k++) {
      if (spent(SL[11])) yield;
      const fr = frameOn(t, f.u0 + (f.u1 - f.u0) * ((k + 1) / (n + 1))),
        T = new Vector3(fr.t.x, 0, fr.t.z).normalize(),
        X = new Vector3().crossVectors(UP, T);
      let wide = 0;
      for (let w = Math.floor(f.u0) - 4; w <= f.u1 + 12; w++) wide = Math.max(wide, t.halfWidth[((w % t.count) + t.count) % t.count]);
      const R = Math.max(x.ring || 20, wide + 7);
      // an arch across the line of flight, its crown well clear of anything in the air (rings, in orbit, go all the way round)
      if (S.props.x_hoop) hoop(S, kitOf(x).traits.hoop || 'plain', k, fr.p, X, T, R);
      else S.sc.addBasis('x_coil', fr.p.x, fr.p.y - (kitOf(x).traits.coilDrop ?? 5), fr.p.z, X, UP, T, R, R * 1.1, R * 0.9);
      if (!x.noSpouts)
        for (const side of [1, -1]) {
          const px = fr.p.x + X.x * side * (R + 9),
            pz = fr.p.z + X.z * side * (R + 9),
            g = floor === null ? fr.p.y - 60 : Math.max(S.groundAt(px, pz, floor), floor),
            h = fr.p.y + 16 - g;
          if (h > 6 && (floor === null || S.occ.free(px, pz, 7, g, g + h))) {
            S.sc.add('x_spout', px, g, pz, 0, 5 + (k % 2) * 2, null, h);
            S._xSpouts.push(new Vector3(px, g + h, pz));
          }
        }
      yield;
    }
    // the head: beside the take-off, looking at whoever is about to try it
    {
      const fr = frameOn(t, f.u0 + (f.u1 - f.u0) * 0.14),
        T = new Vector3(fr.t.x, 0, fr.t.z).normalize(),
        X = new Vector3().crossVectors(UP, T),
        side = Math.round(f.u0) % 2 ? 1 : -1;
      const px = fr.p.x + X.x * side * 30,
        pz = fr.p.z + X.z * side * 30,
        g = floor === null ? fr.p.y - 30 : Math.max(S.groundAt(px, pz, floor), floor);
      if (floor === null || S.occ.free(px, pz, 8, g, fr.p.y + 16))
        S.sc.add('x_head', px, Math.max(g + 14, fr.p.y + 4), pz, Math.atan2(-X.x * side, -X.z * side) + 0.5 * side, 7);
    }
    yield;
  }
}

/** The parts that move: sliding obstacles follow the race clock (the same one the physics reads), and the spouts throw spray. */
export function* extrasLife(S) {
  if (spent()) yield;
  crabsSetup(S);
  if (spent()) yield;
  yield* creaturesSetup(S);
  if (spent()) yield;
  if (S._mamList && S._mamList.length) mammothsSetup(S, S._mamList, SURF[MADE[(S.ctx.theme.extras || {}).kit || '']] ?? 0);
  if (spent()) yield;
  const t = S.track;
  for (const m of S._xMove || []) {
    if (spent(SL[12])) yield;
    const grp = S._mover(m.prop, (o) => {
      const a = t.obstacleA(m.o);
      o.position.set(m.f.p.x + m.f.r.x * a, m.f.p.y + m.f.r.y * a, m.f.p.z + m.f.r.z * a);
    });
    grp.scale.setScalar(m.sc);
    grp.quaternion.setFromRotationMatrix(S._m4.makeBasis(m.f.r, m.f.n, m.f.t.clone().negate()));
    // it faces the way it is going, and comes about through the turn at each end rather than flipping
    const base = grp.quaternion.clone();
    S.movers[S.movers.length - 1].fn = (o) => {
      const a = t.obstacleA(m.o);
      o.position.set(m.f.p.x + m.f.r.x * a, m.f.p.y + m.f.r.y * a, m.f.p.z + m.f.r.z * a);
      o.quaternion.copy(base);
      o.rotateY((Math.max(-1, Math.min(1, t.obstacleV(m.o) * 3.5)) * Math.PI) / 2);
    };
  }
  if (spent()) yield;
  const x = S.ctx.theme.extras,
    sp = S._xSpouts || [];
  if (sp.length) {
    const col = kitOf(x).traits.spout || [1, 1, 1],
      hot = !!kitOf(x).traits.hot;
    S._smoke(sp, {
      per: 6,
      color: col,
      rise: hot ? 30 : 16,
      spread: 7,
      size: hot ? 1.4 : 12,
      life: hot ? 2.2 : 5,
      wind: [1.5, 1],
      additive: hot,
      alpha: hot ? 0.9 : 0.34,
      grow: hot ? 0.3 : 2,
      range: 1400,
      seed: 21,
    });
  }
  // (what comes out of the vents is real fire: see FLAMES in Shows.js.) Over each, soft: a column of fume going up off the throat
  // and leaning on the wind, and low down a shimmer of heat lit by the melt (CIN-R5: a pile of rubble in the lane with no reason
  // that could be seen from further than its own length)
  if (spent()) yield;
  const vt = S._emitters('x_vent', [0, 0.25, 0]);
  if (vt.length) {
    S._smoke(vt, {
      per: 7,
      color: [0.42, 0.36, 0.34],
      rise: 22,
      spread: 2.2,
      size: 5,
      life: 4.5,
      wind: [2.2, 1.2],
      alpha: 0.26,
      grow: 2.4,
      range: 1200,
      seed: 24,
    });
    S._smoke(vt, {
      per: 5,
      color: [1.6, 0.55, 0.18],
      rise: 7,
      spread: 1.4,
      size: 2.6,
      life: 1.4,
      wind: [0.6, 0.4],
      additive: true,
      alpha: 0.32,
      grow: 1.4,
      range: 600,
      seed: 25,
    });
  }
  // fountains mist; crabs and stalagmites do not
  if (spent()) yield;
  const f = S._emitters('x_fountain', [0, 2.2, 0]);
  if (spent()) yield;
  if (f.length)
    S._smoke(f, { per: 4, color: [0.9, 1, 1], rise: 7, spread: 2.4, size: 4, life: 2.4, wind: [1, 0.6], alpha: 0.3, grow: 1.6, range: 500, seed: 22 });
  if (spent()) yield;
  void Sparks;
}
