// THE YETI OF THE AURORA HELIX, ALIVE (round 19). The owner, 14 December: "you keep giving me animals that are basically statues".
// What it replaced: the body and two arms of a `_flyer` (the parts of a bird): the whole model hopped 1.2 m into the air and
// back, turned a quarter radian each way, and its two arms, rigid from shoulder to claw, flapped up and down on the wing hinge.
//
// Now it moves as a great ape (the nearest living animal; reference read frame by frame and the measured chest beat of mountain
// gorillas, in issues/reports/a2-frostbite.md and docs/shared/animals.md), at its own size: it stands about 48 m tall, so
// everything a gorilla does takes about five times as long (times go as the square root of size):
// - STANDING, it shifts its weight from foot to foot, its hips swaying over the foot that takes it and rolling a little, the
//   knees taking it; it breathes (the chest rises and the shoulders with it); its long arms hang near its knees and swing a
//   little; its head follows the cars on the road (and looks about when there are none near).
// - THE DISPLAY, every half minute or so: it rises up on its legs, the chest out, brings both cupped hands to its chest and
//   beats it, the hands in turn, eight beats at about two and a half a second (a gorilla's are 0.65 s, eight beats, 13.7 a
//   second); throws both arms up over its head with its head back, roaring; then lifts a foot high and stamps it down, the body
//   dropping onto the knees with the blow, and lets its arms fall.
// - Its feet stay where they stand (the legs are solved to them, knees forward); a lifted foot tips toe-down.
//
// HOW IT IS DRAWN: ONE mesh for the body and both arms (and one for the light of its eyes), skinned in the vertex shader by
// fourteen bones whose matrices are set each frame from here (a uniform array); its shadow is drawn by a depth material
// skinned the same way. Everything by the world's clock.
import { Euler, Matrix4, Mesh, MeshDepthMaterial, Quaternion, RGBADepthPacking, Vector3, BufferGeometry, BufferAttribute } from 'three';
import { applyWindows, surfaceKey } from '../render/SurfaceTex.js';

// The bones (+X is its LEFT, +Z its front; model units, drawn 2.2 times): pelvis, spine, chest, head, left upper arm, left
// forearm (and hand), right upper arm, right forearm, left thigh, shin, foot, right thigh, shin, foot.
export const YB = {
  PELVIS: 0,
  SPINE: 1,
  CHEST: 2,
  HEAD: 3,
  ARM_L: 4,
  FORE_L: 5,
  ARM_R: 6,
  FORE_R: 7,
  THIGH_L: 8,
  SHIN_L: 9,
  FOOT_L: 10,
  THIGH_R: 11,
  SHIN_R: 12,
  FOOT_R: 13,
  N: 14,
};
// the joints, in the rest pose (the model as built)
export const YJ = {
  hip: [2.3, 7.2, -0.2],
  knee: [2.7, 3.6, 0.6],
  ankle: [2.5, 0.9, 0.1],
  waist: [0, 8.6, 0],
  chest: [0, 12.4, -0.3],
  neck: [0, 15.6, 0.4],
  shoulder: [3.3, 13.8, 0], // (the arm's hinge: the arm is built about it, out along +X)
  elbow: [4.6, -1.6, 0.6], // (in the arm's own space, from the shoulder)
  hand: [8.0, 2.4, 1.3], // (the middle of the hand, ditto)
};
const sstep = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
// the weights the builder uses (in the model's space, the arms in their own)
export const YW = {
  // the trunk: the pelvis's below the waist, the spine's to the chest, the chest's above, eased between
  torso: (x, y) => (y < 9.6 ? [YB.SPINE, YB.PELVIS, sstep((y - 7.6) / 2)] : [YB.CHEST, YB.SPINE, sstep((y - 11.2) / 2)]),
  pelvis: () => [YB.PELVIS, YB.PELVIS, 1],
  chest: () => [YB.CHEST, YB.CHEST, 1],
  head: () => [YB.HEAD, YB.HEAD, 1],
  // a leg: the thigh above the knee, the shin to the ankle, the foot below, eased across each joint
  leg: (x, y) => {
    const b = x > 0 ? YB.THIGH_L : YB.THIGH_R;
    if (y > YJ.knee[1] + 0.6) return [b, b, 1];
    if (y > YJ.knee[1] - 0.6) return [b, b + 1, sstep((y - (YJ.knee[1] - 0.6)) / 1.2)];
    if (y > YJ.ankle[1] + 0.5) return [b + 1, b + 1, 1];
    if (y > YJ.ankle[1] - 0.2) return [b + 1, b + 2, sstep((y - (YJ.ankle[1] - 0.2)) / 0.7)];
    return [b + 2, b + 2, 1];
  },
  // the arm (built as the left one, in its own space): the upper arm or the forearm, by which is nearer, eased at the elbow
  arm: (x, y, z) => {
    const seg = (a, b) => {
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        dz = b[2] - a[2],
        t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz)));
      return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t);
    };
    const du = seg([0, 0, 0], YJ.elbow),
      df = seg(YJ.elbow, [8.75, 5.0, 1.5]);
    return [YB.ARM_L, YB.FORE_L, 1 - sstep((du - df) / 1.6 + 0.5)];
  },
};

/** Tag a built geometry: `parts` [first vertex, one past the last, weights]. */
export function yetiSkin(geo, parts) {
  const P = geo.attributes.position,
    n = P.count,
    B = new Float32Array(n * 2),
    W = new Float32Array(n);
  W.fill(1);
  for (const [v0, v1, fn] of parts)
    for (let v = v0; v < Math.min(v1, n); v++) {
      const [a, b, w] = fn(P.getX(v), P.getY(v), P.getZ(v));
      B[v * 2] = a;
      B[v * 2 + 1] = b;
      W[v] = w;
    }
  geo.setAttribute('aBone', new BufferAttribute(B, 2));
  geo.setAttribute('aBw', new BufferAttribute(W, 1));
  return geo;
}
/** The body and both arms as one geometry: the arm (tagged, built as the left one about its hinge) put at each shoulder, the right one mirrored. */
export function yetiMerge(body, arm) {
  const L = arm.clone(),
    R = arm.clone(),
    [sx, sy, sz] = YJ.shoulder;
  L.translate(sx, sy, sz);
  R.scale(-1, 1, 1);
  R.translate(-sx, sy, sz);
  // (the mirrored arm: its faces turned back the right way round, and its bones the right arm's)
  const ix = R.index.array;
  for (let i = 0; i < ix.length; i += 3) {
    const t = ix[i + 1];
    ix[i + 1] = ix[i + 2];
    ix[i + 2] = t;
  }
  const rb = R.attributes.aBone.array;
  for (let i = 0; i < rb.length; i++) rb[i] += YB.ARM_R - YB.ARM_L;
  const parts = [body, L, R],
    out = new BufferGeometry();
  for (const [name, size, T] of [
    ['position', 3, Float32Array],
    ['normal', 3, Float32Array],
    ['color', 3, Float32Array],
    ['aSurf', 1, Uint8Array],
    ['aBone', 2, Float32Array],
    ['aBw', 1, Float32Array],
    ['aDecal', 4, Float32Array],
  ]) {
    if (!parts.some((g) => g.attributes[name])) continue;
    const n = parts.reduce((a, g) => a + g.attributes.position.count, 0),
      A = new T(n * size);
    let o = 0;
    for (const g of parts) {
      const a = g.attributes[name],
        c = g.attributes.position.count;
      if (a) A.set(a.array.subarray(0, c * size), o);
      else if (name === 'aDecal') for (let i = 0; i < c; i++) A[o + i * 4 + 3] = 1; // (not a decal)
      o += c * size;
    }
    out.setAttribute(name, new BufferAttribute(A, size));
  }
  const idx = [];
  let base = 0;
  for (const g of parts) {
    for (const i of g.index.array) idx.push(i + base);
    base += g.attributes.position.count;
  }
  out.setIndex(idx);
  out.computeBoundingSphere();
  out.boundingSphere.radius *= 1.3; // (arms flung up reach out of the rest pose's sphere)
  return out;
}

// ── the shader's part ────────────────────────────────────────────────────────────────────────────────────────────────────────
const HEAD = `
  attribute vec2 aBone;
  attribute float aBw;
  uniform mat4 uYB[${YB.N}];
  mat4 ySkin() {
    int a = int(aBone.x + 0.5), b = int(aBone.y + 0.5);
    mat4 A = uYB[0], B = uYB[0];
    for (int i = 0; i < ${YB.N}; i++) { if (i == a) A = uYB[i]; if (i == b) B = uYB[i]; }
    return a == b ? A : A * aBw + B * (1.0 - aBw);
  }`;
function skinShader(sh, uB, normals) {
  sh.uniforms.uYB = uB;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD);
  if (normals)
    sh.vertexShader = sh.vertexShader.replace(
      '#include <beginnormal_vertex>',
      `mat4 ySk = ySkin();
      #include <beginnormal_vertex>
      objectNormal = mat3(ySk) * objectNormal;`,
    );
  sh.vertexShader = sh.vertexShader.replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>\n transformed = (${normals ? 'ySk' : 'ySkin()'} * vec4(transformed, 1.0)).xyz;`,
  );
}

// ── scratch ──
const A = new Vector3(),
  B = new Vector3(),
  E = new Vector3(),
  Pv = new Vector3(),
  D = new Vector3(),
  Q = new Quaternion(),
  M1 = new Matrix4(),
  M2 = new Matrix4(),
  M3 = new Matrix4(),
  IM = new Matrix4();
/** out = parent · T(p) · R(q) · T(−p) */
function about(out, parent, p, q) {
  M1.makeTranslation(p.x, p.y, p.z);
  M2.makeRotationFromQuaternion(q);
  M3.makeTranslation(-p.x, -p.y, -p.z);
  return out.copy(parent).multiply(M1).multiply(M2).multiply(M3);
}
/** A limb bone: the part that rests from `r0` toward `r1`, put with its joint at `p0` (model space) pointing at `p1`. out = T(p0) · R · T(−r0). */
function limb(out, r0, r1, p0, p1, twist = null) {
  A.set(r1[0] - r0[0], r1[1] - r0[1], r1[2] - r0[2]).normalize();
  B.copy(p1).sub(p0).normalize();
  Q.setFromUnitVectors(A, B);
  if (twist) Q.premultiply(twist);
  M1.makeTranslation(p0.x, p0.y, p0.z);
  M2.makeRotationFromQuaternion(Q);
  M3.makeTranslation(-r0[0], -r0[1], -r0[2]);
  return out.copy(M1).multiply(M2).multiply(M3);
}
/** Two bones of lengths a, b from S reaching for T, the middle joint toward `pole`: → the middle joint (in `E`). */
function ik(S, T, a, b, pole) {
  D.copy(T).sub(S);
  const d = Math.max(Math.abs(a - b) + 0.01, Math.min(a + b - 0.01, D.length()));
  D.normalize();
  const x = (a * a - b * b + d * d) / (2 * d),
    y = Math.sqrt(Math.max(0, a * a - x * x));
  Pv.copy(pole).addScaledVector(D, -pole.dot(D)).normalize();
  return E.copy(S).addScaledVector(D, x).addScaledVector(Pv, y);
}

/**
 * Called from Frostbite.js `skyLife`. `at`: [x, y, z, ry] where it stands and which way it faces; `build()` → { solid, glow } the
 * skinned yeti (body and both arms in one); `scale`: how big it is drawn.
 */
export function yetiSetup(S, at, build, scale = 2.2) {
  const [x0, y0, z0, ry] = at,
    { solid, glow } = build();
  const bones = Array.from({ length: YB.N }, () => new Matrix4()),
    uB = { value: bones };
  const mat = S.propMat.clone();
  if (S.gfx && S.gfx.register) S.gfx.register(mat);
  S._grain(mat, null, (sh) => skinShader(sh, uB, true));
  mat.customProgramCacheKey = () => 'yeti:surf' + surfaceKey() + (mat.defines && mat.defines.USE_CSM ? ':csm' : '');
  const gmat = S.glowMat.clone();
  gmat.onBeforeCompile = (sh) => {
    applyWindows(sh);
    skinShader(sh, uB, false);
  };
  gmat.customProgramCacheKey = () => 'yeti:win';
  const dmat = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  dmat.onBeforeCompile = (sh) => skinShader(sh, uB, false);
  dmat.customProgramCacheKey = () => 'yeti:depth';
  const body = new Mesh(solid, mat);
  body.name = 'yeti';
  body.castShadow = true;
  body.receiveShadow = true;
  body.customDepthMaterial = dmat;
  body.position.set(x0, y0, z0);
  body.rotation.y = ry;
  body.scale.setScalar(scale);
  S.group.add(body);
  let gl = null;
  if (glow && glow.attributes.position.count) {
    gl = new Mesh(glow, gmat);
    gl.name = 'yeti';
    gl.position.copy(body.position);
    gl.rotation.y = ry;
    gl.scale.setScalar(scale);
    S.group.add(gl);
  }

  // ── posing ──
  const pelvis = new Matrix4(),
    spine = new Matrix4(),
    chest = new Matrix4(),
    tmp = new Matrix4(),
    q = new Quaternion(),
    eul = new Euler(0, 0, 0, 'YXZ'),
    WAIST = new Vector3(...YJ.waist),
    CHEST = new Vector3(...YJ.chest),
    NECK = new Vector3(...YJ.neck),
    ANK = new Vector3(),
    el = new Vector3(),
    kn = new Vector3(),
    hip = [new Vector3(), new Vector3()],
    foot = [new Vector3(), new Vector3()],
    sh = new Vector3(),
    hand = new Vector3(),
    pole = new Vector3(),
    cam = new Vector3();
  const qe = (x, y, z) => q.setFromEuler(eul.set(x, y, z, 'YXZ'));
  const UA = Math.hypot(...YJ.elbow),
    FA = Math.hypot(YJ.hand[0] - YJ.elbow[0], YJ.hand[1] - YJ.elbow[1], YJ.hand[2] - YJ.elbow[2]),
    TH = Math.hypot(YJ.knee[0] - YJ.hip[0], YJ.knee[1] - YJ.hip[1], YJ.knee[2] - YJ.hip[2]),
    SH = Math.hypot(YJ.ankle[0] - YJ.knee[0], YJ.ankle[1] - YJ.knee[1], YJ.ankle[2] - YJ.knee[2]);
  // the display's beats, seconds into its cycle (PERIOD): stand, rise, beat, arms up, stamp, stand
  const PERIOD = 30,
    RISE = 11,
    BEAT0 = 12.4,
    BEATS = 8,
    BEAT = 1 / 2.6,
    UP0 = BEAT0 + BEATS * BEAT + 0.2,
    UP1 = UP0 + 3.2,
    STAMP = UP1 + 1.6, // (the moment the foot comes down)
    DOWN = STAMP + 2.5;
  const win = (t, a, b, e = 0.8) => sstep((t - a) / e) * (1 - sstep((t - b) / e)); // (in from a, out from b)
  let look = 0,
    last = null;
  const pose = (t) => {
    const dt = last === null ? 0 : Math.max(0, Math.min(0.1, t - last));
    last = t;
    const c = t % PERIOD,
      cyc = Math.floor(t / PERIOD),
      side = cyc % 2 ? 1 : -1; // (the foot it stamps with, by turns)
    // how much of each posture: up on its legs, hands at the chest, arms over its head
    const risen = win(c, RISE, DOWN - 0.6, 1.2),
      atChest = win(c, RISE + 0.3, UP0, 0.9),
      overhead = win(c, UP0, STAMP - 0.9, 0.7),
      idle = 1 - risen;
    // THE STAMP: the foot lifts (knee up) over 1.2 s and comes down hard; the body drops onto the knees with it and comes up
    const lift = Math.max(0, Math.min(1, (c - (STAMP - 1.4)) / 1.1)) * (c < STAMP ? 1 : 0),
      hit = c >= STAMP ? Math.exp(-(c - STAMP) * 3.2) * Math.min(1, (c - STAMP) * 12) : 0;
    // WEIGHT FROM FOOT TO FOOT (a slow shift, the hips over the foot that takes it), breathing
    const sway = Math.sin((t * Math.PI * 2) / 5.6) * idle + side * 0.8 * sstep((c - (STAMP - 2.2)) / 0.8) * (1 - sstep((c - STAMP - 0.6) / 1));
    const breath = Math.sin((t * Math.PI * 2) / 4.2);
    // the pelvis: over the foot that takes the weight, rolled a little to it, up when risen, down when the foot strikes
    const px = sway * 0.45,
      py = risen * 0.45 - hit * 1.2 - (1 - risen) * 0.15 + Math.abs(sway) * -0.08,
      roll = -sway * 0.05;
    tmp.makeTranslation(px, py, 0);
    about(pelvis, tmp, WAIST, qe(-0.04 * risen + hit * 0.12, 0, roll));
    // the spine and chest: chest out and back when risen, forward with the stamp; breathing
    about(spine, pelvis, WAIST, qe(-0.08 * risen + hit * 0.15 + breath * 0.012, sway * 0.03, -roll * 0.6));
    about(chest, spine, CHEST, qe(-0.1 * risen - overhead * 0.06 + breath * 0.02 + atChest * 0.05, 0, 0));
    bones[YB.PELVIS].copy(pelvis);
    bones[YB.SPINE].copy(spine);
    bones[YB.CHEST].copy(chest);
    // THE HEAD: toward the nearest car (the camera) when one is near, turning in its own time; back for the roar
    let want = Math.sin(t * 0.23) * 0.5 + Math.sin(t * 0.61) * 0.2;
    if (S.gfx && S.gfx.camera) {
      cam.copy(S.gfx.camera.position);
      body.worldToLocal(cam);
      if (Math.hypot(cam.x, cam.z) < 260 / scale) want = Math.max(-0.9, Math.min(0.9, Math.atan2(cam.x, cam.z)));
    }
    look += (want - look) * (1 - Math.exp(-dt * 1.2)); // (it turns its head in its own time, by the clock)
    const hy = look * (1 - overhead),
      hp = -0.35 * overhead - 0.15 * atChest + hit * 0.2 + breath * 0.02;
    about(bones[YB.HEAD], chest, NECK, qe(hp, hy, 0));
    // THE ARMS: each a shoulder, an upper arm and a forearm solved to where its hand is wanted (in the chest's own space)
    for (const k of [1, -1]) {
      const L = k > 0,
        [ax, ay, az] = YJ.shoulder;
      sh.set(ax * k, ay, az);
      // hanging near the knees, swinging a little with the sway
      const hx = 7.0 * k,
        hyy = 5.2,
        hz = 1.4 + sway * 0.4 * k;
      // at the chest: the cupped hand on the breast, and the beats, the hands in turn: each lifts off and strikes
      const n = (c - BEAT0) / BEAT,
        mine = Math.floor(n) % 2 === (L ? 0 : 1),
        f = n - Math.floor(n),
        off = c > BEAT0 && n < BEATS && mine ? Math.sin(f * Math.PI) : 0;
      // (each hand on its own side of the chest, as a gorilla's are: on the breast, not across it)
      const cx = 3.0 * k + off * 0.6 * k,
        cy = 10.6 + off * 0.3,
        cz = 4.7 + off * 2.4;
      // over its head, the fists shaking
      const sh2 = Math.sin(t * 9) * 0.25 * overhead,
        ox = 4.6 * k,
        oy = 23.2 + sh2,
        oz = 1.6;
      const wi = idle * (1 - atChest) * (1 - overhead) + risen * (1 - atChest) * (1 - overhead);
      hand.set(hx * wi + cx * atChest + ox * overhead, hyy * wi + cy * atChest + oy * overhead, hz * wi + cz * atChest + oz * overhead);
      // the elbow out to the side and back (a gorilla's elbows flare when it beats its chest)
      // (the elbow out and back when the arms hang or go up; low and out, under the hand, when the hands are at the chest)
      pole.set(k * (1 - atChest * 0.4), -0.6 + overhead * 0.4 - atChest * 0.6, -0.5 + atChest * 0.3).normalize();
      el.copy(ik(sh, hand, UA, FA, pole));
      const re = [ax * k + YJ.elbow[0] * k, ay + YJ.elbow[1], az + YJ.elbow[2]],
        rh = [ax * k + YJ.hand[0] * k, ay + YJ.hand[1], az + YJ.hand[2]];
      limb(tmp, [ax * k, ay, az], re, sh, el);
      bones[L ? YB.ARM_L : YB.ARM_R].multiplyMatrices(chest, tmp);
      limb(tmp, re, rh, el, hand);
      bones[L ? YB.FORE_L : YB.FORE_R].multiplyMatrices(chest, tmp);
    }
    // THE LEGS: the feet where they stand (the stamping one lifted, knee up, and set down again), the knees forward
    IM.copy(pelvis);
    for (const k of [1, -1]) {
      const L = k > 0,
        b = L ? YB.THIGH_L : YB.THIGH_R,
        st = k === side ? lift : 0;
      hip[L ? 0 : 1].set(YJ.hip[0] * k, YJ.hip[1], YJ.hip[2]).applyMatrix4(IM);
      const ft = foot[L ? 0 : 1].set(YJ.ankle[0] * k, YJ.ankle[1] + Math.sin(st * Math.PI * 0.5) * 3.2, YJ.ankle[2] + st * 1.6);
      pole.set(k * 0.15, 0.1, 1).normalize();
      kn.copy(ik(hip[L ? 0 : 1], ft, TH, SH, pole));
      const rk = [YJ.knee[0] * k, YJ.knee[1], YJ.knee[2]],
        ra = [YJ.ankle[0] * k, YJ.ankle[1], YJ.ankle[2]];
      limb(bones[b], [YJ.hip[0] * k, YJ.hip[1], YJ.hip[2]], rk, hip[L ? 0 : 1], kn);
      limb(bones[b + 1], rk, ra, kn, ft);
      // the foot: carried with the ankle, tipped toe-down while it is up
      tmp.makeTranslation(ft.x - ra[0], ft.y - ra[1], ft.z - ra[2]);
      about(bones[b + 2], tmp, ANK.set(ra[0], ra[1], ra[2]), qe(st * 0.5, 0, 0));
    }
  };
  pose(0);
  const grp = body;
  S.movers.push({
    grp,
    fn: (o, t) => {
      pose(t);
    },
  });
  S._yeti = { body, glow: gl, bones, pose }; // (for the review tools)
  return S._yeti;
}
