// HIGH ORBIT — Starfall Station. There is no ground, so everything here either is
// station, is tethered to station, or is drifting past it: Docking Bay Seven, the Ring,
// Hydroponics, the Sunfields, the Gravity Lattice, the Spindle, a moonlet being mined,
// and the Shipyards. White panels, gunmetal, gold foil, violet and teal light.
import { registerPalette } from '../Surface.js';
import { featuresOf, routeOf, FLAG } from '../../track/Track.js';
import { sectionPoint } from '../../track/Section.js';
import { spent, slots } from '../../core/Slice.js';
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Euler,
  Float32BufferAttribute,
  Frustum,
  InstancedMesh,
  InstancedBufferAttribute,
  Sphere,
  Color,
  Group,
  IcosahedronGeometry,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { SceneryBase, propKit, LIFE } from '../SceneryBase.js';
import { Geo } from '../Geo.js';
import { flameSpots, softFlames } from '../props/softflame.js';
import { makeRng, fbm3, ridged3, smoothstep } from '../../core/math.js';
import { mergeVertices, mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Sparks } from '../../render/Particles.js';
import { spindle, spindleWash, SPINDLE_STOREYS } from '../props/spindle.js';
import { plumes } from '../../render/Plume.js';
import { cometTail } from '../props/comet.js';
import { standField, standDome } from '../props/standfield.js';
import { shipLights, lightsPlace } from '../props/shiplights.js';
import { plasmaJets, plasmaPlace } from '../props/plasma.js';
import { decalGeo, decalMaterial } from '../props/decals.js';
import { decalMesh } from '../../render/DecalTex.js';

const ferrySec = (t) => {
  const sm = (x) => {
    x = Math.min(1, Math.max(0, x));
    return x * x * (3 - 2 * x);
  };
  const q = (x, k) => Math.pow(Math.sin(Math.min(1, Math.max(0, x)) * (Math.PI / 2)), k);
  // (and again: "chunkier .. less of a dart": 22 m long now, 8.6 m wide and 4.4 m deep, her nose blunter)
  const z = 11 - 22 * t,
    w = 2.4 + 1.6 * q(t / 0.26, 0.7) + 0.2 * sm((t - 0.45) / 0.3) - 0.25 * sm((t - 0.88) / 0.12),
    top = 0.7 + 1.7 * q(t / 0.22, 0.7) + 0.45 * sm((t - 0.5) / 0.07) - 0.4 * sm((t - 0.92) / 0.08),
    bot = -(1.0 + 1.0 * q(t / 0.2, 0.8) - 0.45 * sm((t - 0.75) / 0.25)),
    tw = Math.max(0.3, w - 1.0),
    bw = Math.max(0.3, w - 0.9),
    y1 = top - 0.7 * Math.min(1, top / 2.4),
    y3 = bot + 0.6 * Math.min(1, -bot / 2),
    mid = (top + bot) / 2 - 0.1;
  return {
    z,
    w,
    fw: w,
    top,
    bot,
    mid,
    y1,
    pts: [
      [tw, top],
      [w, y1],
      [w + 0.12, mid],
      [w, y3],
      [bw, bot],
      [-bw, bot],
      [-w, y3],
      [-w - 0.12, mid],
      [-w, y1],
      [-tw, top],
    ],
  };
};

// THE FREIGHTER'S MARKINGS, as decals (props/decals.js), each where a crew or another pilot would look for it: her number,
// large, on each side and on her deck; her line's name along each side aft and across her transom; and plates of two short
// lines beside the docking rings, the intakes, the transom's bays and on each engine. One mesh, 98 figures, 196 triangles.
let FERRY_DECALS = null;
function ferryDecals() {
  if (FERRY_DECALS) return FERRY_DECALS;
  const S = (z) => ferrySec((11 - z) / 22),
    L = [],
    side = (e, ns, h, z0, dy) =>
      L.push({
        ns,
        h,
        ax: [0, 0, -e],
        up: [0, 1, 0],
        at: (k) => {
          const z = z0 - e * k * h * 0.86,
            c = S(z);
          return [e * (c.w + 0.14), c.mid + dy, z];
        },
      }),
    deck = (ns, h, x0, z0, y) => L.push({ ns, h, ax: [1, 0, 0], up: [0, 0, -1], at: (k) => [x0 + k * h * 0.86, y ?? S(z0).top + 0.07, z0] }),
    stern = (ns, h, x0, y, pale) => L.push({ ns, h, ax: [-1, 0, 0], up: [0, 1, 0], pale, at: (k) => [x0 - k * h * 0.86, y, -11.03] });
  const tr = ferrySec(1);
  for (const e of [-1, 1]) {
    side(e, [4, 7, 1, 8], 0.8, 1.9 + e * 1.3, 0.62);
    side(e, [2, 9, 5, 3, 6, 1, 7], 0.36, -3.1 + e * 1.2, 1.05);
    side(e, [6, 0, 3], 0.14, -3.1 + e * 2.7, 0.66);
    side(e, [1, 8, 8, 2], 0.14, -3.1 + e * 2.7, 0.45);
    deck([4, 7], 1.1, e * 2.9 - 0.9, 5.2);
    deck([5, 2, 2], 0.13, e * 2.0 - 0.2, 3.6);
    deck([9, 0, 4, 4], 0.13, e * 2.0 - 0.2, 3.8);
    deck([3, 3, 7], 0.13, e * 1.75 - 0.2, -3.2);
    deck([0, 6, 1], 0.13, e * 1.75 - 0.2, -3.0);
    stern([8, 1, 5], 0.12, e * 1.9 + 0.3, tr.mid + 1.5, true);
    // on each engine block: its plate on top by the intake, its number on its outboard face aft
    deck([7, 4, 0], 0.13, e * 5.25 - 0.3, -2.9, -0.25 + 1.1 + 0.02);
    deck([5, 5, 1, 8], 0.13, e * 5.25 - 0.3, -2.7, -0.25 + 1.1 + 0.02);
    L.push({ ns: [9, 1, 6], h: 0.22, ax: [0, 0, -e], up: [0, 1, 0], at: (k) => [e * (5.25 + 1.1 + 0.01), 0.2, -7.75 - e * (k * 0.19 - 0.25)] });
  }
  stern([2, 9, 5, 3, 6], 0.22, 0.5, tr.top - 0.5, true);
  FERRY_DECALS = decalGeo(L);
  return FERRY_DECALS;
}

// (the Zero-G Tube's hoops' light on its road: `pipeHoopLight`, 16 December. The tube is glass in sunlight, so the pools are
//  seen most where the sun does not reach the road)
const STAR_HOOP_LIGHT = { k: 0.12, fall: 1.6, reach: 4.6 };
const SL = slots(31); // (one count for each loop below that asks whether its time is up: core/Slice.js)

const P = {
  hull: 0xe8ecf4,
  panel: 0xa9afc4,
  grey: 0x6d7390,
  dark: 0x23243a,
  black: 0x12121e,
  foil: 0xd9a520,
  solar: 0x16226e,
  solar2: 0x2a3fa8,
  teal: 0x1fd0b8,
  violet: 0x7a3cff,
  red: 0xe03050,
  garden: 0x3fae5a,
  garden2: 0x8fd86a,
  rock: 0x5a5470,
  rock2: 0x8a84a0,
  orange: 0xff7a2a,
};
// (What each colour is made of, and the two its name gets wrong: `black` is steel, and `foil` is the gold thermal blanket,
//  which is cloth (multi-layer insulation is sheets of film stitched into quilts), not plate. A part that is gold metal says so.)
registerPalette(P, { black: 'metal', foil: 'cloth' });
const G = {
  teal: [0.3, 3.0, 2.3],
  violet: [1.7, 0.7, 3.6],
  white: [2.4, 2.5, 3.0],
  gold: [3.4, 2.3, 0.4],
  red: [3.2, 0.3, 0.4],
  warm: [3.0, 2.0, 1.0],
  plasma: [3.8, 1.3, 0.3],
  green: [0.6, 3.0, 0.9],
};
const CARGO = [0xe03050, 0x1fd0b8, 0xd9a520, 0x7a3cff, 0xe8ecf4, 0x2a6fe0];
const FILLERS = new Set(['asteroid', 'beacon', 'astronaut', 'debris', 'tank', 'girder', 'sat', 'holo', 'dome', 'solar', 'module', 'dish']);
const UP = new Vector3(0, 1, 0);
// MOVERS DRAWN AS BATCHES (r15). Each kind of thing that flies or slides here (the hoops in the jump gaps, the haulers, the
// astronauts, the convoy, the turning dishes and satellites) was a mesh and a glow EACH, drawn near from anywhere: on the
// owner's card a frame is bound by the draws the script issues. Now each kind is one batch of its near shape, one of its far
// shape and one of its glow; each copy goes into one of them every frame (where its group is: the mover still moves its own
// group, which holds no drawn mesh any more), and a copy behind the camera is put in none. `far` is the distance at which a
// copy takes its far shape (null: never; a kind without a far version is always near); the glow is the near one at any
// distance (as `_lodMover` left it). Kinds not listed are drawn as before.
// EVERY KIND IN ONE DRAW (f3). The astronauts and spacers are drawn as one shape holding every kind's suit (`suitShape` in the
// props), each vertex marked with its kind (`aFig`); each copy carries its kind in the blue of its tint (1 + kind: a copy with no
// tint is the human) and folds every vertex that is not its kind's to a point, as the skaters do (SceneryBase `_gliders`). The tint
// is taken back out of its colour. `sfsuit` for those that hold still or are moved by their own hand, `sfsuitspin` for those
// that tumble (the engine's `spin`, then the fold).
const SUIT_FOLD = {
  fn: 'attribute float aFig;',
  v: `{ float sfK = 0.0;
    #ifdef USE_INSTANCING_COLOR
      sfK = floor(instanceColor.b - 0.5);
      vColor.b /= max(instanceColor.b, 1.0);
    #endif
    if (abs(aFig - sfK) > 0.5) transformed = vec3(0.0); }`,
};
LIFE.sfsuit = SUIT_FOLD;
LIFE.sfsuitspin = { fn: SUIT_FOLD.fn, v: LIFE.spin.v + '\n' + SUIT_FOLD.v };
const BATCHED = { x_hoop: null, x_hoop2: null, x_hauler: null, astronaut: 120, freighter: 1400, sat: 'auto', dish: 'auto' };
/** A geometry object of its own over the same vertex data (as SceneryBase's views: one vertex array state a batch). */
function geoView(g) {
  const v = new BufferGeometry();
  v.index = g.index;
  v.attributes = g.attributes;
  v.groups = g.groups;
  v.drawRange = g.drawRange;
  v.userData = g.userData;
  return v;
}
const FR = new Frustum(),
  FM = new Matrix4(),
  FS = new Sphere();
// WHAT A THING ADRIFT MUST HAVE CLEAR IN FRONT OF IT (its own frame, scale 1: origin, direction, length): the relay's dish looks
// along its boresight; a module waiting to be berthed is approached along the axis of each docking port; the satellite's dish
// looks out of its face. See StarfallScenery._cloud.
const DISH_SEES = [[[0, 17, 1.4], [0, 0.66, 0.75], 260]],
  MODULE_WAYS = [
    [[0, 0, 28], [0, 0, 1], 90],
    [[0, 0, -28], [0, 0, -1], 90],
  ],
  SAT_SEES = [[[0, 0, 0], [0, 0, 1], 220]];
// THE ROOM EACH FREE THING TAKES, at scale 1 in its own frame: balls [x, y, z, r] that cover it (measured from the built shapes:
// node over the kit, bounding box and furthest point). Whatever tumbles (`spin`) turns about its origin, so it is one ball as far
// out as its furthest point. See StarfallScenery._fits.
const ROOM = {
  dome: [[0, 5, 0, 23.5]], // (it bobs half a metre: inside the two metres of daylight every claim keeps)
  module: [
    [-2.5, 3.6, -19.5, 13.5],
    [-2.5, 3.6, 0, 13.5],
    [-2.5, 3.6, 19.5, 13.5],
  ],
  tank: [[0, 0.7, 4.3, 11.5]],
  tankd: [[0, 0.7, 4.3, 11.5]],
  sat: [
    [-16, 1.7, 0, 8.5],
    [0, 1.7, 0, 8.5],
    [16, 1.7, 0, 8.5],
  ],
  dish: [[0, 11.5, 4, 21]],
  holo: [
    [-6, 0, 0, 10],
    [6, 0, 0, 10],
  ],
  // the construction arm: its body, both booms and the head, and the spar it is clamped to, end to end
  crane: [
    [0, 0, 0, 7.5],
    [0, 9.7, 10.7, 6],
    [0, 8.5, 29.7, 6],
    [0, -2, 44, 5],
    [0, -6.4, -13, 4],
    [0, -6.4, -6, 4],
    [0, -6.4, 14, 4],
    [0, -6.4, 22, 4],
    [0, -6.4, 30, 4],
    [0, -6.4, 38, 4],
    [0, -6.4, 47, 4],
  ],
  // a cube of truss thirty metres on a side: a ball in its middle and one in each corner
  girder: [[0, 0, 0, 15]].concat([-10, 10].flatMap((a) => [-10, 10].flatMap((b) => [-10, 10].map((c) => [a, b, c, 9])))),
  asteroid: [[0, 0, 0, 12.5]], // (r17: the longer rock with its second lump)
  debris: [[0, 0, 0, 4.7]],
  astronaut: [[0, 0, 0, 3.7]],
  saucer: [[0, -2.3, 0, 21]],
};

// (r17, W2: each drifting rock its own shade of the field's rock, from where it is (no random number drawn: everything placed after
//  the rocks stays where it was): dark basalt, a brown, a cool grey, the paler dusty one; none brighter than its own colours)
const ROCK_TINTS = [0xc8c4c8, 0xa89c8c, 0x7c7884, 0x948a80, 0xb4aea8, 0x8a8278, 0x6a6670];
export function rockTint(x, y, z) {
  const h = Math.sin(x * 12.9898 + y * 4.1414 + z * 78.233) * 43758.5453;
  return ROCK_TINTS[Math.floor((h - Math.floor(h)) * ROCK_TINTS.length) % ROCK_TINTS.length];
}
/**
 * A ROCK OF SPACE: an asteroid, a moonlet. Not a faceted blob (the owner, 11 December: "basic polygonal shapes are not acceptable,
 * things need smaller details"), but a body shaped by what happens to rock out here: lumpy at the largest scale, its surface
 * broken by ridges, and CRATERED, each crater a bowl with a raised rim, the big ones first and older, the small ones over them.
 * The surface is smooth-shaded (a welded sphere, not twenty flat faces) and its colours say what the light alone cannot: dust
 * pale on the rises, the floors of the craters dark, the fresh rims bright, a darker vein through it. `r` its radius; `detail`
 * how finely it is divided (the far version of the same rock: the same numbers, a coarser division). Returns the geometry with
 * a colour per vertex, at the rock's own size, for Geo.add with colour [1, 1, 1].
 */
// (r17, the review's W2 "grey-white potato lumps all alike": `cuts` are fracture planes [nx, ny, nz, d] (d from the centre at radius
//  1): where the rock reaches past one it is broken off flat there, a fresh face with a hard edge, a shade darker than the dusty
//  rises; `lobe` [x, y, z, r, k] swells a second body into the first (a rubble pile's two lumps, a waist between them).)
export function craterRock(
  r,
  { seed = 0, detail = 3, rough = 0.32, craters = 9, sx = 1, sy = 1, sz = 1, col = 0x5a5470, col2 = 0x8a84a0, big = 1, cuts = null, lobe = null } = {},
) {
  let g = new IcosahedronGeometry(1, detail);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g, 1e-5);
  const rng = makeRng(seed * 7919 + 13),
    C = [];
  for (let i = 0; i < craters; i++) {
    const u = rng() * 2 - 1,
      a = rng() * Math.PI * 2,
      q = Math.sqrt(1 - u * u),
      ar = (i < 2 ? rng.range(0.45, 0.7) : i < 5 ? rng.range(0.28, 0.42) : rng.range(0.16, 0.28)) * big;
    C.push([q * Math.cos(a), u, q * Math.sin(a), ar, ar * rng.range(0.3, 0.44)]);
  }
  const A = new Color(col),
    B = new Color(col2),
    pos = g.attributes.position,
    cols = new Float32Array(pos.count * 3),
    cutOf = new Int8Array(pos.count).fill(-1),
    o = seed * 3.7;
  for (let k = 0; k < pos.count; k++) {
    const x = pos.getX(k),
      y = pos.getY(k),
      z = pos.getZ(k),
      l = Math.hypot(x, y, z) || 1,
      vx = x / l,
      vy = y / l,
      vz = z / l;
    let h = 1 + (fbm3(vx * 1.3 + o, vy * 1.3 - o, vz * 1.3 + o * 0.5, 3) - 0.5) * 2 * rough + (ridged3(vx * 3.1 + o, vy * 3.1, vz * 3.1 - o, 3) - 0.5) * 0.07,
      floor = 0,
      rim = 0;
    for (const [cx, cy, cz, ar, dp] of C) {
      const t = Math.acos(Math.max(-1, Math.min(1, vx * cx + vy * cy + vz * cz))) / ar;
      if (t < 1) {
        h -= dp * (1 - t * t);
        floor = Math.max(floor, 1 - t);
      }
      const e = Math.exp(-(((t - 1) / 0.24) ** 2));
      h += dp * 0.38 * e;
      rim = Math.max(rim, e);
    }
    if (lobe) {
      const [lx, ly, lz, lr, lk] = lobe,
        dl = vx * lx + vy * ly + vz * lz;
      h *= 1 + lk * Math.exp(-(((1 - dl) / lr) ** 2)) - lk * 0.35 * Math.exp(-((dl / 0.32) ** 2)); // (the second body, and the waist between)
    }
    let cut = 0;
    if (cuts)
      cuts.forEach(([nx, ny, nz, cd], ci) => {
        const dd = vx * nx + vy * ny + vz * nz;
        if (dd > 0.05 && h > cd / dd) {
          h = cd / dd + (fbm3(vx * 7 + o, vy * 7, vz * 7 - o, 2) - 0.5) * 0.03; // (the broken face: flat, with a little grain)
          cut = 1;
          cutOf[k] = ci;
        }
      });
    pos.setXYZ(k, vx * h * r * sx, vy * h * r * sy, vz * h * r * sz);
    // the colour: the two rocks mixed by a slow noise, a vein, pale dust on the rises, dark floors, bright rims
    const n = fbm3(vx * 2.6 - o, vy * 2.6 + o, vz * 2.6, 3),
      vein = Math.max(0, 1 - Math.abs(fbm3(vx * 1.7 + 9 + o, vy * 1.7, vz * 1.7 - 4, 2) - 0.5) * 9),
      m = Math.min(1, Math.max(0, (n - 0.35) * 2.2)),
      lit = (1 + (h - 1) * 1.6) * (1 - floor * 0.62) * (1 + rim * 0.45) * (1 - vein * 0.3) * (cut ? 0.6 : 1); // (r11: the floors darker and the rims brighter: from the road the craters did not show; r17: a broken face darker, unweathered)
    cols[k * 3] = (A.r + (B.r - A.r) * m) * lit;
    cols[k * 3 + 1] = (A.g + (B.g - A.g) * m) * lit;
    cols[k * 3 + 2] = (A.b + (B.b - A.b) * m) * lit;
  }
  g.setAttribute('color', new BufferAttribute(cols, 3));
  g.computeVertexNormals();
  // (r17: a broken face is FLAT, its edge a hard crease: its vertices take the plane's own normal (through the rock's stretch), so
  //  it does not shade as one more smooth swell of the potato)
  if (cuts) {
    const nrm = g.attributes.normal;
    for (let k = 0; k < pos.count; k++) {
      const ci = cutOf[k];
      if (ci < 0) continue;
      const [nx, ny, nz] = cuts[ci],
        ax = nx / sx,
        ay = ny / sy,
        az = nz / sz,
        l = Math.hypot(ax, ay, az);
      // (most of the plane's normal and a little of the rock's own: flat, but not a mirror that lights up white all at once)
      const fx = (ax / l) * 0.7 + nrm.getX(k) * 0.3,
        fy = (ay / l) * 0.7 + nrm.getY(k) * 0.3,
        fz = (az / l) * 0.7 + nrm.getZ(k) * 0.3,
        fl = Math.hypot(fx, fy, fz) || 1;
      nrm.setXYZ(k, fx / fl, fy / fl, fz / fl);
    }
  }
  return g;
}

function starProps() {
  const [K, def] = propKit();
  const zcyl = (r1, r2, h, col, seg = 10, col2 = null) => {
    const g = new Geo().cyl(r1, r2, h, 0, -h / 2, 0, col, seg, 0, 0, col2).build();
    g.rotateX(Math.PI / 2);
    return g;
  };
  // A ROUND BAR from point a to point b (radius r at a, rb at b), and a SQUARE ONE (w across, d deep): they end exactly at
  // a and b, so a strut drawn from one part to another touches both.
  const along = (geo, a, b) => {
    const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      L = d.length();
    geo.translate(0, L / 2, 0);
    geo.applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.normalize()));
    geo.translate(a[0], a[1], a[2]);
    return geo;
  };
  const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const tube = (s, col, a, b, r, n = 6, rb = r, open = false) => s.add(along(new CylinderGeometry(rb, r, len(a, b), n, 1, open), a, b), col, 0, 0, 0);
  const bar = (s, col, a, b, w, d = w) => s.add(along(new BoxGeometry(w, len(a, b), d), a, b), col, 0, 0, 0);
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  // (r17) A FLAT PLATE of thickness th whose middle face is the polygon `pts` (3 or more points in one plane, in order): a gusset,
  // a bracket. Every face wound outward.
  const plate = (pts, th) => {
    const [a0, a1, a2] = pts,
      u = [a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2]],
      v = [a2[0] - a0[0], a2[1] - a0[1], a2[2] - a0[2]],
      nn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
      nl = Math.hypot(...nn),
      h = th / 2,
      o = [(nn[0] / nl) * h, (nn[1] / nl) * h, (nn[2] / nl) * h],
      T0 = pts.map((p) => [p[0] + o[0], p[1] + o[1], p[2] + o[2]]),
      B0 = pts.map((p) => [p[0] - o[0], p[1] - o[1], p[2] - o[2]]),
      c = [0, 0, 0],
      out = [];
    for (const p of pts) for (let k = 0; k < 3; k++) c[k] += p[k] / pts.length;
    const face = (a, b, d) => {
      const x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        y = [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
        f = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]],
        m = [(a[0] + b[0] + d[0]) / 3 - c[0], (a[1] + b[1] + d[1]) / 3 - c[1], (a[2] + b[2] + d[2]) / 3 - c[2]];
      out.push(...a, ...(f[0] * m[0] + f[1] * m[1] + f[2] * m[2] < 0 ? [...d, ...b] : [...b, ...d]));
    };
    for (let k = 1; k < pts.length - 1; k++) {
      face(T0[0], T0[k], T0[k + 1]);
      face(B0[0], B0[k], B0[k + 1]);
    }
    for (let k = 0; k < pts.length; k++) {
      const q = (k + 1) % pts.length;
      face(T0[k], T0[q], B0[q]);
      face(T0[k], B0[q], B0[k]);
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(out, 3));
    geo.computeVertexNormals();
    return geo;
  };
  // THIS FLEET'S FIGURES (the same as on the Dreadnought's decks: scenery/Dreadnought.js): a spine crossed by slanted bars, and
  // dots; no Earth letter, digit or arrow (a spine with two strokes at its head read as an arrow on the deck: 12 December). GLYPH[n] is a list of strokes [x0, y0, x1, y1] in a cell 0.6 wide and 1 high.
  // glyph(G, n, x, y, z, h, col): the figure n painted h high on a wall that faces +z, its foot at y, a few centimetres proud.
  const GLYPH = [
    [
      [0.3, 0, 0.3, 1],
      [0.52, 0.5, 0.52, 0.5],
    ],
    [
      [0.3, 0, 0.3, 1],
      [0.05, 0.65, 0.55, 0.85],
    ],
    [
      [0.3, 0, 0.3, 1],
      [0.05, 0.65, 0.55, 0.85],
      [0.05, 0.35, 0.55, 0.55],
    ],
    [
      [0.3, 0, 0.3, 1],
      [0.05, 0.85, 0.55, 0.65],
    ],
    [
      [0.3, 0, 0.3, 1],
      [0.05, 0.85, 0.55, 0.65],
      [0.05, 0.55, 0.55, 0.35],
    ],
    [
      [0.3, 0, 0.3, 1],
      [0.05, 0.65, 0.55, 0.85],
      [0.05, 0.55, 0.55, 0.35],
    ],
    [
      [0.3, 0, 0.3, 1],
      [0.05, 0.5, 0.55, 0.7],
      [0.08, 0.18, 0.08, 0.18],
    ],
    [
      [0.3, 0, 0.3, 1],
      [0.05, 0.65, 0.55, 0.85],
      [0.05, 0.35, 0.55, 0.55],
      [0.05, 0.05, 0.55, 0.25],
    ],
    [
      [0.3, 0, 0.3, 1],
      [0.05, 0.85, 0.55, 0.65],
      [0.52, 0.3, 0.52, 0.3],
    ],
    [
      [0.3, 0, 0.3, 1],
      [0.05, 0.35, 0.55, 0.55],
      [0.05, 0.25, 0.55, 0.05],
    ],
  ];
  const glyph = (G, n, x, y, z, h, col) => {
    for (const [x0, y0, x1, y1] of GLYPH[n % 10]) {
      const dx = (x1 - x0) * h,
        dy = (y1 - y0) * h,
        L = Math.hypot(dx, dy) + h * 0.11;
      G.add(new BoxGeometry(L, h * 0.11, 0.06), col, x + ((x0 + x1) / 2 - 0.3) * h, y + ((y0 + y1) / 2) * h, z, 0, 0, Math.atan2(dy, dx));
    }
  };
  // A FLAT PLATE (a wing, a fin, a vane) of any convex outline in the XZ plane, [x, z] or [x, z, thickness] per corner, with
  // real thickness and every face turned outward
  const slab = (pts, t = 0.3) => {
    const T = pts.map((q) => [q[0], (q[2] ?? t) / 2, q[1]]),
      B = pts.map((q) => [q[0], -(q[2] ?? t) / 2, q[1]]),
      n = pts.length,
      c = [0, 0, 0],
      out = [];
    for (const v of T) for (let k = 0; k < 3; k++) c[k] += v[k] / n;
    c[1] = 0;
    const face = (a, b, d) => {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
        nx = u[1] * v[2] - u[2] * v[1],
        ny = u[2] * v[0] - u[0] * v[2],
        nz = u[0] * v[1] - u[1] * v[0],
        m = [(a[0] + b[0] + d[0]) / 3 - c[0], (a[1] + b[1] + d[1]) / 3 - c[1], (a[2] + b[2] + d[2]) / 3 - c[2]];
      out.push(...a, ...(nx * m[0] + ny * m[1] + nz * m[2] < 0 ? [...d, ...b] : [...b, ...d]));
    };
    for (let i = 1; i < n - 1; i++) {
      face(T[0], T[i], T[i + 1]);
      face(B[0], B[i], B[i + 1]);
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      face(T[i], T[j], B[j]);
      face(T[i], B[j], B[i]);
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(out, 3));
    geo.computeVertexNormals();
    return geo;
  };
  // ── THE PARTS EVERY PIECE OF HARDWARE UP HERE IS MADE OF ──
  // (The owner, 11 December: "basic polygonal shapes are not acceptable, things need smaller details .. mechanical stuff need
  //  to LOOK functional, and have layers and depth". These are the layers: a can is plated in rings with frames standing
  //  proud between them and handrails on standoffs; an engine is an open bell with its hot throat inside; a truss is round
  //  chords between cast nodes, braced; a window has a frame; a light has a housing.)
  // a FRAME round a can that runs along Z: a ring standing proud of the skin (closed: what shows of it is its own face)
  const hoopZ = (s, col, r, z, w, seg = 12) => s.add(new CylinderGeometry(r, r, w, seg), col, 0, 0, z, Math.PI / 2, 0, 0);
  // a HANDRAIL along a can (gold, as they are), on standoffs into the skin every `step` metres
  const rail = (s, a, b, step = 2.4, st = 0.32) => {
    const L = len(a, b),
      n = Math.max(1, Math.round(L / step));
    tube(s, P.foil, a, b, 0.07, 4);
    // (the standoffs go in along the line from the rail towards the can's axis)
    for (let i = 0; i <= n; i++) {
      const p = mix(a, b, i / n),
        r = Math.hypot(p[0], p[1]) || 1;
      tube(s, P.grey, p, [p[0] * (1 - st / r), p[1] * (1 - st / r), p[2]], 0.05, 4);
    }
  };
  // an ENGINE BELL opening towards -Z from its throat at `at`: an open turned skin, its lip rolled, its inside lined with the
  // heat (glow, the back of the skin turned to face in), a gimbal collar at the throat and the feed lines into it
  // (`far`: the skin in three lengths instead of five, no lip, no liner: the near one's glow is drawn inside it all the same)
  const bell = (s, g, at, r, L, hot = G.teal, col = P.dark, seg = 10, far = false) => {
    const prof = [],
      nb = far ? 3 : 5;
    for (let i = 0; i <= nb; i++) {
      const t = 1 - i / nb;
      prof.push([r * (0.36 + 0.64 * Math.pow(t, 0.62)), -t * L]);
    }
    const out = new LatheGeometry(
      prof.map(([q, z]) => new Vector2(q, z)),
      seg,
    );
    out.rotateX(Math.PI / 2);
    s.add(out, col, at[0], at[1], at[2]);
    if (far) {
      s.add(new CylinderGeometry(r * 0.46, r * 0.5, r * 0.5, seg, 1, true), P.grey, at[0], at[1], at[2] + r * 0.25, Math.PI / 2, 0, 0);
      return;
    }
    // (r13, GPU2 STARFALL-H13: seen from astern the liner, one even glow, and the throat read as "a flat evenly glowing disc,
    //  no bell depth". The liner now glows in bands, faint at the mouth and hotter down towards the throat, so the eye reads
    //  the depth of the bell as it does a real one, and the throat is the hottest thing in it)
    const rp = prof.slice().reverse();
    for (let i = 0; i + 1 < rp.length; i++) {
      const lin = new LatheGeometry([new Vector2(rp[i][0] * 0.94, rp[i][1]), new Vector2(rp[i + 1][0] * 0.94, rp[i + 1][1])], seg);
      lin.rotateX(Math.PI / 2);
      const t = 1 - (i + 0.5) / (rp.length - 1), // (1 at the throat's end of the bell, 0 at the mouth)
        k = 0.05 + 0.55 * t * t;
      g.add(lin, [hot[0] * k, hot[1] * k, hot[2] * k], at[0], at[1], at[2]);
    }
    g.add(new CircleGeometry(r * 0.36, seg), hot, at[0], at[1], at[2] - 0.05, 0, Math.PI, 0);
    s.add(new TorusGeometry(r, Math.max(0.05, r * 0.05), 4, seg), P.grey, at[0], at[1], at[2] - L);
    s.add(new CylinderGeometry(r * 0.46, r * 0.5, r * 0.5, seg), P.grey, at[0], at[1], at[2] + r * 0.25, Math.PI / 2, 0, 0);
  };
  // a QUAD of attitude jets on a block: four small nozzles, square to each other and to the block's face
  const rcs = (s, x, y, z, k = 1, face = [0, 1, 0]) => {
    s.add(new BoxGeometry(0.9 * k, 0.7 * k, 0.9 * k), P.grey, x, y, z);
    const dirs = [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 0, 1],
      [0, 0, -1],
    ];
    for (const d of dirs) {
      const p = [x + d[0] * 0.45 * k, y, z + d[2] * 0.45 * k];
      tube(s, P.dark, p, [p[0] + d[0] * 0.35 * k, p[1], p[2] + d[2] * 0.35 * k], 0.09 * k, 5, 0.17 * k, true);
    }
    tube(s, P.dark, [x, y + 0.35 * k * face[1], z], [x, y + 0.7 * k * face[1], z], 0.09 * k, 5, 0.17 * k, true);
  };
  // a LAMP in its housing: a small dark box on the skin and the light in its face
  const lamp = (s, g, x, y, z, col, sz = 0.4) => {
    s.box(sz * 1.3, sz * 0.5, sz * 1.3, x, y - sz * 0.25, z, P.dark);
    g.box(sz * 0.8, sz * 0.3, sz * 0.8, x, y + sz * 0.2, z, col);
  };
  // a WINDOW in a can of radius r, at angle a round it and z along it: the frame stands off the skin, the pane lit inside it
  const port = (s, g, r, a, z, w, h, col) => {
    const c = Math.cos(a),
      n = Math.sin(a);
    s.add(new BoxGeometry(w + 0.36, 0.3, h + 0.36), P.dark, c * (r + 0.05), n * (r + 0.05), z, 0, 0, a - Math.PI / 2);
    g.add(new BoxGeometry(w, 0.12, h), col, c * (r + 0.17), n * (r + 0.17), z, 0, 0, a - Math.PI / 2);
  };
  // a DOCKING PORT facing along +Z (or -Z, dir -1) at z: the collar, the ring with its guide petals, the hatch and its target
  // (`far`: the far version of whatever carries it: the collar, the dark hatch and the four petals, that make its outline)
  const dock = (s, g, z, r, dir = 1, far = false) => {
    s.add(zcyl(r, r * 1.08, 1.4, P.grey, 12), [1, 1, 1], 0, 0, z + dir * 0.7);
    if (far) s.add(new CircleGeometry(r * 0.78, 10), P.dark, 0, 0, z + dir * 1.46, 0, dir > 0 ? 0 : Math.PI, 0);
    else {
      s.add(new TorusGeometry(r * 0.94, 0.22, 4, 12), P.panel, 0, 0, z + dir * 1.45);
      s.add(zcyl(r * 0.78, r * 0.78, 0.3, P.dark, 10), [1, 1, 1], 0, 0, z + dir * 1.3);
    }
    for (let i = 0; i < 4; i++) {
      const a = i * 1.5708 + 0.785,
        p = slab(
          [
            [-0.55, 0],
            [0.55, 0],
            [0.15, 1.5],
            [-0.15, 1.5],
          ],
          0.16,
        );
      // (a petal stands on the ring, its tip out along the port's axis and leaning in towards it, as a docking ring's guides do)
      if (dir < 0) p.rotateX(Math.PI);
      p.rotateX(dir * 0.35);
      s.add(p, P.panel, Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92, z + dir * 1.5, 0, 0, a - Math.PI / 2);
    }
    if (far) return;
    // (the target is painted on the hatch: paint, whatever the part round it is made of)
    const was = s.cur;
    s.surf('paint');
    s.box(0.18, r * 0.9, 0.12, 0, -r * 0.45, z + dir * 1.5, P.foil);
    s.box(r * 0.9, 0.18, 0.12, 0, -0.09, z + dir * 1.5, P.foil);
    s.cur = was;
    g.box(0.3, 0.3, 0.12, r * 0.6, r * 0.6, z + dir * 1.55, G.white);
  };
  // ── FAR VERSIONS (the owner, 12 December: "they need to keep similar shapes so the swapping of models is not super obvious ..
  //  we gotta try to do better. If we need to fake rings as distance using clever tricks with textures"). Each prop below that
  //  is drawn far is ONE builder with a `far` flag: the far pass runs the same numbers and leaves out only what is too small or
  //  thin to be seen where it is swapped (fittings, rails, rivets, inner faces); every frame, band, tier and blanket the near one
  //  shows stays at the same place, as colour where it was relief. A far pass gets a glow layer that is thrown away (the near
  //  one's glow is drawn with it: Scatter.js).)
  const NOGLOW = () => {
    const q = new Geo();
    q.glow = true;
    return q;
  };
  // BANDS OF A CAN along Z: one open drum of `seg` sides per band [z0, z1, colour], end to end, so a far can carries the near
  // one's frames and blankets as colour at the same places for no more triangles than one drum a band
  const zbands = (s, r, bands, seg, y = 0) => {
    for (const [z0, z1, col] of bands) {
      const c = new CylinderGeometry(r, r, z1 - z0, seg, 1, true);
      c.rotateX(Math.PI / 2);
      s.add(c, col, 0, y, (z0 + z1) / 2);
    }
  };
  // the same along Y, at (x, z), for a drum standing up
  const ybands = (s, r, x, z, bands, seg) => {
    for (const [y0, y1, col] of bands) s.add(new CylinderGeometry(r, r, y1 - y0, seg, 1, true), col, x, (y0 + y1) / 2, z);
  };
  // the cuts of a can of length L (centred at 0) into bands: `marks` are [z, width, colour] laid over a ground of `col`
  const cutBands = (z0, z1, col, marks) => {
    const m = marks
        .map(([z, w, c]) => [Math.max(z0, z - w / 2), Math.min(z1, z + w / 2), c])
        .filter((q) => q[1] > q[0])
        .sort((a, b) => a[0] - b[0]),
      out = [];
    let at = z0;
    for (const [a, b, c] of m) {
      if (a > at + 1e-3) out.push([at, a, col]);
      out.push([Math.max(a, at), b, c]);
      at = b;
    }
    if (at < z1 - 1e-3) out.push([at, z1, col]);
    return out;
  };
  // ── station pieces ──
  // A HABITAT MODULE waiting to be berthed, axis along Z. Its can is plated in four rings between frames that stand
  // proud of it, with the seams of the plating running along; two of its bays wrapped in blanket, quilted; the other two
  // with a row of framed windows down each side; handrails along its top on standoffs; the cones at each end with a
  // docking port (collar, guide petals, the hatch with its target); a radiator out on its arm, ribbed; the mast with
  // its antenna dish and its lamp; a quad of attitude jets on each quarter of each end; running lights red to port and
  // green to starboard.
  // (FAR: the can in twelve sides with its five frames and its gold bay as bands of colour at the same places, the cones, both
  //  ports with their petals, the eight jet blocks, the radiator and its edges, the mast and its dish.)
  const MOD_FRAMES = [-22, -11, 0, 11, 22];
  const moduleB = (s, g, far) => {
    s.surf('metal');
    if (far) {
      // (the gold bay is cloth; the rest is plate)
      const bands = cutBands(-22, 22, P.hull, MOD_FRAMES.map((z) => [z, Math.abs(z) === 22 ? 1.2 : 0.7, P.panel]).concat([[-5.5, 10.4, P.foil]]));
      for (const q of bands) {
        s.surf(q[2] === P.foil ? 'cloth' : 'metal');
        zbands(s, 8.08, [q], 12);
      }
      s.surf('metal');
    } else {
      s.add(zcyl(8, 8, 44, P.hull, 16), [1, 1, 1]);
      s.surf('cloth');
      s.add(zcyl(8.14, 8.14, 10.4, P.foil, 16), [1, 1, 1], 0, 0, -5.5);
      s.add(zcyl(8.14, 8.14, 10.4, P.hull, 16), [1, 1, 1], 0, 0, 16.5);
      s.surf('metal');
      for (const z of MOD_FRAMES) hoopZ(s, P.panel, 8.3, z, Math.abs(z) === 22 ? 1.2 : 0.7, 16);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.283 + 0.2;
        for (const z of [-16.5, 5.5]) s.add(new BoxGeometry(0.2, 0.4, 10.4), P.panel, Math.cos(a) * 7.92, Math.sin(a) * 7.92, z, 0, 0, a - Math.PI / 2);
      }
      // the windows, two bays a side
      for (const a of [0.42, Math.PI - 0.42])
        for (const z of [-19, -16.5, -14, 3, 5.5, 8]) port(s, g, 7.9, a, z, 1.1, 1.5, (z * 7 + a * 3) % 3 > 1 ? G.teal : G.warm);
      // the handrails along the top
      for (const x of [-1.4, 1.4]) rail(s, [x, 8.42, -20.5], [x, 8.42, 20.5], 2.6, 0.6);
    }
    // the cones and their ports
    s.add(zcyl(4.6, 8, 6, P.panel, far ? 12 : 16), [1, 1, 1], 0, 0, 25);
    s.add(zcyl(8, 4.6, 6, P.panel, far ? 12 : 16), [1, 1, 1], 0, 0, -25);
    dock(s, g, 28, 4.2, 1, far);
    dock(s, g, -28, 4.2, -1, far);
    // the jets: a quad on each quarter of each end, on the cone (far: the block they stand on)
    for (const z of [23.6, -23.6])
      for (let i = 0; i < 4; i++) {
        const a = i * 1.5708 + 0.785,
          q = new Geo();
        if (far) q.add(new BoxGeometry(0.9 * 1.3, 0.7 * 1.3, 0.9 * 1.3), P.grey);
        else rcs(q, 0, 0, 0, 1.3);
        s.add(q.build(), [1, 1, 1], Math.cos(a) * 7.4, Math.sin(a) * 7.4, z, 0, 0, a - Math.PI / 2);
      }
    // the radiator on its arm, off the port side
    if (far) bar(s, P.grey, [-7.8, 0, 6], [-12.2, 0, 6], 0.8);
    else tube(s, P.grey, [-7.8, 0, 6], [-12.2, 0, 6], 0.4, 6);
    s.box(1.6, 1.6, 1.6, -12.5, -0.8, 6, P.dark);
    s.surf('paint');
    s.box(0.3, 9, 15, -13.2, -4.5, 6, P.hull);
    s.surf('metal');
    if (!far) for (let z = -0.5; z <= 12.5; z += 2.6) s.box(0.5, 9.2, 0.22, -13.2, -4.6, z, P.panel);
    s.box(0.5, 0.3, 15.2, -13.2, 4.5, 6, P.panel);
    s.box(0.5, 0.3, 15.2, -13.2, -4.8, 6, P.panel);
    // the mast, its dish, its lamp
    if (far) {
      bar(s, P.grey, [0, 7.9, -7], [0, 15.5, -7], 0.5);
      s.add(new ConeGeometry(1.6, 0.56, 6), P.hull, 0, 13.5, -7.38, -Math.PI / 2, 0, 0); // (the dish, its back to -z as the near one)
    } else {
      tube(s, P.grey, [0, 7.9, -7], [0, 15.5, -7], 0.32, 6, 0.2);
      s.add(new Geo().dome(1.6, 0, 0, 0, P.hull, 0.35, 10).build(), [1, 1, 1], 0, 13.5, -7.1, -Math.PI / 2, 0, 0);
      s.box(0.6, 0.6, 0.6, 0, 7.9, -7, P.dark);
      g.ball(0.35, 0, 15.8, -7, G.red, 1, 1, 1, 5);
      // the running lights
      for (const k of [-1, 1]) {
        s.box(0.4, 0.8, 0.8, k * 8.25, -0.4, 21, P.dark);
        g.box(0.12, 0.5, 0.5, k * 8.5, 0, 21, k > 0 ? G.green : G.red);
      }
    }
    s.surf(null);
  };
  // THE SPINDLE, one structure (world/props/spindle.js; r12 STA-4: it was nine `module`s stood on end, each driven 25-50 m into the next)
  def('spindle', (s, g) => spindle(s, g), { lod: false });
  def('spindlefar', (s) => spindle(s, NOGLOW(), true), { lod: false }); // (r14: drawn in its place beyond 1400 m: `_spindle`, `tick`)
  def('module', (s, g) => moduleB(s, g, false), { far: (s) => moduleB(s, NOGLOW(), true) }); // (no shadow: it floats in open space and its shadow falls on nothing: the frame check of 12 December found the shadow passes drew it for nobody)
  // a FIELD OF CELLS laid on a backing: nx by nz quads facing +Y in the XZ plane, the backing showing between them (as the grid
  // of a real array), centred on the origin; `pick` says which of two colours each cell is
  const cells = (nx, nz, w, d, gap, pick) => {
    const out = [[], []],
      cw = w / nx,
      cd = d / nz;
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const x0 = -w / 2 + i * cw + gap / 2,
          x1 = x0 + cw - gap,
          z0 = -d / 2 + j * cd + gap / 2,
          z1 = z0 + cd - gap,
          o = out[pick(i, j) ? 1 : 0];
        o.push(x0, 0, z0, x0, 0, z1, x1, 0, z1, x0, 0, z0, x1, 0, z1, x1, 0, z0);
      }
    return out.map((a) => {
      const geo = new BufferGeometry();
      geo.setAttribute('position', new Float32BufferAttribute(a, 3));
      geo.computeVertexNormals();
      return geo;
    });
  };
  // ONE WING OF THE SUNFIELDS, free-flying. Down its middle a mast of square truss a hundred and fifty metres long:
  // four chords, a frame of battens every ten metres, a diagonal across two faces of every bay. Four blankets of cells a
  // side, each on a backing in a frame of tube, carried off the mast on two arms through hinge blocks. At the root the
  // gimbal drum that turns the wing to the sun, with an attitude pod either side; at the tip the beacon in its cage.
  // (FAR, swapped at 350 m where a cell is still twenty pixels: every blanket with the SAME cells on the same backing (two
  //  triangles a cell: the grid of an array is what it looks like from anywhere), the mast as its four chords, every arm, the
  //  drum and its frames, the pods and the tip. Left out: battens, diagonals, tube frames, hinge blocks, the cage bars.)
  const solarB = (s, g, far) => {
    s.surf('metal');
    const W = 0.9;
    for (const x of [-W, W])
      for (const y of [-W, W]) {
        if (far) bar(s, P.grey, [x, y, -75], [x, y, 75], 0.44);
        else tube(s, P.grey, [x, y, -75], [x, y, 75], 0.22, 5, 0.22, true);
      }
    if (!far)
      for (let z = -75; z <= 75; z += 10) {
        s.box(2 * W + 0.3, 0.3, 0.3, 0, W - 0.15, z, P.panel);
        s.box(2 * W + 0.3, 0.3, 0.3, 0, -W - 0.15, z, P.panel);
        s.box(0.3, 2 * W, 0.3, W, -W, z, P.panel);
        s.box(0.3, 2 * W, 0.3, -W, -W, z, P.panel);
        if (z < 75) {
          const f = Math.round((z + 75) / 10) % 2 ? 1 : -1;
          tube(s, P.panel, [-W * f, W, z], [W * f, W, z + 10], 0.1, 4, 0.1, true);
          tube(s, P.panel, [W, -W * f, z], [W, W * f, z + 10], 0.1, 4, 0.1, true);
        }
      }
    for (const k of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const z = -54 + i * 36,
          xc = k * 30;
        // the backing, the cells on it, the frame round it
        s.surf('paint');
        s.box(51, 0.16, 29, xc, 0.1, z, P.panel);
        // (its back, r11: the stiffeners under the backing, seen from the road where a wing is turned away: three along, four across)
        // (r15: geometry again. Round 14 had made them a 'panel' decal, which from the road read as bare dark boards (the review
        //  of round 14, F4): a conversion that loses is undone. The cells stay geometry too: a 'solarcells' decal lost the pale
        //  gaps and the two-tone grid)
        for (const dz of [-9.5, 0, 9.5]) s.box(50.4, 0.42, 0.3, xc, -0.3, z + dz, P.grey);
        for (const dx of [-18, -6, 6, 18]) s.box(0.34, 0.36, 28.4, xc + dx, -0.24, z, P.grey);
        const [c0, c1] = cells(6, 4, 50, 28, 0.5, (a, b) => (a + b + i) % 3 === 0);
        s.add(c0, P.solar, xc, 0.27, z);
        s.add(c1, P.solar2, xc, 0.27, z);
        s.surf('metal');
        if (far)
          for (const e of [-1, 1]) {
            // (r17: the far blanket keeps its deep frame: the outline and its shade are what reads at 350 m)
            s.box(51.6, 0.5, 0.5, xc, 0.1, z + e * 14.75, P.grey);
            s.box(0.5, 0.46, 29.4, xc + e * 25.75, 0.1, z, P.grey);
          }
        else {
          // the mullions in the gaps between the cells (0.3 of the 0.5 m gap, 0.2 m proud of the cells; across over along)
          for (let q = 1; q < 6; q++) s.box(0.3, 0.42, 28.9, xc - 25 + q * (50 / 6), 0.1, z, P.grey);
          for (let q = 1; q < 4; q++) s.box(50.9, 0.38, 0.3, xc, 0.1, z - 14 + q * 7, P.grey);
        }
        for (const e of [-1, 1]) {
          const zz = z + e * 9;
          if (far) {
            // (the arm, from the chord to the backing's edge: the blanket is held, not floating)
            s.add(along(new CylinderGeometry(0.3, 0.3, 4.6 - W, 3, 1, true), [k * W, 0.15, zz], [k * 4.6, 0.15, zz]), P.grey, 0, 0, 0);
            continue;
          }
          // (r17, the review's W5 "flat blue grids with no frame depth from the seat": the frame round the blanket was a tube 0.4
          //  thick lying level with the cells. Now it is a channel half a metre deep standing a third of a metre over the cells
          //  (the long sides over the short at the corners), and between the cells mullions stand proud of them, so from the
          //  road each blanket is a frame of panes with light and shade along every bar)
          s.box(51.6, 0.5, 0.5, xc, 0.1, z + e * 14.75, P.grey);
          s.box(0.5, 0.46, 29.4, xc + e * 25.75, 0.1, z, P.grey);
          // the arms off the mast, each through its hinge block
          s.box(0.8, 0.8, 1.2, k * (W + 0.5), -0.4, zz, P.dark);
          bar(s, P.grey, [k * (W + 0.8), 0.15, zz], [k * 4.4, 0.15, zz], 0.36, 0.5);
          s.box(0.6, 0.6, 0.9, k * 4.5, -0.15, zz, P.dark);
        }
        g.box(0.4, 0.3, 0.4, xc + k * 25.8, 0.4, z + 14.8, G.teal);
        g.box(0.4, 0.34, 0.4, xc + k * 25.8, -0.22, z - 14.8, G.teal); // (and one under the far corner, so a wing turned away still shows its edge: r11)
      }
    // the gimbal at the root, and the pods
    s.add(zcyl(2.6, 2.6, 4, P.panel, far ? 10 : 12), [1, 1, 1], 0, 0, -77);
    hoopZ(s, P.grey, 2.9, -78.4, 0.5, far ? 10 : 12);
    hoopZ(s, P.grey, 2.9, -75.6, 0.5, far ? 10 : 12);
    s.add(zcyl(1.4, 1.8, 2, P.dark, far ? 8 : 10), [1, 1, 1], 0, 0, -79.6);
    for (const k of [-1, 1]) {
      bar(s, P.grey, [k * 2.4, 0, -77], [k * 4.4, 0, -77], 0.5, 0.5);
      if (far) s.box(0.9 * 1.1, 0.7 * 1.1, 0.9 * 1.1, k * 4.9, -0.385, -77, P.grey);
      else rcs(s, k * 4.9, 0, -77, 1.1);
    }
    // the tip
    s.box(2.6, 2.6, 2.4, 0, -1.3, 76.0, P.dark);
    s.box(2.9, 0.3, 2.7, 0, 1.3, 76.2, P.grey);
    if (!far)
      for (const [x, z] of [
        [-0.8, 75.4],
        [0.8, 75.4],
        [0, 77],
      ])
        s.box(0.12, 1.3, 0.12, x, 1.6, z, P.grey);
    s.box(1.4, 0.2, 1.4, 0, 2.9, 76.2, P.grey);
    g.ball(0.45, 0, 2.2, 76.2, G.red, 1, 1.3, 1, 5);
    s.surf(null);
  };
  def('solar', (s, g) => solarB(s, g, false), { far: (s) => solarB(s, NOGLOW(), true) }); // (no shadow, r11: free-flying arrays in open space, under or beside the road and lower than it, their shadows fall away from the road onto nothing; the frame check found about 190k triangles of shadow passes drawn for nobody)
  // A FUEL DEPOT in orbit. Three spherical tanks in a triangle, each in its blanket (gold foil, quilted) and each carried
  // at its equator by a girth ring of plate, the ring stood on two struts to the frame below: a triangle of box girder
  // with a plate at its middle. From the foot of each tank the line down to the manifold on that plate, a valve on each
  // line; the coupling where a tanker docks, on the frame's end; on top of each tank the boss of its fill valve, and on
  // the far one the beacon on its mast. A lamp on the frame.
  // (FAR: it was the near one with every round part halved by the engine, the tanks hexagonal blobs; now the tanks are round
  //  in ten sides, the rings, frame, struts, lines, plate, coupling and mast all kept, the valves and small boxes left out.)
  // (a rod of three sides, open: a line or a strut too thin to need more from where the far version is drawn)
  const rod3 = (s, col, a, b, w) => s.add(along(new CylinderGeometry(w * 0.58, w * 0.58, len(a, b), 3, 1, true), a, b), col, 0, 0, 0);
  const tankB = (s, g, far) => {
    const C = [
        [-5, 0],
        [5, 0],
        [0, 8.6],
      ],
      M = [0, -5.1, 2.87],
      line = (col, a, b, r, n) => (far ? rod3(s, col, a, b, r * 2) : tube(s, col, a, b, r, n));
    // (12 December, "still plain": each sphere was one gold ball in a band. Now its blanket is made up in gores, pole to pole,
    //  each a shade of its own as the film lies, with the stitched seams between them standing a few centimetres proud; the
    //  girth ring carries lugs where the struts take hold and a painted band of the station's violet; a flanged boss at each
    //  pole, the fill valve at the top with its status lamp, the outlet under it. FAR: the same gores, seams and band; no lugs.)
    const GORE = [P.foil, 0xc99420, 0xdcae32, 0xcf9b24];
    for (const [x, z] of C) {
      s.surf('cloth');
      for (let i = 0; i < 8; i++)
        s.add(new SphereGeometry(5, far ? 1 : 2, far ? 8 : 12, (i / 8) * Math.PI * 2, Math.PI / 4), GORE[(i + (x > 0 ? 1 : 0)) % 4], x, 0, z);
      s.surf('metal');
      // (r12, STAR-G17: from the road at the Ascension Twist the depot read as "plain orange-yellow spheres stuck together, no
      //  surface detail": the seams were 7 cm round a 10 m ball, invisible past fifty metres, and went altogether far. Now the
      //  blanket is held by eight dark restraint straps pole to pole, a third of a metre wide, kept far as well, and a dark
      //  polar cap plate at each pole round the boss: the ball is cut into gores you can see from the road.)
      for (let i = 0; i < 4; i += far ? 2 : 1) s.add(new TorusGeometry(far ? 5.2 : 5.0, 0.17, 3, far ? 8 : 24), P.dark, x, 0, z, 0, (i / 4) * Math.PI, 0); // (far: every other strap, eight sides round, drawn out to 5.2 so its flats stay proud of the far ball: the start line's count)
      for (const e of [-1, 1]) s.add(new SphereGeometry(5.06, far ? 6 : 14, far ? 1 : 2, 0, Math.PI * 2, 0, 0.42), P.grey, x, 0, z, e > 0 ? 0 : Math.PI, 0, 0);
      s.cyl(5.22, 5.22, 0.7, x, -0.35, z, P.grey, far ? 10 : 14);
      s.surf('paint');
      s.cyl(5.27, 5.27, 0.26, x, -0.13, z, P.violet, far ? 10 : 14);
      s.surf('metal');
      if (!far)
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + 0.3;
          s.add(new BoxGeometry(0.5, 1.0, 0.7), P.dark, x + Math.cos(a) * 5.3, 0, z + Math.sin(a) * 5.3, 0, -a, 0);
        }
      s.cyl(0.9, 1.1, 0.6, x, 4.8, z, P.grey, far ? 6 : 8);
      s.cyl(1.25, 1.25, 0.18, x, 4.82, z, P.dark, far ? 6 : 10);
      s.cyl(1.25, 1.25, 0.18, x, -5.0, z, P.dark, far ? 6 : 10);
      if (!far) {
        s.box(0.6, 0.5, 0.9, x + 0.6, 5.3, z, P.dark);
        s.cyl(0.14, 0.18, 0.12, x - 0.5, 5.38, z, P.dark, 6);
        g.ball(0.16, x - 0.5, 5.56, z, (x + z) % 2 ? G.gold : G.teal, 1, 1, 1, 5);
      }
      // the line from its foot to the manifold, and its valve
      line(P.grey, [x, -4.6, z], [x, -5.1, z], 0.3, 6);
      line(P.panel, [x, -5.1, z], M, 0.24, 6);
      if (far) continue;
      const v = mix([x, -5.1, z], M, 0.5);
      s.box(0.7, 0.7, 0.7, v[0], v[1] - 0.35, v[2], P.dark);
      s.cyl(0.08, 0.08, 0.5, v[0], v[1] + 0.35, v[2], P.grey, 4);
    }
    s.surf('metal');
    // the frame, the struts from each ring down to it, the plate in the middle
    const F = C.map(([x, z]) => [x * 1.25, -6.0, (z - 2.87) * 1.25 + 2.87]);
    for (let i = 0; i < 3; i++) {
      const a = F[i],
        b = F[(i + 1) % 3];
      bar(s, P.dark, a, b, 0.9, 0.9);
      s.box(1.6, 1.7, 1.6, a[0], -7.0, a[2], P.grey);
      const [x, z] = C[i],
        o = [a[0] - x, a[2] - z],
        l = Math.hypot(...o) || 1;
      for (const t of [-0.6, 0.6]) {
        const c = Math.cos(t),
          n = Math.sin(t),
          dx = (o[0] * c - o[1] * n) / l,
          dz = (o[0] * n + o[1] * c) / l;
        line(P.grey, [x + dx * 5.1, -0.2, z + dz * 5.1], [a[0], -5.6, a[2]], 0.2, 5);
      }
    }
    s.box(5, 0.6, 5, M[0], -6.3, M[2], P.dark);
    s.box(1.6, 1.2, 1.6, M[0], -5.9, M[2], P.grey);
    // the coupling, on the end of the frame between the first two tanks
    line(P.grey, M, [0, -5.1, -2.2], 0.28, 6);
    s.add(zcyl(0.9, 0.9, 1.2, P.grey, far ? 6 : 10), [1, 1, 1], 0, -5.4, -2.6);
    s.box(1.2, 0.6, 1.6, 0, -6.2, -1.6, P.dark);
    if (!far) {
      s.add(new TorusGeometry(0.95, 0.14, 4, 10), P.dark, 0, -5.4, -3.25);
      g.add(new CircleGeometry(0.6, 8), G.teal, 0, -5.4, -3.22, 0, Math.PI, 0);
      lamp(s, g, F[2][0], -5.25, F[2][2], G.teal, 0.5);
    }
    // (r17, the review's W4: "yellow cylinders with plain caps, placed by dice, not by purpose" (the owner's words of the deck's
    //  depots). Each depot now sits on the station's FUEL MAIN: the header pipe under its manifold plate runs out 15 m either
    //  side along its x, so depots set in a row 30 m apart (`_depotRow`) make one line of pipe, joint to joint, each joint a
    //  pair of bolted flanges and, at a row's end, a flange with its shut-off valve and handwheel. The riser from the plate
    //  down into the main, a saddle clamp where the main passes under the frame, hazard stripes round the plate's edge.)
    {
      const hy = -7.15,
        hz = M[2];
      s.add(new CylinderGeometry(0.45, 0.45, 30, far ? 6 : 10, 1, true), P.panel, 0, hy, hz, 0, 0, Math.PI / 2);
      for (const e of [-1, 1]) {
        s.add(new CylinderGeometry(0.78, 0.78, 0.36, far ? 6 : 12), P.dark, e * 14.82, hy, hz, 0, 0, Math.PI / 2); // (the flange at each end: meets the next depot's)
        if (!far) {
          s.add(new CylinderGeometry(0.62, 0.62, 0.9, 10), P.grey, e * 13.9, hy, hz, 0, 0, Math.PI / 2); // (the valve body)
          s.cyl(0.08, 0.08, 0.7, e * 13.9, hy + 0.5, hz, P.grey, 5);
          s.add(new TorusGeometry(0.42, 0.06, 4, 10), P.violet, e * 13.9, hy + 1.22, hz, Math.PI / 2, 0, 0); // (its handwheel)
        }
      }
      s.cyl(0.32, 0.32, 0.9, 0, hy + 0.2, hz, P.grey, far ? 5 : 8); // the riser, from the main up into the plate
      for (const e of [-1, 1]) {
        // the saddle clamps where the main passes under the frame's two long sides
        s.box(0.7, 0.75, 1.1, e * 4.16, hy + 0.05, hz, P.dark);
        if (!far) s.add(new TorusGeometry(0.5, 0.08, 4, 10), P.dark, e * 4.16 + 0.42 * e, hy, hz, 0, Math.PI / 2, 0);
      }
      // hazard stripes round the manifold plate's edge (a decal on each of its four sides: what is under it is under pressure)
      for (const [nx, nz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ])
        s.decal('hazard', 4.8, 0.48, M[0] + nx * 2.5, -6.0, M[2] + nz * 2.5, { n: [nx, 0, nz], rep: [10, 1], col: 0xd9a420 });
    }
    // the beacon
    line(P.grey, [0, 5.3, 8.6], [0, 8.4, 8.6], 0.1, 4);
    g.ball(0.3, 0, 8.6, 8.6, G.red, 1, 1, 1, 5);
    s.surf(null);
  };
  def('tank', (s, g) => tankB(s, g, false), { far: (s) => tankB(s, NOGLOW(), true) }); // (no shadow: it floats in open space and its shadow falls on nothing: the frame check of 12 December found the shadow passes drew it for nobody)
  def('tankd', (s, g) => tankB(s, g, false), { cast: true, far: (s) => tankB(s, NOGLOW(), true) });
  // A KEEL SECTION: what the road is bolted to, hung beneath it (origin on the road surface, -Y down). Across the top
  // an I-beam with its clamp pads at each end, where it is bolted to the road; down from it a column of square truss
  // (four chords, a batten frame and a diagonal every bay); at its foot the saddle and the spine itself, a pressure hull
  // in a blanket of foil between two frames, flanged at each end for the next section; two conduits along it in clamps;
  // a brace from each end of the beam to the column's foot, pinned at both ends; the lamps at the clamps, and the light
  // strip under the spine in its channel.
  // (FAR: the I-beam still an I (its grey web between dark flanges), the pads, the column with every batten and diagonal
  //  (as three-sided rods), the saddle, the spine in ten sides with its two middle frames and its blanket as bands at the same
  //  places and its end flanges standing proud, the conduits, the braces, the channel. Left out: stiffeners, clamps, pins, lamps.)
  const keelB = (s, g, far) => {
    const ST0 = 0x454a60; // (the cross-beam's web: see the column)
    // (the cross-beam's flanges painted, not bare plate: their 26 m tops, face up to the sun, were the glare's mirror)
    s.surf('paint');
    s.box(26, 0.4, 4, 0, -3.4, 0, P.dark);
    s.surf('metal');
    s.box(26, 1.6, 0.5, 0, -5.0, 0, ST0);
    s.box(26, 0.4, 4, 0, -5.4, 0, P.dark);
    if (!far) for (let x = -10; x <= 10; x += 5) for (const z of [-1, 1]) s.box(0.3, 1.6, 1.7, x, -5.0, z * 1.1, P.grey);
    for (const k of [-1, 1]) {
      s.box(1.6, 2.8, 4.6, k * 12.6, -5.6, 0, P.dark);
      if (far) continue;
      s.box(0.4, 0.8, 0.8, k * 13.55, -4.6, 0, P.grey);
      g.box(0.12, 0.5, 0.5, k * 13.8, -4.45, 0, G.teal);
    }
    // the column
    // (r13, GPU2 STARFALL-H10: in the Sunfields' jump gaps the column and its rungs stand straight ahead of the driver against
    //  the sun, and in the station's pale panel grey they blew out to a white-hot bar with bloom. Column, rungs and braces are
    //  the deep gunmetal of the station's structure now; the spine keeps its white plate)
    const ST = 0x454a60,
      c = 1.2;
    for (const x of [-c, c])
      for (const z of [-c, c]) {
        if (far) bar(s, ST, [x, -5.2, z], [x, -24.0, z], 0.44);
        else tube(s, ST, [x, -5.2, z], [x, -24.0, z], 0.24, 6, 0.24, true);
      }
    for (let y = -8.4; y >= -22; y -= 4.5) {
      for (const k of [-1, 1]) {
        if (far) {
          rod3(s, P.grey, [-c, y + 0.14, k * c], [c, y + 0.14, k * c], 0.3);
          rod3(s, P.grey, [k * c, y + 0.14, -c], [k * c, y + 0.14, c], 0.3);
        } else {
          s.box(2 * c, 0.28, 0.28, 0, y, k * c, P.grey);
          s.box(0.28, 0.28, 2 * c, k * c, y, 0, P.grey);
        }
      }
      if (y > -21) {
        if (far) {
          rod3(s, P.grey, [-c, y, c], [c, y - 4.5, c], 0.2);
          rod3(s, P.grey, [c, y, -c], [c, y - 4.5, c], 0.2);
        } else {
          tube(s, P.grey, [-c, y, c], [c, y - 4.5, c], 0.1, 4, 0.1, true);
          tube(s, P.grey, [c, y, -c], [c, y - 4.5, c], 0.1, 4, 0.1, true);
        }
      }
    }
    // the saddle, the spine and its blanket, frames and flanges
    s.box(4.4, 1.4, 5.4, 0, -24.3, 0, P.dark);
    const FR = [-15, -6.8, 6.8, 15],
      fw = (z) => (Math.abs(z) > 10 ? 1 : 0.6),
      fz = (z) => z - Math.sign(z) * (Math.abs(z) > 10 ? 0.5 : 0);
    if (far) {
      // (the spine between its flanges, in bands: plate, the middle frames, the blanket)
      for (const [z0, z1, col] of cutBands(-14, 14, P.hull, [
        [0, 13, P.foil],
        [fz(-6.8), fw(-6.8), P.grey],
        [fz(6.8), fw(6.8), P.grey],
      ])) {
        s.surf(col === P.foil ? 'cloth' : 'metal');
        zbands(s, 3.5, [[z0, z1, col]], 10, -27);
      }
      s.surf('metal');
      for (const z of [-15, 15]) s.add(zcyl(3.85, 3.85, 1, P.grey, 10), [1, 1, 1], 0, -27, fz(z));
    } else {
      s.add(zcyl(3.4, 3.4, 30, P.hull, 12), [1, 1, 1], 0, -27, 0);
      s.surf('cloth');
      s.add(zcyl(3.52, 3.52, 13, P.foil, 12), [1, 1, 1], 0, -27, 0);
      s.surf('metal');
      for (const z of FR) s.add(new CylinderGeometry(3.85, 3.85, fw(z), 12), P.grey, 0, -27, fz(z), Math.PI / 2, 0, 0);
    }
    for (const k of [-1, 1]) {
      if (far) rod3(s, P.panel, [k * 3.75, -26.2, -14], [k * 3.75, -26.2, 14], 0.6);
      else {
        tube(s, P.panel, [k * 3.75, -26.2, -14], [k * 3.75, -26.2, 14], 0.3, 6);
        for (const z of [-11, -3, 3, 11]) s.box(0.7, 0.9, 0.5, k * 3.6, -26.65, z, P.dark);
      }
      // the braces, pinned at both ends
      const a = [k * 11, -5.6, 0],
        b = [k * (c + 0.3), -21.5, 0];
      if (far) tube(s, ST, a, b, 0.3, 6, 0.3, true);
      else {
        tube(s, ST, a, b, 0.3, 6);
        for (const e of [a, b]) s.box(0.9, 0.9, 1.1, e[0], e[1] - 0.45, e[2], P.dark);
      }
    }
    s.box(1.4, 0.6, 26, 0, -30.8, 0, P.dark);
    g.box(0.8, 0.2, 25, 0, -30.95, 0, G.violet);
    s.surf(null);
  };
  def('keel', (s, g) => keelB(s, g, false), { far: (s) => keelB(s, NOGLOW(), true) }); // (no shadow: it hangs under the road, the sun is over it, and its shadow falls away into open space on nothing)
  // a DISH, opening towards +Y, its rim at height h above its vertex: the back (light grey plate) and the face (paint, a
  // little in front of it, so that the dish has a thickness at its rim), the rim rolled. (Made as a thing of its own and
  // added whole: the shade where parts meet would otherwise darken the face wherever a rib behind it comes near.)
  // (`far`: three rings of it instead of five and no rolled rim: the same bowl, the same rim, from where it is drawn far)
  const dishGeo = (s, R, h, seg = 14, face = P.hull, back = P.panel, far = false) => {
    const k = new Geo(),
      pts = [],
      nr = far ? 3 : 5;
    for (let i = 0; i <= nr; i++) {
      const r = (R * i) / nr;
      pts.push([r, h * (r / R) ** 2]);
    }
    k.surf('metal');
    k.add(
      new LatheGeometry(
        pts.map(([r, y]) => new Vector2(Math.max(0.01, r), y)),
        seg,
      ),
      back,
    );
    k.surf('paint');
    k.add(
      new LatheGeometry(
        pts
          .slice()
          .reverse()
          .map(([r, y]) => new Vector2(Math.max(0.01, r * 0.985), y + 0.12)),
        seg,
      ),
      face,
    );
    k.surf('metal');
    if (!far) k.add(new TorusGeometry(R, Math.max(0.08, R * 0.018), 4, seg), P.grey, 0, h + 0.05, 0, Math.PI / 2, 0, 0);
    const was = s.cur;
    s.cur = null;
    s.add(k.build(), [1, 1, 1]);
    s.cur = was;
  };
  // A RELAY, holding station. Its bus: a box in its blanket, the panel lines and the access hatch on its faces, two
  // wings of cells on their yokes, a quad of jets on each corner of its top. Up from it the boom, and on the boom the
  // gimbal: a turntable, the yoke and the trunnion pin through it. On the trunnion the dish, its face turned up and
  // forward, ribs across its back to the hub, and the feed horn held at its focus on three struts. A lamp on the rim.
  // (FAR, at 350 m: the bus and its two frame plates, both wings with the same cells on their yokes, the boom and its
  //  collars, the gimbal, the dish round in twelve sides with its hub, its three struts and the feed horn. Left out: posts,
  //  jets, hatch, edge bars, ribs, the rolled rim.)
  const dishB = (s, g, far) => {
    s.surf('cloth');
    s.box(7, 5, 7, 0, -5.4, 0, P.foil);
    s.surf('metal');
    s.box(7.3, 0.4, 7.3, 0, -0.4, 0, P.grey);
    s.box(7.3, 0.4, 7.3, 0, -5.6, 0, P.grey);
    if (!far) {
      for (const [x, z] of [
        [-3.55, -3.55],
        [3.55, -3.55],
        [3.55, 3.55],
        [-3.55, 3.55],
      ]) {
        s.box(0.4, 5.2, 0.4, x, -5.6, z, P.grey);
        rcs(s, x * 0.85, 0.28, z * 0.85, 0.8);
      }
      s.box(2.6, 2.4, 0.2, 0, -4.0, 3.55, P.panel);
      s.box(0.4, 0.4, 0.3, 0.9, -3.0, 3.65, P.dark);
    }
    for (const k of [-1, 1]) {
      if (far) rod3(s, P.grey, [k * 3.5, -2.9, 0], [k * 6.4, -2.9, 0], 0.44);
      else tube(s, P.grey, [k * 3.6, -2.9, 0], [k * 6.4, -2.9, 0], 0.22, 5);
      s.box(1.0, 0.9, 0.9, k * 6.6, -3.35, 0, P.dark);
      s.surf('paint');
      s.box(13, 0.2, 6, k * 13.6, -3.0, 0, P.panel);
      const [c0, c1] = cells(4, 2, 12.6, 5.6, 0.3, (a, b) => (a + b) % 2);
      s.add(c0, P.solar, k * 13.6, -2.79, 0);
      s.add(c1, P.solar2, k * 13.6, -2.79, 0);
      s.surf('metal');
      if (far) continue;
      s.box(13.2, 0.3, 0.25, k * 13.6, -3.05, 3.0, P.grey);
      s.box(13.2, 0.3, 0.25, k * 13.6, -3.05, -3.0, P.grey);
    }
    // the boom and the gimbal
    s.cyl(0.8, 1.0, 12.5, 0, 0, 0, P.grey, far ? 6 : 8);
    for (const y of [3.5, 8]) s.cyl(1.15, 1.15, 0.5, 0, y, 0, P.panel, far ? 6 : 8);
    s.cyl(1.9, 1.9, 0.9, 0, 12.5, 0, P.dark, far ? 8 : 10);
    s.box(4.4, 0.8, 1.6, 0, 13.4, 0, P.grey);
    for (const k of [-1, 1]) s.box(0.5, 4.6, 1.6, k * 2.0, 13.6, 0, P.grey);
    s.add(new CylinderGeometry(0.5, 0.5, 4.8, far ? 6 : 8), P.dark, 0, 17, 0, 0, 0, Math.PI / 2);
    // the dish, built opening up with its vertex at its own origin, then laid on the trunnion
    const D = new Geo(),
      R = 12,
      H = 3.4;
    D.surf('metal');
    dishGeo(D, R, H, far ? 12 : 16, P.hull, P.panel, far);
    D.cyl(1.6, 1.6, 1.2, 0, -1.0, 0, P.grey, far ? 6 : 10);
    // (the ribs follow the back of the dish, a little behind it, in three straight lengths from the hub to the rim)
    if (!far)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.283,
          c = Math.cos(a),
          n = Math.sin(a),
          q = [1.4, 5, 8.6, 11.7].map((r) => [c * r, H * (r / R) ** 2 - 0.32, n * r]);
        for (let j = 0; j < 3; j++) D.add(along(new BoxGeometry(0.3, len(q[j], q[j + 1]), 0.5), q[j], q[j + 1]), P.grey);
      }
    const fy = (R * R) / (4 * H);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + 0.5,
        p0 = [Math.cos(a) * R * 0.96, H, Math.sin(a) * R * 0.96],
        p1 = [0, fy - 0.8, 0];
      if (far) D.add(along(new CylinderGeometry(0.14, 0.14, len(p0, p1), 3, 1, true), p0, p1), P.grey);
      else D.add(along(new CylinderGeometry(0.12, 0.12, len(p0, p1), 4), p0, p1), P.grey);
    }
    D.cyl(0.7, 0.4, 1.6, 0, fy - 1.2, 0, P.dark, far ? 6 : 8);
    if (!far) D.cyl(0.8, 0.8, 0.3, 0, fy + 0.3, 0, P.grey, 8);
    s.add(D.build(), [1, 1, 1], 0, 17, 1.4, 0.85, 0, 0);
    // (the lamp at the top of the rim: the rim's point at -z, turned with the dish)
    g.ball(0.45, 0, 17 + H * Math.cos(0.85) + R * Math.sin(0.85) + 0.45, 1.4 + H * Math.sin(0.85) - R * Math.cos(0.85), G.violet, 1, 1, 1, 5);
    s.surf(null);
  };
  def('dish', (s, g) => dishB(s, g, false), { far: (s) => dishB(s, NOGLOW(), true) }); // (no shadow: it floats in open space and its shadow falls on nothing: the frame check of 12 December found the shadow passes drew it for nobody)
  // A SATELLITE: its bus a box in its blanket, framed at its edges; on its face the dish with its feed, on its back the
  // apogee motor's bell; a wing of cells each side in two hinged leaves on a yoke; two star trackers with their hoods
  // on top beside the whip of the omni aerial; a quad of jets on each back corner; and the red lamp.
  // (FAR: the bus, its face plate, the dish round in ten sides, the motor and its bell, both wings with every leaf's own cells
  //  on its backing, the yokes and arms. Left out: edge frames, struts and feed, trackers, aerial, jets, hinge blocks.)
  const satB = (s, g, far) => {
    // the bus: its blanket, chamfered at the edges, quilted (a seam of darker film every metre and a half each way); a violet
    // band of livery round its face end with a teal status line in it; a white radiator either side of each wing's yoke, ribbed
    s.surf('cloth');
    s.add(
      loft(
        [-4, 4].map((z) => ({
          pts: [
            [2.2, 2.5],
            [2.5, 2.2],
            [2.5, -2.2],
            [2.2, -2.5],
            [-2.2, -2.5],
            [-2.5, -2.2],
            [-2.5, 2.2],
            [-2.2, 2.5],
          ],
          z,
        })),
      ),
      P.foil,
    );
    if (!far) {
      for (const z of [-2.5, -1, 0.5, 2]) {
        s.box(4.5, 0.06, 0.07, 0, 2.48, z, 0xa87a14);
        s.box(4.5, 0.06, 0.07, 0, -2.54, z, 0xa87a14);
      }
      for (const x of [-1.1, 0.4, 1.6]) {
        s.box(0.07, 0.06, 7.8, x, 2.48, 0, 0xa87a14);
        s.box(0.07, 0.06, 7.8, x, -2.54, 0, 0xa87a14);
      }
    }
    s.surf('paint');
    s.add(
      loft(
        [3.0, 3.7].map((z) => ({
          pts: [
            [2.24, 2.56],
            [2.56, 2.24],
            [2.56, -2.24],
            [2.24, -2.56],
            [-2.24, -2.56],
            [-2.56, -2.24],
            [-2.56, 2.24],
            [-2.24, 2.56],
          ],
          z,
        })),
      ),
      P.violet,
    );
    if (!far) for (const k of [-1, 1]) g.box(0.06, 0.12, 0.5, k * 2.6, 0.6, 3.35, G.teal);
    s.surf('metal');
    for (const k of [-1, 1])
      for (const y of [-1.45, 1.45]) {
        s.box(0.1, 1.9, 6.4, k * 2.55, y - 0.95, -0.6, P.hull);
        // (r14 decals: its nine shallow ribs, 6 cm proud, are a 'ribs' decal on the plate's face: 108 triangles a plate became 2)
        if (!far) s.decal('ribs', 6.3, 1.8, k * 2.6, y, -0.6, { n: [k, 0, 0], rep: [1.5, 0.43], col: P.hull });
      }
    if (!far) {
      for (const x of [-2.5, 2.5]) for (const y of [-2.5, 2.5]) s.box(0.3, 0.3, 8.2, x, y - 0.15, 0, P.grey);
      for (const z of [-4, 4]) {
        s.box(5.3, 0.3, 0.3, 0, 2.35, z, P.grey);
        s.box(5.3, 0.3, 0.3, 0, -2.65, z, P.grey);
        for (const x of [-2.5, 2.5]) s.box(0.3, 5.3, 0.3, x, -2.65, z, P.grey);
      }
    }
    s.box(5.2, 5.2, 0.3, 0, -2.6, 4.1, P.panel);
    // the dish on its face
    const D = new Geo();
    D.surf('metal');
    dishGeo(D, 3.0, 0.8, far ? 10 : 12, P.hull, P.panel, far);
    if (!far) {
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094 + 0.5;
        D.add(
          along(
            new CylinderGeometry(0.05, 0.05, len([Math.cos(a) * 2.9, 0.8, Math.sin(a) * 2.9], [0, 2.4, 0]), 4),
            [Math.cos(a) * 2.9, 0.8, Math.sin(a) * 2.9],
            [0, 2.4, 0],
          ),
          P.grey,
        );
      }
      D.cyl(0.3, 0.2, 0.6, 0, 2.2, 0, P.dark, 6);
    }
    D.cyl(0.6, 0.6, 0.6, 0, -0.5, 0, P.grey, far ? 6 : 8);
    s.add(D.build(), [1, 1, 1], 0, 0.3, 4.75, Math.PI / 2, 0, 0);
    // the motor on its back
    s.add(zcyl(1.0, 1.4, 0.8, P.grey, far ? 8 : 10), [1, 1, 1], 0, 0, -4.5);
    bell(s, g, [0, 0, -4.9], 1.25, 2.0, [0.9, 0.45, 0.2], P.dark, far ? 8 : 10, far);
    // the wings
    for (const k of [-1, 1]) {
      if (far) rod3(s, P.grey, [k * 2.5, 0, 0], [k * 4.6, 0, 0], 0.4);
      else tube(s, P.grey, [k * 2.5, 0, 0], [k * 4.6, 0, 0], 0.2, 6);
      s.box(0.6, 0.8, 0.8, k * 4.6, -0.4, 0, P.dark);
      for (const j of [0, 1]) {
        const xc = k * (4.9 + 4.75 + j * 9.7);
        s.surf('paint');
        s.box(9.3, 0.16, 6.6, xc, -0.08, 0, P.panel);
        const [c0, c1] = cells(4, 3, 9.0, 6.3, 0.18, (a, b) => (a + b + j) % 2);
        s.add(c0, P.solar, xc, 0.09, 0);
        s.add(c1, P.solar2, xc, 0.09, 0);
        s.surf('metal');
        if (far) continue;
        for (const e of [-1, 1]) s.box(9.4, 0.24, 0.18, xc, -0.12, e * 3.35, P.grey);
        if (!j) s.box(0.4, 0.3, 1.2, xc + k * 4.85, -0.15, 0, P.dark);
      }
      bar(s, P.grey, [k * 4.6, 0, 0], [k * 5.0, 0, 0], 0.3, 0.6);
    }
    if (!far) {
      // the trackers, the aerial, the jets, the lamp
      for (const x of [-1.2, 1.2]) {
        s.box(0.9, 0.7, 0.9, x, 2.5, -1.8, P.dark);
        tube(s, P.grey, [x, 3.0, -1.8], [x, 3.6, -1.4], 0.3, 6, 0.42, true);
      }
      tube(s, P.grey, [1.6, 2.5, 2.4], [1.6, 6.5, 2.4], 0.05, 4);
      for (const x of [-2.1, 2.1]) for (const y of [-2.1, 2.1]) rcs(s, x, y + Math.sign(y) * 0.6, -3.6, 0.6, [0, Math.sign(y), 0]);
    }
    g.ball(0.35, -1.6, 2.85, 2.4, G.red, 1, 1, 1, 5);
    s.box(0.5, 0.35, 0.5, -1.6, 2.5, 2.4, P.dark);
    s.surf(null);
  };
  def('sat', (s, g) => satB(s, g, false), { far: (s) => satB(s, NOGLOW(), true) });
  // A GARDEN UNDER GLASS, in orbit. Its deck: the drum of the plant under the floor, plated, banded, its ports lit and a
  // ring of radiator fins round its waist; under it the docking port and two station-keeping motors. On the deck the
  // garden: a lawn, a path round it, beds raised in their kerbs, trees with their crowns of three clumps; round the rim
  // the walk and its rail. Over it all the glass on its frame: six arches crossing at the crown, two rings of it, the
  // hub at the top with its lamp, and grow lamps hung from the lower ring.
  // (FAR: it was the drum, a lawn, seven blobs of crown on the ground, three arches and one ring; the owner saw just such a
  //  swap on Solstice's islands. Now: the drum in fourteen sides with both its bands and all eighteen fins, the underside,
  //  dock and motors, the deck, lawn, path and beds, the same ten trees from the same seed on their trunks at the same heights,
  //  all six arches and both rings of the glass, the hub. Left out: port frames, rail and posts, lamp hangers.)
  const domeB = (s, g, far) => {
    const R = (n) => (far ? Math.round(n * 0.75) : n); // (round things in three quarters of the sides: 18 to 14, 24 to 18)
    s.surf('metal');
    s.cyl(22, 18, 6, 0, -6, 0, P.panel, R(18), 0, 0, P.dark);
    const rAt = (y) => 18 + ((y + 6) * 2) / 3,
      tilt = -Math.atan(2 / 3); // (the drum is wider at the top: its wall faces out and down)
    for (const y of [-0.6, -5.6]) s.cyl(rAt(y + 0.5) + 0.2, rAt(y) + 0.2, 0.5, 0, y, 0, P.grey, R(18));
    // its ports, square to the sloping wall: the frame, and the pane lit inside it
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283,
        y = -1.6,
        r = rAt(y),
        c = Math.cos(a),
        n = Math.sin(a);
      // (r14 decals: the frame box and the lit pane box are a 'window' decal and a 'windowlit' over it, laid in the plane of the
      //  wall's face they sit on (the drum has 18 faces: each port is put where its ray meets that face, square to it))
      const N = R(18),
        th = Math.PI / 2 - a,
        tm = (Math.floor((((th % 6.2832) + 6.2832) % 6.2832) / (6.2832 / N)) + 0.5) * (6.2832 / N),
        rf = (r * Math.cos(Math.PI / N)) / Math.cos(th - tm),
        nh = Math.cos(tilt),
        nn = [Math.sin(tm) * nh, Math.sin(tilt), Math.cos(tm) * nh];
      s.decal('window', 1.3, 1.1, c * rf, y, n * rf, { n: nn, col: P.dark });
      g.decal('windowlit', 1.3, 1.1, c * rf, y, n * rf, { n: nn, col: i % 3 ? G.warm : G.teal, lift: 0.03, window: false });
    }
    // the radiator fins round its waist
    for (let i = 0; i < 18; i++) {
      const a = ((i + 0.5) / 18) * 6.283;
      s.add(new BoxGeometry(3.0, 2.2, 0.25), P.hull, Math.cos(a) * 20.6, -3.7, Math.sin(a) * 20.6, 0, -a, 0);
    }
    s.cyl(12, 9, 2.5, 0, -8.5, 0, P.grey, R(14));
    s.cyl(4.2, 4.2, 1.6, 0, -10.1, 0, P.dark, R(12));
    if (!far) s.add(new TorusGeometry(4.0, 0.3, 4, 12), P.panel, 0, -10.1, 0, Math.PI / 2, 0, 0);
    g.add(new CircleGeometry(3.0, 12), G.teal, 0, -10.15, 0, Math.PI / 2, 0, 0);
    for (const k of [-1, 1]) {
      s.cyl(1.4, 1.6, 1.2, k * 8, -9.7, 0, P.dark, far ? 6 : 8);
      // (built along -Z and turned to point down: its glow is built apart and turned with it. It was left behind at the middle of
      //  the dome, lining a bell that was not there.)
      const q = new Geo(),
        qg = new Geo();
      qg.glow = true;
      bell(q, qg, [0, 0, 0], 1.3, 2.0, G.teal, P.dark, far ? 6 : 8, far);
      s.add(q.build(), [1, 1, 1], k * 8, -9.7, 0, -Math.PI / 2, 0, 0);
      if (!far) g.add(qg.build(false), [1, 1, 1], k * 8, -9.7, 0, -Math.PI / 2, 0, 0);
    }
    // the garden
    s.cyl(21, 21, 0.6, 0, 0, 0, P.panel, R(18));
    s.surf('foliage'); // (the lawn and the beds are growing things, not plate)
    s.cyl(17.6, 17.6, 0.3, 0, 0.6, 0, P.garden, R(18));
    s.surf('concrete');
    s.add(new TorusGeometry(12.5, 0.75, 3, R(24)), P.panel, 0, 0.9, 0, Math.PI / 2, 0, 0, 1, 1, 0.16);
    s.surf('metal');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.283 + 0.3;
      s.add(new BoxGeometry(6, 0.9, 2.4), P.grey, Math.cos(a) * 15.2, 1.1, Math.sin(a) * 15.2, 0, -a + Math.PI / 2, 0);
      s.surf('foliage');
      s.add(new BoxGeometry(5.6, 0.4, 2.0), P.garden2, Math.cos(a) * 15.2, 1.5, Math.sin(a) * 15.2, 0, -a + Math.PI / 2, 0);
      s.surf('metal');
    }
    // (the trees: the same seed far and near, so every trunk and crown is where it was)
    const r = makeRng(4);
    for (let i = 0; i < 10; i++) {
      const a = r() * 6.283,
        d = i < 3 ? r() * 9 : r.range(13.5, 17),
        h = r.range(3.5, 8),
        x = Math.cos(a) * d,
        z = Math.sin(a) * d;
      s.surf('wood');
      if (far) rod3(s, P.dark, [x, 0.8, z], [x, 0.8 + h, z], 0.6);
      else s.add(new CylinderGeometry(0.25, 0.42, h, 5), P.dark, x, 0.8 + h / 2, z, 0, 0.31, 0); // (turned a little: a face of one stood in the plane of a kerb's side and the two fought)
      s.surf(null);
      for (let j = 0; j < 2; j++) {
        const b = j * 2.1 + i,
          o = h * 0.22,
          rr = h * (0.3 + j * 0.04),
          bx = x + Math.cos(b) * o * (j ? 1 : 0),
          by = h + 0.6 + j * h * 0.12,
          bz = z + Math.sin(b) * o * (j ? 1 : 0),
          col = (i + j) % 3 ? P.garden : P.garden2;
        if (far) s.add(new SphereGeometry(rr, 5, 4), col, bx, by, bz, 0, 0, 0, 1, 0.85, 1);
        else s.ball(rr, bx, by, bz, col, 1, 0.85, 1, 6);
      }
    }
    s.surf('metal');
    if (!far) {
      // the walk and its rail, round the rim
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * 6.283;
        s.box(0.12, 1.1, 0.12, Math.cos(a) * 19.8, 0.6, Math.sin(a) * 19.8, P.grey);
      }
      s.add(new TorusGeometry(19.8, 0.07, 3, 24), P.foil, 0, 1.7, 0, Math.PI / 2, 0, 0);
    }
    // the glass on its frame
    for (let i = 0; i < 6; i++) s.add(new TorusGeometry(21.3, 0.32, far ? 3 : 4, far ? 12 : 16, Math.PI), P.hull, 0, 0.6, 0, 0, (i / 6) * Math.PI, 0);
    for (const h of [8, 15.5]) {
      const rr = Math.sqrt(21.3 * 21.3 - h * h);
      s.add(new TorusGeometry(rr, 0.26, far ? 3 : 4, R(24)), P.hull, 0, h + 0.6, 0, Math.PI / 2, 0, 0);
      if (h < 10)
        for (let i = 0; i < 12; i++) {
          const a = ((i + 0.5) / 12) * 6.283;
          if (!far) s.box(0.06, 1.6, 0.06, Math.cos(a) * rr * 0.97, h - 1.2, Math.sin(a) * rr * 0.97, P.grey);
          g.box(1.2, 0.2, 0.5, Math.cos(a) * rr * 0.97, h - 1.4, Math.sin(a) * rr * 0.97, [2.4, 2.2, 3.0]);
        }
    }
    s.cyl(1.8, 2.2, 1.0, 0, 21.4, 0, P.grey, far ? 6 : 10);
    g.ball(0.9, 0, 23.0, 0, G.white, 1, 1, 1, 6);
    // (r12, STAR-G16: the deck's edge light was a solid disc of green light 21.6 m across, 0.6 m wider than the deck: from the
    //  road and from under it, a flat glowing ring with no body. Now a dark rubbing strake round the deck's edge, standing
    //  proud of it, and in it a run of lamps, green and white by turns, each in the strake's face: the deck's edge lit, not a
    //  sheet of light round it.)
    s.surf('metal');
    s.add(new CylinderGeometry(21.25, 21.25, 0.42, R(18)), P.dark, 0, 0.3, 0); // (closed: its caps lie inside the deck)
    s.surf(null);
    for (let i = 0; i < (far ? 0 : 24); i++) {
      const a = ((i + 0.25) / 24) * 6.283;
      g.add(new BoxGeometry(0.12, 0.16, 1.1), i % 3 ? [0.4, 2.0, 0.6] : [2.4, 2.4, 2.6], Math.cos(a) * 21.29, 0.3, Math.sin(a) * 21.29, 0, -a, 0);
    }
    s.surf(null);
  };
  def('dome', (s, g) => domeB(s, g, false), { cast: true, anim: 'bob', far: (s) => domeB(s, NOGLOW(), true) });
  // TRUSS: an open cube of it, 30 m, built to be bolted to the next one (the lattice stacks them on a 30 m grid, face to face).
  // A cast node at every corner, its outer faces the flanges that meet the next cube's; round chords between the nodes, a
  // collar at the middle of each where the tie across that face is pinned; each side X-braced, the braces pinned into the
  // nodes through clevis blocks and riveted to a gusset where they cross; one diagonal across the top and the bottom; a cable
  // tray down one corner. (Every member stops 0.8 m inside the cube's face, so two cubes side by side are two frames bolted
  // together and not one drawn through the other.)
  // (FAR, at 156 m: every node, all twelve chords (four-sided), both braces of every X, the ties across at mid-height and the
  //  gusset where they cross, the diagonals top and bottom, the cable tray; and the powered cubes' deck, dark under its lit
  //  strips. It was the twelve chords and ONE diagonal a face: the X's, the ties and the deck went at the swap. Left out:
  //  flanges, chord collars, clevis blocks, the tray's cable and clips, the grating's slats, the conduit clamps.)
  const T = 14.2;
  const cube = (s, g, far = false) => {
    s.surf('metal');
    const C = [-T, T];
    for (const x of C)
      for (const y of C)
        for (const z of C) {
          s.box(1.6, 1.6, 1.6, x, y - 0.8, z, P.grey);
          if (!far) s.box(1.9, 0.35, 1.9, x - Math.sign(x) * 0.15, y + Math.sign(y) * 0.62 - 0.175, z - Math.sign(z) * 0.15, P.dark); // (the flange the next cube bolts to)
        }
    // the chords, and the collar at the middle of each
    // (r12, the lattice from far off: "its thin members still read as bare lines". A 30 m cube of 0.84 m chords and 0.44 m
    //  braces is a wire drawing past two hundred metres. Now the chords are 1.16 m (far 1.24), the X braces and the ties box
    //  sections 0.56 m with their clevis blocks to match, the diagonals 0.5: still truss, but members with mass at a distance.)
    const n = far ? 4 : 6,
      cr = far ? 0.62 : 0.58;
    for (const a of C)
      for (const b of C) {
        tube(s, P.panel, [a, -T + 0.8, b], [a, T - 0.8, b], cr, n, cr, true);
        tube(s, P.panel, [-T + 0.8, a, b], [T - 0.8, a, b], cr, n, cr, true);
        tube(s, P.panel, [a, b, -T + 0.8], [a, b, T - 0.8], cr, n, cr, true);
        if (far) continue;
        s.add(new CylinderGeometry(0.8, 0.8, 0.9, 6), P.grey, a, 0, b);
        s.add(new CylinderGeometry(0.8, 0.8, 0.9, 6), P.grey, 0, a, b, 0, 0, Math.PI / 2);
        s.add(new CylinderGeometry(0.8, 0.8, 0.9, 6), P.grey, a, b, 0, Math.PI / 2, 0, 0);
      }
    // the sides: X-braced, the ties across at mid-height, a gusset where it all crosses
    const brace = (a, b, r) => (far ? rod3(s, P.grey, a, b, r * 3.4) : bar(s, P.grey, a, b, r * 2.5, r * 2.5));
    for (const k of [-1, 1]) {
      for (const [p, q] of [
        [
          [-1, -1],
          [1, 1],
        ],
        [
          [-1, 1],
          [1, -1],
        ],
      ]) {
        const a = [k * T, p[0] * (T - 1), p[1] * (T - 1)],
          b = [k * T, q[0] * (T - 1), q[1] * (T - 1)],
          a2 = [p[1] * (T - 1), p[0] * (T - 1), k * T],
          b2 = [q[1] * (T - 1), q[0] * (T - 1), k * T];
        brace(a, b, 0.22);
        brace(a2, b2, 0.22);
        if (far) continue;
        for (const e of [a, b]) s.box(0.7, 0.95, 0.95, e[0], e[1] - 0.475, e[2], P.dark);
        for (const e of [a2, b2]) s.box(0.95, 0.95, 0.7, e[0], e[1] - 0.475, e[2], P.dark);
      }
      s.box(0.56, 0.56, 2 * T - 0.9, k * T, -0.28, 0, P.grey);
      s.box(2 * T - 0.9, 0.56, 0.56, 0, -0.28, k * T, P.grey);
      // (r17: the plate where the X crosses the ties, 3.4 m across, was 2.4: from 150 m it is the mass at a face's middle)
      s.add(new BoxGeometry(0.72, 3.4, 3.4), P.dark, k * T, 0, 0, Math.PI / 4, 0, 0);
      s.add(new BoxGeometry(3.4, 3.4, 0.72), P.dark, 0, 0, k * T, 0, 0, Math.PI / 4);
      // one diagonal across the top and one across the bottom
      brace([-(T - 1), k * T, -k * (T - 1)], [T - 1, k * T, k * (T - 1)], 0.2);
    }
    // (r17, the review's W3 "open box frames of thin square tubes with no joints, plates or bracing detail; at a distance a wire
    //  grid": THE GUSSETS. At every corner, in each of the three faces that meet there, a triangular plate 6.2 m along each
    //  chord, in the members' own plane (inside the chords and braces, nothing standing proud of a face: no far flicker), the
    //  X brace's end riveted to it. Kept far: the corners' plates are what give the frame its weight at a distance.)
    {
      const L = 6.2,
        th = 0.2;
      for (const x of C)
        for (const y of C)
          for (const z of C) {
            const ex = -Math.sign(x) * L,
              ey = -Math.sign(y) * L,
              ez = -Math.sign(z) * L;
            s.add(
              plate(
                [
                  [x, y, z],
                  [x, y + ey, z],
                  [x, y, z + ez],
                ],
                th,
              ),
              P.grey,
              0,
              0,
              0,
            ); // (grey as the braces: a dark plate is lost against the sky)
            s.add(
              plate(
                [
                  [x, y, z],
                  [x + ex, y, z],
                  [x, y, z + ez],
                ],
                th,
              ),
              P.grey,
              0,
              0,
              0,
            );
            s.add(
              plate(
                [
                  [x, y, z],
                  [x + ex, y, z],
                  [x, y + ey, z],
                ],
                th,
              ),
              P.grey,
              0,
              0,
              0,
            );
          }
    }
    // the cable tray down one corner, clipped to its chord
    s.box(0.7, 2 * T - 2, 0.22, T - 0.75, -T + 1, T - 0.2, P.dark);
    if (!far) {
      tube(s, P.black, [T - 0.75, -T + 1, T - 0.42], [T - 0.75, T - 1, T - 0.42], 0.12, 4, 0.12, true);
      for (let y = -10; y <= 10; y += 5) s.box(0.9, 0.3, 0.6, T - 0.75, y, T - 0.32, P.grey);
    }
    s.surf(null);
  };
  // the same cube with its power on: a conduit lit along four of its edges (inside the chords, in clamps), a lamp in
  // its housing on four corners, and a deck of grating across the bottom on its own frame, its lit strips set in it
  const litCube = (s, g, c1, c2, far) => {
    const dim = (c) => [c[0] * 0.6, c[1] * 0.6, c[2] * 0.6];
    cube(s, g, far);
    s.surf('metal');
    const I = T - 1.0;
    for (const [x, z, c] of [
      [-I, -I, c1],
      [I, I, c1],
    ]) {
      // (r13, GPU2-A6: the conduit is dark pipe now, lit only through short windows between its clamps: a glow run the length
      //  of every edge read from 200 m as a neon wireframe box)
      s.beam(0.34, 2 * T - 2.4, 0.34, x, 0, z, P.dark);
      for (let y = -6; y <= 6; y += 6) g.beam(0.42, 0.9, 0.42, x, y, z, dim(c));
      if (!far) for (let y = -9; y <= 9; y += 6) bar(s, P.dark, [x, y, z], [Math.sign(x) * T, y, Math.sign(z) * T], 0.36, 0.5);
    }
    s.beam(2 * T - 2.4, 0.34, 0.34, 0, I, -I, P.dark);
    s.beam(0.34, 0.34, 2 * T - 2.4, I, -I, 0, P.dark);
    for (let q = -6; q <= 6; q += 6) {
      g.beam(0.9, 0.42, 0.42, q, I, -I, dim(c2));
      g.beam(0.42, 0.42, 0.9, I, -I, q, dim(c2));
    }
    if (!far)
      for (let q = -9; q <= 9; q += 6) {
        bar(s, P.dark, [q, I, -I], [q, T, -T], 0.5, 0.36);
        bar(s, P.dark, [I, -I, q], [T, -T, q], 0.5, 0.36);
      }
    for (const [x, y, z] of [
      [T, T, T],
      [-T, T, -T],
      [T, -T, -T],
      [-T, -T, T],
    ]) {
      const sx = -Math.sign(x) * 1.1,
        sz = -Math.sign(z) * 1.1;
      if (!far) s.box(0.9, 0.9, 0.9, x + sx, y - 0.45, z + sz, P.dark);
      g.box(0.5, 0.5, 0.5, x + sx * 1.25, y - 0.25, z + sz * 1.25, [2.6, 2.6, 2.8]);
    }
    // the deck: its frame, the grating on it, the lit strips
    for (const k of [-1, 1]) {
      s.box(2 * T - 0.6, 0.5, 0.6, 0, -T, k * (T - 2.2), P.grey);
      s.box(0.6, 0.5, 2 * T - 5, k * (T - 2.2), -T + 0.5, 0, P.grey);
    }
    s.box(2 * T - 5, 0.12, 2 * T - 5, 0, -T + 0.5, 0, P.dark);
    if (!far) for (let i = -5; i <= 5; i++) s.box(0.12, 0.14, 2 * T - 5, i * 2.2, -T + 0.62, 0, P.grey);
    for (let i = -2; i <= 2; i++) g.beam(2 * T - 6, 0.08, 0.4, 0, -T + 0.8, i * 4.4 + 2.2, dim(i % 2 ? c2 : c1));
    s.surf(null);
  };
  for (const [name, c1, c2] of [
    ['girder_a', [0.3, 2.6, 3.4], [3.4, 0.5, 2.6]],
    ['girder_b', [3.4, 1.7, 0.3], [0.4, 3.2, 1.4]],
  ])
    def(name, (s, g) => litCube(s, g, c1, c2, false), { glowAnim: 'throb', far: (s) => litCube(s, NOGLOW(), c1, c2, true) });
  // (r17, W3) THE WALKWAY along the cube's bottom edge on +x: a deck of grating on its stringers, carried off the bottom chord
  // on brackets, a hand rail on posts along its open side, a lamp on two of the posts. The crews walk the frame: a person's
  // scale on a 30 m cube. (Far: the deck, its stringer, the rail and three of its posts.)
  const walkway = (s, g, far) => {
    s.surf('metal');
    const x0 = T - 2.0,
      y0 = -T + 0.9,
      Lz = 2 * T - 2.6;
    s.box(2.2, 0.16, Lz, x0, y0, 0, P.dark);
    if (!far) s.decal('grille', 2.2, Lz, x0, y0 + 0.16, 0, { n: [0, 1, 0], up: [0, 0, 1], rep: [2, 23], col: P.dark });
    s.box(0.14, 0.34, Lz, x0 - 1.1, y0 - 0.12, 0, P.grey);
    for (let i = 0; i < (far ? 3 : 6); i++) {
      const z = -Lz / 2 + 0.4 + (i * (Lz - 0.8)) / (far ? 2 : 5);
      s.box(0.1, 1.1, 0.1, x0 - 1.05, y0 + 0.16, z, P.grey);
      if (!far) bar(s, P.grey, [T - 0.45, -T + 0.2, z], [x0 - 0.6, y0 - 0.02, z], 0.18, 0.12); // (its bracket from the chord)
      if (!far && (i === 1 || i === 4)) g.ball(0.14, x0 - 1.05, y0 + 1.36, z, G.white, 1, 1, 1, 5);
    }
    tube(s, P.grey, [x0 - 1.05, y0 + 1.26, -Lz / 2 + 0.3], [x0 - 1.05, y0 + 1.26, Lz / 2 - 0.3], 0.06, far ? 3 : 5);
    if (!far) tube(s, P.grey, [x0 - 1.05, y0 + 0.7, -Lz / 2 + 0.3], [x0 - 1.05, y0 + 0.7, Lz / 2 - 0.3], 0.045, 4);
    s.surf(null);
  };
  const girderB = (s, g, far) => {
    cube(s, g, far);
    walkway(s, g, far);
    // (its two marker lamps, on the inner corners of two nodes)
    if (far) return;
    lamp(s, g, T - 1.0, T - 0.3, T - 1.0, G.gold, 0.6);
    lamp(s, g, -T + 1.0, -T + 0.9, T - 1.0, G.white, 0.6);
  };
  def('girder', (s, g) => girderB(s, g, false), { far: (s) => girderB(s, NOGLOW(), true) });
  // THE SAME CUBE WITH ITS SKIN GOING ON (r12, STAR-G2): two of its faces plated, inside the chords and braces (the braces stand
  // in front of the plate, 0.7 m out from it), each face four plates with their seams open between them, white and grey by turns;
  // a band of the station's violet across one plate, a lit strip along the top seam, and a work lamp on a node looking at it.
  const girderP = (s, g, far) => {
    cube(s, g, far);
    walkway(s, g, far);
    s.surf('metal');
    const W = T - 0.95,
      pw = W - 0.2; // (each plate: a quarter of the face, 0.4 m of open seam between them)
    for (const [ax, sg] of [
      [0, -1],
      [1, 1],
    ]) {
      for (const [p, q] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        const c = (p + q) % 4 === 0 ? P.hull : P.panel,
          a = (p * W) / 2,
          b = (q * W) / 2;
        if (ax === 0) s.box(0.3, pw, pw, sg * (T - 0.7), b - pw / 2, a, c);
        else s.box(pw, 0.3, pw, a, sg * (T - 0.7) - 0.15, b, c);
      }
      if (far) continue;
      if (ax === 0) {
        s.box(0.16, 1.2, pw, sg * (T - 0.5), W / 2 - 0.6, -W / 2, P.violet); // (3 cm into the plate, 13 proud)
        for (const q of [-1.5, -0.5, 0.5, 1.5]) g.box(0.1, 0.24, 3.6, sg * (T - 0.45), -0.12, (q * W) / 2, G.teal); // (along the open seam, 5 cm off the plates, in four lights)
      } else {
        s.box(pw, 0.16, 1.2, -W / 2, T - 0.58, W / 2, P.violet);
        for (const q of [-1.5, -0.5, 0.5, 1.5]) g.box(3.6, 0.1, 0.24, (q * W) / 2, T - 0.5, 0, G.teal);
      }
    }
    if (!far) lamp(s, g, T - 1.0, T - 0.3, -T + 1.0, G.white, 0.6);
    s.surf(null);
  };
  def('girder_p', (s, g) => girderP(s, g, false), { far: (s) => girderP(s, NOGLOW(), true) });
  def(
    'crane',
    (s, g) => {
      // A CONSTRUCTION ARM AT WORK. It is its own small ship, clamped to the spar it is building out, and it welds the next node
      // onto the spar's end: what it welds is there, in front of its torch (the owner, 12 December: "always consider narritives":
      // a crane must reach what it serves; it was an arm welding empty space). The body: a drum with its bands, a drive at the
      // back and a quad of attitude jets on each quarter, two tanks strapped along its belly, and the two clamps that hold it on
      // the spar's top chords, each a yoke with its jaws and the ram that closes them. On its back the turret, the shoulder
      // between two cheeks, the first boom with the ram that lifts it, the elbow pinned between plates, the second boom with its
      // own ram, the wrist, and the head that does the welding, with its lamps and its camera, its torch on the seam. The spar is
      // square truss: four round chords, a cast node every ten metres, battens round every node, a diagonal across every face of
      // every bay; at its end the new node, its chords' stubs in its sockets, the seam on top still glowing where the torch has
      // been. (The sparks come off the torch: StarfallScenery.skyLife, at 0, -4.4, 45.4.)
      s.surf('metal');
      // ── the spar: chords at x = +/-1.6, y = -6.4 +/- 1.6, from the far end at z = -16 to the seam at z = 45.4 ──
      const SY = -6.4,
        SW = 1.6,
        Z0 = -16,
        ZS = 45.4;
      for (const x of [-SW, SW]) for (const y of [SY - SW, SY + SW]) tube(s, P.grey, [x, y, Z0 - 0.6], [x, y, ZS], 0.26, 6);
      const NODES = [-16, -6, 4, 14, 24, 34];
      for (const z of NODES) {
        s.box(2 * SW + 0.9, 0.9, 1.1, 0, SY + SW - 0.45, z, P.panel); // (the node's top and bottom castings)
        s.box(2 * SW + 0.9, 0.9, 1.1, 0, SY - SW - 0.45, z, P.panel);
        for (const x of [-SW, SW]) s.box(0.5, 2 * SW - 0.9, 0.5, x, SY - SW + 0.45, z, P.grey); // (the battens down its sides)
      }
      for (let i = 0; i + 1 < NODES.length + 1; i++) {
        const z0 = NODES[i] + 0.55,
          z1 = (NODES[i + 1] ?? ZS - 1.4) - 0.55,
          f = i % 2 ? 1 : -1;
        // a diagonal across each of the four faces of the bay, from node to node
        tube(s, P.panel, [-SW * f, SY + SW, z0], [SW * f, SY + SW, z1], 0.11, 4);
        tube(s, P.panel, [-SW * f, SY - SW, z0], [SW * f, SY - SW, z1], 0.11, 4);
        tube(s, P.panel, [SW, SY - SW * f, z0], [SW, SY + SW * f, z1], 0.11, 4);
        tube(s, P.panel, [-SW, SY + SW * f, z0], [-SW, SY - SW * f, z1], 0.11, 4);
      }
      // the far end of the spar, capped where it was cut from the stock
      s.box(2 * SW + 0.9, 2 * SW + 0.9, 0.5, 0, SY - SW - 0.45, Z0 - 0.85, P.dark);
      // the new node at the end: a casting with its four sockets, the chords' stubs going into them, and the seam
      s.box(2 * SW + 1.2, 2 * SW + 1.2, 1.3, 0, SY - SW - 0.6, ZS + 0.65, P.hull);
      for (const x of [-SW, SW])
        for (const y of [SY - SW, SY + SW]) {
          s.add(zcyl(0.42, 0.42, 0.7, P.dark, 8), [1, 1, 1], x, y, ZS + 1.65);
          tube(s, P.grey, [x, y, ZS + 1.9], [x, y, ZS + 3.4], 0.26, 6);
        }
      s.box(2 * SW + 1.3, 0.34, 0.3, 0, SY + SW + 0.55, ZS - 0.12, P.dark); // the weld bead along the seam, done
      g.box(1.5, 0.12, 0.2, -0.8, SY + SW + 0.82, ZS - 0.12, G.plasma); // (and the length the torch has just run, still hot)
      g.box(0.5, 0.1, 0.16, 0.2, SY + SW + 0.82, ZS - 0.12, G.gold);
      // ── the body ──
      s.add(zcyl(3, 3, 10, P.hull, 10), [1, 1, 1]);
      for (const z of [-4.3, 4.3]) s.add(along(new CylinderGeometry(3.25, 3.25, 0.9, 10, 1, true), [0, 0, z - 0.45], [0, 0, z + 0.45]), P.grey);
      s.add(zcyl(2.2, 3, 1.3, P.panel, 10), [1, 1, 1], 0, 0, 5.65);
      s.add(zcyl(3, 2.3, 1.1, P.panel, 10), [1, 1, 1], 0, 0, -5.55);
      s.add(zcyl(0.9, 1.9, 2.2, P.dark, 8), [1, 1, 1], 0, 0, -7.2);
      g.add(new CircleGeometry(1.7, 8), G.teal, 0, 0, -8.32, 0, Math.PI, 0); // (the drive's face, alight)
      s.box(1.6, 0.5, 0.9, 0, 2.85, -3.2, P.dark); // the hatch
      for (let i = 0; i < 4; i++) {
        const a = i * 1.571 + 0.785,
          c = Math.cos(a),
          n = Math.sin(a);
        s.add(new BoxGeometry(1.2, 1.1, 1.6), P.dark, c * 3.2, n * 3.2, 0, 0, 0, a - Math.PI / 2);
        for (const k of [-1, 1]) tube(s, P.grey, [c * 3.3, n * 3.3, k * 0.8], [c * 3.3, n * 3.3, k * 1.35], 0.18, 4, 0.32, true);
      }
      for (const k of [-1, 1]) {
        const x = k * 2.6,
          y = -2.4;
        s.add(zcyl(1.0, 1.0, 6.4, P.foil, 8), [1, 1, 1], x, y, 0);
        for (const z of [-3.2, 3.2]) s.add(new SphereGeometry(1.0, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2), P.foil, x, y, z, (Math.sign(z) * Math.PI) / 2, 0, 0);
        for (const z of [-1.8, 1.8]) s.add(along(new CylinderGeometry(1.1, 1.1, 0.4, 8, 1, true), [x, y, z - 0.2], [x, y, z + 0.2]), P.dark);
        bar(s, P.dark, [x * 0.6, y * 0.7, -1.8], [x * 0.9, y * 0.9, -1.8], 0.35);
        bar(s, P.dark, [x * 0.6, y * 0.7, 1.8], [x * 0.9, y * 0.9, 1.8], 0.35);
      }
      // the clamps on the spar's top chords: a yoke down each side from the belly, its jaw round the chord, the ram that shuts it
      for (const z of [-5.4, 5.4]) {
        s.box(4.6, 0.7, 1.2, 0, -3.15, z, P.dark); // (the yoke's bridge, its top in the drum)
        for (const k of [-1, 1]) {
          s.box(0.5, 2.1, 1.2, k * 2.05, -4.95, z, P.grey); // the cheek, down past the chord
          s.box(0.75, 0.42, 1.0, k * 1.62, -5.36, z, P.dark); // the jaw, under the chord
          tube(s, P.panel, [k * 2.3, -3.5, z + 0.45], [k * 2.3, -4.6, z + 0.45], 0.14, 5);
        }
      }
      g.box(0.3, 0.3, 0.3, 0, 0.8, 6.45, G.red);
      tube(s, P.grey, [-1.2, 2.75, -1.5], [-1.2, 5.2, -1.5], 0.07, 4); // the aerial
      g.box(0.3, 0.3, 0.3, -1.2, 5.35, -1.5, G.red);
      for (const k of [-1, 1]) {
        s.box(0.4, 0.8, 0.8, k * 3.15, 0.2, 3.6, P.dark);
        g.box(0.12, 0.5, 0.5, k * 3.4, 0.35, 3.6, k > 0 ? G.green : G.red); // (running lights, red to port)
      }
      // ── the arm ──
      const S = [0, 4.9, 2.4],
        E = [0, 14.5, 19],
        W = [0, 2.5, 40.5];
      s.cyl(1.9, 2.1, 1.75, 0, 1.9, 2.4, P.grey, 10);
      for (const k of [-1, 1]) s.box(0.45, 2.8, 2.6, k * 1.2, 3.5, 2.4, P.grey);
      s.add(new CylinderGeometry(0.85, 0.85, 3.2, 8), P.dark, S[0], S[1], S[2], 0, 0, Math.PI / 2);
      for (const k of [-1, 1]) s.add(new CylinderGeometry(1.0, 1.0, 0.2, 8), P.panel, k * 1.55, S[1], S[2], 0, 0, Math.PI / 2);
      const off = (p, n, d, u, t) => [p[0] + n.x * d + u.x * t, p[1] + n.y * d + u.y * t, p[2] + n.z * d + u.z * t];
      const boom = (A, B, w) => {
        const u = new Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize(),
          n = new Vector3(0, u.z, -u.y);
        // a box girder: the web gold (blanketed), a dark cap stepped proud top and bottom, collars along it
        bar(s, P.foil, A, B, w, w);
        for (const d of [-1, 1]) bar(s, P.dark, off(A, n, d * (w / 2 + 0.06), u, 1.3), off(B, n, d * (w / 2 + 0.06), u, -1.3), w + 0.25, 0.2);
        for (let i = 1; i < 4; i++) {
          const p = mix(A, B, i / 4);
          bar(s, P.grey, off(p, n, 0, u, -0.3), off(p, n, 0, u, 0.3), w + 0.4, w + 0.4);
        }
        return [u, n];
      };
      const [u1, n1] = boom(S, E, 1.9);
      {
        // the lifting ram, from a lug on the turret to a lug under the first boom
        const base = [0, 2.1, 5.8],
          top = off(mix(S, E, 0.42), n1, -1.25, u1, 0);
        s.box(1.4, 1.1, 1.4, 0, 1.8, 5.8, P.dark);
        tube(s, P.grey, base, mix(base, top, 0.55), 0.5, 6, 0.5, true);
        tube(s, P.panel, mix(base, top, 0.5), top, 0.26, 6, 0.26, true);
        bar(s, P.dark, top, off(mix(S, E, 0.42), n1, -0.9, u1, 0), 0.9, 0.9);
      }
      for (const k of [-1, 1]) s.add(new CylinderGeometry(2.1, 2.1, 0.4, 8), P.grey, k * 1.25, E[1], E[2], 0, 0, Math.PI / 2);
      s.add(new CylinderGeometry(0.9, 0.9, 3.4, 8), P.dark, E[0], E[1], E[2], 0, 0, Math.PI / 2);
      const [u2, n2] = boom(E, W, 1.5);
      {
        // the second boom's ram, over the elbow
        const a = off(mix(S, E, 0.78), n1, 1.15, u1, 0),
          b = off(mix(E, W, 0.3), n2, 0.95, u2, 0);
        bar(s, P.dark, off(mix(S, E, 0.78), n1, 0.9, u1, 0), a, 0.8, 0.8);
        bar(s, P.dark, off(mix(E, W, 0.3), n2, 0.7, u2, 0), b, 0.7, 0.7);
        tube(s, P.grey, a, mix(a, b, 0.55), 0.42, 6, 0.42, true);
        tube(s, P.panel, mix(a, b, 0.5), b, 0.22, 6, 0.22, true);
      }
      // a cable down the side of both booms, clipped on, and on from the wrist into the head
      for (const [p, q, u, x] of [
        [S, E, u1, 1.08],
        [E, W, u2, 0.88],
      ]) {
        const a = off(p, u, 0, u, 2.2),
          b = off(q, u, 0, u, -2.2);
        tube(s, P.black, [x, a[1], a[2]], [x, b[1], b[2]], 0.14, 4, 0.14, true);
        for (let i = 1; i < 4; i++) {
          const c = mix(a, b, i / 4);
          s.box(0.3, 0.42, 0.42, x - 0.06, c[1] - 0.21, c[2], P.dark);
        }
      }
      // the wrist: the collar, the pin through two plates, the link down to the head
      const Wc = off(W, n2, 0, u2, 1.0);
      tube(s, P.grey, off(W, n2, 0, u2, -0.4), Wc, 1.05, 8);
      for (const k of [-1, 1]) s.box(0.35, 2.4, 2.2, k * 0.95, Wc[1] - 2.0, Wc[2] + 0.4, P.grey);
      s.add(new CylinderGeometry(0.6, 0.6, 2.4, 8), P.dark, Wc[0], Wc[1] - 0.9, Wc[2] + 0.4, 0, 0, Math.PI / 2);
      // the head: its body over the seam, a cap, the torch down onto the seam, two lamps on the work and the camera
      const HY = -0.9,
        HZ = 44.2;
      s.box(3, 2.2, 3.4, 0, HY - 1.1, HZ, P.panel);
      s.box(3.2, 0.4, 3.6, 0, HY + 1.1, HZ, P.dark);
      for (const k of [-1, 1]) s.box(0.12, 1.6, 2.6, k * 1.56, HY - 0.8, HZ, P.grey); // (the access panels, proud of its sides)
      s.box(1.2, 0.6, 1.2, 0, HY - 1.7, HZ + 0.9, P.dark); // the torch's collar
      tube(s, P.dark, [0, HY - 1.7, HZ + 1.0], [0, -4.25, ZS], 0.3, 6, 0.12);
      g.box(0.36, 0.36, 0.36, 0, -4.3, ZS, G.gold); // (the arc at the tip)
      for (const k of [-1, 1]) {
        s.box(0.7, 0.7, 0.8, k * 1.9, HY - 1.6, HZ + 1.3, P.dark);
        g.add(new CircleGeometry(0.28, 6), [3, 3, 3], k * 1.9, HY - 1.6 + 0.1, HZ + 1.71);
      }
      s.box(0.8, 0.8, 1.2, 0.8, HY + 1.3, HZ + 0.6, P.dark);
      g.add(new CircleGeometry(0.22, 6), [0.4, 1.6, 3.2], 0.8, HY + 1.7, HZ + 1.21);
      s.surf(null);
    },
    {
      lod: false, // (no far version: no batch of it is ever heavy enough for the engine to draw one (Scatter.buildSteps), and a far one that is never drawn only drifts from the near one)
    },
  );
  // A HOLOGRAM and the frame that throws it (tinted: the light). The frame is a small craft of its own: a box-girder sill, its
  // two chords chamfered, a lattice of diagonals between them and a cable run along its back; two posts lofted eight-sided,
  // banded, braced into the sill at the knees; on each post an emitter head, chamfered, its lens barrel turned in on the
  // picture with the lens lit, cooling fins on its back and a lamp on its cap; at each foot a thruster pod, round, its nozzle
  // lit, with a jet block each side, that holds the frame on station. The picture is light and nothing else: a faint field
  // drawn in scan lines, a fine border with brackets at its corners, and in it a ring and its wedge, a column of bars, lines
  // of writing, a rule and the scan line crossing it; a faint fan of light from each lens to the edges of the picture.
  const holoFn = (s, g, far = false) => {
    const n8 = far ? 5 : 8;
    s.surf('metal');
    const cham = (w, h, x0, x1, y, z, col, c = 0.12) =>
      s.add(
        loft(
          [x0, x1].map((x) => ({
            pts: [
              [0, -h / 2 + c],
              [c, -h / 2],
              [w - c, -h / 2],
              [w, -h / 2 + c],
              [w, h / 2 - c],
              [w - c, h / 2],
              [c, h / 2],
              [0, h / 2 - c],
            ].map(([zz, yy]) => [zz - w / 2 + z, yy + y]),
            z: x,
          })),
        ).rotateY(Math.PI / 2),
        col,
      );
    // (cham lofts along x: a bar from x0 to x1, w deep (z) and h high, its edges chamfered)
    // the sill: two chords, the lattice between, the cable run behind
    for (const y of [-5.75, -6.95]) cham(1.3, 0.36, -10.6, 10.6, y, 0, P.grey, 0.08);
    for (let i = 0; i < 8; i++) {
      const x0 = -10 + i * 2.5,
        d = i % 2 ? 1 : -1;
      if (!far) for (const z of [-0.5, 0.5]) bar(s, P.dark, [x0, -6.8, z], [x0 + 2.5, -5.9, z], 0.14, 0.14);
      void d;
    }
    if (!far) tube(s, P.black, [-10.4, -6.35, -0.78], [10.4, -6.35, -0.78], 0.15, 6);
    if (!far) for (let x = -9; x <= 9; x += 6) s.box(0.24, 0.42, 0.22, x, -6.56, -0.72, P.grey); // (its clamps)
    for (const k of [-1, 1]) {
      const x = k * 11;
      // the post: eight-sided, banded, a conduit up its back
      s.add(new CylinderGeometry(0.62, 0.68, 13.4, n8), P.dark, x, -0.1, 0, 0, Math.PI / 8, 0);
      if (!far) for (const y of [-4.6, 0, 4.4]) s.add(new CylinderGeometry(0.72, 0.72, 0.28, 8), P.grey, x, y, 0, 0, Math.PI / 8, 0);
      if (!far) tube(s, P.black, [x - k * 0.1, -6.2, -0.72], [x - k * 0.1, 5.6, -0.72], 0.1, 5);
      bar(s, P.grey, [x - k * 0.5, -5.6, 0], [x - k * 2.4, -5.75, 0], 0.3, 0.3);
      bar(s, P.grey, [x - k * 0.45, -3.4, 0], [x - k * 2.4, -5.7, 0], 0.26, 0.26); // (the knee brace)
      // the emitter head: its housing, the fins on its back, the lens barrel and lens, the lamp
      cham(1.9, 1.4, x - 0.95, x + 0.95, 6.6, 0, P.grey, 0.18);
      // (r14 decals: the three cooling fins on its back are a 'louvre' decal on the housing's back face: 36 triangles became 2)
      if (!far) s.decal('louvre', 1.6, 1.0, x, 6.66, -0.95, { n: [0, 0, -1], col: P.dark });
      s.add(new CylinderGeometry(0.42, 0.5, 0.8, n8), P.dark, x - k * 1.25, 6.75, 0, 0, 0, (k * Math.PI) / 2);
      if (!far) s.add(new TorusGeometry(0.44, 0.06, 3, 8), P.grey, x - k * 1.66, 6.75, 0, 0, Math.PI / 2, 0);
      g.add(new CircleGeometry(0.4, 8), [3.4, 3.4, 3.4], x - k * 1.67, 6.75, 0, 0, (-k * Math.PI) / 2, 0);
      // (r12, STAR-G7 finished: the frame read from the road as nothing, a picture hanging in the dark; the posts are dark on
      //  dark. Each post now carries a lit strip down its front and its back, tinted as the picture, from the head to the
      //  pod, and the lens has a ring of light round it: the frame is seen, and the picture is seen to come from it.)
      for (const zz of [-0.7, 0.7]) g.box(0.16, 11.4, 0.1, x, -5.4, zz, [1.5, 1.5, 1.5]);
      if (!far) g.add(new TorusGeometry(0.55, 0.05, 3, 10), [2.2, 2.2, 2.2], x - k * 1.7, 6.75, 0, 0, Math.PI / 2, 0);
      s.box(1.2, 0.26, 1.2, x, 7.3, 0, P.dark);
      if (!far) s.cyl(0.1, 0.1, 0.7, x, 7.55, 0, P.grey, 5);
      g.ball(0.18, x, 8.35, 0, G.red, 1, 1, 1, 5);
      // the thruster pod at the foot: round, its nozzle lit, a jet block each side
      s.cyl(1.0, 1.0, 1.4, x, -8.4, 0, P.grey, n8);
      s.add(new CylinderGeometry(0.62, 1.0, 0.36, n8), P.grey, x, -6.82, 0);
      if (!far) s.add(new CylinderGeometry(1.04, 1.04, 0.2, 8), P.dark, x, -7.3, 0);
      s.add(new CylinderGeometry(0.62, 0.42, 0.7, n8), P.dark, x, -8.7, 0);
      g.add(new CircleGeometry(0.38, 8), [0.6, 1.6, 3.2], x, -9.07, 0, Math.PI / 2, 0, 0);
      if (!far)
        for (const d of [-1, 1]) {
          s.box(0.36, 0.36, 0.36, x, -8.4, d * 1.1, P.dark);
          s.add(new CylinderGeometry(0.06, 0.12, 0.2, 6), P.black, x, -7.95, d * 1.1);
        }
    }
    s.surf(null);
    // THE PICTURE: a faint field in scan lines, a border and its corner brackets
    // (r12, STAR-G7: the GPU lap saw these as "flat boxes with a circle decal": the faint field behind the picture was a solid
    //  glowing slab 20 by 11 m, tinted, opaque from both sides, so the picture read as a painted box hanging in space. The
    //  field is now only its scan lines, closer, with the stars between them: light, and nothing solid where the picture is.)
    for (let y = -5.25; y < 5.4; y += 0.5) g.box(19.6, 0.06, 0.006, 0, y, 0.04, [0.5, 0.5, 0.5]); // (a hair deep: seen along the picture, deeper lines ran together into a bright slab, Medium stills of 12 December)
    for (const y of [-5.55, 5.55]) g.box(20.1, 0.08, 0.04, 0, y - 0.04, 0.09, [1.6, 1.6, 1.6]);
    for (const x of [-10.05, 10.05]) g.box(0.08, 11.1, 0.04, x, -5.55, 0.09, [1.6, 1.6, 1.6]);
    for (const kx of [-1, 1])
      for (const ky of [-1, 1]) {
        g.box(1.4, 0.18, 0.06, kx * 9.35, ky * 5.3 - 0.09, 0.13, [3, 3, 3]);
        g.box(0.18, 1.4, 0.06, kx * 9.96, ky * 4.66 - 0.7, 0.13, [3, 3, 3]);
      }
    // the content
    g.add(new TorusGeometry(2.9, 0.3, 3, 16), [3, 3, 3], -5.6, 0.6, 0.14);
    g.add(new TorusGeometry(2.2, 0.06, 3, 12), [1.8, 1.8, 1.8], -5.6, 0.6, 0.15);
    g.add(new CircleGeometry(2.0, 12, 0.3, 2.1), [2.2, 2.2, 2.2], -5.6, 0.6, 0.16);
    for (let i = 0; i < 5; i++) g.box(1.1, 1.2 + ((i * 7) % 5) * 1.1, 0.1, 0.4 + i * 1.6, -3.9, 0.14, [2.6, 2.6, 2.6]);
    for (let i = 0; i < 3; i++) g.box(7.5 - i * 1.6, 0.5, 0.1, 4.2 - i * 0.8, 3.3 - i * 1.1, 0.14, [1.8, 1.8, 1.8]);
    for (let i = 0; i < 4; i++) g.box(2.2 + (i % 2) * 1.4, 0.22, 0.08, 5.0 + (i % 2) * 0.7, -0.6 - i * 0.55, 0.14, [1.4, 1.4, 1.4]); // (small writing)
    g.box(18, 0.16, 0.1, 0, -4.4, 0.14, [1.6, 1.6, 1.6]);
    g.box(16, 1.2, 0.3, 0, 3.6 + 2.4, 0, [3, 3, 3]);
    g.box(20, 0.2, 0.14, 0, -1.2, 0.18, [3.4, 3.4, 3.4]);
    // the fan of light from each lens to the picture's edges, faint
    for (const k of [-1, 1]) {
      const L = [k * 9.32, 6.75, 0];
      for (const y of [5.3, 1.0, -3.5]) tube(g, [0.6, 0.6, 0.6], L, [k * 10.0, y, 0], 0.05, 3);
      tube(g, [0.6, 0.6, 0.6], L, [0, 5.48, 0], 0.05, 3);
      tube(g, [0.45, 0.45, 0.45], L, [-k * 10.0, -5.5, 0], 0.04, 3); // (and across to the far bottom corner: the throw fills the picture)
    }
  };
  def('holo', holoFn, {
    tintGlow: true,
    glowAnim: 'throb',
    // (FAR: the same builder, its round parts in five sides: sill chords, posts, braces, heads, lens barrels, pods and nozzles.
    //  Left out: the lattice, cable run and clamps, conduits, bands, fins, lens rings, aerials, jet blocks. A hand-made far
    //  version is what lets the engine cut a batch of twenty-eight into squares and draw the far ones light.)
    far: (s) => holoFn(s, NOGLOW(), true),
  });

  // A MARKER BUOY of the course (tinted: its lamps). A drum with a cone at each end and a band round its middle,
  // four vanes of solar cell set into the band, a lamp at the top in a cage of three bars under a cap, a whip aerial
  // off the cap, and a second lamp under it.
  // (FAR, five hundred of them along the course, from 120 m: the drum in six sides, both cones, the gold band, the four vanes
  //  as two through the drum, the lamp's plinth and its cap with the lamp between them (it was a solid post that hid the
  //  lamp, and no band). Left out: the cage bars and the aerial, a few centimetres thick.)
  const beaconB = (s, g, far) => {
    s.surf('metal');
    if (far) s.add(new CylinderGeometry(0.56, 0.56, 1.2, 6, 1, true), P.dark, 0, 0, 0);
    else s.cyl(0.56, 0.56, 1.2, 0, -0.6, 0, P.dark, 8);
    s.cyl(0.24, 0.56, 0.5, 0, 0.6, 0, P.grey, 6);
    s.cyl(0.56, 0.26, 0.45, 0, -1.05, 0, P.grey, 6);
    s.surf('cloth'); // (the band is blanket; the vanes are cells under glass: smooth)
    s.add(new CylinderGeometry(0.62, 0.62, 0.26, far ? 6 : 8, 1, true), P.foil, 0, 0, 0);
    s.surf('paint');
    if (far) for (const a of [0.4, 0.4 + 1.571]) s.add(new BoxGeometry(3.05, 0.1, 0.55), P.solar2, 0, 0, 0, 0, -a, 0);
    else
      for (let i = 0; i < 4; i++) {
        const a = i * 1.571 + 0.4;
        s.add(new BoxGeometry(0.95, 0.1, 0.55), P.solar2, Math.cos(a) * 1.05, 0, Math.sin(a) * 1.05, 0, -a, 0);
      }
    s.surf('metal');
    if (far) s.add(new CylinderGeometry(0.22, 0.22, 0.12, 6, 1, true), P.dark, 0, 1.14, 0);
    else s.cyl(0.22, 0.22, 0.12, 0, 1.08, 0, P.dark, 6);
    if (!far)
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094 + 0.5;
        s.box(0.06, 0.5, 0.06, Math.cos(a) * 0.19, 1.2, Math.sin(a) * 0.19, P.grey);
      }
    s.cyl(0.24, 0.28, 0.1, 0, 1.7, 0, P.dark, 6);
    if (!far) s.box(0.05, 1.0, 0.05, 0.16, 1.8, 0, P.grey);
    g.ball(0.15, 0, 1.45, 0, [3.4, 3.4, 3.4], 1, 1.3, 1, 5);
    g.box(0.24, 0.1, 0.24, 0, -1.15, 0, [3.4, 3.4, 3.4]);
    s.surf(null);
  };
  def('beacon', (s, g) => beaconB(s, g, false), { tintGlow: true, glowAnim: 'throb', far: (s) => beaconB(s, NOGLOW(), true) });
  def(
    'deck',
    (s, g) => {
      // DOCKING BAY SEVEN: the floor under the grid, 1 unit long in Z and stretched to fit, so all that is drawn here is its
      // section (what stands along it at intervals is `deckrib`). The floor slab on its cross beam and four stringers under
      // it; a gutter of dark plate along each edge of the floor; each wall built up of its core, a dark kick plate at its foot,
      // the cladding standing proud above that with a light strip set in, the coping along its top; two service pipes
      // along the outside of each wall and the trunking under them.
      s.surf('metal');
      // (every part is one unit deep and stretched along the bay: their end faces would all lie in the same two planes and
      //  fight, so each is given a depth of its own, a few parts in a thousand apart)
      let dz = 1;
      const D = () => (dz -= 0.0025);
      s.box(150, 3, 1, 0, -5.6, 0, P.panel);
      s.box(154, 1, D(), 0, -6.4, 0, P.dark);
      for (const x of [-50, -20, 20, 50]) {
        s.box(2.4, 0.5, D(), x, -9.4, 0, P.dark);
        s.box(0.6, 2.6, D(), x, -9.0, 0, P.grey);
        s.box(2.4, 0.5, D(), x, -6.9, 0, P.dark);
      }
      for (const k of [-1, 1]) {
        s.box(2.4, 0.12, D(), k * 71.6, -2.6, 0, P.dark);
        s.box(4, 26, D(), k * 75, -5.66, 0, P.hull);
        s.box(0.5, 2.6, D(), k * 72.8, -2.6, 0, P.dark);
        s.box(0.4, 17, D(), k * 72.8, 0.6, 0, P.panel);
        s.box(0.6, 0.6, D(), k * 72.7, 17.6, 0, P.grey);
        s.box(5.2, 1, D(), k * 75, 20.4, 0, P.grey);
        for (const y of [4.5, 7.5]) s.add(zcyl(0.5, 0.5, D(), P.grey, 8), [1, 1, 1], k * 77.45, y, 0);
        s.box(1.2, 1.6, D(), k * 77.6, 1.6, 0, P.dark);
        g.box(0.5, 0.5, D(), k * 72.5, -2.4, 0, G.teal);
        g.box(0.2, 15, 0.02, k * 72.55, 1.6, 0, G.violet);
        // (outside: two strakes of plate along the skin, a lamp line under the coping's lip; underneath, a cable tray each side)
        for (const y of [11.2, 15.4]) s.box(0.14, 0.34, D(), k * 77.06, y, 0, P.panel);
        s.box(0.5, 0.3, D(), k * 77.3, 20.1, 0, P.dark);
        g.box(0.16, 0.1, D(), k * 77.3, 20.02, 0, G.teal);
        s.box(1.6, 0.5, D(), k * 35, -6.9, 0, P.dark);
        s.box(1.2, 0.3, D(), k * 35, -7.2, 0, P.grey);
      }
      // (inside each wall a catwalk along the bay at eight metres: its grating, the toe plate, two rails of the handrail and the
      //  cable tray under it; its brackets and rail posts stand at each frame, deckrib. On the floor two tie-down tracks each side,
      //  dark rails a few centimetres proud of the plate, and between them the dim taxi line the ferries are brought in on.)
      for (const k of [-1, 1]) {
        s.box(1.9, 0.16, D(), k * 70.25, 7.9, 0, P.grey);
        s.box(0.08, 0.32, D(), k * 69.33, 7.9, 0, P.dark);
        for (const y of [8.75, 9.2]) s.box(0.09, 0.09, D(), k * 69.35, y, 0, P.panel);
        s.box(0.9, 0.24, D(), k * 70.6, 7.3, 0, P.dark);
        for (const x of [30, 58]) s.box(0.5, 0.05, D(), k * x, -2.6, 0, P.dark);
        g.box(0.18, 0.02, 0.6, k * 44, -2.58, 0, [0.25, 0.9, 0.75]);
      }
      s.surf(null);
    },
    { lod: false },
  ); // (no far version: no batch of it is ever heavy enough for the engine to draw one (Scatter.buildSteps), and a far one that is never drawn only drifts from the near one)
  def(
    'deckrib',
    (s, g) => {
      // A FRAME OF THE BAY'S WALL, at intervals along it (the deck is one section stretched; this gives it its bays): on the
      // inside a pilaster from the floor to the coping with a floodlamp under its cap looking down on the deck, a bracket
      // carrying the pipes on the outside, and an outrigger strut from the wall's top down to the floor's cross beam.
      s.surf('metal');
      for (const k of [-1, 1]) {
        // the pilaster: an I-section, its two flanges and the web between, the cap, ties across at intervals; gussets at its
        // foot and a band of hazard marking round it, gold and dark
        for (const z of [-1.15, 1.15]) s.box(1.6, 22.4, 0.3, k * 72.0, -2.6, z, P.grey);
        s.box(0.36, 22.4, 2.04, k * 71.6, -2.6, 0, P.grey);
        s.box(2.2, 1.0, 3.0, k * 72.1, 19.8, 0, P.dark);
        for (const y of [3, 10, 16]) s.box(1.8, 0.4, 2.8, k * 72.0, y, 0, P.dark);
        for (const z of [-1.15, 1.15])
          s.add(
            slab(
              [
                [0, -0.15],
                [1.4, -0.15],
                [0, 1.6],
              ],
              0.2,
            ).rotateX(-Math.PI / 2),
            P.dark,
            k * 71.2,
            -2.6,
            z,
            0,
            k > 0 ? Math.PI : 0,
            0,
          );
        for (let i = 0; i < 4; i++) s.box(1.66, 0.4, 2.66, k * 72.0, -2.2 + i * 0.8, 0, i % 2 ? P.dark : P.foil);
        // the catwalk's bracket and its rail post
        bar(s, P.dark, [k * 71.4, 4.6, 0], [k * 69.6, 7.7, 0], 0.22, 0.3);
        s.box(2.3, 0.3, 0.4, k * 70.3, 7.6, 0, P.dark);
        s.box(0.12, 1.4, 0.12, k * 69.35, 8.06, 0, P.panel);
        // the floodlamp under its cap, turned down on the deck: its housing, its yoke, the light in its face
        s.box(0.5, 0.8, 0.5, k * 71.0, 17.7, 0, P.dark);
        s.add(new BoxGeometry(1.5, 0.7, 1.5), P.dark, k * 70.5, 17.4, 0, 0, 0, -k * 0.5);
        g.add(new BoxGeometry(1.1, 0.06, 1.1), [2.6, 2.6, 2.8], k * 70.31, 17.06, 0, 0, 0, -k * 0.5);
        // the pipe bracket and the outrigger
        s.box(2.4, 5.6, 1.6, k * 78.0, 2.6, 0, P.grey);
        for (const y of [4.5, 7.5]) s.add(new TorusGeometry(0.62, 0.14, 4, 8), P.dark, k * 77.45, y, 0);
        bar(s, P.dark, [k * 77, 18, 0], [k * 79.6, 8.4, 0], 0.7, 1.2);
        bar(s, P.dark, [k * 79.2, 2.6, 0], [k * 76.2, -6.0, 0], 0.7, 1.2);
        s.box(1.2, 6.2, 1.4, k * 79.4, 2.4, 0, P.dark);
        // outside the wall, the frame shows: a pilaster of plate up the skin above the pipe bracket, a hull lamp in its housing
        // near the top, a cluster of attitude jets on the corner below the floor
        s.box(1.1, 10.8, 2.0, k * 77.45, 8.6, 0, P.panel);
        s.box(1.3, 0.4, 2.2, k * 77.55, 13.4, 0, P.dark);
        s.box(0.7, 0.8, 0.9, k * 78.25, 17.2, 0, P.dark);
        g.box(0.12, 0.5, 0.6, k * 78.62, 17.35, 0, [2.6, 2.6, 2.8]);
        s.box(1.6, 1.6, 1.6, k * 76.6, -7.2, 0, P.grey); // (up into the wall's foot)
        for (const [dx, dz] of [
          [1, 0],
          [0, 1],
          [0, -1],
        ])
          s.add(new CylinderGeometry(0.22, 0.38, 0.7, 6), P.dark, k * (76.6 + dx * 1.15), -6.4, dz * 1.15, dz * (Math.PI / 2), 0, -k * dx * (Math.PI / 2));
      }
      // UNDER THE FLOOR, a truss across from wall to wall: its bottom chord, a post up into each stringer, a diagonal in each
      // bay, and the end diagonals up to the walls' feet; lamps along the chord looking down
      s.box(130, 0.8, 1.2, 0, -12.6, 0, P.dark);
      for (const x of [-50, -20, 20, 50]) s.box(0.6, 3.3, 0.6, x, -12.0, 0, P.grey);
      for (const [a, b] of [
        [-50, -20],
        [20, 50],
      ]) {
        bar(s, P.grey, [a, -12.0, 0], [b, -9.3, 0], 0.4, 0.4);
        bar(s, P.grey, [-b, -12.0, 0], [-a, -9.3, 0], 0.4, 0.4);
      }
      bar(s, P.grey, [-20, -9.3, 0], [0, -12.0, 0], 0.4, 0.4);
      bar(s, P.grey, [20, -9.3, 0], [0, -12.0, 0], 0.4, 0.4);
      for (const k of [-1, 1]) bar(s, P.dark, [k * 64.6, -12.2, 0], [k * 74.6, -5.4, 0], 0.7, 0.9);
      for (const x of [-35, 0, 35]) {
        s.box(1.0, 0.5, 0.9, x, -13.1, 0, P.grey);
        g.box(0.7, 0.1, 0.6, x, -13.16, 0, [2.6, 2.6, 2.8]);
      }
      s.surf(null);
    },
    { cast: true, lod: false }, // (no far version: no batch of it is ever heavy enough for the engine to draw one (Scatter.buildSteps), and a far one that is never drawn only drifts from the near one)
  );
  def(
    'portal',
    (s, g) => {
      // A FRAME OF THE BAY, over the road. Each leg: its core with angle strips standing proud at the corners, bands of
      // plate at intervals, a plinth where it stands into the wall and a blanketed collar at mid-height, floodlamps on its
      // inner face. Across the top a truss girder: two chords, a post at every bay and a diagonal across each, both faces. Under
      // it the board, framed, hung from the girder on four hangers and lit both ways; lamps in housings along the girder's
      // underside; a red beacon on each top corner.
      s.surf('metal');
      for (const k of [-1, 1]) {
        const x = k * 74;
        s.box(5, 44.1, 5, x, -6, 0, P.hull); // (its head sunk into the girder)
        for (const [a, b] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ])
          s.box(0.7, 44.2, 0.7, x + a * 2.45, -6, b * 2.45, P.panel);
        for (const y of [4, 12, 26, 32]) s.box(5.4, 0.5, 5.4, x, y, 0, P.grey);
        s.box(7, 3.4, 7, x, -2.6, 0, P.dark);
        s.surf('cloth');
        s.box(6.6, 3, 6.6, x, 16, 0, P.foil);
        s.surf('metal');
        for (const y of [8, 22]) {
          s.box(1.0, 1.6, 2.2, x - k * 2.9, y, 0, P.dark);
          g.box(0.2, 1.0, 1.6, x - k * 3.45, y + 0.3, 0, [2.6, 2.6, 2.8]);
        }
        g.ball(0.7, x, 43.8, 0, G.red, 1, 1, 1, 5);
        s.cyl(0.6, 0.8, 0.8, x, 43, 0, P.dark, 6);
      }
      // the girder
      s.box(156, 1.4, 5, 0, 41.6, 0, P.hull);
      s.box(150, 1.4, 5, 0, 38, 0, P.hull);
      for (let x = -66; x <= 66; x += 12) {
        for (const z of [-2.1, 2.1]) {
          s.box(0.9, 2.2, 0.8, x, 39.4, z, P.panel);
          if (x < 66) bar(s, P.grey, [x + 0.4, 39.4, z], [x + 11.6, 41.6, z], 0.5, 0.5);
        }
        s.box(2.6, 0.6, 3.2, x + 6, 37.4, 0, P.dark);
        g.box(2.0, 0.2, 2.4, x + 6, 37.25, 0, G.white);
      }
      // the board, its frame and its hangers
      s.box(60, 9, 3, 0, 28, 0, P.dark);
      for (const z of [-1.6, 1.6]) {
        s.box(61, 0.6, 0.5, 0, 36.6, z, P.grey);
        s.box(61, 0.6, 0.5, 0, 27.8, z, P.grey);
        for (const x of [-30.2, 30.2]) s.box(0.6, 9.4, 0.5, x, 27.8, z, P.grey);
      }
      for (const x of [-24, -8, 8, 24]) s.box(0.3, 1.2, 0.3, x, 37, 0, P.grey);
      g.box(57, 7, 0.3, 0, 29.8, 1.75, G.violet);
      g.box(57, 7, 0.3, 0, 29.8, -1.75, G.teal);
      s.surf(null);
    },
    { cast: true, lod: false }, // (no far version: no batch of it is ever heavy enough for the engine to draw one (Scatter.buildSteps), and a far one that is never drawn only drifts from the near one)
  );
  def(
    'gallery',
    (s, g) => {
      // AN OPEN STAND UNDER A FIELD. (It was a pressurised box: solid side walls, a solid roof and a glazed front, and the
      // crowd inside it could be seen from nowhere but square on. The owner: "why are the audiences in the stands .. encased
      // in solid boxes? .. just add a forcefield protecting them .. they need to be able to see and if I can't see them they
      // are just wasting compute".) Eight rows stepping up and back (where the crowd sits), each riser with its dark kick
      // strip, on a floor slab with its trim; a back wall as the spine. No side walls, no roof, no glass: five slender ribs
      // spring from feet at the front sill and arc up and over to the head of the back wall, each carrying field emitters
      // along its inner face, and between the ribs the FIELD that holds the air in: a faint vault of light with its lines of
      // force, closed at each end by a faint fan. The crowd is seen through it from the front, from both sides and from above.
      const A = 20.6, // the vault: a quarter of an ellipse from the sill (z = 2.2) to the wall's head (z = -18.4, 15 m up)
        B = 14.6,
        Y0 = 0.4,
        Z0 = -18.4,
        arc = (q, o = 0) => [Y0 + (B + o) * Math.sin(q), Z0 + (A + o) * Math.cos(q)];
      s.surf('metal');
      for (let i = 0; i < 8; i++) {
        s.box(44, 1.2, 2.2, 0, i * 1.2, -i * 2.2, i % 2 ? P.hull : P.panel);
        s.box(44, 0.3, 0.12, 0, i * 1.2 + 0.1, -i * 2.2 + 1.12, P.dark);
      }
      s.box(46, 1.4, 22, 0, -1.4, -8.6, P.dark);
      s.box(46.4, 0.4, 22.4, 0, -1.6, -8.6, P.grey);
      // the back wall, its pilasters standing out, a coping along its head with the field's bus bar in it
      s.box(46, 15, 1.2, 0, 0, -18.4, P.dark);
      for (let x = -20; x <= 20; x += 5) s.box(0.8, 15, 0.8, x, 0, -19.3, P.grey);
      s.box(46.6, 0.6, 1.8, 0, 15, -18.5, P.grey);
      g.box(44, 0.12, 0.12, 0, 15.2, -17.7, G.teal);
      // the sill along the front, low (nobody's view is through it), and a low stepped side to each tier
      s.box(46, 0.8, 0.8, 0, -0.2, 2.0, P.grey);
      // each END is closed below the tiers by a raked cheek wall with a straight sloped top, a parapet 0.9 m over the tiers'
      // nosings. (It was a low wall to each tier, eight steps, with the hollow under the tiers open behind them: in the sun
      // that threw a staircase of a shadow across the deck, its teeth crawling as the camera moved, which the owner saw
      // through the field as flicker at the stand's end and reported twice. One straight edge throws one straight shadow.)
      for (const k of [-1, 1]) {
        s.add(
          slab(
            [
              [0, 1.1],
              [2.1, 1.1],
              [10.5, -14.3],
              [10.5, -17.6],
              [0, -17.6],
            ],
            0.3,
          ),
          P.grey,
          k * 22.3,
          0,
          0,
          0,
          0,
          Math.PI / 2,
        );
        bar(s, P.dark, [k * 22.3, 2.16, 1.1], [k * 22.3, 10.56, -14.3], 0.36, 0.12);
      }
      // the five ribs: a box girder in nine straight lengths, a foot bolted to the sill, a collar where it meets the wall;
      // on its inner face an emitter at every other joint (a dark housing, a lens of the field's colour)
      const N = 9;
      for (let x = -22; x <= 22; x += 11) {
        s.box(1.3, 1.5, 1.3, x, -0.2, 2.5, P.dark);
        s.box(1.0, 0.3, 1.0, x, 1.3, 2.5, P.grey);
        s.box(1.1, 1.0, 1.6, x, 14.6, -18.2, P.dark);
        for (let n = 0; n < N; n++) {
          const q0 = (n / N) * (Math.PI / 2),
            q1 = ((n + 1) / N) * (Math.PI / 2),
            a = arc(q0, 0.35),
            b = arc(q1, 0.35);
          bar(s, n % 2 ? P.hull : P.grey, [x, a[0], a[1]], [x, b[0], b[1]], 0.34, 0.55);
          if (n % 2 && n < N - 1) {
            const e = arc(q1, 0.05),
              l = arc(q1, -0.22);
            s.box(0.7, 0.4, 0.7, x, e[0] - 0.2, e[1], P.dark);
            g.ball(0.2, x, l[0], l[1], G.teal, 1, 1, 1, 5);
          }
        }
        // (a strip of light up the rib's lower third, where a driver passes it)
        const f0 = arc(0.03, 0.08),
          f1 = arc(0.42, 0.08);
        bar(g, G.teal, [x, f0[0], f0[1] + 0.25], [x, f1[0], f1[1] + 0.25], 0.08, 0.08);
      }
      // (THE FIELD itself, the vault between the ribs and the fan at each end, is not in this prop: the kit's glow is opaque. It is
      //  light added over each stand by props/standfield.js: see afterScatter.)
      // downlights for the crowd under the wall's head, and a mast on it with its lamp
      for (let x = -18; x <= 18; x += 9) {
        s.box(2.6, 0.3, 1.2, x, 14.5, -17.4, P.dark);
        g.box(2.2, 0.1, 0.8, x, 14.42, -17.4, G.white);
      }
      for (const k of [-1, 1]) {
        s.box(0.8, 0.6, 0.8, k * 22.4, 15.6, -18.4, P.dark);
        g.box(0.5, 0.2, 0.5, k * 22.4, 16.2, -18.4, G.red);
      }
      s.cyl(0.12, 0.16, 5, 0, 15.6, -18.4, P.dark, 6);
      g.ball(0.3, 0, 20.8, -18.4, G.white, 1, 1, 1, 5);
      s.surf(null);
    },
    { cast: true },
  );
  def(
    'gantry',
    (s, g) => {
      // THE START GATE (stretched across the road's width where it stands). Two towers of lattice: four chords, a batten
      // every two metres and a diagonal across each face of every bay, a foot plate bolted down, a cap, and on the cap a pole
      // with its lamp; a light strip down the inner face of each, and the cable up it in a conduit. Across the top two box
      // girders, and between them the board of light in its frame; under the board the five starting lamps in their hood.
      s.surf('metal');
      const c = 1.1;
      for (const k of [-1, 1]) {
        const x = k * 12.5;
        s.box(3.6, 0.5, 3.6, x, 0, 0, P.dark);
        for (const a of [-c, c]) for (const b of [-c, c]) s.box(0.36, 15.5, 0.36, x + a, 0.5, b, P.hull);
        for (let y = 2; y <= 14; y += 2) {
          for (const b of [-c, c]) {
            s.box(2 * c, 0.24, 0.24, x, y, b, P.panel);
            s.box(0.24, 0.24, 2 * c, x + b, y, 0, P.panel);
          }
          if (y < 14) {
            const f = (y / 2) % 2 ? 1 : -1;
            for (const b of [-c, c]) {
              bar(s, P.grey, [x - c * f, y, b], [x + c * f, y + 2, b], 0.14, 0.14);
              bar(s, P.grey, [x + b, y, -c * f], [x + b, y + 2, c * f], 0.14, 0.14);
            }
          }
        }
        s.box(3.0, 0.8, 3.0, x, 15.6, 0, P.dark);
        s.cyl(0.12, 0.12, 5, x, 16.4, 0, P.grey, 5);
        s.cyl(0.3, 0.35, 0.3, x, 21.2, 0, P.dark, 6);
        g.ball(0.45, x, 21.9, 0, G.red, 1, 1, 1, 5);
        g.box(0.3, 9, 0.3, x - k * (c + 0.2), 2, 0, G.teal);
        s.box(0.4, 12, 0.4, x + k * (c + 0.25), 0.5, c * 0.6, P.dark);
      }
      // the girders and the board
      for (const y of [10.4, 14.2]) {
        s.box(27, 1.0, 1.4, 0, y, 0, P.dark);
        s.box(27.4, 0.2, 1.8, 0, y + (y > 12 ? 1.0 : -0.2), 0, P.grey);
      }
      s.box(25, 2.8, 0.5, 0, 11.4, 0, P.black);
      for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) g.box(2.0, 1.3, 0.62, -11.5 + i * 2.09, 11.5 + j * 1.4, 0, [1.8, 1.9, 2.6]);
      // the starting lamps
      s.box(9.6, 1.6, 1.6, 0, 8.8, 0, P.dark);
      s.box(10, 0.3, 2.2, 0, 10.1, 0, P.grey);
      for (let i = -2; i <= 2; i++) {
        s.add(new CylinderGeometry(0.62, 0.62, 1.8, 8), P.grey, i * 1.8, 9.6, 0, Math.PI / 2, 0, 0);
        for (const z of [-0.91, 0.91]) g.add(new CircleGeometry(0.5, 8), G.red, i * 1.8, 9.6, z, 0, z < 0 ? Math.PI : 0, 0);
      }
      s.surf(null);
    },
    { cast: true },
  );
  // (FAR, r14: twenty of them, 115,000 triangles, is a heavy batch after all (twelve or more and 60,000 triangles), so the
  //  engine draws a far version beyond 900 m when there is one. The same plate, blankets, rims, frames, stringers, stiffeners
  //  and dark panes; the lit ones are the glow's, drawn as before. Left out: hoods, sills, mullions, window frames, conduits,
  //  deck figures, the service pipes and their clamps; the ports in six sides.)
  const ringPanelB = (s, g, far) => {
    // ONE PLATE OF THE RING'S DRUM: X along the rim, Y up the wall, +Z towards the hub. (Forty metres wide exactly, so that
    // one meets the next edge to edge.) Its plate between a rim girder top and bottom, each in its blanket; on the inside the
    // windows of the habitat in their frames, two light strips along it and the frame at its middle; on the outside the
    // structure: the middle frame and two more, stiffeners across every fifteen metres, rows of ports, and two service
    // pipes along it in their clamps. An edge frame at each end, where it is bolted to the next.
    s.surf('metal');
    // (no two faces of it flush and overlapping: each part either sunk into the next or standing proud of it)
    s.box(39.9, 92, 3, 0, -46, -4.6, P.hull);
    s.surf('cloth');
    s.box(39.8, 5, 5, 0, 45.95, -4.2, P.foil);
    s.box(39.8, 5, 5, 0, -50.95, -4.2, P.foil);
    s.surf('metal');
    for (const y of [46, -46]) s.box(39.7, 0.8, 5.6, 0, y - 0.4, -4.2, P.grey);
    s.box(3, 91.8, 5, 0, -45.9, -4.4, P.grey);
    for (const x of [-19.8, 19.8]) s.box(0.5, 91.8, 3.8, x, -45.9, -4.6, P.grey); // (the edge frames, the proudest at each end)
    // the inside: windows in their frames, the light strips
    // (THE INSIDE, as the road sees it, 12 December: it was a white plate with four columns of lit squares. Now the habitat's
    //  structure shows through its skin: the ring frames round the drum at every deck, between the rows of windows, and the
    //  stringers up it, standing 0.4 proud, a marker lamp where they cross; each window under its hood and on its sill, split
    //  by a mullion, some of them dark; a service conduit under each frame in its clips; and each deck's number painted
    //  beside the middle frame in this fleet's own figures (stroke glyphs: see `glyph`), with its lamp.)
    for (const x of [-14, -7, 7, 14])
      for (let y = -37; y <= 35; y += 9) {
        if (!far) {
          s.box(4.6, 0.3, 0.9, x, y + 1.3, -3.0, P.grey); // (the hood)
          s.box(4.4, 0.22, 0.6, x, y - 1.52, -3.0, P.grey); // (the sill)
        }
        // (r14: the window's frame, mullion, transom and glass are a decal on the plate's face, its lit panes a glow decal over
        //  it: 4 triangles for 36; the hood and sill stand proud and stay)
        s.decal('window', 3.9, 2.5, x, y, -3.1, { col: P.dark });
        if ((x + y) % 4) g.decal('windowlit', 3.9, 2.5, x, y, -3.1, { col: (x * y) % 5 ? G.warm : G.teal, lift: 0.03, window: false });
      }
    for (let y = -41.5; y <= 40; y += 9) {
      s.box(39.4, 0.7, 0.42, 0, y - 0.35, -2.96, P.panel); // (the ring frame)
      if (far) continue;
      s.add(new CylinderGeometry(0.16, 0.16, 39.2, 6), P.grey, 0, y - 0.5, -2.62, 0, 0, Math.PI / 2); // (the conduit under it, hard up against it)
      for (const x of [-17, -10.5, -3.5, 3.5, 10.5, 17]) g.box(0.24, 0.24, 0.12, x, y - 0.12, -2.72, (y * 3 + x) % 2 ? G.teal : G.gold);
    }
    for (const x of [-17.25, -10.5, -3.5, 3.5, 10.5, 17.25]) s.box(0.6, 89.8, 0.34, x, -44.9, -2.98, P.panel); // (the stringers)
    s.surf('paint');
    if (!far) for (let i = 0; i < 9; i++) glyph(s, i + 1, 2.25, -37 + i * 9 - 1.1, -3.08, 2.0, 0xd8dcea);
    s.surf('metal');
    for (let i = 0; i < 9; i++) g.box(0.3, 0.3, 0.2, 2.25, -37 + i * 9 + 1.25, -3.0, G.white);
    g.box(39.6, 0.6, 0.4, 0, 43, -2.9, G.violet);
    g.box(39.6, 0.6, 0.4, 0, -45.5, -2.9, G.violet);
    // the outside: frames, stiffeners, ports, pipes
    for (const x of [-13.5, 13.5]) s.box(1.6, 91.6, 1.5, x, -45.8, -6.7, P.grey);
    for (let y = -30; y <= 30; y += 15) s.box(39.4, 0.8, 1.06, 0, y - 0.4, -6.53, P.panel);
    for (const y of [-22, -7, 8, 23])
      for (const x of [-17, -9, -4.5, 4.5, 9, 17]) {
        s.add(new CylinderGeometry(0.9, 0.9, 0.5, far ? 6 : 8), P.dark, x, y, -6.2, Math.PI / 2, 0, 0);
        g.add(new CircleGeometry(0.62, 8), (x * y) % 3 ? G.warm : G.teal, x, y, -6.47, 0, Math.PI, 0);
      }
    // (r12, STA-5, looked at again from the seat and from above: from the road inside the drum its outside is hardly seen; from
    //  the climb out of the Ring and the Zero-G Tube it is, a dark wall with a few dots of light, the plate in its own
    //  shadow. Now the habitat shows on the outside too: four rows of cabin windows between the stiffeners, each a dark
    //  frame and its pane, one in four unlit; a light strip along the plate under each rim; and at the ends of every
    //  stiffener a marker lamp, red and green as the ring turns, so the drum reads as a lived-in wheel from a distance.)
    [-26.5, -11.5, 3.5, 18.5].forEach((y, j) =>
      [-15.5, -11, -6.5, 6.5, 11, 15.5].forEach((x, i) => {
        // (r14: frame and pane as decals on the outer face, 4 triangles for 24)
        s.decal('window', 2.6, 1.8, x, y, -6.1, { n: [0, 0, -1], col: P.dark });
        if ((i * 5 + j * 3) % 4 !== 1)
          g.decal('windowlit', 2.6, 1.8, x, y, -6.1, { n: [0, 0, -1], col: (i + j) % 3 ? G.warm : G.teal, lift: 0.03, window: false });
      }),
    );
    g.box(39.4, 0.5, 0.3, 0, 41.8, -6.28, G.teal);
    g.box(39.4, 0.5, 0.3, 0, -44.3, -6.28, G.teal);
    for (let y = -30; y <= 30; y += 15) for (const k of [-1, 1]) g.box(0.5, 0.5, 0.3, k * 18.6, y - 0.25, -7.15, k > 0 ? G.green : G.red);
    for (const y of far ? [] : [33, 36]) {
      s.add(new CylinderGeometry(0.55, 0.55, 40, 8), P.panel, 0, y, -7.0, 0, 0, Math.PI / 2);
      for (const x of [-16, -6, 6, 16]) s.box(0.6, 1.6, 1.2, x, y - 0.8, -6.6, P.dark);
    }
    s.surf(null);
  };
  def('ringpanel', (s, g) => ringPanelB(s, g, false), { cast: true, far: (s) => ringPanelB(s, NOGLOW(), true) });
  def(
    'ringend',
    (s, g) => {
      // THE BULKHEAD AT A FREE END OF THE RING'S DRUM (r11). X out of the drum's end (along the rim, away from the plate), Y up,
      // Z across the wall (centred on the plate's skin). A column of plate 4.4 wide and 8 deep the full height and past the
      // rims, its inner face 10 cm into the plate's edge frame; its corners in angle; a frame round it at every deck of the
      // habitat (every 9 m, as inside), standing proud; on its end face a run of marker lamps up it in hoods, red over amber,
      // between two conduits in clamps; a cap plate top and bottom over the blankets, a beacon on the top one.
      s.surf('metal');
      s.box(4.4, 104, 8, 0, -52, 0, P.panel);
      for (const a of [-2.2, 2.2]) for (const b of [-4, 4]) s.box(0.7, 103.6, 0.7, a, -51.8, b, P.grey); // (the corner angles)
      for (let y = -45.5; y <= 46; y += 9) s.box(4.9, 0.9, 8.5, 0, y, 0, P.grey); // (a frame at every deck)
      s.box(5.2, 1.2, 9.2, 0, 52, 0, P.dark);
      s.box(5.2, 1.2, 9.2, 0, -53.2, 0, P.dark);
      for (const zc of [-2.4, 2.4]) {
        s.add(new CylinderGeometry(0.3, 0.3, 102, 6), P.dark, 2.75, 0, zc);
        for (let y = -41; y <= 41; y += 9) s.box(0.5, 0.6, 0.9, 2.7, y, zc, P.grey);
      }
      for (let y = -40; y <= 41; y += 9) {
        s.box(0.5, 1.1, 1.1, 2.5, y - 0.55, 0, P.dark); // (the lamp's hood)
        g.box(0.2, 0.7, 0.7, 2.8, y - 0.35, 0, y > 0 ? G.red : G.gold);
      }
      s.cyl(0.25, 0.3, 3, 0, 53.2, 0, P.dark, 6);
      g.ball(0.5, 0, 56.6, 0, G.red, 1, 1, 1, 5);
      s.surf(null);
    },
    { cast: true, lod: false }, // (two of them: no far version)
  );
  def('spoke', (s, g) => {
    // A SPOKE of the Ring, 1 unit long in Z and stretched from the hub to the drum: the pressure tube, four stringers standing
    // proud on its quarters, a walkway plate along one side with its handrail, a conduit along the other, and the dashed line
    // of light along its top.
    s.surf('metal');
    s.add(zcyl(2.6, 2.6, 1, P.grey, 12), [1, 1, 1], 0, 0, 0.5);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.5708 + 0.785;
      s.add(new BoxGeometry(0.7, 0.7, 1), P.panel, Math.cos(a) * 2.6, Math.sin(a) * 2.6, 0.5, 0, 0, a);
    }
    s.box(2.0, 0.2, 1, 3.2, -0.1, 0.5, P.dark);
    s.add(zcyl(0.1, 0.1, 1, P.foil, 4), [1, 1, 1], 4.1, 1.1, 0.5);
    s.add(zcyl(0.45, 0.45, 1, P.panel, 6), [1, 1, 1], -2.95, 0.4, 0.5);
    for (let i = 0; i < 6; i++) g.box(0.6, 0.6, 0.012, 0, 2.62, 0.1 + i * 0.16, G.teal);
    // (what stands along it at intervals is drawn as thin slices of the unit length, so that stretched they are the right
    //  size: a frame round the tube every eighth of its length, standing proud of the stringers; the walkway's stanchions;
    //  the conduit's clamps. A spoke a hundred and fifty metres long has its frames a metre deep every nineteen metres.)
    for (let i = 1; i < 8; i++) {
      const z = i / 8;
      s.add(zcyl(3.15, 3.15, 0.007, P.dark, 12), [1, 1, 1], 0, 0, z);
      s.add(zcyl(3.4, 3.4, 0.0025, P.grey, 12), [1, 1, 1], 0, 0, z); // (its flange, standing out past the ring)
      s.box(0.9, 0.9, 0.004, -2.95, -0.05, z, P.dark);
      for (const k of [-1, 1]) g.box(0.3, 0.45, 0.003, k * 3.44, -0.22, z, G.gold); // (marker lamps on the flange, each side)
    }
    // (the pressure tube in its runs of plate between the frames, white and grey by turns, standing 6 cm proud of the core)
    for (let i = 0; i < 8; i++) s.add(zcyl(2.66, 2.66, 1 / 8 - 0.012, i % 2 ? P.hull : P.panel, 12), [1, 1, 1], 0, 0, (i + 0.5) / 8);
    for (let i = 0; i <= 24; i++) s.box(0.14, 1.1, 0.0016, 4.1, 0.05, 0.01 + i * 0.04, P.grey); // (the handrail's stanchions)
    s.surf(null);
  });
  def(
    'hub',
    (s, g) => {
      // THE HUB of the Ring: its shell plated in zones between frames, the blanketed band round its equator with the lit
      // windows above and below it, four radiators standing off its flanks on their struts; the spindle up and down from it,
      // ringed every eight metres, a docking collar where each meets the shell; the aerials on top, and the beacon.
      s.surf('metal');
      s.ball(34, 0, 0, 0, P.hull, 1, 1.5, 1, 16, P.panel);
      for (const y of [-40, -25, 25, 40]) {
        const r = 34 * Math.sqrt(1 - (y / 51) ** 2);
        s.add(new TorusGeometry(r + 0.2, 0.5, 4, 24), P.panel, 0, y, 0, Math.PI / 2, 0, 0);
      }
      s.surf('cloth');
      s.cyl(36, 36, 5, 0, -2.5, 0, P.foil, 20);
      s.surf('metal');
      for (const y of [2.5, -2.5]) s.add(new TorusGeometry(36, 0.5, 4, 24), P.grey, 0, y, 0, Math.PI / 2, 0, 0);
      g.cyl(34.6, 34.6, 1.2, 0, 4.2, 0, G.teal, 20);
      g.cyl(34.6, 34.6, 1.2, 0, -5.6, 0, G.violet, 20);
      for (let i = 0; i < 4; i++) {
        const a = i * 1.5708 + 0.4,
          c = Math.cos(a),
          n = Math.sin(a);
        for (const y of [-8, 8]) tube(s, P.grey, [c * 30, y, n * 30], [c * 41, y, n * 41], 0.5, 6);
        s.add(new BoxGeometry(0.6, 34, 14), P.hull, c * 41.5, 0, n * 41.5, 0, -a, 0);
        for (let j = -2; j <= 2; j++) s.add(new BoxGeometry(0.9, 34.4, 0.4), P.panel, c * 41.5 - n * j * 2.8, 0, n * 41.5 + c * j * 2.8, 0, -a, 0);
      }
      for (const k of [-1, 1]) {
        s.cyl(10, 11, 3, 0, k > 0 ? 48 : -51, 0, P.grey, 14);
        s.cyl(k > 0 ? 8 : 3, k > 0 ? 3 : 8, 46, 0, k > 0 ? 22 : -68, 0, P.grey, 10);
        for (const y of [54, 60, 66]) {
          const r = 8 - ((y - 22) / 46) * 5;
          s.add(new TorusGeometry(r + 0.3, 0.35, 4, 12), P.panel, 0, k * y, 0, Math.PI / 2, 0, 0);
        }
      }
      for (const [x, z, h] of [
        [1.6, 0, 9],
        [-1.2, 1.2, 6],
      ])
        s.cyl(0.15, 0.2, h, x, 68, z, P.grey, 4);
      g.ball(2, 0, 69, 0, G.red, 1, 1, 1, 6);
      s.surf(null);
    },
    { cast: true },
  );
  // A FREIGHTER under way, bow to +Z. Her spine a box girder, its chords and the diagonals down its sides; slung on it two
  // tiers of containers each side, each with its ribs and its end frame, held by clamp bars; forward the crew can, turned,
  // with its windows lit and the bridge's band of glass, a docking port on its nose; aft the drive: the reactor drum in
  // its frames, radiators fanned out from it top and bottom, and three engine bells with their throats alight. Running
  // lights, and the beacon on the spine.
  // (FAR, at 350 m: it was six great blocks of two colours where she carries twenty-eight containers of six. Now every
  //  container is there in its own colour, the clamp bars over them, the spine, the crew can with its three frames as bands,
  //  its cone, the port on her nose and the bridge's dark band, the drive drum and its frames as bands, both radiators and all
  //  three bells. Left out: the spine's posts and diagonals (behind the containers), ribs, end frames, side clamps, ports,
  //  the lamps.)
  const freighterB = (s, g, far) => {
    s.surf('metal');
    s.box(14, 1.2, 116, 0, -1.2, 0, P.grey);
    s.box(14, 1.2, 116, 0, -10, 0, P.grey);
    if (!far)
      for (const k of [-1, 1]) {
        for (let z = -54; z < 54; z += 12) {
          s.box(0.8, 7.6, 0.8, k * 6.6, -8.8, z, P.panel);
          bar(s, P.panel, [k * 6.6, -8.8, z + 0.4], [k * 6.6, -1.2, z + 11.6], 0.5, 0.5);
        }
      }
    s.box(11, 7.6, 116, 0, -8.8, 0, P.dark);
    // the containers
    for (let z = -36; z <= 30; z += 11)
      for (const k of [-1, 1])
        for (let j = 0; j < 2; j++) {
          const col = CARGO[Math.abs(z + j * 5 + k * 3) % 6],
            x = k * 11.5,
            y = -7.4 + j * 7.4;
          s.surf('paint');
          s.box(9, 7, 10, x, y, z, col);
          s.surf('metal');
          if (far) continue;
          // (Z-FIGHTING A KILOMETRE OFF, seen by the owner as container ends flickering between colours: each end had a dark plate
          //  standing 10 cm in front of the container's coloured end face. This far away the depth buffer cannot tell 10 cm
          //  apart (near plane 0.6 m, far 90 km: about 10 cm at 1 km, 40 cm at 2 km), so the two took turns. The dark frame is a
          //  collar round the container's end now, 10 cm short of it: nothing lies in front of the end face.)
          for (const e of [-1, 1]) s.box(9.2, 7.2, 0.4, x, y - 0.1, z + e * 4.7, P.dark);
          // (r15: the three posts down its outer side are geometry again. Round 14 had made them a 'ribs' decal, the side finely
          //  corrugated, which is not seen past about 30 m: from the road the sides read plain (the review of round 14, F4))
          for (const q of [-2.5, 0, 2.5]) s.box(0.25, 6.6, 0.3, x + k * 4.55, y + 0.2, z + q, col);
        }
    for (let z = -36; z <= 30; z += 11) {
      s.box(32, 0.6, 1.0, 0, 6.8, z, P.grey);
      if (!far) for (const k of [-1, 1]) s.box(0.6, 6.8, 1.0, k * 6.8, 0, z, P.grey);
    }
    // the crew can, the bridge, the port on her nose
    const CAN = [43, 52, 61],
      DRV = [-53, -60, -67];
    if (far) {
      const q = new Geo();
      zbands(
        q,
        8.08,
        cutBands(
          41,
          63,
          P.hull,
          CAN.map((z) => [z, 0.7, P.panel]),
        ),
        12,
      );
      q.add(new CircleGeometry(8.08, 12), P.hull, 0, 0, 41, 0, Math.PI, 0);
      s.add(q.build(), [1, 1, 1], 0, -4, 0);
    } else {
      s.add(zcyl(8, 8, 22, P.hull, 14), [1, 1, 1], 0, -4, 52);
      for (const z of CAN) s.add(zcyl(8.3, 8.3, 0.7, P.panel, 14), [1, 1, 1], 0, -4, z);
    }
    s.add(zcyl(4.6, 8, 5, P.panel, far ? 12 : 14), [1, 1, 1], 0, -4, 65.5);
    s.add(zcyl(4.4, 4.6, 1.6, P.grey, far ? 10 : 12), [1, 1, 1], 0, -4, 68.8);
    if (!far) s.add(new TorusGeometry(4.3, 0.3, 4, 12), P.dark, 0, -4, 69.7);
    for (let i = -3; i <= 3; i++) {
      const a = Math.PI / 2 + i * 0.16;
      s.add(new BoxGeometry(2.0, 0.4, i % 2 ? 1.6 : 1.52), P.dark, Math.cos(a) * 7.95, -4 + Math.sin(a) * 7.95, 60.5, 0, 0, a - Math.PI / 2); // (neighbours overlap: their ends not in one plane)
      g.add(new BoxGeometry(1.7, 0.2, 1.3), G.warm, Math.cos(a) * 8.1, -4 + Math.sin(a) * 8.1, 60.5, 0, 0, a - Math.PI / 2);
    }
    if (!far) for (const a of [0.2, Math.PI - 0.2, -0.3, Math.PI + 0.3]) for (const z of [45, 48, 55]) port(s, g, 7.9, a, z, 1.0, 1.2, G.warm);
    // the drive
    if (far) {
      const q = new Geo();
      zbands(
        q,
        10.1,
        cutBands(
          -69,
          -51,
          P.dark,
          DRV.map((z) => [z, 0.8, P.grey]),
        ),
        12,
      );
      q.add(new CircleGeometry(10.1, 12), P.dark, 0, 0, -51, 0, 0, 0);
      s.add(q.build(), [1, 1, 1], 0, -4, 0);
    } else {
      s.add(zcyl(10, 10, 18, P.dark, 14), [1, 1, 1], 0, -4, -60);
      for (const z of DRV) s.add(zcyl(10.4, 10.4, 0.8, P.grey, 14), [1, 1, 1], 0, -4, z);
    }
    for (const k of [-1, 1]) {
      s.add(new BoxGeometry(0.5, 22, 14), P.hull, 0, -4 + k * 21, -60);
      if (far) continue;
      for (const z of [-66, -60, -54]) s.box(1.0, 22.4, 0.4, 0, -4 + k * 21 - 11.2, z, P.panel);
      tube(s, P.grey, [0, -4 + k * 9.6, -60], [0, -4 + k * 10.2, -60], 1.2, 6);
    }
    s.add(new CircleGeometry(10, far ? 12 : 14), P.grey, 0, -4, -69.02, 0, Math.PI, 0);
    for (const [x, y] of [
      [0, 1.2],
      [-5.2, -7.6],
      [5.2, -7.6],
    ])
      bell(s, g, [x, y - 4 * 0, -69], 3.6, 6, G.teal, P.dark, far ? 10 : 12, far);
    // the lights
    if (!far) for (const k of [-1, 1]) lamp(s, g, k * 7.0, -0.1, 40, k > 0 ? G.green : G.red, 0.6);
    if (far) rod3(s, P.grey, [0, 0, -30], [0, 5, -30], 0.3);
    else tube(s, P.grey, [0, 0, -30], [0, 5, -30], 0.15, 4);
    g.ball(0.5, 0, 5.4, -30, G.red, 1, 1, 1, 5);
    s.surf(null);
  };
  def('freighter', (s, g) => freighterB(s, g, false), { far: (s) => freighterB(s, NOGLOW(), true) }); // (no shadow: it floats in open space and its shadow falls on nothing: the frame check of 12 December found the shadow passes drew it for nobody)
  // A CAPITAL SHIP ON THE SLIP, axis along Z, hollow down the middle (the road runs through her). Her keel a box girder (two
  // chords, posts and diagonals), the spine along her top the same, lighter; her frames every thirty-six metres, each a ring of
  // I-section (two flanges and the web between), and the stringers already run fore and aft through them at sixteen places
  // round her; plating going on in curved runs of plate between some of the frames, the runs stepped where the plates
  // overlap; her forward section finished, as she will be: her skin closed in sixteen planes, a violet belt round it with the
  // teal light-line, a row of amber ports each side and her name-board lamp; two work gantries across her, each a lattice tower
  // each side and the girder over her with its trolley and the hoist line down to the plate it is setting; the welders' lights
  // here and there on the plates; and at her stern the two drive pods already fitted, each with its bell.
  // (FAR, from 900 m: the same builder. Frames, stringers, keel and spine chords, the plating runs, the finished section and its
  //  belt, the gantries' towers as posts, the drives. Left out: the keel's posts and diagonals, the spine's posts, the gantries'
  //  lacing, lamps and trolley, the ports' frames.)
  const capitalB = (s, g, far) => {
    s.surf('metal');
    const RS = far ? 20 : 32;
    for (const y of [-62, -70]) s.box(9, 1.6, 420, 0, y, 0, P.grey);
    if (!far)
      for (let z = -204; z < 204; z += 12)
        for (const k of [-1, 1]) {
          s.box(0.8, 6.4, 0.8, k * 4.2, -68.4, z, P.panel);
          bar(s, P.panel, [k * 4.2, -68.4, z + 0.4], [k * 4.2, -62, z + 11.6], 0.5, 0.5);
        }
    s.box(5, 1.2, 420, 0, 56, 0, P.grey);
    s.box(5, 1.2, 420, 0, 60, 0, P.grey);
    if (!far) for (let z = -204; z < 204; z += 18) for (const k of [-1, 1]) s.box(0.5, 2.8, 0.5, k * 2.3, 57.2, z, P.panel);
    // the stringers, fore and aft through the frames (none across the keel and spine, which carry their own)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + Math.PI / 16;
      if (Math.abs(Math.sin(a)) > 0.96) continue;
      s.add(new BoxGeometry(1.0, 1.6, 400), P.dark, Math.cos(a) * 58.4, Math.sin(a) * 58.4, -10, 0, 0, a + Math.PI / 2);
    }
    for (let i = 0; i < 12; i++) {
      const z = -198 + i * 36;
      if (i < 11) {
        s.add(new TorusGeometry(60, 0.9, 3, RS), P.panel, 0, 0, z - 1.2);
        s.add(new TorusGeometry(60, 0.9, 3, RS), P.panel, 0, 0, z + 1.2);
        s.add(new TorusGeometry(57.6, 1.2, 3, RS), P.grey, 0, 0, z);
        g.ball(1.1, 0, 61.6, z, G.gold, 1, 1, 1, 4);
      }
      // plating, in runs between this frame and the next, round part of her
      if (i < 10 && i % 3 !== 1) {
        const a0 = i % 2 ? -0.5 : 3.64,
          n = 3 + (i % 4);
        for (let j = 0; j < n; j++) {
          const a = a0 + j * 0.26,
            c = Math.cos(a),
            sn = Math.sin(a);
          s.add(new BoxGeometry(1.2, 15.6, 35.2), j % 2 ? P.hull : P.panel, c * (59 + (j % 2) * 0.5), sn * (59 + (j % 2) * 0.5), z + 18, 0, 0, a);
        }
        const a = a0 + n * 0.13;
        g.box(0.9, 0.9, 0.9, Math.cos(a) * 60.4, Math.sin(a) * 60.4, z + 10 + (i % 3) * 6, G.white);
      }
    }
    // her forward section, finished: the skin closed in sixteen planes from the last frame to her bow ring, the belt, the ports
    {
      // (open at both ends: the road runs through her. The skin is a tube of sixteen planes, outside and in: the inside a second
      //  tube a metre and a half within, its faces turned inward, so that from the road her finished section has a wall and not
      //  the backs of her plates)
      const tubeZ = (r, z0, z1, inward) => {
        const geo = new CylinderGeometry(r, r, z1 - z0, 16, 1, true);
        geo.rotateX(Math.PI / 2);
        geo.rotateZ(Math.PI / 16);
        if (inward) {
          const ix = geo.index.array,
            nr = geo.attributes.normal.array;
          for (let k = 0; k < ix.length; k += 3) [ix[k + 1], ix[k + 2]] = [ix[k + 2], ix[k + 1]];
          for (let k = 0; k < nr.length; k++) nr[k] = -nr[k];
        }
        return geo;
      };
      s.add(tubeZ(61.2, 162, 204, false), P.hull, 0, 0, 183);
      s.add(tubeZ(59.7, 162, 204, true), P.grey, 0, 0, 183);
      s.surf('paint');
      s.add(tubeZ(61.45, 176, 186, false), P.violet, 0, 0, 181); // (its flat faces 25 cm proud of the skin's: a tube of sixteen planes lies at 0.98 of its radius in the middle of each)
      s.surf('metal');
      for (const k of [-1, 1]) {
        g.box(0.3, 0.5, 9.6, k * 60.4, -0.25, 181, G.teal);
        for (let z = 166; z < 202; z += 4.5) {
          if (z > 174 && z < 188) continue;
          // (on the plane of the skin that faces square out to each side, 60.02 out: it reaches 11.9 m up and down. r14 decals: the
          //  frame box and the lit pane box are a 'window' decal and a 'windowlit' over it)
          s.decal('window', 2.4, 1.6, k * 60.02, 5.1, z, { n: [k, 0, 0], col: P.dark });
          g.decal('windowlit', 2.4, 1.6, k * 60.02, 5.1, z, { n: [k, 0, 0], col: G.warm, lift: 0.03, window: false });
        }
      }
      s.add(new TorusGeometry(61.6, 1.4, far ? 3 : 4, 16), P.grey, 0, 0, 204, 0, 0, Math.PI / 16); // (the bow ring)
    }
    // the work gantries: a lattice tower each side, the girder over her, its trolley and the hoist line to the plate it sets
    for (const z of [-90, 54]) {
      s.box(132, 2.2, 3, 0, 63, z, P.dark);
      for (const k of [-1, 1]) {
        const x = k * 64.5;
        if (far) s.box(3, 128, 3, x, -64, z, P.dark);
        else {
          for (const dz of [-1.3, 1.3]) s.box(0.7, 128, 0.7, x, -64, z + dz, P.dark);
          for (let y = -62; y < 62; y += 12) {
            bar(s, P.grey, [x, y, z - 1.3], [x, y + 12, z + 1.3], 0.3, 0.3);
            s.box(0.3, 0.3, 2.6, x, y, z, P.grey);
          }
        }
      }
      if (!far) {
        for (let x = -50; x <= 50; x += 25) lamp(s, g, x, 62.7, z, G.warm, 1.4);
        const tx = z < 0 ? -22 : 30;
        s.box(6, 2.4, 4.2, tx, 60.6, z, P.grey); // the trolley
        // its hoist line, down to the spreader and the plate it is setting on her back, lying to her curve a metre over it
        const yt = Math.sqrt(61 * 61 - tx * tx) + 1.6;
        tube(s, P.black, [tx, 60.6, z], [tx, yt + 0.9, z], 0.12, 4);
        s.box(2.4, 0.5, 1.2, tx, yt + 0.5, z, P.foil);
        s.add(new BoxGeometry(12, 1.0, 15.6), P.hull, tx, yt, z, 0, 0, -Math.atan2(tx, yt));
      }
    }
    for (const k of [-1, 1]) {
      s.add(zcyl(14, 19, 54, P.dark, far ? 10 : 14), [1, 1, 1], k * 46, -40, -238);
      if (!far) for (const z of [-222, -238, -254]) s.add(zcyl(19.6 - (z + 254) * 0.09, 19.6 - (z + 254) * 0.09, 1.2, P.grey, 14), [1, 1, 1], k * 46, -40, z);
      bell(s, g, [k * 46, -40, -265], 13, 14, G.violet, P.dark, far ? 10 : 14, far);
      bar(s, P.grey, [k * 46 * 0.6, -40 * 0.6, -228], [k * 32, -54, -228], 3, 3);
      bar(s, P.grey, [k * 40, -48, -225], [k * 6, -64, -204], 2.4, 2.4);
    }
    s.surf(null);
  };
  def('capital', (s, g) => capitalB(s, g, false), { cast: true, far: (s) => capitalB(s, NOGLOW(), true) });
  def(
    'saucer',
    (s, g) => {
      // VISITORS. They brought their own stand. A turned hull (a lens: its upper deck flat, its underside swelling to the
      // emitter), seams in rings and eight strakes on its underside, its rim standing out in its gold blanket with a ring of
      // running lamps set into it; on the deck four tiers stepped up from the front, each a block with a lit nosing, a seat-back
      // along its rear in the visitors' colours and two aisles marked down through them, cheeks at the ends; the back wall, and
      // over the top tiers a light canopy on two masts with its lamps looking down on the seats and its lit edge; a coaming round
      // the deck and a two-rail balustrade on posts; under it the emitter ring it hovers on, lit, and three pads folded up.
      // (The crowd stands on the four tiers: `seats.saucer` in StarfallScenery: tops at 1.1 m a tier, 2 m deep, 28 m wide.)
      s.surf('metal');
      const prof = [
        [0.01, -8.2],
        [4.5, -8.0],
        [9, -6.8],
        [14, -4.8],
        [18.6, -2.6],
        [19.2, -1.6],
        [18.6, -0.5],
        [14, -0.1],
        [6, 0],
        [0.01, 0],
      ];
      s.add(
        new LatheGeometry(
          prof.map(([r, y]) => new Vector2(r, y)),
          32,
        ),
        P.panel,
        0,
        0,
        0,
        0,
        0,
        0,
        1,
        1,
        1,
        P.hull,
      );
      for (const [r, y] of [
        [7.5, -7.35],
        [12, -5.6],
        [16.4, -3.6],
      ])
        s.add(new TorusGeometry(r, 0.2, 3, 32), P.grey, 0, y + 0.05, 0, Math.PI / 2, 0, 0);
      // the strakes under her, each from the emitter out to the rim, lying on the hull a few centimetres proud
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.2,
          c = Math.cos(a),
          n = Math.sin(a);
        // (along the hull's own profile, 12 cm under it at each of its corners)
        const pts = [
          [6.5, -7.59],
          [9, -6.92],
          [14, -4.92],
          [18.2, -2.91],
        ];
        for (let j = 0; j < 3; j++) bar(s, P.grey, [c * pts[j][0], pts[j][1], n * pts[j][0]], [c * pts[j + 1][0], pts[j + 1][1], n * pts[j + 1][0]], 0.5, 0.35);
      }
      s.surf('cloth');
      s.add(new TorusGeometry(19.4, 0.8, 4, 32), P.foil, 0, -1.6, 0, Math.PI / 2, 0, 0);
      s.surf('metal');
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        s.add(new BoxGeometry(1.3, 0.5, 0.4), P.dark, Math.cos(a) * 20.0, -1.6, Math.sin(a) * 20.0, 0, -a + Math.PI / 2, 0);
        g.add(new BoxGeometry(0.9, 0.24, 0.12), i % 2 ? G.green : G.violet, Math.cos(a) * 20.22, -1.6, Math.sin(a) * 20.22, 0, -a + Math.PI / 2, 0);
      }
      // the coaming round the deck, and the balustrade: posts, a mid rail and a top rail
      s.add(new TorusGeometry(17.9, 0.22, 3, 32), P.grey, 0, 0.12, 0, Math.PI / 2, 0, 0);
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * 6.283;
        s.box(0.12, 1.0, 0.12, Math.cos(a) * 17.6, 0, Math.sin(a) * 17.6, P.grey);
      }
      s.add(new TorusGeometry(17.6, 0.07, 3, 32), P.grey, 0, 1.0, 0, Math.PI / 2, 0, 0);
      s.add(new TorusGeometry(17.6, 0.04, 3, 32), P.grey, 0, 0.55, 0, Math.PI / 2, 0, 0);
      // the tiers
      for (let i = 0; i < 4; i++) {
        const z = -1 - i * 2,
          top = (i + 1) * 1.1;
        s.box(28, top, 2, 0, 0, z, P.panel); // (each tier a block down to the deck: the stand is solid, stepped)
        s.surf('paint'); // (the seat-backs are moulded and painted)
        s.box(27.4, 0.5, 0.26, 0, top, z - 0.82, i % 2 ? P.teal : P.hull);
        s.surf('metal');
        g.box(28, 0.07, 0.06, 0, top - 0.16, z + 1.03, [0.35, 1.3, 1.1]); // (the lit nosing)
        for (const x of [-5, 5]) s.box(1.2, 0.04, 2, x, top, z, P.dark); // (the aisles)
        for (const k of [-1, 1]) s.box(0.3, 0.7, 2.0, k * 14.15, top - 0.05, z, P.grey); // (the cheeks)
      }
      // the back wall and the canopy over the top tiers on its two masts
      s.box(28.6, 5.8, 0.3, 0, 0, -8.15, P.grey);
      // (r13, GPU2 STARFALL-H13: from behind the wall was "one plain grey box wall". It is the stand's spine: six stiffeners up
      //  it, a coping along its head, the visitors' violet band low down, a row of lit ports to the crew way behind the top
      //  tiers, each in its frame, and the hatch onto the deck in the middle bay with its lamp over it)
      for (const x of [-10, -6, -2, 2, 6, 10]) s.box(0.4, 5.5, 0.4, x, 0.05, -8.45, P.dark);
      s.box(28.8, 0.32, 0.6, 0, 5.62, -8.2, P.dark);
      s.surf('paint');
      s.box(28.6, 0.5, 0.06, 0, 1.0, -8.33, P.violet);
      s.surf('metal');
      for (const x of [-8, -4, 4, 8]) {
        s.box(2.6, 0.85, 0.1, x, 3.1, -8.33, P.dark);
        g.box(2.2, 0.5, 0.04, x, 3.27, -8.4, x % 8 ? G.warm : [1.2, 0.9, 0.5]);
      }
      s.box(1.7, 2.6, 0.1, 0, 0.05, -8.33, P.dark);
      s.box(1.4, 2.3, 0.06, 0, 0.2, -8.4, P.panel);
      g.box(0.5, 0.12, 0.08, 0, 2.85, -8.36, G.teal);
      for (const k of [-1, 1]) {
        s.add(new CylinderGeometry(0.22, 0.28, 7.6, 8), P.dark, k * 12, 3.8, -8.5);
        bar(s, P.dark, [k * 12, 6.4, -8.5], [k * 12, 8.2, -3.6], 0.25, 0.3);
      }
      s.add(
        slab(
          [
            [-14.6, -9.2],
            [14.6, -9.2],
            [14.6, -3.0],
            [-14.6, -3.0],
          ],
          0.22,
        ).rotateX(-0.16),
        P.hull,
        0,
        8.9,
        0,
      );
      g.box(29.2, 0.08, 0.1, 0, 8.38, -2.88, G.teal); // (its lit front edge)
      for (let x = -10; x <= 10; x += 5) {
        s.box(1.0, 0.25, 0.5, x, 7.74, -5.2, P.dark);
        g.box(0.8, 0.06, 0.36, x, 7.69, -5.2, G.warm);
      }
      // the emitter it hovers on, and its folded pads
      // (r12, STAR-G16: its underside was a flat green disc in a ring of green light, read from the road as a glowing decal with
      //  no body. Now the emitter is a machine: the housing with a lip round its mouth, and in the mouth, recessed, the field
      //  plate in three rings of light, dim at the edge and brighter in, with dark spacers between them and eight dark vanes
      //  across it, each standing proud of the plate on its bracket, and four pods round the lip with a lamp each.)
      s.cyl(5.6, 6.4, 1.0, 0, -9.0, 0, P.dark, 16);
      s.add(new TorusGeometry(5.75, 0.34, 4, 20), P.grey, 0, -9.08, 0, Math.PI / 2, 0, 0); // (the lip: the plate lies back inside it)
      g.add(new CircleGeometry(5.3, 20), [0.05, 0.22, 0.09], 0, -9.03, 0, Math.PI / 2, 0, 0);
      for (const [r, c] of [
        [4.6, [0.2, 0.9, 0.35]],
        [3.3, [0.3, 1.5, 0.55]],
        [1.9, [0.6, 2.4, 1.0]],
      ])
        g.add(new TorusGeometry(r, 0.16, 3, 20), c, 0, -9.08, 0, Math.PI / 2, 0, 0);
      g.add(new CircleGeometry(0.9, 10), [1.6, 2.8, 1.8], 0, -9.07, 0, Math.PI / 2, 0, 0);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.283 + 0.2;
        s.add(new BoxGeometry(4.0, 0.3, 0.22), P.dark, Math.cos(a) * 3.2, -9.4, Math.sin(a) * 3.2, 0, -a, 0); // (the vanes, 25 cm under the plate)
        s.add(new BoxGeometry(0.9, 0.32, 0.22), P.dark, Math.cos(a) * 5.35, -9.25, Math.sin(a) * 5.35, 0, -a, 0); // (and the bracket into the lip)
      }
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * 6.283 + 0.6;
        s.box(1.0, 0.9, 1.0, Math.cos(a) * 6.15, -9.3, Math.sin(a) * 6.15, P.grey);
        g.box(0.5, 0.14, 0.5, Math.cos(a) * 6.15, -9.42, Math.sin(a) * 6.15, i % 2 ? G.green : G.white);
      }
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094 + 0.5,
          c = Math.cos(a),
          n = Math.sin(a);
        s.add(new BoxGeometry(1.2, 0.5, 5), P.grey, c * 10.5, -6.4, n * 10.5, 0, -a + Math.PI / 2, 0);
        s.cyl(1.1, 1.1, 0.4, c * 12.6, -6.0, n * 12.6, P.dark, 8);
      }
      s.surf(null);
    },
    { cast: true },
  );
  // ── rock ──
  // (The asteroid, near and far: the same rock, divided into 500 faces near, 180 far, swapped at six times its size. The ones a
  //  long way off, out past a kilometre and a half, are `deeprock`: the same rock again in 80 faces, never seen nearer.)
  // (r12, STAR-G4: from the seat at the Zero-G Tube's exit a near rock "shows big flat facets and reads as low-poly": in 500
  //  faces a ten-metre rock has edges of a metre and a half, and the low sun picks out every one. Now 980 faces near, more and
  //  smaller craters (the same seed and numbers far and near, so the outline holds), and far 320 faces: the far one was 180, a
  //  polyhedron at 120 m. The rocks a kilometre off (`deeprock`, 300 m across) go from 80 faces to 180 for the same reason.)
  const asteroidN = (s, detail) => {
    s.surf('rock');
    // (r17, W2: one rock, all alike, a round potato that looked the same from every side whatever way it tumbled. Now a long
    //  rubble body with a second lump, three fracture faces and its darker basalt tones: tumbling at random, each copy shows a
    //  different outline (end on a broken knob, side on a peanut, face on a flat scar). Each copy is tinted too (`rockTint`).)
    s.add(
      craterRock(8, {
        seed: 5,
        detail,
        sx: 1.4,
        sy: 0.78,
        sz: 0.95,
        craters: 12,
        big: 1.1,
        rough: 0.34,
        col: 0x3a3740,
        col2: 0x625b68,
        lobe: [0.85, 0.2, 0.3, 0.55, 0.22],
        cuts: [
          [-0.75, 0.35, 0.56, 0.74],
          [0.2, -0.9, -0.38, 0.7],
          [0.35, 0.55, -0.76, 0.8],
        ],
      }),
      [1, 1, 1],
    );
    s.surf(null);
  };
  def('asteroid', (s) => asteroidN(s, 6), { anim: 'spin', far: (s) => asteroidN(s, 3) }); // (no shadow: free in open space, kept off the road, its shadow falls on nothing; that pays for the finer rock)
  // (THE BIG ONES, put at more than twice the rock's size: from the road (r11, the driver's eye) a forty-metre rock in 500 faces
  //  read as a grey low-poly lump, its craters lost between the vertices. The same rock, more finely divided and with more and
  //  smaller craters over the big ones, 1620 faces near; far, the same numbers at 720 faces, so the outline does not change.)
  const asteroidLB = (s, detail) => {
    s.surf('rock');
    // (r17: the big ones another rock: squatter, a different seed, two broken faces, a lump on one flank)
    s.add(
      craterRock(8, {
        seed: 11,
        detail,
        sx: 1.15,
        sy: 0.9,
        sz: 1.05,
        craters: 16,
        big: 1.25,
        rough: 0.38,
        col: 0x393640,
        col2: 0x655e6c,
        lobe: [-0.5, -0.3, 0.8, 0.6, 0.16],
        cuts: [
          [0.8, 0.5, -0.33, 0.78],
          [-0.3, 0.8, -0.5, 0.82],
        ],
      }),
      [1, 1, 1],
    );
    s.surf(null);
  };
  def('asteroidL', (s) => asteroidLB(s, 8), { cast: true, anim: 'spin', far: (s) => asteroidLB(s, 5) });
  def('deeprock', (s) => asteroidN(s, 2), { anim: 'spin', lod: false });
  def(
    'moonlet',
    (s, g) => {
      // A MOONLET BEING MINED. The rock itself; on it five rigs, each set on the rock where it stands and turned square to it:
      // a platform on four legs driven down into the rock, its rail and its corner lamps; a derrick of four round legs braced
      // every six metres, the crown block on top with its beacon, and the drill string down through the deck into the rock;
      // beside it the crew's module on its saddles, windows lit, and the ore tank; and over the rest of the rock the marker
      // lamps on their stakes, each where the rock really is. (It was a rock with gold sticks stuck in it, its lamps hung at a
      // guessed radius, some in the air and some in the stone.)
      const rock = new Geo()
          .surf('rock')
          .add(craterRock(100, { seed: 3, detail: 13, rough: 0.3, sy: 0.82, sz: 1.05, craters: 34, big: 0.75 }), [1, 1, 1])
          .build(),
        pa = rock.attributes.position,
        ix = rock.index.array,
        T = [];
      for (let k = 0; k < ix.length; k += 3) T.push([ix[k], ix[k + 1], ix[k + 2]].map((n) => new Vector3(pa.getX(n), pa.getY(n), pa.getZ(n))));
      s.add(rock, [1, 1, 1]);
      // how far out from the middle the rock's surface is in direction d: a ray from the middle, the farthest face it crosses
      const e1 = new Vector3(),
        e2 = new Vector3(),
        pv = new Vector3(),
        tv = new Vector3(),
        qv = new Vector3();
      const rayR = (d) => {
        let best = 0;
        for (const [a, b, c] of T) {
          e1.subVectors(b, a);
          e2.subVectors(c, a);
          pv.crossVectors(d, e2);
          const det = e1.dot(pv);
          if (Math.abs(det) < 1e-9) continue;
          tv.copy(a).negate();
          const u = tv.dot(pv) / det;
          if (u < 0 || u > 1) continue;
          qv.crossVectors(tv, e1);
          const v = d.dot(qv) / det;
          if (v < 0 || u + v > 1) continue;
          const t = e2.dot(qv) / det;
          if (t > best) best = t;
        }
        return best;
      };
      // the highest and lowest the surface is under a footprint `half` metres each way round direction d (nine rays)
      const surfaceAt = (d, half) => {
        const a = new Vector3(d.y, -d.x, 0.3).cross(d).normalize(),
          b = new Vector3().crossVectors(d, a),
          R0 = rayR(d) || 100;
        let hi = 0,
          lo = Infinity;
        for (const i of [-1, 0, 1])
          for (const j of [-1, 0, 1]) {
            const q = d
              .clone()
              .addScaledVector(a, (i * half) / R0)
              .addScaledVector(b, (j * half) / R0)
              .normalize();
            const R = rayR(q) || R0;
            hi = Math.max(hi, R);
            lo = Math.min(lo, R);
          }
        return [hi, lo];
      };
      const Q = new Quaternion(),
        r = makeRng(22);
      // put a part built standing on +Y (the rock's surface at y = 0) onto the rock at direction d
      const place = (part, glow, d, at, turn) => {
        if (part.empty) return;
        Q.setFromUnitVectors(UP, d);
        const a = part.build();
        a.rotateY(turn);
        a.applyQuaternion(Q);
        a.translate(d.x * at, d.y * at, d.z * at);
        s.add(a, [1, 1, 1]);
        if (glow && !glow.empty) {
          const b = glow.build(false);
          b.rotateY(turn);
          b.applyQuaternion(Q);
          b.translate(d.x * at, d.y * at, d.z * at);
          g.add(b, [1, 1, 1]);
        }
      };
      for (const [ax, ay, az] of [
        [0.3, 0.9, 0.2],
        [-0.8, 0.35, 0.45],
        [0.6, -0.1, -0.8],
        [-0.2, -0.6, -0.75],
        [0.85, 0.2, 0.5],
      ]) {
        const d = new Vector3(ax, ay, az).normalize(),
          [hi, lo] = surfaceAt(d, 15),
          sink = lo - hi - 4, // (how far down the legs must go to be in the rock everywhere under the platform)
          q = new Geo(),
          qg = new Geo();
        qg.glow = true;
        q.surf('metal');
        for (const [x, z] of [
          [-10, -7],
          [10, -7],
          [10, 7],
          [-10, 7],
        ]) {
          q.cyl(0.7, 0.9, 3 - sink, x, sink, z, P.dark, 6);
          q.box(2.2, 0.5, 2.2, x, 2.2, z, P.grey);
        }
        q.box(24, 1, 17, 0, 2.6, 0, P.panel);
        for (const k of [-1, 1]) {
          q.box(24, 0.12, 0.12, 0, 4.6, k * 8.4, P.grey);
          for (let x = -11.5; x <= 11.6; x += 2.875) q.box(0.12, 1.0, 0.12, x, 3.6, k * 8.4, P.grey);
        }
        for (const [x, z] of [
          [-11.5, -8],
          [11.5, -8],
          [11.5, 8],
          [-11.5, 8],
        ]) {
          q.box(0.7, 0.4, 0.7, x, 3.6, z, P.dark);
          qg.box(0.45, 0.25, 0.45, x, 4.0, z, G.gold);
        }
        // the derrick
        const D = [-4, 0],
          top = 32;
        for (const [x, z] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ])
          tube(q, P.grey, [D[0] + x * 4, 3.6, D[1] + z * 4], [D[0] + x * 1.1, top, D[1] + z * 1.1], 0.35, 6, 0.25, true);
        for (let y = 9.6; y < top - 2; y += 6) {
          const w = 4 - (2.9 * (y - 3.6)) / (top - 3.6);
          for (const k of [-1, 1]) {
            bar(q, P.panel, [D[0] - w, y, D[1] + k * w], [D[0] + w, y, D[1] + k * w], 0.22);
            bar(q, P.panel, [D[0] + k * w, y, D[1] - w], [D[0] + k * w, y, D[1] + w], 0.22);
          }
          const w2 = 4 - (2.9 * (y - 9.6)) / (top - 3.6);
          bar(q, P.panel, [D[0] - w2, y - 6, D[1] - w2 - 0.01], [D[0] + w, y, D[1] - w], 0.14);
        }
        q.box(3.6, 2.2, 3.6, D[0], top, D[1], P.dark);
        q.cyl(0.5, 0.5, top - sink + 4, D[0], sink - 4, D[1], P.black, 6); // (from deep in the rock up into the crown block)
        q.cyl(1.4, 1.4, 1.2, D[0], 3.6, D[1], P.grey, 8); // the rotary table on the deck
        qg.ball(0.6, D[0], top + 2.9, D[1], G.red, 1, 1, 1, 5);
        // the crew's module and the ore tank
        q.add(zcyl(3, 3, 12, P.hull, 12), [1, 1, 1], 6.5, 6.8, 0);
        for (const z of [-4, 4]) q.box(5.4, 0.8, 1.2, 6.5, 3.6, z, P.dark);
        for (const z of [-6.1, 6.1]) q.add(zcyl(3.15, 3.15, 0.5, P.grey, 12), [1, 1, 1], 6.5, 6.8, z);
        for (const z of [-3.5, 0, 3.5]) {
          q.box(0.3, 1.2, 1.6, 9.5, 6.6, z, P.dark);
          qg.box(0.2, 0.8, 1.2, 9.62, 6.8, z, G.warm);
        }
        q.surf('paint');
        q.ball(2.4, 6.5, 12.4, -3, P.orange, 1, 1, 1, 10);
        q.surf('metal');
        q.cyl(0.6, 0.6, 1.6, 6.5, 9.4, -3, P.grey, 6);
        tube(q, P.black, [D[0] + 1.4, 4.4, D[1]], [3.5, 6.8, 0], 0.3, 5);
        place(q, qg, d, hi + 0.2, r() * 6.283);
      }
      // the marker lamps, each on a stake driven into the rock where it really is
      for (let i = 0; i < 26; i++) {
        const a = r() * 6.283,
          e = r.range(-0.9, 0.9),
          d = new Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)).normalize(),
          [hi, lo] = surfaceAt(d, 1.5),
          q = new Geo(),
          qg = new Geo();
        qg.glow = true;
        q.surf('metal');
        q.cyl(0.3, 0.4, 4 + hi - lo, 0, lo - hi, 0, P.dark, 5);
        q.box(1.2, 0.6, 1.2, 0, 4, 0, P.grey);
        qg.ball(1.0, 0, 5.4, 0, i % 3 ? G.gold : G.teal, 1, 1, 1, 4);
        place(q, qg, d, hi, 0);
      }
    },
    { cast: true, lod: false }, // (there is one of it, and its rigs are made from where the rock is: no far version)
  );
  // RE-ENTRY FIELD RING (r13, STA-R2; was two bare glowing tori: "plain yellow hoops"). The road dives towards the planet through
  // a run of these: each is a field ring that holds the re-entry plasma in a channel round the road. A unit ring (placed 20-34 m
  // across): a C-section channel open towards the road, the plasma running round inside it (glow, `fall`: pulses run down the
  // ring as it does round a real one), the channel's back lit by it; twelve clamp collars cut it into segments, six of them carry
  // field emitters aimed at the road (lit lenses), the other six bolt bosses; a coolant main round the back on the collars;
  // four radiator fins; two station-keeping pods with a pair of jets each and a running lamp (it hovers: the pods hold it).
  // `far`: the same channel, collars, main, fins and pods at half the segments round (the outline is the same), no emitters.
  const plasmaRing = (s, g, far = false) => {
    const seg = far ? 18 : 36,
      // (a turned outline, one band for each edge of it, so that the faces meet sharp at its corners)
      lathe = (geo, pts, col, n) => {
        for (let i = 0; i + 1 < pts.length; i++) {
          const l = new LatheGeometry([new Vector2(pts[i][0], pts[i][1]), new Vector2(pts[i + 1][0], pts[i + 1][1])], n);
          l.rotateX(Math.PI / 2);
          geo.add(l, col);
        }
      };
    s.surf('metal');
    // the channel: a C open towards the middle (the profile goes round anticlockwise, so every face looks out of the metal)
    lathe(
      s,
      [
        [1.0, -0.032],
        [1.065, -0.032],
        [1.065, 0.032],
        [1.0, 0.032],
        [1.0, 0.02],
        [1.052, 0.02],
        [1.052, -0.02],
        [1.0, -0.02],
        [1.0, -0.032],
      ],
      P.dark,
      seg,
    );
    // twelve collars round it, the coolant main on their backs
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283 + 0.13,
        c = Math.cos(a),
        si = Math.sin(a),
        at = (rr) => [c * rr, si * rr];
      const [x, y] = at(1.033);
      s.add(new BoxGeometry(0.096, 0.036, 0.08), P.grey, x, y, 0, 0, 0, a);
      if (!far) {
        if (i % 2) {
          // a field emitter: a nozzle out of the collar towards the road, its lens lit
          const [ex, ey] = at(0.968);
          s.add(new CylinderGeometry(0.011, 0.014, 0.036, 8), P.panel, ex, ey, 0, 0, 0, a + Math.PI / 2);
          const [lx, ly] = at(0.949);
          g.add(new CylinderGeometry(0.0085, 0.0085, 0.004, 8), G.gold, lx, ly, 0, 0, 0, a + Math.PI / 2);
          // (held by two brackets from the channel's lips)
          for (const z of [-0.021, 0.021]) {
            const [hx, hy] = at(0.9865);
            s.add(new BoxGeometry(0.033, 0.01, 0.018), P.black, hx, hy, z, 0, 0, a);
          }
        } else
          for (const z of [-0.043, 0.043])
            for (const o of [-0.022, 0.022]) {
              const [bx, by] = at(1.033 + o);
              s.add(new CylinderGeometry(0.005, 0.005, 0.008, 6), P.black, bx, by, z, Math.PI / 2, 0, 0);
            }
      }
    }
    s.add(new TorusGeometry(1.087, 0.0075, far ? 4 : 6, seg), P.black, 0, 0, 0);
    // four radiator fins, standing out behind it
    for (const a of [0.785, 2.356, 3.927, 5.498]) {
      const c = Math.cos(a),
        si = Math.sin(a);
      s.add(new BoxGeometry(0.15, 0.05, 0.008), P.panel, c * 1.135, si * 1.135, 0, 0, 0, a);
      s.add(new BoxGeometry(0.13, 0.006, 0.014), P.grey, c * 1.145, si * 1.145, 0, 0, 0, a);
      if (!far) for (const k of [-0.016, 0.016]) s.add(new BoxGeometry(0.12, 0.004, 0.012), P.grey, c * 1.145 - si * k, si * 1.145 + c * k, 0, 0, 0, a);
    }
    // two station-keeping pods (left and right): a saddle on the main, a round tank-bodied pod on it with a bell fore and aft,
    // a running lamp on its back
    for (const sd of [-1, 1]) {
      const x = sd * 1.1;
      s.add(new BoxGeometry(0.03, 0.034, 0.05), P.grey, x - sd * 0.006, 0, 0);
      s.add(new CylinderGeometry(0.024, 0.024, 0.08, far ? 6 : 10), P.panel, x + sd * 0.022, 0, 0, Math.PI / 2, 0, 0);
      if (!far) {
        for (const z of [-1, 1]) {
          s.add(new CylinderGeometry(0.025, 0.025, 0.006, 10), P.dark, x + sd * 0.022, 0, z * 0.026, Math.PI / 2, 0, 0); // (its end bands)
          s.add(new CylinderGeometry(0.009, 0.016, 0.022, 8), P.black, x + sd * 0.022, 0, z * 0.049, (-z * Math.PI) / 2, 0, 0);
        }
        g.add(new SphereGeometry(0.007, 8, 5), sd < 0 ? G.red : G.green, x + sd * 0.022, 0.024, 0);
      }
    }
    if (far) return;
    // the plasma in its channel, and the channel's back lit by it (a band turned to face the road)
    g.add(new TorusGeometry(1.023, 0.0155, 6, seg), G.plasma, 0, 0, 0);
    g.add(new TorusGeometry(1.01, 0.0052, 4, seg), [3.8, 3.0, 1.5], 0, 0, 0); // (its hot core, at the edge nearest the road)
    lathe(
      g,
      [
        [1.049, 0.017],
        [1.049, -0.017],
      ],
      [G.plasma[0] * 0.42, G.plasma[1] * 0.42, G.plasma[2] * 0.42],
      seg,
    );
  };
  def('plasma', (s, g) => plasmaRing(s, g), {
    glowAnim: 'fall',
    far: (s) => plasmaRing(s, new Geo(), true),
    air: 'a field ring: its station-keeping pods hold it, and the plasma runs in it',
  }); // unit ring: re-entry heat
  // ── ships ──
  // A SOLID LOFTED THROUGH SECTIONS along Z (each a convex outline [x, y] at its z, all with the same number of corners; the ends
  // closed; every face turned outward, away from the middle of the solid): the fleet's way of building a hull
  const loft = (rings) => {
    const out = [],
      c = [0, 0, 0];
    let n = 0;
    for (const r of rings)
      for (const q of r.pts) {
        c[0] += q[0];
        c[1] += q[1];
        c[2] += r.z;
        n++;
      }
    for (let k = 0; k < 3; k++) c[k] /= n;
    const face = (a, b, d) => {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
        nx = u[1] * v[2] - u[2] * v[1],
        ny = u[2] * v[0] - u[0] * v[2],
        nz = u[0] * v[1] - u[1] * v[0],
        m = [(a[0] + b[0] + d[0]) / 3 - c[0], (a[1] + b[1] + d[1]) / 3 - c[1], (a[2] + b[2] + d[2]) / 3 - c[2]];
      if (Math.abs(nx) + Math.abs(ny) + Math.abs(nz) < 1e-9) return;
      out.push(...a, ...(nx * m[0] + ny * m[1] + nz * m[2] < 0 ? [...d, ...b] : [...b, ...d]));
    };
    const P3 = rings.map((r) => r.pts.map((q) => [q[0], q[1], r.z])),
      K = P3[0].length;
    for (let i = 1; i < P3.length; i++)
      for (let k = 0; k < K; k++) {
        const a = P3[i - 1][k],
          b = P3[i - 1][(k + 1) % K],
          d = P3[i][k],
          e = P3[i][(k + 1) % K];
        face(a, b, e);
        face(a, e, d);
      }
    for (const R of [P3[0], P3[P3.length - 1]]) for (let k = 1; k < K - 1; k++) face(R[0], R[k], R[k + 1]);
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(out, 3));
    geo.computeVertexNormals();
    return geo;
  };
  // A STATION FERRY, nose to +z: the small FREIGHTER (the owner's design, honed line by line: see the notes below and
  // docs/archive/log-2026-12-13.md, 'THE FERRY AGAIN' and after). An earlier lifting-body dart with leaf wings stood here and is GONE; the hull is a thick
  // bevelled slab built of `FERRYSEC` stations (FERRY_S of them along her length), her engines blocks of the hull, her
  // markings decals (`ferryDecals`), her drive's light plasma jets and a ribbon from the transom (put on by whoever flies her).
  // Parked (`gear`) she stands on six legs, her pads 5 m under her origin; flying, they are up.
  const FERRY_S = 30;
  // (THE OWNER, of the thin dart with fittings on it that came between: "that is not similar to my example images in the
  //  slightest, you just glued shit to your design". His examples are small freighters whose BODY is the design: thick and
  //  slab-sided, bevelled at every corner, a blunt nose curving down with the flight deck's glazing set into it, a raised
  //  after deck, and the engines lying along the flanks as part of the hull. So the hull is that: an eight-sided slab with
  //  a belt line down each side, 24 m long, 7 m wide and 3.4 m deep, its nose a bull nose, its after half a step higher.)
  const FERRYSEC = Array.from({ length: FERRY_S + 1 }, (_, i) => ferrySec(i / FERRY_S));
  const ferryAt = (t) => ferrySec(Math.min(1, Math.max(0, t)));
  // the strips `ks` of her skin between stations i0 and i1, pushed `out` metres off the hull: smooth along each strip, a hard
  // edge at every chine (the normals are each strip's own)
  const ferrySkin = (ks, i0 = 0, i1 = FERRY_S, out = 0, cap = false) => {
    const K = 10,
      pos = [],
      nor = [],
      P3 = (i, k) => {
        const S = FERRYSEC[i],
          a = S.pts[((k % K) + K) % K];
        return [a[0], a[1], S.z];
      },
      N = (i, k) => {
        const a = P3(i, k),
          b = P3(i, k + 1),
          ia = Math.max(0, i - 1),
          ib = Math.min(FERRY_S, i + 1),
          p0 = P3(ia, k),
          p1 = P3(ia, k + 1),
          q0 = P3(ib, k),
          q1 = P3(ib, k + 1),
          ax = b[0] - a[0],
          ay = b[1] - a[1],
          az = b[2] - a[2],
          lx = q0[0] + q1[0] - p0[0] - p1[0],
          ly = q0[1] + q1[1] - p0[1] - p1[1],
          lz = q0[2] + q1[2] - p0[2] - p1[2];
        let nx = ay * lz - az * ly,
          ny = az * lx - ax * lz,
          nz = ax * ly - ay * lx;
        const l = Math.hypot(nx, ny, nz) || 1;
        return [nx / l, ny / l, nz / l];
      };
    for (const k of ks)
      for (let i = i0; i < i1; i++) {
        const v = [
          [i, k],
          [i, k + 1],
          [i + 1, k + 1],
          [i, k],
          [i + 1, k + 1],
          [i + 1, k],
        ];
        for (const [a, b] of v) {
          const p = P3(a, b),
            n = N(a, k);
          pos.push(p[0] + n[0] * out, p[1] + n[1] * out, p[2] + n[2] * out);
          nor.push(n[0], n[1], n[2]);
        }
      }
    if (cap) {
      const S = FERRYSEC[FERRY_S];
      for (let k = 1; k < K - 1; k++)
        for (const a of [S.pts[0], S.pts[k], S.pts[k + 1]]) {
          pos.push(a[0], a[1], S.z);
          nor.push(0, 0, -1);
        }
    }
    if (cap && i0 === 0) {
      const S = FERRYSEC[0];
      for (let k = 1; k < K - 1; k++)
        for (const a of [S.pts[0], S.pts[k + 1], S.pts[k]]) {
          pos.push(a[0], a[1], S.z);
          nor.push(0, 0, 1);
        }
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new Float32BufferAttribute(nor, 3));
    return geo;
  };
  // (THE OWNER, of the slab hull with clipped wings and paint: "chunkier, not wings .. less of a dart .. and not colorful,
  //  don't just cover the outside in tons of loose things, and it will need finer details in the texturing, panel lines,
  //  small vents, little details, subtle faded alien lettering, greys on greys on greys with some white .. and shiny metallic
  //  parts .. dark greys, dark lines, more detailed mechanical parts near engine areas"; "the angles should follow or run
  //  along with the hull shape"; "a highlight stripe that runs along the back and bottom front to stern". So: nothing on her
  //  but what is let into her; her detail is in her plating (the surface `hull`: render/SurfaceTex.js) and in courses of
  //  plate swept back from her centreline like chevrons; no colour but greys, a white stripe down her back and her belly,
  //  and the pale light of her drive; her engines against her flanks in a fairing, their machinery open amidships.)
  const ferryB = (s, g, gear, far = false) => {
    if (far) {
      // HER FAR VERSION (the ships that fly are 500 m to 2 km off, where her pipes, vanes, lamps and slats are smaller than a
      // pixel and were being drawn all the same, 27,000 triangles a ship): her hull, her stripe, her engines as plain
      // blocks, her glazing as a dark patch. 696 triangles (measured 15 December; her near shape is 10,988 now, 12,690 with
      // her glow and her markings). scenery `tick` swaps it in beyond 450 m (it was 700 m: see the note there).
      const LIGHT = [0.6, 0.61, 0.63],
        DK = [0.2, 0.205, 0.215],
        WHITE = [0.86, 0.87, 0.88],
        pos = [],
        quad = (A, B, C, D) => pos.push(...A, ...B, ...C, ...A, ...C, ...D);
      s.surf('hull');
      s.add(ferrySkin([9, 0, 8, 1, 7], 0, FERRY_S), LIGHT);
      s.add(ferrySkin([2, 6, 3, 5, 4], 0, FERRY_S, 0, true), DK);
      s.add(ferrySkin([0, 8], Math.round(0.07 * FERRY_S), Math.round(0.2 * FERRY_S), 0.03), [0.045, 0.045, 0.05]);
      for (const e of [-1, 1])
        if (gear) {
          // (r15, parked: her engine blocks with the bay amidships left open, as the near one has them, its machinery a dark
          //  core: seen beside the road at 450 m, a plain block in its place was the one big step the far one lost)
          const oc = (a) =>
              [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [a * Math.cos(((k + 0.5) * Math.PI) / 4) * 1.0824, a * Math.sin(((k + 0.5) * Math.PI) / 4) * 1.0824]),
            blk = (rings, col) => s.add(loft(rings.map(([z, a]) => ({ pts: oc(a), z }))), col, e * 5.25, -0.25, 0);
          blk(
            [
              [1.9, 0.25],
              [0.4, 1.1],
              [-4.5, 1.1],
            ],
            LIGHT,
          );
          blk(
            [
              [-7.5, 1.1],
              [-12.1, 1.1],
            ],
            LIGHT,
          );
          blk(
            [
              [-4.5, 0.8],
              [-7.5, 0.8],
            ],
            DK,
          );
        } else s.beam(2.2, 2.2, 13.6, e * 5.25, -0.25, -5.2, LIGHT);
      for (let i = 0; i < FERRY_S; i += 3) {
        const a = FERRYSEC[i],
          b = FERRYSEC[Math.min(FERRY_S, i + 3)];
        quad([-0.48, a.top + 0.06, a.z], [0.48, a.top + 0.06, a.z], [0.48, b.top + 0.06, b.z], [-0.48, b.top + 0.06, b.z]);
        quad([-0.48, a.bot - 0.06, a.z], [-0.48, b.bot - 0.06, b.z], [0.48, b.bot - 0.06, b.z], [0.48, a.bot - 0.06, a.z]);
      }
      const geo = new BufferGeometry();
      geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
      geo.computeVertexNormals();
      s.surf('paint');
      s.add(geo, WHITE);
      // (r14: PARKED and far, `gear`: each of her six legs as one strut from her belly to its foot, and the foot; beyond 450 m
      //  in place of the near one: scenery `_parkShip`)
      if (gear) {
        s.surf('metal');
        for (const e of [-1, 1])
          for (const tt of [0.3, 0.52, 0.74]) {
            const c = ferryAt(tt);
            bar(s, [0.4, 0.41, 0.43], [e * 2.1, c.bot + 0.1, c.z], [e * 2.75, -4.85, c.z], 0.34, 0.34);
            s.cyl(0.52, 0.62, 0.2, e * 2.75, -5.0, c.z, DK, 8);
          }
        // (and her ramp, down, as the near one lays it: a plank from the doorway to the deck)
        const r1 = ferryAt(0.47);
        bar(s, [0.4, 0.41, 0.43], [0, r1.bot - 0.05, r1.z + 0.2], [0, -4.94, r1.z + 7.4], 2.2, 0.1);
      }
      s.surf(null);
      return;
    }
    const I = (tt) => Math.round(tt * FERRY_S),
      edge = (i, k, lift = 0, inb = 0) => {
        const S = FERRYSEC[i],
          a = S.pts[k];
        return [a[0] - Math.sign(a[0]) * inb, a[1] + lift, S.z];
      };
    const LIGHT = [0.6, 0.61, 0.63],
      MID = [0.4, 0.41, 0.43],
      DK = [0.2, 0.205, 0.215],
      WHITE = [0.86, 0.87, 0.88],
      BLK = [0.045, 0.045, 0.05],
      SHINE = [0.74, 0.75, 0.77],
      LAMP = [1.0, 0.85, 0.6];
    const oct = (hw, hh) => {
      const c = Math.min(hw, hh) * 0.36;
      return [
        [hw - c, hh],
        [hw, hh - c],
        [hw, -hh + c],
        [hw - c, -hh],
        [-hw + c, -hh],
        [-hw, -hh + c],
        [-hw, hh - c],
        [-hw + c, hh],
      ];
    };
    s.surf('hull');
    // THE HULL: deck, bevels and upper sides light grey; below the belt dark grey; both ends closed
    s.add(ferrySkin([9, 0, 8, 1, 7], 0, FERRY_S), LIGHT);
    s.add(ferrySkin([2, 6, 3, 5, 4], 0, FERRY_S, 0, true), DK);
    // COURSES OF PLATE SWEPT BACK FROM HER CENTRELINE: each a band across the deck, stepped aft down each bevel and again
    // down each side, so its edges run as chevrons with her shape; greys, two of them white
    const plate = (ks, t0, t1, col, out = 0.035) => s.add(ferrySkin(ks, I(Math.max(0, t0)), I(Math.min(1, t1)), out), col);
    const chev = (t0, t1, col, sw = 0.035, out = 0.035) => {
      plate([9], t0, t1, col, out);
      plate([0, 8], t0 + sw, t1 + sw, col, out);
      plate([1, 7], t0 + sw * 2, t1 + sw * 2, col, out);
    };
    chev(0.22, 0.27, MID);
    chev(0.31, 0.33, WHITE, 0.035, 0.045);
    chev(0.36, 0.45, MID, 0.03);
    chev(0.58, 0.66, MID);
    chev(0.7, 0.72, WHITE, 0.035, 0.045);
    chev(0.76, 0.86, MID, 0.03);
    // and under her, the same the other way up
    for (const [t0, t1, col] of [
      [0.18, 0.3, MID],
      [0.4, 0.52, MID],
      [0.66, 0.8, MID],
    ]) {
      plate([4], t0, t1, col);
      plate([3, 5], t0 + 0.035, t1 + 0.035, col);
      plate([2, 6], t0 + 0.07, t1 + 0.07, col);
    }
    // the belt line: a dark strake along each side
    for (const k of [2, 7]) for (let i = I(0.06); i < FERRY_S; i++) bar(s, DK, edge(i, k), edge(i + 1, k), 0.12, 0.14);
    // THE STRIPE: white, down the middle of her back from nose to stern and down the middle of her belly, and over the nose
    // between them
    // (painted ON her skin, a ribbon that follows it exactly: as planks laid along each station they overshot at the corner
    //  where the nose's face meets the deck and stood up there like a loose panel: "looks like a mistake")
    s.surf('paint');
    const ribbon = (x0, x1, col, lift = 0.02) => {
      const pos = [],
        quad = (A, B, C, D) => pos.push(...A, ...B, ...C, ...A, ...C, ...D);
      for (let i = 0; i < FERRY_S; i++) {
        const a = FERRYSEC[i],
          b = FERRYSEC[i + 1];
        quad([x0, a.top + lift, a.z], [x1, a.top + lift, a.z], [x1, b.top + lift, b.z], [x0, b.top + lift, b.z]);
        quad([x0, a.bot - lift, a.z], [x0, b.bot - lift, b.z], [x1, b.bot - lift, b.z], [x1, a.bot - lift, a.z]);
      }
      const n0 = FERRYSEC[0];
      quad([x0, n0.bot - lift, n0.z + lift], [x1, n0.bot - lift, n0.z + lift], [x1, n0.top + lift, n0.z + lift], [x0, n0.top + lift, n0.z + lift]);
      const geo = new BufferGeometry();
      geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
      geo.computeVertexNormals();
      s.add(geo, col);
    };
    ribbon(-0.48, 0.48, WHITE, 0.055); // (just over the courses of plate, which stand 0.045 proud)
    ribbon(0.48, 0.58, DK, 0.057);
    ribbon(-0.58, -0.48, DK, 0.057);
    s.surf('metal');
    // THE FLIGHT DECK'S GLAZING, set into the bull nose each side of the stripe: dark panes across the deck and down both
    // bevels, framed in grey, a thin line of lamp light along the sill
    s.add(ferrySkin([0, 8], I(0.07), I(0.2), 0.03), BLK);
    for (const e of [-1, 1])
      for (let i = I(0.07); i < I(0.2); i++) {
        const a = FERRYSEC[i],
          b = FERRYSEC[i + 1];
        const A = [e * 0.62, a.top, a.z],
          B = [e * 0.62, b.top, b.z],
          C = [e * (b.w - 1.0), b.top, b.z],
          D = [e * (a.w - 1.0), a.top, a.z];
        const geo = new BufferGeometry();
        const P4 = e > 0 ? [A, D, C, A, C, B] : [A, C, D, A, B, C];
        geo.setAttribute(
          'position',
          new Float32BufferAttribute(
            P4.flatMap((v) => [v[0], v[1] + 0.03, v[2]]),
            3,
          ),
        );
        geo.computeVertexNormals();
        s.add(geo, BLK);
      }
    for (let i = I(0.07); i <= I(0.2); i += 1) {
      const wide = i === I(0.07) || i === I(0.2) ? 0.16 : 0.06;
      for (const [ka, kb] of [
        [0, 1],
        [9, 8],
      ])
        bar(s, MID, edge(i, ka, 0.05), edge(i, kb, 0.05), wide, 0.07);
      for (const e of [-1, 1])
        bar(s, MID, [e * 0.62, FERRYSEC[i].top + 0.05, FERRYSEC[i].z], [e * (FERRYSEC[i].w - 1.0), FERRYSEC[i].top + 0.05, FERRYSEC[i].z], wide, 0.07);
    }
    for (let i = I(0.07); i < I(0.2); i++) {
      for (const k of [1, 8]) bar(g, LAMP, edge(i, k, 0.03), edge(i + 1, k, 0.03), 0.04, 0.04);
      for (const k of [0, 9]) bar(s, MID, edge(i, k, 0.05), edge(i + 1, k, 0.05), 0.08, 0.07);
    }
    // let into the nose's face each side of the stripe: a sensor bay behind slats
    {
      const n0 = FERRYSEC[0],
        y = (n0.top + n0.bot) / 2;
      for (const e of [-1, 1]) {
        s.box(1.1, 0.5, 0.06, e * 1.35, y - 0.25, n0.z + 0.02, BLK);
        for (let q = -0.4; q <= 0.41; q += 0.2) s.box(0.04, 0.5, 0.1, e * 1.35 + q, y - 0.25, n0.z + 0.03, MID);
        g.box(0.16, 0.08, 0.04, e * 2.05, y + 0.1, n0.z + 0.03, [1.4, 1.4, 1.5]);
      }
    }
    // let into her deck: the docking ring (a bright metal ring flush in a dark well) forward of the step, and on the after
    // deck an intake each side of the stripe, behind slats
    {
      const c = ferryAt(0.4);
      for (const e of [-1, 1]) {
        s.cyl(0.85, 0.85, 0.08, e * 2.0, c.top + 0.02, c.z, BLK, 16);
        s.add(new TorusGeometry(0.85, 0.07, 6, 20), SHINE, e * 2.0, c.top + 0.06, c.z, Math.PI / 2, 0, 0);
        s.add(new TorusGeometry(0.5, 0.04, 5, 16), MID, e * 2.0, c.top + 0.06, c.z, Math.PI / 2, 0, 0);
        const S = ferryAt(0.74);
        s.box(1.3, 0.06, 3.2, e * 1.75, S.top + 0.03, S.z, BLK);
        for (let n = 0; n < 14; n++) s.box(1.2, 0.05, 0.1, e * 1.75, S.top + 0.07, S.z - 1.45 + n * 0.223, MID);
        for (const q of [-1.65, 1.65]) s.box(1.42, 0.09, 0.1, e * 1.75, S.top + 0.045, S.z + q, SHINE);
      }
    }
    // small lit ports in two short rows along her upper sides forward
    for (const e of [-1, 1])
      for (const [dy, n0, n1] of [
        [0.62, 0, 6],
        [0.22, 1, 5],
      ])
        for (let n = n0; n < n1; n++) {
          const c = ferryAt(0.22 + n * 0.022),
            x = e * (c.w + 0.08),
            y = c.mid + dy;
          s.box(0.08, 0.16, 0.34, x, y, c.z, BLK);
          g.box(0.04, 0.07, 0.16, x + e * 0.04, y, c.z, LAMP);
        }
    // LETTERING, in the fleet's own figures (the owner: "alien lettering in spots suggesting it is numbering, company names,
    // important mechanical info.. small and subtle, shades of grey but able to stand out from the hull"): her number, large,
    // on each side forward and on her deck; her line's name along each side aft; and small blocks of two lines beside the
    // things a crew must read before touching: the docking rings, the intakes, the transom's hatches (the engines carry
    // theirs: below). Dark grey on light plate, pale grey on dark.
    // (the owner: "closer to the color of the hull, it is too dark": a shade under the plate it is written on, no more)
    const LET = [0.47, 0.48, 0.5],
      LET2 = [0.5, 0.51, 0.53],
      LET3 = [0.52, 0.53, 0.55];
    const write = (ns, h, col, x, y, z, rx = 0, ry = 0, rz = 0) => {
      // (NO LETTERING IS BUILT OF GEOMETRY ANY MORE. The owner had asked for it in the TEXTURING; figures made of boxes and
      //  rings cost several thousand triangles a ship: "absurd". Her lettering is in her plating's texture: SurfaceTex `hull`.)
      return;
      const Lg = new Geo();
      Lg.surf('paint');
      // (the owner: "more circles in the lettering, and some curved lines too": each figure keeps at most two straight strokes
      //  of the fleet's own, and has a small ring, an arc, or both)
      ns.forEach((n, k) => {
        const x0 = k * h * 0.8;
        for (const [a0, b0, a1, b1] of GLYPH[n % 10].slice(0, n % 2 ? 2 : 1)) {
          const dx = (a1 - a0) * h,
            dy = (b1 - b0) * h,
            L = Math.hypot(dx, dy) + h * 0.11;
          Lg.add(new BoxGeometry(L, h * 0.11, 0.06), col, x0 + ((a0 + a1) / 2 - 0.3) * h, ((b0 + b1) / 2) * h, 0, 0, 0, Math.atan2(dy, dx));
        }
        if (n % 3 !== 2) Lg.add(new TorusGeometry(h * 0.17, h * 0.05, 4, 14), col, x0 + (n % 2 ? 0.14 : -0.1) * h, (n % 3 ? 0.42 : 0.8) * h, 0);
        if (n % 2 === 0 || n % 3 === 2)
          Lg.add(new TorusGeometry(h * 0.3, h * 0.05, 4, 12, Math.PI * (n % 4 === 0 ? 1 : 0.62)), col, x0 - 0.02 * h, 0.42 * h, 0, 0, 0, n * 0.9);
      });
      s.add(Lg.build(), [1, 1, 1], x, y, z, rx, ry, rz);
    };
    const note = (a, b2, h, col, x, y, z, rx, ry) => {
      // two short lines, one over the other, as a plate of instructions
      write(a, h, col, x, y, z, rx, ry);
      if (rx) write(b2, h, col, x, y, z + (ry ? 0 : h * 1.5), rx, ry);
      else write(b2, h, col, x, y - h * 1.5, z, rx, ry);
    };
    for (const e of [-1, 1]) {
      const n = ferryAt(0.47), // (aft of the ports: it lay across them)
        m = ferryAt(0.64),
        ry = (e * Math.PI) / 2;
      write([4, 7, 1, 8], 0.8, LET, e * (n.w + 0.11), n.mid + 0.62, n.z + e * 1.2, 0, ry); // (above the engine's housing, which hid its foot)
      write([2, 9, 5, 3, 6, 1, 7], 0.36, LET2, e * (m.w + 0.11), m.mid + 1.05, m.z + e * 1.0, 0, ry);
      note([6, 0, 3], [1, 8, 8, 2], 0.14, LET, e * (m.w + 0.11), m.mid + 0.6, m.z + e * 2.6, 0, ry);
      const d = ferryAt(0.4),
        v = ferryAt(0.74),
        f = ferryAt(0.29);
      write([4, 7], 1.1, LET2, e * 2.9 - 0.4, f.top + 0.04, f.z + 0.5, -Math.PI / 2, 0);
      note([5, 2, 2], [9, 0, 4, 4], 0.13, LET, e * 2.0 - 0.3, d.top + 0.04, d.z + 1.3, -Math.PI / 2, 0);
      note([3, 3, 7], [0, 6, 1], 0.13, LET, e * 1.75 - 0.3, v.top + 0.04, v.z + 2.2, -Math.PI / 2, 0);
      const c = FERRYSEC[FERRY_S];
      note([8, 1, 5], [2, 2, 9, 0], 0.12, LET3, e * 1.6 + 0.25, c.mid + 0.55, c.z - 0.04, 0, Math.PI);
    }
    // HER ENGINES, one against each flank from amidships aft, carried in a fairing that is part of her hull: an intake
    // housing; a banded drum with one bright band; the machinery open amidships (the core between two injector rings, its
    // heat-exchanger plates, six lines of pipe in their clamps, a pump on its elbows outboard, two cable runs over the
    // top); an after housing; a ring of eight actuator rods; and the emitter, eight-sided, flaring round its field
    // (THE OWNER, of round engines hung on her flanks with a flaring nozzle and rods round it: "these engines look very
    //  unfinished .. this whole rear looks unimpressive"; "again no fins, why are there fins sticking up from the engines";
    //  "the engines should not flare out, they should feel like an extension of the body but have stuff recessed in them".
    //  So each engine is a BLOCK OF HER HULL: eight-sided, plated like her, hard against her flank, the same section from its
    //  faired nose to its flat after end. Nothing stands off it. What it has is let INTO it: a bay amidships open to the
    //  machinery, framed by the block's own four longerons; the power bay in its outboard face; intake slats in its top; and
    //  its exhaust, a well a metre deep in its after end.)
    const AP = 1.1, // the block's half-height and half-width (an even octagon)
      RO = AP / Math.cos(Math.PI / 8),
      roct = (a) => {
        const c = a * 0.4142;
        return [
          [c, a],
          [a, c],
          [a, -c],
          [c, -a],
          [-c, -a],
          [-a, -c],
          [-a, c],
          [-c, a],
        ];
      },
      tubeZ = (r, L, inside) => {
        const c = new CylinderGeometry(r, r, L, 8, 1, true, Math.PI / 8);
        if (inside) c.scale(-1, 1, 1);
        c.rotateX(Math.PI / 2);
        return c;
      };
    for (const e of [-1, 1]) {
      const X = e * 5.25,
        Y = -0.25,
        blk = (rings, col) => s.add(loft(rings.map(([z, a]) => ({ pts: roct(a), z }))), col, X, Y, 0);
      s.surf('hull');
      blk(
        [
          [1.9, 0.25],
          [0.4, AP],
          [-4.5, AP],
        ],
        LIGHT,
      );
      blk(
        [
          [-7.5, AP],
          [-11.0, AP],
        ],
        LIGHT,
      );
      // a web of her own plate from her flank to the block, its whole length
      s.box(0.9, 1.5, 12.6, e * 4.55, Y - 0.75, -4.7, MID);
      s.surf('metal');
      // its after end: a sleeve a metre long, open; down the well a bright ring, the vanes in two layers, the spindle, and at
      // the bottom the field
      s.surf('hull');
      s.add(tubeZ(RO, 1.1, false), LIGHT, X, Y, -11.55);
      s.surf('metal');
      s.add(tubeZ(RO - 0.1, 1.1, true), BLK, X, Y, -11.55);
      s.add(new TorusGeometry(RO - 0.06, 0.06, 4, 8), SHINE, X, Y, -12.1, 0, 0, Math.PI / 8);
      // (parked, her engines are shut down: the field at the bottom of each well is all but out. The owner: "if the ship is
      //  parked shouldn't the engine be dark or darker at least?")
      g.add(new CircleGeometry(RO - 0.12, 8), gear ? [0.02, 0.045, 0.06] : [0.5, 1.1, 1.45], X, Y, -11.05, 0, Math.PI, Math.PI / 8);
      s.add(new TorusGeometry(0.72, 0.05, 5, 16), SHINE, X, Y, -11.3);
      s.add(new TorusGeometry(0.4, 0.04, 5, 14), DK, X, Y, -11.45);
      for (const q of [-0.5, 0, 0.5]) {
        s.box(0.035, 2.05, 0.2, X + q, Y - 1.025, -11.6, BLK);
        s.box(2.05, 0.035, 0.2, X, Y + q, -11.85, BLK);
      }
      s.add(zcyl(0.2, 0.12, 0.7, DK, 10), [1, 1, 1], X, Y, -11.5);
      // THE BAY AMIDSHIPS, three metres of the block left open between its four longerons: the core between two injector
      // rings, a banded drum round its forward half with one bright band, heat-exchanger discs round its after half, six lines
      // of pipe in clamps, a pump on its elbows, a bulkhead closing each end
      for (const [dx, dy] of [
        [0.78, 0.78],
        [-0.78, 0.78],
        [0.78, -0.78],
        [-0.78, -0.78],
      ])
        s.box(0.2, 0.2, 3.2, X + dx * 1.16, Y + dy * 1.16 - 0.1, -6.0, MID);
      for (const z of [-4.52, -7.48]) s.add(zcyl(RO - 0.06, RO - 0.06, 0.08, DK, 8), [1, 1, 1], X, Y, z, 0, 0, Math.PI / 8);
      s.add(zcyl(0.5, 0.5, 3.0, DK, 12), [1, 1, 1], X, Y, -6.0);
      for (const z of [-4.75, -7.25]) s.add(new TorusGeometry(0.66, 0.07, 6, 16), SHINE, X, Y, z);
      s.add(zcyl(0.8, 0.8, 1.1, MID, 16), [1, 1, 1], X, Y, -5.45);
      for (const z of [-5.0, -5.9]) s.add(zcyl(0.85, 0.85, 0.08, DK, 16), [1, 1, 1], X, Y, z);
      s.add(zcyl(0.84, 0.84, 0.16, SHINE, 16), [1, 1, 1], X, Y, -5.45);
      for (let z = -6.2; z > -7.1; z -= 0.15) s.add(zcyl(0.8, 0.8, 0.035, MID, 14), [1, 1, 1], X, Y, z);
      for (let n = 0; n < 6; n++) {
        const a = (n / 6) * 6.283 + 0.26,
          dx = Math.cos(a) * 0.93,
          dy = Math.sin(a) * 0.93;
        tube(s, n % 2 ? SHINE : LIGHT, [X + dx, Y + dy, -4.56], [X + dx, Y + dy, -7.44], 0.05, 6);
        s.box(0.14, 0.14, 0.08, X + dx, Y + dy, -6.05, DK);
      }
      s.add(zcyl(0.16, 0.16, 0.6, SHINE, 8), [1, 1, 1], X + e * 0.55, Y - 0.6, -6.6);
      tube(s, LIGHT, [X + e * 0.55, Y - 0.6, -6.3], [X + e * 0.3, Y - 0.3, -6.1], 0.05, 5);
      // intake slats let into the block's top forward
      s.box(1.0, 0.04, 1.5, X, Y + AP + 0.005, -1.6, BLK);
      for (let n = 0; n < 6; n++) s.box(0.9, 0.04, 0.1, X, Y + AP + 0.02, -1.0 - n * 0.24, MID);
      note([7, 4, 0], [5, 5, 1, 8], 0.13, LET, X - 0.3, Y + AP + 0.03, -2.9, -Math.PI / 2, 0);
      write([9, 1, 6], 0.2, LET, X + e * (AP + 0.03), Y + 0.5, -7.75 + e * 0.25, 0, (e * Math.PI) / 2);
      // THE POWER BAY, let into the after block's outboard face behind a small access frame: five tubes standing side by
      // side between bright collars, alight in blue (what feeds the field), in a dark well
      {
        const xb = X + e * AP,
          zb = -9.1,
          BLUE = [0.22, 0.7, 2.3]; // (lit parked or flying: the owner asked for the ENGINES to be dark when she is parked, nothing else)
        s.box(0.06, 0.86, 1.36, xb, Y - 0.43, zb, BLK);
        for (const q of [-0.46, 0.46]) s.box(0.08, 0.06, 1.48, xb + e * 0.01, Y + q, zb, SHINE);
        for (const q of [-0.71, 0.71]) s.box(0.08, 0.98, 0.06, xb + e * 0.01, Y - 0.49, zb + q, SHINE);
        for (let n = -2; n <= 2; n++) {
          g.add(new CylinderGeometry(0.05, 0.05, 0.66, 8), BLUE, xb + e * 0.03, Y, zb + n * 0.25);
          for (const q of [-0.36, 0.36]) s.cyl(0.065, 0.065, 0.08, xb + e * 0.03, Y + q - 0.04, zb + n * 0.25, SHINE, 8);
        }
        g.ball(0.03, xb + e * 0.04, Y + 0.6, zb + 0.6, [0.3, 0.8, 2.0], 1, 1, 1, 4);
      }
      // running lights: red to port, green to starboard, on the block's outboard face forward and aft; three tiny status
      // lamps in a row on its top
      for (const z of [-0.6, -10.6]) g.ball(0.045, X + e * (AP + 0.02), Y + 0.25, z, e > 0 ? [0.2, 1.6, 0.5] : [1.8, 0.2, 0.15], 1, 1, 1, 4);
      for (let n = 0; n < 3; n++) g.ball(0.026, X - 0.3 + n * 0.14, Y + AP + 0.02, -8.0, n === 1 ? [1.4, 1.0, 0.4] : [0.9, 1.1, 1.4], 1, 1, 1, 4);
    }
    // HER TRANSOM is not a blank wall: a deep frame round it; let into it the slot of her manoeuvring drive behind its
    // vanes, over that a round service port in a bright ring between two bays of louvres, and under the slot a row of
    // four small sockets; her line's name across the top
    {
      const c = FERRYSEC[FERRY_S],
        z = c.z,
        y = c.mid + 0.1,
        W = 1.9;
      // (A BOX IN THIS KIT STANDS ON ITS y, IT IS NOT CENTRED ON IT. Every upright part of hers was written as if centred, so
      //  each stood half its height too high: the transom's frame, the vanes in the engines' wells, the engines' heat plates
      //  before them. Those were the "fins" the owner kept circling. The frame is gone; the rest are put where they belong.)
      s.box(W * 2 + 0.3, 0.62, 0.14, 0, y - 0.81, z - 0.05, MID);
      s.box(W * 2 + 0.1, 0.46, 0.2, 0, y - 0.73, z - 0.08, BLK);
      // (the field stood 1 cm INSIDE the dark housing's after face: hidden from close astern, and showing from further off
      //  only because depth can no longer tell 1 cm apart there. It stands clear of that face now, behind the vanes.)
      g.box(W * 2, 0.3, 0.04, 0, y - 0.65, z - 0.215, [0.5, 1.1, 1.4]);
      for (let n = -9; n <= 9; n++) s.box(0.04, 0.4, 0.1, (n * W * 2) / 19.4, y - 0.7, z - 0.29, BLK);
      s.add(new CircleGeometry(0.55, 18), BLK, 0, y + 0.75, z - 0.03, 0, Math.PI, 0);
      s.add(new TorusGeometry(0.55, 0.06, 5, 20), SHINE, 0, y + 0.75, z - 0.08);
      s.add(new TorusGeometry(0.3, 0.035, 5, 16), MID, 0, y + 0.75, z - 0.08);
      for (const e of [-1, 1]) {
        s.box(1.5, 0.9, 0.06, e * 1.9, y + 0.3, z - 0.02, BLK);
        for (let n = 0; n < 6; n++) s.box(1.4, 0.05, 0.1, e * 1.9, y + 0.4 + n * 0.14, z - 0.05, MID);
        for (const q of [-0.48, 0.48]) s.box(1.6, 0.06, 0.1, e * 1.9, y + 0.75 + q, z - 0.05, SHINE);
      }
      for (let n = -1.5; n <= 1.5; n++) {
        s.add(new CircleGeometry(0.11, 10), BLK, n * 0.9, y - 1.15, z - 0.03, 0, Math.PI, 0);
        s.add(new TorusGeometry(0.11, 0.025, 4, 12), SHINE, n * 0.9, y - 1.15, z - 0.07);
      }
      write([2, 9, 5, 3, 6], 0.22, LET3, 1.9, c.top - 0.55, z - 0.04, 0, Math.PI);
    }
    // STEADY LAMPS, tiny, each where a crew or another pilot needs one: four round each docking ring (the approach marks); a
    // white stern light high on the transom; an amber lamp over each transom hatch
    // (the ones that BLINK are added to the ships that fly: props/shiplights.js)
    {
      const c = ferryAt(0.4),
        tr = FERRYSEC[FERRY_S];
      for (const e of [-1, 1]) {
        for (let n = 0; n < 4; n++)
          g.ball(0.035, e * 2.0 + Math.cos(n * 1.5708 + 0.785) * 1.02, c.top + 0.06, c.z + Math.sin(n * 1.5708 + 0.785) * 1.02, [1.2, 1.25, 1.4], 1, 1, 1, 4);
        g.ball(0.035, e * 1.6, tr.mid + 1.72, tr.z - 0.04, [1.5, 1.0, 0.35], 1, 1, 1, 4);
      }
      g.ball(0.05, 0, tr.top - 0.25, tr.z - 0.03, [1.4, 1.4, 1.5], 1, 1, 1, 4);
    }
    // UNDER HER (the owner: "the underside should have some details suggesting hatches for landing gear, and a boarding
    // ramp"): the ramp's door in her belly forward, wider than the stripe that crosses it, its seam, its two hinges aft,
    // an actuator's slot each side, its lamp and its plate of instructions; and down each side the gear doors, a pair
    // over each strut, seam and hinges. Flying, all of it is shut and flush. Parked, the ramp is down to the deck with its
    // treads and a lit doorway over it, and the gear doors hang open beside the struts.
    {
      const r0 = ferryAt(0.3),
        r1 = ferryAt(0.47),
        zc = (r0.z + r1.z) / 2,
        Lr = r0.z - r1.z,
        yb = (r0.bot + r1.bot) / 2;
      const frame = (x, z, wx, lz, y) => {
        s.box(wx + 0.12, 0.03, 0.06, x, y - 0.035, z + lz / 2, BLK);
        s.box(wx + 0.12, 0.03, 0.06, x, y - 0.035, z - lz / 2, BLK);
        s.box(0.06, 0.03, lz, x - wx / 2, y - 0.035, z, BLK);
        s.box(0.06, 0.03, lz, x + wx / 2, y - 0.035, z, BLK);
      };
      if (!gear) s.box(2.3, 0.04, Lr, 0, yb - 0.02, zc, MID);
      frame(0, zc, 2.3, Lr, yb);
      for (const e of [-1, 1]) {
        s.box(0.3, 0.1, 0.24, e * 0.8, yb - 0.05, r1.z + 0.1, SHINE); // hinges, aft
        s.box(0.12, 0.03, 1.4, e * 1.4, yb - 0.036, zc, BLK); // the actuators' slots
        g.ball(0.03, e * 1.3, yb - 0.06, r0.z + 0.25, [1.5, 1.0, 0.35], 1, 1, 1, 4);
      }
      if (gear) {
        // the ramp, down: hinged aft, its foot on the deck forward; side stringers, treads, the doorway's light
        const foot = [0, -4.94, r1.z + 7.4],
          head = [0, r1.bot - 0.05, r1.z + 0.2];
        bar(s, MID, head, foot, 2.2, 0.1);
        for (const e of [-1, 1]) bar(s, SHINE, [e * 1.12, head[1], head[2]], [e * 1.12, foot[1] + 0.06, foot[2]], 0.08, 0.2);
        for (let n = 1; n < 18; n++) {
          const f = n / 18;
          s.box(2.0, 0.04, 0.07, 0, head[1] + (foot[1] - head[1]) * f + 0.08, head[2] + (foot[2] - head[2]) * f, DK);
        }
        // (THE DARK OPENING the owner asked for: it had been put 2 cm ABOVE her belly's skin, inside her, under the stripe and
        //  the plating: never seen. It hangs just under all of those now.)
        s.box(2.3, 0.02, Lr, 0, yb - 0.1, zc, BLK);
        g.box(2.0, 0.03, 0.08, 0, yb - 0.125, r1.z + 0.4, LAMP);
        for (const e of [-1, 1]) g.box(0.05, 0.03, 2.4, e * 1.1, yb - 0.125, zc, LAMP);
      }
      for (const e of [-1, 1])
        for (const tt of [0.3, 0.52, 0.74]) {
          const c = ferryAt(tt),
            x = e * 2.1;
          if (gear) {
            s.box(1.0, 0.05, 1.9, x, c.bot + 0.02, c.z, BLK);
            for (const q of [-1, 1]) s.box(0.04, 0.5, 1.9, x + q * 0.5, c.bot - 0.5, c.z, MID); // the doors, hanging open
          } else {
            s.box(1.0, 0.04, 1.9, x, c.bot - 0.02, c.z, MID);
            s.box(0.04, 0.03, 1.9, x, c.bot - 0.042, c.z, BLK); // the seam between the pair
          }
          frame(x, c.z, 1.0, 1.9, c.bot);
          for (const q of [-0.6, 0.6]) for (const k of [-1, 1]) s.box(0.1, 0.06, 0.2, x + k * 0.5, c.bot - 0.04, c.z + q, SHINE); // hinges
        }
    }
    // PARKED, SHE STANDS TALL (the owner: "tall landing gear out, boarding ramp lowered"): six legs, three a side, out of
    // their doors, their feet 5 m under her origin so there are 3 m of daylight under her belly. Each leg: an outer
    // cylinder bolted to the bay's roof, a bright piston out of it, a torque link across the two, a drag brace forward to
    // the bay and a side brace in to her keel, an ankle, and a broad foot with a toe plate.
    if (gear)
      for (const e of [-1, 1])
        for (const tt of [0.3, 0.52, 0.74]) {
          const c = ferryAt(tt),
            x = e * 2.1,
            xf = e * 2.75,
            top = c.bot + 0.1,
            GY = -5.0,
            knee = [x + (xf - x) * 0.45, top + (GY - top) * 0.45, c.z];
          tube(s, MID, [x, top, c.z], knee, 0.17, 8);
          s.add(new TorusGeometry(0.19, 0.035, 5, 12), DK, knee[0], knee[1] + 0.06, knee[2], Math.PI / 2, 0, 0);
          tube(s, SHINE, knee, [xf, GY + 0.3, c.z], 0.1, 8);
          tube(s, DK, [x + e * 0.1, top - 0.5, c.z + 0.2], [knee[0] + e * 0.25, knee[1] - 0.4, c.z + 0.2], 0.04, 5); // torque link
          tube(s, DK, [knee[0] + e * 0.25, knee[1] - 0.4, c.z + 0.2], [xf - e * 0.1, GY + 0.75, c.z + 0.2], 0.04, 5);
          tube(s, MID, [x, top, c.z + 0.85], [knee[0], knee[1] - 0.2, c.z + 0.05], 0.07, 6); // drag brace
          tube(s, MID, [e * 0.9, top - 0.05, c.z], [knee[0], knee[1] - 0.1, c.z], 0.06, 6); // side brace
          s.add(new SphereGeometry(0.16, 8, 6), SHINE, xf, GY + 0.3, c.z);
          s.cyl(0.52, 0.62, 0.2, xf, GY, c.z, DK, 12);
          s.box(0.5, 0.08, 0.5, xf + e * 0.5, GY + 0.04, c.z, DK);
          s.cyl(0.3, 0.3, 0.06, xf, GY + 0.2, c.z, MID, 10);
        }
    s.surf(null);
  };
  // (parked in the bay: on its gear. r15: with her far version on her gear (struts, feet, ramp plank) INSIDE the batch: the engine
  //  draws each of the four in it beyond her own swap distance (a light batch of a big built thing, PropDef `wantsFar`); her near
  //  lamps go on being drawn with it)
  def('shuttle', (s, g) => ferryB(s, g, true), { cast: true, far: (s, g) => ferryB(s, g, true, true) });
  def('shuttlefly', (s, g) => ferryB(s, g, false), { lod: false });
  def('shuttlefar', (s, g) => ferryB(s, g, false, true), { lod: false }); // (the same boat in flight, its gear up: the traffic pattern)
  // (THE COMET'S NUCLEUS only: two lobes of dark, dirty ice joined at a neck. Its coma and its two tails are gas, a volume drawn
  //  by props/comet.js; the two glowing cones this used to trail were "just a glowing cone", the owner's words.)
  def('comet', (s) => {
    const dirt = [0.1, 0.095, 0.09],
      frost = [0.42, 0.45, 0.47];
    // (small: a nucleus is a speck in its coma, not a boulder with a halo)
    s.rock(3.4, -1.5, 0.2, 0, dirt, 1.15, 0.9, 1, 8, 2, 0.42, frost);
    s.rock(2.4, 2.6, -0.4, 0.5, dirt, 1, 0.95, 0.9, 23, 2, 0.4, frost);
    s.rock(1.4, 0.7, 0, 0.2, dirt, 1.2, 0.8, 0.9, 41, 1, 0.3, dirt);
  });
  def('wheel', (s, g) => {
    // the old station, far off, still turning
    // (its rim is plate; a gold band of blanket round its outer face. The two were the same ring, the blanket over all of it.)
    s.surf('metal');
    s.torus(200, 17, 0, 0, 0, P.hull, 0, 0, 6.283, 40);
    s.surf('cloth');
    s.torus(214.5, 3.5, 0, 0, 0, P.foil, 0, 0, 6.283, 40);
    s.surf('metal');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.283;
      s.add(new BoxGeometry(8, 190, 8 - i * 0.12), P.grey, Math.cos(a) * 100, Math.sin(a) * 100, 0, 0, 0, a + Math.PI / 2); // (each its own depth: where they cross at the hub their faces would lie in one plane)
    }
    s.ball(34, 0, 0, 0, P.panel, 1, 1, 1.6, 12);
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * 6.283;
      g.ball(2.4, Math.cos(a) * 200, Math.sin(a) * 200, 17, i % 4 ? G.warm : G.teal, 1, 1, 1, 4);
    }
    s.surf(null);
  });
  // ── race day ──
  // ── flotsam ──
  // A SPACER IN A HARDSUIT, at work outside: a person, recognisably, in a suit of this universe (the owner: "this is not earth";
  // later, "don't force the 'not earth' too hard .. there can be some similarities"; of the crowd, "clothing needs to be
  // scifiy"). Nothing of him is a box: his torso a hard shell lofted from a broad chest to the waist with a raised chest plate
  // and its violet light-line, a bellows of rings at the waist down to the hip ring and its belt of pouches; every limb a
  // rounded length tapering to the next, a ball joint at shoulder, elbow, hip and knee with a bellows over the bend, a cuff
  // ring at the wrist and the ankle; gloved hands with their thumbs; boots lofted heel to toe on a dark sole with the mag
  // plate under it; the helmet a rounded shell with a wide visor of dark glass in a raised rim (a highlight lies across the
  // glass, as light does on a curved pane), lamps either side and a stub aerial; on his back the life-support pack, its
  // edges chamfered, two tanks along its sides and a cluster of attitude jets at each corner with the two main jets
  // between them, lit; the cutter in his right hand; the tether from the D-ring at his hip, slack, in a long curve to the
  // tool case at its end (its handle, its latches, its lamp), all within the room the scenery keeps for him.
  // Unit size: 4.3 m from sole to crown; he is placed at about half that, the height of a person in a hardsuit.
  // (FAR, from 120 m: the same builder: torso, hip ring, every limb bent at the same joints, the joints, the helmet and its
  //  visor, the pack and its tanks and jets, the boots, the case. Left out: light-lines, pouches, bellows, rims, cuffs, rings
  //  and the tether, a few centimetres thick at his size.)
  //
  // THE KINDS IN SUITS (f3, 16 December). The owner: "who do I see no aliens skating? we agreed long ago this universe is not
  // only humans, so when you add people doing things it is forbidden to do humans only". The people out here were all this one
  // human. Now the station's crew outside are the crowd's kinds (world/Crowd.js), each in a suit made for its own body, on this
  // same builder and doing the same jobs (adrift on a line with its case; at work on a buoy with the cutter in its right hand,
  // tethered to the buoy, its case clipped on): the cutter, the tether, the case and the work lamp are where they were for every
  // kind, so the flame (`flameSpots('spacer')`), the clip and the clamp hold for all. `SUIT[k]` says how the human's suit is made
  // over for kind k: the torso `tw` wide, `td` deep, `th` tall (each point of the body x·tw, y·th + ty, z·td; the pack rides on
  // the back wherever that is), limbs `lr` thick, arms `arm` long (the right one reaching the cutter, `ik`), legs `leg` long,
  // gloves `hand`, boots `boot`; its suit colour, its trim, its chest light. And each its own helmet. The human is made exactly as
  // before. Which kinds go outside, and how often (`share`, the crowd's shares as a guide):
  //   0 HUMAN, 1 GREY (thin limbs, a tall dome of a helmet on a long collar, a wide black visor), 2 BRUTE (broad, its second pair
  //   of arms on a ring round its lower body, a squat helmet with a slit visor over a tusked respirator), 3 ROBED (no legs to suit:
  //   its suit is a robe of hard shell from the hip ring to a hem of jets, bell sleeves, a tall domed helmet and its beard of
  //   tentacles in four jointed sleeves down its chest), 4 MACHINE (no suit: its own frame, chassis, struts and drums, a head
  //   with a lit visor band, the locator on its mast; a thruster unit on its back, grippers for hands), 5 SNOUT (short and squat,
  //   a great round helmet, its horns in sheaths, its trunk in a ringed sleeve down to its chest). The machines take more of the
  //   outside work than their share of the stands: it is what a machine is for.
  //   NOT OUTSIDE: the SLUG (a body of soft wet hide, no bones to brace on a line; it would need not a suit but a tank), the BIRD
  //   (its arms are wings with no hands: it cannot hold a cutter or a line), the CART (it goes on wheels, and out here there is
  //   nothing to roll on; the station has its drones for what a cart would do).
  // prettier-ignore
  const SUIT = [
    // 0 the human, as he always was
    { share: 0.3, tw: 1, td: 1, th: 1, ty: 0, lr: 1, arm: 1, leg: 1, hand: 1, boot: [1, 1, 1], hull: P.hull, trim: P.panel, line: [1.8, 0.8, 3.4] },
    // 1 the grey: narrow and tall, thin long limbs, long fingers, narrow boots; a pale lilac suit
    { share: 0.14, tw: 0.78, td: 0.86, th: 1.1, ty: 0, lr: 0.72, arm: 1.22, leg: 1.2, hand: 0.85, boot: [0.8, 0.9, 1.2], hull: 0xc2b4e2, trim: 0x7c7298, line: [0.3, 2.6, 2.1] },
    // 2 the brute: broad and deep, thick limbs, big hands and boots, four arms; a heavy suit in olive
    { share: 0.14, tw: 1.3, td: 1.16, th: 1.02, ty: 0, lr: 1.28, arm: 1.0, leg: 0.92, hand: 1.3, boot: [1.3, 1.1, 1.15], hull: 0x8a855e, trim: 0x5c5a46, line: [3.4, 2.1, 0.5], four: true },
    // 3 the robed one: its robe of shell, wine red with gold
    { share: 0.12, tw: 1.04, td: 1.02, th: 1, ty: 0, lr: 1.04, arm: 1, leg: 1, hand: 1, boot: [1, 1, 1], hull: 0x6e2a3e, trim: 0xb8893c, line: [3.4, 2.3, 0.4], skirt: true },
    // 4 the machine: its frame is drawn by itself (`machineBody`), in its yellow; tw/th/ty here only set its thruster unit on its back, smaller
    { share: 0.18, machine: true, tw: 0.82, td: 1, th: 0.8, ty: 0.12, lr: 1, arm: 1, leg: 1, hand: 1, boot: [1, 1, 1], hull: 0xd09a30, trim: P.panel, line: [0.3, 2.6, 2.1] },
    // 5 the snout: short and squat, thick short limbs; a sea-green suit
    { share: 0.12, tw: 1.14, td: 1.1, th: 0.62, ty: 0, lr: 1.22, arm: 0.8, leg: 0.56, hand: 1.15, boot: [1.2, 1, 0.9], hull: 0x52877a, trim: 0x96b2a6, line: [0.6, 3.0, 0.9] },
  ];
  const V3 = (a) => new Vector3(a[0], a[1], a[2]);
  /** An arm of upper length U and forearm F from shoulder S reaching wrist W (as near as it can), the elbow bent towards `pole`: [elbow, wrist]. */
  const ik = (S, W, U, F, pole) => {
    const d = V3(W).sub(V3(S)),
      L = Math.min(d.length(), (U + F) * 0.995);
    d.normalize();
    const a = (U * U - F * F + L * L) / (2 * L),
      h = Math.sqrt(Math.max(0, U * U - a * a)),
      p = V3(pole);
    p.addScaledVector(d, -p.dot(d)).normalize();
    const E = V3(S).addScaledVector(d, a).addScaledVector(p, h),
      Wc = V3(S).addScaledVector(d, L);
    return [E.toArray(), Wc.toArray()];
  };
  /** A lathe from a profile [r, y] bottom to top (its faces outward), without the slivers of no size where it meets the axis. */
  const lathe = (prof, seg, phi0 = 0, phiL = Math.PI * 2) => {
    const geo = new LatheGeometry(
        prof.map(([r, y]) => new Vector2(r, y)),
        seg,
        phi0,
        phiL,
      ),
      P3 = geo.attributes.position,
      ix = geo.index.array,
      keep = [],
      same = (p, q) => Math.abs(P3.getX(p) - P3.getX(q)) + Math.abs(P3.getY(p) - P3.getY(q)) + Math.abs(P3.getZ(p) - P3.getZ(q)) < 1e-6;
    for (let i = 0; i < ix.length; i += 3)
      if (!same(ix[i], ix[i + 1]) && !same(ix[i + 1], ix[i + 2]) && !same(ix[i], ix[i + 2])) keep.push(ix[i], ix[i + 1], ix[i + 2]);
    geo.setIndex(keep);
    return geo;
  };
  /** The radius of a profile at height y. */
  const rAt = (prof, y) => {
    for (let i = 1; i < prof.length; i++)
      if (y <= prof[i][1]) {
        const [r0, y0] = prof[i - 1],
          [r1, y1] = prof[i];
        return r0 + ((r1 - r0) * (y - y0)) / Math.max(1e-6, y1 - y0);
      }
    return prof[prof.length - 1][0];
  };
  const astroB = (s, g, far, work = false, kind = 0) => {
    const Q = SUIT[kind],
      N = far ? 4 : 6,
      NL = far ? 4 : 8; // (r17: the limbs eight-sided near: six read as square tubes at 10-20 m, "toy robots")
    const { tw, td, th, ty } = Q,
      bz = -0.36 * (td - 1),
      T = (x, y, z) => [x * tw, y * th + ty, z * td], // (a point of the human's body, on this kind's build)
      TB = (x, y, z) => [x * tw, y * th + ty, z + bz]; // (a point of the pack, which rides on the back wherever that is)
    const sec = (w, d, y, k = 1) => ({
      pts: far
        ? [
            [w, d * 0.55],
            [w * 0.6, d],
            [-w * 0.6, d],
            [-w, d * 0.55],
            [-w, -d * 0.7],
            [-w * 0.55, -d],
            [w * 0.55, -d],
            [w, -d * 0.7],
          ].map(([x, z]) => [x * k, z * k])
        : Array.from({ length: 14 }, (_, i) => {
            const a = 0.22 + (i / 14) * Math.PI * 2,
              c = Math.cos(a),
              sn = Math.sin(a);
            return [w * k * Math.sign(c) * Math.abs(c) ** 0.62, d * k * Math.sign(sn) * Math.abs(sn) ** 0.7 * (sn < 0 ? 1 : 1.0)];
          }),
      z: y,
    });
    const upright = (geo, smooth = false) => {
      geo.rotateX(-Math.PI / 2).rotateY(Math.PI); // (lofted along z: its z becomes height, its front faces +z)
      if (!smooth) return geo;
      // (r17: near, the shell is shaded smooth, its shoulders rounding over into the top: a suit, not a faceted crate)
      geo.deleteAttribute('normal');
      const m = mergeVertices(geo, 1e-4);
      m.computeVertexNormals();
      return m;
    };
    // a rounded limb from a to b, tapering, carried a little into the next so that no joint shows a gap
    const limb = (a, b, r, rb, col = Q.hull) => {
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        L = Math.hypot(...d),
        e = (rb * 0.5) / L,
        b2 = [b[0] + d[0] * e, b[1] + d[1] * e, b[2] + d[2] * e];
      s.surf('cloth');
      if (far) rod3(s, col, a, b2, r + rb);
      else tube(s, col, a, b2, r, NL, rb);
      s.surf('metal');
    };
    const joint = (p, r, big = false) => {
      if (!far) s.add(new SphereGeometry(r, big ? 8 : 6, big ? 4 : 3), P.grey, p[0], p[1], p[2]); // (r17: the elbows and knees 8 x 4, round from the road; shoulder and hip are under the guard and in the shell)
    };
    // a bellows over a bend: rings square to the limb from p towards q, a little way along it
    const bellows = (p, q, r, n = 1) => {
      if (far) return;
      const d = new Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize();
      for (let i = 1; i <= n; i++) {
        const t = 0.1 * i;
        s.add(
          along(
            new CylinderGeometry(r, r, 0.035, 8, 1, true), // (r17: open: the limb fills it)
            [p[0] + d.x * t, p[1] + d.y * t, p[2] + d.z * t],
            [p[0] + d.x * (t + 0.035), p[1] + d.y * (t + 0.035), p[2] + d.z * (t + 0.035)],
          ),
          Q.trim,
        );
      }
    };
    const cuff = (p, q, r) => {
      if (far) return;
      const d = new Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize();
      s.add(
        along(
          new CylinderGeometry(r, r, 0.1, 7),
          [p[0] - d.x * 0.05, p[1] - d.y * 0.05, p[2] - d.z * 0.05],
          [p[0] + d.x * 0.05, p[1] + d.y * 0.05, p[2] + d.z * 0.05],
        ),
        P.grey,
      );
    };
    // the boot, lofted from heel to toe, on its sole and the mag plate under that (a machine's foot is the same block, plainer)
    const boot = (an, B = Q.boot) => {
      const bt = loft(
        [
          [-0.22, 0.16, 0.2],
          [-0.05, 0.18, 0.26],
          [0.22, 0.17, 0.2],
          [0.38, 0.14, 0.12],
        ].map(([z, w, h]) => ({
          pts: [
            [w * 0.7, h],
            [w, h * 0.45],
            [w, 0],
            [-w, 0],
            [-w, h * 0.45],
            [-w * 0.7, h],
          ],
          z,
        })),
      );
      if (far) s.box(0.34 * B[0], 0.24 * B[1], 0.6 * B[2], an[0], an[1] - 0.32 * B[1], an[2] + 0.08 * B[2], P.grey);
      else s.add(bt, P.grey, an[0], an[1] - 0.3 * B[1], an[2], 0, 0, 0, B[0], B[1], B[2]);
      s.box(0.38 * B[0], 0.07, 0.64 * B[2], an[0], an[1] - 0.36 * B[1], an[2] + 0.07 * B[2], P.dark); // (its sole)
      if (!far) s.box(0.24 * B[0], 0.04, 0.3 * B[2], an[0], an[1] - 0.39 * B[1], an[2] + 0.04 * B[2], P.black); // (the mag plate)
    };
    // the human's arms (right: the cutter; left: up and out) and legs, as he holds them
    const ARMS = [
      [
        [0.52, 1.05, 0],
        [0.95, 0.66, 0.2],
        [1.04, 0.22, 0.56],
      ],
      [
        [-0.52, 1.05, 0],
        [-1.0, 1.32, 0.06],
        [-1.3, 1.86, 0.3],
      ],
    ];
    const LEGS = [
      [
        [0.21, -0.45, 0],
        [0.3, -1.12, 0.18],
        [0.3, -1.84, -0.04],
      ],
      [
        [-0.21, -0.45, 0],
        [-0.28, -1.05, -0.08],
        [-0.3, -1.8, -0.3],
      ],
    ];
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
      addk = (a, d, k) => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k];
    // where the tether starts (the D-ring at the left hip), and where it goes
    const DR = Q.machine ? [-0.42, -0.47, 0.14] : T(-0.42, -0.47, 0.14),
      [ex, ey, ez] = work ? [1.12, -1.33, 1.53] : [-1.42, -2.72, 1.24],
      tpts = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6,
        sag = Math.sin(t * Math.PI);
      tpts.push([
        DR[0] + (ex - DR[0]) * t - sag * (work ? 0.1 : 0.35),
        DR[1] + (ey - DR[1]) * t - sag * (work ? 0.45 : -0.25),
        DR[2] + (ez - DR[2]) * t + sag * 0.18,
      ]);
    }
    // where the case is clipped at work: to the left thigh (or the robe), wherever this kind's is
    let caseAt = [-0.84, -0.95, 0.05];
    // the human's right hand, on the cutter: every kind's is put there
    const hand0 = (() => {
      const [, el, wr] = ARMS[0],
        d = V3(wr).sub(V3(el)).normalize();
      return V3(wr).addScaledVector(d, 0.17).toArray();
    })();
    /** An arm from S whose hand (hl from the wrist along the forearm) is at Hp: [elbow, wrist]. */
    const reach = (S, Hp, U, F, pole, hl) => {
      let W = Hp,
        r = null;
      for (let i = 0; i < 4; i++) {
        r = ik(S, W, U, F, pole);
        const d = V3(r[1]).sub(V3(r[0])).normalize();
        W = V3(Hp).addScaledVector(d, -hl).toArray();
      }
      return ik(S, W, U, F, pole);
    };
    if (Q.machine) {
      caseAt = [-0.79, -0.95, 0.05]; // (against the cover of its thigh)
      machineBody(s, g, far, Q, { ARMS, LEGS, boot, upright });
    } else {
      // the torso: the hard shell, the chest plate standing proud on it
      // (r17, the review's W1 "boxy limbs and torso": the shell's section was eight straight sides; near it is a rounded
      //  section of fourteen points (a squared ellipse, flatter across the chest than round the flanks) in five rings from the
      //  hip up through the chest to the shoulders' slope. Far it is the old eight-sided shell, the same outline.)
      const R = (w, d, y) => sec(w * tw, d * td, y * th + ty);
      s.surf('paint');
      s.add(
        upright(
          loft(
            far
              ? [R(0.36, 0.27, -0.05), R(0.44, 0.31, 0.3), R(0.53, 0.36, 0.85), R(0.4, 0.3, 1.24)]
              : [R(0.36, 0.27, -0.05), R(0.43, 0.31, 0.3), R(0.52, 0.36, 0.8), R(0.5, 0.35, 1.08), R(0.38, 0.29, 1.26)],
          ),
          !far,
        ),
        Q.hull,
      );
      if (!far) {
        // the chest plate: a shallow shell on the front of the chest, a few centimetres proud
        s.surf('metal');
        s.add(
          loft(
            [
              [0.42, 0.62, 0.0],
              [0.5, 0.95, 0.05],
              [0.36, 1.18, 0.0],
            ].map(([w, y, dz]) => ({
              pts: [
                [w, 0.0],
                [w * 0.7, 0.07],
                [-w * 0.7, 0.07],
                [-w, 0.0],
                [-w * 0.8, -0.1],
                [w * 0.8, -0.1],
              ].map(([x, z]) => [x * tw, (z + 0.33 + dz) * td]),
              z: y * th + ty,
            })),
          ).rotateX(-Math.PI / 2),
          Q.trim,
        );
        g.box(0.5 * tw, 0.045, 0.04, 0, 0.84 * th + ty, 0.44 * td, Q.line); // the light-line across it
        g.box(0.05, 0.2, 0.04, 0.22 * tw, 0.98 * th + ty, 0.43 * td, [0.3, 2.6, 2.1]);
      }
      // the waist: a bellows of rings down to the hip ring and its belt
      s.surf('cloth');
      s.add(new CylinderGeometry(0.36, 0.34, 0.42, N), Q.trim, 0, -0.18 * th + ty, 0, 0, 0, 0, tw, th, td);
      s.surf('metal');
      if (!far) for (const y of [-0.13]) s.add(new TorusGeometry(0.355, 0.035, 3, 8), P.grey, 0, y * th + ty, 0, Math.PI / 2, 0, 0, tw, td, 1);
      s.add(new CylinderGeometry(0.4, 0.38, 0.2, far ? 5 : 10), P.grey, 0, -0.42 * th + ty, 0, 0, 0, 0, tw, th, td);
      if (!far) {
        for (const a of [0.9, 2.2]) {
          const x = Math.sin(a) * 0.39 * tw,
            z = Math.cos(a) * 0.39 * td;
          s.add(new BoxGeometry(0.16, 0.18, 0.1), P.dark, x, -0.46 * th + ty, z, 0, a, 0); // (the pouches on the belt, rounded by their lids)
        }
        s.add(new TorusGeometry(0.07, 0.022, 3, 6), P.grey, ...T(-0.4, -0.45, 0.12), 0, Math.PI / 2 - 0.3, 0); // the D-ring for the tether
      }
      // THE ARMS. The human's as they were; any other kind's from its own shoulders, its right hand on the cutter where his is
      // (`ik`), its left held as his is, at its own length. The brute's lower pair from the ring round its lower body: at work
      // the lower right steadies the cutter's tail and the lower left holds the tether by the D-ring; adrift, both out.
      s.surf('metal');
      const lr = Q.lr,
        arms = [];
      if (!kind) for (const a of ARMS) arms.push([...a, 1]);
      else {
        const U = len(ARMS[0][0], ARMS[0][1]) * Q.arm,
          F = len(ARMS[0][1], ARMS[0][2]) * Q.arm,
          Sr = T(...ARMS[0][0]),
          Sl = T(...ARMS[1][0]);
        arms.push([Sr, ...reach(Sr, hand0, U, F, [1, 0, -0.4], 0.17 * Q.hand), 1]);
        const El = addk(Sl, sub(ARMS[1][1], ARMS[1][0]), Q.arm);
        arms.push([Sl, El, addk(El, sub(ARMS[1][2], ARMS[1][1]), Q.arm), 1]);
        if (Q.four) {
          const S2r = [0.6, 0.22, 0.06],
            S2l = [-0.6, 0.22, 0.06],
            hold = tpts[0].map((v, i) => v + (tpts[1][i] - v) * 0.55), // (a hand on the line, a little way out from the D-ring)
            hl = 0.17 * Q.hand * 0.9;
          arms.push([S2r, ...reach(S2r, work ? [1.12, -0.08, 0.86] : [1.25, -0.5, 0.55], U * 0.85, F * 0.85, [1, -0.4, -0.6], hl), 0.82]);
          arms.push([S2l, ...reach(S2l, hold, U * 0.85, F * 0.85, [-1, -0.2, -0.6], hl), 0.82]);
          // (the ring the lower pair turn in, round the lower body)
          if (!far) s.add(new TorusGeometry(0.5, 0.05, 4, 16), Q.trim, 0, 0.22, 0.02, Math.PI / 2, 0, 0, 1.12, 0.76, 1);
        }
      }
      for (const [sh, el, wr, sz] of arms) {
        const k = Math.sign(sh[0]),
          A = lr * sz;
        joint(sh, 0.2 * A);
        limb(sh, el, 0.17 * A, 0.15 * A);
        joint(el, 0.15 * A, true);
        bellows(el, wr, 0.16 * A, 2); // (r17: two rings over the elbow, the joint reads as a suit's)
        // (the robed one's sleeves open out to the wrist, as its robe's do)
        limb(el, wr, 0.15 * A, (Q.skirt ? 0.19 : 0.125) * A);
        cuff(wr, el, (Q.skirt ? 0.2 : 0.15) * A);
        // the shoulder guard over the joint: a shell, its rim
        if (!far) s.add(new SphereGeometry(0.31 * A, 6, 2, 0, Math.PI * 2, 0, Math.PI / 2), Q.trim, sh[0] * 0.98, sh[1] + 0.05 * A, sh[2], 0, 0, -k * 0.55);
        // the gloved hand: the palm and fingers in one rounded mass, the thumb
        const H = Q.hand * (sz < 1 ? 0.9 : 1),
          d = new Vector3(wr[0] - el[0], wr[1] - el[1], wr[2] - el[2]).normalize(),
          h = [wr[0] + d.x * 0.17 * H, wr[1] + d.y * 0.17 * H, wr[2] + d.z * 0.17 * H];
        // (r16: the far version had no hands, so the cutter's light hung off the end of the arm: the hand is kept, plainer)
        s.add(new SphereGeometry(0.12 * H, N, far ? 2 : 3), P.grey, h[0], h[1], h[2], 0, 0, 0, 1.15, 1.25 * (kind === 1 ? 1.3 : 1), 0.8);
        if (!far)
          tube(
            s,
            P.grey,
            [h[0] - d.x * 0.06 * H, h[1] - d.y * 0.06 * H, h[2] - d.z * 0.06 * H],
            [h[0] + 0.02 * H, h[1] + 0.04 * H, h[2] + 0.14 * H],
            0.04 * H,
            6,
            0.035 * H,
          );
      }
      if (Q.skirt) caseAt = robe(s, g, far, Q, T);
      else {
        const legs = kind
          ? LEGS.map(([hp0, kn0, an0]) => {
              const hp = T(hp0[0], hp0[1], hp0[2]),
                kn = addk(hp, sub(kn0, hp0), Q.leg);
              hp[2] = hp0[2];
              return [hp, kn, addk(kn, sub(an0, kn0), Q.leg)];
            })
          : LEGS;
        for (const [hp, kn, an] of legs) {
          joint(hp, 0.2 * lr);
          limb(hp, kn, 0.2 * lr, 0.18 * lr);
          joint(kn, 0.17 * lr, true);
          bellows(kn, an, 0.19 * lr, 2);
          limb(kn, an, 0.18 * lr, 0.14 * lr);
          cuff(an, kn, 0.17 * lr);
          if (!far) s.add(new SphereGeometry(0.15 * lr, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), Q.trim, kn[0], kn[1], kn[2] + 0.1 * lr, Math.PI / 2 - 0.2, 0, 0); // the knee cop
          boot(an);
        }
        if (kind) {
          // (the case on the left thigh, against it)
          const [hp, kn] = legs[1],
            m = addk(hp, sub(kn, hp), 0.6);
          caseAt = [m[0] - 0.19 * lr - 0.34, m[1], m[2] + 0.05];
        }
      }
      // the helmet: the neck ring, the shell, the visor of dark glass in its rim, the highlight across the glass, lamps, aerial
      // (r16: kept in the far version too, plainer: without it the head floated free of the shoulders)
      if (!kind) {
        s.add(new CylinderGeometry(0.3, 0.34, far ? 0.2 : 0.16, far ? 6 : 10), P.grey, 0, 1.28, 0);
        s.surf('paint');
        s.add(new SphereGeometry(0.46, far ? 6 : 9, far ? 4 : 6), P.hull, 0, 1.7, 0, 0, 0, 0, 1, 1.05, 1.08);
        s.add(new SphereGeometry(0.478, far ? 4 : 10, far ? 1 : 3, Math.PI * 0.5 - 1.05, 2.1, 1.05, 0.95), P.black, 0, 1.7, 0, 0, 0, 0, 1, 1.05, 1.08); // (r17: near 10 x 3, its rim round, not a row of flats)
        s.surf('metal');
        if (!far) {
          // the highlight on the glass: two thin pale streaks lying on the curve of the visor, as the light lies on a curved pane
          for (const [az, el, w] of [
            [-0.42, 0.28, 0.22],
            [-0.2, 0.36, 0.09],
          ]) {
            const nx = Math.sin(az) * Math.cos(el),
              ny = Math.sin(el),
              nz = Math.cos(az) * Math.cos(el);
            g.add(new BoxGeometry(w, 0.022, 0.01), [0.5, 0.56, 0.68], nx * 0.486, 1.7 + ny * 0.51, nz * 0.524, -el, az, -0.35);
          }
          for (const k of [-1, 1]) {
            s.add(new CylinderGeometry(0.09, 0.1, 0.16, 6), P.dark, k * 0.47, 1.74, 0.08, 0, 0, (k * Math.PI) / 2); // (the lamp housings)
            g.ball(0.075, k * 0.5, 1.74, 0.17, [4.6, 4.6, 4.1], 1, 1, 1, 5);
          }
          // THE BROW LAMP that finds him from the road (the brief: lights that read at 150 m): a bar over the visor in its housing,
          // a strip of white light the width of his helmet, as bright as the glow is allowed to bloom
          // (r17, the review's W1 "a cube head lamp": it was a box on his brow. Now the housing is a band lying on the helmet's
          //  curve over the visor, the strip of light let into it along the same curve)
          s.add(new CylinderGeometry(0.325, 0.42, 0.13, 10, 1, true, -0.62, 1.24), P.dark, 0, 2.0, 0.0, 0, 0, 0, 1, 1, 1.08);
          g.add(new CylinderGeometry(0.367, 0.41, 0.06, 10, 1, true, -0.55, 1.1), [5, 5, 4.6], 0, 2.0, 0.0, 0, 0, 0, 1, 1, 1.08);
          tube(s, P.dark, [-0.3, 2.0, -0.2], [-0.42, 2.46, -0.32], 0.02, 4); // the stub aerial
          g.ball(0.035, 0.36, 1.92, 0.3, [0.3, 2.6, 2.1], 1, 1, 1, 5); // (its status lamp, a bead, not a cube)
        }
      } else helmetOf(s, g, far, kind, Q, T(0, 1.26, 0)[1]);
    }
    // the pack on his back: chamfered, its tanks, a cluster of jets at each corner, the main jets between, the lamp on top
    if (far) s.box(0.84 * tw, 1.8 * th, 0.56, ...TB(0, -0.56, -0.58), P.panel);
    else
      s.add(
        loft(
          [
            [-0.3, 0.38, 0.18],
            [-0.38, 0.42, 0.22],
            [-0.8, 0.42, 0.22],
            [-0.86, 0.36, 0.17],
          ].map(([z, w, d]) => ({
            pts: [
              [w * 0.8, 1.24],
              [w, 1.1],
              [w, -0.44],
              [w * 0.8, -0.56],
              [-w * 0.8, -0.56],
              [-w, -0.44],
              [-w, 1.1],
              [-w * 0.8, 1.24],
            ].map(([x, y]) => [x * tw, y * th + ty]),
            z: z + bz,
          })),
        ).rotateX(0),
        P.panel,
      );
    for (const k of [-1, 1]) {
      s.add(new CylinderGeometry(0.12, 0.12, 1.3, N), P.grey, ...TB(k * 0.5, 0.34, -0.68), 0, 0, 0, 1, th, 1);
      if (!far)
        for (const y of [1.18, -0.5]) {
          s.box(0.16, 0.16, 0.16, ...TB(k * 0.5, y - 0.08, -0.82), P.dark);
          if (!far) {
            tube(s, P.black, TB(k * 0.58, y, -0.82), TB(k * 0.68, y, -0.82), 0.025, 4, 0.045, true);
            // (r17: one jet a corner, not two: a figure's worth of triangles back for his limbs)
          }
        }
      if (!far) {
        s.add(new CylinderGeometry(0.08, 0.14, 0.22, N, 1, true), P.dark, ...TB(k * 0.2, -0.66, -0.72));
        s.add(new CylinderGeometry(0.08, 0.08, 0.02, N), P.dark, ...TB(k * 0.2, -0.56, -0.72));
      }
      if (!far) g.add(new CircleGeometry(0.11, 9), [0.3, 2.6, 2.1], ...TB(k * 0.2, -0.775, -0.72), Math.PI / 2, 0, 0);
    }
    // (r17, W1: the pack's two umbilicals, from its flanks round under each arm to the connectors either side of the chest)
    if (!far && !Q.machine)
      for (const k of [-1, 1]) {
        const H = [T(k * 0.44, 0.62, -0.42), T(k * 0.53, 0.52, -0.12), T(k * 0.5, 0.46, 0.2), T(k * 0.3, 0.5, 0.36)];
        for (let i = 0; i < 3; i++) tube(s, P.black, H[i], H[i + 1], 0.045, 5, 0.045, true);
        s.box(0.14, 0.12, 0.07, ...T(k * 0.3, 0.44, 0.33), P.dark);
      }
    // the pack's lights: a strobe in a housing on its top, and a strip of light down each of its back edges, the length of him
    // (and on a short whip over the pack his locator, the size of a fist, red: the one light of him a driver sees at 150 m)
    s.cyl(0.1, 0.12, 0.08, ...TB(0, 1.2, -0.58), P.dark, 6);
    // (r16: the whip and the locator's foot are kept far off: the locator's light is drawn with the far version, and hung in the air)
    // (r17, the review's SF4: the whip was 5 cm thick at a figure 4.3 m tall drawn at half that, under a pixel even on the props
    //  sheet, and the locator on it a 0.4 m drum of light 1.1 m over the pack: "a small pale cube hangs above the helmet". Now
    //  the whip is a seen one, 10 cm at its boss tapering to 4, rising from the pack's right shoulder beside the helmet, not
    //  over it; the locator a red bead the size of a fist in a collar at its tip. The whip is held into the far version.)
    // (f3: a machine's locator is the lamp on its own mast: `machineBody`)
    if (!Q.machine) {
      s.cyl(0.085, 0.1, 0.07, ...TB(0.3, 1.19, -0.66), P.dark, far ? 5 : 8);
      s.held(() => tube(s, P.grey, TB(0.3, 1.24, -0.66), TB(0.4, 1.98, -0.74), 0.05, far ? 4 : 6, 0.022));
      s.cyl(0.06, 0.06, 0.05, ...TB(0.4, 1.96, -0.74), P.dark, far ? 5 : 8);
      g.ball(0.075, ...TB(0.4, 2.06, -0.74), [5, 0.6, 0.4], 1, 1, 1, 6);
    }
    for (const k of [-1, 1]) g.box(0.18, 1.3 * th, 0.05, ...TB(k * 0.28, -0.3, -0.875), [0.5, 3.8, 3.3]);
    // the cutter in his right hand (r16: its body kept far off too, so its light is in his hand, not beside it)
    s.add(zcyl(0.07, 0.08, 0.48, P.dark, far ? 5 : 8), [1, 1, 1], 1.12, 0.12, 0.78);
    if (!far) {
      // lit: a band of light round its body, the nozzle white-hot, and at work its flame
      g.add(new CylinderGeometry(0.085, 0.085, 0.06, 8), [0.5, 3.8, 3.3], 1.12, 0.12, 0.92, Math.PI / 2, 0, 0);
      g.add(new CircleGeometry(0.05, 6), [4.6, 4.2, 5], 1.12, 0.12, 1.025);
      // (at work, its flame: soft fire, `flameSpots('spacer')` below)
      // the tether: from the D-ring, slack in a long curve, to the tool case (at work: to the clip on what he is working on), with a
      // line of light along its whole length (the brief: findable from the road)
      for (let i = 0; i < 6; i++) {
        tube(g, [3.4, 2.1, 0.5], tpts[i], tpts[i + 1], 0.055, 4, 0.055, true); // (r17: the 3 cm solid line that lay hidden inside this one is gone; open: its segments meet end to end)
      }
    }
    // AT WORK, his work lamp: clamped to the buoy's upper cone on a short arm, its head over his shoulder looking down at the
    // flame, the lens lit, and a band of amber round its housing that is what a driver sees of him from far off
    // (the brief: lights that read at 150 m; the buoy's axis is at (1.12, y, 2.3) in his frame, its upper cone 0.75 out)
    if (work) {
      const clamp = [1.12, 1.62, 1.6],
        rear = [1.5, 2.55, 1.05],
        d = new Vector3(1.12 - rear[0], 0.12 - rear[1], 1.025 - rear[2]).normalize(),
        front = [rear[0] + d.x * 0.42, rear[1] + d.y * 0.42, rear[2] + d.z * 0.42];
      s.box(0.3, 0.3, 0.22, clamp[0], clamp[1] - 0.15, clamp[2], P.dark);
      tube(s, P.grey, clamp, rear, 0.05, 5);
      s.add(along(new CylinderGeometry(0.32, 0.3, 0.42, far ? 6 : 10), rear, front), P.dark, 0, 0, 0);
      if (!far) {
        g.add(
          along(new CylinderGeometry(0.27, 0.27, 0.04, 10), front, [front[0] + d.x * 0.04, front[1] + d.y * 0.04, front[2] + d.z * 0.04]),
          [5, 4.8, 4.2],
          0,
          0,
          0,
        );
        g.add(
          along(
            new CylinderGeometry(0.34, 0.33, 0.18, 12, 1, true),
            [rear[0] + d.x * 0.1, rear[1] + d.y * 0.1, rear[2] + d.z * 0.1],
            [rear[0] + d.x * 0.28, rear[1] + d.y * 0.28, rear[2] + d.z * 0.28],
          ),
          [5, 2.6, 0.4],
          0,
          0,
          0,
        ); // (a band of amber round the housing: from the road, the lamp's head is seen side on)
      }
    }
    // the tool case at the end of the line: chamfered, a handle, latches, a lamp (at work it is clipped to his thigh)
    {
      const [cx, cy, cz] = work ? caseAt : [-1.42, -2.92, 1.24];
      if (far) s.box(0.8, 0.4, 0.6, cx, cy - 0.2, cz, P.grey);
      else
        s.add(
          loft(
            [
              [-0.3, 0.32],
              [-0.26, 0.36],
              [0.26, 0.36],
              [0.3, 0.32],
            ].map(([z, w]) => ({
              pts: [
                [w, 0.2],
                [w + 0.04, 0.14],
                [w + 0.04, -0.14],
                [w, -0.2],
                [-w, -0.2],
                [-w - 0.04, -0.14],
                [-w - 0.04, 0.14],
                [-w, 0.2],
              ].map(([x, y]) => [x + cx, y + cy]),
              z: z + cz,
            })),
          ),
          P.grey,
        );
      if (!far) {
        bar(s, P.dark, [cx - 0.16, cy + 0.2, cz], [cx - 0.12, cy + 0.3, cz], 0.05);
        bar(s, P.dark, [cx + 0.16, cy + 0.2, cz], [cx + 0.12, cy + 0.3, cz], 0.05);
        bar(s, P.dark, [cx - 0.14, cy + 0.3, cz], [cx + 0.14, cy + 0.3, cz], 0.05);
        for (const k of [-1, 1]) s.box(0.08, 0.1, 0.05, cx + k * 0.22, cy + 0.06, cz + 0.32, P.dark);
        g.box(0.12, 0.05, 0.03, cx, cy - 0.06, cz + 0.33, G.gold);
      }
    }
    s.surf(null);
  };
  // THE HELMETS OF THE OTHER KINDS (the human's is in astroB): each a lathe of its own outline on the neck ring at `top` (the top
  // of the torso shell), its visor of dark glass let into the same outline, the highlight across the glass, a lamp either side,
  // the brow lamp in its band over the visor, the stub aerial and its bead; and what each kind's head needs of it.
  function helmetOf(s, g, far, kind, Q, top) {
    // [neck ring: r, height, lift], the outline [r, y] from its foot up, its depth, the visor's band (from, to, arc), the
    // lamps' height, the brow band's height, and where it sits forward
    // prettier-ignore
    const H = {
      // the grey: its long neck in a tall collar, a dome taller than it is wide and widest high up, the visor a wide black band
      1: { neck: [0.23, 0.42, 0.04], prof: [[0.22, 0], [0.31, 0.08], [0.41, 0.28], [0.49, 0.55], [0.52, 0.8], [0.5, 0.98], [0.42, 1.14], [0.27, 1.27], [0, 1.32]], zs: 1.06, vis: [0.34, 0.84, 2.2], lamp: 0.58, brow: 0.98, fz: 0.02 },
      // the brute: low and broad, set forward on a wide ring (its head is carried low), a slit of a visor
      2: { neck: [0.36, 0.12, 0.0], prof: [[0.36, 0], [0.48, 0.1], [0.54, 0.28], [0.53, 0.46], [0.46, 0.62], [0.31, 0.74], [0, 0.8]], zs: 1.0, vis: [0.36, 0.53, 1.9], lamp: 0.3, brow: 0.67, fz: 0.08 },
      // the robed one: a tall dome for its domed head, a tall narrow visor
      3: { neck: [0.3, 0.16, 0.0], prof: [[0.3, 0], [0.41, 0.12], [0.46, 0.36], [0.46, 0.66], [0.41, 0.92], [0.3, 1.12], [0.15, 1.24], [0, 1.28]], zs: 1.04, vis: [0.3, 0.8, 1.6], lamp: 0.5, brow: 0.95, fz: 0.0 },
      // the snout: a great round helmet for its great head
      5: { neck: [0.32, 0.14, 0.0], prof: [[0.34, 0], [0.5, 0.1], [0.6, 0.3], [0.62, 0.55], [0.57, 0.8], [0.44, 0.98], [0.24, 1.1], [0, 1.14]], zs: 1.0, vis: [0.5, 0.8, 2.0], lamp: 0.55, brow: 0.94, fz: 0.0 },
    }[kind];
    const [nr, nh, lift] = H.neck,
      hb = top + nh + lift - 0.02, // (the helmet's foot, on its ring)
      fz = H.fz,
      prof = H.prof,
      zs = H.zs,
      at = (y, az, out = 0) => {
        const r = rAt(prof, y) + out;
        return [Math.sin(az) * r, hb + y, fz + Math.cos(az) * r * zs];
      };
    s.add(new CylinderGeometry(nr * 0.92, nr, nh + 0.04, far ? 6 : 10), P.grey, 0, top + lift + nh / 2, fz * 0.5);
    s.surf('paint');
    s.add(lathe(prof, far ? 6 : 12), Q.hull, 0, hb, fz, 0, 0, 0, 1, 1, zs);
    // the visor: the outline itself, a little proud, over the arc of the face
    const [v0, v1, arc] = H.vis,
      vp = [];
    for (let i = 0; i <= (far ? 1 : 4); i++) {
      const y = v0 + ((v1 - v0) * i) / (far ? 1 : 4);
      vp.push([rAt(prof, y) * 1.03 + 0.006, y]);
    }
    s.add(lathe(vp, far ? 4 : 10, -arc / 2, arc), P.black, 0, hb, fz, 0, 0, 0, 1, 1, zs);
    s.surf('metal');
    if (far) return;
    // the visor's rim, a band of the trim round its top and bottom edge
    for (const y of [v0 - 0.025, v1 + 0.025]) {
      const r = rAt(prof, y) * 1.03 + 0.012;
      s.add(new CylinderGeometry(r, r, 0.05, 12, 1, true, -arc / 2 - 0.06, arc + 0.12), Q.trim, 0, hb + y, fz, 0, 0, 0, 1, 1, zs);
    }
    // the highlight on the glass
    const vm = (v0 + v1) / 2;
    for (const [az, dy, w] of [
      [-0.42, 0.06, 0.22],
      [-0.2, 0.1, 0.09],
    ]) {
      const p = at(vm + dy * (v1 - v0) * 2, az, 0.02);
      g.add(new BoxGeometry(w, 0.022, 0.01), [0.5, 0.56, 0.68], p[0], p[1], p[2], -0.3, az, -0.35);
    }
    // the lamps either side
    for (const k of [-1, 1]) {
      const r = rAt(prof, H.lamp);
      s.add(new CylinderGeometry(0.09, 0.1, 0.16, 6), P.dark, k * (r + 0.01), hb + H.lamp, fz + 0.08, 0, 0, (k * Math.PI) / 2);
      g.ball(0.075, k * (r + 0.04), hb + H.lamp, fz + 0.17, [4.6, 4.6, 4.1], 1, 1, 1, 5);
    }
    // the brow lamp in its band, lying on the outline over the visor
    {
      const y = H.brow,
        r0 = rAt(prof, y - 0.065) + 0.012,
        r1 = rAt(prof, y + 0.065) + 0.012;
      s.add(new CylinderGeometry(r1, r0, 0.13, 10, 1, true, -0.62, 1.24), P.dark, 0, hb + y, fz, 0, 0, 0, 1, 1, zs);
      g.add(new CylinderGeometry(r1 + 0.012, r0 + 0.012, 0.06, 10, 1, true, -0.55, 1.1), [5, 5, 4.6], 0, hb + y, fz, 0, 0, 0, 1, 1, zs);
    }
    // the stub aerial at the back, and its bead
    {
      const y = prof[prof.length - 1][1] * 0.72,
        a = at(y, -2.4, -0.03);
      tube(s, P.dark, a, [a[0] - 0.1, a[1] + 0.46, a[2] - 0.12], 0.02, 4);
      const b = at(H.brow - 0.1, 0.75, 0.01);
      g.ball(0.035, b[0], b[1], b[2], [0.3, 2.6, 2.1], 1, 1, 1, 5);
    }
    if (kind === 2) {
      // THE BRUTE'S RESPIRATOR under the visor: a drum standing out of the helmet's lower face, its grille, a filter either
      // side, and its tusks in two sheaths of bone-white hard shell curving up from either side of it
      const y = hb + 0.16,
        z = fz + 0.42;
      s.add(new CylinderGeometry(0.13, 0.17, 0.32, 10), Q.trim, 0, y, z + 0.2, Math.PI / 2, 0, 0);
      s.add(new CircleGeometry(0.115, 10), P.black, 0, y, z + 0.365);
      s.add(new TorusGeometry(0.125, 0.02, 4, 12), P.grey, 0, y, z + 0.36);
      for (let i = -1; i <= 1; i++) s.add(new BoxGeometry(0.18, 0.016, 0.01), P.grey, 0, y + i * 0.045, z + 0.368);
      for (const k of [-1, 1]) {
        s.add(along(new CylinderGeometry(0.075, 0.075, 0.22, 8), at(0.12, k * 0.78, -0.04), at(0.12, k * 0.78, 0.18)), P.dark, 0, 0, 0);
        s.add(along(new ConeGeometry(0.055, 0.36, 8), [k * 0.12, y - 0.08, z + 0.28], [k * 0.3, y + 0.24, z + 0.46]), 0xd8d0b2, 0, 0, 0);
      }
    } else if (kind === 3) {
      // THE ROBED ONE'S BEARD: its tentacles in four jointed sleeves from under the helmet's chin down onto its chest, each a
      // run of hard segments with a ring at every joint and a cap at its end
      for (const x of [-0.14, -0.047, 0.047, 0.14]) {
        const pts = [
          [x, hb + 0.2, fz + 0.36],
          [x * 1.1, hb - 0.05, fz + 0.47],
          [x * 1.2, hb - 0.3, fz + 0.475],
          [x * 1.24, hb - 0.52, fz + 0.48],
        ];
        for (let i = 0; i < 3; i++) tube(s, Q.hull, pts[i], pts[i + 1], 0.05 - i * 0.004, 6, 0.046 - i * 0.004);
        for (let i = 1; i < 3; i++) s.add(along(new CylinderGeometry(0.058, 0.058, 0.04, 8), pts[i], mix(pts[i], pts[i + 1], 0.15)), Q.trim, 0, 0, 0);
        s.add(new SphereGeometry(0.045, 6, 3), Q.trim, ...pts[3]);
      }
    } else if (kind === 5) {
      // THE SNOUT'S HORNS in two sheaths of the suit's own shell, a collar of trim where each leaves the helmet; and its TRUNK in a
      // ringed sleeve from the helmet's lower face down to the port on its chest
      for (const k of [-1, 1]) {
        const a = [k * 0.4, hb + 0.86, fz - 0.02],
          b = [k * 0.7, hb + 1.2, fz - 0.08];
        s.add(along(new ConeGeometry(0.1, len(a, b), 8), a, b), Q.hull, 0, 0, 0);
        s.add(along(new CylinderGeometry(0.115, 0.125, len(a, b) * 0.14, 10), mix(a, b, 0.18), mix(a, b, 0.32)), Q.trim, 0, 0, 0);
      }
      const T5 = [
        [0, hb + 0.34, fz + 0.54],
        [0, hb + 0.12, fz + 0.66],
        [0, hb - 0.12, fz + 0.64],
        [0, hb - 0.32, fz + 0.54],
      ];
      for (let i = 0; i < 3; i++) tube(s, Q.hull, T5[i], T5[i + 1], 0.1 - i * 0.008, 8, 0.092 - i * 0.008);
      for (let i = 0; i < 3; i++)
        for (const t of [0.3, 0.7]) {
          const p = mix(T5[i], T5[i + 1], t);
          s.add(along(new CylinderGeometry(0.108 - i * 0.008, 0.108 - i * 0.008, 0.03, 8, 1, true), p, mix(p, T5[i + 1], 0.12)), Q.trim, 0, 0, 0);
        }
      s.add(along(new CylinderGeometry(0.11, 0.12, 0.08, 8), T5[3], [0, T5[3][1] - 0.06, T5[3][2] - 0.04]), P.grey, 0, 0, 0); // (the port it plugs into)
    }
  }
  // THE ROBED ONE'S SUIT BELOW THE WAIST: no legs to suit (its kind stands in its robe to the ground, and walks, if it walks, under
  // it): a robe of hard shell from the hip ring flaring to a hem, two bands of its trim round it and a strip down the front, the
  // hem a ring with four jets under it to hold it where it works. Returns where its case is clipped at work.
  function robe(s, g, far, Q, T) {
    const y0 = T(0, -0.42, 0)[1] - 0.06,
      prof = [
        [0.6, -1.62],
        [0.64, -1.54],
        [0.6, -1.3],
        [0.53, -0.9],
        [0.47, -0.5],
        [0.43, -0.25],
        [0.41, -0.02],
      ].map(([r, y]) => [r, y]),
      zs = 0.9;
    s.surf('paint');
    s.add(lathe(prof, far ? 6 : 14), Q.hull, 0, y0, 0, 0, 0, 0, Q.tw, 1, Q.td * zs);
    s.surf('metal');
    // its underside: a dark plate closing the hem
    s.add(new CircleGeometry(0.6, far ? 6 : 14), P.dark, 0, y0 - 1.6, 0, Math.PI / 2, 0, 0, Q.tw, Q.td * zs, 1);
    if (far) return [-0.84, -0.95, 0.05];
    for (const y of [-0.55, -1.22]) {
      const r = rAt(prof, y) + 0.012;
      s.add(new CylinderGeometry(r - 0.004, r + 0.004, 0.07, 14, 1, true), Q.trim, 0, y0 + y, 0, 0, 0, 0, Q.tw, 1, Q.td * zs);
    }
    s.add(new TorusGeometry(0.62, 0.035, 4, 16), P.grey, 0, y0 - 1.58, 0, Math.PI / 2, 0, 0, Q.tw, Q.td * zs, 1);
    // the strip down its front, on the shell (three lengths, following its outline), its light-line let into it
    for (let i = 0; i < 3; i++) {
      const ya = -0.08 - i * 0.47,
        yb = ya - 0.47,
        a = [0, y0 + ya, rAt(prof, ya) * Q.td * zs + 0.004],
        b = [0, y0 + yb, rAt(prof, yb) * Q.td * zs + 0.004];
      bar(s, Q.trim, a, b, 0.07, 0.016);
      g.add(along(new BoxGeometry(0.025, len(a, b) * 0.8, 0.012), mix(a, b, 0.1), mix(a, b, 0.9)), Q.line, 0, 0, 0.012);
    }
    // the jets under the hem, lit
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2,
        x = Math.sin(a) * 0.44 * Q.tw,
        z = Math.cos(a) * 0.44 * Q.td * zs;
      s.add(new CylinderGeometry(0.06, 0.1, 0.14, 8, 1, true), P.dark, x, y0 - 1.67, z);
      g.add(new CircleGeometry(0.075, 8), [0.3, 2.6, 2.1], x, y0 - 1.735, z, Math.PI / 2, 0, 0);
    }
    const yc = -0.95,
      r = rAt(prof, yc - y0) * Q.tw;
    return [-r - 0.34, yc, 0.05];
  }
  // A MACHINE OUT AT WORK (the crowd's machine, at a spacer's size): no suit, its own frame. A chassis in its colour, chamfered,
  // broad at the shoulder, the inset panel on its chest with its status light and vents; a spine in rings down to its pelvis;
  // actuator drums for shoulders, elbows and knees; struts for limbs, each under a cover of its colour, a ram along the shins;
  // grippers of three fingers for hands; feet that are its mag plates. Its head a drum with the visor band lit across its face,
  // its lamps either side, and the mast with the locator on its tip. Its arms and legs are held as the human holds his.
  function machineBody(s, g, far, Q, { ARMS, LEGS, boot, upright }) {
    const M = Q.hull,
      NL = far ? 4 : 8,
      oct = (w, d, y) => ({
        pts: [
          [w, d * 0.6],
          [w * 0.62, d],
          [-w * 0.62, d],
          [-w, d * 0.6],
          [-w, -d * 0.6],
          [-w * 0.62, -d],
          [w * 0.62, -d],
          [w, -d * 0.6],
        ],
        z: y,
      });
    s.surf('paint');
    s.add(upright(loft([oct(0.3, 0.22, 0.02), oct(0.44, 0.3, 0.42), oct(0.53, 0.34, 0.84), oct(0.5, 0.33, 1.1), oct(0.36, 0.26, 1.26)])), M);
    s.add(upright(loft([oct(0.28, 0.2, -0.62), oct(0.38, 0.27, -0.52), oct(0.37, 0.26, -0.32), oct(0.26, 0.2, -0.22)])), M);
    s.surf('metal');
    // the spine, in rings
    s.add(new CylinderGeometry(0.14, 0.16, 0.36, far ? 6 : 10), P.grey, 0, -0.1, 0);
    if (!far) {
      for (const y of [-0.18, -0.08, 0.02]) s.add(new TorusGeometry(0.155, 0.025, 3, 10), P.dark, 0, y, 0, Math.PI / 2, 0, 0);
      // the chest: the inset panel, its status light, its vents
      s.add(new BoxGeometry(0.5, 0.32, 0.04), P.dark, 0, 0.78, 0.35);
      g.box(0.34, 0.035, 0.02, 0, 0.86, 0.372, Q.line);
      for (let i = 0; i < 3; i++) s.box(0.3, 0.022, 0.012, 0, 0.66 + i * 0.05, 0.372, P.black);
      g.box(0.05, 0.05, 0.02, 0.19, 0.69, 0.372, [3.4, 2.1, 0.5]);
      s.add(new TorusGeometry(0.07, 0.022, 3, 6), P.grey, -0.4, -0.45, 0.12, 0, Math.PI / 2 - 0.3, 0); // the D-ring for the tether
    }
    // the arms: shoulder drums, struts under their covers, elbow drums, the grippers
    for (const [sh, el, wr] of ARMS) {
      const k = Math.sign(sh[0]),
        u = V3(el).sub(V3(sh)),
        f = V3(wr).sub(V3(el)),
        ax = new Vector3().crossVectors(u, f).normalize(),
        d = f.clone().normalize();
      s.add(new CylinderGeometry(0.17, 0.17, 0.26, far ? 6 : 12), P.grey, k * 0.56, 1.05, 0, 0, 0, Math.PI / 2);
      if (!far) s.add(new CylinderGeometry(0.12, 0.12, 0.03, 10), M, k * 0.705, 1.05, 0, 0, 0, Math.PI / 2);
      tube(s, P.grey, sh, el, 0.085, NL);
      s.add(
        along(new CylinderGeometry(0.11, 0.11, 0.22, far ? 6 : 10), V3(el).addScaledVector(ax, -0.11).toArray(), V3(el).addScaledVector(ax, 0.11).toArray()),
        P.grey,
        0,
        0,
        0,
      );
      tube(s, P.grey, el, wr, 0.075, NL);
      if (!far) {
        tube(s, M, mix(sh, el, 0.2), mix(sh, el, 0.8), 0.13, NL, 0.115);
        tube(s, M, mix(el, wr, 0.18), mix(el, wr, 0.78), 0.11, NL, 0.095);
        s.add(along(new CylinderGeometry(0.09, 0.09, 0.06, 8), wr, V3(wr).addScaledVector(d, 0.06).toArray()), P.dark, 0, 0, 0);
      }
      // the gripper: a palm, three fingers closed round what it holds
      const p0 = V3(wr).addScaledVector(d, 0.05),
        p1 = V3(wr).addScaledVector(d, 0.2);
      s.add(along(new CylinderGeometry(0.07, 0.09, 0.15, far ? 4 : 8), p0.toArray(), p1.toArray()), P.dark, 0, 0, 0);
      if (!far) {
        const e1 = ax.clone(),
          e2 = new Vector3().crossVectors(d, e1).normalize();
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2 + 0.5,
            o = e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a)),
            b0 = p1.clone().addScaledVector(o, 0.06),
            b1 = b0.clone().addScaledVector(d, 0.1).addScaledVector(o, 0.04),
            b2 = b1.clone().addScaledVector(d, 0.06).addScaledVector(o, -0.06);
          tube(s, P.grey, b0.toArray(), b1.toArray(), 0.026, 5, 0.024);
          tube(s, P.grey, b1.toArray(), b2.toArray(), 0.024, 5, 0.018);
        }
      }
    }
    // the legs: hip, strut, cover, knee drum, shin strut and its ram, the foot that is its mag plate
    for (const [hp, kn, an] of LEGS) {
      tube(s, P.grey, hp, kn, 0.1, NL);
      s.add(new CylinderGeometry(0.13, 0.13, 0.3, far ? 6 : 10), P.grey, kn[0], kn[1], kn[2], 0, 0, Math.PI / 2);
      tube(s, P.grey, kn, an, 0.09, NL);
      if (!far) {
        s.add(new SphereGeometry(0.14, 8, 4), P.grey, hp[0], hp[1], hp[2]);
        tube(s, M, mix(hp, kn, 0.15), mix(hp, kn, 0.78), 0.155, NL, 0.135);
        tube(s, M, mix(kn, an, 0.15), mix(kn, an, 0.6), 0.13, NL, 0.11);
        tube(s, P.dark, [kn[0], kn[1] - 0.1, kn[2] - 0.13], [an[0], an[1] + 0.2, an[2] - 0.1], 0.03, 5); // (the ram)
        s.add(new SphereGeometry(0.1, 8, 4), P.grey, an[0], an[1], an[2]);
      }
      boot(an, [1.05, 0.8, 1]);
    }
    // the neck and the head: a drum, its domed top, the visor band lit across its face, a lamp either side
    s.add(new CylinderGeometry(0.1, 0.12, 0.22, far ? 5 : 8), P.grey, 0, 1.34, 0);
    s.add(new CylinderGeometry(0.3, 0.32, 0.4, far ? 8 : 14), P.panel, 0, 1.62, 0);
    s.add(new SphereGeometry(0.3, far ? 8 : 14, far ? 2 : 3, 0, Math.PI * 2, 0, Math.PI / 2), P.panel, 0, 1.819, 0, 0, 0, 0, 1, 0.35, 1);
    s.add(new CylinderGeometry(0.316, 0.322, 0.17, far ? 6 : 14, 1, true, -1.15, 2.3), P.black, 0, 1.63, 0);
    if (far) {
      g.add(new CylinderGeometry(0.32, 0.32, 0.06, 6, 1, true, -1.05, 2.1), [0.3, 2.6, 2.1], 0, 1.63, 0);
      return;
    }
    g.add(new CylinderGeometry(0.322, 0.322, 0.06, 14, 1, true, -1.05, 2.1), [0.3, 2.6, 2.1], 0, 1.63, 0);
    for (const y of [1.535, 1.725]) s.add(new CylinderGeometry(0.33, 0.33, 0.025, 14, 1, true, -1.2, 2.4), P.grey, 0, y, 0);
    for (const k of [-1, 1]) {
      s.add(new CylinderGeometry(0.08, 0.09, 0.14, 6), P.dark, k * 0.33, 1.68, 0.1, 0, 0, (k * Math.PI) / 2);
      g.ball(0.065, k * 0.36, 1.68, 0.18, [4.6, 4.6, 4.1], 1, 1, 1, 5);
    }
    // the mast and its locator, red, the light of it a driver sees from far off
    s.held(() => tube(s, P.grey, [0.12, 1.84, -0.1], [0.17, 2.52, -0.16], 0.045, 6, 0.022));
    s.cyl(0.06, 0.06, 0.05, 0.17, 2.48, -0.16, P.dark, 8);
    g.ball(0.075, 0.17, 2.6, -0.16, [5, 0.6, 0.4], 1, 1, 1, 6);
  }
  // (the props: the human's as always, for whatever asks for 'astronaut' or 'spacer' by name; the scenery draws each copy as its
  //  own kind from `suitShape` below, all the kinds in one shape, each copy folding away those that are not its own)
  def('astronaut', (s, g) => astroB(s, g, false), { anim: 'sfsuitspin', tintGlow: true, far: (s) => astroB(s, NOGLOW(), true) });
  // THE SAME SPACER AT WORK beside the road: clipped to a marker buoy of the course by his tether, his cutter's flame on its band,
  // his case clipped to his thigh. He holds still at his work (he is on a short line and both hands are busy): no tumble.
  flameSpots('spacer', [{ p: [1.12, 0.12, 1.02], h: 0.46, r: 0.08, kind: 'torch', dir: 'z', bright: 1.2 }]); // (the cutter's flame, off its nozzle)
  def('spacer', (s, g) => astroB(s, g, false, true), { anim: 'sfsuit', tintGlow: true, far: (s) => astroB(s, NOGLOW(), true, true) });
  // EVERY KIND IN ONE SHAPE: kind k's near solid, near glow and far solid built here, each vertex marked with its kind (`aFig`),
  // the kinds one after another in one geometry. Built when the scenery asks (`_suits`), not by the props' worker.
  const suitShape = (work, k, far) => {
    const s = new Geo(),
      g = new Geo();
    g.glow = true;
    if (far) g.coarse = true;
    astroB(s, g, far, work, k);
    const out = [s.build(), far || g.empty ? null : g.build(false)];
    for (const o of out) if (o) o.setAttribute('aFig', new BufferAttribute(new Float32Array(o.attributes.position.count).fill(k), 1));
    return out;
  };
  K.astronaut.suitShape = (k, far) => suitShape(false, k, far);
  K.spacer.suitShape = (k, far) => suitShape(true, k, far);
  K.astronaut.suitShares = K.spacer.suitShares = SUIT.map((q) => q.share);
  // WRECKAGE, tumbling: a hull plate torn along one edge, its stiffeners on the back broken off short, the frame
  // still along its other edge, a blanket of foil on its face with one corner peeled up off the tear, a length of
  // truss wrenched out of the frame, a cable trailing from it, and the nav lamp on the corner still alight.
  // (FAR, from 120 m: the plate with every tongue of its tear (one bent back), the three stiffeners, the frame, the foil and
  //  its peeled corner, the truss with its rungs, the cable. It was a plate on a slab with two sticks. Left out: the plug and
  //  the lamp's housing.)
  const debrisB = (s, g, far) => {
    s.surf('metal');
    s.box(4.2, 0.18, 2.8, 0, -0.09, 0, P.panel);
    for (const [w, z, d, tilt] of [
      [0.9, -1.0, 0.8, 0],
      [0.45, -0.2, 0.7, 0],
      [1.3, 0.85, 0.9, 0.3],
    ]) {
      // the tear: tongues of plate of every length, one bent back
      const c = Math.cos(tilt),
        n = Math.sin(tilt);
      s.add(new BoxGeometry(w, 0.18, d), P.panel, 2.1 + (w / 2) * c - 0.05, (w / 2) * n, z, 0, 0, tilt);
    }
    for (const [z, L] of [
      [-0.95, 4.6],
      [0, 3.4],
      [0.95, 4.0],
    ]) {
      if (far) rod3(s, P.grey, [-2.15, -0.27, z], [-2.15 + L, -0.27, z], 0.3);
      else s.box(L, 0.36, 0.14, -2.1 + L / 2 - 0.05, -0.45, z, P.grey);
    }
    s.box(0.36, 0.7, 2.9, -2.25, -0.5, 0, P.dark);
    // (r12, STAR-G18: on the props sheet it read as "plain slabs". It tumbles, so its underside is seen as often as its top:
    //  there, the station's violet band across the plate, 3 cm proud, and a port in it, its frame and the dark glass, between
    //  the stiffeners; on the top a dark scorched strip along the torn edge, where the plate was cut by whatever hit it.)
    s.surf('paint');
    s.box(0.7, 0.04, 2.84, 1.0, -0.12, 0, P.violet);
    s.surf('metal');
    if (!far) {
      s.add(new TorusGeometry(0.26, 0.06, 4, 10), P.dark, -1.0, -0.12, -0.47, Math.PI / 2, 0, 0);
      s.add(new CircleGeometry(0.22, 10), P.black, -1.0, -0.15, -0.47, Math.PI / 2, 0, 0);
    }
    s.box(0.4, 0.04, 1.2, 1.85, 0.07, -0.65, P.black); // (the scorch along the tear, 3 cm proud of the plate)
    // the foil (blanket: cloth)
    s.surf('cloth');
    s.add(new BoxGeometry(2.4, 0.08, 1.9), P.foil, -0.6, 0.06, -0.2, 0.06, 0.1, -0.03);
    s.add(new BoxGeometry(1.3, 0.08, 1.2), P.foil, 1.15 + 0.6 * Math.cos(0.5), 0.04 + 0.6 * Math.sin(0.5), 0.55, 0, 0, 0.5);
    s.surf('metal');
    // (r13, GPU2 STAR-G18 "from the front still a bent slab with a ladder and a rod": the truss is a three-chord truss now,
    //  laced, its torn end flanged; the cable sags in three runs with a second, thinner line beside it; the plate's free strip
    //  carries an access hatch, a panel seam and an EVA handrail on its standoffs)
    const A = [-2.25, 0.1, -1.1],
      B = [-2.25, 0.1, 0.2],
      C = [-2.25, 0.1, -0.45],
      tip = (p) => [p[0] - 1.5, p[1] + 2.4, p[2] + 0.25],
      // (the third chord stands out of the plane of the other two, toward -x, so the section is a triangle)
      Cb = [C[0] - 0.75, C[1], C[2]],
      Ct = [tip(C)[0] - 0.55, tip(C)[1] + 0.35, tip(C)[2]],
      rung = (a, b, w) => (far ? rod3(s, P.grey, a, b, w * 1.2) : bar(s, P.grey, a, b, w));
    bar(s, P.grey, A, tip(A), 0.22);
    bar(s, P.grey, B, tip(B), 0.22);
    bar(s, P.grey, Cb, Ct, 0.2);
    for (let i = 0; i < 3; i++) {
      rung(mix(A, tip(A), i / 3), mix(B, tip(B), (i + 1) / 3), 0.12);
      if (far) continue;
      rung(mix(A, tip(A), i / 3), mix(Cb, Ct, (i + 0.5) / 3), 0.1);
      rung(mix(B, tip(B), i / 3), mix(Cb, Ct, (i + 0.5) / 3), 0.1);
    }
    rung(mix(A, tip(A), 0.995), mix(B, tip(B), 0.995), 0.16);
    if (!far) {
      rung(mix(A, tip(A), 0.995), mix(Cb, Ct, 0.995), 0.14);
      rung(mix(B, tip(B), 0.995), mix(Cb, Ct, 0.995), 0.14);
      s.box(0.5, 0.36, 1.0, Cb[0] + 0.25, -0.05, C[2], P.dark); // (the third chord's foot, bolted to the frame)
      // the torn flange on the end, bent
      const e = mix(mix(tip(A), tip(B), 0.5), Ct, 0.33);
      s.add(new BoxGeometry(0.9, 0.08, 1.5), P.dark, e[0], e[1] + 0.06, e[2], 0.25, 0, 0.35);
    }
    // the cable trailing out of it, the plug on its end
    const c0 = mix(tip(A), tip(B), 0.5),
      c1 = [c0[0] + 0.7, c0[1] + 0.5, c0[2] + 0.6],
      c2 = [c0[0] + 1.6, c0[1] + 0.6, c0[2] + 1.3],
      c3 = [c0[0] + 2.4, c0[1] + 1.2, c0[2] + 1.9];
    if (far) {
      rod3(s, P.black, c0, c1, 0.16);
      rod3(s, P.black, c1, c3, 0.16);
    } else {
      tube(s, P.black, c0, c1, 0.07, 5);
      tube(s, P.black, c1, c2, 0.07, 5);
      tube(s, P.black, c2, c3, 0.07, 5);
      for (const q of [c1, c2]) s.add(new SphereGeometry(0.075, 6, 4), P.black, q[0], q[1], q[2]); // (the bends, closed)
      const o = [0.12, -0.1, -0.08];
      tube(s, P.grey, [c0[0] + o[0], c0[1], c0[2] + o[2]], [c1[0] + o[0], c1[1] + o[1], c1[2] + o[2]], 0.035, 4);
      tube(s, P.grey, [c1[0] + o[0], c1[1] + o[1], c1[2] + o[2]], [c2[0] + 0.3, c2[1] - 0.5, c2[2] - 0.2], 0.035, 4);
      tube(s, P.dark, c3, [c3[0] + 0.3, c3[1] + 0.05, c3[2] + 0.22], 0.14, 6);
      // the nav lamp on the frame's corner
      s.box(0.34, 0.3, 0.34, -2.25, 0.2, 1.2, P.dark);
      // the top's free strip: the access hatch in its frame, its handle; a panel seam; the handrail on three standoffs
      s.box(0.86, 0.05, 0.52, -0.9, 0.08, 1.08, P.grey);
      s.box(0.72, 0.05, 0.4, -0.9, 0.11, 1.08, P.hull);
      s.box(0.3, 0.05, 0.06, -0.9, 0.15, 1.08, P.black);
      s.box(2.6, 0.04, 0.06, -0.55, 0.08, 0.8, P.dark);
      s.surf('paint');
      for (const x of [-1.4, 0, 1.4]) s.box(0.07, 0.17, 0.07, x, 0.08, -1.3, P.foil);
      s.box(3.0, 0.07, 0.07, 0, 0.24, -1.3, P.foil);
      s.surf('metal');
    }
    g.ball(0.13, -2.25, 0.62, 1.2, G.red, 1, 1, 1, 4);
    s.surf(null);
  };
  def('debris', (s, g) => debrisB(s, g, false), { anim: 'spin', far: (s) => debrisB(s, NOGLOW(), true) });
  return K;
}

function circumcentre(a, b, c) {
  const d = 2 * (a.x * (b.z - c.z) + b.x * (c.z - a.z) + c.x * (a.z - b.z));
  const a2 = a.x * a.x + a.z * a.z,
    b2 = b.x * b.x + b.z * b.z,
    c2 = c.x * c.x + c.z * c.z;
  return new Vector3((a2 * (b.z - c.z) + b2 * (c.z - a.z) + c2 * (a.z - b.z)) / d, 0, (a2 * (c.x - b.x) + b2 * (a.x - c.x) + c2 * (b.x - a.x)) / d);
}

export class StarfallScenery extends SceneryBase {
  constructor(gfx, track, sunDir, ctx) {
    super(gfx, track, sunDir, ctx);
    this.margin = 900;
    this.fillers = FILLERS;
    this.seats = { gallery: [8, 44, 1.2, 1.2, 0, -2.2], saucer: [4, 28, 1.1, 1.1, -1, -2] };
    this.hoverProp = 'saucer';
    // (r15: the parked freighters cast their near shape's shadow on the deck at any distance, as before their far version came)
    this.shadowFarSkip = ['shuttle'];
    // IN ORBIT: there is no ground here and nothing falls. What is not part of the station says what it is.
    this.space = true;
    this.airWhy = {
      asteroid: 'a rock in orbit',
      asteroidL: 'a rock in orbit',
      deeprock: 'a rock of the belt, far off',
      crane: 'a construction arm clamped to the spar it is building, on its own thrusters',
      moonlet: 'a moon',
      debris: 'wreckage adrift',
      astronaut: 'a man in a suit, on a line or a jet pack',
      spacer: 'a man at work on a marker buoy, clipped to it by his tether',
      sat: 'a satellite',
      freighter: 'a ship under way',
      capital: 'a ship holding station',
      saucer: 'a ship: it hovers on its ring',
      x_head: 'adrift beside the jump, and it watches',
      beacon: 'a marker buoy of the course',
      holo: 'a hologram, and the frame that throws it',
      solar: 'a free-flying array',
      tank: 'a fuel depot in orbit',
      tankd: 'a fuel depot stood down on the deck',
      dome: 'a garden under glass, in orbit',
      dish: 'a relay, holding station',
      module: 'a module waiting to be berthed',
      spindle: 'a station tower holding station on its drive (six bells alight under it)',
      keel: 'a keel section waiting to be fitted',
      girder: 'truss waiting to be fitted',
      girder_a: 'truss waiting to be fitted',
      girder_b: 'truss waiting to be fitted',
      girder_p: 'truss being plated, waiting to be fitted',
    };
    this.crowdColors = [0x8cff6a, 0xb07aff, 0x2ff0d0, 0xffffff, 0xffd34a, 0xff5fa8];
    this.skin = [0.62, 1.0, 0.55]; // not everyone up here is from round here
    this.crowdGain = 1.0;
    this.propLook = { roughness: 0.5, metalness: 0.3 };
  }
  makeProps() {
    return starProps();
  }
  steps() {
    return [
      this._bay,
      this._ring,
      this._hydro,
      this._sunfields,
      this._lattice,
      this._spindle,
      this._reentry,
      this._yards,
      this._everywhere,
      this._deep,
      this._suits,
    ];
  }

  // THE PLASMA SPOUTS beside the Sunfields' jumps (r13, GPU2 STARFALL-H8): each emitter (kit `x_spout`, put down by Extras.js,
  // which keeps where each column tops out) throws its stream as a soft volume of violet plasma, the engines' exhaust shader
  // (render/Plume.js): no edge, a hot core, standing shocks over the throat, a frayed flickering top. All of them one draw.
  // (every hovering stand is under a field too: see props/standfield.js, `standDome`)
  _stand(prop, x, y, z, ry) {
    super._stand(prop, x, y, z, ry);
    if (prop === 'saucer')
      (this._domes || (this._domes = [])).push(
        new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(0, ry, 0)), new Vector3(1, 1, 1)),
      );
  }
  // WHO IS OUT THERE (f3). Every astronaut and spacer placed is given its kind, in turn down a golden-ratio sequence through the
  // kinds' shares (each prop counted on its own: the mix is the shares to within a copy or two, and no two neighbours along the
  // buoys are likely to be one kind), written in the blue of its tint (see SUIT_FOLD); and the one shape that holds every kind's
  // suit is built, near, glow and far, a kind at a time.
  *_suits() {
    const W = this.props.astronaut.suitShares,
      cum = [];
    let t = 0;
    for (const w of W) cum.push((t += w));
    this._suitPick = (i) => {
      const u = (((i + 0.5) * 0.6180339887) % 1) * t;
      let k = 0;
      while (k < cum.length - 1 && u >= cum[k]) k++;
      return k;
    };
    const n = { astronaut: 0, spacer: 0 };
    for (const b of this.sc.batches.values()) {
      if (!(b.prop in n)) continue;
      for (let i = 0; i < b.mats.length / 16; i++) {
        b.cols[i * 3] = b.cols[i * 3 + 1] = 1;
        b.cols[i * 3 + 2] = 1 + this._suitPick(n[b.prop]++);
      }
      b.tinted = true;
    }
    this.stats.suits = n;
    if (spent()) yield;
    const G = (this._suitGeo = {});
    for (const prop of ['astronaut', 'spacer']) {
      const P = this.props[prop],
        near = [],
        glow = [],
        far = [];
      for (let k = 0; k < W.length; k++) {
        const [a, b] = P.suitShape(k, false);
        near.push(a);
        glow.push(b);
        if (spent()) yield;
        far.push(P.suitShape(k, true)[0]);
        if (spent()) yield;
      }
      const one = (list, keep = false) => {
        const m = mergeGeometries(list);
        if (!keep) for (const q of list) q.dispose();
        m.computeBoundingSphere();
        m.computeBoundingBox();
        return m;
      };
      G[prop] = { solid: one(near), glow: one(glow, prop === 'spacer'), lod: one(far), glowK: prop === 'spacer' ? glow : null };
      if (spent()) yield;
    }
  }
  /** The material a batch of suits is drawn with: the fold (and, placed adrift, the tumble). */
  _suitMat(glow, spin = false) {
    const m = this._lifeMat(spin ? 'sfsuitspin' : 'sfsuit', glow);
    if (!glow) m.alphaToCoverage = false; // (no decals on them: see SceneryBase `_ownGeometry`'s note on the plain material)
    return m;
  }
  afterScatter() {
    // (f3: the placed astronauts and spacers were cut into squares and given their far shapes as the human's (so as many draws
    //  as before); now each batch is given the shape that holds every kind: `_suits`)
    if (this._suitGeo)
      for (const b of this.sc._all || []) {
        const G = this._suitGeo[b.prop];
        if (!G) continue;
        b.solid.geometry = G.solid;
        if (b.glow) b.glow.geometry = G.glow;
        if (b.lo) b.lo.geometry = G.lod;
        for (const m of [b.solid, b.glow, b.lo]) {
          if (!m) continue;
          if (!m.material.isMeshBasicMaterial) m.material.alphaToCoverage = false;
          m.computeBoundingSphere();
          m.computeBoundingBox();
        }
        b.r = b.solid.boundingSphere.radius;
        // THE SPACERS' LIGHTS STAY IN THE BAKE. A spacer's glow was drawn with the plain glow material and so baked with the other
        // props' lights into one draw a square of the land (Scatter `bakeGlow`); folded by kind it would be a draw of its own a
        // square (six more at a spacer seen from the road, measured on his card). So each square's glow is made here, every copy's
        // own kind's lights where it is, as one copy in world space with the plain glow material: the bake takes it as it took them.
        // (The astronauts' glows tumble, so they were never baked: they stay folded.)
        if (G.glowK && b.glow && b.glow.count > 0) {
          const g = b.glow,
            M = g.instanceMatrix.array,
            C = g.instanceColor ? g.instanceColor.array : null,
            parts = [],
            m4 = new Matrix4();
          for (let i = 0; i < g.count; i++) {
            const q = G.glowK[C ? Math.max(0, Math.round(C[i * 3 + 2] - 1)) : 0].clone();
            q.deleteAttribute('aFig');
            parts.push(q.applyMatrix4(m4.fromArray(M, i * 16)));
          }
          const geo = mergeGeometries(parts);
          for (const q of parts) q.dispose();
          geo.computeBoundingSphere();
          geo.computeBoundingBox();
          g.geometry = geo;
          g.material = this.glowMat;
          g.instanceColor = null;
          g.instanceMatrix.array.set(m4.identity().elements, 0);
          g.instanceMatrix.needsUpdate = true;
          g.count = 1;
          g.computeBoundingSphere();
          g.computeBoundingBox();
        }
      }
    this._fires = softFlames(this, { anims: { x_drone: 'bob' } }); // (r16: the spacers' cutters and the drones' lift jets, soft fire, one draw)
    // (r15: the parked freighters take their far shape at 450 m, the distance the flying ones take theirs; the engine's rule for
    //  a thing their size would have it at 120 m, where her engines and gear are still plain to see)
    for (const b of this.sc._all || []) if (b.prop === 'shuttle' && b.lo) b.lodAt = 450;
    if ((this._fields && this._fields.length) || (this._domes && this._domes.length)) {
      const uT = { value: 0 };
      this.timeUniforms.push(uT);
      if (this._fields && this._fields.length) this.group.add(standField(this._fields, uT));
      if (this._domes && this._domes.length) this.group.add(standDome(this._domes, uT));
    }
    const sp = this._xSpouts || [];
    if (!sp.length) return;
    const list = sp.map((v) => ({ p: new Vector3(v.x, v.y - 76 + 1.3, v.z), d: UP, r: 4, len: 74, tint: [1.1, 0.55, 1.6] }));
    const uTime = { value: 0 };
    this.timeUniforms.push(uTime);
    this.group.add(plumes(list, uTime));
  }

  /** Basis that keeps a prop upright while pointing its Z along the road in plan. */
  _flat(f) {
    const T = new Vector3(f.t.x, 0, f.t.z).normalize();
    return [new Vector3().crossVectors(UP, T), UP, T];
  }

  // ── ROOM ──────────────────────────────────────────────────────────────
  // (The clash audit of 12 December: a garden dome built into a habitat module, a satellite and a cube of truss through the
  //  wings of a solar array, one module inside another, a construction arm through a cube of truss, fuel depots in each other
  //  and through the bay's wall. Everything up here is put down in open space, each kind by its own rule, and the only thing
  //  any rule asked was whether the road was clear. Now whatever is put down free claims the room it takes, as balls (or a
  //  box, for the big flat things), and nothing is put where another thing already is.)
  _roomCells(x, y, z, r, fn) {
    const C = 90;
    for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++)
      for (let j = Math.floor((y - r) / C); j <= Math.floor((y + r) / C); j++)
        for (let k = Math.floor((z - r) / C); k <= Math.floor((z + r) / C); k++) fn(i + ',' + j + ',' + k);
  }
  // is a ball clear of everything claimed? (`gap`: metres of daylight it must keep)
  _roomFree(x, y, z, r, gap = 2, skip = null) {
    if (!this._rm) return true;
    let ok = true;
    const seen = new Set();
    this._roomCells(x, y, z, r + gap, (key) => {
      if (!ok) return;
      for (const o of this._rm.get(key) || []) {
        if (seen.has(o)) continue;
        seen.add(o);
        if (skip && o.k === skip) continue;
        if (o.ax) {
          // a box: the nearest point of it to the ball's centre
          const dx = x - o.c[0],
            dy = y - o.c[1],
            dz = z - o.c[2];
          let d2 = 0;
          for (let a = 0; a < 3; a++) {
            const A = o.ax[a],
              t = dx * A.x + dy * A.y + dz * A.z,
              e = Math.max(0, Math.abs(t) - o.h[a]);
            d2 += e * e;
          }
          if (d2 < (r + gap) * (r + gap)) ok = false;
        } else if ((x - o.c[0]) ** 2 + (y - o.c[1]) ** 2 + (z - o.c[2]) ** 2 < (r + o.r + gap) ** 2) ok = false;
        if (!ok) return;
      }
    });
    return ok;
  }
  _claim(o) {
    if (!this._rm) this._rm = new Map();
    const R = o.ax ? Math.hypot(o.h[0], o.h[1], o.h[2]) : o.r;
    this._roomCells(o.c[0], o.c[1], o.c[2], R, (key) => (this._rm.get(key) || this._rm.set(key, []).get(key)).push(o));
  }
  _claimBall(x, y, z, r) {
    this._claim({ c: [x, y, z], r });
  }
  // a box: centre, its three axes (unit, square to each other) and its half sizes along them
  _claimBox(c, X, Y, Z, hx, hy, hz, k = null) {
    this._claim({ c: [c.x, c.y, c.z], ax: [X.clone(), Y.clone(), Z.clone()], h: [hx, hy, hz], k });
  }
  // the balls a free thing is made of, in the world, placed as Scatter places it (scale, then turned YXZ, then moved)
  _balls(prop, x, y, z, ry, s, rx = 0, rz = 0, r = 6) {
    const L = ROOM[prop] || [[0, 0, 0, r]],
      q = new Quaternion().setFromEuler(new Euler(rx, ry, rz, 'YXZ')),
      v = new Vector3();
    return L.map(([a, b, c, rr]) => {
      v.set(a * s, b * s, c * s).applyQuaternion(q);
      return [x + v.x, y + v.y, z + v.z, rr * s];
    });
  }
  // claim a box given in a thing's own frame (centre `c`, half sizes `h`, at scale 1), the thing put down as Scatter.add puts it
  _claimAt(x, y, z, ry, s, rx, rz, c, h) {
    const q = new Quaternion().setFromEuler(new Euler(rx, ry, rz, 'YXZ')),
      o = new Vector3(c[0] * s, c[1] * s, c[2] * s).applyQuaternion(q);
    this._claimBasis(
      x + o.x,
      y + o.y,
      z + o.z,
      new Vector3(1, 0, 0).applyQuaternion(q),
      new Vector3(0, 1, 0).applyQuaternion(q),
      new Vector3(0, 0, 1).applyQuaternion(q),
      [0, 0, 0],
      h.map((v) => v * s),
    );
  }
  // the same for a thing put down with a basis (Scatter.addBasis): the box's centre and half sizes in that basis
  _claimBasis(x, y, z, X, Y, Z, c, h) {
    const Xn = X.clone().normalize(),
      Yn = Y.clone().normalize(),
      Zn = Z.clone().normalize();
    this._claimBox(
      new Vector3(x + Xn.x * c[0] + Yn.x * c[1] + Zn.x * c[2], y + Xn.y * c[0] + Yn.y * c[1] + Zn.y * c[2], z + Xn.z * c[0] + Yn.z * c[1] + Zn.z * c[2]),
      Xn,
      Yn,
      Zn,
      h[0],
      h[1],
      h[2],
    );
  }
  // all the balls of a thing clear? (nothing claimed)
  _room(prop, x, y, z, ry, s, rx = 0, rz = 0, r = 6, gap = 2, skip = null) {
    return this._balls(prop, x, y, z, ry, s, rx, rz, r).every((b) => this._roomFree(b[0], b[1], b[2], b[3], gap, skip));
  }
  // claim all the balls of a thing
  _claimProp(prop, x, y, z, ry, s, rx = 0, rz = 0, r = 6) {
    for (const b of this._balls(prop, x, y, z, ry, s, rx, rz, r)) this._claimBall(b[0], b[1], b[2], b[3]);
  }
  /** A floating stand beside the road (SceneryBase's), kept out of whatever is already floating there. */
  _hover(u, side, dist = 30, lift = 4, prop = this.hoverProp) {
    const f = this.frame(u);
    const x = f.p.x + f.r.x * side * (f.hw + dist),
      y = f.p.y + lift + Math.abs(f.r.y) * 10,
      z = f.p.z + f.r.z * side * (f.hw + dist),
      ry = Math.atan2(-f.r.x * side, -f.r.z * side);
    if (!this.occ.free(x, z, 18, y - 14, y + 8) || !this._room(prop, x, y, z, ry, 1)) return false;
    this._stand(prop, x, y, z, ry);
    this._claimProp(prop, x, y, z, ry, 1);
    return true;
  }
  // put a free thing down if there is room for it, and claim the room
  _fits(prop, x, y, z, ry, s, rx = 0, rz = 0, r = 6) {
    const B = this._balls(prop, x, y, z, ry, s, rx, rz, r);
    if (!B.every((b) => this._roomFree(b[0], b[1], b[2], b[3]))) return false;
    for (const b of B) this._claimBall(b[0], b[1], b[2], b[3]);
    return true;
  }
  // (r17, W4) A ROW OF FUEL DEPOTS ON THEIR MAIN, by purpose and not by dice: `n` depots 30 m apart along a straight line parallel
  // to the road's heading at track u, `d` metres beyond its edge on `side` (+1 right), `dy` above or below it, all the same way
  // up and round, so their header pipes meet flange to flange in one line of pipe. A depot with no room is left out and the
  // main is shut off at the valve either side of the gap. Returns how many were put down.
  _depotRow(u, side, n, d, dy = 0) {
    const f = this.frame(u),
      tl = Math.hypot(f.t.x, f.t.z) || 1,
      ax = f.t.x / tl,
      az = f.t.z / tl,
      rx = -az,
      rz = ax,
      sg = (f.r.x * rx + f.r.z * rz > 0 ? 1 : -1) * side, // (the road's right, flattened, times the side asked for)
      ry = Math.atan2(-az, ax),
      bx = f.p.x + rx * sg * (f.hw + d),
      bz = f.p.z + rz * sg * (f.hw + d),
      y = f.p.y + dy;
    let put = 0;
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * 30,
        x = bx + ax * o,
        z = bz + az * o;
      if (!this.occ.free(x, z, 16, y - 16, y + 12) || this.roadNear(x, y - 20, y + 20, z, 30)) continue;
      if (!this._fits('tank', x, y, z, ry, 1, 0, 0, 13)) continue;
      this.sc.add('tank', x, y, z, ry, 1);
      put++;
    }
    return put;
  }
  /** Props floating in a shell round a stretch of road (SceneryBase's, and each one given room of its own: see ROOM above). */
  // IS THE WAY CLEAR: no road within r of the line from o along d (a unit vector) for len metres. (What a dish looks at, what
  // a docking port is approached along: the owner, 12 December, "always consider narritives".)
  _lineClear(o, d, len, r = 8) {
    for (let t = 0; t <= len; t += 6) if (this.roadNear(o.x + d.x * t, o.y + d.y * t - r, o.y + d.y * t + r, o.z + d.z * t, r)) return false;
    return true;
  }
  // `lines`: [[origin, direction, length], …] in the prop's own frame at scale 1: each must be clear of the road as the thing is put
  // down (what it points at, what it is approached along), or the place is not used.
  _cloud(prop, u0, u1, n, r0, r1, { rng, sc = [0.8, 1.3], tints = null, r = 6, spin = true, below = false, flank = false, lines = null, dry = false } = {}) {
    n = Math.round(n * this.density);
    const t = this.track.count;
    for (let i = 0; i < n; i++) {
      const f = this.frame((((u0 + rng() * (u1 - u0)) % t) + t) % t),
        // (`flank`: beside the road, left or right, within 25 degrees of its own level: where the driver looks, not over him)
        a = below ? Math.PI * (1.15 + rng() * 0.7) : flank ? (rng() < 0.5 ? 0 : Math.PI) + rng.range(-0.44, 0.44) : rng() * 6.283,
        d = rng.range(r0, r1),
        s = rng.range(sc[0], sc[1]);
      const cx = Math.cos(a) * d,
        cy = Math.sin(a) * d;
      const x = f.p.x + f.r.x * cx + f.n.x * cy,
        y = f.p.y + f.r.y * cx + f.n.y * cy,
        z = f.p.z + f.r.z * cx + f.n.z * cy;
      if (!this.occ.free(x, z, r * s, y - r * s, y + r * s)) continue;
      const ry = rng() * 6.283,
        tint = tints ? rng.pick(tints) : null,
        rx = spin ? rng.range(-1.2, 1.2) : 0,
        rz = spin ? rng.range(-1.2, 1.2) : 0;
      if (lines) {
        const q = new Quaternion().setFromEuler(new Euler(rx, ry, rz, 'YXZ')),
          ok = lines.every(([o, d, L]) => {
            const O = new Vector3(o[0] * s, o[1] * s, o[2] * s).applyQuaternion(q).add(new Vector3(x, y, z)),
              D = new Vector3(d[0], d[1], d[2]).normalize().applyQuaternion(q);
            return this._lineClear(O, D, L * s);
          });
        if (!ok) continue;
      }
      if (dry) continue; // (`dry`: every number drawn as before and nothing put down: what is placed after keeps its place)
      const pp = prop === 'asteroid' && s > 2 ? 'asteroidL' : prop; // (a big rock is the finer one)
      if (!this._fits(pp, x, y, z, ry, s, rx, rz, r)) continue;
      this.sc.add(pp, x, y, z, ry, s, tint ?? (prop === 'asteroid' ? rockTint(x, y, z) : null), s, rx, rz);
    }
  }

  // ── 1 · Docking Bay Seven ─────────────────────────────────────────────
  *_bay() {
    if (spent()) yield;

    const sc = this.sc.group('bay'),
      rng = makeRng(17);
    if (spent()) yield;
    const f0 = this.frame(0),
      f1 = this.frame(128),
      mid = this.frame(64),
      [X, Y, Z] = this._flat(mid);
    if (spent()) yield;
    {
      const rf = this.feature('Docking Ring'),
        a = this.frame(rf.u0 + (rf.u1 - rf.u0) * 0.15).p,
        b = this.frame((rf.u0 + rf.u1) / 2).p,
        c = this.frame(rf.u0 + (rf.u1 - rf.u0) * 0.85).p;
      this._ringGuess = circumcentre(a, b, c); // (only its x and z are read: the modules below keep 215 m off the ring's axis)
    }
    if (spent()) yield;
    this._gantry();
    if (spent()) yield;
    yield;
    sc.addBasis('deck', mid.p.x, mid.p.y, mid.p.z, X, Y, Z, 1, 1, f0.p.distanceTo(f1.p) + 40);
    // the frames of the bay's walls, between the portals (which stand at 4, 35, 66, 97 and 128)
    for (const u of [-6, 12, 27, 43, 58, 74, 89, 105, 120, 136]) {
      if (spent()) yield;
      const d = this.frame(u).p.clone().sub(mid.p).dot(Z);
      sc.addBasis('deckrib', mid.p.x + Z.x * d, mid.p.y, mid.p.z + Z.z * d, X, Y, Z);
    }
    if (spent()) yield;
    yield;
    this._portals = [];
    for (let u = 4; u <= 128; u += 31) {
      if (spent(SL[0])) yield;
      const f = this.frame(u);
      let hit = [-74, 74].some((k) => this.roadNear(f.p.x + X.x * k, f.p.y - 8, f.p.y + 40, f.p.z + X.z * k, 6));
      for (let k = -78; k <= 78 && !hit; k += 6) {
        if (spent(SL[24])) yield;
        hit = this.roadNear(f.p.x + X.x * k, f.p.y + 37, f.p.y + 44, f.p.z + X.z * k, 2);
      } // neither leg nor the beam across the top may pass through a road (the ring climbs over the bay)
      if (hit) continue;
      sc.addBasis('portal', f.p.x, f.p.y, f.p.z, X, Y, Z);
      this._portals.push(f.p.clone());
    }
    if (spent()) yield;
    const deckY = mid.p.y - 2.6;
    // A PARKING STAND: a freighter on her tall gear, ramp down, lying along the road where every driver passes her, in the room
    // a gallery takes (46 m by 21: she is 27 by 14). (The owner: "just make some room for them next to the stands"; and of
    // the open apron on the pit side by the start gate: "why have you not stuck a ship in this completely unused open spot?")
    // (and of that apron: "this could fit 2, 3 ships easy.. maybe even at angles and ramp facing toward the road": so each
    //  stands at about 54 degrees to the road (`a`, 0.95 rad), her nose, and the ramp under it, towards the drivers.)
    const park = (f, side, a = 0.95) => {
      const px = f.p.x + f.r.x * side * (f.hw + 22),
        pz = f.p.z + f.r.z * side * (f.hw + 22),
        // (nose and ramp towards the road AND back up it, towards the cars coming: "I want to see the ramp while driving".
        //  The first try turned them forward, so a driver saw her stern and the ramp was on her far side.)
        dx = -f.t.x * Math.cos(a) - f.r.x * side * Math.sin(a),
        dz = -f.t.z * Math.cos(a) - f.r.z * side * Math.sin(a),
        yaw = Math.atan2(dx, dz);
      this._parkShip(px, deckY + 5.5, pz, yaw, 1.1);
      const marks = new Mesh(ferryDecals(), decalMaterial());
      marks.position.set(px, deckY + 5.5, pz);
      marks.rotation.y = yaw;
      marks.scale.setScalar(1.1);
      marks.renderOrder = 2;
      this.group.add(marks);
      this._claimBall(px, deckY + 4, pz, 14);
    };
    for (let u = 8; u < 124; u += 26) {
      if (spent(SL[25])) yield;
      for (const side of [1, -1]) {
        if (spent()) yield;
        if (side < 0 && u === 60) {
          // (the open apron on the pit side, between the galleries and the start gate's far leg)
          // (BEYOND the third portal's leg, which stands at z = -132: "I suggested to the right of the wall and you put them
          //  left of it". Two here and the one at the row's end make three in a line.)
          // (AND AGAIN: "the wall" he meant is the tower that stands on this apron at about z = -165, not the portal's leg at
          //  -132: the ship put at z = -152 had her stern inside it. His three places are the three BEYOND that tower: z = -186,
          //  -224 (the row's end, placed below) and -260.)
          // (27 m apart, not 37: "those 3 parked ships can be closer together, why is the left one almost in the wall and the
          //  right one almost falling off": z = -197, -224, -251)
          for (const uu of [98.5, 125.5]) park(this.frame(uu), side);
          // THREE DEPOTS IN A ROW along the back wall between the last gallery and the start gate (the owner, of that spot:
          // "this spot should have yellow things still .. same sizes, like 3 equally spaced, intentionally placed"): the same
          // size, the same way round, 13 m apart.
          for (let k = 0; k < 3; k++) {
            const g2 = this.frame(48 + k * 6.5),
              sz = 0.6,
              ry = Math.PI / 2,
              cx = g2.p.x + g2.r.x * side * (g2.hw + 43),
              cz = g2.p.z + g2.r.z * side * (g2.hw + 43);
            sc.add('tankd', cx - Math.sin(ry) * 4.2 * sz, deckY + 7.8 * sz, cz - Math.cos(ry) * 4.2 * sz, ry, sz);
            this._claimBall(cx, deckY + 8 * sz, cz, 10.2 * sz);
          }
          continue;
        }
        if (side < 0 && u > 34 && u < 90) continue;
        const f = this.frame(u),
          x = f.p.x + f.r.x * side * (f.hw + 10),
          z = f.p.z + f.r.z * side * (f.hw + 10);
        if (u > 100) {
          // (the last place in each row is a parking stand, not a gallery)
          park(f, side);
          continue;
        }
        const ry = Math.atan2(-f.r.x * side, -f.r.z * side);
        this._stand('gallery', x, deckY, z, ry);
        (this._fields || (this._fields = [])).push(
          new Matrix4().compose(new Vector3(x, deckY, z), new Quaternion().setFromEuler(new Euler(0, ry, 0)), new Vector3(1, 1, 1)),
        );
        // (its room: forty-seven metres along the road, from its glazing back twenty-one to its back wall, sixteen high)
        const Zg = new Vector3(Math.sin(ry), 0, Math.cos(ry)),
          Xg = new Vector3().crossVectors(UP, Zg);
        this._claimBox(new Vector3(x - Zg.x * 7.5, deckY + 8, z - Zg.z * 7.5), Xg, UP, Zg, 23.5, 8, 10.5);
      }
    }
    // the portals' legs, where each stands into the wall
    for (let u = 4; u <= 128; u += 31) {
      const f = this.frame(u);
      for (const k of [-1, 1]) this._claimBox(new Vector3(f.p.x + X.x * k * 74, f.p.y + 16, f.p.z + X.z * k * 74), X, UP, Z, 3.5, 22, 3.5);
    }
    // parked shuttles and cargo on the pit side, the tower modules outboard
    if (spent()) yield;
    // (A shuttle lifts off straight up out of the open bay and goes: never parked under another piece of the road at any height, nor
    //  under the beam of a portal, nor in another's room. Four are wanted: the places are tried down the whole pit side, the
    //  nearer the road first, then down the far side behind its galleries, until four have found open sky. Each stands across
    //  the bay with her nose to the road. Never more than 55 m out: her drive is 13 m behind her middle at this size, and at
    //  66 m out one stood with her stern five metres into the wall, whose inner face is at 72. The pit side has room for three
    //  between its galleries, its portals and the ring that climbs over the far end of the bay.)
    const portalAt = this._portals;
    let parked = 0;
    for (const side of [-1, 1])
      // (NO SHIPS ARE PARKED HERE ANY MORE. The owner: "ships parked behind the stands are pointless, no one can even see them
      //  there, and they are rotated clipping into the wall". These four stood 30-55 m off the road, behind the galleries,
      //  seen from nowhere on the road; and the freighter is bigger than the ferry this room was measured for. The parked
      //  prop (`shuttle`: tall gear, ramp down) is kept for a place a driver can see: none has been chosen yet.)
      for (let i = 0; i < 18 && parked < 0; i++) {
        if (spent(SL[1])) yield;
        const u = 14 + i * 6,
          f = this.frame(u),
          yaw = Math.atan2(-side * f.r.x, -side * f.r.z) + rng.range(-0.3, 0.3);
        // (parked clear of the galleries and of each other: the clash audit found one with its wing in a gallery)
        for (const d of side < 0 ? [30 + (i % 2) * 18, 39, 55, 48, 30] : [55, 52]) {
          const x = f.p.x + f.r.x * side * d,
            z = f.p.z + f.r.z * side * d;
          if (portalAt.some((q) => Math.abs((x - q.x) * Z.x + (z - q.z) * Z.z) < 17)) continue;
          if (!this._roomFree(x, deckY + 4, z, 12.5, 1)) continue;
          if (this.occ.roadOver(x, z, 14, deckY + 14)) continue;
          this._parkShip(x, deckY + 5.5, z, yaw, 1.1); // (pads 5 m under her origin at full size)
          {
            const marks = new Mesh(ferryDecals(), decalMaterial());
            marks.position.set(x, deckY + 5.5, z);
            marks.rotation.y = yaw;
            marks.scale.setScalar(1.1);
            marks.renderOrder = 2;
            this.group.add(marks);
          }
          // (on its gear, its pads 3.2 m under its origin at full size, 3.5 at its size here)
          this._claimBall(x, deckY + 4, z, 12.5);
          parked++;
          break;
        }
      }
    if (spent()) yield;
    for (let i = 0; i < 16; i++) {
      if (spent(SL[2])) yield;
      // (A depot stood down on the deck: the feet of its frame on the plate, 7.85 m under its middle at full size, so it is
      //  lifted by that much at its own size (it was put at 7 m whatever its size: the small ones hung over the deck and the big
      //  ones stood in it); its middle, 4.2 m off its origin towards its third tank, kept far enough in from the wall that all
      //  of it is inside the bay (they stood through the wall and the frames), and clear of whatever else is on the deck.)
      const f = this.frame(rng.range(6, 124)),
        side = rng() < 0.5 ? 1 : -1,
        dd = rng.range(52, 68),
        ry = rng() * 6,
        sz = rng.range(0.7, 1.1),
        R = 10.2 * sz,
        d = Math.min(dd, 69.5 - R),
        cx = f.p.x + f.r.x * side * d,
        cz = f.p.z + f.r.z * side * d,
        x = cx - Math.sin(ry) * 4.2 * sz,
        z = cz - Math.cos(ry) * 4.2 * sz;
      if (!this.occ.free(cx, cz, R, deckY, deckY + 14) || !this._roomFree(cx, deckY + 8 * sz, cz, R, 1)) continue;
      // (NO DEPOTS ON THE DECK ANY MORE: the owner, of the yellow tanks standing about the apron: "you can get rid of those
      //  yellow things". The numbers above are still drawn so that everything placed after this stays where it was.)
      (void x, void z);
    }
    if (spent()) yield;
    for (const side of [1, -1]) {
      if (spent(SL[26])) yield;
      for (let u = 10; u < 130; u += 38) {
        if (spent()) yield;
        const f = this.frame(u),
          d = 112,
          x = f.p.x + f.r.x * side * d,
          z = f.p.z + f.r.z * side * d,
          y = mid.p.y + 6 + (u % 3) * 14;
        if (
          this.occ.free(x, z, 44, y - 16, y + 16) &&
          Math.hypot(x - this._ringGuess.x, z - this._ringGuess.z) > 215 &&
          // (each docking port is approached along its axis: that way must be clear of the road)
          [1, -1].every((e) => {
            const A = new Vector3(Math.sin(Math.atan2(f.r.x, f.r.z)), 0, Math.cos(Math.atan2(f.r.x, f.r.z))).multiplyScalar(e);
            return this._lineClear(new Vector3(x, y, z).addScaledVector(A, 42), A, 135);
          }) &&
          this._fits('module', x, y, z, Math.atan2(f.r.x, f.r.z), 1.5)
        )
          sc.add('module', x, y, z, Math.atan2(f.r.x, f.r.z), 1.5);
      }
    }
    if (spent()) yield;
    for (let u = 10; u < 130; u += 24) {
      if (spent(SL[27])) yield;
      for (const side of [1, -1]) {
        if (spent()) yield;
        const f = this.frame(u),
          d = 44,
          x = f.p.x + f.r.x * side * d,
          z = f.p.z + f.r.z * side * d;
        if (this.occ.free(x, z, 13, mid.p.y + 14, mid.p.y + 34))
          sc.add('holo', x, mid.p.y + 24, z, Math.atan2(-f.r.x * side, -f.r.z * side), 1, [0xa060ff, 0x30f0d0, 0xffc040, 0xff5fa8][((u / 24) | 0) % 3]);
      }
    }
    // the whole bay, walls, frames and portals, is claimed now that it is furnished: nothing adrift is put into it
    this._claimBasis(mid.p.x, mid.p.y, mid.p.z, X, Y, Z, [0, 15.6, 0], [80, 29.2, (f0.p.distanceTo(f1.p) + 40) / 2]);
  }

  // ── 2 · The Ring ──────────────────────────────────────────────────────
  *_ring() {
    if (spent()) yield;
    const sc = this.sc.group('ring'),
      f = this.feature('Docking Ring');
    if (spent()) yield;
    const a = this.frame(f.u0 + (f.u1 - f.u0) * 0.15),
      b = this.frame(f.u0 + (f.u1 - f.u0) * 0.5),
      c = this.frame(f.u0 + (f.u1 - f.u0) * 0.85);
    if (spent()) yield;
    const C = circumcentre(a.p, b.p, c.p),
      R = Math.hypot(b.p.x - C.x, b.p.z - C.z),
      y = b.p.y;
    if (spent()) yield;
    this.ringC = C.clone().setY(y);
    if (spent()) yield;
    yield;
    const N = 26,
      Rw = R + 5 + Math.max(0, b.hw - 9) * 0.6;
    if (spent()) yield;
    const e0 = this.frame(f.u0).p,
      gate = Math.atan2(e0.z - C.z, e0.x - C.x);
    if (spent()) yield;
    const placed = new Map();
    for (let i = 0; i < N; i++) {
      if (spent(SL[3])) yield;
      const an = (i / N) * 6.283,
        x = C.x + Math.cos(an) * Rw,
        z = C.z + Math.sin(an) * Rw;
      let da = an - gate;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      if (Math.abs(da) < 0.62 + Math.max(0, b.hw - 9) * 0.035) continue; // the road enters and leaves along the tangent here
      const inward = new Vector3(-Math.cos(an), 0, -Math.sin(an)),
        along = new Vector3(-Math.sin(an), 0, Math.cos(an));
      // (each plate is a flat chord of the drum, and its skin stands 6 m outside the circle it is placed on: stretched to the arc
      //  of that circle it fell short of the next plate by more than a metre at the skin, a slit right up the drum that the
      //  float audit found as a plate touching nothing. It is stretched now to meet the next at the outside of its rim girders.)
      const wk = (2 * (Rw + 6.8) * Math.tan(Math.PI / N)) / 40;
      sc.addBasis('ringpanel', x, y, z, along, UP, inward, wk, 1, 1);
      placed.set(i, { x, z, along, inward, wk });
      this._claimBasis(x, y, z, along, UP, inward, [0, 0, -4.5], [20 * wk, 51, 3.1]);
    }
    // (THE DRUM'S TWO FREE ENDS at the gate, r11: from the driver's seat leaving the Ring the last plate ended in its bare
    //  edge, a plain dark face. Each end is closed by a bulkhead column, its inner face 10 cm into the plate's edge frame.)
    for (const [i, o] of placed)
      for (const e of [-1, 1]) {
        if (placed.has((i + e + N) % N)) continue;
        const d = e * (20.05 * o.wk + 2.1),
          X = o.along.clone().multiplyScalar(e),
          Z = o.inward.clone().multiplyScalar(e); // (turned half round for the near end, never mirrored)
        sc.addBasis('ringend', o.x + o.along.x * d - o.inward.x * 4.6, y, o.z + o.along.z * d - o.inward.z * 4.6, X, UP, Z, 1, 1, 1);
      }
    if (spent()) yield;
    sc.add('hub', C.x, y, C.z, 0, 1);
    this._claimBox(new Vector3(C.x, y + 4.5, C.z), new Vector3(1, 0, 0), UP, new Vector3(0, 0, 1), 41.2, 72.5, 41.2);
    if (spent()) yield;
    yield;
    for (let i = 0; i < 6; i++) {
      if (spent(SL[4])) yield;
      const an = (i / 6) * 6.283 + 0.3,
        dir = new Vector3(Math.cos(an), 0, Math.sin(an));
      sc.addBasis('spoke', C.x + dir.x * 12, y + (i % 2 ? 47 : -47), C.z + dir.z * 12, new Vector3(-dir.z, 0, dir.x), UP, dir, 1, 1, Rw - 10); // (from inside the hub's shell, which is only thirteen metres across at that height, out to the drum's rim girder)
      this._claimBasis(
        C.x + dir.x * 12,
        y + (i % 2 ? 47 : -47),
        C.z + dir.z * 12,
        new Vector3(-dir.z, 0, dir.x),
        UP,
        dir,
        [0, 0, (Rw - 10) / 2],
        [4.2, 3.4, (Rw - 10) / 2],
      );
    }
    if (spent()) yield;
    for (let i = 0; i < 4; i++) {
      if (spent(SL[5])) yield;
      const an = i * 1.571 + 0.8;
      this._stand('saucer', C.x + Math.cos(an) * 70, y + 4, C.z + Math.sin(an) * 70, Math.atan2(Math.cos(an), Math.sin(an)));
    }
  }

  // ── 3 · Hydroponics ───────────────────────────────────────────────────
  *_hydro() {
    this.sc.group('hydro');
    if (spent()) yield;
    yield;
    const rng = makeRng(37),
      f = this.feature('Zero-G Tube');
    if (spent()) yield;
    this._cloud('dome', f.u0 - 40, f.u1 + 40, 34, 70, 260, { rng, sc: [0.7, 1.8], r: 26, spin: false });
    if (spent()) yield;
    yield;
    // (r17, W4: forty depots strewn by dice round the tube, any size, any way up. Now the gardens' fuel main: a row of four
    //  beside the tube on the right below the road, three on the left above it. The dice are still thrown (`dry`), so every
    //  dome, module and rock after them stays where it was.)
    this._depotRow((f.u0 + f.u1) / 2, 1, 4, 62, -22);
    this._depotRow(f.u0 + 30, -1, 3, 70, 16);
    this._cloud('tank', f.u0 - 40, f.u1 + 60, 40, 46, 200, { rng, sc: [0.8, 2], r: 13, dry: true });
    if (spent()) yield;
    yield;
    this._cloud('module', f.u0, f.u1 + 80, 12, 90, 260, { rng, sc: [1, 2], r: 26, spin: false, lines: MODULE_WAYS });
    if (spent()) yield;
    yield;
    // (r14, 4bg NOT DONE: s 2400-2460 still read open on the planet side, from the seat and from the drone. Placed on
    //  purpose, not by dice: a construction arm at work beside the road at its own level, building out a spar towards the
    //  Sunfields ahead (its spar along the road, the torch at its far end throwing sparks). The arms of the yard are out
    //  past the Lattice; this one is the field being extended.)
    {
      const fc = this.frame(1213),
        d = fc.hw + 44,
        x = fc.p.x + fc.r.x * d,
        y = fc.p.y + 4,
        z = fc.p.z + fc.r.z * d,
        ry = Math.atan2(fc.t.x, fc.t.z);
      if (this._fits('crane', x, y, z, ry, 1, 0, 0, 50)) {
        this.sc.add('crane', x, y, z, ry, 1, null, 1, 0, 0);
        this._armClear = [x, y, z];
      } else console.warn('[starfall] no room for the arm at s 2426');
    }
    // (r13, GPU2-A5: s 2220-2460, between the tube's exit and the Sunfields, read empty from the seat. The gardens run on to
    //  the arrays: domes and their water tanks beside the road at its own level, and a few rocks the station has not cleared)
    const rh = makeRng(373);
    this._cloud('dome', f.u1 + 100, f.u1 + 260, 6, 60, 130, { rng: rh, sc: [0.7, 1.3], r: 26, spin: false, flank: true });
    if (spent()) yield;
    this._depotRow(f.u1 + 175, 1, 3, 60, -26); // (r17, W4: the domes' water main: three depots in a row, not twelve by dice)
    this._cloud('tank', f.u1 + 90, f.u1 + 260, 12, 40, 110, { rng: rh, sc: [0.8, 1.6], r: 13, flank: true, dry: true });
    if (spent()) yield;
    // (r15: the work round the arm is kept clear of loose rock: two of these floated just under its boom and spar, 19 and 39 m
    //  below it. A ball of room 42 m round it, claimed for the rocks only (the domes and tanks above are placed already; a rock
    //  turned away here draws its numbers all the same, so every other rock stays where it was).)
    if (this._armClear) this._claimBall(...this._armClear, 42);
    this._cloud('asteroid', f.u1 + 90, f.u1 + 260, 14, 32, 100, { rng: rh, sc: [0.5, 1.8], r: 13, flank: true });
    if (spent()) yield;
    yield;
    this._hover(f.u0 - 46, 1, 30, 8);
    if (spent()) yield;
    this._hover(f.u1 + 70, -1, 30, 8);
    if (spent()) yield;
    // (the tube's light is its hoops', thrown on the road round each: `pipeHoopLight`. Its fill went to a trace, `look.pipeFill`)
    pipeHoopLight(this, 'Zero-G Tube', STAR_HOOP_LIGHT);
    if (spent()) yield;
    yield;
  }

  // ── 4 · The Sunfields ─────────────────────────────────────────────────
  *_sunfields() {
    if (spent()) yield;

    const sc = this.sc.group('sunfields'),
      rng = makeRng(47);
    if (spent()) yield;
    const u0 = this.featU('Solar Skip I', 0) - 70,
      u1 = this.featU('Solar Skip III', 1) + 80;
    if (spent()) yield;
    for (let u = u0; u < u1; u += 64) {
      if (spent(SL[6])) yield;
      const f = this.frame(u),
        T = new Vector3(f.t.x, 0, f.t.z).normalize(),
        X = new Vector3().crossVectors(UP, T);
      for (const k of [-3, -2, -1, 0, 1, 2, 3]) {
        if (spent(SL[7])) yield;
        // (THE NEAR ROW, r11: from the driver's seat the arrays 26 to 42 m down and 87 m out were hidden by the road's own edge,
        //  and only the far rows showed, as dark slabs on the horizon: 600 m that read as empty. The row either side now flies
        //  close beside the road, its mast's root thirty metres off the edge, its middle a dozen metres down, so its wings,
        //  turned to the sun, stand up beside the way as walls of cells.)
        const near = Math.abs(k) === 1,
          hw = this.track.halfWidth[Math.round(u) % this.track.count] || 12,
          off = near ? k * (hw + 30 + 79) : k * 164,
          drop = k === 0 ? 46 : near ? 10 + rng() * 6 : 20 + Math.abs(k) * 6 + rng() * 10,
          x = f.p.x + X.x * off,
          z = f.p.z + X.z * off,
          y = f.p.y - drop;
        // (EACH WING IS TURNED TO THE SUN on its gimbal, about its own mast, as far as the road above lets it: a wing rolled
        //  lifts one edge by 55 m times the sine of the roll. It lay flat, its cells to the zenith, the sun low off to one side.)
        const ry = Math.atan2(X.x, X.z),
          want = Math.atan2(-this.sunDir.dot(new Vector3(Math.cos(ry), 0, -Math.sin(ry))), this.sunDir.y);
        let roll = null;
        for (const k2 of [1, 0.75, 0.5, 0.25, 0]) {
          const r2 = Math.max(-1.0, Math.min(1.0, want)) * k2 + rng.range(-0.04, 0.04),
            lift = 56 * Math.abs(Math.sin(r2));
          if (near ? this._solarClear(x, y, z, X, T, lift) : this.occ.free(x, z, 96, y - 4 - lift, y + 4 + lift)) {
            roll = r2;
            break;
          }
        }
        if (roll === null) continue;
        sc.add('solar', x, y, z, ry, 1, null, 1, 0, roll);
        this._claimAt(x, y, z, ry, 1, 0, roll, [0, 0.1, -1.5], [56, 3, 79.1]);
      }
    }
    if (spent()) yield;
    for (const n of ['Solar Skip I', 'Solar Skip II', 'Solar Skip III']) {
      if (spent(SL[8])) yield;
      const f = this.feature(n);
      this._hover(f.u0 + (f.u1 - f.u0) * 0.5, n.endsWith(' II') ? -1 : 1, 40, 12);
    }
    if (spent()) yield;
    this._cloud('sat', u0, u1, 16, 80, 240, { rng, sc: [1, 2.4], r: 22, lines: SAT_SEES });
    if (spent()) yield;
    yield;
  }

  /** A wing of the Sunfields beside the road (mast along X, wings along T): no road under, over or through its plan. */
  _solarClear(x, y, z, X, T, lift) {
    for (const a of [-80, -40, 0, 40, 80])
      for (const b of [-58, 0, 58]) if (this.roadNear(x + X.x * a + T.x * b, y - 6 - lift, y + 6 + lift, z + X.z * a + T.z * b, 10)) return false;
    return true;
  }

  // ── 5 · Gravity Lattice ───────────────────────────────────────────────
  *_lattice() {
    if (spent()) yield;

    const sc = this.sc.group('lattice'),
      rng = makeRng(57),
      fl = featuresOf(this.track, 'Gravity Flip');
    if (spent()) yield;
    const u0 = fl[0].u0 - 20,
      u1 = fl[1].u1 + 20,
      done = new Set();
    // SCAFFOLDING ON A 30 M GRID, built up into FRAMES (r12, STAR-G2: on the GPU lap the lattice read as "a debug grid of bare
    // wireframe cubes", "many with nothing holding them": every cube was a cell of the grid chosen at random by itself, so the
    // sky beside the road was a scatter of lone open cubes). Now each is a piece of something being built: from a seed cell a
    // run of cubes goes out along one axis of the grid and a second run turns off its end, an L or a T of truss bolted face to
    // face (a frame never fewer than three cubes; a cube that would stand alone is not put up); one cube in four of a frame is
    // plated, its skin going on (`girder_p`), and two in five of the rest have their power on as before. The same clear
    // corridor round every road as r11 (no cube within 45 m of a road's edge, one in two to 110 m).
    if (spent()) yield;
    const AX = [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 0, 1],
      [0, 0, -1],
      [0, 1, 0],
      [0, -1, 0],
    ];
    const okCell = (gx, gy, gz) => {
      const key = gx + ',' + gy + ',' + gz;
      if (done.has(key)) return false;
      if (!this.occ.free(gx * 30, gz * 30, 23, gy * 30 - 20, gy * 30 + 20)) return false;
      if (this.roadNear(gx * 30, gy * 30, gy * 30, gz * 30, 45)) return false;
      return this._room('girder', gx * 30, gy * 30, gz * 30, 0, 1, 0, 0, 6, 2, 'girder');
    };
    for (let u = u0; u < u1; u += 22) {
      if (spent(SL[9])) yield;
      const f = this.frame(u);
      for (let k = 0; k < 2; k++) {
        if (spent(SL[10])) yield;
        const a = rng() * 6.283,
          dd = rng.range(80, 190),
          sx = Math.round((f.p.x + Math.cos(a) * dd) / 30),
          sy = Math.round((f.p.y + rng.range(-70, 70)) / 30),
          sz = Math.round((f.p.z + Math.sin(a) * dd) / 30);
        if (!okCell(sx, sy, sz) || this.roadNear(sx * 30, sy * 30, sy * 30, sz * 30, 110)) continue;
        // the frame: a first run of 2-5 from the seed, a second of 1-3 off its end (or off its middle: a T), never back on itself
        const cells = [[sx, sy, sz]],
          seen = new Set([sx + ',' + sy + ',' + sz]),
          d1 = AX[(rng() * 6) | 0],
          perp = AX.filter((d) => d[0] * d1[0] + d[1] * d1[1] + d[2] * d1[2] === 0),
          d2 = perp[(rng() * perp.length) | 0],
          n1 = 2 + ((rng() * 4) | 0),
          n2 = 1 + ((rng() * 3) | 0);
        const run = (from, d, n) => {
          let c = from;
          for (let q = 0; q < n; q++) {
            const nx = [c[0] + d[0], c[1] + d[1], c[2] + d[2]],
              key = nx.join(',');
            if (seen.has(key) || !okCell(nx[0], nx[1], nx[2])) return;
            seen.add(key);
            cells.push(nx);
            c = nx;
          }
        };
        run(cells[0], d1, n1);
        run(cells[rng() < 0.5 ? cells.length - 1 : Math.floor(cells.length / 2)], d2, n2);
        if (cells.length < 3) continue;
        for (const [gx, gy, gz] of cells) {
          done.add(gx + ',' + gy + ',' + gz);
          const h = (((gx * 7 + gy * 13 + gz * 29) % 20) + 20) % 20,
            prop = h < 5 ? 'girder_p' : h < 9 ? 'girder_a' : h < 13 ? 'girder_b' : 'girder';
          sc.add(prop, gx * 30, gy * 30, gz * 30, 0, 1);
          this._claimBox(new Vector3(gx * 30, gy * 30, gz * 30), new Vector3(1, 0, 0), UP, new Vector3(0, 0, 1), 15, 15, 15, 'girder');
        }
      }
    }
    if (spent()) yield;
    this._cloud('crane', u0, u1, 14, 110, 190, { rng, sc: [0.8, 1.4], r: 50 });
    if (spent()) yield;
    yield;
    this._cloud('astronaut', u0, u1, 45, 22, 80, { rng, sc: [0.48, 0.58], r: 1.5 }); // (a person: 2.1 to 2.5 m in his suit. He was put at 1.2 to 2.2 times a 4.3 m figure, a giant five to nine metres tall beside 25 m
    //  ferries; and at a person's size a hundred and sixty of them adrift is a crowd lost overboard, not a crew at work: fewer)
    if (spent()) yield;
    yield;
    const mid = (u0 + u1) / 2;
    if (spent()) yield;
    this._hover(mid - 60, 1, 44, 0);
    if (spent()) yield;
    this._hover(mid + 60, -1, 44, 0);
  }

  // ── 6 · The Spindle ───────────────────────────────────────────────────
  *_spindle() {
    const sc = this.sc.group('spindle'),
      rng = makeRng(67),
      a = this.feature('Pretzel I'),
      b = this.feature('Pretzel II');
    if (spent()) yield;
    // the spindle itself: a tower of cans beside the loops (put up first, and its room claimed, so that what drifts round the
    // loops is kept out of it: the clash audit found one module inside another)
    const m = this.frame((a.u0 + b.u1) / 2),
      x = m.p.x + m.r.x * 130,
      z = m.p.z + m.r.z * 130;
    if (spent()) yield;
    if (this.occ.free(x, z, 30, m.p.y - 200, m.p.y + 200)) {
      // (r12, STA-4: one structure now, `spindle`, the same storeys, radii and room as the nine modules it replaces; its room is
      //  claimed storey by storey, the plant cans' radiator wings with it, the mast and the drive at the ends)
      // (r14: its own meshes, not a batch of one, so that `tick` can draw its far shape beyond 1400 m)
      {
        const P = this.props.spindle,
          sm = new Mesh(P.solid, this.propMat);
        sm.name = 'spindle';
        sm.position.set(x, m.p.y, z);
        sm.castShadow = false;
        this.group.add(sm);
        if (P.glow) {
          const gm = new Mesh(P.glow, this.glowMat);
          gm.position.copy(sm.position);
          this.group.add(gm);
        }
        const F = this.props.spindlefar;
        if (F) (this._lods || (this._lods = [])).push({ g: sm, m: sm, near: P.solid, far: F.solid, on: false, d2: 1400 * 1400 });
      }
      // (and the planet's light on its shadow side, drawn additively over its plate: props/spindle.js `spindleWash`)
      const wash = new Mesh(spindleWash(this.sunDir), this.beamMat);
      wash.position.set(x, m.p.y, z);
      wash.updateMatrix();
      wash.matrixAutoUpdate = false;
      this.group.add(wash);
      for (const [yc, R, job] of SPINDLE_STOREYS) this._claimBall(x, m.p.y + yc, z, job === 'plant' ? R + 17 : R + 11);
      this._claimBall(x, m.p.y + 222, z, 14);
      this._claimBall(x, m.p.y - 222, z, 12);
    }
    if (spent()) yield;
    yield;
    this._cloud('dish', a.u0 - 30, b.u1 + 30, 26, 90, 230, { rng, sc: [1, 2.6], r: 22, lines: DISH_SEES }); // (each looks at open space, not at the road)
    if (spent()) yield;
    yield;
    this._cloud('module', a.u0 - 30, b.u1 + 30, 12, 90, 240, { rng, sc: [1, 1.8], r: 28, spin: false, lines: MODULE_WAYS });
    if (spent()) yield;
    yield;
    this._cloud('holo', a.u0 - 30, b.u1 + 30, 16, 60, 150, { rng, sc: [1, 2.4], r: 12, spin: false, tints: [0xa060ff, 0x30f0d0, 0xffc040, 0xff5fa8] });
    if (spent()) yield;
    yield;
    this._hover(a.u0 - 20, 1, 40, 20);
    if (spent()) yield;
    this._hover(b.u1 + 20, -1, 40, 20);
    if (spent()) yield;
    this._hover((a.u1 + b.u0) / 2, -1, 36, 6);
    if (spent()) yield;
    yield;
  }

  // ── 7 · Re-entry and the moonlet ──────────────────────────────────────
  *_reentry() {
    if (spent()) yield;
    const sc = this.sc.group('reentry'),
      rng = makeRng(77),
      f = this.feature('Re-entry'),
      s = this.feature('Slingshot');
    if (spent()) yield;
    for (let u = f.u0 + 8; u < f.u1 + 90; u += 9) {
      if (spent(SL[11])) yield;
      const fr = this.frame(u),
        k = 20 + ((u - f.u0) % 27) * 0.5;
      sc.addBasis('plasma', fr.p.x + fr.n.x * 4, fr.p.y + fr.n.y * 4, fr.p.z + fr.n.z * 4, fr.r, fr.n, fr.t, k, k, k);
    }
    if (spent()) yield;
    const a = this.frame(s.u0 + 10),
      b = this.frame((s.u0 + s.u1) / 2),
      c = this.frame(s.u1 - 10),
      C = circumcentre(a.p, b.p, c.p);
    if (spent()) yield;
    sc.add('moonlet', C.x, b.p.y - 20, C.z, 0.7, 0.9);
    if (spent()) yield;
    yield;
    this.moon = new Vector3(C.x, b.p.y - 20, C.z);
    this._claimBall(C.x, b.p.y - 20, C.z, 112);
    {
      // (from here on nothing strewn about may be put inside the moonlet: the road's own occupancy does not know it is there,
      //  and the clash audit found an asteroid ninety metres deep in it and a piece of wreckage eighty)
      const occ = this.occ,
        was = occ.free,
        M = this.moon;
      occ.free = (x, z, r, y0, y1) => Math.hypot(x - M.x, (y0 + y1) / 2 - M.y, z - M.z) > 112 + r && was.call(occ, x, z, r, y0, y1);
    }
    if (spent()) yield;
    yield;
    this._cloud('asteroid', s.u0 - 120, s.u1 + 160, 170, 60, 330, { rng, sc: [0.5, 4.5], r: 15 });
    if (spent()) yield;
    yield;
    this._hover(s.u0 + 20, -1, 34, 4);
    if (spent()) yield;
    this._hover(s.u1 - 10, -1, 34, 4);
    if (spent()) yield;
    yield;
  }

  // ── 8 · The Shipyards ─────────────────────────────────────────────────
  *_yards() {
    if (spent()) yield;
    const sc = this.sc.group('yards'),
      rng = makeRng(87),
      f = this.feature('Ascension Twist');
    // the twist threads the ribs of a hull on the slip
    if (spent()) yield;
    const m = this.frame((f.u0 + f.u1) / 2),
      T = m.t.clone().normalize(),
      X = new Vector3().crossVectors(UP, T).normalize(),
      Y = new Vector3().crossVectors(T, X);
    // (in the Crossroads Cup the twist is two roads round one axis: the hull sits on the axis, not on either road)
    if (spent()) yield;
    const twin = routeOf(this.track, 'The Twin');
    if (spent()) yield;
    if (twin) {
      const j = twin.fromMain((f.u0 + f.u1) / 2),
        i = Math.floor(j) * 3,
        q = twin.pos;
      m.p.set((m.p.x + q[i]) / 2, (m.p.y + q[i + 1]) / 2, (m.p.z + q[i + 2]) / 2);
    }
    if (spent()) yield;
    sc.addBasis('capital', m.p.x, m.p.y, m.p.z, X, Y, T, 1, 1, 1);
    this._claimBasis(m.p.x, m.p.y, m.p.z, X, Y, T, [0, -2.4, -34.8], [66, 67.6, 244.8]);
    if (spent()) yield;
    yield;
    for (const k of [-1, 1]) {
      if (spent(SL[12])) yield;
      const x = m.p.x + X.x * k * 230,
        z = m.p.z + X.z * k * 230,
        x2 = x + X.x * k * 240,
        z2 = z + X.z * k * 240;
      if (this.occ.free(x, z, 110, m.p.y + k * 40 - 20, m.p.y + k * 40 + 20)) {
        sc.add('freighter', x, m.p.y + k * 40, z, Math.atan2(T.x, T.z), 1.6);
        this._claimAt(x, m.p.y + k * 40, z, Math.atan2(T.x, T.z), 1.6, 0, 0, [0, -4, -2.6], [16.2, 32.2, 72.6]);
      }
      if (this.occ.free(x2, z2, 230, m.p.y - k * 90 - 60, m.p.y - k * 90 + 60)) {
        sc.add('capital', x2, m.p.y - k * 90, z2, Math.atan2(T.x, T.z) + 0.2 * k, 0.8);
        this._claimAt(x2, m.p.y - k * 90, z2, Math.atan2(T.x, T.z) + 0.2 * k, 0.8, 0, 0, [0, -2.4, -34.8], [66, 67.6, 244.8]);
      }
    }
    if (spent()) yield;
    this._cloud('crane', f.u0, f.u1, 12, 150, 230, { rng, sc: [0.8, 1.3], r: 50 });
    if (spent()) yield;
    yield;
    // (r17, W4: the convoy's fuel farm, where its haulers take on fuel: a row of five on the left below the road and a row
    //  of three further on, on the right below it, in place of thirty depots by dice)
    this._depotRow((f.u0 + f.u1) / 2, -1, 5, 70, -48); // (below the road: the convoy's ships hold station above it)
    this._depotRow(f.u1 - 30, 1, 3, 90, -52);
    this._cloud('tank', f.u0 - 40, f.u1 + 40, 30, 90, 220, { rng, sc: [1, 2.4], r: 13, dry: true });
    if (spent()) yield;
    yield;
    const h = this.feature('Asteroid Hop'),
      c = this.feature('Comet Run');
    if (spent()) yield;
    this._cloud('asteroid', h.u0 - 30, h.u1 + 60, 90, 44, 220, { rng, sc: [0.5, 3.4], r: 15 });
    if (spent()) yield;
    yield;
    // (r12, STAR-G6: from the seat, s 8640-9120 and 9720-9840 were "road with only far asteroids and the nebula; nothing near
    //  the road for ~500 m". The hop's rocks are strewn in a shell 44-220 m round the road, most of them over and under it. Now
    //  a nearer band of smaller rocks along the hop and on to the Comet Run, 26-80 m off, the road hopping through the field
    //  its name promises; a few station modules on their own beyond it, and at the Comet Run's end, before the Freight Deck,
    //  another band of rocks and two dishes, so the run into the deck is not empty sky either.)
    const rk = makeRng(871);
    this._cloud('asteroid', h.u0 - 40, c.u0 + 40, 60, 26, 80, { rng: rk, sc: [0.45, 1.5], r: 12 });
    if (spent()) yield;
    yield;
    // (r13, GPU2-A4: s 8220-8940 still read empty from the seat: the band above is a shell round the road, mostly over and
    //  under it, out of the driver's view. From the twist's end on through the hop, rocks beside the road at its own level,
    //  some big, and the hop's field thickening as the road gets into it)
    this._cloud('asteroid', f.u1 - 60, h.u0, 26, 34, 110, { rng: rk, sc: [0.6, 2.4], r: 14, flank: true });
    if (spent()) yield;
    this._cloud('asteroid', h.u0, h.u1 + 40, 24, 30, 90, { rng: rk, sc: [0.5, 2.0], r: 13, flank: true });
    if (spent()) yield;
    yield;
    this._cloud('module', h.u0, c.u0 + 60, 5, 90, 170, { rng: rk, sc: [1, 1.5], r: 28, spin: false, lines: MODULE_WAYS });
    if (spent()) yield;
    yield;
    this._cloud('asteroid', c.u1 - 60, c.u1 + 140, 34, 26, 90, { rng: rk, sc: [0.45, 1.6], r: 12 });
    if (spent()) yield;
    this._cloud('dish', c.u1 - 40, c.u1 + 120, 3, 80, 150, { rng: rk, sc: [1, 2], r: 22, lines: DISH_SEES });
    if (spent()) yield;
    yield;
    for (const t of [0.15, 0.6]) {
      if (spent(SL[29])) yield;
      this._hover(h.u0 + (h.u1 - h.u0) * t, t < 0.5 ? 1 : -1, 28, 10);
    }
    if (spent()) yield;
    yield;
    this._cloud('holo', c.u0, c.u1, 14, 40, 110, { rng, sc: [1, 2], r: 12, spin: false, tints: [0xa060ff, 0x30f0d0, 0xffc040, 0xff5fa8] });
    if (spent()) yield;
    yield;
    for (const t of [0.3, 0.8]) {
      if (spent(SL[30])) yield;
      this._hover(c.u0 + (c.u1 - c.u0) * t, t < 0.5 ? -1 : 1, 28, 8);
    }
    if (spent()) yield;
    yield;
  }

  /** Is (x, y, z) clear of the moonlet, rigs and all, by six metres? (It is drawn at the moon's place, turned 0.7 about Y, at 0.9.) */
  _moonClear(x, y, z) {
    const m = this.moon,
      dx = x - m.x,
      dy = y - m.y,
      dz = z - m.z,
      D = Math.hypot(dx, dy, dz);
    if (D < 108) return false;
    if (D > 175) return true;
    const c = Math.cos(-0.7),
      s = Math.sin(-0.7),
      lx = (dx * c + dz * s) / 0.9,
      ly = dy / 0.9,
      lz = (-dx * s + dz * c) / 0.9,
      L = Math.hypot(lx, ly, lz),
      pa = this.props.moonlet.solid.attributes.position;
    let r = 0;
    for (let k = 0; k < pa.count; k++) {
      const vx = pa.getX(k),
        vy = pa.getY(k),
        vz = pa.getZ(k),
        vl = Math.hypot(vx, vy, vz);
      if (vl > r && (vx * lx + vy * ly + vz * lz) / (vl * L) > 0.9945) r = vl;
    }
    return L > r + 6 / 0.9;
  }

  // ── along the whole lap ───────────────────────────────────────────────
  *_everywhere() {
    if (spent()) yield;

    const sc = this.sc.group('line'),
      rng = makeRng(97),
      t = this.track,
      n = t.count;
    // marker buoys either side, coloured like the rails
    if (spent()) yield;
    this.buoys = [];
    this._buoyN = 0;
    yield;
    for (let u = 0; u < n; u += 14) {
      if (spent(SL[13])) yield;
      const f = this.frame(u);
      if (f.kc > 0.02) continue;
      const ft = t.featureAt(u);
      if (ft && /loop|corkscrew|switch|ceiling|jump/.test(ft.type)) continue; // not where the road doubles back on itself
      for (const side of [1, -1]) {
        if (spent(SL[14])) yield;
        const d = f.hw + 6;
        if (this.onRoute(f.p.x + f.r.x * side * d + f.n.x * 2.5, f.p.y + f.r.y * side * d + f.n.y * 2.5, f.p.z + f.r.z * side * d + f.n.z * 2.5, u, 4))
          continue;
        // (not inside the moonlet, where the Slingshot skims it: the clash audit found one fifteen metres deep in the rock)
        // (and not against what stands on it: the clash audit of 12 December found one up against a mining rig's platform. The
        //  moonlet's own furthest point in that direction, rock or rig, is looked up and the buoy kept six metres off it.)
        if (this.moon && !this._moonClear(f.p.x + f.r.x * side * d, f.p.y + f.r.y * side * d, f.p.z + f.r.z * side * d)) continue;
        sc.addBasis(
          'beacon',
          f.p.x + f.r.x * side * d + f.n.x * 2.5,
          f.p.y + f.r.y * side * d + f.n.y * 2.5,
          f.p.z + f.r.z * side * d + f.n.z * 2.5,
          f.r,
          f.n,
          f.t,
          1,
          1,
          1,
          side > 0 ? 0x2ff0d0 : 0xb07aff,
        );
        // (one buoy in nine has a spacer at work on it (about sixty): the people of the station where a driver passes them, ten to fifty metres
        //  off. He works on the side of it the traffic comes from, facing along the road into his work, so that his back, with
        //  the pack's light strips and the locator over it, is turned to the oncoming cars (on the buoy's far side it hid him from
        //  the road: the stills of 12 December). He is placed by the tip of his cutter, which is on the buoy's band, his figure
        //  turned 80 degrees round the buoy from straight out, which keeps him clear of its four vanes (see astroB for his frame).)
        if (++this._buoyN % 9 === 4) {
          const B = new Vector3(f.p.x + f.r.x * side * d + f.n.x * 2.5, f.p.y + f.r.y * side * d + f.n.y * 2.5, f.p.z + f.r.z * side * d + f.n.z * 2.5),
            K = 0.55,
            Zs = f.r
              .clone()
              .multiplyScalar(side * Math.cos(1.396))
              .addScaledVector(f.t, Math.sin(1.396))
              .normalize(),
            Xs = new Vector3().crossVectors(f.n, Zs),
            O = B.clone()
              .addScaledVector(Zs, -(0.7 + 1.025 * K))
              .addScaledVector(Xs, -1.12 * K)
              .addScaledVector(f.n, -0.12 * K);
          sc.addBasis('spacer', O.x, O.y, O.z, Xs, f.n, Zs, K, K, K);
        }
        const bp = new Vector3(f.p.x + f.r.x * side * d + f.n.x * 4.2, f.p.y + f.r.y * side * d + f.n.y * 4.2, f.p.z + f.r.z * side * d + f.n.z * 4.2);
        bp.w = u / 14;
        this.buoys.push(bp);
      }
    }
    // keels: the station structure the road hangs from, wherever it is right way up
    if (spent()) yield;
    for (let u = 150; u < n; u += 44) {
      if (spent(SL[15])) yield;
      const f = this.frame(u);
      if (f.n.y < 0.86 || f.kc > 1e-3 || this.occ.roadAbove(f.p.x, f.p.z, 12) < f.p.y - 9) continue;
      // (r14, 4bg NOT DONE: in the Sunfields' three jump gaps (s 2888-3038, 3338-3490, 3790-3940) a keel was hung from the road
      //  that is not there: u 1466/1510, 1686, 1906 sat in the gaps, in the air dead ahead of the driver at the lip, and the
      //  headlamp lit them pale. A keel is what the road is bolted to: none where there is no road, nor within 24 m of a lip
      //  (its spine runs 15 m each way along the road))
      if (this._inGap(u, 12)) continue;
      // hung square to the road, not to the horizon: on a banked or climbing stretch an upright one put its cross-beam through the surface
      sc.addBasis('keel', f.p.x, f.p.y, f.p.z, f.r, f.n, f.t);
      this._claimBasis(f.p.x, f.p.y, f.p.z, f.r, f.n, f.t, [0, -16.9, 0], [13.8, 14.1, 15]);
    }
    if (spent()) yield;
    this.sc.group('drift');
    if (spent()) yield;
    yield;
    this._cloud('debris', 0, n, 260, 34, 160, { rng, sc: [0.6, 2.2], r: 6 });
    if (spent()) yield;
    yield;
    this._cloud('astronaut', 0, n, 55, 20, 90, { rng, sc: [0.48, 0.58], r: 1.5 });
    if (spent()) yield;
    yield;
    this._cloud('sat', 0, n, 30, 120, 420, { rng, sc: [1, 3], r: 24, lines: SAT_SEES });
    if (spent()) yield;
    yield;
  }

  // ── far off ───────────────────────────────────────────────────────────
  *_deep() {
    if (spent()) yield;
    const sc = this.sc.group('deep'),
      rng = makeRng(107),
      b = this.track.bounds;
    if (spent()) yield;
    const cx = (b.minX + b.maxX) / 2,
      cy = (b.minY + b.maxY) / 2,
      cz = (b.minZ + b.maxZ) / 2;
    if (spent()) yield;
    // (r11, the driver's eye: these were put 1.5 to 6.5 km from the MIDDLE of the circuit, which is itself kilometres across, so
    //  some stood 270 m from the road, 90 m rocks of 80 faces, grey lumps beside the Zero-G Tube's exit. Each is now tried until
    //  it is at least a kilometre from any part of the road.)
    const T0 = this.track,
      gap0 = (x, y, z) => {
        let d = 1e9;
        for (let j = 0; j < T0.count; j += 8) d = Math.min(d, Math.hypot(T0.pos[j * 3] - x, T0.pos[j * 3 + 1] - y, T0.pos[j * 3 + 2] - z));
        return d;
      };
    for (let i = 0; i < 220; i++) {
      if (spent(SL[16])) yield;
      for (let k = 0; k < 8; k++) {
        const a = rng() * 6.283,
          r = rng.range(1500, 6500),
          s = rng.range(2, 16),
          x = cx + Math.cos(a) * r,
          y = cy + rng.range(-900, 900),
          z = cz + Math.sin(a) * r,
          rx = rng() * 3,
          rz = rng() * 3;
        if (gap0(x, y, z) < 1000 + s * 10) continue;
        sc.add('deeprock', x, y, z, a, s, null, s, rx, rz);
        break;
      }
    }
    if (spent()) yield;
    // (Ships at anchor out in the deep. The check of 12 December found one moored 84 m from the docking bay with the road through
    //  its length, and one across the ferries' traffic pattern (skyLife: nine rings 500 to 2020 m out, over and under the
    //  circuit). Each is now tried until it stands clear of both: the road by its own length and 150 m, and every ring of the
    //  pattern by its length, the ferry's and 60 m.)
    const T = this.track,
      roadGap = (x, y, z) => {
        let d = 1e9;
        for (let j = 0; j < T.count; j += 4) d = Math.min(d, Math.hypot(T.pos[j * 3] - x, T.pos[j * 3 + 1] - y, T.pos[j * 3 + 2] - z));
        return d;
      },
      laneHit = (x, y, z, R) => {
        for (let i = 0; i < 9; i++) {
          const Ri = 500 + i * 190,
            yi = i % 3 === 2 ? b.minY - 150 - i * 20 : b.maxY + 130 + i * 30;
          if (Math.abs(y - yi) > Ri * 0.06 + 48 + R + 60) continue;
          if (Math.abs(Math.hypot(x - cx, (z - cz) / 0.8) - Ri) * 0.8 < R + 48 + 60) return true;
        }
        return false;
      };
    for (let i = 0; i < 9; i++) {
      if (spent(SL[17])) yield;
      for (let k = 0; k < 40; k++) {
        const a = rng() * 6.283,
          r = rng.range(1300, 3600),
          y = cy + rng.range(-500, 500),
          ry = rng() * 6.283,
          s = rng.range(1.5, 3.5),
          x = cx + Math.cos(a) * r,
          z = cz + Math.sin(a) * r,
          R = 75 * s;
        if (laneHit(x, y, z, R) || roadGap(x, y, z) < R + 150) continue;
        sc.add('freighter', x, y, z, ry, s);
        break;
      }
    }
    if (spent()) yield;
    this.far = new Vector3(cx - 2300, cy + 500, cz - 2600);
    if (spent()) yield;
    yield;
  }

  *skyLife() {
    // star dust: nothing else out here tells you how fast you are going
    if (spent()) yield;
    this._weather({ count: 2600, box: 260, color: [1.5, 1.7, 2.4], size: 0.34, vel: [0, 0, 0], sway: 0, additive: true, twinkle: 0.5, seed: 9, skyMask: true });
    if (spent()) yield;
    this._weather({
      count: 500,
      box: 900,
      color: [1.6, 1.0, 2.6],
      size: 1.0,
      vel: [3, 1, -2],
      sway: 0,
      additive: true,
      twinkle: 0.8,
      alpha: 0.7,
      seed: 10,
      skyMask: true,
    });
    if (spent()) yield;
    const b = this.track.bounds,
      cx = (b.minX + b.maxX) / 2,
      cy = (b.minY + b.maxY) / 2,
      cz = (b.minZ + b.maxZ) / 2,
      rng = makeRng(5);
    // the buoys flash in sequence, running ahead of you down the road
    if (spent()) yield;
    this._chasers(this.buoys, [0x2ff0d0, 0xb07aff], { size: 2.2, speed: 9, gap: 0.55 });
    // welders at work on every crane; dishes and satellites turning
    if (spent()) yield;
    this.welds = this._emitters('crane', [0, -4.4, 45.4]); // (the torch, on the seam of the spar's new node)
    if (spent()) yield;
    this.sparks = new Sparks(400);
    if (spent()) yield;
    this.group.add(this.sparks.points);
    if (spent()) yield;
    for (const [prop, n, rate] of [
      ['dish', 5, 0.25],
      ['sat', 6, 0.4],
    ]) {
      if (spent(SL[18])) yield;
      const b = this.track.bounds;
      for (let i = 0; i < n; i++) {
        if (spent(SL[19])) yield;
        const f = this.frame(rng() * this.track.count),
          a = rng() * 6.283,
          d = rng.range(70, 150),
          x = f.p.x + f.r.x * Math.cos(a) * d + f.n.x * Math.sin(a) * d,
          y = f.p.y + f.r.y * Math.cos(a) * d + f.n.y * Math.sin(a) * d,
          z = f.p.z + f.r.z * Math.cos(a) * d + f.n.z * Math.sin(a) * d;
        // (it turns, at more than twice its size: the room it sweeps is a ball as far out as its furthest point)
        const R = (prop === 'dish' ? 28.7 : 24.3) * 2.2;
        if (!this.occ.free(x, z, 60, y - 60, y + 60) || !this._roomFree(x, y, z, R)) continue;
        this._claimBall(x, y, z, R);
        const g = this._mover(prop, (o, t) => {
          o.rotation.y = t * rate + i;
          o.rotation.x = Math.sin(t * 0.13 + i) * 0.3;
        });
        g.position.set(x, y, z);
        g.scale.setScalar(2.2);
        void b;
      }
    }
    // the old wheel station, turning
    if (spent()) yield;
    {
      const P = this.props.wheel,
        g = new Group();
      g.add(new Mesh(P.solid, this.propMat), new Mesh(P.glow, this.glowMat));
      g.position.copy(this.far);
      g.rotation.set(0.9, 0.5, 0);
      g.scale.setScalar(2.4);
      this.group.add(g);
      this.movers.push({
        grp: g,
        fn: (o, t) => {
          o.rotation.z = t * 0.03;
        },
      });
    }
    // shuttles on the traffic pattern
    if (spent()) yield;
    const fleet = { ships: [], jets: [], lamps: [] };
    for (let i = 0; i < 9; i++) {
      if (spent(SL[20])) yield;
      const R = 500 + i * 190,
        sp = (0.05 + rng() * 0.05) * (i % 2 ? 1 : -1),
        ph = rng() * 6.283,
        tilt = rng.range(-0.06, 0.06);
      const y = i % 3 === 2 ? b.minY - 150 - i * 20 : b.maxY + 130 + i * 30; // over or under the whole circuit, never through it
      const g = this._mover('shuttlefly', (o, t) => {
        const a = t * sp + ph;
        o.position.set(cx + Math.cos(a) * R, y + Math.sin(a) * R * tilt, cz + Math.sin(a) * R * 0.8);
        o.rotation.set(0, -a + (sp > 0 ? 0 : Math.PI), Math.sin(t * 0.7 + ph) * 0.3);
      });
      const marks = new Mesh(ferryDecals(), decalMaterial());
      marks.renderOrder = 2;
      g.add(marks);
      const near = g.children.slice(); // (her far shape is drawn with the fleet's, `tick`)
      // (her drive's light in flight: a flat ribbon from the slot in her stern, and a short one off each wing's seam)
      // (her light in flight: a jet of PLASMA out of each engine's well (props/plasma.js: a beam, not exhaust), and a flat
      //  ribbon from the slot in her transom)
      this._ferryTime = this._ferryTime || { value: 0 };
      // (r14: every ship's jets and blinking lamps are drawn together, two draws for the fleet in place of two a ship: they are
      //  gathered here in the ship's own frame and put on her each frame by `tick`. `seed` keeps each jet's phase as it was.)
      const sca = 2.2 + (i % 3) * 0.8;
      fleet.ships.push(g);
      fleet.jets.push(
        { p: new Vector3(5.25, -0.25, -11.75), d: new Vector3(0, 0, -1), r: 1.1, len: 26, seed: 0 },
        { p: new Vector3(-5.25, -0.25, -11.75), d: new Vector3(0, 0, -1), r: 1.1, len: 26, seed: 0.618034 },
      );
      const ribbon = plumes(
        [{ p: new Vector3(0, -0.05, -11.3), d: new Vector3(0, 0, -1), r: 1.9, r2: 0.14, len: 9, x: new Vector3(1, 0, 0), tint: [0.45, 0.85, 1.3] }],
        this._ferryTime,
      );
      g.add(ribbon);
      (this._ferries || (this._ferries = [])).push({ g, near, ribbon, far: false });
      // (her lights that blink, each very slowly: an anti-collision beacon on her back and one under her belly, out of step;
      //  a red one at her nose; the power bays' blue, breathing)
      fleet.lamps.push(
        { p: [0, 2.98, -4.2], c: [1.5, 1.5, 1.7], size: 0.5, period: 5.5, phase: i * 0.37, scale: sca },
        { p: [0, -2.12, 1.5], c: [1.5, 1.5, 1.7], size: 0.5, period: 5.5, phase: i * 0.37 + 0.5, scale: sca },
        { p: [0, 0.85, 11.08], c: [1.8, 0.25, 0.2], size: 0.4, period: 7, phase: i * 0.21, scale: sca },
        { p: [6.4, -0.25, -9.1], c: [0.25, 0.7, 2.2], size: 0.9, period: 9, phase: i * 0.13, scale: sca },
        { p: [-6.4, -0.25, -9.1], c: [0.25, 0.7, 2.2], size: 0.9, period: 9, phase: i * 0.13 + 0.5, scale: sca },
      );
      g.scale.setScalar(sca); // (a small freighter: 53 to 91 m long)
    }
    if (fleet.ships.length) {
      fleet.jet = plasmaJets(fleet.jets, this._ferryTime);
      fleet.lamp = shipLights(fleet.lamps, this._ferryTime);
      this.group.add(fleet.jet, fleet.lamp);
      this._fleet = fleet;
      this._fleetPlace();
    }
    if (this._ferryTime) this.timeUniforms.push(this._ferryTime);
    // a convoy, in no hurry. (High over the ferries' traffic pattern, which takes the air from 130 to about 500 m over the highest
    //  road: at 330 m over the circuit's middle the convoy flew straight through the pattern, freighter and ferry in one place.)
    if (spent()) yield;
    for (let i = 0; i < 3; i++) {
      if (spent(SL[21])) yield;
      const ph = i * 420,
        y = b.maxY + 700 + i * 90,
        span = 9000;
      const g = this._mover('freighter', (o, t) => {
        const d = ((t * 22 + ph) % span) - span / 2;
        o.position.set(cx + d, y, cz - 900 - i * 140 + d * 0.2);
        o.rotation.y = Math.atan2(1, 0.2);
      });
      g.scale.setScalar(2.4);
      // (r14: a mover is drawn in its near shape wherever it is; these three never come within 700 m of a road. Beyond 1400 m
      //  (her far version's own distance, 900 m at the bay's size 1.6, taken to her size here) she is drawn in her far shape)
      this._lodMover(g, 'freighter', 1400);
    }
    // comets
    // astronauts on tethers, drifting round the work in front of each crane. (The motion audit of 12 December: they drifted
    // round the torch itself, nine metres every way, and so through the crane's head and its boom, two fifths of the time
    // inside the steel. They drift now round a point thirteen metres out beyond the end of the spar the crane is building,
    // along its line, never more than six metres from it: the nearest they come is seven metres past the new node.)
    if (spent()) yield;
    const keep = this._emitters('crane', [0, 2, 62]); // (beyond the spar's end, which is at 49: they come no nearer it than ten metres)
    for (let i = 0; i < Math.min(10, this.welds.length); i++) {
      if (spent(SL[22])) yield;
      const w = keep[i],
        ph = i * 1.3;
      const g = this._mover('astronaut', (o, t) => {
        o.position.set(w.x + Math.sin(t * 0.21 + ph) * 6, w.y + Math.cos(t * 0.17 + ph) * 4, w.z + Math.cos(t * 0.19 + ph) * 6);
        o.rotation.set(t * 0.2 + ph, t * 0.13, 0);
      });
      g.scale.setScalar(0.55); // (the height of a person in a hardsuit: see astroB)
      this._lodMover(g, 'astronaut', 120); // (r14: as the engine draws a placed one: far beyond 120 m. Ten of them, 2,500 triangles each, were drawn in full from anywhere on the lap)
    }
    if (spent()) yield;
    // ONE COMET, AND ROUND THE EDGE. (The owner: "comets fly in a direction that does not put their tail behind their
    // momentum, and they look silly .. they need to rotate so the tail is trailing behind their motion .. I'd prefer if only 1
    // comet can appear at a time and at the edges of the map, not cut through the center". There were two, crossing over the
    // middle, their tails pointing away from the sun whatever way they flew. Now there is one: it crosses along one edge of
    // the circuit, well outside it, nose first with its tails streaming behind; the next pass is along the opposite edge,
    // the other way.)
    {
      if (spent(SL[23])) yield;
      const span = 15000,
        sp = 270,
        dir = new Vector3(0.82, -0.12, 0.56).normalize(),
        perp = new Vector3(-dir.z, 0, dir.x).normalize(),
        E = Math.max(b.maxX - b.minX, b.maxZ - b.minZ) / 2 + 1500,
        tail = cometTail(this._cometTime || (this._cometTime = { value: 0 })),
        at = new Vector3(),
        way = new Vector3();
      tail.material.uniforms.uLag.value.set(0.8, 0.6, 0);
      const g = this._mover('comet', (o, t) => {
        const pass = Math.floor((t * sp) / span),
          d = ((t * sp) % span) - span / 2,
          sgn = pass % 2 ? -1 : 1;
        way.copy(dir).multiplyScalar(sgn);
        o.position.set(cx + perp.x * E * sgn + way.x * d, b.maxY + 700 + way.y * d, cz + perp.z * E * sgn + way.z * d);
        o.lookAt(at.copy(o.position).add(way)); // (+Z the way it flies: its tails, along -Z, trail)
      });
      g.add(tail);
      g.scale.setScalar(2.5);
    }
    if (this._cometTime) this.timeUniforms.push(this._cometTime);
  }

  // put every flying ship's jets and blinking lamps where she is now (her group's matrix in the scenery's group, as the two
  // fleet draws are children of that group too: the same frame they rode in when each ship carried her own)
  _fleetPlace() {
    const F = this._fleet;
    F.ships.forEach((g, k) => {
      g.updateMatrix();
      plasmaPlace(F.jet, k * 2, 2, g.matrix);
      lightsPlace(F.lamp, k * 5, 5, g.matrix);
    });
  }

  // A PARKED FREIGHTER. (r14: tried as her own meshes with a far shape on her gear: four ships as eight meshes put 26-40 draws
  //  on the start line. r15: one batch, whose far version (def 'shuttle', `far`) the engine swaps in copy by copy.)
  _parkShip(x, y, z, yaw, k) {
    this.sc.add('shuttle', x, y, z, yaw, k);
  }

  // A MOVER OF A BATCHED KIND (see BATCHED): its group, moved by its own function as before, holds only a hidden mesh that
  // names it (tools find a mover by its first child's name); what is drawn is the kind's batch, filled in `_batchPlace`.
  _mover(prop, fn, mat = this.propMat) {
    if (!(prop in BATCHED) || mat !== this.propMat || !this.props[prop]) return super._mover(prop, fn, mat);
    const grp = new Group(),
      m = new Mesh(this.props[prop].solid, mat);
    m.name = prop;
    m.visible = false;
    grp.add(m);
    grp.userData.batched = prop;
    this.group.add(grp);
    this.movers.push({ grp, fn });
    const B = this._batches || (this._batches = {});
    (B[prop] || (B[prop] = { prop, ships: [] })).ships.push(grp);
    return grp;
  }

  // the batches, made at the first frame (when every mover of every kind is known): near solid, near glow, far solid
  _batchMake() {
    for (const k in this._batches) {
      const b = this._batches[k],
        P = this.props[k],
        n = b.ships.length,
        mk = (geo, mat) => {
          if (!geo || !geo.attributes.position.count) return null;
          const im = new InstancedMesh(geoView(geo), mat, n);
          im.instanceMatrix.setUsage(DynamicDrawUsage);
          im.count = 0;
          im.frustumCulled = false; // (each copy is culled here, by itself)
          im.castShadow = false;
          im.matrixAutoUpdate = false;
          im.name = k;
          decalMesh(im);
          this.group.add(im);
          return im;
        };
      // (f3: the astronauts round the crane are every kind too: the shape that holds them all, each copy its own, `_suits`)
      const suit = this._suitGeo && this._suitGeo[k],
        S = suit || P;
      if (!S.solid.boundingSphere) S.solid.computeBoundingSphere();
      const bs = S.solid.boundingSphere;
      b.c = bs.center.clone();
      b.r = bs.radius;
      b.near = mk(S.solid, suit ? this._suitMat(false) : this.propMat);
      b.glow = mk(S.glow, suit ? this._suitMat(true) : this.glowMat);
      let d = BATCHED[k];
      if (d === 'auto') {
        // (the engine's own rule for a placed copy (Scatter `lodAt`), by its size at the scale it flies at)
        const size = 2 * b.r * b.ships[0].scale.x;
        d = size > 30 ? Math.min(900, Math.max(350, size * 9)) : Math.min(350, Math.max(120, size * 6));
      }
      b.far = d && P.lod ? mk(S.lod, suit ? this._suitMat(false) : this.propMat) : null;
      b.d2 = b.far ? d * d : Infinity;
      if (suit) {
        b.kinds = b.ships.map((_, i) => 1 + this._suitPick(i + 7));
        for (const m of [b.near, b.glow, b.far])
          if (m) m.instanceColor = new InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3).setUsage(DynamicDrawUsage);
      }
    }
  }

  _batchPlace(camera) {
    if (!this._batchMade) {
      this._batchMade = true;
      this._batchMake();
    }
    camera.updateMatrixWorld();
    FR.setFromProjectionMatrix(FM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const cp = camera.position,
      W = this.group.matrixWorld;
    for (const k in this._batches) {
      const b = this._batches[k];
      let nn = 0,
        nf = 0;
      const K = b.kinds,
        kind = (m, i, j) => {
          const a = m.instanceColor.array;
          a[i * 3] = a[i * 3 + 1] = 1;
          a[i * 3 + 2] = K[j];
        };
      for (let j = 0; j < b.ships.length; j++) {
        const g = b.ships[j];
        if (!g.visible) continue;
        g.updateMatrix();
        FS.center.copy(b.c).applyMatrix4(g.matrix).applyMatrix4(W);
        FS.radius = b.r * Math.max(g.scale.x, g.scale.y, g.scale.z) * 1.05;
        if (!FR.intersectsSphere(FS)) continue;
        const far = b.far && cp.distanceToSquared(FS.center) > b.d2;
        if (far) {
          if (K) kind(b.far, nf, j);
          b.far.setMatrixAt(nf++, g.matrix);
        } else {
          if (K) kind(b.near, nn, j);
          b.near.setMatrixAt(nn++, g.matrix);
        }
        if (b.glow) {
          b.glow.setMatrixAt(nn + nf - 1, g.matrix);
          if (K) kind(b.glow, nn + nf - 1, j);
        }
      }
      if (K) for (const m of [b.near, b.far, b.glow]) if (m && m.count !== undefined) m.instanceColor.needsUpdate = true;
      b.near.count = nn;
      b.near.instanceMatrix.needsUpdate = nn > 0;
      if (b.far) {
        b.far.count = nf;
        b.far.instanceMatrix.needsUpdate = nf > 0;
      }
      if (b.glow) {
        b.glow.count = nn + nf;
        b.glow.instanceMatrix.needsUpdate = nn + nf > 0;
      }
      b.near.visible = nn > 0;
      if (b.far) b.far.visible = nf > 0;
      if (b.glow) b.glow.visible = nn + nf > 0;
    }
  }

  // A MOVER IN ITS FAR SHAPE when the camera is further off than `d` (a mover is otherwise drawn in its near shape from
  // anywhere: only placed batches get the engine's far versions). Its glow is left as it is. (A batched kind has its own.)
  _lodMover(g, prop, d) {
    if (g.userData.batched) return;
    const P = this.props[prop],
      far = P && P.lod;
    if (far && g.children[0]) (this._lods || (this._lods = [])).push({ g, m: g.children[0], near: P.solid, far, on: false, d2: d * d });
  }

  tick(dt, time, camera) {
    if (this._fires) this._fires.update(camera, time);
    if (this._fleet) this._fleetPlace();
    if (this._batches) this._batchPlace(camera);
    if (this._lods)
      for (const c of this._lods) {
        const far = camera.position.distanceToSquared(c.g.position) > c.d2;
        if (far !== c.on) {
          c.on = far;
          c.m.geometry = far ? c.far : c.near;
        }
      }
    // (the freighters: beyond 450 m each is her far version, 696 triangles for 12,690 (measured 15 December), and neither her
    //  glow, her markings nor the ribbon from her transom is drawn: near, a ship is those four draws; far, the whole fleet's
    //  far shapes are one draw, below. Her jets and blinking lamps are the fleet's two draws either way: `_fleetPlace`.)
    if (this._ferries) {
      // (r15: the far ones are ONE batch of her far shape for the fleet, each copy put in it where she is, none behind the
      //  camera: it was a mesh a ship)
      let F = this._ferryFar;
      if (!F) {
        F = this._ferryFar = new InstancedMesh(geoView(this.props.shuttlefar.solid), this.propMat, this._ferries.length);
        F.instanceMatrix.setUsage(DynamicDrawUsage);
        F.frustumCulled = false;
        F.castShadow = false;
        F.matrixAutoUpdate = false;
        F.name = 'shuttlefar';
        this.group.add(F);
        const g0 = this.props.shuttlefar.solid;
        if (!g0.boundingSphere) g0.computeBoundingSphere();
        F.userData.c = g0.boundingSphere.center.clone();
        F.userData.r = g0.boundingSphere.radius;
      }
      if (!this._batches) {
        camera.updateMatrixWorld();
        FR.setFromProjectionMatrix(FM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      }
      let n = 0;
      for (const f of this._ferries) {
        const far = camera.position.distanceToSquared(f.g.position) > 450 * 450; // (450 m, not 700: her courses of plate stand 4 cm proud, which the depth buffer cannot hold apart much beyond that)
        if (far !== f.far) {
          f.far = far;
          for (const m of f.near) m.visible = !far;
          f.ribbon.visible = !far;
        }
        if (far) {
          f.g.updateMatrix();
          FS.center.copy(F.userData.c).applyMatrix4(f.g.matrix).applyMatrix4(this.group.matrixWorld);
          FS.radius = F.userData.r * f.g.scale.x * 1.05;
          if (FR.intersectsSphere(FS)) F.setMatrixAt(n++, f.g.matrix);
        }
      }
      F.count = n;
      F.visible = n > 0;
      if (n) F.instanceMatrix.needsUpdate = true;
    }
    if (!this.sparks) return;
    this._weldT = (this._weldT || 0) - dt;
    if (this._weldT <= 0 && this.welds.length) {
      this._weldT = 0.05 + Math.random() * 0.12;
      for (let k = 0; k < 6; k++) {
        const w = this.welds[(Math.random() * this.welds.length) | 0];
        if (camera.position.distanceToSquared(w) < 700 * 700) {
          this.sparks.burst(10, w.x, w.y, w.z, 0, 0, 0, 14, 1.6, 2.6, 3.8, 0.7, 7, 0, 1.5);
          break;
        }
      }
    }
    this.sparks.update(dt);
  }
}

/**
 * THE LIGHT OF A PIPE'S HOOPS ON ITS ROAD (16 December, the owner's brief for the night circuits: "lighting should feel like it has
 * sources"; "a general ambient brightness is lazy and terrible game design"). A pipe's road was lit by a fill of one level the
 * whole way through (`look.pipeFill`, 0.09: a pale grey tube from lip to lip); that fill is taken down to a trace, and the light
 * now comes from the hoops: under each, all the way round the pipe, a pool of ITS colour (the track's hoops alternate the
 * world's `launch` and `magnet` glow, render/TrackMesh.js `_buildGates`), falling off along the pipe within a few metres, and
 * dark road between one hoop and the next. Baked: a skin over the road's inside, added to what is under it, one draw for the
 * pipe; nothing real-time. `name`: the pipe's feature; `k`: the pool's brightness at the hoop (linear, added); `fall`: metres
 * to half; `reach`: metres where it is gone. The hoops are found by the same rule the track uses to place them, so each pool is
 * under its own hoop and the colour is the hoop's.
 */
export function pipeHoopLight(sc, name, { k = 0.16, fall = 2.4, reach = 6.5, NA = 24 } = {}) {
  const t = sc.track,
    n = t.count,
    f = sc.feature(name);
  if (!f) return null;
  const look = (sc.ctx.theme && sc.ctx.theme.look) || {},
    glow = look.glow || {},
    hue = (c) => {
      const m = Math.max(c[0], c[1], c[2], 1e-3);
      return [c[0] / m, c[1] / m, c[2] / m];
    },
    LAUNCH = hue(glow.launch || [3.4, 0.5, 1.6]),
    MAGNET = hue(glow.magnet || [0.25, 2.0, 2.6]);
  // (the track's own rule, word for word: render/TrackMesh.js `_buildGates`, the list and its runs; a hoop's colour is by its
  //  place in its run, odd magnet, even launch)
  const list = [];
  let last = -100;
  for (let i = 0; i < n; i++) {
    const fl = t.flags[i];
    if (!(fl & FLAG.SURFACE)) continue;
    const ang = t.halfWidth[i] * t.kc[i],
      pipe = ang > 2.4,
      half = ang > 1.2 && !pipe,
      want = fl & FLAG.GATES || fl & FLAG.LAUNCH || pipe,
      spacing = pipe ? 7 : fl & FLAG.LAUNCH ? 9 : 10;
    if (want && !half && i - last >= spacing) {
      list.push(i);
      last = i;
    }
  }
  const isHoop = (i) => t.halfWidth[i] * t.kc[i] > 2.4,
    hoops = [];
  let run = [];
  const flush = () => {
    if (run.length && isHoop(run[0])) run.forEach((i, q) => hoops.push([i, q % 2 ? MAGNET : LAUNCH]));
    run = [];
  };
  for (const i of list) {
    if (run.length && (i - run[run.length - 1] > 30 || isHoop(i) !== isHoop(run[0]) || run.length >= 40)) flush();
    run.push(i);
  }
  flush();
  const ds = t.ds || 2,
    u0 = Math.round(f.u0),
    u1 = Math.round(f.u1),
    near = hoops.filter(([i]) => i >= u0 - 8 && i <= u1 + 8);
  if (!near.length) return null;
  const p = new Vector3(),
    rows = [];
  for (let i = u0; i <= u1; i++) {
    if (!(t.flags[i] & FLAG.SURFACE)) {
      rows.push(null);
      continue;
    }
    let r = 0,
      g = 0,
      b = 0;
    for (const [h, c] of near) {
      const d = Math.abs(i - h) * ds;
      if (d >= reach) continue;
      const I = (k / (1 + (d / fall) ** 2)) * (1 - smoothstep((d - reach * 0.55) / (reach * 0.45)));
      r += c[0] * I;
      g += c[1] * I;
      b += c[2] * I;
    }
    const kc = t.kc[i],
      w = t.halfWidth[i],
      span = kc > 1e-4 ? Math.min(w, Math.PI / kc) : w,
      row = [];
    for (let q = 0; q <= NA; q++) {
      sectionPoint(t, i, -span + (2 * span * q) / NA, 0.05, p, null);
      row.push([p.x, p.y, p.z, r, g, b]);
    }
    rows.push(row);
  }
  const pos = [],
    col = [];
  for (let j = 0; j + 1 < rows.length; j++) {
    const A = rows[j],
      B = rows[j + 1];
    if (!A || !B || A[0][3] + A[0][4] + A[0][5] + B[0][3] + B[0][4] + B[0][5] < 0.003) continue; // (the dark between two hoops: nothing drawn)
    for (let q = 0; q < NA; q++)
      for (const V of [A[q], A[q + 1], B[q + 1], A[q], B[q + 1], B[q]]) {
        pos.push(V[0], V[1], V[2]);
        col.push(V[3], V[4], V[5]);
      }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  geo.computeBoundingSphere();
  const m = new Mesh(
    geo,
    new MeshBasicMaterial({
      vertexColors: true,
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
      toneMapped: false,
    }),
  );
  m.name = 'hoopLight';
  m.matrixAutoUpdate = false;
  m.renderOrder = 3;
  m.castShadow = m.receiveShadow = false;
  sc.group.add(m);
  sc.stats.hoopLight = (sc.stats.hoopLight || 0) + pos.length / 9;
  return m;
}

/**
 * This world, as the game knows it: its sky, what lies under the circuit, how the road is painted, who builds the scenery and the
 * districts a lap passes through. A file in this folder that exports WORLD is a world (its id is the file's name in lower case);
 * tools/registry.mjs finds it, nothing lists it.
 */
// High orbit — no air, no ground. Gunmetal, white panels, violet and teal light, gold foil.
export const WORLD = {
  sky: 'orbit',
  ground: 'none',
  floor: null, // floor: far below the lowest road (computed)
  look: {
    // (THE NIGHT RULE, 16 December, the owner: "a general ambient brightness is lazy and terrible game design"; "lighting should
    //  feel like it has sources". The road's fill across went from 0.028 to a trace and its light at the kerbs, the rail lights'
    //  throw, up from 0.06; the Zero-G Tube's fill from 0.09 to a trace, its light now the hoops' (`pipeHoopLight`). Defaults and
    //  what they do: render/TrackMesh.js `roadSpill`.)
    roadSpill: [0.08, 0.006],
    pipeFill: 0.012,
    fill: 0.06, // (the scene's general fill, 0.25 by default: Graphics)
    asphalt: '#4c4b60',
    wear: '22,20,40',
    kerb: ['#e8e6ff', '#7a3cff'],
    edge: '#f0eeff',
    dash: '#c9c4ff',
    centre: '#2ff0d0',
    shell: 0xe2e6f4,
    shellRough: 0.28,
    shellMetal: 0.55,
    cream: [0.84, 0.86, 0.94],
    dark: [0.09, 0.09, 0.17],
    accent: [0.55, 0.24, 1.0],
    belly: [0.24, 0.24, 0.36],
    glass: 0xc9b8ff,
    gate: 0x20203a,
    ice: 0xffffff,
    glow: { base: [1.5, 0.7, 3.5], magnet: [0.2, 3.0, 2.2], launch: [3.5, 2.3, 0.3], pad: [0.2, 3.0, 2.2], white: [2.2, 2.2, 2.9] },
  },
  Scenery: StarfallScenery,
  districts: [
    { id: 'bay', name: 'Docking Bay Seven', blurb: 'Mind the gap. The gap is forty thousand kilometres.', anchor: null, lead: 0 },
    { id: 'ring', name: 'The Ring', blurb: 'Once round the inside. Down is wherever the road is.', anchor: 'Docking Ring', lead: 60 },
    { id: 'hydro', name: 'Hydroponics', blurb: 'A glass tube through the gardens. Any side up.', anchor: 'Zero-G Tube', lead: 120 },
    { id: 'sunfields', name: 'The Sunfields', blurb: 'Three hops across the solar arrays. Do not scratch them.', anchor: 'Solar Skip I', lead: 420 },
    { id: 'lattice', name: 'Gravity Lattice', blurb: 'Still under construction. So is the concept of up.', anchor: 'Gravity Flip', lead: 120 },
    { id: 'spindle', name: 'The Spindle', blurb: 'Loop, roll, loop. The engineers call it the Pretzel.', anchor: 'Pretzel I', lead: 80 },
    { id: 'reentry', name: 'Re-entry', blurb: 'Straight at the planet, then round the moonlet and away.', anchor: 'Re-entry', lead: 60 },
    { id: 'yards', name: 'The Shipyards', blurb: 'Up through the hulls of ships that are not finished yet.', anchor: 'Ascension Twist', lead: 220 },
  ],
  labels: [
    'Charting the orbit',
    'Pressurising the bay',
    'Spinning up the Ring',
    'Watering Hydroponics',
    'Unfolding the Sunfields',
    'Welding the Lattice',
    'Aligning the Spindle',
    'Nudging the moonlet',
    'Laying keels',
    'Herding asteroids',
    'Filling the galleries',
    'Clearing traffic',
  ],
  ui: ['#b07aff', '#2ff0d0'],
  music: { root: 2, tempo: 1.0 },
};
