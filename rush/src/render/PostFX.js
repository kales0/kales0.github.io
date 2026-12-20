// HDR post-processing chain, hand-rolled so every pass earns its place:
//
//   scene (HDR, MSAA, depth) ─▶ camera motion blur + far resolve ─▶ bloom pyramid ─▶ composite
//
// The blur pass also steadies far pixels against last frame (THE FAR RESOLVE, below) and is
// drawn for that alone when the blur is off. Every eighth frame, when asked, one pixel is
// drawn that measures how bright the place is (METER_FRAG: the headlamps by day).
// Composite folds the shade in corners, snow in the air with the lamp's beam in it, the
// roar, god rays, lens ghosts, boost warp streaks, chromatic aberration, vignette, exposure,
// filmic tone mapping, grading and dithering into one full-screen draw. Everything renders
// with a single oversized triangle.
import {
  BufferAttribute,
  BufferGeometry,
  Group,
  Matrix4,
  Mesh,
  NoBlending,
  AdditiveBlending,
  OrthographicCamera,
  RawShaderMaterial,
  Scene,
  Vector2,
  Vector3,
  Vector4,
  GLSL3,
} from 'three';

const VERT = /* glsl */ `
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
const HEAD = /* glsl */ `
precision highp float;
in vec2 vUv;
out vec4 outColor;
`;

// METRES FROM THE EYE of a depth texel (-1: the player's own car). Both ways round: the old buffer (the world in C..1, 1 far) and
// the reversed one (the world in 0..1-C, 0 far), each read in its own form so that the reversed one keeps its precision.
const LIN = /* glsl */ `
uniform vec3 uCam;           // near, far, and the size of the depth slice kept for the player's own car
uniform float uRev;
float linD(float d) {
  if (uRev > 0.5) {
    if (d >= 1.0 - uCam.z) return -1.0;
    float zr = d / (1.0 - uCam.z);
    return uCam.x * uCam.y / (zr * (uCam.y - uCam.x) + uCam.x);
  }
  if (d <= uCam.z) return -1.0;
  float z = (d - uCam.z) / (1.0 - uCam.z);
  return uCam.x * uCam.y / (uCam.y - z * (uCam.y - uCam.x));
}
`;

// Camera motion blur by depth reprojection. The cockpit lives in a reserved slice of the
// depth range and is excluded both as a target and as a source, so the dash stays sharp
// while the world streaks past.
//
// THE FAR RESOLVE (round 15; the owner: "stuff in the distance is flickering bad .. how could we improve clarity of the stuff at
// distance?"). Far off, lit detail smaller than a pixel (a town's lamps and windows at 300-900 m, a station's lights) is hit by
// a sample one frame and missed the next, and blinks. The world there moves slowly across the picture, so each far pixel is
// blended with what the same point showed last frame (found by the camera's motion and the depth: the world is taken as
// standing still), which averages the blinking into a steady light. ONLY FAR PIXELS (from 150 m, fully from 300 m: never
// the car, the cockpit or anything near, so nothing near can leave a ghost), and the last frame is NOT used where the depth
// there does not match (the point was hidden, or it is sky: the horizon when turning), where the picture moves fast, or where
// it falls outside the bounds of this pixel's neighbourhood (widened by uHistK of its range). The same pass as the motion
// blur (it costs no draw when the blur is drawn); its alpha carries each pixel's depth for the next frame.
const BLUR_FRAG =
  HEAD +
  LIN +
  /* glsl */ `
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform sampler2D tHist;
uniform mat4 uReproject;
uniform mat4 uViewToPrev;    // (this frame's view space to last frame's clip space)
uniform vec2 uProjXY;        // (the projection's x and y scale)
uniform float uStrength;
uniform float uCockpit;
uniform float uSamples;
uniform float uHist;         // 0: no far resolve; else the weight of last frame far off (0.8)
uniform vec2 uHistD;         // the far resolve fades in from x metres, whole from y
uniform float uHistK;        // how far outside this pixel's neighbourhood last frame may lie, a part of its range
uniform vec4 uCar;           // the player's car seen from outside: its centre in view space and a radius (0: none)
float std(float d) { return uRev > 0.5 ? 1.0 - d : d; }
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main() {
  vec3 col = texture(tColor, vUv).rgb;
  float raw = texture(tDepth, vUv).x;
  float z = linD(raw);
  if (uHist > 0.0 && z > uHistD.x && z < min(uCam.y * 0.8, 60000.0)) {
    vec2 ndc = vUv * 2.0 - 1.0;
    vec4 pc = uViewToPrev * vec4(ndc.x * z / uProjXY.x, ndc.y * z / uProjXY.y, -z, 1.0);
    vec2 puv = pc.xy / pc.w * 0.5 + 0.5;
    vec2 res = vec2(textureSize(tColor, 0));
    float mv = length((puv - vUv) * res); // (pixels moved since last frame)
    if (pc.w > 0.0 && puv.x > 0.0 && puv.y > 0.0 && puv.x < 1.0 && puv.y < 1.0 && mv < 12.0) {
      vec4 h = texture(tHist, puv);
      float ok = 1.0 - smoothstep(0.01, 0.03, abs(h.a - pc.w) / pc.w);
      ivec2 pc0 = ivec2(vUv * res);
      vec3 mn = col, mx = col;
      for (int j = -1; j <= 1; j++)
        for (int i = -1; i <= 1; i++) {
          vec3 c = texelFetch(tColor, clamp(pc0 + ivec2(i, j), ivec2(0), ivec2(res) - 1), 0).rgb;
          mn = min(mn, c);
          mx = max(mx, c);
        }
      vec3 e = (mx - mn) * uHistK + 0.002;
      vec3 hc = clamp(h.rgb, mn - e, mx + e);
      float w = uHist * smoothstep(uHistD.x, uHistD.y, z) * ok * (1.0 - smoothstep(3.0, 12.0, mv));
      if (h.r >= 0.0 && h.r < 60000.0) col = mix(col, hc, w);
    }
  }
  float d = std(raw);
  if (d < uCockpit || uStrength <= 0.0) { outColor = vec4(col, z); return; }
  // (the car the camera follows moves with the camera: taken as the world standing still, it streaked as if it were the road)
  // (feathered: sharp on the car, the blur back in full a metre and a half beyond it, so no edge shows in the road)
  vec2 n0 = vUv * 2.0 - 1.0;
  float keep = uCar.w > 0.0 ? 1.0 - smoothstep(uCar.w * 0.8, uCar.w + 1.5, length(vec3(n0.x * z / uProjXY.x, n0.y * z / uProjXY.y, -z) - uCar.xyz)) : 0.0;
  if (keep > 0.999) { outColor = vec4(col, z); return; }
  float dw = (d - uCockpit) / (1.0 - uCockpit);
  vec4 ndc4 = vec4(vUv * 2.0 - 1.0, dw * 2.0 - 1.0, 1.0);
  vec4 prev = uReproject * ndc4;
  vec2 vel = (ndc4.xy - prev.xy / prev.w) * 0.5 * uStrength;
  float len = length(vel);
  if (len < 0.0006) { outColor = vec4(col, z); return; }
  vel *= min(1.0, 0.085 / len);
  float j = ign(gl_FragCoord.xy) - 0.5;
  vec3 acc = col; float w = 1.0;
  for (float i = 0.0; i < 12.0; i++) {
    if (i >= uSamples) break;
    float t = (i + 0.5 + j) / uSamples - 0.5;
    vec2 uv = vUv + vel * t;
    float sr = texture(tDepth, uv).x, sd = std(sr);
    float k = step(uCockpit, sd) * step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
    if (uCar.w > 0.0) { vec2 n1 = uv * 2.0 - 1.0; float sz = linD(sr); k *= step(uCar.w, length(vec3(n1.x * sz / uProjXY.x, n1.y * sz / uProjXY.y, -sz) - uCar.xyz)); }
    acc += texture(tColor, uv).rgb * k; w += k;
  }
  outColor = vec4(mix(acc / w, col, keep), z);
}
`;

// HOW BRIGHT THE PLACE IS. (The owner, 14 December, of headlamps switched on by the kind of track section: "can't we just have
// some measure of brightness for a area and it turns on if it is not bright enogh ?") One pixel holds three readings of the
// picture as it was drawn, before exposure, bloom or the HUD, each the mean light of 48 places spread over a band of it:
//   r: the top band (what is overhead and far off: sky outdoors, a roof inside);
//   g: the middle band (what is ahead at eye height);
//   b: the lower band (the road and what stands on it, which is where the car's own lamp falls).
// Each is stored as a logarithm so eight bits hold it from pitch dark to the sun. It is drawn every eighth frame and read back
// WITHOUT MAKING THE CARD WAIT: a pixel-pack buffer, a fence, and a poll, which is the pattern MDN's "WebGL best practices"
// gives and which three's `readRenderTargetPixelsAsync` follows (WebGL2 core: Firefox has it). `PostFX.light` is [top, mid, low]
// in scene units, or null until the first reading; `PostFX.lightAge` counts frames since it last arrived.
const METER_FRAG =
  HEAD +
  /* glsl */ `
uniform sampler2D tColor;
float band(float y0, float y1) {
  float s = 0.0;
  for (int j = 0; j < 4; j++)
    for (int i = 0; i < 12; i++) {
      // (a slanted lattice, so no two rows read the same columns)
      vec2 p = vec2(0.06 + (float(i) + 0.25 * float(j)) * 0.0745, mix(y0, y1, (float(j) + 0.5) * 0.25));
      vec3 c = texture(tColor, p).rgb;
      s += dot(clamp(c, 0.0, 64.0), vec3(0.2126, 0.7152, 0.0722));
    }
  return clamp((log2(max(s / 48.0, 1e-5)) + 12.0) / 16.0, 0.0, 1.0);
}
void main() {
  outColor = vec4(band(0.74, 0.97), band(0.48, 0.72), band(0.2, 0.44), 1.0);
}
`;

// Bloom: 13-tap downsample pyramid (first level soft-thresholds and tames fireflies),
// 9-tap tent upsample accumulated additively back up the chain.
const DOWN_FRAG =
  HEAD +
  /* glsl */ `
uniform sampler2D tSrc;
uniform vec2 uTexel;
uniform float uFirst;
uniform float uThreshold;
vec3 pre(vec3 c) {
  if (uFirst < 0.5) return c;
  c = min(c, vec3(48.0));
  float br = max(c.r, max(c.g, c.b));
  float knee = uThreshold * 0.6;
  float soft = clamp(br - uThreshold + knee, 0.0, 2.0 * knee);
  soft = soft * soft / (4.0 * knee + 1e-4);
  if (!(br >= 0.0) || br > 60000.0) return vec3(0.0);      // (not a number, or off the scale: it does not bloom at all)
  return min(c, vec3(5.0)) * max(soft, br - uThreshold) / max(br, 1e-4);      // (nothing blooms harder than this however bright it is: one very bright pixel a long way off, there one frame and gone the next, was a flash across half the screen)
}
void main() {
  vec2 t = uTexel;
  vec3 a = pre(texture(tSrc, vUv + t * vec2(-2, 2)).rgb), b = pre(texture(tSrc, vUv + t * vec2(0, 2)).rgb), c = pre(texture(tSrc, vUv + t * vec2(2, 2)).rgb);
  vec3 d = pre(texture(tSrc, vUv + t * vec2(-2, 0)).rgb), e = pre(texture(tSrc, vUv).rgb), f = pre(texture(tSrc, vUv + t * vec2(2, 0)).rgb);
  vec3 g = pre(texture(tSrc, vUv + t * vec2(-2, -2)).rgb), h = pre(texture(tSrc, vUv + t * vec2(0, -2)).rgb), i = pre(texture(tSrc, vUv + t * vec2(2, -2)).rgb);
  vec3 j = pre(texture(tSrc, vUv + t * vec2(-1, 1)).rgb), k = pre(texture(tSrc, vUv + t * vec2(1, 1)).rgb);
  vec3 l = pre(texture(tSrc, vUv + t * vec2(-1, -1)).rgb), m = pre(texture(tSrc, vUv + t * vec2(1, -1)).rgb);
  vec3 col = e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;
  outColor = vec4(col, 1.0);
}
`;
const UP_FRAG =
  HEAD +
  /* glsl */ `
uniform sampler2D tSrc;
uniform vec2 uTexel;
uniform float uWeight;
void main() {
  vec2 t = uTexel;
  vec3 c = texture(tSrc, vUv).rgb * 4.0;
  c += (texture(tSrc, vUv + vec2(t.x, 0)).rgb + texture(tSrc, vUv - vec2(t.x, 0)).rgb + texture(tSrc, vUv + vec2(0, t.y)).rgb + texture(tSrc, vUv - vec2(0, t.y)).rgb) * 2.0;
  c += texture(tSrc, vUv + t).rgb + texture(tSrc, vUv - t).rgb + texture(tSrc, vUv + vec2(t.x, -t.y)).rgb + texture(tSrc, vUv + vec2(-t.x, t.y)).rgb;
  outColor = vec4(c / 16.0 * uWeight, 1.0);
}
`;

// (for the review tools: the distance of every pixel, as a byte, log2(m + 1) * 15: 0 the car, 255 beyond 130 km)
const DIST_FRAG =
  HEAD +
  LIN +
  /* glsl */ `
uniform sampler2D tDepth;
uniform float uRaw;
void main() {
  float raw = texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).x;
  if (uRaw > 0.5) { outColor = vec4(raw, fract(raw * 255.0), fract(raw * 65025.0), 1.0); return; }
  float m = linD(raw);
  outColor = vec4(m < 0.0 ? 0.0 : clamp(log2(m + 1.0) * 15.0 / 255.0, 0.0, 1.0), 0.0, 0.0, 1.0);
}
`;

const COMPOSITE_FRAG =
  HEAD +
  /* glsl */ `
uniform sampler2D tColor;
uniform sampler2D tBloom;
uniform sampler2D tBloomWide;
uniform vec2 uResolution;
uniform vec3 uSunScreen;     // xy = uv, z = visibility 0..1
uniform float uExposure;
uniform float uBloom;
uniform float uBoost;        // 0..1 boost intensity
uniform float uSpeed;        // 0..1 normalised speed
uniform float uTime;
uniform float uFade;         // 0 = black, 1 = normal
uniform float uFlash;        // white flash 0..1
uniform float uImpact;       // landing / hit pulse
uniform float uRoar;         // 0..1: something roared, and the picture itself shakes
uniform vec2 uRoarAt;        // where it is on the screen (uv)
uniform float uVignette;
uniform sampler2D tDepth;
uniform float uAO;           // 0: none. How dark the corners where things meet are made
uniform float uProjY;
uniform vec4 uAir;           // x: how much snow is in the air round the eye (0: none). y: the metres it takes to thicken. z: how strongly the car's lamp lights it. w: a clock
uniform vec3 uAirCol;        // the colour of that snow, as the place it is in lights it
uniform vec3 uLampP;         // the car's lamp in the camera's own space (metres; -z is ahead)
uniform vec3 uLampD;         // and the way it points, there
${LIN}

float hash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float noise(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }

// SNOW IN THE AIR, FROM THE EYE OUTWARD (the avalanche's whiteout). The world's fog is exponential-squared: thin close to
// the eye and then a wall (at the whiteout's strength it hides a tenth of what is 5 m off, a third at 10 m, and all but
// everything by 30 m), which is right for distance and wrong for standing inside blowing snow. For a
// while two shells of haze were drawn round the camera, 9 m and 18 m out, to fill the near part in: where each shell met the
// road it left a hard ring (seen on the owner's card with them on and off, 15 December). His words, 14 December: "if you
// extend that fog to the camera or something, it makes no sense for it to hard cut off and make a line", "but like, make it
// fade". So the near part is done here, from the depth of each pixel: it begins AT the eye and thickens smoothly with
// distance, with no surface anywhere to cut anything. The driver's own cockpit is left clear.
// AND THE LAMP SHINES IN IT. Light going through snow in the air is seen from the side, which fog on a surface cannot show.
// Twelve steps along each line of sight (see the loop: why twelve, and why not evenly spaced) take the lamp's light where
// they stand in its cone and add it up: a beam hanging in the snow ahead of the car. (He had always read the avalanche so:
// "it got darker, and the light part was the cars headlights".)
vec3 air(vec3 col, vec2 p, float aspect) {
  float z = linD(texture(tDepth, p).x);
  if (z < 0.0) return col;
  vec3 ray = vec3((p * 2.0 - 1.0) * vec2(aspect, 1.0) / uProjY, -1.0);
  float len = length(ray), D = min(z, 300.0) * len;
  vec3 dir = ray / len;
  // (slow unevenness sliding across the view, so that it is weather and not a filter)
  float gust = 0.82 + 0.36 * noise(dir.xy / max(-dir.z, 0.2) * 2.3 + vec2(uAir.w * 0.42, uAir.w * 0.13));
  float h = clamp(uAir.x * (1.0 - exp(-D / max(uAir.y, 1.0))) * gust, 0.0, 0.94);
  col = mix(col, uAirCol, h);
  if (uAir.z > 0.001) {
    // (twelve steps, close together near the eye where the lamp is and the light changes fastest, and each line of sight
    //  started a different fraction of a step in: eight even steps showed as rings in the glow on the owner's card)
    float T = min(D, 90.0), L = 0.0, t0 = 0.0;
    float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    for (int i = 0; i < 12; i++) {
      float f1 = (float(i) + 1.0) / 12.0, t1 = T * f1 * f1, tm = mix(t0, t1, j);
      vec3 q = dir * tm - uLampP;
      float r = length(q), c = dot(q, uLampD) / max(r, 0.05);
      // (a tight core inside a wide soft skirt, and no edge anywhere: a cone with a rim showed from the driver's seat, where
      //  the eye sits in the beam, as a white disc with an outline)
      float cc = clamp(c, 0.0, 1.0), c2 = cc * cc, c4 = c2 * c2, c16 = c4 * c4 * c4 * c4;
      L += (0.3 * c4 + 0.7 * c16 * c16) * exp(-r * 0.04) / (1.0 + 0.02 * r * r) * (t1 - t0);
      t0 = t1;
    }
    // (it brightens toward the lamp's own colour and never past it: added on plainly, the middle of the glow clipped to a
    //  flat white patch)
    col += max(vec3(0.0), vec3(1.0, 0.96, 0.88) - col) * (1.0 - exp(-L * uAir.z * uAir.x));
  }
  return col;
}

// ACES filmic (RRT + ODT fit, after Stephen Hill)
vec3 aces(vec3 c) {
  const mat3 inM = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
  const mat3 outM = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
  c = inM * c;
  vec3 a = c * (c + 0.0245786) - 0.000090537;
  vec3 b = c * (0.983729 * c + 0.4329510) + 0.238081;
  return clamp(outM * (a / b), 0.0, 1.0);
}

// THE SHADE IN CORNERS. (The owner, 11 December: things must "have layers and depth".) Where a surface is hemmed in by what is
// next to it, the foot of a wall, the inside of a doorway, under an eave, between the parts of a machine, less of the sky
// reaches it, and nothing in the lighting knows that. It can be read off the picture's own depths: a pixel whose
// neighbours ON BOTH SIDES are nearer than it is lies in a hollow. Six pairs of neighbours, at two distances; a pair is believed only if both are within a couple of metres of the pixel (so
// that a post does not shade the hill a mile behind it). A flat floor running away from the eye is not a hollow: its
// neighbours are one nearer and one further, and the pair cancels.
// (EVERY DEPTH IS READ FROM A WHOLE TEXEL, and each pair of neighbours is the same whole number of texels either side of the
//  pixel's own. They were read at places between texels, from a picture that is not always the size of the screen: it was
//  drawn at nine tenths or three quarters of it then, by quality level; now its size is the player's render scale, half
//  to twice the screen's, and dynamic resolution takes it down under load. The depth a place between texels gets is
//  its nearest texel's, so on anything that slopes away, the sea above all, the two neighbours of a pair were not
//  mirror images, the pair did not cancel, and the error came round again every ten rows or every four: dark lines across
//  the sea, and a grid on every wall that was not square to the eye, at the distances where a texel is a big step in depth.
//  The owner: "a weird grid pattern in shadows .. not visible when close or very far", "and the water".)
float corners(vec2 p, float aspect) {
  ivec2 sz = textureSize(tDepth, 0), pc = clamp(ivec2(p * vec2(sz)), ivec2(0), sz - 1);
  float dc = linD(texelFetch(tDepth, pc, 0).x);
  if (dc < 0.0 || dc > 220.0) return 1.0;
  const float R = 1.2;
  float rad = clamp(R * uProjY * 0.5 / dc, 0.0012, 0.05);
  float occ = 0.0;
  // (six pairs, the same six for every pixel: turned from pixel to pixel they showed as a stipple on every wall under an eave)
  for (int i = 0; i < 6; i++) {
    float a = float(i) * 0.5236 + 0.26;
    ivec2 o = ivec2(round(vec2(cos(a) / aspect, sin(a)) * rad * (i % 2 == 0 ? 1.0 : 0.52) * vec2(sz)));
    if (o == ivec2(0)) continue;
    ivec2 q1 = pc + o, q2 = pc - o;
    if (q1.x < 0 || q1.y < 0 || q1.x >= sz.x || q1.y >= sz.y || q2.x < 0 || q2.y < 0 || q2.x >= sz.x || q2.y >= sz.y) continue;
    float d1 = linD(texelFetch(tDepth, q1, 0).x), d2 = linD(texelFetch(tDepth, q2, 0).x);
    if (d1 < 0.0 || d2 < 0.0) continue;
    float a1 = dc - d1, a2 = dc - d2;
    float w = (1.0 - smoothstep(R, R * 2.2, abs(a1))) * (1.0 - smoothstep(R, R * 2.2, abs(a2)));
    // (a hollow must be deeper than the depths can be told apart at that distance: they are coarser the further off)
    // (BOTH SIDES MUST BE NEARER, as the note above says and the sum alone never asked. Beside anything that stands in front
    //  of a floor, one neighbour is on the thing (much nearer) and the other on the floor (level), the sum is large, and the
    //  floor was shaded: six dark copies of the thing's outline, one for each pair, stepped in whole texels, round every car.
    //  On a dark road they passed for its shadow; on pale ice and in the avalanche's white air they were plain. The owner, 14
    //  December, parked on the Mirror Lake: "it is like the most fucked up shadow", "like I am being blurred to have a few
    //  overlaid offset". A true hollow has both sides nearer and is shaded as before.)
    float both = smoothstep(0.0, 0.03 + dc * 0.0012, min(a1, a2));
    occ += clamp((a1 + a2) / (R * 0.5) - 0.04 - dc * 0.0012, 0.0, 1.0) * w * both;
  }
  // (NOT ROUND THE PLAYER'S OWN CAR. What was left after the test above is true of any thing standing on a floor: the floor
  //  beside it is in a corner, and is shaded out to R metres, and with six pairs that shade is the thing's outline six times
  //  over, stepped. Round the car that fills the middle of the chase view it is the first thing seen. The shade fades out
  //  nearer than 18 m and is none nearer than 9 m: the car has its real shadow there; the world further off keeps its corners.)
  return 1.0 - uAO * occ * 0.1667 * (1.0 - smoothstep(110.0, 220.0, dc)) * smoothstep(9.0, 18.0, dc);
}

void main() {
  vec2 uv = vUv;
  vec2 c = uv - 0.5;
  float aspect = uResolution.x / uResolution.y;
  vec2 ca = vec2(c.x * aspect, c.y);
  float r = length(ca);

  // boost: the lens pinches, colours split at the edges
  float pinch = uBoost * 0.045 + uImpact * 0.02;
  vec2 duv = uv + c * (r * r) * pinch * -1.0;
  float split = (0.0012 + uBoost * 0.0075 + uImpact * 0.004) * smoothstep(0.1, 0.9, r);
  vec3 col;
  if (uRoar > 0.002) {
    // THE ROAR: rings go out through the picture from the mouth that made them, everything is pushed along them and back,
    // and the colours come apart along them and smear: five taps, the red end one way and the blue the other
    vec2 rd = vec2((uv.x - uRoarAt.x) * aspect, uv.y - uRoarAt.y);
    float rl = length(rd);
    vec2 rn = rd / max(rl, 1e-4); rn.x /= aspect;
    float ring = sin(rl * 30.0 - uTime * 44.0);
    float jit = hash(vec2(floor(uTime * 48.0), 7.0)) - 0.5;
    duv += (rn * (ring * 0.007 + 0.004) * smoothstep(0.0, 0.12, rl) + vec2(jit, -jit) * 0.005) * uRoar;
    vec2 sp = rn * (0.011 + 0.009 * ring) * uRoar + c * split;
    vec3 a0 = texture(tColor, duv + sp).rgb, a1 = texture(tColor, duv + sp * 0.5).rgb, a2 = texture(tColor, duv).rgb,
      a3 = texture(tColor, duv - sp * 0.5).rgb, a4 = texture(tColor, duv - sp).rgb;
    col = vec3(a0.r * 0.6 + a1.r * 0.4, (a1.g + a2.g * 2.0 + a3.g) * 0.25, a3.b * 0.4 + a4.b * 0.6);
  } else {
    col.r = texture(tColor, duv + c * split).r;
    col.g = texture(tColor, duv).g;
    col.b = texture(tColor, duv - c * split).b;
  }

  if (uAO > 0.001) col *= corners(duv, aspect);
  if (uAir.x > 0.001) col = air(col, duv, aspect);

  vec3 bloom = texture(tBloom, duv).rgb;
  col += bloom * uBloom * 0.1667;

  // crepuscular rays: smear the bright-pass towards the sun
  if (uSunScreen.z > 0.001) {
    vec2 sun = uSunScreen.xy;
    vec2 delta = (sun - uv);
    float dist = length(delta * vec2(aspect, 1.0));
    vec2 stepv = delta / 20.0;
    vec2 p = uv + stepv * hash(gl_FragCoord.xy + uTime);
    vec3 rays = vec3(0.0); float decay = 1.0;
    for (int i = 0; i < 20; i++) {
      rays += texture(tBloomWide, p).rgb * decay;
      decay *= 0.94; p += stepv;
    }
    col += rays * (1.0 / 20.0) * 0.14 * uSunScreen.z * smoothstep(1.5, 0.1, dist) * vec3(1.0, 0.82, 0.6);
    // lens ghosts on the far side of the optical axis
    vec2 g1 = 0.5 + (0.5 - uv) * 0.62, g2 = 0.5 + (0.5 - uv) * 1.45;
    vec3 ghost = texture(tBloomWide, g1).rgb * vec3(0.5, 0.75, 1.0) * 0.02 + texture(tBloomWide, g2).rgb * vec3(1.0, 0.6, 0.4) * 0.012;
    col += ghost * uSunScreen.z * smoothstep(0.75, 0.2, r);
  }

  // boost warp streaks racing out from the vanishing point
  float streakAmt = max(uBoost, max(0.0, uSpeed - 0.78) * 1.6);
  if (streakAmt > 0.01) {
    float ang = atan(ca.y, ca.x);
    float n = noise(vec2(ang * 60.0, uTime * 9.0 - r * 3.0)) * noise(vec2(ang * 17.0 + 9.0, uTime * 5.0));
    float s = smoothstep(0.55, 0.9, n) * smoothstep(0.55, 1.05, r);
    col += mix(vec3(1.0, 0.9, 0.75), vec3(0.45, 0.85, 1.4), uBoost) * s * streakAmt * 0.3;
  }

  col *= uExposure;
  // vignette deepens with speed — tunnel vision
  float vig = smoothstep(0.35, 1.25, r);
  col *= 1.0 - vig * (uVignette + uSpeed * 0.22 + uBoost * 0.12);

  col = aces(col);
  // grade: warm highlights, teal shadows, a touch more colour
  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(luma), col, 1.12);
  col += (vec3(0.012, 0.004, -0.012) * smoothstep(0.4, 1.0, luma)) + (vec3(-0.008, 0.002, 0.012) * (1.0 - smoothstep(0.0, 0.35, luma)));
  col = clamp(col, 0.0, 1.0);
  col = mix(col, vec3(1.0), uFlash);
  col *= uFade;
  // linear -> sRGB, then dither away banding in the sky gradients
  col = mix(col * 12.92, 1.055 * pow(col, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, col));
  col += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 255.0;
  outColor = vec4(col, 1.0);
}
`;

function makeMaterial(frag, uniforms, blending = NoBlending) {
  return new RawShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: VERT,
    fragmentShader: frag,
    uniforms,
    depthTest: false,
    depthWrite: false,
    blending,
    transparent: blending !== NoBlending,
  });
}

export const COCKPIT_DEPTH = 0.02; // slice of the depth range reserved for the cockpit pass

export class PostFX {
  constructor(renderer, { device, msaa = 4, bloomLevels = 6, motionBlur = true, reversed = false, floatDepth = false } = {}) {
    this.renderer = renderer;
    this.device = device; // (reads of the card's pixels: render/device/Device.js)
    this.reversed = reversed; // (the depth buffer: Graphics.js)
    this.floatDepth = floatDepth;
    this.msaa = msaa;
    this.bloomLevels = bloomLevels;
    // (how bright the place is: METER_FRAG. `meterOn` is set by whoever wants the readings: it costs nothing when nobody does.)
    this.light = null;
    this.lightAge = 1e9;
    this.meterOn = false;
    this._meterN = 0;
    this._meterWait = 0;
    this._meterTicket = 0;
    this._metering = false;
    this.motionBlur = motionBlur;
    this.bloomEnabled = true;
    this.raysEnabled = true;
    this.width = 0;
    this.height = 0;

    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this._tri = new Mesh(geo, null);
    this._tri.frustumCulled = false;
    this._scene = new Scene();
    this._scene.add(this._tri);
    this._cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.blurMat = makeMaterial(BLUR_FRAG, {
      tColor: { value: null },
      tDepth: { value: null },
      uReproject: { value: new Matrix4() },
      uStrength: { value: 1 },
      uCockpit: { value: COCKPIT_DEPTH },
      uSamples: { value: 10 },
      uRev: { value: reversed ? 1 : 0 },
      uCam: { value: new Vector3(0.5, 9000, 0) },
      tHist: { value: null },
      uViewToPrev: { value: new Matrix4() },
      uProjXY: { value: new Vector2(1, 1) },
      uHist: { value: 0 },
      uHistK: { value: 0.5 },
      uHistD: { value: new Vector2(150, 300) },
      uCar: { value: new Vector4() },
    });
    // (the player's car when the camera is outside it, in world space with a radius; w = 0: none. Kept sharp, as the cockpit is)
    this.carMask = new Vector4();
    this._carV = new Vector3();
    // the far resolve (BLUR_FRAG): on, the weight of last frame far off, how far outside the neighbourhood it may lie
    this.farAA = { on: true, w: 0.8, k: 0.5, d0: 150, d1: 300 };
    this._histRT = [null, null];
    this._histI = 0;
    this._histOk = false;
    this._prevVPh = new Matrix4();
    this.downMat = makeMaterial(DOWN_FRAG, { tSrc: { value: null }, uTexel: { value: new Vector2() }, uFirst: { value: 0 }, uThreshold: { value: 1.35 } });
    this.upMat = makeMaterial(UP_FRAG, { tSrc: { value: null }, uTexel: { value: new Vector2() }, uWeight: { value: 1 } }, AdditiveBlending);
    this.compositeMat = makeMaterial(COMPOSITE_FRAG, {
      tColor: { value: null },
      tBloom: { value: null },
      tBloomWide: { value: null },
      uResolution: { value: new Vector2(1, 1) },
      uSunScreen: { value: new Vector3() },
      uExposure: { value: 1 },
      uBloom: { value: 0.5 },
      uBoost: { value: 0 },
      uSpeed: { value: 0 },
      uTime: { value: 0 },
      uFade: { value: 1 },
      uFlash: { value: 0 },
      uImpact: { value: 0 },
      uRoar: { value: 0 },
      uRoarAt: { value: new Vector2(0.5, 0.5) },
      uVignette: { value: 0.28 },
      tDepth: { value: null },
      uAO: { value: 0 },
      uAir: { value: new Vector4(0, 14, 0, 0) },
      uAirCol: { value: new Vector3(1, 1, 1) },
      uLampP: { value: new Vector3(0, -1, -8) },
      uLampD: { value: new Vector3(0, 0, -1) },
      uCam: { value: new Vector3(0.5, 9000, 0) },
      uRev: { value: reversed ? 1 : 0 },
      uProjY: { value: 1.5 },
    });
    // (the light meter's pass and its 1x1 target, made here with the rest: made at its first reading, its shader was compiled on
    //  the eighth frame of a race, a stall in the race itself (measured on the owner's card, 19 December))
    this.meterRT = this.device.target(1, 1);
    this.meterMat = makeMaterial(METER_FRAG, { tColor: { value: null } });
    // THE PASSES OF THE CHAIN, ONE MESH EACH, for `compilePrograms` (never drawn: only handed to the compiler)
    this._compileMesh = new Map();
    for (const m of [this.blurMat, this.downMat, this.upMat, this.compositeMat, this.meterMat]) this._compileMesh.set(m, new Mesh(geo, m));
    this._compileSet = new Group();

    this.sceneRT = null;
    this.blurRT = null;
    this.mips = [];
    this._prevVP = new Matrix4();
    this._vp = new Matrix4();
    this._inv = new Matrix4();
    this._hasPrev = false;
    this._v4 = new Vector4();
  }

  /**
   * The shader programs of the passes this tier's chain draws, made now (with the world's, behind a loading screen: Warm.js
   * `_precompile`), so that no pass is compiled the first time it is drawn → a promise. The composite and the light meter always;
   * the blur when there is motion blur or the far resolve; the bloom pyramid when the tier has bloom (`bloom`: Graphics' `q.bloom`).
   * A change of tier runs `_precompile` again (Game.js, `pendingQuality`; Loading.js `_stepDown`), which makes the new tier's.
   * (Their programs do not depend on the target: raw shaders.) `distances` is left out: it is the review tools' alone.
   */
  compilePrograms({ bloom = true } = {}) {
    const g = this._compileSet,
      want = [this.compositeMat, this.meterMat];
    if (this.motionBlur || this.farAA.on) want.push(this.blurMat);
    if (bloom && this.bloomEnabled) want.push(this.downMat, this.upMat);
    g.clear();
    for (const m of want) g.add(this._compileMesh.get(m));
    return this.device.compileAsync(g, this._cam, this._scene, null);
  }

  setSize(w, h) {
    w = Math.max(8, w | 0);
    h = Math.max(8, h | 0);
    if (w === this.width && h === this.height) return;
    this.width = w;
    this.height = h;
    this.dispose();
    // (its depth a texture the chain reads: reversed, a 32-bit float buffer, the point of reversing it. Targets are made by the
    //  device from a description: render/device/Device.js)
    this.sceneRT = this.device.target(w, h, { color: 'half', samples: this.msaa, depth: this.floatDepth ? 'float-texture' : 'texture' });
    // blur and bloom targets are created on first use, so tiers that skip them pay nothing
    this._hasPrev = false;
  }

  /** Change the pass budget (quality tier switch). Targets are rebuilt on the next setSize. */
  configure({ msaa, motionBlur }) {
    if (msaa !== this.msaa) {
      this.msaa = msaa;
      const w = this.width,
        h = this.height;
      this.width = 0;
      if (w) this.setSize(w, h);
    }
    this.motionBlur = motionBlur;
    if (!motionBlur && this.blurRT) {
      this.blurRT.dispose();
      this.blurRT = null;
    }
  }

  _target(w, h) {
    return this.device.target(w, h, { color: 'half' });
  }
  _ensureMips() {
    if (this.mips.length) return;
    let mw = this.width,
      mh = this.height;
    for (let i = 0; i < this.bloomLevels; i++) {
      mw = Math.max(2, mw >> 1);
      mh = Math.max(2, mh >> 1);
      this.mips.push(this._target(mw, mh));
    }
  }

  dispose() {
    if (this.sceneRT) {
      this.sceneRT.depthTexture.dispose();
      this.sceneRT.dispose();
    }
    if (this.blurRT) this.blurRT.dispose();
    for (const t of this._histRT || []) if (t) t.dispose();
    if (this._histRT) this._histRT = [null, null];
    this._histOk = false;
    for (const m of this.mips) m.dispose();
    this.mips.length = 0;
    this.sceneRT = null;
    this.blurRT = null;
  }

  // (one full-screen pass of the device (render/device/Device.js `draw`), by name; drawn over what the target holds unless
  //  `clear`; the target stays bound after, as the chain expects)
  _pass(material, target, name, clear = false) {
    this._tri.material = material;
    const p = this._p || (this._p = { name: '', scene: this._scene, camera: this._cam, target: null, clear: false, keep: true });
    p.name = name;
    p.target = target;
    p.clear = clear;
    this.device.draw(p);
  }

  /**
   * Run the chain. The caller has already rendered world + cockpit into `sceneRT`.
   * @param {import('three').PerspectiveCamera} camera world camera (for reprojection)
   * @param {number} dt real frame time
   * @param {number} blurAmount 0..1 user/gameplay scale for motion blur
   */
  render(camera, dt, blurAmount, outW, outH) {
    const r = this.renderer;
    let color = this.sceneRT.texture;

    // camera motion blur, and the far resolve in the same pass (BLUR_FRAG)
    this._vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const blurOn = this.motionBlur && this._hasPrev && blurAmount > 0.001,
      aa = this.farAA.on && this.farAA.w > 0;
    if (blurOn || aa) {
      const u = this.blurMat.uniforms;
      if (blurOn) {
        this._inv.copy(this._vp).invert();
        u.uReproject.value.multiplyMatrices(this._prevVP, this._inv);
      }
      u.tColor.value = color;
      u.tDepth.value = this.sceneRT.depthTexture;
      u.uCam.value.copy(this.compositeMat.uniforms.uCam.value);
      const pe0 = camera.projectionMatrix.elements;
      u.uProjXY.value.set(pe0[0], pe0[5]);
      if (this.carMask.w > 0) {
        this._carV.set(this.carMask.x, this.carMask.y, this.carMask.z).applyMatrix4(camera.matrixWorldInverse);
        u.uCar.value.set(this._carV.x, this._carV.y, this._carV.z, this.carMask.w);
      } else u.uCar.value.w = 0;
      // constant shutter time regardless of frame rate
      u.uStrength.value = blurOn ? Math.min(2.5, 1 / 75 / Math.max(dt, 1 / 400)) * blurAmount : 0;
      let target;
      if (aa) {
        for (let i = 0; i < 2; i++) if (!this._histRT[i]) this._histRT[i] = this._target(this.width, this.height);
        target = this._histRT[this._histI];
        u.tHist.value = this._histRT[1 - this._histI].texture;
        u.uHist.value = this._histOk ? this.farAA.w : 0;
        u.uHistK.value = this.farAA.k;
        u.uHistD.value.set(this.farAA.d0, this.farAA.d1);
        u.uViewToPrev.value.multiplyMatrices(this._prevVPh, camera.matrixWorld);
        const pe = camera.projectionMatrix.elements;
        u.uProjXY.value.set(pe[0], pe[5]);
        this._histI = 1 - this._histI;
        this._histOk = true;
        this._prevVPh.copy(this._vp);
      } else {
        if (!this.blurRT) this.blurRT = this._target(this.width, this.height);
        target = this.blurRT;
        u.uHist.value = 0;
        this._histOk = false;
      }
      this._pass(this.blurMat, target, 'post-blur');
      color = target.texture;
    } else this._histOk = false;
    this._prevVP.copy(this._vp);
    this._hasPrev = true;

    // how bright the place is (METER_FRAG): every eighth frame, and never a second reading while one is on its way back. A
    // reading that never comes back (a lost context, a driver that will not answer) is given up after 240 frames and asked again.
    this.lightAge++;
    if (this._metering && ++this._meterWait > 240) this._metering = false;
    if (this.meterOn && !this._metering && (++this._meterN & 7) === 0) {
      const buf = new Uint8Array(4),
        ticket = ++this._meterTicket;
      this.meterMat.uniforms.tColor.value = color;
      this._pass(this.meterMat, this.meterRT, 'meter');
      this._metering = true;
      this._meterWait = 0;
      this.device
        .read(this.meterRT, 0, 0, 1, 1, buf)
        .then(() => {
          if (ticket !== this._meterTicket) return; // (given up on, and asked again since)
          const un = (v) => Math.pow(2, (v / 255) * 16 - 12);
          this.light = [un(buf[0]), un(buf[1]), un(buf[2])];
          this.lightAge = 0;
          this._metering = false;
        })
        .catch(() => {
          if (ticket === this._meterTicket) this._metering = false;
        });
    }

    // bloom pyramid — skipped outright (no passes, no targets) when bloom is off
    const cu = this.compositeMat.uniforms;
    cu.tDepth.value = this.sceneRT.depthTexture;
    const bloomOn = this.bloomEnabled && cu.uBloom.value > 0.0001;
    if (bloomOn) this._ensureMips();
    else if (this.mips.length) {
      for (const m of this.mips) m.dispose();
      this.mips.length = 0;
    }
    const mips = this.mips;
    if (bloomOn) {
      let src = color,
        sw = this.width,
        sh = this.height;
      for (let i = 0; i < mips.length; i++) {
        const u = this.downMat.uniforms;
        u.tSrc.value = src;
        u.uTexel.value.set(1 / sw, 1 / sh);
        u.uFirst.value = i === 0 ? 1 : 0;
        this._pass(this.downMat, mips[i], 'post-bloom-down');
        src = mips[i].texture;
        sw = mips[i].width;
        sh = mips[i].height;
      }
      for (let i = mips.length - 1; i > 0; i--) {
        const u = this.upMat.uniforms;
        u.tSrc.value = mips[i].texture;
        u.uTexel.value.set(1 / mips[i].width, 1 / mips[i].height);
        u.uWeight.value = 1.0;
        this._pass(this.upMat, mips[i - 1], 'post-bloom-up');
      }
    }

    cu.tColor.value = color;
    cu.tBloom.value = bloomOn ? mips[0].texture : color;
    cu.tBloomWide.value = bloomOn ? mips[Math.min(2, mips.length - 1)].texture : color;
    cu.uResolution.value.set(outW, outH);
    if (!bloomOn) cu.uBloom.value = 0;
    if (!bloomOn || !this.raysEnabled) cu.uSunScreen.value.z = 0; // sun rays and lens ghosts read the bloom pyramid
    this._pass(this.compositeMat, null, 'post-composite');
  }

  /** A new shot: the next frame is drawn without the last one (no motion blur across the cut, no far resolve from another place). */
  cut() {
    this._hasPrev = false;
    this._histOk = false;
  }

  /** The depth buffer's direction (`device.depth.setMode`, render/device/Device.js: review tools only). */
  setReversed(v) {
    this.reversed = v;
    this.blurMat.uniforms.uRev.value = this.compositeMat.uniforms.uRev.value = v ? 1 : 0;
    this._histOk = false;
  }

  /**
   * For the review tools: metres from the eye of every pixel of the last frame, one byte each (log2(m + 1) * 15), bottom row
   * first, at the size the world is drawn, as a promise (the card's pixels arrive later: render/device/Device.js `read`).
   * Not used by the game.
   */
  async distances(raw = false) {
    const r = this.renderer,
      w = this.width,
      h = this.height;
    if (!this._distMat) {
      this._distMat = makeMaterial(DIST_FRAG, { tDepth: { value: null }, uCam: { value: new Vector3() }, uRev: { value: 0 }, uRaw: { value: 0 } });
      this._distRT = this.device.target(w, h, { filter: 'nearest' });
    }
    if (this._distRT.width !== w || this._distRT.height !== h) this._distRT.setSize(w, h);
    const u = this._distMat.uniforms;
    u.tDepth.value = this.sceneRT.depthTexture;
    u.uCam.value.copy(this.compositeMat.uniforms.uCam.value);
    u.uRev.value = this.reversed ? 1 : 0;
    u.uRaw.value = raw ? 1 : 0;
    // (cleared first, and the target bound before put back after: the review tools call this between frames)
    const dp = this._dp || (this._dp = { name: 'distances', scene: this._scene, camera: this._cam, target: this._distRT, clear: true });
    this._tri.material = this._distMat;
    dp.target = this._distRT;
    this.device.draw(dp);
    const px = new Uint8Array(w * h * 4),
      out = new Uint8Array(w * h),
      read = this.device.read(this._distRT, 0, 0, w, h, px); // (the copy is taken now; it arrives later)
    await read;
    if (raw) return { w, h, px };
    for (let i = 0; i < out.length; i++) out[i] = px[i * 4];
    return { w, h, data: out };
  }

  /** Project the sun into screen space for god rays; z carries an on-screen fade. */
  setSun(camera, sunDir) {
    const v = this._v4.set(sunDir.x, sunDir.y, sunDir.z, 0).applyMatrix4(camera.matrixWorldInverse);
    const out = this.compositeMat.uniforms.uSunScreen.value;
    if (v.z >= -0.02) {
      out.z = 0;
      return;
    }
    v.w = 1; // direction -> point at infinity
    const p = camera.projectionMatrix.elements;
    const cx = (p[0] * v.x + p[8] * v.z) / -v.z,
      cy = (p[5] * v.y + p[9] * v.z) / -v.z;
    out.x = cx * 0.5 + 0.5;
    out.y = cy * 0.5 + 0.5;
    const m = Math.max(Math.abs(cx), Math.abs(cy));
    out.z = m < 1.0 ? 1 : Math.max(0, 1 - (m - 1.0) / 0.8);
  }
}
