// The magma crabs of Glowstone Deep, as creatures and not as sliding props.
//
// Each is a rig posed on the CPU every frame it is near enough to see: a body, eight legs of two bones each solved to
// feet that are planted on the road, two claws of two bones and two fingers. A crab walks sideways, as crabs do. Its
// feet are driven by how far it has actually gone across the road, so a planted foot stays where it was put (no
// sliding), the gait runs backwards when the crab goes back, and it stands still when the crab does. Standing still it
// settles on its legs and breathes; with a car coming it turns to face it, rears, and its claws come up and work.
//
// All the crabs in a lap share five instanced meshes (body, its glow, upper legs and arms, lower legs, fingers): five
// draw calls however many there are, and nothing is posed for a crab more than 420 m from the camera.
import { BoxGeometry, ConeGeometry, CylinderGeometry, DynamicDrawUsage, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Vector3, Color } from 'three';
import { Geo } from './Geo.js';

const SHELL = 0x2a2228,
  EDGE = 0x5a2e24,
  RIM = 0x7a3a26,
  HOT = [3.6, 0.9, 0.12],
  HOT2 = [3.8, 2.4, 0.5];
const M = new Matrix4(),
  Q = new Quaternion(),
  Q2 = new Quaternion(),
  ONE = new Vector3(1, 1, 1),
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
  E = new Vector3(),
  HD = new Vector3(),
  W = new Vector3();
const AX = new Vector3(1, 0, 0),
  AZ = new Vector3(0, 0, 1),
  HG = new Vector3();
const frac = (x) => x - Math.floor(x),
  clamp = (x, a, b) => Math.max(a, Math.min(b, x));

function parts() {
  // the body: a low wide carapace in overlapping plates, a rim of spines, eyes on stalks. Unit: half its width. Faces +Z
  const s = new Geo(),
    g = new Geo();
  s.ball(1, 0, 0, 0, SHELL, 1, 0.44, 0.8, 12, EDGE);
  s.ball(0.72, 0, 0.16, -0.12, SHELL, 1.05, 0.42, 0.86, 10, EDGE);
  s.ball(0.46, 0, 0.3, -0.26, EDGE, 1.1, 0.4, 0.9, 8, RIM);
  s.add(new CylinderGeometry(0.82, 0.7, 0.16, 12), 0x1a1418, 0, -0.26, 0);
  for (let i = 0; i < 13; i++) {
    const a = (i / 12 - 0.5) * 4.2,
      h = 0.22 + 0.16 * Math.abs(Math.sin(i * 1.3));
    s.add(new ConeGeometry(0.075, h, 4), RIM, Math.sin(a) * 0.97, 0.06, -Math.cos(a) * 0.74, -Math.cos(a) * -0.9, 0, -Math.sin(a) * 0.9);
  }
  for (const k of [-1, 1]) {
    s.add(new CylinderGeometry(0.035, 0.05, 0.42, 5), EDGE, k * 0.26, 0.42, 0.66, 0.5, 0, -k * 0.2);
    s.ball(0.085, k * 0.3, 0.6, 0.77, 0x0c0a0c, 1, 1, 1, 6);
    g.ball(0.05, k * 0.31, 0.61, 0.83, HOT2, 1, 1, 1, 5);
    s.add(new BoxGeometry(0.2, 0.1, 0.16), EDGE, k * 0.14, -0.08, 0.8);
  }
  // what is inside it showing: seams between the plates, a row of vents down each flank, and the furnace of its belly
  for (let i = 0; i < 7; i++) {
    const a = (i / 6 - 0.5) * 2.6;
    g.add(new BoxGeometry(0.035, 0.03, 0.36), HOT, Math.sin(a) * 0.72, 0.31 - Math.abs(a) * 0.07, -0.1 - Math.cos(a) * 0.2, 0.12, -a, 0);
  }
  g.add(new BoxGeometry(1.1, 0.025, 0.035), HOT, 0, 0.44, 0.14, 0, 0, 0);
  g.add(new BoxGeometry(0.8, 0.025, 0.035), HOT2, 0, 0.5, -0.2, 0, 0, 0);
  for (const k of [-1, 1]) for (let i = 0; i < 4; i++) g.ball(0.045, k * (0.93 - Math.abs(i - 1.5) * 0.06), -0.02, -0.42 + i * 0.3, HOT2, 1, 0.6, 1.4, 5);
  g.add(new CylinderGeometry(0.56, 0.56, 0.02, 12), HOT, 0, -0.35, 0);
  // a bone: from the origin along +Y, one long. Thick end at the origin, a knuckle on it
  const bone = (r0, r1, knuckle, col, col2) => {
    const b = new Geo();
    b.add(new CylinderGeometry(r1, r0, 1, 6), col, 0, 0.5, 0, 0, 0, 0, 1, 1, 1, col2);
    b.ball(knuckle, 0, 0, 0, col2, 1, 1, 1, 6);
    return b.build();
  };
  const tib = new Geo();
  tib.add(new CylinderGeometry(0.012, 0.085, 1, 5), SHELL, 0, 0.5, 0, 0, 0, 0, 1, 1, 1, RIM);
  tib.ball(0.12, 0, 0, 0, EDGE, 1, 1, 1, 6);
  tib.add(new ConeGeometry(0.035, 0.22, 4), RIM, 0.07, 0.3, 0, 0, 0, -1.9);
  const fin = new Geo();
  fin.add(new ConeGeometry(0.17, 1, 5), EDGE, 0, 0.5, 0, 0, 0, 0, 1, 1, 0.5, RIM);
  for (let i = 0; i < 3; i++) fin.add(new ConeGeometry(0.035, 0.12, 4), 0xd8c8b0, 0, 0.3 + i * 0.2, 0.07, 1.57, 0, 0);
  return { body: s.build(), glow: g.build(), bone: bone(0.11, 0.075, 0.13, SHELL, EDGE), tib: tib.build(), fin: fin.build() };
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

export function crabsSetup(S) {
  const list = S._crabs;
  if (!list || !list.length) return;
  const P = parts(),
    n = list.length,
    hot = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const mk = (geo, mat, count) => {
    const m = new InstancedMesh(geo, mat, count);
    m.frustumCulled = false;
    m.castShadow = false;
    m.instanceMatrix.setUsage(DynamicDrawUsage);
    for (let i = 0; i < count; i++) m.setMatrixAt(i, ZERO);
    S.group.add(m);
    return m;
  };
  const rig = {
    body: mk(P.body, S.propMat, n),
    glow: mk(P.glow, hot, n),
    bone: mk(P.bone, S.propMat, n * 12),
    tib: mk(P.tib, S.propMat, n * 8),
    fin: mk(P.fin, S.propMat, n * 4),
    crabs: [],
  };
  list.forEach((c, i) => {
    rig.glow.setColorAt(i, C.setRGB(1, 1, 1));
    rig.crabs.push({
      o: c.o,
      f: c.f,
      r: c.o.r * 0.62,
      yaw0: (((i * 0.618) % 1) - 0.5) * 1.5 + (i % 2 ? Math.PI : 0) * 0,
      yaw: 0,
      alert: 0,
      a: null,
      v: 0,
      shown: false,
      seed: i * 2.39,
      flip: i % 2 ? 1 : -1,
    });
  });
  S._crabRig = rig;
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
        for (let k = 0; k < 12; k++) rig.bone.setMatrixAt(ci * 12 + k, ZERO);
        for (let k = 0; k < 8; k++) rig.tib.setMatrixAt(ci * 8 + k, ZERO);
        for (let k = 0; k < 4; k++) rig.fin.setMatrixAt(ci * 4 + k, ZERO);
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
    const moving = clamp(Math.abs(c.v) / 2.5, 0, 1);
    // it notices a car: turns to face it, rears, claws up
    const along = -(dx * T.x + dy * T.y + dz * T.z),
      want = dist < 170 && along > -25 ? 1 : 0;
    c.alert += (want - c.alert) * Math.min(1, dt * (want ? 3.2 : 1.1));
    const look = clamp(Math.atan2(dx * R.x + dy * R.y + dz * R.z, Math.max(1, along)), -1.1, 1.1),
      idle = c.yaw0 + Math.sin(time * 0.31 + c.seed) * 0.22 * (1 - moving);
    c.yaw += (idle + (look - idle) * c.alert - c.yaw) * Math.min(1, dt * 2.6);
    // its own frame on the road: F the way it faces (toward the cars, turned by its yaw), SD its right
    F.set(-T.x, -T.y, -T.z).multiplyScalar(Math.cos(c.yaw)).addScaledVector(R, Math.sin(c.yaw)).normalize();
    SD.crossVectors(N, F).normalize();
    const breathe = Math.sin(time * 1.6 + c.seed),
      step = Math.sin((a / (0.5 * r)) * 6.2832);
    const h = r * (0.6 + 0.03 * breathe * (1 - moving) + 0.035 * step * moving - 0.1 * (1 - moving) * (1 - c.alert) + 0.12 * c.alert);
    PC.set(px, py, pz).addScaledVector(N, h);
    Q.setFromRotationMatrix(M.makeBasis(SD, N, F));
    Q.multiply(Q2.setFromAxisAngle(AZ, clamp(-c.v * 0.03, -0.14, 0.14) + 0.02 * step * moving)).multiply(
      Q2.setFromAxisAngle(AX, -0.2 * c.alert + 0.015 * breathe),
    );
    M.compose(PC, Q, W.setScalar(r));
    rig.body.setMatrixAt(ci, M);
    rig.glow.setMatrixAt(ci, M);
    const heat = 0.6 + 0.22 * Math.sin(time * 2.3 + c.seed) + 0.25 * moving + 1.3 * c.alert * (0.75 + 0.25 * Math.sin(time * 11 + c.seed));
    rig.glow.setColorAt(ci, C.setRGB(heat, heat, heat));
    // legs: four a side. Hips on the body, feet on the road, the knee wherever those two put it
    const L = 0.95 * r,
      L1 = 0.82 * r,
      L2 = 1.18 * r;
    for (let s = 0; s < 2; s++)
      for (let j = 0; j < 4; j++) {
        const k = s ? 1 : -1,
          li = s * 4 + j;
        H.set(k * 0.8, -0.1, -0.5 + j * 0.33)
          .multiplyScalar(r)
          .applyQuaternion(Q)
          .add(PC);
        const ph = frac(a / L + (j % 2) * 0.5 + s * 0.25 + c.seed),
          sw = ph < 0.6 ? 0 : (ph - 0.6) / 0.4,
          off = ph < 0.6 ? 0.6 * L * (0.5 - ph / 0.6) : 0.6 * L * (sw - 0.5);
        const reach = 1.66 + (j === 1 || j === 2 ? 0.16 : 0) - 0.12 * c.alert * (j === 3 ? 1 : 0),
          fz = -0.86 + j * 0.56;
        FT.set(px, py, pz)
          .addScaledVector(SD, k * reach * r)
          .addScaledVector(F, fz * r)
          .addScaledVector(R, off)
          .addScaledVector(N, Math.sin(sw * Math.PI) * 0.3 * r * (ph < 0.6 ? 0 : 1));
        D.copy(FT).sub(H);
        const dl = Math.min(D.length(), (L1 + L2) * 0.985),
          xx = (L1 * L1 - L2 * L2 + dl * dl) / (2 * dl),
          yy = Math.sqrt(Math.max(0, L1 * L1 - xx * xx));
        D.normalize();
        K.copy(N).addScaledVector(D, -N.dot(D)).normalize().multiplyScalar(yy).addScaledVector(D, xx).add(H);
        boneM(rig.bone, ci * 12 + li, H, K, r, F);
        boneM(rig.tib, ci * 8 + li, K, FT, r, F);
      }
    // claws: shoulder, elbow, hand, and two fingers that open on the hand
    for (let s = 0; s < 2; s++) {
      const k = s ? 1 : -1,
        al = c.alert,
        bob = 0.04 * Math.sin(time * 1.3 + c.seed + s * 2);
      A.set(k * 0.52, 0.02, 0.7)
        .multiplyScalar(r)
        .applyQuaternion(Q)
        .add(PC);
      E.set(k * (1.0 + 0.12 * al), 0.08 + 0.62 * al + bob, 1.12)
        .multiplyScalar(r)
        .applyQuaternion(Q)
        .add(PC);
      HD.set(k * (0.74 - 0.2 * al), 0.2 + 0.95 * al + bob * 2, 1.72 + 0.12 * al)
        .multiplyScalar(r)
        .applyQuaternion(Q)
        .add(PC);
      boneM(rig.bone, ci * 12 + 8 + s * 2, A, E, r * 1.5, N);
      boneM(rig.bone, ci * 12 + 9 + s * 2, E, HD, r * 1.9, N);
      const snap = al > 0.4 ? Math.pow(Math.max(0, Math.sin(time * 8.5 + c.seed + s * 1.7)), 8) : 0,
        open = 0.16 + 0.42 * al - 0.5 * snap * al + 0.06 * Math.sin(time * 0.9 + c.seed + s);
      D.copy(HD).sub(E).normalize();
      HG.crossVectors(D, N).normalize();
      for (let q = 0; q < 2; q++) {
        B.copy(D)
          .applyAxisAngle(HG, (q ? -1 : 1) * open)
          .multiplyScalar((q ? 0.62 : 0.8) * r * (1 + 0.2 * al))
          .add(HD);
        boneM(rig.fin, ci * 4 + s * 2 + q, HD, B, r * (q ? 0.85 : 1.1), HG);
      }
    }
  });
  if (!dirty) return;
  for (const m of [rig.body, rig.glow, rig.bone, rig.tib, rig.fin]) m.instanceMatrix.needsUpdate = true;
  if (rig.glow.instanceColor) rig.glow.instanceColor.needsUpdate = true;
}
