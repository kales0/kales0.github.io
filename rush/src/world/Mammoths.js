// THE MAMMOTHS OF MIRROR LAKE, WALKING (round 18). The owner, 14 December: "mammoths are animated like shit they are not even
// trying to walk ot move like animals". What it replaced: each was a rigid model slid across the lake on the race clock and turned
// to face its way (a `_mover` in Extras.js), six legs and nothing in it moving.
//
// Now each walks as an elephant walks (the nearest living animal; reference footage read frame by frame, in
// issues/reports/e4-mammoths.md and docs/shared/animals.md):
// - A LATERAL-SEQUENCE WALK: left hind, left fore a quarter of a stride later, right hind, right fore. How long a foot stays down
//   (the duty factor) and how long the stride is go by how fast the beast is going for its size (the Froude number): at a stroll
//   three feet are down most of the time, a foot down three quarters of the stride; walking hard, a little over half.
// - FEET THAT STAY WHERE THEY ARE PUT: a foot on the ice is held at its place in the world (its turn too) until the gait lifts it;
//   in the air it goes from where it left the ice to where it will land (a little under half a stance ahead of its hip, along the
//   way the beast is really moving). The stride is driven by how far the beast has really gone and turned, so nothing slides; a
//   foot the body has swung away from (turning round) is stepped out of turn, and never more than two feet are off the ice.
//   It comes round at each end of its crossing no faster than TURN radians a second, stepping round as it goes.
// - A foot left behind the hip lifts its heel, the sole turning about its front edge, before it leaves the ice. The legs are
//   solved to the feet: each a column of three bones (upper, lower, foot) whose knee bends forward on the hind leg and whose
//   elbow bends back on the foreleg.
// - The FORELEG in the air folds at the wrist first, the foot hanging behind with its sole turned back, then swings forward and
//   is set down flat; the HIND foot comes up heel first and swings low.
// - THE BODY rides on the legs: its shoulders and hips sink as far as the legs on the ice need (a straight leg further from
//   under its hip holds it lower), it rolls a little toward the side whose feet are down and pitches with the girdles. The coat's
//   skirt swings a beat behind it.
// - The head nods with each forefoot that lands and swings a little; the trunk swings as a pendulum behind the head, its tip last;
//   the tail swings once a stride, late; the ears move with the steps and now and then flap. Near the camera the head turns to
//   look. Each of the herd walks to its own path and size, so they are out of step; the calf, smaller, takes quicker steps.
//
// HOW IT IS DRAWN: the whole herd is ONE instanced mesh (and one for the tusks' light): the model of props/mammoth.js with two bone
// numbers and a weight on every vertex; the bones' matrices for every beast are written each frame into a small float texture
// (three texels a bone, a row a beast) and the vertex shader skins with them. The same two draws the rigid movers were; from 300 m
// the whole herd is drawn in the far shape (a third of the triangles; the movers had none). Everything
// moves by the race clock (the one the physics reads for where they are: what you hit is what you see) and the world's clock; a
// frame's length never changes what is done.
import { DataTexture, Euler, FloatType, Group, InstancedMesh, Matrix4, NearestFilter, RGBAFormat, Vector3 } from 'three';
import { mammothRig, MB, LEGS, NECK, SKIRT_PIVOT, EARS, TAIL, trunkAt } from './props/mammoth.js';
import { applyWindows, surfaceKey } from '../render/SurfaceTex.js';

const TAU = Math.PI * 2,
  clamp = (x, a, b) => (x < a ? a : x > b ? b : x),
  frac = (x) => x - Math.floor(x),
  sstep = (x) => {
    x = clamp(x, 0, 1);
    return x * x * (3 - 2 * x);
  },
  ease = (k, dt) => 1 - Math.exp(-k * dt); // (a share of the way to a target per frame, by the clock)

// The lift-off of each foot in the stride (lateral sequence: LH, LF, RH, RF), in the order of LEGS (LF, RF, LH, RH).
const LIFT = [0.25, 0.75, 0, 0.5],
  HIP_H = 1.31, // (hip height, model units: what the stride is measured in)
  CROUCH = 0.025, // (standing, the legs are a hair short of straight: room for the solver)
  AHEAD = 0.42, // (the share of a stance a foot is set down ahead of its hip)
  TOE = 0.2, // (from the middle of the sole to its front edge, the line a heel lifts about)
  HEEL = 1.0, // (the most a heel lifts, radians)
  TURN = 0.75, // (the fastest it comes round, radians a second)
  REACH = 0.55; // (a foot on the ice further than this from under its hip (model units), and further than its stride leaves it, is stepped at once)

// ── the vertex shader's part ─────────────────────────────────────────────────────────────────────────────────────────────────
const HEAD = `
  attribute vec2 aBone;
  attribute float aBw;
  uniform highp sampler2D uMamRig;
  mat4 mamBone(float b) {
    int x = int(b + 0.5) * 3;
    vec4 r0 = texelFetch(uMamRig, ivec2(x, gl_InstanceID), 0);
    vec4 r1 = texelFetch(uMamRig, ivec2(x + 1, gl_InstanceID), 0);
    vec4 r2 = texelFetch(uMamRig, ivec2(x + 2, gl_InstanceID), 0);
    return mat4(r0.x, r1.x, r2.x, 0.0, r0.y, r1.y, r2.y, 0.0, r0.z, r1.z, r2.z, 0.0, r0.w, r1.w, r2.w, 1.0);
  }
  mat4 mamSkin() {
    if (aBone.x == aBone.y) return mamBone(aBone.x);
    return mamBone(aBone.x) * aBw + mamBone(aBone.y) * (1.0 - aBw);
  }`;
function skinShader(sh, tex, lit) {
  sh.uniforms.uMamRig = tex;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD);
  if (lit)
    sh.vertexShader = sh.vertexShader
      .replace(
        '#include <beginnormal_vertex>',
        `mat4 mamSk = mamSkin();
        #include <beginnormal_vertex>
        objectNormal = mat3(mamSk) * objectNormal;`,
      )
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed = (mamSk * vec4(transformed, 1.0)).xyz;`);
  else
    sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed = (mamSkin() * vec4(transformed, 1.0)).xyz;`);
}

// ── scratch ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const M = new Matrix4(),
  T1 = new Matrix4(),
  T2 = new Matrix4(),
  R1 = new Matrix4(),
  BODY = new Matrix4(),
  HEADM = new Matrix4(),
  IM = new Matrix4(),
  V = new Vector3(),
  H = new Vector3(),
  A = new Vector3(),
  E = new Vector3(),
  D = new Vector3(),
  P = new Vector3(),
  BX = new Vector3(),
  BZ = new Vector3(),
  X = new Vector3(),
  Y = new Vector3(),
  Z = new Vector3();

/** A bone turned about a point: `out` = parent · T(p) · R · T(−p). */
function about(out, parent, p, rot) {
  T1.makeTranslation(p[0], p[1], p[2]);
  T2.makeTranslation(-p[0], -p[1], -p[2]);
  return out.multiplyMatrices(parent, T1).multiply(rot).multiply(T2);
}
/** A turn about X, then Y, then Z (R1 = Rz · Ry · Rx). */
const _e = new Euler(),
  rot = (x, y, z) => R1.makeRotationFromEuler(_e.set(x, y, z, 'ZYX'));

/** A bone whose rest is straight up from `rest` (a joint at the bottom of it): posed with its bottom at `at`, its top toward `top`, its X as near `side` as that allows. */
function column(out, rest, at, top, side) {
  Y.copy(top).sub(at).normalize();
  X.copy(side).addScaledVector(Y, -side.dot(Y)).normalize();
  Z.crossVectors(X, Y);
  out.makeBasis(X, Y, Z);
  V.set(rest[0], rest[1], rest[2]).applyMatrix4(out);
  out.setPosition(at.x - V.x, at.y - V.y, at.z - V.z);
  return out;
}

/**
 * Called once the world is built (Extras.js `extrasLife`). `list`: [{ o, f, sc }] the mammoth obstacles of the lap and their frames;
 * `base`: the kit's surface where the model's colours do not say.
 */
export function mammothsSetup(S, list, base) {
  if (!list.length) return;
  const n = list.length,
    t = S.track;
  // the model, near and far, skinned (the far one as PropDef makes a far version: small parts left out)
  const near = mammothRig(base, false);
  near.solid.computeBoundingSphere();
  const R0 = near.solid.boundingSphere.radius,
    far = mammothRig(base, true, { min: R0 * 0.05, thin: R0 * 0.012 });
  for (const G of [near.solid, near.glow, far.solid, far.glow]) {
    G.computeBoundingSphere();
    G.boundingSphere.radius *= 1.25; // (the legs and trunk reach out of the rest pose's sphere)
  }
  // the bones' texture: three texels a bone, a row a beast
  const W = MB.N * 3,
    data = new Float32Array(W * n * 4),
    tex = new DataTexture(data, W, n, RGBAFormat, FloatType);
  tex.magFilter = tex.minFilter = NearestFilter;
  tex.needsUpdate = true;
  const uTex = { value: tex };
  // the materials: the props' own, with the skinning put in (the lit one keeps its grain and the shadow system's hook)
  const mat = S.propMat.clone();
  if (S.gfx && S.gfx.register) S.gfx.register(mat);
  S._grain(mat, null, (sh) => skinShader(sh, uTex, true));
  mat.customProgramCacheKey = () => 'mammoth:surf' + surfaceKey() + (mat.defines && mat.defines.USE_CSM ? ':csm' : '');
  const gmat = S.glowMat.clone();
  gmat.onBeforeCompile = (sh) => {
    applyWindows(sh);
    skinShader(sh, uTex, false);
  };
  gmat.customProgramCacheKey = () => 'mammoth:win';
  const body = new InstancedMesh(near.solid, mat, n),
    glow = new InstancedMesh(near.glow, gmat, n);
  for (const m of [body, glow]) {
    m.name = 'x_mammoth';
    m.castShadow = false; // (as the movers were)
    m.receiveShadow = true;
    S.group.add(m);
  }
  glow.receiveShadow = false;
  const herd = list.map((x, i) => ({
    o: x.o,
    f: x.f,
    r: x.sc,
    a: null,
    psi: 0,
    phi: 0.37 * i + 0.13, // (where in its stride each starts: no two in step)
    v: 0, // (ground speed, m/s, smoothed)
    vx: 0,
    vz: 0, // (its velocity on the lake, frame coordinates)
    seed: i * 2.39 + 0.7,
    feet: LEGS.map(() => ({ x: 0, z: 0, yaw: 0, sw: false, lx: 0, lz: 0, lyaw: 0, s: 0, p: 0, off: 0, heel: 0, h0: 0, out: 0 })),
    dropF: 0,
    dropH: 0,
    hy: 0,
    hp: 0, // (the head's turn and nod toward what it looks at)
    init: false,
  }));
  let last = null,
    wlast = null;
  const tick = (grp, wtime) => {
    const time = t.time,
      dt = last === null ? 0 : clamp(time - last, 0, 0.1),
      wdt = wlast === null ? 0 : clamp(wtime - wlast, 0, 0.1);
    last = time;
    wlast = wtime;
    const cam = S.gfx && S.gfx.camera ? S.gfx.camera.position : null;
    let nearest = 1e9;
    herd.forEach((c, ci) => {
      pose(c, ci, dt, wtime, wdt, cam);
      if (cam) nearest = Math.min(nearest, cam.distanceTo(V.set(c.px, c.py, c.pz)));
    });
    // near or far shape for the whole herd (they walk together): the far one from 300 m
    const want = nearest < 300 ? near : far;
    if (body.geometry !== want.solid) {
      body.geometry = want.solid;
      glow.geometry = want.glow;
    }
    body.instanceMatrix.needsUpdate = glow.instanceMatrix.needsUpdate = true;
    body.computeBoundingSphere();
    glow.computeBoundingSphere();
    tex.needsUpdate = true;
  };

  // ── one beast, one frame ──
  const pose = (c, ci, dt, wtime, wdt, cam) => {
    const f = c.f,
      R = f.r,
      N = f.n,
      Tt = f.t,
      r = c.r,
      a = t.obstacleA(c.o),
      // (it faces across the road the way it walks and comes about through "toward the cars" at each end, as the rigid model did;
      //  but a beast of that weight cannot spin: it comes round no faster than TURN radians a second, stepping round as it goes)
      want = (clamp(t.obstacleV(c.o) * 3.5, -1, 1) * Math.PI) / 2;
    if (!c.init) {
      c.a = a;
      c.psi = want;
    }
    const da = a - c.a,
      dpsi = clamp(want - c.psi, -TURN * dt, TURN * dt);
    c.a = a;
    c.psi += dpsi;
    // its velocity on the lake (frame coordinates: x along R, z along −T), smoothed
    if (dt > 0) {
      const k = ease(6, dt);
      c.vx += (da / dt - c.vx) * k;
      c.vz += (0 - c.vz) * k;
      c.v = Math.hypot(c.vx, c.vz);
    }
    // THE GAIT, by its size: Froude number, duty factor and stride (model units; metres are r times these)
    const hipM = HIP_H * r,
      fr = (c.v * c.v) / (9.81 * hipM),
      sq = Math.sqrt(fr),
      DF = clamp(0.76 - 0.36 * sq, 0.52, 0.76),
      stride = Math.max(0.9, Math.min(1 + 1.4 * sq, 0.75 / DF)) * HIP_H, // (stride, model units; the stance never sweeps more than 0.75 hip heights: a leg about 20 degrees ahead of its hip at most, 27 behind)
      SW = 1 - DF,
      turnM = Math.abs(dpsi) * 1.0; // (turning steps the feet round: a little further than the feet's circle goes, in model units)
    c.phi += (Math.abs(da) / r + turnM) / stride;
    const rate = dt > 0 ? (Math.abs(da) / r / dt + turnM / dt) / stride : 0; // (strides a second)
    c.rate = c.rate === undefined ? rate : c.rate + (rate - c.rate) * ease(4, dt);
    const mv = clamp(c.rate * 2.2, 0, 1); // (how much it is walking: 0 standing)
    // where it is and which way it faces (frame coordinates)
    const sp = Math.sin(c.psi),
      cp = Math.cos(c.psi);
    // (model X, its left: (cos ψ, −sin ψ); model Z, its nose: (sin ψ, cos ψ))
    const toFrame = (mx, mz, out) => {
      out[0] = a + r * (mx * cp + mz * sp);
      out[1] = r * (-mx * sp + mz * cp);
      return out;
    };
    const toModel = (fx, fz, out) => {
      const dx = (fx - a) / r,
        dz = fz / r;
      out[0] = dx * cp - dz * sp;
      out[1] = dx * sp + dz * cp;
      return out;
    };
    // (half the stance ahead of the hip, along the way it is really going: where a foot in the air will come down; model units)
    // (a foot comes down a little under half its stance ahead of the hip and leaves the rest behind it, heel first: as the footage shows)
    const most = DF * stride * r * AHEAD,
      lead = c.rate > 1e-3 ? (DF * AHEAD) / c.rate : 0,
      leadX = clamp(c.vx * lead, -most, most),
      leadZ = clamp(c.vz * lead, -most, most);
    const q = [0, 0],
      reach = Math.max(REACH, (1 - AHEAD) * DF * stride + 0.15); // (further than a stride ever leaves a foot, and a margin)
    let up = 0;
    for (const ft of c.feet) if (ft.sw) up++;
    // THE FEET
    c.feet.forEach((ft, j) => {
      const L = LEGS[j];
      // (a foot that had to step out of turn keeps its own place in the stride for a while, and comes back into the walk's order
      //  gently while it is on the ice)
      if (!ft.sw && ft.off) ft.off = Math.abs(ft.off) < 0.3 * dt ? 0 : ft.off - Math.sign(ft.off) * 0.3 * dt;
      let p = frac(c.phi - LIFT[j] - ft.off);
      toFrame(L.x, L.z, q);
      const tx = q[0] + leadX,
        tz = q[1] + leadZ;
      if (!c.init) {
        // standing where it is, each foot down where the stride puts it (one that would be in the air waits on the ice)
        ft.x = q[0];
        ft.z = q[1];
        ft.yaw = c.psi;
        ft.sw = false;
        ft.p = p;
        return;
      }
      let wrapped = p < ft.p - 0.5; // (the stride came round to this foot's lift-off)
      // A FOOT LEFT OUT OF REACH (turning round, the body has swung away from it) is stepped now, out of turn, if no more than one
      // other foot is in the air: an animal steps round as it turns, it does not drag a foot
      if (!ft.sw && !wrapped && up < 2 && mv > 0.02 && (Math.hypot(ft.x - q[0], ft.z - q[1]) > reach * r || ft.out > 0.03)) {
        ft.off = frac(ft.off + p + 0.5) - 0.5;
        p = 0;
        wrapped = true;
      }
      // (never three feet off the ice at once: a foot whose turn it is waits until one is down)
      if (!ft.sw && wrapped && up >= 2) {
        ft.pend = true;
        wrapped = false;
      } else if (!ft.sw && ft.pend && !wrapped && up < 2) {
        ft.off = frac(ft.off + p + 0.5) - 0.5;
        p = 0;
        wrapped = true;
      }
      if (wrapped) {
        ft.pend = false;
        if (!ft.sw) up++;
      }
      ft.p = p;
      let lifted = false;
      if (!ft.sw && wrapped && mv > 0.02) {
        lifted = true;
        ft.h0 = ft.heel || 0; // (the heel as it was when the foot left the ice: the swing starts from there)
        ft.sw = true;
        ft.lx = ft.x;
        ft.lz = ft.z;
        ft.lyaw = ft.yaw;
      }
      if (ft.sw) {
        const s = clamp(p / SW, 0, 1);
        ft.s = s;
        if (p >= SW || (wrapped && !lifted)) {
          // touch-down: it stays here now
          ft.sw = false;
          ft.heel = 0;
          ft.x = tx;
          ft.z = tz;
          ft.yaw = c.psi;
        } else {
          const h = L.fore ? sstep((s - 0.1) / 0.85) : sstep((s - 0.04) / 0.88);
          ft.x = ft.lx + (tx - ft.lx) * h;
          ft.z = ft.lz + (tz - ft.lz) * h;
          ft.yaw = ft.lyaw + (c.psi - ft.lyaw) * h;
        }
      }
      // (a foot left far behind, by a jump of the clock: put back under its hip)
      if (!ft.sw && Math.hypot(ft.x - q[0], ft.z - q[1]) > 0.9 * r) {
        ft.x = q[0];
        ft.z = q[1];
        ft.yaw = c.psi;
      }
    });
    c.init = true;
    // THE BODY rides on the feet that are down: each girdle as low as its most stretched leg on the ice needs (a straight leg
    // further from under its hip holds the hip lower); it settles at once and rises gently
    let needF = CROUCH,
      needH = CROUCH;
    const fm = [0, 0];
    c.feet.forEach((ft, j) => {
      const L = LEGS[j];
      if (ft.sw && ft.s < 0.8) return;
      toModel(ft.x, ft.z, fm);
      const dh = Math.hypot(fm[0] - L.x, fm[1] - L.z),
        len = L.hip - L.ankle,
        // (a foot behind its hip lifts its heel rather than pull the hip down: up to about a foot's height of reach)
        drop = len - Math.sqrt(Math.max(0, (len * 0.995) ** 2 - dh * dh)) + CROUCH * 0.5 - (fm[1] < L.z ? 0.14 : 0);
      if (L.fore) needF = Math.max(needF, drop);
      else needH = Math.max(needH, drop);
    });
    needF = Math.min(needF, 0.14); // (never more of a crouch than this: a foot still out of reach is stepped, above)
    needH = Math.min(needH, 0.14);
    const kd = ease(7, dt);
    c.dropF = needF > c.dropF ? needF : c.dropF + (needF - c.dropF) * kd;
    c.dropH = needH > c.dropH ? needH : c.dropH + (needH - c.dropH) * kd;
    // roll: the side with a foot in the air sags; the shoulders a little side to side
    let roll = 0,
      yaw = 0;
    c.feet.forEach((ft, j) => {
      if (!ft.sw) return;
      const b = Math.sin(Math.PI * ft.s),
        side = Math.sign(LEGS[j].x);
      roll -= side * b * (LEGS[j].fore ? 0.016 : 0.022);
      if (LEGS[j].fore) yaw -= side * b * 0.012;
    });
    const breathe = Math.sin(wtime * 1.3 + c.seed);
    c.roll = c.roll === undefined ? roll : c.roll + (roll - c.roll) * ease(10, dt);
    const pitch = Math.atan2(c.dropF - c.dropH, LEGS[0].z - LEGS[2].z),
      sink = (c.dropF + c.dropH) / 2,
      PIV = [0, 1.25, -0.12];
    rot(pitch, yaw, c.roll);
    about(BODY, IM.identity(), PIV, R1);
    BODY.premultiply(M.makeTranslation(0, -sink + 0.006 * breathe, 0));
    put(ci, MB.BODY, BODY);
    // the skirt: it swings a beat behind the body (follow-through), and fore and aft with the steps
    c.sk = c.sk === undefined ? 0 : c.sk + (-c.roll * 1.6 - c.sk) * ease(4, dt);
    rot(0.02 * Math.sin(c.phi * 2 * TAU - 1.3) * mv, 0, c.sk);
    put(ci, MB.SKIRT, about(M, BODY, SKIRT_PIVOT, R1));
    // THE HEAD: it looks about, and at the camera when it is near and ahead; it nods as each forefoot lands and swings with the stride
    let look = 0.25 * Math.sin(wtime * 0.23 + c.seed) + 0.1 * Math.sin(wtime * 0.61 + c.seed * 2),
      lookP = 0;
    if (cam) {
      const fx = f.p.x + R.x * a,
        fy = f.p.y + R.y * a,
        fz = f.p.z + R.z * a;
      const dx = cam.x - fx,
        dy = cam.y - fy,
        dz = cam.z - fz,
        // the camera in frame coordinates, then in the beast's own
        u = dx * R.x + dy * R.y + dz * R.z,
        w = -(dx * Tt.x + dy * Tt.y + dz * Tt.z),
        lx = u * cp - w * sp,
        lz = u * sp + w * cp,
        dist = Math.hypot(dx, dy, dz);
      if (dist < 160 * (r / 6) + 60 && lz > -0.2 * Math.abs(lx)) {
        const k = clamp((160 * (r / 6) + 60 - dist) / 60, 0, 1);
        look += (clamp(Math.atan2(lx, lz), -0.5, 0.5) - look) * k;
        lookP = -0.12 * k;
      }
      c.px = fx;
      c.py = fy;
      c.pz = fz;
    }
    c.hy += (look - c.hy) * ease(1.8, wdt);
    c.hp += (lookP - c.hp) * ease(1.8, wdt);
    const ph = c.phi * TAU,
      landF = ph - TAU * (0.25 + SW + 0.04), // (just after a forefoot lands)
      nod = 0.05 * Math.cos(2 * landF) * mv + 0.012 * breathe,
      hsw = 0.05 * Math.sin(ph - 1.2) * mv;
    rot(nod + c.hp - pitch * 0.6, c.hy + hsw - yaw, -c.roll * 0.5);
    about(HEADM, BODY, NECK, R1);
    put(ci, MB.HEAD, HEADM);
    // THE TRUNK: a pendulum hung from the face, each bone a little behind the one above (the tip last)
    M.copy(HEADM);
    for (let i = 0; i < 4; i++) {
      const lag = ph - 1.6 - i * 0.7,
        side = (0.05 + 0.02 * i) * Math.sin(lag) * mv + 0.035 * Math.sin(wtime * 0.7 + c.seed - i * 0.6) * (1 - 0.6 * mv) - (i ? 0 : 0.6 * hsw),
        fore = (0.035 + 0.01 * i) * Math.cos(2 * (landF - 0.6 - i * 0.6)) * mv + 0.03 * Math.sin(wtime * 0.45 + c.seed + i) - (i ? 0 : 0.5 * nod);
      rot(fore, 0, side);
      about(M, M, trunkAt(i / 4), R1);
      put(ci, MB.TRUNK + i, M);
    }
    // THE TAIL: once a stride, side to side, late; and a swish now and then
    const swish = Math.max(0, Math.sin(wtime * 0.37 + c.seed * 3)) ** 6;
    rot(0.05 * Math.sin(2 * ph) * mv, 0, 0.18 * Math.sin(ph - 2.2) * mv + 0.35 * swish * Math.sin(wtime * 7 + c.seed));
    about(M, BODY, TAIL[0], R1);
    put(ci, MB.TAIL, M);
    rot(0, 0, 0.22 * Math.sin(ph - 3.0) * mv + 0.4 * swish * Math.sin(wtime * 7 - 1.1 + c.seed));
    about(M, M, TAIL[1], R1);
    put(ci, MB.TAIL + 1, M);
    // THE EARS: a little with each step, and now and then a flap
    const flap = Math.max(0, Math.sin(wtime * 0.29 + c.seed * 5)) ** 10;
    for (let k = 0; k < 2; k++) {
      const s = k ? -1 : 1,
        e = 0.05 * Math.sin(2 * ph + k) * mv + 0.55 * flap * (0.5 + 0.5 * Math.sin(wtime * 6 + k * 0.8));
      rot(0, -s * e, 0);
      put(ci, MB.EAR + k, about(M, HEADM, EARS[k], R1));
    }
    // THE LEGS, solved to the feet
    BX.set(1, 0, 0).transformDirection(BODY);
    BZ.set(0, 0, 1).transformDirection(BODY);
    c.feet.forEach((ft, j) => {
      const L = LEGS[j],
        b = MB.LEG + 3 * j,
        Lu = L.hip - L.knee,
        Ll = L.knee - L.ankle;
      toModel(ft.x, ft.z, fm);
      const s = ft.sw ? ft.s : 0,
        h0 = ft.sw ? (ft.h0 || 0) * (1 - sstep(s / 0.3)) : 0, // (the heel it left the ice with, let go of early in the swing)
        lift = ft.sw ? (L.fore ? 0.13 : 0.1) * Math.sin(Math.PI * Math.pow(s, 0.8)) : 0;
      // the foot's pitch in the air: the forefoot folds back at the wrist, sole up, and opens to land flat; the hind foot comes up
      // heel first and swings low
      let fold = ft.sw
        ? Math.max(
            L.fore
              ? 1.25 * Math.sin(Math.PI * clamp(s / 0.78, 0, 1)) ** 1.2 - 0.12 * Math.sin(Math.PI * clamp((s - 0.78) / 0.22, 0, 1))
              : 0.75 * Math.sin(Math.PI * clamp(s / 0.75, 0, 1)) - 0.08 * Math.sin(Math.PI * clamp((s - 0.75) / 0.25, 0, 1)),
            h0,
          )
        : 0;
      H.set(L.x, L.hip, L.z).applyMatrix4(BODY);
      A.set(fm[0], L.ankle + lift, fm[1]);
      const most = (Lu + Ll) * 0.999,
        least = Math.abs(Lu - Ll) + 0.05;
      // ON THE ICE, a foot the hip has left behind lifts its heel, the sole turning about its front edge (the ankle rises and comes forward)
      const heelAt = (th, out) => {
        const cs = Math.cos(th),
          sn = Math.sin(th);
        return out.set(fm[0], L.ankle * cs + TOE * sn, fm[1] + TOE + L.ankle * sn - TOE * cs);
      };
      if (!ft.sw && fm[1] < L.z + 0.05 && A.distanceTo(H) > most) {
        let lo = 0,
          hi = HEEL;
        for (let it = 0; it < 10; it++) {
          const m = (lo + hi) / 2;
          if (heelAt(m, E).distanceTo(H) > most) lo = m;
          else hi = m;
        }
        ft.heel = hi;
        heelAt(hi, A);
        fold = hi;
      } else if (!ft.sw) ft.heel = 0;
      if (ft.sw && h0 > 0) {
        // (in the air the foot turns about the ankle: carried on from where the lifted heel had put the ankle)
        heelAt(h0, E);
        A.x += E.x - fm[0];
        A.y += E.y - L.ankle;
        A.z += E.z - fm[1];
      }
      D.copy(A).sub(H);
      let dl = D.length();
      ft.out = ft.sw ? 0 : dl - most; // (a foot on the ice it cannot reach is stepped next frame: see the feet, above)
      if (!ft.sw) c.short = Math.max(c.short || 0, dl - most); // (for the review tools: how far a foot on the ice was out of reach, model units)
      if (dl > most) {
        A.copy(H).addScaledVector(D, most / dl);
        dl = most;
      } else if (dl < least) dl = least;
      D.normalize();
      // the bend: the knee forward on a hind leg, the elbow back on a foreleg
      P.copy(BZ).multiplyScalar(L.fore ? -1 : 1);
      P.addScaledVector(D, -P.dot(D)).normalize();
      const x = (Lu * Lu - Ll * Ll + dl * dl) / (2 * dl),
        y = Math.sqrt(Math.max(0, Lu * Lu - x * x));
      E.copy(H).addScaledVector(D, x).addScaledVector(P, y);
      put(ci, b, column(M, [L.x, L.knee, L.z], E, H, BX));
      put(ci, b + 1, column(M, [L.x, L.ankle, L.z], A, E, BX));
      // the foot: flat on the ice as it was put down (its own turn, held while it is down), pitched in the air
      M.copy(rot(fold, ft.yaw - c.psi, 0));
      V.set(L.x, L.ankle, L.z).applyMatrix4(M);
      put(ci, b + 2, M.setPosition(A.x - V.x, A.y - V.y, A.z - V.z));
    });
    // WHERE IT IS: on the lake, facing its way, its size
    const fx = f.p.x + R.x * a,
      fy = f.p.y + R.y * a,
      fz = f.p.z + R.z * a;
    X.copy(R).multiplyScalar(cp).addScaledVector(Tt, sp); // (model X, its left: R cos ψ + T sin ψ)
    Z.copy(R).multiplyScalar(sp).addScaledVector(Tt, -cp); // (model Z, its nose: R sin ψ − T cos ψ)
    M.makeBasis(X.multiplyScalar(r), Y.copy(N).multiplyScalar(r), Z.multiplyScalar(r)).setPosition(fx, fy, fz);
    body.setMatrixAt(ci, M);
    glow.setMatrixAt(ci, M);
    c.px = fx;
    c.py = fy;
    c.pz = fz;
  };
  const put = (ci, b, m) => {
    const e = m.elements,
      o = (ci * W + b * 3) * 4;
    data[o] = e[0];
    data[o + 1] = e[4];
    data[o + 2] = e[8];
    data[o + 3] = e[12];
    data[o + 4] = e[1];
    data[o + 5] = e[5];
    data[o + 6] = e[9];
    data[o + 7] = e[13];
    data[o + 8] = e[2];
    data[o + 9] = e[6];
    data[o + 10] = e[10];
    data[o + 11] = e[14];
  };
  // posed once now (so the first frame drawn is right), then every frame with the world's movers
  tick(null, 0);
  const grp = new Group();
  S.movers.push({ grp, fn: tick });
  S._mammoths = { herd, body, glow, tex, near, far }; // (for the review tools)
}
