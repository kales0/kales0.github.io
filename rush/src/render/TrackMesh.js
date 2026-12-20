// Builds all track geometry from the sampled spline: road, structure, rails, glass pipe
// walls, glow lines, boost pads, rib gates and rail lights. Geometry is split into
// chunks along the lap so the frustum culler can throw most of the circuit away.
import { Floats, Corners } from './Grow.js';
import { normalsSteps } from '../world/NormalsSteps.js';
import { spent, slots } from '../core/Slice.js';
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DataTexture,
  LinearFilter,
  RGBAFormat,
  UnsignedByteType,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  MeshPhysicalMaterial,
  RepeatWrapping,
  ShaderMaterial,
  SRGBColorSpace,
  Vector3,
  NoColorSpace,
  Object3D,
} from 'three';
import { FLAG, featureOf } from '../track/Track.js';
import { START_U } from '../game/Race.js';
import { waterMaterial } from './Water.js';
import { makeRng, fbm3, clamp, smoothstep } from '../core/math.js';
import { ROAD_TILE, paintRoadCanvases, paintRoadPlain } from './RoadPaint.js';
import { roadDetail } from './RoadDetail.js';
import { sectionPoint } from '../track/Section.js';
import { awaitJob } from '../core/Jobs.js';

const SL = slots(47); // (one count for each loop below that asks whether its time is up: core/Slice.js)

const OVER_GRID = new WeakMap(); // (see TrackMesh._overRoad)
const CHUNK = 110; // samples per chunk (~220 m)
// AN OPEN AREA is a flat stretch of road more than 48 m across (`OPEN_W`, a half width): plain ground, kerbed at its edges, with
// no lanes (see `roadOpen`). A road no wider than the widest ordinary road, 26 m (`ROAD_W`), is the painted road and nothing
// else. Between the two, ON THE WAY INTO AN OPEN AREA AND OUT OF IT (within `OPEN_REACH` m of one along the road), the lanes
// fade out as the road widens. A wide road that leads to no open area is not touched.
const OPEN_W = 24,
  ROAD_W = 13,
  OPEN_REACH = [120, 240];
const FIX_CELL = 4000, // (m: the square a merged fixture mesh may span, see `_fixtureSteps`)
  _ID = new Matrix4();
const RUN_N = 9, // (distance chunks merged into one run at most: see `_runSteps`)
  RUN_TRIS = 60000,
  RUN_GAP = 400,
  RUN_SUB = 3,
  NEAR_N = 3; // (full-detail chunks merged into one near run at most)
/** One geometry of several with the same attributes (all vertices of each copied; indices moved on), or null if they differ. */
function mergeRun(list) {
  const g0 = list[0],
    names = Object.keys(g0.attributes),
    idx = !!g0.index;
  let nv = 0,
    ni = 0;
  for (const g of list) {
    if (!!g.index !== idx || Object.keys(g.attributes).length !== names.length) return null;
    for (const n of names) {
      const a = g.attributes[n],
        b = g0.attributes[n];
      if (!a || a.isInterleavedBufferAttribute || a.itemSize !== b.itemSize || a.normalized !== b.normalized || a.array.constructor !== b.array.constructor)
        return null;
    }
    nv += g.attributes.position.count;
    ni += idx ? g.index.count : 0;
  }
  const out = new BufferGeometry();
  for (const n of names) {
    const b = g0.attributes[n],
      arr = new b.array.constructor(nv * b.itemSize);
    let o = 0;
    for (const g of list) {
      const a = g.attributes[n];
      arr.set(a.array.subarray(0, a.count * a.itemSize), o);
      o += a.count * a.itemSize;
    }
    out.setAttribute(n, new BufferAttribute(arr, b.itemSize, b.normalized));
  }
  if (idx) {
    const I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let o = 0,
      base = 0;
    for (const g of list) {
      const a = g.index.array;
      for (let i = 0; i < g.index.count; i++) I[o++] = a[i] + base;
      base += g.attributes.position.count;
    }
    out.setIndex(new BufferAttribute(I, 1));
  }
  out.computeBoundingSphere();
  out.computeBoundingBox();
  return out;
}
const PIPE_SOLID_PHI = 1.12; // radians either side of a full pipe's floor that are solid road

/**
 * What ice looks like close to: patches of frost (red), a speckle of trapped air and the lines of cracks (green, and both
 * where a crack runs). Made once and shared by everything made of ice: the lake, the arches.
 */
let FROST = null;
export function frostTexture() {
  if (FROST) return FROST;
  const N = 256,
    cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const g = cv.getContext('2d'),
    rng = makeRng(77);
  g.fillStyle = '#000';
  g.fillRect(0, 0, N, N);
  g.globalCompositeOperation = 'lighter';
  g.lineCap = 'round';
  const wrap = (fn) => {
    for (const ox of [-N, 0, N])
      for (const oy of [-N, 0, N]) {
        g.save();
        g.translate(ox, oy);
        fn();
        g.restore();
      }
  };
  for (let k = 0; k < 46; k++) {
    const x = rng() * N,
      y = rng() * N,
      r = 14 + rng() * 44,
      a = 0.12 + rng() * 0.3;
    wrap(() => {
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(255,0,0,${a})`);
      gr.addColorStop(1, 'rgba(255,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
    });
  }
  for (let k = 0; k < 1500; k++) {
    g.fillStyle = `rgba(0,255,0,${0.2 + rng() * 0.6})`;
    g.fillRect(rng() * N, rng() * N, 1 + rng() * 1.6, 1 + rng() * 1.6);
  }
  for (let k = 0; k < 16; k++) {
    let x = rng() * N,
      y = rng() * N,
      an = rng() * 6.283;
    const pts = [[x, y]],
      wd = 0.6 + rng() * 1.1;
    for (let q = 0; q < 9; q++) {
      an += (rng() - 0.5) * 1.3;
      x += Math.cos(an) * (10 + rng() * 22);
      y += Math.sin(an) * (10 + rng() * 22);
      pts.push([x, y]);
    }
    wrap(() => {
      g.beginPath();
      pts.forEach((p, q) => (q ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
      g.strokeStyle = 'rgba(255,255,0,0.75)';
      g.lineWidth = wd;
      g.stroke();
      g.strokeStyle = 'rgba(255,0,0,0.16)';
      g.lineWidth = wd * 6;
      g.stroke();
    });
  }
  const frost = new CanvasTexture(cv);
  frost.wrapS = frost.wrapT = RepeatWrapping;
  frost.colorSpace = NoColorSpace;
  frost.minFilter = LinearMipmapLinearFilter;
  frost.anisotropy = 4;
  return (FROST = frost);
}

/**
 * Steel grating for the plates a pad and a launch runway are built of: bars across, slots between them, a rib along every
 * metre; uv in metres (one repeat a metre across and 30 cm along). Linear values: a multiplier on the vertex colour.
 */
let GRATE = null;
function gratingTexture() {
  if (GRATE) return GRATE;
  const S = 64,
    d = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const k = (y * S + x) * 4,
        slot = y % 16 >= 10,
        rib = x < 3,
        edge = y % 16 === 9 || y % 16 === 0;
      const v = rib ? 200 : slot ? 30 : edge ? 255 : 170 + ((x * 7 + y * 13) % 11);
      d[k] = d[k + 1] = d[k + 2] = v;
      d[k + 3] = 255;
    }
  GRATE = new DataTexture(d, S, S, RGBAFormat, UnsignedByteType);
  GRATE.wrapS = GRATE.wrapT = RepeatWrapping;
  GRATE.repeat.set(1, 1 / 0.3 / 4);
  GRATE.magFilter = LinearFilter;
  GRATE.minFilter = LinearMipmapLinearFilter;
  GRATE.generateMipmaps = true;
  GRATE.anisotropy = 4;
  GRATE.colorSpace = NoColorSpace;
  GRATE.needsUpdate = true;
  return GRATE;
}

// What the lake's ice does to a standard material's colour and opacity. Front faces are the top of the sheet.
const LAKE_FRAG = `#include <map_fragment>
{
  vec2 p = vLakeW.xz; float e = 0.0;
  for (int i = 0; i < 6; i++) e += exp(-0.4 * (length(p - uHole[i].xy) - uHole[i].z));
  float sd = -log(max(e, 1e-20)) / 0.4 - 0.9 + 0.7 * sin(p.x * 0.31 + 1.3) * cos(p.y * 0.27) + 0.35 * sin((p.x + p.y) * 0.83);
  if (sd < 0.0) discard;
  vec4 f1 = texture2D(uFrost, p * 0.021), f2 = texture2D(uFrost, p * 0.085 + 0.37);
  float lead = 0.0, rimP = 0.0, chip = 0.0, shadeP = 1.0;
  if (uPack > 0.5) {      // pack ice: plates a dozen metres across with black water between them, rafted white along their edges, brash in the leads
    vec2 q = p / 13.0 + 0.3 * vec2(f1.g, f1.r), ci = floor(q), cf = fract(q), id = ci; float d1 = 8.0, d2 = 8.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), o = fract(sin(vec2(dot(ci + g, vec2(127.1, 311.7)), dot(ci + g, vec2(269.5, 183.3)))) * 43758.5453), r = g + o - cf; float d = dot(r, r); if (d < d1) { d2 = d1; d1 = d; id = ci + g; } else if (d < d2) d2 = d; }
    float edge = sqrt(d2) - sqrt(d1) - 0.05 * f2.r;
    lead = 1.0 - smoothstep(0.045, 0.085, edge); rimP = smoothstep(0.26, 0.09, edge) * (1.0 - lead); chip = lead * step(0.62, f2.g + f2.r * 0.4); shadeP = 0.86 + 0.24 * fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453);
  }
  float frost = clamp(f1.r * 0.85 + f2.r * 0.35 + f2.g * 0.25, 0.0, 1.0), lip = smoothstep(1.7, 0.0, sd), thin = smoothstep(10.0, 1.0, sd);
  diffuseColor.rgb = mix(mix(vec3(0.07, 0.36, 0.55), vec3(0.80, 0.94, 1.0), frost), vec3(0.97, 0.99, 1.0), lip * 0.85);
  float top = mix(0.80, 0.985, frost) - thin * 0.2 + lip * 0.4, under = mix(0.28, 0.80, frost) + lip * 0.3;
  diffuseColor.rgb = mix(mix(diffuseColor.rgb * shadeP, vec3(0.97, 0.99, 1.0), rimP * 0.8), mix(vec3(0.012, 0.07, 0.11), vec3(0.86, 0.95, 1.0), chip), lead); top = mix(top, 1.0, max(lead, rimP));
  // THE ROAD ACROSS IT is a ploughed lane, as an ice road is: the frost swept off it so the clear dark ice of the lake shows, a
  // windrow of snow thrown up along each side, a painted line inside each windrow and the centre dashes. (It was the same frosted
  // white as the lake round it, edges and lines lost: FROST-G3.) vLane: metres from the middle, half the width, metres along.
  // (THE LANE IS A LANE, NOT THE LAKE. Where the circuit opens out over the ice its drivable width runs to 40 m and more, and
  //  the ploughed lane was drawn 80 % of THAT: the whole lake was lane, one dark sheet with a dash down it (FROST2-H1 Mirror Lake,
  //  WAKE-H2 the Pack). The plough clears 11 m either side of the line at most; the windrows stand outside that, banked high
  //  enough to read at speed, with a marker lamp set in each every 16 m; the lines are kept at least a pixel and a half wide.)
  // (THE OWNER, 14 December, of Frostbite's Mirror Lake: "the lake is all terrible now, why was a dark road added down the
  //  middle, it is a iced over lake … it should not have a secondary texture trying to force road visibility"; of the frosted,
  //  cracked lake ice itself: "this texture is preferred". ON THE LAKE (not the pack ice, uPack) there is NO ploughed lane, no
  //  windrow, no painted edge line, no painted centre dash and no marker lamps now ("it's like you added a extra road down the
  //  center it even has a extra dotted line"): the lake's own ice from barrier to barrier, and the road's own centre lights.)
  float iceRoad = 0.0; // (NO ROAD ON ANY ICE: Wake's pack too. The owner: "the lake on this map ALSO has a big road right down the middle when it used to be 1 surface of cracked ice ... I explicitly wanted open areas with no obvious road")
  float L = min(max(vLane.y, 1.0), 11.0), ax = abs(vLane.x), lx = ax / L;
  float lane = (1.0 - smoothstep(0.86, 0.92, lx)) * (1.0 - lead) * (1.0 - lip) * iceRoad;
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.03, 0.12, 0.2), vec3(0.32, 0.47, 0.58), f2.r * 0.55 + f1.g * 0.35), lane * 0.9);
  top = mix(top, 0.97, lane);
  gLane = lane;
  float wr = smoothstep(0.9, 0.97, lx + (f1.r - 0.5) * 0.04) * (1.0 - smoothstep(1.16, 1.3, lx + (f2.r - 0.5) * 0.08)) * (1.0 - lip) * iceRoad;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.98, 1.0) * (0.86 + 0.14 * f2.r), wr);
  float fwx = fwidth(vLane.x);
  float lw = max(0.13, fwx * 1.5);
  float edgeL = (1.0 - smoothstep(lw, lw + max(0.06, fwx), abs(ax - (L - 1.1)))) * (1.0 - lip) * iceRoad;
  float dash = (1.0 - smoothstep(lw * 0.85, lw * 0.85 + max(0.06, fwx), ax)) * step(fract(vLane.z / 12.0), 0.5) * (1.0 - lip) * iceRoad; // (the lake: the road's own centre lights mark the line; this was a second dotted line)
  // the marker lamps: a small warm light on the crest of each windrow
  vec2 lq = vec2(ax - L * 1.08, (fract(vLane.z / 16.0) - 0.5) * 16.0);
  float lampR = max(0.22, fwx * 1.2);
  float mark = (1.0 - smoothstep(lampR, lampR * 1.6, length(lq))) * step(4.0, vLane.y) * (1.0 - lip) * iceRoad;
  diffuseColor.rgb = mix(diffuseColor.rgb, uLine, edgeL * 0.95);
  diffuseColor.rgb = mix(diffuseColor.rgb, uDash, dash * 0.92);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.75, 0.4), mark);
  top = max(top, max(wr, max(edgeL, max(dash, mark))));
  diffuseColor.a = clamp(gl_FrontFacing ? top : under, 0.0, 1.0);
  totalEmissiveRadiance += diffuseColor.rgb * (gl_FrontFacing ? 0.05 : 0.5) + (uLine * edgeL + uDash * dash) * 0.4 + vec3(2.4, 1.5, 0.7) * mark;
}`;

/** Default look (Solstice Circuit). Other worlds pass their own via ctx.theme — see world/themes.js. */
export const TRACK_LOOK = {
  pipeFill: 0.09, // (light topped up on the road inside a closed pipe; a world that wants its pipes darker says so in its own `look`)
  pipeField: false, // (true: the pipes' glass is a tinted moving field, for pipes that stand in open sky)
  asphalt: '#9a8f86',
  wear: '40,34,32',
  kerb: ['#f4ecde', '#ff6a1f'],
  edge: '#fff6ea',
  dash: '#fff3e3',
  centre: '#ffb14a',
  shell: 0xf2e6d8,
  shellRough: 0.38,
  shellMetal: 0.15,
  cream: [0.95, 0.89, 0.8],
  dark: [0.2, 0.17, 0.19],
  accent: [1.0, 0.42, 0.12],
  belly: [0.42, 0.36, 0.4],
  glass: 0x9fe8ff,
  gate: 0x2a2530,
  ice: 0xa8e4ff,
  glow: { base: [3.2, 1.25, 0.22], magnet: [0.25, 2.0, 2.6], launch: [3.4, 0.5, 1.6], pad: [0.25, 2.0, 2.6], white: [2.4, 2.2, 1.9] },
};

// ── procedural textures ────────────────────────────────────────────────────
const ROAD_TEX = new Map();
/** A look's road textures. Painting them is the slowest single job in building a circuit, so each look is painted once and kept. */
export function roadTextures(maxAniso, th) {
  const key = JSON.stringify([maxAniso, th]);
  if (!ROAD_TEX.has(key)) ROAD_TEX.set(key, paintRoadTextures(maxAniso, th));
  return ROAD_TEX.get(key);
}
/** Paint a theme's road textures ahead of need (behind the first loading screen), so no later build has to stop for it. */
export function warmRoad(maxAniso, theme, device = null) {
  const tex = roadTextures(maxAniso, { ...TRACK_LOOK, ...(theme || {}) });
  if (device) for (const t of Object.values(tex)) if (t && t.isTexture) device.upload(t); // (render/device/Device.js)
}
/** Wrap what the painter made (canvases, or the bitmaps a worker sent back, which arrive already turned the way the GPU wants them). */
function roadTexSet(maxAniso, made) {
  const tex = (img, srgb) => {
    const t = new CanvasTexture(img);
    t.wrapS = t.wrapT = RepeatWrapping;
    t.anisotropy = maxAniso;
    t.minFilter = LinearMipmapLinearFilter;
    t.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
    return t;
  };
  return { map: tex(made.alb, true), roughnessMap: tex(made.rgh, false), normalMap: tex(made.nrm, false) };
}
function paintRoadTextures(maxAniso, th) {
  return roadTexSet(maxAniso, paintRoadCanvases(th));
}
/**
 * Have a look's road textures painted BEFORE its road is built, on a worker thread where there is one: a generator to `yield*`
 * from a build, which goes on yielding until they are in (the game draws meanwhile), after which `roadTextures` finds them made.
 */
export function* roadTexturesReady(maxAniso, theme) {
  const th = { ...TRACK_LOOK, ...(theme || {}) },
    key = JSON.stringify([maxAniso, th]);
  if (ROAD_TEX.has(key)) return;
  const made = yield* awaitJob('roadPaint', { th });
  if (!ROAD_TEX.has(key)) ROAD_TEX.set(key, roadTexSet(maxAniso, made));
}

// ── the ground of an open area ─────────────────────────────────────────────
// (the road's asphalt with nothing painted on it: render/RoadPaint.js `paintRoadPlain`, drawn by `roadOpen` below. Made only for a
//  circuit that has such a place, once for each asphalt and kept, as the road's own textures are.)
const ROAD_PLAIN = new Map();
const plainKey = (maxAniso, th) => maxAniso + ':' + th.asphalt;
function roadPlainSet(maxAniso, bytes) {
  const t = new DataTexture(new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.length), 1024, 1024, RGBAFormat, UnsignedByteType);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = maxAniso;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.colorSpace = SRGBColorSpace; // (the colour; the fourth channel, how rough, is kept as it is)
  t.needsUpdate = true;
  return t;
}
/** A look's open ground (painted here and now if nobody had it painted ahead: `roadPlainReady`). */
export function roadPlainTexture(maxAniso, th) {
  const key = plainKey(maxAniso, th);
  if (!ROAD_PLAIN.has(key)) ROAD_PLAIN.set(key, roadPlainSet(maxAniso, paintRoadPlain(th)));
  return ROAD_PLAIN.get(key);
}
/**
 * Could this circuit have open ground (a flat stretch of road, its own or a route's, more than 48 m across)? A quick look at the
 * road alone, for whoever is about to build it: a yes that turns out wrong costs a third of a second of a worker thread's
 * time, a no that turns out wrong the same on the page. The road builder itself decides row by row (`_plainRows`).
 */
export function roadMayNeedPlain(track) {
  for (const t of [track, ...(track.routes || [])]) {
    if (t.hidden) continue;
    for (let i = 0; i < t.count; i++)
      if (t.halfWidth[i] > OPEN_W && !(t.kc[i] > 1e-4) && t.flags[i] & FLAG.SURFACE && !(t.flags[i] & (FLAG.ICE | FLAG.RIVER))) return true;
  }
  return false;
}
/** Have a look's open ground painted BEFORE its road is built, on a worker thread where there is one (as `roadTexturesReady`). */
export function* roadPlainReady(maxAniso, theme) {
  const th = { ...TRACK_LOOK, ...(theme || {}) },
    key = plainKey(maxAniso, th);
  if (ROAD_PLAIN.has(key)) return;
  const bytes = yield* awaitJob('roadPlain', { th: { asphalt: th.asphalt } });
  if (!ROAD_PLAIN.has(key)) ROAD_PLAIN.set(key, roadPlainSet(maxAniso, bytes));
}

const PAD_VERT = /* glsl */ `
attribute vec3 color;
attribute vec2 pk;
varying vec2 vUv; varying vec3 vColor; varying vec2 vK;
void main() { vUv = uv; vColor = color; vK = pk; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
// pk.x: how far along the pad (0 at its start, 1 at its end); pk.y: 0 on a road, 1 where it lies on water, 2 on the glass of a
// pipe, and 3 more than that for a launch runway.
// On a road it is light laid into the surface: chevrons, a line down each edge, and the ends faded into the asphalt (a hard-cut
// end was a rectangle of light lying on the road). On water it is a row of jets under the surface: no solid edge lines (they
// were what made it a pink-framed slab), a lamp at each nozzle down both sides, and chevrons that ripple with the current.
const PAD_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv; varying vec3 vColor; varying vec2 vK;
uniform float uTime;
void main() {
  float ln = step(2.5, vK.y), kind = vK.y - 3.0 * ln;
  float x = abs(vUv.x - 0.5) * 2.0, gl = step(1.5, kind), wet = min(kind, 1.0) * (1.0 - gl);
  float wob = wet * 0.06 * sin(vUv.y * 0.9 - uTime * 6.0 + vUv.x * 7.0);
  float v = vUv.y * 0.22 + x * 0.55 - uTime * 3.2 + wob;      // + x: the point of each chevron leads, in the direction of travel
  float chev = smoothstep(0.50, 0.58, fract(v)) * smoothstep(0.98, 0.90, fract(v));
  float edge = smoothstep(0.80, 1.0, x);
  float pulse = 0.65 + 0.35 * sin(uTime * 9.0 - vUv.y * 0.35);
  float lamp = smoothstep(0.78, 0.86, x) * smoothstep(0.97, 0.9, x) * smoothstep(0.22, 0.08, abs(fract(vUv.y * 0.42) - 0.5)) * (0.8 + 0.2 * sin(uTime * 11.0 + vUv.y));
  // (on a road: each chevron an outline of light round a faint fill, and the edge a broken line. Whole bands of the pad's colour
  //  at full strength were a teal sheet filling the bottom of the frame as the car ran over (STARFALL-H1): from the seat the eye
  //  needs the shape, not the area.)
  float fv = fract(v);
  float rim = smoothstep(0.50, 0.53, fv) * smoothstep(0.585, 0.555, fv) + smoothstep(0.885, 0.915, fv) * smoothstep(0.98, 0.95, fv);
  float dash = step(0.45, fract(vUv.y * 0.3));
  // (THE OWNER, after round 13: "boost pads used to be bright but they are weirdly dark now". Round 13 had cut a road pad to
  //  thin outlines at a third of its light, which left a dark grating with a few faint dashes. A road pad is BRIGHT: whole
  //  chevron bands of its colour, pulsing, and a line of light down each edge, as it was before. rim and dash sharpen the
  //  shape inside the bands; they no longer replace them.)
  float dry = (chev * (0.82 + 0.18 * rim)) * (1.0 - edge * 0.6) * pulse + edge * (0.7 + 0.2 * dash);
  float thin0 = smoothstep(0.60, 0.65, fract(v)) * smoothstep(0.86, 0.80, fract(v));
  // a launch runway is the road's whole width: a solid line down each side and broad chevrons made it a glowing sheet. Studs
  // down both sides, slimmer chevrons, and a soft fall-off to the kerbs.
  // (and its edges are no longer light at all: at speed a stud every two metres blurred into a hot band down each side, the
  //  'glowing rectangles' of SOL-G2. The edges are steel plates with lamps set in them now, geometry: see _buildPads. The
  //  chevrons keep to the middle, and are half as bright.)
  float thin = thin0;
  // (under water the light is soft: a broad haze of each chevron round a fine bright core, and the nozzle lamps stronger)
  float haze = smoothstep(0.30, 0.62, fract(v)) * smoothstep(1.0, 0.72, fract(v));
  // (N6: thin cores read as pale stripes on the water and the lamps were lost: the chevrons are broad soft bands of the pad's
  //  colour now, and the nozzle lamps larger and brighter)
  float lampW = smoothstep(0.70, 0.80, x) * smoothstep(0.99, 0.9, x) * smoothstep(0.3, 0.1, abs(fract(vUv.y * 0.42) - 0.5)) * (0.8 + 0.2 * sin(uTime * 11.0 + vUv.y));
  float sea = (chev * 0.42 + haze * 0.3) * (1.0 - edge) * (0.55 + 0.45 * pulse) + lampW * 3.4;
  // (a launch runway on the river is the whole channel: its nozzle lamps down both banks made two white streaks along the water
  //  under the gates (RAPIDS-G7). Soft chevrons in the middle of the channel only.)
  sea = mix(sea, (chev * 0.3 + haze * 0.18) * smoothstep(0.66, 0.45, x) * (0.55 + 0.45 * pulse), ln);
  // on the glass of a pipe: no sheet of light across it, only its lamps and the faint outline of its chevrons in the glass
  float glass = lamp * 1.1 + thin * (1.0 - edge) * 0.3;
  // (ON THE GLASS OF A PIPE A PAD IS THE SAME BRIGHT LIGHT AS ON A ROAD. It was lamps and a faint outline there; the owner, in The
  //  Barrel: "the boost on the ceiling seems dark still". One look for every pad.)
  float a = mix(dry, sea, wet) + 0.0 * glass;
  // (on a road its light stays well under clipping: the pad colour is HDR, 2-2.6 in its brightest channel, and a lit line of it
  //  under the car smeared in the motion blur into a flat cyan slab, the brightest thing in the frame: SOLSTICE-H2/STARFALL-H1)
  // (a launch runway: the same light as a pad, at full strength, as it was. The owner, of the old game's: "brighter then current")
  a *= smoothstep(0.0, 0.03, vUv.x) * smoothstep(1.0, 0.97, vUv.x);
  a *= smoothstep(0.0, 0.07, vK.x) * smoothstep(1.0, 0.93, vK.x);
  gl_FragColor = vec4(vColor * a, a);
}
`;
// What lies under a pad that is on water: the dark of deeper water over the jets, stirred by them, feathered into the river
// at its sides and ends (a hard-edged dark mat lay on the river like a slab). On the glass of a pipe it is a plate (hard-edged).
const PADMAT_VERT = /* glsl */ `
attribute vec3 aux;
varying vec3 vA;
void main() { vA = aux; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const PADMAT_FRAG = /* glsl */ `
precision highp float;
varying vec3 vA;
uniform float uTime;
void main() {
  float x = abs(vA.x - 0.5) * 2.0, hard = vA.z, f = vA.y;
  float soft = smoothstep(1.0, 0.55, x) * smoothstep(0.0, 0.12, f) * smoothstep(1.0, 0.88, f);
  float a = mix(soft * 0.72, 0.8, hard);
  float stir = 0.5 + 0.5 * sin(f * 61.0 - uTime * 9.0 + sin(vA.x * 19.0) * 1.7) * sin(vA.x * 31.0 + f * 7.0);
  vec3 c = mix(vec3(0.004, 0.05, 0.06), vec3(0.02, 0.12, 0.13), stir * (1.0 - hard) * 0.7);
  gl_FragColor = vec4(mix(c, vec3(0.012, 0.086, 0.102), hard), a);
}
`;

/**
 * Where a point of the lap is in the river's own coordinates: metres along the lap, counted backwards from the place the
 * current turns round. Water always runs towards smaller numbers. `look.flip` is [feature name, samples from its start]:
 * before it the river runs against the lap (down from there to the start line), after it with the lap. A road and the
 * river beside it both use this, which is what makes them one river.
 */
export function riverCoord(track, look) {
  const f = look && look.flip ? featureOf(track, look.flip[0]) : null,
    uFlip = f ? f.u0 + (look.flip[1] || 0) : Infinity,
    n = track.count;
  return (u) => (((u % n) + n) % n < uFlip && u < n ? u : -u) * track.ds;
}
/**
 * THE ROAD'S OWN LIGHT. Where nothing else lights the road (a rock tube in space, the dark side of a hull), it was all but black:
 * dark asphalt (5 % of the light back on Dreadnought) under next to no light, the car's lamp a white pool a few metres long and
 * nothing beyond it (DRE-G1). Now the line of light along each rail crown throws its light across the road, strongest at the
 * kerbs, and a little fill reaches the middle, the way a lit gallery is lit. It is light like any other, added to what falls on the
 * road, so it counts only where the road is dark: under the sun or the floodlights it is a few per cent and cannot be seen.
 * Put on as the stones are (render/RoadDetail.js), on top of them, and put back after the shadow system has been rebuilt.
 */
const ROAD_SPILL = [0.06, 0.028];
const SPILL = { value: [0.06, 0.028, 1.0] }; // (light at the kerbs, fill across, on: settled on the card r13)
// (IN A PIPE: the light the pipe gives the road. A road inside a glass tube lit all round (Wake's Blue Room, in the ice) was a
//  black strip in a bright tube, for the glowing ice lights nothing. In a closed pipe the road is topped up to a further level, in
//  the glass's colour: `aPipe` on the road, 0 outside, 1 where the pipe is shut. rgb, level.)
// (DOWN TO A THIRD, 14 December. This top-up is why the road in Solstice's Barrel was a pale blue-grey and not night-dark: the
//  owner, "the road is much lighter oddly", "could that tunnel just feel darker", "a general ambient brightness is lazy and
//  terrible game design". It was put in for one pipe in the ice and applied to every pipe on every circuit. 0.03: a
//  trace of the glass's colour on the road, and the rest of the light is the rings', the pads' and the headlamps'.)
const PIPE = { value: [0.62, 0.9, 1.0, 0.03] }; // (0.16 as first tuned in Wake's Blue Room washed the road pale in Dreadnought's dark Borehole: one level serves both)
function roadSpill(mat, ctx) {
  const ours = (sh) => {
    sh.uniforms.uSpill = SPILL;
    sh.uniforms.uPipe = PIPE;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aPipe;\nvarying float vPipe;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vPipe = aPipe;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uSpill;\nuniform vec4 uPipe;\nvarying float vPipe;')
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
      {
        float ex = max(${(ROAD_TILE * 0.5 - 0.3).toFixed(2)} - abs(vRoadM.x - ${(ROAD_TILE * 0.5).toFixed(2)}), 0.0);
        float spill = exp(-ex / 2.6) + 0.4 * exp(-ex / 8.0);
        // (IT FILLS UP TO A LEVEL, IT DOES NOT MULTIPLY. As first written it added 0.9 to 4.8 times the road's own colour
        //  wherever the road was dim: right on Dreadnought's 5 % asphalt, and on Solstice's pale road at nightfall the whole
        //  deck and the canyon run came out near white, the night the owner chose for that circuit gone (seen on his card,
        //  13 December, against the build before). Now the light it gives back is a set brightness, the same on any road:
        //  what the road already gives back is topped up to it and no further.)
        //  (AND IT KEEPS THE SURFACE. Topping every pixel up to one brightness also evened out every pixel: stones, wear, patches
        //  and joints all came to the same grey, a flat road (r13). Now it is LIGHT that is topped up: what each pixel would need
        //  for the road round it, on average, to give back that level; each pixel then gives back its own share of that light, so
        //  the darker stones stay darker and the lines stay brighter. The road round it is the road's picture seen much smaller.)
        const vec3 LUM = vec3(0.299, 0.587, 0.114);
        float alb = max(dot(diffuseColor.rgb, LUM), 0.02);
        float ref = alb;
        #ifdef USE_MAP
          ref = max(dot(texture2D(map, vMapUv, 5.0).rgb * diffuse, LUM), 0.02);
        #endif
        float lit = dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, LUM) / alb;
        float want = (uSpill.x * spill + uSpill.y) * uSpill.z + vPipe * uPipe.w;
        vec3 tone = mix(vec3(1.0, 0.92, 0.82), uPipe.rgb, clamp(vPipe * 1.5, 0.0, 1.0));
        reflectedLight.indirectDiffuse += diffuseColor.rgb * tone * max(want / ref - lit, 0.0);
      }`,
      );
  };
  const install = () => {
    const d = Object.getOwnPropertyDescriptor(mat, 'onBeforeCompile');
    if (d && d.get && d.get === mat.userData.spillGet) return;
    const below = d && d.get ? d : { get: () => (d ? d.value : null), set: () => {} };
    const get = () => (sh, r) => {
      const f = below.get();
      if (f) f(sh, r);
      ours(sh);
    };
    mat.userData.spillGet = get;
    Object.defineProperty(mat, 'onBeforeCompile', { configurable: true, get, set: (f) => below.set(f) });
    mat.needsUpdate = true;
  };
  install();
  if (ctx.rehooks) {
    // (one hook for both, in order, under the one name the material is forgotten by: Graphics.unregister)
    const prev = mat.userData.rehook;
    if (prev) ctx.rehooks.delete(prev);
    const both = () => {
      if (prev) prev();
      install();
    };
    ctx.rehooks.add(both);
    mat.userData.rehook = both;
  }
  const key = mat.customProgramCacheKey;
  mat.customProgramCacheKey = () => key.call(mat) + ':spill';
  return mat;
}

/**
 * THE GROUND OF AN OPEN AREA, AT ITS TRUE SIZE. The painted road is a picture eighteen metres across: kerb, edge line, three
 * rubbered-in lanes, edge line, kerb. A road of another width keeps the kerbs their size and stretches the middle to fit,
 * which is right for a road (26 m of it is the picture stretched by a half). An open area was given 3.1 m of that picture,
 * mirrored about the centre, for its whole half width: at Solstice's Lantern Parade (92 m) it was stretched 14 times
 * sideways, in the Deeps' market (160 m) 25 times. Its speckle became streaks across the road, its tyre marks, which wander
 * a third of a metre, became waves ten metres wide, and the stones laid over it up close (render/RoadDetail.js, the same
 * coordinate) were smeared the same way. The owner: "does the ground in the market seem kinda stetched? maybe it is just a
 * different texture just the texture change is subtle and doesn't feel fully intentional"; "why does the road here have
 * squiggles?". And at the row where the road passed 48 m the two ways of mapping met in one row of quads: a dark smear
 * straight across the road on the way in and on the way out.
 *
 * Now the rows of an open area, and the rows that lead into and out of one, are drawn with this material (the road's own, with
 * these lines added; every other row of every road keeps the road's material and its numbers, untouched). Its `uv` is the
 * ground itself: metres across from the centre line and metres along the lap, over ROAD_TILE, the same both ways, whatever
 * the width and however fast it changes. What is laid on it:
 *   - THE OPEN GROUND (`uRoadPlain`, render/RoadPaint.js `paintRoadPlain`): the road's asphalt with nothing painted on it,
 *     which repeats both ways without a seam. No mirror at the centre, no lanes, no lines along it, no joints across it.
 *     So that eighteen metres of it is not seen over and over across a place 160 m by 800, the same picture seen from much
 *     further off (65 m to the repeat, turned) lightens and darkens it in patches twenty metres and more across.
 *   - THE PAINTED ROAD (`aLane.x` across, the same metres along), where it is still wanted: all of it on the kerb and the edge
 *     line (the outer 1.07 m, at their true size and in their place, as on any road; not where another road joins that edge), and
 *     inside them by how much of a ROAD the row still is: `aLane.y`, 0 where the road is no wider than an ordinary road, 1 where
 *     it is an open area. On the way in, the lanes and joints fade out as the road widens, and the ground fades in under them.
 * The stones up close are RoadDetail's own, at true size now because `uv` is. The road's own light (`roadSpill`) is given what
 * it was given before (`aLane.w`), so an open area is lit as it was. Put on after the stones and the spill, and put back with them.
 */
function roadOpen(mat, ctx, plain) {
  const T = (1 / ROAD_TILE).toFixed(6);
  const ours = (sh) => {
    sh.uniforms.uRoadPlain = { value: plain };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aLane;\nvarying vec4 vLane;\nvarying vec2 vOpenM;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n  vLane = aLane;\n  vOpenM = uv * ${ROAD_TILE.toFixed(1)};`);
    // (the stones up close, RoadDetail's: on the way in they go from the painted road's coordinate to the ground's with the
    //  lanes, so they are the road's own stones where this material meets the road's, and true size on open ground)
    const stones = `vRoadM = uv * ${ROAD_TILE.toFixed(1)};`;
    if (!sh.vertexShader.includes(stones)) console.warn('roadOpen: not found in the road shader: ' + stones);
    sh.vertexShader = sh.vertexShader.replace(stones, `vRoadM = mix(vec2(aLane.x, uv.y), uv, aLane.y) * ${ROAD_TILE.toFixed(1)};`);
    const swap = (from, to) => {
      // (a line of another hook's that this one rewrites: if that hook is ever reworded, say so rather than draw the old thing)
      if (!sh.fragmentShader.includes(from)) console.warn('roadOpen: not found in the road shader: ' + from);
      sh.fragmentShader = sh.fragmentShader.replace(from, to);
    };
    swap(
      '#include <common>',
      `#include <common>
      uniform sampler2D uRoadPlain;
      varying vec4 vLane;
      varying vec2 vOpenM;
      vec4 gOpenPlain; vec2 gOpenUv, gOpenDx, gOpenDy; float gOpenK, gOpenNx;`,
    );
    swap(
      '#include <map_fragment>',
      `{
        vec2 gp = vOpenM * ${T};                                   // the ground: metres across and along, the same both ways
        gOpenUv = vec2(vLane.x, gp.y);                             // the painted road: its own across, the same along
        gOpenDx = dFdx(gOpenUv);
        gOpenDy = dFdy(gOpenUv);
        // how much of the painted road: all of it out to the inner side of the edge line, then by how much of a road this is
        gOpenK = max(1.0 - smoothstep(1.07, 1.3, vLane.z), 1.0 - vLane.y);
        // (the painted road's bumps lean less across where its picture is stretched across: as the road's own material has them)
        gOpenNx = clamp(length(vec2(gOpenDx.x, gOpenDy.x)) / max(length(vec2(dFdx(gp.x), dFdy(gp.x))), 1e-9), 0.0, 1.0);
        gOpenPlain = texture2D(uRoadPlain, gp);
        // the same ground from far off, turned: patches of lighter and darker over tens of metres (its fine grain left out)
        vec2 mp = vec2(gp.x * 0.829 + gp.y * 0.559, gp.y * 0.829 - gp.x * 0.559) * 0.2771 + vec2(0.37, 0.61);
        vec2 mdx = dFdx(mp) * 1024.0, mdy = dFdy(mp) * 1024.0;
        float ml = max(4.5, 0.5 * log2(max(max(dot(mdx, mdx), dot(mdy, mdy)), 1e-12)));
        vec3 far = textureLod(uRoadPlain, mp, ml).rgb, mean = textureLod(uRoadPlain, mp, 10.0).rgb;
        gOpenPlain.rgb *= mix(vec3(1.0), clamp(far / max(mean, vec3(1e-4)), 0.6, 1.6), 0.8 * vLane.y);
      }
      #ifdef USE_MAP
      {
        vec3 ground = gOpenPlain.rgb;
        if (gOpenK > 0.002) ground = mix(ground, textureGrad(map, gOpenUv, gOpenDx, gOpenDy).rgb, gOpenK);
        diffuseColor.rgb *= ground;
      }
      #endif`,
    );
    swap(
      '#include <roughnessmap_fragment>',
      `float roughnessFactor = roughness;
      #ifdef USE_ROUGHNESSMAP
      {
        float rp = gOpenPlain.a;                                   // (the open ground's roughness rides in its picture's fourth channel)
        if (gOpenK > 0.002) rp = mix(rp, textureGrad(roughnessMap, gOpenUv, gOpenDx, gOpenDy).g, gOpenK);
        roughnessFactor *= rp;
      }
      #endif`,
    );
    // (the bumps: the road's own bump picture has no paint in it and repeats both ways, so the ground takes it at true size)
    swap(
      'void main() {',
      `#ifdef USE_NORMALMAP_TANGENTSPACE
      vec4 openBumps() {
        vec4 n = texture2D(normalMap, vNormalMapUv);
        if (gOpenK > 0.002) {
          vec4 r = textureGrad(normalMap, gOpenUv, gOpenDx, gOpenDy);
          r.x = 0.5 + (r.x - 0.5) * gOpenNx;
          n = mix(n, r, gOpenK);
        }
        return n;
      }
      #endif
      void main() {`,
    );
    swap('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', 'vec3 mapN = openBumps().xyz * 2.0 - 1.0;');
    // (the road's own light: how far from the kerb it counts this point to be, and the road round it seen much smaller)
    swap(`abs(vRoadM.x - ${(ROAD_TILE * 0.5).toFixed(2)})`, 'vLane.w');
    swap('texture2D(map, vMapUv, 5.0).rgb', 'mix(texture2D(uRoadPlain, vMapUv, 5.0).rgb, texture2D(map, gOpenUv, 5.0).rgb, gOpenK)');
  };
  const install = () => {
    const d = Object.getOwnPropertyDescriptor(mat, 'onBeforeCompile');
    const below = d && d.get ? d : { get: () => (d ? d.value : null), set: () => {} };
    const get = () => (sh, r) => {
      const f = below.get();
      if (f) f(sh, r);
      ours(sh);
    };
    mat.userData.openGet = get;
    Object.defineProperty(mat, 'onBeforeCompile', { configurable: true, get, set: (f) => below.set(f) });
    mat.needsUpdate = true;
  };
  install();
  if (ctx.rehooks) {
    // (one hook for all three, in order, under the one name the material is forgotten by. If ours is still on top, nothing below it
    //  was taken off either, and the spill's own test, which looks for ITSELF on top, must not be asked: it would go on twice.)
    const prev = mat.userData.rehook;
    if (prev) ctx.rehooks.delete(prev);
    const all = () => {
      const d = Object.getOwnPropertyDescriptor(mat, 'onBeforeCompile');
      if (d && d.get && d.get === mat.userData.openGet) return;
      if (prev) prev();
      install();
    };
    ctx.rehooks.add(all);
    mat.userData.rehook = all;
  }
  const key = mat.customProgramCacheKey;
  mat.customProgramCacheKey = () => key.call(mat) + ':open';
  return mat;
}

/**
 * THE SHELL'S PLATING. The deck's flanks and belly were flat vertex colour: round a loop, a band in the sky with nothing on it
 * (SOL-G4). Where the shell carries `aPan` (metres across, metres along, 1) it is drawn as plated steel: panels 1.5 m across
 * and 2.4 m along, each its own tone, dark seams between them and a row of rivet heads along each seam across; all of it fades
 * out with distance before it can shimmer. Put on, and put back after the shadow system's own hook, as roadSpill is.
 */
function shellPlating(mat, ctx) {
  const ours = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aPan;\nvarying vec3 vPan;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vPan = aPan;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPan;')
      // (a rail's inner face is painted steel, dull: in a shell of polished metal (Starfall) it threw the whole sky back and
      //  was one pale slab beside the car down the lattice straight, STARFALL-H11)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  if (vPan.z > 2.5) metalnessFactor = min(metalnessFactor, 0.2);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  if (vPan.z > 2.5) roughnessFactor = max(roughnessFactor, 0.62);')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      if (vPan.z > 2.5) {
        // A RAIL'S INNER FACE (RAPIDS, the vertical climb at Skyfall: 0.9 m of plain tan at eye height, run flat to the horizon).
        // It is built as a crash rail is: a rolled cap along the top with its shadow line under it, a dark kick strip at the
        // road with the grime of the spray above it, panels 2.4 m long with their joints, and a post every 4.8 m with two
        // bolts. The bands run along the view and last out to the horizon; the joints and posts fade before they can shimmer.
        float rh = vPan.z - 3.0, y = vPan.x, al = vPan.y;
        if (rh > 0.2) {
          float fy = max(fwidth(y), 0.002), fa = max(fwidth(al), 0.002);
          float cap = smoothstep(rh - 0.075 - fy, rh - 0.075 + fy, y);
          float capShade = smoothstep(rh - 0.115 - fy, rh - 0.115 + fy, y) * (1.0 - cap);
          float kick = 1.0 - smoothstep(0.15 - fy, 0.15 + fy, y);
          float kickLip = (1.0 - smoothstep(0.0, 0.012 + fy, abs(y - 0.158))) * (1.0 - kick);
          float grime = (1.0 - smoothstep(0.16, 0.42, y)) * (1.0 - kick);
          float pid = fract(sin(floor(al / 2.4) * 12.9898) * 43758.5453);
          float fJ = 1.0 - smoothstep(0.03, 0.16, fa);
          float dj = min(fract(al / 2.4), 1.0 - fract(al / 2.4)) * 2.4;
          float joint = (1.0 - smoothstep(0.01 + fa * 0.5, 0.018 + fa, dj)) * fJ * (1.0 - cap);
          float fP = 1.0 - smoothstep(0.06, 0.3, fa);
          float dp = abs(fract(al / 4.8 + 0.25) - 0.5) * 4.8;               // metres from the post's middle
          float post = (1.0 - smoothstep(0.09, 0.09 + fa, dp)) * fP * (1.0 - cap) * (1.0 - kick);
          float postEdge = (1.0 - smoothstep(0.0, 0.012 + fa * 0.5, abs(dp - 0.09))) * fP * (1.0 - cap);
          vec2 bq = vec2(dp, min(abs(y - 0.26), abs(y - (rh - 0.2))));
          float bolt = (1.0 - smoothstep(0.016, 0.026, length(bq))) * fP;
          float k = (0.95 + 0.1 * pid) * (1.0 - 0.2 * grime);
          k *= mix(1.0, 1.3, cap) * (1.0 - 0.5 * capShade) * mix(1.0, 0.36, kick) * (1.0 + 0.3 * kickLip);
          k *= (1.0 - 0.55 * joint) * mix(1.0, 0.82, post) * (1.0 - 0.45 * postEdge) * (1.0 + 0.45 * bolt);
          // (the space circuits' polished shells, Starfall and the Dreadnought: a pale face in full sun against black space was
          //  the brightest thing in view, STARFALL-H11. Their rails' faces are a darker paint.)
          if (metalness > 0.4) k *= 0.42;
          diffuseColor.rgb *= k;
        }
      } else if (vPan.z > 0.5) {
        vec2 q = vec2(vPan.x / 1.5, vPan.y / 2.4);
        vec2 f = fract(q), fw = fwidth(q);
        // (gone before a panel is thirty pixels long: seen from the turn below, the seams of a corkscrew's underside came
        //  together into a fan of dark stripes, WAKE-H13; up close every seam and rivet is still there)
        float fade = clamp(1.0 - max(fw.x, fw.y) * 30.0, 0.0, 1.0);
        vec2 d = min(f, 1.0 - f) * vec2(1.5, 2.4);                       // metres to the nearest seam
        vec2 sw = max(fw * vec2(1.5, 2.4) * 0.75, vec2(0.012));
        float seam = max(1.0 - smoothstep(sw.x * 0.5, sw.x, d.x), 1.0 - smoothstep(sw.y * 0.5, sw.y, d.y));
        float id = fract(sin(dot(floor(q), vec2(12.9898, 78.233))) * 43758.5453);
        vec2 rq = vec2((fract(vPan.x / 0.2) - 0.5) * 0.2, d.y - 0.06);
        float rivet = 1.0 - smoothstep(0.008, 0.016, length(rq));
        diffuseColor.rgb *= mix(1.0, (0.9 + 0.16 * id) * (1.0 - 0.45 * seam) * (1.0 + 0.5 * rivet), fade);
        if (vPan.z > 1.5) {
          // AN UNDERSIDE SHOWN TO THE WORLD (TrackMesh: the belly of a loop, a corkscrew, a wall): the deck's BAYS as well, 8 m
          // along between the frames (the ribs below stand every 8 m) and 2.6 m across, each plate a little its own tone, and in one
          // bay in two a lighter access cover with its seam. (No soot along the frames and only a faint tone from bay to bay:
          // seen from the turn below a corkscrew, anything that follows the frames is a fan of stripes, WAKE-H13.) These are large enough to last out to a
          // loop seen from the road ahead, where the fine seams above have long gone (STARFALL-H7).
          vec2 qb = vec2((vPan.x + 0.95) / 2.6 + 0.5, vPan.y / 8.0);
          vec2 fb = fract(qb), fwb = fwidth(qb);
          float fadeB = clamp(1.0 - max(fwb.x, fwb.y) * 14.0, 0.0, 1.0);
          float bid = fract(sin(dot(floor(qb), vec2(41.31, 17.77))) * 23421.631);
          vec2 hp = (fb - 0.5) * vec2(2.6, 8.0);                            // metres from the bay's middle
          vec2 dh = abs(hp) - vec2(0.55, 0.8);
          float box = max(dh.x, dh.y);                                       // (below 0: on the cover)
          float hw = max(max(fwb.x * 2.6, fwb.y * 8.0) * 0.8, 0.02);
          float hatch = step(0.5, fract(bid * 7.13 + 0.37));
          float hSeam = hatch * (1.0 - smoothstep(hw * 0.5, hw, abs(box)));
          float hFace = hatch * (1.0 - smoothstep(-hw, 0.0, box));
          diffuseColor.rgb *= mix(1.0, (0.92 + 0.16 * bid) * (1.0 + 0.8 * hFace) * (1.0 - 0.65 * hSeam), fadeB);
        }
      }`,
      );
  };
  const install = () => {
    const d = Object.getOwnPropertyDescriptor(mat, 'onBeforeCompile');
    if (d && d.get && d.get === mat.userData.plateGet) return;
    const below = d && d.get ? d : { get: () => (d ? d.value : null), set: () => {} };
    const get = () => (sh, r) => {
      const f = below.get();
      if (f) f(sh, r);
      ours(sh);
    };
    mat.userData.plateGet = get;
    Object.defineProperty(mat, 'onBeforeCompile', { configurable: true, get, set: (f) => below.set(f) });
    mat.needsUpdate = true;
  };
  install();
  if (ctx.rehooks) {
    const prev = mat.userData.rehook;
    if (prev) ctx.rehooks.delete(prev);
    const both = () => {
      if (prev) prev();
      install();
    };
    ctx.rehooks.add(both);
    mat.userData.rehook = both;
  }
  const key = mat.customProgramCacheKey;
  mat.customProgramCacheKey = () => key.call(mat) + ':plate';
  return mat;
}

/**
 * THE GLASS OF A PIPE. It was one even film of the glass colour at a sixth: from inside, a flat tint over everything outside
 * (Wake's Blue Room: the dressed ice behind it hardly showed, WAK-R3). Glass is clear where it is looked through and shows
 * itself where it is seen edge on, and at its seams: so it is nearly clear face on, it gathers reflection and colour toward
 * the grazing angle (a fresnel term), and along the line where it meets the road there is a band of frost a metre and a half
 * wide, frayed, brightest at the seam, so the edge of the road still reads. Faint frost streaks drift along it between.
 * `gm` on the glass is metres from that seam (TrackMesh._buildChunkSteps).
 */
const GLASS_T = { value: 0 }; // (the field on a pipe's glass moves: `glassLook`)
function glassLook(mat, ctx, field = false) {
  const ours = (sh) => {
    sh.uniforms.uGlassT = GLASS_T;
    sh.uniforms.uGlassField = { value: field ? 1 : 0 };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float gm;\nvarying float vGm;\nvarying vec2 vGuv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vGm = gm;\n  vGuv = uv;');
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying float vGm; varying vec2 vGuv; uniform float uGlassT; uniform float uGlassField;
float glH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float glN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(glH(i), glH(i + vec2(1.0, 0.0)), f.x), mix(glH(i + vec2(0.0, 1.0)), glH(i + vec2(1.0, 1.0)), f.x), f.y); }`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
      {
        float fres = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 3.0);
        float n1 = fract(sin(dot(floor(vec2(vGuv.x * 40.0, vGuv.y * 6.0)), vec2(12.9898, 78.233))) * 43758.5453);
        float edge = 1.0 - smoothstep(0.05, 1.5 + 0.6 * n1, vGm);
        float streak = smoothstep(0.82, 1.0, n1) * (1.0 - smoothstep(1.5, 6.0, vGm)) * 0.35;
        float frost = clamp(edge + streak, 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.94, 1.0), frost * 0.8);
        // (A FORCEFIELD. The owner: "could the walls be made to feel a bit more glass or forcfield instead of full transparent";
        //  of a staggered lattice tried first, "you made it feel liek brickwork with the grid"; then "I said forcefield or
        //  glass, just try harder". NO CELLS OF ANY KIND. Three things, all soft and all moving: energy drifting up the wall
        //  (two octaves of smooth noise, no edges in it); a band of light that climbs the wall every four or five seconds, as
        //  a shield does when it is scanned; and a rim that lights where the wall is seen at a glance. Nothing here can be
        //  not-a-number: no pow, no division, no normalize of nothing.)
        vec2 fp = vec2(vGm, vGuv.y * 18.0);
        float drift = glN(fp * 0.2 + vec2(-uGlassT * 0.9, uGlassT * 0.15)) * 0.6 + glN(fp * 0.52 + vec2(-uGlassT * 1.7, -uGlassT * 0.3)) * 0.4;
        float rip = smoothstep(0.48, 0.82, drift);
        float sw = fract(vGm / 18.0 - uGlassT * 0.22) - 0.5;
        float scan = exp(-sw * sw * 110.0);
        // (ONLY WHERE THE PIPE IS A FIELD, uGlassField: Solstice. The field was put on every glass pipe, and in Wake's Blue Room, a
        //  tube shut inside the berg, every line of sight from the seat meets the wall at a glance, where the field is
        //  thickest and glows: the owner, "weirdly super bright, from the outside it is translucent and I can see in, but
        //  from the inside it is solid opaque". Elsewhere the glass is as it was before that day: clear face on.)
        float body = (1.0 - frost) * uGlassField;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.62, 0.78), body * 0.85);
        diffuseColor.a = clamp(mix(0.035, 0.2, uGlassField) + mix(0.32, 0.4, uGlassField) * fres + mix(0.62, 0.55, uGlassField) * frost + body * (0.1 * rip + 0.16 * scan), 0.0, 0.92);
        totalEmissiveRadiance += mix(vec3(0.55, 0.8, 1.0) * (frost * 0.06 + fres * 0.02), vec3(0.25, 0.78, 1.0) * (frost * 0.06 + fres * 0.12 + body * (0.05 + rip * 0.1 + scan * 0.26)), uGlassField);
      }`,
      );
  };
  const install = () => {
    const d = Object.getOwnPropertyDescriptor(mat, 'onBeforeCompile');
    if (d && d.get && d.get === mat.userData.glassGet) return;
    const below = d && d.get ? d : { get: () => (d ? d.value : null), set: () => {} };
    const get = () => (sh, r) => {
      const f = below.get();
      if (f) f(sh, r);
      ours(sh);
    };
    mat.userData.glassGet = get;
    Object.defineProperty(mat, 'onBeforeCompile', { configurable: true, get, set: (f) => below.set(f) });
    mat.needsUpdate = true;
  };
  install();
  if (ctx.rehooks) {
    const prev = mat.userData.rehook;
    if (prev) ctx.rehooks.delete(prev);
    const both = () => {
      if (prev) prev();
      install();
    };
    ctx.rehooks.add(both);
    mat.userData.rehook = both;
  }
  const key = mat.customProgramCacheKey;
  mat.customProgramCacheKey = () => key.call(mat) + ':glass';
  return mat;
}

export class TrackMesh {
  /**
   * @param {import('../track/Track.js').Track} track
   * @param {{ register: (m: import('three').Material) => any, maxAnisotropy: number }} ctx
   */
  constructor(track, ctx, deferred = false, parent = null) {
    this.track = track;
    this.subs = [];
    this.group = new Group();
    this.group.name = 'track';
    const look = (this.look = { ...TRACK_LOOK, ...(ctx.theme || {}) });
    {
      const c = new Color(look.glass).lerp(new Color(1, 1, 1), 0.35); // (the pipe's light: the glass's colour, paler)
      PIPE.value[0] = c.r;
      PIPE.value[1] = c.g;
      PIPE.value[2] = c.b;
    }
    const gl = { ...TRACK_LOOK.glow, ...(look.glow || {}) };
    this.pal = {
      base: new Color(...gl.base),
      magnet: new Color(...gl.magnet),
      launch: new Color(...gl.launch),
      pad: new Color(...gl.pad),
      white: new Color(...gl.white),
    };
    this.chunks = [];
    this.lodDistance = 700;
    this._lodT = 0;
    this._ctx = ctx;
    if (parent) {
      // a route: the same road, drawn with the circuit's own materials
      for (const k of ['roadMat', 'shellMat', 'iceMat', 'glowMat', 'glassMat', 'padMat', 'riverMat', '_riverLook']) this[k] = parent[k];
      this._main = parent.track || track;
      this._parent = parent;
      // (a route may ask for its road in a colour of its own: `tint`, [r, g, b] times the circuit's, or a colour by name for a plain surface)
      if (track.tint) {
        this.roadMat = roadSpill(roadDetail(ctx.register(parent.roadMat.clone()), ctx), ctx);
        if (typeof track.tint === 'string') {
          // a colour by name: not a painted road at all (a roof, a deck). The road's grain, none of its paint
          this.roadMat.map = null;
          this.roadMat.color.set(track.tint);
        } else this.roadMat.color.setRGB(...track.tint);
      }
      return;
    }
    const tex = roadTextures(ctx.maxAnisotropy, look); // shared between builds: never disposed with the mesh

    this.roadMat = ctx.register(new MeshStandardMaterial({ ...tex, roughness: 1.0, metalness: 0.0, envMapIntensity: 1.0 }));
    this.roadMat.normalScale.set(0.55, 0.55);
    roadSpill(roadDetail(this.roadMat, ctx), ctx); // (its stones, up close: render/RoadDetail.js; its own light where it is dark)
    this.shellMat = shellPlating(
      ctx.register(new MeshStandardMaterial({ color: look.shell, roughness: look.shellRough, metalness: look.shellMetal, vertexColors: true })),
      ctx,
    );
    // black ice: the same painted road under a wet-glass glaze
    this.iceMat = ctx.register(new MeshStandardMaterial({ map: tex.map, color: look.ice, roughness: 0.07, metalness: 0.0, envMapIntensity: 2.2 }));
    this.glowMat = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    this.glassMat = ctx.register(
      new MeshPhysicalMaterial({
        color: look.glass,
        roughness: 0.06,
        metalness: 0.0,
        transparent: true,
        opacity: 0.16,
        side: DoubleSide,
        depthWrite: false,
        envMapIntensity: 1.6,
        specularIntensity: 1.0,
      }),
    );
    // (the tinted field is DECLARED by the world that wants it, `look.pipeField` in its own file: Solstice's, whose pipes stand in
    //  the open sky. A pipe shut inside ice or rock keeps clear glass: see glassLook. This line once asked the circuit its name,
    //  which the owner forbids in shared code: "section based logic is dumb ... would you edit the rule for that seciton and it
    //  fucks over every map?" A difference between circuits is a value in the circuit's own file.)
    glassLook(this.glassMat, ctx, !!look.pipeField);
    // a world whose road runs in a river: those rows are a strip of fast current lying on the river, fading out at its edges
    // (Its coordinates are metres across and metres along the lap, the same ones the river beside it is given by the scenery, so the
    // two are one sheet of water. `look.river.flip` names where the current turns round: see riverCoord.)
    if (look.river) {
      this.riverMat = waterMaterial({ ...look.river, metres: true, fade: 0, alpha: 1, bank: 0.16, fallAttr: true }, (this._riverTime = { value: 0 }));
      this._riverLook = look.river;
    }
    this.padMat = new ShaderMaterial({
      vertexShader: PAD_VERT,
      fragmentShader: PAD_FRAG,
      uniforms: { uTime: { value: 0 } },
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    if (!deferred) for (const _ of this.buildSteps()) void _;
  }
  /** The geometry, a piece at a time (one stretch of road per step), for building in the background. */
  *buildSteps() {
    yield* this._chunkSteps();
    yield* this._buildPads();
    yield;
    yield* this._buildNoses();
    yield;
    yield* this._buildGridPaint();
    yield* this._buildStuds();
    yield;
    yield* this._buildGates(this._ctx);
    yield;
    yield* this._buildRailLights();
    // routes: each is a road in its own right, drawn by a copy of this builder and switched near and far with the rest
    for (const r of this.track.routes || []) {
      if (spent(SL[0])) yield;
      if (r.hidden) continue; // (a road that is not drawn as a road: the scenery draws what it is. The roofs of a market.)
      const sub = new TrackMesh(r, this._ctx, true, this);
      yield* sub.buildSteps();
      this.group.add(sub.group);
      this.subs.push(sub);
      for (const c of sub.chunks) {
        if (spent(SL[27])) yield;
        this.chunks.push(c);
      }
      yield;
    }
    if (!this._main) yield* this._fixtureSteps();
  }

  /**
   * THE ROAD'S FIXTURES IN FEWER DRAWS (r17, helper "fleet"). Gates, launch frames, noses and their lights are built a run or
   * a bucket at a time: at a start line 18-24 draws a frame of meshes that share a handful of materials and never move or
   * change. Here every such mesh (opaque, static, always shown, of one material) is ALSO kept merged with the others of its
   * material in the same FIX_CELL square, one mesh each (the same vertices, copied: nothing about the road's look changes),
   * and the merged ones are drawn in their place. The road's chunks and runs, see-through, instanced and animated meshes are
   * left alone. `__review.feature('roadFix', false)`: the meshes one by one again.
   */
  *_fixtureSteps() {
    const own = new Set();
    for (const c of this.chunks) for (const m of [...c.hi, ...c.lo]) own.add(m);
    for (const T of [this, ...this.subs]) for (const m of T._runs || []) own.add(m);
    const plain = (o) => {
      for (let q = o; q && q !== this.group; q = q.parent) if (q.matrixAutoUpdate || !q.matrix.equals(_ID)) return false;
      return true;
    };
    const by = new Map(),
      bs = new Vector3();
    this.group.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || own.has(o) || !o.visible || !o.frustumCulled) return;
      const m = o.material,
        g = o.geometry;
      if (
        !m ||
        Array.isArray(m) ||
        m.transparent ||
        g.groups.length ||
        g.morphAttributes.position ||
        o.onBeforeRender !== Mesh.prototype.onBeforeRender ||
        !plain(o)
      )
        return;
      if (!g.boundingSphere) g.computeBoundingSphere();
      bs.copy(g.boundingSphere.center);
      const k = [
        m.uuid,
        o.castShadow,
        o.receiveShadow,
        o.renderOrder,
        o.layers.mask,
        o.customDepthMaterial ? o.customDepthMaterial.uuid : '',
        Math.floor(bs.x / FIX_CELL),
        Math.floor(bs.z / FIX_CELL),
      ].join(':');
      if (!by.has(k)) by.set(k, []);
      by.get(k).push(o);
    });
    this._fix = [];
    for (const list of by.values()) {
      if (spent(SL[46])) yield;
      if (list.length < 2) continue;
      const g = mergeRun(list.map((o) => o.geometry));
      if (!g) continue;
      g.computeBoundingSphere();
      const o0 = list[0],
        m = new Mesh(g, o0.material);
      m.castShadow = o0.castShadow;
      m.receiveShadow = o0.receiveShadow;
      m.renderOrder = o0.renderOrder;
      m.layers.mask = o0.layers.mask;
      if (o0.customDepthMaterial) m.customDepthMaterial = o0.customDepthMaterial;
      m.matrixAutoUpdate = false;
      m.name = 'fixtures';
      this.group.add(m);
      this._fix.push({ m, list });
      yield;
    }
    this._applyFix();
  }
  /** The merged fixtures drawn, or their meshes one by one (`feature('roadFix')`). */
  _applyFix() {
    const on = !globalThis.__perf?.noRoadFix;
    for (const { m, list } of this._fix || []) {
      m.visible = on;
      for (const o of list) o.visible = !on;
    }
  }

  /** Quality control: distance at which chunks swap to their light version, and fraction of rail lights drawn. */
  setDetail(lodDistance, railLights) {
    this.lodDistance = lodDistance;
    this._lodT = 0;
    if (this.railLights) this.railLights.count = Math.max(2, Math.ceil(this.railLightTotal * railLights));
    for (const s of this.subs) if (s.railLights) s.railLights.count = Math.max(2, Math.ceil(s.railLightTotal * railLights));
  }

  update(time, dt = 0, cam = null) {
    this.padMat.uniforms.uTime.value = time;
    GLASS_T.value = time;
    // (THE PIPE ROAD'S FILL IS DECLARED PER WORLD, `look.pipeFill` in its own file, AND ONLY THE TWO HE HAS LOOKED AT ARE CHANGED:
    //  Solstice and Wake say 0.03, every other world keeps the 0.09 it had. The owner: "can you stop editing all pipes at ocne
    //  the maps are all different we cannot be fucking up unrelated maps doing changes like this".)
    PIPE.value[3] = this.look.pipeFill;
    // (THE ROAD'S OWN FILL, LIKEWISE PER WORLD: `look.roadSpill` = [light at the kerbs, fill across], [0.06, 0.028] unless a world
    //  says otherwise. The owner, 16 December: "general ambient lighting was jacked up without be asking for it .. shadows are fun,
    //  exciting". Each world sets its own, so one circuit's night is never another's.)
    const rs = this.look.roadSpill || ROAD_SPILL;
    SPILL.value[0] = rs[0];
    SPILL.value[1] = rs[1];
    if (this.riverMat) this.riverMat.uniforms.uTime.value = time;
    if (!cam || (this._lodT -= dt) > 0) return;
    this._lodT = 0.2;
    for (const c of this.chunks) {
      const d = c.center.distanceTo(cam) - c.radius;
      const near = d < this.lodDistance * (c.near ? 1.1 : 1); // a little hysteresis so chunks do not flicker
      // (`farRoad`, a world's own: beyond that many metres only a road's lights are drawn. In a canyon at dusk a road two kilometres
      //  off is its lights; its surface and the structure under it are two draws each that nobody can see)
      const far = !!this._ctx.farRoad && d > this._ctx.farRoad * (c.far ? 0.95 : 1);
      if (near === c.near && c.hi[0].visible === near && far === !!c.far) continue;
      c.near = near;
      c.far = far;
      for (const m of c.hi) m.visible = near;
      for (const m of c.lo) m.visible = !near && (!far || m.material === this.glowMat);
    }
    this._applyRuns();
  }

  /** Free every GPU resource this circuit owns. */
  dispose() {
    for (const _ of this.disposeSteps()) void _;
  }
  *disposeSteps() {
    const mats = new Set(),
      list = [];
    this.group.traverse((o) => {
      if (o.geometry || o.isInstancedMesh) list.push(o);
      if (o.material) mats.add(o.material);
    });
    let k = 0;
    for (const o of list) {
      if (spent(SL[1])) yield;
      if (o.geometry) o.geometry.dispose();
      if (o.isInstancedMesh) o.dispose();
      if (++k % 10 === 0) yield;
    }
    for (const m of mats) {
      if (spent(SL[28])) yield;
      m.dispose();
    }
  }

  // Is the cross-section at sample i a (nearly) closed pipe?
  _closed(i) {
    const t = this.track;
    return t.halfWidth[i] * t.kc[i] > Math.PI - 0.06;
  }

  *_chunkSteps() {
    const t = this.track,
      n = t.count;
    const surf = (i) => !(t.open && i >= n) && (t.flags[i % n] & FLAG.SURFACE) !== 0;
    let i = 0;
    while (i < n) {
      if (spent(SL[2])) yield;
      if (!surf(i) || !surf(i + 1)) {
        i++;
        continue;
      }
      let j = i;
      while (j - i < CHUNK && j < n && surf(j) && surf(j + 1)) {
        if (spent(SL[29])) yield;
        j++;
      }
      // rows i..j inclusive (j may equal n → wraps to 0); a full-detail and a distance version of each
      const hi = yield* this._buildChunkSteps(i, j, 0);
      yield;
      const lo = yield* this._buildChunkSteps(i, j, 1);
      for (const m of lo) {
        if (spent(SL[30])) yield;
        m.visible = false;
      }
      const bs = hi[0].geometry.boundingSphere;
      this.chunks.push({ center: bs.center, radius: bs.radius, hi, lo, near: true });
      i = j;
      yield;
    }
    yield* this._runSteps();
  }

  /**
   * RUNS OF DISTANCE CHUNKS (r16, helper "draws"). A chunk of road is about 220 m; beyond `lodDistance` it is drawn in its
   * distance version, three draws (surface, the structure under it, its lights) and one more in each shadow cascade it falls
   * in. From a start line most of a circuit is in view that way: 50-150 draws a frame of a thousand for road nobody can make
   * out (the owner's card is bound by draws, not triangles). So runs of up to RUN_N neighbouring chunks of the same build (a
   * jump's gap of up to RUN_GAP m between two does not end a run) are ALSO kept merged, one mesh a material for the run (the same vertices, copied: nothing about the road's look
   * changes), and while every chunk of a run is in its distance version (and all on the same side of `farRoad`), the run's
   * meshes are drawn and its chunks' distance meshes are not. When any one of them comes near, the run gives way to its
   * chunks as before. Only opaque materials are merged (glass and water keep their own sorting). `feature('roadRuns')`.
   */
  *_runSteps() {
    const C = this.chunks,
      runs = (this.runs = []);
    this._runs = [];
    const tr = (c) => c.lo.reduce((a, m) => a + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3, 0);
    let i = 0;
    while (i < C.length) {
      if (spent(SL[46])) yield;
      let j = i + 1,
        tris = tr(C[i]);
      // (neighbours along the road: a jump's gap between two chunks is no reason to stop a run)
      while (j < C.length && j - i < RUN_N && tris + tr(C[j]) < RUN_TRIS && C[j].center.distanceTo(C[j - 1].center) < C[j].radius + C[j - 1].radius + RUN_GAP) {
        tris += tr(C[j]);
        j++;
      }
      if (j - i >= 2) {
        const r = yield* this._makeRun(C.slice(i, j));
        // (and inside it, smaller runs of RUN_SUB, drawn while the whole run cannot be: a run with one chunk near)
        if (r && j - i > RUN_SUB) {
          r.subs = [];
          for (let a = i; a < j; a += RUN_SUB)
            if (Math.min(j, a + RUN_SUB) - a >= 2) {
              const q = yield* this._makeRun(C.slice(a, Math.min(j, a + RUN_SUB)));
              if (q) r.subs.push(q);
            }
        }
        if (r) runs.push(r);
      }
      i = j;
    }
    // NEAR RUNS (r17, helper "fleet"). The same for the full-detail versions, NEAR_N chunks at a time: from a start line 5-10
    // chunks are near, three draws each (surface, structure, lights) and one in each cascade. While every chunk of a near run
    // is near, the run's merged meshes (the same vertices, copied) are drawn in their place. A near chunk is a few thousand
    // triangles: a run drawn whole where one of its chunks is out of view costs the card almost nothing. `feature('roadNear')`.
    const near = (this.nearRuns = []);
    for (let a = 0; a + 1 < C.length; a += NEAR_N) {
      if (spent(SL[46])) yield;
      let b = a + 1;
      while (b < C.length && b - a < NEAR_N && C[b].center.distanceTo(C[b - 1].center) < C[b].radius + C[b - 1].radius + RUN_GAP) b++;
      if (b - a < 2) continue;
      const r = yield* this._makeRun(C.slice(a, b), 'hi');
      if (r) near.push(r);
    }
  }
  /** One run's merged meshes (one a material its chunks' distance versions share) → { members, slots, merged } or null. */
  *_makeRun(members, part = 'lo') {
    const key = (m) => m.material.uuid + ':' + m.renderOrder + ':' + m.castShadow + ':' + m.receiveShadow,
      by = new Map();
    for (const c of members)
      for (const m of c[part]) {
        if (m.material.transparent) continue;
        const k = key(m);
        if (!by.has(k)) by.set(k, []);
        by.get(k).push(m);
      }
    const slots = [],
      merged = new Set();
    for (const list of by.values()) {
      if (list.length < 2) continue;
      const g = mergeRun(list.map((m) => m.geometry));
      if (!g) continue;
      const m0 = list[0],
        m = new Mesh(g, m0.material);
      m.castShadow = m0.castShadow;
      m.receiveShadow = m0.receiveShadow;
      m.renderOrder = m0.renderOrder;
      m.matrixAutoUpdate = false;
      m.visible = false;
      this.group.add(m);
      this._runs.push(m);
      slots.push(m);
      for (const q of list) merged.add(q);
      yield;
    }
    return slots.length ? { members, slots, merged, on: false } : null;
  }
  /** Which of each run's meshes, or its chunks' distance meshes, are drawn (after the chunks' own near / far choice). */
  _applyRuns() {
    const off = !!globalThis.__perf?.noRoadRuns;
    // (a run is drawn whole when every chunk of it is in its distance version, on the same side of `farRoad`)
    const whole = (r) => {
      if (off) return false;
      const far = !!r.members[0].far;
      for (const c of r.members) if (c.near || !!c.far !== far) return false;
      return true;
    };
    const show = (r, on) => {
      const far = !!r.members[0].far;
      for (const m of r.slots) m.visible = on && (!far || m.material === this.glowMat);
      r.on = on;
    };
    const chunks = (r, on) => {
      for (const c of r.members) if (!c.near) for (const m of c.lo) if (r.merged.has(m)) m.visible = !on && (!c.far || m.material === this.glowMat);
    };
    for (const r of this.runs || []) {
      const all = whole(r);
      show(r, all);
      if (all || !r.subs) chunks(r, all);
      else {
        chunks(r, false);
        for (const q of r.subs) {
          const a = whole(q);
          show(q, a);
          if (a) chunks(q, true);
        }
      }
      if (all && r.subs) for (const q of r.subs) show(q, false);
    }
    // (a near run is drawn whole while every chunk of it is near; otherwise its chunks' own full-detail meshes, as they chose)
    const nearOff = !!globalThis.__perf?.noRoadNear;
    for (const r of this.nearRuns || []) {
      let all = !nearOff;
      for (const c of r.members) if (!c.near) all = false;
      if (all === r.on && r.on !== undefined && !all) continue;
      for (const m of r.slots) m.visible = all;
      for (const c of r.members) for (const m of c.hi) if (r.merged.has(m)) m.visible = !all && c.near;
      r.on = all;
    }
    for (const s of this.subs) s._applyRuns();
  }

  /** Build one chunk's meshes at detail level `lod` (0 full, 1 distance) and return them. */
  /** (A generator: the surface, then the structure under it, then its lights, letting the frame go between them.) */
  *_buildChunkSteps(i0, i1, lod) {
    const t = this.track,
      n = t.count;
    // the distance version keeps every third cross-section (always including both ends, so chunks still meet)
    const idx = [];
    if (lod)
      for (let i = i0; i < i1; i += 3) {
        if (spent(SL[31])) yield;
        idx.push(i);
      }
    else yield* this._nearRows(i0, i1, idx);
    idx.push(i1);
    const rows = idx.length,
      made = [];
    let curved = false,
      anyPipe = false;
    for (let i = i0; i <= i1; i++) {
      if (spent(SL[3])) yield;
      const k = i % n;
      if (t.kc[k] > 1e-4) curved = true;
      if (t.halfWidth[k] * t.kc[k] > 2.4) anyPipe = true;
    }
    // A chunk with a pipe in it (or the road curling up into one) is gridded for that: the road itself keeps its own width
    // right through, kerb to kerb, on the middle columns, and the wings that rise from its edges and close overhead are the
    // outer columns, glass from the first centimetre. So the line between road and glass runs along a column and is smooth
    // (it used to be decided quad by quad, a staircase), and the asphalt does not spread up the wall and then stop.
    const solid = this._solidHalf(),
      pipeGrid =
        anyPipe ||
        (() => {
          for (let i = i0; i <= i1; i++) if (solid[i % n] < t.halfWidth[i % n] - 1e-3) return true;
          return false;
        })();
    const K = pipeGrid ? (lod ? 30 : 60) : curved ? (lod ? 20 : 40) : 4,
      K1 = Math.round(K * 0.3),
      K2 = K - K1;
    const across = (i, k) => {
      const w = t.halfWidth[i];
      if (!pipeGrid) return K === 4 && w > 3 ? [-w, 1.3 - w, 0, w - 1.3, w][k] : -w + (2 * w * k) / K;
      const s = solid[i];
      return k <= K1 ? -w + (w - s) * (k / K1) : k >= K2 ? s + (w - s) * ((k - K2) / (K - K2)) : -s + (2 * s * (k - K1)) / (K2 - K1);
    };
    const p = new Vector3(),
      nv = new Vector3();

    // ── road + glass ──
    const pos = new Float32Array(rows * (K + 1) * 3),
      nor = new Float32Array(rows * (K + 1) * 3),
      uv = new Float32Array(rows * (K + 1) * 2),
      pipeL = new Float32Array(rows * (K + 1)); // (how far into a closed pipe: its glass and what lies round it light the road)
    const glassM = pipeGrid ? new Float32Array(rows * (K + 1)) : null; // (on the glass: metres from where it meets the road)
    // (OPEN GROUND, and the way into and out of it: those rows are drawn with `roadOpen`, which wants the ground's own
    //  coordinates, true size both ways, beside the painted road's. Only a chunk that has such rows carries them.)
    const plain = this._plainRows();
    let anyPlain = false;
    if (plain) for (const j of idx) if (plain[j % n] > 0) anyPlain = true;
    const uvT = anyPlain ? new Float32Array(rows * (K + 1) * 2) : null,
      laneA = anyPlain ? new Float32Array(rows * (K + 1) * 4) : null;
    const wf = this.riverMat ? new Float32Array(rows * (K + 1)) : null; // (how steeply the road is climbing or dropping: its water is falling water there)
    const wp = this.riverMat ? new Float32Array(rows * (K + 1) * 3) : null,
      rc0 = wp ? riverCoord(this._main || t, this._riverLook) : null,
      // (a side road is in the river's coordinates at the place on the circuit it runs beside)
      rc = !wp ? null : t.uA === undefined ? rc0 : (k) => rc0(t.uA + (t.uB - t.uA) * Math.min(1, k / Math.max(1, t.count - 1)));
    for (let r = 0; r < rows; r++) {
      if (spent(SL[4])) yield;
      const i = idx[r] % n,
        w = t.halfWidth[i];
      const vCoord = (idx[r] * t.ds) / ROAD_TILE;
      for (let k = 0; k <= K; k++) {
        if (spent(SL[5])) yield;
        const a = across(i, k);
        sectionPoint(t, i, a, 0, p, nv);
        const o = (r * (K + 1) + k) * 3;
        pos[o] = p.x;
        pos[o + 1] = p.y;
        pos[o + 2] = p.z;
        nor[o] = nv.x;
        nor[o + 1] = nv.y;
        nor[o + 2] = nv.z;
        const q = (r * (K + 1) + k) * 2;
        // the painted road is 18 m across: on a wider (or narrower) flat road the kerbs keep their size and the middle stretches
        // Where another road joins this one along an edge (a fork or a merge) that edge has no kerb or line: the two are one
        // surface. A route's first and last metres, where it is a sliver of a lane, are plain asphalt too.
        const edge = w - Math.abs(a),
          joined = t.flags[i] & (a > 0 ? FLAG.OPEN_R : FLAG.OPEN_L);
        // An open area (more than 48 m across) is not a road with lanes: it is plain ground, kerbed at the edges, and the line
        // through it is painted separately. (Both halves use the same side of the picture, mirrored, so nothing crosses the middle.)
        // (in a pipe, and on the way into one, the painted road is the solid part: its kerbs are where the glass begins)
        const sw = solid[i],
          inPipe = pipeGrid && t.kc[i] > 1e-4 && this._pipeRun[i],
          se = sw - Math.abs(a);
        const at = inPipe
          ? se < 1.3
            ? Math.sign(a) * (9 - Math.max(se, -0.2))
            : a * (7.7 / (sw - 1.3))
          : w < 3
            ? t.open
              ? a + 5.2
              : a
            : w > 24
              ? edge < 1.3
                ? -(joined ? 6.4 + edge : 9 - edge)
                : -4.6 - (3.1 * Math.abs(a)) / (w - 1.3)
              : edge < 1.3
                ? Math.sign(a) * (joined ? 6.4 + edge : 9 - edge)
                : a * (7.7 / (w - 1.3));
        uv[q] = at / ROAD_TILE + 0.5;
        uv[q + 1] = vCoord;
        if (uvT) {
          // `roadOpen`'s numbers. The ground: metres across from the centre line, metres along, the same scale both ways. The
          // painted road beside it: as a ROAD of this width has it (kerbs their own size and each on its own side, the lanes
          // stretched between them), never the squeezed mapping above; a row that is no part of this keeps what it had, so the
          // row where the two materials meet is the same picture from both sides.
          const P = plain[i],
            atRoad = P > 0 && w > OPEN_W ? (edge < 1.3 ? Math.sign(a) * (joined ? 6.4 + edge : 9 - edge) : a * (7.7 / (w - 1.3))) : at,
            // (the road's own light is given what it was given: on open ground the old squeezed distance from the kerb, so an
            //  open area is lit exactly as it was; on the way in, from the one to the other as the lanes fade)
            atOpen = edge < 1.3 ? (joined ? 6.4 + edge : 9 - edge) : 4.6 + (3.1 * Math.abs(a)) / Math.max(w - 1.3, 0.1),
            o4 = (r * (K + 1) + k) * 4;
          uvT[q] = a / ROAD_TILE + 0.5;
          uvT[q + 1] = vCoord;
          laneA[o4] = atRoad / ROAD_TILE + 0.5;
          laneA[o4 + 1] = P;
          laneA[o4 + 2] = joined ? 9 : edge; // (metres from the edge: where the kerb and its line are; none where another road joins)
          laneA[o4 + 3] = Math.abs(atRoad) + (atOpen - Math.abs(atRoad)) * P;
        }
        if (glassM) glassM[r * (K + 1) + k] = Math.max(0, Math.abs(a) - sw);
        if (inPipe) pipeL[r * (K + 1) + k] = Math.min(1, Math.max(0, (w * t.kc[i] - 0.8) / 1.6));
        if (wp) {
          wf[r * (K + 1) + k] = Math.min(1, Math.abs(t.tan[i * 3 + 1]) * 1.2);
          wp[o] = a;
          wp[o + 1] = rc(idx[r]);
          wp[o + 2] = a / (w + 10);
        } // (−1…1 is bank to bank: the banks are 10 m outside the kerbs, where the scenery's river ends)
      }
    }
    const roadIdx = [],
      openIdx = [],
      glassIdx = [],
      iceIdx = [],
      lakeIdx = [],
      packIdx = [],
      riverIdx = [],
      river = !!this.riverMat;
    // Where the road twists (a corkscrew, the way on to a banked bend) a quad is not flat, and which way it is cut in two
    // matters: one diagonal is a ridge standing up to a quarter of a metre proud of the surface the cars are really on, and
    // their wheels sink into it; the other is a valley of the same depth under them. Always the valley.
    const twistUp = (A, B, C, D) => {
      const a = A * 3,
        b = B * 3,
        c = C * 3,
        d = D * 3;
      return (
        nor[a] * (pos[b] + pos[c] - pos[a] - pos[d]) +
          nor[a + 1] * (pos[b + 1] + pos[c + 1] - pos[a + 1] - pos[d + 1]) +
          nor[a + 2] * (pos[b + 2] + pos[c + 2] - pos[a + 2] - pos[d + 2]) >
        0.004
      );
    };
    for (let r = 0; r < rows - 1; r++) {
      if (spent(SL[6])) yield;
      const i = idx[r] % n,
        w = t.halfWidth[i],
        kc = t.kc[i];
      const pipe = w * kc > 2.4;
      for (let k = 0; k < K; k++) {
        if (spent(SL[7])) yield;
        const A = r * (K + 1) + k,
          B = A + 1,
          C = A + K + 1,
          D = C + 1;
        const glass = pipeGrid ? k < K1 || k >= K2 : false;
        (glass
          ? glassIdx
          : this._isLake(i)
            ? this._isPack(i)
              ? packIdx
              : lakeIdx
            : t.flags[i] & FLAG.ICE
              ? iceIdx
              : river && t.flags[i] & FLAG.RIVER
                ? riverIdx
                : uvT && (plain[i] > 0 || plain[idx[r + 1] % n] > 0)
                  ? openIdx
                  : roadIdx
        ).push(...(twistUp(A, B, C, D) ? [A, B, D, A, D, C] : [A, B, C, B, D, C]));
      }
    }
    const mkGeo = (idx) => {
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(pos, 3));
      g.setAttribute('normal', new BufferAttribute(nor, 3));
      g.setAttribute('uv', new BufferAttribute(uv, 2));
      g.setAttribute('aPipe', new BufferAttribute(pipeL, 1));
      if (wp) {
        g.setAttribute('wp', new BufferAttribute(wp, 3));
        g.setAttribute('fall', new BufferAttribute(wf, 1));
      }
      g.setIndex(idx);
      g.computeBoundingSphere();
      g.computeBoundingBox();
      return g;
    };
    if (roadIdx.length) {
      const m = new Mesh(mkGeo(roadIdx), this.roadMat);
      m.receiveShadow = true;
      m.castShadow = false;
      m.matrixAutoUpdate = false; // the shell beneath casts for it
      this.group.add(m);
      made.push(m);
    }
    if (openIdx.length) {
      // open ground and the way into it: the same vertices, with the ground's own coordinates for `uv` (see `roadOpen`)
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(pos, 3));
      g.setAttribute('normal', new BufferAttribute(nor, 3));
      g.setAttribute('uv', new BufferAttribute(uvT, 2));
      g.setAttribute('aPipe', new BufferAttribute(pipeL, 1));
      g.setAttribute('aLane', new BufferAttribute(laneA, 4));
      g.setIndex(openIdx);
      g.computeBoundingSphere();
      g.computeBoundingBox();
      const m = new Mesh(g, this._openMat());
      m.receiveShadow = true;
      m.castShadow = false;
      m.matrixAutoUpdate = false;
      this.group.add(m);
      made.push(m);
    }
    if (iceIdx.length) {
      const m = new Mesh(mkGeo(iceIdx), this.iceMat);
      m.receiveShadow = true;
      m.matrixAutoUpdate = false;
      this.group.add(m);
      made.push(m);
    }
    if (riverIdx.length) {
      const m = new Mesh(mkGeo(riverIdx), this.riverMat);
      m.matrixAutoUpdate = false;
      m.renderOrder = 3;
      this.group.add(m);
      made.push(m);
    }
    let lane = null;
    if (lakeIdx.length || packIdx.length) {
      // (where across and along the road each point is, for the lake's ploughed lane and its paint)
      lane = new Float32Array(rows * (K + 1) * 3);
      for (let r = 0; r < rows; r++) {
        const i = idx[r] % n;
        for (let k = 0; k <= K; k++) {
          const o = (r * (K + 1) + k) * 3;
          lane[o] = across(i, k);
          lane[o + 1] = t.halfWidth[i];
          lane[o + 2] = idx[r] * t.ds;
        }
      }
    }
    if (lakeIdx.length) this._buildLake(mkGeo(lakeIdx), made, false, lane);
    if (packIdx.length) this._buildLake(mkGeo(packIdx), made, true, lane);
    if (glassIdx.length) {
      const gg = mkGeo(glassIdx);
      gg.setAttribute('gm', new BufferAttribute(glassM, 1));
      const m = new Mesh(gg, this.glassMat);
      m.matrixAutoUpdate = false;
      m.renderOrder = 5;
      this.group.add(m);
      made.push(m);
    }

    yield;
    // ── structure: rails, flanks and belly ──
    // profile in (a, o) relative to each edge; `e` is +1 right, -1 left
    const Kb = curved ? (lod ? 12 : 28) : lod ? 1 : 2;
    // (lists that the collector never has to move: render/Grow.js)
    const sp = new Floats(),
      sn = new Floats(),
      sc = new Floats(),
      su = new Floats(), // (metres across, metres along, 1: where the shell's plating is drawn; 0 0 0 where it is not)
      si = new Corners();
    const gp = new Floats(1536),
      gc = new Floats(1536),
      gi = new Corners(1536);
    const colA = new Color(),
      colB = new Color();
    // (a build step itself: one call of it is a whole strip of a chunk of road, and that was a frame gone)
    // (`kind`, if given, a number for each row put in the plating's third channel: 1 plain plating, 2 an underside shown to the
    //  world, which is drawn with its bays and hatches too: see shellPlating)
    // (`segKind`, if given, a number for each SEGMENT that overrides `kind`: 3 marks a rail's inner face, which carries
    //  metres up the face in the first channel and 3 + the rail's height in the third: see shellPlating)
    const pushQuadStrip = function* (rowPts, shade, kind = null, segKind = null) {
      if (spent()) yield;
      // rowPts: for each row an array of [a, o, phiRef]; emits faceted segments
      const segs = rowPts[0].length - 1;
      for (let s = 0; s < segs; s++) {
        if (spent(SL[45])) yield;
        const base = sp.length / 3;
        for (let r = 0; r < rows; r++) {
          if (spent(SL[43])) yield;
          const i = idx[r] % n,
            kc = t.kc[i];
          const A = rowPts[r][s],
            B = rowPts[r][s + 1];
          for (let w = 0; w < 2; w++) {
            const P = w ? B : A; // (not `for (const P of [A, B])`: that is an array made and thrown away for every facet of every road)
            sectionPoint(t, i, P[0], P[1], p, null);
            sp.push(p.x, p.y, p.z);
            // facet normal in the local cross-section frame
            // (a facet squeezed to nothing, where a rim ends, still needs a normal or it is lit black: it borrows the next row's shape)
            let da = B[0] - A[0],
              dO = B[1] - A[1];
            if (da * da + dO * dO < 1e-10) {
              for (const q of [r + 1, r - 1, r + 2, r - 2, r + 3, r - 3]) {
                if (q < 0 || q >= rows) continue;
                const a2 = rowPts[q][s],
                  b2 = rowPts[q][s + 1];
                if ((b2[0] - a2[0]) ** 2 + (b2[1] - a2[1]) ** 2 > 1e-10) {
                  da = b2[0] - a2[0];
                  dO = b2[1] - a2[1];
                  break;
                }
              }
              if (da * da + dO * dO < 1e-10) {
                da = s === 1 ? 1 : 0;
                dO = s === 1 ? 0 : -1;
              }
            }
            const l = Math.hypot(da, dO) || 1;
            const ph = (A[0] + B[0]) * 0.5 * kc;
            const c = i * 3,
              cs = Math.cos(ph),
              sn_ = Math.sin(ph);
            const Rx = t.rgt[c] * cs + t.nrm[c] * sn_,
              Ry = t.rgt[c + 1] * cs + t.nrm[c + 1] * sn_,
              Rz = t.rgt[c + 2] * cs + t.nrm[c + 2] * sn_;
            const Nx = -t.rgt[c] * sn_ + t.nrm[c] * cs,
              Ny = -t.rgt[c + 1] * sn_ + t.nrm[c + 1] * cs,
              Nz = -t.rgt[c + 2] * sn_ + t.nrm[c + 2] * cs;
            sn.push((-dO * Rx + da * Nx) / l, (-dO * Ry + da * Ny) / l, (-dO * Rz + da * Nz) / l);
            const sh = shade[s];
            sc.push(sh[0], sh[1], sh[2]);
            const sk = segKind ? segKind[s] : 0;
            if (sk === 3) su.push(P[1], idx[r] * t.ds, 3 + Math.max(B[1], A[1]));
            else su.push(P[0] + P[1], idx[r] * t.ds, kind ? kind[r] : 1);
          }
        }
        for (let r = 0; r < rows - 1; r++) {
          if (spent(SL[44])) yield;
          const A = base + r * 2,
            B = A + 1,
            C = A + 2,
            D = A + 3;
          si.push(A, B, C, B, D, C);
        }
      }
    };

    const { cream, dark, accent: orange, belly } = this.look;
    // per-row rail heights (rails melt away on open landing zones and where a pipe closes)
    const railR = new Float32Array(rows),
      railL = new Float32Array(rows),
      openness = new Float32Array(rows),
      rimR = new Float32Array(rows),
      rimL = new Float32Array(rows),
      flatRiver = new Float32Array(rows);
    for (let r = 0; r < rows; r++) {
      if (spent(SL[8])) yield;
      const i = idx[r] % n;
      // look a few samples either way so rails ramp rather than pop; a side where another lane joins has no rail at all
      let accR = 0,
        accL = 0;
      for (let k = -4; k <= 4; k++) {
        if (spent(SL[9])) yield;
        const f = t.flags[t._ix(i + k)];
        if (f & FLAG.RAIL) {
          if (!(f & FLAG.OPEN_R)) accR++;
          if (!(f & FLAG.OPEN_L)) accL++;
        }
      }
      const ang = t.halfWidth[i] * t.kc[i];
      openness[r] = 1 - smoothstep((ang - 2.6) / (Math.PI - 0.08 - 2.6));
      railR[r] = (0.015 + 0.885 * (accR / 9)) * openness[r];
      railL[r] = (0.015 + 0.885 * (accL / 9)) * openness[r];
      // where another road joins along this edge there is no rim at all, not even a flat one: the two surfaces meet
      const f0 = t.flags[i];
      let cR = 0,
        cL = 0;
      for (let k = -2; k <= 2; k++) {
        if (spent(SL[10])) yield;
        const f = t.flags[t._ix(i + k)];
        if (!(f & FLAG.OPEN_R)) cR++;
        if (!(f & FLAG.OPEN_L)) cL++;
      }
      // (a `bare` road, a route's own choice, has no rim and no rail at all: a roof, a plank)
      rimR[r] = f0 & FLAG.OPEN_R || t.bare ? 0 : cR / 5;
      rimL[r] = f0 & FLAG.OPEN_L || t.bare ? 0 : cL / 5; // tapers to a point over the last few metres
      railR[r] *= rimR[r];
      railL[r] *= rimL[r];
      // …but where a lane begins or ends, this rail hands over to the lane's own: full height to the last row (see handOver in Routes)
      {
        // (only where there IS a rail to hand over: one side of this row or the other, the edge is shut. A handover in the
        //  middle of a stretch that is open both ways stood a single post of rail up in the road where the lanes had already
        //  run together: the owner, "when the tracks merge here there is an artifact of the railing".)
        const fa = t.flags[t._ix(i - 1)],
          fb = t.flags[t._ix(i + 1)],
          ho0 = t.handover ? t.handover.get(i) || 0 : 0,
          ho = (ho0 & 1 && !(fa & FLAG.OPEN_R && fb & FLAG.OPEN_R) ? 1 : 0) | (ho0 & 2 && !(fa & FLAG.OPEN_L && fb & FLAG.OPEN_L) ? 2 : 0);
        if (ho & 1 && f0 & FLAG.RAIL) {
          rimR[r] = 1;
          railR[r] = 0.9 * openness[r];
        }
        if (ho & 2 && f0 & FLAG.RAIL) {
          rimL[r] = 1;
          railL[r] = 0.9 * openness[r];
        }
      }
      // open river: where the water lies flat there is nothing at its edge at all (what keeps a car in is the bank, which the
      // scenery marks). Where it is banked or climbing it is in a channel and the channel has sides.
      if (river) {
        let rv = 0;
        for (let k = -3; k <= 3; k++) {
          if (spent(SL[11])) yield;
          const j = t._ix(i + k);
          // (and not curled: a flume, the river in a half-pipe on trestles, is level and straight but it IS a channel. Counted
          //  as open river it had no belly and no lips, and from beside it its outside was the water's own back face: RAP s 4664)
          if (t.flags[j] & FLAG.RIVER && Math.abs(t.rgt[j * 3 + 1]) < 0.06 && Math.abs(t.tan[j * 3 + 1]) < 0.2 && t.halfWidth[j] * t.kc[j] < 0.35) rv++;
        }
        const keep = 1 - rv / 7;
        railR[r] *= keep;
        railL[r] *= keep;
        rimR[r] *= keep;
        rimL[r] *= keep;
        flatRiver[r] = rv / 7;
      }
    }
    for (const e of [1, -1]) {
      if (spent(SL[12])) yield;
      const rowsPts = [];
      for (let r = 0; r < rows; r++) {
        if (spent(SL[13])) yield;
        const i = idx[r] % n,
          w = t.halfWidth[i],
          h = (e > 0 ? railR : railL)[r],
          op = openness[r],
          rim = op * (e > 0 ? rimR : rimL)[r];
        const pts = [
          [e * w, 0],
          [e * (w + 0.14 * rim), h],
          [e * (w + 0.58 * rim), h],
          [e * (w + 0.86 * rim), -0.22 * op - 0.03],
          [e * (w + 0.3 * rim), -0.92 * op - 0.03],
        ];
        rowsPts.push(e > 0 ? pts : pts.slice().reverse());
      }
      // (the inner face, the one the driver has beside him at eye height, carries the rail's own parts: RAPIDS, Skyfall)
      yield* pushQuadStrip(rowsPts, e > 0 ? [cream, orange, cream, dark] : [dark, cream, orange, cream], null, e > 0 ? [3, 0, 0, 0] : [0, 0, 0, 3]);
    }
    // belly (skipped where the pipe is glass)
    {
      const rowsPts = [];
      for (let r = 0; r < rows; r++) {
        if (spent(SL[14])) yield;
        const i = idx[r] % n,
          w = t.halfWidth[i],
          kc = t.kc[i],
          op = openness[r];
        const pipe = w * kc > 2.4;
        const lim = this._pipeRun[i] ? Math.min(w + 0.3 * op, solid[i] + 0.4) : w + 0.3 * op; // (under the road only: the wings are glass, and seen through)
        const pts = [];
        const lake = this._isLake(i) || flatRiver[r] > 0.99; // no belly under the lake: the ice is the whole of it, and what is below shows through (nor under open river)
        // (a straight road's belly was two quads, and the 'centre' stripe was the whole of the second: half of every underside was
        //  the accent colour, which round a loop is one flat orange band in the sky: SOL-G4. Now a stripe 1.2 m wide down the middle.)
        if (Kb <= 2) {
          const c = Math.min(0.6, lim * 0.3);
          for (const a of [lim, c, -c, -lim]) pts.push([lake ? lim : a, -0.95]);
        } else
          for (let k = 0; k <= Kb; k++) {
            if (spent(SL[32])) yield;
            pts.push([lake ? lim : lim - (2 * lim * k) / Kb, -0.95]);
          }
        rowsPts.push(pts);
      }
      // where the belly is an underside the world is shown (a loop, a corkscrew, a wall, past a landing: the same rows that are
      // framed with stringers and ribs below), its plating carries the deck's bays and hatches as well (STARFALL-H7: from the
      // road, the underside of a loop ahead was plain bands once the fine seams had faded with distance)
      const kind = new Uint8Array(rows).fill(1);
      if (!lod)
        for (let r = 0; r < rows; r++) {
          const i = idx[r] % n;
          let gap = false;
          for (let k = 1; k <= 30 && !gap; k++) if (!(t.flags[t._ix(i - k)] & FLAG.SURFACE)) gap = true;
          const sh = (j) => t.nrm[t._ix(j) * 3 + 1] < 0.7;
          if (
            ((t.flags[i] & FLAG.MAGNET && (sh(i) || sh(i - 10) || sh(i + 10))) || gap) &&
            !(t.kc[i] > 1e-4) &&
            !this._isLake(i) &&
            !(flatRiver[r] > 0.5) &&
            !this._pipeRun[i]
          )
            kind[r] = 2;
        }
      const shade = [];
      if (Kb <= 2) shade.push(belly, orange, belly);
      else
        for (let k = 0; k < Kb; k++) {
          if (spent(SL[33])) yield;
          shade.push(k === Math.floor(Kb / 2) ? orange : belly);
        }
      yield* pushQuadStrip(rowsPts, shade, kind);
    }
    // WHERE THE UNDERSIDE IS SHOWN TO THE WORLD (a loop, a corkscrew, a wall: the mag-line), the deck is framed under its belly as
    // a steel deck is: two box stringers along it and a rib across every eight metres, so the outside of a loop is a made
    // structure and not a painted band (SOL-G4). The plating itself is drawn in the shell's material (panels, seams, rivets).
    if (!lod) {
      const q0 = new Vector3(),
        q1 = new Vector3(),
        q2 = new Vector3(),
        q3 = new Vector3();
      const sq = (a, b, c, d, nx, ny, nz, k) => {
        const ux = b.x - a.x,
          uy = b.y - a.y,
          uz = b.z - a.z,
          vx = c.x - a.x,
          vy = c.y - a.y,
          vz = c.z - a.z,
          ok = (uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz >= 0,
          base = sp.length / 3;
        for (const v of [a, b, c, d]) {
          sp.push(v.x, v.y, v.z);
          sn.push(nx, ny, nz);
          sc.push(k[0], k[1], k[2]);
          su.push(0, 0, 0);
        }
        if (ok) si.push(base, base + 1, base + 2, base, base + 2, base + 3);
        else si.push(base, base + 2, base + 1, base, base + 3, base + 2);
      };
      // (the frames in a steel close to the plating's own: in the dark of the hull, every rib of a corkscrew's underside seen from
      //  the turn below was a black blade, and together a fan of stripes like corrugated sheet, WAKE-H13)
      const ribCol = [belly[0] * 0.62 + dark[0] * 0.5, belly[1] * 0.62 + dark[1] * 0.5, belly[2] * 0.62 + dark[2] * 0.5],
        braceCol = [belly[0] * 0.8, belly[1] * 0.8, belly[2] * 0.8];
      // (and for sixty metres past a landing: from mid-jump the driver looks up at the underside of the deck he is about to land
      //  on, and it was one flat slab across the top of the view, Leviathan Wake's Breach II)
      const afterGap = (i) => {
        for (let k = 1; k <= 30; k++) if (!(t.flags[t._ix(i - k)] & FLAG.SURFACE)) return true;
        return false;
      };
      // (only where the mag-line actually turns the deck over or up on its side: a flat mag-line road in a tube shows nobody its
      //  underside, and framing every metre of Dreadnought's cost more than it showed)
      const shown = (i) => t.nrm[t._ix(i) * 3 + 1] < 0.7;
      const mag = (r) => {
        const i = idx[r] % n;
        return (
          ((t.flags[i] & FLAG.MAGNET && (shown(i) || shown(i - 10) || shown(i + 10))) || afterGap(i)) &&
          !(t.kc[i] > 1e-4) &&
          !this._isLake(i) &&
          !(flatRiver[r] > 0.5) &&
          !this._pipeRun[i]
        );
      };
      for (let r = 0; r < rows - 1; r++) {
        if (spent(SL[32])) yield;
        if (!mag(r) || !mag(r + 1)) continue;
        const i = idx[r] % n,
          j = idx[r + 1] % n,
          w = t.halfWidth[i] + 0.3 * openness[r],
          wj = t.halfWidth[j] + 0.3 * openness[r + 1],
          o = i * 3,
          Tx = t.tan[o],
          Ty = t.tan[o + 1],
          Tz = t.tan[o + 2],
          Nx = t.nrm[o],
          Ny = t.nrm[o + 1],
          Nz = t.nrm[o + 2],
          Rx = t.rgt[o],
          Ry = t.rgt[o + 1],
          Rz = t.rgt[o + 2];
        // the stringers: three faces each, from this row to the next
        for (const e of [-1, 1]) {
          const ca = e * w * 0.45,
            cj = e * wj * 0.45,
            hw = 0.17,
            top = -0.93,
            bot = -1.24;
          for (const [s0, s1, h0, h1, nx, ny, nz] of [
            [-hw, -hw, top, bot, -Rx, -Ry, -Rz],
            [hw, hw, top, bot, Rx, Ry, Rz],
            [-hw, hw, bot, bot, -Nx, -Ny, -Nz],
          ]) {
            sectionPoint(t, i, ca + s0, h0, q0, null);
            sectionPoint(t, i, ca + s1, h1, q1, null);
            sectionPoint(t, j, cj + s1, h1, q2, null);
            sectionPoint(t, j, cj + s0, h0, q3, null);
            sq(q0, q1, q2, q3, nx, ny, nz, ribCol);
          }
        }
        // a rib across every fourth row (8 m): two faces and a foot, a quarter of a metre along, a little shallower than the stringers
        if (idx[r] % 4 === 0) {
          const lim = w - 0.15,
            top = -0.93,
            bot = -1.16,
            d = 0.13;
          const pt = (a, h, dz, out) => {
            sectionPoint(t, i, a, h, out, null);
            out.x += Tx * dz;
            out.y += Ty * dz;
            out.z += Tz * dz;
            return out;
          };
          sq(pt(-lim, top, -d, q0), pt(lim, top, -d, q1), pt(lim, bot, -d, q2), pt(-lim, bot, -d, q3), -Tx, -Ty, -Tz, ribCol);
          sq(pt(-lim, top, d, q0), pt(lim, top, d, q1), pt(lim, bot, d, q2), pt(-lim, bot, d, q3), Tx, Ty, Tz, ribCol);
          sq(pt(-lim, bot, -d, q0), pt(lim, bot, -d, q1), pt(lim, bot, d, q2), pt(-lim, bot, d, q3), -Nx, -Ny, -Nz, cream);
          for (const e of [-1, 1])
            sq(pt(e * lim, top, -d, q0), pt(e * lim, bot, -d, q1), pt(e * lim, bot, d, q2), pt(e * lim, top, d, q3), e * Rx, e * Ry, e * Rz, ribCol);
          // and the bay to the next frame braced across, corner to corner between the stringers (two flat bars, one a little
          // deeper than the other where they cross), so the underside reads as a framed deck and not as a row of blades
          if (r + 4 < rows && mag(r + 4) && idx[r + 4] - idx[r] === 4) {
            const jj = idx[r + 4] % n,
              wq = t.halfWidth[jj] + 0.3 * openness[r + 4],
              c0 = w * 0.45,
              c1 = wq * 0.45,
              bw = 0.09;
            for (const [e, h] of [
              [1, -1.2],
              [-1, -1.235],
            ]) {
              sectionPoint(t, i, -e * c0 - bw, h, q0, null);
              sectionPoint(t, i, -e * c0 + bw, h, q1, null);
              sectionPoint(t, jj, e * c1 + bw, h, q2, null);
              sectionPoint(t, jj, e * c1 - bw, h, q3, null);
              sq(q0, q1, q2, q3, -Nx, -Ny, -Nz, braceCol);
            }
          }
        }
      }
    }
    // A FLUME (the river in a curled channel on trestles) is seen from beside it: its outside is a made trough, plated, with a
    // hoop round it every six metres (three faces and a raised strap, following the curl: a straight bar would cut through the
    // water) and a lamp-less keel strap along the bottom. (RAP s 4664: it had no outside at all, only the water's back face.)
    if (!lod && river) {
      const q0 = new Vector3(),
        q1 = new Vector3(),
        q2 = new Vector3(),
        q3 = new Vector3(),
        hoopCol = [dark[0] * 1.35, dark[1] * 1.35, dark[2] * 1.35];
      const quadN = (a, b, c, d, k, rx, ry, rz) => {
        // (normal from the quad itself, turned to face `r`, the way out; the winding follows it)
        const ux = b.x - a.x,
          uy = b.y - a.y,
          uz = b.z - a.z,
          vx = d.x - a.x,
          vy = d.y - a.y,
          vz = d.z - a.z;
        let nx = uy * vz - uz * vy,
          ny = uz * vx - ux * vz,
          nz = ux * vy - uy * vx;
        const l = Math.hypot(nx, ny, nz) || 1,
          f = nx * rx + ny * ry + nz * rz < 0 ? -1 / l : 1 / l;
        nx *= f;
        ny *= f;
        nz *= f;
        const base = sp.length / 3;
        for (const v of [a, b, c, d]) {
          sp.push(v.x, v.y, v.z);
          sn.push(nx, ny, nz);
          sc.push(k[0], k[1], k[2]);
          su.push(0, 0, 0);
        }
        if (f > 0) si.push(base, base + 1, base + 2, base, base + 2, base + 3);
        else si.push(base, base + 2, base + 1, base, base + 3, base + 2);
      };
      const flume = (r) => {
        const i = idx[r] % n;
        return t.flags[i] & FLAG.RIVER && t.halfWidth[i] * t.kc[i] >= 0.35 && !(flatRiver[r] > 0.5);
      };
      for (let r = 0; r < rows; r++) {
        if (spent(SL[32])) yield;
        if (!flume(r) || idx[r] % 3 !== 0) continue;
        const i = idx[r] % n,
          o = i * 3,
          Tx = t.tan[o],
          Ty = t.tan[o + 1],
          Tz = t.tan[o + 2],
          lim = t.halfWidth[i] + 0.25 * openness[r],
          S = Math.max(8, Math.round(lim / 1.6)),
          top = -0.9,
          bot = -1.18,
          d = 0.16;
        const pt = (a, h, dz, out) => {
          sectionPoint(t, i, a, h, out, null);
          out.x += Tx * dz;
          out.y += Ty * dz;
          out.z += Tz * dz;
          return out;
        };
        const io = new Vector3(),
          ib = new Vector3();
        for (let k = 0; k < S; k++) {
          const a0 = -lim + (2 * lim * k) / S,
            a1 = -lim + (2 * lim * (k + 1)) / S,
            am = (a0 + a1) / 2;
          // which way is out here: from the strap's top to its foot
          sectionPoint(t, i, am, top, io, null);
          sectionPoint(t, i, am, bot, ib, null);
          const ox = ib.x - io.x,
            oy = ib.y - io.y,
            oz = ib.z - io.z;
          // the strap's outer face, and its two sides
          quadN(pt(a1, bot, -d, q0), pt(a0, bot, -d, q1), pt(a0, bot, d, q2), pt(a1, bot, d, q3), hoopCol, ox, oy, oz);
          quadN(pt(a0, top, -d, q0), pt(a0, bot, -d, q1), pt(a1, bot, -d, q2), pt(a1, top, -d, q3), hoopCol, -Tx, -Ty, -Tz);
          quadN(pt(a1, top, d, q0), pt(a1, bot, d, q1), pt(a0, bot, d, q2), pt(a0, top, d, q3), hoopCol, Tx, Ty, Tz);
        }
        // the hoop's ends, closed where it meets the lips
        for (const e of [-1, 1]) {
          const a = e * lim;
          sectionPoint(t, i, a, top, io, null);
          sectionPoint(t, i, a - e * 0.3, top, ib, null);
          quadN(pt(a, top, -d, q0), pt(a, top, d, q1), pt(a, bot, d, q2), pt(a, bot, -d, q3), hoopCol, io.x - ib.x, io.y - ib.y, io.z - ib.z);
        }
      }
    }
    // WHERE THIS ROAD CROSSES OVER ANOTHER (a flyover, the Deeps' forks), its underside is what the driver on the road below sees
    // coming at him: it was a flat dark slab across the view (DEEPS-G2). There it is a deck: cross-girders hung under the belly
    // every eight metres, a line of light along the lower lip of each flank, and soffit lamps between the girders.
    const over = new Uint8Array(rows);
    for (let r = 0; r < rows; r++) over[r] = this._overRoad(idx[r] % n) ? 1 : 0;
    const overRows = [];
    for (let r = 0; r < rows - 1; r++) if (over[r] && over[r + 1]) overRows.push(r);
    if (overRows.length) {
      const q0 = new Vector3(),
        q1 = new Vector3(),
        q2 = new Vector3(),
        q3 = new Vector3();
      // a flat quad into the shell, with its own normal
      const shellQuad = (a, b, c, d, nx, ny, nz, k) => {
        const base = sp.length / 3;
        for (const v of [a, b, c, d]) {
          sp.push(v.x, v.y, v.z);
          sn.push(nx, ny, nz);
          sc.push(k[0], k[1], k[2]);
          su.push(0, 0, 0);
        }
        si.push(base, base + 1, base + 2, base, base + 2, base + 3);
        si.push(base, base + 2, base + 1, base, base + 3, base + 2);
      };
      const glowQuad = (a, b, c, d, k) => {
        const base = gp.length / 3;
        for (const v of [a, b, c, d]) {
          gp.push(v.x, v.y, v.z);
          gc.push(k.r, k.g, k.b);
        }
        gi.push(base, base + 1, base + 2, base, base + 2, base + 3);
        gi.push(base, base + 2, base + 1, base, base + 3, base + 2);
      };
      const lipCol = this.pal.base.clone().multiplyScalar(0.5),
        lampCol = this.pal.white.clone().multiplyScalar(0.5),
        step = lod ? 1 : 4;
      for (const r of overRows) {
        const i = idx[r] % n,
          j = idx[r + 1] % n,
          w = t.halfWidth[i],
          wj = t.halfWidth[j],
          op = openness[r],
          kc = t.kc[i];
        if (kc > 1e-4 || this._isLake(i)) continue;
        // the line of light along each flank's lower lip (a hair out from the flank's lower face)
        for (const e of [1, -1]) {
          const rm = op * (e > 0 ? rimR : rimL)[r],
            rmj = openness[r + 1] * (e > 0 ? rimR : rimL)[r + 1];
          sectionPoint(t, i, e * (w + 0.86 * rm + 0.02), -0.22 * op - 0.05, q0, null);
          sectionPoint(t, j, e * (wj + 0.86 * rmj + 0.02), -0.22 * openness[r + 1] - 0.05, q1, null);
          sectionPoint(t, j, e * (wj + 0.78 * rmj + 0.03), -0.22 * openness[r + 1] - 0.2, q2, null);
          sectionPoint(t, i, e * (w + 0.78 * rm + 0.03), -0.22 * op - 0.2, q3, null);
          glowQuad(q0, q1, q2, q3, lipCol);
        }
        const ix = idx[r];
        if (ix % 4 === 0 || lod) {
          // a cross-girder: its two faces and its foot, from one row to the next, half a metre deep, the width of the belly
          const lim = w + 0.3 * op - 0.1,
            limj = wj + 0.3 * openness[r + 1] - 0.1,
            Tx = t.tan[i * 3],
            Ty = t.tan[i * 3 + 1],
            Tz = t.tan[i * 3 + 2],
            Nx = t.nrm[i * 3],
            Ny = t.nrm[i * 3 + 1],
            Nz = t.nrm[i * 3 + 2];
          const D = 0.55,
            top = -0.93;
          sectionPoint(t, i, -lim, top, q0, null);
          sectionPoint(t, i, lim, top, q1, null);
          sectionPoint(t, i, lim, top - D, q2, null);
          sectionPoint(t, i, -lim, top - D, q3, null);
          shellQuad(q0, q1, q2, q3, -Tx, -Ty, -Tz, dark);
          sectionPoint(t, j, -limj, top, q0, null);
          sectionPoint(t, j, limj, top, q1, null);
          sectionPoint(t, j, limj, top - D, q2, null);
          sectionPoint(t, j, -limj, top - D, q3, null);
          shellQuad(q0, q1, q2, q3, Tx, Ty, Tz, dark);
          sectionPoint(t, i, -lim, top - D, q0, null);
          sectionPoint(t, i, lim, top - D, q1, null);
          sectionPoint(t, j, limj, top - D, q2, null);
          sectionPoint(t, j, -limj, top - D, q3, null);
          shellQuad(q0, q1, q2, q3, -Nx, -Ny, -Nz, cream);
        } else if (ix % 4 === 2 && !lod) {
          // soffit lamps between the girders
          for (const e of [-1, 1]) {
            const a = e * w * 0.55;
            sectionPoint(t, i, a - 0.25, -0.97, q0, null);
            sectionPoint(t, i, a + 0.25, -0.97, q1, null);
            sectionPoint(t, j, a + 0.25, -0.97, q2, null);
            sectionPoint(t, j, a - 0.25, -0.97, q3, null);
            glowQuad(q0, q1, q2, q3, lampCol);
          }
        }
        void step;
      }
    }
    const sg = new BufferGeometry();
    sg.setAttribute('position', new BufferAttribute(sp.done(), 3));
    sg.setAttribute('normal', new BufferAttribute(sn.done(), 3));
    sg.setAttribute('color', new BufferAttribute(sc.done(), 3));
    sg.setAttribute('aPan', new BufferAttribute(su.done(), 3));
    sg.setIndex(si.index());
    sg.computeBoundingSphere();
    sg.computeBoundingBox();
    const sm = new Mesh(sg, this.shellMat);
    sm.castShadow = true;
    sm.receiveShadow = true;
    sm.matrixAutoUpdate = false;
    this.group.add(sm);
    made.push(sm);

    yield;
    // ── glow lines: rail crowns and a keel light, colour-coded by zone ──
    const zoneColor = (i, out) => {
      const f = t.flags[i];
      // (a launch zone's crown lines at a little over half: at full strength the hot magenta down both kerbs smeared into two
      //  pink bands in the motion blur at nightfall, SOL launch gates s 3200 / 6300)
      if (f & FLAG.LAUNCH) return out.copy(this.pal.launch).multiplyScalar(0.55);
      if (f & FLAG.MAGNET) return out.copy(this.pal.magnet);
      return out.copy(this.pal.base);
    };
    // (ONE FACE A STRIP, the one it is seen from: a crown faces up off its rail, the keel light down off the belly. Every strip
    //  used to be laid both ways round, and the back face of each was never seen: the crown's is against the rail's top, the
    //  keel's against the belly. Triangle (A, A+1, A+2) faces along the section's normal where a1 > a0: the road's frame is
    //  right-handed, right x along = up, on every circuit and route. `up`: true where that triangle is the face wanted.)
    const strip = (a0f, a1f, o0f, o1f, up) => {
      const base = gp.length / 3;
      for (let r = 0; r < rows; r++) {
        const i = idx[r] % n;
        zoneColor(i, colA);
        const dim = r < rows - 0 ? 1 : 1;
        sectionPoint(t, i, a0f(r, i), o0f(r, i), p, null);
        gp.push(p.x, p.y, p.z);
        gc.push(colA.r * dim, colA.g * dim, colA.b * dim);
        sectionPoint(t, i, a1f(r, i), o1f(r, i), p, null);
        gp.push(p.x, p.y, p.z);
        gc.push(colA.r * dim, colA.g * dim, colA.b * dim);
      }
      for (let r = 0; r < rows - 1; r++) {
        const A = base + r * 2;
        if (up) gi.push(A, A + 1, A + 2, A + 1, A + 3, A + 2);
        else gi.push(A, A + 2, A + 1, A + 1, A + 2, A + 3);
      }
    };
    for (const e of [1, -1]) {
      if (spent(SL[15])) yield;
      strip(
        (r, i) => e * (t.halfWidth[i] + 0.2 * openness[r] * (e > 0 ? rimR : rimL)[r]),
        (r, i) => e * (t.halfWidth[i] + 0.52 * openness[r] * (e > 0 ? rimR : rimL)[r]),
        (r) => (e > 0 ? railR : railL)[r] + 0.012,
        (r) => (e > 0 ? railR : railL)[r] + 0.012,
        e > 0, // (a1 beyond a0 on the right, short of it on the left; the crown faces up)
      );
    }
    strip(
      () => -0.35,
      () => 0.35,
      () => -0.965,
      () => -0.965,
      false, // (a1 > a0, the keel faces down)
    );
    void anyPipe;
    void colB;
    const gg = new BufferGeometry();
    gg.setAttribute('position', new BufferAttribute(gp.done(), 3));
    gg.setAttribute('color', new BufferAttribute(gc.done(), 3));
    gg.setIndex(gi.index());
    gg.computeBoundingSphere();
    gg.computeBoundingBox();
    const gm = new Mesh(gg, this.glowMat);
    gm.matrixAutoUpdate = false;
    this.group.add(gm);
    made.push(gm);
    return made;
  }

  /**
   * The cross-sections a chunk's full-detail version is built on: every sample, except where the road runs so straight and even
   * that a sample lies on the line between its neighbours (every point of its surface, rails and belly within 4 mm of it, its
   * normal within a third of a degree), up to four samples at a stretch. Such a row was two more triangles in every strip of the
   * road, its rails, belly and lights, and drew nothing the rows either side did not. Never left out: anything that changes
   * from row to row (flags, width, a rail that ramps, a handover, a curl), and the stretches whose own parts are built row by
   * row: a framed underside (mag-line, past a landing), a flyover's girders, ice, lake and river. Leaves out about one row in
   * six. (`out` gets the rows from i0 up to, not including, i1.)
   */
  *_nearRows(i0, i1, out) {
    const t = this.track,
      n = t.count,
      A = new Vector3(),
      B = new Vector3(),
      P = new Vector3(),
      KEEP = FLAG.MAGNET | FLAG.RIVER | FLAG.ICE;
    const fixed = (ii) => {
      const k = ii % n;
      if (t.open && (ii < 6 || ii >= n - 6)) return true;
      for (let d = -5; d <= 5; d++) {
        const j = t._ix(ii + d);
        if (t.flags[j] !== t.flags[k] || t.halfWidth[j] !== t.halfWidth[k] || t.kc[j] > 1e-4) return true;
        if (t.handover && t.handover.get(j)) return true;
      }
      if (t.flags[k] & KEEP || this._isLake(k) || this._overRoad(k)) return true;
      for (let d = 1; d <= 31; d++) if (!(t.flags[t._ix(ii - d)] & FLAG.SURFACE)) return true; // (past a landing: framed)
      return false;
    };
    const lies = (a, b) => {
      for (let ii = a + 1; ii < b; ii++) {
        const i = ii % n,
          w = t.halfWidth[i],
          f = (ii - a) / (b - a);
        const ia = a % n,
          ib = b % n;
        if (t.nrm[ia * 3] * t.nrm[i * 3] + t.nrm[ia * 3 + 1] * t.nrm[i * 3 + 1] + t.nrm[ia * 3 + 2] * t.nrm[i * 3 + 2] < 0.99998) return false;
        for (const [x, o] of [
          [-w, 0],
          [0, 0],
          [w, 0],
          [-(w + 0.58), 0.9],
          [w + 0.58, 0.9],
          [-(w + 0.86), -0.25],
          [w + 0.86, -0.25],
          [0, -0.95],
        ]) {
          sectionPoint(t, ia, x, o, A, null);
          sectionPoint(t, ib, x, o, B, null);
          sectionPoint(t, i, x, o, P, null);
          if (A.lerp(B, f).distanceToSquared(P) > 0.004 * 0.004) return false;
        }
      }
      return true;
    };
    let a = i0;
    while (a < i1) {
      if (spent(SL[31])) yield;
      out.push(a);
      let b = a + 1;
      if (!fixed(a)) while (b < i1 && b + 1 - a <= 4 && !fixed(b) && lies(a, b + 1)) b++;
      a = b;
    }
  }

  /**
   * Where the road stops at a jump it must look like the end of something solid, not the edge of a sheet: under each lip and
   * each landing a nose four metres deep that tapers back into the road's own belly over thirty, closed at the front.
   */
  /** Is this row of the circuit part of a lake of clear ice (a wide stretch with a road under it and an open hole in it)? */
  /**
   * Half the width of the solid road at every sample. It is the whole road, except in a stretch that closes into a pipe:
   * from the first row that begins to curl to the last that is still curled, the road is no wider than the solid floor of
   * the pipe it becomes, and the rest is glass.
   */
  _solidHalf() {
    if (this._solid) return this._solid;
    const t = this.track,
      n = t.count,
      s = (this._solid = Float32Array.from(t.halfWidth)),
      run = (this._pipeRun = new Uint8Array(n));
    for (let i = 0; i < n; i++) {
      if (!(t.kc[i] > 1e-4)) continue;
      let j = i,
        kmax = 0,
        amax = 0;
      while (j < n && t.kc[j] > 1e-4) {
        kmax = Math.max(kmax, t.kc[j]);
        amax = Math.max(amax, t.kc[j] * t.halfWidth[j]);
        j++;
      }
      if (amax > 2.4)
        for (let q = i; q < j; q++) {
          s[q] = Math.min(t.halfWidth[q], PIPE_SOLID_PHI / kmax);
          run[q] = 1;
        }
      i = j;
    }
    return s;
  }
  /**
   * HOW PLAIN EACH ROW OF THIS ROAD IS: 0 the painted road, 1 the ground of an open area (see `roadOpen`), or null where this
   * road has no open area at all (most roads: nothing about them changes). A row is open ground where it is flat road (not ice,
   * a lake, a river, a pipe or the sliver a route begins as) more than 48 m across. Within reach of such a row along the road,
   * a row wider than an ordinary road is part way there, by its width: the lanes fade as the road opens out. Measured from
   * the road itself, here; nothing is asked of the circuit's name or of what kind of place it is.
   */
  _plainRows() {
    if (this._plain !== undefined) return this._plain;
    const t = this.track,
      n = t.count,
      solid = this._solidHalf(),
      run = this._pipeRun;
    void solid;
    const road = (i) =>
      (t.flags[i] & FLAG.SURFACE) !== 0 &&
      t.halfWidth[i] >= 3 &&
      !(t.kc[i] > 1e-4 && run[i]) &&
      !this._isLake(i) &&
      !(t.flags[i] & FLAG.ICE) &&
      !(this.riverMat && t.flags[i] & FLAG.RIVER);
    // metres along the road to the nearest row of open ground (round the lap, where the road is a lap)
    const far = new Float32Array(n).fill(1e9);
    let any = false;
    for (let i = 0; i < n; i++)
      if (road(i) && t.halfWidth[i] > OPEN_W) {
        far[i] = 0;
        any = true;
      }
    if (!any || !this.roadMat.map) return (this._plain = null); // (…nor a road drawn in one plain colour, which has no picture to stretch)
    const lap = t.open ? 1 : 2;
    for (let pass = 0; pass < lap; pass++) {
      for (let i = 1; i < n; i++) far[i] = Math.min(far[i], far[i - 1] + t.ds);
      if (!t.open) far[0] = Math.min(far[0], far[n - 1] + t.ds);
      for (let i = n - 2; i >= 0; i--) far[i] = Math.min(far[i], far[i + 1] + t.ds);
      if (!t.open) far[n - 1] = Math.min(far[n - 1], far[0] + t.ds);
    }
    const P = (this._plain = new Float32Array(n));
    for (let i = 0; i < n; i++)
      if (road(i))
        P[i] = smoothstep((t.halfWidth[i] - ROAD_W) / (OPEN_W - ROAD_W)) * (1 - smoothstep((far[i] - OPEN_REACH[0]) / (OPEN_REACH[1] - OPEN_REACH[0])));
    return P;
  }
  /** The material of open ground: this road's own material with `roadOpen` on it (a route drawn in the circuit's material shares the circuit's). */
  _openMat() {
    if (this._open !== undefined) return this._open;
    if (this._parent && this._parent.roadMat === this.roadMat) return (this._open = this._parent._openMat());
    const ctx = this._ctx;
    return (this._open = roadOpen(roadSpill(roadDetail(ctx.register(this.roadMat.clone()), ctx), ctx), ctx, roadPlainTexture(ctx.maxAnisotropy, this.look)));
  }
  /**
   * Does another road (the circuit, or one of its routes) pass under this one here, between 5 and 45 m below? A grid of every
   * road's points, made once for the circuit and kept on it.
   */
  _overRoad(i) {
    const main = this._main || this.track,
      t = this.track;
    let G = OVER_GRID.get(main);
    if (!G) {
      G = new Map();
      for (const T of [main, ...(main.routes || [])]) {
        if (T.hidden) continue;
        for (let k = 0; k < T.count; k += 2) {
          if (!(T.flags[k] & FLAG.SURFACE)) continue;
          const x = T.pos[k * 3],
            y = T.pos[k * 3 + 1],
            z = T.pos[k * 3 + 2],
            key = Math.floor(x / 12) * 65536 + Math.floor(z / 12);
          let a = G.get(key);
          if (!a) G.set(key, (a = []));
          a.push(y);
        }
      }
      OVER_GRID.set(main, G);
    }
    if (!(t.flags[i] & FLAG.SURFACE) || t.nrm[i * 3 + 1] < 0.6) return false; // (the top of a loop is over its own foot: not a flyover)
    const x = t.pos[i * 3],
      y = t.pos[i * 3 + 1],
      z = t.pos[i * 3 + 2],
      cx = Math.floor(x / 12),
      cz = Math.floor(z / 12);
    for (let dx = -1; dx <= 1; dx++)
      for (let dz = -1; dz <= 1; dz++) {
        const a = G.get((cx + dx) * 65536 + cz + dz);
        if (a) for (const yy of a) if (yy < y - 5 && yy > y - 45) return true;
      }
    return false;
  }
  _isPack(i) {
    if (!this.look.packIce) return false;
    if (this._pk === undefined) this._pk = this.track.features.filter((f) => f.type === 'pack');
    for (const f of this._pk) if (i >= f.u0 - 40 && i <= f.u1 + 40) return true;
    return false;
  }
  _isLake(i) {
    // (a world that asks for it, `look.packIce`, has no plain smooth ice at all: every icy row is the lake's ice, cracked and seen into, and the pack is that in plates)
    if (this.look.packIce && (this.track.flags[i] & FLAG.ICE || this._isPack(i))) return true;
    if (this._lk === undefined) {
      const t = this.track,
        r = !t.open && t.routes && t.holes.some((h) => h.open) ? t.routes.find((x) => x.under) : null;
      if (r) {
        let a = Math.floor(r.uA),
          b = Math.ceil(r.uB);
        const ice = (k) => (t.flags[k] & FLAG.ICE) !== 0 || t.halfWidth[k] > 20;
        while (a > 1 && ice(a - 1)) a--;
        while (b < t.count - 2 && ice(b + 1)) b++;
        this._lk = [a, b];
      } else this._lk = null;
    }
    // (the two bends on the lake are mag-line, not ice, but they are as wide as the lake, so width counts too)
    // the lake is all the ice there is here, from where the road first runs out onto it to where it comes ashore again: the
    // long approach used to be plain polished ice, with the frosted, cracked sheet only starting part-way across
    const L = this._lk;
    return !!L && i >= L[0] && i <= L[1] && (this.track.halfWidth[i] > 20 || (this.track.flags[i] & FLAG.ICE) !== 0);
  }
  /**
   * Mirror Lake. One sheet of ice: frosted and cracked, so it is not glass, but you can make out what is under it from
   * above and see up through it well from below. The hole is cut in the shader (a smooth union of the circles the car
   * falls through, with a wobble on it, so it is one ragged shape and not a row of discs) and its broken edge is given a
   * bank of ice going down into the water, so the sheet has thickness where you can see its edge.
   */
  _buildLake(geo, made, pack = false, lane = null) {
    if (lane) geo.setAttribute('lane', new BufferAttribute(lane, 3));
    const t = this.track,
      F = new t.constructor.Frame(),
      holes = (pack ? [] : t.holes.filter((h) => h.open)).slice(0, 6).map((h) => {
        t.frameAt(h.u, F);
        return { x: F.px + F.rx * h.a, z: F.pz + F.rz * h.a, r: h.r, y: F.py };
      });
    const frost = frostTexture();
    const uHole = [];
    for (let k = 0; k < 6; k++) {
      const h = holes[k];
      uHole.push(h ? new Vector3(h.x, h.z, h.r) : new Vector3(1e6, 1e6, 0));
    }
    const mat = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.14, metalness: 0, envMapIntensity: 1.5, transparent: true, side: DoubleSide });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uHole = { value: uHole };
      sh.uniforms.uFrost = { value: frost };
      sh.uniforms.uPack = { value: pack ? 1 : 0 };
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vLakeW; attribute vec3 lane; varying vec3 vLane;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLakeW = (modelMatrix * vec4(transformed, 1.0)).xyz; vLane = lane;');
      sh.uniforms.uLine = { value: new Color(this.look.edge) };
      sh.uniforms.uDash = { value: new Color(this.look.centre) };
      sh.fragmentShader = sh.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vLakeW; varying vec3 vLane; uniform vec3 uHole[6]; uniform sampler2D uFrost; uniform float uPack; uniform vec3 uLine, uDash; float gLane = 0.0;',
        )
        .replace('#include <map_fragment>', LAKE_FRAG)
        // (WAKE-G4: the ploughed lane was dark ice under a mirror finish, and on Leviathan Wake that mirror gave back a pale pink
        //  sky: the road went as white as the pack round it and its edges were lost. The lane is scoured ice, matte: it takes the
        //  sky's light, not its picture, and stays dark between its white windrows.)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(roughnessFactor, 0.62, gLane);')
        .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n  iblIrradiance *= 1.0 - 0.3 * gLane; radiance *= 1.0 - 0.75 * gLane;');
    };
    const m = new Mesh(geo, mat);
    m.matrixAutoUpdate = false;
    m.receiveShadow = false;
    m.renderOrder = 2;
    this.group.add(m);
    made.push(m);
    if (!holes.length) return;
    // the same shape, in JS, for the bank round the edge
    const sd = (x, z) => {
      let e = 0;
      for (const h of holes) e += Math.exp(-0.4 * (Math.hypot(x - h.x, z - h.z) - h.r));
      return -Math.log(Math.max(e, 1e-20)) / 0.4 - 0.9 + 0.7 * Math.sin(x * 0.31 + 1.3) * Math.cos(z * 0.27) + 0.35 * Math.sin((x + z) * 0.83);
    };
    let cx = 0,
      cz = 0,
      cw = 0;
    for (const h of holes) {
      cx += h.x * h.r * h.r;
      cz += h.z * h.r * h.r;
      cw += h.r * h.r;
    }
    cx /= cw;
    cz /= cw;
    const M = 160,
      y = holes[0].y,
      pos = [],
      col = [],
      idx = [],
      RING = [
        [0, 0.05, 0.92, 0.98, 1.0],
        [0.8, -1.0, 0.46, 0.82, 0.96],
        [2.0, -2.9, 0.05, 0.32, 0.5],
      ];
    for (let k = 0; k <= M; k++) {
      const a = (k / M) * 6.2832,
        dx = Math.cos(a),
        dz = Math.sin(a);
      let lo = 0,
        hi = 80;
      for (let q = 0; q < 22; q++) {
        const mid = (lo + hi) / 2;
        if (sd(cx + dx * mid, cz + dz * mid) < 0) lo = mid;
        else hi = mid;
      }
      for (const [inw, dy, r, gC, b] of RING) {
        const rr = hi + 0.05 - inw * (0.7 + 0.3 * Math.sin(k * 0.9));
        pos.push(cx + dx * rr, y + dy, cz + dz * rr);
        col.push(r, gC, b);
      }
      if (k)
        for (let q = 0; q < 2; q++) {
          const A = (k - 1) * 3 + q,
            B = A + 1,
            C = k * 3 + q,
            D = C + 1;
          idx.push(A, C, B, B, C, D);
        }
    }
    const rg = new BufferGeometry();
    rg.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    rg.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
    rg.setIndex(idx);
    rg.computeBoundingSphere();
    const rim = new Mesh(rg, new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, side: DoubleSide }));
    rim.matrixAutoUpdate = false;
    rim.renderOrder = 3;
    this.group.add(rim);
    made.push(rim);
  }
  *_buildNoses() {
    const t = this.track,
      n = t.count,
      surf = (i) => (t.flags[((i % n) + n) % n] & FLAG.SURFACE) !== 0;
    if (spent()) yield;
    const { cream, dark, accent, belly } = this.look,
      soffit = dark.map((v) => v * 0.6),
      pos = [],
      col = [],
      A = new Vector3(),
      B = new Vector3(),
      C = new Vector3(),
      D = new Vector3(),
      glow = [],
      glowCol = [];
    if (spent()) yield;
    const tri = (a, b, c, k) => {
      for (const v of [a, b, c, a, c, b]) {
        pos.push(v.x, v.y, v.z);
        col.push(k[0], k[1], k[2]);
      }
    }; // both faces: seen from the air and from below
    if (spent()) yield;
    const quad = (a, b, c, d, k) => {
      tri(a, b, c, k);
      tri(a, c, d, k);
    };
    if (spent()) yield;
    const N = 15,
      DEEP = 4.2;
    for (let i = 0; i < n; i++) {
      if (spent(SL[16])) yield;
      if (!surf(i)) continue;
      for (const dir of [1, -1]) {
        if (spent(SL[17])) yield;
        // an edge: road here, none behind (a landing, dir +1) or none ahead (a lip, dir −1)
        if (surf(i - dir) || (t.open && (i - dir < 0 || i - dir >= n))) continue;
        if (t.kc[i] > 1e-4) continue;
        const row = (r) => (((i + dir * r) % n) + n) % n;
        let len = N;
        for (let r = 1; r <= N; r++)
          if (!surf(i + dir * r) || t.kc[row(r)] > 1e-4) {
            len = r - 1;
            break;
          }
        if (len < 4) continue;
        // A LANDING (dir +1) is the end that comes at the driver out of the air, and he sees it from below its own level for the
        // whole of the gap. Its face was the full four metres of the nose, dark hull and a stripe, leaning back: from mid-gap still
        // a flat black slab across the view (the owner's 'red slab' on Leviathan Wake, the 'block in the way' at the Deeps' forks).
        // Now it is the end of a deck: a thin nosing in the light colour over a shallow fascia with a line of light along it and
        // landing lamps under that, then a soffit that slopes gently back and down to a stiffened keel, ribbed across, and only
        // then tapers into the belly. A lip (dir −1) is seen only from behind the jump, and keeps the deep prow.
        const land = dir > 0,
          FACE = 0.46,
          DL = 1.9,
          rp = Math.min(4, len - 1),
          W = (r) => t.halfWidth[row(r)] + 0.9,
          dep = land
            ? (r) => (r <= rp ? FACE + (DL - FACE) * Math.pow(r / rp, 0.7) : 0.95 + (DL - 0.95) * Math.pow(1 - (r - rp) / Math.max(1, len - rp), 1.4))
            : (r) => 0.95 + (DEEP - 0.95) * Math.pow(1 - r / len, 1.6);
        // THE FACE LEANS BACK UNDER THE ROAD, like a prow. (It stood square to the driver, and after dark the car's own lamp
        // came straight back off it: every landing was a white-hot slab across the road ahead. Leaning 39 degrees, the lamp's
        // light goes down and away.) `sp`: a point of the nose; on its first row, set back under the road by how deep it is.
        const tx = t.tan[i * 3] * dir,
          ty = t.tan[i * 3 + 1] * dir,
          tz = t.tan[i * 3 + 2] * dir,
          sp = (rw, r, a, h, out) => {
            sectionPoint(t, rw, a, h, out, null);
            if (r === 0) {
              const k = (land ? 0.5 : 3.4) * Math.max(0, Math.min(1, -h / (land ? FACE : DEEP)));
              out.x += tx * k;
              out.y += ty * k;
              out.z += tz * k;
            }
            return out;
          };
        // the face: a pale band under the surface, a stripe, then the dark of the hull
        const w0 = W(0),
          bands = land
            ? [
                [0.02, -0.1, cream],
                [-0.1, -FACE, dark],
              ]
            : [
                // (the pale band was half a metre of cream square to the driver: at night the car's own lamp made a white-hot bar
                //  of every landing. A pale line now, the dark of the hull, and the stripe in the circuit's colour lower down.)
                [0.02, -0.12, cream],
                [-0.12, -0.55, dark],
                [-0.55, -0.95, accent],
                [-0.95, -DEEP, dark],
              ];
        for (const [h0, h1, k] of bands) quad(sp(i, 0, -w0, h0, A), sp(i, 0, w0, h0, B), sp(i, 0, w0, h1, C), sp(i, 0, -w0, h1, D), k);
        if (land) {
          // the line of light and the lamps, a hair proud of the fascia (toward the gap)
          const out = (v, e) => {
            v.x -= tx * e;
            v.y -= ty * e;
            v.z -= tz * e;
            return v;
          };
          const gq = (a0, a1, h0, h1, k) => {
            const P0 = out(sp(i, 0, a0, h0, A), 0.04).clone(),
              P1 = out(sp(i, 0, a1, h0, B), 0.04).clone(),
              P2 = out(sp(i, 0, a1, h1, C), 0.04).clone(),
              P3 = out(sp(i, 0, a0, h1, D), 0.04).clone();
            // (both faces: it is seen from the gap, and the winding depends on which way the road runs)
            for (const v of [P0, P1, P2, P0, P2, P3, P0, P2, P1, P0, P3, P2]) {
              glow.push(v.x, v.y, v.z);
              glowCol.push(k.r, k.g, k.b);
            }
          };
          gq(-w0 + 0.3, w0 - 0.3, -0.12, -0.24, this.pal.base.clone().multiplyScalar(0.7)); // the threshold bar
          const nL = Math.max(2, Math.round((2 * w0) / 2.2));
          for (let q = 0; q <= nL; q++) {
            const a = -w0 + 0.6 + ((2 * w0 - 1.2) * q) / nL;
            gq(a - 0.16, a + 0.16, -0.27, -0.38, this.pal.white.clone().multiplyScalar(0.45));
          }
        }
        for (let r = 0; r < len; r++) {
          const a = row(r),
            b = row(r + 1),
            wa = W(r),
            wb = W(r + 1),
            da = dep(r),
            db = dep(r + 1);
          // underside (on a landing's soffit, a dark rib across it at every row: the frames of the deck, seen from the gap)
          if (land && r < rp + 2) {
            const f = 0.78;
            // (the soffit in the hull's dark, not the belly's grey: it is the face the car's lamp meets square on from the gap)
            quad(sp(a, r, -wa, -da, A), sp(a, r, wa, -da, B), sp(a, r, wb, -(da + (db - da) * f), C), sp(a, r, -wb, -(da + (db - da) * f), D), soffit);
            const ra = (k) => -(da + (db - da) * k);
            quad(sp(a, r, -wa, ra(f), A), sp(a, r, wa, ra(f), B), sp(b, r + 1, wb, -db - 0.14, C), sp(b, r + 1, -wb, -db - 0.14, D), dark);
          } else quad(sp(a, r, -wa, -da, A), sp(a, r, wa, -da, B), sp(b, r + 1, wb, -db, C), sp(b, r + 1, -wb, -db, D), belly);
          for (const s of [-1, 1])
            quad(
              sp(a, r, s * wa, -0.06, A),
              sp(b, r + 1, s * wb, -0.06, B),
              sp(b, r + 1, s * wb, -db - (land && r < rp + 2 ? 0.14 : 0), C),
              sp(a, r, s * wa, -da, D),
              land && r < rp + 2 ? (r % 2 ? soffit : dark) : r % 2 ? dark : cream,
            ); // flanks
        }
        if (land) {
          // THE LANDING'S OWN STEEL (WAKE-H4, FROST2-H3, the Deeps' deck ends: "a table on a stalk" from the gap). Under each
          // edge of the deck a trussed girder, deepest at the nose (3 m) and running out into the belly thirty metres back:
          // top and bottom chords, a post at every second row and a diagonal between, Warren fashion; across, under the
          // deck, a strut at every post and a cross brace in every second bay. From the gap that is a built bridge end with
          // depth and light through it, not a slab. Under the nose a lamp bar on the first strut (approach lights) and the
          // threshold line made a lit bar the full width.
          const bars = [],
            P = (rr, a, h) => sp(row(rr), -1, a, h, new Vector3()).clone(),
            bar = (p, q, s, k) => {
              // a square member from p to q, s thick, its faces turned by the road's right (so it never twists)
              const dx = q.x - p.x,
                dy = q.y - p.y,
                dz = q.z - p.z,
                L = Math.hypot(dx, dy, dz) || 1,
                ax = dx / L,
                ay = dy / L,
                az = dz / L;
              const ri = row(0) * 3;
              let ux = t.nrm[ri],
                uy = t.nrm[ri + 1],
                uz = t.nrm[ri + 2];
              let d = ux * ax + uy * ay + uz * az;
              if (Math.abs(d) > 0.9) {
                ux = t.rgt[ri];
                uy = t.rgt[ri + 1];
                uz = t.rgt[ri + 2];
                d = ux * ax + uy * ay + uz * az;
              }
              ux -= d * ax;
              uy -= d * ay;
              uz -= d * az;
              const ul = Math.hypot(ux, uy, uz) || 1;
              ux /= ul;
              uy /= ul;
              uz /= ul;
              const vx = ay * uz - az * uy,
                vy = az * ux - ax * uz,
                vz = ax * uy - ay * ux,
                h = s / 2,
                c = (o, su, sv) => new Vector3(o.x + (ux * su + vx * sv) * h, o.y + (uy * su + vy * sv) * h, o.z + (uz * su + vz * sv) * h),
                corners = [
                  [1, 1],
                  [-1, 1],
                  [-1, -1],
                  [1, -1],
                ];
              for (let e = 0; e < 4; e++) {
                const [a0, b0] = corners[e],
                  [a1, b1] = corners[(e + 1) % 4];
                quad(c(p, a0, b0), c(p, a1, b1), c(q, a1, b1), c(q, a0, b0), k);
              }
            },
            span = Math.min(len, 14),
            depth = (rr) => 0.25 + 2.75 * Math.pow(Math.max(0, 1 - rr / span), 0.85),
            steel = dark.map((v) => v * 0.8),
            nodes = [];
          for (let rr = 0; rr <= span; rr += 2) nodes.push(rr);
          if (nodes[nodes.length - 1] !== span) nodes.push(span);
          const top = {},
            bot = {};
          for (const s of [-1, 1]) {
            top[s] = nodes.map((rr) => P(rr, s * (W(rr) - 0.55), -dep(rr) + 0.04));
            bot[s] = nodes.map((rr) => P(rr, s * (W(rr) - 0.75), -dep(rr) - depth(rr)));
          }
          for (const s of [-1, 1])
            for (let k = 0; k < nodes.length; k++) {
              bars.push([top[s][k], bot[s][k], 0.24, steel]); // post
              if (k + 1 < nodes.length) {
                bars.push([bot[s][k], bot[s][k + 1], 0.32, dark]); // bottom chord
                bars.push([top[s][k], top[s][k + 1], 0.26, steel]); // top chord
                bars.push(k % 2 ? [bot[s][k], top[s][k + 1], 0.18, steel] : [top[s][k], bot[s][k + 1], 0.18, steel]); // diagonal
              }
            }
          for (let k = 0; k < nodes.length; k++) {
            bars.push([bot[-1][k], bot[1][k], 0.22, steel]); // strut
            if (k % 2 === 0 && k + 1 < nodes.length) bars.push([bot[-1][k], bot[1][k + 1], 0.12, steel], [bot[1][k], bot[-1][k + 1], 0.12, steel]); // cross brace
          }
          for (const [p, q, s, k] of bars) bar(p, q, s, k);
          // the approach lights: lamps along the first strut, faced to the gap (both faces)
          const L0 = bot[-1][0],
            R0 = bot[1][0],
            nl = Math.max(3, Math.round(L0.distanceTo(R0) / 1.6));
          for (let q = 1; q < nl; q++) {
            const f = q / nl,
              cx = L0.x + (R0.x - L0.x) * f - tx * 0.2,
              cy = L0.y + (R0.y - L0.y) * f - ty * 0.2,
              cz = L0.z + (R0.z - L0.z) * f - tz * 0.2,
              ri = row(0) * 3,
              rx = t.rgt[ri] * 0.2,
              ry = t.rgt[ri + 1] * 0.2,
              rz = t.rgt[ri + 2] * 0.2,
              ux = t.nrm[ri] * 0.14,
              uy = t.nrm[ri + 1] * 0.14,
              uz = t.nrm[ri + 2] * 0.14,
              k = this.pal.white.clone().multiplyScalar(0.55),
              Q = [
                [cx - rx - ux, cy - ry - uy, cz - rz - uz],
                [cx + rx - ux, cy + ry - uy, cz + rz - uz],
                [cx + rx + ux, cy + ry + uy, cz + rz + uz],
                [cx - rx + ux, cy - ry + uy, cz - rz + uz],
              ];
            for (const v of [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]) {
              glow.push(Q[v][0], Q[v][1], Q[v][2]);
              glowCol.push(k.r, k.g, k.b);
            }
          }
        }
      }
    }
    if (spent()) yield;
    if (!pos.length) return;
    if (spent()) yield;
    const g = new BufferGeometry();
    if (spent()) yield;
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    if (spent()) yield;
    g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
    if (spent()) yield;
    yield* normalsSteps(g);
    if (spent()) yield;
    g.computeBoundingSphere();
    if (spent()) yield;
    g.computeBoundingBox();
    if (spent()) yield;
    // (ITS OWN MATTE FINISH. In the shell's half-gloss the soffit, which faces a car coming out of the air from a little below,
    //  threw the car's own lamp straight back: a white-hot slab across the landing ahead at night (SOL-3 / SOL-F3, Solstice
    //  s 3480; hiding the glow strip left it, hiding the nose took it away). Painted steel under a deck is dull: rough, not
    //  metallic, little sky in it. It is not plated (no aPan), so it needs none of the shell's hooks.)
    if (!this._noseMat)
      this._noseMat = this._ctx.register(
        new MeshStandardMaterial({ color: this.look.shell, roughness: 0.86, metalness: 0.0, envMapIntensity: 0.45, vertexColors: true }),
      );
    const m = new Mesh(g, this._noseMat);
    if (spent()) yield;
    m.castShadow = true;
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    this.group.add(m);
    if (glow.length) {
      const gg = new BufferGeometry();
      gg.setAttribute('position', new BufferAttribute(new Float32Array(glow), 3));
      gg.setAttribute('color', new BufferAttribute(new Float32Array(glowCol), 3));
      gg.computeBoundingSphere();
      const gm = new Mesh(gg, this.glowMat);
      gm.matrixAutoUpdate = false;
      gm.renderOrder = 3;
      this.group.add(gm);
    }
  }

  /**
   * What is painted on the road at the line: the chequered band itself, a numbered box for every car on the grid with the
   * rubber of a hundred starts laid down out of it, hatching down both edges, the lines that count you down to it, and the
   * circuit's colours in three chevrons on the way out. Paint, not light: it is lit and shadowed as the road is.
   */
  *_buildGridPaint() {
    const t = this.track,
      n = t.count;
    if (t.open) return;
    if (spent()) yield;
    const ok = (um) => {
      const i = t._ix(Math.round(START_U + um / t.ds)),
        f = t.flags[i];
      return f & FLAG.SURFACE && !(f & (FLAG.RIVER | FLAG.ICE | FLAG.LAUNCH | FLAG.WATER)) && !(t.kc[i] > 1e-4) && t.halfWidth[i] >= 8 && t.halfWidth[i] <= 24;
    };
    if (spent()) yield;
    if (!ok(0) || !ok(-40)) return;
    if (spent()) yield;
    const pos = [],
      nor = [],
      col = [],
      A = new Vector3(),
      B = new Vector3(),
      nA = new Vector3(),
      nB = new Vector3(),
      lin = (h) => {
        const c = new Color(h);
        return [c.r, c.g, c.b];
      };
    if (spent()) yield;
    const WHITE = lin(this.look.dash),
      YEL = lin(this.look.centre),
      ACC = lin(this.look.kerb[1]),
      ACC2 = lin(this.look.kerb[0]),
      DARK = [0.012, 0.012, 0.016];
    if (spent()) yield;
    const P = (um, a) => {
      const u = START_U + um / t.ds,
        i0 = Math.floor(u),
        f = u - i0;
      sectionPoint(t, t._ix(i0), a, 0.03, A, nA);
      sectionPoint(t, t._ix(i0 + 1), a, 0.03, B, nB);
      return [A.x + (B.x - A.x) * f, A.y + (B.y - A.y) * f, A.z + (B.z - A.z) * f, nA.x, nA.y, nA.z];
    };
    // corners as [metres past the line, metres right of the middle], going round; al: opacity at each
    if (spent()) yield;
    const quad = (c, k, al = [1, 1, 1, 1]) => {
      if (!ok((c[0][0] + c[2][0]) / 2)) return;
      const q = c.map(([u, a]) => P(u, a));
      for (const v of [0, 1, 2, 0, 2, 3]) {
        pos.push(q[v][0], q[v][1], q[v][2]);
        nor.push(q[v][3], q[v][4], q[v][5]);
        col.push(k[0], k[1], k[2], al[v]);
      }
    };
    if (spent()) yield;
    const band = (u0, u1, a0, a1, k, al0 = 1, al1 = 1) => {
      const N = Math.max(1, Math.ceil((u1 - u0) / 6));
      for (let j = 0; j < N; j++) {
        const p0 = u0 + ((u1 - u0) * j) / N,
          p1 = u0 + ((u1 - u0) * (j + 1)) / N,
          b0 = al0 + ((al1 - al0) * j) / N,
          b1 = al0 + ((al1 - al0) * (j + 1)) / N;
        quad(
          [
            [p0, a0],
            [p0, a1],
            [p1, a1],
            [p1, a0],
          ],
          k,
          [b0, b0, b1, b1],
        );
      }
    };
    if (spent()) yield;
    const W = t.halfWidth[t._ix(Math.round(START_U))] - 1.45;
    // the line
    if (spent()) yield;
    {
      const cols = Math.round((2 * W) / 1.05),
        cw = (2 * W) / cols;
      // (the chequer is line paint, white and black, whatever colour a circuit's dashes are: on Frostbite it was the circuit's blue
      //  and black, saturated, and read as a texture sheet laid on the road (FROST-G11). Each square is worn a little differently,
      //  and most where the wheels of the grid roll over it; the bands in the circuit's colour either side are worn paint too.)
      const PW = [0.78, 0.78, 0.76],
        PB = [0.018, 0.018, 0.02];
      for (let r = 0; r < 3; r++) {
        if (spent(SL[35])) yield;
        for (let c = 0; c < cols; c++) {
          if (spent(SL[34])) yield;
          const mid = -W + (c + 0.5) * cw,
            track = Math.max(0, 1 - Math.abs(Math.abs(mid - 3.3 * Math.sign(mid || 1)) - 0.78) / 0.6),
            h = Math.abs(Math.sin(r * 12.9898 + c * 78.233) * 43758.5453) % 1,
            al = (0.8 + 0.16 * h) * (1 - 0.3 * track);
          band(-1.5 + r, -0.5 + r, -W + c * cw, -W + (c + 1) * cw, (r + c) % 2 ? PB : PW, al, al);
        }
      }
      band(-1.72, -1.5, -W, W, PW, 0.9, 0.9);
      band(1.5, 1.72, -W, W, PW, 0.9, 0.9);
      band(-2.9, -1.95, -W, W, ACC, 0.62, 0.62);
      band(1.95, 2.9, -W, W, ACC, 0.62, 0.62);
    }
    // the grid: the same slots the race puts the cars in (see Race.js)
    if (spent()) yield;
    const DIG = [
      '010110010010111',
      '111001111100111',
      '111001111001111',
      '101101111001001',
      '111100111001111',
      '111100111101111',
      '111001010010010',
      '111101111101111',
    ];
    for (let k = 0; k < 8; k++) {
      if (spent(SL[18])) yield;
      const u = -(4 + k * 4.5) * t.ds,
        a = k % 2 ? 3.3 : -3.3,
        f = u + 3.1;
      band(f, f + 0.2, a - 1.75, a + 1.75, WHITE);
      for (const sd of [-1, 1]) {
        if (spent(SL[36])) yield;
        band(f - 2.6, f, a + sd * 1.75 - 0.08, a + sd * 1.75 + 0.08, WHITE);
      }
      for (const sd of [-1, 1]) {
        if (spent(SL[37])) yield;
        band(f - 0.9, f - 0.74, a + sd * 0.5 - 0.5, a + sd * 0.5 + 0.5, YEL);
      } // (where the front wheels stop)
      const px = 0.3,
        d = DIG[k];
      for (let r = 0; r < 5; r++) {
        if (spent(SL[38])) yield;
        for (let c = 0; c < 3; c++)
          if (d[r * 3 + c] === '1') band(f + 0.7 + (4 - r) * px, f + 0.7 + (5 - r) * px, a + (c - 1.5) * px, a + (c - 0.5) * px, k ? WHITE : YEL);
      }
      for (const sd of [-0.78, 0.78]) {
        if (spent(SL[19])) yield;
        const w = 0.17;
        quad(
          [
            [u - 1.6, a + sd - w],
            [u - 1.6, a + sd + w],
            [u + 15, a + sd * 1.05 + w * 0.7],
            [u + 15, a + sd * 1.05 - w * 0.7],
          ],
          DARK,
          [0.55, 0.55, 0, 0],
        );
      }
    }
    // down the edges: hatching in the centre-line colour, with a solid line inside it
    if (spent()) yield;
    for (const sd of [-1, 1]) {
      if (spent(SL[20])) yield;
      for (let u = -82; u < 6; u += 1.9) {
        if (spent(SL[39])) yield;
        quad(
          [
            [u, sd * (W - 0.15)],
            [u + 0.62, sd * (W - 0.15)],
            [u + 0.62 - 1.5, sd * (W - 1.75)],
            [u - 1.5, sd * (W - 1.75)],
          ],
          YEL,
          [0.9, 0.9, 0.9, 0.9],
        );
      }
      band(-84, 6, sd * (W - 2.0) - 0.07, sd * (W - 2.0) + 0.07, WHITE);
      band(-84, -3, sd * 6.75 - 0.06, sd * 6.75 + 0.06, WHITE, 0.25, 0.8);
    }
    // the lines that count down to it: closer together as it comes
    if (spent()) yield;
    [-88, -95, -104, -115, -128].forEach((u, j) => band(u, u + 0.55, -W, W, WHITE, 0.75 - j * 0.1, 0.75 - j * 0.1));
    // and away: three chevrons, in the colours of the kerbs
    if (spent()) yield;
    [
      [13, ACC, 0.95],
      [23, ACC2, 0.7],
      [33, ACC, 0.45],
    ].forEach(([u, k, al]) => {
      for (const sd of [-1, 1])
        quad(
          [
            [u, 0],
            [u + 2.2, 0],
            [u + 2.2 - 5.6, sd * 7.4],
            [u - 5.6, sd * 7.4],
          ],
          k,
          [al, al, al, al],
        );
    });
    if (spent()) yield;
    if (!pos.length) return;
    if (spent()) yield;
    const g = new BufferGeometry();
    if (spent()) yield;
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    if (spent()) yield;
    g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
    if (spent()) yield;
    g.setAttribute('color', new BufferAttribute(new Float32Array(col), 4));
    if (spent()) yield;
    g.computeBoundingSphere();
    if (spent()) yield;
    g.computeBoundingBox();
    if (spent()) yield;
    const mat = this._ctx.register(
      new MeshStandardMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        roughness: 0.82,
        metalness: 0,
        side: DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      }),
    );
    if (spent()) yield;
    const m = new Mesh(g, mat);
    if (spent()) yield;
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    m.renderOrder = 2;
    this.group.add(m);
  }

  /**
   * Lights set into the road. A line of them down the middle of the ordinary road, in the colour its centre line used to
   * be; through an open area they leave the middle and mark the line to drive instead, with a rail of larger ones either
   * side of it. They do not move and are not strips: nothing here should be mistaken for a boost.
   */
  *_buildStuds() {
    const t = this.track,
      n = t.count,
      pos = [],
      col = [],
      idx = [],
      A = new Vector3(),
      B = new Vector3();
    if (spent()) yield;
    const c = new Color(this.look.centre),
      k = 2.6 / Math.max(0.35, Math.max(c.r, c.g, c.b)),
      cr = c.r * k,
      cg = c.g * k,
      cb = c.b * k;
    // `slope`: metres the line it belongs to moves across the road per metre along it. A dash on a line that is crossing
    // the road is turned to lie along that line (and is as much longer as the line is), so a diagonal reads as one line of
    // dashes end to end, not as a staircase of dashes that each still point down the road.
    if (spent()) yield;
    const stud = (i, a, half, wide, dim = 1, slope = 0) => {
      // on water a pale light is pale on pale: there they are half as big again and the colour of a marker buoy
      const wet = this.riverMat && t.flags[i] & FLAG.RIVER;
      if (wet) {
        half *= 1.5;
        wide *= 1.6;
      }
      const q = i * 3,
        base = pos.length / 3,
        L = Math.sqrt(1 + slope * slope);
      sectionPoint(t, i, a - 0.5, 0.04, A, null);
      sectionPoint(t, i, a + 0.5, 0.04, B, null);
      const cx = (A.x + B.x) / 2,
        cy = (A.y + B.y) / 2,
        cz = (A.z + B.z) / 2,
        rx = B.x - A.x,
        ry = B.y - A.y,
        rz = B.z - A.z; // (the road's own right here, whatever its cross-section)
      const dx = ((t.tan[q] + rx * slope) / L) * half * L,
        dy = ((t.tan[q + 1] + ry * slope) / L) * half * L,
        dz = ((t.tan[q + 2] + rz * slope) / L) * half * L;
      const wx = ((rx - t.tan[q] * slope) / L) * wide,
        wy = ((ry - t.tan[q + 1] * slope) / L) * wide,
        wz = ((rz - t.tan[q + 2] * slope) / L) * wide;
      pos.push(
        cx - wx - dx,
        cy - wy - dy,
        cz - wz - dz,
        cx + wx - dx,
        cy + wy - dy,
        cz + wz - dz,
        cx - wx + dx,
        cy - wy + dy,
        cz - wz + dz,
        cx + wx + dx,
        cy + wy + dy,
        cz + wz + dz,
      );
      for (let v = 0; v < 4; v++)
        if (wet) col.push(3.6 * dim, 1.25 * dim, 0.4 * dim);
        else col.push(cr * dim, cg * dim, cb * dim);
      idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base, base + 2, base + 1, base + 1, base + 2, base + 3);
    };
    if (spent()) yield;
    for (let i = 0; i < n; i++) {
      if (spent(SL[21])) yield;
      const f = t.flags[i];
      if (!(f & FLAG.SURFACE) || f & FLAG.LAUNCH || t.halfWidth[i] < 4) continue;
      // (no line where the road is a square with many ways through it: the Deeps' market, sixty metres and more across. The
      //  owner: "the follow line on the ground in the market should just be removed here, it is wavy and messy and the market has
      //  many paths anyways".)
      if (t.halfWidth[i] > 55) continue;
      // (NO LINE ON THE FROZEN LAKE: the owner, 14 December, of Frostbite's Mirror Lake: "just removing the driving guide lines from
      //  the frozen lake part in that map, so it is just ice there when crossing the lake". Not Wake's pack ice (`look.packIce`).)
      if (this._isLake(i)) continue; // (no guide lights on any frozen water, pack ice included)
      const g = t.guide && !Number.isNaN(t.guide[i]) ? t.guide[i] : null;
      // ON OPEN WATER there is no paint: the line to drive was three rows of lights, the middle one dashed, and from the boat they
      // read as yellow lane paint floating on the river (RAPIDS-G7). There it is a single line of marker lights down the line to
      // drive, one every twelve metres, the colour of a buoy.
      const onRiver = this.riverMat && f & FLAG.RIVER;
      if (onRiver) {
        if (i % 6 === 0) stud(i, g !== null ? g : 0, 0.22, 0.14, 0.75);
        continue;
      }
      if (g !== null) {
        if (i % 2 === 0) {
          const ok = (j) => j >= 0 && j < n && !Number.isNaN(t.guide[j]),
            j0 = ok(i - 2) ? i - 2 : ok(i - 1) ? i - 1 : i,
            j1 = ok(i + 2) ? i + 2 : ok(i + 1) ? i + 1 : i,
            sl = j1 > j0 ? (t.guide[j1] - t.guide[j0]) / ((j1 - j0) * t.ds) : 0;
          stud(i, g, 0.5, 0.13, 1, sl);
          stud(i, g - 3.4, 0.8, 0.2, 1, sl);
          stud(i, g + 3.4, 0.8, 0.2, 1, sl);
        }
      } else if (i % 4 === 0) stud(i, 0, 0.45, 0.11, 0.8);
    }
    if (spent()) yield;
    if (!pos.length) return;
    if (spent()) yield;
    const geo = new BufferGeometry();
    if (spent()) yield;
    geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    if (spent()) yield;
    geo.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
    if (spent()) yield;
    geo.setIndex(idx);
    if (spent()) yield;
    geo.computeBoundingSphere();
    if (spent()) yield;
    geo.computeBoundingBox();
    if (spent()) yield;
    const m = new Mesh(geo, this.glowMat);
    if (spent()) yield;
    m.frustumCulled = false;
    m.matrixAutoUpdate = false;
    m.renderOrder = 3;
    this.group.add(m);
  }

  *_buildPads() {
    const t = this.track,
      n = t.count;
    const pos = [],
      uv = [],
      col = [],
      idx = [];
    const p = new Vector3(),
      under = [],
      underAux = [],
      underIdx = [],
      pk = [];
    // ── WHAT A PAD IS BUILT OF (N6, FROST-G7). A strip of light alone is light ADDED to the road: on a bright road at noon it
    // cannot be seen at all, and after dark it is a glowing sheet with no frame. On a road a pad is now a made thing under its
    // light: a dark steel grating set in the road a few centimetres proud, in a raised frame of the circuit's accent colour with
    // a bar across each end and lamps along both sides, so a driver finds it by day by its dark plate and bright frame and by
    // night by its light. A launch runway has a steel tread plate down each side with a row of lamps set in it, where its light
    // used to be a stud every two metres that blurred into a hot band at speed (SOL-G2). Lit geometry, in one mesh.
    const buckets = new Map(),
      bucket = (r) => {
        const k = 0; // (one mesh for the lap after all: a mesh for every 300 m cost more draws than the plates it saved)
        if (!buckets.has(k)) buckets.set(k, { fp: [], fn: [], fc: [], fu: [], fgp: [], fgc: [] });
        return buckets.get(k);
      };
    let BK = null;
    const Q = [new Vector3(), new Vector3(), new Vector3(), new Vector3()],
      QN = new Vector3();
    const ac = this.look.accent,
      frameCol = [ac[0] * 0.75, ac[1] * 0.75, ac[2] * 0.75],
      plateCol = [0.1, 0.1, 0.11],
      bezel = [0.05, 0.05, 0.055],
      bezelLt = [0.45, 0.45, 0.47],
      treadCol = [0.3, 0.31, 0.33];
    // a point of the section at sample i, `a` across and `h` up, moved `dz` metres along the road
    const at = (i, a, h, dz, out) => {
      sectionPoint(t, i, a, h, out, QN);
      out.x += t.tan[i * 3] * dz;
      out.y += t.tan[i * 3 + 1] * dz;
      out.z += t.tan[i * 3 + 2] * dz;
      return out;
    };
    // a lit quad wound to face (nx, ny, nz); uvs in metres (across, along)
    const fq = (A, B, C, D, nx, ny, nz, k, uvs = null) => {
      const ux = B.x - A.x,
        uy = B.y - A.y,
        uz = B.z - A.z,
        vx = C.x - A.x,
        vy = C.y - A.y,
        vz = C.z - A.z,
        ok = (uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz >= 0,
        P = [A, B, C, D],
        U = uvs || [0, 0, 0, 0, 0, 0, 0, 0];
      for (const v of ok ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) {
        BK.fp.push(P[v].x, P[v].y, P[v].z);
        BK.fn.push(nx, ny, nz);
        BK.fc.push(k[0], k[1], k[2]);
        BK.fu.push(U[v * 2], U[v * 2 + 1]);
      }
    };
    const gq = (A, B, C, D, k) => {
      for (const v of [A, B, C, A, C, D, A, C, B, A, D, C]) {
        BK.fgp.push(v.x, v.y, v.z);
        BK.fgc.push(k.r, k.g, k.b);
      }
    };
    // a raised band along the road from row r0 to r1 between a0(i) and a1(i), its top h up, its sides down into the road
    const band = (r0, r1, a0f, a1f, h, k, KS0 = 1, caps = true, grate = true) => {
      for (let r = r0; r < r1; r++) {
        const i = ((r % n) + n) % n,
          j = (((r + 1) % n) + n) % n,
          KS = t.kc[i] > 1e-4 || t.kc[j] > 1e-4 ? KS0 : 1; // (across a flat section one quad follows it exactly)
        for (let q = 0; q < KS; q++) {
          const ai0 = a0f(i) + ((a1f(i) - a0f(i)) * q) / KS,
            ai1 = a0f(i) + ((a1f(i) - a0f(i)) * (q + 1)) / KS,
            aj0 = a0f(j) + ((a1f(j) - a0f(j)) * q) / KS,
            aj1 = a0f(j) + ((a1f(j) - a0f(j)) * (q + 1)) / KS;
          at(i, ai0, h, 0, Q[0]);
          at(i, ai1, h, 0, Q[1]);
          at(j, aj1, h, 0, Q[2]);
          at(j, aj0, h, 0, Q[3]);
          const nx = QN.x,
            ny = QN.y,
            nz = QN.z;
          fq(
            Q[0],
            Q[1],
            Q[2],
            Q[3],
            nx,
            ny,
            nz,
            k,
            grate ? [ai0, (r - r0) * t.ds, ai1, (r - r0) * t.ds, aj1, (r + 1 - r0) * t.ds, aj0, (r + 1 - r0) * t.ds] : null,
          );
        }
        if (h > 0.068)
          for (const [af, sd] of [
            [a0f, -1],
            [a1f, 1],
          ]) {
            at(i, af(i), h, 0, Q[0]);
            at(j, af(j), h, 0, Q[1]);
            at(j, af(j), -0.03, 0, Q[2]);
            at(i, af(i), -0.03, 0, Q[3]);
            const o = i * 3;
            fq(Q[0], Q[1], Q[2], Q[3], t.rgt[o] * sd, t.rgt[o + 1] * sd, t.rgt[o + 2] * sd, k);
          }
      }
      if (caps)
        for (const [r, sd] of [
          [r0, -1],
          [r1, 1],
        ]) {
          const i = ((r % n) + n) % n,
            o = i * 3;
          at(i, a0f(i), h, 0, Q[0]);
          at(i, a1f(i), h, 0, Q[1]);
          at(i, a1f(i), -0.03, 0, Q[2]);
          at(i, a0f(i), -0.03, 0, Q[3]);
          fq(Q[0], Q[1], Q[2], Q[3], t.tan[o] * sd, t.tan[o + 1] * sd, t.tan[o + 2] * sd, k);
        }
    };
    // a raised block across the road at sample i, from a0 to a1, dz0 to dz1 metres along, its top h up
    const block = (i, a0, a1, dz0, dz1, h, k, KS = 1) => {
      const o = i * 3;
      for (let q = 0; q < KS; q++) {
        const b0 = a0 + ((a1 - a0) * q) / KS,
          b1 = a0 + ((a1 - a0) * (q + 1)) / KS;
        at(i, b0, h, dz0, Q[0]);
        at(i, b1, h, dz0, Q[1]);
        at(i, b1, h, dz1, Q[2]);
        at(i, b0, h, dz1, Q[3]);
        fq(Q[0], Q[1], Q[2], Q[3], QN.x, QN.y, QN.z, k);
      }
      for (const [dz, sd] of [
        [dz0, -1],
        [dz1, 1],
      ]) {
        at(i, a0, h, dz, Q[0]);
        at(i, a1, h, dz, Q[1]);
        at(i, a1, -0.03, dz, Q[2]);
        at(i, a0, -0.03, dz, Q[3]);
        fq(Q[0], Q[1], Q[2], Q[3], t.tan[o] * sd, t.tan[o + 1] * sd, t.tan[o + 2] * sd, k);
      }
      for (const [a, sd] of [
        [a0, -1],
        [a1, 1],
      ]) {
        at(i, a, h, dz0, Q[0]);
        at(i, a, h, dz1, Q[1]);
        at(i, a, -0.03, dz1, Q[2]);
        at(i, a, -0.03, dz0, Q[3]);
        fq(Q[0], Q[1], Q[2], Q[3], t.rgt[o] * sd, t.rgt[o + 1] * sd, t.rgt[o + 2] * sd, k);
      }
    };
    // a lamp lens a hair over the top of a block (both faces drawn: glow)
    const lens = (i, a0, a1, dz0, dz1, h, k) =>
      gq(at(i, a0, h, dz0, Q[0]).clone(), at(i, a1, h, dz0, Q[1]).clone(), at(i, a1, h, dz1, Q[2]).clone(), at(i, a0, h, dz1, Q[3]).clone(), k);
    const fixture = (r0, r1, a0f, a1f, launch, color) => {
      BK = bucket(r0);
      const lampK = color.clone().multiplyScalar(launch ? 0.14 : 0.45); // (bright enough to find, not so bright that a row of them blurs into a band at speed)
      if (!launch) {
        band(
          r0,
          r1,
          (i) => a0f(i) - 0.14,
          (i) => a1f(i) + 0.14,
          0.028,
          plateCol,
          6,
          false,
        );
        band(
          r0,
          r1,
          (i) => a0f(i) - 0.36,
          (i) => a0f(i) - 0.14,
          0.07,
          frameCol,
          1,
          true,
          false,
        );
        band(
          r0,
          r1,
          (i) => a1f(i) + 0.14,
          (i) => a1f(i) + 0.36,
          0.07,
          frameCol,
          1,
          true,
          false,
        );
        const i0 = ((r0 % n) + n) % n,
          i1 = ((r1 % n) + n) % n;
        block(i0, a0f(i0) - 0.36, a1f(i0) + 0.36, -0.32, -0.01, 0.07, frameCol, 6);
        block(i1, a0f(i1) - 0.36, a1f(i1) + 0.36, 0.01, 0.32, 0.07, frameCol, 6);
        // lamps along both sides, set into the frame
        for (let r = r0 + 1; r < r1; r += 2) {
          const i = ((r % n) + n) % n;
          for (const a of [a0f(i) - 0.25, a1f(i) + 0.25]) lens(i, a - 0.08, a + 0.08, -0.35, 0.35, 0.078, lampK);
        }
        return;
      }
      // a launch runway: a steel tread plate down each side, an accent rail along its inner edge and a dark one along its outer,
      // and every four metres a lamp: a pale housing, a dark bezel, the lens
      for (const e of [-1, 1]) {
        const lo = (i) => (e > 0 ? t.halfWidth[i] * 0.6 : -t.halfWidth[i] * 0.86),
          hi = (i) => (e > 0 ? t.halfWidth[i] * 0.86 : -t.halfWidth[i] * 0.6),
          inner = (i) => e * t.halfWidth[i] * 0.6,
          outer = (i) => e * t.halfWidth[i] * 0.86;
        band(r0, r1, lo, hi, 0.028, treadCol, 3);
        band(
          r0,
          r1,
          (i) => inner(i) - 0.12,
          (i) => inner(i) + 0.12,
          0.065,
          frameCol,
          1,
          true,
          false,
        );
        band(
          r0,
          r1,
          (i) => outer(i) - 0.1,
          (i) => outer(i) + 0.1,
          0.05,
          bezel,
          1,
          true,
          false,
        );
        for (let r = r0 + 1; r < r1; r += 3) {
          const i = ((r % n) + n) % n,
            a = e * t.halfWidth[i] * 0.73;
          block(i, a - 0.55, a + 0.55, -0.32, 0.32, 0.05, bezelLt);
          block(i, a - 0.43, a + 0.43, -0.21, 0.21, 0.062, bezel);
          lens(i, a - 0.38, a + 0.38, -0.16, 0.16, 0.072, lampK);
        }
      }
    };
    if (spent()) yield;
    const addStrip = (u0, u1, a0f, a1f, color, plain = false, bare = false, launch = false) => {
      // bare: no dark mat under it, even on water      // plain: arrows only, no solid lines down its edges
      const r0 = Math.ceil(u0),
        r1 = Math.floor(u1);
      if (r1 - r0 < 2) return;
      // A strip is light added to what is under it, and on bright water that is nothing to see. Where it lies on water it gets
      // a dark mat under it first (a raft of lily leaves, as far as the eye is concerned), a little wider than the strip.
      // And where it lies on the GLASS of a pipe (a pad up the wall of the Zero-G Tube): the glass is all but unseen, so the
      // strip was a sheet of light hanging in space across the pipe's hoops (a helper driving Starfall took them for sign
      // panels cutting through the rings). There it gets a dark plate under it too, bent to the wall.
      const i0 = ((r0 % n) + n) % n,
        sol = this._solidHalf(),
        onGlass = !!this._pipeRun[i0] && Math.max(Math.abs(a0f(i0)), Math.abs(a1f(i0))) > sol[i0] + 0.2;
      // (a launch runway on the river is `bare`: no dark water under it, but its light is still the light of jets under water)
      const wet = onGlass ? 2 : this.riverMat && t.flags[i0] & FLAG.RIVER ? 1 : 0;
      // (on glass there is no plate any more: the plate under the strip was what made it a sheet hanging across the pipe)
      if (wet === 1 && !bare) {
        // (bent to the surface it lies on, as the strip is: with two points across it was a flat chord, and on the water walls
        //  of a halfpipe it stood most of a metre off the curve, a dark sheet with its own thickness)
        const b0 = under.length / 3,
          UK = 10,
          n0 = r1 - r0 + 2;
        for (let r = r0 - 1; r <= r1 + 1; r++) {
          const i = ((r % n) + n) % n,
            lo = a0f(i) - 0.7,
            hi = a1f(i) + 0.7;
          for (let k = 0; k <= UK; k++) {
            sectionPoint(t, i, lo + ((hi - lo) * k) / UK, 0.03, p, null);
            under.push(p.x, p.y, p.z);
            underAux.push(k / UK, (r - r0 + 1) / n0, 0);
          }
        }
        for (let r = 0; r < n0; r++)
          for (let k = 0; k < UK; k++) {
            const A = b0 + r * (UK + 1) + k;
            underIdx.push(A, A + 1, A + UK + 1, A + 1, A + UK + 2, A + UK + 1);
          }
      }
      const K = 10,
        base = pos.length / 3;
      for (let r = r0; r <= r1; r++) {
        const i = ((r % n) + n) % n;
        const a0 = a0f(i),
          a1 = a1f(i);
        for (let k = 0; k <= K; k++) {
          sectionPoint(t, i, a0 + ((a1 - a0) * k) / K, 0.05, p, null);
          pos.push(p.x, p.y, p.z);
          uv.push(plain ? 0.11 + (0.78 * k) / K : k / K, (r - r0) * t.ds);
          pk.push((r - r0) / (r1 - r0), wet + (launch ? 3 : 0));
          col.push(color.r, color.g, color.b);
        }
      }
      for (let r = 0; r < r1 - r0; r++)
        for (let k = 0; k < K; k++) {
          const A = base + r * (K + 1) + k,
            B = A + 1,
            C = A + K + 1,
            D = C + 1;
          idx.push(A, B, C, B, D, C);
        }
      // (THE OWNER, after round 13: a boost pad is light on the road, "holograms or something digital on the ground"; a grating in
      //  a raised frame "defeats the point of it being on a road, that would be a hazard to the cars". A road pad has NO built
      //  parts: no plate, no frame, no lamps. Only a launch runway keeps its tread plates and lamps down the sides.)
      // (AND A LAUNCH RUNWAY HAS NONE EITHER NOW. Shown a still of one with its steel tread plates down the sides, the owner:
      //  "the asthetic of those launch ramps are terrible now too, same problem". Every strip that shoves a car, pad or
      //  runway, is light on the road and nothing else: the same chevrons, in the runway's own colour.)
      void fixture;
    };
    if (spent()) yield;
    for (const pad of t.pads) {
      if (spent(SL[40])) yield;
      addStrip(
        pad.u0,
        pad.u1,
        () => pad.a0,
        () => pad.a1,
        this.pal.pad,
      );
    }
    // (Forks are announced by the gantry over them and nothing on the ground: running arrows there read as boost strips.)
    // launchers get a full-width hot-pink runway
    if (spent()) yield;
    let i = 0;
    while (i < n) {
      if (spent(SL[22])) yield;
      if (t.flags[i] & FLAG.LAUNCH) {
        let j = i;
        while (j < n && t.flags[j] & FLAG.LAUNCH) {
          if (spent(SL[41])) yield;
          j++;
        }
        // (on a river the runway has no dark mat under it: black and yellow from bank to bank, the ramp was not water any more.
        // The chevrons are light on the water itself)
        addStrip(
          i,
          j - 1,
          (k) => -t.halfWidth[k] * 0.9,
          (k) => t.halfWidth[k] * 0.9,
          this.pal.launch,
          false,
          !!(this.riverMat && t.flags[i] & FLAG.RIVER),
          true,
        );
        i = j;
      } else i++;
    }
    if (spent()) yield;
    const g = new BufferGeometry();
    if (spent()) yield;
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    if (spent()) yield;
    g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
    if (spent()) yield;
    g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
    g.setAttribute('pk', new BufferAttribute(new Float32Array(pk), 2));
    if (spent()) yield;
    g.setIndex(idx);
    if (spent()) yield;
    const m = new Mesh(g, this.padMat);
    if (spent()) yield;
    m.frustumCulled = false;
    m.renderOrder = 4;
    m.matrixAutoUpdate = false;
    this.group.add(m);
    if (spent()) yield;
    if (under.length) {
      const ug = new BufferGeometry();
      ug.setAttribute('position', new BufferAttribute(new Float32Array(under), 3));
      ug.setAttribute('aux', new BufferAttribute(new Float32Array(underAux), 3));
      ug.setIndex(underIdx);
      const um = new Mesh(
        ug,
        new ShaderMaterial({
          vertexShader: PADMAT_VERT,
          fragmentShader: PADMAT_FRAG,
          uniforms: { uTime: this.padMat.uniforms.uTime },
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }),
      );
      um.frustumCulled = false;
      um.renderOrder = 3.5;
      um.matrixAutoUpdate = false;
      this.group.add(um);
    }
    if (spent()) yield;
    const plateMat = buckets.size
      ? this._ctx.register(
          new MeshStandardMaterial({
            color: 0xffffff,
            vertexColors: true,
            map: gratingTexture(),
            roughness: 0.48,
            metalness: 0.6,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1,
          }),
        )
      : null;
    for (const { fp, fn, fc, fu, fgp, fgc } of buckets.values()) {
      if (spent()) yield;
      if (fp.length) {
        const fg = new BufferGeometry();
        fg.setAttribute('position', new BufferAttribute(new Float32Array(fp), 3));
        fg.setAttribute('normal', new BufferAttribute(new Float32Array(fn), 3));
        fg.setAttribute('color', new BufferAttribute(new Float32Array(fc), 3));
        fg.setAttribute('uv', new BufferAttribute(new Float32Array(fu), 2));
        fg.computeBoundingSphere();
        const fm = new Mesh(fg, plateMat);
        fm.receiveShadow = true;
        fm.matrixAutoUpdate = false;
        this.group.add(fm);
      }
      if (fgp.length) {
        const gg = new BufferGeometry();
        gg.setAttribute('position', new BufferAttribute(new Float32Array(fgp), 3));
        gg.setAttribute('color', new BufferAttribute(new Float32Array(fgc), 3));
        gg.computeBoundingSphere();
        const gm = new Mesh(gg, this.glowMat);
        gm.matrixAutoUpdate = false;
        gm.renderOrder = 3;
        this.group.add(gm);
      }
    }
  }

  // GATES. Over open road a gate is a portal: a trussed steel arch (a box-section inner chord, a lighter outer chord that
  // stands off it most at the crown, struts and diagonals between them) springing from two columns that stand just outside
  // the deck's flanks on outriggers clamped under the deck, with collars and base plates where the parts meet; a line of
  // light set into the arch's inner face and lamp heads hung from it light the road under it. (It was one thin torus with a
  // glowing line inside it and its ends hanging below the deck into the air: at dusk a hot ring, from the side a dome:
  // SOL-G2, FRO-6, FROST-G9.) Around a pipe it is still a full hoop. Each run of gates is one lit mesh and one glow mesh.
  *_buildGates(ctx) {
    const t = this.track,
      n = t.count;
    const list = [];
    let last = -100;
    for (let i = 0; i < n; i++) {
      if (spent(SL[23])) yield;
      const f = t.flags[i];
      if (!(f & FLAG.SURFACE)) continue;
      const ang = t.halfWidth[i] * t.kc[i];
      const pipe = ang > 2.4,
        half = ang > 1.2 && !pipe;
      const want = f & FLAG.GATES || f & FLAG.LAUNCH || pipe;
      const spacing = pipe ? 7 : f & FLAG.LAUNCH ? 9 : 10; // samples
      if (want && !half && i - last >= spacing) {
        list.push(i);
        last = i;
      }
    }
    if (spent()) yield;
    const bodyMat = ctx.register(new MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.42, metalness: 0.65 }));
    if (spent()) yield;
    const c = new Color();
    const G = new Color(this.look.gate),
      steel = [G.r, G.g, G.b],
      web = [G.r * 1.6 + 0.02, G.g * 1.6 + 0.02, G.b * 1.6 + 0.02],
      ac = this.look.accent,
      collar = [ac[0] * 0.55, ac[1] * 0.55, ac[2] * 0.55],
      plate = [0.16, 0.16, 0.17];
    // ── one portal, in the road's frame at sample i: x across (right), y up off the road, z along it ──
    const lampK = this.pal.white.clone().multiplyScalar(0.5);
    const arch = (i, lp, ln, lc, gp, gc, glowK, isHoop = false, bright = false) => {
      const o = i * 3,
        R = [t.rgt[o], t.rgt[o + 1], t.rgt[o + 2]],
        N = [t.nrm[o], t.nrm[o + 1], t.nrm[o + 2]],
        T = [t.tan[o], t.tan[o + 1], t.tan[o + 2]],
        C = [t.pos[o], t.pos[o + 1], t.pos[o + 2]],
        hw = t.halfWidth[i];
      const W = (x, y, z) => [C[0] + R[0] * x + N[0] * y + T[0] * z, C[1] + R[1] * x + N[1] * y + T[1] * z, C[2] + R[2] * x + N[2] * y + T[2] * z];
      const D = (x, y, z) => [R[0] * x + N[0] * y + T[0] * z, R[1] * x + N[1] * y + T[1] * z, R[2] * x + N[2] * y + T[2] * z];
      // a quad of four local points, wound to face `nl` (local)
      const quad = (a, b, cc, d, nl, k, glow = false) => {
        const A = W(...a),
          B = W(...b),
          Cc = W(...cc),
          Dd = W(...d),
          nw = D(...nl);
        const ux = B[0] - A[0],
          uy = B[1] - A[1],
          uz = B[2] - A[2],
          vx = Cc[0] - A[0],
          vy = Cc[1] - A[1],
          vz = Cc[2] - A[2];
        const ok = (uy * vz - uz * vy) * nw[0] + (uz * vx - ux * vz) * nw[1] + (ux * vy - uy * vx) * nw[2] >= 0;
        const vs = ok ? [A, B, Cc, A, Cc, Dd] : [A, Cc, B, A, Dd, Cc];
        for (const v of vs) {
          if (glow) {
            gp.push(v[0], v[1], v[2]);
            gc.push(k.r, k.g, k.b);
          } else {
            lp.push(v[0], v[1], v[2]);
            ln.push(nw[0], nw[1], nw[2]);
            lc.push(k[0], k[1], k[2]);
          }
        }
      };
      // a bar from (x0,y0) to (x1,y1) in the arch's plane: `th` thick in that plane, `zd` deep along the road, centred on z
      const bar = (x0, y0, x1, y1, th, zd, k, z = 0, caps = true) => {
        const L = Math.hypot(x1 - x0, y1 - y0) || 1,
          ux = (x1 - x0) / L,
          uy = (y1 - y0) / L,
          vx = -uy * th * 0.5,
          vy = ux * th * 0.5,
          z0 = z - zd * 0.5,
          z1 = z + zd * 0.5;
        const p = (x, y, s, zz) => [x + vx * s, y + vy * s, zz];
        const a0 = p(x0, y0, -1, z0),
          a1 = p(x0, y0, 1, z0),
          a2 = p(x0, y0, 1, z1),
          a3 = p(x0, y0, -1, z1),
          b0 = p(x1, y1, -1, z0),
          b1 = p(x1, y1, 1, z0),
          b2 = p(x1, y1, 1, z1),
          b3 = p(x1, y1, -1, z1);
        quad(a1, b1, b2, a2, [-uy, ux, 0], k);
        quad(a0, a3, b3, b0, [uy, -ux, 0], k);
        quad(a0, b0, b1, a1, [0, 0, -1], k);
        quad(a3, a2, b2, b3, [0, 0, 1], k);
        if (caps) {
          quad(a0, a1, a2, a3, [-ux, -uy, 0], k);
          quad(b0, b3, b2, b1, [ux, uy, 0], k);
        }
      };
      if (isHoop) {
        // A HOOP round a pipe (N7, STAR-G12: it was a plain glowing torus): a box-section ring in eight bolted segments, a
        // collar at each joint, a lit channel in its inner face and a lamp at every other joint, all just outside the glass.
        const rc = 1 / t.kc[i],
          rr = rc + 0.42,
          SEG = 24,
          ang = (j) => -Math.PI / 2 + (2 * Math.PI * j) / SEG,
          Ph = (r, a) => [Math.cos(a) * r, rc + Math.sin(a) * r];
        for (let j = 0; j < SEG; j++) {
          const [x0, y0] = Ph(rr, ang(j)),
            [x1, y1] = Ph(rr, ang(j + 1));
          bar(x0, y0, x1, y1, 0.3, 0.42, steel, 0, false);
          const [g0, h0] = Ph(rr - 0.155, ang(j)),
            [g1, h1] = Ph(rr - 0.155, ang(j + 1)),
            am = (ang(j) + ang(j + 1)) / 2;
          // (A RING OF LIGHT AGAIN, as the arches are. The owner, of The Barrel beside the old game's: "this used to have rings
          //  that were lite .. the rings are not lite". The hoop had a 12 cm line of light in its inner face; its whole inner
          //  face and the two faces the driver sees are lit now.)
          quad([g0, h0, -0.2], [g1, h1, -0.2], [g1, h1, 0.2], [g0, h0, 0.2], [-Math.cos(am), -Math.sin(am), 0], glowK, true);
          {
            const [p0, q0] = Ph(rr - 0.14, ang(j)),
              [p1, q1] = Ph(rr - 0.14, ang(j + 1)),
              [s0, t0] = Ph(rr + 0.14, ang(j)),
              [s1, t1] = Ph(rr + 0.14, ang(j + 1));
            for (const z of [-0.215, 0.215]) quad([p0, q0, z], [p1, q1, z], [s1, t1, z], [s0, t0, z], [0, 0, Math.sign(z)], glowK, true);
          }
        }
        for (let j = 0; j < SEG; j += 3) {
          const a = ang(j),
            [x0, y0] = Ph(rr - 0.19, a),
            [x1, y1] = Ph(rr + 0.21, a);
          bar(x0, y0, x1, y1, 0.34, 0.56, collar);
          if (j % 6 === 0 && Math.abs(a + Math.PI / 2) > 0.1) {
            const [lx, ly] = Ph(rr - 0.2, a + 0.13),
              dx = -Math.cos(a + 0.13),
              dy = -Math.sin(a + 0.13);
            quad(
              [lx + dy * 0.12, ly - dx * 0.12, -0.12],
              [lx - dy * 0.12, ly + dx * 0.12, -0.12],
              [lx - dy * 0.12, ly + dx * 0.12, 0.12],
              [lx + dy * 0.12, ly - dx * 0.12, 0.12],
              [dx, dy, 0],
              this.pal.white.clone().multiplyScalar(0.5),
              true,
            );
          }
        }
        return;
      }
      const X = hw + 1.3, // the columns' centres: clear of the flanks (their outer lip is 0.86 m out from the road's edge)
        HS = 3.2, // where the arch springs from them
        S = 12,
        th = (j) => (Math.PI * j) / S;
      // the arch: inner chord a box section; outer chord lighter, off the inner most at the crown; struts and diagonals
      const rin = X,
        rout = (a) => X + 0.25 + 1.15 * Math.pow(Math.sin(a), 0.8);
      const P = (r, a) => [Math.cos(a) * r, HS + Math.sin(a) * r];
      for (let j = 0; j < S; j++) {
        const a0 = th(j),
          a1 = th(j + 1),
          [x0, y0] = P(rin, a0),
          [x1, y1] = P(rin, a1),
          [u0, v0] = P(rout(a0), a0),
          [u1, v1] = P(rout(a1), a1);
        bar(x0, y0, x1, y1, 0.5, 0.56, steel, 0, false);
        bar(u0, v0, u1, v1, 0.2, 0.3, steel, 0, false);
        if (j > 0) bar(x0, y0, u0, v0, 0.12, 0.16, web, 0, false);
        if (j > 0 && j < S - 1 && j % 3 !== 0) bar(j % 2 ? x0 : u0, j % 2 ? y0 : v0, j % 2 ? u1 : x1, j % 2 ? v1 : y1, 0.1, 0.12, web, 0, false);
      }
      // the line of light in the inner face of the inner chord, in a channel (a hair proud of the face)
      const r0 = rin - 0.255;
      for (let j = 0; j < S; j++) {
        const a0 = th(j),
          a1 = th(j + 1),
          [x0, y0] = P(r0, a0),
          [x1, y1] = P(r0, a1);
        const hz = bright ? 0.27 : 0.07;
        quad([x0, y0, -hz], [x1, y1, -hz], [x1, y1, hz], [x0, y0, hz], [-Math.cos((a0 + a1) / 2), -Math.sin((a0 + a1) / 2), 0], glowK, true);
        // (OVER A LAUNCH RUNWAY THE RING IS A RING OF LIGHT AGAIN. The owner, with a still of the old game beside the new: "they
        //  both feel brighter then current game really .. like we lost a lot of the lighting". The old ring was a glowing hoop;
        //  the arch that replaced it had one 14 cm line of light in its inner face, at 0.42 of the colour, edge on to the
        //  driver. Its inner chord is lit on the faces the driver sees now, and at the colour's full strength.)
        if (bright) {
          const [p0, q0] = P(rin - 0.24, a0),
            [p1, q1] = P(rin - 0.24, a1),
            [s0, t0] = P(rin + 0.2, a0),
            [s1, t1] = P(rin + 0.2, a1);
          for (const z of [-0.29, 0.29]) quad([p0, q0, z], [p1, q1, z], [s1, t1, z], [s0, t0, z], [0, 0, Math.sign(z)], glowK, true);
        }
      }
      // lamp heads hung under the inner chord, their lenses looking down at the road
      for (const a of [0.62, 1.5708, 2.52]) {
        const [x, y] = P(rin - 0.25, a),
          dx = -Math.cos(a),
          dy = -Math.sin(a);
        bar(x - dx * 0.02, y - dy * 0.02, x + dx * 0.24, y + dy * 0.24, 0.34, 0.34, plate, 0.0, false);
        const lx = x + dx * 0.25,
          ly = y + dy * 0.25,
          px = -dy * 0.13,
          py = dx * 0.13;
        quad(
          [lx - px, ly - py, -0.13],
          [lx + px, ly + py, -0.13],
          [lx + px, ly + py, 0.13],
          [lx - px, ly - py, 0.13],
          [dx, dy, 0],
          this.pal.white.clone().multiplyScalar(0.55),
          true,
        );
      }
      for (const e of [-1, 1]) {
        const x = e * X;
        // the column, from its outrigger to the springing
        bar(x, -1.38, x, HS + 0.02, 0.5, 0.56, steel);
        // collar at the springing
        bar(x, HS - 0.5, x, HS - 0.05, 0.62, 0.68, collar);
        // the outrigger under the deck (its top 3 cm into the belly), its base plate, and a knee brace up to the column
        bar(e * (hw - 0.7), -1.32, e * (X + 0.5), -1.32, 0.42, 0.7, steel);
        bar(e * (X - 0.45), -1.56, e * (X + 0.45), -1.56, 0.08, 0.8, plate);
        bar(e * (hw + 0.1), -1.15, x - e * 0.25, -0.35, 0.14, 0.2, web, 0.0);
        // a lamp on the column's inner face at head height, lighting the kerb
        bar(x - e * 0.25, 1.75, x - e * 0.45, 1.75, 0.3, 0.3, plate);
        // (a lamp is a lamp: warm white, not the zone's colour, which in the blur read as pink smears either side)
        quad([x - e * 0.46, 1.62, -0.11], [x - e * 0.46, 1.88, -0.11], [x - e * 0.46, 1.88, 0.11], [x - e * 0.46, 1.62, 0.11], [-e, 0, 0], lampK, true);
      }
    };
    const place = (items, isHoop) => {
      if (!items.length) return;
      const lp = [],
        ln = [],
        lc = [],
        gp = [],
        gc = [];
      items.forEach((i, k) => {
        const f = t.flags[i];
        if (isHoop)
          c.copy(k % 2 ? this.pal.magnet : this.pal.launch); // (at the colour's full strength, as the arches are: it was half)
        else c.copy(f & FLAG.LAUNCH ? this.pal.launch : f & FLAG.MAGNET ? this.pal.magnet : this.pal.base); // (EVERY ARCH, not only a launch runway's, is a ring of light at its colour's full strength: the owner, of the gates at
        //  Lantern Bay, "I suspect these rings are much dimmer then they used to be ..we need to check for other rings and
        //  spots we likely dimmed too much". They were at 0.6 and 0.42, one thin line each.)
        arch(i, lp, ln, lc, gp, gc, c.clone(), isHoop, !isHoop);
      });
      const bg = new BufferGeometry();
      bg.setAttribute('position', new BufferAttribute(new Float32Array(lp), 3));
      bg.setAttribute('normal', new BufferAttribute(new Float32Array(ln), 3));
      bg.setAttribute('color', new BufferAttribute(new Float32Array(lc), 3));
      bg.computeBoundingSphere();
      const body = new Mesh(bg, bodyMat);
      // (they do not cast: a gate every twenty metres drawn again into each shadow cascade cost more than its thin shadow is worth)
      body.castShadow = false;
      body.receiveShadow = true;
      body.matrixAutoUpdate = false;
      const gg = new BufferGeometry();
      gg.setAttribute('position', new BufferAttribute(new Float32Array(gp), 3));
      gg.setAttribute('color', new BufferAttribute(new Float32Array(gc), 3));
      gg.computeBoundingSphere();
      const glow = new Mesh(gg, this.glowMat);
      glow.matrixAutoUpdate = false;
      glow.renderOrder = 3;
      this.group.add(body, glow);
    };
    // one mesh (or instanced pair, for hoops) per contiguous run of gates
    if (spent()) yield;
    let run = [];
    const flush = () => {
      if (!run.length) return;
      place(run, t.halfWidth[run[0]] * t.kc[run[0]] > 2.4);
      run = [];
    };
    if (spent()) yield;
    for (const i of list) {
      if (spent(SL[24])) yield;
      const hoop = t.halfWidth[i] * t.kc[i] > 2.4;
      if (run.length && (i - run[run.length - 1] > 30 || hoop !== t.halfWidth[run[0]] * t.kc[run[0]] > 2.4 || run.length >= 40)) flush();
      run.push(i);
    }
    if (spent()) yield;
    flush();
    if (spent()) yield;
    this.gateSamples = list; // audio uses these for pass-by whooshes
  }

  // Small lights along the rail crowns — peripheral flicker sells speed.
  *_buildRailLights() {
    const t = this.track,
      n = t.count;
    const items = [];
    // two interleaved passes, so drawing only the first half still gives evenly spaced lights
    for (const start of [0, 6]) {
      if (spent(SL[42])) yield;
      for (let i = start; i < n; i += 12) {
        if (spent()) yield;
        if ((t.flags[i] & (FLAG.SURFACE | FLAG.RAIL)) !== (FLAG.SURFACE | FLAG.RAIL)) continue;
        if (t.halfWidth[i] * t.kc[i] > 2.6) continue;
        items.push(i);
      }
    }
    if (spent()) yield;
    const geo = new BoxGeometry(0.16, 0.1, 0.9);
    if (spent()) yield;
    const mat = new MeshBasicMaterial({ toneMapped: false });
    if (spent()) yield;
    const mesh = new InstancedMesh(geo, mat, items.length * 2);
    if (spent()) yield;
    const m4 = new Matrix4(),
      p = new Vector3(),
      c = new Color();
    if (spent()) yield;
    let k = 0;
    for (const i of items) {
      if (spent(SL[25])) yield;
      const o = i * 3,
        T = t.tan,
        N = t.nrm,
        R = t.rgt;
      for (const e of [1, -1]) {
        if (spent(SL[26])) yield;
        sectionPoint(t, i, e * (t.halfWidth[i] + 0.36), 0.96, p, null);
        m4.set(R[o], N[o], -T[o], p.x, R[o + 1], N[o + 1], -T[o + 1], p.y, R[o + 2], N[o + 2], -T[o + 2], p.z, 0, 0, 0, 1);
        if (t.flags[i] & (e > 0 ? FLAG.OPEN_R : FLAG.OPEN_L)) m4.makeScale(0, 0, 0);
        mesh.setMatrixAt(k, m4);
        c.copy(t.flags[i] & FLAG.MAGNET ? this.pal.magnet : this.pal.white).multiplyScalar(e > 0 ? 1 : 0.9);
        mesh.setColorAt(k, c);
        k++;
      }
    }
    if (spent()) yield;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    if (spent()) yield;
    this.group.add(mesh);
    if (spent()) yield;
    this.railLights = mesh;
    this.railLightTotal = items.length * 2;
  }
}

export { sectionPoint };
