// Now and then a wave crosses open water: one long swell, bowed like a drawn bow with its ends hanging back, that rises out of
// the flat, travels slowly downwind for half a minute and sinks away again. It is a real shape, not a picture of one: a strip of
// surface lifted into a hump (steeper in front), shaded as the water it stands on is shaded, so it catches the sky and the sun
// on its faces and hides what is behind it. A handful exist per world, mostly resting. Still water only: the liquids a world
// lists (SceneryBase.liquids) say where, and a fast river is not listed.
import { BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, Mesh, ShaderMaterial, Vector3, Vector4 } from 'three';
import { Sparks } from './Particles.js';
import { SEA_LIFT, stillSea } from './Ocean.js';

const VERT = /* glsl */ `
attribute vec2 uvw;            // U along the crest, V across it: both -1..1
uniform vec4 uPos;             // the middle of the crest (x, z), the water's level, how far risen (0..1)
uniform vec4 uDir;             // which way it travels (unit x, z), half its length, half its width
uniform vec3 uShape;           // height, bow (how far the ends hang back, as a share of the half length), seed
varying vec3 vWorld, vN; varying float vH;
${SEA_LIFT}
float hump(float U, float V) {
  float ends = pow(max(1.0 - U * U, 0.0), 1.4);
  float v2 = V + 0.3 * (1.0 - V * V);                                    // leaning the way it goes
  return ends * pow(max(cos(v2 * 1.5708), 0.0), 2.0) * (0.78 + 0.22 * sin(U * 5.0 + uShape.z * 3.0));
}
vec3 surf(float U, float V) {
  float ends = pow(max(1.0 - U * U, 0.0), 1.4);
  float wob = sin(U * 4.3 + uShape.z * 6.0) * 0.5 + sin(U * 9.1 + uShape.z * 11.0) * 0.25;      // no crest is a ruled line
  float along = U * uDir.z, across = V * uDir.w * (0.5 + 0.5 * ends) - uShape.y * uDir.z * U * U + wob * uDir.w * 0.3;
  vec2 d = uDir.xy, s = vec2(-d.y, d.x), xz = uPos.xy + s * along + d * across;
  return vec3(xz.x, uPos.z + 0.04 + uShape.x * uPos.w * hump(U, V) + seaLift(xz), xz.y);      // (on an open sea it rides the sea's own heave)
}
void main() {
  float U = uvw.x, V = uvw.y, e = 0.02;
  vec3 p = surf(U, V);
  vec3 n = cross(surf(U, V + e) - surf(U, V - e), surf(U + e, V) - surf(U - e, V)); float nl = length(n);
  vN = nl > 1e-7 ? n / nl : vec3(0.0, 1.0, 0.0);      // (flat at its rim, where there is nothing to cross)
  if (vN.y < 0.0) vN = -vN;
  vH = hump(U, V); vWorld = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const FRAG = /* glsl */ `
precision highp float;
uniform samplerCube uSky; uniform vec3 uSun, uDeep, uLit; uniform float uTime, uDay, uThin; uniform vec4 uPos, uDir;
varying vec3 vWorld, vN; varying float vH;
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), f.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), f.x), f.y); }
float chop(vec2 p) { float t = uTime; return vnoise(p * 0.035 + vec2(t * 0.11, -t * 0.07)) * 0.55 + vnoise(p * 0.11 + vec2(-t * 0.21, t * 0.17)) * 0.22; }
void main() {
  vec3 toCam = cameraPosition - vWorld; float dist = length(toCam); vec3 V = toCam / dist;
  // the same small chop the flat water has, carried over the hump, so the wave is made of the sea and not laid on it
  float h0 = chop(vWorld.xz), hx = chop(vWorld.xz + vec2(1.5, 0.0)), hz = chop(vWorld.xz + vec2(0.0, 1.5));
  vec3 N = normalize(vN + vec3((h0 - hx) / 1.5 * 2.2, 0.0, (h0 - hz) / 1.5 * 2.2) * 0.5);
  float ndv = max(dot(N, V), 0.0), fres = 0.02 + 0.98 * pow(1.0 - ndv, 5.0);
  vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.02; R = normalize(R);
  vec3 refl = textureCube(uSky, R, 1.0).rgb;
  float facing = clamp(dot(N, normalize(vec3(uSun.x, 0.35, uSun.z))) * 0.5 + 0.5, 0.0, 1.0);
  // its two faces are not alike: the front, which it leans over, stands in its own shadow and shows the deep water; the back is
  // turned up to the sky and the light comes through the top of it
  vec2 nh = vN.xz; float nhl = length(nh), steep = clamp((1.0 - vN.y) * 9.0, 0.0, 1.0), front = nhl > 1e-5 ? dot(nh / nhl, uDir.xy) : 0.0;
  float lee = steep * smoothstep(0.0, 0.7, front), back = steep * smoothstep(0.0, 0.7, -front);
  vec3 body = mix(uDeep, uLit, facing * facing);
  body = mix(body, uDeep * 0.4, lee * 0.9);
  body = mix(body, uLit * 1.7, back * 0.55) + uLit * 0.9 * pow(vH, 3.0);
  fres *= 1.0 - 0.75 * lee;
  vec3 col = mix(body * uDay, refl, fres);
  float spec = pow(max(dot(R, uSun), 0.0), 420.0) * 60.0 + pow(max(dot(R, uSun), 0.0), 40.0) * 0.9;
  col += vec3(1.0, 0.70, 0.38) * spec * fres * 2.2 * mix(0.25, 1.0, uDay);
  // a little white along the top where it is steepest, broken up, never a painted stripe
  float cap = smoothstep(0.66, 0.97, vH) * smoothstep(0.34, 0.7, vnoise(vWorld.xz * 0.55 + uTime * 0.25) * 0.7 + vnoise(vWorld.xz * 1.9 - uTime * 0.2) * 0.3) * uPos.w;
  col = mix(col, vec3(0.9, 0.96, 0.97) * (0.5 + 0.5 * uDay), clamp(cap * 0.8 + smoothstep(0.93, 1.0, vH) * 0.25 * uPos.w, 0.0, 1.0));
  float capA = clamp(cap * 0.8 + smoothstep(0.93, 1.0, vH) * 0.25 * uPos.w, 0.0, 1.0);
  if (uThin > 0.5) {
    // Water with a face of its own (a lake with its net of light, a pond): the wave is that water lifted, so the water itself is
    // left to show through, and only what the lifting does to it is painted: the front in its own shadow, the back catching the
    // light, the sky in the steep of it, the white at the top.
    float aL = lee * 0.85 + smoothstep(0.15, 0.6, vH) * (1.0 - smoothstep(0.6, 0.95, vH)) * 0.12, aB = back * 0.6 + pow(vH, 3.0) * 0.3, aR = fres * steep * 0.5;
    vec3 c = (uDeep * 0.3 * uDay * aL + uLit * 2.2 * uDay * aB + refl * aR) / max(aL + aB + aR, 1e-4);
    float a = clamp(aL + aB + aR, 0.0, 0.85);
    c = mix(c, vec3(0.9, 0.96, 0.97) * (0.5 + 0.5 * uDay), capA); a = max(a, capA);
    gl_FragColor = vec4(c, a * smoothstep(0.0, 0.2, vH) * smoothstep(0.0, 0.25, uPos.w));
    return;
  }
  vec3 hd = normalize(vec3(-V.x, 0.015, -V.z));
  col = mix(col, textureCube(uSky, hd, 4.0).rgb, clamp(1.0 - exp(-dist / 26000.0), 0.0, 1.0));
  gl_FragColor = vec4(col, smoothstep(0.0, 0.2, vH) * smoothstep(0.0, 0.25, uPos.w));
}`;

// ── what a wave does to the things standing in the water it crosses ────────────────────────────────────────────────────────
// The crest reaches a post, a hull, a rock: the water slops up against it, and rings run out from it, drifting downwind as they
// go and dying in a few seconds. One mesh of a few dozen flat squares, each drawn as rings by the shader from the moment it was
// set off: nothing is simulated. The same white, at the same height, as the collar of foam the thing already wears
// (SceneryBase._contactFoam), so the rings read as that collar answering the wave.
const RING_SPREAD = 9,
  RING_LIFE = 4.6,
  RINGS = 72;
const RING_VERT = /* glsl */ `
attribute vec2 aQ; attribute vec3 aT;      // the corner (-1..1), and (when it was set off, the thing's radius, how hard)
varying vec2 vQ; varying vec3 vT; varying vec3 vWorld;
void main() { float R = aT.y + ${RING_SPREAD.toFixed(1)}; vQ = aQ * R; vT = aT; vec3 p = position + vec3(vQ.x, 0.0, vQ.y); vWorld = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
const RING_FRAG = /* glsl */ `
precision highp float;
uniform float uTime, uDay; uniform vec2 uWind;
varying vec2 vQ; varying vec3 vT; varying vec3 vWorld;
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), f.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), f.x), f.y); }
void main() {
  float a = uTime - vT.x; if (a < 0.0 || a > ${RING_LIFE.toFixed(1)} || vT.z <= 0.0) discard;
  float life = a / ${RING_LIFE.toFixed(1)}, r0 = vT.y, d0 = length(vQ);
  vec2 q = vQ - uWind * 0.55 * a;                                           // the rings are carried downwind as they open
  float d = length(q), ang = atan(q.y, q.x);
  float rf = r0 + 0.35 + 2.0 * a * (1.0 - 0.38 * life);                     // the front, slowing as it spreads
  float x = d - rf, lam = 1.05 + 0.75 * life;                               // behind the front the ripples follow, each fainter
  float train = (1.0 - smoothstep(0.0, 0.3, x)) * exp(min(x, 0.0) * 0.62);
  float wob = (vnoise(vec2(ang * 2.2, a * 0.6) + vT.x) - 0.5) * 0.5;         // never a compass-drawn circle
  float line = smoothstep(0.5, 0.96, cos((x + wob) / lam * 6.2832));
  float ring = line * train * (0.5 + 0.5 * vnoise(vWorld.xz * 2.1 + a * 0.4));
  ring *= 0.65 + 0.35 * dot(q / max(d, 1e-3), uWind);                       // stronger in the lee of the thing, where the wave has wrapped round it
  // the slop up against the thing itself, in the first second
  float slosh = (1.0 - smoothstep(r0 + 0.1, r0 + 1.3, d0)) * (1.0 - smoothstep(0.15, 1.25, a)) * (0.6 + 0.4 * vnoise(vWorld.xz * 3.3));
  float al = clamp(ring * 0.8 + slosh * 0.9, 0.0, 1.0) * (1.0 - life) * (1.0 - life * 0.5) * min(vT.z, 1.0);
  al *= smoothstep(r0 - 0.3, r0 + 0.05, d0) * (1.0 - smoothstep(r0 + ${(RING_SPREAD * 0.8).toFixed(1)}, r0 + ${RING_SPREAD.toFixed(1)}, d0));
  if (al < 0.004) discard;
  gl_FragColor = vec4(vec3(0.9, 0.98, 0.96) * (0.55 + 0.45 * uDay), al);
}`;

let GEO = null;
function geo() {
  if (GEO) return GEO;
  const NU = 56,
    NV = 12,
    uv = [],
    idx = [];
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) uv.push((i / NU) * 2 - 1, (j / NV) * 2 - 1);
  for (let j = 0; j < NV; j++)
    for (let i = 0; i < NU; i++) {
      const a = j * (NU + 1) + i,
        b = a + NU + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  GEO = new BufferGeometry();
  GEO.setAttribute('uvw', new BufferAttribute(new Float32Array(uv), 2));
  GEO.setAttribute('position', new BufferAttribute(new Float32Array((uv.length / 2) * 3), 3));
  GEO.setIndex(idx);
  return GEO;
}

export class Swell {
  /**
   * @param o.bodies [{ level, clear(x, z) → may a wave be here, small?: a pond or lake (short low waves), deep?, lit?: its colours, thin?: water with a face of its own, which the wave lets show through }]
   * @param o.wind   [x, z] unit: which way they travel
   * @param o.sky, o.sun, o.day, o.uTime   as the sea has them
   */
  constructor(o, parent, count = 5) {
    this.bodies = o.bodies;
    this.wind = o.wind;
    this.waves = [];
    this.t = 0;
    this.uTime = o.uTime;
    /** The things standing in the water: [{ x, z, y (the water's level there), r }]. Given by the world once it knows (SceneryBase). */
    this.objects = [];
    {
      // the rings (see RING_FRAG)
      const g = new BufferGeometry(),
        n = RINGS * 4,
        q = new Float32Array(n * 2),
        idx = [];
      for (let i = 0; i < RINGS; i++) {
        q.set([-1, -1, 1, -1, -1, 1, 1, 1], i * 8);
        idx.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 1, i * 4 + 2, i * 4 + 3);
      }
      g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3).setUsage(DynamicDrawUsage));
      g.setAttribute('aQ', new BufferAttribute(q, 2));
      g.setAttribute('aT', new BufferAttribute(new Float32Array(n * 3), 3).setUsage(DynamicDrawUsage));
      g.setIndex(idx);
      const mat = new ShaderMaterial({
        vertexShader: RING_VERT,
        fragmentShader: RING_FRAG,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -4,
        uniforms: { uTime: o.uTime, uDay: { value: o.day === undefined ? 1 : o.day }, uWind: { value: { x: o.wind[0], y: o.wind[1] } } },
      });
      this.rings = new Mesh(g, mat);
      this.rings.frustumCulled = false;
      this.rings.renderOrder = 5;
      this.rings.name = 'swellrings';
      this.rings.matrixAutoUpdate = false;
      this.rings.userData.dynamic = true;
      parent.add(this.rings);
      this.ringAt = 0;
      this.spray = new Sparks(260);
      this.spray.points.userData.dynamic = true;
      parent.add(this.spray.points);
    }
    let seed = 7;
    this.rnd = (a = 0, b = 1) => {
      seed = (seed * 16807) % 2147483647;
      return a + (b - a) * (seed / 2147483647);
    };
    for (let i = 0; i < count; i++) {
      const mat = new ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        uniforms: {
          uSky: { value: o.sky },
          uSun: { value: o.sun },
          uDay: { value: o.day === undefined ? 1 : o.day },
          uTime: o.uTime,
          uThin: { value: 0 },
          uDeep: { value: new Vector3(0.01, 0.085, 0.13) },
          uLit: { value: new Vector3(0.03, 0.3, 0.33) },
          uPos: { value: new Vector4(0, 0, 0, 0) },
          uDir: { value: new Vector4(1, 0, 30, 4) },
          uShape: { value: new Vector3(0.7, 0.2, i) },
          ...(o.sea || stillSea()),
        },
      });
      const mesh = new Mesh(geo(), mat);
      mesh.frustumCulled = false;
      mesh.visible = false;
      mesh.renderOrder = 3.5; // (over the sea and over a lake's own surface, under the foam that lies on them)
      mesh.name = 'swell';
      mesh.matrixAutoUpdate = false;
      mesh.userData.dynamic = true;
      parent.add(mesh);
      this.waves.push({
        mesh,
        u: mat.uniforms,
        on: false,
        wait: 3 + i * this.rnd(5, 9),
        age: 0,
        x: 0,
        z: 0,
        speed: 3,
        rise: 5,
        hold: 20,
        fall: 6,
        body: null,
        half: 30,
      });
    }
  }
  /** A wave has reached a thing in the water: the slop against it, the rings, and a few drops thrown up on the side the wave came from. */
  react(o, hard) {
    const g = this.rings.geometry,
      P = g.attributes.position,
      T = g.attributes.aT,
      i = (this.ringAt++ % RINGS) * 4,
      [wx, wz] = this.wind;
    for (let k = 0; k < 4; k++) {
      P.setXYZ(i + k, o.x, o.y + 0.12, o.z);
      T.setXYZ(i + k, this.uTime.value, o.r, hard);
    }
    P.needsUpdate = true;
    T.needsUpdate = true;
    const n = Math.round(3 + 7 * Math.min(1, hard)),
      rr = o.r + 0.15;
    this.spray.burst(n, o.x - wx * rr, o.y + 0.15, o.z - wz * rr, wx * 0.8, 2.6 + 2.2 * hard, wz * 0.8, 1.3 + o.r * 0.5, 0.9, 0.98, 1.0, 0.75, 0.1, 12, 0.6);
  }
  /** May a wave of this half-length stand here, on this body? (its middle, both ends and a little ahead) */
  _fits(b, x, z, half) {
    const [wx, wz] = this.wind,
      sx = -wz,
      sz = wx;
    return (
      b.clear(x, z) &&
      b.clear(x + sx * half * 0.75, z + sz * half * 0.75) &&
      b.clear(x - sx * half * 0.75, z - sz * half * 0.75) &&
      b.clear(x + wx * 10, z + wz * 10)
    );
  }
  tick(dt, eye) {
    const [wx, wz] = this.wind;
    this.spray.update(dt);
    for (const w of this.waves) {
      if (!w.on) {
        w.wait -= dt;
        if (w.wait > 0) continue;
        w.wait = this.rnd(1.5, 4); // (no room found this time: look again shortly)
        const b = this.bodies[Math.floor(this.rnd(0, this.bodies.length - 1e-6))],
          small = !!b.small;
        const half = small ? this.rnd(4.5, 8) : this.rnd(24, 58),
          a = this.rnd(0, 6.2832),
          d = small ? this.rnd(10, 90) : this.rnd(50, 260);
        // somewhere round the camera, a little upwind of it, so that it comes past
        const x = eye.x + Math.cos(a) * d - wx * (small ? 8 : 40),
          z = eye.z + Math.sin(a) * d - wz * (small ? 8 : 40);
        if (!this._fits(b, x, z, half)) continue;
        w.on = true;
        w.body = b;
        w.x = x;
        w.z = z;
        w.age = 0;
        w.half = half;
        w.speed = small ? this.rnd(1.1, 1.8) : this.rnd(2.2, 3.8);
        w.rise = this.rnd(4, 7);
        w.hold = small ? this.rnd(9, 16) : this.rnd(16, 32);
        w.fall = this.rnd(5, 8);
        w.u.uDir.value.set(wx, wz, half, small ? this.rnd(1.1, 1.6) : this.rnd(3.0, 4.2));
        w.u.uShape.value.set(small ? this.rnd(0.32, 0.5) : this.rnd(1.3, 2.1), this.rnd(0.1, 0.3), this.rnd(0, 10));
        w.u.uThin.value = b.thin ? 1 : 0;
        if (b.deep) w.u.uDeep.value.set(b.deep[0], b.deep[1], b.deep[2]);
        else w.u.uDeep.value.set(0.01, 0.085, 0.13);
        if (b.lit) w.u.uLit.value.set(b.lit[0], b.lit[1], b.lit[2]);
        else w.u.uLit.value.set(0.03, 0.3, 0.33);
        w.mesh.visible = true;
        // the things it will meet on its way: those in its path, on its water
        w.bow = w.u.uShape.value.y;
        w.tall = w.u.uShape.value.x;
        w.hit = new Set();
        w.near = [];
        {
          const sx = -wz,
            sz = wx,
            run = w.speed * (w.rise + w.hold + w.fall) + 10;
          this.objects.forEach((ob, i) => {
            if (Math.abs(ob.y - b.level) > 0.6) return;
            const dx = ob.x - x,
              dz = ob.z - z,
              al = dx * sx + dz * sz,
              ac = dx * wx + dz * wz;
            if (Math.abs(al) < half && ac > -6 && ac < run) w.near.push(i);
          });
        }
      }
      w.age += dt;
      w.x += wx * w.speed * dt;
      w.z += wz * w.speed * dt;
      // it has run out of water (a shore, a road, the end of the lake): it goes down where it is, quickly
      if (w.age < w.rise + w.hold && !this._fits(w.body, w.x, w.z, w.half * 0.6))
        w.age = Math.max(w.age, w.rise + w.hold + w.fall * (1 - Math.min(1, w.age / w.rise)));
      const up = Math.min(1, w.age / w.rise),
        down = Math.max(0, (w.age - w.rise - w.hold) / w.fall),
        k = up * up * (3 - 2 * up) * (1 - Math.min(1, down));
      w.u.uPos.value.set(w.x, w.z, w.body.level, k);
      if (k > 0.3 && w.near && w.near.length) {
        // has the crest just passed any of them?
        const sx = -wz,
          sz = wx;
        for (const i of w.near) {
          if (w.hit.has(i)) continue;
          const ob = this.objects[i],
            dx = ob.x - w.x,
            dz = ob.z - w.z,
            U = (dx * sx + dz * sz) / w.half;
          if (Math.abs(U) > 0.94) continue;
          const rel = dx * wx + dz * wz + w.bow * w.half * U * U; // how far ahead of the crest it still is (the crest is bowed: its ends hang back)
          if (rel > 0.5) continue;
          w.hit.add(i);
          if (rel < -5) continue;
          if ((ob.x - eye.x) ** 2 + (ob.z - eye.z) ** 2 > 380 * 380) continue;
          this.react(ob, k * Math.pow(Math.max(0, 1 - U * U), 1.4) * Math.min(1.3, 0.45 + w.tall * 0.5));
        }
      }
      if (down >= 1) {
        w.on = false;
        w.mesh.visible = false;
        w.wait = this.rnd(7, 26);
      }
    }
  }
}
