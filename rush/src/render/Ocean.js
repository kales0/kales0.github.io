// The open sea. A SEA THAT MOVES: long swells and the wind's waves on top of them are real shape near the eye (the surface is
// a mesh that follows the camera, fine close by and coarse far off, lifted in the vertex shader), and the same trains carried
// on as shading out to the horizon, where it dissolves into exactly the colour of the sky above it. Where the trains pile up
// their crests break white, and the white trails behind them and dissolves.
//
// (The owner, 13 December: "the ocean in general on this map does it have waves, swells, whitecaps?" and "a still ocean seems
//  unlikely". It had none of the three: a flat disc with a pattern of slopes sliding over it.)
//
// HOW IT IS KEPT CHEAP. No simulation and nothing per frame on the CPU: six trains of waves are six sines, their slopes are had
// with them (no second and third sample to difference), the small ripples and the breaking-up of the foam are two reads of one
// small tiling texture made once, and the texture's own mip levels are what quieten the far sea. A train too fine for the
// pixels that would show it is faded out by the size of the pixel on the water (`fwidth`), so nothing glitters falsely far off.
//
// WHERE THE SEA MEETS ANYTHING IT LIES FLAT. Every shore has its surf and everything standing in water its collar of foam,
// laid at the water's level; a boat rides at that level. So a world hands the sea a chart (`setCalm`): how far each place is
// from land or from anything standing in the water, and how shallow it is. Against them the surface does not heave (it is in
// their lee), a hundred metres out it heaves in full. The chart also pales the water over the shallows.
import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  RepeatWrapping,
  RGBAFormat,
  ShaderMaterial,
  UnsignedByteType,
  Vector3,
  Vector4,
} from 'three';

// ── the two small textures, made once ───────────────────────────────────────────────────────────────────────────────────────
/** Smooth noise that tiles: `cells` lattice squares across the picture, `N` pixels across. */
function tiling(N, cells, seed) {
  const L = new Float32Array(cells * cells);
  let s = seed * 2654435761;
  for (let i = 0; i < L.length; i++) {
    s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) | 0;
    L[i] = ((s >>> 8) & 0xffff) / 65535;
  }
  const out = new Float32Array(N * N);
  for (let y = 0; y < N; y++) {
    const fy = (y / N) * cells,
      y0 = Math.floor(fy),
      ty = fy - y0,
      sy = ty * ty * (3 - 2 * ty),
      r0 = (y0 % cells) * cells,
      r1 = ((y0 + 1) % cells) * cells;
    for (let x = 0; x < N; x++) {
      const fx = (x / N) * cells,
        x0 = Math.floor(fx),
        tx = fx - x0,
        sx = tx * tx * (3 - 2 * tx),
        a = x0 % cells,
        b = (x0 + 1) % cells;
      out[y * N + x] = (L[r0 + a] * (1 - sx) + L[r0 + b] * sx) * (1 - sy) + (L[r1 + a] * (1 - sx) + L[r1 + b] * sx) * sy;
    }
  }
  return out;
}
function layered(N, list, seed) {
  const out = new Float32Array(N * N);
  let tot = 0;
  list.forEach(([cells, w], i) => {
    const t = tiling(N, cells, seed + i * 17);
    for (let k = 0; k < out.length; k++) out[k] += t[k] * w;
    tot += w;
  });
  for (let k = 0; k < out.length; k++) out[k] /= tot;
  return out;
}
let TEX = null;
export function seaTextures() {
  if (TEX) return TEX;
  // RIPPLES: rg the slope of a field of small waves, b what breaks the foam into lace, a another grain of the same
  const N = 256,
    H = layered(
      N,
      [
        [5, 1],
        [11, 0.55],
        [23, 0.3],
        [47, 0.16],
      ],
      3,
    ),
    F = layered(
      N,
      [
        [7, 1],
        [15, 0.7],
        [31, 0.5],
        [63, 0.3],
      ],
      41,
    ),
    G = layered(
      N,
      [
        [4, 1],
        [9, 0.6],
        [19, 0.35],
      ],
      77,
    ),
    px = new Uint8Array(N * N * 4),
    at = (x, y) => H[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = (y * N + x) * 4;
      px[i] = Math.max(0, Math.min(255, 127.5 + (at(x + 1, y) - at(x - 1, y)) * 1500));
      px[i + 1] = Math.max(0, Math.min(255, 127.5 + (at(x, y + 1) - at(x, y - 1)) * 1500));
      px[i + 2] = Math.max(0, Math.min(255, (F[y * N + x] - 0.5) * 2.4 * 255 + 127.5));
      px[i + 3] = Math.max(0, Math.min(255, (G[y * N + x] - 0.5) * 2.4 * 255 + 127.5));
    }
  const ripple = new DataTexture(px, N, N, RGBAFormat, UnsignedByteType);
  ripple.wrapS = ripple.wrapT = RepeatWrapping;
  ripple.magFilter = LinearFilter;
  ripple.minFilter = LinearMipmapLinearFilter;
  ripple.generateMipmaps = true;
  ripple.anisotropy = 4;
  ripple.needsUpdate = true;
  // GROUPS: four slow fields, one to a channel. Waves come in sets: each train swells and slackens from place to place by one
  // of these, so no crest is a ruled line from horizon to horizon and the white comes in patches.
  const M = 64,
    gp = new Uint8Array(M * M * 4);
  for (let c = 0; c < 4; c++) {
    const f = layered(
      M,
      [
        [5, 1],
        [11, 0.5],
      ],
      101 + c * 31,
    );
    for (let k = 0; k < M * M; k++) gp[k * 4 + c] = Math.max(0, Math.min(255, (f[k] - 0.5) * 2.6 * 255 + 127.5));
  }
  const groups = new DataTexture(gp, M, M, RGBAFormat, UnsignedByteType);
  groups.wrapS = groups.wrapT = RepeatWrapping;
  groups.magFilter = groups.minFilter = LinearFilter;
  groups.needsUpdate = true;
  // (and the chart of a sea with nothing in it: open everywhere, deep everywhere)
  const open = new DataTexture(new Uint8Array([255, 0, 0, 255]), 1, 1, RGBAFormat, UnsignedByteType);
  open.magFilter = open.minFilter = LinearFilter;
  open.needsUpdate = true;
  return (TEX = { ripple, groups, open });
}

// ── the trains ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
// [which way it runs, as an angle off the wind; its length crest to crest; its height (half of trough to crest) at height 1].
// Two swells from weather somewhere else, long and low, and four of this wind's own. Their speeds are the sea's own (a long
// wave outruns a short one: the shader has it from the length), so the pattern never repeats.
const TRAINS = [
  [0.5, 96, 0.4],
  [-0.85, 57, 0.27],
  [0.08, 33, 0.22],
  [-0.42, 19.5, 0.125],
  [0.7, 11.3, 0.07],
  [-0.2, 6.9, 0.04],
];
const LIFTED = 4; // (how many of them are real shape: the two shortest are shading only, too fine for the mesh)

/** What any shader needs to know the height of the sea at a place: the uniforms, and `float seaLift(vec2 xz)`. */
export const SEA_LIFT = /* glsl */ `
uniform sampler2D uSeaG, uCalm;
uniform vec4 uCalmBox;   // the chart's corner (x, z) and one over its size
uniform vec4 uSea;       // how high this world's waves, how much of them breaks white, the wind (unit x, z)
uniform float uSeaT;
uniform vec4 uSeaW[6];   // each train: the way it runs (unit x, z), its length, its height
float seaLift(vec2 p) {
  float d = distance(p, cameraPosition.xz);
  if (d > 900.0 || uSea.x <= 0.0) return 0.0;
  float open = texture2D(uCalm, (p - uCalmBox.xy) * uCalmBox.zw).r;
  if (open <= 0.0) return 0.0;
  vec4 grp = texture2D(uSeaG, p / 1300.0 + uSeaT * vec2(0.004, 0.0027));
  float h = 0.0;
  for (int i = 0; i < ${LIFTED}; i++) {
    vec4 w = uSeaW[i];
    float k = 6.2832 / w.z, th = dot(p, w.xy) * k - sqrt(9.81 * k) * uSeaT + float(i) * 1.7;
    float s = 0.5 + 0.5 * sin(th);
    h += w.w * (0.4 + 1.2 * grp[i]) * (2.0 * s * sqrt(max(s, 0.0)) - 1.0) * (1.0 - smoothstep(3.2 * w.z, 7.0 * w.z, d));      // (real shape only as far as the mesh is fine enough to carry a wave of this length)
  }
  return h * open * open;
}
`;

const VERT = /* glsl */ `
varying vec3 vWorld;
${SEA_LIFT}
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  w.y += seaLift(w.xz);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;
const FRAG = /* glsl */ `
precision highp float;
varying vec3 vWorld;
uniform samplerCube uSky;
uniform vec3 uSun;
uniform float uDay;
uniform vec3 uHole;      // (x, z, radius) of a place where something else is the water's surface (a whirlpool's funnel): not drawn there
uniform sampler2D uSeaN, uSeaG, uCalm;
uniform vec4 uCalmBox, uSea;
uniform float uSeaT;
uniform vec4 uSeaW[6];

void main() {
  vec2 p = vWorld.xz;
  if (uHole.z > 0.0 && distance(p, uHole.xy) < uHole.z) discard;
  vec3 toCam = cameraPosition - vWorld;
  float dist = length(toCam);
  vec3 V = toCam / dist;
  vec2 fw = fwidth(p);
  float foot = max(fw.x, fw.y);                                   // how much water one pixel covers, in metres
  vec4 chart = texture2D(uCalm, (p - uCalmBox.xy) * uCalmBox.zw);
  float open = chart.r;
  vec4 grp = texture2D(uSeaG, p / 1300.0 + uSeaT * vec2(0.004, 0.0027));

  // the trains: the height, the slope, and how near to breaking
  float h = 0.0, crest = 0.0; vec2 g = vec2(0.0);
  for (int i = 0; i < 6; i++) {
    vec4 w = uSeaW[i];
    float k = 6.2832 / w.z, th = dot(p, w.xy) * k - sqrt(9.81 * k) * uSeaT + float(i) * 1.7;
    float s = 0.5 + 0.5 * sin(th), q = sqrt(max(s, 0.0));      // (never the root of a number a hair under nothing: some drivers answer not-a-number)
    float a = w.w * (0.4 + 1.2 * grp[i - (i / 4) * 4]) * (1.0 - smoothstep(0.16, 0.45, foot / w.z));
    h += a * (2.0 * s * q - 1.0);
    g += w.xy * (a * k * 1.5 * q * cos(th));
    if (i >= 2) { float s3 = s * s * s; crest += a * k * s3 * s3; }
  }
  float lee = mix(0.55, 1.0, open);                               // in the lee of land the same sea, quieter
  // the ripples on top of them, two sizes running two ways down the wind
  vec2 wd = uSea.zw, wp = vec2(-wd.y, wd.x);
  vec4 r1 = texture2D(uSeaN, p / 8.7 - (wd * 0.9 + wp * 0.25) * uSeaT / 8.7);
  vec4 r2 = texture2D(uSeaN, p.yx / 29.0 - (wd.yx * 1.5 - wp.yx * 0.3) * uSeaT / 29.0);
  vec2 rip = (r1.rg - 0.5) * 0.34 + (r2.gr - 0.5) * 0.5;
  vec3 N = normalize(vec3(-g.x * 2.0 * lee - rip.x, 1.0, -g.y * 2.0 * lee - rip.y));
  N = normalize(mix(N, vec3(0.0, 1.0, 0.0), smoothstep(2500.0, 30000.0, dist) * 0.8));

  float ndv = max(dot(N, V), 0.0);
  float fres = 0.02 + 0.98 * pow(max(1.0 - ndv, 0.0), 5.0);
  vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.02; R = normalize(R);
  vec3 refl = textureCube(uSky, R, 1.0).rgb;

  // the body of the water: deep teal, brighter where a face is turned to the sun, the light coming through the tops of the
  // waves, and paler over the shallows
  float facing = clamp(dot(N, normalize(vec3(uSun.x, 0.35, uSun.z))) * 0.5 + 0.5, 0.0, 1.0);
  vec3 water = mix(vec3(0.010, 0.085, 0.13), vec3(0.03, 0.30, 0.33), facing * facing);
  float top = clamp(h / max(uSea.x, 0.05) * 1.1, 0.0, 1.0);
  water += vec3(0.0, 0.085, 0.07) * top * top * (0.35 + 0.65 * facing);
  water = mix(water, vec3(0.05, 0.36, 0.35), chart.g * 0.5);
  vec3 col = mix(water * uDay, refl, fres);

  // sun glitter path
  float spec = pow(max(dot(R, uSun), 0.0), 420.0) * 60.0 + pow(max(dot(R, uSun), 0.0), 40.0) * 0.9;
  col += vec3(1.0, 0.70, 0.38) * spec * fres * 2.2 * mix(0.25, 1.0, uDay);

  // WHITECAPS. Where the wind's trains crest together the top breaks: a core of white on the crest, lace behind and round it,
  // both broken up by the same grain that moves with the ripples. Lit by the sky and the sun, so at night they are a grey
  // glimmer and not a painted white.
  float cn = crest / 0.1, T = mix(1.5, 0.62, uSea.y);
  vec4 r3 = texture2D(uSeaN, p / 3.3 - wd * 0.7 * uSeaT / 3.3);
  float grain = r1.b * 0.5 + r3.b * 0.3 + r2.b * 0.2, grain2 = r3.a * 0.6 + r1.a * 0.4;
  float core = smoothstep(T, T + 0.5, cn + (grain - 0.5) * 0.8);
  float lace = smoothstep(T - 0.6, T, cn) * smoothstep(0.52, 0.8, grain2) * 0.5;
  float foam = clamp(core + lace, 0.0, 1.0) * smoothstep(0.25, 0.8, open) * step(0.001, uSea.y);
  vec3 amb = textureCube(uSky, vec3(0.0, 1.0, 0.0), 5.0).rgb;
  col = mix(col, vec3(0.9, 0.95, 0.96) * (amb * 0.8 + vec3(1.0, 0.88, 0.72) * 0.5 * uDay), foam * 0.92);

  // dissolve into the sky's own horizon
  vec3 hd = normalize(vec3(-V.x, 0.015, -V.z));
  vec3 hazeCol = textureCube(uSky, hd, 4.0).rgb;
  float fog = 1.0 - exp(-dist / 26000.0);
  col = mix(col, hazeCol, clamp(fog, 0.0, 1.0));
  gl_FragColor = vec4(col, 1.0);
}
`;

/** The surface: rings round the eye, close together near it and spreading (7% each) to 1.3 km, then a few great ones to past the horizon. */
function seaGeometry() {
  const SEG = 160,
    radii = [];
  for (let r = 6; r < 1300; r *= 1.07) radii.push(r);
  for (let r = radii[radii.length - 1] * 1.6; r < 100000; r *= 1.75) radii.push(r);
  radii.push(160000);
  const pos = new Float32Array((1 + radii.length * SEG) * 3),
    idx = [];
  let v = 1;
  for (let j = 0; j < radii.length; j++)
    for (let i = 0; i < SEG; i++, v++) {
      const a = ((i + (j % 2) * 0.5) / SEG) * 6.283185307;
      pos[v * 3] = Math.cos(a) * radii[j];
      pos[v * 3 + 2] = -Math.sin(a) * radii[j];
    }
  for (let i = 0; i < SEG; i++) idx.push(0, 1 + i, 1 + ((i + 1) % SEG));
  for (let j = 0; j + 1 < radii.length; j++) {
    const a = 1 + j * SEG,
      b = a + SEG,
      o = j % 2; // (each ring is turned half a step from the last, so the triangles are near equal-sided)
    for (let i = 0; i < SEG; i++) {
      const i1 = (i + 1) % SEG;
      if (o) idx.push(a + i, b + i1, a + i1, a + i, b + i, b + i1);
      else idx.push(a + i, b + i, a + i1, a + i1, b + i, b + i1);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

/** The same uniforms for water that is not the sea (a lake): no heave at all. */
export function stillSea() {
  const T = seaTextures();
  return {
    uSeaG: { value: T.groups },
    uCalm: { value: T.open },
    uCalmBox: { value: new Vector4(0, 0, 1, 1) },
    uSea: { value: new Vector4(0, 0, 1, 0) },
    uSeaT: { value: 0 },
    uSeaW: { value: TRAINS.map(() => new Vector4(1, 0, 50, 0)) },
  };
}

export class Ocean {
  /** @param sea  this world's weather: { height (1: a fresh breeze, waves a metre and a bit), white (0 none … 1 a gale's worth) } */
  constructor(skyCube, sunDir, sea = {}) {
    const T = seaTextures(),
      height = sea.height === undefined ? 1 : sea.height;
    /** The uniforms anything riding on the sea shares (render/Swell.js): see SEA_LIFT. */
    this.sea = {
      uSeaG: { value: T.groups },
      uCalm: { value: T.open },
      uCalmBox: { value: new Vector4(0, 0, 1, 1) },
      uSea: { value: new Vector4(height, sea.white === undefined ? 0.5 : sea.white, 1, 0) },
      uSeaT: { value: 0 },
      uSeaW: { value: TRAINS.map(() => new Vector4(1, 0, 50, 0)) },
    };
    this.height = height;
    this.setWind(sea.wind || 0.6);
    this.material = new ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: {
        uSky: { value: skyCube },
        uSun: { value: sunDir },
        uTime: { value: 0 },
        uDay: { value: 1 },
        uHole: { value: new Vector3(0, 0, 0) },
        uSeaN: { value: T.ripple },
        ...this.sea,
      },
    });
    this.mesh = new Mesh(seaGeometry(), this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 900; // (AFTER the solid world, like the sky: whatever of the sea is behind the road and the land is never shaded)
    this.mesh.name = 'ocean';
  }
  /** Which way the wind blows (an angle, as SceneryBase has it: x = cos, z = -sin). */
  setWind(a) {
    const u = this.sea;
    u.uSea.value.z = Math.cos(a);
    u.uSea.value.w = -Math.sin(a);
    TRAINS.forEach(([off, len, amp], i) => u.uSeaW.value[i].set(Math.cos(a + off), -Math.sin(a + off), len, amp * this.height));
  }
  /**
   * The chart of where the sea is open: `data` RGBA bytes `n` square over the square from (x0, z0), `size` metres on a side:
   * r how open (0 against land or anything in the water … 255 open sea), g how shallow. Its edge must be open sea.
   */
  setCalm(data, n, x0, z0, size) {
    if (this._calm) this._calm.dispose();
    const t = (this._calm = new DataTexture(data, n, n, RGBAFormat, UnsignedByteType));
    t.magFilter = t.minFilter = LinearFilter;
    t.needsUpdate = true;
    this.sea.uCalm.value = t;
    this.sea.uCalmBox.value.set(x0, z0, 1 / size, 1 / size);
  }
  update(camera, time) {
    this.material.uniforms.uTime.value = time;
    this.sea.uSeaT.value = time;
    // the mesh goes with the eye, so its fine part is always where it is looked at and its rim always beyond the horizon
    this.mesh.position.set(camera.position.x, 0, camera.position.z);
  }
}
Ocean.prototype.dispose = function () {
  this.mesh.geometry.dispose();
  this.material.dispose();
  if (this._calm) this._calm.dispose();
};
