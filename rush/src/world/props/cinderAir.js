// THE AIR OF CINDER'S CRATER, and the crust at the edge of its lake (used by scenery/Cinder.js `_caldera`).
//
// The owner, 13 December, of the crater: "add a smoky mist to the lava surface as well, and some rising smoke .. I also want
// rising embers, some jumping lava explosions". What there was: three faint sheets of mist, point-sprite smoke a few metres
// wide that could not be made out, embers too small to see, and a lake whose edge was a hard bright circle. A review on the
// owner's card found that from the road (the Caldera Ring, s 1511-2501, on the 62 degree banked wall at the rim) the lake
// itself is never in view: the driver sees only the air over the crater's far wall, a band from about 130 m out from the
// middle to the rim, 15 to 100 degrees ahead round the ring, between about 150 m and 350 m up. So what is meant to be seen
// from the road has to reach that band:
//   `puffs`   soft smoke: camera-facing (or, `flat`, lying) sheets with a soft broken edge, each one living its whole life in
//             the vertex shader (no work on the CPU, one draw for all of a kind). Used for the columns that climb the crater's
//             walls from the lake and roll over the rim (hot air hugs the wall of a crater going up), lit red from below;
//             and for the mist bank lying on the lake.
//   `embers`  sparks going up out of the lake, spreading out to the walls as they climb and carried on up past the road.
//   `crust`   a shelf of chilled crust round the lake's edge, broken into plates, the fire showing between them, its inner
//             edge ragged and changing as plates break off and drift: no circle anywhere.
// Nothing here is a polygon you can see the shape of: every sheet fades to nothing before its edge.
import { PX } from '../../core/Px.js';
import {
  AdditiveBlending,
  DoubleSide,
  BufferAttribute,
  BufferGeometry,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  Points,
  ShaderMaterial,
  Vector3,
} from 'three';
import { lavaTex, LAVA } from '../../render/Lava.js';
import { makeRng } from '../../core/math.js';

/**
 * Soft smoke. `src`: [{ x, y, z, wx?, wz? }]: where each stream comes from, and (wx, wz) the way it leans, metres over its whole
 * rise (it goes up the wall it hugs, or drifts). o: { per, life, rise, size: [at birth, at the top], spread, col, low (the light
 * from under it), lowH (how far up that light reaches), alpha, flat, seed, range }.
 */
export function puffs(src, o, uTime) {
  const per = o.per || 20,
    n = src.length * per,
    rng = makeRng(o.seed || 5),
    base = new Float32Array(n * 3),
    seed = new Float32Array(n * 4),
    wind = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const p = src[Math.floor(i / per)];
    base[i * 3] = p.x;
    base[i * 3 + 1] = p.y;
    base[i * 3 + 2] = p.z;
    seed[i * 4] = ((i % per) + rng() * 0.7) / per;
    seed[i * 4 + 1] = rng();
    seed[i * 4 + 2] = rng();
    seed[i * 4 + 3] = rng();
    wind[i * 2] = p.wx || 0;
    wind[i * 2 + 1] = p.wz || 0;
  }
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('aBase', new InstancedBufferAttribute(base, 3));
  g.setAttribute('aSeed', new InstancedBufferAttribute(seed, 4));
  g.setAttribute('aWind', new InstancedBufferAttribute(wind, 2));
  g.instanceCount = n;
  const [s0, s1] = o.size || [20, 80],
    col = o.col || [0.16, 0.11, 0.1],
    low = o.low || [2.2, 0.35, 0.05];
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide, // (a sheet lying flat is seen from above and from below)
    uniforms: {
      uTime,
      uLava: lavaTex(),
      uA: { value: [o.life || 30, o.rise || 200, s0, s1] },
      uB: { value: [o.spread || 10, o.flat ? 1 : 0, o.alpha || 0.5, o.range || 2500] },
      uCol: { value: new Vector3(...col) },
      uLow: { value: new Vector3(...low) },
      uLowH: { value: o.lowH || 60 },
      // (r13, columns: how much darker a sheet is at the top of its climb than at its root, and how much denser the sheets on the
      //  column's own line are than the ones that wander off it: 0, 0 for a bank of mist)
      uD: { value: [o.dark || 0, o.core || 0] },
    },
    vertexShader: `attribute vec3 aBase; attribute vec4 aSeed; attribute vec2 aWind;
      uniform float uTime, uLowH; uniform vec4 uA, uB; uniform vec2 uD; varying vec2 vUv; varying vec2 vN; varying float vA, vLow, vUp;
      void main(){
        float ph = fract(uTime / uA.x * (0.85 + aSeed.y * 0.3) + aSeed.x);
        // (it goes up fast where it leaves the heat and slows as it cools; it goes out as it goes up, hugging the crater's wall)
        float up = 1.0 - pow(max(1.0 - ph, 0.0), 1.45);
        float le = pow(up, 0.8);
        vec3 c = aBase + vec3(aWind.x * le, uA.y * up, aWind.y * le);
        float an = aSeed.z * 6.283 + ph * 2.2 * (aSeed.w - 0.5);
        c.xz += vec2(cos(an), sin(an)) * uB.x * (0.2 + up) * (0.4 + 0.6 * aSeed.w);
        float sz = mix(uA.z, uA.w, sqrt(ph)) * (0.75 + 0.5 * aSeed.y);
        float ro = aSeed.w * 6.283 + uTime * 0.04 * (aSeed.y - 0.5);
        vec2 q = mat2(cos(ro), sin(ro), -sin(ro), cos(ro)) * position.xy * sz;
        vec4 mv;
        if (uB.y > 0.5) mv = viewMatrix * vec4(c + vec3(q.x, 0.0, q.y), 1.0);
        else { mv = viewMatrix * vec4(c, 1.0); mv.xy += q; }
        vUv = position.xy + 0.5;
        vN = aSeed.yz * 3.0 + vec2(ph * 0.35, -ph * 0.2);
        vLow = exp(-(c.y - aBase.y) / uLowH);
        vA = smoothstep(0.0, 0.1, ph) * (1.0 - smoothstep(0.68, 1.0, ph));
        vA *= smoothstep(sz * 0.25, sz * 0.9, -mv.z) * (1.0 - smoothstep(uB.w * 0.7, uB.w, -mv.z));
        vA *= 1.0 + uD.y * (0.45 - aSeed.w * 1.1);
        vUp = up;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `precision highp float; uniform sampler2D uLava; uniform vec4 uB; uniform vec3 uCol, uLow; uniform vec2 uD;
      varying vec2 vUv; varying vec2 vN; varying float vA, vLow, vUp;
      void main(){
        vec2 d = vUv - 0.5;
        float n = texture2D(uLava, vUv * 0.42 + vN).b * 0.6 + texture2D(uLava, vUv * 1.1 - vN * 1.3).a * 0.4;
        float r = length(d) * 2.0 + (n - 0.5) * 0.95;
        float a = smoothstep(1.0, 0.15, r) * vA * uB.z;
        a *= 0.55 + 0.9 * n;
        if (a < 0.004) discard;
        vec3 c = uCol * (0.55 + 0.8 * n) * (1.0 - uD.x * smoothstep(0.1, 0.8, vUp)) + uLow * vLow * (0.4 + 0.9 * n);
        gl_FragColor = vec4(c, min(a, 1.0));
      }`,
  });
  const m = new Mesh(g, mat);
  m.frustumCulled = false;
  m.matrixAutoUpdate = false;
  m.renderOrder = o.order || 6;
  m.userData.liquid = true;
  return m;
}

/**
 * Embers going up out of the lake: `n` sparks born on the lake (centre cx, cz, within rIn) at y0, climbing to y1 and spreading
 * out to rOut as they climb (the heat goes up the walls), turning about the crater as they go.
 */
export function embers({ cx, cz, rIn, rOut, y0, y1, n = 2400, life = 14, size = 1.6, seed = 9 }, uTime) {
  const rng = makeRng(seed),
    pos = new Float32Array(n * 3),
    sd = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const a = rng() * 6.283,
      r = Math.sqrt(rng()) * rIn;
    pos[i * 3] = a;
    pos[i * 3 + 1] = r;
    pos[i * 3 + 2] = 0;
    sd[i * 4] = rng();
    sd[i * 4 + 1] = rng();
    sd[i * 4 + 2] = rng();
    sd[i * 4 + 3] = rng();
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('aSeed', new BufferAttribute(sd, 4));
  g.boundingSphere = null;
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      uPxK: PX,
      uTime,
      uC: { value: [cx, cz, rOut, size] },
      uY: { value: [y0, y1, life, 0] },
      uHot: { value: new Vector3(...LAVA.hot) },
      uMid: { value: new Vector3(...LAVA.mid) },
    },
    vertexShader: `attribute vec4 aSeed; uniform float uTime; uniform vec4 uC, uY; varying float vA, vK;
      uniform float uPxK; void main(){
        float ph = fract(uTime / uY.z * (0.7 + aSeed.y * 0.6) + aSeed.x);
        float r = mix(position.y, uC.z * (0.75 + 0.25 * aSeed.w), pow(ph, 1.3));
        float a = position.x + ph * (aSeed.z - 0.5) * 1.6 + sin(ph * 9.0 + aSeed.w * 30.0) * 0.03;
        vec3 p = vec3(uC.x + cos(a) * r, mix(uY.x, uY.y, ph) + sin(ph * 23.0 + aSeed.z * 40.0) * 3.0, uC.y + sin(a) * r);
        vec4 mv = viewMatrix * vec4(p, 1.0);
        vK = ph;
        vA = smoothstep(0.0, 0.04, ph) * (1.0 - smoothstep(0.7, 1.0, ph)) * (0.55 + 0.45 * sin(uTime * (9.0 + aSeed.w * 8.0) + aSeed.z * 50.0));
        gl_PointSize = (clamp(uC.w * (1.0 - ph * 0.5) * 900.0 / -mv.z, 1.5, 18.0)) * uPxK;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `precision highp float; uniform vec3 uHot, uMid; varying float vA, vK;
      void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float core = smoothstep(0.5, 0.0, d), halo = smoothstep(1.0, 0.2, d) * 0.35;
        float a = (core + halo) * vA; if (a < 0.01) discard;
        gl_FragColor = vec4(mix(uHot, uMid, vK) * a, a); }`,
  });
  const p = new Points(g, mat);
  p.frustumCulled = false;
  p.matrixAutoUpdate = false;
  p.renderOrder = 6;
  p.userData.liquid = true;
  return p;
}

/**
 * The crust at the lake's edge: a ring lying on the lake from `r0` (out in the lake) to `r1` (under the rock), plates of chilled
 * crust with the fire between them, thickest at the rock and breaking up into drifting plates towards the open lake, its inner
 * edge pushed in and out by a slow field so it is never a circle. `y`: the lake's level.
 */
export function crust({ cx, cz, y, r0, r1 }, uTime) {
  const SEG = 160,
    RINGS = 6,
    pos = [],
    idx = [];
  for (let j = 0; j <= RINGS; j++)
    for (let i = 0; i <= SEG; i++) {
      const a = (i / SEG) * Math.PI * 2,
        r = r0 + ((r1 - r0) * j) / RINGS;
      pos.push(cx + Math.cos(a) * r, y + 0.22, cz + Math.sin(a) * r);
    }
  for (let j = 0; j < RINGS; j++)
    for (let i = 0; i < SEG; i++) {
      const a = j * (SEG + 1) + i,
        b = a + SEG + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b); // (wound to face up)
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime,
      uLava: lavaTex(),
      uC: { value: [cx, cz, r0, r1] },
      uHot: { value: new Vector3(...LAVA.hot) },
      uMid: { value: new Vector3(...LAVA.mid) },
      uCool: { value: new Vector3(...LAVA.cool) },
    },
    vertexShader: `varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `precision highp float; uniform sampler2D uLava; uniform float uTime; uniform vec4 uC; uniform vec3 uHot, uMid, uCool; varying vec3 vW;
      void main(){
        vec2 o = vW.xz - uC.xy;
        float r = length(o), k = (r - uC.z) / (uC.w - uC.z);         // 0 out in the lake .. 1 under the rock
        float t = uTime * 0.01;
        vec4 A = texture2D(uLava, vW.xz * 0.0045 + vec2(t, -t * 0.6));
        vec4 B = texture2D(uLava, vW.xz * 0.019 + A.ba * 0.15 + vec2(-t * 0.8, t * 0.5));
        // how far out the shelf reaches here: a slow field, so the edge goes in and out by tens of metres
        float reach = clamp(0.55 + (A.b - 0.5) * 2.8 + (A.a - 0.5) * 0.9, 0.04, 0.97);
        float shelf = smoothstep(reach - 0.12, reach + 0.08, k);
        // the plates: whole near the rock, coming apart towards the open lake, the seams wider the further out
        float w = mix(0.38, 0.05, shelf);
        float plate = smoothstep(w * 0.5, w, B.r) * smoothstep(0.0, 0.35, shelf + B.b * 0.4 - 0.2);
        float fine = 1.0 - smoothstep(0.02, 0.08, B.g);
        float a = plate * (1.0 - fine * 0.55);
        a *= smoothstep(0.0, 0.12, k);
        if (a < 0.01) discard;
        // nearly black, a dull red where it is thin, and the light of the melt round each plate's edge
        float edge = 1.0 - smoothstep(w * 0.5, w * 1.8, B.r);
        vec3 c = vec3(0.04, 0.016, 0.018) + uCool * (0.06 + 0.25 * (1.0 - shelf) * B.a);
        c += uMid * edge * 0.55 + uCool * fine * 0.5;
        gl_FragColor = vec4(c, a);
      }`,
  });
  const m = new Mesh(g, mat);
  m.matrixAutoUpdate = false;
  m.renderOrder = 3;
  m.name = 'lake crust';
  m.userData.liquid = true;
  return m;
}
