// SOFT FIRE FOR EVERY FLAME IN THE GAME (r16). The owner's standing rule: "No fire, smoke or exhaust as polygons". Every flame in
// a prop was a twisted lathe of glow (Geo.js `flameGeo`): an opaque cone of light with five or six facets. Now a flame is a
// VOLUME, drawn as the firebirds and the engines' exhaust are (props/firebird.js, render/Plume.js): a small box round each
// flame whose fragments walk their ray through it in the flame's own frame and add up the light of the fire they pass:
//   - a bright core low down, white-hot where the fire is thickest, cooling through yellow and orange to a dull red at the tips;
//   - tongues: the fire is carved by noise that rises through it, so its edge licks upward and its top breaks off in blobs
//     that rise and die; the whole flame sways from its root;
//   - flicker in brightness and height from noise in time (never a loop), each flame its own seed;
//   - colour from its kind: wood, oil, furnace, a cold blue, an alien green, a cutting torch (`KIND` below);
//   - sized by instance (its height and its radius), leaning or pointing down or sideways where the old flame did.
// Nothing of the box is ever seen (no light reaches its walls). Lit by nothing, added to the picture, writes no depth. ALL THE
// FLAMES OF A CIRCUIT ARE ONE DRAW: an instanced box, each frame only the flames in view and big enough to show written into it
// (culled per flame on the CPU; none in view: not drawn at all). The light a fire throws on what is round it stays where it
// was: in the props' glow (the coals, the lit bowls, the lit walls) and their baked light.
//
// WHERE THE FLAMES ARE. A prop is built in a worker, so a flame cannot be found from inside its builder on the page: each prop
// that has fire says where, in its own metres, at the top of its file: `flameSpots('brazier', [{ p, h, r, kind, ... }])`. A
// circuit's scenery then calls `softFlames(this)` once its batches are built (afterScatter) and `.update(camera, time)` from
// its tick: every placed copy of every prop that has flames gets them.
//
//   flameSpots(prop, list)  list: [{ p: [x, y, z] (the root of the flame), h (tall), r (its radius at the widest),
//                                    kind ('wood' | 'oil' | 'furnace' | 'cold' | 'green' | 'torch'), dir ('up' | 'down' | 'z'),
//                                    lean: [x, z] (its tip's lean, in its radii), bright (x1) }]
//   softFlames(scenery, { anims }) -> SoftFlames | null (no prop of the circuit has fire)
import {
  AdditiveBlending,
  BoxGeometry,
  DoubleSide,
  Frustum,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Vector3,
} from 'three';

// WHOSE FLAMES (r17). Spots were kept by prop NAME for the whole game, and every circuit is in the one bundle: Cinder's `brazier`
// and `gantry` spots went to any circuit that calls `softFlames` and has a prop of that name (Deeps has a `brazier`; Solstice,
// Wake, Starfall and Deeps each have a `gantry`). Now:
//  - a spot registered WHILE A CIRCUIT IS BEING BUILT (inside its `makeProps`, a kit's props, the shared props: every call in the
//    game but one is so) is that load's: it waits in PENDING and is taken by the next `softFlames(scenery)`, which is that same
//    circuit's (afterScatter), and by no other. A circuit that never calls `softFlames` leaves its spots there; they are dropped
//    when they are more than LOAD_SPAN seconds older than the newest (another circuit's load);
//  - a spot registered when the bundle is first run (a file's top level: props/whalers.js) is GLOBAL by name, as before, and
//    is used only for a name the circuit's own load did not register.
// Today's calls are unchanged; `flameSpots(prop, list, { global: true })` asks for the old behaviour by hand.
const SPOTS = new Map(), // (global: name -> list)
  PENDING = []; // ({ prop, list, at }) registered during a load, not yet taken
const LOAD_SPAN = 30;
let booting = true;
Promise.resolve().then(() => (booting = false)); // (the bundle's own first run is one task: anything registered in it is a file's top level)
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
/** Where a prop's flames are, in its own metres (see the header). */
export function flameSpots(prop, list, { global = false } = {}) {
  if (booting || global) SPOTS.set(prop, list);
  else PENDING.push({ prop, list, at: now() });
}
export const hasFlames = (prop) => SPOTS.has(prop) || PENDING.some((e) => e.prop === prop);
/** The spots of this load (taken: no other circuit sees them), newest first per name; then the global ones under them. */
function takeSpots() {
  const newest = PENDING.reduce((m, e) => Math.max(m, e.at), -Infinity),
    mine = new Map();
  for (const e of PENDING) if (e.at >= newest - LOAD_SPAN) mine.set(e.prop, e.list); // (in order: a later one of a name wins)
  PENDING.length = 0;
  for (const [k, v] of SPOTS) if (!mine.has(k)) mine.set(k, v);
  return mine;
}

// the kinds of fire: [hot (the core), mid, tip], light as the glow uses it (above 1 is brighter than white)
const KIND = {
  wood: [
    [3.0, 2.0, 0.7],
    [3.0, 1.05, 0.16],
    [1.5, 0.2, 0.04],
  ],
  oil: [
    [3.1, 2.1, 0.75],
    [3.2, 1.25, 0.2],
    [1.6, 0.28, 0.05],
  ],
  furnace: [
    [3.6, 3.2, 2.2],
    [3.4, 1.7, 0.35],
    [2.2, 0.5, 0.08],
  ],
  cold: [
    [2.2, 3.0, 3.6],
    [0.5, 1.4, 3.2],
    [0.15, 0.3, 1.4],
  ],
  green: [
    [2.4, 3.6, 2.0],
    [0.6, 2.8, 0.7],
    [0.1, 1.0, 0.25],
  ],
  torch: [
    [4.0, 4.0, 4.6],
    [1.4, 2.2, 4.2],
    [0.4, 0.6, 2.4],
  ],
  // (a lift jet's violet: the drone's)
  violet: [
    [3.6, 2.8, 4.2],
    [2.2, 0.8, 3.2],
    [0.7, 0.15, 1.3],
  ],
};
const DIR = { up: 0, down: 1, z: 2 };
const ANIM = { bob: 1 };

// the box round a flame, in its own radii (x, z) and heights (y): room for its lean, its sway and the blobs that break off its top
const BX = 2.0,
  BY0 = -0.12,
  BY1 = 1.75;

const VERT = /* glsl */ `
  attribute vec4 aLoc;   // (the flame's root in its prop's metres, how it points: 0 up, 1 down, 2 along +z)
  attribute vec4 aFl;    // (height, radius, seed, the prop's motion: 0 none, 1 bob)
  attribute vec4 aLook;  // (lean x, lean z, brightness, kind's row)
  uniform float uLife;
  varying vec3 vP;
  varying vec3 vO;
  varying vec4 vFl;
  varying vec4 vLook;
  varying float vDist;
  varying float vFogDepth;
  mat4 rotXY(float a) { float c = cos(a), s = sin(a); return mat4(c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1); }
  void main() {
    // the flame's own frame in its prop's: moved to its root, turned the way it points, scaled to its height and radius
    float h = aFl.x, r = aFl.y;
    mat4 L = mat4(r, 0, 0, 0, 0, h, 0, 0, 0, 0, r, 0, aLoc.x, aLoc.y, aLoc.z, 1);
    if (aLoc.w > 1.5) L = mat4(r, 0, 0, 0, 0, 0, h, 0, 0, -r, 0, 0, aLoc.x, aLoc.y, aLoc.z, 1);      // (along +z)
    else if (aLoc.w > 0.5) L = mat4(r, 0, 0, 0, 0, -h, 0, 0, 0, 0, -r, 0, aLoc.x, aLoc.y, aLoc.z, 1); // (burning down)
    mat4 M = modelMatrix * instanceMatrix;
    // a prop that bobs (SceneryBase LIFE.bob, the same sums from the same phase) carries its flames with it
    if (aFl.w > 0.5) {
      float lp = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.71 + instanceMatrix[3].y * 0.13;
      mat4 A = rotXY(sin(uLife * 0.6 + lp * 1.9) * 0.07);
      A[3].y = 0.0;
      mat4 T = mat4(1.0); T[3].y = sin(uLife * 0.9 + lp) * 0.45;
      M = M * A * T;
    }
    M = M * L;
    vDist = distance((M * vec4(0.0, 0.5, 0.0, 1.0)).xyz, cameraPosition);
    vP = position;
    vO = (inverse(M) * vec4(cameraPosition, 1.0)).xyz;
    vFl = aFl;
    vLook = aLook;
    vec4 mv = viewMatrix * M * vec4(position, 1.0);
    vFogDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAG = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform vec3 uKind[${Object.keys(KIND).length * 3}];
  uniform vec3 fogColor;
  uniform float fogDensity;
  uniform float uRev;
  varying vec3 vP;
  varying vec3 vO;
  varying vec4 vFl;
  varying vec4 vLook;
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
    // (the samples go where the fire can be: a tighter box inside the drawn one, so thin tongues are not stepped over)
    vec3 c0 = vec3(-1.9, -0.05, -1.9), c1 = vec3(1.9, 1.65, 1.9);
    vec3 u0 = (c0 - vO) * inv, u1 = (c1 - vO) * inv, ulo = min(u0, u1), uhi = max(u0, u1);
    tn = max(tn, max(max(ulo.x, ulo.y), ulo.z));
    tf = min(tf, min(min(uhi.x, uhi.y), uhi.z));
    if (tf <= tn) discard;
    float seed = vFl.z, t = uTime + seed * 17.0;
    int row = int(vLook.w + 0.5) * 3;
    vec3 HOT = uKind[row], MID = uKind[row + 1], TIP = uKind[row + 2];
    // the whole flame breathes: taller and brighter, then lower, never in a loop (noise in time)
    float br = noise(vec3(t * 2.3, seed * 9.1, 0.5)), br2 = noise(vec3(t * 6.1, seed * 3.7, 2.5));
    float tall = 0.82 + 0.3 * br + 0.08 * br2;
    vec2 lean = vLook.xy;
    // fewer steps the smaller it is on the screen
    float px = vFl.x / max(vDist, 0.1);
    // (r17, the review: "tips grainy at 5 m": close up, more steps)
    int n = px > 0.25 ? 28 : px > 0.05 ? 20 : px > 0.012 ? 12 : 6;
    float ds = (tf - tn) / float(n);
    // (far off the tongues are under a pixel: less carved away, so the flame keeps its body and its brightness)
    float ero = mix(0.55, 1.0, smoothstep(0.008, 0.05, px));
    // (r17: the start of each ray's march is offset by a dither FIXED to its pixel (interleaved gradient noise); it was a new
    //  random number every frame, and close up the tongues' tips boiled into a speckle of single bright pixels)
    float jit = 0.15 + 0.7 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    // (r17: what is the same for every sample of the ray worked out once, before the march: each tongue's breathing height, its
    //  clock and its foot. It was worked out again at every sample, three noises a step for nothing; the picture is the same)
    vec2 cjv[3];
    float hjv[3], tjv[3];
    for (int j = 0; j < 3; j++) {
      float fj = float(j);
      float tj = t * (1.0 + fj * 0.23) + fj * 2.7;
      tjv[j] = tj;
      hjv[j] = (j == 0 ? 1.0 : j == 1 ? 0.74 : 0.62) * (0.88 + 0.24 * noise(vec3(tj * 1.9, seed + fj * 3.1, 7.0)));
      float aj = seed * 2.0 + fj * 2.3;
      cjv[j] = j == 0 ? vec2(0.0) : vec2(cos(aj), sin(aj)) * 0.6;
    }
    vec3 acc = vec3(0.0);
    float wsum = 0.0, tsum = 0.0;
    for (int i = 0; i < 28; i++) {
      if (i >= n) break;
      vec3 p = vO + rd * (tn + (float(i) + jit) * ds);
      float y = p.y / tall;
      if (y < -0.1 || y > 1.7) continue;
      // the shared sway of the whole flame from its root, more the higher up, and the lean it was made with
      vec2 sw = vec2(noise(vec3(y * 1.4 - t * 1.3, seed, t * 0.3)), noise(vec3(y * 1.4 - t * 1.1, seed + 5.3, t * 0.37))) - 0.5;
      vec2 xz0 = p.xz - (sw * 0.8 + lean) * y * y;
      // THREE TONGUES from one bed of coals: a tall one and two lower ones leaning off it, each breathing and swaying on its own
      float body = -1.0, dmin = 9.0;
      for (int j = 0; j < 3; j++) {
        float tj = tjv[j];
        float yj = y / hjv[j];
        if (yj > 1.45) continue;
        vec2 cj = cjv[j];
        vec2 wob = vec2(sin(tj * 2.3 + yj * 3.1), cos(tj * 1.9 + yj * 2.6)) * 0.1 * yj;
        vec2 xz = xz0 - cj * (1.0 - 0.3 * yj) - (cj * 0.9 + wob) * yj * yj;
        float R = (j == 0 ? 0.7 : 0.5) * (0.6 + 0.4 * smoothstep(-0.1, 0.2, yj)) * pow(clamp(1.0 - yj * 0.8, 0.0, 1.0), 0.8);
        float d = length(xz) / max(R, 0.02);
        dmin = min(dmin, d);
        body = max(body, 1.0 - d - yj * 0.25);
      }
      // (the turbulence only ever takes away: where there is no body before it there is none after it)
      if (body <= 0.0) continue;
      // the fire carved by turbulence rising through it: its edge licks up in tongues, its top breaks into blobs that rise and die
      vec3 q = vec3(xz0.x * 3.4, y * 2.6 - t * 3.0, xz0.y * 3.4) + seed * 3.1;
      float tu = noise(q) * 0.6 + noise(q * 2.2 + vec3(0.0, -t * 2.0, 0.0)) * 0.4;
      body -= (1.0 - tu) * (0.16 + y * 0.85) * ero;
      // (r17, the review: the fire's foot was cut off in a hard flat line, brightest where the box began, and drawn over a bowl's
      //  lip in front of it (the fire is tested against the scene only at its box). It fades in from its root now, so its light
      //  starts on the coals and is full a little above any rim)
      float k = smoothstep(0.0, 0.22, body) * smoothstep(-0.06, 0.16, y);
      if (k <= 0.0) continue;
      // how hot: hottest low in the middle, cooling upwards and out
      float T = clamp(body * 1.6 * (1.1 - 0.7 * y) + exp(-dmin * dmin * 6.0) * (1.0 - y) * 0.3, 0.0, 1.0);
      vec3 c = T < 0.45 ? mix(TIP, MID, T / 0.45) : mix(MID, HOT, (T - 0.45) / 0.55);
      float wt = k * (0.3 + 0.7 * T);
      acc += c * wt;
      wsum += wt;
      tsum += wt * (tn + (float(i) + jit) * ds);
    }
    if (wsum <= 0.0) discard;
    acc *= ds * 0.85 * vLook.z * (0.8 + 0.4 * br);
    // (never a clipped white: the sum is eased towards a ceiling, keeping its hue)
    float m = max(acc.r, max(acc.g, acc.b));
    acc *= (1.0 - exp(-m)) / max(m, 1e-4) * 2.3;
    // the haze between it and the eye takes it, as it takes the glow
    acc *= exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    if (!(acc.r >= 0.0 && acc.g >= 0.0 && acc.b >= 0.0)) discard;
    // (r17, the review's worst finding of the round: THE FIRE WAS DRAWN THROUGH WHAT STOOD IN FRONT OF IT. Only its box was
    //  tested against the scene, and a bowl's lip, a log, a post inside the box could not hide the fire behind it. Now each
    //  pixel of fire is tested at the depth of the fire it shows: the depth of the light it gathered, weighted by that light,
    //  along its ray. That point is t_fire along the ray where the box's face was t_face; the depth buffer's value goes as one
    //  over the distance (reversed: d; the old way: 1 - d), so the face's own depth is scaled by t_face / t_fire. A thing in
    //  front of the fire's light hides it; the fire still lies over what is behind it.)
    float rt = length(vP - vO) / max(tsum / wsum, 1e-4);
    gl_FragDepth = uRev > 0.5 ? gl_FragCoord.z * rt : 1.0 - (1.0 - gl_FragCoord.z) * rt;
    gl_FragColor = vec4(acc, 1.0);
  }
`;

const _m = new Matrix4(),
  _pm = new Matrix4(),
  _v = new Vector3(),
  _fr = new Frustum();

export class SoftFlames {
  /** @param list [{ m: Float32Array(16) (the prop's matrix), loc: [x, y, z, dir], fl: [h, r, seed, anim], look: [lx, lz, bright, row], c: Vector3, rad }] */
  constructor(list, uLife) {
    const n = list.length;
    this.list = list;
    this.uTime = { value: 0 };
    const g = new BoxGeometry(BX * 2, BY1 - BY0, BX * 2);
    g.translate(0, (BY0 + BY1) / 2, 0);
    this.aLoc = new InstancedBufferAttribute(new Float32Array(n * 4), 4);
    this.aFl = new InstancedBufferAttribute(new Float32Array(n * 4), 4);
    this.aLook = new InstancedBufferAttribute(new Float32Array(n * 4), 4);
    for (const a of [this.aLoc, this.aFl, this.aLook]) a.setUsage(35048); // (DynamicDrawUsage)
    g.setAttribute('aLoc', this.aLoc);
    g.setAttribute('aFl', this.aFl);
    g.setAttribute('aLook', this.aLook);
    const kinds = [];
    for (const k of Object.values(KIND)) for (const c of k) kinds.push(new Vector3(c[0], c[1], c[2]));
    const mat = new ShaderMaterial({
      uniforms: UniformsUtils.merge([UniformsLib.fog, { uTime: { value: 0 }, uLife: { value: 0 }, uRev: { value: 1 }, uKind: { value: kinds } }]),
      side: DoubleSide,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
      fog: true,
      toneMapped: false,
      vertexShader: VERT,
      fragmentShader: FRAG,
    });
    mat.uniforms.uTime = this.uTime; // (shared objects, not the copies `merge` made)
    mat.uniforms.uLife = uLife || { value: 0 };
    mat.uniforms.uKind.value = kinds;
    const mesh = (this.mesh = new InstancedMesh(g, mat, n));
    mesh.name = 'soft flames';
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.renderOrder = 5;
    // (which way round the depth buffer is, for the depth each pixel of fire writes: Graphics.js reverses it where it can)
    mesh.onBeforeRender = (r) => {
      const d = r.state && r.state.buffers && r.state.buffers.depth;
      mat.uniforms.uRev.value = d && d.getReversed && d.getReversed() ? 1 : 0;
    };
    mesh.count = 0;
    mesh.visible = false;
  }
  /** Each frame: the flames in view and big enough to be seen are written into the draw; none: no draw. */
  update(camera, time) {
    this.uTime.value = time;
    if (!camera) return;
    if (globalThis.__softFlames === false) return void (this.mesh.visible = false); // (the review's switch: `__softFlames = false`)
    _pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    _fr.setFromProjectionMatrix(_pm);
    const cp = camera.position,
      L = this.list,
      IM = this.mesh.instanceMatrix.array,
      A = this.aLoc.array,
      F = this.aFl.array,
      K = this.aLook.array,
      sph = this._sph || (this._sph = { center: new Vector3(), radius: 0 });
    let k = 0;
    for (let i = 0; i < L.length; i++) {
      const f = L[i],
        d = cp.distanceTo(f.c);
      // (under about a third of a pixel at the owner's window: not worth a fragment)
      if (f.rad < d * 0.0004 || d > f.reach) continue;
      sph.center.copy(f.c);
      sph.radius = f.rad;
      if (!_fr.intersectsSphere(sph)) continue;
      IM.set(f.m, k * 16);
      A.set(f.loc, k * 4);
      F.set(f.fl, k * 4);
      K.set(f.look, k * 4);
      k++;
    }
    const mesh = this.mesh;
    mesh.count = k;
    mesh.visible = k > 0;
    if (k) {
      mesh.instanceMatrix.needsUpdate = true;
      this.aLoc.needsUpdate = true;
      this.aFl.needsUpdate = true;
      this.aLook.needsUpdate = true;
    }
  }
  /**
   * r17: more flames into the same draw (the shows' fires, world/Shows.js, which were particle puffs). `more` as the list the
   * constructor takes. Made once, at load: the instance buffers are made again at the new size.
   */
  add(more) {
    if (!more.length) return;
    const L = (this.list = this.list.concat(more)),
      n = L.length,
      g = this.mesh.geometry;
    this.aLoc = new InstancedBufferAttribute(new Float32Array(n * 4), 4);
    this.aFl = new InstancedBufferAttribute(new Float32Array(n * 4), 4);
    this.aLook = new InstancedBufferAttribute(new Float32Array(n * 4), 4);
    for (const a of [this.aLoc, this.aFl, this.aLook]) a.setUsage(35048);
    g.setAttribute('aLoc', this.aLoc);
    g.setAttribute('aFl', this.aFl);
    g.setAttribute('aLook', this.aLook);
    this.mesh.instanceMatrix = new InstancedBufferAttribute(new Float32Array(n * 16), 16);
    this.mesh.instanceMatrix.setUsage(35048);
    this.mesh.count = 0;
  }
  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

const ROWS = Object.keys(KIND);
/** One flame of a prop at matrix `m` (16 numbers from `b.mats`), for SoftFlames. */
function entry(m, s, i, anim, reach = 0) {
  _m.fromArray(m);
  const sc = Math.max(_v.setFromMatrixColumn(_m, 0).length(), _v.setFromMatrixColumn(_m, 1).length(), _v.setFromMatrixColumn(_m, 2).length());
  const dir = DIR[s.dir || 'up'],
    up = dir === 0 ? 1 : dir === 1 ? -1 : 0;
  const c = new Vector3(s.p[0], s.p[1] + up * s.h * 0.55, s.p[2] + (dir === 2 ? s.h * 0.55 : 0)).applyMatrix4(_m);
  return {
    m: Float32Array.from(m),
    loc: [s.p[0], s.p[1], s.p[2], dir],
    fl: [s.h, s.r, ((i * 0.6180339) % 1) * 7 + (s.seed || 0), anim],
    look: [(s.lean && s.lean[0]) || 0, (s.lean && s.lean[1]) || 0, s.bright || 1, Math.max(0, ROWS.indexOf(s.kind || 'wood'))],
    c,
    rad: (Math.max(s.h * 1.1, s.r * 2) + (anim ? 0.6 : 0)) * sc,
    reach: reach || Infinity, // (a prop not drawn beyond its `reach`: nor is its fire)
  };
}

const _I = new Matrix4().elements;
/**
 * r17: flames at points in the world, not on a prop: [{ p: [x, y, z], h, r, kind, ... }] (the spot's own fields). Into `into`
 * (a SoftFlames already made for the circuit: no draw added) or, if there is none, a new one added to `group`. Returns it.
 */
export function softFlamesAt(group, spots, { into = null, uLife = null } = {}) {
  if (!spots.length) return into;
  const base = into ? into.list.length : 0,
    list = spots.map((s, i) => entry(_I, s, base + i, 0));
  if (into) {
    into.add(list);
    return into;
  }
  const f = new SoftFlames(list, uLife);
  group.add(f.mesh);
  return f;
}

/**
 * Every flame of a circuit: every placed copy (Scatter's batches) of every prop that has `flameSpots`, plus `extra` [{ m, spot }]
 * for flames on things placed otherwise. `anims`: { prop: 'bob' } for props that move as the engine's LIFE does.
 * Added to the scenery's group; returns null if the circuit has no fire.
 */
export function softFlames(scenery, { anims = {}, extra = [] } = {}) {
  const list = [],
    SP = takeSpots();
  let i = 0;
  for (const b of scenery.sc.batches.values()) {
    const spots = SP.get(b.prop);
    if (!spots) continue;
    const def = scenery.props && scenery.props[b.prop],
      anim = ANIM[anims[b.prop] || (def && def.anim)] || 0;
    for (let o = 0; o < b.mats.length; o += 16) {
      const m = b.mats.subarray ? b.mats.subarray(o, o + 16) : b.mats.slice(o, o + 16);
      for (const s of spots) list.push(entry(m, s, i++, anim, def && def.reach));
    }
  }
  for (const e of extra) list.push(entry(e.m, e.spot, i++, 0));
  if (!list.length) return null;
  const f = new SoftFlames(list, scenery._lifeTime);
  scenery.group.add(f.mesh);
  return f;
}
