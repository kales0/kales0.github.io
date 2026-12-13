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
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  Color,
} from 'three';
import { Geo } from './Geo.js';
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
  const fl = new Geo();
  fl.ball(1, 0, 0.56, 0, PLATE, 0.5, 0.56, 0.11, 8, DSKIN);
  fl.ball(1, 0, 0.1, 0, SKIN, 0.3, 0.2, 0.2, 6, DSKIN);
  for (let i = 0; i < 3; i++) fl.add(new BoxGeometry(0.2, 0.16, 0.24), DSKIN, -0.2 + i * 0.2, 0.5 + i * 0.16, 0.02);
  const gl = new Geo();
  gl.ball(1, 0, 0, 0, [1, 1, 1], 1, 1, 1, 7);
  return [
    ['shell', s.build(), 1],
    ['head', h.build(), 1],
    ['seg', sg.build(), 3],
    ['flip', fl.build(), 4],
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
      L = 1.5 * r,
      mv = c.moving,
      al = c.alert,
      th = (c.w / L) * 6.2832,
      amp = 0.22 + 0.7 * mv,
      idle = time * 1.1 * (1 - mv);
    // the shell rides the water: it lifts on each stroke, settles between, and rolls a little with whatever is passing
    PC.copy(P0).addScaledVector(N, r * (0.03 * Math.sin(time * 1.1 + c.seed) + 0.03 * Math.max(0, Math.sin(th)) * mv - 0.03));
    QB.setFromRotationMatrix(M.makeBasis(SD, N, F));
    Q.copy(QB)
      .multiply(Q2.setFromAxisAngle(AX, -0.045 * Math.cos(th) * mv + 0.02 * Math.sin(time * 0.7 + c.seed)))
      .multiply(Q2.setFromAxisAngle(AZ, 0.035 * Math.sin(time * 0.9 + c.seed * 3)));
    M.compose(PC, Q, W.setScalar(r));
    m.shell.setMatrixAt(ci, M);
    BF.copy(AZ).applyQuaternion(Q);
    BS.copy(AX).applyQuaternion(Q);
    BN.copy(AY).applyQuaternion(Q);
    // flippers: the fore pair pull together, deep on the way back and feathered on the way forward; the hind pair steer and scull
    for (let s = 0; s < 2; s++)
      for (let j = 0; j < 2; j++) {
        const k = s ? 1 : -1,
          a = th + idle + (j ? Math.PI * (s ? 1 : 0.4) : 0),
          yaw = (j ? 0.95 : -0.25) + amp * (j ? 0.35 : 0.8) * Math.sin(a),
          dip = -0.16 - 0.24 * amp * Math.cos(a) * (j ? 0.5 : 1),
          len = (j ? 0.5 : 0.8) * r;
        H.set(k * (j ? 0.5 : 0.6), 0.1, j ? -0.6 : 0.48)
          .multiplyScalar(r)
          .applyQuaternion(Q)
          .add(PC);
        D.copy(BS)
          .multiplyScalar(k * Math.cos(yaw) * Math.cos(dip))
          .addScaledVector(BN, Math.sin(dip))
          .addScaledVector(BF, -Math.sin(yaw) * Math.cos(dip));
        FT.copy(H).addScaledVector(D, len);
        PL.copy(BN).addScaledVector(BF, -0.55 * Math.sin(a) * amp);
        boneM(m.flip, ci * 4 + s * 2 + j, H, FT, (j ? 0.34 : 0.46) * r, PL);
      }
    // neck and head: out and forward when it is swimming, up and round to a car, in when the car is on top of it
    const close = sstep((60 - c.dist) / 30),
      ext = (0.3 + 0.16 * mv + 0.1 * al) * (1 - 0.7 * close);
    gaze(c, N, dt, time, 1.3, 0.12 + 0.3 * al + 0.07 * Math.sin(time * 0.8 + c.seed));
    NB.set(0, 0.2, 0.76).multiplyScalar(r).applyQuaternion(Q).add(PC);
    HP.copy(NB)
      .addScaledVector(BF, ext * 0.5 * r)
      .addScaledVector(HD, ext * 0.6 * r)
      .addScaledVector(N, (0.04 + 0.12 * al) * (1 - close) * r);
    NM.copy(NB)
      .lerp(HP, 0.5)
      .addScaledVector(N, -0.03 * r);
    boneM(m.seg, ci * 3, NB, NM, 0.13 * r, BN);
    boneM(m.seg, ci * 3 + 1, NM, HP, 0.11 * r, BN);
    faceM(m.head, ci, HP, HD, N, r);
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
    A.set(0, 0.12, -0.82).multiplyScalar(r).applyQuaternion(Q).add(PC);
    B.copy(A)
      .addScaledVector(BF, -0.24 * r)
      .addScaledVector(BS, 0.1 * r * Math.sin(time * 2.2 + c.seed + th))
      .addScaledVector(N, -0.04 * r);
    boneM(m.seg, ci * 3 + 2, A, B, 0.055 * r, BN);
    // what it leaves in the river: pressed into the same foam map the cars write their wakes in
    if (c.dist < 260) {
      const st = S.waterStamps || (S.waterStamps = []);
      st.push(P0.x - F.x * r * 0.5, P0.z - F.z * r * 0.5, r * 0.9, 0.12 + 0.5 * mv);
      if (mv > 0.2) st.push(P0.x + F.x * r * 0.9, P0.z + F.z * r * 0.9, r * 0.5, 0.35 * mv);
    }
  });
}

// ── leviathan calves under the ice ──────────────────────────────────────────────────────────────────────────────
// (Rebuilt, round 12: the GPU review of Wake, WAKE-G8, "flat dark triangular fins stick out of the ice .. one lying flat ..
// one flat colour, no detail". The fin was a cone squashed to a blade and the flukes four-sided cones pressed flat. Now the
// calf is made as its mother is, world/Beasts.js: a lofted back with its head, eye and blowhole, dark above and pale below,
// mottled; a real dorsal fin, an airfoil swept back and hooked (falcate), thick at its root and set into the back, nicked on
// its trailing edge, its lights on its faces; flukes made as wings on a tail stock. Skin is wet: its own smooth material.)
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
  // THE BACK, head to +Z (its tail end is under the water and the ice)
  const BK = curve([
    [-1.7, 0.2, 0.18, 0.18],
    [-1.2, 0.4, 0.36, 0.34],
    [-0.3, 0.52, 0.44, 0.42],
    [0.6, 0.5, 0.42, 0.42],
    [1.25, 0.4, 0.33, 0.34],
    [1.6, 0.24, 0.2, 0.22],
    [1.78, 0.04, 0.04, 0.05],
  ]);
  const rings = [],
    cols = [];
  for (let j = 0; j <= 18; j++) {
    const z = -1.7 + (3.48 * j) / 18,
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
  const b = new Geo();
  b.surf('paint');
  b.add(loft(rings, cols), WHITE);
  // THE FIN, and its lights on both faces
  const f = new Geo(),
    g = new Geo();
  f.surf('paint');
  f.add(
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
  );
  const sp = (() => {
    const l = Math.hypot(...FIN.span);
    return FIN.span.map((v) => v / l);
  })();
  for (let i = 0; i < 5; i++) {
    const q = 0.16 + i * 0.15,
      ctr = [FIN.root[0] + sp[0] * q * FIN.len, FIN.root[1] + sp[1] * q * FIN.len, FIN.root[2] + sp[2] * q * FIN.len + FIN.le(q) + FIN.c(q) * 0.18],
      tq = FIN.t(q) * 0.5;
    for (const k of [-1, 1]) g.ball(0.034, k * (tq - 0.008), ctr[1], ctr[2], [1, 1, 1], 0.35, 1, 1.5, 5);
  }
  // THE FLUKES on their tail stock (pivot at the origin; the stock runs forward to the body)
  const fl = new Geo();
  fl.surf('paint');
  fl.add(
    horn(
      [0, 0, 0.85],
      [0, 0, -1],
      0.92,
      (t) => 0.24 - 0.15 * t,
      (t) => skinCol(0, 0.1, -t, 0.9),
    ),
    WHITE,
    0,
    0,
    0,
    0,
    0,
    0,
    0.75,
    1.25,
    1,
  );
  for (const k of [-1, 1])
    fl.add(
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
    );
  const ch = new Geo();
  ch.add(new BoxGeometry(1, 0.2, 0.8), ICE, 0, 0, 0);
  ch.add(new BoxGeometry(0.9, 0.12, 0.7), DICE, 0.02, -0.14, 0.02);
  ch.add(new BoxGeometry(0.4, 0.14, 0.3), ICE, -0.2, 0.15, 0.1, 0.1, 0.4, 0.1);
  const ho = new Geo();
  ho.cyl(0.95, 0.98, 0.04, 0, 0, 0, WATER, 14);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * 6.2832;
    ho.add(new BoxGeometry(0.3, 0.07, 0.2), i % 2 ? ICE : DICE, Math.cos(a) * 0.98, 0.04, Math.sin(a) * 0.98, 0, -a, 0);
  }
  return [
    ['back', b.build(), 1, false, true],
    ['fin', f.build(), 1, false, true],
    ['spots', g.build(), 1, true],
    ['fluke', fl.build(), 1, false, true],
    ['chunk', ch.build(), 8],
    ['hole', ho.build(), 1],
  ];
}
function finTick(S, rig, dt, time, cam) {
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
      Lp = 3.4 * r,
      mv = c.moving,
      th = (c.w / Lp) * 6.2832,
      up = 0.5 + 0.5 * Math.sin(th),
      sub = 1 - sstep((mv - 0.12) / 0.4);
    QB.setFromRotationMatrix(M.makeBasis(SD, N, F));
    M.compose(PC.copy(P0).addScaledVector(N, 0.02), QB, W.setScalar(r));
    m.hole.setMatrixAt(ci, M);
    // the back comes up through the hole and goes down again as it swims, nose first; standing still it has sounded
    PC.copy(P0)
      .addScaledVector(N, r * (-0.52 + 0.36 * up * (1 - sub) - 0.55 * sub))
      .addScaledVector(F, 0.1 * r * Math.cos(th));
    Q.copy(QB)
      .multiply(Q2.setFromAxisAngle(AX, -0.3 * Math.cos(th) * (1 - sub)))
      .multiply(Q2.setFromAxisAngle(AZ, 0.07 * Math.sin(time * 1.3 + c.seed)));
    M.compose(PC, Q, W.setScalar(r));
    m.back.setMatrixAt(ci, M);
    A.set(0, 0.38, -0.15).multiplyScalar(r).applyQuaternion(Q).add(PC);
    Q.multiply(Q2.setFromAxisAngle(AZ, 0.12 * Math.sin(time * 2.1 + c.seed) + 0.1 * Math.sin(th * 2)));
    M.compose(A, Q, W.setScalar(r));
    m.fin.setMatrixAt(ci, M);
    m.spots.setMatrixAt(ci, M);
    const pulse = 0.55 + 0.45 * Math.sin(time * 2.6 + c.seed),
      odd = ci % 2;
    m.spots.setColorAt(ci, C.setRGB((odd ? 1.3 : 0.2) * pulse, (odd ? 0.45 : 1.0) * pulse, (odd ? 0.8 : 1.2) * pulse));
    // the flukes: up and over as the back goes down, flat on the water for a moment, then under
    const fk = Math.max(0, Math.sin(th - 2.3)) * (1 - sub);
    A.copy(P0)
      .addScaledVector(F, -2.0 * r)
      .addScaledVector(N, r * (-0.6 + 0.85 * fk));
    Q.copy(QB).multiply(Q2.setFromAxisAngle(AX, 1.1 * Math.cos(th - 2.3) * (1 - sub)));
    M.compose(A, Q, W.setScalar(r * 0.9));
    m.fluke.setMatrixAt(ci, M);
    // the plates round the hole: the ones ahead are shoved up and out by the bow, the ones behind are let down again
    for (let i = 0; i < 8; i++) {
      const al = (i / 8) * 6.2832 + c.seed,
        ca = Math.cos(al),
        sa = Math.sin(al),
        bow = Math.max(0, sa) * mv * (0.4 + 0.6 * up) + 0.5 * fk * Math.max(0, -sa),
        jog = Math.sin(time * 1.7 + i * 1.9 + c.seed),
        size = 0.42 + 0.2 * frac(i * 0.618 + c.seed);
      X.copy(SD).multiplyScalar(ca).addScaledVector(F, sa);
      Z.crossVectors(X, N).normalize();
      A.copy(P0)
        .addScaledVector(X, r * (1.02 + 0.1 * bow + 0.05 * frac(i * 0.37)))
        .addScaledVector(N, r * (0.05 + 0.03 * jog + 0.2 * bow));
      Q.setFromRotationMatrix(M.makeBasis(X, N, Z))
        .multiply(Q2.setFromAxisAngle(AZ, -(0.2 + 0.75 * bow + 0.07 * jog)))
        .multiply(Q2.setFromAxisAngle(AY, i * 1.3 + 0.1 * jog));
      M.compose(A, Q, W.set(size * r, size * r * 0.8, size * r));
      m.chunk.setMatrixAt(ci * 8 + i, M);
    }
  });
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
