// THE LEVIATHANS OF THE WAKE, SWIMMING: the motion of the hundred-metre animal of world/Beasts.js (`leviathan`), in the leads and in
// Breach Bay's show. (The owner, 14 December: animals must move as animals; "you should be finding reference videos and doing
// proper movements".) The model is built with its spine straight along Z (nose +Z, 34 units; the stock ends at -48, the flukes reach
// -55.5); everything here bends it in the vertex shader, so a copy costs no more draws than the rigid one did.
//
// FROM REFERENCE (issues/reports/a4-wake.md has the beats):
// - IN THE LEADS it does what a great whale does at the surface (the same clips e2 stepped for the whale: `Humpback whales in
//   Boston.webm`, `Boston Whale Watch Aug 2009.ogv`, Commons, a quarter second at a time): it comes up at a shallow climb, the blow
//   goes up as the blowholes clear, the back ROLLS forward over the surface (what shows runs back along the body as the animal goes
//   on and down: the head going under while the hump and the spines come up behind it), and the back arches and slides under. On a
//   SOUNDING the back arches higher, the stock comes up and the flukes stand nearly upright, water pouring off them, and slide
//   straight down. Under water it STROKES: up and down, the front two thirds near stiff and the bend growing to the stock, the
//   flukes a quarter beat behind (`Underwater video of melon-headed whales at Palmyra Atoll.webm`, a1), slow for its size (8 s).
//   Its rounds: a breath, then a sounding further on; it turns under water and comes back the other way a little to one side.
//   Lengths are the whale's times 2.3 (the size of the animal against the whale's) and times 1.6 (slower, as a bigger animal is:
//   the time goes as the root of the size).
// - THE BREACH (shows/breach.js; "Best Breaching Humpback Whale Footage from Maui 2025", Domenic Biagini, 98.4-104.2 s stepped at
//   0.25 s): out steep with the flippers coming off its sides; the flippers spread wide as it rises; held up at sixty degrees and
//   ROLLING about its length; it falls over on to its side and back, head end first; the crash runs along it. The show sets the
//   whole animal's place and turn each frame and these uniforms for the bend, the flippers and the flukes (`BREACH`).
import { Vector4 } from 'three';
import { LIFE } from '../SceneryBase.js';

const f = (x) => (+x).toFixed(4);

/** The animal's joints and the swim's table, in its own units (world/Beasts.js `leviathan`). */
export const LEV = {
  ZH: 34.2, // (the nose: the spine is laid out from here; the tusks beyond it ride with the head)
  ZE: -48.2, // (the end of the stock, where the flukes are hinged)
  ZT: -55.5, // (the flukes' tips)
  ZS: 2, // (the stroke's bend starts here and grows to the stock)
  N: 20, // (steps in adding up the spine's angles)
  v: 8.6, // (along its path, in its own units a second: 6.2 m/s at 0.72)
  S0: -9,
  om: 0.785, // (the stroke: 8 s)
  cycle: 93,
  // [starts at (s), kind (0 breath, 1 sounding), way (+1 along its own +Z, -1 back), where along the line, how far to one side]
  ev: [
    [0, 0, 1, -70, 0],
    [19, 1, 1, -10, 0],
    [46, 0, -1, 70, 12],
    [66, 1, -1, 10, 12],
  ],
  // a1: climb, a2: dive, k: how sharply it turns over, yap: how high the spine's path runs at the top, b: the rear turned up (a
  // sounding: the stock lifts and the flukes stand) from S b0..b1, let go b2..b3, from zb back; show: how long its round is drawn
  kinds: [
    { a1: 0.2, a2: 0.5, k: 0.022, yap: -0.9, b: -0.2, b0: 41, b1: 74, b2: 9000, b3: 9001, zb: -14, show: (106 + 9) / 8.6 },
    { a1: 0.2, a2: 1.35, k: 0.033, yap: -0.7, b: 0.95, b0: 60, b1: 97, b2: 115, b3: 152, zb: -20, show: (124 + 9) / 8.6 },
  ],
  blowhole: [0, 3.9, 19.5],
  // [z, half width, height of the back above the spine]: what the foam is laid round
  body: [
    [34, 0.4, 0.3],
    [27, 4.5, 2.3],
    [19.5, 5.9, 3.9],
    [10, 6.4, 5.1],
    [0, 6.3, 5.4],
    [-8, 5.8, 5.2],
    [-20, 4.3, 4.5],
    [-30, 2.7, 3.9],
    [-40, 1.5, 3.7],
    [-48, 0.8, 2.2],
  ],
};

// ── the joints, in GLSL: the flipper at its shoulder, and the spine laid out from the angles along it ──
// (A flipper is told from the skin by being outside the body's section there, and beyond its root along its own line: the root is
//  sunk into the flank at (±4.81, -3.3, 10.5) and the flipper runs out along (±1, -0.42, -0.42). Its first metre outside the skin
//  turns by part of the angle: that is the joint.)
const FLIP = `
  vec3 lvFlip(vec3 p, vec2 ab, inout vec3 n) {
    float k = p.x < 0.0 ? -1.0 : 1.0;
    vec3 R = vec3(k * 4.81, -3.3, 10.5), q = p - R;
    float al = dot(q, vec3(k * 0.859, -0.361, -0.361)), yy = p.y + 0.15, bb = yy > 0.0 ? 5.1 : 5.6;
    float e = p.x * p.x / 40.3 + yy * yy / (bb * bb);
    float w = smoothstep(1.08, 1.45, e) * smoothstep(-0.5, 1.5, al) * step(-9.0, p.z) * step(p.z, 16.0) * step(p.y, 1.0);
    if (w <= 0.0) return p;
    float a = ab.x * w * k, c = cos(a), s = sin(a);
    q.xy = vec2(q.x * c - q.y * s, q.x * s + q.y * c);
    n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c);
    a = ab.y * w * k; c = cos(a); s = sin(a);
    q.xz = vec2(q.x * c - q.z * s, q.x * s + q.z * c);
    n.xz = vec2(n.x * c - n.z * s, n.x * s + n.z * c);
    return R + q;
  }`;

// ── THE SWIM IN THE LEADS: path, angles, pose (and their twins in JS below, made from the same table) ──
const _sm = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Where a leviathan in the leads is in its rounds: `lp` its copy's phase (the shader's `lifePhase`), `time` the shaders' clock. */
export function levState(lp, time) {
  const C = LEV.cycle,
    T = (((time + (lp * 0.1234 - Math.floor(lp * 0.1234)) * C) % C) + C) % C;
  let e = 0;
  for (let i = 1; i < LEV.ev.length; i++) if (T >= LEV.ev[i][0]) e = i;
  const [t0, kind, dir, u, xo] = LEV.ev[e],
    K = LEV.kinds[kind],
    tau = T - t0,
    S = LEV.S0 + LEV.v * tau,
    bw = _sm(K.b0, K.b1, S) * (1 - _sm(K.b2, K.b3, S));
  return { e, kind, dir, u, xo, tau, S, K, vis: tau <= K.show, bb: K.b * bw, sa: 1 - 0.85 * bw * kind, ph: time * LEV.om + lp * 3.7 };
}
function _lpath(s, K) {
  const { a1, a2, k } = K,
    y0 = K.yap - (1 - Math.cos(a1)) / k,
    za = Math.sin(a1) / k,
    L = (a1 + a2) / k;
  if (s < 0) return [s * Math.cos(a1) - za, y0 + s * Math.sin(a1)];
  if (s < L) {
    const th = a1 - k * s;
    return [(Math.sin(a1) - Math.sin(th)) / k - za, y0 + (Math.cos(th) - Math.cos(a1)) / k];
  }
  return [(Math.sin(a1) + Math.sin(a2)) / k + (s - L) * Math.cos(a2) - za, y0 + (Math.cos(a2) - Math.cos(a1)) / k - (s - L) * Math.sin(a2)];
}
/** The angle of the spine at z: where the head was that far back on its path, the sounding's lift of the rear, and the stroke. */
function _lang(z, st) {
  const K = st.K,
    d = LEV.ZH - z,
    t = Math.min(K.a1, Math.max(-K.a2, K.a1 - K.k * Math.max(st.S - d, 0))),
    w = _sm(K.zb, LEV.ZE, z),
    g = Math.min(1, Math.max(0, (LEV.ZS - z) / (LEV.ZS - LEV.ZE))),
    fl = _sm(LEV.ZE + 0.6, LEV.ZE - 1.6, z);
  return t - st.bb * w * Math.sqrt(w) + st.sa * (g * g * 0.16 * Math.sin(st.ph - d * 0.058) - fl * 0.34 * Math.cos(st.ph - d * 0.058));
}
/** A point of the animal's own (straight) body, x y z, where the shader puts it this moment, in its copy's space. */
export function levPoint(st, x, y, z, out = [0, 0, 0]) {
  const zc = Math.min(LEV.ZH, Math.max(z, LEV.ZT)),
    d = (LEV.ZH - zc) / LEV.N;
  let [cz, cy] = _lpath(st.S, st.K);
  for (let i = 0; i < LEV.N; i++) {
    const a = _lang(LEV.ZH - (i + 0.5) * d, st);
    cz -= Math.cos(a) * d;
    cy -= Math.sin(a) * d;
  }
  const th = _lang(zc, st),
    c = Math.cos(th),
    s = Math.sin(th);
  cz += c * (z - zc) - s * y;
  cy += s * (z - zc) + c * y;
  out[0] = x * st.dir + st.xo;
  out[1] = cy;
  out[2] = cz * st.dir + st.u;
  return out;
}
/** The two motions, put into `LIFE` when first wanted (not when this file is loaded: a show imports it while SceneryBase.js, where
 *  `LIFE` is, may not have finished loading). Called by Wake's kit and by the Breach show. */
export function levLife() {
  if (LIFE.levswim) return;

  const W = LEV,
    [B, D] = W.kinds,
    v4 = (a, b, c, d) => `vec4(${f(a)}, ${f(b)}, ${f(c)}, ${f(d)})`,
    ev = W.ev
      .slice(1)
      .map(([t0, kind, dir, u, xo]) => `if (T >= ${f(t0)}) { t0 = ${f(t0)}; dv = ${f(kind)}; dir = ${f(dir)}; u = ${f(u)}; xo = ${f(xo)}; }`)
      .join(' ');
  const fn = `
    ${FLIP}
    vec2 lvPath(float s, vec4 P) {
      float y0 = P.w - (1.0 - cos(P.x)) / P.z, za = sin(P.x) / P.z, L = (P.x + P.y) / P.z;
      if (s < 0.0) return vec2(s * cos(P.x) - za, y0 + s * sin(P.x));
      if (s < L) { float th = P.x - P.z * s; return vec2((sin(P.x) - sin(th)) / P.z - za, y0 + (cos(th) - cos(P.x)) / P.z); }
      return vec2((sin(P.x) + sin(P.y)) / P.z + (s - L) * cos(P.y) - za, y0 + (cos(P.y) - cos(P.x)) / P.z - (s - L) * sin(P.y));
    }
    float lvAng(float z, float S, vec4 P, float bb, float zb, float sa, float ph) {
      float d = ${f(W.ZH)} - z;
      float t = clamp(P.x - P.z * max(S - d, 0.0), -P.y, P.x);
      float w = clamp((z - zb) / (${f(W.ZE)} - zb), 0.0, 1.0); w = w * w * (3.0 - 2.0 * w);
      float g = clamp((${f(W.ZS)} - z) / ${f(W.ZS - W.ZE)}, 0.0, 1.0);
      float fl = smoothstep(${f(W.ZE + 0.6)}, ${f(W.ZE - 1.6)}, z);
      return t - bb * w * sqrt(w) + sa * (g * g * 0.16 * sin(ph - d * 0.058) - fl * 0.34 * cos(ph - d * 0.058));
    }
    bool lvPose(vec3 p0, inout vec3 nn, out vec3 q, out float th, out float dir) {
      float lp = lifePhase(), T = mod(uLife + fract(lp * 0.1234) * ${f(W.cycle)}, ${f(W.cycle)});
      float t0 = ${f(W.ev[0][0])}, dv = ${f(W.ev[0][1])}, u = ${f(W.ev[0][3])}, xo = ${f(W.ev[0][4])};
      dir = ${f(W.ev[0][2])};
      ${ev}
      float tau = T - t0;
      vec4 P = mix(${v4(B.a1, B.a2, B.k, B.yap)}, ${v4(D.a1, D.a2, D.k, D.yap)}, dv);
      vec4 Q = mix(${v4(B.b0, B.b1, B.b2, B.b3)}, ${v4(D.b0, D.b1, D.b2, D.b3)}, dv);
      vec3 Z = mix(vec3(${f(B.b)}, ${f(B.zb)}, ${f(B.show)}), vec3(${f(D.b)}, ${f(D.zb)}, ${f(D.show)}), dv);
      th = 0.0;
      q = vec3(0.0, -200.0, 0.0);
      if (tau > Z.z) return false;
      float S = ${f(W.S0)} + ${f(W.v)} * tau;
      float bw = smoothstep(Q.x, Q.y, S) * (1.0 - smoothstep(Q.z, Q.w, S));
      float bb = Z.x * bw, sa = 1.0 - 0.85 * bw * dv, ph = uLife * ${f(W.om)} + lp * 3.7;
      // the flippers held out, sculling a little with the stroke (and tucked back as it sounds)
      vec3 p = lvFlip(p0, vec2(0.1 * sin(ph - 0.6) - 0.25 * bw * dv, 0.08 * sin(ph) - 0.2 * bw * dv), nn);
      float zc = clamp(p.z, ${f(W.ZT)}, ${f(W.ZH)}), d = (${f(W.ZH)} - zc) / ${f(W.N)};
      vec2 c = lvPath(S, P);
      for (int i = 0; i < ${W.N}; i++) { float a = lvAng(${f(W.ZH)} - (float(i) + 0.5) * d, S, P, bb, Z.y, sa, ph); c -= vec2(cos(a), sin(a)) * d; }
      th = lvAng(zc, S, P, bb, Z.y, sa, ph);
      vec2 t2 = vec2(cos(th), sin(th));
      c += t2 * (p.z - zc) + vec2(-t2.y, t2.x) * p.y;
      q = vec3(p.x * dir + xo, c.y, c.x * dir + u);
      return true;
    }`;
  LIFE.levswim = {
    fn,
    n: `{ vec3 lq, ln = objectNormal; float lth, ldr; if (lvPose(position, ln, lq, lth, ldr)) { float lc = cos(lth), ls = sin(lth); objectNormal = vec3(ln.x * ldr, ln.z * ls + ln.y * lc, (ln.z * lc - ln.y * ls) * ldr); } }`,
    v: `{ vec3 lq, ln = vec3(0.0, 1.0, 0.0); float lth, ldr; lvPose(position, ln, lq, lth, ldr); transformed = lq; }`,
  };
  LIFE.levbreach = levBreach;
  LIFE.sealhaul = SEAL_HAUL;
}

// ── THE SEALS ON THE FLOE (`seal`, scenery/Leviathan.js; strewn by `Wake._seals`) ──
// (They were one rigid body turned a few degrees each way about the belly, `swing`.) Now the neck BENDS, the head lifts, looks
// about and goes down again, and the chest breathes, each seal in its own time. FROM REFERENCE: "Beautiful Weddell Seal Yawning
// and Eating Snow in Antarctica" (YouTube, WhaleOfATime), stepped 0.6 s at a time over 22-31 s and 3 s at a time over the rest
// (issues/reports/a9-wake.md has the beats). A seal hauled out lies most of the time flat with its chin down on the ice and
// only its breath moving; now and then the head comes up on the neck (about 1.4 s), held up and turned toward something, with
// small turns and nods as it looks, the shoulders rolling a little toward the side it looks; then the head comes forward and
// goes down to the ice again in about 1.2 s. The model's own pose is the head up (the "banana"); at rest the neck bends it down
// 0.64 rad about the shoulders, the bend spread along the neck (more toward the head), so the chin meets the ice and the
// throat folds. The fore flippers stay on the ice: what lies out at the sides below the shoulder does not turn with the neck.
// Model: nose +Z (3.17), the belly on the ice at the origin, the shoulders about (0, 0.85, 0.9), the hind flippers past -3.
const SEAL_FN = `
  vec3 shRot(vec3 q, float pitch, float yaw) {           // about the shoulders: yaw (about up), then pitch (+: nose down)
    float cy = cos(yaw), sy = sin(yaw), cp = cos(pitch), sp = sin(pitch);
    q.xz = vec2(q.x * cy + q.z * sy, -q.x * sy + q.z * cy);
    q.zy = vec2(q.z * cp + q.y * sp, -q.z * sp + q.y * cp);
    return q;
  }
  vec3 shPose(vec3 p, inout vec3 nn) {
    float lp = lifePhase();
    float C = 26.0 + 12.0 * fract(lp * 0.37), T = mod(uLife + lp * 7.3, C), L = 6.5 + 4.0 * fract(lp * 0.61);
    // up: 0 lying with the chin on the ice, 1 the head held up (1.4 s up, held while it looks, 1.2 s down)
    float up = smoothstep(0.0, 1.4, T) * (1.0 - smoothstep(1.4 + L, 2.6 + L, T));
    // where it looks: held, then turned quickly (0.4-0.5 s), held again; the first turn to one side or the other
    float sd = fract(lp * 0.93) < 0.5 ? -1.0 : 1.0;
    float yaw = sd * (0.62 * smoothstep(1.5, 2.0, T) - 1.0 * smoothstep(3.6 + 0.3 * L * 0.2, 4.1 + 0.3 * L * 0.2, T) + 0.55 * smoothstep(L - 0.6, L - 0.1, T));
    yaw = yaw * up + sd * 0.1 * (1.0 - up);
    float nod = 0.07 * sin(uLife * 1.7 + lp * 3.1) * up + 0.05 * sin(uLife * 0.9 + lp) * up;
    float pitch = mix(0.64, -0.06, up) + nod + 0.02 * sin(uLife * 0.4 + lp * 2.0) * (1.0 - up);
    // the neck's share of the turn, growing toward the head; the fore flippers and their elbows stay where they are
    float fl = step(0.62, abs(p.x)) * step(p.y, 0.62) * step(p.z, 1.45);
    float w = smoothstep(0.6, 2.0, p.z) * (1.0 - fl);
    vec3 P0 = vec3(0.0, 0.85, 0.9);
    vec3 q = shRot(p - P0, pitch * w, yaw * w) + P0;
    nn = shRot(nn, pitch * w, yaw * w);
    // the shoulders roll a little toward the side it looks (the front half turned about its length)
    float rl = -0.1 * yaw * smoothstep(-1.0, 1.2, p.z);
    float cr = cos(rl), sr = sin(rl);
    q.xy = vec2(q.x * cr - (q.y - 0.4) * sr, q.x * sr + (q.y - 0.4) * cr + 0.4);
    nn.xy = vec2(nn.x * cr - nn.y * sr, nn.x * sr + nn.y * cr);
    // the chest breathes: slow, a little quicker while the head is up
    float br = sin(uLife * (1.2 + 0.4 * up) + lp * 5.0) * 0.018 * smoothstep(-2.4, -0.8, p.z) * smoothstep(1.6, 0.4, p.z) * (1.0 - fl);
    q.x *= 1.0 + br;
    q.y = 0.05 + (q.y - 0.05) * (1.0 + br * 0.7);
    return q;
  }`;
const SEAL_HAUL = {
  fn: SEAL_FN,
  n: `{ vec3 ln = objectNormal; shPose(position, ln); objectNormal = ln; }`,
  v: `{ vec3 ln = vec3(0.0, 1.0, 0.0); transformed = shPose(position, ln); }`,
};

/** How far any part of a leviathan in the leads comes up from where its copy is placed, in its own units: [along min, along max,
 *  to the side min, to the side max]; worked out once from the table (`Wake._sea` lays each one's line in open water by it). */
export const LEV_SPAN = (() => {
  const s = [1e9, -1e9, 1e9, -1e9],
    p = [0, 0, 0],
    pts = [];
  for (const [z, hw, hu] of LEV.body) for (const x of [-hw, 0, hw]) pts.push([x, hu, z]);
  for (const t of [-20, -10, 0, 10, 20]) pts.push([t, 0.5, -51 - Math.abs(t) * 0.1]); // (the flukes)
  for (const fx of [-15, 15]) pts.push([fx, -9, 2]); // (the flippers' tips)
  for (let e = 0; e < LEV.ev.length; e++) {
    const K = LEV.kinds[LEV.ev[e][1]];
    for (let tau = 0; tau <= K.show; tau += 0.1) {
      const st = levState(0, LEV.ev[e][0] + tau);
      for (const [x, y, z] of pts) {
        levPoint(st, x, y, z, p);
        if (p[1] < -4) continue; // (well under: unseen, and nothing for the ice to cut)
        s[0] = Math.min(s[0], p[2]);
        s[1] = Math.max(s[1], p[2]);
        s[2] = Math.min(s[2], p[0]);
        s[3] = Math.max(s[3], p[0]);
      }
    }
  }
  return s;
})();

// ── THE BREACH: the show sets these each frame, one set for each of its two animals ──
// uLB: x the bend of the whole body (+: the back hollowed, head and tail raised toward it), y the stock bent (+: up), z the flukes
// at their hinge (+: up); uLF: the flippers, x raised at the shoulder (+: out and up), y swept (+: forward).
export const BREACH = [0, 1].map(() => ({ b: { value: new Vector4() }, f: { value: new Vector4() } }));
function levBreach(arg) {
  const U = BREACH[+arg || 0],
    W = LEV;
  const fn = `
    uniform vec4 uLB, uLF;
    ${FLIP}
    float lbAng(float z) {
      float g = clamp((${f(W.ZS)} - z) / ${f(W.ZS - W.ZE)}, 0.0, 1.0);
      return uLB.x * z / 50.0 - uLB.y * g * g - uLB.z * smoothstep(${f(W.ZE + 0.6)}, ${f(W.ZE - 1.6)}, z);
    }
    vec3 lbPose(vec3 p0, inout vec3 nn, out float th) {
      vec3 p = lvFlip(p0, uLF.xy, nn);
      float zc = clamp(p.z, ${f(W.ZT)}, ${f(W.ZH)}), d = zc / 14.0;
      vec2 c = vec2(0.0);
      for (int i = 0; i < 14; i++) { float a = lbAng((float(i) + 0.5) * d); c += vec2(cos(a), sin(a)) * d; }
      th = lbAng(zc);
      vec2 t2 = vec2(cos(th), sin(th));
      c += t2 * (p.z - zc) + vec2(-t2.y, t2.x) * p.y;
      return vec3(p.x, c.y, c.x);
    }`;
  return {
    fn,
    uniforms: () => ({ uLB: U.b, uLF: U.f }),
    n: `{ vec3 ln = objectNormal; float lth; lbPose(position, ln, lth); float lc = cos(lth), ls = sin(lth); objectNormal = vec3(ln.x, ln.z * ls + ln.y * lc, ln.z * lc - ln.y * ls); }`,
    v: `{ vec3 ln = vec3(0.0, 1.0, 0.0); float lth; transformed = lbPose(position, ln, lth); }`,
  };
}
