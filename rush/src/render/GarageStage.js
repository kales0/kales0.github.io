// THE GARAGE: a hangar bay on the station where the four worlds meet for the race, drawn on its own renderer (the race is not
// drawn while it is up). The car turns on a lit pedestal over a dark polished floor; behind it, through the bay's great
// viewport, hangs the home world of the car you have chosen, and the bay's light takes that world's colours. Choose another
// car and the station swings round to the other world.
//
// The owner, 15 December: "can you work on reimagining the garage screen? I feel like it could be much cooler, maybe even be
// in a futurey garage space (no map rendering in the background), our car spinning on a pedestal .. and I hate how we show the
// 'selected' car atm, cause it has a weird gradient background that cuts off .. and the color selection could look better,
// just completely reimaging it.. for now our only options are cars and colors but maybe someday we do some more
// customization options.. but streamline it for now we only have those .. also keep the theme, the 4 cars represent the 4
// planets who came together for this race".
//
// Tiers (the game's quality setting): high draws the floor's reflection, the pedestal's shadow and a bloom pass; medium the
// reflection at a lower size and no bloom; low none of the three, at a lower resolution.
import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  ShapeGeometry,
  TubeGeometry,
  QuadraticBezierCurve3,
  LineCurve3,
  CurvePath,
  Path,
  Shape,
  ExtrudeGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DataTexture,
  Group,
  InstancedMesh,
  MathUtils,
  Matrix3,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Quaternion,
  RingGeometry,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { buildGarageProps } from './garage/props.js';
import { createDevice } from './device/Device.js';
import { DET } from '../core/Determinism.js';
import { HOMEWORLDS, carLights, carStudio, renderGlow, addGlow, CAR_EXPOSURE, CAR_ENV } from './CarLight.js';

// (the four worlds and the light a car is shown in: render/CarLight.js, one rig for every picture of a car)
export { HOMEWORLDS };

const ROOM_R = 17, // the bay's wall
  ROOM_H = 9.6,
  PED_R = 3.9, // the pedestal's drum
  TOP_R = 3.62, // the turning top
  TOP_Y = 0.34,
  WIN_A = 0.36, // half the viewport's width, as an angle round the wall (radians)
  SILL = 1.35,
  HEAD = 8.1;

const glsl = String.raw;
const NOISE = glsl`
  float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float n3(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * n3(p); p = p * 2.03 + 11.7; a *= 0.5; } return s; }
`;

// A BODY IN THE VIEWPORT: one sphere, its surface worked out here by kind (uKind: 0 Halcyon's ocean, 1 Boreas's ice, 2 Kessra's
// lava, 3 banded, as the circuits' skies draw their giants and moons: render/Sky.js `planetBands`, in the same colours), lit by
// a far sun from the upper left, its night side lit only by what glows of its own (lava, towns).
const PLANET_VS = glsl`
  varying vec3 vN, vWN, vV;
  void main() {
    vN = normal;
    vWN = normalize(mat3(modelMatrix) * normal);
    vec4 w = modelMatrix * vec4(position, 1.0);
    vV = normalize(cameraPosition - w.xyz);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const PLANET_FS = glsl`
  uniform float uKind, uTime, uFade, uSpin, uSpace;
  uniform vec3 uSun, uA, uB, uC, uStorm, uRingN, uSkySun;
  uniform mat3 uToSky;
  varying vec3 vN, vWN, vV;
  ${NOISE}
  // THE CIRCUITS' OWN PLANETS, AS THEIR SKIES DRAW THEM: these three are render/Sky.js's hash12, vnoise2 and planetBands, and
  // the shading below is its "ringed planet" block, word for word (both ways: from orbit, uSpace, as Starfall's sky; and seen
  // through air, as Solstice's, Frostbite's and the Deeps'). Not a design of the garage's: the owner, 15 December, "I never
  // tasked you to redesign the planet, just include it.. the planet design was established in the starfall map already".
  float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
  float vnoise2(vec2 x) {
    vec2 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1, 0)), f.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), f.x), f.y);
  }
  vec3 planetBands(vec3 n) {
    float lat = n.y * 6.0 + vnoise2(vec2(n.x * 3.0 + 4.0, n.y * 9.0)) * 0.9;
    float b = 0.5 + 0.5 * sin(lat * 3.1) * (0.6 + 0.4 * sin(lat * 7.7 + 1.3));
    vec3 a = uA, c = uB, d = uC;
    vec3 col = mix(c, a, b);
    col = mix(col, d, smoothstep(0.75, 1.0, b));
    float spot = smoothstep(0.16, 0.05, length(vec2(n.x - 0.25, (n.y + 0.28) * 2.0)));
    return mix(col, uStorm, spot * 0.8);
  }
  void main() {
    // (one program per kind, KIND set as a define: one shader holding all four took 2.1 seconds to compile on the owner's
    //  laptop, Direct3D through ANGLE, the first time; each kind alone is a fraction of it)
    #if KIND == 3
    {
      // (turned into the sky's own frame: seen from the bay as the circuit sees it, lit by that circuit's sun)
      vec3 n = normalize(uToSky * vWN), rd = normalize(uToSky * -vV);
      float ndl = dot(n, uSkySun);
      float lit = smoothstep(-0.12, 0.35, ndl);
      float limb = pow(clamp(1.0 - dot(n, -rd), 0.0, 1.0), 2.5);
      vec3 ax = normalize(uRingN), tx = normalize(cross(ax, vec3(0.3, 0.1, 0.9))), bz = cross(ax, tx);
      vec3 nl = vec3(dot(n, tx), dot(n, ax), dot(n, bz));
      // (turning, ever so slowly, about its own axis: "it'd be nice if it felt like they were ever so slowly rotating, not
      //  perfectly still". The skies hold theirs still; the window is near enough to see it go round.)
      float ra = uTime * uSpin, cr = cos(ra), sr = sin(ra);
      nl = vec3(cr * nl.x - sr * nl.z, nl.y, sr * nl.x + cr * nl.z);
      vec3 outc;
      if (uSpace > 0.5) {
        float day = smoothstep(-0.08, 0.30, ndl);
        vec3 body = planetBands(nl) * (0.04 + 1.25 * max(ndl, 0.0)) * day;
        float flash = step(0.985, hash12(floor(nl.xz * 14.0) + floor(uTime * 7.0))) * (1.0 - day);
        body += uStorm * flash * 1.6 * smoothstep(0.3, 0.9, vnoise2(nl.xz * 5.0 + 3.0));
        body += mix(uC, vec3(0.5, 0.8, 1.0), 0.5) * pow(limb, 3.0) * (0.10 + 0.9 * day);
        outc = body;
      } else {
        vec3 surf = planetBands(nl) * (0.55 + 0.65 * max(ndl, 0.0));
        surf += vec3(1.0, 0.7, 0.5) * limb * 0.5 * lit;
        outc = surf * 1.15 * lit; // (its night side is the sky behind it: here, space)
      }
      gl_FragColor = vec4(outc * uFade, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
    #else
    // the surface turns slowly about the body's own axis
    float ca = cos(uTime * uSpin), sa = sin(uTime * uSpin);
    vec3 n = normalize(vN), p = vec3(ca * n.x - sa * n.z, n.y, sa * n.x + ca * n.z);
    vec3 col; vec3 glow = vec3(0.0); float spec = 0.0;
    // (seen close, from orbit: the pattern is drawn finer (q), so it holds its detail across the pane)
    vec3 q = p * 2.4;
    #if KIND == 0
    { // Halcyon: an ocean moon, island chains, weather
      float h = fbm(q * 2.6 + 3.0);
      float land = smoothstep(0.56, 0.6, h);
      vec3 sea = mix(vec3(0.02, 0.16, 0.3), vec3(0.04, 0.42, 0.55), smoothstep(0.3, 0.56, h));
      vec3 ground = mix(vec3(0.78, 0.68, 0.45), vec3(0.24, 0.42, 0.2), smoothstep(0.6, 0.7, h));
      col = mix(sea, ground, land);
      spec = (1.0 - land) * 0.6;
      float cl = smoothstep(0.5, 0.78, fbm(q * 3.4 + vec3(uTime * 0.004, 0.0, 0.0) + fbm(q * 6.0) * 0.6));
      col = mix(col, vec3(0.97), cl * 0.85);
      glow = vec3(1.0, 0.72, 0.36) * land * (1.0 - cl) * smoothstep(0.6, 0.85, n3(q * 60.0)) * 0.9;
    }
    #elif KIND == 1
    { // Boreas: ice sheets, cracked; the aurora over the poles
      float h = fbm(q * 3.2 + 7.0);
      col = mix(vec3(0.62, 0.76, 0.9), vec3(0.8, 0.86, 0.92), smoothstep(0.35, 0.7, h));
      float cr = 1.0 - smoothstep(0.0, 0.035, abs(fbm(q * 5.5 + 2.0) - 0.5));
      col = mix(col, vec3(0.28, 0.48, 0.72), cr * 0.7);
      col = mix(col, vec3(0.9), smoothstep(0.62, 0.9, abs(p.y)) * 0.5);
      spec = 0.35;
      float band = exp(-pow((abs(p.y) - 0.78) * 9.0, 2.0)) * (0.6 + 0.4 * n3(q * 8.0 + uTime * 0.3));
      glow = mix(vec3(0.2, 1.0, 0.6), vec3(0.65, 0.4, 1.0), smoothstep(0.7, 0.9, abs(p.y))) * band * 1.4;
    }
    #else
    { // Kessra: basalt and ash, rivers of fire
      float h = fbm(q * 3.0 + 1.0);
      col = mix(vec3(0.08, 0.06, 0.06), vec3(0.3, 0.22, 0.2), smoothstep(0.3, 0.7, h));
      float r = 1.0 - smoothstep(0.0, 0.05, abs(fbm(q * 4.2 + 5.0) - 0.5));
      float pools = smoothstep(0.66, 0.74, fbm(q * 2.2 + 9.0));
      float lava = max(r, pools);
      glow = mix(vec3(1.0, 0.22, 0.02), vec3(1.0, 0.75, 0.25), lava * lava) * lava * 2.2;
      col = mix(col, vec3(0.5, 0.12, 0.02), lava);
    }
    #endif
    vec3 L = normalize(uSun);
    float d = dot(normalize(vWN), L);
    float day = smoothstep(-0.08, 0.35, d);
    vec3 lit = col * (0.03 + 0.8 * day * vec3(1.0, 0.97, 0.92));
    vec3 H = normalize(L + vV);
    lit += spec * pow(max(dot(normalize(vWN), H), 0.0), 40.0) * day * 0.8;
    lit += glow * (1.0 - day * 0.8);
    gl_FragColor = vec4(lit * uFade, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #endif
  }`;
// A giant's rings, as the circuits' skies draw them (Sky.js): banded, with a gap, from 1.28 to 2.45 of its radius.
const RINGS_FS = glsl`
  uniform float uFade; varying vec2 vUv2; varying vec3 vP;
  ${NOISE}
  void main() {
    float r = length(vP.xy);
    float band = n3(vec3(r * 34.0, 0.5, 0.0)) * 0.6 + n3(vec3(r * 120.0, 3.5, 0.0)) * 0.4;
    float a = smoothstep(1.28, 1.36, r) * smoothstep(2.45, 2.30, r);
    a *= 0.25 + 0.75 * smoothstep(0.25, 0.6, band);
    a *= 1.0 - 0.85 * smoothstep(0.02, 0.0, abs(r - 1.92) - 0.03);
    vec3 c = mix(vec3(1.0, 0.86, 0.70), vec3(0.95, 0.62, 0.52), band) * 0.9;
    gl_FragColor = vec4(c * a * uFade, a * uFade * 0.85);
  }`;
/**
 * (The bay is in orbit close over each world: the world fills the lower part of the pane, each a little nearer or further
 *  than the others: "should the planets not get just slightly dif sizes since we'd orbit from similar but different distances". The owner, 15 December: "if I said
 *  I wanted to be closer to each planet, in orbit, wanna try?")
 * WHAT HANGS IN THE VIEWPORT FOR EACH WORLD, from that world's own sky in the circuits (render/Sky.js presets) and in their
 * sizes to one another. The owner, 15 December: "the planets would be dif sizes also some have moons refer to what we did for
 * skys in levelz". Each body: kind (see PLANET_FS), radius, place in the group (x right, y up, z towards the bay), colours
 * (a, b, c, storm as the sky presets give them), air colour, rings ('giant').
 */
const SYSTEMS = [
  // Halcyon, the ocean moon, in front of the ringed giant it circles (the giant of Solstice Circuit's sky, in its colours)
  [
    {
      kind: 3,
      r: 150,
      at: [-300, 120, -2900], // (far behind its moon: nearer, it "feels a bit too close right now compaired to it's size in the sky")
      a: [1.0, 0.8, 0.62],
      b: [0.93, 0.55, 0.42],
      c: [1.0, 0.93, 0.8],
      storm: [0.86, 0.36, 0.28],
      rings: 'giant',
      sky: { dir: [-0.62, 0.52, -0.42], az: 0.34, el: 0.2 }, // (Solstice Circuit: the 'golden' sky and its DEFAULT_PLANET)
      ringN: [0.28, 0.9, 0.33], // (Sky.js DEFAULT_PLANET: its bands and rings tipped to this, as over Solstice Circuit)
      spin: 0.0012, // (once round in about an hour and a half: "the ringed planet is super big and super far so hopefully really slow")
    },
    { kind: 0, r: 490, at: [50, -535, 0], spin: 0.005 }, // (the world we orbit, a little quicker: "slightly speed up the rotation of the planet we are in orbit off")
  ],
  // Boreas, and its pale moon (Frostbite's sky)
  [
    { kind: 1, r: 610, at: [10, -640, 0], spin: 0.0043 },
    {
      kind: 3,
      r: 20, // (smaller than Kessra's, as their skies have them: 0.07 against 0.13; "kinda weird the moons are in the same spots and identical sizes")
      at: [190, 95, -700],
      sky: { dir: [-0.928, 0.36, -0.098], az: 2.2, el: 0.13 }, // (Frostbite's moon's place in its sky: Sky.js 'aurora')
      // (the sun of this view chosen here, not Frostbite's: lit from behind as there, the ice world was dark on top and its moon
      //  a sliver: "the new ice planet lighting direction isn't right it feels less like ice being dark on top.. it's moon will
      //  need to be a bit more visible I think". From the upper left and ahead: the ice lit, the moon most of it lit)
      bayLight: [-0.78, 0.5, 0.38],
      a: [0.86, 0.94, 1.0],
      b: [0.56, 0.7, 0.86],
      c: [1.0, 1.0, 1.0],
      storm: [0.4, 0.52, 0.7],
    },
  ],
  // Kessra, and its rose moon (the Deeps' dusk)
  [
    { kind: 2, r: 560, at: [30, -612, 0], spin: 0.0046 },
    {
      kind: 3,
      r: 28,
      at: [-220, 60, -300],
      sky: { dir: [0.3, 0.42, -0.86], az: 3.9, el: 0.16 },
      a: [1.0, 0.78, 0.86],
      b: [0.7, 0.4, 0.6],
      c: [1.0, 0.95, 0.9],
      storm: [0.5, 0.2, 0.4],
    },
  ],
  // High Orbit: Maelor, the storm giant under the station (the owner's name for it, 15 December), filling the foot of the pane, alone, as in Starfall's sky (the ring city
  // is the circuit itself; a band of it drawn round the giant read as "a weird strip")
  [
    {
      kind: 3,
      r: 1400,
      at: [-400, -1370, 0], // ("the big blue planet is massive, like neptune or something, so it can fill the window more")
      space: true, // (Starfall's `orbit` sky: seen from orbit, no air)
      spin: 0.0028, // (vast: slow)
      sky: { dir: [0.1, -0.97, 0.16], az: 0.7, el: 0.5 },
      a: [0.2, 0.62, 0.72],
      b: [0.07, 0.2, 0.46],
      c: [0.8, 0.96, 0.92],
      storm: [0.95, 0.35, 0.85],
    },
  ],
];

// THE FLOOR: dark tiles with thin seams, the bay's light pooled under the ring in the ceiling, the pedestal's glow round its
// foot, and (high and medium) the room reflected in it, softened as if in a polished but not perfect surface.
const FLOOR_VS = glsl`
  uniform mat4 textureMatrix;
  varying vec4 vUv; varying vec3 vW;
  void main() {
    vUv = textureMatrix * vec4(position, 1.0);
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const FLOOR_FS = glsl`
  uniform vec3 color, uLight, uSecond;
  uniform sampler2D tDiffuse;
  uniform float uRefl, uTime;
  varying vec4 vUv; varying vec3 vW;
  ${NOISE}
  void main() {
    float r = length(vW.xz);
    // tiles 2.4 m square, seams 2 cm, lighter speckle in the composite
    vec2 g = abs(fract(vW.xz / 2.4) - 0.5);
    float seam = smoothstep(0.492, 0.497, max(g.x, g.y));
    float sp = n3(vec3(vW.xz * 9.0, 0.0)) * 0.5 + n3(vec3(vW.xz * 1.3, 4.0)) * 0.5;
    vec3 base = vec3(0.022, 0.022, 0.028) * (0.85 + 0.3 * sp);
    base *= 1.0 - seam * 0.6;
    // the pool of light from the ceiling ring, and the pedestal's glow on the floor round its foot
    base += vec3(0.11, 0.105, 0.1) * exp(-r * r / 70.0);
    float foot = exp(-pow((r - ${PED_R.toFixed(2)} - 0.08) * 3.2, 2.0));
    base += uLight * foot * 0.22 + uLight * exp(-max(r - ${PED_R.toFixed(2)}, 0.0) * 1.4) * 0.03;
    // the seams nearest the pedestal carry a thread of the world's colour
    base += uSecond * seam * 0.25 * exp(-max(r - 5.0, 0.0) * 0.5) * step(5.0, r);
    // markings: a dashed ring round the pedestal in the world's colour, and the lanes a car is driven in along (towards the viewer)
    float ang = atan(vW.z, vW.x);
    float ring = smoothstep(0.05, 0.0, abs(r - 5.4)) * step(0.45, fract(ang / 6.28318 * 48.0));
    float lane = smoothstep(0.06, 0.0, abs(abs(vW.x) - 3.0)) * step(5.6, vW.z) * smoothstep(16.0, 8.0, vW.z);
    float chev = smoothstep(0.06, 0.0, abs(fract((vW.z - abs(vW.x) * 0.6) / 1.6) - 0.5) - 0.42) * step(abs(vW.x), 2.2) * step(6.2, vW.z) * smoothstep(13.0, 8.0, vW.z);
    base = mix(base, uLight * 0.35, ring * 0.8);
    base = mix(base, vec3(0.16, 0.15, 0.13), max(lane, chev * 0.5) * 0.8);
    vec3 c = base;
    if (uRefl > 0.0) {
      vec4 uv = vUv;
      float bl = 0.006 * uv.w;
      vec3 rf = texture2DProj(tDiffuse, uv).rgb * 0.4;
      rf += texture2DProj(tDiffuse, uv + vec4(bl, 0.0, 0.0, 0.0)).rgb * 0.15;
      rf += texture2DProj(tDiffuse, uv - vec4(bl, 0.0, 0.0, 0.0)).rgb * 0.15;
      rf += texture2DProj(tDiffuse, uv + vec4(0.0, bl, 0.0, 0.0)).rgb * 0.15;
      rf += texture2DProj(tDiffuse, uv - vec4(0.0, bl, 0.0, 0.0)).rgb * 0.15;
      c += rf * uRefl * (1.0 - seam * 0.7) * (0.75 + 0.25 * sp);
    }
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

// THE PEDESTAL'S RINGS: a thin band of light on the turning top, a bright pulse running round it.
const RING_FS = glsl`
  uniform vec3 uLight; uniform float uTime, uGain;
  varying vec2 vUv2; varying vec3 vP;
  void main() {
    float a = atan(vP.y, vP.x);
    // (slow: it went round in five seconds, \"moving far too fast\")
    float run = pow(0.5 + 0.5 * cos(a - uTime * 0.22), 18.0) + pow(0.5 + 0.5 * cos(a + 3.14159 - uTime * 0.22), 18.0);
    float tick = step(0.5, fract(a / 6.28318 * 96.0)) * 0.25 + 0.75;
    gl_FragColor = vec4(uLight * (0.55 + 2.6 * run) * tick * uGain, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
const RING_VS = glsl`
  varying vec2 vUv2; varying vec3 vP;
  void main() { vUv2 = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

/** A canvas texture for the turning top: brushed metal with fine circles, an engraved compass ring, a seam every 15 degrees. */
function topTexture() {
  const S = 1024,
    c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d'),
    m = S / 2;
  g.fillStyle = '#7a7a80';
  g.fillRect(0, 0, S, S);
  for (let r = 4; r < m; r += 2) {
    g.strokeStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${0.03 + Math.random() * 0.05})`;
    g.beginPath();
    g.arc(m, m, r, 0, Math.PI * 2);
    g.stroke();
  }
  g.strokeStyle = 'rgba(0,0,0,.55)';
  g.lineWidth = 3;
  for (const r of [0.93, 0.7, 0.26]) {
    g.beginPath();
    g.arc(m, m, r * m, 0, Math.PI * 2);
    g.stroke();
  }
  g.lineWidth = 2;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2,
      r0 = (i % 6 ? 0.88 : 0.75) * m;
    g.beginPath();
    g.moveTo(m + Math.cos(a) * r0, m + Math.sin(a) * r0);
    g.lineTo(m + Math.cos(a) * 0.93 * m, m + Math.sin(a) * 0.93 * m);
    g.stroke();
  }
  const t = new CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}

/** The bay's wall panels: plates with seams, a vent grille, rivets, and a thin lit slot (white in the picture: tinted by the light). */
function wallTexture() {
  const W = 256,
    H = 1024,
    c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#8a8a92';
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * 0.05})`;
    g.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 3, 1 + Math.random() * 3);
  }
  g.strokeStyle = 'rgba(0,0,0,.7)';
  g.lineWidth = 4;
  for (const y of [0.18, 0.46, 0.72]) {
    g.beginPath();
    g.moveTo(0, y * H);
    g.lineTo(W, y * H);
    g.stroke();
  }
  g.strokeRect(2, 2, W - 4, H - 4);
  // a vent grille low down, a plate with rivets high up
  g.fillStyle = 'rgba(0,0,0,.55)';
  for (let k = 0; k < 9; k++) g.fillRect(40, 0.76 * H + 14 + k * 14, W - 80, 6);
  g.fillStyle = 'rgba(0,0,0,.35)';
  g.fillRect(28, 0.22 * H, W - 56, 0.2 * H);
  g.fillStyle = 'rgba(255,255,255,.25)';
  for (const [x, y] of [
    [36, 0.23],
    [W - 36, 0.23],
    [36, 0.41],
    [W - 36, 0.41],
  ])
    g.fillRect(x - 3, y * H - 3, 6, 6);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** A soft dark oval: the car's contact shadow on the top, on every tier. */
function blobTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d'),
    r = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  r.addColorStop(0, 'rgba(0,0,0,.85)');
  r.addColorStop(0.55, 'rgba(0,0,0,.45)');
  r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
}

// an orthonormal frame whose third axis is `v` (its second as near world up as can be): as the columns of `out`
function _frame(v, out) {
  const up = Math.abs(v.y) > 0.9 ? _v3.set(0, 0, -1) : _v3.set(0, 1, 0);
  const x = _v4.crossVectors(up, v).normalize(),
    y = _v5.crossVectors(v, x);
  return out.makeBasis(x, y, v);
}
const _m3 = new Matrix3();
const _v1 = new Vector3(),
  _v2 = new Vector3(),
  _v3 = new Vector3(),
  _v4 = new Vector3(),
  _v5 = new Vector3(),
  _ma = new Matrix4(),
  _mb = new Matrix4();
const _q = new Quaternion(),
  _z = new Vector3(0, 0, 1);
const _m = new Matrix4(),
  _c = new Color(),
  _c2 = new Color();

export class GarageStage {
  /** `host`: the element the canvas fills. `tier`: 'high' | 'medium' | 'low'. */
  constructor(host, tier = 'high') {
    this.host = host;
    this.tier = tier;
    this.ok = false;
    this.live = false;
    this.angle = 0.7;
    this.vel = 0;
    this.held = false;
    this.t = 0;
    this.world = -1;
    this.onFrame = null;
    this._raf = 0;
    this._swing = null;
    // (what making the bay costs, in ms, for docs/shared/performance.md and the loading screen's budget)
    this.timing = {};
    const tb = performance.now();
    try {
      this._build();
      this.timing.build = performance.now() - tb;
      this.ok = true;
    } catch (e) {
      console.warn('garage stage', e);
      this.ok = false;
    }
  }

  _build() {
    const hi = this.tier === 'high' || this.tier === 'ultra',
      lo = this.tier === 'low';
    const canvas = (this.canvas = document.createElement('canvas'));
    canvas.className = 'garage3d';
    this.host.appendChild(canvas);
    // (alpha: the bay itself is drawn opaque; the car cards' pictures, taken on this same stage, are see-through: `portrait`)
    // (its own device on its own context, the normal depth buffer: render/device/Device.js, group 6)
    const dev = (this.device = createDevice({
      canvas,
      antialias: !hi,
      powerPreference: 'high-performance',
      alpha: true,
      reverse: false,
      clearColor: [0x000000, 1],
      toneMapping: 'aces',
      exposure: CAR_EXPOSURE,
    }));
    const r = (this.renderer = dev.renderer); // (for the bloom's composer and the floor's reflector, three's addons, until stage 4)
    if (hi) dev.shadows.setup({ enabled: true, soft: true });
    const scene = (this.scene = new Scene());
    this.camera = new PerspectiveCamera(27, 1, 0.1, 12000);
    this.accents = []; // materials that take the world's light: [material, gain, 'light' | 'second']

    // ── space through the viewport ──
    {
      const n = 7000, // (most of them faint: "does the ngiht sky have some faint stars?")
        pos = new Float32Array(n * 3),
        col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const u = Math.random() * 2 - 1,
          a = Math.random() * Math.PI * 2,
          s = Math.sqrt(1 - u * u),
          R = 9000;
        pos.set([Math.cos(a) * s * R, u * R, Math.sin(a) * s * R], i * 3);
        const b = 0.12 + Math.pow(Math.random(), 3) * 0.35 + Math.pow(Math.random(), 9) * 2.4,
          w = Math.random();
        col.set([b * (0.8 + 0.2 * w), b * 0.88, b * (1.1 - 0.25 * w)], i * 3);
      }
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(pos, 3));
      g.setAttribute('color', new BufferAttribute(col, 3));
      const m = new ShaderMaterial({
        vertexShader: glsl`attribute vec3 color; varying vec3 vC; void main() { vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = 2.0 * clamp(length(color), 0.75, 2.4); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: glsl`varying vec3 vC; void main() { vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(d));
          gl_FragColor = vec4(vC * a, 1.0); }`,
        blending: AdditiveBlending,
        depthWrite: false,
      });
      this.stars = new Points(g, m);
      scene.add(this.stars);
    }
    // MAELOR'S NEBULA: behind High Orbit's view, the nebula Starfall Station's sky has (render/Sky.js `nebula`, its code and its
    // 'orbit' colours, word for word). The owner, 15 December: "could we add a faint nebula in the space background of Maelor
    // maybe ?" (Starfall's and Dreadnought Run's skies, both over Maelor, already draw theirs.)
    {
      const neb = new Mesh(
        new SphereGeometry(8500, 48, 32),
        new ShaderMaterial({
          uniforms: {
            uFade: { value: 0 },
            uNebA: { value: new Vector3(0.55, 0.1, 0.8) },
            uNebB: { value: new Vector3(0.05, 0.62, 0.7) },
            uSeed: { value: 3.7 },
          },
          vertexShader: glsl`varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
          fragmentShader: glsl`uniform float uFade, uSeed; uniform vec3 uNebA, uNebB; varying vec3 vDir;
            float hash13(vec3 p3) { p3 = fract(p3 * 0.1031); p3 += dot(p3, p3.zyx + 31.32); return fract((p3.x + p3.y) * p3.z); }
            float vnoise(vec3 x) {
              vec3 i = floor(x), f = fract(x);
              f = f * f * (3.0 - 2.0 * f);
              return mix(mix(mix(hash13(i), hash13(i + vec3(1, 0, 0)), f.x), mix(hash13(i + vec3(0, 1, 0)), hash13(i + vec3(1, 1, 0)), f.x), f.y),
                         mix(mix(hash13(i + vec3(0, 0, 1)), hash13(i + vec3(1, 0, 1)), f.x), mix(hash13(i + vec3(0, 1, 1)), hash13(i + vec3(1, 1, 1)), f.x), f.y), f.z);
            }
            float fbm3(vec3 p, int oct) {
              float a = 0.5, s = 0.0, n = 0.0;
              for (int i = 0; i < 6; i++) { if (i >= oct) break; s += a * vnoise(p); n += a; p = p * 2.02 + vec3(31.7, 11.3, 19.1); a *= 0.5; }
              return s / n;
            }
            vec3 nebula(vec3 rd) {
              vec3 p = rd * 2.1 + vec3(uSeed);
              float n1 = fbm3(p, 5), n2 = fbm3(p * 1.9 + 7.0 + n1 * 1.5, 5);
              float lat = dot(rd, normalize(vec3(0.34, 0.80, -0.50)));
              float band = exp(-lat * lat * 7.0);
              float d = smoothstep(0.40, 0.82, n2) * (0.16 + 0.84 * band);
              vec3 col = mix(uNebA, uNebB, smoothstep(0.34, 0.70, n1)) * d;
              col += vec3(0.75, 0.72, 1.0) * band * 0.020 * (0.4 + n1);
              col *= 1.0 - 0.75 * smoothstep(0.52, 0.78, fbm3(p * 3.3 - 4.0, 4)) * band;
              return col;
            }
            void main() {
              gl_FragColor = vec4(nebula(normalize(vDir)) * uFade, 1.0);
              #include <tonemapping_fragment>
              #include <colorspace_fragment>
            }`,
          side: BackSide,
          blending: AdditiveBlending,
          depthWrite: false,
          transparent: true,
        }),
      );
      neb.renderOrder = -2;
      neb.visible = false;
      this.nebula = neb;
      scene.add(neb);
    }

    // each world's sky as the circuits show it, one group per world: the chosen one in the viewport, the others out of sight
    this.sun = new Vector3(-0.8, 0.45, 0.4).normalize();
    const ballGeo = new SphereGeometry(1, 96, 64);
    this.systems = SYSTEMS.map((bodies) => {
      const rings = [],
        skyBodies = [],
        nearBodies = [];
      const grp = new Group(),
        fade = { value: 0 },
        time = { value: 0 };
      for (const B of bodies) {
        const u = {
          uKind: { value: B.kind },
          uTime: time,
          uFade: fade,
          uSpin: { value: B.spin ?? (B.kind === 3 ? 0.003 : 0.003) },
          uSpace: { value: B.space ? 1 : 0 },
          uRingN: { value: new Vector3(...(B.ringN || [0.28, 0.9, 0.33])) },
          uToSky: { value: new Matrix3() },
          uSkySun: {
            value: B.sky
              ? new Vector3(Math.sin(B.sky.az) * Math.cos(B.sky.el), Math.sin(B.sky.el), -Math.cos(B.sky.az) * Math.cos(B.sky.el)).normalize()
              : new Vector3(0, 1, 0),
          },
          uSun: { value: this.sun.clone() },
          uA: { value: new Color(...(B.a || [1, 1, 1])) },
          uB: { value: new Color(...(B.b || [1, 1, 1])) },
          uC: { value: new Color(...(B.c || [1, 1, 1])) },
          uStorm: { value: new Color(...(B.storm || [1, 1, 1])) },
        };
        const body = new Group();
        body.position.set(...B.at);
        body.scale.setScalar(B.r);
        body.add(new Mesh(ballGeo, new ShaderMaterial({ uniforms: u, defines: { KIND: B.kind }, vertexShader: PLANET_VS, fragmentShader: PLANET_FS })));
        // (no shell of air round them: it blurred their outlines. The owner, 15 December: "are you trying to force drawing a
        //  atmosphere layer on the panets? it is making thier shapes less crisp")
        if (B.rings) {
          const ring = new Mesh(
            new RingGeometry(1.28, 2.45, 256, 1),
            new ShaderMaterial({ uniforms: { uFade: fade }, vertexShader: RING_VS, fragmentShader: RINGS_FS, transparent: true, depthWrite: false, side: 2 }),
          );
          ring.userData.ringN = new Vector3(...(B.ringN || [0.28, 0.9, 0.33])).normalize(); // (its plane faces ringN in the world)
          body.add(ring);
          rings.push(ring);
        }
        if (B.sky)
          skyBodies.push({ body, u, from: new Vector3(...B.sky.dir).normalize().negate(), bayLight: B.bayLight && new Vector3(...B.bayLight).normalize() });
        else nearBodies.push(u);
        grp.add(body);
      }
      grp.visible = false;
      scene.add(grp);
      return { grp, fade, time, rings, skyBodies, nearBodies };
    });

    // ── the bay ──
    const metal = new MeshStandardMaterial({ color: 0x23232a, metalness: 0.85, roughness: 0.42 });
    const wallTex = wallTexture();
    // (the walls carry a little light of their own, so the plates and grilles read in the dark beyond the pedestal's pool)
    const panel = new MeshStandardMaterial({ color: 0x3a3a46, map: wallTex, metalness: 0.5, roughness: 0.55, emissive: 0x2a2a36, emissiveMap: wallTex });
    const dark = new MeshStandardMaterial({ color: 0x0b0b0f, metalness: 0.5, roughness: 0.7 });
    const strip = (gain, which = 'light') => {
      const m = new MeshBasicMaterial({ color: 0xffffff, toneMapped: true });
      this.accents.push([m, gain, which]);
      return m;
    };
    const white = new MeshBasicMaterial({ color: new Color(1, 0.95, 0.88).multiplyScalar(hi ? 3.2 : 2.2) });
    const room = new Group();
    scene.add(room);
    // the wall: 28 bays round a circle, each a recessed panel between two ribs; the viewport takes the bays behind the car
    const N = 28,
      step = (Math.PI * 2) / N,
      span = 2 * ROOM_R * Math.sin(step / 2);
    const panels = [],
      ribs = [],
      lights = [],
      bands = [],
      sills = [];
    for (let i = 0; i < N; i++) {
      const a = i * step + step / 2; // (angle 0 is straight behind the car, -z)
      const ad = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
      const inWin = ad < WIN_A;
      const place = (arr, rr, y, sx, sy, sz, ang = a) => {
        _m.makeRotationY(-ang);
        _m.scale(new Vector3(sx, sy, sz));
        _m.setPosition(Math.sin(ang) * rr, y, -Math.cos(ang) * rr);
        arr.push(_m.clone());
      };
      if (!inWin) place(bands, ROOM_R - 0.12, 0.55, span * 0.92, 0.05, 0.05);
      if (inWin) {
        place(sills, ROOM_R, SILL / 2, span, SILL, 0.5);
        place(sills, ROOM_R, (HEAD + ROOM_H) / 2, span, ROOM_H - HEAD, 0.5);
      } else place(panels, ROOM_R + 0.25, ROOM_H / 2, span, ROOM_H, 0.3);
      // a rib at the bay's edge, with a lit strip down its face (none inside the window, where the frame's mullions stand)
      const ea = i * step;
      const edgeIn = Math.abs(Math.atan2(Math.sin(ea), Math.cos(ea))) < WIN_A - 0.01;
      if (!edgeIn) {
        place(ribs, ROOM_R - 0.25, ROOM_H / 2, 0.5, ROOM_H, 0.9, ea);
        place(lights, ROOM_R - 0.72, 3.2, 0.06, 4.6, 0.04, ea);
      }
    }
    const inst = (geo, mat, list, shadow = false) => {
      const m = new InstancedMesh(geo, mat, list.length);
      list.forEach((x, i) => m.setMatrixAt(i, x));
      m.receiveShadow = shadow;
      room.add(m);
      return m;
    };
    const box = new BoxGeometry(1, 1, 1);
    inst(box, panel, panels);
    inst(box, metal, ribs);
    inst(box, metal, sills);
    inst(box, strip(1.6), lights);
    inst(box, strip(1.0, 'second'), bands);
    // THE VIEWPORT: a flat, deep port set across the curve of the wall, its opening rounded at the corners, a thick frame
    // with a lit seal round it and a ring of bolts, two panes of glass with faint reflections in them. (It was the bare
    // curved gap between the wall's ribs, and the owner, 15 December: "the window does not read as a window, it feels like I
    // am looking at a tv or projected screen, make it come accross as more windowy somehow.. maybe rounded corners, some
    // details to read as a space window")
    {
      const FZ = -(ROOM_R * Math.cos(WIN_A)) + 0.55, // the frame's face, across the chord of the wall
        DEEP = 1.7, // how far it runs back through the wall
        HW = ROOM_R * Math.sin(WIN_A) - 0.55, // half the opening's width
        Y0 = SILL + 0.12,
        Y1 = HEAD - 0.12,
        CR = 1.15; // the corners' radius
      const rounded = (sh, x0, y0, x1, y1, r) => {
        sh.moveTo(x0 + r, y0);
        sh.lineTo(x1 - r, y0);
        sh.quadraticCurveTo(x1, y0, x1, y0 + r);
        sh.lineTo(x1, y1 - r);
        sh.quadraticCurveTo(x1, y1, x1 - r, y1);
        sh.lineTo(x0 + r, y1);
        sh.quadraticCurveTo(x0, y1, x0, y1 - r);
        sh.lineTo(x0, y0 + r);
        sh.quadraticCurveTo(x0, y0, x0 + r, y0);
        return sh;
      };
      const outer = new Shape();
      outer.moveTo(-HW - 1.4, SILL - 0.75);
      outer.lineTo(HW + 1.4, SILL - 0.75);
      outer.lineTo(HW + 1.4, HEAD + 0.9);
      outer.lineTo(-HW - 1.4, HEAD + 0.9);
      outer.lineTo(-HW - 1.4, SILL - 0.75);
      outer.holes.push(rounded(new Path(), -HW, Y0, HW, Y1, CR));
      const frameGeo = new ExtrudeGeometry(outer, {
        depth: DEEP,
        bevelEnabled: true,
        bevelThickness: 0.1,
        bevelSize: 0.1,
        bevelSegments: 3,
        curveSegments: 18,
      });
      const frame = new Mesh(frameGeo, new MeshStandardMaterial({ color: 0x2e2e36, metalness: 0.75, roughness: 0.38 }));
      frame.position.z = FZ - DEEP;
      frame.receiveShadow = hi;
      room.add(frame);
      // a second, inner lip a step back: the port reads as built in layers
      const lip = new Shape();
      rounded(lip, -HW - 0.32, Y0 - 0.32, HW + 0.32, Y1 + 0.32, CR + 0.32);
      lip.holes.push(rounded(new Path(), -HW + 0.06, Y0 + 0.06, HW - 0.06, Y1 - 0.06, CR - 0.06));
      const lipM = new Mesh(
        new ExtrudeGeometry(lip, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 18 }),
        metal,
      );
      lipM.position.z = FZ + 0.02;
      room.add(lipM);
      // the seal: a thin lit line round the opening, in the world's colour
      const sealPath = new CurvePath();
      {
        const P = (x, y) => new Vector3(x, y, 0);
        const x0 = -HW - 0.18,
          x1 = HW + 0.18,
          y0 = Y0 - 0.18,
          y1 = Y1 + 0.18,
          r = CR + 0.18;
        sealPath.add(new LineCurve3(P(x0 + r, y0), P(x1 - r, y0)));
        sealPath.add(new QuadraticBezierCurve3(P(x1 - r, y0), P(x1, y0), P(x1, y0 + r)));
        sealPath.add(new LineCurve3(P(x1, y0 + r), P(x1, y1 - r)));
        sealPath.add(new QuadraticBezierCurve3(P(x1, y1 - r), P(x1, y1), P(x1 - r, y1)));
        sealPath.add(new LineCurve3(P(x1 - r, y1), P(x0 + r, y1)));
        sealPath.add(new QuadraticBezierCurve3(P(x0 + r, y1), P(x0, y1), P(x0, y1 - r)));
        sealPath.add(new LineCurve3(P(x0, y1 - r), P(x0, y0 + r)));
        sealPath.add(new QuadraticBezierCurve3(P(x0, y0 + r), P(x0, y0), P(x0 + r, y0)));
      }
      const seal = new Mesh(new TubeGeometry(sealPath, 240, 0.024, 6, true), strip(0.75));
      seal.position.z = FZ + 0.17;
      room.add(seal);
      // bolts round the frame, a hand's width outside the lip
      {
        const pts = sealPath.getSpacedPoints(64),
          cx = 0,
          cy = (Y0 + Y1) / 2;
        const bolt = new InstancedMesh(new CylinderGeometry(0.055, 0.065, 0.06, 6), metal, pts.length - 1);
        for (let i = 0; i < pts.length - 1; i++) {
          const p = pts[i],
            dx = p.x - cx,
            dy = p.y - cy,
            d = Math.max(0.001, Math.hypot(dx, dy));
          _m.makeRotationX(Math.PI / 2);
          _m.setPosition(p.x + (dx / d) * 0.42, p.y + (dy / d) * 0.42, FZ + 0.12);
          bolt.setMatrixAt(i, _m);
        }
        room.add(bolt);
      }
      // two panes, a hand apart, near the back of the port: faint reflections of the bay in them, a little dust and a
      // fingerprint smear, and the faintest tint at the edge where the glass is thickest
      const paneGeo = new ShapeGeometry(rounded(new Shape(), -HW, Y0, HW, Y1, CR), 18);
      const paneMat = (k) =>
        new ShaderMaterial({
          uniforms: { uK: { value: k }, uHW: { value: HW }, uY0: { value: Y0 }, uY1: { value: Y1 } },
          vertexShader: glsl`varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
          fragmentShader: glsl`uniform float uK, uHW, uY0, uY1; varying vec3 vP;
            ${NOISE}
            void main() {
              vec2 u = vec2(vP.x / uHW, (vP.y - uY0) / (uY1 - uY0) * 2.0 - 1.0);
              // a broad soft sheen across the glass, and two thin bright bands of it, as a pane catches a room's light
              float sheen = 0.010 + 0.022 * smoothstep(0.6, -0.4, u.x + u.y * 0.6);
              // (no bright streaks across it: "these exaggerated lines can go")
              float band = 0.0;
              // the halo ring of the ceiling, faint, high in the glass
              float halo = smoothstep(0.03, 0.0, abs(length(vec2(u.x * 0.9 + 0.05, (u.y - 0.95) * 2.2)) - 0.55)) * 0.05;
              float dust = smoothstep(0.85, 0.98, n3(vec3(vP.xy * 7.0, uK * 3.0))) * 0.006 + smoothstep(0.6, 0.9, n3(vec3(vP.xy * 0.9 + 5.0, uK))) * 0.004;
              float edge = smoothstep(0.86, 1.0, max(abs(u.x), abs(u.y))) * 0.028; // (fainter: "reduce the white blur at the edges intensity slightly")
              vec3 c = vec3(0.62, 0.74, 0.9) * (sheen + band + dust) * uK + vec3(1.0, 0.95, 0.85) * halo * uK + vec3(0.3, 0.5, 0.55) * edge;
              gl_FragColor = vec4(c, 1.0);
            }`,
          blending: AdditiveBlending,
          transparent: true,
          depthWrite: false,
        });
      const paneA = new Mesh(paneGeo, paneMat(1.0));
      paneA.position.z = FZ - DEEP + 0.55;
      const paneB = new Mesh(paneGeo, paneMat(0.55));
      paneB.position.z = FZ - DEEP + 0.35;
      room.add(paneA, paneB);
      // a thin glow strip along the port's inner sill, lighting the depth of the embrasure
      const sillGlow = new Mesh(new BoxGeometry(HW * 2 - CR * 2, 0.025, 0.025), strip(0.6, 'second'));
      sillGlow.position.set(0, Y0 + 0.03, FZ - 0.3);
      room.add(sillGlow);
    }
    // the ceiling: a dark dome with eight beams, and the great ring of light over the pedestal
    {
      const ceil = new Mesh(new CylinderGeometry(ROOM_R + 0.5, ROOM_R + 0.5, 0.4, 56), dark);
      ceil.position.y = ROOM_H + 0.2;
      room.add(ceil);
      for (let k = 0; k < 8; k++) {
        const b = new Mesh(box, metal);
        b.scale.set(0.4, 0.5, ROOM_R * 2);
        b.position.y = ROOM_H - 0.2;
        b.rotation.y = (k / 8) * Math.PI;
        room.add(b);
      }
      const halo = new Mesh(new TorusGeometry(4.6, 0.09, 12, 160), white);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = ROOM_H - 1.1;
      room.add(halo);
      const halo2 = new Mesh(new TorusGeometry(5.1, 0.035, 8, 160), strip(2.2));
      halo2.rotation.x = Math.PI / 2;
      halo2.position.y = ROOM_H - 1.1;
      room.add(halo2);
      const hub = new Mesh(new CylinderGeometry(5.4, 5.4, 0.3, 80, 1, true), metal);
      hub.position.y = ROOM_H - 1.0;
      room.add(hub);
    }

    // ── the bay's fittings: machines, tools, hoses (render/garage/props.js) ──
    const tp = performance.now();
    this.props = buildGarageProps({
      scene,
      tier: this.tier,
      mats: { metal, panel, dark },
      strip,
      dims: { ROOM_R, ROOM_H, PED_R, TOP_Y, WIN_A, SILL, HEAD },
    });
    this.timing.props = performance.now() - tp;

    // ── the floor ──
    const fu = {
      color: { value: new Color(0x101010) },
      tDiffuse: { value: null },
      textureMatrix: { value: new Matrix4() },
      uLight: { value: new Color() },
      uSecond: { value: new Color() },
      uRefl: { value: lo ? 0 : 0.55 },
      uTime: { value: 0 },
    };
    const floorShader = { name: 'GarageFloor', uniforms: fu, vertexShader: FLOOR_VS, fragmentShader: FLOOR_FS };
    const floorGeo = new PlaneGeometry(ROOM_R * 2 + 4, ROOM_R * 2 + 4);
    let floor;
    if (!lo) {
      const s = hi ? 1 : 0.5;
      floor = new Reflector(floorGeo, { shader: floorShader, textureWidth: 1024 * s, textureHeight: 1024 * s, multisample: hi ? 4 : 0, clipBias: 0.003 });
      this._reflSize = s;
    } else {
      const black = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
      black.needsUpdate = true;
      fu.tDiffuse.value = black;
      floor = new Mesh(floorGeo, new ShaderMaterial(floorShader));
    }
    floor.rotation.x = -Math.PI / 2;
    this.floorU = floor.material.uniforms;
    scene.add(floor);
    this.floor = floor;

    // ── the pedestal ──
    const ped = new Group();
    scene.add(ped);
    {
      const drum = new Mesh(new CylinderGeometry(PED_R, PED_R + 0.18, 0.24, 128), metal);
      drum.position.y = 0.12;
      drum.receiveShadow = hi;
      ped.add(drum);
      const lip = new Mesh(new TorusGeometry(PED_R + 0.02, 0.022, 8, 200), strip(1.25));
      lip.rotation.x = Math.PI / 2;
      lip.position.y = 0.245;
      ped.add(lip);
    }
    const turn = (this.turn = new Group());
    ped.add(turn);
    {
      const top = new Mesh(
        new CylinderGeometry(TOP_R, TOP_R, 0.1, 128),
        new MeshStandardMaterial({ color: 0x3a3a42, metalness: 0.9, roughness: 0.32, roughnessMap: null, map: topTexture() }),
      );
      top.position.y = TOP_Y - 0.05;
      top.receiveShadow = hi;
      turn.add(top);
      const ringU = { uLight: { value: new Color() }, uTime: { value: 0 }, uGain: { value: hi ? 1.6 : 1.1 } };
      this.ringU = ringU;
      const ring = new Mesh(
        new RingGeometry(TOP_R - 0.32, TOP_R - 0.24, 256, 1),
        new ShaderMaterial({ uniforms: ringU, vertexShader: RING_VS, fragmentShader: RING_FS }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = TOP_Y + 0.002;
      turn.add(ring);
      const blob = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false }));
      blob.rotation.x = -Math.PI / 2;
      blob.position.y = TOP_Y + 0.004;
      blob.scale.set(3.0, 6.2, 1);
      turn.add(blob);
      this.blob = blob;
    }
    this.carSlot = new Group();
    this.carSlot.position.y = TOP_Y;
    turn.add(this.carSlot);

    // ── motes in the light ──
    {
      const n = lo ? 0 : 260,
        p = new Float32Array(n * 3),
        s = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2,
          rr = Math.sqrt(Math.random()) * 6.5;
        p.set([Math.cos(a) * rr, Math.random() * ROOM_H * 0.85, Math.sin(a) * rr], i * 3);
        s[i] = Math.random();
      }
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(p, 3));
      g.setAttribute('seed', new BufferAttribute(s, 1));
      this.motesU = { uTime: { value: 0 }, uScale: { value: 1 } };
      const m = new ShaderMaterial({
        uniforms: this.motesU,
        vertexShader: glsl`attribute float seed; uniform float uTime, uScale; varying float vA;
          void main() { vec3 p = position; float t = uTime * (0.05 + seed * 0.08);
            p.y = mod(p.y + t * 1.5, ${(ROOM_H * 0.85).toFixed(2)}); p.x += sin(t * 3.0 + seed * 40.0) * 0.4; p.z += cos(t * 2.3 + seed * 17.0) * 0.4;
            vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = uScale * (6.0 + seed * 8.0) / -mv.z;
            vA = (0.25 + 0.75 * sin(uTime * (0.6 + seed) + seed * 30.0) * 0.5 + 0.5) * smoothstep(0.0, 1.5, p.y) * smoothstep(${(ROOM_H * 0.85).toFixed(2)}, ${(ROOM_H * 0.6).toFixed(2)}, p.y);
            gl_Position = projectionMatrix * mv; }`,
        fragmentShader: glsl`varying float vA; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0, 0.92, 0.8) * smoothstep(0.5, 0.0, d) * vA * 0.35, 1.0); }`,
        blending: AdditiveBlending,
        depthWrite: false,
      });
      if (n) scene.add(new Points(g, m));
    }

    // ── light on the car: the one rig for every picture of a car (render/CarLight.js) ──
    const rig = (this.rig = carLights(ROOM_H - 0.8));
    const key = (this.key = rig.key);
    if (hi) {
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.bias = -0.0004;
      key.shadow.normalBias = 0.02;
      key.shadow.radius = 6;
    }
    scene.add(...rig.all);
    this.rimA = rig.rimA;
    this.rimB = rig.rimB;

    // reflections in the paint: the same studio, baked whenever the world changes
    this.pmrem = dev.pmrem();
    this.studio = carStudio();

    // ── the picture: bloom on every tier but low, as in a race (its strength the player's 'bloom' setting, read each frame) ──
    if (!lo) {
      const c = (this.composer = new EffectComposer(r));
      c.addPass(new RenderPass(scene, this.camera));
      this.bloom = new UnrealBloomPass(new Vector2(512, 512), 0.34, 0.45, 1.05); // (highlights on the paint below the threshold: only lamps bloom)
      c.addPass(this.bloom);
      c.addPass(new OutputPass());
    }

    // drag to turn it yourself; let go and it coasts back to its own slow spin (as the old turntable did)
    let x = null,
      at = 0;
    canvas.addEventListener('pointerdown', (e) => {
      x = e.clientX;
      at = performance.now();
      this.held = true;
      this.vel = 0;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        /* fine */
      }
      e.preventDefault();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (x === null) return;
      const now = performance.now(),
        d = (e.clientX - x) * 0.009;
      this.angle += d;
      this.vel = this.vel * 0.5 + (d / Math.max(0.008, (now - at) / 1000)) * 0.5;
      x = e.clientX;
      at = now;
    });
    const drop = () => {
      if (x === null) return;
      x = null;
      this.held = false;
      if (performance.now() - at > 120) this.vel = 0;
      this.vel = Math.max(-9, Math.min(9, this.vel));
    };
    canvas.addEventListener('pointerup', drop);
    canvas.addEventListener('pointercancel', drop);
  }

  /**
   * A picture of `obj` (a car) for its card, lit as the car on the pedestal is (the bay's reflections in its paint, its key light,
   * neutral rims), on a see-through ground; a data URL, or '' if it could not be taken. The owner, 15 December: "why do the car
   * buttons look less vibrant then the car on the pedestal?": they were taken on the menus' other little stage (render/Trophy.js),
   * with other lights, another reflection map and other exposure. Drawn at twice the size and scaled down, for smooth edges.
   */
  portrait(obj, w = 480, h = 220, angle = 2.25, world = this.world) {
    // (also behind the loading screen, when the menus are not laid out yet: then the window's size; without this every card
    //  was quietly taken on the menus' other stage instead, the pale one, and kept)
    const was = this._warming;
    this._warming = true;
    const sized = this.ok && this._size();
    this._warming = was;
    if (!sized) return '';
    const dev = this.device,
      W = w * 2,
      H = h * 2,
      bw = dev.picture.width,
      bh = dev.picture.height;
    if (bw < W || bh < H) return '';
    const shown = this.scene.children.map((o) => o.visible);
    this.scene.children.forEach((o) => (o.visible = !!o.isLight || o === this.key.target));
    const slot = (this._shot ||= new Group()),
      cam = (this._shotCam ||= new PerspectiveCamera(17, 1, 0.1, 100));
    this.scene.add(slot);
    slot.visible = true;
    slot.add(obj);
    obj.position.set(0, 0, 0);
    obj.rotation.set(0, 0, 0);
    slot.rotation.set(0, angle, 0);
    cam.aspect = w / h;
    // (seen from as low as the bay's own camera sees the pedestal, not from above: from above the paint took the ceiling's light)
    cam.position.set(0, 1.15, 8.4);
    cam.lookAt(0, 0.6, 0);
    cam.updateProjectionMatrix();
    const ra = this.rimA.color.clone(),
      rb = this.rimB.color.clone();
    // (and in its own world's light, as it stands on the pedestal when chosen: neutral white rims washed the paint out pale.
    //  The owner, 15 December, of a card beside the car on the pedestal: "see how it is very red why si the small button not the
    //  exact same, it looks pale and depressing")
    this.rig.world(world);
    let url = '';
    try {
      // (the lower left W x H of the picture, cleared see-through: a picture of its own)
      dev.stats.pictureBegins();
      const rect = [0, 0, W, H];
      dev.draw({ name: 'portrait', scene: this.scene, camera: cam, target: null, clear: true, clearColor: [0x000000, 0], viewport: rect, scissor: rect });
      const c = (this._shotCanvas ||= document.createElement('canvas'));
      c.width = w;
      c.height = h;
      const g = c.getContext('2d');
      g.clearRect(0, 0, w, h);
      dev.capture(g, 0, bh - H, W, H, 0, 0, w, h);
      // (and the halo the bay's bloom gives the car's lit parts)
      renderGlow(dev, this.scene, cam, obj, rect);
      addGlow(g, dev, 0, bh - H, W, H, w, h);
      url = c.toDataURL('image/png');
    } catch {
      url = '';
    }
    this.rimA.color.copy(ra);
    this.rimB.color.copy(rb);
    this.scene.remove(slot);
    this.scene.children.forEach((o, i) => (o.visible = shown[i]));
    if (this.car) this.carSlot.add(this.car); // (the car goes back on the pedestal)
    return url;
  }

  /** Put `obj` (the UI's own car) on the pedestal. Other stages borrow it for pictures; it is taken back every frame. */
  setCar(obj) {
    this.car = obj;
  }

  /** The world of car `i`: its light at once if `instant`, else the station swings round to it over a second and a half. */
  setWorld(i, instant = false) {
    if (!this.ok || i === this.world) return;
    const W = HOMEWORLDS[i] || HOMEWORLDS[0];
    // (always at once: the station swinging from one world to the next, one sliding out as the other came in, the owner, 15
    //  December: "I hate the transition of the planets when I click between cars it is not good at all, we can try just instant
    //  swap for now.. if that doesn't feel right we can try a hyperspace jump ro something")
    instant = true;
    if (instant || this.world < 0) {
      this._swing = { t: 1, from: W, to: W, inc: this.systems[i], out: null };
      this._applyLight(W, W, 1);
      this._bake(W);
    } else {
      // the world showing goes out to the left, the new one comes in from the right
      this._swing = { t: 0, from: this._lightNow(), to: W, inc: this.systems[i], out: this.systems[this.world] };
    }
    for (const S of this.systems) S.grp.visible = S === this._swing.inc || S === this._swing.out;
    // (another world, another night sky: the same stars turned to a different part of them for each. The owner, 15 December:
    //  "when I do instant swap for planets btw, the stars should change.. they'd have a dif night sky")
    this.stars.rotation.set(i * 1.9 + 0.3, i * 2.7, i * 0.8);
    this.nebula.visible = i === 3;
    this.nebula.material.uniforms.uFade.value = i === 3 ? 0.45 : 0; // (fainter than the sky's own: "bit too much nebula")
    this.world = i;
  }
  _lightNow(W) {
    return this._cur ? { light: this._cur.light.getHex(), second: this._cur.second.getHex() } : W;
  }
  _applyLight(F, T, k) {
    const mixc = (a, b) => _c.set(a).lerp(_c2.set(b), k).clone();
    const cur = (this._cur = { light: mixc(F.light, T.light), second: mixc(F.second, T.second) });
    for (const [m, gain, which] of this.accents) m.color.copy(cur[which]).multiplyScalar(gain * (this.tier === 'high' ? 1.3 : 1));
    this.floorU.uLight.value.copy(cur.light);
    this.floorU.uSecond.value.copy(cur.second);
    this.ringU.uLight.value.copy(cur.light);
    this.rimA.color.copy(cur.light);
    this.rimB.color.copy(cur.second);
  }
  _bake(W) {
    const t0 = performance.now();
    this.studio.tint(W);
    const old = this.envRT;
    this.envRT = this.pmrem.fromScene(this.studio.scene, 0.04);
    this.scene.environment = this.envRT.texture;
    // (the bay's lights in the paint, softer: turning, the car gleamed and sparkled "a bit much, tooo much")
    this.scene.environmentIntensity = CAR_ENV;
    if (old) old.dispose();
    this.timing.bake = performance.now() - t0;
  }

  /**
   * Behind the loading screen: every program the bay will need compiled (every world's planets shown for it), and one frame
   * drawn through the whole picture (reflection, shadow, bloom), while nobody is looking. The screen it sits in is hidden but
   * laid out, so the canvas has its size.
   */
  warm() {
    if (!this.ok) return;
    const t0 = performance.now();
    const shown = this.systems.map((S) => S.grp.visible);
    for (const S of this.systems) {
      S.grp.visible = true;
      S.fade.value = 1;
    }
    this.nebula.visible = true;
    try {
      this._last = performance.now();
      this._warming = true;
      if (this._size()) {
        // (compiled here, at once: on Direct3D through ANGLE the real compiling happens at the first draw anyway, so compiling
        //  "in parallel" first only added time, measured on the owner's laptop, 15 December. What made it short was one program
        //  per planet kind: see PLANET_FS)
        this.device.compile(this.scene, this.camera, undefined, null);
        this._frame(performance.now()); // (and what only a drawn frame makes: the shadow's, the reflection's, the bloom's)
      }
    } catch (e) {
      console.warn('garage warm', e);
    }
    this._warming = false;
    this.systems.forEach((S, i) => (S.grp.visible = shown[i]));
    this.nebula.visible = this.world === 3;
    if (this._swing) this._place(this._swing.inc, 0, 1);
    this.timing.warm = performance.now() - t0;
  }

  start() {
    if (!this.ok || this.live) return;
    this.live = true;
    this._last = performance.now();
    const loop = (now) => {
      if (!this.live) return;
      this._raf = requestAnimationFrame(loop);
      this._frame(now);
    };
    this._raf = requestAnimationFrame(loop);
  }
  stop() {
    this.live = false;
    cancelAnimationFrame(this._raf);
  }

  /**
   * THE PICTURE'S SIZE, BY THE PLAYER'S OPTIONS, AS IN A RACE (render/Graphics.js `_topScale`, `_dynamicRes`): the render scale
   * (or, with dynamic resolution, the screen's own size, or twice it with super sampling), and with dynamic resolution on, the
   * picture coming down under load to no less than the quality level's `minScale`, and back up when there is time. The owner,
   * 15 December: "it would respect our dynamic render, rende scale, all the options we have".
   */
  _dyn() {
    const S = this.settings;
    if (!S) return 1;
    const dyn = !!S.get('dynamicRes');
    const top = dyn ? (S.get('superSample') ? 2 : 1) : +S.get('renderScale') >= 0.5 && +S.get('renderScale') <= 2 ? +S.get('renderScale') : 1;
    if (this._scale === undefined || !dyn) this._scale = top;
    const now = performance.now();
    if (dyn && !this._warming && now - (this._resAt || 0) > 1500 && this._frameAvg !== undefined) {
      this._resAt = now;
      const ms = this._frameAvg * 1000,
        floor = Math.min(this.minScale || 0.5, top);
      let s = Math.min(this._scale, top);
      const slow = s > 1.001 ? 8.5 : 19.5,
        quick = s >= 0.999 ? 6.5 : 12.5;
      if (ms > slow && s > floor) s = Math.max(floor, s - (ms > 26 ? 0.15 : 0.08));
      else if (ms < quick && s < top) s = Math.min(top, s + 0.05);
      this._scale = s;
    }
    return Math.min(this._scale, top);
  }

  _size() {
    // (behind the loading screen the menus are not laid out yet: the window's size, which is what the garage will have)
    let w = this.canvas.clientWidth || (this._warming ? window.innerWidth : 0),
      h = this.canvas.clientHeight || (this._warming ? window.innerHeight : 0);
    // (the size the picture is drawn at is the player's, as in a race: the screen's own density times the render scale they
    //  chose, render/Graphics.js `_topScale`. Never capped and never cut by the quality level: the owner, 15 December, "why
    //  would we cap? if someone has a 4k monitor they get a 4k game")
    let pr = (window.devicePixelRatio || 1) * this._dyn();
    if (w < 2 || h < 2) return false;
    // (deterministic mode, core/Determinism.js: one picture size whatever the window, as in a race (render/Graphics.js
    //  resize); the canvas is stretched to its box, which `setSize(.., false)` leaves to the page's own style)
    if (DET) {
      [w, h] = DET.size || [1280, 720];
      pr = 1;
    }
    if (w !== this._w || h !== this._h || pr !== this._pr) {
      this._w = w;
      this._h = h;
      this._pr = pr;
      this.device.size(w, h, pr);
      if (this.composer) {
        this.composer.setPixelRatio(pr);
        this.composer.setSize(w, h);
      }
      if (this.floor.isReflector) {
        const s = this._reflSize;
        this.floor.getRenderTarget().setSize(Math.round(w * pr * 0.5 * s), Math.round(h * pr * 0.5 * s));
      }
    }
    return true;
  }

  _frame(now) {
    const tf = this.timing.first === undefined ? performance.now() : 0;
    // (the garage was closed: rest until it is opened again)
    if (this.isUp && !this.isUp() && !this._warming) return this.stop();
    if (!this._size()) return;
    this.device.stats.pictureBegins(); // (the bay's picture: its counts start here, the world's re-bake and reflection in them)
    const dt = Math.min(0.1, Math.max(0, (now - this._last) / 1000)); // (the first frame's stamp can be older than start()'s clock)
    this._last = now;
    this.t += dt;
    const t = this.t;
    // the car is ours again if a picture was taken of it meanwhile
    if (this.car && this.car.parent !== this.carSlot) this.carSlot.add(this.car);
    if (this.car) {
      this.car.position.set(0, 0, 0);
      this.car.rotation.set(0, 0, 0);
    }
    if (!this.held) {
      this.vel += (0.22 - this.vel) * Math.min(1, dt * 1.6);
      this.angle += dt * this.vel;
    }
    this.turn.rotation.y = this.angle;
    if (this.onFrame) this.onFrame(dt, t);

    // the station's swing between worlds
    const S = this._swing;
    if (S) {
      if (S.t < 1) {
        S.t = Math.min(1, S.t + dt / 1.6);
        const k = S.t * S.t * (3 - 2 * S.t);
        this._applyLight(S.from, S.to, k);
        if (S.t >= 1) this._bake(S.to);
      }
      const k = S.t * S.t * (3 - 2 * S.t);
      this._place(S.inc, 1 - k, 1);
      if (S.out) this._place(S.out, -k, 1 - k);
    }
    for (const S of this.systems) S.time.value = t;
    this.ringU.uTime.value = t;
    this.props.update(t, dt);
    if (this.motesU) {
      this.motesU.uTime.value = t;
      this.motesU.uScale.value = this._h * this._pr * 0.0035;
    }

    // the camera: low and to the front, drifting a little; the car sits right of centre, clear of the menu on the left
    const c = this.camera,
      w = this._w,
      h = this._h,
      wide = w / h > 1.25;
    c.aspect = w / h;
    // (upright screens, phones and tablets held tall: the car centred in the upper half, the menu below it, and the view as wide
    //  as needed to hold the car and the pedestal across the screen)
    c.fov = wide ? 27 : (2 * Math.atan(Math.tan(MathUtils.degToRad(18.5)) / Math.max(0.3, w / h)) * 180) / Math.PI;
    // (still: the bay does not move. It drifted, and the owner, 15 December: "we are orbiting too fast, and the planet can rotate
    //  ever so slowly but we should be stationary, stuff in distance should not move position")
    const sway = 0;
    c.position.set((wide ? 1.1 : 0.4) + sway, wide ? 2.3 : 3.0, wide ? 11.6 : 12.6);
    c.lookAt((wide ? 0.2 : 0) + sway * 0.3, wide ? 1.35 : 1.0, 0);
    if (wide) c.setViewOffset(w, h, -Math.min(w * 0.14, h * 0.32), -h * 0.02, w, h);
    else c.setViewOffset(w, h, 0, h * 0.1, w, h);
    c.updateProjectionMatrix();

    // the player's bloom: 0 is none at all (the picture drawn straight), as in a race
    const bl = this.settings ? +this.settings.get('bloom') : 1;
    if (this.composer && bl > 0) {
      this.bloom.strength = 0.34 * bl;
      this.composer.render(dt);
    } else this.device.draw(this._pass || (this._pass = { name: 'garage', scene: this.scene, camera: c, target: null, clear: true }));
    this._frameAvg = (this._frameAvg ?? dt) + (Math.min(dt, 0.05) - (this._frameAvg ?? dt)) * 0.05;
    if (tf) this.timing.first = performance.now() - tf; // (the first frame drawn: the shaders are compiled in it)
  }

  /** A world's place in the viewport: `s` 0 is its home spot, -1 out of sight to the left, +1 to the right; `f` its fade. */
  _place(S, s, f) {
    // home: above and behind the car, far beyond the glass, turned to face the bay
    const az = -0.06 + s * 0.45,
      R = 1800;
    S.grp.position.set(Math.sin(az) * R, 150 - Math.abs(s) * 70, -Math.cos(az) * R);
    S.grp.lookAt(0, 2, 12);
    // (a ring's plane is fixed in the world, as the sky's is, however the group is turned)
    for (const ring of S.rings) {
      S.grp.updateMatrixWorld(true);
      ring.parent.getWorldQuaternion(_q).invert();
      ring.quaternion.setFromUnitVectors(_z, ring.userData.ringN).premultiply(_q);
    }
    // (each circuit planet is seen from the bay as its circuit sees it: the bay's line of sight to it turned onto the sky's)
    for (const b of S.skyBodies) {
      S.grp.updateMatrixWorld(true);
      b.body.getWorldPosition(_v1);
      _v2.set(0, 2, 12).sub(_v1).normalize(); // (from the body to the bay)
      _frame(_v2, _ma);
      _frame(b.from, _mb);
      b.u.uToSky.value.setFromMatrix4(_mb.multiply(_ma.transpose()));
      // ONE SUN FOR THE WHOLE VIEW: the sun the circuit's sky lights this body by, turned back into the bay's frame, lights the
      // world in front of it too (the owner, 15 December: "lighting direction feels a bit inconsistent, assuming there is 1
      // star.. e.g. the earthlike and it's near by ringed planet.. should be lite from similar directions")
      if (b.bayLight) {
        _v1.copy(b.bayLight);
        b.u.uSkySun.value.copy(_v1).applyMatrix3(b.u.uToSky.value).normalize();
      } else _v1.copy(b.u.uSkySun.value).applyMatrix3(_m3.copy(b.u.uToSky.value).transpose()).normalize();
      for (const u of S.nearBodies) u.uSun.value.copy(_v1);
    }
    S.fade.value = f;
    S.grp.visible = f > 0.002;
  }

  dispose() {
    this.stop();
    try {
      this.device.dispose(); // (on purpose: the loss is not heard, and the context is not asked back)
    } catch {
      /* fine */
    }
    this.canvas.remove();
    this.ok = false;
  }
}
