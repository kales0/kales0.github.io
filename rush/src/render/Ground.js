// What lies beneath the circuit on worlds that are not ocean moons: a frozen sea for
// Boreas, a sea of fire for Kessra. Same idea as Ocean.js — one huge disc that follows the
// camera and dissolves into the baked sky at the horizon — different surface physics.
import { AdditiveBlending, CircleGeometry, DataTexture, Mesh, NormalBlending, ShaderMaterial, Vector3, Vector4 } from 'three';
import { AURORA_GLSL, auroraUniforms } from './Sky.js';

const VERT = /* glsl */ `
varying vec3 vWorld;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;
const NOISE = /* glsl */ `
precision highp float;
varying vec3 vWorld;
uniform samplerCube uSky;
uniform vec3 uSun, uSunCol;
uniform float uTime;
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec2 hash22(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
float vnoise(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), f.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + vec2(17.3, 9.1); a *= 0.5; } return s / 0.9375; }
// distance to the nearest cell wall of a Voronoi tiling: plates, floes, crust
float plates(vec2 p, out vec2 id) {
  vec2 n = floor(p), f = fract(p);
  float d1 = 8.0, d2 = 8.0; id = n;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j));
    vec2 o = hash22(n + g);
    float d = length(g + o - f);
    if (d < d1) { d2 = d1; d1 = d; id = n + g; } else if (d < d2) d2 = d;
  }
  return d2 - d1;
}
vec3 horizonFog(vec3 col, vec3 V, float dist, float range) {
  vec3 hd = normalize(vec3(-V.x, 0.015, -V.z));
  return mix(col, textureCube(uSky, hd, 4.0).rgb, clamp(1.0 - exp(-dist / range), 0.0, 1.0));
}
`;

// ── a frozen sea: wind-polished black ice between snow drifts, pressure cracks, aurora in the mirror ──
// (It was an even net of bright cyan cell lines over flat patches, like a game board: the owner's Mirror Lake. Now: cracks of
//  every width, some open and dark, some refrozen white, many hardly there, on cells warped out of any pattern; pressure ridges of
//  white rubble along a few of the big seams; snow in drifts that break up into streaks and dustings; and clear black ice where
//  the water under it shows its depth, milky ice elsewhere. The same two Voronoi looks and two fbm as before: nothing added that loops.)
const ICE_FRAG =
  NOISE +
  AURORA_GLSL +
  /* glsl */ `
uniform float uAurora;
uniform sampler2D uCut;
uniform vec4 uCutBox; // (x0, z0, x1, z1) of the cut's mask; x1 <= x0: there is none
void main() {
  // A HOLE IN THE FROZEN SEA where a world has dug below it (Frostbite's ice cave under Mirror Lake: world/scenery/IceCave.js):
  // where the mask says so the sheet is not there, and what is under it shows. Set by \`Ground.cut\` only while it is near.
  if (uCutBox.z > uCutBox.x) {
    vec2 cq = (vWorld.xz - uCutBox.xy) / (uCutBox.zw - uCutBox.xy);
    if (cq.x > 0.0 && cq.y > 0.0 && cq.x < 1.0 && cq.y < 1.0 && texture2D(uCut, cq).r > 0.5) discard;
  }
  vec3 toCam = cameraPosition - vWorld;
  float dist = length(toCam);
  vec3 V = toCam / dist;
  vec2 p = vWorld.xz;
  float detail = clamp(1.0 - dist / 2600.0, 0.0, 1.0), near = clamp(1.0 - dist / 500.0, 0.0, 1.0);
  float n1 = vnoise(p * 0.0021), n2 = vnoise(p * 0.011 + 4.0), n3 = vnoise(p * 0.06 + 9.0);

  // snow lies in long wind-blown drifts, and thins out downwind of them into streaks and a dusting
  float drift = fbm(vec2(p.x * 0.0016 + p.y * 0.0007, p.y * 0.0042 - p.x * 0.0010) + 3.0);
  float streak = vnoise(vec2(p.x * 0.004 + p.y * 0.0018, p.y * 0.05 - p.x * 0.012));
  float snow = smoothstep(0.52, 0.64, drift + (n2 - 0.5) * 0.22 + (n3 - 0.5) * 0.08 * detail);
  float dust = smoothstep(0.38, 0.55, drift + (streak - 0.5) * 0.5) * (1.0 - snow) * (0.25 + 0.35 * n3);

  // cracks. The big seams (a few hundred metres apart) wander: the cells are warped hard by noise at two scales.
  vec2 id, idf;
  vec2 w1 = vec2(n1, vnoise(p * 0.0021 + 31.0)) - 0.5;
  float big = plates(p * vec2(0.0041, 0.0052) + w1 * 1.6 + (n2 - 0.5) * 0.25, id);
  // a pressure ridge along some of them: broken white rubble, ragged in width
  float rw = 0.012 + 0.05 * n2 * n2 + 0.02 * n3 * detail;
  float ridge = smoothstep(rw, rw * 0.3, big) * step(0.45, hash12(id)) * (0.6 + 0.4 * n3);
  float bigCrack = smoothstep(0.016 + 0.02 * n2, 0.0, big) * (1.0 - ridge);
  // the finer web: cells of every size (the warp stretches some, squeezes others), each crack its own width, some refrozen
  // white, some open (dark water in them), many all but healed
  vec2 w2 = vec2(n2, vnoise(p * 0.011 + 17.0)) - 0.5;
  float fine = plates(p * 0.024 + w2 * 2.4 + w1 * 3.0 + 7.0, idf);
  float fw = 0.006 + 0.05 * pow(vnoise(p * 0.035 + 2.0), 3.0);
  float fineCrack = smoothstep(fw, 0.0, fine) * smoothstep(0.15, 0.75, hash12(idf)) * detail;
  float open = step(0.72, hash12(idf + 3.7));

  // the ice itself: clear and black where it froze still and deep water shows through, milky where it froze in wind
  float milk = smoothstep(0.3, 0.8, fbm(p * 0.0037 + w1) * 0.7 + n2 * 0.3);
  float depth = hash12(id) * 0.35 + milk * 0.65;
  vec3 N = normalize(vec3((n3 - 0.5) * 0.05 * detail + ridge * (n3 - 0.5) * 0.5, 1.0, (vnoise(p * 0.05 + 9.0) - 0.5) * 0.05 * detail));
  float ndv = max(dot(N, V), 0.0);
  float fres = (0.06 + 0.94 * pow(max(1.0 - ndv, 0.0), 5.0)) * (1.0 - milk * 0.45);
  vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.01; R = normalize(R);
  vec3 refl = textureCube(uSky, R, 1.5 + milk * 2.5).rgb + aurora(R, uTime) * uAurora;

  vec3 ice = mix(vec3(0.006, 0.045, 0.075), vec3(0.20, 0.34, 0.42), depth);
  // air bubbles caught in the clear ice, close to
  ice += vec3(0.5, 0.7, 0.8) * step(0.93, hash12(floor(p * 2.3))) * near * (1.0 - milk) * 0.25;
  vec3 crackCol = mix(vec3(0.62, 0.78, 0.86), vec3(0.003, 0.02, 0.035), open);
  ice = mix(ice, crackCol, clamp(fineCrack * 0.75 + bigCrack * 0.85, 0.0, 1.0));
  vec3 col = mix(ice, refl, fres * (1.0 - fineCrack * 0.6));
  float spec = pow(max(dot(R, uSun), 0.0), 600.0) * 40.0 + pow(max(dot(R, uSun), 0.0), 30.0) * 0.5;
  col += uSunCol * spec * fres * (1.0 - milk * 0.7);

  vec3 amb = textureCube(uSky, vec3(0.0, 1.0, 0.0), 7.0).rgb;
  vec3 lit = amb * 1.15 + uSunCol * (0.25 + max(uSun.y, 0.0) * 1.6);
  vec3 snowCol = vec3(0.86, 0.92, 0.99) * lit * (0.8 + 0.24 * n3 * detail + 0.16 * streak + 0.08 * n2);
  // rubble on the ridges: white blocks with blue shadow between
  vec3 rubble = mix(vec3(0.55, 0.72, 0.85) * lit * 0.7, vec3(0.92, 0.96, 1.0) * lit, step(0.45, vnoise(p * 0.45)));
  col = mix(col, rubble, ridge * 0.9);
  col = mix(col, snowCol, clamp(max(snow, dust), 0.0, 1.0));

  gl_FragColor = vec4(horizonFog(col, V, dist, 24000.0), 1.0);
}
`;

// ── a sea of fire: black crust plates adrift on something far too bright ──
const LAVA_FRAG =
  NOISE +
  /* glsl */ `
void main() {
  vec3 toCam = cameraPosition - vWorld;
  float dist = length(toCam);
  vec3 V = toCam / dist;
  float detail = clamp(1.0 - dist / 3200.0, 0.0, 1.0);
  float t = uTime;
  vec2 flow = vec2(0.6, 0.25) * t;
  // IT IS A LIQUID AND IT MOVES (the owner: "the lava lake surface looked generally still, can you model the lava lake to have
  // more movement to it, more liquidly"). Near the eye (it costs, and far off it cannot be seen): a swell runs through it in two
  // trains, and the plates of crust ride it, shifted by its slope; the melt between them runs in streams that turn over; the
  // crests split the crust and show the fire; and gas comes up through it in bubbles that open into rings and are gone.
  float near = clamp(1.0 - dist / 900.0, 0.0, 1.0);
  vec2 d1 = vec2(0.8, 0.6), d2 = vec2(-0.5, 0.86);
  float ph1 = dot(vWorld.xz, d1) * 0.085 - t * 1.1 + vnoise(vWorld.xz * 0.012) * 5.0;
  float ph2 = dot(vWorld.xz, d2) * 0.13 - t * 1.5 + vnoise(vWorld.xz * 0.02 + 7.0) * 4.0;
  float wv = sin(ph1) * 0.6 + sin(ph2) * 0.4;
  vec2 wn = d1 * cos(ph1) * 0.31 + d2 * cos(ph2) * 0.31;
  vec2 p = vWorld.xz + flow * 2.0 + wn * 4.0 * near;

  float heat = fbm(p * 0.0011 + vec2(t * 0.004, -t * 0.003));          // where the crust runs thin
  // a slow swell rolls through it: long bands, a few hundred metres apart, along which the crust is lifted and the seams open
  heat += 0.075 * sin(dot(vWorld.xz, vec2(0.0105, 0.0061)) - t * 0.22 + vnoise(vWorld.xz * 0.004) * 4.0) * detail;
  vec2 id;
  float big = plates(p * 0.0062 + (vnoise(p * 0.003 + t * 0.01) - 0.5) * 0.7, id);
  float fine = plates(p * 0.034 + (vnoise(p * 0.02) - 0.5) * 0.5, id);
  float seam = smoothstep(0.10 + heat * 0.25, 0.0, big) + smoothstep(0.09, 0.0, fine) * 0.6 * detail;
  float pool = smoothstep(0.56, 0.74, heat);
  float glow = clamp(seam * (0.35 + heat * 1.3) + pool * (0.6 + 0.4 * vnoise(p * 0.02 + t * 0.2)), 0.0, 1.6);
  glow *= 0.82 + 0.18 * sin(t * 1.3 + hash12(id) * 40.0);
  if (near > 0.0) {
    vec2 q = vWorld.xz * 0.018;
    vec2 warp = vec2(vnoise(q * 0.7 + vec2(t * 0.11, 0.0)), vnoise(q * 0.7 + vec2(5.2, -t * 0.09))) - 0.5;
    float stream = smoothstep(0.5, 0.68, fbm(q + warp * 2.2 + vec2(t * 0.16, t * 0.07))) * near;
    glow = max(glow, stream * (0.75 + 0.45 * wv));
    glow += max(wv, 0.0) * 0.25 * near * (0.4 + seam);
    vec2 bc = floor(vWorld.xz / 14.0);
    float bh = hash12(bc), bt = fract(t * (0.12 + bh * 0.2) + bh * 7.0);
    float bd = length(vWorld.xz - (bc + 0.5) * 14.0 - (vec2(hash12(bc + 3.1), hash12(bc + 7.7)) - 0.5) * 8.0);
    glow += step(0.7, bh) * smoothstep(1.3, 0.0, abs(bd - bt * 5.5)) * (1.0 - bt) * near * 1.3;
    glow = min(glow, 1.6);
  }

  vec3 crust = vec3(0.030, 0.022, 0.024) * (0.6 + 0.8 * vnoise(p * 0.07));
  crust += textureCube(uSky, vec3(0.0, 1.0, 0.0), 7.0).rgb * 0.05;
  vec3 hot = mix(vec3(2.6, 0.22, 0.02), vec3(4.6, 1.9, 0.35), clamp(glow - 0.25, 0.0, 1.0));
  vec3 col = crust * (1.0 - min(glow, 1.0)) + hot * glow;
  // the crust shines dully where it faces the sun
  float fres = pow(1.0 - max(V.y, 0.0), 5.0);
  col += textureCube(uSky, normalize(vec3(-V.x + wn.x * near, abs(V.y) + 0.05, -V.z + wn.y * near)), 3.0).rgb * fres * 0.5 * (1.0 - min(glow, 1.0));

  // far away the individual seams melt into one sullen glow
  float far = smoothstep(2500.0, 12000.0, dist);
  col = mix(col, vec3(1.25, 0.24, 0.035) * (0.35 + heat), far * 0.85);
  gl_FragColor = vec4(horizonFog(col, V, dist, 30000.0), 1.0);
}
`;

// ── where lava meets rock ──────────────────────────────────────────────────────────────────────────────────────────────────
// Lava does not lap like water: it chills against the rock into a dark shelf of crust, with the melt showing white-hot in the
// crack between shelf and shore and again along the shelf's ragged outer edge, and the whole line breathes as a slow swell
// passes along it. The rock beside it is lit from below. Two meshes laid along every shoreline by SceneryBase._shores:
//   'crust'  lies on the lava; uv = (metres along the shore, metres out from the rock)
//   'glow'   lies on the rock, added to it; uv = (metres along, metres inland), aH = height above the lava
const SHORE_VERT = /* glsl */ `
attribute float aH;
varying vec3 vWorld; varying vec2 vUv; varying float vH;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; vUv = uv; vH = aH; gl_Position = projectionMatrix * viewMatrix * w; }
`;
const LAVA_CRUST_FRAG =
  NOISE +
  /* glsl */ `
varying vec2 vUv;
void main() {
  vec3 toCam = cameraPosition - vWorld; float dist = length(toCam); vec3 V = toCam / dist;
  float t = uTime, d = vUv.y; vec2 p = vWorld.xz;
  // the swell: slow, long, and never the same twice along the shore
  float sw = 0.5 + 0.5 * sin(vUv.x * 0.045 - t * 0.33 + vnoise(p * 0.02) * 5.0);
  sw = mix(sw, 0.5 + 0.5 * sin(vUv.x * 0.11 + t * 0.21 + 2.0), 0.35);
  float wob = (vnoise(p * 0.16) - 0.5) * 1.5 + (vnoise(p * 0.55 + 3.0) - 0.5) * 0.5;
  float inner = 0.22 + 0.5 * sw + max(wob, -0.15) * 0.25;                 // how wide the white-hot crack at the rock is just now
  float outer = 2.5 + 1.6 * sw + wob * 1.5;                               // where the shelf of crust ends
  float seam = exp(-max(d, 0.0) / inner);
  float shelf = smoothstep(inner * 0.8, inner * 2.4, d) * (1.0 - smoothstep(outer - 0.7, outer + 0.5, d));
  float rim = exp(-abs(d - outer - 0.25) * 2.4);                          // the melt welling up along the broken edge
  vec2 id, id2; float pl = plates(p * 0.21 + vec2(vnoise(p * 0.13) - 0.5, vnoise(p * 0.13 + 5.0) - 0.5) * 1.7, id), pl2 = plates(p * 0.63 + 4.0 + (vnoise(p * 0.3) - 0.5) * 0.9, id2);
  float crack = (smoothstep(0.034, 0.0, pl) + smoothstep(0.03, 0.0, pl2) * 0.35 * step(0.55, hash12(id))) * (0.25 + 0.75 * sw);          // the shelf is cracked, and the cracks open as the swell lifts it
  float flick = 0.86 + 0.14 * sin(t * 1.7 + hash12(id) * 31.0);
  vec3 crust = vec3(0.026, 0.018, 0.019) * (0.5 + 0.9 * vnoise(p * 0.9)) * (0.7 + 0.5 * hash12(id)) + textureCube(uSky, vec3(0.0, 1.0, 0.0), 7.0).rgb * 0.03;
  vec3 hot = mix(vec3(2.8, 0.34, 0.03), vec3(5.2, 2.6, 0.62), clamp(seam * 1.25, 0.0, 1.0));
  vec3 col = crust + vec3(2.3, 0.42, 0.04) * crack * flick;
  col = mix(col, hot, clamp(seam * 1.15, 0.0, 1.0));
  col += vec3(4.0, 1.25, 0.16) * rim * (0.55 + 0.45 * sw) * flick;
  float a = clamp(max(seam, shelf * 0.98) + rim * 0.75, 0.0, 1.0) * smoothstep(-0.9, -0.3, d);
  gl_FragColor = vec4(horizonFog(col, V, dist, 30000.0), a);
}
`;
const LAVA_GLOW_FRAG =
  NOISE +
  /* glsl */ `
varying vec2 vUv; varying float vH;
void main() {
  float t = uTime, sw = 0.5 + 0.5 * sin(vUv.x * 0.045 - t * 0.33 + vnoise(vWorld.xz * 0.02) * 5.0);
  float g = exp(-max(vH, 0.0) / 2.3) * exp(-vUv.y / 3.4) * (0.62 + 0.38 * sw) * (0.9 + 0.1 * sin(t * 2.3 + vUv.x * 0.7));
  float dist = length(cameraPosition - vWorld);
  gl_FragColor = vec4(vec3(1.9, 0.5, 0.07) * g * exp(-dist / 9000.0), 1.0);
}
`;
/** The two materials of a lava shoreline (see above): `part` is 'crust' or 'glow'. */
export function lavaShoreMaterial(part, skyCube, uTime) {
  const glow = part === 'glow';
  return new ShaderMaterial({
    vertexShader: SHORE_VERT,
    fragmentShader: glow ? LAVA_GLOW_FRAG : LAVA_CRUST_FRAG,
    uniforms: { uSky: { value: skyCube }, uSun: { value: new Vector3(0, 1, 0) }, uSunCol: { value: new Vector3(1, 1, 1) }, uTime },
    transparent: true,
    depthWrite: false,
    blending: glow ? AdditiveBlending : NormalBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
  });
}

const FRAGS = { ice: ICE_FRAG, lava: LAVA_FRAG };
const NO_CUT = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
NO_CUT.needsUpdate = true;

/** Material alone, for lava lakes and frozen tarns placed in the scenery. */
export function makeGroundMaterial(kind, skyCube, sunDir, preset) {
  const sunCol = new Vector3(...preset.light).multiplyScalar(preset.intensity * 0.3);
  return new ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAGS[kind],
    uniforms: {
      uSky: { value: skyCube },
      uSun: { value: sunDir },
      uSunCol: { value: sunCol },
      uTime: { value: 0 },
      uAurora: { value: preset.aurora || 0 },
      ...(kind === 'ice' ? { ...auroraUniforms(), uCut: { value: NO_CUT }, uCutBox: { value: new Vector4(0, 0, 0, 0) } } : {}),
    },
  });
}

export class Ground {
  constructor(kind, skyCube, sunDir, preset) {
    this.kind = kind;
    this.material = makeGroundMaterial(kind, skyCube, sunDir, preset);
    const geo = new CircleGeometry(160000, 96);
    geo.rotateX(-Math.PI / 2);
    this.mesh = new Mesh(geo, this.material);
    this.mesh.frustumCulled = false;
    // AFTER THE SOLID WORLD (round 17, helper "card"; it was -900, the first thing drawn). The frozen sea's shader is the
    // heaviest the land has (two Voronoi webs, four noise sums, the aurora in its mirror: 0.24 ms of the card at Frostbite's
    // start); drawn first, every pixel of it was worked out and then drawn over by the road, the land and the props standing
    // on it. Drawn after them (900, as the sea is, before the sky at 1000) the depth test throws away what is hidden before
    // it is shaded. Nothing opaque is drawn without writing depth on these worlds, so the picture is the same.
    // `__perf.noGroundLate`: first again.
    this.mesh.renderOrder = 900;
  }
  /**
   * Cut a hole in the frozen sea (kind 'ice' only): `tex`'s red channel over the world rectangle x0..x1, z0..z1, more than a half
   * is cut. `cut(null)` closes it. A world that digs below the sheet (an ice cave) opens it while the camera is near.
   */
  cut(tex, x0 = 0, z0 = 0, x1 = 0, z1 = 0) {
    const u = this.material.uniforms;
    if (!u.uCutBox) return;
    u.uCut.value = tex || NO_CUT;
    u.uCutBox.value.set(x0, z0, tex ? x1 : x0, z1);
  }
  update(camera, time) {
    this.mesh.renderOrder = globalThis.__perf?.noGroundLate ? -900 : 900;
    this.material.uniforms.uTime.value = time;
    if (this.material.uniforms.uAuFast) this.material.uniforms.uAuFast.value = globalThis.__perf?.noAuroraLUT ? 0 : 1;
    this.mesh.position.set(camera.position.x, 0, camera.position.z);
  }
  dispose() {
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}
