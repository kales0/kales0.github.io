// SOLSTICE'S ANIMALS IN MOTION (r18, the owner's rule of 14 December: "animals must move as animals"). Each motion is built
// from footage stepped frame by frame (sources and beats: docs/shared/animals.md, Solstice):
// - `LIFE.skywhale`: the sky whale (props/skywhale.js) swims as a whale does, with an UP-AND-DOWN stroke: the front two thirds
//   near stiff, the bend growing fast toward the tail stock, the flukes pitching a quarter beat behind the stock, the head
//   nodding a little against it; the flippers held out, lifting a little with each stroke. It strokes while it climbs and
//   glides (a slow, small stroke) while it sinks. 6 to 8.6 s a stroke (bigger is slower), each of the three out of step.
// - `LIFE.skyjelly`: the sky jelly's bell pulses as a jellyfish's does: a quick contraction (the hem drawn in and down, the bell
//   made taller, the body jetting up) and a slower relaxation, then a rest; the arms and threads trail and take each pulse
//   later the further down they are, drawn in and let out, a slow wave running down them.
// - `skyBirds`: the flocks. Each bird has a body, a tail and two wings each jointed at the shoulder and the wrist: the downstroke
//   with the wing spread, the upstroke with the wrist flexed and the hand swept back, the hand lagging the arm; bursts of
//   beats between glides on still, slightly bowed wings (more beating while climbing, gliding while coming down); each bank
//   from how hard it is turning. Each flock streams round its own part of the island on a wandering route, every bird on the
//   same line a few seconds apart and a little to the side, weaving on its own.
// Everything is in the vertex shader on the scenery's clock (`uLife` / `uTime`): no draw added, nothing on the CPU a frame.
import { BufferGeometry, BufferAttribute, ShaderMaterial, DoubleSide, Vector3, Mesh } from 'three';
import { LIFE } from '../SceneryBase.js';

// ── the sky whale ─────────────────────────────────────────────────────────────────────────────────────────────────────────
// (which whale: they are drawn at 2.6, 3.6 and 4.6 (`_skyLife`), so the scale says which, and the phase and the beat follow)
const WHALE_FN = `
  void swState(out float ph, out float A) {
    #ifdef USE_INSTANCING
      float k = floor(length((modelMatrix * instanceMatrix)[0].xyz) - 2.1); // (the three drawn together: _skyLife)
    #else
      float k = floor(length(modelMatrix[0].xyz) - 2.1);
    #endif
    float per = 6.0 + k * 1.3;
    ph = uLife * 6.2832 / per + k * 2.1;
    float climb = cos(uLife * 0.2 + k * 2.4); // (the rise and fall it is flown on: _skyLife's mover)
    A = mix(0.28, 1.0, smoothstep(-0.5, 0.3, climb));
  }
  // the heave of the body's line at z (snout -33, flukes +34): nothing ahead of the middle but a little nod of the head
  // against the stroke, growing fast toward the stock; the flukes pitched a quarter beat behind
  float swH(float z, float ph, float A) {
    float e = pow(smoothstep(-8.0, 31.0, z), 1.6) * 4.2 - 0.45 * (1.0 - smoothstep(-33.0, -12.0, z));
    return A * (e * sin(ph - 0.075 * z) + max(z - 26.0, 0.0) * 0.3 * cos(ph - 0.075 * z));
  }
  // the flippers (beyond |x| 9 ahead of z 3): turned about their root, lifting a little with each stroke
  vec3 swFlip(vec3 p, float ph, float A, inout vec3 n) {
    float s = p.x < 0.0 ? -1.0 : 1.0;
    float w = smoothstep(9.0, 12.5, abs(p.x)) * (1.0 - smoothstep(0.0, 4.0, p.z));
    float a = w * s * (0.14 * sin(ph + 1.4) * (0.4 + 0.6 * A) - 0.03);
    float c = cos(a), si = sin(a);
    vec2 q = vec2(p.x - s * 8.0, p.y + 4.2);
    q = vec2(q.x * c - q.y * si, q.x * si + q.y * c);
    n.xy = vec2(n.x * c - n.y * si, n.x * si + n.y * c);
    return vec3(q.x + s * 8.0, q.y - 4.2, p.z);
  }`;
LIFE.skywhale = {
  fn: WHALE_FN,
  n: `{ float ph, A; swState(ph, A); vec3 nn = objectNormal; vec3 p = swFlip(position, ph, A, nn);
       float th = atan(swH(p.z + 0.5, ph, A) - swH(p.z - 0.5, ph, A)); float c = cos(th), s = sin(th);
       objectNormal = vec3(nn.x, nn.y * c + nn.z * s, nn.z * c - nn.y * s); }`,
  v: `{ float ph, A; swState(ph, A); vec3 nn = vec3(0.0, 1.0, 0.0); vec3 p = swFlip(position, ph, A, nn);
       float h = swH(p.z, ph, A), th = atan(swH(p.z + 0.5, ph, A) - swH(p.z - 0.5, ph, A)); float c = cos(th), s = sin(th);
       transformed = vec3(p.x, h + p.y * c, p.z - p.y * s); }`,
};

// ── the sky jelly ─────────────────────────────────────────────────────────────────────────────────────────────────────────
// (the prop: world/Props.js `jelly`: bell from y -0.25 to 2.3, radius 3; arms and threads below y -0.45, to about -9.5)
LIFE.skyjelly = {
  fn: `
    float jC(float c) { return c < 0.3 ? smoothstep(0.0, 0.3, c) : 1.0 - smoothstep(0.3, 0.85, c); } // contraction, 0..1
    float jY(float c) { return 1.5 * (smoothstep(0.04, 0.55, c) - c); } // the jet up and the coast down: one cycle, back where it was`,
  v: `{
    float per = 3.0 + fract(lp * 0.37) * 1.4;
    float d = max(-0.45 - position.y, 0.0); // how far down a trailing part a point is
    float c = fract(uLife / per + lp * 0.159 - d * 0.035); // a beat late, the further down
    float k = jC(c);
    float wy = 1.0 - pow(clamp(position.y / 2.3, 0.0, 1.0), 1.5); // the hem moves most, the crown least
    transformed.xz *= 1.0 - 0.24 * k * wy;
    transformed.y += k * (0.16 * max(position.y, 0.0) - 0.35 * (1.0 - smoothstep(-0.2, 1.2, position.y)));
    transformed.y += jY(c) + sin(uLife * 0.23 + lp) * 0.8;
    float sw = d * 0.06 * (1.0 + d * 0.05);
    transformed.x += sw * sin(uLife * 1.1 - d * 0.45 + lp + position.z * 0.5);
    transformed.z += sw * cos(uLife * 0.9 - d * 0.4 + lp * 1.3 + position.x * 0.5);
    vLifeS = k;
  }`,
  f: `diffuseColor.rgb *= 0.86 + 0.28 * vLifeS;`,
};

// ── the birds ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
// One bird, in its own frame (x to its right, y up, z ahead), metres: [x, z, part] per vertex; part 0 body and tail, 1 the
// arm-wing (turns at the shoulder, |x| 0.1), 2 the hand-wing (turns at the wrist, |x| 0.95, on the end of the arm).
const BIRD = (() => {
  const v = [];
  const tri = (a, b, c) => v.push(a, b, c);
  // body (head to tail) and the tail's fan
  tri([0, 0.7, 0], [-0.13, 0.1, 0], [0, -0.38, 0]);
  tri([0, 0.7, 0], [0, -0.38, 0], [0.13, 0.1, 0]);
  tri([0, -0.3, 0], [-0.2, -0.68, 0], [0.2, -0.68, 0]);
  for (const k of [-1, 1]) {
    const rL = [k * 0.1, 0.26, 1],
      rT = [k * 0.1, -0.22, 1],
      wL = [k * 0.95, 0.22, 1],
      wT = [k * 0.95, -0.2, 1],
      wL2 = [k * 0.95, 0.22, 2],
      wT2 = [k * 0.95, -0.2, 2],
      mid = [k * 1.5, 0.12, 2],
      tip = [k * 2.05, -0.16, 2];
    tri(rL, wL, rT);
    tri(rT, wL, wT);
    tri(wL2, mid, wT2);
    tri(mid, tip, wT2);
  }
  return v;
})();

const BIRD_VS = `
  attribute vec4 seed; attribute float part;
  uniform float uTime; uniform vec3 uC0, uC1, uC2, uS;
  // the flock's line: a wandering loop round its own place (about 12 m/s at full size), never more than ~210 m out from it
  // at full size (uS: each flock's size, chosen where it is clear: _skyLife). Its JS twin is birdRoute, below.
  vec3 route(float t, vec3 c, float f) {
    float s = f < 0.5 ? uS.x : f < 1.5 ? uS.y : uS.z;
    float a = t * 0.043 / s + f * 2.1;
    return c + vec3((cos(a) * 150.0 + cos(a * 2.3 + f) * 45.0) * s, sin(a * 1.6 + f * 3.0) * 26.0 + sin(a * 3.1) * 8.0, (sin(a) * 120.0 + sin(a * 1.7 + 1.0 + f) * 50.0) * s);
  }
  // one bird: on the flock's line some seconds behind the leader, a little off it, weaving on its own
  vec3 birdAt(float t, vec3 c, float f) {
    float lag = seed.x * 9.0;
    vec3 o = vec3((seed.y - 0.5) * 70.0, (seed.z - 0.5) * 34.0, (fract(seed.x * 7.3) - 0.5) * 50.0);
    o += vec3(sin(t * (0.21 + seed.z * 0.1) + seed.y * 30.0) * 9.0, sin(t * 0.33 + seed.x * 20.0) * 3.0, cos(t * (0.19 + seed.y * 0.1) + seed.z * 30.0) * 9.0);
    return route(t - lag, c, f) + o;
  }
  void main() {
    vec3 c = seed.w < 0.5 ? uC0 : seed.w < 1.5 ? uC1 : uC2;
    float t = uTime;
    vec3 p0 = birdAt(t - 0.2, c, seed.w), p1 = birdAt(t, c, seed.w), p2 = birdAt(t + 0.2, c, seed.w);
    vec3 vel = (p2 - p0) / 0.4, acc = (p2 - 2.0 * p1 + p0) / 0.04;
    vec3 fwd = normalize(vel + vec3(0.0001, 0.0, 0.0));
    vec3 rgt = normalize(cross(fwd, vec3(0.0, 1.0, 0.0)) + vec3(0.0, 0.0, 0.0001));
    vec3 up = cross(rgt, fwd);
    // banked by how hard it turns (the turn's own lean, as a bird's or an aircraft's: tan(bank) = sideways pull / g)
    float bank = clamp(atan(dot(acc, rgt) / 9.8), -0.8, 0.8);
    vec3 r2 = rgt * cos(bank) - up * sin(bank), u2 = up * cos(bank) + rgt * sin(bank);
    // beats in bursts between glides, more of them while climbing; each bird out of step
    float climb = vel.y / max(length(vel), 1.0);
    float burst = sin(t * (0.37 + seed.y * 0.25) + seed.z * 40.0) + climb * 6.0 + 0.15;
    float a = smoothstep(-0.25, 0.35, burst);
    float w = 6.2832 * (2.4 + seed.z * 0.6);
    float ps = t * w + seed.y * 50.0;
    float th1 = 0.07 + a * 0.62 * cos(ps); // the arm at the shoulder: up at the top of the stroke, down at the bottom
    float th2 = a * 0.42 * cos(ps - 0.9) - 0.12 * (1.0 - a); // the hand, a beat behind it (and bowed down in the glide)
    float sg = 0.15 + a * 0.7 * smoothstep(0.0, 0.9, -sin(ps)); // the hand swept back with the wrist flexed: the upstroke
    float k = position.x < 0.0 ? -1.0 : 1.0, ax = abs(position.x);
    vec3 q;
    if (part < 0.5) q = vec3(position.x, 0.0, position.y);
    else if (part < 1.5) { float r = ax - 0.1; q = vec3(k * (0.1 + r * cos(th1)), r * sin(th1), position.y); }
    else {
      float r = ax - 0.95, rr = r * cos(sg);
      q = vec3(k * (0.1 + 0.85 * cos(th1) + rr * cos(th1 + th2)), 0.85 * sin(th1) + rr * sin(th1 + th2), position.y - r * sin(sg));
    }
    q.y -= a * 0.07 * cos(ps); // (the body lifted by each downstroke)
    vec3 wp = p1 + r2 * q.x + u2 * q.y + fwd * q.z;
    gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
  }`;

/** The flock's line, as the shader has it (`route`), at angle a along it: anchor c, flock f, size s. */
export function birdRoute(a, c, f, s) {
  return [
    c.x + (Math.cos(a) * 150 + Math.cos(a * 2.3 + f) * 45) * s,
    c.y + Math.sin(a * 1.6 + f * 3) * 26 + Math.sin(a * 3.1) * 8,
    c.z + (Math.sin(a) * 120 + Math.sin(a * 1.7 + 1 + f) * 50) * s,
  ];
}
/** How far a bird strays from its flock's line: sideways and up and down (lag is along the line). */
export const BIRD_SPREAD = 46;

/** The flocks: one mesh, N birds, three flocks (anchors c0, c1, c2: where each flock keeps; sz: each flock's size). */
export function skyBirds(rng, N, c0, c1, c2, sz = [1, 1, 1]) {
  const nv = BIRD.length,
    pos = new Float32Array(N * nv * 3),
    seed = new Float32Array(N * nv * 4),
    part = new Float32Array(N * nv);
  for (let i = 0; i < N; i++) {
    const s = [rng(), rng(), rng(), i % 3];
    for (let j = 0; j < nv; j++) {
      const k = i * nv + j,
        [x, z, pt] = BIRD[j];
      pos[k * 3] = x;
      pos[k * 3 + 1] = z;
      seed.set(s, k * 4);
      part[k] = pt;
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('seed', new BufferAttribute(seed, 4));
  g.setAttribute('part', new BufferAttribute(part, 1));
  const mat = new ShaderMaterial({
    side: DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uS: { value: new Vector3(...sz) },
      uC0: { value: new Vector3().copy(c0) },
      uC1: { value: new Vector3().copy(c1) },
      uC2: { value: new Vector3().copy(c2) },
    },
    vertexShader: BIRD_VS,
    fragmentShader: `precision highp float; void main(){ gl_FragColor = vec4(0.10, 0.07, 0.09, 1.0); }`,
  });
  const m = new Mesh(g, mat);
  m.frustumCulled = false;
  m.name = 'birds';
  return { mesh: m, mat };
}

// ── the Lantern Parade's paper dragon (props/dragon.js; a mover, given this material by Solstice's `_mover`) ─────────────────
// Not an animal but a puppet, so it moves as a dance troupe works one (footage: a Chinese New Year parade, New York, a dragon
// stepped at 0.3 s): the poles lift and drop in turn from the head back, so humps run down the body from the head to the tail,
// a full rise and fall about every 1.4 s; the body swings from side to side a quarter beat behind, so the S it makes travels
// too; the head is carried at the front of the wave, nodding; the pearl ahead is circled by its own bearer, leading. The
// bearers' grips (low on the poles) stay where they are: each pole leans with the body it holds. Model: tail z -3, neck z 2.3,
// head to about z 3.4, the pearl beyond; body about y 1.28. `arg`: which dragon (each a little out of step and tempo).
LIFE.dragondance = (arg) => {
  const k = +arg || 0;
  return {
    fn: `
      vec3 ddPose(vec3 p) {
        float om = 6.2832 / ${(1.4 + k * 0.17).toFixed(3)}, t = uLife * om + ${(k * 2.3).toFixed(2)};
        float w = smoothstep(0.15, 1.0, p.y);
        if (p.z > 3.45) { // (the pearl and its pole, circled by its bearer)
          float a = uLife * om * 0.5 + 1.0;
          return p + vec3(sin(a) * 0.32, (cos(a * 2.0) * 0.12 + 0.12) * w, 0.0) * w;
        }
        float z = min(p.z, 2.3), ph = t + 1.8 * z;
        vec3 d = vec3(0.24 * sin(ph - 1.5708), 0.3 * sin(ph) + 0.06, 0.0) * w;
        if (p.z > 2.3) d.y += (p.z - 2.3) * 0.28 * cos(ph) * w; // (the head nods as it is carried)
        return p + d;
      }`,
    // LIT FROM INSIDE, as a paper lantern dragon is (a1's note, 16 December: from the roadside at dusk they read nearly black,
    // lit only from outside on a night circuit). The paper of the body and the head glows with the lamps inside it: warm, a
    // little brighter between the poles where the lamps hang than at the poles, the hoops' darker bands showing through, and
    // a slow, small waver as lamps in a moving lantern have. Only the paper (by where it is on the model: the body's shell
    // round its spine, the head), not the poles, horns or teeth; the glow material (eyes, lanterns, pearl) is untouched.
    // `vLifeS` carries how much a point is paper.
    v: `transformed = ddPose(position);
      {
        float z = clamp(position.z, -3.05, 2.3);
        vec2 c = vec2(0.22 * sin(z * 1.15 + 0.6), 1.28 + 0.3 * sin(z * 1.55 + 0.5));
        float r = 0.13 + 0.33 * pow(clamp((z + 3.0) / 3.2, 0.0, 1.0), 0.7) + 0.04 * max(0.0, z - 1.6);
        float body = step(-3.3, position.z) * step(position.z, 2.32) * (1.0 - smoothstep(1.1, 1.25, length((position.xy - c) / vec2(1.0, 1.08)) / r));
        vec3 hc = vec3(0.22 * sin(2.3 * 1.15 + 0.6), 1.28 + 0.3 * sin(2.3 * 1.55 + 0.5) + 0.12, 2.65);
        float head = 1.0 - smoothstep(0.62, 0.78, length((position - hc) / vec3(1.0, 1.0, 1.3)));
        float lamp = 0.78 + 0.22 * cos((position.z + 2.4) * 7.48 - 3.1416); // (lamps between the poles: poles every 0.84)
        vLifeS = max(body * lamp, head * 0.85);
      }`,
    f: `#ifdef STANDARD
      totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.7, 0.42) * ${(1.6).toFixed(2)} * vLifeS * (0.94 + 0.06 * sin(uLife * 7.3 + vLifeX * 3.0 + ${(k * 1.7).toFixed(2)}));
      #endif`,
  };
};

// ── the serpent's head by each jump (`x_head`: props/serpenthead.js with its neck) ──────────────────────────────────────────
// A sea serpent standing out of the water by the take-off, as a moray stands out of its hole (footage: a green moray, stepped
// at 0.35 s): the head held level on an arched neck; the jaws open and shut on a slow breathing rhythm (about 3 s, open a third
// of it), the head easing forward a little at each gape. When nothing is near it looks about, slowly, the way a snake holding
// its head up does; when the car comes within about 600 m it turns to WATCH it (yaw up to 1.1 rad, up and down to 0.45), the
// neck taking the turn along its length (nothing at the water, all of it at the head), and as the car gets close it gapes wide
// at it. Model: the head joint at the origin, facing +z; the neck down to y -3.6; the jaw below y -0.1 ahead of z -0.1, hinged
// at (y -0.1, z -0.2). The camera is found in the head's own frame from its instance matrix (uniform scale, turned about y).
LIFE.serphead = {
  fn: `
    vec3 shCam() {
      #ifdef USE_INSTANCING
        mat4 Mm = modelMatrix * instanceMatrix;
      #else
        mat4 Mm = modelMatrix;
      #endif
      vec3 d = cameraPosition - Mm[3].xyz;
      float s2 = max(dot(Mm[0].xyz, Mm[0].xyz), 1e-6);
      return vec3(dot(d, Mm[0].xyz), dot(d, Mm[1].xyz), dot(d, Mm[2].xyz)) / s2;
    }
    vec2 shRot(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
    // the pose: p the point, n its normal (both turned), lp the instance's phase
    void shPose(inout vec3 p, inout vec3 n, float lp) {
      vec3 cam = shCam();
      float dist = length(cam);
      float near = 1.0 - smoothstep(45.0, 90.0, dist); // (head units: 1 = 7 m)
      float close = 1.0 - smoothstep(12.0, 30.0, dist);
      float t = uLife;
      float yawI = 0.38 * sin(t * 0.29 + lp) + 0.14 * sin(t * 0.71 + lp * 2.0);
      float pitI = 0.07 * sin(t * 0.37 + lp * 1.3) - 0.03;
      float yawT = clamp(atan(cam.x, max(cam.z, -0.2)), -1.1, 1.1);
      float pitT = clamp(atan(cam.y, length(cam.xz) + 0.001), -0.45, 0.3);
      float yaw = mix(yawI, yawT, near), pit = mix(pitI, pitT, near);
      float c = fract(t / 3.1 + lp * 0.17);
      float breath = 0.24 * smoothstep(0.0, 0.1, c) * (1.0 - smoothstep(0.24, 0.38, c));
      float gape = max(breath, close * (0.55 + 0.08 * sin(t * 1.7 + lp)));
      // the jaw about its hinge
      float wj = step(p.y, -0.1) * smoothstep(-0.12, 0.25, p.z) * step(-0.95, p.y);
      vec2 q = shRot(vec2(p.z + 0.2, p.y + 0.1), -gape * wj);
      p.z = q.x - 0.2; p.y = q.y - 0.1;
      n.zy = shRot(n.zy, -gape * wj);
      // the head eases forward at each breath; the head (and the top of the neck) pitched about the joint
      float wh = smoothstep(-0.9, -0.35, p.y);
      p.z += 0.08 * breath / 0.24 * wh;
      q = shRot(vec2(p.z + 0.2, p.y + 0.05), -pit * wh);
      p.z = q.x - 0.2; p.y = q.y - 0.05;
      n.zy = shRot(n.zy, -pit * wh);
      // the turn, taken along the neck: about the upright through the neck's own line at that height
      float wv = pow(smoothstep(-3.6, -0.5, p.y), 1.4);
      float zc = -1.15 + 0.95 * pow(smoothstep(-3.6, 0.0, p.y), 2.0);
      vec2 r = shRot(vec2(p.z - zc, p.x), yaw * wv);
      p.z = r.x + zc; p.x = r.y;
      n.zx = shRot(n.zx, yaw * wv);
      p.y += 0.05 * sin(t * 0.83 + lp * 1.9) * wv; // (held up, never quite still)
    }`,
  n: `{ vec3 lpp = position; vec3 ln = objectNormal; shPose(lpp, ln, lifePhase()); objectNormal = ln; }`,
  v: `{ vec3 lpp = position; vec3 ln = vec3(0.0, 1.0, 0.0); shPose(lpp, ln, lp); transformed = lpp; }`,
};

// ── the serpent ring over each jump gap (`x_hoop`, a mover; given this by Solstice's `_mover`, which also turns every ring so
// that it goes round head first) ───────────────────────────────────────────────────────────────────────────────────────────
// It swims round itself, as a long swimmer does (footage: a sea krait, stepped at 0.1 s): a side-to-side wave (out of the
// ring's plane: its back is outward) that starts small behind the head, grows along the body and dies away again where the tail
// goes into the jaws, running from head to tail a little faster than the ring turns (half the body a wavelength, 4.8 s a beat).
// Model: radius 1 in x-y, the body from angle 0.14 (behind the head) to 6.09 (the tail's tip, in the mouth), the head at about 0.
LIFE.serpring = {
  fn: `
    float srZ(float a, float t) { // the sideways offset at angle a, and (y) its slope per unit of length
      float b = clamp((a - 0.14) / 5.95, 0.0, 1.0);
      float A = 0.12 * smoothstep(0.0, 0.3, b) * (1.0 - smoothstep(0.72, 0.97, b));
      return A * sin(6.2832 * b / 0.5 - 6.2832 * t / 4.8);
    }
    void srPose(inout vec3 p, inout vec3 n) {
      float a = atan(p.y, p.x); if (a < 0.0) a += 6.2832;
      float r = max(length(p.xy), 0.001);
      float z = srZ(a, uLife), d = (srZ(a + 0.02, uLife) - srZ(a - 0.02, uLife)) / 0.04;
      vec3 tg = vec3(-p.y, p.x, 0.0) / r;
      p.z += z;
      n = normalize(n - d * n.z * tg);
    }`,
  n: `{ vec3 lpp = position; vec3 ln = objectNormal; srPose(lpp, ln); objectNormal = ln; }`,
  v: `{ vec3 lpp = position; vec3 ln = vec3(0.0, 0.0, 1.0); srPose(lpp, ln); transformed = lpp; }`,
};

// ── the Lantern Parade's carp (props/lanterncarp.js; a mover, given this material by Solstice's `_mover`) ───────────────────
// A paper lantern carp worked on its three poles so that it SWIMS as a carp does (footage: koi, Zoo Eberswalde, stepped at
// 0.1 s): the front half of the body near straight, the bend in the rear half and the tail fin lagging it, the head yawing a
// little against the tail; a beat of 1.5 s (a koi's is about 1 s; this one is the size of a house and worked by people); the
// pectoral fins sculling at twice the beat; the mouth working; the whole lantern lifted and let down slowly by the bearers,
// nose up as it rises. The poles pivot at the deck: each leans with the body it holds; the float stays put. It is lit from
// inside as a lantern is (paper glowing warm, a little brighter in the middle of the body). Model: body y 1.75, z -1.35 (the
// tail's root) to 1.25 (snout); deck top y 0.24. `arg`: which carp (each its own tempo and phase).
LIFE.koiswim = (arg) => {
  const k = +arg || 0;
  return {
    fn: `
      float ksH(float z, float t) { // the body's sideways line at z
        float A = 0.035 + 0.3 * pow(smoothstep(0.35, -1.9, z), 1.6);
        return A * sin(t - 2.3 * z) - 0.03 * sin(t) * smoothstep(0.2, 1.2, z);
      }
      void ksPose(inout vec3 p, inout vec3 n) {
        float om = 6.2832 / ${(1.5 + k * 0.13).toFixed(3)}, t = uLife * om + ${(k * 2.1).toFixed(2)};
        float w = smoothstep(0.24, 1.3, p.y); // (the float stays put; the poles lean with what they hold)
        float paper = step(1.05, p.y);
        // the pectoral fins scull about their roots
        float pf = paper * step(0.2, p.z) * step(p.z, 0.95) * step(p.y, 1.62) * smoothstep(0.24, 0.34, abs(p.x));
        float sg = p.x < 0.0 ? -1.0 : 1.0;
        vec2 fr = vec2(abs(p.x) - 0.24, p.y - 1.5);
        float fa = pf * (0.35 * sin(2.0 * t + 0.6) + 0.1);
        fr = vec2(cos(fa) * fr.x - sin(fa) * fr.y, sin(fa) * fr.x + cos(fa) * fr.y);
        p.x = sg * (fr.x + 0.24); p.y = fr.y + 1.5;
        // the mouth working
        float mw = paper * smoothstep(1.12, 1.3, p.z);
        p.xy = vec2(p.x, 1.72 + (p.y - 1.72) * (1.0 + 0.25 * mw * sin(t * 1.3)));
        p.x *= 1.0 + 0.25 * mw * sin(t * 1.3);
        // the swimming bend, sections kept square to the line (no shear)
        float h = ksH(p.z, t), th = atan((ksH(p.z + 0.05, t) - ksH(p.z - 0.05, t)) / 0.1);
        float c = cos(th * w), s = sin(th * w);
        p = vec3(p.x * c + h * w, p.y, p.z - p.x * s);
        n = vec3(n.x * c - n.z * s * w, n.y, n.z * c + n.x * s * w);
        // lifted and let down by the bearers, nose up as it rises
        float lift = sin(uLife * 1.45 + ${(k * 1.3).toFixed(2)});
        float pit = -0.07 * cos(uLife * 1.45 + ${(k * 1.3).toFixed(2)}) * w;
        vec2 yz = vec2(p.y - 0.24, p.z);
        yz = vec2(cos(pit) * yz.x - sin(pit) * yz.y, sin(pit) * yz.x + cos(pit) * yz.y);
        p.y = yz.x + 0.24 + 0.08 * lift * w; p.z = yz.y;
        vLifeS = paper * (0.85 + 0.15 * smoothstep(-1.2, 0.0, p.z) * (1.0 - smoothstep(0.6, 1.3, p.z)));
      }`,
    n: `{ vec3 lpp = position; vec3 ln = objectNormal; ksPose(lpp, ln); objectNormal = ln; }`,
    v: `{ vec3 lpp = position; vec3 ln = vec3(0.0, 1.0, 0.0); ksPose(lpp, ln); transformed = lpp; }`,
    f: `#ifdef STANDARD
      totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.72, 0.45) * 1.5 * vLifeS * (0.95 + 0.05 * sin(uLife * 6.1 + vLifeX * 2.0));
      #endif`,
  };
};
