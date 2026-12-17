// The sky.
//
// Nothing about the sky changes with the camera, so it is baked: a volumetric cloudscape
// is ray-marched once into an HDR cube map at load (a budget no real-time frame could
// afford), then drawn every frame as a single cube lookup. The same cube lights the world
// (image based lighting + reflections) so the car paint, road and ocean all agree with
// what the player sees overhead. Sharp celestial detail — sun disc, ringed planet, moons,
// stars — is evaluated analytically at display time, masked by baked cloud transmittance.
import {
  BackSide,
  CubeCamera,
  DataTexture,
  FloatType,
  NearestFilter,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  WebGLCubeRenderTarget,
  PMREMGenerator,
  IcosahedronGeometry,
} from 'three';
import { CLOUD_GLSL, applyCloud, cloudKind, cloudUniforms } from './Clouds.js';

/** Aurora curtains seen along direction rd (y up). Needs nothing but uTime-like `t`. Self-contained so other shaders can reflect it. */
// (Round 13, FROST-G6: the curtains were the contour lines of a strongly warped noise, and a contour closes round every hill
//  of its noise: green rings and hearts low over the skyline. Now each curtain is a line across the sky whose place is a
//  function of the distance ALONG it (it bends and folds but can never close on itself), hung as a sheet from about 100 km
//  up and looked through in slices up its height: a hard bright green foot, fading upwards to violet, with rays running up
//  it (the same place along it at every height) that shimmer, and folds that brighten and gutter, all slowly. Each slice is
//  smeared by however far the ray moves across the curtain between slices, so the slices never show as stacked copies.
//  The ground's ice mirror takes the same with fewer slices: AU_N.)
export const AURORA_GLSL = /* glsl */ `
#ifndef AU_N
#define AU_N 6
#endif
float auH(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float auN(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(auH(i), auH(i + vec2(1, 0)), f.x), mix(auH(i + vec2(0, 1)), auH(i + vec2(1, 1)), f.x), f.y); }
// where across the curtains a place on the sheet is: 1 unit = from one curtain to the next. Grows steadily across them, and
// the bends are a function of the place along them only, so a curtain is never a loop.
// (THE TWO NOISES OF auAcross FROM A TABLE (round 17, helper "card"). Both run along one row of the noise only (their second
//  coordinate is fixed, 1.3 and 7.1), so each is a noise of one number: the hash at each whole number, mixed between the two
//  rows by a fixed weight, is the same every frame and is read from \`uAuT\` (r: the 1.3 row, g: the 7.1 row; 4096 whole
//  numbers from -2048), two reads in place of eight hashes. auAcross is worked out 13 times a sky pixel and is most of the
//  aurora's cost. The table is made on the CPU in the card's own float steps (\`auroraTable\`): it differs from the hash by
//  about a part in a million. Outside the table, or with \`__perf.noAuroraLUT\`, the hash as before.)
uniform sampler2D uAuT;
uniform float uAuFast;
float auN1(float x, int ch) {
  float i = floor(x), f = fract(x);
  if (uAuFast < 0.5 || i < -2048.0 || i > 2046.0) return ch == 0 ? auN(vec2(x, 1.3)) : auN(vec2(x, 7.1));
  f = f * f * (3.0 - 2.0 * f);
  int k = int(i) + 2048;
  vec2 a = texelFetch(uAuT, ivec2(k, 0), 0).rg, b = texelFetch(uAuT, ivec2(k + 1, 0), 0).rg;
  return ch == 0 ? mix(a.r, b.r, f) : mix(a.g, b.g, f);
}
float auAcross(vec2 p, float t) {
  float x = p.x * 0.8 + p.y * 0.6, y = p.y * 0.8 - p.x * 0.6;            // the curtains run east-north-east
  return y * 0.16 + (auN1(x * 0.09 + t * 0.004, 0) - 0.5) * 2.2 + (auN1(x * 0.31 - t * 0.009, 1) - 0.5) * 0.55;
}
vec3 aurora(vec3 rd, float t) {
  if (rd.y < 0.02) return vec3(0.0);
  float sl = 1.0 / (rd.y + 0.06);                                         // a dome, not a plane: the skyline is far, not infinite
  vec3 acc = vec3(0.0);
  float vP = auAcross(rd.xz * sl, t);
  for (int i = 0; i < AU_N; i++) {
    float fi = (float(i) + 0.5) / float(AU_N);
    vec2 p = rd.xz * sl * (1.0 + fi * 1.4);                               // the ray at this height up the curtain
    float v = auAcross(p, t), dv = abs(v - vP);
    vP = v;
    float x = p.x * 0.8 + p.y * 0.6;
    // across one curtain: soft, about a sixth of the gap, widened by how far the ray moved across since the last slice
    float c = fract(v) - 0.5, w = sqrt(0.0025 + dv * dv * 0.3);
    float sheet = exp(-c * c / (w * w)) * (0.05 / w);
    if (sheet < 0.02) continue;                                           // (between curtains: nothing to add, and the rest costs)
    // folds that brighten and gutter along it, and rays: fine streaks along it, the same at every height, shimmering
    float k = floor(v);
    float fold = smoothstep(0.25, 0.75, auN(vec2(x * 0.05 + k * 3.7, t * 0.012 + k)));
    float r1 = auN(vec2(x * 3.1 + k * 11.0, t * 0.22)), r2 = auN(vec2(x * 9.0 - k * 5.0, t * 0.5));
    float rays = 0.12 + 2.2 * r1 * r1 * r1 + 0.9 * r2 * r2 * r1;
    // up the curtain: a hard foot, the brightest part just above it, fading up into violet
    float up = smoothstep(0.0, 0.1, fi) * exp(-fi * 2.6);
    vec3 col = mix(vec3(0.10, 1.0, 0.42), vec3(0.70, 0.22, 1.0), smoothstep(0.15, 0.85, fi));
    acc += col * sheet * fold * rays * up * exp(-length(p) * 0.045);
  }
  return acc * (8.0 / float(AU_N)) * smoothstep(0.02, 0.2, rd.y);
}
`;

/**
 * The table `uAuT` of AURORA_GLSL: for each whole number i from -2048 to 2047, auN's hash at (i, 1) and (i, 2) mixed by the
 * weight of fract(1.3), and at (i, 7) and (i, 8) by that of fract(7.1), worked out in single-precision steps as the card does.
 * One texture for every material that draws the aurora (`auroraUniforms()`).
 */
let _auTex = null;
export function auroraTable() {
  if (_auTex) return _auTex;
  const F = Math.fround,
    fr = (v) => F(v - Math.floor(v)),
    K = F(0.1031),
    C = F(33.33),
    h = (px, py) => {
      // auH: p3 = fract(p.xyx * 0.1031); p3 += dot(p3, p3.yzx + 33.33); fract((p3.x + p3.y) * p3.z)
      let x = fr(F(px * K)),
        y = fr(F(py * K)),
        z = x;
      const d = F(F(F(x * F(y + C)) + F(y * F(z + C))) + F(z * F(x + C)));
      x = F(x + d);
      y = F(y + d);
      z = F(z + d);
      return fr(F(F(x + y) * z));
    },
    sw = (f) => F(F(f * f) * F(3 - F(2 * f))),
    w1 = sw(fr(F(1.3))),
    w2 = sw(fr(F(7.1))),
    N = 4096,
    d = new Float32Array(N * 4);
  for (let k = 0; k < N; k++) {
    const i = k - 2048;
    d[k * 4] = F(h(i, 1) + F(F(h(i, 2) - h(i, 1)) * w1));
    d[k * 4 + 1] = F(h(i, 7) + F(F(h(i, 8) - h(i, 7)) * w2));
    d[k * 4 + 3] = 1;
  }
  _auTex = new DataTexture(d, N, 1, RGBAFormat, FloatType);
  _auTex.minFilter = _auTex.magFilter = NearestFilter;
  _auTex.generateMipmaps = false;
  _auTex.needsUpdate = true;
  return _auTex;
}
/** The uniforms AURORA_GLSL reads besides the caller's own time. */
export function auroraUniforms() {
  return { uAuT: { value: auroraTable() }, uAuFast: { value: 1 } };
}

const COMMON = /* glsl */ `
precision highp float;
uniform vec3 uSun;
uniform vec3 uZenith, uUpper, uMid, uRose, uPeach, uGold, uEmber, uAureole;
const float PI = 3.14159265359;

float hash11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float hash13(vec3 p3) { p3 = fract(p3 * 0.1031); p3 += dot(p3, p3.zyx + 31.32); return fract((p3.x + p3.y) * p3.z); }

float vnoise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash13(i), hash13(i + vec3(1, 0, 0)), f.x), mix(hash13(i + vec3(0, 1, 0)), hash13(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash13(i + vec3(0, 0, 1)), hash13(i + vec3(1, 0, 1)), f.x), mix(hash13(i + vec3(0, 1, 1)), hash13(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float vnoise2(vec2 x) {
  vec2 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), f.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), f.x), f.y);
}
float fbm2(vec2 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 5; i++) { s += a * vnoise2(p); p = p * 2.03 + vec2(17.3, 9.1); a *= 0.5; }
  return s / 0.96875;
}

// Golden-hour atmosphere. Hand-tuned rather than simulated: a deep azure zenith, a
// peach-to-gold horizon that burns towards the sun, and a rose "belt of Venus" opposite.
vec3 atmosphere(vec3 rd) {
  float up = clamp(rd.y, 0.0, 1.0);
  float mu = dot(rd, uSun);
  vec2 az = normalize(rd.xz + 1e-5), saz = normalize(uSun.xz);
  float toward = 0.5 + 0.5 * dot(az, saz);          // 1 facing the sun's bearing, 0 opposite
  float t2 = toward * toward;

  vec3 zenith = uZenith, upper = uUpper, midSky = uMid;
  vec3 col = mix(midSky, upper, smoothstep(0.0, 0.34, up));
  col = mix(col, zenith, smoothstep(0.28, 1.0, up));

  // warm horizon bands
  float low = exp(-up * 15.0), mid = exp(-up * 6.5), wide = exp(-up * 3.0);
  vec3 rose = uRose, peach = uPeach, gold = uGold, ember = uEmber;
  col = mix(col, rose, wide * (0.16 + 0.30 * t2) + mid * 0.40 * (1.0 - toward));
  col = mix(col, peach, mid * (0.26 + 0.62 * t2));
  col = mix(col, gold, low * (0.22 + 0.78 * t2 * toward));
  col = mix(col, ember, low * low * pow(toward, 6.0) * 0.8);
  // anti-solar side: cool earth-shadow wedge under the rose belt
  col = mix(col, vec3(0.24, 0.30, 0.56), exp(-up * 26.0) * (1.0 - toward) * (1.0 - toward) * 0.8);

  // aureole around the sun
  float g = 0.78;
  float hg = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5);
  col += uAureole * min(hg, 16.0) * 0.032 * (0.4 + 0.6 * exp(-up * 3.0));
  col += mix(uAureole, vec3(1.0), 0.3) * pow(max(mu, 0.0), 8.0) * 0.20;
  return col;
}
`;

const BAKE_FRAG =
  COMMON +
  /* glsl */ `
varying vec3 vDir;
uniform float uSteps;
uniform float uSeed;

const float RE = 6371000.0;
const float BASE = 1500.0, TOP = 7400.0;
uniform vec3 uCloudSun, uAmbTop, uAmbBot;
uniform float uCover, uClouds, uSpace, uCumulus;
uniform vec3 uGround, uNebA, uNebB, uPlanet;
uniform float uPlanetR;
#define SUNLIGHT uCloudSun

float fbm3(vec3 p, int oct) {
  float a = 0.5, s = 0.0, n = 0.0;
  for (int i = 0; i < 6; i++) {
    if (i >= oct) break;
    s += a * vnoise(p); n += a;
    p = p * 2.02 + vec3(31.7, 11.3, 19.1); a *= 0.5;
  }
  return s / n;
}

float altitude(vec3 p) { return p.y + dot(p.xz, p.xz) / (2.0 * RE); }

// Weather map: a clear dome over the circuit ringed by towering cumulus, with a window
// left open so the sun always burns through.
float weather(vec2 xz) {
  float base = fbm2(xz * 0.000030 + vec2(uSeed, uSeed * 1.7));
  float cov = smoothstep(0.44 - uCover, 0.72 - uCover, base);
  float r = length(xz);
  cov *= mix(0.30, 1.0, smoothstep(3000.0, 15000.0, r));
  vec2 sdir = normalize(uSun.xz);
  float along = dot(xz, sdir), across = dot(xz, vec2(-sdir.y, sdir.x));
  float window = smoothstep(5000.0, 22000.0, abs(across) + max(0.0, -along) * 0.6);
  cov *= mix(0.50, 1.0, window);
  return cov;
}

float billow3(vec3 p, int oct) {
  float a = 0.5, s = 0.0, n = 0.0;
  for (int i = 0; i < 6; i++) {
    if (i >= oct) break;
    s += a * (1.0 - abs(vnoise(p) * 2.0 - 1.0)); n += a;
    p = p * 2.07 + vec3(13.1, 27.9, 5.3); a *= 0.5;
  }
  return s / n;
}

float cloudDensity(vec3 p, int oct) {
  float h = (altitude(p) - BASE) / (TOP - BASE);
  if (h < 0.0 || h > 1.0) return 0.0;
  float cov = weather(p.xz);
  if (cov < 0.02) return 0.0;
  // a low deck with turrets punching up out of it
  float tower = smoothstep(0.42, 0.74, fbm2(p.xz * 0.00013 + vec2(uSeed * 5.0, 2.0)));
  float topH = mix(0.16, 1.0, tower * smoothstep(0.2, 0.8, cov));
  float hn = h / topH;
  float prof = smoothstep(0.0, 0.05, h) * (1.0 - smoothstep(0.55, 1.0, hn));
  vec3 q = p * vec3(0.00034, 0.00026, 0.00034) + vec3(uSeed * 3.1, 0.0, uSeed);
  q += (vnoise(p * 0.00008 + 7.0) - 0.5) * 0.8;   // billow warp
  float shape = mix(fbm3(q, oct), billow3(q * 0.9 + 3.0, oct), 0.6);
  float local = mix(0.22, 0.70, cov) * prof;
  float d = shape - (1.0 - local);
  d = d * 6.0;
  if (oct > 3 && d > 0.0 && d < 1.0) d -= billow3(p * 0.0013 + 11.0, 3) * 0.55 * (1.0 - d);   // cauliflower edges
  return clamp(d, 0.0, 1.0);
}

float hgPhase(float mu, float g) { return (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5); }

// Positive root of altitude(ro + rd t) = h, or -1.
float hitShell(vec3 ro, vec3 rd, float h, bool far) {
  float a = dot(rd.xz, rd.xz) / (2.0 * RE), b = rd.y, c = ro.y - h;
  if (a < 1e-12) return b > 1e-6 ? -c / b : -1.0;
  float disc = b * b - 4.0 * a * c;
  if (disc < 0.0) return -1.0;
  float s = sqrt(disc);
  float t = far ? (-b + s) / (2.0 * a) : (-b - s) / (2.0 * a);
  return t;
}

// Deep space: a band of dust and two-tone nebulae. No horizon, no air.
vec3 nebula(vec3 rd) {
  vec3 p = rd * 2.1 + vec3(uSeed);
  float n1 = fbm3(p, 5), n2 = fbm3(p * 1.9 + 7.0 + n1 * 1.5, 5);
  float lat = dot(rd, normalize(vec3(0.34, 0.80, -0.50)));
  float band = exp(-lat * lat * 7.0);
  float d = smoothstep(0.40, 0.82, n2) * (0.16 + 0.84 * band);
  vec3 col = mix(uNebA, uNebB, smoothstep(0.34, 0.70, n1)) * d;
  col += vec3(0.75, 0.72, 1.0) * band * 0.020 * (0.4 + n1);
  col *= 1.0 - 0.75 * smoothstep(0.52, 0.78, fbm3(p * 3.3 - 4.0, 4)) * band;      // dark dust lanes
  return col + vec3(0.0015, 0.002, 0.006);
}

void main() {
  vec3 rd = normalize(vDir);
  if (uSpace > 0.5) {
    vec3 col = nebula(rd);
    // the planet below, for image based lighting only (the display pass draws the real one)
    float inside = smoothstep(-0.04, 0.04, dot(rd, uPlanet) - sqrt(max(0.0, 1.0 - uPlanetR * uPlanetR)));
    col = mix(col, uGround * (0.35 + 0.65 * smoothstep(-0.5, 0.6, dot(rd, uSun))), inside);
    gl_FragColor = vec4(col, 1.0);
    return;
  }
  vec3 sky = atmosphere(rd);
  float trans = 1.0;
  vec3 ro = vec3(0.0, 180.0, 0.0);

  if (rd.y > -0.02) {
    float mu = dot(rd, uSun);

    // ---- cirrus veil, 11 km ----
    float tc = hitShell(ro, rd, 11000.0, true);
    if (tc > 0.0 && uClouds > 0.5) {
      vec3 pc = ro + rd * tc;
      vec2 cu = pc.xz * 0.00004;
      cu = vec2(cu.x * 0.34 + cu.y * 0.94, -cu.x * 0.94 + cu.y * 0.34);   // streaks along a jet
      float c1 = fbm2(vec2(cu.x * 0.35, cu.y * 2.6) + fbm2(cu * 0.9) * 1.4 + uSeed);
      float c2 = fbm2(cu * 1.7 + 40.0);
      float ci = smoothstep(0.50, 0.92, c1) * smoothstep(0.25, 0.7, c2);
      float hz = exp(-tc / 150000.0);
      vec3 cirCol = SUNLIGHT * (0.30 + 0.22 * min(hgPhase(mu, 0.6), 6.0)) * vec3(1.0, 0.80, 0.86) + vec3(0.25, 0.3, 0.5) * 0.25;
      float a = ci * 0.50 * hz;
      sky = mix(sky, cirCol, a);
      trans *= 1.0 - a * 0.55;
    }

    // ---- volumetric cumulus ----
    float t0 = hitShell(ro, rd, BASE, true), t1 = hitShell(ro, rd, TOP, true);
    // (only for a sky that has no deck of its own at display time: render/Clouds.js. The cirrus above is in every bake.)
    if (t0 > 0.0 && t1 > t0 && uClouds > 0.5 && uCumulus > 0.5) {
      t1 = min(t1, 210000.0);
      float n = uSteps;
      float jitter = hash12(gl_FragCoord.xy + uSeed * 91.0);
      float ratio = pow(t1 / t0, 1.0 / n);
      float t = t0 * pow(ratio, jitter);
      vec3 acc = vec3(0.0);
      float T = 1.0, tMean = 0.0, wSum = 0.0;
      for (int i = 0; i < 160; i++) {
        if (float(i) >= n || T < 0.012) break;
        float dt = t * (ratio - 1.0);
        vec3 p = ro + rd * (t + dt * 0.5);
        float d = cloudDensity(p, 5);
        if (d > 0.002) {
          // march towards the sun for self-shadowing
          float od = 0.0, ls = 110.0;
          vec3 lp = p;
          for (int j = 0; j < 6; j++) {
            lp += uSun * ls;
            od += cloudDensity(lp, 3) * ls;
            ls *= 1.75;
          }
          float sigma = d * 0.0135;
          float beer = exp(-od * 0.0105);
          float ms = 0.62 * exp(-od * 0.0026) + 0.10 * exp(-od * 0.0007);   // multiple scattering lift
          float lightT = max(beer, ms);
          float phase = mix(hgPhase(mu, 0.72) * 0.55, hgPhase(mu, -0.22), 0.5) + 0.35;
          float powder = 1.0 - exp(-d * 5.0);
          float hN = clamp((altitude(p) - BASE) / (TOP - BASE), 0.0, 1.0);
          vec3 amb = mix(uAmbBot, uAmbTop, hN);
          vec3 L = SUNLIGHT * lightT * phase * mix(0.55, 1.0, powder) + amb;
          // silver lining: thin vapour facing the sun glows
          L += SUNLIGHT * pow(max(mu, 0.0), 12.0) * beer * (1.0 - powder) * 2.0;
          float dT = exp(-sigma * dt);
          float w = T * (1.0 - dT);
          // aerial perspective: distant cloud melts into the sky behind it
          float haze = exp(-t / 62000.0);
          acc += w * mix(sky, L, haze);
          tMean += w * t; wSum += w;
          T *= dT;
        }
        t += dt;
      }
      sky = sky * T + acc;
      trans *= T;
    }
  } else {
    // below the horizon: something sea-like for image based lighting
    vec3 sea = mix(uGround, atmosphere(vec3(rd.x, 0.0, rd.z)) * 0.5, exp(rd.y * 9.0));
    sky = mix(sea, sky, smoothstep(-0.06, -0.02, rd.y));
    trans = 0.0;
  }
  gl_FragColor = vec4(min(sky, vec3(60.0)), trans);
}
`;

const VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;   // pinned to the far plane
}
`;
const BAKE_VERT = /* glsl */ `
varying vec3 vDir;
void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

const DISPLAY_FRAG =
  COMMON +
  /* glsl */ `
#define AU_N 12
varying vec3 vDir;
uniform samplerCube uSky;
uniform float uTime;
uniform vec3 uPlanet;      // direction to the planet centre
uniform vec3 uRingN;       // ring plane normal
uniform float uPlanetR;    // angular radius (sine)
uniform float uStars;
uniform vec3 uSunDisc;
uniform float uSpace, uAurora, uRings;
uniform vec3 uPlA, uPlB, uPlC, uPlStorm;
uniform float uMoonGlow;   // a moon's light in the cloud passing over it: on for every world (World.js MOON_GLOW; look.moonGlow tunes it)
` +
  AURORA_GLSL +
  CLOUD_GLSL +
  /* glsl */ `

vec3 planetBands(vec3 n) {
  float lat = n.y * 6.0 + vnoise2(vec2(n.x * 3.0 + 4.0, n.y * 9.0)) * 0.9;
  float b = 0.5 + 0.5 * sin(lat * 3.1) * (0.6 + 0.4 * sin(lat * 7.7 + 1.3));
  vec3 a = uPlA, c = uPlB, d = uPlC;
  vec3 col = mix(c, a, b);
  col = mix(col, d, smoothstep(0.75, 1.0, b));
  // a storm, because every gas giant deserves one
  float spot = smoothstep(0.16, 0.05, length(vec2(n.x - 0.25, (n.y + 0.28) * 2.0)));
  return mix(col, uPlStorm, spot * 0.8);
}

// A moon seen through sunlit air (Sky.js: PL_DAY says how much of this a sky takes). By day the sky's light is the air in front
// of it, not behind, so a moon only ADDS its light to the sky: nothing of it is darker than the sky round it, its night side and
// shaded parts are the sky itself (the owner, 17 December: "the dark spots should kinda disappear into the sky .. not be
// darker then it"). Its light is dimmed by the bright air and takes a quarter of the sky's hue.
vec3 dayVeil(vec3 light, vec3 sky) {
  vec3 hue = sky / max(max(sky.r, max(sky.g, sky.b)), 1e-3);
  return sky + light * 0.38 * mix(vec3(1.0), hue, 0.25);
}
void main() {
  vec3 rd = normalize(vDir);
  vec4 baked = textureCube(uSky, rd);
  vec3 col = baked.rgb;
  // THE CLOUDS (render/Clouds.js) are in front of everything else up there: the stars, the planet or moon and its rings, the
  // sun's disc. So all of those are drawn first, on the sky behind the deck (seen through what the bake's own veil leaves,
  // vis), and the deck is laid over the lot at the end, as the cloud beside them is.
  // (Until 16 December the deck was laid first and the planet mixed in over it: its lit face kept only (0.3 + 0.7 a) of the
  //  light of any cloud of opacity a over it, so thin cloud thinned where it crossed the moon. The owner, of Wake's moon:
  //  "am I crazy or does it look liek the clouds are physically wrapping around the moon?")
  float vis = baked.a;
  vec4 cl = clouds(rd);

  // ---- stars near the zenith, twinkling ----
  // (kept apart in starsAdd: a planet or moon hides them. The night side of a planet in air is drawn as the sky behind it,
  //  and that sky was taken AFTER the stars were added, so the stars shone through its dark side. The owner, 15 December:
  //  "I see stars through planets / moons in the sky")
  vec3 starsAdd = col;
  vec3 sp = rd * 210.0;
  vec3 cell = floor(sp);
  float star = hash13(cell);
  if (star > 0.9935 - uStars * 0.004) {
    vec3 c = cell + 0.5 + (vec3(hash13(cell + 1.0), hash13(cell + 2.0), hash13(cell + 3.0)) - 0.5) * 0.6;
    float d = length(sp - c);
    float tw = 0.65 + 0.35 * sin(uTime * (2.0 + star * 40.0) + star * 600.0);
    float lum = smoothstep(0.16, 0.0, d) * tw * mix(smoothstep(0.35, 0.9, rd.y), 1.0, uSpace);
    col += mix(vec3(1.0, 0.92, 0.82), vec3(0.75 + star * 40.0 - 39.7, 0.85, 1.0), uSpace * 0.6) * lum * 0.32 * vis * uStars;
  }
  if (uSpace > 0.5) {
    // a second, finer field: in vacuum there is no such thing as too many stars
    vec3 sp2 = rd * 520.0, cell2 = floor(sp2);
    float s2 = hash13(cell2 + 7.0);
    if (s2 > 0.985) { float d2 = length(sp2 - cell2 - 0.5); col += vec3(0.8, 0.86, 1.0) * smoothstep(0.30, 0.0, d2) * (s2 - 0.985) * 46.0; }
  }
  starsAdd = col - starsAdd;
  if (uAurora > 0.0) col += aurora(rd, uTime) * uAurora * vis;

  // (how high the sun is, for the day veil over a moon: 0 at dusk and by night, 1 by full day)
  #define PL_DAY (smoothstep(0.08, 0.5, uSun.y) * (1.0 - uSpace))
  // ---- ringed planet ----
  vec3 behindPl = col;
  vec3 C = uPlanet;
  float R = uPlanetR;
  float b = dot(rd, C);
  float disc = b * b - (1.0 - R * R);
  float tPlanet = -1.0;
  vec3 skyHere = col - starsAdd; // (the sky in front of the planet: its air and aurora, not the stars behind it)
  if (disc > 0.0 && b > 0.0) {
    tPlanet = b - sqrt(disc);
    vec3 n = normalize(rd * tPlanet - C);
    float ndl = dot(n, uSun);
    float lit = smoothstep(-0.12, 0.35, ndl);
    float limb = pow(clamp(1.0 - dot(n, -rd), 0.0, 1.0), 2.5);
    // tilt the bands with the ring plane
    vec3 ax = uRingN, tx = normalize(cross(ax, vec3(0.3, 0.1, 0.9))), bz = cross(ax, tx);
    vec3 nl = vec3(dot(n, tx), dot(n, ax), dot(n, bz));
    vec3 surf = planetBands(nl) * (0.55 + 0.65 * max(ndl, 0.0));
    surf += vec3(1.0, 0.7, 0.5) * limb * 0.5 * lit;
    // seen through a bright atmosphere: the night side dissolves into the sky
    float edge = smoothstep(0.0, 0.0012, disc);
    if (uSpace > 0.5) {
      // from orbit: hard terminator, a thin bright atmosphere on the limb, storms flickering on the night side
      float day = smoothstep(-0.08, 0.30, ndl);
      vec3 body = planetBands(nl) * (0.04 + 1.25 * max(ndl, 0.0)) * day;
      float flash = step(0.985, hash12(floor(nl.xz * 14.0) + floor(uTime * 7.0))) * (1.0 - day);
      body += uPlStorm * flash * 1.6 * smoothstep(0.3, 0.9, vnoise2(nl.xz * 5.0 + 3.0));
      body += mix(uPlC, vec3(0.5, 0.8, 1.0), 0.5) * pow(limb, 3.0) * (0.10 + 0.9 * day);
      col = mix(col, body, smoothstep(0.0, 0.004, disc));
    } else
    // (its night side is the sky's own colour: the air in front of it is lit, only the stars behind are hidden. Drawn 8 %
    //  darker than the sky it was a grey disc round every crescent: "the circle in the sky", WAKE-G9, and on Frostbite)
    {
      vec3 pc = mix(skyHere, surf * 1.15 + skyHere * 0.30, lit);
      // BY DAY THE AIR IN FRONT OF IT IS LIT TOO: a moon at noon is faint, low in contrast and a little the sky's colour (the
      // sunlit air between adds its own light over the face). The owner, 17 December: "in bright full mid day daylight a far
      // away planet or moon should be more faded / washed out by the sky color .. maybe tinted toward the sky color slightly".
      // Only as the sun climbs: at dusk and by night (the sun low) the face is as before.
      pc = mix(pc, dayVeil(surf * 1.15 * lit, skyHere), PL_DAY);
      col = mix(col, pc, edge * vis);
    }
  }
  float denom = dot(rd, uRingN);
  if (abs(denom) > 1e-4 && uRings > 0.5) {
    float tr = dot(C, uRingN) / denom;
    if (tr > 0.0 && (tPlanet < 0.0 || tr < tPlanet)) {
      vec3 q = rd * tr - C;
      float r = length(q) / R;
      if (r > 1.28 && r < 2.45) {
        float band = vnoise2(vec2(r * 34.0, 0.5)) * 0.6 + vnoise2(vec2(r * 120.0, 3.5)) * 0.4;
        float a = smoothstep(1.28, 1.36, r) * smoothstep(2.45, 2.30, r);
        a *= 0.25 + 0.75 * smoothstep(0.25, 0.6, band);
        a *= 1.0 - 0.85 * smoothstep(0.02, 0.0, abs(r - 1.92) - 0.03);   // a Cassini-style gap
        // planet's shadow across the rings
        float sh = dot(q, uSun);
        float off = length(q - uSun * sh);
        float shadow = (sh < 0.0 && off < R) ? 0.15 : 1.0;
        vec3 ringCol = mix(vec3(1.0, 0.86, 0.70), vec3(0.95, 0.62, 0.52), band) * shadow * 1.25;
        vec3 rc = ringCol + skyHere * 0.25;
        col = mix(col, mix(rc, dayVeil(ringCol, skyHere), PL_DAY), a * 0.80 * vis);
      }
    }
  }

  // (the glow round the limb runs on under the planet's soft edge: it stopped where the edge began, and the thin band of the
  //  edge, half planet and half bare sky, drew a dark line all round it. The owner, 15 December, of Maelor over Starfall:
  //  "maelor has a kinda strong dark outline when I look at it")
  float halo = 1.0 - (disc > 0.0 ? smoothstep(0.0, 0.004, disc) : 0.0);
  if (uSpace > 0.5 && halo > 0.0 && b > 0.0) {
    float gap = sqrt(1.0 - R * R) - b;     // how far outside the limb, in cosine
    float lit = smoothstep(-0.5, 0.4, dot(normalize(rd - C * b), uSun));
    col += mix(uPlC, vec3(0.45, 0.75, 1.0), 0.6) * exp(-max(gap, 0.0) * 55.0) * 0.55 * lit * halo;
  }

  // (what the planet changed, kept to be hidden by the clouds as solid as they are: clHide, render/Clouds.js)
  vec3 plDelta = col - behindPl;

  // ---- sun disc: big, soft-edged, far too bright ----
  float mu = dot(rd, uSun);
  float ang = acos(clamp(mu, -1.0, 1.0));
  // (Round 13: 0.034 rad, four degrees across, eight suns' width: with the bloom it was a white-hot blot over the road
  //  ahead whenever the road ran sunward: FROST-G10, STAR-G9, WAKE-G5. Half that now; the glow round it is kept.)
  const float SR = 0.019;
  float discS = smoothstep(SR, SR * 0.86, ang);
  float limbS = sqrt(max(0.0, 1.0 - (ang / SR) * (ang / SR)));
  vec3 sunCol = uSunDisc * mix(0.55, 1.0, limbS);
  col += sunCol * discS * vis;

  // ---- the deck, over all of it ----
  col = col * (1.0 - cl.a) + cl.rgb + plDelta * (cl.a - clHide);

  // ---- a moon's light in the cloud in front of it (every world: uMoonGlow, World.js) ----
  // Cloud does not only hide a moon, it carries its light. Droplets throw most of what they catch onward, within a few
  // degrees (the aureole: a droplet of 10 microns diffracts light to about 4 degrees), so a thin veil across a moon blurs its
  // disc and glows round its limb, whitest at the limb and browner at its rim; a thick bank leaves only a dull, broad
  // brightening where the moon is (the light has been scattered many times and spread out); clear sky has none at all.
  // At uMoonGlow 1 it is what the light of the face as drawn can give (the moon's own light moved, never more): of what this
  // ray's cloud scatters, 1 - e^-tau (aG), six tenths go forward in the aureole while the cloud is thin, less as it thickens;
  // spread over the disc and out past its limb as a disc blurred by a lobe some 2 to 6 degrees wide (half its strength at the
  // limb). The rest goes broad and faint. The moon's disc itself is still hidden as the cloud says (above). A world may ask
  // for more: a moon is drawn no brighter than the dusk cloud beside it, where a real one is a lamp to it.
  // (the bake's high cirrus veil, 1 - baked.a, is thin cloud too, and the kind that most often carries an aureole: counted with the deck)
  float aG = 1.0 - (1.0 - clHide) * (rd.y > 0.0 ? baked.a : 1.0);
  if (uMoonGlow > 0.0 && uSpace < 0.5 && b > 0.0 && aG > 0.002) {
    float rr = asin(min(R, 0.99));
    float aM = acos(clamp(b, -1.0, 1.0));
    float tau = -log(max(1.0 - aG, 0.02));
    float wn = 0.04 + 0.06 * aG;                                         // (the aureole widens as the cloud thickens)
    float s = (aM - rr) / wn, x = max(aM - rr, 0.0);
    float prof = s < 0.0 ? 1.0 - 0.5 * exp(s) : 0.5 * exp(-s);          // (a disc blurred: half at the limb, smooth through it)
    float fwd = 0.6 * exp(-0.35 * tau);
    float g = aG * (fwd * prof + (1.0 - fwd) * 0.09 * exp(-x / 0.3));
    // how much of the moon is lit (its phase), and its light leaning toward its lit side
    float ph = clamp(0.5 - 0.5 * dot(uSun, C), 0.0, 1.0);
    vec3 sl = uSun - C * dot(uSun, C), off = rd - C * b;
    float lean = dot(off, sl) / sqrt(max(dot(off, off) * dot(sl, sl), 1e-8));
    // (inside the disc too: a crescent's light is all on its lit edge, so the cloud over its night side takes next to none.
    //  Seen on his card, 17 December: Solstice's ringed planet, a crescent, lit the cloud over its dark half as a grey haze.
    //  Near the disc's centre the direction to the lit side is undefined; there it takes the phase's mean.)
    float near = smoothstep(0.0, 0.25 * rr + 1e-4, length(off));
    float side = mix(1.0, mix(ph, smoothstep(-0.3, 1.0, lean), near), 1.0 - ph);
    vec3 mc = (uPlA + uPlB + uPlC) * (1.2 / 3.0);                       // (about what its lit face is drawn at)
    vec3 tint = mix(vec3(1.0), vec3(1.0, 0.72, 0.55), smoothstep(0.0, 2.0 * wn, x));   // (an aureole's rim is browner)
    // (the deck's share as hazed by the air in front as the deck is; the cirrus is hazed in the bake already)
    float hz = mix(1.0, clamp(cl.a / max(clHide, 1e-3), 0.0, 1.0), clHide / aG);
    col += mc * tint * g * ph * side * hz * uMoonGlow;
  }
  vis *= 1.0 - cl.a;
  col += uSunDisc * 0.026 * exp(-ang * 22.0) * (0.25 + 0.75 * vis);

  // (ALPHA MARKS WHERE A SPACE SKY'S PLANET IS SEEN: 0 on Maelor's face, 1 everywhere else. Nothing reads the picture's alpha
  //  but the star dust, which is added only where it is 1 (SceneryBase _weather, skyMask): the specks near the camera
  //  showed across the planet, and the owner, 15 December: "but only where I am seeing planet, if a road is over the planet
  //  I'd like to see tgem where to road is". The road and everything else solid is drawn first and leaves alpha 1, and the
  //  sky is only drawn where nothing is in front of it.)
  // (A moon in air is marked too, as much as the cloud leaves it seen: Wake's twinkling ice glitter showed over its dark side
  //  like stars, "I see stars through planets / moons in the sky". Only layers that ask for it read the mark: Wake's glitter.)
  float plSeen = disc > 0.0 && b > 0.0 ? (uSpace > 0.5 ? smoothstep(0.0, 0.004, disc) : smoothstep(0.0, 0.0012, disc) * (1.0 - clHide)) : 0.0;
  gl_FragColor = vec4(col, 1.0 - plSeen);
}
`;

const C = (r, g, b, k = 1) => new Vector3(r * k, g * k, b * k);

/**
 * Times of day. Each is a full art-direction set: sky palette, cloud light, scene light, fog, exposure.
 *
 * `envIntensity` is the sky's light on the WORLD (image-based light on every lit surface); `carEnv` is how strongly the CARS
 * reflect that sky, and nothing else reads it (render/Graphics.js puts it on the scene, render/CarModel.js on every car's
 * draws). They are apart because the lighting work of 16 December lowered the world's sky light on five rows (dusk 0.55 → 0.35,
 * ashfall 1.6 → 0.4, orbit 1.5 → 0.6, emberdusk 1.5 → 0.45, armada 2.3 → 0.8) and the cars' reflections went faint with it;
 * the owner, 16 December: "nope same reflection setting for the car, we don't fuck with it just because lighting conditions
 * are different". So `carEnv` is each row's value from before those cuts, and a change to a row's `envIntensity` does not
 * touch the cars. (The garage's, menus' and podium's cars are lit by render/CarLight.js's studio and CAR_ENV, not by this.)
 */
export const SKY_PRESETS = {
  golden: {
    label: 'Golden hour',
    az: 0.34,
    el: 0.2,
    zenith: C(0.022, 0.085, 0.4),
    upper: C(0.055, 0.22, 0.66),
    mid: C(0.17, 0.42, 0.84),
    rose: C(0.98, 0.42, 0.55),
    peach: C(1.3, 0.66, 0.4),
    gold: C(2.1, 1.05, 0.3),
    ember: C(3.0, 0.92, 0.2),
    aureole: C(1.0, 0.54, 0.22),
    cloudSun: C(1.0, 0.57, 0.27, 3.5),
    ambTop: C(0.26, 0.4, 0.8, 0.62),
    ambBot: C(0.62, 0.34, 0.42, 0.34),
    sunDisc: C(1.0, 0.74, 0.4, 42),
    stars: 1,
    light: [1.0, 0.7, 0.43],
    intensity: 3.4,
    fog: [0.95, 0.62, 0.42],
    fogDensity: 0.000105,
    exposure: 1.0,
    envIntensity: 1.0,
    carEnv: 1.0,
  },
  dawn: {
    label: 'First light',
    az: 2.55,
    el: 0.13,
    zenith: C(0.03, 0.11, 0.36),
    upper: C(0.1, 0.3, 0.6),
    mid: C(0.34, 0.56, 0.78),
    rose: C(1.1, 0.52, 0.66),
    peach: C(1.4, 0.78, 0.62),
    gold: C(2.0, 1.15, 0.62),
    ember: C(2.7, 1.05, 0.5),
    aureole: C(1.0, 0.62, 0.42),
    cloudSun: C(1.0, 0.62, 0.48, 3.3),
    ambTop: C(0.3, 0.46, 0.78, 0.62),
    ambBot: C(0.7, 0.42, 0.52, 0.36),
    sunDisc: C(1.0, 0.8, 0.58, 38),
    stars: 1.6,
    light: [1.0, 0.74, 0.58],
    intensity: 3.0,
    fog: [0.98, 0.7, 0.62],
    fogDensity: 0.00013,
    exposure: 1.05,
    envIntensity: 1.05,
    carEnv: 1.05,
  },
  noon: {
    label: 'High noon',
    az: 0.9,
    el: 0.92,
    zenith: C(0.018, 0.11, 0.5),
    upper: C(0.05, 0.27, 0.78),
    mid: C(0.22, 0.5, 0.92),
    rose: C(0.62, 0.74, 0.96),
    peach: C(0.8, 0.88, 1.0),
    gold: C(1.0, 0.98, 0.92),
    ember: C(1.15, 1.05, 0.95),
    aureole: C(1.0, 0.92, 0.78),
    cloudSun: C(1.0, 0.95, 0.86, 4.2),
    ambTop: C(0.42, 0.58, 0.92, 0.85),
    ambBot: C(0.5, 0.56, 0.68, 0.55),
    sunDisc: C(1.0, 0.96, 0.86, 46),
    stars: 0,
    light: [1.0, 0.95, 0.86],
    intensity: 4.0,
    fog: [0.7, 0.82, 0.96],
    fogDensity: 0.00009,
    exposure: 0.86,
    envIntensity: 0.9,
    carEnv: 0.9,
  },
  // Nightfall: the sun is gone, the last of it is a red line on the sea, and the only light
  // worth the name is what people have switched on. Headlights are not optional.
  dusk: {
    label: 'Nightfall',
    az: 0.34,
    el: 0.012,
    night: true,
    seaLight: 0.07,
    crowdDim: 0.16,
    zenith: C(0.0012, 0.0022, 0.012),
    upper: C(0.003, 0.005, 0.028),
    mid: C(0.014, 0.01, 0.05),
    rose: C(0.1, 0.022, 0.07),
    peach: C(0.34, 0.075, 0.05),
    gold: C(0.85, 0.22, 0.045),
    ember: C(1.5, 0.26, 0.03),
    aureole: C(0.3, 0.09, 0.03),
    cloudSun: C(1.0, 0.3, 0.14, 0.28),
    ambTop: C(0.012, 0.016, 0.05, 1),
    ambBot: C(0.05, 0.016, 0.034, 1),
    sunDisc: C(1.0, 0.3, 0.08, 6),
    stars: 9,
    light: [1.0, 0.36, 0.22],
    intensity: 0.5,
    fog: [0.016, 0.012, 0.04],
    fogDensity: 0.00016,
    exposure: 1.0,
    // (the sky's own light on everything: 0.55 until 16 December. Only Solstice is played at nightfall (`skyDefault`), and its
    //  owner: "general ambient lighting was jacked up without be asking for it". What is seen here is lit by what people switched on.)
    envIntensity: 0.35,
    carEnv: 0.55,
  },
};

// Signature skies of the other worlds. Not offered as times of day: each belongs to its circuit.
Object.assign(SKY_PRESETS, {
  // Boreas — polar twilight. A sun that never quite rises, teal air, and the lights.
  aurora: {
    label: 'Polar twilight',
    az: 2.2,
    el: 0.13,
    themed: true,
    clouds: 0, // high streaks of cloud only: the heavy cumulus looked grainy against this sky and its owner did not want it here
    zenith: C(0.006, 0.03, 0.075),
    upper: C(0.015, 0.11, 0.2),
    mid: C(0.06, 0.34, 0.46),
    rose: C(0.36, 0.52, 0.8),
    peach: C(0.8, 0.78, 0.86),
    gold: C(1.5, 1.05, 0.9),
    ember: C(2.1, 1.0, 0.85),
    aureole: C(0.9, 0.62, 0.62),
    cloudSun: C(1.0, 0.72, 0.74, 2.6),
    ambTop: C(0.2, 0.52, 0.62, 0.55),
    ambBot: C(0.3, 0.46, 0.66, 0.4),
    sunDisc: C(1.0, 0.8, 0.74, 30),
    stars: 5,
    aurora: 1.0,
    cover: -0.17,
    ground: C(0.42, 0.6, 0.74),
    // (the moon stood 22 degrees from the sun: a new moon, a sliver lost in the glare, not seen in a race at all. The owner,
    //  16 December: "but frostbite has a moon.. seen from the garage view.. is the sky missing it when racing?". Now across the
    //  sky from the sun, about 140 degrees from it: most of its face lit, as the garage shows it)
    planet: { dir: [-0.928, 0.36, -0.098], r: 0.07, rings: 0, a: C(0.86, 0.94, 1.0), b: C(0.56, 0.7, 0.86), c: C(1.0, 1.0, 1.0), storm: C(0.4, 0.52, 0.7) },
    light: [1.0, 0.84, 0.8],
    intensity: 3.5,
    fog: [0.42, 0.66, 0.78],
    fogDensity: 0.00011,
    exposure: 1.2,
    envIntensity: 1.45,
    carEnv: 1.45,
  },
  // Kessra — noon under an ash ceiling, lit from below.
  ashfall: {
    label: 'Ashfall',
    az: 5.6,
    el: 0.42,
    themed: true,
    zenith: C(0.03, 0.012, 0.03),
    upper: C(0.08, 0.028, 0.06),
    mid: C(0.24, 0.07, 0.1),
    rose: C(0.5, 0.09, 0.14),
    peach: C(1.05, 0.26, 0.1),
    gold: C(1.9, 0.55, 0.1),
    ember: C(2.8, 0.6, 0.06),
    aureole: C(1.0, 0.3, 0.08),
    cloudSun: C(1.0, 0.4, 0.18, 1.5),
    ambTop: C(0.12, 0.08, 0.17, 0.42),
    ambBot: C(1.0, 0.26, 0.05, 0.6),
    sunDisc: C(1.0, 0.3, 0.08, 16),
    stars: 0,
    cover: 0.11,
    ground: C(0.46, 0.11, 0.02),
    planet: { dir: [0, 1, 0], r: 0, rings: 0 },
    light: [1.0, 0.68, 0.5],
    intensity: 3.5,
    fog: [0.34, 0.11, 0.11],
    fogDensity: 0.00016,
    exposure: 1.4,
    // (THE SKY'S LIGHT ON THE GROUND, 16 December: 1.6 → 0.4. It is light from the whole sky on every lit surface with no shadow,
    //  so it lit Cinder's cave road and the Hellmouth's shade as if they stood in the open: a grey wash. Read by Cinder only.
    //  The sun (intensity, with its shadows), exposure and every lava light are as they were. The owner: "a general ambient
    //  brightness is lazy and terrible game design".)
    envIntensity: 0.4,
    carEnv: 1.6,
  },
  // High orbit — no air at all. Nebulae, hard sunlight, and a storm giant filling the floor.
  orbit: {
    label: 'High orbit',
    az: 0.7,
    el: 0.5,
    themed: true,
    space: 1,
    clouds: 0,
    night: true,
    zenith: C(0, 0, 0),
    upper: C(0, 0, 0),
    mid: C(0, 0, 0),
    rose: C(0, 0, 0),
    peach: C(0, 0, 0),
    gold: C(0, 0, 0),
    ember: C(0, 0, 0),
    aureole: C(0, 0, 0),
    cloudSun: C(1, 1, 1),
    ambTop: C(0, 0, 0),
    ambBot: C(0, 0, 0),
    sunDisc: C(1.0, 0.96, 0.9, 60),
    stars: 7,
    ground: C(0.1, 0.3, 0.42),
    nebA: C(0.55, 0.1, 0.8, 0.55),
    nebB: C(0.05, 0.62, 0.7, 0.5),
    planet: { dir: [0.1, -0.97, 0.16], r: 0.905, rings: 0, a: C(0.2, 0.62, 0.72), b: C(0.07, 0.2, 0.46), c: C(0.8, 0.96, 0.92), storm: C(0.95, 0.35, 0.85) },
    light: [1.0, 0.96, 0.9],
    intensity: 3.6,
    fog: [0.02, 0.02, 0.05],
    fogDensity: 0.000012,
    exposure: 1.0,
    // (the sky's light on everything, the nebulae and the storm giant under the station: 1.5 to 0.6 on 16 December, the owner's
    //  night rule, "a general ambient brightness is lazy and terrible game design". Shade is black-blue; the sun is hard.)
    envIntensity: 0.6,
    carEnv: 1.5,
  },
});
// The back country of the same four worlds: other weather, other hours.
Object.assign(SKY_PRESETS, {
  // Halcyon — the morning after the rains. Jade air, towering white cloud.
  monsoon: {
    label: 'After the rain',
    az: 1.9,
    el: 0.5,
    themed: true,
    zenith: C(0.01, 0.1, 0.36),
    upper: C(0.03, 0.3, 0.6),
    mid: C(0.18, 0.62, 0.74),
    rose: C(0.66, 0.88, 0.8),
    peach: C(1.02, 0.96, 0.72),
    gold: C(1.5, 1.22, 0.66),
    ember: C(1.9, 1.28, 0.62),
    aureole: C(1.0, 0.88, 0.62),
    cloudSun: C(1.0, 0.92, 0.78, 4.0),
    ambTop: C(0.3, 0.64, 0.72, 0.8),
    ambBot: C(0.34, 0.6, 0.42, 0.52),
    sunDisc: C(1.0, 0.94, 0.78, 44),
    stars: 0,
    cover: 0.05,
    light: [1.0, 0.94, 0.8],
    intensity: 3.9,
    fog: [0.6, 0.86, 0.8],
    fogDensity: 0.00013,
    exposure: 0.9,
    envIntensity: 1.0,
    carEnv: 1.0,
  },
  // Boreas — high summer on the sea ice. The sun rolls along the horizon and never sets: rose, apricot and lilac.
  midnightsun: {
    label: 'Midnight sun',
    az: 4.4,
    el: 0.075,
    themed: true,
    zenith: C(0.05, 0.07, 0.27),
    upper: C(0.2, 0.2, 0.52),
    mid: C(0.58, 0.36, 0.62),
    rose: C(1.12, 0.46, 0.64),
    peach: C(1.46, 0.7, 0.52),
    gold: C(2.0, 1.0, 0.5),
    ember: C(2.6, 0.9, 0.4),
    aureole: C(1.0, 0.6, 0.45),
    cloudSun: C(1.0, 0.6, 0.54, 3.2),
    ambTop: C(0.42, 0.4, 0.8, 0.62),
    ambBot: C(0.82, 0.48, 0.58, 0.44),
    sunDisc: C(1.0, 0.72, 0.5, 36),
    stars: 1.2,
    cover: -0.08,
    ground: C(0.3, 0.34, 0.52),
    planet: { dir: [-0.5, 0.5, 0.7], r: 0.11, rings: 0, a: C(0.95, 0.86, 0.92), b: C(0.72, 0.6, 0.78), c: C(1, 1, 1), storm: C(0.6, 0.5, 0.7) },
    light: [1.0, 0.72, 0.62],
    intensity: 3.3,
    fog: [0.86, 0.6, 0.7],
    fogDensity: 0.00011,
    exposure: 1.08,
    envIntensity: 1.3,
    carEnv: 1.3,
  },
  // Kessra — the highlands at dusk, upwind of the ash. Indigo and magenta, a pale moon, the first stars.
  emberdusk: {
    label: 'Ember dusk',
    az: 3.9,
    el: 0.16,
    themed: true,
    zenith: C(0.014, 0.008, 0.052),
    upper: C(0.05, 0.02, 0.14),
    mid: C(0.2, 0.05, 0.27),
    rose: C(0.62, 0.1, 0.44),
    peach: C(1.15, 0.24, 0.32),
    gold: C(1.9, 0.55, 0.18),
    ember: C(2.7, 0.62, 0.1),
    aureole: C(1.0, 0.34, 0.22),
    cloudSun: C(1.0, 0.42, 0.42, 1.8),
    ambTop: C(0.24, 0.13, 0.46, 0.55),
    ambBot: C(0.9, 0.3, 0.18, 0.5),
    sunDisc: C(1.0, 0.4, 0.2, 18),
    stars: 3,
    cover: -0.04,
    ground: C(0.3, 0.07, 0.1),
    planet: { dir: [0.3, 0.42, -0.86], r: 0.13, rings: 0, a: C(1.0, 0.78, 0.86), b: C(0.7, 0.4, 0.6), c: C(1.0, 0.95, 0.9), storm: C(0.5, 0.2, 0.4) },
    light: [0.96, 0.64, 0.8],
    intensity: 3.1,
    fog: [0.26, 0.08, 0.2],
    fogDensity: 0.00014,
    exposure: 1.35,
    // (THE SKY'S LIGHT ON THE GROUND, the light with no source and no shadow: every surface lit by the whole sky, the floor of a slot
    //  canyon as much as the rim. 1.5 until 16 December; the owner: "general ambient lighting was jacked up without be asking for
    //  it", "shadows are fun, exciting". Only the Deeps reads this row (Narrows.js is not a circuit).)
    envIntensity: 0.45,
    carEnv: 1.5,
  },
  // High orbit — the fleet's side of the sky. Red and gold nebulae, and a ringed giant off the beam.
  armada: {
    label: 'Fleet anchorage',
    az: 5.2,
    el: 0.42,
    themed: true,
    space: 1,
    clouds: 0,
    // (not a night map: the owner, 17 December, "deadnaught map is not even a night map the sun is right there shining on it,
    //  it is just in space". The lamps stay on all the time, as before: shade in space is black, and the start grid is in it)
    night: false,
    lamps: true,
    zenith: C(0, 0, 0),
    upper: C(0, 0, 0),
    mid: C(0, 0, 0),
    rose: C(0, 0, 0),
    peach: C(0, 0, 0),
    gold: C(0, 0, 0),
    ember: C(0, 0, 0),
    aureole: C(0, 0, 0),
    cloudSun: C(1, 1, 1),
    ambTop: C(0, 0, 0),
    ambBot: C(0, 0, 0),
    sunDisc: C(1.0, 0.86, 0.66, 60),
    stars: 8,
    ground: C(0.3, 0.16, 0.08),
    nebA: C(0.85, 0.12, 0.1, 0.55),
    nebB: C(0.9, 0.55, 0.1, 0.45),
    planet: {
      dir: [0.45, 0.1, -0.89],
      r: 0.3,
      rings: 1,
      ringN: [0.2, 0.95, 0.25],
      a: C(0.9, 0.66, 0.4),
      b: C(0.6, 0.3, 0.2),
      c: C(1.0, 0.9, 0.7),
      storm: C(0.3, 0.5, 0.9),
    },
    light: [1.0, 0.9, 0.76],
    intensity: 3.8,
    fog: [0.05, 0.02, 0.02],
    fogDensity: 0.000012,
    // (16 December, the owner's night rule: the sky's light on everything, 2.3 to 0.8. "a general ambient brightness is lazy and
    //  terrible game design": shade is black, the lamps and drives light it. The exposure stays 1.08: it scales the lights
    //  themselves too, and he: "lava is a light source, we got into this situation cause you lowered all the light sources".)
    exposure: 1.08,
    envIntensity: 0.8,
    carEnv: 2.3,
  },
});
const GROUND_SEA = C(0.05, 0.2, 0.3);
const DEFAULT_PLANET = {
  dir: [-0.62, 0.52, -0.42],
  // (0.093: three fifths of the 0.155 it was. The owner, 17 December, of Solstice's: "this ringed planet is far too big in the
  //  sky, maybe 60% as big, and we can see how that feels")
  r: 0.093,
  rings: 1,
  ringN: [0.28, 0.9, 0.33],
  a: C(1.0, 0.8, 0.62),
  b: C(0.93, 0.55, 0.42),
  c: C(1.0, 0.93, 0.8),
  storm: C(0.86, 0.36, 0.28),
};

export class Sky {
  /**
   * @param {import('three').WebGLRenderer} renderer
   * @param {{ sunDir: Vector3, size?: number, steps?: number }} opts
   */
  constructor(renderer, { sunDir, size = 1024, steps = 72 }) {
    this.renderer = renderer;
    this.sunDir = sunDir; // shared, mutated in place when the time of day changes
    this.size = size;
    const pal = {
      uZenith: { value: new Vector3() },
      uUpper: { value: new Vector3() },
      uMid: { value: new Vector3() },
      uRose: { value: new Vector3() },
      uPeach: { value: new Vector3() },
      uGold: { value: new Vector3() },
      uEmber: { value: new Vector3() },
      uAureole: { value: new Vector3() },
    };
    this._pal = pal;

    this.cubeRT = new WebGLCubeRenderTarget(size, {
      type: HalfFloatType,
      format: RGBAFormat,
      generateMipmaps: true,
      minFilter: LinearMipmapLinearFilter,
      magFilter: LinearFilter,
    });
    this._bakeScene = new Scene();
    this._bakeMat = new ShaderMaterial({
      vertexShader: BAKE_VERT,
      fragmentShader: BAKE_FRAG,
      side: BackSide,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        ...pal,
        uSun: { value: this.sunDir },
        uSteps: { value: steps },
        uSeed: { value: 3.7 },
        uCloudSun: { value: new Vector3() },
        uAmbTop: { value: new Vector3() },
        uAmbBot: { value: new Vector3() },
        uCover: { value: 0 },
        uClouds: { value: 1 },
        uCumulus: { value: 0 },
        uSpace: { value: 0 },
        uGround: { value: new Vector3() },
        uNebA: { value: new Vector3() },
        uNebB: { value: new Vector3() },
        uPlanet: { value: new Vector3(0, 1, 0) },
        uPlanetR: { value: 0 },
      },
    });
    this._bakeScene.add(new Mesh(new IcosahedronGeometry(10, 3), this._bakeMat));
    this._cubeCam = new CubeCamera(0.1, 100, this.cubeRT);
    this._face = 0;

    // Planet placement: high over the infield, rings tipped towards the viewer.
    const planet = new Vector3(-0.62, 0.52, -0.42).normalize();
    this.material = new ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: DISPLAY_FRAG,
      side: BackSide,
      depthWrite: false,
      depthTest: true,
      uniforms: {
        ...pal,
        uSun: { value: this.sunDir },
        uSky: { value: this.cubeRT.texture },
        uTime: { value: 0 },
        uStars: { value: 1 },
        uSunDisc: { value: new Vector3() },
        uPlanet: { value: planet },
        uRingN: { value: new Vector3(0.28, 0.9, 0.33).normalize() },
        uPlanetR: { value: 0.093 },
        uSpace: { value: 0 },
        uAurora: { value: 0 },
        ...auroraUniforms(),
        uRings: { value: 1 },
        uPlA: { value: new Vector3() },
        uPlB: { value: new Vector3() },
        uPlC: { value: new Vector3() },
        uPlStorm: { value: new Vector3() },
        uMoonGlow: { value: 0 },
        ...cloudUniforms(),
      },
    });
    this.mesh = new Mesh(new SphereGeometry(1, 48, 24), this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -1000; // (World moves it to AFTER the world: it is pinned to the far plane, so only the sky one can see is worked out)
    this.envMap = null;
    this.preset = null;
  }

  /** How many slices the clouds are looked at in (by quality: Settings). */
  setCloudSlices(n) {
    this.material.uniforms.uCE.value.w = n || 12;
  }

  /** How strongly a moon lights the cloud passing over it (0: not at all). Every world, World.js MOON_GLOW; a world's `look.moonGlow` tunes it. */
  setMoonGlow(k) {
    this.material.uniforms.uMoonGlow.value = k || 0;
  }

  /** Select a time of day. The cube must be re-baked afterwards (bakeStep until true). */
  setPreset(name) {
    const p = SKY_PRESETS[name] || SKY_PRESETS.golden;
    this.preset = p;
    this.presetName = SKY_PRESETS[name] ? name : 'golden';
    this.sunDir.set(Math.sin(p.az) * Math.cos(p.el), Math.sin(p.el), -Math.cos(p.az) * Math.cos(p.el)).normalize();
    const u = this._pal;
    u.uZenith.value.copy(p.zenith);
    u.uUpper.value.copy(p.upper);
    u.uMid.value.copy(p.mid);
    u.uRose.value.copy(p.rose);
    u.uPeach.value.copy(p.peach);
    u.uGold.value.copy(p.gold);
    u.uEmber.value.copy(p.ember);
    u.uAureole.value.copy(p.aureole);
    const b = this._bakeMat.uniforms;
    b.uCloudSun.value.copy(p.cloudSun);
    b.uAmbTop.value.copy(p.ambTop);
    b.uAmbBot.value.copy(p.ambBot);
    const d = this.material.uniforms;
    d.uStars.value = p.stars;
    d.uSunDisc.value.copy(p.sunDisc);
    const pl = { ...DEFAULT_PLANET, ...(p.planet || {}) };
    d.uPlanet.value.set(...pl.dir).normalize();
    d.uPlanetR.value = pl.r;
    d.uRings.value = pl.rings;
    d.uRingN.value.set(...(pl.ringN || DEFAULT_PLANET.ringN)).normalize();
    d.uPlA.value.copy(pl.a || DEFAULT_PLANET.a);
    d.uPlB.value.copy(pl.b || DEFAULT_PLANET.b);
    d.uPlC.value.copy(pl.c || DEFAULT_PLANET.c);
    d.uPlStorm.value.copy(pl.storm || DEFAULT_PLANET.storm);
    d.uSpace.value = p.space || 0;
    d.uAurora.value = p.aurora || 0;
    b.uCover.value = p.cover || 0;
    b.uClouds.value = p.clouds === 0 ? 0 : 1;
    b.uCumulus.value = cloudKind(this.presetName, p) ? 0 : 1;
    applyCloud(d, this.presetName, p);
    b.uSpace.value = p.space || 0;
    b.uGround.value.copy(p.ground || GROUND_SEA);
    if (p.nebA) {
      b.uNebA.value.copy(p.nebA);
      b.uNebB.value.copy(p.nebB);
    }
    b.uPlanet.value.copy(d.uPlanet.value);
    b.uPlanetR.value = pl.r;
    this._face = 0;
    return p;
  }

  // ── a second sky, prepared out of sight ───────────────────────────────────
  /** Begin baking preset `name` into a spare cube. The sky on screen is untouched until commit(). */
  prepare(name) {
    this.cancelPrepare();
    const p = SKY_PRESETS[name] || SKY_PRESETS.golden;
    const rt = new WebGLCubeRenderTarget(this.size, {
      type: HalfFloatType,
      format: RGBAFormat,
      generateMipmaps: true,
      minFilter: LinearMipmapLinearFilter,
      magFilter: LinearFilter,
    });
    rt.texture.generateMipmaps = false;
    this._next = { name: SKY_PRESETS[name] ? name : 'golden', preset: p, rt, cam: new CubeCamera(0.1, 100, rt), tile: 0, envRT: null, done: false };
    return rt.texture;
  }
  get nextTexture() {
    return this._next ? this._next.rt.texture : this.cubeRT.texture;
  }
  /**
   * A little more of the spare sky: an eighth of one face per call (48 calls), then its reflection map. Returns true when it
   * is complete. The uniforms the bake shares with the sky on screen are lent to it for the length of the draw and put back.
   */
  bakeNextStep() {
    const N = this._next;
    if (!N || N.done) return true;
    const r = this.renderer,
      p = N.preset,
      TILES = 8;
    if (N.tile >= 6 * TILES) {
      this._pmrem = this._pmrem || new PMREMGenerator(r);
      N.envRT = this._pmrem.fromCubemap(N.rt.texture);
      N.done = true;
      return true;
    }
    const face = Math.floor(N.tile / TILES),
      q = N.tile % TILES,
      cam = N.cam;
    if (N.tile === 0) {
      if (cam.coordinateSystem !== r.coordinateSystem) {
        cam.coordinateSystem = r.coordinateSystem;
        cam.updateCoordinateSystem();
      }
      cam.updateMatrixWorld(true);
    }
    // lend the shared uniforms to the other preset
    const u = this._pal,
      b = this._bakeMat.uniforms,
      keep = {};
    for (const k in u) keep[k] = u[k].value.clone();
    const kb = {
        cs: b.uCloudSun.value.clone(),
        at: b.uAmbTop.value.clone(),
        ab: b.uAmbBot.value.clone(),
        cover: b.uCover.value,
        clouds: b.uClouds.value,
        cumulus: b.uCumulus.value,
        space: b.uSpace.value,
        ground: b.uGround.value.clone(),
        na: b.uNebA.value.clone(),
        nb: b.uNebB.value.clone(),
        pl: b.uPlanet.value.clone(),
        pr: b.uPlanetR.value,
      },
      sun = this.sunDir.clone();
    this.sunDir.set(Math.sin(p.az) * Math.cos(p.el), Math.sin(p.el), -Math.cos(p.az) * Math.cos(p.el)).normalize();
    u.uZenith.value.copy(p.zenith);
    u.uUpper.value.copy(p.upper);
    u.uMid.value.copy(p.mid);
    u.uRose.value.copy(p.rose);
    u.uPeach.value.copy(p.peach);
    u.uGold.value.copy(p.gold);
    u.uEmber.value.copy(p.ember);
    u.uAureole.value.copy(p.aureole);
    const pl = { ...DEFAULT_PLANET, ...(p.planet || {}) };
    b.uCloudSun.value.copy(p.cloudSun);
    b.uAmbTop.value.copy(p.ambTop);
    b.uAmbBot.value.copy(p.ambBot);
    b.uCover.value = p.cover || 0;
    b.uClouds.value = p.clouds === 0 ? 0 : 1;
    b.uCumulus.value = cloudKind(N.name, p) ? 0 : 1;
    b.uSpace.value = p.space || 0;
    b.uGround.value.copy(p.ground || GROUND_SEA);
    if (p.nebA) {
      b.uNebA.value.copy(p.nebA);
      b.uNebB.value.copy(p.nebB);
    }
    b.uPlanet.value.set(...pl.dir).normalize();
    b.uPlanetR.value = pl.r;
    // one horizontal strip of the face
    const S = this.size,
      h = Math.ceil(S / TILES),
      prevTarget = r.getRenderTarget();
    N.rt.texture.generateMipmaps = N.tile === 6 * TILES - 1; // the mip chain is rebuilt once, after the last strip
    N.rt.scissorTest = true;
    N.rt.scissor.set(0, q * h, S, Math.min(h, S - q * h));
    N.rt.viewport.set(0, 0, S, S);
    r.setRenderTarget(N.rt, face);
    r.render(this._bakeScene, cam.children[face]);
    r.setRenderTarget(prevTarget);
    N.rt.scissorTest = false;
    N.rt.texture.generateMipmaps = true;
    // and back
    for (const k in u) u[k].value.copy(keep[k]);
    b.uCloudSun.value.copy(kb.cs);
    b.uAmbTop.value.copy(kb.at);
    b.uAmbBot.value.copy(kb.ab);
    b.uCover.value = kb.cover;
    b.uClouds.value = kb.clouds;
    b.uCumulus.value = kb.cumulus;
    b.uSpace.value = kb.space;
    b.uGround.value.copy(kb.ground);
    b.uNebA.value.copy(kb.na);
    b.uNebB.value.copy(kb.nb);
    b.uPlanet.value.copy(kb.pl);
    b.uPlanetR.value = kb.pr;
    this.sunDir.copy(sun);
    N.tile++;
    return false;
  }
  /**
   * Put the prepared sky on screen in place of the current one (which is freed, unless `keep` takes it). Returns its preset.
   * `keep`: an object to be given the sky that is coming down (`keep.sky`), whole, instead of its being thrown away: the world
   * that was lit by it is being put aside, not freed, and when it comes back `restore` puts its sky up again without baking it.
   */
  commit(keep = null) {
    const N = this._next;
    if (!N || !N.done) return this.preset;
    this._next = null;
    const was = { name: this.presetName, rt: this.cubeRT, cam: this._cubeCam, envRT: this._envRT, size: this.size };
    const p = this.setPreset(N.name);
    if (keep && was.envRT) keep.sky = was;
    else {
      was.rt.dispose();
      if (was.envRT) was.envRT.dispose();
    }
    this.cubeRT = N.rt;
    this._cubeCam = N.cam;
    this._envRT = N.envRT;
    this.envMap = N.envRT.texture;
    this.material.uniforms.uSky.value = this.cubeRT.texture;
    this._face = 6;
    return p;
  }
  /** A sky that `commit(keep)` kept: made the one in waiting, finished, so that the next `commit` puts it up. False if it no longer fits. */
  restore(k) {
    if (!k || k.size !== this.size) return false;
    this.cancelPrepare();
    this._next = { name: k.name, preset: SKY_PRESETS[k.name] || SKY_PRESETS.golden, rt: k.rt, cam: k.cam, tile: 0, envRT: k.envRT, done: true };
    return true;
  }
  /** Throw a kept sky away. */
  static dropKept(k) {
    if (!k) return;
    k.rt.dispose();
    if (k.envRT) k.envRT.dispose();
  }
  cancelPrepare() {
    const N = this._next;
    if (!N) return;
    this._next = null;
    N.rt.dispose();
    if (N.envRT) N.envRT.dispose();
  }

  /** Change bake resolution / march steps. Returns true if a re-bake is now needed. */
  resize(size, steps) {
    this._bakeMat.uniforms.uSteps.value = steps;
    if (size === this.size) return false;
    this.cubeRT.dispose();
    this.size = size;
    this.cubeRT = new WebGLCubeRenderTarget(size, {
      type: HalfFloatType,
      format: RGBAFormat,
      generateMipmaps: true,
      minFilter: LinearMipmapLinearFilter,
      magFilter: LinearFilter,
    });
    this.material.uniforms.uSky.value = this.cubeRT.texture;
    this._face = 0;
    return true;
  }

  /** Bake it all again (its picture was lost with the graphics context): `bakeStep` until true. */
  rebake() {
    this._face = 0;
  }

  /** Bake one cube face. Call until it returns true (lets the loading screen breathe). */
  bakeStep() {
    const r = this.renderer,
      cam = this._cubeCam;
    if (this._face >= 6) return true;
    if (this._face === 0) {
      if (cam.coordinateSystem !== r.coordinateSystem) {
        cam.coordinateSystem = r.coordinateSystem;
        cam.updateCoordinateSystem();
      }
      cam.updateMatrixWorld(true);
    }
    const prevTarget = r.getRenderTarget();
    const tex = this.cubeRT.texture;
    tex.generateMipmaps = this._face === 5;
    r.setRenderTarget(this.cubeRT, this._face);
    r.render(this._bakeScene, cam.children[this._face]);
    r.setRenderTarget(prevTarget);
    this._face++;
    if (this._face === 6) {
      tex.generateMipmaps = true;
      this._pmrem = this._pmrem || new PMREMGenerator(r); // kept: its shaders are compiled once
      const old = this._envRT;
      this._envRT = this._pmrem.fromCubemap(tex);
      this.envMap = this._envRT.texture;
      if (old) old.dispose();
      return true;
    }
    return false;
  }

  get progress() {
    return this._face / 6;
  }

  dispose() {
    this.cubeRT.dispose();
    if (this._envRT) this._envRT.dispose();
    this._bakeMat.dispose();
    this.material.dispose();
    this.mesh.geometry.dispose();
  }

  update(camera, time) {
    this.material.uniforms.uTime.value = time;
    this.material.uniforms.uAuFast.value = globalThis.__perf?.noAuroraLUT ? 0 : 1;
    this.mesh.position.copy(camera.position);
  }
}
