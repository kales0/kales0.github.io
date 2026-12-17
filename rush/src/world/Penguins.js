// THE PENGUINS OF MIRROR LAKE, WALKING (round 19). The owner, 14 December: "you cannot halfass animal animations .. you keep
// giving me animals that are basically statues". What it replaced: 220 rigid birds strewn singly on the ice, each rocking as one
// piece on the spot (the kit's shader `waddle`: the whole model tipped side to side, hopped 5 cm and turned on its foot).
//
// Now each is a bird with joints (its body, its head, two flippers and two feet), posed in the vertex shader from the world's
// clock, as the reference footage shows a penguin move (read frame by frame: issues/reports/a2-frostbite.md and
// docs/shared/animals.md):
// - THE WADDLE: a penguin's legs are short, so it walks by ROLLING its body onto the foot that is down, about the outer edge of
//   that foot, which lifts the other side and lets the other foot swing forward low over the ice; then onto that one. About nine
//   degrees each way, once a step. The body also yaws with each step (the hip of the swinging foot goes forward) and leans a
//   little into the walk. Each foot is in the air four fifths of a step and is held where it was put on the ice in stance (it is
//   a bone of its own, placed in the world, and the stride is driven by how far the bird has gone: nothing slides).
// - THE FLIPPERS are held out from the body while it walks, lifting on the side that is unloaded; the head is held nearer level
//   than the body rolls, and poked forward.
// - TOBOGGANING: it falls forward onto its belly, flippers out to catch it, and slides, the head raised and looking ahead, the
//   feet behind kicking in turn, the body rocking with each push; then gets up again.
// - STANDING: still, the head turning in quick turns and holding, now and then tilted; a flipper-stretch now and then; a group
//   standing together shuffles round to face a new way now and then (stepping round, as a turn is always stepped).
// - THE ERRAND (the story: a lake people fish on, the birds going out to the holes in files and sliding home): groups of one to
//   five walk in file, two metres and a beat apart, out to a spot 8-20 m away, stand, turn round and come back, sliding on their
//   bellies more often than not. Other groups of two to six stand about. Every route is checked clear of the road, the edge of
//   the ice, every prop on the lake, the mammoths' crossings and every other group's route.
//
// HOW IT IS DRAWN: two instanced meshes, the near bird and the far one (the far drops every bird nearer than FAR, the near every
// bird further: in the shader, so no script runs for them a frame), each ONE draw for the whole lake; every vertex names two of
// the six bones and how much of the first it follows. Everything moves by the world's clock; a frame's length changes nothing.
import { InstancedBufferAttribute, InstancedMesh, Matrix4, Euler, Quaternion, Vector3, BufferAttribute } from 'three';
import { surfaceKey } from '../render/SurfaceTex.js';
import { makeRng } from '../core/math.js';

// The bones (`aBone`): the body, the head, the left flipper, the right flipper, the left foot, the right foot. (+X is the bird's
// LEFT, +Z its front; feet on y = 0.)
export const PB = { BODY: 0, HEAD: 1, FLIP_L: 2, FLIP_R: 3, FOOT_L: 4, FOOT_R: 5 };
const FAR = 140, // (metres: beyond this the far bird is drawn)
  WALK = 0.6, // (m/s, the walking pace of every group whatever its birds' size: from an emperor's 0.5 m/s at 1.1 m, scaled as the square root of height)
  SLIDE = 1.7, // (m/s, on the belly)
  SPACING = 2.0, // (m between birds walking in file)
  LAG = 0.6; // (s between birds walking in file)

// ── the vertex shader's part ─────────────────────────────────────────────────────────────────────────────────────────────────
// (pgA: the group's time offset with this bird's lag, its route's length in model units (0: it stands), its walking speed in
//  model units a second, the group's seed. pgB: the bird's own seed, its sliding speed in model units a second, and how much
//  longer than the group it waits before setting off home, and the group's longest: in a file the last out is the first back,
//  and they go home further apart than they came, so none walks or slides into another.)
const HEAD = `
  attribute vec2 aBone;
  attribute float aBw;
  attribute vec4 pgA;
  attribute vec4 pgB;
  uniform float uPgT;
  uniform float uPgNear;
  mat4 pgT(vec3 v) { return mat4(1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, v.x, v.y, v.z, 1.0); }
  mat4 pgRx(float a) { float c = cos(a), s = sin(a); return mat4(1.0, 0.0, 0.0, 0.0, 0.0, c, s, 0.0, 0.0, -s, c, 0.0, 0.0, 0.0, 0.0, 1.0); }
  mat4 pgRy(float a) { float c = cos(a), s = sin(a); return mat4(c, 0.0, -s, 0.0, 0.0, 1.0, 0.0, 0.0, s, 0.0, c, 0.0, 0.0, 0.0, 0.0, 1.0); }
  mat4 pgRz(float a) { float c = cos(a), s = sin(a); return mat4(c, s, 0.0, 0.0, -s, c, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0); }
  mat4 pgAbout(vec3 p, mat4 R) { return pgT(p) * R * pgT(-p); }
  float pgH(float n) { return fract(sin(n * 91.3458 + 47.13) * 43758.5453); }
  // distance along a run of length d taking time T, speeding up and slowing down over ta at each end
  float pgRun(float t, float T, float d, float ta) {
    t = clamp(t, 0.0, T);
    float v = d / max(T - ta, 0.001);
    if (t < ta) return v * t * t / (2.0 * ta);
    if (t > T - ta) return d - v * (T - t) * (T - t) / (2.0 * ta);
    return v * (t - 0.5 * ta);
  }
  float pgEnv(float t, float T, float ta) { return smoothstep(0.0, ta, t) * smoothstep(T, T - ta, t); }
  // a foot through the stride: (how far ahead of where it stands at rest, in steps; how high, 0..1). c: 0..2 over two steps.
  vec2 pgFoot(float c) {
    const float W = 0.8, HALF = 0.6; // (in the air four fifths of a step; it lands 0.6 of a step ahead and leaves 0.6 behind)
    if (c < W) { float u = c / W; return vec2(mix(-HALF, HALF, smoothstep(0.0, 1.0, u)), sin(u * 3.14159)); }
    return vec2(HALF - (c - W), 0.0);
  }
  mat4 pgBone[6];
  void pgPose() {
    const float STEP = 0.24; // (PI is three's own)
    float tau = uPgT + pgA.x, D = pgA.y, vw = max(pgA.z, 0.01), gs = pgA.w, os = pgB.x, vs = max(pgB.y, 0.01), jo = pgB.z, jx = pgB.w;
    float s = 0.0, yaw = 0.0, g = 0.0, phi = 0.0, adv = 0.0, p = 0.0, kick = 0.0, out1 = 0.0, look = 1.0;
    float stepT = STEP / vw; // (seconds a step)
    if (D < 0.01) {
      // A BIRD THAT STANDS: now and then it shuffles round to face another way, stepping
      float P = 11.0 + 6.0 * pgH(gs), n = floor(tau / P), c = tau - n * P;
      float y0 = (pgH(gs + (n - 1.0) * 3.7) - 0.5) * 2.4, y1 = (pgH(gs + n * 3.7) - 0.5) * 2.4;
      float TT = 1.6 + abs(y1 - y0) * 0.8;
      yaw = mix(y0, y1, smoothstep(0.0, TT, c));
      g = pgEnv(c, TT, 0.4) * min(1.0, abs(y1 - y0) * 2.0);
      phi = c / stepT;
      // a stretch of the flippers in one cycle of three
      if (pgH(os + n * 1.3) < 0.33) { float st = clamp((c - 6.0) / 1.4, 0.0, 1.0); out1 = sin(st * PI) * (0.6 + 0.3 * sin(st * PI * 6.0)); }
    } else {
      // A BIRD ON AN ERRAND: stand at home (facing home) .. turn .. walk out .. stand .. turn .. slide or walk home
      float TS0 = 5.0 + 5.0 * pgH(gs), TTn = 2.0, ta = 0.5, TW = D / vw + ta, TS1 = 4.0 + 4.0 * pgH(gs + 1.7) + jo;
      float TF = 0.8, TU = 1.2, dS = max(D - 0.35, 0.0), TSl = dS / vs + 0.6;
      float TB = max(TW, TF + TSl + TU);
      float P = TS0 + TTn + TW + TS1 + TTn + TB + (jx - jo), n = floor(tau / P), c = tau - n * P; // (the time made up at home, after it)
      bool slide = pgH(gs + n * 7.13) < 0.6;
      float tw = (pgH(gs + 0.37) < 0.5 ? 1.0 : -1.0) * PI; // (which way round it turns)
      if (c < TS0) { yaw = PI; }
      else if ((c -= TS0) < TTn) { yaw = PI + tw * smoothstep(0.0, TTn, c); g = pgEnv(c, TTn, 0.4); phi = c / stepT; }
      else if ((c -= TTn) < TW) { yaw = 0.0; s = pgRun(c, TW, D, ta); g = pgEnv(c, TW, ta); phi = s / STEP; adv = 1.0; look = 0.3; }
      else if ((c -= TW) < TS1) { s = D; }
      else if ((c -= TS1) < TTn) { s = D; yaw = tw * smoothstep(0.0, TTn, c); g = pgEnv(c, TTn, 0.4); phi = c / stepT; }
      else {
        c -= TTn;
        yaw = tw;
        if (!slide) {
          s = D - pgRun(c, TW, D, ta); g = pgEnv(c, TW, ta); phi = (D - s) / STEP; adv = 1.0; look = 0.3;
        } else if (c < TF) {
          // down onto the belly, falling forward a little
          p = smoothstep(0.0, TF, c); s = D - 0.35 * p; out1 = sin(p * PI) * 0.6; look = 0.0;
        } else if ((c -= TF) < TSl) {
          float r = pgRun(c, TSl, dS, 0.3);
          // (the pushes: a surge with each kick, gone by the end)
          s = D - 0.35 - r; p = 1.0; kick = c * 2.0; look = 0.0;
          out1 = 0.25 * max(0.0, sin(c * 1.3 + gs));
        } else if ((c -= TSl) < TU) {
          // up again, the flippers out to push
          p = 1.0 - smoothstep(0.0, TU, c); s = 0.0; out1 = sin((1.0 - p) * PI) * 0.7; look = 0.0;
        } else { s = 0.0; }
      }
    }
    // THE BODY: along its route, turned its way, yawing with the stride, leaning into it, down on its belly (p), rolled onto the
    // foot that is down (about that foot's outer edge)
    float roll = g * 0.16 * sin(PI * phi) * (1.0 - p) + p * 0.06 * sin(kick * PI);
    float wob = g * 0.10 * cos(PI * phi) * adv * (1.0 - p);
    float lean = g * adv * 0.06 + p * 1.5;
    float side = roll > 0.0 ? -0.13 : 0.13;
    mat4 R = pgT(vec3(0.0, 0.0, s)) * pgRy(yaw);
    mat4 B = R * pgRy(wob) * pgAbout(vec3(0.0, 0.44, 0.0), pgRx(lean)) * pgAbout(vec3(side, 0.0, 0.0), pgRz(roll));
    pgBone[0] = B;
    // THE HEAD: looking about when it stands (a quick turn, then held), ahead when it walks, raised when it slides; held nearer
    // level than the body rolls
    float hp = tau * 0.55 + os * 9.0, hn = floor(hp), hf = hp - hn;
    float k0 = pgH(os + hn - 1.0) < 0.35 ? 0.25 : 1.0, k1 = pgH(os + hn) < 0.35 ? 0.25 : 1.0;
    float hy = mix((pgH(os + hn * 1.7 - 1.7) - 0.5) * 2.2 * k0, (pgH(os + hn * 1.7) - 0.5) * 2.2 * k1, smoothstep(0.0, 0.22, hf)) * look;
    float ht = mix(pgH(os + hn * 2.3 - 2.3) - 0.5, pgH(os + hn * 2.3) - 0.5, smoothstep(0.0, 0.22, hf)) * 0.5 * look;
    float hpi = g * adv * 0.12 - p * 1.0 + (pgH(os + hn * 3.1) - 0.6) * 0.3 * look;
    pgBone[1] = B * pgAbout(vec3(0.0, 1.16, 0.03), pgRy(hy) * pgRx(hpi) * pgRz(ht - roll * 0.6));
    // THE FLIPPERS: out when it walks (more on the side that is lifted), close when it stands, along its flanks when it slides
    float lift = 0.12 * sin(PI * phi) * g;
    float ab = 0.06 + g * 0.5 * (1.0 - p) + out1 + p * 0.22;
    float fw = g * 0.1 * cos(PI * phi) * (1.0 - p) - p * 0.35;
    pgBone[2] = B * pgAbout(vec3(0.27, 1.1, -0.02), pgRz(ab + lift) * pgRx(fw));
    pgBone[3] = B * pgAbout(vec3(-0.27, 1.1, -0.02), pgRz(-(ab - lift)) * pgRx(-fw));
    // THE FEET: held where they are put on the ice; behind it, kicking in turn, when it slides
    for (int k = 0; k < 2; k++) {
      float o = float(k), sg = 1.0 - 2.0 * o;
      vec2 f = pgFoot(mod(phi + o, 2.0));
      mat4 walk = R * pgT(vec3(0.0, f.y * 0.06 * g, f.x * STEP * g * adv));
      float kk = max(0.0, sin((kick + o) * PI));
      mat4 slid = R * pgT(vec3(0.0, 0.03 + 0.05 * kk, -0.6 - 0.14 * kk)) * pgAbout(vec3(sg * 0.13, 0.045, 0.16), pgRx(0.5));
      pgBone[4 + k] = p > 0.001 ? walk * (1.0 - p) + slid * p : walk;
    }
  }
  mat4 pgSkin() {
    // (beyond its range this copy is not drawn: the other mesh draws the bird there)
    vec3 ip = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    bool pgFar = distance(ip, cameraPosition) > ${FAR.toFixed(1)};
    if (pgFar == (uPgNear > 0.5)) return mat4(0.0);
    pgPose();
    int a = int(aBone.x + 0.5), b = int(aBone.y + 0.5);
    mat4 A = pgBone[0], Bm = pgBone[0];
    for (int i = 1; i < 6; i++) { if (i == a) A = pgBone[i]; if (i == b) Bm = pgBone[i]; }
    return a == b ? A : A * aBw + Bm * (1.0 - aBw);
  }`;

function penguinShader(sh, uT, near) {
  sh.uniforms.uPgT = uT;
  sh.uniforms.uPgNear = { value: near ? 1 : 0 };
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\n' + HEAD)
    .replace(
      '#include <beginnormal_vertex>',
      `mat4 pgSk = pgSkin();
      #include <beginnormal_vertex>
      objectNormal = mat3(pgSk) * objectNormal;`,
    )
    .replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed = (pgSk * vec4(transformed, 1.0)).xyz;`);
}

/** The model's vertices tagged with their bones: `parts` [first vertex, one past the last, (x, y, z) → [bone, bone, share of the first]]. */
export function penguinSkin(geo, parts) {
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
// the weights the builder uses: the body below the neck, the head above it, eased between; the rest whole
const sstep = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
export const PW = {
  bodyHead: (x, y) => [PB.HEAD, PB.BODY, sstep((y - 1.06) / 0.18)],
  head: () => [PB.HEAD, PB.HEAD, 1],
  body: () => [PB.BODY, PB.BODY, 1],
  flipper: (x) => (x > 0 ? [PB.FLIP_L, PB.FLIP_L, 1] : [PB.FLIP_R, PB.FLIP_R, 1]),
  foot: (x) => (x > 0 ? [PB.FOOT_L, PB.FOOT_L, 1] : [PB.FOOT_R, PB.FOOT_R, 1]),
};

/**
 * Where the birds go. `cands`: [{ x, z, s, ry }] the places the lake's dice gave (Frostbite.js `_lake`); `S` the scenery; `build(far)`
 * → { solid } the skinned bird. Groups them, gives each group its errand, keeps every route clear, and draws them.
 */
export function penguinsSetup(S, cands, build) {
  if (!cands || !cands.length) return null;
  const rng = makeRng(72),
    y0 = 0;
  // WHAT IS ALREADY ON THE LAKE: every placed prop (its footprint, from its shape), the mammoths' crossings, the road
  const CELL = 16,
    grid = new Map(),
    key = (i, j) => i * 100003 + j;
  const putC = (x, z, r) => {
    const k = key(Math.floor(x / CELL), Math.floor(z / CELL));
    let a = grid.get(k);
    if (!a) grid.set(k, (a = []));
    a.push(x, z, r);
  };
  let big = 2;
  const box = new Map();
  for (const b of S.sc.batches.values()) {
    const P = S.props[b.prop];
    if (!P || !b.mats.length) continue;
    if (!box.has(b.prop)) {
      const g = P.solid;
      if (!g.boundingBox) g.computeBoundingBox();
      const bb = g.boundingBox;
      // (flat things lying on the ground, a sheet of ice or a decal, are walked over: only what stands up counts)
      box.set(b.prop, bb.max.y - bb.min.y < 0.25 ? 0 : Math.max(-bb.min.x, bb.max.x, -bb.min.z, bb.max.z));
    }
    const r0 = box.get(b.prop);
    if (!r0) continue;
    for (let i = 0; i < b.mats.length; i += 16) {
      const sc = Math.hypot(b.mats[i], b.mats[i + 1], b.mats[i + 2]),
        r = r0 * sc;
      if (r > 120) continue; // (something that big is the land or the lake itself)
      big = Math.max(big, r);
      putC(b.mats[i + 12], b.mats[i + 14], r);
    }
  }
  const hits = (x, z, r) => {
    const reach = Math.ceil((r + big) / CELL),
      ci = Math.floor(x / CELL),
      cj = Math.floor(z / CELL);
    for (let a = -reach; a <= reach; a++)
      for (let c = -reach; c <= reach; c++) {
        const L = grid.get(key(ci + a, cj + c));
        if (!L) continue;
        for (let q = 0; q < L.length; q += 3) if (Math.hypot(L[q] - x, L[q + 1] - z) < r + L[q + 2]) return true;
      }
    return false;
  };
  const mam = (S._mamList || []).map(({ o, f }) => ({ p: f.p, r: f.r, a: (o.lat || 0) - (o.amp || 0) - 8, b: (o.lat || 0) + (o.amp || 0) + 8 }));
  const nearMam = (x, z) =>
    mam.some((m) => {
      const t = Math.max(m.a, Math.min(m.b, (x - m.p.x) * m.r.x + (z - m.p.z) * m.r.z));
      return Math.hypot(x - (m.p.x + m.r.x * t), z - (m.p.z + m.r.z * t)) < 12;
    });
  const clear = (x, z, r) => S._onIce(x, z) && S.occ.free(x, z, 6, 0, 12) && !nearMam(x, z) && !hits(x, z, r);
  // a route: home, and D metres along heading h; every 1.5 m of it clear
  const route = (x, z, h, D, r) => {
    const pts = [];
    for (let d = 0; d <= D + 0.01; d += 1.5) {
      const px = x + Math.sin(h) * d,
        pz = z + Math.cos(h) * d;
      if (!clear(px, pz, r)) return null;
      pts.push(px, pz);
    }
    return pts;
  };
  // (the routes taken so far, so no two groups' cross and no two birds stand in one another)
  //  (birds of one file share their line: they are kept apart in time instead)
  const taken = [];
  const free = (pts, gid, file) => {
    for (let i = 0; i < pts.length; i += 2) for (const t of taken) if ((!file || t.g !== gid) && Math.hypot(t.x - pts[i], t.z - pts[i + 1]) < 1.3) return false;
    return true;
  };
  const birds = [];
  const want = cands.length;
  for (let ci = 0; ci < cands.length && birds.length < want; ci++) {
    const c = cands[ci],
      walker = rng() < 0.55,
      n = walker ? 1 + Math.floor(rng() * 5) : 2 + Math.floor(rng() * 5),
      h = rng() * 6.2832,
      D = rng.range(8, 20),
      gs = rng() * 100,
      t0 = rng() * 1000;
    for (let j = 0; j < n && birds.length < want; j++) {
      const s = rng.range(0.8, 1.4),
        r = 0.45 * s + 0.6;
      let x, z, yaw, d;

      if (walker) {
        const lat = rng.range(-0.4, 0.4);
        x = c.x - Math.sin(h) * j * SPACING + Math.cos(h) * lat;
        z = c.z - Math.cos(h) * j * SPACING - Math.sin(h) * lat;
        yaw = h;
        d = D;
      } else {
        const a = rng() * 6.2832,
          rr = j ? rng.range(1.2, 2.8) : 0;
        x = c.x + Math.cos(a) * rr;
        z = c.z + Math.sin(a) * rr;
        yaw = rng() * 6.2832;
        d = 0;
      }
      // (a bird of a file whose way is not clear ends the file there: one standing in the line would be walked through)
      const pts = route(x, z, yaw, d, r);
      if (!pts || !free(pts, ci, d > 0)) {
        if (walker) break;
        continue;
      }
      for (let i = 0; i < pts.length; i += 2) taken.push({ x: pts[i], z: pts[i + 1], g: ci });
      birds.push({
        x,
        z,
        s,
        yaw,
        D: d,
        gs: d ? gs : gs + j * 0.31,
        t0: t0 - j * LAG,
        jo: d ? (n - 1 - j) * 4 * LAG : 0,
        jx: d ? (n - 1) * 4 * LAG : 0,
        os: rng() * 100,
      });
    }
  }
  if (!birds.length) return null;
  // ── the meshes ──
  const near = build(false),
    far = build(true),
    n = birds.length;
  let maxD = 0;
  for (const b of birds) maxD = Math.max(maxD, b.D / b.s);
  for (const G of [near, far]) {
    G.computeBoundingSphere();
    G.boundingSphere.radius += maxD + 0.5; // (its route is in its own space: the sphere reaches along it)
  }
  const A = new Float32Array(n * 4),
    Bv = new Float32Array(n * 4);
  birds.forEach((b, i) => {
    A.set([b.t0, b.D / b.s, WALK / b.s, b.gs], i * 4);
    Bv.set([b.os, SLIDE / b.s, b.jo, b.jx], i * 4);
  });
  const uT = { value: 0 };
  if (!S.timeUniforms.includes(uT)) S.timeUniforms.push(uT);
  const M = new Matrix4(),
    Q = new Quaternion(),
    E = new Euler(),
    V = new Vector3(),
    SC = new Vector3();
  const meshes = [];
  for (const [geo, isNear] of [
    [near, true],
    [far, false],
  ]) {
    geo.setAttribute('pgA', new InstancedBufferAttribute(A, 4));
    geo.setAttribute('pgB', new InstancedBufferAttribute(Bv, 4));
    const mat = S.propMat.clone();
    if (S.gfx && S.gfx.register) S.gfx.register(mat);
    S._grain(mat, null, (sh) => penguinShader(sh, uT, isNear));
    mat.customProgramCacheKey = () => 'penguin:' + (isNear ? 'n' : 'f') + surfaceKey() + (mat.defines && mat.defines.USE_CSM ? ':csm' : '');
    const m = new InstancedMesh(geo, mat, n);
    birds.forEach((b, i) => m.setMatrixAt(i, M.compose(V.set(b.x, y0, b.z), Q.setFromEuler(E.set(0, b.yaw, 0)), SC.setScalar(b.s))));
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
    m.name = 'penguin';
    m.castShadow = false; // (as the props were)
    m.receiveShadow = true;
    S.group.add(m);
    meshes.push(m);
  }
  S._penguins = { birds, meshes, uT }; // (for the review tools)
  return S._penguins;
}
