// The magma crabs of Glowstone Deep, as creatures and not as sliding props.
//
// Each is a rig posed on the CPU every frame it is near enough to see. A crab, jointed as a crab is: a broad carapace with a
// toothed front edge, eyes on stalks, mouthparts; eight walking legs of three segments each (the long flattened merus from
// the body to the knee, the carpus and propodus from the knee to the ankle, the pointed dactyl to the ground), solved every
// frame so the tip of each is planted on the road; two chelipeds of four (merus, carpus, the swollen palm with its fixed
// finger, and the movable finger on a hinge).
//
// HOW IT MOVES, from footage (issues/reports/a6-cinder.md: a ghost crab and a shore crab walking, stepped frame by frame) and
// the literature (Blickhan & Full 1987; Barnes 1975):
//   - It walks SIDEWAYS in an ALTERNATING TETRAPOD: legs L1 R2 L3 R4 step together, then R1 L2 R3 L4, a little wave from
//     front to back inside each group. A foot is on the ground about 58 % of a stride. The leading side's legs reach out and
//     pull, the trailing side's push and straighten: that falls out of the feet staying planted while the body moves.
//   - The feet are driven by how far the crab has actually gone across the road, so a planted foot never slides, the gait
//     runs backwards when it goes back, and it stands when it stops. A stride is long (2.3 x its half-width): a beast the size
//     of a truck takes about one and a half strides a second at full pace, not the scurry of a small crab.
//   - A leg in the air is lifted knee-high above the shell and set down nearly vertically, the dactyl curled in as it swings.
//   - The body is carried low and level between the legs, bobbing a little at each change of group.
//   - Walking, the claws are carried folded across the front of the face. Standing, it picks at the road with one claw and
//     brings it to its mouth, then the other; a leg now and then is lifted and set down again; it breathes.
//   - With a car coming it turns to face it, rises high on its legs, and throws its claws up and out wide, open (the threat
//     display, the "meral spread"); they snap.
//
// All the crabs in a lap share five instanced meshes (body, its glow, the limb segments, the palms, the dactyls and fingers):
// five draw calls however many there are, and nothing is posed for a crab more than 420 m from the camera.
//
// LIGHT (b3, 17 December; the owner, 16 December, of crabs that read near black in the cave: "isn't that cave full of crystals
// that should be glowing? I also tend to think this means we should add some glowing parts to the crabs too"):
//   - THE FIRE IN IT. Lava light shows where its plates meet: a seam all round under the lip of the carapace, the grooves across
//     and down its back, a ring at every joint of every leg and claw, the teeth of the claws, the tips of the dactyls and
//     fingers (dull red, brightest at the point), and the eyes, beads of ember. The body's in its `glow` mesh as before; the
//     limbs' in their own mesh, by `aHot` on each vertex (0 shell, 1 fire), as bright as the crab's heat (it flares when it
//     rears). No draw added: the crabs' four lit meshes have a material of their own (`crabMaterial`), the props' with this.
//   - THE LIGHT ON IT. A world may give `glowLights`: lamps that are things of its own that give light (Cinder: every crystal
//     of Glowstone Deep), each { x, y, z, r, g, b (its light at the middle), k (metres to half), reach (metres to none) }.
//     Each frame each crab near the camera is lit by all of them that reach it, as two lights with a way (the way most of
//     the light comes from, and the way most of the rest comes from) and an even glow, all changing smoothly as it walks
//     among them, so it is lit in the crystals' colours from their side (`crabLight`).
//     A world without them: nothing changes.
import {
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  TorusGeometry,
  Vector2,
  Vector3,
  Vector4,
  Color,
} from 'three';
import { Geo, rgb } from './Geo.js';

// (the fire in the limbs: its colour at full heat, added to whatever light falls on them; the body's glow is HOT and HOT2)
const LIMB_FIRE = [1.3, 0.24, 0.03];
// (SHEEN: what a crab gives back of the crystals' light, over what a shell of its colour would (1 is plain), before the
//  bright end is eased back (x / (1 + 0.4 x)): its shell is near black (SHELL), and at 1 a crab in the cave's fainter light
//  was still a black shape; 3.2 so eased gives about 2.7 in faint light and about 1.4 under a bright crystal. GLINT: the
//  crystals' glints on its armour. Judged on his card, 17 December.)
const SHEEN = 3.2,
  GLINT = 0.06;
/** Mark what `fn` adds to the builder `b` as fire: `amt` (0..1), or `amt(x, y, z)` for each vertex. Read by `hotOf`. */
function hot(b, amt, fn) {
  const v0 = b.p.length / 3;
  fn();
  (b._hot = b._hot || []).push([v0, b.p.length / 3, amt]);
}
/** Fire in cracks round a ring about the y axis: `n` of them, turned by `ph`; dark between. */
const crack = (n, ph) => (x, y, z) => {
  const v = 0.5 + 0.5 * Math.sin(Math.atan2(z, x) * n + ph) * Math.cos(Math.atan2(z, x) * 2 - ph);
  return 0.15 + 0.85 * Math.min(1, Math.max(0, (v - 0.3) / 0.4));
};
/** The builder's geometry with its `aHot` (how much of each vertex is fire). */
function hotOf(b) {
  const g = b.build(),
    P = g.attributes.position,
    a = new Float32Array(P.count);
  for (const [v0, v1, amt] of b._hot || [])
    for (let v = v0; v < v1 && v < P.count; v++) a[v] = typeof amt === 'function' ? amt(P.getX(v), P.getY(v), P.getZ(v)) : amt;
  g.setAttribute('aHot', new BufferAttribute(a, 1));
  return g;
}
const SHELL = 0x3a302e,
  EDGE = 0x6a3626,
  RIM = 0x8a4428,
  BELLY = 0x2a1c18,
  HOT = [3.6, 0.9, 0.12],
  HOT2 = [3.8, 2.4, 0.5];
const M = new Matrix4(),
  Q = new Quaternion(),
  Q2 = new Quaternion(),
  ZERO = new Matrix4().makeScale(0, 0, 0),
  C = new Color();
const A = new Vector3(),
  B = new Vector3(),
  D = new Vector3(),
  K = new Vector3(),
  X = new Vector3(),
  Y = new Vector3(),
  Z = new Vector3(),
  F = new Vector3(),
  SD = new Vector3(),
  PC = new Vector3(),
  H = new Vector3(),
  FT = new Vector3(),
  P = new Vector3(),
  E = new Vector3(),
  WR = new Vector3(),
  TP = new Vector3(),
  OUT = new Vector3(),
  HG = new Vector3(),
  W = new Vector3();
const AX = new Vector3(1, 0, 0),
  AZ = new Vector3(0, 0, 1);
const frac = (x) => x - Math.floor(x),
  clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
  smooth = (x) => x * x * (3 - 2 * x),
  mix = (a, b, t) => a + (b - a) * t;

// THE SHAPES. Unit: the carapace's half-width. Body faces +Z, up +Y; legs out along ±X.
// The carapace in plan: broad, wider than long, five teeth along each front-side edge, the front between the eyes notched.
function rim(th) {
  const a = Math.abs(th);
  let r = a < 1.75 ? 1 - 0.1 * Math.pow(Math.max(0, 0.5 - a) / 0.5, 2) : 1 - 0.34 * Math.pow((a - 1.75) / (Math.PI - 1.75), 1.25);
  if (a > 0.42 && a < 1.52) {
    const u = ((a - 0.42) / 1.1) * 5,
      f = frac(u);
    r += 0.075 * Math.pow(f < 0.22 ? f / 0.22 : (1 - f) / 0.78, 1.6) * (1 - (0.25 * Math.floor(u)) / 4);
  } else if (a <= 0.42) r += 0.028 * Math.abs(Math.sin(a * 15));
  return r;
}
const RX = 1,
  RZ = 0.74,
  HT = 0.34;
// the relief of the top: the gastric and cardiac swellings, the branchial ones either side, the groove between (cervical)
function relief(x, z) {
  const g = (cx, cz, sx, sz) => Math.exp(-((x - cx) ** 2) / (sx * sx) - (z - cz) ** 2 / (sz * sz));
  const groove = Math.exp(-((z - (0.04 - 0.32 * x * x)) ** 2) / 0.0025) * (Math.abs(x) < 0.72 ? 1 : 0);
  const grains = Math.sin(x * 37 + z * 11) * Math.sin(z * 41 - x * 7) * 0.006;
  return (
    0.045 * g(0, 0.26, 0.26, 0.2) + 0.03 * g(0, -0.22, 0.2, 0.16) + 0.04 * (g(0.5, -0.12, 0.26, 0.3) + g(-0.5, -0.12, 0.26, 0.3)) - 0.032 * groove + grains
  );
}
/** The height of the top of the shell at x, z (for laying the lit seams on it). */
function topY(x, z) {
  let best = 0;
  // (s from the plan radius at this angle)
  const th = Math.atan2(x / RX, z / RZ),
    R = rim(th),
    s = Math.min(1, Math.hypot(x / RX, z / RZ) / R);
  best = HT * Math.pow(Math.max(0, 1 - Math.pow(s, 2.2)), 0.55) + relief(x, z) * (1 - s * s);
  return best;
}
function carapace() {
  const NT = 56,
    KT = 12, // rings on the top, centre to rim
    KB = 6; // rings under it, rim to the middle of the belly
  const pos = [],
    col = [],
    idx = [];
  const cS = rgb(SHELL),
    cHi = rgb(0x52443e),
    cR = rgb(RIM),
    cE = rgb(EDGE),
    cB = rgb(BELLY);
  const rows = KT + KB + 1;
  for (let t = 0; t <= NT; t++) {
    const th = (t / NT) * Math.PI * 2 - Math.PI,
      R = rim(th),
      sx = Math.sin(th),
      cz = Math.cos(th);
    for (let k = 0; k < rows; k++) {
      let x, y, z, c;
      if (k <= KT) {
        const s = Math.sin((k / KT) * Math.PI * 0.5);
        x = sx * R * s * RX;
        z = cz * R * s * RZ + 0.03;
        const rel = relief(x, z);
        y = HT * Math.pow(Math.max(0, 1 - Math.pow(s, 2.2)), 0.55) + rel * (1 - s * s);
        // worn and paler where it swells, darker in the grooves, rusty toward the rim
        const hi = clamp(rel * 14, -0.6, 1);
        c = [0, 1, 2].map((i) => {
          let v = cS[i] + (hi > 0 ? (cHi[i] - cS[i]) * hi : cS[i] * hi * 0.5);
          return mix(v, cE[i], smooth(clamp((s - 0.72) / 0.28, 0, 1)) * 0.8);
        });
      } else {
        const q = (k - KT) / KB, // 0 at the rim, 1 at the middle of the belly
          s = 1 - q;
        x = sx * R * RX * (0.97 - 0.12 * q) * s;
        z = cz * R * RZ * (0.97 - 0.12 * q) * s + 0.03;
        y = -0.05 - 0.17 * Math.pow(Math.sin(q * Math.PI * 0.5), 0.6);
        c = [0, 1, 2].map((i) => mix(cR[i], cB[i], Math.min(1, q * 2.5)));
      }
      pos.push(x, y, z);
      col.push(c[0], c[1], c[2]);
    }
  }
  for (let t = 0; t < NT; t++)
    for (let k = 0; k < rows - 1; k++) {
      const a = t * rows + k,
        b = (t + 1) * rows + k;
      idx.push(a, a + 1, b, b, a + 1, b + 1); // (wound so the outside faces out)
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // the seam at the back and the two poles: one normal each
  const n = g.attributes.normal;
  for (let k = 0; k < rows; k++) {
    const a = k,
      b = NT * rows + k;
    const nx = n.getX(a) + n.getX(b),
      ny = n.getY(a) + n.getY(b),
      nz = n.getZ(a) + n.getZ(b),
      l = Math.hypot(nx, ny, nz) || 1;
    n.setXYZ(a, nx / l, ny / l, nz / l);
    n.setXYZ(b, nx / l, ny / l, nz / l);
  }
  for (let t = 0; t <= NT; t++) {
    n.setXYZ(t * rows, 0, 1, 0);
    n.setXYZ(t * rows + rows - 1, 0, -1, 0);
  }
  return g;
}
// a limb's segment, from the origin along +Y, one long: flattened (wide in x, thin in z), a knuckle at the root, a row of
// short spines down each edge, a collar at the far end where the next segment sits
function segment(spines) {
  // (tapering from a deep root to a slimmer end, rounded at both: a jointed limb, not a pipe)
  const b = new Geo();
  b.add(new CylinderGeometry(0.1, 0.16, 1, 8, 4), SHELL, 0, 0.5, 0, 0, 0, 0, 1, 1, 0.6, EDGE);
  b.ball(0.165, 0, 0.03, 0, EDGE, 1, 0.75, 0.62, 8);
  b.ball(0.105, 0, 0.98, 0, RIM, 1, 0.6, 0.62, 7);
  if (spines)
    for (let i = 0; i < 5; i++)
      for (const k of [-1, 1]) b.add(new ConeGeometry(0.022, 0.08, 4), RIM, k * (0.15 - i * 0.012), 0.18 + i * 0.16, 0, 0, 0, -k * 1.0);
  // the joint alight where the segment comes out of the knuckle: not a lit band but fire showing through the gap, in cracks
  // that come and go round it
  hot(b, crack(3, 1.3), () => b.add(new TorusGeometry(0.146, 0.016, 5, 16), 0x1a0806, 0, 0.13, 0, Math.PI / 2, 0, 0, 1, 0.62, 1));
  return hotOf(b);
}
// the palm of a claw: swollen, from the origin along +Y, the fixed finger (toothed on its inner edge) running on from it
// below (-x); the movable finger is hinged at y 0.58, x +0.1
function palm() {
  const b = new Geo();
  // (a crab's palm is long and flattened side to side, smooth, deepest near the wrist; the fixed finger runs on from its lower
  //  edge, the movable one closes onto it from above)
  b.ball(0.5, 0, 0.36, 0, SHELL, 0.46, 0.74, 0.3, 14, EDGE);
  b.ball(0.15, 0, 0.03, 0, EDGE, 1, 0.8, 0.8, 8);
  b.add(new CylinderGeometry(0.06, 0.12, 0.46, 8), EDGE, -0.12, 0.86, 0, 0, 0, 0.1, 1, 1, 0.65);
  // (the teeth of the fixed finger hot, and its point; a ring of fire at the wrist)
  hot(b, 0.75, () => {
    for (let i = 0; i < 4; i++) b.add(new ConeGeometry(0.028, 0.07, 4), 0x3a1a10, -0.07 + i * 0.012, 0.7 + i * 0.08, 0, 0, 0, -1.4);
  });
  hot(
    b,
    (x, y) => 0.9 * Math.min(1, Math.max(0, (y - 1.08) / 0.16)),
    () => b.add(new ConeGeometry(0.06, 0.16, 6), 0x120c0c, -0.155, 1.16, 0, 0, 0, 0.1, 1, 1, 0.65),
  );
  hot(b, crack(2, 0.4), () => b.add(new TorusGeometry(0.15, 0.016, 5, 16), 0x1a0806, 0, 0.09, 0, Math.PI / 2, 0, 0, 1, 0.62, 1));
  return hotOf(b);
}
// a dactyl (and the claw's movable finger): a curved tapering spike, from the origin along +Y, a dark horn tip
function spike() {
  const b = new Geo();
  b.add(new CylinderGeometry(0.05, 0.09, 0.55, 7), SHELL, 0, 0.27, 0, 0, 0, 0, 1, 1, 0.7, EDGE);
  // (the horn of the tip dull red with heat, brightest at the point: a foot glows where it is set down)
  hot(
    b,
    (x, y) => 0.6 * Math.pow(Math.min(1, Math.max(0, (y - 0.7) / 0.31)), 1.6),
    () => b.add(new ConeGeometry(0.05, 0.47, 7), 0x2a1a16, 0.015, 0.78, 0, 0, 0, -0.06, 1, 1, 0.7),
  );
  b.ball(0.1, 0, 0.02, 0, EDGE, 1, 0.7, 0.8, 6);
  for (let i = 0; i < 3; i++) b.add(new ConeGeometry(0.018, 0.07, 3), 0xc8b8a0, 0.06, 0.2 + i * 0.13, 0, 0, 0, -1.2);
  hot(b, crack(2, 2.1), () => b.add(new TorusGeometry(0.09, 0.013, 5, 14), 0x1a0806, 0, 0.07, 0, Math.PI / 2, 0, 0, 1, 0.7, 1));
  return hotOf(b);
}

// a band of fire all round the carapace under its lip (both faces: the glow is drawn from the front only)
function rimSeam() {
  const NT = 96,
    pos = [],
    idx = [];
  for (let t = 0; t <= NT; t++) {
    const th = (t / NT) * Math.PI * 2 - Math.PI,
      R = rim(th) * 0.992;
    for (const y of [-0.012, -0.05]) pos.push(Math.sin(th) * R * RX, y, Math.cos(th) * R * RZ + 0.03);
  }
  for (let t = 0; t < NT; t++) {
    const a = t * 2,
      b = a + 2;
    idx.push(a, a + 1, b, b, a + 1, b + 1, a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function parts() {
  const s = new Geo(),
    g = new Geo();
  s.surf('rock');
  s.add(carapace(), 0xffffff);
  s.surf(null);
  // eye stalks set in their sockets in the front edge, the eyes dark beads on them; the mouthparts under the front
  for (const k of [-1, 1]) {
    s.add(new CylinderGeometry(0.045, 0.06, 0.3, 6), EDGE, k * 0.2, 0.22, 0.74, 0.55, 0, -k * 0.25);
    // (b3: the eyes are beads of ember, the fire inside showing through; they were dark beads with a glint)
    g.ball(0.075, k * 0.24, 0.34, 0.86, [1.5, 0.32, 0.04], 1, 1, 1.1, 8);
    s.ball(0.07, k * 0.16, 0.16, 0.72, EDGE, 1.2, 0.8, 1, 6);
    // the third maxillipeds: two plates closing the mouth, under the front
    s.add(new CylinderGeometry(0.07, 0.09, 0.3, 5), EDGE, k * 0.08, -0.08, 0.62, 1.2, 0, 0, 1, 1, 0.5);
  }
  // seven sockets on each flank where the legs go in (the limbs' knuckles sit in them)
  for (const k of [-1, 1]) for (let j = 0; j < 4; j++) s.ball(0.13, k * (0.84 - Math.abs(j - 1.5) * 0.05), -0.1, -0.42 + j * 0.27, BELLY, 1, 0.8, 1.1, 6);
  // what is inside it showing: the groove across the shell alight, the seams down the flanks, a row of vents each side, and
  // the furnace of its belly
  for (let i = 0; i < 9; i++) {
    const x0 = -0.66 + i * 0.165,
      x1 = x0 + 0.165,
      z0 = 0.04 - 0.32 * x0 * x0,
      z1 = 0.04 - 0.32 * x1 * x1,
      xm = (x0 + x1) / 2,
      zm = (z0 + z1) / 2;
    g.add(new CylinderGeometry(0.014, 0.014, 0.17, 4), i % 2 ? HOT : HOT2, xm, topY(xm, zm) - 0.012, zm, 0, -Math.atan2(z1 - z0, x1 - x0), Math.PI / 2);
  }
  for (const k of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const z = -0.38 + i * 0.22,
        x = k * (0.62 - Math.abs(i - 1.5) * 0.04);
      g.ball(0.03, x, topY(x, z) - 0.008, z, HOT2, 1.6, 0.4, 0.8, 5);
    }
  g.add(new CylinderGeometry(0.42, 0.42, 0.02, 14), HOT, 0, -0.215, 0.02, 0, 0, 0, 1, 1, 0.72);
  // (b3) THE SEAMS BETWEEN ITS PLATES: lava light all round where the carapace meets the plates under it, just under the lip
  // (seen from the side and below; the lip hides it from above), and the grooves that part the heart's plate from the gills'
  // either side, down its back from the groove across
  g.add(rimSeam(), [2.6, 0.55, 0.07]);
  for (const k of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const t0 = i / 5,
        t1 = (i + 1) / 5,
        at = (t) => [k * (0.25 - 0.07 * t), 0.04 - 0.32 * 0.0625 - 0.56 * t],
        [x0, z0] = at(t0),
        [x1, z1] = at(t1),
        xm = (x0 + x1) / 2,
        zm = (z0 + z1) / 2,
        len = Math.hypot(x1 - x0, z1 - z0);
      g.add(new CylinderGeometry(0.011, 0.011, len, 4), i % 2 ? HOT2 : HOT, xm, topY(xm, zm) - 0.01, zm, 0, -Math.atan2(z1 - z0, x1 - x0), Math.PI / 2);
    }
  const body = s.build();
  body.setAttribute('aHot', new BufferAttribute(new Float32Array(body.attributes.position.count), 1));
  return { body, glow: g.build(), seg: segment(true), palm: palm(), spike: spike() };
}

/** A bone from a to b, `thick` times its modelled girth, `ref` roughly across it. */
function boneM(mesh, i, a, b, thick, ref) {
  Y.copy(b).sub(a);
  const len = Y.length() || 1e-3;
  X.crossVectors(Y, ref);
  if (X.lengthSq() < 1e-8) X.set(1, 0, 0);
  X.normalize();
  Z.crossVectors(X, Y).normalize();
  M.makeBasis(X.multiplyScalar(thick), Y, Z.multiplyScalar(thick)).setPosition(a);
  mesh.setMatrixAt(i, M);
}
// two bones of lengths l1, l2 from h to p, the joint between them bent toward `pole`: the joint into k
function ik(h, p, l1, l2, pole, k) {
  D.copy(p).sub(h);
  const dl = Math.max(1e-3, Math.min(D.length(), (l1 + l2) * 0.985)),
    xx = (l1 * l1 - l2 * l2 + dl * dl) / (2 * dl),
    yy = Math.sqrt(Math.max(0, l1 * l1 - xx * xx));
  D.normalize();
  k.copy(pole).addScaledVector(D, -pole.dot(D)).normalize().multiplyScalar(yy).addScaledVector(D, xx).add(h);
}
// a point given in the crab's own frame (units of r) into the world
const own = (v, x, y, z, r) => v.set(x, y, z).multiplyScalar(r).applyQuaternion(Q).add(PC);

// per crab, per draw: the segments (8 merus, 8 carpus-propodus, 2 claw merus, 2 claw carpus), the dactyls and fingers (8 + 2),
// the palms (2)
const NSEG = 20,
  NSPK = 10,
  NPALM = 2;
// the legs, rear (j 0) to front (j 3): where each goes into the body and where its foot stands, in units of r
const HIPZ = [-0.42, -0.15, 0.12, 0.39],
  FOOTZ = [-1.0, -0.38, 0.22, 0.75],
  FOOTX = [1.5, 1.7, 1.72, 1.58];
const STRIDE = 2.3, // a whole stride, in units of r
  DUTY = 0.58;

/**
 * The crabs' lit material: the props' (same look, same grain of surface, same shadows), and on top of it the light of the
 * world's `glowLights` on each crab (`uCrabL`: five per crab, [the first light's way (world), the crab's heat], [its colour],
 * [the second's way], [its colour], [the rest, as an even glow]) and the fire in its limbs (`aHot`, by its heat).
 */
function crabMaterial(S, n) {
  const mat = S.gfx.register(new MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.04, alphaToCoverage: true, ...S.propLook })),
    U = {
      uCrabL: { value: Array.from({ length: n * 5 }, () => new Vector4()) },
      uLimbFire: { value: new Vector3(...LIMB_FIRE) },
      uCrabGain: { value: new Vector2(SHEEN, GLINT) },
    };
  const extra = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aHot;\nattribute float iCrab;\nvarying float vHot;\nvarying float vCrab;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vHot = aHot;\n  vCrab = iCrab;');
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform vec4 uCrabL[${n * 5}];\nuniform vec3 uLimbFire;\nuniform vec2 uCrabGain;\nvarying float vHot;\nvarying float vCrab;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        {
          int ci = int(vCrab + 0.5) * 5;
          vec4 la = uCrabL[ci], ca = uCrabL[ci + 1], lb = uCrabL[ci + 2], cb = uCrabL[ci + 3], am = uCrabL[ci + 4];
          // (the ways to the lights, into the view's frame; a light reaches a little round the shoulder of what it lights)
          vec3 da = (viewMatrix * vec4(la.xyz, 0.0)).xyz, db = (viewMatrix * vec4(lb.xyz, 0.0)).xyz;
          vec3 lit = ca.rgb * (0.12 + 0.88 * max(dot(normal, da), 0.0)) + cb.rgb * (0.12 + 0.88 * max(dot(normal, db), 0.0)) + am.rgb;
          // (and the glint of each on the armour, as on wet dark stone: what shows the shape of a dark shell in a dark place)
          vec3 vv = vViewPosition / max(length(vViewPosition), 1e-4), ha = da + vv, hb = db + vv;
          ha /= max(length(ha), 1e-4);
          hb /= max(length(hb), 1e-4);
          vec3 glint = ca.rgb * pow(max(dot(normal, ha), 0.0), 20.0) + cb.rgb * pow(max(dot(normal, hb), 0.0), 20.0);
          // (dim light lifted more than bright: a dark shell among faint crystals still shows its shape, one by a bright crystal
          //  is not burnt to a candy colour)
          lit *= uCrabGain.x;
          lit /= 1.0 + 0.4 * lit;
          totalEmissiveRadiance += diffuseColor.rgb * lit + glint * uCrabGain.y + uLimbFire * vHot * la.w;
        }`,
      );
  };
  if (S._grain) {
    S._grain(mat, null, extra);
    const key = mat.customProgramCacheKey;
    mat.customProgramCacheKey = () => key() + ':crab' + n; // (its own program: nothing else has this shader)
  } else mat.onBeforeCompile = extra;
  return { mat, U };
}

export function crabsSetup(S) {
  const list = S._crabs;
  if (!list || !list.length) return;
  const P0 = parts(),
    n = list.length,
    hot = new MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    CM = crabMaterial(S, n);
  const mk = (geo, mat, count) => {
    if (mat === CM.mat) {
      // (which crab each copy belongs to: its light and its heat are that crab's)
      const per = count / n,
        a = new Float32Array(count);
      for (let i = 0; i < count; i++) a[i] = Math.floor(i / per);
      geo.setAttribute('iCrab', new InstancedBufferAttribute(a, 1));
    }
    const m = new InstancedMesh(geo, mat, count);
    m.frustumCulled = false;
    m.castShadow = false;
    m.instanceMatrix.setUsage(DynamicDrawUsage);
    for (let i = 0; i < count; i++) m.setMatrixAt(i, ZERO);
    S.group.add(m);
    return m;
  };
  const rig = {
    body: mk(P0.body, CM.mat, n),
    glow: mk(P0.glow, hot, n),
    seg: mk(P0.seg, CM.mat, n * NSEG),
    spike: mk(P0.spike, CM.mat, n * NSPK),
    palm: mk(P0.palm, CM.mat, n * NPALM),
    light: CM.U.uCrabL.value,
    U: CM.U,
    mat: CM.mat,
    crabs: [],
  };
  list.forEach((c, i) => {
    rig.glow.setColorAt(i, C.setRGB(1, 1, 1));
    rig.crabs.push({
      o: c.o,
      f: c.f,
      r: c.o.r * 0.62,
      yaw0: (((i * 0.618) % 1) - 0.5) * 1.5,
      yaw: 0,
      alert: 0,
      a: null,
      v: 0,
      shown: false,
      seed: i * 2.39,
      // standing: the claw picking at the road (which one, how far through), the leg being reset, and when
      feed: [0, 0],
      feedT: 1 + i * 1.3,
      feedS: i % 2,
      shift: -1,
      shiftP: 0,
      shiftT: 2 + i * 0.9,
      lamps: null, // (the world's lamps that can reach it, found the first time it is near)
      L: new Float32Array(15), // (its light as it is now: way 1, colour 1, way 2, colour 2, the rest)
    });
  });
  S._crabRig = rig;
}

// THE CRYSTALS' LIGHT ON ONE CRAB (see the header), from its middle (PC). Not "the two nearest lamps": a crab walking among
// them would have its light jump from one to the next. Two ways are found from ALL the lamps that reach it, each weighed
// by how much light it gives: the first is the way most of the light comes from; each lamp gives to it as much of its light
// as it faces that way; what is left is weighed again for the second way; what neither takes is an even glow. Every sum
// changes smoothly as the crab moves, and the result is eased too, so its light turns, it never blinks.
const LT = new Float32Array(15),
  LD = [];
function crabLight(S, rig, c, ci, heat, dt) {
  const U = rig.light,
    o = ci * 5;
  const lamps = S.glowLights;
  if (lamps && !c.lamps) {
    // (once: the lamps that could reach it anywhere it walks, 70 m either side of where it crosses)
    const p = c.f.p;
    c.lamps = lamps.filter((l) => Math.hypot(l.x - p.x, l.z - p.z) < l.reach + 70);
  }
  LT.fill(0);
  let n = 0,
    ax = 0,
    ay = 0,
    az = 0;
  for (const l of c.lamps || []) {
    const dx = l.x - PC.x,
      dy = l.y - PC.y,
      dz = l.z - PC.z,
      d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d > l.reach || d < 0.01) continue;
    const e = smooth(clamp((l.reach - d) / (0.4 * l.reach), 0, 1)) / (1 + (d / l.k) ** 2),
      w = e * (l.r + l.g + l.b);
    const q = LD[n] || (LD[n] = new Float32Array(7));
    q[0] = dx / d;
    q[1] = dy / d;
    q[2] = dz / d;
    q[3] = l.r * e;
    q[4] = l.g * e;
    q[5] = l.b * e;
    q[6] = w;
    ax += q[0] * w;
    ay += q[1] * w;
    az += q[2] * w;
    n++;
  }
  // the first way, and what each lamp gives to it; what is left, weighed for the second way
  let la = Math.hypot(ax, ay, az) || 1,
    bx = 0,
    by = 0,
    bz = 0;
  ax /= la;
  ay /= la;
  az /= la;
  for (let i = 0; i < n; i++) {
    const q = LD[i],
      pa = Math.max(0, q[0] * ax + q[1] * ay + q[2] * az) ** 2;
    LT[3] += q[3] * pa;
    LT[4] += q[4] * pa;
    LT[5] += q[5] * pa;
    const wr = q[6] * (1 - pa);
    bx += q[0] * wr;
    by += q[1] * wr;
    bz += q[2] * wr;
  }
  const lb = Math.hypot(bx, by, bz) || 1;
  bx /= lb;
  by /= lb;
  bz /= lb;
  for (let i = 0; i < n; i++) {
    const q = LD[i],
      pa = Math.max(0, q[0] * ax + q[1] * ay + q[2] * az) ** 2,
      pb = Math.max(0, q[0] * bx + q[1] * by + q[2] * bz) ** 2 * (1 - pa),
      rest = Math.max(0, 1 - pa - pb) * 0.4; // (a light from all round gives less than one from one side)
    LT[9] += q[3] * pb;
    LT[10] += q[4] * pb;
    LT[11] += q[5] * pb;
    LT[12] += q[3] * rest;
    LT[13] += q[4] * rest;
    LT[14] += q[5] * rest;
  }
  // (the ways are eased weighed by their light, so a way can only swing round where its light is faint)
  const ka = LT[3] + LT[4] + LT[5],
    kb = LT[9] + LT[10] + LT[11];
  LT[0] = ax * ka;
  LT[1] = ay * ka;
  LT[2] = az * ka;
  LT[6] = bx * kb;
  LT[7] = by * kb;
  LT[8] = bz * kb;
  const L = c.L,
    k = c.lit ? Math.min(1, dt * 5) : 1;
  c.lit = true;
  for (let j = 0; j < 15; j++) L[j] += (LT[j] - L[j]) * k;
  const n1 = Math.hypot(L[0], L[1], L[2]) || 1,
    n2 = Math.hypot(L[6], L[7], L[8]) || 1;
  U[o].set(L[0] / n1, L[1] / n1, L[2] / n1, heat);
  U[o + 1].set(L[3], L[4], L[5], 0);
  U[o + 2].set(L[6] / n2, L[7] / n2, L[8] / n2, 0);
  U[o + 3].set(L[9], L[10], L[11], 0);
  U[o + 4].set(L[12], L[13], L[14], 0);
}

export function crabsTick(S, dt, time, camera) {
  const rig = S._crabRig,
    t = S.track,
    cam = camera.position;
  let dirty = false;
  rig.crabs.forEach((c, ci) => {
    const f = c.f,
      R = f.r,
      N = f.n,
      T = f.t,
      r = c.r,
      a = t.obstacleA(c.o),
      px = f.p.x + R.x * a,
      py = f.p.y + R.y * a,
      pz = f.p.z + R.z * a;
    const dx = cam.x - px,
      dy = cam.y - py,
      dz = cam.z - pz,
      dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (dist > 420) {
      if (c.shown) {
        c.shown = false;
        dirty = true;
        rig.body.setMatrixAt(ci, ZERO);
        rig.glow.setMatrixAt(ci, ZERO);
        for (let k = 0; k < NSEG; k++) rig.seg.setMatrixAt(ci * NSEG + k, ZERO);
        for (let k = 0; k < NSPK; k++) rig.spike.setMatrixAt(ci * NSPK + k, ZERO);
        for (let k = 0; k < NPALM; k++) rig.palm.setMatrixAt(ci * NPALM + k, ZERO);
      }
      c.a = a;
      return;
    }
    c.shown = true;
    dirty = true;
    if (c.a === null) c.a = a;
    const va = dt > 0 ? (a - c.a) / dt : 0;
    c.a = a;
    c.v += (va - c.v) * Math.min(1, dt * 6);
    const moving = clamp(Math.abs(c.v) / 2.5, 0, 1),
      still = 1 - moving;
    // it notices a car: turns to face it, rises, claws up and out
    const along = -(dx * T.x + dy * T.y + dz * T.z),
      want = dist < 170 && along > -25 ? 1 : 0;
    c.alert += (want - c.alert) * Math.min(1, dt * (want ? 2.6 : 0.9));
    const al = smooth(clamp(c.alert, 0, 1)),
      near = clamp((90 - dist) / 60, 0, 1) * al; // (closer still: higher, wider, and it lunges)
    const look = clamp(Math.atan2(dx * R.x + dy * R.y + dz * R.z, Math.max(1, along)), -1.1, 1.1),
      idle = c.yaw0 + Math.sin(time * 0.27 + c.seed) * 0.2 * still;
    c.yaw += (idle + (look - idle) * al - c.yaw) * Math.min(1, dt * 2.2);
    // its own frame on the road: F the way it faces (toward the cars, turned by its yaw), SD its right
    F.set(-T.x, -T.y, -T.z).multiplyScalar(Math.cos(c.yaw)).addScaledVector(R, Math.sin(c.yaw)).normalize();
    SD.crossVectors(N, F).normalize();
    // THE GAIT: where in its stride it is, from how far it has gone (one stride = STRIDE r)
    const gp = a / (STRIDE * r) + c.seed,
      breathe = Math.sin(time * 1.4 + c.seed),
      bob = Math.cos(frac(gp) * Math.PI * 4); // (twice a stride: each group's push)
    // STANDING: a claw picks at the road and goes to the mouth, the other next; a leg is lifted and set down again
    if (still > 0.9 && al < 0.2) {
      c.feedT -= dt;
      if (c.feedT <= 0 && c.feed[c.feedS] === 0) c.feed[c.feedS] = 1e-3;
      for (let s = 0; s < 2; s++)
        if (c.feed[s] > 0) {
          c.feed[s] += dt / 2.1;
          if (c.feed[s] >= 1) {
            c.feed[s] = 0;
            c.feedS = 1 - s;
            c.feedT = 0.4 + frac(Math.sin(time * 7.1 + c.seed) * 43758) * (c.feedS === ci % 2 ? 0.6 : 2.8);
          }
        }
      c.shiftT -= dt;
      if (c.shiftT <= 0 && c.shift < 0) {
        c.shift = Math.floor(frac(Math.sin(time * 3.3 + c.seed) * 9871) * 8);
        c.shiftP = 0;
      }
    } else {
      // (walking or alarmed: a claw that was feeding finishes quickly and is carried)
      for (let s = 0; s < 2; s++) if (c.feed[s] > 0 && (c.feed[s] += dt * 1.5) >= 1) c.feed[s] = 0;
    }
    if (c.shift >= 0) {
      c.shiftP += dt / 0.55;
      if (c.shiftP >= 1) {
        c.shift = -1;
        c.shiftT = 2.5 + frac(Math.sin(time * 5.7 + c.seed) * 3571) * 5;
      }
    }
    const h = r * (0.52 + 0.012 * breathe * still + 0.025 * bob * moving - 0.04 * still * (1 - al) + 0.3 * al + 0.1 * near);
    PC.set(px, py, pz).addScaledVector(N, h);
    Q.setFromRotationMatrix(M.makeBasis(SD, N, F));
    // (level as it walks, a hair of roll from the push; rearing, the front comes up; a lunge when very near)
    const lunge = near * Math.max(0, Math.sin(time * 2.4 + c.seed)) ** 6;
    Q.multiply(Q2.setFromAxisAngle(AZ, clamp(-c.v * 0.012, -0.06, 0.06) + 0.015 * bob * moving)).multiply(
      Q2.setFromAxisAngle(AX, -0.18 * al + 0.22 * lunge + 0.012 * breathe),
    );
    PC.addScaledVector(F, lunge * 0.5 * r);
    M.compose(PC, Q, W.setScalar(r));
    rig.body.setMatrixAt(ci, M);
    rig.glow.setMatrixAt(ci, M);
    const heat = 0.6 + 0.22 * Math.sin(time * 2.3 + c.seed) + 0.25 * moving + 1.3 * al * (0.75 + 0.25 * Math.sin(time * 11 + c.seed));
    rig.glow.setColorAt(ci, C.setRGB(heat, heat, heat));
    crabLight(S, rig, c, ci, heat, dt);
    // THE LEGS: four a side. The hip on the body, the tip of the dactyl on the road, the ankle above the tip, the knee
    // wherever hip and ankle put it (up, as a crab's is)
    const L1 = 0.8 * r,
      L2 = 0.7 * r,
      L3 = 0.36 * r,
      E0 = STRIDE * DUTY * r; // (how far a planted foot travels under the body)
    for (let s = 0; s < 2; s++)
      for (let j = 0; j < 4; j++) {
        const k = s ? 1 : -1,
          li = s * 4 + j,
          leg = 4 - j; // (1 the front walking leg, 4 the last)
        own(H, k * 0.84, -0.1, HIPZ[j], r);
        // the alternating tetrapod: L1 R2 L3 R4, then R1 L2 R3 L4; a small wave front to back within each
        const ph = frac(gp + ((leg + s) % 2) * 0.5 + (leg - 1) * 0.035),
          sw = ph < DUTY ? 0 : (ph - DUTY) / (1 - DUTY),
          off = ph < DUTY ? E0 * (0.5 - ph / DUTY) : E0 * (smooth(sw) - 0.5);
        let lift = ph < DUTY ? 0 : Math.pow(Math.sin(sw * Math.PI), 0.75) * 0.5 * r * moving;
        // standing: the one leg being reset
        if (li === c.shift) lift += Math.sin(c.shiftP * Math.PI) * 0.35 * r * still;
        const reach = FOOTX[j] + 0.18 * al + 0.08 * near,
          fz = FOOTZ[j] * (1 + 0.1 * al);
        FT.set(px, py, pz)
          .addScaledVector(SD, k * reach * r)
          .addScaledVector(F, fz * r)
          .addScaledVector(R, off * moving)
          .addScaledVector(N, lift);
        // the dactyl: from the ankle down to its tip, leaning out; it curls in while the leg is in the air
        OUT.copy(FT).sub(H);
        OUT.addScaledVector(N, -OUT.dot(N)).normalize();
        const curl = lift > 0 ? Math.min(1, lift / (0.3 * r)) : 0,
          bdac = 0.32 + 0.75 * curl;
        P.copy(FT)
          .addScaledVector(N, Math.cos(bdac) * L3)
          .addScaledVector(OUT, Math.sin(bdac) * L3 * (2 * curl - 1)); // (the tip out beyond the ankle; curled, in under it)
        // (the knee goes up and out, as a crab's does: above the edge of the shell, not straight up like a spider's)
        HG.copy(N).addScaledVector(OUT, 0.8);
        ik(H, P, L1, L2, HG, K);
        boneM(rig.seg, ci * NSEG + li, H, K, r * 1.25, F);
        boneM(rig.seg, ci * NSEG + 8 + li, K, P, r * 0.95, F);
        boneM(rig.spike, ci * NSPK + li, P, FT, r * 0.85, F);
      }
    // THE CLAWS: shoulder, elbow, wrist, the palm, and the finger hinged on it. Three poses, in the crab's own frame (r):
    // carried folded across the face; up and out wide (threat); reaching down to the road and back to the mouth (feeding)
    const Lm = 0.78 * r,
      Lc = 0.4 * r,
      Lp = 0.95 * r;
    for (let s = 0; s < 2; s++) {
      const k = s ? 1 : -1,
        sway = 0.03 * Math.sin(time * 1.1 + c.seed + s * 2),
        fd = c.feed[s],
        // feeding: 0-0.3 reaching down, 0.3-0.4 the pinch, 0.4-0.7 up to the mouth, 0.7-1 held there and back
        down = fd > 0 ? (fd < 0.3 ? smooth(fd / 0.3) : fd < 0.4 ? 1 : fd < 0.7 ? 1 - smooth((fd - 0.4) / 0.3) : 0) : 0,
        mouth = fd > 0.4 ? (fd < 0.7 ? smooth((fd - 0.4) / 0.3) : 1 - smooth((fd - 0.7) / 0.3)) : 0,
        thr = al,
        // (the weights of the three poses add to one: the threat overrides the others)
        rest = Math.max(0, 1 - down - mouth) * (1 - thr),
        dn = down * (1 - thr),
        mo = mouth * (1 - thr);
      own(A, k * 0.44, -0.02, 0.6, r);
      // where the elbow, the wrist and the tip of the claw want to be
      const ex = k * (0.98 * rest + 1.4 * thr + 1.02 * dn + 0.75 * mo),
        ey = 0.02 * rest + 0.55 * thr - 0.12 * dn + sway,
        ez = 0.95 * rest + 0.85 * thr + 1.1 * dn + 0.95 * mo,
        wx = k * (0.62 * rest + 1.7 * thr + 0.9 * dn + 0.35 * mo),
        wy = -0.04 * rest + 1.2 * thr - 0.4 * dn + 0.02 * mo + sway,
        wz = 1.32 * rest + 1.05 * thr + 1.55 * dn + 1.2 * mo,
        gy = -(h / r) + 0.05,
        tx = k * (0.05 * rest + 1.75 * thr + 0.6 * dn + 0.02 * mo),
        ty = -0.22 * rest + 2.0 * thr + gy * dn - 0.02 * mo + sway,
        tz = 1.45 * rest + 1.75 * thr + 2.0 * dn + 0.98 * mo;
      // (blend, then keep every bone its own length)
      own(E, ex, ey, ez, r);
      E.sub(A).normalize().multiplyScalar(Lm).add(A);
      own(WR, wx, wy, wz, r);
      WR.sub(E).normalize().multiplyScalar(Lc).add(E);
      own(TP, tx, ty, tz, r);
      TP.sub(WR).normalize().multiplyScalar(Lp).add(WR);
      boneM(rig.seg, ci * NSEG + 16 + s, A, E, r * 1.35, F);
      boneM(rig.seg, ci * NSEG + 18 + s, E, WR, r * 1.45, F);
      // the hinge of the finger: across the palm, level (the finger closes from above, as a crab's does)
      D.copy(TP).sub(WR).normalize();
      HG.crossVectors(D, N);
      if (HG.lengthSq() < 0.12) HG.addScaledVector(B.crossVectors(D, F), 0.6);
      HG.normalize();
      if (k < 0) HG.negate();
      boneM(rig.palm, ci * NPALM + s, WR, TP, r, HG);
      // the finger: opens up from the palm toward its upper side; wide in the threat, snapping; shut as it pinches
      const snap = al > 0.4 ? Math.max(0, Math.sin(time * 6.5 + c.seed + s * 1.7)) ** 10 : 0,
        pinch = fd > 0.25 && fd < 0.42 ? 1 : 0,
        open = Math.max(0, 0.08 + 0.62 * al - 0.6 * snap * al + 0.3 * down * (1 - pinch) + 0.04 * Math.sin(time * 0.9 + c.seed + s));
      X.crossVectors(D, HG).normalize(); // (the palm's upper side, as boneM lays it)
      B.copy(WR)
        .addScaledVector(D, 0.58 * Lp)
        .addScaledVector(X, 0.1 * r);
      K.copy(D).applyAxisAngle(HG, -open);
      if (K.dot(X) < D.dot(X)) K.copy(D).applyAxisAngle(HG, open);
      TP.copy(B).addScaledVector(K, 0.5 * Lp);
      boneM(rig.spike, ci * NSPK + 8 + s, B, TP, r * 1.3, HG);
    }
  });
  if (!dirty) return;
  for (const m of [rig.body, rig.glow, rig.seg, rig.spike, rig.palm]) m.instanceMatrix.needsUpdate = true;
  if (rig.glow.instanceColor) rig.glow.instanceColor.needsUpdate = true;
}
