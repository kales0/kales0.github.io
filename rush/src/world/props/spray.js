// THE SPOUTS' WATER AS SPRAY, NOT A SOLID (r17 W4; the review of round 16: "two tall white opaque columns standing out of the river,
// hard-edged; they read as plaster pillars, not water"). A spout was two skins of falling-water material on tubes. Now each is a
// VOLUME drawn the way the soft fire is (world/props/softflame.js): a box round the spout whose fragments walk their ray through it
// and add up the spray they pass, in the spout's own frame (its foot at the origin, its radius R across, its height h up):
//   - the JET: a core of white water rising fast, widening as it climbs, its edge torn by streaks that race up it, thinning into
//     the air near its top (never a hard edge: density eases to nothing across the jet's outer half);
//   - the CROWN: at the top the water loses its push and spreads into an umbrella that falls back outward and down as broken
//     curtains, the breaks moving down as the water falls;
//   - MIST at the foot: a low churning haze wider than the jet, where the boil throws spray about;
//   - LIGHT: white in the sun on the side toward it and toward the top, blue-grey in its own shade, tinted by the circuit's light
//     (the river's own `uTint`), taken by the haze with distance. Alpha-blended (premultiplied), writes no depth.
// ALL THE SPOUTS ARE ONE DRAW: an instanced box, each frame only the spouts standing (at most two or three) written into it; none:
// not drawn. Fewer steps the smaller a spout is on the screen. The show's particles (the boil, the crown's burst, the rain) stay.
import {
  BoxGeometry,
  CustomBlending,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  OneFactor,
  Quaternion,
  OneMinusSrcAlphaFactor,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Vector3,
} from 'three';

// the box in the spout's own units (R across, h up): room for the crown's umbrella and the mist round its foot
const BX = 3.4,
  BY0 = -0.06,
  BY1 = 1.18;
const VERT = /* glsl */ `
  attribute vec4 aSp;   // (R, h, seed, live)
  varying vec3 vP;
  varying vec3 vO;
  varying vec4 vSp;
  varying float vDist;
  varying float vFogDepth;
  void main() {
    mat4 M = modelMatrix * instanceMatrix;
    vDist = distance((M * vec4(0.0, 0.5, 0.0, 1.0)).xyz, cameraPosition);
    vP = position;
    vO = (inverse(M) * vec4(cameraPosition, 1.0)).xyz;
    vSp = aSp;
    vec4 mv = viewMatrix * M * vec4(position, 1.0);
    vFogDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;
const FRAG = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform vec3 uTint;
  uniform vec3 uSun;
  uniform vec3 fogColor;
  uniform float fogDensity;
  varying vec3 vP;
  varying vec3 vO;
  varying vec4 vSp;
  varying float vDist;
  varying float vFogDepth;
  const vec3 B0 = vec3(${-BX.toFixed(2)}, ${BY0.toFixed(2)}, ${-BX.toFixed(2)}), B1 = vec3(${BX.toFixed(2)}, ${BY1.toFixed(2)}, ${BX.toFixed(2)});
  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  void main() {
    vec3 rd = normalize(vP - vO), inv = 1.0 / rd;
    vec3 t0 = (B0 - vO) * inv, t1 = (B1 - vO) * inv, lo = min(t0, t1), hi = max(t0, t1);
    float tn = max(max(lo.x, lo.y), max(lo.z, 0.0)), tf = min(hi.x, min(hi.y, hi.z));
    // (the camera in the box: drawn from its back faces; else from its front faces only: never twice)
    bool inside = all(greaterThan(vO, B0)) && all(lessThan(vO, B1));
    if (inside == gl_FrontFacing) discard;
    if (tf <= tn) discard;
    float R = vSp.x, H = vSp.y, seed = vSp.z, live = vSp.w, t = uTime + seed * 13.0;
    vec3 S3 = vec3(R, H, R);
    // fewer steps the smaller it is on the screen
    float px = H / max(vDist, 0.1);
    int n = px > 0.5 ? 28 : px > 0.15 ? 20 : 12;
    float ds = (tf - tn) / float(n), dsm = ds * length(rd * S3); // (a step in metres)
    float jit = hash(vec3(gl_FragCoord.xy, fract(uTime * 7.31)));
    vec3 sun = normalize(uSun);
    vec3 acc = vec3(0.0);
    float Tr = 1.0;
    for (int i = 0; i < 28; i++) {
      if (i >= n || Tr < 0.02) break;
      vec3 p = vO + rd * (tn + (float(i) + jit) * ds);
      vec3 m = p * S3; // (metres from the foot)
      float y = p.y, rr = length(p.xz);
      // THE JET: rising streaks; widening as it climbs; eased away across its outer half and toward its top
      float nj = noise(vec3(m.x * 0.8, m.y * 0.22 - t * 6.5, m.z * 0.8) + seed) * 0.65 + noise(vec3(m.x * 2.1, m.y * 0.6 - t * 11.0, m.z * 2.1) + seed * 2.0) * 0.35;
      float rj = 0.55 + 0.75 * y;
      float dj = 1.0 - smoothstep(0.25, 1.0, rr / rj + (nj - 0.5) * 0.6);
      dj *= smoothstep(-0.04, 0.03, y) * (1.0 - smoothstep(0.78, 1.02, y + (nj - 0.5) * 0.12));
      dj *= 0.5 + 0.5 * smoothstep(0.2, 0.7, nj);
      // THE CROWN: an umbrella spreading from the top and falling back outward as broken curtains
      float yc = clamp((1.04 - y) / 0.5, 0.0, 1.0);
      float rc = 0.7 + 2.4 * sqrt(yc);
      float nc = noise(vec3(m.x * 0.45, m.y * 0.32 + t * 5.0, m.z * 0.45) + seed * 3.0) * 0.6 + noise(vec3(m.x * 1.3, m.y * 0.9 + t * 8.0, m.z * 1.3)) * 0.4;
      float dc = (1.0 - smoothstep(0.0, 0.3 + 0.5 * yc, abs(rr - rc))) * smoothstep(0.5, 0.82, y) * (1.0 - smoothstep(1.0, 1.15, y));
      dc *= smoothstep(0.42, 0.78, nc);
      // MIST round the foot: wide, low, churning
      float nm = noise(m * 0.22 + vec3(0.0, -t * 0.9, t * 0.4) + seed);
      float dm = (1.0 - smoothstep(0.0, 0.16, y)) * (1.0 - smoothstep(0.8, 3.0, rr)) * (0.3 + 0.7 * nm);
      float dens = (dj * 1.5 + dc * 0.6 + dm * 0.14) * live;
      if (dens <= 0.001) continue;
      float a = 1.0 - exp(-dens * dsm);
      // the light: white where the sun reaches (its side of the jet, the top), blue-grey in its own shade, a little jade in the core
      vec3 nrm = normalize(vec3(p.x, 0.35 + 0.4 * y, p.z) + 1e-4);
      float lit = clamp(0.45 + 0.55 * dot(nrm, sun) + 0.25 * y - 0.25 * dj * (1.0 - y), 0.0, 1.0);
      vec3 c = mix(vec3(0.52, 0.64, 0.68), vec3(1.05, 1.08, 1.08), lit);
      c = mix(c, vec3(0.7, 0.9, 0.86), dj * 0.25 * (1.0 - y));
      acc += Tr * a * c;
      Tr *= 1.0 - a;
    }
    float al = 1.0 - Tr;
    if (al < 0.003) discard;
    acc *= uTint;
    // the haze between it and the eye takes it
    float fg = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    acc = mix(acc, fogColor * al, fg);
    if (!(acc.r >= 0.0 && acc.g >= 0.0 && acc.b >= 0.0)) discard;
    gl_FragColor = vec4(acc, al);
  }
`;
const _m = new Matrix4(),
  _s = new Vector3(),
  _q = new Quaternion();
export class SprayColumns {
  /** @param n how many spouts at most; uTint the river's light (shared uniform object); sun the direction to the sun */
  constructor(n, uTint, sun) {
    const g = new BoxGeometry(BX * 2, BY1 - BY0, BX * 2);
    g.translate(0, (BY0 + BY1) / 2, 0);
    this.aSp = new InstancedBufferAttribute(new Float32Array(n * 4), 4);
    this.aSp.setUsage(35048); // (DynamicDrawUsage)
    g.setAttribute('aSp', this.aSp);
    this.uTime = { value: 0 };
    const mat = new ShaderMaterial({
      uniforms: UniformsUtils.merge([
        UniformsLib.fog,
        { uTime: { value: 0 }, uTint: { value: new Vector3(1, 1, 1) }, uSun: { value: new Vector3(0.3, 0.8, 0.2) } },
      ]),
      side: DoubleSide,
      transparent: true,
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
      depthWrite: false,
      fog: true,
      vertexShader: VERT,
      fragmentShader: FRAG,
    });
    mat.uniforms.uTime = this.uTime;
    if (uTint) mat.uniforms.uTint = uTint;
    if (sun) mat.uniforms.uSun.value.copy(sun);
    this.sun = mat.uniforms.uSun.value;
    const mesh = (this.mesh = new InstancedMesh(g, mat, n));
    mesh.name = 'spout spray';
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.renderOrder = 5;
    mesh.count = 0;
    mesh.visible = false;
    this.k = 0;
  }
  begin(time) {
    this.uTime.value = time;
    this.k = 0;
  }
  /** One spout standing this frame: its foot `p`, radius R, height h, seed, live (0..1). */
  add(p, R, h, seed, live) {
    const k = this.k++;
    _m.compose(p, _q, _s.set(R, h, R));
    _m.toArray(this.mesh.instanceMatrix.array, k * 16);
    this.aSp.array.set([R, h, seed, live], k * 4);
  }
  end() {
    const mesh = this.mesh;
    mesh.count = this.k;
    mesh.visible = this.k > 0;
    if (this.k) {
      mesh.instanceMatrix.needsUpdate = true;
      this.aSp.needsUpdate = true;
    }
  }
}
