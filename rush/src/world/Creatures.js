// The Frontier Cup's animals, as creatures and not as sliding props (the magma crabs of Crabs.js set the standard):
//
//   drake    Obsidian Deeps. A six-legged water drake carrying the town's urns across the square. Feet planted and
//            stepped in threes, knees solved, the spine swinging with the stride, a tail that follows, a head on a
//            neck that scans the road and turns to watch a car coming.
//   turtle   Jade Rapids. A river turtle with a shrine on its back, swimming: four flippers rowing (the stroke is driven
//            by how far it has actually gone), the shell riding and rolling on the water, the neck reaching and the head
//            turning to the cars, and a wake pressed into the river's own foam map.
//   fin      Leviathan's Wake. A calf under the pack ice: its back porpoising up through the hole it keeps open, the fin
//            on it, flukes that come up as the back goes down, the broken plates round the hole shoved up ahead of it
//            and settling behind. It sounds to turn round.
//
// Each is posed on the CPU every frame it is within 420 m of the camera, from where the obstacle really is on the road
// (so what you hit is what you see), and each kind is a handful of instanced meshes however many there are.
import { spent, slots } from '../core/Slice.js';
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  Color,
} from 'three';
import { Geo } from './Geo.js';
import { addHook } from '../render/Graphics.js';
import { loft, wing, horn, vnoise, curve, smoothstep3, hexRGB, mix3 } from './Beasts.js';

const SL = slots(1); // (one count for each loop below that asks whether its time is up: core/Slice.js)

const M = new Matrix4(),
  Q = new Quaternion(),
  Q2 = new Quaternion(),
  QB = new Quaternion(),
  ZERO = new Matrix4().makeScale(0, 0, 0),
  C = new Color();
const X = new Vector3(),
  Y = new Vector3(),
  Z = new Vector3(),
  F = new Vector3(),
  SD = new Vector3(),
  P0 = new Vector3(),
  PC = new Vector3(),
  H = new Vector3(),
  K = new Vector3(),
  FT = new Vector3(),
  D = new Vector3(),
  PL = new Vector3();
const NB = new Vector3(),
  NM = new Vector3(),
  HP = new Vector3(),
  HD = new Vector3(),
  HX = new Vector3(),
  HY = new Vector3(),
  A = new Vector3(),
  B = new Vector3(),
  W = new Vector3(),
  BF = new Vector3(),
  BS = new Vector3(),
  BN = new Vector3();
const AX = new Vector3(1, 0, 0),
  AY = new Vector3(0, 1, 0),
  AZ = new Vector3(0, 0, 1);
const frac = (x) => x - Math.floor(x),
  clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
  sstep = (x) => {
    x = clamp(x, 0, 1);
    return x * x * (3 - 2 * x);
  };

/** A bone from a to b: `thick` scales its modelled girth, `ref` is roughly the way its +Z should face. */
function boneM(mesh, i, a, b, thick, ref) {
  Y.copy(b).sub(a);
  if (Y.lengthSq() < 1e-8) Y.set(0, 1e-3, 0);
  X.crossVectors(Y, ref);
  if (X.lengthSq() < 1e-8) X.set(1, 0, 0);
  X.normalize();
  Z.crossVectors(X, Y).normalize();
  M.makeBasis(X.multiplyScalar(thick), Y, Z.multiplyScalar(thick)).setPosition(a);
  mesh.setMatrixAt(i, M);
}
/** A part at p, its +Z along `fwd`, its +Y as near `up` as that allows, `s` times its modelled size. Leaves its axes in HX, HY. */
function faceM(mesh, i, p, fwd, up, s) {
  Z.copy(fwd).normalize();
  HX.crossVectors(up, Z);
  if (HX.lengthSq() < 1e-8) HX.set(1, 0, 0);
  HX.normalize();
  HY.crossVectors(Z, HX);
  M.makeBasis(X.copy(HX).multiplyScalar(s), Y.copy(HY).multiplyScalar(s), Z.multiplyScalar(s)).setPosition(p);
  mesh.setMatrixAt(i, M);
}
function ballM(mesh, i, p, s, r, g, b) {
  M.makeScale(s, s, s).setPosition(p);
  mesh.setMatrixAt(i, M);
  mesh.setColorAt(i, C.setRGB(r, g, b));
}
const bone = (r0, r1, knuckle, col, col2, seg = 7) => {
  const b = new Geo();
  b.add(new CylinderGeometry(r1, r0, 1, seg), col, 0, 0.5, 0, 0, 0, 0, 1, 1, 1, col2);
  b.ball(knuckle, 0, 0, 0, col2 ?? col, 1, 1, 1, 6);
  return b;
};

function rigFor(S, list, kind, parts) {
  const n = list.length,
    hot = new MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    rig = { kind, mesh: {}, per: {}, all: [] };
  // (`wet`: skin, smooth and shining as an animal out of the sea is; its own material, lit and shadowed as props are)
  let wetMat = null;
  for (const [name, geo, per, glow, wet] of parts) {
    if (wet && !wetMat) {
      wetMat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.26, metalness: 0.0 });
      if (S.gfx && S.gfx.register) S.gfx.register(wetMat);
    }
    const m = new InstancedMesh(geo, glow ? hot : wet ? wetMat : S.propMat, n * per);
    m.frustumCulled = false;
    m.castShadow = false;
    m.receiveShadow = !glow;
    m.instanceMatrix.setUsage(DynamicDrawUsage);
    for (let i = 0; i < n * per; i++) {
      m.setMatrixAt(i, ZERO);
      if (glow) m.setColorAt(i, C.setRGB(1, 1, 1));
    }
    m.name = 'x_' + kind + ' ' + name;
    S.group.add(m);
    rig.mesh[name] = m;
    rig.per[name] = per;
  }
  rig.all = list.map((c, i) => ({ o: c.o, f: c.f, r: c.o.r, a: null, psi: 0, w: i * 3.7, moving: 0, alert: 0, hy: 0, shown: false, seed: i * 2.39 }));
  return rig;
}
function hide(rig, ci) {
  for (const k in rig.mesh) for (let j = 0; j < rig.per[k]; j++) rig.mesh[k].setMatrixAt(ci * rig.per[k] + j, ZERO);
}

/** Where it is, which way it faces, how far it has gone; false if it is too far off to pose. Sets P0, F, SD, and c.dist / c.look. */
function drive(c, t, dt, cam) {
  const f = c.f,
    R = f.r,
    T = f.t,
    N = f.n,
    a = t.obstacleA(c.o),
    v = t.obstacleV(c.o);
  P0.set(f.p.x + R.x * a, f.p.y + R.y * a, f.p.z + R.z * a);
  const dx = cam.x - P0.x,
    dy = cam.y - P0.y,
    dz = cam.z - P0.z,
    dist = Math.sqrt(dx * dx + dy * dy + dz * dz),
    want = (clamp(v * 3.5, -1, 1) * Math.PI) / 2;
  if (c.a === null) {
    c.a = a;
    c.psi = want;
  }
  const da = a - c.a;
  c.a = a;
  if (dist > 420) return false;
  const dpsi = (want - c.psi) * Math.min(1, dt * 3.5);
  c.psi += dpsi;
  c.w += Math.abs(da) + Math.abs(dpsi) * c.r * 0.6;
  c.moving += (clamp(Math.abs(da) / Math.max(dt, 1e-3) / (c.r * 0.3), 0, 1) - c.moving) * Math.min(1, dt * 5);
  // it faces the way it is going, and comes about through "towards the cars" at each end
  F.set(-T.x, -T.y, -T.z).multiplyScalar(Math.cos(c.psi)).addScaledVector(R, Math.sin(c.psi)).normalize();
  SD.crossVectors(N, F).normalize();
  const along = -(dx * T.x + dy * T.y + dz * T.z),
    near = dist < 180 && along > -25 ? 1 : 0;
  c.alert += (near - c.alert) * Math.min(1, dt * (near ? 3 : 1.1));
  c.dist = dist;
  c.look = Math.atan2(dx * SD.x + dy * SD.y + dz * SD.z, dx * F.x + dy * F.y + dz * F.z);
  return true;
}
/** The head's direction: scanning when nothing is coming, on the car when one is. Sets HD. */
function gaze(c, N, dt, time, reach, nod) {
  const idle = 0.42 * Math.sin(time * 0.37 + c.seed) + 0.12 * Math.sin(time * 1.1 + c.seed * 2),
    to = idle + (clamp(c.look, -reach, reach) - idle) * c.alert;
  c.hy += (to - c.hy) * Math.min(1, dt * 3.2);
  const cp = Math.cos(nod),
    sp = Math.sin(nod);
  HD.copy(BF)
    .multiplyScalar(Math.cos(c.hy) * cp)
    .addScaledVector(BS, Math.sin(c.hy) * cp)
    .addScaledVector(N, sp)
    .normalize();
}

// ── drakes ──────────────────────────────────────────────────────────────────────────────────────────────────────
const DK = { CLAY: 0xb9735a, DCLAY: 0x8a4f40, IRON: 0x3a3040, OBS: 0x241c2c, HIDE: 0x6a5578, DHIDE: 0x4a3a58, PALE: 0x9a86a4, AMBER: 0xffb347, TEAL: 0x2aa6a0 };
function drakeParts() {
  const { CLAY, DCLAY, IRON, OBS, HIDE, DHIDE, PALE, AMBER, TEAL } = DK;
  const urn = (s, r, h, x, y, z) => {
    s.cyl(r * 0.62, r * 0.42, h * 0.3, x, y, z, DCLAY, 9);
    s.cyl(r, r * 0.62, h * 0.4, x, y + h * 0.3, z, CLAY, 9);
    s.cyl(r * 0.5, r, h * 0.22, x, y + h * 0.7, z, CLAY, 9);
    s.cyl(r * 0.6, r * 0.5, h * 0.08, x, y + h * 0.92, z, DCLAY, 9);
  };
  // the trunk: unit is the obstacle's radius, nose to +Z, feet at y = 0
  const s = new Geo();
  s.ball(1, 0, 0.47, 0, HIDE, 0.4, 0.29, 0.92, 11, DHIDE);
  s.ball(1, 0, 0.5, 0.52, HIDE, 0.37, 0.27, 0.34, 9, DHIDE);
  s.ball(1, 0, 0.47, -0.56, HIDE, 0.35, 0.26, 0.36, 9, DHIDE);
  s.ball(1, 0, 0.3, 0, PALE, 0.3, 0.12, 0.8, 8, DHIDE);
  for (let i = 0; i < 9; i++) {
    const z = -0.84 + i * 0.21;
    if (Math.abs(z) < 0.45) continue;
    s.add(new ConeGeometry(0.06, 0.24, 4), OBS, 0, 0.8 - Math.abs(z) * 0.06, z, -0.3, 0, 0);
  }
  s.add(new BoxGeometry(0.84, 0.05, 0.84), AMBER, 0, 0.775, 0);
  for (const k of [-1, 1]) {
    s.add(new BoxGeometry(0.05, 0.3, 0.84), TEAL, k * 0.45, 0.64, 0, 0, 0, -k * 0.28);
    s.add(new BoxGeometry(0.06, 0.05, 0.9), AMBER, k * 0.41, 0.78, 0);
    urn(s, 0.2, 0.56, k * 0.58, 0.26, -0.14);
    urn(s, 0.16, 0.46, k * 0.55, 0.3, 0.3);
    s.add(new BoxGeometry(0.04, 0.34, 0.04), IRON, k * 0.5, 0.62, -0.14, 0, 0, -k * 0.5);
    s.add(new BoxGeometry(0.04, 0.3, 0.04), IRON, k * 0.48, 0.62, 0.3, 0, 0, -k * 0.5);
  }
  s.cyl(0.014, 0.014, 0.62, 0, 0.78, -0.36, IRON, 4);
  s.add(new BoxGeometry(0.2, 0.02, 0.02), IRON, 0, 1.4, -0.36);
  s.cyl(0.05, 0.07, 0.1, 0, 1.24, -0.36, IRON, 5);
  // the head: origin where the neck meets it, snout to +Z
  const h = new Geo();
  h.ball(1, 0, 0.02, 0.14, HIDE, 0.17, 0.14, 0.22, 9, DHIDE);
  h.ball(1, 0, -0.02, 0.4, HIDE, 0.115, 0.085, 0.19, 8, DHIDE);
  h.add(new BoxGeometry(0.18, 0.035, 0.34), DHIDE, 0, -0.11, 0.33, 0.1, 0, 0);
  h.ball(1, 0, -0.1, 0.1, PALE, 0.12, 0.07, 0.16, 6, DHIDE);
  for (const k of [-1, 1]) {
    h.add(new ConeGeometry(0.035, 0.34, 5), OBS, k * 0.11, 0.17, -0.06, -1.0, 0, k * 0.25);
    h.add(new ConeGeometry(0.022, 0.16, 4), OBS, k * 0.15, 0.1, 0.0, -1.2, 0, k * 0.6);
    h.ball(0.045, k * 0.135, 0.07, 0.24, 0x100c14, 1, 1, 1, 6);
    h.ball(0.018, k * 0.05, 0.03, 0.57, 0x100c14, 1, 1, 1, 4);
    h.add(new BoxGeometry(0.02, 0.1, 0.16), PALE, k * 0.17, -0.02, 0.02, 0, k * 0.5, 0);
  }
  for (let i = 0; i < 3; i++) h.add(new ConeGeometry(0.03, 0.12 - i * 0.02, 4), OBS, 0, 0.17 - i * 0.02, 0.1 + i * 0.12, -0.4, 0, 0);
  // neck and tail: one tapered joint, a plate on its back
  const sg = bone(1, 0.84, 1.03, HIDE, DHIDE, 8);
  sg.add(new ConeGeometry(0.3, 0.9, 4), OBS, 0, 0.5, 0.95, 0.5, 0, 0);
  const up = bone(1, 0.74, 1.12, HIDE, DHIDE, 6),
    lo = bone(0.8, 0.5, 0.95, DHIDE, HIDE, 6);
  lo.add(new BoxGeometry(2.4, 0.14, 3.0), DHIDE, 0, 0.95, 0.6);
  for (const x of [-0.8, 0, 0.8]) lo.add(new ConeGeometry(0.3, 0.1, 4), OBS, x, 0.96, 2.4, 1.57, 0, 0);
  const gl = new Geo();
  gl.ball(1, 0, 0, 0, [1, 1, 1], 1, 1, 1, 7);
  return [
    ['trunk', s.build(), 1],
    ['head', h.build(), 1],
    ['seg', sg.build(), 7],
    ['up', up.build(), 6],
    ['lo', lo.build(), 6],
    ['glow', gl.build(), 3, true],
  ];
}
function drakeTick(S, rig, dt, time, cam) {
  const t = S.track,
    m = rig.mesh;
  rig.all.forEach((c, ci) => {
    if (!drive(c, t, dt, cam)) {
      if (c.shown) {
        c.shown = false;
        hide(rig, ci);
        rig.dirty = true;
      }
      return;
    }
    c.shown = true;
    rig.dirty = true;
    const N = c.f.n,
      r = c.r,
      L = 1.15 * r,
      mv = c.moving,
      al = c.alert,
      ph0 = c.w / L,
      st = Math.sin(ph0 * 6.2832),
      breathe = Math.sin(time * 1.5 + c.seed);
    PC.copy(P0).addScaledVector(N, r * (0.022 * Math.sin(ph0 * 12.566) * mv - 0.05 * al + 0.01 * breathe * (1 - mv)));
    // the trunk swings with the stride, the way a lizard's does: shoulders one way, hips the other
    QB.setFromRotationMatrix(M.makeBasis(SD, N, F));
    Q.copy(QB)
      .multiply(Q2.setFromAxisAngle(AY, 0.085 * st * mv))
      .multiply(Q2.setFromAxisAngle(AZ, 0.035 * Math.cos(ph0 * 6.2832) * mv))
      .multiply(Q2.setFromAxisAngle(AX, -0.05 * al));
    M.compose(PC, Q, W.set(r, r * (1 + 0.018 * breathe), r));
    m.trunk.setMatrixAt(ci, M);
    BF.copy(AZ).applyQuaternion(Q);
    BS.copy(AX).applyQuaternion(Q);
    BN.copy(AY).applyQuaternion(Q);
    // legs: three a side, in two tripods. A foot that is down stays where it was put; the knee goes where hip and foot leave it
    const L1 = 0.45 * r,
      L2 = 0.5 * r,
      ST = 0.62;
    for (let s = 0; s < 2; s++)
      for (let j = 0; j < 3; j++) {
        const k = s ? 1 : -1,
          li = s * 3 + j,
          zj = (j - 1) * 0.56;
        H.set(k * 0.3, 0.4, zj)
          .multiplyScalar(r)
          .applyQuaternion(Q)
          .add(PC);
        const ph = frac(ph0 + ((j + s) % 2) * 0.5),
          sw = ph < ST ? 0 : (ph - ST) / (1 - ST),
          off = ph < ST ? ST * L * (0.5 - ph / ST) : ST * L * (sw - 0.5);
        FT.copy(P0)
          .addScaledVector(SD, k * (0.9 + (j === 1 ? 0.06 : 0)) * r)
          .addScaledVector(F, zj * r * 1.04 + off)
          .addScaledVector(N, Math.sin(sw * Math.PI) * 0.2 * r * mv + 0.02 * r);
        D.copy(FT).sub(H);
        const dl = Math.min(D.length(), (L1 + L2) * 0.985),
          xx = (L1 * L1 - L2 * L2 + dl * dl) / (2 * dl),
          yy = Math.sqrt(Math.max(0, L1 * L1 - xx * xx));
        D.normalize();
        PL.copy(N).addScaledVector(SD, k * 0.6);
        K.copy(PL).addScaledVector(D, -PL.dot(D)).normalize().multiplyScalar(yy).addScaledVector(D, xx).add(H);
        boneM(m.up, ci * 6 + li, H, K, 0.105 * r, F);
        boneM(m.lo, ci * 6 + li, K, FT, 0.07 * r, F);
      }
    // neck and head: it scans the square; with a car coming it lifts its head and watches it all the way past
    gaze(c, N, dt, time, 1.25, 0.1 + 0.3 * al + 0.05 * Math.sin(time * 0.9 + c.seed) + 0.06 * Math.sin(ph0 * 12.566) * mv);
    NB.set(0, 0.6, 0.8).multiplyScalar(r).applyQuaternion(Q).add(PC);
    HP.copy(NB)
      .addScaledVector(BF, 0.26 * r)
      .addScaledVector(HD, 0.26 * r)
      .addScaledVector(N, (0.1 + 0.16 * al) * r);
    NM.copy(NB)
      .lerp(HP, 0.5)
      .addScaledVector(N, 0.07 * r)
      .addScaledVector(BF, 0.04 * r);
    boneM(m.seg, ci * 7, NB, NM, 0.17 * r, BN);
    boneM(m.seg, ci * 7 + 1, NM, HP, 0.135 * r, BN);
    faceM(m.head, ci, HP, HD, N, r);
    const blink = frac(time * 0.21 + c.seed) < 0.035 ? 0.15 : 1,
      eye = 2.2 + 1.6 * al;
    for (const k of [-1, 1]) {
      A.copy(HP)
        .addScaledVector(HX, k * 0.15 * r)
        .addScaledVector(HY, 0.075 * r)
        .addScaledVector(HD, 0.27 * r);
      ballM(m.glow, ci * 3 + (k > 0 ? 1 : 0), A, 0.03 * r * blink, eye * 1.5, eye * 0.6, eye * 0.12);
    }
    A.set(0, 1.19, -0.36).multiplyScalar(r).applyQuaternion(Q).add(PC);
    const fl = 0.8 + 0.2 * Math.sin(time * 9 + c.seed) * Math.sin(time * 5.3);
    ballM(m.glow, ci * 3 + 2, A, 0.085 * r, 3.6 * fl, 2.4 * fl, 0.8 * fl);
    // the tail: carried just clear of the ground, each joint a little behind the one before; it lashes when something is coming
    A.set(0, 0.47, -0.84).multiplyScalar(r).applyQuaternion(Q).add(PC);
    for (let i = 1; i <= 5; i++) {
      const sway = Math.sin(time * (1.2 + 2.4 * al) - i * 0.8 + c.seed - ph0 * 6.2832 * mv) * (0.012 + 0.016 * i * i * (0.6 + 0.6 * al + 0.4 * mv));
      B.set(0, 0.47, -0.84)
        .multiplyScalar(r)
        .applyQuaternion(Q)
        .add(PC)
        .addScaledVector(BF, -0.26 * i * r)
        .addScaledVector(BS, sway * r)
        .addScaledVector(N, (-0.075 * i + 0.012 * i * i + 0.03 * al * i) * r);
      boneM(m.seg, ci * 7 + 1 + i, A, B, (0.15 - 0.024 * i) * r, BN);
      A.copy(B);
    }
  });
}

// ── turtles ─────────────────────────────────────────────────────────────────────────────────────────────────────
const TU = {
  SHELL: 0x3d6b4c,
  DSHELL: 0x2c4f3a,
  MOSS: 0x4f8a4a,
  SKIN: 0x6f8f5c,
  DSKIN: 0x4a6a44,
  PLATE: 0x587f52,
  HORN: 0xd8c9a0,
  DTEAK: 0x5a3a26,
  CORAL: 0xff7f6a,
  JADE: 0x3fbf9a,
};
// (A3, 16 December: the owner's rule, animals move as animals. The flippers were one rigid paddle each, swung on sines by how
// far it had gone. Now the stroke is a green turtle's, stepped frame by frame from Wikimedia Commons "Grüne Schildkröte.
// Chelónia mýdas. Зелёная черепаха. DSCF1118.webm" 0-12 s (issues/reports/a3-rapids.md): the fore flippers beat TOGETHER, a
// stroke of about three seconds for a turtle a metre long: from raised over the shell line, DOWN to pointing straight down,
// flat to the water (0.9 s); then swept BACK along the body (1.0 s), the blade curling behind; then lifted UP and FORWARD with
// the blade turned edge-on (1.0 s), the wrist bent. Each fore flipper is an arm and a blade now, the blade's face set by the
// way it is moving (flat to the stroke on the power stroke, edge-on on the way back), bending at the wrist behind the motion.
// The hind flippers trail and steer. The shell surges, lifts and dips with the stroke. And it BREATHES: every quarter minute
// or so the front of the shell lifts, the neck reaches up and forward out of the water, the head tips up, it blows, and
// goes back down; between breaths the head is carried low, at the water. A turtle this size (eight and a half metres of
// shell) strokes as the root of its size slower: about seven and a half seconds a stroke swimming.)
const TK = curve(
  [
    [-0.19, 0.35, 0.55],
    [0.0, 0.75, -0.15],
    [0.15, 0.05, 0.0],
    [0.3, -0.95, 0.15],
    [0.46, -0.6, 0.75],
    [0.62, -0.25, 1.15],
    [0.81, 0.35, 0.55],
    [1.0, 0.75, -0.15],
    [1.15, 0.05, 0.0],
  ].map(([t, e, s]) => [t, e, s]),
); // (the fore flipper's elevation, up from level, and its sweep, back from straight out, through one stroke)
const TD = new Vector3(),
  TV = new Vector3(),
  TN = new Vector3(),
  TL = new Vector3(),
  TB = new Vector3(),
  TW = new Vector3();
/** The fore flipper's direction at stroke phase u, side k: from the shoulder out along the arm. */
function strokeDir(out, u, k) {
  const [e, s] = TK(u - Math.floor(u));
  return out
    .copy(BS)
    .multiplyScalar(k * Math.cos(e) * Math.cos(s))
    .addScaledVector(BN, Math.sin(e))
    .addScaledVector(BF, -Math.cos(e) * Math.sin(s));
}
/** A part with its own +X along `x`, +Y along `y` (scaled by len), +Z along `z`, at p: an orthonormal frame (right-handed). */
function frameM(mesh, i, p, x, y, z, len, wide) {
  M.makeBasis(X.copy(x).multiplyScalar(wide), Y.copy(y).multiplyScalar(len), Z.copy(z).multiplyScalar(wide)).setPosition(p);
  mesh.setMatrixAt(i, M);
}
function turtleParts() {
  const { SHELL, DSHELL, MOSS, SKIN, DSKIN, PLATE, HORN, DTEAK, CORAL, JADE } = TU;
  const s = new Geo(); // the shell and what is built on it: nose to +Z, the waterline a little above y = 0
  s.ball(1, 0, 0.2, 0, SHELL, 0.72, 0.44, 0.86, 11, DSHELL);
  s.ball(1, 0, 0.1, 0, HORN, 0.66, 0.2, 0.8, 9, PLATE);
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9,
      q = i ? 0.44 : 0;
    s.add(
      new CylinderGeometry(0.2, 0.25, 0.07, 6),
      i % 2 ? MOSS : PLATE,
      Math.sin(a) * q * 0.8,
      0.6 - q * 0.2,
      Math.cos(a) * q,
      -Math.cos(a) * q * 0.5,
      0,
      -Math.sin(a) * q * 0.5,
    );
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.2832;
    s.add(new BoxGeometry(0.2, 0.06, 0.16), i % 2 ? PLATE : DSHELL, Math.sin(a) * 0.7, 0.16, Math.cos(a) * 0.84, 0, a, 0);
  }
  s.box(0.36, 0.05, 0.36, 0, 0.62, 0, HORN);
  for (const [x, z] of [
    [-0.14, -0.14],
    [0.14, -0.14],
    [-0.14, 0.14],
    [0.14, 0.14],
  ])
    s.cyl(0.018, 0.018, 0.28, x, 0.66, z, DTEAK, 4);
  s.add(new ConeGeometry(0.32, 0.17, 4), CORAL, 0, 1.02, 0, 0, Math.PI / 4, 0);
  s.add(new ConeGeometry(0.05, 0.12, 4), JADE, 0, 1.16, 0);
  for (let i = 0; i < 5; i++) s.add(new BoxGeometry(0.05, 0.07, 0.01), i % 2 ? CORAL : JADE, -0.2 + i * 0.1, 0.86 - Math.abs(i - 2) * 0.012, 0.19);
  const h = new Geo(); // the head: origin where the neck meets it
  h.ball(1, 0, 0, 0.13, SKIN, 0.15, 0.125, 0.2, 9, DSKIN);
  h.add(new ConeGeometry(0.085, 0.2, 5), HORN, 0, -0.03, 0.36, 1.45, 0, 0, 1, 1, 0.7);
  h.add(new BoxGeometry(0.2, 0.03, 0.24), DSKIN, 0, -0.09, 0.2, 0.08, 0, 0);
  for (const k of [-1, 1]) {
    h.ball(0.04, k * 0.115, 0.045, 0.2, 0x0c1410, 1, 1, 1, 6);
    h.add(new BoxGeometry(0.03, 0.08, 0.12), PLATE, k * 0.13, 0.02, 0.06, 0, k * 0.3, 0);
  }
  const sg = bone(1, 0.86, 1.02, SKIN, DSKIN, 8);
  // A FORE FLIPPER'S BLADE: span along +Y (length 1), the leading edge to +X, its upper face to +Z. A sea turtle's: broad at
  // the wrist, long and tapering, the leading edge thick and curved, the trailing edge thin; scaled plates above, pale below.
  const plate = hexRGB(PLATE).map((v) => v ** 2.2),
    dplate = hexRGB(DSKIN).map((v) => v ** 2.2),
    pale = hexRGB(HORN).map((v) => v ** 2.2);
  const scales = (q, up, x) => {
    if (up < 0) return mix3(pale, plate, 0.35 + 0.3 * q);
    const n = vnoise(q * 9, x * 4, 1.7);
    return mix3(plate, dplate, (n > 0.55 ? 0.7 : 0.15) + 0.2 * smoothstep3(0.2, -0.9, x));
  };
  const blade = (mirror) => {
    const b = new Geo();
    b.surf('paint');
    b.add(
      wing(
        [0, 0, 0],
        [0, 1, 0],
        [1, 0, 0],
        1,
        (q) => 0.34 * (1 - q ** 1.6) + 0.05,
        (q) => 0.075 * (1 - q) + 0.018,
        (q) => 0.05 * Math.sin(q * 3.1416) - 0.1 * q * q,
        scales,
        12,
        10,
      ),
      0xffffff,
      0,
      0,
      0,
      0,
      0,
      0,
      mirror ? -1 : 1,
      1,
      1,
    );
    // the claw on the leading edge
    b.add(new ConeGeometry(0.025, 0.08, 5), HORN, (mirror ? -1 : 1) * 0.07, 0.3, 0, 0, 0, (mirror ? 1 : -1) * 1.2);
    return b.build();
  };
  const hind = new Geo();
  hind.surf('paint');
  hind.add(
    wing(
      [0, 0, 0],
      [0, 1, 0],
      [1, 0, 0],
      1,
      (q) => 0.5 * (1 - q ** 2.2) + 0.08,
      (q) => 0.09 * (1 - q) + 0.02,
      () => 0.0,
      scales,
      8,
      10,
    ),
    0xffffff,
  );
  const gl = new Geo();
  gl.ball(1, 0, 0, 0, [1, 1, 1], 1, 1, 1, 7);
  return [
    ['shell', s.build(), 1],
    ['head', h.build(), 1],
    ['seg', sg.build(), 5],
    ['bladeR', blade(false), 1],
    ['bladeL', blade(true), 1],
    ['hflip', hind.build(), 2],
    ['glow', gl.build(), 3, true],
  ];
}
function turtleTick(S, rig, dt, time, cam) {
  const t = S.track,
    m = rig.mesh;
  rig.all.forEach((c, ci) => {
    if (!drive(c, t, dt, cam)) {
      if (c.shown) {
        c.shown = false;
        hide(rig, ci);
        rig.dirty = true;
      }
      return;
    }
    c.shown = true;
    rig.dirty = true;
    const N = c.f.n,
      r = c.r,
      mv = c.moving,
      al = c.alert;
    // BREATHING: every 15-22 s, for 3.4 s: up (0.8 s), held with the head out (1.8 s), down (0.8 s)
    const Bp = 15 + 7 * frac(c.seed * 0.37),
      bt = (time + c.seed * 5.3) % Bp,
      br = sstep(bt / 0.8) * (1 - sstep((bt - 2.6) / 0.8));
    // THE STROKE: time-based, quicker when it is going somewhere, slower while it breathes
    const rate = (1 / 7.5) * (0.55 + 0.45 * mv) * (1 - 0.45 * br);
    c.sp = (c.sp === undefined ? frac(c.seed) : c.sp) + dt * rate;
    const u = frac(c.sp),
      pw = Math.sin(Math.PI * Math.min(1, u / 0.62)) * (u < 0.62 ? 1 : 0); // (how hard it is pulling: the power stroke)
    // the shell rides the water: surging and lifting on the pull, settling between; nose up as it breathes; leaning into a turn
    PC.copy(P0)
      .addScaledVector(N, r * (0.025 * Math.sin(time * 1.1 + c.seed) + 0.035 * pw - 0.035 + 0.05 * br))
      .addScaledVector(F, r * 0.035 * (pw - 0.4));
    QB.setFromRotationMatrix(M.makeBasis(SD, N, F));
    c.bank =
      (c.bank || 0) +
      (clamp(-(c.psiWas === undefined ? 0 : (c.psi - c.psiWas) / Math.max(dt, 1e-3)) * 0.25, -0.12, 0.12) - (c.bank || 0)) * Math.min(1, dt * 2);
    c.psiWas = c.psi;
    Q.copy(QB)
      .multiply(Q2.setFromAxisAngle(AX, -0.03 * pw - 0.08 * br + 0.015 * Math.sin(time * 0.7 + c.seed)))
      .multiply(Q2.setFromAxisAngle(AZ, c.bank + 0.02 * Math.sin(time * 0.9 + c.seed * 3)));
    M.compose(PC, Q, W.setScalar(r));
    m.shell.setMatrixAt(ci, M);
    BF.copy(AZ).applyQuaternion(Q);
    BS.copy(AX).applyQuaternion(Q);
    BN.copy(AY).applyQuaternion(Q);
    // THE FORE FLIPPERS, together: arm from the shoulder, blade from the wrist
    for (const k of [1, -1]) {
      H.set(k * 0.63, 0.06, 0.46)
        .multiplyScalar(r)
        .applyQuaternion(Q)
        .add(PC);
      strokeDir(TD, u, k);
      strokeDir(TV, u + 0.012, k).sub(strokeDir(TW, u - 0.012, k)); // (which way the flipper is moving)
      TV.addScaledVector(TD, -TV.dot(TD));
      const sp = TV.length();
      if (sp > 1e-5) TV.multiplyScalar(1 / sp);
      else TV.copy(BF).multiplyScalar(-1);
      // the blade bends at the wrist, behind the motion; more on the pull
      const bend = 0.32 * (0.5 + 0.5 * pw);
      TB.copy(TD).addScaledVector(TV, -bend).normalize();
      K.copy(H).addScaledVector(TD, 0.3 * r); // (the wrist)
      boneM(m.seg, ci * 5 + 3 + (k > 0 ? 0 : 1), H, K, 0.12 * r, BN);
      // its face: flat to the stroke while it pulls (the underside pushing the water), edge-on, leading edge first, on the
      // way back (the reference: feathered as it lifts and comes forward)
      const rec = sstep((u - 0.58) / 0.1) * (1 - sstep((u - 0.94) / 0.06));
      TN.copy(TV).multiplyScalar(-1); // (the upper face away from the motion)
      TL.crossVectors(TB, TV).multiplyScalar(k); // (edge-on: the upper face square to the motion's side)
      if (TL.dot(BN) < 0) TL.multiplyScalar(-1);
      TN.multiplyScalar(1 - rec).addScaledVector(TL, rec);
      TN.addScaledVector(TB, -TN.dot(TB));
      if (TN.lengthSq() < 1e-6) TN.copy(BN);
      TN.normalize();
      TL.crossVectors(TB, TN); // (x = y × z: the leading edge; forward on the right, backward on the mirrored left)
      frameM(k > 0 ? m.bladeR : m.bladeL, ci, K, TL, TB, TN, 0.8 * r, 0.8 * r);
    }
    // THE HIND FLIPPERS trail, sculling a little out of step with the fore, and steer into a turn
    for (const k of [1, -1]) {
      H.set(k * 0.42, 0.04, -0.62)
        .multiplyScalar(r)
        .applyQuaternion(Q)
        .add(PC);
      const e = -0.18 + 0.1 * Math.sin((u + 0.5) * 6.2832),
        sw = 0.95 + 0.18 * Math.sin(u * 6.2832) + k * c.bank * 2.5;
      TD.copy(BS)
        .multiplyScalar(k * Math.cos(e) * Math.cos(sw))
        .addScaledVector(BN, Math.sin(e))
        .addScaledVector(BF, -Math.cos(e) * Math.sin(sw));
      TN.copy(BN).addScaledVector(TD, -BN.dot(TD)).normalize();
      TL.crossVectors(TD, TN);
      frameM(m.hflip, ci * 2 + (k > 0 ? 0 : 1), H, TL, TD, TN, 0.46 * r, 0.46 * r);
    }
    // NECK AND HEAD: carried forward and low, at the water, while it swims; up and round to a car; and up out of the water,
    // tipped back, to breathe
    const close = sstep((60 - c.dist) / 30),
      ext = (0.28 + 0.1 * mv + 0.08 * al + 0.22 * br) * (1 - 0.6 * close * (1 - br));
    gaze(c, N, dt, time, 1.3, -0.12 + 0.2 * al * (1 - br) + 0.55 * br + 0.04 * Math.sin(time * 0.8 + c.seed));
    NB.set(0, 0.16, 0.76).multiplyScalar(r).applyQuaternion(Q).add(PC);
    HP.copy(NB)
      .addScaledVector(BF, ext * 0.55 * r)
      .addScaledVector(HD, ext * 0.45 * r)
      .addScaledVector(N, (-0.07 + 0.08 * al * (1 - br) + 0.26 * br) * (1 - close * (1 - br)) * r);
    NM.copy(NB)
      .lerp(HP, 0.5)
      .addScaledVector(N, (-0.03 + 0.05 * br) * r);
    boneM(m.seg, ci * 5, NB, NM, 0.13 * r, BN);
    boneM(m.seg, ci * 5 + 1, NM, HP, 0.11 * r, BN);
    faceM(m.head, ci, HP, HD, N, r);
    // the breath: blown out as the nostrils clear the water
    if (br > 0.8 && !c.blew && S.spray && c.dist < 300) {
      c.blew = true;
      A.copy(HP).addScaledVector(HD, 0.38 * r);
      S.spray.burst(16, A.x, A.y + 0.1 * r, A.z, HD.x * 1.5, 3.2, HD.z * 1.5, 1.6, 1.1, 1.25, 1.25, 1.1, 0.25 * r * 0.2, 4, 1.2);
    }
    if (br < 0.05) c.blew = false;
    const blink = frac(time * 0.17 + c.seed) < 0.04 ? 0.15 : 1;
    for (const k of [-1, 1]) {
      A.copy(HP)
        .addScaledVector(HX, k * 0.125 * r)
        .addScaledVector(HY, 0.05 * r)
        .addScaledVector(HD, 0.215 * r);
      ballM(m.glow, ci * 3 + (k > 0 ? 1 : 0), A, 0.02 * r * blink, 3.2, 2.2, 0.7);
    }
    A.set(0, 0.8, 0).multiplyScalar(r).applyQuaternion(Q).add(PC);
    const fk = 0.8 + 0.2 * Math.sin(time * 8 + c.seed) * Math.sin(time * 5.1);
    ballM(m.glow, ci * 3 + 2, A, 0.075 * r, 3.4 * fk, 1.9 * fk, 0.6 * fk);
    // the tail, swinging a little with the stroke
    A.set(0, 0.12, -0.82).multiplyScalar(r).applyQuaternion(Q).add(PC);
    B.copy(A)
      .addScaledVector(BF, -0.24 * r)
      .addScaledVector(BS, 0.08 * r * Math.sin(u * 6.2832 + c.seed) - c.bank * r)
      .addScaledVector(N, -0.04 * r);
    boneM(m.seg, ci * 5 + 2, A, B, 0.055 * r, BN);
    // what it leaves in the river: pressed into the same foam map the cars write their wakes in; a swirl off each flipper as it pulls
    if (c.dist < 260) {
      const st = S.waterStamps || (S.waterStamps = []);
      st.push(P0.x - F.x * r * 0.5, P0.z - F.z * r * 0.5, r * 0.9, 0.12 + 0.5 * mv);
      if (mv > 0.2) st.push(P0.x + F.x * r * 0.9, P0.z + F.z * r * 0.9, r * 0.5, 0.35 * mv);
      if (pw > 0.5) for (const k of [1, -1]) st.push(P0.x + SD.x * k * r * 1.1 - F.x * r * 0.1, P0.z + SD.z * k * r * 1.1 - F.z * r * 0.1, r * 0.4, 0.3 * pw);
      if (br > 0.3) st.push(HP.x, HP.z, r * 0.35, 0.5 * br);
    }
  });
}

// ── leviathan calves under the ice ──────────────────────────────────────────────────────────────────────────────
// (Rebuilt, round 12: the GPU review of Wake, WAKE-G8, "flat dark triangular fins stick out of the ice .. one lying flat ..
// one flat colour, no detail". The fin was a cone squashed to a blade and the flukes four-sided cones pressed flat. Now the
// calf is made as its mother is, world/Beasts.js: a lofted back with its head, eye and blowhole, dark above and pale below,
// mottled; a real dorsal fin, an airfoil swept back and hooked (falcate), thick at its root and set into the back, nicked on
// its trailing edge, its lights on its faces; flukes made as wings on a tail stock. Skin is wet: its own smooth material.)
// (Rebuilt again, 17 December, a9: the owner's rule that animals move as animals. It was three rigid pieces: a back that
//  seesawed up and down as it slid, lying out on the ice past its hole, a fin on it, and flukes that stood up on the ice off to
//  one side. Now it is ONE body from the nose to the flukes (back, stock, fin and flukes in one mesh) BENT IN THE VERTEX SHADER
//  along the line it swims, and it ROLLS UP TO BREATHE as a killer whale does in a lead, from reference stepped frame by frame:
//  "Killer Whales (orcas) on the Ice Edge of McMurdo Sound, Antarctica" (YouTube, WhaleOfATime) 134.8-137.8 s at 0.2 s. The head
//  breaks out climbing at near thirty degrees and the blow goes up as it clears; the body follows its own path up through the
//  surface, so what shows runs back along it: the head levels and goes back under while the back and the fin come up, and the
//  back rolls down and away behind the fin; the flukes stay under. About two seconds for that orca, 2.8 s for the calf (the
//  root of its size). Between breaths it is under. As it slows at the end of its run it SOUNDS (the whale's sounding, e2): the
//  back arches higher, it runs on forward, the stock comes up and the flukes stand up out of the water and slide straight down;
//  it turns round under the ice. The hole it keeps open is now the length of what you hit (the obstacle's two circles), so
//  nothing of it comes up through the ice.)
const FN = { ICE: 0xd8f0f6, DICE: 0x8fd0e4, HIDE: 0x33435f, DARK: 0x1f2940, PALE: 0xc9d6e2, WATER: 0x0b2233 };
// the dorsal fin, in the back's units: root on the back, span up and swept aft, chord fore and aft
const FIN = {
  root: [0, -0.12, 0.2],
  span: [0, 1, -0.5],
  len: 2.0,
  c: (q) => 1.05 * (1 - q) ** 0.8 + 0.12,
  t: (q) => 0.2 * (1 - q) + 0.035,
  le: (q) => -0.3 * q ** 1.6,
};
// THE CALF'S MOTION, in its own units (the obstacle's radius), nose to +Z, the middle of its hole at the origin, the water at y = 0.
// ZE: the end of the stock, where the flukes are hinged. HL, HW: the hole's half length (along the line the calf swims, which is
// the line of the obstacle's two circles: 0.9 either side of the middle, each of radius 1) and half width. W: half the length of
// the hump the spine is laid over as it rolls. D: how deep the spine runs between breaths. TR: a roll, out to under (s); CY: a
// breath's round (s); TS: a sounding (s).
const FIN_Z = -0.1; // (where the fin is rooted along the back, in the calf's units: it is set on the back at z 0.2 - 0.15 and sweeps aft)
const CF = { ZE: -2.9, HL: 1.95, HW: 0.97, W: 1.6, D: 0.6, A: 0.62, TR: 2.8, CY: 6.4, TS: 3.6 };
/** The height of the spine at z (the calf's own z), and the hinge of the flukes: [crest z, hump height, depth, slide, stock lift]. */
function calfY(z, k) {
  const Z = Math.max(z, CF.ZE) + k[3],
    q = (Z - k[0]) / CF.W,
    g = Math.abs(q) < 1 ? 0.5 + 0.5 * Math.cos(Math.PI * q) : 0,
    rr = sstep((-1 - Math.max(z, CF.ZE)) / 1.9);
  return -k[2] + k[1] * g + k[4] * rr * rr;
}
// The same in GLSL (`aCalf`: crest z, hump height, depth, slide; `aCalf2`: stock lift, flukes raised, roll about its length).
const CALF_GLSL = `
  attribute vec4 aCalf; attribute vec4 aCalf2;
  float cfY(float z) {
    float zl = max(z, ${CF.ZE.toFixed(2)}), Z = zl + aCalf.w, q = (Z - aCalf.x) / ${CF.W.toFixed(2)};
    float g = abs(q) < 1.0 ? 0.5 + 0.5 * cos(3.14159 * q) : 0.0;
    float rr = clamp((-1.0 - zl) / 1.9, 0.0, 1.0); rr = rr * rr * (3.0 - 2.0 * rr);
    return -aCalf.z + aCalf.y * g + aCalf2.x * rr * rr;
  }
  vec3 cfPose(vec3 p, inout vec3 nn) {
    // a little roll about its length
    float cr = cos(aCalf2.z), sr = sin(aCalf2.z);
    p.xy = vec2(p.x * cr - p.y * sr, p.x * sr + p.y * cr);
    nn.xy = vec2(nn.x * cr - nn.y * sr, nn.x * sr + nn.y * cr);
    float zl = max(p.z, ${CF.ZE.toFixed(2)}), y = cfY(zl);
    float a = atan((cfY(zl + 0.04) - cfY(zl - 0.04)) / 0.08);
    vec2 q = vec2(zl + aCalf.w, y) + vec2(-sin(a), cos(a)) * p.y;
    // the fin stands on the back as one stiff blade: what is above the back is laid out from the spine where the fin is rooted
    float fw = smoothstep(0.4, 0.56, p.y) * step(-1.6, p.z) * step(p.z, 0.7);
    if (fw > 0.0) {
      float yr = cfY(${FIN_Z.toFixed(2)}), ar = atan((cfY(${FIN_Z.toFixed(2)} + 0.04) - cfY(${FIN_Z.toFixed(2)} - 0.04)) / 0.08);
      vec2 qf = vec2(${FIN_Z.toFixed(2)} + aCalf.w, yr) + vec2(cos(ar), sin(ar)) * (p.z - ${FIN_Z.toFixed(2)}) + vec2(-sin(ar), cos(ar)) * p.y;
      q = mix(q, qf, fw);
      a = mix(a, ar, fw);
    }
    // the flukes turn at their hinge on the end of the stock (+: raised)
    float d = p.z - zl;
    if (d < 0.0) { a -= aCalf2.y; q = vec2(zl + aCalf.w, y) + vec2(cos(a), sin(a)) * d + vec2(-sin(a), cos(a)) * p.y; }
    float ca = cos(a), sa = sin(a);
    nn = vec3(nn.x, nn.z * sa + nn.y * ca, nn.z * ca - nn.y * sa);
    return vec3(p.x, q.y, q.x);
  }`;
const calfHook = (sh) => {
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\n' + CALF_GLSL)
    .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n{ vec3 cn = objectNormal; cfPose(position, cn); objectNormal = cn; }')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec3 cn = vec3(0.0, 1.0, 0.0); transformed = cfPose(position, cn); }');
};
function finParts() {
  const { ICE, DICE, HIDE, DARK, PALE, WATER } = FN,
    hide = hexRGB(HIDE),
    dark = hexRGB(DARK),
    pale = hexRGB(PALE),
    WHITE = 0xffffff;
  const skinCol = (x, y, z, k = 1) => {
    const up = smoothstep3(-0.25, 0.15, y + 0.06 * Math.sin(z * 4.1)),
      n = vnoise(x * 4 + 3, y * 4, z * 4),
      n2 = vnoise(x * 13, y * 13 + 5, z * 13);
    return mix3(
      pale,
      hide.map((v) => v * 0.85),
      up,
    ).map((v) => v * k * (0.8 + 0.32 * n + 0.12 * (n2 - 0.5)));
  };
  // THE BODY, head to +Z, the whole of it now: the back, the stock narrowing and deepening into its keel, to the flukes' hinge
  const BK = curve([
    [CF.ZE - 0.05, 0.05, 0.1, 0.08],
    [-2.6, 0.09, 0.2, 0.17],
    [-2.1, 0.16, 0.27, 0.24],
    [-1.6, 0.26, 0.32, 0.3],
    [-1.0, 0.4, 0.38, 0.36],
    [-0.3, 0.52, 0.44, 0.42],
    [0.6, 0.5, 0.42, 0.42],
    [1.25, 0.4, 0.33, 0.34],
    [1.6, 0.24, 0.2, 0.22],
    [1.78, 0.04, 0.04, 0.05],
  ]);
  const rings = [],
    cols = [],
    z0 = CF.ZE - 0.05,
    NR = 30;
  for (let j = 0; j <= NR; j++) {
    const z = z0 + ((1.78 - z0) * j) / NR,
      [W, T, B] = BK(z),
      ring = [],
      rc = [];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * 6.2832 + 0.17,
        c = Math.cos(a),
        sn = Math.sin(a),
        x = W * Math.sign(c) * Math.abs(c) ** 0.9,
        y = sn > 0 ? T * sn ** 0.85 : -B * (-sn) ** 0.8;
      let col = skinCol(x, y, z);
      if (Math.abs(z - 0.95) < 0.07 && sn > 0.96) col = dark; // (the blowhole)
      if (z > 0.95 && z < 1.12 && Math.abs(y + 0.02) < 0.05 && Math.abs(c) > 0.6) col = mix3(col, dark, 0.9); // (the eyes)
      if (z > 0.9 && Math.abs(y + 0.12 - 0.06 * (z - 0.9)) < 0.025 && Math.abs(c) > 0.5) col = mix3(col, dark, 0.6); // (the mouth line)
      ring.push([x, y, z]);
      rc.push(col);
    }
    rings.push(ring);
    cols.push(rc);
  }
  const b = new Geo(),
    g = new Geo();
  b.surf('paint');
  b.add(loft(rings, cols), WHITE);
  // THE FIN, set into the back, and its lights on both faces
  const FO = [0, 0.38, -0.15];
  b.add(
    wing(
      FIN.root,
      FIN.span,
      [0, 0, 1],
      FIN.len,
      (q) => FIN.c(q) * (q > 0.55 && q < 0.62 ? 0.93 : 1), // (a nick out of the trailing edge, an old bite)
      FIN.t,
      FIN.le,
      (q, up, x) => skinCol(up * 0.1, 0.3 + q, x, 0.85 - 0.25 * q).map((v, i) => (x < -0.75 ? v * 0.75 : v) * (i === 2 ? 1.04 : 1)),
      12,
      12,
    ),
    WHITE,
    ...FO,
  );
  const sp = (() => {
    const l = Math.hypot(...FIN.span);
    return FIN.span.map((v) => v / l);
  })();
  for (let i = 0; i < 5; i++) {
    const q = 0.16 + i * 0.15,
      ctr = [FIN.root[0] + sp[0] * q * FIN.len, FIN.root[1] + sp[1] * q * FIN.len, FIN.root[2] + sp[2] * q * FIN.len + FIN.le(q) + FIN.c(q) * 0.18],
      tq = FIN.t(q) * 0.5;
    for (const k of [-1, 1]) g.ball(0.034, k * (tq - 0.008) + FO[0], ctr[1] + FO[1], ctr[2] + FO[2], [1, 1, 1], 0.35, 1, 1.5, 5);
  }
  // THE FLUKES, hinged at the end of the stock (the shader turns what lies behind ZE about it)
  for (const k of [-1, 1])
    b.add(
      wing(
        [k * 0.02, 0, -0.02],
        [k, 0.02, -0.28],
        [0, 0, 1],
        1.05,
        (q) => 0.62 * (1 - q) ** 0.7 + 0.07,
        (q) => 0.1 * (1 - q) + 0.022,
        (q) => -0.22 * q ** 1.3 + 0.04,
        (q, up, x) =>
          (up > 0 ? hide.map((v) => v * 0.8) : mix3(hide, pale, 0.5)).map((v) => v * (0.85 + 0.25 * vnoise(q * 6, x * 3, k)) * (x < -0.75 ? 0.75 : 1)),
        9,
        10,
      ),
      WHITE,
      0,
      0,
      CF.ZE - 0.06,
      0,
      0,
      0,
      0.9,
      0.9,
      0.9,
    );
  const ch = new Geo();
  ch.add(new BoxGeometry(1, 0.2, 0.8), ICE, 0, 0, 0);
  ch.add(new BoxGeometry(0.9, 0.12, 0.7), DICE, 0.02, -0.14, 0.02);
  ch.add(new BoxGeometry(0.4, 0.14, 0.3), ICE, -0.2, 0.15, 0.1, 0.1, 0.4, 0.1);
  // THE HOLE: the open water, as long as what you hit (its long axis is +Z here, laid along the line of the obstacle's circles),
  // the broken rim of plates round it
  const ho = new Geo();
  ho.add(new CylinderGeometry(CF.HW - 0.03, CF.HW, 0.04, 28), WATER, 0, 0, 0, 0, 0, 0, 1, 1, CF.HL / CF.HW);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * 6.2832,
      x = Math.cos(a) * CF.HW,
      z = Math.sin(a) * CF.HL;
    ho.add(new BoxGeometry(0.3, 0.07, 0.2 + 0.08 * (i % 3)), i % 2 ? ICE : DICE, x, 0.04, z, 0, -Math.atan2(Math.sin(a) * CF.HW, Math.cos(a) * CF.HL), 0);
  }
  return [
    ['body', b.build(), 1, false, true],
    ['spots', g.build(), 1, true],
    ['chunk', ch.build(), 8],
    ['hole', ho.build(), 1],
  ];
}
function finTick(S, rig, dt, time, cam) {
  const t = S.track,
    m = rig.mesh;
  // (once: the pose of each calf goes to the card as two numbers a copy, and the body and its lights are bent by them)
  if (!rig.cf) {
    const n = rig.all.length,
      a1 = new InstancedBufferAttribute(new Float32Array(n * 4), 4),
      a2 = new InstancedBufferAttribute(new Float32Array(n * 4), 4);
    a1.setUsage(DynamicDrawUsage);
    a2.setUsage(DynamicDrawUsage);
    for (const k of ['body', 'spots']) {
      const me = m[k];
      me.geometry.setAttribute('aCalf', a1);
      me.geometry.setAttribute('aCalf2', a2);
      const key = me.material.customProgramCacheKey.bind(me.material);
      me.material.customProgramCacheKey = () => key() + ':calf';
      addHook(me.material, calfHook);
    }
    rig.cf = [a1, a2];
  }
  const [a1, a2] = rig.cf;
  rig.all.forEach((c, ci) => {
    if (c.rt === undefined) {
      c.rt = frac(c.seed * 0.71) * CF.CY;
      c.snd = -1;
      c.cy = CF.CY * (0.9 + 0.3 * frac(c.seed * 0.37));
      c.k = [0, 0, CF.D, 0, 0, 0, 0];
    }
    if (!drive(c, t, dt, cam)) {
      if (c.shown) {
        c.shown = false;
        hide(rig, ci);
        rig.dirty = true;
      }
      return;
    }
    c.shown = true;
    rig.dirty = true;
    const N = c.f.n,
      Rr = c.f.r,
      r = c.r,
      v = t.obstacleV(c.o),
      k = c.k;
    // the middle of what you hit: the rig's obstacle is the first of two circles 0.9 apart, the second 0.9 on along the road's right
    H.copy(P0).addScaledVector(Rr, 0.9 * r);
    // ITS ROUND. Breathing as it goes: a roll every 6-8 s. As it slows toward the end of its run (and is not half way through a
    // breath) it sounds, and stays down while it turns round under the ice; going again, it breathes again soon.
    if (c.snd < 0) {
      c.rt += dt;
      if (c.rt >= c.cy) c.rt -= c.cy;
      if (Math.abs(v) < 0.45 && Math.abs(v) < Math.abs(c.vWas ?? 1) && c.rt > CF.TR) {
        c.snd = 0;
        c.Fs = (c.Fs || new Vector3()).copy(F);
      }
    } else {
      c.snd += dt / CF.TS;
      if (c.snd >= 1 && Math.abs(v) > 0.5) {
        c.snd = -1;
        c.rt = c.cy - 0.6;
      }
    }
    c.vWas = v;
    let blowAt = -1;
    if (c.snd >= 0) {
      // THE SOUNDING: up as for a breath, the crest of the hump runs on back along it while it runs forward under the ice, the stock
      // comes up and the flukes stand, and it all slides straight down
      const s = Math.min(c.snd, 1),
        out = sstep(s / 0.15),
        down = sstep((s - 0.72) / 0.28);
      k[0] = 2.9 - 4.6 * sstep(s / 0.8);
      k[1] = (CF.A + 0.12 * sstep((s - 0.2) / 0.3)) * out * (1 - down);
      k[2] = CF.D + 1.6 * down;
      k[3] = 1.35 * sstep((s - 0.3) / 0.4);
      k[4] = 0.55 * sstep((s - 0.42) / 0.25) * (1 - down * 0.5);
      k[5] = 1.5 * sstep((s - 0.5) / 0.22);
      blowAt = s;
    } else if (c.rt < CF.TR) {
      // A BREATH (the orca's roll): the crest runs back from ahead of the nose to behind the fin; the hump is up while it does
      const u = c.rt / CF.TR;
      k[0] = 2.9 - 3.9 * u;
      k[1] = CF.A * sstep(u / 0.15) * (1 - sstep((u - 0.7) / 0.3));
      k[2] = CF.D;
      k[3] = 0;
      k[4] = 0;
      k[5] = 0.1 * Math.sin(u * 6.2832);
      blowAt = u;
    } else {
      k[1] = 0;
      k[2] = CF.D;
      k[3] = 0;
      k[4] = 0;
      k[5] = 0.2 * Math.sin(time * 1.6 + c.seed);
    }
    // the body: on its own line (held while it sounds, so it does not turn on the spot)
    const Fb = c.snd >= 0 ? c.Fs : F;
    SD.crossVectors(N, Fb).normalize();
    QB.setFromRotationMatrix(M.makeBasis(SD, N, Fb));
    // the blow, as the blowhole clears the water
    if (blowAt >= 0) {
      const by = calfY(0.95, k) + 0.3,
        up = by > 0.02;
      if (up && !c.blew && S._calfBlow)
        S._calfBlow(
          A.set(0, by, 0.95 + k[3])
            .multiplyScalar(r)
            .applyQuaternion(QB)
            .add(H),
          r,
        );
      c.blew = up || (c.blew && blowAt < 0.9);
    } else c.blew = false;
    M.compose(H, QB, W.setScalar(r));
    m.body.setMatrixAt(ci, M);
    m.spots.setMatrixAt(ci, M);
    a1.setXYZW(ci, k[0], k[1], k[2], k[3]);
    a2.setXYZW(ci, k[4], k[5], 0.05 * Math.sin(time * 0.9 + c.seed), 0);
    const pulse = 0.55 + 0.45 * Math.sin(time * 2.6 + c.seed),
      odd = ci % 2;
    m.spots.setColorAt(ci, C.setRGB((odd ? 1.3 : 0.2) * pulse, (odd ? 0.45 : 1.0) * pulse, (odd ? 0.8 : 1.2) * pulse));
    // the hole, laid along the line of what you hit
    X.crossVectors(N, Rr).normalize();
    M.makeBasis(X.multiplyScalar(r), Y.copy(N).multiplyScalar(r), Z.copy(Rr).multiplyScalar(r)).setPosition(
      H.x + N.x * 0.02,
      H.y + N.y * 0.02,
      H.z + N.z * 0.02,
    );
    m.hole.setMatrixAt(ci, M);
    // the plates round the hole: those over the hump as it comes up are shoved up and out, and settle again behind it
    const lift = k[1] / CF.A;
    for (let i = 0; i < 8; i++) {
      const al = (i / 8) * 6.2832 + c.seed,
        ca = Math.cos(al),
        sa = Math.sin(al),
        zl = sa * CF.HL, // (along the calf's own line)
        near = Math.max(0, 1 - Math.abs(zl * Math.sign(Fb.dot(Rr) || 1) - k[0]) / 1.4),
        bow = near * lift,
        jog = Math.sin(time * 1.7 + i * 1.9 + c.seed),
        size = 0.42 + 0.2 * frac(i * 0.618 + c.seed);
      D.copy(X)
        .normalize()
        .multiplyScalar(ca * (CF.HW + 0.08 + 0.1 * bow))
        .addScaledVector(Rr, sa * (CF.HL + 0.08 + 0.1 * bow));
      K.copy(D).normalize();
      Z.crossVectors(K, N).normalize();
      A.copy(H)
        .addScaledVector(D, r)
        .addScaledVector(N, r * (0.05 + 0.03 * jog + 0.2 * bow));
      Q.setFromRotationMatrix(M.makeBasis(K, N, Z))
        .multiply(Q2.setFromAxisAngle(AZ, -(0.2 + 0.75 * bow + 0.07 * jog)))
        .multiply(Q2.setFromAxisAngle(AY, i * 1.3 + 0.1 * jog));
      M.compose(A, Q, W.set(size * r, size * r * 0.8, size * r));
      m.chunk.setMatrixAt(ci * 8 + i, M);
    }
  });
  a1.needsUpdate = true;
  a2.needsUpdate = true;
}

const KINDS = { drake: [drakeParts, drakeTick], turtle: [turtleParts, turtleTick], fin: [finParts, finTick] };
export const CREATURE = (kind) => !!KINDS[kind];
export function* creaturesSetup(S) {
  const lists = S._beasts;
  if (!lists) return;
  if (spent()) yield;
  S._beastRigs = [];
  for (const kind in lists) {
    if (spent(SL[0])) yield;
    yield;
    const rig = rigFor(S, lists[kind], kind, KINDS[kind][0]());
    rig.tick = KINDS[kind][1];
    S._beastRigs.push(rig);
  }
}
export function creaturesTick(S, dt, time, camera) {
  for (const rig of S._beastRigs) {
    rig.dirty = false;
    rig.tick(S, rig, dt, time, camera.position);
    if (!rig.dirty) continue;
    for (const k in rig.mesh) {
      const me = rig.mesh[k];
      me.instanceMatrix.needsUpdate = true;
      if (me.instanceColor) me.instanceColor.needsUpdate = true;
    }
  }
}
