// Machinery every world's dressing shares: occupancy, instanced scatter, terrain islands,
// spectator batching, things that move, weather particles, density control and teardown.
// What gets built with it is entirely up to each world (see scenery/*.js).
import { PX } from '../core/Px.js';
import { Floats, Corners } from '../render/Grow.js';
import { propKit, heavyBatch } from './PropDef.js';
import { normalsSteps } from './NormalsSteps.js';
import { spent, slots } from '../core/Slice.js';
import { extraProps, routesStep, obstaclesStep, gapsStep, underStep, forksStep, extrasLife } from './Extras.js';
import { showSetup, showTick } from './Shows.js';
import { crabsTick } from './Crabs.js';
import { creaturesTick } from './Creatures.js';
import { crowdKinds, skaters, FIG_DECL, FIG_WEAR, FIG_CHEER, FIG_COLOUR } from './Crowd.js';
import { addHook } from '../render/Graphics.js';
import {
  BatchedMesh,
  AdditiveBlending,
  CustomBlending,
  DstAlphaFactor,
  OneFactor,
  ZeroFactor,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Euler,
  Group,
  InstancedMesh,
  InstancedBufferAttribute,
  DynamicDrawUsage,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NormalBlending,
  Points,
  Quaternion,
  ShaderMaterial,
  Sphere,
  Frustum,
  UniformsLib,
  UniformsUtils,
  Vector2,
  Vector3,
} from 'three';
import { Geo, withLod } from './Geo.js';
import { Scatter } from './Scatter.js';
import { Occupancy } from './Occupancy.js';
import { makeIsland, shoreFit } from './Terrain.js';
import { TrackFrame, FEATURE_AKA, featureOf } from '../track/Track.js';
import { START_U } from '../game/Race.js';
import { makeRng } from '../core/math.js';
import { shoreMaterial } from '../render/Water.js';
import { applySurface, applyWindows, surfaceKey } from '../render/SurfaceTex.js';
import { decalMesh, setDecalMsaa, setDecalDepth } from '../render/DecalTex.js';
import { SURF } from './Surface.js';
import { lavaShoreMaterial } from '../render/Ground.js';
import { lavaTex } from '../render/Lava.js';
import { Swell } from '../render/Swell.js';
import { awaitJob, awaitAll, poolSize, jobsMode } from '../core/Jobs.js';
import { shadowFromFar } from './ShadowFar.js';

const SL = slots(48); // (one count for each loop below that asks whether its time is up: core/Slice.js)

const V_CROWD = new Vector3();
const ID4 = new Matrix4();
const TF = new TrackFrame();

/** A geometry object of its own over the same vertex data as `g` (see `_ownGeometry`). */
function geoView(g) {
  const v = new BufferGeometry();
  v.name = g.name;
  v.index = g.index;
  v.attributes = g.attributes;
  v.morphAttributes = g.morphAttributes;
  v.morphTargetsRelative = g.morphTargetsRelative;
  v.groups = g.groups;
  v.drawRange = g.drawRange;
  v.boundingBox = g.boundingBox;
  v.boundingSphere = g.boundingSphere;
  v.userData = g.userData;
  return v;
}

// ROLLING LAND SHADED SMOOTH, STEEP ROCK KEPT IN FACETS (the owner, 14 December: "hills and area read as weirdly geometric with
// very visible triangles … it could be ok if we were intentionally trying to make a sharp rock face but it is weird when it is a
// rolling hill"). The land was drawn flat-shaded everywhere: every 11-13 m triangle of the grid one flat tone. It has its normals
// worked out at every corner (Terrain.js `normalsSteps`), so a gentle slope is lit from those (no triangle shows) and a face
// steeper than about 45 degrees keeps its own flat normal (a cliff, a crag: facets are what rock is); between 31 and 45 degrees
// a blend. No triangle is added or moved. Dreadnought and Wake had each done their own version (Broadside.js, Leviathan.js):
// they take the define away and keep theirs. `#landfacets=1` in the address = the old way everywhere.
const LAND_FACETS = typeof location !== 'undefined' && /[#&]landfacets=1\b/.test(location.hash || '');
// `facet`: a circuit's own [lo, hi] (its `landFacet`): the cosines of the face's slope from smooth (above hi) to faceted (below lo).
export function landShade(m, facet = null) {
  if (LAND_FACETS) return m;
  m.flatShading = false;
  const f = facet || [0.7, 0.86];
  // (a define is part of the program's key: no clash with the plain land, nor between circuits with angles of their own)
  m.defines = { ...(m.defines || {}), LAND_FACET_MIX: 1, LAND_FACET_LO: (+f[0]).toFixed(3), LAND_FACET_HI: (+f[1]).toFixed(3) };
  addHook(m, (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `#include <normal_fragment_begin>
#ifdef LAND_FACET_MIX
{ // (nothing here may come out not-a-number: where the land's smoothed normal is nothing (corners whose faces cancel) or the
  //  face is too small on screen to have a slope, normalize() of nothing is not a number, and mix() carries it even at a
  //  weight of 0: black shards with the glow's halo round them down Solstice's cliffs. The owner: "this rock has shader
  //  glitches or something". The face's own normal is used wherever the smoothed one is not to be had, and the smoothed
  //  one wherever the face's is not.)
  vec3 lfC = cross(dFdx(vViewPosition), dFdy(vViewPosition)); float lfL = length(lfC);
  bool lfS = dot(vNormal, vNormal) > 1e-8;
  if (lfL > 1e-20) {
    vec3 lfN = lfC / lfL;
    if (lfS) {
      float lfUp = dot(lfN, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
      vec3 lfM = mix(lfN, normal, smoothstep(LAND_FACET_LO, LAND_FACET_HI, lfUp)); float lfK = length(lfM);
      normal = lfK > 1e-5 ? lfM / lfK : lfN;
    } else normal = lfN;
  } else if (!lfS) normal = vec3(0.0, 0.0, 1.0); }
#endif`,
    );
  });
  return m;
}

export class SceneryBase {
  /** @param ctx { sky, preset } — the baked sky and its art-direction preset, for worlds whose props reflect or glow with it */
  constructor(gfx, track, sunDir, ctx = {}) {
    this.gfx = gfx;
    this.track = track;
    this.sunDir = sunDir;
    this.ctx = ctx;
    this.group = new Group();
    this.group.name = 'scenery';
    this.movers = [];
    this.time = 0;
    this.timeUniforms = [];
    this._jobs = [];
    this.stats = { props: 0, draws: 0, crowd: 0 };
    this.booms = [];
    this._m4 = new Matrix4(); // loud things that just happened: { x, y, z, size }, emptied by the game each frame
    this.islands = [];
    // overridables
    this.margin = 500; // how far beyond the circuit the occupancy grid reaches
    this.fillers = new Set(); // props that may be thinned on low tiers
    this.seats = {}; // stand prop → [tiers, width, y0, dy, z0, dz]
    this.crowdColors = [0xffffff];
    this.skin = [1.0, 0.82, 0.68];
    this.propLook = {};
    this.landSurf = ['ground', 'rock']; // (what the land is made of where it lies flat, and where it is steep: world/Surface.js; null: leave it alone)
    // (how the land is drawn, a circuit's own values: `landRefine`, metres the true land may be off the grid's two triangles before
    //  a cell is cut in four (Terrain.js; undefined: 0.6 m by the road on a 12 m grid, more further off; false: never); `landFacet`, the cosines of a face's
    //  slope between which the land goes from lit smooth to lit in facets (`landShade`: [0.70, 0.86], 45 and 31 degrees))
    this.landRefine = undefined;
    this.landFacet = null;
  }

  // ── hooks ─────────────────────────────────────────────────────────────
  /**
   * The shapes of the props in `list` ([[name, how many, far version only]]), or with no list of every prop that has been placed
   * and not yet made, asked of the worker threads all at once (a share to each)
   * and waited for: from here on the build asks for them one after another (to settle cloth, to find what is inside what, to
   * make the batches), and each would otherwise be made on the page at that moment. With no workers this does nothing.
   */
  *_propsAhead(list = null) {
    const n = poolSize();
    if (!n || globalThis.__noPropsAhead) return;
    const want = new Map();
    if (list)
      for (const e of list) {
        if (spent(SL[32])) yield;
        if (this.props[e[0]] && this.props[e[0]].take && !this.props[e[0]].made) want.set(e[0], e);
      }
    if (!list)
      for (const b of this.sc.batches.values()) {
        if (spent(SL[31])) yield;
        const p = this.props[b.prop];
        if (!p || !p.take) continue;
        const count = b.mats.length / 16,
          was = want.get(b.prop);
        // (one made already is asked for again only for its far version, and only if it will want one and has none)
        if (!p.made) want.set(b.prop, [b.prop, Math.max(was ? was[1] : 0, count), false]);
        else if (!p.farMade && heavyBatch(count, p.solid.index.count / 3)) want.set(b.prop, [b.prop, Math.max(was ? was[1] : 0, count), true]);
      }
    if (!want.size) return;
    const parts = Array.from({ length: Math.min(n, want.size) }, () => []);
    let k = 0;
    for (const e of want.values()) {
      if (spent(SL[33])) yield;
      parts[k++ % parts.length].push(e);
    }
    const got = yield* awaitAll(
      'props',
      parts.map((names) => ({ id: this.track.id, names })),
    );
    for (const r of got) {
      if (spent(SL[35])) yield;
      if (r)
        for (const name in r) {
          if (spent(SL[34])) yield;
          this.props[name].take(r[name]);
        }
    }
  }
  makeProps() {
    return {};
  }
  steps() {
    return [];
  }
  begin() {}
  afterScatter() {}
  *skyLife() {}
  tick() {}
  /** The time of day changed under an already built world: unlit things (the crowd) need dimming by hand. */
  onPreset(p) {
    this.ctx.preset = p;
    if (this.crowdMat) this.crowdMat.color.setScalar(p.crowdDim === undefined ? 1 : p.crowdDim);
  }

  frame(u) {
    const t = this.track;
    t.frameAt(u, TF);
    return {
      u,
      p: new Vector3(TF.px, TF.py, TF.pz),
      t: new Vector3(TF.tx, TF.ty, TF.tz),
      n: new Vector3(TF.nx, TF.ny, TF.nz),
      r: new Vector3(TF.rx, TF.ry, TF.rz),
      hw: TF.halfWidth,
      kc: TF.kc,
      flags: TF.flags,
    };
  }
  /** The feature this world calls `name` (track/Track.js, featureOf): it must be there. */
  feature(name) {
    const f = featureOf(this.track, name);
    if (!f) throw new Error('no feature ' + name);
    return f;
  }
  /** Is any road (the circuit or a route) within `r` metres, in plan, of the upright line from y0 to y1 at (x, z)? For posts, beams, masts. */
  roadNear(x, y0, y1, z, r) {
    // Every other sample of every road is asked the same question it always was; but only the ones in the squares of ground the
    // answer could come from are asked, not all five thousand of them (this is called tens of thousands of times in a build).
    // (the squares are 24 m for a search of a few metres, and four and sixteen times that for wider ones: never more than a few dozen to look in)
    const all = this._roadCells || (this._roadCells = { hw: this._roadWidest() }),
      R = all.hw + Math.abs(r),
      C = R <= 48 ? 24 : R <= 192 ? 96 : R <= 768 ? 384 : 0;
    if (!C || !(x - x === 0 && z - z === 0)) return this._roadNearAll(x, y0, y1, z, r); // (so wide a search, or no place at all: every sample is asked, as before)
    const G = all[C] || (all[C] = this._roadCellsMake(C)),
      x0 = Math.floor((x - R) / C),
      x1 = Math.floor((x + R) / C),
      z0 = Math.floor((z - R) / C),
      z1 = Math.floor((z + R) / C);
    for (let cz = z0; cz <= z1; cz++)
      for (let cx = x0; cx <= x1; cx++) {
        const L = G.map.get((cx + 32768) * 65536 + cz + 32768);
        if (!L) continue;
        for (let e = 0; e < L.length; e += 2) {
          const t = G.roads[L[e]],
            k = L[e + 1],
            i = k * 3,
            hw = t.halfWidth[k] + r,
            dx = t.pos[i] - x,
            dz = t.pos[i + 2] - z;
          if (dx * dx + dz * dz < hw * hw && t.pos[i + 1] > y0 - hw && t.pos[i + 1] < y1 + hw) return true;
        }
      }
    return false;
  }
  _roadNearAll(x, y0, y1, z, r) {
    for (const t of [this.track, ...(this.track.routes || [])])
      for (let k = 0; k < t.count; k += 2) {
        const i = k * 3,
          hw = t.halfWidth[k] + r,
          dx = t.pos[i] - x,
          dz = t.pos[i + 2] - z;
        if (dx * dx + dz * dz < hw * hw && t.pos[i + 1] > y0 - hw && t.pos[i + 1] < y1 + hw) return true;
      }
    return false;
  }
  /** The widest any road is (half of it): how far from a sample's own square a place can be and still be on it. */
  _roadWidest() {
    let hw = 0;
    for (const t of [this.track, ...(this.track.routes || [])]) for (let k = 0; k < t.count; k += 2) if (t.halfWidth[k] > hw) hw = t.halfWidth[k];
    return hw;
  }
  /** Which samples of which roads are over each square of ground C metres across (for roadNear). */
  _roadCellsMake(C) {
    const roads = [this.track, ...(this.track.routes || [])],
      map = new Map();
    roads.forEach((t, ti) => {
      for (let k = 0; k < t.count; k += 2) {
        const key = (Math.floor(t.pos[k * 3] / C) + 32768) * 65536 + Math.floor(t.pos[k * 3 + 2] / C) + 32768;
        let L = map.get(key);
        if (!L) map.set(key, (L = []));
        L.push(ti, k);
      }
    });
    return { roads, map };
  }
  /** Is this point in or just beside the road of one of the circuit's routes, near sample `u` of the circuit? (For things placed off the circuit's edge.) */
  onRoute(x, y, z, u, pad = 2.5) {
    for (const r of this.track.routes || []) {
      if (u < r.uA - 6 || u > r.uB + 6) continue;
      const j0 = Math.round(r.fromMain(Math.max(r.uA, Math.min(r.uB, u))));
      for (let j = Math.max(0, j0 - 14); j <= Math.min(r.count - 1, j0 + 14); j += 2) {
        const i = j * 3,
          dx = x - r.pos[i],
          dy = y - r.pos[i + 1],
          dz = z - r.pos[i + 2];
        if (Math.abs(dx * r.tan[i] + dy * r.tan[i + 1] + dz * r.tan[i + 2]) > 3) continue;
        if (
          Math.abs(dx * r.rgt[i] + dy * r.rgt[i + 1] + dz * r.rgt[i + 2]) < r.halfWidth[j] + pad &&
          Math.abs(dx * r.nrm[i] + dy * r.nrm[i + 1] + dz * r.nrm[i + 2]) < 9
        )
          return true;
      }
    }
    return false;
  }
  /** The route, if any, that is away from the circuit beside sample `u` (so nothing that spans the road should stand there). */
  routeBeside(u) {
    const R = this.track.routes || [];
    for (const r of R) if (u >= r.uA - 4 && u <= r.uB + 4) return r;
    return null;
  }
  /**
   * Is the road at `u` somewhere cars leave the ground? A run of bumps throws a boosting car high and a long way, so
   * nothing is ever hung over one, nor over the stretch after it where they come down. Ask before putting anything above a road.
   */
  airborne(u, before = 14, after = 55) {
    const n = this.track.count;
    for (const f of this.track.features) {
      if (f.type !== 'rollers') continue;
      let d = u - f.u0;
      d = ((d % n) + n) % n;
      if (d > n / 2) d -= n;
      if (d > -before && d < f.u1 - f.u0 + after) return true;
    }
    return false;
  }
  feat(name, t = 0.5) {
    const f = this.feature(name);
    return this.frame(f.u0 + (f.u1 - f.u0) * t);
  }
  featU(name, t = 0.5) {
    const f = this.feature(name);
    return f.u0 + (f.u1 - f.u0) * t;
  }

  *build() {
    if (spent()) yield;

    const gfx = this.gfx,
      reg = gfx.register;
    // Always generate the full world; lower tiers thin it at draw time (see setDensity).
    this.density = 1;
    yield* this._gridsReady(); // worked out once per circuit (on a worker thread), then kept
    if (spent()) yield;
    yield 0.05;
    this.at = 'props';
    this.props = this.makeProps();
    if (spent()) yield;
    const extras = this.ctx.theme && this.ctx.theme.extras; // the Crossroads circuits: routes, obstacles, something in every gap
    if (extras) {
      // (and the kit's own props, which the routes, obstacles and moving things of the next steps ask for one after another,
      //  are asked of the worker threads now, all at once)
      const kit = extraProps(extras);
      Object.assign(this.props, kit);
      yield* this._propsAhead(Object.keys(kit).map((k) => [k, 0, false]));
    }
    // (`this.airWhy`: { prop: why it is not standing on anything }, for a world to say of several props at once what each
    //  could say of itself with `air:` in its definition. tools/float-audit.mjs holds every prop to it.)
    if (this.airWhy) for (const k in this.airWhy) if (this.props[k]) this.props[k].air = this.airWhy[k];
    if (spent()) yield;
    yield 0.2;
    this.at = 'begin';
    this.terrainMat = landShade(reg(new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, flatShading: true })), this.landFacet);
    if (spent()) yield;
    // (`alphaToCoverage`: a decal's cut-out edge is smoothed over the samples of a multisampled picture: render/SurfaceTex.js.
    //  Everything else is drawn with an alpha of one, as before: full coverage.)
    this.propMat = reg(new MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.04, alphaToCoverage: true, ...this.propLook }));
    // (the review tools turn the depth buffer round within one frozen moment (Graphics `setDepthMode`): the decals' pull follows)
    if (gfx._depthModeHooks && !gfx._depthModeHooks.includes(setDecalDepth)) gfx._depthModeHooks.push(setDecalDepth);
    setDecalDepth(!!gfx.reversed);
    if (spent()) yield;
    // (every prop has the grain of what it is made of, and the land the grain of ground where it lies flat and of rock
    //  where it is steep: render/SurfaceTex.js. The shadow system puts its own hook on lit materials and takes it off and
    //  puts it back at every change of quality, and a world may put one on its land too, so ours is an accessor that runs
    //  theirs first, and is put back whenever it has been replaced: the same arrangement as the materials that move, below.)
    const grain = (mat, land, extra = null, plain = false) => {
      const install = () => {
        const d = Object.getOwnPropertyDescriptor(mat, 'onBeforeCompile');
        if (d && d.get) return;
        let inner = d ? d.value : null;
        Object.defineProperty(mat, 'onBeforeCompile', {
          configurable: true,
          get: () => (sh, r) => {
            if (inner) inner(sh, r);
            if (!plain) applySurface(sh, land);
            if (extra) extra(sh);
          },
          set: (f) => {
            inner = f;
          },
        });
        mat.needsUpdate = true;
      };
      install();
      (this._lifeInstalls = this._lifeInstalls || []).push(install);
      mat.customProgramCacheKey = () =>
        (plain ? 'plain' : 'surf' + surfaceKey()) + (land ? land.join('.') : '') + (extra ? ':range' : '') + (mat.defines && mat.defines.USE_CSM ? ':csm' : '');
    };
    this._grain = grain;
    grain(this.propMat, null);
    // (`landSurf`: [where it lies flat, where it is steep, and, if given, how light a colour of the land is always the first
    //  whatever its slope: on a mountain the snow is snow on every face that is painted snow, and only bare rock is rock],
    //  and a fourth, the surface where the land is green (grass, unless the world says otherwise; null: none))
    this._landGrain = this.landSurf
      ? [
          SURF[this.landSurf[0]] ?? SURF.ground,
          SURF[this.landSurf[1]] ?? SURF.rock,
          this.landSurf[2] || 0,
          this.landSurf[3] === null ? -1 : (SURF[this.landSurf[3]] ?? SURF.grass),
        ]
      : null;
    if (this._landGrain) grain(this.terrainMat, this._landGrain);
    // (what gives light is drawn a hair nearer than it is: a lit pane lying IN the face of its wall, a tube in the face of its
    //  board, is then always seen, and never flickers against it: `polygonOffset`. tools/zfight.mjs lists these as lit/glow.)
    // (NO SLOPE FACTOR. It was -1: every glowing face was drawn nearer by a pixel's worth of its own depth slope, which for a face
    //  seen nearly edge on, and from far off where a pixel is a third of a metre, is metres: the rims of a sign's tubes came
    //  through the board from behind ("when I get far away the front is bleeding through"), and the edges of a shop's
    //  letters through what stands in front of them, more or less as the view turned ("seeing highlights appear and
    //  disappear as I turn my cameras a little"). A pane IN the face of its wall has that wall's own slope and needs only
    //  the constant part.)
    this.glowMat = new MeshBasicMaterial({ vertexColors: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4 });
    this.glowMat.onBeforeCompile = applyWindows; // (lit windows are not all alike: render/SurfaceTex.js)
    this.glowMat.customProgramCacheKey = () => 'win';
    if (spent()) yield;
    this.beamMat = new MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, blending: AdditiveBlending, depthWrite: false });
    if (spent()) yield;
    this.sc = new Scatter(this.props, this.propMat, this.glowMat);
    // (props switched square by square by where their square's middle is: Cinder's `_caveCull` keeps these in the Crystal
    //  Cave dark from afar, so their squares are never made coarser (Scatter COARSE), which could put one across the cave's edge)
    this.sc.coarseSkip = new Set(['geode', 'chandelier_a', 'chandelier_b', 'lavapool']);
    if (spent()) yield;
    this.sc.animMat = (kind, glow) => this._lifeMat(kind, glow);
    if (spent()) yield;
    this.crowd = []; // flat list of x,y,z seats
    this.crowdYaw = []; // (which way the one in seat n faces, where the seat knows: a stand's seats face what the stand faces)
    // one wind for the whole world: it blows down the start straight, and every flag streams that way (a flag's cloth runs along its own +x)
    {
      const f0 = this.frame(8);
      this.wind = Math.atan2(-f0.t.z, f0.t.x);
    }
    if (spent()) yield;
    if (this.beginReady) yield* this.beginReady(); // (whatever `begin` needs that a worker thread can make first)
    if (spent()) yield;
    this.begin(reg);
    if (spent()) yield;
    const steps = this.steps().slice();
    if (spent()) yield;
    if (extras)
      steps.push(
        function _routes() {
          return routesStep(this);
        },
        function _obstacles() {
          return obstaclesStep(this);
        },
        function _under() {
          return underStep(this);
        },
        function _forks() {
          return forksStep(this);
        },
        function _gaps() {
          return gapsStep(this);
        },
      );
    if (spent()) yield;
    for (let i = 0; i < steps.length; i++) {
      if (spent(SL[0])) yield;
      this.at = steps[i].name;
      const prog = 0.25 + 0.55 * ((i + 1) / steps.length);
      // A world's districts are built round named parts of the road (its loop, its lake). On a road that has no such part
      // the district is left out and the rest goes on: a new circuit can borrow a world before anything is written for it.
      // (Once one district has gone, a later one that leaned on it is let go the same way; any other failure is a real one.)
      try {
        const r = steps[i].call(this);
        if (r && typeof r.next === 'function') {
          let k = 0;
          for (const _ of r) {
            if (spent(SL[1])) yield;
            void _;
            this.at = steps[i].name + '#' + ++k;
            yield prog;
          }
        } // steps hand back control between statements
      } catch (e) {
        if (!/^no feature /.test(e.message) && !(this.skipped && this.skipped.length)) throw e;
        (this.skipped = this.skipped || []).push(steps[i].name + ': ' + e.message);
        console.warn(`[scenery] ${steps[i].name} left out on this circuit: ${e.message}`);
      }
      yield prog;
      this.at = steps[i].name + ' terrain';
      yield* this._drain(prog);
    }
    if (spent()) yield;
    this.at = 'props ahead';
    yield* this._propsAhead();
    this.at = 'cloth';
    this.stats.cloth = yield* this._settleCloth();
    if (spent()) yield;
    yield 0.82;
    this.stats.props = this.sc.count;
    this.at = 'scatter';
    yield* this.sc.declashSteps();
    if (spent()) yield;
    yield; // (nothing is drawn inside something it could not be inside: see Scatter.declash)
    this.at = 'shores';
    yield* this._shores();
    if (spent()) yield;
    this.at = 'contact';
    yield* this._contactFoam();
    if (spent()) yield;
    if (this._swell) this._swell.objects = this._inWater || []; // (what a passing wave will set rings running from: render/Swell.js)
    if (spent()) yield;
    this.at = 'sea chart';
    yield* this._seaChart();
    if (spent()) yield;
    this.at = 'batches';
    yield* this.sc.buildSteps(this.group, this.fillers);
    if (spent()) yield;
    this.stats.draws = this.sc.draws;
    yield 0.85;
    this.at = 'afterScatter';
    this._tolerant('afterScatter', () => this.afterScatter(reg));
    // (`#noshfar` in the address: no twins at all, for the review tools' A/B of their cost)
    if (!(typeof location !== 'undefined' && /[#&]noshfar\b/.test(location.hash || ''))) this._tolerant('shadowFar', () => shadowFromFar(this)); // (r14: near squares cast their far shape's shadow in the coarse cascades: world/ShadowFar.js)
    if (spent()) yield;
    yield 0.88;
    this.at = 'crowd';
    yield* this._buildCrowd();
    if (spent()) yield;
    yield 0.9;
    this.at = 'density';
    this.setDensity(gfx.q.scenery, gfx.q.crowd);
    if (spent()) yield;
    yield 0.92;
    this.at = 'skyLife';
    yield* this._tolerantSteps('skyLife', () => this.skyLife(reg));
    if (spent()) yield;
    yield 0.94;
    if (extras) {
      this.at = 'extrasLife';
      yield* this._tolerantSteps('extrasLife', () => extrasLife(this));
      yield 0.96;
    }
    if (spent()) yield;
    this.stats.shoreFit = shoreFit.corners + ' corners, ' + Math.round(shoreFit.ms) + ' ms'; // (Terrain.js fitShore, this world's build)
    shoreFit.corners = shoreFit.ms = 0;
    this.at = 'show';
    yield* showSetup(this);
    if (spent()) yield;
    for (const k in this.props) {
      if (spent(SL[36])) yield;
      if (this.props[k].drop) this.props[k].drop();
    } // (prop shapes a worker sent that nothing asked for)
    this._mergeLand();
    // (the lights of many props baked into one draw a square: world/Scatter.js `bakeGlow`; Cinder's cave batches are its own)
    if (!(typeof location !== 'undefined' && /[#&]glowbake=0\b/.test(location.hash || '')))
      this._tolerant(
        'glowBake',
        () =>
          (this.stats.glowBake = this.sc.bakeGlow(
            this.group,
            (b) => (this.sc.coarseSkip && this.sc.coarseSkip.has(b.prop)) || (this._caveB && this._caveB.includes(b)),
          )),
      );
    this._ownGeometry();
    this._instanceMovers();
    yield 1;
  }

  /**
   * THE LAND IN FEWER PIECES (r15, helper "draws"). A world's land is made in tiles (`_tiles`: 650 m, about 7000 triangles
   * each), every tile a draw in the picture and in each shadow cascade it falls in: on the Deeps 150 draws a frame, on the
   * owner's card, where a draw costs what about 8000 triangles cost (Scatter EXCHANGE). Once the world is built, the tiles of
   * one material that lie in one square of LAND_CELL metres are drawn as ONE mesh: their vertices one after another, each
   * tile's triangles as they were (nothing is moved, smoothed or recoloured; the same faces in the same places). The tiles
   * themselves are kept (`isl.mesh`: what `meshGround` and the tools read), only out of the scene.
   * `__review.feature('landMerge', false)` puts them back, to compare.
   */
  _mergeLand() {
    const LAND_CELL = 1300,
      MAX_TRIS = 32000;
    if (typeof location !== 'undefined' && /[#&]landmerge=0\b/.test(location.hash || '')) return;
    const bins = new Map();
    for (const isl of this.islands) {
      const m = isl.mesh;
      if (!m || m.parent !== this.group || !m.visible || m.isInstancedMesh || Array.isArray(m.material)) continue;
      const g = m.geometry;
      if (!g || !g.index || !g.index.count || g.groups.length || Object.keys(g.morphAttributes).length) continue;
      if (
        !m.matrix.equals(ID4) ||
        m.position.lengthSq() ||
        m.scale.x !== 1 ||
        m.scale.y !== 1 ||
        m.scale.z !== 1 ||
        m.rotation.x ||
        m.rotation.y ||
        m.rotation.z
      )
        continue; // (land placed by a matrix of its own: left alone)
      if (m.onBeforeRender !== Mesh.prototype.onBeforeRender || m.customDepthMaterial || m.customDistanceMaterial) continue;
      if (!g.boundingBox) g.computeBoundingBox();
      const c = g.boundingBox.getCenter(new Vector3()),
        attrs = Object.keys(g.attributes)
          .sort()
          .map((k) => k + g.attributes[k].itemSize + (g.attributes[k].normalized ? 'n' : '') + g.attributes[k].array.constructor.name)
          .join(),
        key = [
          m.material.uuid,
          m.castShadow,
          m.receiveShadow,
          m.renderOrder,
          m.layers.mask,
          m.frustumCulled,
          attrs,
          Math.floor(c.x / LAND_CELL),
          Math.floor(c.z / LAND_CELL),
        ].join('|');
      let L = bins.get(key);
      if (!L) bins.set(key, (L = []));
      L.push(m);
    }
    const out = [];
    for (const all of bins.values()) {
      // (a square of very heavy land is cut again, so no one mesh grows past MAX_TRIS)
      const runs = [];
      let cur = [],
        t = 0;
      for (const m of all) {
        const n = m.userData.gridTris || m.geometry.index.count / 3; // (land cut finer where it bends is counted as its grid: the same draws as before)
        if (cur.length && t + n > MAX_TRIS) {
          runs.push(cur);
          cur = [];
          t = 0;
        }
        cur.push(m);
        t += n;
      }
      if (cur.length) runs.push(cur);
      for (const L of runs) {
        if (L.length < 2) continue;
        const g0 = L[0].geometry,
          g = new BufferGeometry();
        let nv = 0,
          ni = 0;
        for (const m of L) {
          nv += m.geometry.attributes.position.count;
          ni += m.geometry.index.count;
        }
        for (const k in g0.attributes) {
          const a0 = g0.attributes[k],
            arr = new a0.array.constructor(nv * a0.itemSize);
          let o = 0;
          for (const m of L) {
            const a = m.geometry.attributes[k];
            arr.set(a.array.subarray(0, a.count * a.itemSize), o);
            o += a.count * a.itemSize;
          }
          g.setAttribute(k, new BufferAttribute(arr, a0.itemSize, a0.normalized));
        }
        const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
        let io = 0,
          vo = 0;
        for (const m of L) {
          const I = m.geometry.index.array,
            n = m.geometry.index.count;
          for (let i = 0; i < n; i++) idx[io + i] = I[i] + vo;
          io += n;
          vo += m.geometry.attributes.position.count;
        }
        g.setIndex(new BufferAttribute(idx, 1));
        g.computeBoundingBox();
        g.computeBoundingSphere();
        const mm = new Mesh(g, L[0].material);
        mm.name = 'land';
        mm.userData.land = true;
        mm.castShadow = L[0].castShadow;
        mm.receiveShadow = L[0].receiveShadow;
        mm.renderOrder = L[0].renderOrder;
        mm.layers.mask = L[0].layers.mask;
        mm.matrixAutoUpdate = false;
        for (const m of L) this.group.remove(m);
        this.group.add(mm);
        out.push([mm, L]);
      }
    }
    this._landMerged = out; // ([merged mesh, the tiles it draws]: the review tools' switch; disposeSteps frees both)
    this.stats.landMerged = out.map((e) => e[1].length).join('+') || 0;
  }

  /**
   * MOVERS OF ONE KIND IN ONE DRAW (r15, helper "draws"). Each thing that moves (an airship, a balloon, a boat, a bird) is a
   * group of plain meshes moved by its world's code every frame; each mesh was a draw of its own (26-80 a frame in the picture).
   * Once the world is built, the meshes of the movers that share a shape and a material (and shadow, order and handedness)
   * are drawn as ONE instanced mesh: after the world has moved everything in `update`, each one's place in the world is
   * copied into the instanced mesh's list; one that is hidden (by itself or by a group above it) is left out. The mesh itself
   * stays where it is, under its group, for the world's code to move, show and hide as before; it is only not drawn itself
   * (no layers). A mesh whose shape or material is changed later is given back its own draw at once. Only materials that the
   * prop batches already draw instanced are used (they know instancing); nothing see-through (its order would change).
   * `__review.feature('moverInst', false)` draws them one by one again, to compare.
   */
  _instanceMovers() {
    this._movInst = [];
    if (typeof location !== 'undefined' && /[#&]moverinst=0\b/.test(location.hash || '')) return;
    const safe = new Set();
    this.group.traverse((o) => {
      if (o.isInstancedMesh && o.material && !Array.isArray(o.material)) safe.add(o.material);
    });
    const groups = new Map(),
      det = new Matrix4();
    for (const mv of this.movers) {
      if (!mv.grp) continue;
      mv.grp.updateWorldMatrix(true, true);
      mv.grp.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || !safe.has(o.material) || o.material.transparent) return;
        const g = o.geometry;
        if (!g || !g.attributes.position || !g.attributes.position.count || Object.keys(g.morphAttributes).length || g.groups.length) return;
        if (o.onBeforeRender !== Mesh.prototype.onBeforeRender || o.onAfterRender !== Mesh.prototype.onAfterRender || o.customDistanceMaterial) return;
        if (o.children.length) return; // (something hangs under it: it is left as it is)
        const neg = det.copy(o.matrixWorld).determinant() < 0;
        const key = [
          g.uuid,
          o.material.uuid,
          o.castShadow,
          o.receiveShadow,
          o.renderOrder,
          o.layers.mask,
          o.frustumCulled,
          neg,
          o.customDepthMaterial ? o.customDepthMaterial.uuid : '',
        ].join('|');
        let G = groups.get(key);
        if (!G) groups.set(key, (G = { g, mat: o.material, neg, list: [], src: o }));
        G.list.push(o);
      });
    }
    for (const G of groups.values()) {
      if (G.list.length < 2) continue;
      const o = G.src,
        im = new InstancedMesh(G.g, G.mat, G.list.length);
      im.instanceMatrix.setUsage(DynamicDrawUsage);
      im.castShadow = o.castShadow;
      im.receiveShadow = o.receiveShadow;
      im.renderOrder = o.renderOrder;
      im.layers.mask = o.layers.mask;
      im.frustumCulled = o.frustumCulled;
      if (o.customDepthMaterial) im.customDepthMaterial = o.customDepthMaterial;
      im.name = 'movers:' + (o.name || (o.parent && o.parent.name) || '');
      // (a mirrored mesh's faces wind the other way, and an instanced draw cannot flip that copy by copy: so the whole batch
      //  is mirrored by its own matrix, which turns the winding for the draw, and each copy is unmirrored by its list's)
      if (G.neg) im.scale.set(-1, 1, 1);
      im.updateMatrix();
      im.matrixAutoUpdate = false;
      im.boundingSphere = new Sphere();
      im.count = 0;
      im.visible = false;
      this.group.add(im);
      const masks = G.list.map((m) => m.layers.mask);
      for (const m of G.list) m.layers.mask = 0; // (not drawn by itself: the instanced mesh draws it)
      this._movInst.push({ im, g: G.g, mat: G.mat, list: G.list, masks, inv: new Matrix4().copy(im.matrix).invert() });
    }
    this.stats.moverInst = this._movInst.map((e) => e.list.length).join('+') || 0;
    if (this._movInst.length) this._moverSync();
  }
  /** Each frame, after everything has moved: every mover mesh's place into its instanced mesh's list (see `_instanceMovers`). */
  _moverSync() {
    const S0 = this._movS || (this._movS = new Sphere()),
      M0 = this._movM || (this._movM = new Matrix4());
    for (const E of this._movInst) {
      const { im, list } = E,
        A = im.instanceMatrix.array;
      if (E.off) continue;
      let k = 0;
      const bs = im.boundingSphere;
      bs.makeEmpty();
      if (!E.g.boundingSphere) E.g.computeBoundingSphere();
      for (let i = 0; i < list.length; i++) {
        const m = list[i];
        if (!m) continue;
        if (m.geometry !== E.g || m.material !== E.mat || m.layers.mask !== 0) {
          // (changed since: drawn by itself again)
          if (m.layers.mask === 0) m.layers.mask = E.masks[i];
          list[i] = null;
          continue;
        }
        // (hidden by itself or by any group above it, up to the world's own group: not drawn)
        let vis = true,
          q = m;
        for (; q && q !== this.group; q = q.parent) if (!q.visible) vis = false;
        if (!vis || q !== this.group || !this.group.visible) continue;
        m.updateWorldMatrix(true, false);
        M0.multiplyMatrices(E.inv, m.matrixWorld);
        M0.toArray(A, k * 16);
        S0.copy(E.g.boundingSphere).applyMatrix4(m.matrixWorld);
        bs.union(S0);
        k++;
      }
      if (bs.isEmpty() === false) bs.applyMatrix4(E.inv); // (the batch's own matrix is put back on it when it is culled)
      im.count = k;
      im.visible = k > 0;
      im.instanceMatrix.clearUpdateRanges();
      if (k) im.instanceMatrix.addUpdateRange(0, k * 16);
      im.instanceMatrix.needsUpdate = true;
    }
  }
  /** The review tools' switch: movers one by one (false) or in their instanced meshes (true). */
  _moverInstOn(on) {
    for (const E of this._movInst || []) {
      E.off = !on;
      E.list.forEach((m, i) => {
        if (m) m.layers.mask = on ? 0 : E.masks[i];
      });
      if (!on) E.im.visible = false;
    }
    if (on) this._moverSync();
  }
  /** The review tools' switch: the land in its merged pieces (true) or in its tiles (false). */
  _landMergeOn(on) {
    for (const [mm, L] of this._landMerged || []) {
      if (on && !mm.parent) {
        for (const m of L) this.group.remove(m);
        this.group.add(mm);
      } else if (!on && mm.parent) {
        this.group.remove(mm);
        for (const m of L) this.group.add(m);
      }
    }
  }

  /**
   * EVERY BATCH ITS OWN GEOMETRY OBJECT (r14, helper "perf"). three.js keeps one vertex array state for each geometry object and
   * program, and an instanced batch's own lists (its copies' matrices and tints) are part of that state; so when the batches of
   * one prop in different squares (or a square's near shape and its shadow twin, or a stand's crowd tiers) share one geometry
   * object, every one of their draws had the whole state specified again: on Solstice 3,300 attribute calls a frame and over
   * half a millisecond of script, on a card whose frame is bound by the script that issues the draws. Each batch that shares
   * its geometry with another is given a VIEW of it: a geometry object of its own over the very same vertex data (same
   * buffers, same index, same draw range: nothing is copied or uploaded twice), so its state is made once and then only
   * bound. Nothing drawn changes. Done once the world is built, before it is first drawn.
   */
  _ownGeometry() {
    const uses = new Map();
    this.group.traverse((o) => {
      if (o.isInstancedMesh && o.geometry) uses.set(o.geometry, (uses.get(o.geometry) || 0) + 1);
    });
    let n = 0;
    const seen = new Set();
    this._viewed = []; // ([batch, its shared geometry, its view]: the review tools' switch, `__review.feature('views', false)`)
    this.group.traverse((o) => {
      if (!o.isInstancedMesh || !o.geometry || uses.get(o.geometry) < 2) return;
      const g = o.geometry;
      // (the first user keeps the geometry itself)
      if (!seen.has(g)) return void seen.add(g);
      o.geometry = geoView(g);
      this._viewed.push([o, g, o.geometry]);
      n++;
    });
    this.stats.views = n;
    // ALPHA-TO-COVERAGE ONLY WHERE THERE ARE DECALS. The shared prop material smooths a decal's cut-out edge over the samples
    // (render/SurfaceTex.js); every batch drawn with it had the state switched on, and three.js switches it off and on again
    // around every other material between them (measured: 0.15 ms of script a frame on Deeps). A batch whose geometry has no
    // decal is given a twin of the material without it, which draws exactly the same (its alpha is one everywhere).
    let plain = null,
      np = 0;
    this.group.traverse((o) => {
      if (!o.isMesh || o.material !== this.propMat || !o.geometry || o.geometry.attributes.aDecal) return;
      if (!plain) {
        plain = this._propMatPlain = this.gfx.register(this.propMat.clone());
        plain.alphaToCoverage = false;
        this._grain(plain, null);
      }
      o.material = plain;
      (this._plainList = this._plainList || []).push(o); // (the review tools' switch, `__review.feature('plainMat', false)`)
      np++;
    });
    this.stats.plainMat = np;
  }

  // ── terrain ───────────────────────────────────────────────────────────
  _island(o) {
    // FAR RANGES (the owner saw Frostbite's mountains as "flat white silhouettes ... like paper cut-outs on the sky"). A world
    // with thick air (Frostbite's haze is 0.0013: the fog is total by 2 km) drew every range kilometres off in the fog's own
    // colour, so only its outline showed. Land whose nearest edge is more than a kilometre from any road is a RANGE: it is
    // shaded as mountains (Terrain.js `range`: ridges lit and gullies dark from the land's own curvature, rock below a ragged
    // snow line and on every face too steep to hold snow) and drawn with `_rangeMat`, whose haze thickens with distance toward
    // a limit instead of to a wall, so a range 2-8 km off keeps its form in blue air. The same triangles; one more program.
    const range = o.range ?? this._isRange(o);
    const isl = makeIsland({ occ: this.occ, parts: !!this._landGrain, refine: this.landRefine, ...o, range }, range ? this._rangeMat() : this.terrainMat);
    this.group.add(isl.mesh);
    this.islands.push(isl);
    this._jobs.push(isl.fill());
    return isl;
  }
  /** Is a piece of land a range seen only from afar: its nearest edge more than a kilometre from every road? */
  _isRange(o) {
    const reach = 1.12 * Math.max(o.rx, o.rz) + 1000;
    if (reach > 4000 || !this.track || !this.frame) return false;
    for (let u = 0; u < this.track.count; u += 12) {
      const p = this.frame(u).p;
      if (Math.hypot(p.x - o.cx, p.z - o.cz) < reach) return false;
    }
    for (const r of this.track.routes || [])
      for (let i = 0; i < r.count; i += 12) if (Math.hypot(r.pos[i * 3] - o.cx, r.pos[i * 3 + 2] - o.cz) < reach) return false;
    return true;
  }
  /** The land's material for far ranges: the same land, with haze that thickens toward a limit (see `_island`). Made once. */
  _rangeMat() {
    if (this._rangeM) return this._rangeM;
    const m = (this._rangeM = this.gfx.register(this.terrainMat.clone()));
    if (this.terrainMat.defines && this.terrainMat.defines.LAND_FACET_MIX) landShade(m, this.landFacet); // (a clone keeps neither the define nor the hook)
    // (fog by three's own law, 1 - exp(-(density * depth)^2), is total by 2 km in thick air. Here it is held under a limit
    //  that rises with distance, 0.1 at 1.5 km to 0.42 at 9 km and beyond (`_rangeHaze`):
    //  in thin air, where the fog never reaches that limit, nothing changes)
    const haze = (this._rangeHaze = { value: [0.1, 0.42] });
    const look = (sh) => {
      sh.uniforms.rangeHaze = haze;
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec2 rangeHaze;\nvoid main() {').replace(
        '#include <fog_fragment>',
        `#ifdef USE_FOG
          float rangeF = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
          rangeF = min(rangeF, mix(rangeHaze.x, rangeHaze.y, smoothstep(1500.0, 9000.0, vFogDepth)));
          gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, rangeF);
        #endif`,
      );
    };
    this._grain(m, this._landGrain, look, !this._landGrain);
    return m;
  }
  /** The grids a circuit's scenery is laid out against, worked out and kept on the road object; cheap to call again. */
  /** The same, with the working out done on a worker thread where there is one (jobs/index.js `occupancy`): for a build, which can wait. */
  *_gridsReady() {
    const c = this.track._occ || (this.track._occ = {}),
      k = this.constructor.name + ':' + this.margin;
    if (spent()) yield;
    if (!c[k] && this.track.id && jobsMode() !== 'main thread') {
      let mask = null;
      if (this.clearRows) {
        mask = new Uint8Array(this.track.count);
        for (let i = 0; i < mask.length; i++) {
          if (spent(SL[37])) yield;
          mask[i] = this.clearRows(i) ? 1 : 0;
        }
      }
      const data = yield* awaitJob('occupancy', {
        id: this.track.id,
        cell: 16,
        margin: this.margin,
        strict: !!this.strictOcc,
        mask,
        follow: this.followArgs || null,
      });
      if (!c[k]) c[k] = Object.assign(Object.create(Occupancy.prototype), data);
    }
    if (spent()) yield;
    return this._grids();
  }
  _grids() {
    const c = this.track._occ || (this.track._occ = {}),
      k = this.constructor.name + ':' + this.margin;
    this.occ = c[k] || (c[k] = new Occupancy(this.track, 16, this.margin, !!this.strictOcc, this.clearRows || null));
    if (this.followArgs) this.occ.follow(...this.followArgs);
    return this.occ;
  }
  /** Run one of the after-steps (things that move, particles) the way the districts are run: a missing part of the road costs that, not the load. */
  /** The same for a step that is a generator (it is run to its end here, a few milliseconds at a time). */
  *_tolerantSteps(name, fn) {
    try {
      yield* fn();
    } catch (e) {
      if (!/^no feature /.test(e.message) && !(this.skipped && this.skipped.length)) throw e;
      (this.skipped = this.skipped || []).push(name + ': ' + e.message);
      console.warn(`[scenery] ${name} cut short on this circuit: ${e.message}`);
    }
  }
  _tolerant(name, fn) {
    try {
      fn();
    } catch (e) {
      if (!/^no feature /.test(e.message) && !(this.skipped && this.skipped.length)) throw e;
      (this.skipped = this.skipped || []).push(name + ': ' + e.message);
      console.warn(`[scenery] ${name} cut short on this circuit: ${e.message}`);
    }
  }
  /** Work put off by the steps (filling in terrain): done a sliver at a time. */
  *_drain(prog) {
    while (this._jobs.length) {
      const j = this._jobs.shift();
      for (const _ of j) {
        void _;
        yield prog;
      }
    }
  }
  /** Height of the highest island at (x, z); `floor` where there is none. */
  groundAt(x, z, floor = 0) {
    let h = floor;
    for (const i of this.islands) {
      if (Math.abs(x - i.cx) > i.rx * 1.12 || Math.abs(z - i.cz) > i.rz * 1.12) continue;
      const y = i.heightAt(x, z);
      if (y > h) h = y;
    }
    return h;
  }
  /**
   * The land as drawn at (x, z) nearest the height `h` (of the island or region something is being strewn on). STREWN THINGS
   * STAND ON THE LAND AS DRAWN where it is under its own height (a crest: the drawn triangles cut under it, and a thing stood
   * on the height stood in the air), and on the height where the drawn land is over it (a hollow: a little sunk, as before).
   * Only the height a thing is put at follows from this, never whether it is put: every circuit keeps its layout.
   */
  _drawnNear(x, z, h) {
    let best = h,
      d = Infinity;
    for (const i of this.islands) {
      // (only land already made: an island not yet filled may still be changed by what is laid after it, Solstice's land claims)
      if (!i.built || !i.drawnAt || !i.exact || Math.abs(x - i.cx) > i.rx * 1.12 || Math.abs(z - i.cz) > i.rz * 1.12) continue;
      const y = i.drawnAt(x, z);
      if (Math.abs(y - h) < d) {
        d = Math.abs(y - h);
        best = y;
      }
    }
    return best;
  }
  /**
   * One continuous landscape cut into a grid of tiles (each culled on its own). `height(x, z)`
   * is global; the returned "land" can be handed to _strew, whole or by region.
   */
  _tiles(o) {
    const g = this._tilesSteps(o);
    let r = g.next();
    while (!r.done) r = g.next();
    return r.value;
  }
  /** The same, one tile per step, for `yield*` from a generator step. */
  *_tilesSteps({
    x0,
    x1,
    z0,
    z1,
    size = 650,
    cell = 11,
    biome,
    height,
    clearance = 2.5,
    maxH = 300,
    cast = true,
    steep = false,
    uvScale = 0,
    sea = undefined,
    out = undefined,
    snap = undefined,
    lift = undefined,
    refine = this.landRefine,
  }) {
    const nx = Math.max(1, Math.round((x1 - x0) / size)),
      nz = Math.max(1, Math.round((z1 - z0) / size));
    if (spent()) yield;
    const wx = (x1 - x0) / nx,
      wz = (z1 - z0) / nz,
      res = Math.max(8, Math.round(Math.max(wx, wz) / cell));
    if (spent()) yield;
    let heightAt = null;
    for (let j = 0; j < nz; j++) {
      if (spent(SL[38])) yield;
      for (let i = 0; i < nx; i++) {
        if (spent()) yield;
        const isl = makeIsland(
          {
            occ: this.occ,
            cx: x0 + (i + 0.5) * wx,
            cz: z0 + (j + 0.5) * wz,
            rx: wx / 2 / 1.12,
            rz: wz / 2 / 1.12,
            res,
            biome,
            height,
            clearance,
            maxH,
            cast,
            steep,
            uvScale,
            sea,
            out,
            snap,
            lift,
            refine,
            parts: !!this._landGrain,
          },
          this.terrainMat,
        );
        heightAt = heightAt || isl.heightAt;
        this.islands.push(isl);
        const self = this;
        this._jobs.push(
          (function* () {
            yield* isl.fill();
            if (isl.mesh.geometry.index.count) self.group.add(isl.mesh);
            else isl.mesh.geometry.dispose();
          })(),
        );
      }
    }
    if (spent()) yield;
    const land = (a0, a1, b0, b1) => ({ rect: true, cx: (a0 + a1) / 2, cz: (b0 + b1) / 2, rx: (a1 - a0) / 2, rz: (b1 - b0) / 2, heightAt, region: land });
    if (spent()) yield;
    return land(x0, x1, z0, z1);
  }
  /** A rectangle of `land` around a point. */
  _around(land, x, z, rx, rz = rx) {
    return land.region(x - rx, x + rx, z - rz, z + rz);
  }
  /** Scatter `n` props over an island where height / slope / road clearance allow. */
  _strew(isl, rng, n, prop, o) {
    const g = this._strewSteps(isl, rng, n, prop, o);
    let r = g.next();
    while (!r.done) r = g.next();
    return r.value;
  }
  /** The same, handing back control every few dozen tries: `yield*` it from a step. */
  *_strewSteps(
    isl,
    rng,
    n,
    prop,
    { min = 3, max = 1e9, sc = [0.8, 1.3], tints = null, r = 3, height = 12, slopeMax = 9, sink = 0, where = null, rot = null, flat = 0, sky = 0 } = {},
  ) {
    if (spent()) yield;

    n = Math.round(n * this.density);
    if (spent()) yield;
    let placed = 0;
    for (let k = 0; k < n * 3 && placed < n; k++) {
      if (spent(SL[2])) yield;
      if (k % 48 === 47) yield;
      const a = rng() * 6.283,
        rr = Math.sqrt(rng()) * 0.97;
      const x = isl.rect ? isl.cx + (rng() * 2 - 1) * isl.rx : isl.cx + Math.cos(a) * rr * isl.rx,
        z = isl.rect ? isl.cz + (rng() * 2 - 1) * isl.rz : isl.cz + Math.sin(a) * rr * isl.rz;
      if (where && !where(x, z)) continue;
      const h = isl.heightAt(x, z);
      if (h < min || h > max) continue;
      // (`strewOnGround`, for a world to ask for: only where the land that is DRAWN is at the height this piece of land
      //  says it is. A land's own height goes on past its edge and under whatever is built over it; things strewn by it
      //  there stand in the air. The Rapids had a hundred and thirty plants like that: the review of 11 December.)
      if (this.strewOnGround && Math.abs(this.groundAt(x, z, -1e9) - h) > 1.5) continue;
      if (Math.abs(isl.heightAt(x + 4, z) - h) + Math.abs(isl.heightAt(x, z + 4) - h) > slopeMax) continue;
      const s = rng.range(sc[0], sc[1]);
      if (!this.occ.free(x, z, r * s, h, h + height * s)) continue;
      // `sky`: a thing that goes UP from where it stands (a rocket on its pad). No road may pass over it within this many
      // metres, at any height: the review of 12 December found one set to launch through the road above the fort.
      if (sky && this.occ.roadAbove(x, z, sky) < Infinity) continue;
      // `flat`: a building, not a bush. The ground under the whole of it may not vary by more than this, and it stands on the
      // lowest of it (so no corner hangs in the air; its own footing takes up the rest).
      // (whether it is put is decided on the land's own heights, as it always was, so every circuit keeps its layout; only the
      //  height it is put at is taken from the land as drawn where that is lower: `_drawnNear`)
      let base = Math.min(h, this._drawnNear(x, z, h));
      if (flat) {
        let lo = h,
          hi = h,
          low = base;
        for (let q = 0; q < 8; q++) {
          if (spent(SL[3])) yield;
          const fa = q * 0.7854,
            fr = r * s * (q % 2 ? 0.95 : 0.7),
            px = x + Math.cos(fa) * fr,
            pz = z + Math.sin(fa) * fr,
            y = isl.heightAt(px, pz);
          if (y < lo) lo = y;
          if (y > hi) hi = y;
          low = Math.min(low, y, this._drawnNear(px, pz, y));
        }
        if (hi - lo > flat) continue;
        base = low;
      }
      const ry = rng() * 6.283;
      this.sc.add(prop, x, base - sink, z, rot === null ? ry : rot, s, tints ? rng.pick(tints) : null);
      placed++;
    }
    if (spent()) yield;
    return placed;
  }
  /** Props standing beside the road: every `step` samples between u0 and u1, `dist` metres off the edge, on the ground. */
  _line(
    prop,
    u0,
    u1,
    step,
    dist,
    { sides = [1, -1], sc = 1, tint = null, face = false, ground = true, lift = 0, r = 3, height = 14, jitter = 0, rng = null } = {},
  ) {
    for (let u = u0; u < u1; u += step)
      for (const side of sides) {
        const f = this.frame(u + (rng ? (rng() - 0.5) * jitter : 0));
        if (f.n.y < 0.6) continue;
        const d = f.hw + dist + (rng ? rng() * jitter : 0);
        const x = f.p.x + f.r.x * side * d,
          z = f.p.z + f.r.z * side * d;
        const y = ground ? this.groundAt(x, z, -1e9) : f.p.y;
        if (y < -1e8 || (ground && Math.abs(y - f.p.y) > 30)) continue;
        const s = Array.isArray(sc) ? sc[0] + (rng ? rng() : 0.5) * (sc[1] - sc[0]) : sc;
        if (!this.occ.free(x, z, r * s, y + lift + 1, y + lift + height * s)) continue;
        this.sc.add(
          prop,
          x,
          y + lift,
          z,
          face ? Math.atan2(-f.r.x * side, -f.r.z * side) : rng ? rng() * 6.283 : 0,
          s,
          Array.isArray(tint) ? (rng ? rng.pick(tint) : tint[0]) : tint,
        );
      }
  }
  /** Props floating in a shell around a stretch of road: `n` tries, between r0 and r1 metres from the centre line, any direction. */
  _cloud(prop, u0, u1, n, r0, r1, { rng, sc = [0.8, 1.3], tints = null, r = 6, spin = true, below = false } = {}) {
    n = Math.round(n * this.density);
    const t = this.track.count;
    for (let i = 0; i < n; i++) {
      const f = this.frame((((u0 + rng() * (u1 - u0)) % t) + t) % t),
        a = below ? Math.PI * (1.15 + rng() * 0.7) : rng() * 6.283,
        d = rng.range(r0, r1),
        s = rng.range(sc[0], sc[1]);
      const cx = Math.cos(a) * d,
        cy = Math.sin(a) * d;
      const x = f.p.x + f.r.x * cx + f.n.x * cy,
        y = f.p.y + f.r.y * cx + f.n.y * cy,
        z = f.p.z + f.r.z * cx + f.n.z * cy;
      if (!this.occ.free(x, z, r * s, y - r * s, y + r * s)) continue;
      this.sc.add(prop, x, y, z, rng() * 6.283, s, tints ? rng.pick(tints) : null, s, spin ? rng.range(-1.2, 1.2) : 0, spin ? rng.range(-1.2, 1.2) : 0);
    }
  }
  /** Columns holding the road up wherever it runs high above the ground. Prop is 1 unit tall, scaled to fit. */
  _pylons(prop, o) {
    for (const _ of this._pylonsSteps(prop, o)) void _;
  }
  *_pylonsSteps(prop, { step = 22, minGap = 10, floor = 0, width = 1, maxGap = 400, head = null } = {}) {
    if (spent()) yield;
    const t = this.track,
      gapClear = !!(this.ctx.theme && this.ctx.theme.gapClear);
    if (spent()) yield;
    for (let u = 0, k = 0; u < t.count; u += step, k++) {
      if (spent(SL[4])) yield;
      if (k % 12 === 11) yield;
      const f = this.frame(u);
      if (f.n.y < 0.75 || f.kc > 1e-3) continue;
      if (gapClear && this._inGap(u, 14)) continue; // a gap is a jump, not a bridge that fell down: nothing stands in it
      // stop under the lowest part of the deck: a banked or sloping road hangs lower at its edges than at its centre line
      // (a head is wider and deeper than the plain cap, and flat: it stops under the lowest corner of the deck over it)
      const w = typeof width === 'function' ? width(f) : width,
        top = f.p.y - 1.25 - Math.abs(f.r.y) * (head ? 8.6 * w : 6.6) - Math.abs(f.t.y) * (head ? 2.6 : 1.6),
        g = this.groundAt(f.p.x, f.p.z, floor),
        gap = top - g;
      if (gap < minGap || gap > maxGap) continue;
      if (this.occ.roadAbove(f.p.x, f.p.z, 8) < f.p.y - 9) continue; // another piece of road is underneath
      // (`width` may be a function of the frame; `head` is a prop that is NOT stretched, put on top)
      const ry = Math.atan2(f.t.x, f.t.z);
      this.sc.add(prop, f.p.x, g, f.p.z, ry, w, null, gap);
      if (head) this.sc.add(head, f.p.x, top, f.p.z, ry, w);
    }
  }

  // ── spectators ────────────────────────────────────────────────────────
  _seat(M, tiers, width, y0, dy, z0, dz, gap = 0.95) {
    const v = new Vector3();
    for (let i = 0; i < tiers; i++)
      for (let x = -width / 2 + 0.6; x <= width / 2 - 0.6; x += gap) {
        if (Math.random() < 0.12) continue;
        v.set(x, y0 + i * dy, z0 + i * dz).applyMatrix4(M);
        // (they face down the rake of the stand, at what the stand was built to look at, give or take: nobody sits square)
        this.crowdYaw[this.crowd.length / 3] = Math.atan2(M.elements[8], M.elements[10]) + (dz > 0 ? Math.PI : 0) + (Math.random() - 0.5) * 0.7;
        this.crowd.push(v.x, v.y, v.z);
      }
  }
  _stand(prop, x, y, z, ry) {
    this.sc.add(prop, x, y, z, ry, 1);
    const M = new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(0, ry, 0)), new Vector3(1, 1, 1));
    const L = this.seats[prop];
    if (L) this._seat(M, ...L);
  }
  /** A floating stand beside the track at sample u, `side` ±1, facing the road. */
  _hover(u, side, dist = 30, lift = 4, prop = this.hoverProp) {
    const f = this.frame(u);
    const x = f.p.x + f.r.x * side * (f.hw + dist),
      y = f.p.y + lift + Math.abs(f.r.y) * 10,
      z = f.p.z + f.r.z * side * (f.hw + dist);
    if (!this.occ.free(x, z, 18, y - 14, y + 8)) return false;
    this._stand(prop, x, y, z, Math.atan2(-f.r.x * side, -f.r.z * side));
    return true;
  }
  /** Start / finish gantry at the line. */
  _gantry(prop = 'gantry') {
    const f = this.frame(START_U),
      k = Math.max(1, f.hw / 9);
    this.sc.addBasis(prop, f.p.x, f.p.y, f.p.z, f.r, f.n, f.t, k, k, 1);
    this.startFrame = f;
    return f;
  }
  /** Is lap position u in, or within `pad` samples of, a stretch with no road (a jump)? */
  _inGap(u, pad = 0) {
    const t = this.track;
    for (let i = Math.floor(u - pad); i <= u + pad; i += 2) if (!(t.flags[t._ix(i)] & 1)) return true;
    return false;
  }

  // Spectators: one instanced batch, animated entirely in the vertex shader.
  *_buildCrowd() {
    const n = this.crowd.length / 3;
    this.stats.crowd = n;
    if (!n) return;
    // shuffle seats so that drawing a prefix of the batch thins every stand evenly
    if (spent()) yield;
    const yaw = new Float32Array(n).fill(NaN);
    for (const k in this.crowdYaw) if (+k < n) yaw[+k] = this.crowdYaw[k];
    {
      const c = this.crowd,
        r = makeRng(91);
      for (let i = n - 1; i > 0; i--) {
        if (spent(SL[5])) yield;
        const j = Math.floor(r() * (i + 1)),
          ty = yaw[i];
        yaw[i] = yaw[j];
        yaw[j] = ty;
        for (let k = 0; k < 3; k++) {
          if (spent(SL[6])) yield;
          const t = c[i * 3 + k];
          c[i * 3 + k] = c[j * 3 + k];
          c[j * 3 + k] = t;
        }
      }
    }
    if (spent()) yield;
    // (a seat that does not know which way its stand faces, on a bridge or a rock: its owner watches the nearest road)
    {
      const T = this.track,
        r2 = makeRng(17);
      for (let i = 0; i < n; i++) {
        if (yaw[i] === yaw[i]) continue;
        if (spent(SL[7])) yield;
        const x = this.crowd[i * 3],
          z = this.crowd[i * 3 + 2];
        let best = Infinity,
          bx = 0,
          bz = 1;
        for (let k = 0; k < T.count; k += 6) {
          const dx = T.pos[k * 3] - x,
            dz = T.pos[k * 3 + 2] - z,
            d = dx * dx + dz * dz;
          if (d < best) {
            best = d;
            bx = dx;
            bz = dz;
          }
        }
        if (best > 4) yaw[i] = Math.atan2(bx, bz) + (r2() - 0.5) * 0.8;
      }
    }
    // WHO THEY ARE: world/Crowd.js. Six kinds, humans in flight suits and five kinds of alien, mixed seat by seat; each
    // faces what its stand faces, is its own size, has its own skin or hide and lights, and is lit by the sun. Their arms
    // hang from the shoulders and are THROWN UP when their owner jumps.
    const kinds = crowdKinds();
    if (spent()) yield;
    const mat = new MeshBasicMaterial({ vertexColors: true });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = this.crowdTime = this.crowdTime || { value: 0 }; // (one clock for every program of it: instanced and batched)
      sh.uniforms.uSun = { value: this.sunDir };
      sh.uniforms.uSkin = { value: new Vector3(...this.skin) };
      sh.vertexShader = sh.vertexShader
        .replace(
          '#include <common>',
          // (drawn in a batch, r16: each one's own matrix is the batch's, under the name the figure's code knows it by)
          '#include <common>\nuniform float uTime; ' +
            FIG_DECL +
            '\n#ifdef USE_BATCHING\n#define instanceMatrix getBatchingMatrix( getIndirectIndex( gl_DrawID ) )\n#endif\n',
        )
        .replace('#include <begin_vertex>', '#include <begin_vertex>' + FIG_WEAR + FIG_CHEER)
        .replace('#include <color_vertex>', FIG_COLOUR);
    };
    if (spent()) yield;
    // NOT ALL OF THEM, EVERY FRAME. (They were one batch that was never left out: every spectator on the circuit was
    // drawn in every frame, the stands behind the camera and the stands three kilometres off with the stand in front
    // of it.) The seats are put in squares of ground 450 m across, a batch of each kind for each: a square that is not in
    // view is not drawn, nor one so far off that a person in it is not a pixel high; and each spectator is drawn with the
    // shape his size on the screen asks for (`_crowdCull`: full figure, plain shape, speck). The seats were shuffled above,
    // so the first part of each batch is still an even thinning of it (`setDensity`).
    const M = new Matrix4(),
      c = new Color(),
      rng = makeRng(5),
      CELL = 450,
      cells = new Map(),
      pickKind = () => {
        let r = rng();
        for (let k = 0; k < kinds.length; k++) if ((r -= kinds[k].share) < 0) return k;
        return 0;
      };
    if (spent()) yield;
    for (let i = 0; i < n; i++) {
      if (spent(SL[7])) yield;
      // (the squares centred on the start, which is at the origin of every circuit: its stands are one square, not four)
      const k = Math.floor(this.crowd[i * 3] / CELL + 0.5) + ',' + Math.floor(this.crowd[i * 3 + 2] / CELL + 0.5);
      let cell = cells.get(k);
      if (!cell) cells.set(k, (cell = kinds.map(() => [])));
      cell[pickKind()].push(i);
    }
    this.crowdCells = [];
    const kindN = kinds.map(() => 0);
    for (const lists of cells.values()) {
      if (spent()) yield;
      const lo = [Infinity, Infinity, Infinity],
        hi = [-Infinity, -Infinity, -Infinity],
        ims = [];
      for (let q = 0; q < kinds.length; q++) {
        const list = lists[q],
          K = kinds[q];
        if (!list.length) continue;
        // every seat's placing and colour, in the shuffled order (`src`); each frame the seats are dealt out from them to the
        // three shapes by how big their owner is on the screen (`_crowdCull`)
        const N = list.length,
          srcM = new Float32Array(N * 16),
          srcC = new Float32Array(N * 3);
        for (let j = 0; j < N; j++) {
          if (spent(SL[7])) yield;
          const i = list[j],
            turn = rng() * 6.283,
            tall = K.tall[0] + rng() * (K.tall[1] - K.tall[0]),
            wide = K.wide[0] + rng() * (K.wide[1] - K.wide[0]);
          M.makeRotationY(yaw[i] === yaw[i] ? yaw[i] : turn)
            .scale(V_CROWD.set(wide, tall, wide))
            .setPosition(this.crowd[i * 3], this.crowd[i * 3 + 1], this.crowd[i * 3 + 2]);
          M.toArray(srcM, j * 16);
          c.set(rng.pick(this.crowdColors)).multiplyScalar(this.crowdGain || 0.9);
          srcC[j * 3] = c.r;
          srcC[j * 3 + 1] = c.g;
          srcC[j * 3 + 2] = c.b;
          for (let a = 0; a < 3; a++) {
            const v = this.crowd[i * 3 + a];
            if (v < lo[a]) lo[a] = v;
            if (v > hi[a]) hi[a] = v;
          }
        }
        // (the near shape, the plain one, and the speck: each with room for every seat of the square, drawing only its own)
        const tiers = [K.near].map((geo) => {
          const m = new InstancedMesh(geo, mat, N);
          m.instanceMatrix.setUsage(DynamicDrawUsage);
          m.instanceColor = new InstancedBufferAttribute(new Float32Array(N * 3), 3).setUsage(DynamicDrawUsage);
          m.count = 0;
          m.visible = false;
          return m;
        });
        ims.push({ im: tiers[0], tiers, n: N, srcM, srcC, q, tier: new Uint8Array(N).fill(9) });
        kindN[q] += N;
      }
      // (what the square fills, for the camera to be asked about: its seats, and room over them for a jump with arms up)
      const ctr = new Vector3((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2 + 1, (lo[2] + hi[2]) / 2),
        sphere = new Sphere(ctr, Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 + 3);
      for (const k of ims)
        for (const m of k.tiers) {
          m.boundingSphere = sphere;
          m.matrixAutoUpdate = false;
          this.group.add(m);
        }
      this.crowdCells.push({ ims, c: ctr, r: sphere, on: false, vis: false, at: new Vector3(Infinity, 0, 0), k: 0 });
    }
    // THE PLAIN SHAPES AND THE SPECKS of every square in view, one batch a kind each for the whole circuit (a batch of each
    // kind in each square was nine more draws for every square on the screen; the squares that are not in view are left out
    // when these are dealt). Only the full figures, near the camera, are batched by square.
    const glob = (geo, q) => {
      const N = Math.max(1, kindN[q]),
        m = new InstancedMesh(geo, mat, N);
      m.instanceMatrix.setUsage(DynamicDrawUsage);
      m.instanceColor = new InstancedBufferAttribute(new Float32Array(N * 3), 3).setUsage(DynamicDrawUsage);
      m.count = 0;
      m.visible = false;
      m.frustumCulled = false;
      m.matrixAutoUpdate = false;
      this.group.add(m);
      return m;
    };
    this._crowdG = [null, kinds.map((K, q) => glob(K.far, q)), kinds.map((K, q) => glob(K.tiny, q))];
    // EVERY KIND IN ONE DRAW A SHAPE (r16, helper "draws"). Nine kinds were nine draws a shape (and the full figures nine a
    // square), 27 at every start line. Now each shape is ONE BatchedMesh holding all nine kinds'
    // geometry, with every seat of the circuit in it once, its matrix and colour written at build and never again; dealing a
    // seat to a shape or out of it is only its visibility in that batch (`_crowdVis`). The figures' shader reads the batch's
    // matrix where it read the instance's (the `#define` above): the same figure, lit and coloured the same. The full figures'
    // batch leaves out each figure out of view by itself (the squares did it a square at a time).
    // `__review.feature('crowdBatch', false)`: the nine-a-shape batches again, to compare.
    try {
      this._crowdB = [
        this._crowdBatchOf(kinds, (K) => K.near, mat, 0),
        this._crowdBatchOf(kinds, (K) => K.far, mat, 1),
        this._crowdBatchOf(kinds, (K) => K.tiny, mat, 2),
      ];
      this._crowdBatch = !globalThis.__perf?.noCrowdBatch;
      this._crowdLayers(this._crowdBatch);
    } catch (e) {
      console.warn('[scenery] crowd batches not made: ' + e.message);
      this._crowdB = null;
      this._crowdBatch = false;
    }
    this._crowdFr = new Frustum();
    this._crowdPV = new Matrix4();
    if (spent()) yield;
    this.crowdMat = mat;
    this.crowdMesh = this.crowdCells[0].ims[0].im; // (one of them, for what only wants a shape: tools/tri-budget.mjs)
    this._crowdShare = 1;
  }
  /** One shape of every kind for every seat of the circuit, in one batch (see `_buildCrowd`); each seat's id kept in `m.bid`. */
  _crowdBatchOf(kinds, shape, mat, t) {
    let seats = 0,
      nv = 0,
      ni = 0;
    for (const cell of this.crowdCells) for (const m of cell.ims) seats += m.n;
    for (const K of kinds) {
      const g = shape(K);
      nv += g.attributes.position.count;
      ni += g.index ? g.index.count : 0;
    }
    const bm = new BatchedMesh(seats, nv, ni, mat),
      ids = kinds.map((K) => bm.addGeometry(shape(K))),
      M = new Matrix4(),
      c = new Color();
    bm.perObjectFrustumCulled = t === 0; // (the plain shapes and specks as the batches they replace: a square out of view has its seats taken out when dealt)
    bm.sortObjects = false;
    bm.frustumCulled = false;
    bm.matrixAutoUpdate = false;
    bm.name = 'crowd';
    for (const cell of this.crowdCells)
      for (const m of cell.ims) {
        let first = -1;
        for (let j = 0; j < m.n; j++) {
          const id = bm.addInstance(ids[m.q]);
          if (first < 0) first = id;
          bm.setMatrixAt(id, M.fromArray(m.srcM, j * 16));
          bm.setColorAt(id, c.setRGB(m.srcC[j * 3], m.srcC[j * 3 + 1], m.srcC[j * 3 + 2]));
          bm.setVisibleAt(id, false);
        }
        (m.bid = m.bid || [])[t] = first;
      }
    this.group.add(bm);
    return bm;
  }
  /** The squares' own batches drawn by nobody while the shape batches draw, or the other way round. */
  _crowdLayers(on) {
    for (const t of [0, 1, 2]) this._crowdB[t].visible = on;
    for (const t of [1, 2]) for (const m of this._crowdG[t]) m.layers.set(on ? 31 : 0);
    for (const cell of this.crowdCells) for (const m of cell.ims) m.tiers[0].layers.set(on ? 31 : 0);
  }
  /** Seat j of batch m shown in (or taken out of) the shape batch t (0 full figure, 1 plain, 2 speck). */
  _crowdVis(t, m, j, on) {
    this._crowdB[t].setVisibleAt(m.bid[t] + j, on);
  }
  /** The review tools' switch: the plain shapes and specks in two batches, or nine batches a shape as before; dealt again now. */
  _crowdBatchOn(on) {
    if (!this._crowdB) return;
    this._crowdBatch = on;
    this._crowdLayers(on);
    for (const t of [0, 1, 2]) for (const cell of this.crowdCells) for (const m of cell.ims) for (let j = 0; j < m.n; j++) this._crowdVis(t, m, j, false);
    if (this._crowdLists) for (const t of [1, 2]) for (const L of this._crowdLists[t]) ((L.c = 0), (L.im.count = 0), (L.im.visible = false));
    for (const k of this.crowdCells) {
      k.at.set(Infinity, 0, 0);
      for (const m of k.ims) m.tier.fill(9);
    }
    this._crowdReset = true;
    this._crowdAt = null; // (dealt now, though the camera has not moved its step)
    if (this.gfx && this.gfx.camera) this._crowdCull(this.gfx.camera);
  }
  /**
   * Each frame: which shape each spectator is drawn with, by how tall he is on the screen. Over about 20 pixels the full
   * figure (as the owner has looked at it closely); from there down to about 8 the plain shape (same outline and colours,
   * no badge, visor or pack); under that the speck (masses, colours, arms). A square of seats too far off for a person in it
   * to be a pixel high is not drawn at all. A seat changes shape only past its line by a margin, so one on the line does not
   * flicker; a square is dealt out again only when the camera has moved on by a share of its distance from it, or the
   * field of view has changed by 3 % (the sizes are read from the camera's own view, so a zoomed camera sees full figures further).
   */
  _crowdCull(camera) {
    if (!this.crowdCells || (globalThis.__perf && globalThis.__perf.crowdFreeze)) return;
    const cam = camera.position,
      el = this.gfx && this.gfx.renderer && this.gfx.renderer.domElement,
      H = (el && el.height) || 1300,
      // pixels tall a 1.35 m figure is at one metre; it is so many pixels at d metres over d
      k = (H * 1.35) / (2 * Math.tan(((camera.fov || 70) * Math.PI) / 360)),
      R1 = k / 20,
      R2 = k / 8,
      fr = this._crowdFr;
    camera.updateMatrixWorld();
    fr.setFromProjectionMatrix(this._crowdPV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    if (!this._crowdLists) this._crowdListsMake();
    // (`setDensity`: every list emptied, every seat dealt again)
    let all = false;
    if (this._crowdReset) {
      this._crowdReset = false;
      for (const cell of this.crowdCells)
        for (const m of cell.ims) {
          m.slot.fill(-1);
          m.L0.c = 0;
          m.tiers[0].count = 0;
          m.tiers[0].visible = false;
        }
      all = true;
    }
    // (ONE STEP FOR ALL SQUARES, AND A LONGER ONE: the squares are dealt only on a frame when the camera has come STEP metres or
    //  the view has changed, so that the lists shared by every square are sent to the card once for all of them, not once for
    //  each square on a frame of its own; a square further off still waits for 4 % of its distance. Every sending of the lists
    //  costs the card a fixed price, about 0.2 ms a frame at Frostbite's start when it was every 2 m (measured on the owner's
    //  card: 2 m 3.33 ms, 8 m 3.11, never 3.09). At 6 m a spectator about 60 m off (20 pixels tall) takes his plain shape or
    //  his full figure up to 6 m later than his line says: the line is 55-62 m, the change now happens between 50 and 68 m.)
    const A = this._crowdAt || (this._crowdAt = cam.clone().setX(Infinity));
    const STEP = (globalThis.__perf && globalThis.__perf.crowdStep) || 6; // (the review tools may try another step)
    if (!this._crowdReset && A.distanceTo(cam) < STEP && Math.abs((this._crowdK || 0) - k) < 0.03 * k) {
      // (a square coming into or out of view is seen at once)
      let same = true;
      for (const cell of this.crowdCells) if ((cell.d < 1200 && fr.intersectsSphere(cell.r)) !== cell.vis) same = false;
      if (same) return;
    }
    A.copy(cam);
    this._crowdK = k;
    // (which squares are in view first: a square coming into or out of view has the far lists written whole, below)
    for (const cell of this.crowdCells) {
      const d = cell.c.distanceTo(cam) - cell.r.radius,
        on = d < 1200,
        vis = on && fr.intersectsSphere(cell.r);
      if (vis !== cell.vis) all = true;
      cell.vis = vis;
      cell.d = d;
    }
    for (const cell of this.crowdCells) {
      const d = cell.d;
      if (d >= 1200) {
        if (cell.on) for (const m of cell.ims) for (const t of m.tiers) t.visible = false;
        if (cell.on && this._crowdBatch) for (const m of cell.ims) for (let j = 0; j < m.n; j++) if (m.tier[j] === 0) this._crowdVis(0, m, j, false);
        cell.on = false;
        cell.at.set(Infinity, 0, 0);
        continue;
      }
      const moved = cell.at.distanceTo(cam);
      if (cell.on && Math.abs(cell.k - k) < 0.03 * k && moved < Math.max(STEP, 0.04 * Math.max(0, d))) continue;
      if (!cell.on) for (const m of cell.ims) m.tiers[0].visible = m.L0.c > 0;
      if (!cell.on && this._crowdBatch) for (const m of cell.ims) for (let j = 0; j < m.n; j++) if (m.tier[j] === 0) this._crowdVis(0, m, j, true);
      cell.on = true;
      cell.at.copy(cam);
      cell.k = k;
      for (const m of cell.ims) this._crowdDeal(m, cam, R1, R2, cell.vis && !all);
    }
    // the plain shapes and the specks: when a square came into or out of view, every seat of a square in view that is one now
    if (all && this._crowdBatch) {
      for (const cell of this.crowdCells)
        for (const m of cell.ims) {
          const tier = m.tier;
          for (let j = 0; j < m.n; j++) {
            const t = tier[j];
            this._crowdVis(0, m, j, t === 0 && cell.on);
            this._crowdVis(1, m, j, t === 1 && cell.vis);
            this._crowdVis(2, m, j, t === 2 && cell.vis);
          }
        }
    } else if (all) {
      for (const t of [1, 2])
        for (const L of this._crowdLists[t]) {
          L.c = 0;
          L.lo = 0;
          L.hi = L.ownJ.length - 1;
          this._crowdDirty.add(L);
        }
      for (const cell of this.crowdCells)
        for (const m of cell.ims) {
          const tier = m.tier;
          for (let j = 0; j < m.n; j++) {
            const t = tier[j];
            if (t !== 1 && t !== 2) continue;
            if (cell.vis) this._crowdAdd(this._crowdLists[t][m.q], m, j);
            else m.slot[j] = -1;
          }
        }
    }
    // (each list sends the card only the slots that changed)
    for (const L of this._crowdDirty) {
      const im = L.im,
        c = L.c;
      im.count = c;
      im.visible = c > 0;
      const lo = L.lo,
        hi = Math.min(L.hi, c - 1);
      L.lo = Infinity;
      L.hi = -1;
      if (hi < lo) continue;
      im.instanceMatrix.clearUpdateRanges();
      im.instanceMatrix.addUpdateRange(lo * 16, (hi - lo + 1) * 16);
      im.instanceMatrix.needsUpdate = true;
      im.instanceColor.clearUpdateRanges();
      im.instanceColor.addUpdateRange(lo * 3, (hi - lo + 1) * 3);
      im.instanceColor.needsUpdate = true;
    }
    this._crowdDirty.clear();
  }
  /**
   * THE CROWD'S LISTS ARE KEPT, NOT WRITTEN AGAIN (r14, helper "perf"). Every list of seats (each square's full figures, and the
   * plain shapes and the specks of each kind for the whole circuit) keeps each seat in a slot of its own: a seat that leaves
   * a list gives its slot to the list's last seat, one that joins takes the slot after the last, and only the slots that
   * changed are sent to the card. (Before, every list was written whole and sent whole each time one seat changed shape:
   * driving past the stands that was every frame, on Frostbite's start 29 buffers a frame and 0.2 ms of the card's time.)
   * Which shape each seat is drawn in, and when, is exactly as before; only the order of the seats in a list differs.
   */
  _crowdListsMake() {
    const mk = (im) => ({ im, own: [], ownJ: new Int32Array(im.instanceMatrix.count), c: 0, lo: Infinity, hi: -1 });
    this._crowdLists = [null, this._crowdG[1].map(mk), this._crowdG[2].map(mk)];
    this._crowdDirty = new Set();
    for (const cell of this.crowdCells)
      for (const m of cell.ims) {
        m.slot = new Int32Array(m.n).fill(-1);
        m.L0 = mk(m.tiers[0]);
      }
  }
  _crowdAdd(L, m, j) {
    const s = L.c++,
      D = L.im.instanceMatrix.array,
      DC = L.im.instanceColor.array,
      S = m.srcM,
      SC = m.srcC;
    for (let e = 0; e < 16; e++) D[s * 16 + e] = S[j * 16 + e];
    DC[s * 3] = SC[j * 3];
    DC[s * 3 + 1] = SC[j * 3 + 1];
    DC[s * 3 + 2] = SC[j * 3 + 2];
    L.own[s] = m;
    L.ownJ[s] = j;
    m.slot[j] = s;
    if (s < L.lo) L.lo = s;
    if (s > L.hi) L.hi = s;
    this._crowdDirty.add(L);
  }
  _crowdRem(L, m, j) {
    const s = m.slot[j],
      last = --L.c;
    m.slot[j] = -1;
    if (s !== last) {
      const D = L.im.instanceMatrix.array,
        DC = L.im.instanceColor.array;
      for (let e = 0; e < 16; e++) D[s * 16 + e] = D[last * 16 + e];
      DC[s * 3] = DC[last * 3];
      DC[s * 3 + 1] = DC[last * 3 + 1];
      DC[s * 3 + 2] = DC[last * 3 + 2];
      const mm = L.own[last],
        jj = L.ownJ[last];
      L.own[s] = mm;
      L.ownJ[s] = jj;
      mm.slot[jj] = s;
      if (s < L.lo) L.lo = s;
      if (s > L.hi) L.hi = s;
    }
    L.own[last] = null;
    this._crowdDirty.add(L);
  }
  /** Deal one batch's seats out to its three shapes (see `_crowdCull`), moving only the seats that change between lists. */
  _crowdDeal(m, cam, R1, R2, inG) {
    const n = Math.max(1, Math.ceil(m.n * (this._crowdShare ?? 1))),
      S = m.srcM,
      tier = m.tier,
      G = this._crowdLists;
    for (let j = 0; j < m.n; j++) {
      let t = 9;
      if (j < n) {
        const dx = S[j * 16 + 12] - cam.x,
          dy = S[j * 16 + 13] - cam.y,
          dz = S[j * 16 + 14] - cam.z,
          d = Math.sqrt(dx * dx + dy * dy + dz * dz),
          was = tier[j];
        // (the margin: a seat goes out past its line by 6 %, and comes back in 6 % inside it)
        const r1 = R1 * (was === 0 ? 1.06 : 0.94),
          r2 = R2 * (was <= 1 ? 1.06 : 0.94);
        t = d < r1 ? 0 : d < r2 ? 1 : 2;
      }
      const was = tier[j];
      if (t === was) continue;
      // (out of the list it was in: its square's full figures, or its kind's far list if its square is in view)
      if (this._crowdBatch) {
        // (in the batches: only who is shown in which)
        if (was <= 2) this._crowdVis(was, m, j, false);
        if (t === 0) this._crowdVis(0, m, j, true);
        else if (t === 1 || t === 2) this._crowdVis(t, m, j, inG);
        tier[j] = t;
        continue;
      }
      if (m.slot[j] >= 0) {
        if (was === 0) this._crowdRem(m.L0, m, j);
        else if ((was === 1 || was === 2) && inG) this._crowdRem(G[was][m.q], m, j);
      }
      if (t === 0) this._crowdAdd(m.L0, m, j);
      else if ((t === 1 || t === 2) && inG) this._crowdAdd(G[t][m.q], m, j);
      tier[j] = t;
    }
  }

  /** Live quality control: fraction of filler props and of spectators to draw. */
  setDensity(props, crowd) {
    if (this._lifeInstalls) for (const f of this._lifeInstalls) f();
    this.sc.setDensity(props);
    if (this.crowdCells) {
      // (the first share of every batch, an even thinning of it: the seats were shuffled; dealt out again next frame)
      this._crowdShare = crowd;
      for (const k of this.crowdCells) {
        k.at.set(Infinity, 0, 0);
        for (const m of k.ims) m.tier.fill(9);
      }
      this._crowdReset = true; // (and every list emptied: `_crowdCull`)
    }
    if (this.weather) for (const w of this.weather) w.geometry.setDrawRange(0, Math.max(1, Math.ceil(w.userData.total * props)));
  }

  // ── things that move ──────────────────────────────────────────────────
  /** A single prop animated from JS each frame: fn(group, time). */
  _mover(prop, fn, mat = this.propMat) {
    const P = this.props[prop],
      grp = new Group();
    if (!P) {
      console.warn(`[scenery] there is no prop '${prop}': the thing that moves is left out`);
      return grp;
    } // (an empty group, never moved: whoever asked can still place it)
    const m = decalMesh(new Mesh(P.solid, mat));
    m.name = prop; // (so that tools can tell what a moving thing is: a kit's obstacle, x_…, is in the road on purpose)
    m.castShadow = false;
    grp.add(m);
    if (P.glow) grp.add(decalMesh(new Mesh(P.glow, this.glowMat)));
    this.group.add(grp);
    this.movers.push({ grp, fn });
    return grp;
  }
  /**
   * Weather: particles that live in a box wrapped around the camera, so there are always
   * some nearby and never any wasted far away. Snow, embers, ash, star dust.
   * @param o { count, box, color:[r,g,b], size, vel:[x,y,z], sway, additive, twinkle }
   */
  _weather(o) {
    const { count, box = 300, color, size = 2, vel = [0, -6, 0], sway = 3, additive = false, twinkle = 0, alpha = 1, streak = 0, max = 9, skyMask = false } = o;
    const rng = makeRng(o.seed || 17),
      pos = new Float32Array(count * 3),
      seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = rng();
      pos[i * 3 + 1] = rng();
      pos[i * 3 + 2] = rng();
      seed[i] = rng();
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('seed', new BufferAttribute(seed, 1));
    const uTime = { value: 0 };
    this.timeUniforms.push(uTime);
    const mat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: additive ? AdditiveBlending : NormalBlending,
      // (`skyMask`, additive only: added as much as the picture's alpha says, which the sky sets to 0 where a space sky's planet
      //  is seen (Sky.js), and the picture's alpha is left as it was. Specks in front of the planet go; in front of a road
      //  that crosses it they stay.)
      ...(skyMask && additive
        ? { blending: CustomBlending, blendSrc: DstAlphaFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor }
        : {}),
      uniforms: {
        uTime,
        uBox: { value: box },
        uVel: { value: new Vector3(...vel) },
        uCol: { value: new Vector3(...color) },
        uSize: { value: size },
        uSway: { value: sway },
        uTw: { value: twinkle },
        uAlpha: { value: alpha },
        uStreak: { value: streak },
        uCam: { value: (this.camVel = this.camVel || new Vector3()) },
        // (FLAKES ARE SIZED IN PIXELS, and the picture is no longer always one size: render scale 50-200 % and super sampling
        //  (14 December) made the same flake half as big on the screen, or twice. uPx is the picture's scale against the
        //  screen (core/Px.js): 1 at 100 %, where nothing changes. uMax is the biggest a flake's head may be, 9
        //  everywhere but where a layer asks for more.)
        uPx: PX,
        uMax: { value: max },
      },
      vertexShader: `attribute float seed; uniform float uTime, uBox, uSize, uSway, uTw, uStreak, uPx, uMax; uniform vec3 uVel, uCam; varying float vA; varying vec3 vDir;
        void main(){
          vec3 p = position * uBox + uVel * uTime * (0.6 + seed * 0.8);
          p.x += sin(uTime * (0.5 + seed) + seed * 50.0) * uSway; p.z += cos(uTime * (0.4 + seed * 0.7) + seed * 31.0) * uSway;
          p = mod(p - cameraPosition + uBox * 0.5, uBox) - uBox * 0.5;      // wrap around the camera
          float d = length(p);
          vA = smoothstep(uBox * 0.5, uBox * 0.32, d) * smoothstep(1.5, 6.0, d) * (1.0 - uTw + uTw * (0.5 + 0.5 * sin(uTime * (3.0 + seed * 9.0) + seed * 90.0)));
          vec4 mv = viewMatrix * vec4(p + cameraPosition, 1.0);
          float base = clamp(uSize * (0.6 + seed * 0.8) * 420.0 / -mv.z, 1.0, uMax) * uPx;
          // drawn as long as it travels across the screen in uStreak seconds: at speed, snow is lines coming at you, not dots
          vec3 rel = (viewMatrix * vec4(uVel - uCam, 0.0)).xyz; vec2 sv = (rel.xy * (-mv.z) + mv.xy * rel.z) / (mv.z * mv.z);
          float len = min(length(sv) * uStreak * (1.0 + length(uCam) / 55.0) * 420.0, 72.0) * uPx;      // and longer still the faster you go: speed has to show in it
          vDir = vec3(normalize(sv + vec2(1e-6, 0.0)) * vec2(1.0, -1.0), len / (base + len)); vA *= base / (base + len * 0.55);
          gl_PointSize = base + len;
          gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `precision highp float; uniform vec3 uCol; uniform float uAlpha; varying float vA; varying vec3 vDir;
        void main(){ vec2 p = gl_PointCoord - 0.5; float h = 0.5 * vDir.z, r0 = (0.5 - h) * (1.0 - 0.9 * vDir.z); float d = length(p - vDir.xy * clamp(dot(p, vDir.xy), -h, h)); float a = smoothstep(r0, r0 * 0.24, d) * vA * uAlpha; gl_FragColor = ${skyMask && additive ? 'vec4(uCol * a, a)' : 'vec4(uCol, a)'}; }`,
    });
    const pts = new Points(g, mat);
    pts.frustumCulled = false;
    pts.renderOrder = 6;
    pts.userData.total = count;
    this.group.add(pts);
    (this.weather = this.weather || []).push(pts);
    return pts;
  }

  /**
   * Cloth needs air around it. For every prop a world lists in `this.cloth` ({ prop: [x0, x1, y0, y1] }, the box its cloth
   * sweeps in the prop's own space), take away any instance whose cloth would be inside another prop or inside the road.
   * Returns how many were removed. Runs once, before the scatter is baked.
   */
  *_settleCloth() {
    if (spent()) yield;

    const spec = this.cloth;
    if (!spec) return 0;
    if (spent()) yield;
    const S = this.sc,
      m = new Matrix4(),
      inv = new Matrix4(),
      v = new Vector3(),
      CELL = 48;
    if (spent()) yield;
    const flags = [...S.batches.values()].filter((b) => spec[b.prop] && b.mats.length);
    if (spent()) yield;
    if (!flags.length) return 0;
    // everything solid and of ordinary size, and the road, bucketed on a coarse grid so each flag only looks at its neighbours
    if (spent()) yield;

    if (spent()) yield;
    const grid = new Map(),
      key = (x, z) => Math.floor(x / CELL) + ':' + Math.floor(z / CELL);
    if (spent()) yield;
    const put = (x, z, item) => {
      const k = key(x, z);
      let a = grid.get(k);
      if (!a) grid.set(k, (a = []));
      a.push(item);
    };
    if (spent()) yield;
    for (const b of S.batches.values()) {
      if (spent(SL[8])) yield;
      if (/bunting|garland/.test(b.prop)) continue; // strings share the air with flags happily
      const g = this.props[b.prop].solid;
      if (!g.boundingBox) g.computeBoundingBox();
      if (!g.boundingSphere) g.computeBoundingSphere();
      if (g.boundingSphere.radius > 20) continue; // the very big things are mostly hollow: their box says nothing
      for (let j = b.mats.length / 16 - 1; j >= 0; j--) {
        if (spent(SL[9])) yield;
        put(b.mats[j * 16 + 12], b.mats[j * 16 + 14], { b, j, box: g.boundingBox });
      }
      yield;
    }
    if (spent()) yield;
    for (let u = 0; u < this.track.count; u += 2) {
      if (spent(SL[10])) yield;
      const f = this.frame(u);
      put(f.p.x, f.p.z, { f });
    }
    if (spent()) yield;
    let removed = 0;
    for (const b of flags) {
      if (spent(SL[11])) yield;
      const c = spec[b.prop],
        gone = [];
      for (let i = b.mats.length / 16 - 1; i >= 0; i--) {
        if (spent(SL[12])) yield;
        if (i % 24 === 23) yield;
        m.fromArray(b.mats, i * 16);
        const pts = [];
        for (const kx of [0.25, 0.6, 1.02])
          for (const ky of [0.15, 0.85]) pts.push(new Vector3(c[0] + (c[1] - c[0]) * kx, c[2] + (c[3] - c[2]) * ky, 0).applyMatrix4(m));
        const gx = Math.floor(pts[2].x / CELL),
          gz = Math.floor(pts[2].z / CELL);
        let hit = false;
        for (let dz = -1; dz <= 1 && !hit; dz++)
          for (let dx = -1; dx <= 1 && !hit; dx++) {
            const cell = grid.get(gx + dx + ':' + (gz + dz));
            if (!cell) continue;
            for (const o of cell) {
              if (o.f) {
                const f = o.f;
                for (const p of pts) {
                  v.subVectors(p, f.p);
                  if (Math.abs(v.dot(f.t)) < 1.6 && Math.abs(v.dot(f.r)) < f.hw + 1.2 && v.dot(f.n) > -2.5 && v.dot(f.n) < 6) {
                    hit = true;
                    break;
                  }
                }
              } else if (!(o.b === b && o.j === i) && !o.gone) {
                const om = o.b.mats,
                  e = o.j * 16,
                  sc = Math.hypot(om[e], om[e + 1], om[e + 2]),
                  pad = 0.5 / Math.max(0.2, sc);
                inv.fromArray(om, e).invert();
                for (const p of pts) {
                  v.copy(p).applyMatrix4(inv);
                  if (
                    v.x > o.box.min.x - pad &&
                    v.x < o.box.max.x + pad &&
                    v.y > o.box.min.y - pad &&
                    v.y < o.box.max.y + pad &&
                    v.z > o.box.min.z - pad &&
                    v.z < o.box.max.z + pad
                  ) {
                    hit = true;
                    break;
                  }
                }
              }
              if (hit) break;
            }
          }
        if (hit) gone.push(i);
      }
      // take them out afterwards, so the indices the grid holds stay true while we are still looking
      for (const i of gone) {
        if (spent(SL[13])) yield;
        b.mats.splice(i * 16, 16);
        b.cols.splice(i * 3, 3);
        S.count--;
        removed++;
      }
      yield;
    }
    if (spent()) yield;
    return removed;
  }

  /**
   * A copy of the prop material (lit) or glow material (unlit) whose shader moves the mesh: trees
   * sway, cloth flutters, heads turn, penguins waddle, rocks tumble, lava runs. Each instance gets
   * its own phase from where it stands, so no two move together. One extra material per motion.
   */
  _lifeMat(kind, glow) {
    const key = kind + (glow ? ':g' : '');
    this._life = this._life || new Map();
    if (this._life.has(key)) return this._life.get(key);
    const mat = glow ? this.glowMat.clone() : this.propMat.clone();
    const uLife = this._lifeTime || (this._lifeTime = { value: 0 });
    if (!this.timeUniforms.includes(uLife)) this.timeUniforms.push(uLife);
    const [name, arg] = kind.split(':');
    let code = LIFE[name] || LIFE.sway;
    if (name === 'beast') this.beastGlow = BEAST_GLOW;
    if (typeof code === 'function') code = code(arg);
    const head = `uniform float uLife; varying float vLifeY; varying float vLifeP; varying float vLifeX; varying float vLifeS;`;
    const apply = (sh) => {
      if (glow) applyWindows(sh);
      else applySurface(sh); // (what it is made of, or which window it is: render/SurfaceTex.js)
      sh.uniforms.uLife = uLife;
      if (code.uniforms) Object.assign(sh.uniforms, code.uniforms());
      sh.vertexShader = sh.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          ${head}
          float lifePhase() {
            #ifdef USE_INSTANCING
              return instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.71 + instanceMatrix[3].y * 0.13;
            #else
              return 0.0;
            #endif
          }
          ${code.fn || ''}`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float lp = lifePhase(); vLifeP = lp; vLifeX = position.x; vLifeS = 0.0;
          #ifdef USE_INSTANCING
            vLifeY = (modelMatrix * instanceMatrix * vec4(position, 1.0)).y;
          #else
            vLifeY = position.y;
          #endif
          ${code.v || ''}`,
        );
      if (code.n && !glow) sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + code.n); // so the light catches the folds
      if (code.f)
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\n' + head + (code.fh || ''))
          .replace('#include <color_fragment>', '#include <color_fragment>\n' + code.f);
    };
    // The shadow system installs its own hook on lit materials, and deletes and re-installs it on every quality
    // change. So ours is an accessor that runs theirs first, and it is put back whenever it has been replaced.
    const install = () => {
      const d = Object.getOwnPropertyDescriptor(mat, 'onBeforeCompile');
      if (d && d.get) return;
      let inner = d ? d.value : null;
      Object.defineProperty(mat, 'onBeforeCompile', {
        configurable: true,
        get: () => (sh, r) => {
          if (inner) inner(sh, r);
          apply(sh);
        },
        set: (f) => {
          inner = f;
        },
      });
      mat.needsUpdate = true;
    };
    install();
    (this._lifeInstalls = this._lifeInstalls || []).push(install);
    mat.customProgramCacheKey = () => 'life:' + key + surfaceKey() + (mat.defines && mat.defines.USE_CSM ? ':csm' : '');
    if (!glow) this.gfx.register(mat);
    this._life.set(key, mat);
    return mat;
  }

  // ── water, lava and anything else that runs ───────────────────────────
  /**
   * The line a river takes along a stretch of the lap: one point every `step` samples, hung `drop` metres under the road. Stretches
   * the road spends in the air or upside down (`skip(frame, u)` true) are left out, so the water runs straight on beneath them.
   * @returns [{ p, r, fall }] — position, the direction across the stream, and how steeply it is falling (0 level, 1 sheer)
   */
  _riverPath(u0, u1, { step = 5, drop = 1.3, skip = null } = {}) {
    const t = this.track,
      out = [];
    for (let u = u0; u <= u1; u += step) {
      const f = this.frame(((u % t.count) + t.count) % t.count);
      if (!(f.flags & 1) || f.kc > 1e-3 || (skip && skip(f, u))) continue;
      out.push({ p: f.p.clone().addScaledVector(f.n, -drop), r: f.r.clone(), fall: Math.min(1, Math.abs(f.t.y) * 1.2), u });
    }
    return out;
  }
  /** How far a point is, in plan, from a line of points: returns (x, z) => { d, y, u } (one shared object) or null beyond `reach`. */
  _nearPath(path, reach = 140) {
    const grid = new Map(),
      out = { d: 0, y: 0, u: 0 };
    const put = (x, y, z, u) => {
      const k = Math.floor(x / reach) + ':' + Math.floor(z / reach);
      let a = grid.get(k);
      if (!a) grid.set(k, (a = []));
      a.push(x, y, z, u);
    };
    for (let i = 0; i < path.length; i++) {
      const a = path[i].p,
        b = (path[i + 1] || path[i]).p,
        n = Math.max(1, Math.ceil(a.distanceTo(b) / 8));
      for (let k = 0; k < n; k++) put(a.x + ((b.x - a.x) * k) / n, a.y + ((b.y - a.y) * k) / n, a.z + ((b.z - a.z) * k) / n, path[i].u || 0);
    }
    return (x, z) => {
      const gx = Math.floor(x / reach),
        gz = Math.floor(z / reach);
      let best = reach * reach,
        hit = false;
      for (let dz = -1; dz <= 1; dz++)
        for (let dx = -1; dx <= 1; dx++) {
          const a = grid.get(gx + dx + ':' + (gz + dz));
          if (!a) continue;
          for (let i = 0; i < a.length; i += 4) {
            const ex = a[i] - x,
              ez = a[i + 2] - z,
              d = ex * ex + ez * ez;
            if (d < best) {
              best = d;
              out.y = a[i + 1];
              out.u = a[i + 3];
              hit = true;
            }
          }
        }
      if (!hit) return null;
      out.d = Math.sqrt(best);
      return out;
    };
  }
  /**
   * WHERE ANYTHING STANDS IN WATER, THE WATER IS WHITE ROUND IT. Not a rule about boulders, or about shores: about everything.
   * A lily pad, a post under a house, the roots of a mangrove, the hull of a boat, a pier, a stake. So it is not done thing by
   * thing. When every prop has been placed and before any is drawn, each one that is at water (`waterNear`) is cut by the plane
   * of that water: every triangle of it that crosses the surface gives a line, the lines that join up are one outline (a house on
   * six posts has six), and round each outline goes a collar of the same surf the shores have, scaled to the size of what it is
   * round. Stalks too thin to have an outline (reeds) share one collar for the clump. A world says where its water is by having
   * `waterAt(x, z)` (the height of the surface, or null) and `waterNear(x, z, r)`; a world that does not is left alone.
   */
  /** The height of the water at a point, or null: from the still water this world lists (`liquids`). A world with a river says more (Rapids). */
  waterAt(x, z) {
    for (const L of this._wet || []) if (!L.where || L.where(x, z)) return L.level;
    return null;
  }
  waterNear(x, z, r) {
    return this.waterAt(x, z);
  }
  *_contactFoam() {
    if (spent()) yield;

    this._wet = this.liquids().filter((L) => L.kind === 'water' && L.contact !== false);
    if (spent()) yield;
    this._inWater = [];
    if (!this._wet.length && this.waterAt === SceneryBase.prototype.waterAt) return; // (a world with no water at all)
    if (spent()) yield;
    const SKIP =
        /line|bunting|garland|macaw|koi|fish|dragonfly|x_ahead|x_fork|x_gantry|x_hole|x_spout|x_hoop|x_coil|cliffvine|veilrock|fern|bloom|grass|kapok|karst|hover|lantern$/,
      CAP = 70000;
    const pos = [],
      uv = [],
      kk = [],
      idx = [];
    let quads = 0,
      work = 0;
    const ring = (cx, cz, yw, pts, r) => {
      // pts: [ax, az, bx, bz] segments of one outline round (cx, cz)
      const sc = Math.min(0.42, Math.max(0.14, 0.1 + 0.055 * r)),
        W = 8.5 * sc,
        IN = 0.18,
        kv = this.whiteWater && this.whiteWater(cx, cz) ? 2 : 1;
      if (kv === 1) this._inWater.push({ x: cx, z: cz, y: yw, r }); // (one entry per thing standing in the water; not under the falls, where nothing more could show)
      // THE STRIP GOES OUT SQUARE TO THE OUTLINE, the same width all the way round. (It was pushed out along the line from the
      // thing's middle through each point: along the side of a long hull, far from her middle, that line runs nearly along the
      // side, and the foam lay flat against her and thinned to a hair towards bow and stern. The owner, 13 December: "why do
      // you suppose the white edge where the boat meets the water becomes super thin in some spots?") Each segment's own
      // normal, turned away from the middle; where two segments share a point the strip goes out along the mean of theirs,
      // lengthened so that its width square to each of them is kept.
      const NP = new Map(),
        key = (x, z) => Math.round(x * 40) + ',' + Math.round(z * 40),
        segN = new Float32Array(pts.length / 2);
      for (let i = 0; i < pts.length; i += 4) {
        const ax = pts[i],
          az = pts[i + 1],
          bx = pts[i + 2],
          bz = pts[i + 3];
        let nx = bz - az,
          nz = ax - bx;
        const l = Math.hypot(nx, nz);
        if (l < 1e-6) continue;
        nx /= l;
        nz /= l;
        if (((ax + bx) / 2 - cx) * nx + ((az + bz) / 2 - cz) * nz < 0) {
          nx = -nx;
          nz = -nz;
        }
        segN[i / 2] = nx;
        segN[i / 2 + 1] = nz;
        for (const k of [key(ax, az), key(bx, bz)]) {
          const e = NP.get(k);
          if (e) {
            e[0] += nx;
            e[1] += nz;
          } else NP.set(k, [nx, nz]);
        }
      }
      for (let i = 0; i < pts.length; i += 4) {
        if (quads >= CAP) return;
        const sx = segN[i / 2],
          sz = segN[i / 2 + 1];
        if (!sx && !sz) continue;
        const base = pos.length / 3;
        let t0 = 0;
        for (let k = 0; k < 2; k++) {
          const px = pts[i + k * 2],
            pz = pts[i + k * 2 + 1];
          let rx = px - cx,
            rz = pz - cz;
          const rl = Math.hypot(rx, rz) || 1;
          rx /= rl;
          rz /= rl;
          let th = Math.atan2(rz, rx);
          if (k === 0) t0 = th;
          else if (th - t0 > Math.PI) th -= 6.2832;
          else if (t0 - th > Math.PI) th += 6.2832;
          const e = NP.get(key(px, pz));
          let dx = e ? e[0] : sx,
            dz = e ? e[1] : sz;
          const l = Math.hypot(dx, dz);
          if (l < 0.2) {
            dx = sx;
            dz = sz;
          } else {
            dx /= l;
            dz /= l;
          }
          const m = 1 / Math.max(0.5, dx * sx + dz * sz); // (the mitre: no wider than twice at a sharp corner)
          pos.push(px - dx * IN * m, yw + 0.09, pz - dz * IN * m, px + dx * W * m, yw + 0.09, pz + dz * W * m);
          uv.push((th * r) / sc, IN / sc, (th * r) / sc, -W / sc);
          kk.push(kv, kv);
        }
        idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
        quads++;
      }
    };
    // 1. which copies of which props are at water at all (cheap, here), 2. each of those cut by the water's surface (the heavy part:
    // on a worker thread, world/ContactCut.js), 3. what to make of each outline (here: it needs to ask the world about the place)
    if (spent()) yield;
    const geos = [],
      items = [],
      meta = [];

    if (spent()) yield;
    for (const b of this.sc.batches.values()) {
      if (spent(SL[14])) yield;
      if (SKIP.test(b.prop)) continue;
      const g = this.sc.props[b.prop].solid,
        P = g && g.attributes.position;
      if (!P || !P.count) continue;
      if (!g.boundingBox) g.computeBoundingBox();
      if (!g.boundingSphere) g.computeBoundingSphere();
      const bs = g.boundingSphere,
        R0 = bs.radius + bs.center.length(),
        bb = g.boundingBox,
        RH = Math.max(-bb.min.x, bb.max.x, -bb.min.z, bb.max.z),
        E = b.mats;
      let gi = -1;
      for (let o = 0; o < E.length; o += 16) {
        if (spent(SL[15])) yield;
        const x = E[o + 12],
          y = E[o + 13],
          z = E[o + 14],
          sm = Math.max(Math.hypot(E[o], E[o + 1], E[o + 2]), Math.hypot(E[o + 4], E[o + 5], E[o + 6]), Math.hypot(E[o + 8], E[o + 9], E[o + 10])),
          R = R0 * sm;
        const yw = this.waterNear(x, z, R);
        if (yw === null || yw < y - R || yw > y + R) continue;
        if (gi < 0) {
          gi = geos.length;
          geos.push({ A: P.array, I: g.index ? g.index.array : null });
        }
        items.push(gi, yw);
        for (let e = 0; e < 16; e++) items.push(E[o + e]);
        meta.push(yw, RH * sm);
      }
      if (spent()) yield;
    }
    if (spent()) yield;
    const cut = items.length ? yield* awaitJob('contactCut', { geos, items: new Float64Array(items) }) : new Float64Array(0);
    if (spent()) yield;
    let at = 0;
    for (let m = 0; m < meta.length; m += 2) {
      if (spent(SL[16])) yield;
      const yw = meta[m],
        RHs = meta[m + 1],
        nc = cut[at++];
      let thin = 0,
        tx = 0,
        tz = 0,
        made = 0;
      const thinAt = [];
      for (let ci = 0; ci < nc; ci++) {
        if (spent(SL[17])) yield;
        const sx = cut[at],
          sz = cut[at + 1],
          n = cut[at + 2],
          np = cut[at + 3],
          pts = cut.subarray(at + 4, at + 4 + np);
        at += 4 + np;
        const cx = sx / n,
          cz = sz / n;
        let r = 0;
        for (let i = 0; i < np; i += 2) r = Math.max(r, Math.hypot(pts[i] - cx, pts[i + 1] - cz));
        const wy = this.waterAt(cx, cz);
        if (wy === null || Math.abs(wy - yw) > 0.7) continue;
        if (spent()) yield; // (the ground's height is dear, and most turns of this loop never ask for it: its own count would not see these coming)
        if (this.meshGround(cx, cz, -1e9) > yw - 0.04) continue; // (in water, and not in water that is under the land)
        if (r < 0.13 || np < 12) {
          thin++;
          tx += cx;
          tz += cz;
          thinAt.push(cx, cz);
          continue;
        }
        ring(cx, cz, yw, pts, r);
        made++;
      }
      if (thin > 2 && !made) {
        const cx = tx / thin,
          cz = tz / thin;
        let r = 0.3;
        for (let i = 0; i < thinAt.length; i += 2) {
          if (spent(SL[39])) yield;
          r = Math.max(r, Math.hypot(thinAt[i] - cx, thinAt[i + 1] - cz));
        }
        r = Math.min(r + 0.15, RHs);
        const pts = [];
        for (let i = 0; i < 12; i++) {
          if (spent(SL[18])) yield;
          const a0 = (i / 12) * 6.2832,
            a1 = ((i + 1) / 12) * 6.2832;
          pts.push(cx + Math.cos(a0) * r, cz + Math.sin(a0) * r, cx + Math.cos(a1) * r, cz + Math.sin(a1) * r);
        }
        ring(cx, cz, yw, pts, r);
      }
      if (spent()) yield;
    }
    if (spent()) yield;
    this.stats.contact = quads;
    if (!quads) return;
    if (spent()) yield;
    const g = new BufferGeometry();
    if (spent()) yield;
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    if (spent()) yield;
    g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
    if (spent()) yield;
    g.setAttribute('k', new BufferAttribute(new Float32Array(kk), 1));
    if (spent()) yield;
    g.setIndex(idx);
    if (spent()) yield;
    g.computeBoundingSphere();
    if (spent()) yield;
    g.computeBoundingBox();
    if (spent()) yield;
    const uTime = this._flowTime || (this._flowTime = { value: 0 });
    if (spent()) yield;
    if (!this.timeUniforms.includes(uTime)) this.timeUniforms.push(uTime);
    if (spent()) yield;
    const mat = shoreMaterial({ tint: this._tint ? this._tint() : [1, 1, 1], shallows: 0.2, ring: true }, uTime);
    if (spent()) yield;
    (this._waters || (this._waters = [])).push(mat);
    if (spent()) yield;
    const m = new Mesh(g, mat);
    if (spent()) yield;
    m.matrixAutoUpdate = false;
    m.renderOrder = 4;
    m.name = 'contactfoam';
    this.group.add(m);
  }
  /**
   * Height of the land AS IT IS DRAWN at (x, z), from the islands that can say (Terrain.js `drawnAt`: the grid's triangles, and
   * the smaller ones where a cell is cut in four). `groundAt` is the land's own height, which the corners were taken from:
   * between them the two differ. Anything that has to lie ON the land over a distance (water running down a hillside) wants this one.
   */
  meshGround(x, z, floor = 0) {
    let h = floor;
    for (const i of this.islands) {
      if (!i.N || !i.drawnAt || Math.abs(x - i.cx) > i.rx * 1.12 || Math.abs(z - i.cz) > i.rz * 1.12) continue;
      const y = i.drawnAt(x, z); // (Terrain.js: the grid's triangles, and the smaller ones where a cell is cut in four)
      if (y > h) h = y;
    }
    return h;
  }
  // ── liquids: what this world has that is not ground, and what happens where it meets the ground ──────────────────────────
  /**
   * THE LIQUIDS OF THIS WORLD: [{ kind: 'water' | 'lava', level, where?(x, z) → is it here, surf?: false to leave its shores bare,
   * waves?: false for water no swell should cross (a fast river is simply not listed), small?: a pond or lake (short low waves), deep?, lit?: its colours,
   * thin?: its surface has a pattern of its own, which a wave must let show through }].
   * The base answer is the sea the world's theme names (`ground: 'ocean'` or `'lava'`: a plane at y = 0, everywhere). A world with
   * more (a crater lake, a tarn) adds to it. Everything that cares where a liquid is asks here, so a new world gets its shores
   * dressed (`_shores`) by saying what liquids it has and nothing else.
   */
  // (The open sea breaks white on every island: the line is the island meshes cut at sea level, so it is the coast as drawn.
  //  `#nosurf` in the address leaves it off, to compare.)
  liquids() {
    const g = this.ctx.theme && this.ctx.theme.ground;
    return g === 'lava'
      ? [{ kind: 'lava', level: 0 }]
      : g === 'ocean'
        ? [{ kind: 'water', level: 0, surf: !(typeof location !== 'undefined' && /nosurf/.test(location.hash)) }]
        : [];
  }
  /**
   * Every line along which the land AS DRAWN crosses a liquid's level: the island meshes are cut by the plane triangle by triangle,
   * so the line is exactly where rock and liquid are seen to meet, and the pieces are joined into runs.
   * Returns runs of { x, z, nx, nz (unit, pointing out over the liquid), len (metres along the run) }; `closed` on a run that comes back to its start.
   */
  *_shoreLines(L) {
    if (spent()) yield;

    const y0 = L.level,
      V = new Map(),
      segs = [],
      a = new Vector3(),
      b = new Vector3(),
      c = new Vector3(),
      key = (x, z) => Math.round(x * 20) + ':' + Math.round(z * 20);
    if (spent()) yield;
    const vert = (x, z) => {
      const k = key(x, z);
      let v = V.get(k);
      if (!v) V.set(k, (v = { x, z, nx: 0, nz: 0, s: [] }));
      return v;
    };
    if (spent()) yield;
    for (const isl of this.islands) {
      if (spent(SL[19])) yield;
      const m = isl.mesh,
        g = m.geometry,
        pos = g && g.attributes.position;
      if (!pos) continue;
      m.updateMatrixWorld(true);
      if (!g.boundingBox) g.computeBoundingBox();
      if (g.boundingBox.min.y > y0 + 1 || g.boundingBox.max.y < y0 - 1) continue;
      const ix = g.index,
        n = ix ? ix.count : pos.count;
      yield; // (an island at a time: none of this may hold a frame up)
      for (let i = 0; i < n; i += 3) {
        if (spent(SL[20])) yield;
        if (i % 6000 === 0 && i) yield;
        const ia = ix ? ix.getX(i) : i,
          ib = ix ? ix.getX(i + 1) : i + 1,
          ic = ix ? ix.getX(i + 2) : i + 2,
          ya = pos.getY(ia),
          yb = pos.getY(ib),
          yc = pos.getY(ic);
        const up = (ya > y0 ? 1 : 0) + (yb > y0 ? 1 : 0) + (yc > y0 ? 1 : 0);
        if (up === 0 || up === 3) continue;
        a.fromBufferAttribute(pos, ia).applyMatrix4(m.matrixWorld);
        b.fromBufferAttribute(pos, ib).applyMatrix4(m.matrixWorld);
        c.fromBufferAttribute(pos, ic).applyMatrix4(m.matrixWorld);
        const P = [a, b, c],
          cut = [],
          dry = [0, 0, 0],
          wet = [0, 0, 0];
        let nd = 0,
          nw = 0;
        for (let k = 0; k < 3; k++) {
          const p = P[k],
            q = P[(k + 1) % 3];
          if (p.y > y0 !== q.y > y0) {
            const t = (y0 - p.y) / (q.y - p.y);
            cut.push([p.x + (q.x - p.x) * t, p.z + (q.z - p.z) * t]);
          }
          if (p.y > y0) {
            dry[0] += p.x;
            dry[2] += p.z;
            nd++;
          } else {
            wet[0] += p.x;
            wet[2] += p.z;
            nw++;
          }
        }
        if (cut.length !== 2) continue;
        const mx = (cut[0][0] + cut[1][0]) / 2,
          mz = (cut[0][1] + cut[1][1]) / 2;
        if (L.where && !L.where(mx, mz)) continue;
        let nx = -(cut[1][1] - cut[0][1]),
          nz = cut[1][0] - cut[0][0];
        const nl = Math.hypot(nx, nz);
        if (nl < 0.02) continue;
        nx /= nl;
        nz /= nl;
        if (nx * (wet[0] / nw - dry[0] / nd) + nz * (wet[2] / nw - dry[2] / nd) < 0) {
          nx = -nx;
          nz = -nz;
        } // out over the liquid: away from the corners that are dry
        const p = vert(cut[0][0], cut[0][1]),
          q = vert(cut[1][0], cut[1][1]);
        if (p === q) continue;
        const si = segs.length;
        segs.push([p, q]);
        p.s.push(si);
        q.s.push(si);
        p.nx += nx;
        p.nz += nz;
        q.nx += nx;
        q.nz += nz;
      }
    }
    if (spent()) yield;
    for (const v of V.values()) {
      if (spent(SL[21])) yield;
      const l = Math.hypot(v.nx, v.nz) || 1;
      v.nx /= l;
      v.nz /= l;
    }
    // join the pieces end to end: from every loose end first, then whatever is left is a ring
    if (spent()) yield;
    const used = new Uint8Array(segs.length),
      runs = [];
    if (spent()) yield;
    const walk = (v0) => {
      const run = [v0];
      let v = v0;
      for (;;) {
        const si = v.s.find((k) => !used[k]);
        if (si === undefined) break;
        used[si] = 1;
        v = segs[si][0] === v ? segs[si][1] : segs[si][0];
        run.push(v);
        if (v === v0) break;
      }
      return run;
    };
    if (spent()) yield;
    yield;
    for (const v of V.values()) {
      if (spent(SL[40])) yield;
      if (v.s.length === 1 && !used[v.s[0]]) runs.push(walk(v));
    }
    if (spent()) yield;
    yield;
    for (const v of V.values()) {
      if (spent(SL[41])) yield;
      if (v.s.some((k) => !used[k])) runs.push(walk(v));
    }
    if (spent()) yield;
    yield;
    return runs
      .filter((r) => r.length >= 4)
      .map((r) => {
        let len = 0;
        const out = r.map((v, i) => {
          if (i) len += Math.hypot(v.x - r[i - 1].x, v.z - r[i - 1].z);
          return { x: v.x, z: v.z, nx: v.nx, nz: v.nz, len };
        });
        out.closed = r[0] === r[r.length - 1];
        out.length2 = len;
        return out;
      });
  }
  /** Lay a band along shore runs: `rows` is a list of (run point) → [x, y, z, across, height] across the band; uv = (metres along, across), aH = height. One mesh. */
  *_shoreBand(runs, rows, mat, name, order = 4) {
    if (spent()) yield;
    const pos = new Floats(),
      uv = new Floats(),
      hh = new Floats(),
      idx = new Corners(),
      R = rows.length;

    if (spent()) yield;
    for (const run of runs) {
      if (spent(SL[22])) yield;
      const base = pos.length / 3;
      for (let i = 0; i < run.length; i++) {
        if (spent(SL[23])) yield;
        const q = run[i];
        for (const row of rows) {
          const v = row(q);
          pos.push(v[0], v[1], v[2]);
          uv.push2(q.len, v[3]);
          hh.push1(v[4] || 0);
        }
        if (i)
          for (let r = 0; r < R - 1; r++) {
            const A = base + (i - 1) * R + r,
              B = A + R;
            idx.push(A, B, A + 1, A + 1, B, B + 1);
          }
      }
    }
    if (spent()) yield;
    if (!idx.length) return null;
    if (spent()) yield;
    const g = new BufferGeometry();
    if (spent()) yield;
    g.setAttribute('position', new BufferAttribute(pos.done(), 3));
    if (spent()) yield;
    g.setAttribute('uv', new BufferAttribute(uv.done(), 2));
    if (spent()) yield;
    g.setAttribute('aH', new BufferAttribute(hh.done(), 1));
    if (spent()) yield;
    g.setAttribute('k', new BufferAttribute(new Float32Array(hh.length).fill(1), 1));
    if (spent()) yield;
    g.setIndex(idx.index());
    if (spent()) yield;
    g.computeBoundingSphere();
    if (spent()) yield;
    g.computeBoundingBox();
    if (spent()) yield;
    const m = new Mesh(g, mat);
    if (spent()) yield;
    m.matrixAutoUpdate = false;
    m.renderOrder = order;
    m.name = name;
    this.group.add(m);
    if (spent()) yield;
    return m;
  }
  /**
   * WHERE A LIQUID MEETS THE LAND, SOMETHING HAPPENS. Water breaks white (the same surf the lakes have); lava chills into a shelf
   * of crust with the melt glowing in the crack, lights the rock beside it, and smokes and spits embers. Done for every liquid the
   * world says it has (`liquids`), along every line where the land as drawn crosses it (`_shoreLines`): nothing is placed by hand.
   */
  *_shores() {
    if (spent()) yield;
    const uTime = this._flowTime || (this._flowTime = { value: 0 });
    if (spent()) yield;
    if (!this.timeUniforms.includes(uTime)) this.timeUniforms.push(uTime);
    if (spent()) yield;
    let k = 0;
    for (const L of this.liquids()) {
      if (spent(SL[24])) yield;
      if (L.surf === false) continue;
      const runs = yield* this._shoreLines(L);
      if (!runs.length) continue;
      if (globalThis.__shoreRuns) globalThis.__shoreRuns.push({ kind: L.kind, level: L.level, runs }); // (for tools/shore-shot.mjs)
      yield;
      const y = L.level,
        tag = k++ ? String(k) : '';
      if (L.kind === 'lava') {
        const sky = this.ctx.sky.cubeRT.texture,
          W = 7.5;
        yield* this._shoreBand(
          runs,
          [
            (q) => [q.x - q.nx * 0.9, y + 0.07, q.z - q.nz * 0.9, -0.9],
            (q) => [q.x + q.nx * 2.5, y + 0.07, q.z + q.nz * 2.5, 2.5],
            (q) => [q.x + q.nx * W, y + 0.07, q.z + q.nz * W, W],
          ],
          lavaShoreMaterial('crust', sky, uTime),
          'lavashore' + tag,
          3,
        );
        // the rock is lit from below: a band laid ON the land, following it up from the line
        const land = (d) => (q) => {
          const x = q.x - q.nx * d,
            z = q.z - q.nz * d,
            gy = Math.max(y, this.meshGround(x, z, -1e9));
          return [x, gy + 0.16, z, d, gy - y];
        };
        yield* this._shoreBand(
          runs,
          [(q) => [q.x + q.nx * 0.5, y + 0.12, q.z + q.nz * 0.5, 0, 0], land(1.2), land(3), land(6)],
          lavaShoreMaterial('glow', sky, uTime),
          'lavaglow' + tag,
          5,
        );
        yield;
        // smoke off the shelf and embers out of the crack: every few metres along the line, wherever the road comes near enough to see them
        const rng = makeRng(91 + k),
          smoke = [],
          ember = [];

        for (const run of runs) {
          if (spent(SL[25])) yield;
          let next = rng.range(2, 14);
          for (const q of run) {
            if (q.len < next) continue;
            next = q.len + rng.range(9, 20);
            if (smoke.length > 520 || !this.roadNear(q.x, -1e9, 1e9, q.z, 420)) continue;
            smoke.push(new Vector3(q.x + q.nx * rng.range(0.5, 3), y + 0.3, q.z + q.nz * rng.range(0.5, 3)));
            if (rng() < 0.75) ember.push(new Vector3(q.x + q.nx * rng.range(0, 0.8), y + 0.2, q.z + q.nz * rng.range(0, 0.8)));
          }
        }
        this._smoke(smoke, {
          per: 3,
          color: [0.2, 0.15, 0.14],
          rise: 13,
          spread: 2.6,
          size: 7,
          life: 6.5,
          wind: [1.4, 0.7],
          alpha: 0.2,
          grow: 2.4,
          range: 700,
          seed: 71 + k,
        });
        this._smoke(ember, {
          per: 6,
          color: [3.8, 1.35, 0.22],
          rise: 8,
          spread: 2.2,
          size: 0.42,
          life: 2.4,
          wind: [1.1, 0.9],
          additive: true,
          alpha: 0.95,
          grow: 0.15,
          range: 460,
          seed: 72 + k,
        });
      } else {
        const W = L.wide || 9,
          mat = shoreMaterial({ tint: this._tint ? this._tint() : [1, 1, 1], shallows: L.shallows === undefined ? 0.35 : L.shallows }, uTime);
        (this._waters || (this._waters = [])).push(mat);
        yield* this._shoreBand(
          runs,
          [(q) => [q.x + q.nx * W, y + 0.1, q.z + q.nz * W, -W], (q) => [q.x - q.nx * 1.4, y + 0.1, q.z - q.nz * 1.4, 1.4]],
          mat,
          'shore' + tag,
          4,
        );
      }
      yield;
    }
    // and across still water, now and then, a wave (render/Swell.js): wherever a listed body of water is deep enough and no road is in the way
    if (spent()) yield;
    const still = this.liquids().filter((L) => L.kind === 'water' && L.waves !== false);
    if (spent()) yield;
    if (still.length) {
      const bodies = still.map((L) => ({
        level: L.level,
        small: !!L.small,
        thin: !!L.thin,
        deep: L.deep,
        lit: L.lit,
        clear: (x, z) =>
          (!L.where || L.where(x, z)) &&
          this.meshGround(x, z, -1e9) < L.level - (L.small ? 0.25 : 0.7) &&
          !this.roadNear(x, L.level - 3, L.level + 5, z, L.small ? 12 : 16),
      }));
      const w = this.wind || 0;
      this._swell = new Swell(
        {
          bodies,
          wind: [Math.cos(w), -Math.sin(w)],
          sky: this.ctx.sky.cubeRT.texture,
          sun: this.sunDir,
          day: this.ctx.preset && this.ctx.preset.seaLight,
          uTime,
          sea: this.ctx.ground && this.ctx.ground.sea, // (on an open sea the wave rides the sea's own heave: render/Ocean.js)
        },
        this.group,
      );
    }
  }
  /**
   * THE CHART OF THE OPEN SEA (render/Ocean.js `setCalm`). The sea heaves, and everything that meets it was made to meet it at
   * its level: the surf on every shore, the collar of foam round every hull and post, the boats themselves. So the sea is told
   * where it is open: for each ten metres or so of the world, how far to the nearest land or the nearest thing standing in the
   * water. Against them it lies flat, a hundred metres clear of them it runs at its full height. And how shallow: the water
   * is paler over a shelving shore. Land is where the drawn ground is at the water's level; a thing is any prop whose shape
   * crosses that level; a world adds what is neither (`seaCalm`: [[x, z, radius], …], a whirlpool).
   */
  *_seaChart() {
    const sea = this.ctx.ground;
    if (!sea || !sea.setCalm) return;
    if (spent()) yield;
    sea.setWind(this.wind || 0);
    const LV = 0,
      things = [];
    let x0 = 1e9,
      x1 = -1e9,
      z0 = 1e9,
      z1 = -1e9;
    const grow = (x, z, r) => {
      x0 = Math.min(x0, x - r);
      x1 = Math.max(x1, x + r);
      z0 = Math.min(z0, z - r);
      z1 = Math.max(z1, z + r);
    };
    for (const i of this.islands) grow(i.cx, i.cz, Math.max(i.rx, i.rz) * 1.12);
    for (const b of this.sc.batches.values()) {
      if (spent(SL[44])) yield;
      const g = this.sc.props[b.prop].solid;
      if (!g || !g.attributes.position || !g.attributes.position.count) continue;
      if (!g.boundingBox) g.computeBoundingBox();
      const bb = g.boundingBox,
        RH = Math.max(-bb.min.x, bb.max.x, -bb.min.z, bb.max.z),
        E = b.mats;
      for (let o = 0; o < E.length; o += 16) {
        const y = E[o + 13],
          sy = Math.hypot(E[o + 4], E[o + 5], E[o + 6]),
          sm = Math.max(Math.hypot(E[o], E[o + 1], E[o + 2]), Math.hypot(E[o + 8], E[o + 9], E[o + 10]));
        if (y + bb.min.y * sy > LV + 1.6 || y + bb.max.y * sy < LV - 1.6) continue;
        things.push(E[o + 12], E[o + 14], Math.min(RH * sm, 160));
        grow(E[o + 12], E[o + 14], RH * sm);
      }
    }
    for (const [x, z, r] of this.seaCalm || []) {
      things.push(x, z, r);
      grow(x, z, r);
    }
    if (x1 < x0) return;
    const size = Math.max(x1 - x0, z1 - z0) + 320,
      N = size > 6500 ? 1024 : 512,
      T0 = performance.now(),
      bx = (x0 + x1) / 2 - size / 2,
      bz = (z0 + z1) / 2 - size / 2,
      cell = size / N,
      D = new Float32Array(N * N).fill(1e9),
      deep = new Float32Array(N * N).fill(99);
    // land: wherever the ground as it is drawn comes up to the water
    for (const i of this.islands) {
      const wx = i.rx * 1.12,
        wz = i.rz * 1.12,
        a0 = Math.max(0, Math.floor((i.cx - wx - bx) / cell)),
        a1 = Math.min(N - 1, Math.ceil((i.cx + wx - bx) / cell)),
        b0 = Math.max(0, Math.floor((i.cz - wz - bz) / cell)),
        b1 = Math.min(N - 1, Math.ceil((i.cz + wz - bz) / cell));
      for (let b = b0; b <= b1; b++) {
        if (spent(SL[45])) yield;
        for (let a = a0; a <= a1; a++) {
          const k = b * N + a,
            h = i.heightAt(bx + (a + 0.5) * cell, bz + (b + 0.5) * cell);
          if (!(h > -1e8)) continue;
          deep[k] = Math.min(deep[k], LV - h);
          if (h > LV - 0.35) D[k] = 0;
        }
      }
    }
    // things: every cell a thing's round covers, or the one it stands in
    for (let t = 0; t < things.length; t += 3) {
      const cx = (things[t] - bx) / cell,
        cz = (things[t + 1] - bz) / cell,
        r = things[t + 2] / cell;
      const a0 = Math.max(0, Math.floor(cx - r)),
        a1 = Math.min(N - 1, Math.ceil(cx + r)),
        b0 = Math.max(0, Math.floor(cz - r)),
        b1 = Math.min(N - 1, Math.ceil(cz + r));
      for (let b = b0; b <= b1; b++)
        for (let a = a0; a <= a1; a++) {
          const d = Math.hypot(a + 0.5 - cx, b + 0.5 - cz) - r;
          if (d < 0.75) D[b * N + a] = 0;
        }
    }
    if (spent()) yield;
    // how far from any of them: two sweeps, there and back
    const S2 = Math.SQRT2;
    for (let b = 0; b < N; b++) {
      if (spent(SL[46])) yield;
      for (let a = 0; a < N; a++) {
        const k = b * N + a;
        let d = D[k];
        if (a > 0) d = Math.min(d, D[k - 1] + 1);
        if (b > 0) {
          d = Math.min(d, D[k - N] + 1);
          if (a > 0) d = Math.min(d, D[k - N - 1] + S2);
          if (a < N - 1) d = Math.min(d, D[k - N + 1] + S2);
        }
        D[k] = d;
      }
    }
    for (let b = N - 1; b >= 0; b--) {
      if (spent(SL[47])) yield;
      for (let a = N - 1; a >= 0; a--) {
        const k = b * N + a;
        let d = D[k];
        if (a < N - 1) d = Math.min(d, D[k + 1] + 1);
        if (b < N - 1) {
          d = Math.min(d, D[k + N] + 1);
          if (a < N - 1) d = Math.min(d, D[k + N + 1] + S2);
          if (a > 0) d = Math.min(d, D[k + N - 1] + S2);
        }
        D[k] = d;
      }
    }
    if (spent()) yield;
    const px = new Uint8Array(N * N * 4),
      near = Math.max(22, cell * 2.2),
      far = near + 85,
      ss = (e0, e1, v) => {
        const t = Math.max(0, Math.min(1, (v - e0) / (e1 - e0)));
        return t * t * (3 - 2 * t);
      };
    for (let k = 0; k < N * N; k++) {
      px[k * 4] = Math.round(255 * ss(near, far, D[k] * cell));
      px[k * 4 + 1] = Math.round(255 * (1 - ss(0.4, 9, deep[k])));
      px[k * 4 + 3] = 255;
    }
    // (its edge is open sea: beyond the chart the sea reads the edge)
    for (let a = 0; a < N; a++)
      for (const k of [a, (N - 1) * N + a, a * N, a * N + N - 1]) {
        px[k * 4] = 255;
        px[k * 4 + 1] = 0;
      }
    sea.setCalm(px, N, bx, bz, size);
    this.stats.seaChart = Math.round(cell * 10) / 10 + ' m, ' + Math.round(performance.now() - T0) + ' ms';
  }
  /**
   * A strip of something flowing (water, lava, light) laid along a path from _riverPath, or any [{ p, r, fall }]. It is one mesh
   * and one draw; the movement is a pattern sliding along it in the fragment shader, faster and whiter where it falls.
   * @param o { half, a, b, foam (colours), speed, scale:[across, along], streaks 0..1, alpha, glow (ignore the daylight), across (flow sideways: a curtain) }
   */
  _ribbon(path, o = {}) {
    if (path.length < 2) return null;
    const {
      half = 30,
      a = [0.05, 0.42, 0.4],
      b = [0.1, 0.62, 0.55],
      foam = [1, 1, 1],
      speed = 9,
      scale = [5, 0.05],
      streaks = 0.3,
      alpha = 1,
      glow = false,
      across = false,
      edge = 0.06,
    } = o;
    const n = path.length,
      pos = new Float32Array(n * 6),
      uv = new Float32Array(n * 4),
      fall = new Float32Array(n * 2),
      idx = [];
    let len = 0;
    for (let i = 0; i < n; i++) {
      const q = path[i],
        h = typeof half === 'function' ? half(q, i) : half;
      if (i) len += q.p.distanceTo(path[i - 1].p);
      for (let k = 0; k < 2; k++) {
        const s = k ? 1 : -1,
          j = i * 2 + k;
        pos[j * 3] = q.p.x + q.r.x * s * h;
        pos[j * 3 + 1] = q.p.y + q.r.y * s * h;
        pos[j * 3 + 2] = q.p.z + q.r.z * s * h;
        uv[j * 2] = s;
        uv[j * 2 + 1] = len;
        fall[j] = q.fall || 0;
      }
      if (i) {
        const A = (i - 1) * 2;
        idx.push(A, A + 1, A + 2, A + 1, A + 3, A + 2);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('uv', new BufferAttribute(uv, 2));
    g.setAttribute('fall', new BufferAttribute(fall, 1));
    g.setIndex(idx);
    g.computeBoundingSphere();
    g.computeBoundingBox();
    const m = new Mesh(g, this._flowMat({ a, b, foam, speed, scale, streaks, alpha, glow, across, edge }));
    m.matrixAutoUpdate = false;
    m.renderOrder = alpha < 1 ? 4 : 0;
    this.group.add(m);
    return m;
  }
  /**
   * A skin lofted along a line of stations: `profile(i)` gives the cross-section at station i as [[a, b, red, green, blue], …]
   * in that station's own axes ({ p, a, b } — a point and two directions). The same number of points at every station.
   * Returns a geometry with positions, colours and normals: a frozen wave, a ship's hull, the ice round a tunnel.
   */
  _loft(stations, profile, o) {
    const g = this._loftSteps(stations, profile, o);
    let r;
    while (!(r = g.next()).done);
    return r.value;
  }
  /** The same, a few milliseconds at a time (`const geo = yield* this._loftSteps(…)` in a build step): a long loft with a costly profile is tens of milliseconds. */
  *_loftSteps(stations, profile, { closed = false } = {}) {
    if (spent()) yield;

    const pos = [],
      col = [],
      idx = [];
    let K = 0;
    if (spent()) yield;
    for (let i = 0; i < stations.length; i++) {
      if (spent(SL[26])) yield;
      const s = stations[i],
        pr = profile(i, s);
      K = pr.length;
      for (const q of pr) {
        if (spent(SL[27])) yield;
        pos.push(s.p.x + s.a.x * q[0] + s.b.x * q[1], s.p.y + s.a.y * q[0] + s.b.y * q[1], s.p.z + s.a.z * q[0] + s.b.z * q[1]);
        col.push(q[2], q[3], q[4]);
      }
    }
    if (spent()) yield;
    const W = closed ? K : K - 1;
    for (let i = 1; i < stations.length; i++) {
      if (spent(SL[42])) yield;
      for (let k = 0; k < W; k++) {
        if (spent()) yield;
        const A = (i - 1) * K + k,
          B = (i - 1) * K + ((k + 1) % K),
          C = A + K,
          D = B + K;
        idx.push(A, B, C, B, D, C);
      }
    }
    if (spent()) yield;
    yield;
    const g = new BufferGeometry();
    if (spent()) yield;
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    if (spent()) yield;
    g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
    if (spent()) yield;
    g.setIndex(idx);
    if (spent()) yield;
    yield* normalsSteps(g);
    if (spent()) yield;
    g.computeBoundingSphere();
    if (spent()) yield;
    g.computeBoundingBox();
    if (spent()) yield;
    return g;
  }
  /** The material behind _ribbon; also usable on any mesh with a uv (x across −1..1, y metres along) — a lake is a disc of it. */
  _flowMat({ a, b, foam = [1, 1, 1], speed = 9, scale = [5, 0.05], streaks = 0.3, alpha = 1, glow = false, across = false, edge = 0.06 }) {
    const uTime = this._flowTime || (this._flowTime = { value: 0 });
    if (!this.timeUniforms.includes(uTime)) this.timeUniforms.push(uTime);
    const p = this.ctx.preset || {},
      L = p.light || [1, 1, 1],
      k = glow ? 1 : Math.max(0.12, (p.intensity === undefined ? 3.4 : p.intensity) / 3.4) * (p.night ? 0.6 : 1);
    const uniforms = UniformsUtils.merge([
      UniformsLib.fog,
      {
        uA: { value: new Vector3(...a) },
        uB: { value: new Vector3(...b) },
        uFoam: { value: new Vector3(...foam) },
        uTint: { value: glow ? new Vector3(1, 1, 1) : new Vector3(L[0] * k, L[1] * k, L[2] * k) },
        uP: { value: new Quaternion(speed, scale[0], scale[1], streaks) },
        uQ: { value: new Vector3(alpha, across ? 1 : 0, edge) },
      },
    ]);
    uniforms.uTime = uTime;
    const mat = new ShaderMaterial({
      uniforms,
      fog: true,
      transparent: alpha < 1,
      depthWrite: alpha >= 1,
      side: DoubleSide,
      vertexShader: `attribute float fall; varying vec2 vUv; varying float vFall;
        #include <common>
        #include <fog_pars_vertex>
        void main(){ vUv = uv; vFall = fall; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `precision highp float; varying vec2 vUv; varying float vFall; uniform float uTime; uniform vec3 uA, uB, uFoam, uTint, uQ; uniform vec4 uP;
        #include <common>
        #include <fog_pars_fragment>
        float fh(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
        float fn(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(fh(i), fh(i + vec2(1, 0)), f.x), mix(fh(i + vec2(0, 1)), fh(i + vec2(1, 1)), f.x), f.y); }
        void main(){
          vec2 q = uQ.y > 0.5 ? vec2(vUv.y * uP.z * 6.0, vUv.x * uP.y * 3.0) : vec2(vUv.x * uP.y, vUv.y * uP.z);
          float sp = uTime * uP.x * uP.z * (1.0 + vFall * 4.0);
          float n1 = fn(vec2(q.x, q.y * (1.0 - vFall * 0.6) + sp)), n2 = fn(vec2(q.x * 2.7 + 9.0, q.y * 2.3 + sp * 1.8)), n3 = fn(vec2(q.x * 7.0, q.y * 0.6 + sp * 0.7));
          float st = smoothstep(1.0 - uP.w - vFall * 0.2, 1.0, n1 * 0.5 + n2 * 0.5 + (n3 - 0.5) * 0.5 * vFall);
          float rim = smoothstep(0.86, 1.0, abs(vUv.x)) * (0.4 + 0.6 * n2) * (1.0 - uQ.y);
          vec3 col = mix(uA, uB, n1 * 0.7 + n2 * 0.3) * uTint + uFoam * uTint * max(st, rim);
          float al = uQ.x * (uQ.y > 0.5 ? 0.45 + 0.55 * max(st, n1 * 0.6) : 1.0) * (1.0 - smoothstep(1.0 - uQ.z, 1.0, abs(vUv.x)) * step(uQ.x, 0.999));
          gl_FragColor = vec4(col, al);
          #include <fog_fragment>
        }`,
    });
    return mat;
  }

  // ── small signs of life ───────────────────────────────────────────────
  /** World positions of a point given in a prop's own space, for every placed instance of that prop. */
  _emitters(prop, local) {
    const out = [],
      m = new Matrix4();
    for (const b of this.sc.batches.values()) {
      if (b.prop !== prop) continue;
      for (let i = 0; i < b.mats.length; i += 16) {
        m.fromArray(b.mats, i);
        out.push(new Vector3(local[0], local[1], local[2]).applyMatrix4(m));
      }
    }
    return out;
  }
  /**
   * Smoke, steam or sparks rising from a list of points, forever, all in one draw call:
   * each puff is a point sprite whose whole life is a function of time in the vertex shader.
   * @param o { per, color, rise, spread, size, life, wind:[x,z], additive, alpha, grow, range }
   */
  _smoke(points, o = {}) {
    if (!points.length) return null;
    const {
      per = 5,
      color = [0.8, 0.82, 0.88],
      rise = 14,
      spread = 2.4,
      size = 5,
      life = 6,
      wind = [2.5, 1],
      additive = false,
      alpha = 0.5,
      grow = 1.6,
      range = 1100,
    } = o;
    const n = points.length * per,
      pos = new Float32Array(n * 3),
      seed = new Float32Array(n * 2),
      rng = makeRng(o.seed || 23);
    for (let i = 0; i < n; i++) {
      const p = points[Math.floor(i / per)];
      pos[i * 3] = p.x;
      pos[i * 3 + 1] = p.y;
      pos[i * 3 + 2] = p.z;
      seed[i * 2] = ((i % per) + rng() * 0.6) / per;
      seed[i * 2 + 1] = rng();
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('seed', new BufferAttribute(seed, 2));
    g.computeBoundingSphere();
    g.boundingSphere.radius += rise * 2;
    const uTime = { value: 0 };
    this.timeUniforms.push(uTime);
    // SMOKE THAT HAS A BODY (a Cinder helper: "capped at 90 px and flat discs, so they wash out at noon"). Each puff is drawn
    // as a ball of vapour, not a disc: its edge is ragged (two lobes of its own round it, turned by its seed), its density falls
    // off softly to that edge, and it is LIT: the side toward the sun takes the sun's colour, the side away the colour of the
    // sky's air (the fog's), so at noon a column has a bright flank and a shaded one instead of a pale flat stain. (A glow,
    // `additive`, is light and is not lit.) Its size on the screen is what its size in the world is from there, worked out from
    // the camera and the picture's height (it was a fixed 520 px a metre, capped at 90 px: a puff 6 m across stopped growing
    // 35 m off), up to a sixth of the picture's height (past that a puff covers the screen with blended fragments: the cost).
    const lit = o.lit ?? (additive ? 0 : 1),
      U = {
        uTime,
        uCol: { value: new Vector3(...color) },
        uP: { value: new Vector3(rise, spread, size) },
        uQ: { value: new Vector3(life, grow, range) },
        uWind: { value: new Vector3(wind[0], 0, wind[1]) },
        uAlpha: { value: alpha },
        uPx: { value: new Vector3(520, 90, 0) }, // px a metre at 1 m, the largest a puff may be, (unused)
        uSunV: { value: new Vector3(0, 1, 0) },
        uSunC: { value: new Vector3(1, 1, 1) },
        uAmbC: { value: new Vector3(1, 1, 1) },
        uLit: { value: lit },
      };
    const mat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: additive ? AdditiveBlending : NormalBlending,
      uniforms: U,
      vertexShader: `attribute vec2 seed; uniform float uTime; uniform vec3 uP, uQ, uWind, uPx; varying float vA; varying vec4 vS; varying vec2 vT;
        void main(){
          float ph = fract(uTime / uQ.x * (0.75 + seed.y * 0.5) + seed.x);
          vec3 p = position + vec3(0.0, ph * uP.x, 0.0) + uWind * ph * ph * 3.0;
          p.x += sin(seed.y * 40.0 + ph * 5.0) * uP.y * ph; p.z += cos(seed.x * 31.0 + ph * 4.0) * uP.y * ph;
          vec4 mv = viewMatrix * vec4(p, 1.0);
          vA = smoothstep(0.0, 0.12, ph) * (1.0 - ph) * smoothstep(uQ.z, uQ.z * 0.6, -mv.z);
          float a1 = fract(seed.y * 7.31 + seed.x) * 6.283, a2 = (seed.y + ph * 0.35) * 6.283;
          vS = vec4(cos(a1), sin(a1), cos(a2), sin(a2)); vT = seed * 20.0;
          gl_PointSize = clamp(uP.z * (0.45 + ph * uQ.y) * uPx.x / max(-mv.z, 0.1), 0.0, uPx.y);
          gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `precision highp float; uniform vec3 uCol, uSunV, uSunC, uAmbC; uniform float uAlpha, uLit; varying float vA; varying vec4 vS; varying vec2 vT;
        void main(){
          vec2 q = (gl_PointCoord - 0.5) * vec2(2.0, -2.0);
          float r2 = dot(q, q);
          if (r2 >= 1.0) discard;
          // (the ragged edge: three lobes and two, each turned its own way; cos 3a and cos 2a from the direction itself, no angle)
          float r = sqrt(r2);
          vec2 u = q / max(r, 1e-4);
          float c3 = u.x * (4.0 * u.x * u.x - 3.0), s3 = u.y * (3.0 - 4.0 * u.y * u.y), c2 = u.x * u.x - u.y * u.y, s2 = 2.0 * u.x * u.y;
          float rr = r * (1.0 + 0.16 * (c3 * vS.x - s3 * vS.y) + 0.1 * (c2 * vS.z - s2 * vS.w));
          if (rr >= 1.0) discard;
          float k = 1.0 - rr * rr, d = k * sqrt(k) * (0.82 + 0.18 * sin(7.0 * q.x + vT.y) * sin(6.0 * q.y + vT.x));
          float a = d * vA * uAlpha;
          if (a < 0.004) discard;
          vec3 n = normalize(vec3(q, sqrt(max(0.0, 1.0 - r * r)) + 0.35));
          float l = dot(n, uSunV) * 0.5 + 0.5;
          vec3 shade = mix(uAmbC * 0.6, uSunC * 1.25, l * l * (3.0 - 2.0 * l));
          gl_FragColor = vec4(uCol * mix(vec3(1.0), shade, uLit), a); }`,
    });
    const pts = new Points(g, mat);
    pts.renderOrder = 5;
    pts.matrixAutoUpdate = false;
    const gfx = this.gfx,
      sun = this.sunDir;
    pts.onBeforeRender = (renderer, scene, camera) => {
      const rt = renderer.getRenderTarget(),
        H = rt ? rt.height : renderer.getDrawingBufferSize(_smokeV2).y,
        maxPt = _smokeMax || (_smokeMax = renderer.getContext().getParameter(renderer.getContext().ALIASED_POINT_SIZE_RANGE)[1] || 64);
      // (520 px a metre was right for a picture 1080 high through 74 degrees: the same at that size, true at any other)
      U.uPx.value.set(0.7257 * 0.5 * H * camera.projectionMatrix.elements[5], Math.min(maxPt, Math.max(96, H * 0.16)), 0);
      if (!lit) return;
      if (sun) U.uSunV.value.copy(sun).transformDirection(camera.matrixWorldInverse);
      const P = gfx && gfx.preset,
        f = scene.fog;
      if (P && P.light) {
        const m = Math.max(P.light[0], P.light[1], P.light[2], 1e-3);
        U.uSunC.value.set(P.light[0] / m, P.light[1] / m, P.light[2] / m);
      }
      if (f) {
        const m = Math.max(f.color.r, f.color.g, f.color.b, 1e-3);
        U.uAmbC.value.set(f.color.r / m, f.color.g / m, f.color.b / m);
      }
    };
    this.group.add(pts);
    return pts;
  }
  /** Lights that chase each other along a line of points (runway style). */
  _chasers(points, colors, { size = 2.4, speed = 7, gap = 0.5 } = {}) {
    if (!points.length) return null;
    const n = points.length,
      pos = new Float32Array(n * 3),
      col = new Float32Array(n * 3),
      ph = new Float32Array(n),
      c = new Color();
    for (let i = 0; i < n; i++) {
      pos[i * 3] = points[i].x;
      pos[i * 3 + 1] = points[i].y;
      pos[i * 3 + 2] = points[i].z;
      c.set(colors[i % colors.length]);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
      ph[i] = points[i].w !== undefined ? points[i].w : i;
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('color', new BufferAttribute(col, 3));
    g.setAttribute('phase', new BufferAttribute(ph, 1));
    const uTime = { value: 0 };
    this.timeUniforms.push(uTime);
    const mat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uPxK: PX, uTime, uS: { value: new Vector3(size, speed, gap) } },
      vertexShader: `attribute vec3 color; attribute float phase; uniform float uTime; uniform vec3 uS; varying vec3 vC;
        uniform float uPxK; void main(){ float k = pow(max(0.0, sin(phase * uS.z - uTime * uS.y)), 8.0);
          vec4 mv = viewMatrix * vec4(position, 1.0);
          vC = color * (0.25 + 4.0 * k) * smoothstep(1500.0, 700.0, -mv.z);
          gl_PointSize = (clamp(uS.x * (0.7 + k) * 420.0 / -mv.z, 1.0, 30.0)) * uPxK; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `precision highp float; varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(vC * a, a); }`,
    });
    const pts = new Points(g, mat);
    pts.frustumCulled = false;
    pts.renderOrder = 6;
    this.group.add(pts);
    return pts;
  }
  /** A creature with wings that beat: body prop + one wing prop (authored for the right side, hinged at its origin). */
  _flyer(body, wing, fn, { flap = 3, amp = 0.6, hinge = [1.5, 0.4, 0] } = {}) {
    const P = this.props,
      grp = new Group(),
      wings = [];
    const part = (prop, parent) => {
      if (P[prop].solid.attributes.position.count) parent.add(new Mesh(P[prop].solid, this.propMat));
      if (P[prop].glow) parent.add(new Mesh(P[prop].glow, this.glowMat));
    };
    part(body, grp);
    for (const k of [1, -1]) {
      const w = new Group();
      w.position.set(hinge[0] * k, hinge[1], hinge[2]);
      w.scale.x = k;
      part(wing, w);
      grp.add(w);
      wings.push(w);
    }
    const ph = this.movers.length * 1.7;
    this.group.add(grp);
    this.movers.push({
      grp,
      fn: (o, t) => {
        fn(o, t);
        const a = Math.sin(t * flap + ph) * amp;
        wings[0].rotation.z = a;
        wings[1].rotation.z = -a;
      },
    });
    return grp;
  }
  /**
   * Little figures gliding in figures-of-eight around fixed spots (skaters on a lake): every kind of the crowd, each in its own
   * skating pose (world/Crowd.js `skaters`), as many of each as it has seats in the stands. ONE draw on every card: an
   * instanced batch whose shape holds all nine figures, each copy folding the eight that are not its own to a point (as the
   * rivals' batches drop the other designs; a BatchedMesh is a draw a copy where there is no multi-draw, as on ANGLE's
   * Direct3D 11). Each copy is its own size for its kind; the motion lives in the vertex shader.
   */
  _gliders(points, colors, { radius = [6, 22], speed = 0.55 } = {}) {
    if (!points.length) return null;
    // (they were all one human, the owner: "who do I see no aliens skating?". Half as tall again as a spectator: they are seen
    //  from the road across a lake. The copy's matrix carries the figure's size; the path it glides on is divided by it, so
    //  a big one and a small one glide as far.)
    const kinds = skaters(),
      SC = 1.45;
    let nv = 0,
      ni = 0;
    for (const K of kinds) ((nv += K.geo.attributes.position.count), (ni += K.geo.index.count));
    const pos = new Float32Array(nv * 3),
      nor = new Float32Array(nv * 3),
      col = new Float32Array(nv * 3),
      surf = new Uint8Array(nv),
      fig = new Uint8Array(nv),
      idx = new Uint32Array(ni);
    let v0 = 0,
      i0 = 0;
    kinds.forEach((K, q) => {
      const g = K.geo,
        n = g.attributes.position.count,
        ix = g.index.array;
      g.scale(SC, SC, SC);
      pos.set(g.attributes.position.array, v0 * 3);
      nor.set(g.attributes.normal.array, v0 * 3);
      col.set(g.attributes.color.array, v0 * 3);
      surf.set(g.attributes.aSurf.array, v0);
      fig.fill(q, v0, v0 + n);
      for (let i = 0; i < ix.length; i++) idx[i0 + i] = ix[i] + v0;
      v0 += n;
      i0 += ix.length;
    });
    const figure = new BufferGeometry();
    figure.setAttribute('position', new BufferAttribute(pos, 3));
    figure.setAttribute('normal', new BufferAttribute(nor, 3));
    figure.setAttribute('color', new BufferAttribute(col, 3));
    figure.setAttribute('aSurf', new BufferAttribute(surf, 1));
    figure.setAttribute('aFig', new BufferAttribute(fig, 1));
    figure.setIndex(new BufferAttribute(nv > 65535 ? idx : new Uint16Array(idx), 1));
    const mat = new MeshBasicMaterial({ vertexColors: true }),
      uTime = { value: 0 };
    this.timeUniforms.push(uTime);
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uTime;
      sh.uniforms.uG = { value: new Vector3(radius[0], radius[1] - radius[0], speed) };
      sh.uniforms.uSun = { value: this.sunDir };
      sh.uniforms.uSkin = { value: new Vector3(...this.skin) };
      sh.vertexShader = sh.vertexShader
        .replace('#include <color_vertex>', FIG_COLOUR)
        .replace('#include <common>', '#include <common>\nuniform float uTime; uniform vec3 uG; attribute float aFig; attribute float iFig; ' + FIG_DECL)
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>' +
            FIG_WEAR +
            `
          if (abs(aFig - iFig) > 0.5) transformed = vec3(0.0, 0.7, 0.0);
          float gp = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.71;
          float ga = uTime * uG.z * (0.6 + fract(gp) * 0.8) + gp * 6.0;
          float gr = (uG.x + fract(gp * 3.7) * uG.y) / max(length(instanceMatrix[0].xyz), 0.1);
          vec2 gd = normalize(vec2(cos(ga), cos(2.0 * ga)) + 1e-4);
          transformed.xz = vec2(transformed.x * gd.y + transformed.z * gd.x, -transformed.x * gd.x + transformed.z * gd.y);
          transformed.x += sin(ga) * gr; transformed.z += sin(2.0 * ga) * gr * 0.5;
          transformed.x += -gd.y * transformed.y * cos(ga) * 0.18; transformed.z += gd.x * transformed.y * cos(ga) * 0.18;`,
        );
    };
    const im = new InstancedMesh(figure, mat, points.length),
      which = new Float32Array(points.length),
      M = new Matrix4(),
      c = new Color(),
      rng = makeRng(77),
      pick = () => {
        let r = rng();
        for (let q = 0; q < kinds.length; q++) if ((r -= kinds[q].share) < 0) return q;
        return 0;
      };
    points.forEach((p, i) => {
      const q = pick(),
        K = kinds[q],
        w = K.wide[0] + rng() * (K.wide[1] - K.wide[0]);
      which[i] = q;
      M.makeScale(w, K.tall[0] + rng() * (K.tall[1] - K.tall[0]), w).setPosition(p.x, p.y, p.z);
      im.setMatrixAt(i, M);
      im.setColorAt(i, c.set(rng.pick(colors)));
    });
    figure.setAttribute('iFig', new InstancedBufferAttribute(which, 1));
    im.frustumCulled = false;
    im.matrixAutoUpdate = false;
    im.name = 'skaters';
    this.group.add(im);
    return im;
  }

  update(dt, time, camera, focus) {
    if (camera && this.sc) this.sc.cull(camera.position);
    if (camera) this._crowdCull(camera);
    if (camera && this._swell) this._swell.tick(dt, camera.position);
    this.time = time;
    if (this.camVel && dt > 0) {
      const c = camera.position,
        l = this._camWas || (this._camWas = c.clone()),
        k = Math.min(1, dt * 8),
        vx = (c.x - l.x) / dt,
        vy = (c.y - l.y) / dt,
        vz = (c.z - l.z) / dt;
      if (vx * vx + vy * vy + vz * vz < 240 * 240) {
        this.camVel.x += (vx - this.camVel.x) * k;
        this.camVel.y += (vy - this.camVel.y) * k;
        this.camVel.z += (vz - this.camVel.z) * k;
      }
      l.copy(c);
    }
    if (this.weather && this.covered !== this._coveredWas) {
      this._coveredWas = this.covered;
      for (const w of this.weather) if (!w.userData.own) w.visible = !this.covered;
    } // no snow under the ice
    // (a creature whose flight was planned round a landmark this road does not have is put away, once, rather than failing every frame)
    for (let i = this.movers.length - 1; i >= 0; i--) {
      const m = this.movers[i];
      try {
        m.fn(m.grp, time);
      } catch (e) {
        if (!(this.skipped && this.skipped.length)) throw e;
        m.grp.visible = false;
        this.movers.splice(i, 1);
        console.warn('[scenery] a mover put away: ' + e.message);
      }
    }
    for (const u of this.timeUniforms) u.value = time;
    setDecalMsaa(this.gfx.post ? this.gfx.post.msaa : 0); // (decal edges: smoothed by the samples, or cut at a half)
    setDecalDepth(!!this.gfx.reversed); // (and how far a decal is pulled toward the eye: by the depth buffer's way round)
    if (this.crowdTime) this.crowdTime.value = time;
    this.tick(dt, time, camera, focus);
    if (this._show) showTick(this, dt, camera, focus);
    if (this._crabRig) crabsTick(this, dt, time, camera);
    if (this._beastRigs) creaturesTick(this, dt, time, camera);
    if (this._movInst && this._movInst.length) this._moverSync(); // (after everything has moved: see `_instanceMovers`)
  }

  /**
   * Debug: which placed props does the road pass through? For every instance, the track's
   * centre line is taken into the prop's own space and tested against its bounding box grown
   * by `margin` metres. Returns { prop: hits } — props built to be driven through will show up too.
   */
  /**
   * Where does the ground come up through the road? Checks every terrain vertex against the road nearest to it and
   * returns [{ u (metres round the lap), over (how far above the road surface), side (metres off the centre line) }],
   * worst first, one per 20 m of track. Empty means clean.
   */
  auditTerrain(lift = 0.15) {
    const t = this.track,
      CELL = 24,
      grid = new Map(),
      v = new Vector3(),
      w = new Vector3();
    const frames = [];
    for (let u = 0; u < t.count; u++) {
      const f = this.frame(u);
      frames.push(f);
      const k = Math.floor(f.p.x / CELL) + ':' + Math.floor(f.p.z / CELL);
      let a = grid.get(k);
      if (!a) grid.set(k, (a = []));
      a.push(f);
    }
    const worst = new Map();
    for (const isl of this.islands) {
      const m = isl.mesh;
      m.updateMatrixWorld(true);
      const pos = m.geometry.attributes.position;
      if (!pos) continue;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
        const gx = Math.floor(v.x / CELL),
          gz = Math.floor(v.z / CELL);
        for (let dz = -1; dz <= 1; dz++)
          for (let dx = -1; dx <= 1; dx++) {
            const cell = grid.get(gx + dx + ':' + (gz + dz));
            if (!cell) continue;
            for (const f of cell) {
              w.subVectors(v, f.p);
              const along = w.dot(f.t),
                side = w.dot(f.r),
                up = w.dot(f.n);
              if (Math.abs(along) > 1.1 || Math.abs(side) > f.hw + 0.6 || up < -1.2 + lift || up > 3) continue; // inside the slab, or standing on it
              const key = Math.round((f.u * t.ds) / 20),
                o = worst.get(key);
              if (!o || up > o.over) worst.set(key, { u: Math.round(f.u * t.ds), over: +up.toFixed(2), side: +side.toFixed(1), y: +v.y.toFixed(1) });
            }
          }
      }
    }
    return [...worst.values()].sort((a, b) => b.over - a.over);
  }

  audit(margin = 7) {
    const t = this.track,
      out = {},
      inv = new Matrix4(),
      m = new Matrix4(),
      v = new Vector3(),
      s = new Vector3();
    for (const b of this.sc.built) {
      const box = b.solid.geometry.boundingBox;
      for (let i = 0; i < b.n; i++) {
        b.solid.getMatrixAt(i, m);
        s.setFromMatrixScale(m);
        inv.copy(m).invert();
        const mx = margin / Math.abs(s.x),
          my = margin / Math.abs(s.y),
          mz = margin / Math.abs(s.z);
        for (let k = 0; k < t.count; k += 2) {
          v.set(t.pos[k * 3], t.pos[k * 3 + 1] + 1, t.pos[k * 3 + 2]).applyMatrix4(inv);
          if (v.x > box.min.x - mx && v.x < box.max.x + mx && v.y > box.min.y - my && v.y < box.max.y + my && v.z > box.min.z - mz && v.z < box.max.z + mz) {
            (out[b.prop] = out[b.prop] || []).push(Math.round(k * t.ds));
            break;
          }
        }
      }
    }
    return out;
  }

  /** Free everything: called when the game moves on to another world. */
  dispose() {
    for (const _ of this.disposeSteps()) void _;
  }
  *disposeSteps() {
    this.disposed = true; // (world/ShadowFar.js forgets it)
    if (spent()) yield;
    const mats = new Set([this.terrainMat, this.propMat, this.glowMat, this.beamMat]),
      geos = new Set();
    if (spent()) yield;
    this.group.traverse((o) => {
      if (o.geometry) geos.add(o.geometry);
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => mats.add(m));
      if (o.isInstancedMesh) o.dispose();
    });
    for (const [mm, L] of this._landMerged || []) {
      geos.add(mm.geometry); // (the land's tiles and its merged pieces: whichever is out of the scene now)
      for (const m of L) geos.add(m.geometry);
    }
    if (spent()) yield;
    for (const k in this.props) {
      if (spent(SL[28])) yield;
      const p = this.props[k];
      if (!p.made) continue;
      geos.add(p.solid);
      if (p.glow) geos.add(p.glow);
    }
    if (spent()) yield;
    let n = 0;
    for (const g of geos) {
      if (spent(SL[29])) yield;
      g.dispose();
      if (++n % 12 === 0) yield;
    }
    if (spent()) yield;
    for (const m of mats) {
      if (spent(SL[30])) yield;
      if (!m) continue;
      this.gfx.unregister(m);
      for (const key of ['map', 'emissiveMap', 'normalMap', 'roughnessMap']) {
        if (spent(SL[43])) yield;
        if (m[key] && m[key].dispose && !m[key].userData.keep) m[key].dispose();
      }
      m.dispose();
    }
    if (spent()) yield;
    this.movers.length = 0;
  }
}

const ROT = (a, p) => `{ float c = cos(${a}), s = sin(${a}); ${p} = vec2(${p}.x * c - ${p}.y * s, ${p}.x * s + ${p}.y * c); }`;
const _smokeV2 = new Vector2();
let _smokeMax = 0; // (the largest point the card will draw, asked once: `_smoke`)
/**
 * Vertex (v) and fragment (f) snippets for each kind of motion. `lp` is the instance's phase, `uLife` the time. (Exported so that a world can
 * add a motion that belongs to one of its own models: Leviathan.js adds `whale`, the whale's swim, made from that model's own table.)
 */
export const LIFE = {
  // rooted things lean with the wind, more the taller they are
  sway: {
    v: `float lh = max(position.y, 0.0); float lw = sin(uLife * 1.3 + lp) * 0.6 + sin(uLife * 2.9 + lp * 1.7) * 0.4; transformed.x += lw * lh * lh * 0.0032; transformed.z += lw * lh * lh * 0.0018;`,
  },
  // a flag on a pole (the pole is the line x = 0): waves run out along the cloth, bigger towards the fly, and the
  // wind comes and goes so it lifts and sags. The normal leans with each fold, which is what makes it read as cloth.
  flutter: {
    fn: `vec4 lifeCloth(vec3 p, float lp) {      // z offset, its slope along x, how far the fly lifts or droops, and how much the folds shorten it
      float lx = max(abs(p.x) - 0.15, 0.0);
      float a1 = uLife * 5.2 - lx * 1.9 + p.y * 0.6 + lp, a2 = uLife * 8.3 - lx * 3.4 + lp * 1.7;
      float g = 0.62 + 0.38 * sin(uLife * 0.8 + lp * 0.5);
      float w = sin(a1) * 0.62 + sin(a2) * 0.26, dw = -cos(a1) * 1.178 - cos(a2) * 0.884;
      return vec4(w * g * 0.2 * lx, g * 0.2 * (w + lx * dw) * sign(p.x) * step(0.01, lx), sin(a1 - 1.1) * 0.07 * lx * g - lx * lx * 0.02 * (1.0 - g), lx * (0.05 + 0.04 * cos(a1)) * g);
    }`,
    n: `{ vec4 lc = lifeCloth(position, lifePhase()); objectNormal = normalize(objectNormal - vec3(lc.y * 1.6 * objectNormal.z, 0.0, 0.0)); }`,
    v: `{ vec4 lc = lifeCloth(position, lp); transformed.z += lc.x; transformed.y += lc.z; transformed.x -= lc.w * sign(position.x); vLifeS = lc.y; }`,
    f: `diffuseColor.rgb *= clamp(1.0 + vLifeS * 0.8, 0.62, 1.22);`, // folds read as light and shade whatever the lighting is doing
  },
  // a banner hung from a crossbar at height `top`: it billows more the further down it hangs
  // (What stands within 0.45 m of the prop's middle (x = 0) is a pole and stays still; from there the cloth's share of the
  //  wind comes in smoothly over 15 cm, so nothing that crosses that line is torn: it was a step, and a rope or a sheet across
  //  x = 0.45 was pulled apart there. Cinder's banner hangs its cloth from x = 0.6 out, where the wind is whole.)
  hang: (top) => ({
    fn: `vec2 lifeHang(vec3 p, float lp) {
      float ld = max(${(+top).toFixed(2)} - p.y, 0.0) * smoothstep(0.45, 0.6, abs(p.x));
      float a1 = uLife * 2.3 - ld * 0.7 + lp, a2 = uLife * 3.9 - ld * 1.3 + p.x * 0.8 + lp * 1.7;
      float w = sin(a1) * 0.7 + sin(a2) * 0.3, dw = -cos(a1) * 0.49 - cos(a2) * 0.39;
      return vec2(w * 0.075 * ld, -0.075 * (w + ld * dw) * step(0.01, ld));
    }`,
    n: `{ vec2 lc = lifeHang(position, lifePhase()); objectNormal = normalize(objectNormal - vec3(0.0, lc.y * objectNormal.z, 0.0)); }`,
    v: `{ vec2 lc = lifeHang(position, lp); transformed.z += lc.x; vLifeS = lc.y; }`,
    f: `diffuseColor.rgb *= clamp(1.0 + vLifeS * 1.6, 0.62, 1.22);`,
  }),
  // the same, hung in front of a WALL (the wall is behind it, at -z): it can only be blown OUT from the wall, never through it.
  // (The owner, of the awnings on the cliff houses, which were `hang`: "curtains that are flush to the building but are waving
  // in the wind so they keep clipping into the building and disappearing".)
  // (Nothing is held still across the middle: what hangs from a wall hangs from the line `top` along it, and everything below
  //  that line moves, a cloth centred on x = 0 as much as its sides. It froze what was within 0.45 m of x = 0, the hang's pole
  //  rule, which a wall has no use for: an awning's middle stood still and its sides tore away from it.)
  awn: (top) => ({
    fn: `vec2 lifeAwn(vec3 p, float lp) {
      float ld = max(${(+top).toFixed(2)} - p.y, 0.0);
      float a1 = uLife * 2.3 - ld * 0.7 + lp, a2 = uLife * 3.9 - ld * 1.3 + p.x * 0.8 + lp * 1.7;
      float w = sin(a1) * 0.7 + sin(a2) * 0.3, dw = -cos(a1) * 0.49 - cos(a2) * 0.39;
      return vec2((0.5 + 0.5 * w) * 0.13 * ld, -0.075 * (w + ld * dw) * step(0.01, ld));
    }`,
    n: `{ vec2 lc = lifeAwn(position, lifePhase()); objectNormal = normalize(objectNormal - vec3(0.0, lc.y * objectNormal.z, 0.0)); }`,
    v: `{ vec2 lc = lifeAwn(position, lp); transformed.z += lc.x; vLifeS = lc.y; }`,
    f: `diffuseColor.rgb *= clamp(1.0 + vLifeS * 1.6, 0.62, 1.22);`,
  }),
  // cloth on a line across a canyon, in the wind that blows ALONG the canyon (the prop's own +z): what hangs below the line (y < 0)
  // is blown out downwind, more the lower it hangs, and shivers; what trails from it (z > 0) streams, with waves running out
  // along it that grow towards the free end, and droops when the gust drops. Gusts come and go, each instance in its own time.
  stream: {
    v: `{ float ld = max(-position.y, 0.0), lz = max(position.z, 0.0);
      float g = 0.55 + 0.45 * sin(uLife * 0.7 + lp * 0.6) * sin(uLife * 0.23 + lp);
      float a1 = uLife * 4.6 - lz * 0.55 + lp, a2 = uLife * 7.3 - lz * 1.15 + lp * 1.7 + position.x * 2.0;
      float w = sin(a1) * 0.62 + sin(a2) * 0.3;
      transformed.y += w * (0.35 + 0.65 * g) * min(lz, 16.0) * 0.1 - lz * lz * 0.012 * (1.0 - g);
      transformed.x += sin(a1 * 0.63 + 1.3) * g * min(lz, 16.0) * 0.05;
      transformed.z += ld * (0.32 + 0.3 * g + 0.14 * sin(uLife * 3.3 + position.x * 5.0 + lp * 2.1)) * step(lz, 0.01);
      transformed.y += ld * ld * 0.03 * g * step(lz, 0.01);
      vLifeS = cos(a1) * 0.5 * step(0.2, lz) + sin(uLife * 3.3 + position.x * 5.0 + lp * 2.1) * 0.25 * step(0.3, ld); }`,
    f: `diffuseColor.rgb *= clamp(1.0 + vLifeS * 0.5, 0.68, 1.22);`,
  },
  // a line strung across the road (one unit long, the wire at height -wire): the whole string swings, and whatever hangs from it flutters
  string: (wire) => ({
    v: `{ float ld = clamp(-position.y - ${(+wire).toFixed(2)}, 0.0, 3.0); transformed.z += sin(uLife * 1.2 + lp) * 0.3 * ld + sin(uLife * 6.0 + position.x * 70.0 + lp) * 0.2 * min(ld, 1.0); }`,
  }),
  // the same, for a string of lights: they twinkle one by one
  lights: (wire) => ({
    v: `{ float ld = clamp(-position.y - ${(+wire).toFixed(2)}, 0.0, 3.0); transformed.z += sin(uLife * 1.2 + lp) * 0.3 * ld; }`,
    f: `diffuseColor.rgb *= 0.55 + 0.6 * step(0.0, sin(uLife * 2.4 + floor(vLifeX * 16.0 + 8.0) * 2.4 + vLifeP));`,
  }),
  // windmill sails: everything in the thin slab the sails occupy turns about the hub
  turn: {
    // (the slab: z = 4.75 ± 0.2 in the prop's own space; the windmill in world/Props.js is built to it, and says so)
    fn: `float lifeSail(vec3 p) { return step(abs(p.z - 4.75), 0.2); }`,
    n: `if (lifeSail(position) > 0.5) { float la = uLife * 0.7 + lifePhase(); ${ROT('la', 'objectNormal.xy')} }`,
    v: `if (lifeSail(position) > 0.5) { float la = uLife * 0.7 + lp; vec2 lq = transformed.xy - vec2(0.0, 14.5); ${ROT('la', 'lq')} transformed.xy = lq + vec2(0.0, 14.5); }`,
  },
  // a head on a neck: it turns and nods, and whatever hangs from it (a trunk) swings a beat behind
  swing: {
    v: `float la = sin(uLife * 0.55 + lp) * 0.16, lb = sin(uLife * 0.8 + lp * 1.3) * 0.10; ${ROT('la', 'transformed.xz')} ${ROT('lb', 'transformed.yz')}
      float ld = max(-position.y, 0.0); transformed.x += sin(uLife * 1.5 + lp) * 0.022 * ld * ld; transformed.z += cos(uLife * 1.1 + lp) * 0.03 * ld * ld;`,
  },
  // something big breathing
  breathe: {
    v: `transformed.xz *= 1.0 + sin(uLife * 1.2 + lp) * 0.014 * smoothstep(1.0, 6.0, position.y); transformed.y *= 1.0 + sin(uLife * 1.2 + lp) * 0.008;`,
  },
  // penguins
  waddle: {
    v: `float la = sin(uLife * 7.0 + lp * 9.0) * 0.2; ${ROT('la', 'transformed.xy')} transformed.y += abs(sin(uLife * 7.0 + lp * 9.0)) * 0.05; float lt = sin(uLife * 0.6 + lp * 4.0) * 0.5; ${ROT('lt', 'transformed.xz')}`,
  },
  // afloat: on water or on nothing
  // A boat at its mooring: it rides the water a hand's breadth up and down and rocks on it, and no more. `k` is the prop's
  // scale, so the heave is the same few centimetres whatever size the boat is drawn (plain `bob` lifts a big one metres).
  float: (k) => ({
    v: `{ float lk = ${(1 / +k).toFixed(4)}; transformed.y += (sin(uLife * 1.1 + lp) * 0.08 + sin(uLife * 1.9 + lp * 2.3) * 0.035) * lk; float la = sin(uLife * 0.8 + lp * 1.9) * 0.04 + sin(uLife * 1.7 + lp) * 0.014; ${ROT('la', 'transformed.xy')} float lb = sin(uLife * 0.63 + lp * 1.3) * 0.018; ${ROT('lb', 'transformed.yz')} }`,
  }),
  // A big tree. The trunk is wood and does not move. The crown (everything above `h`) leans a hand's width as one, and its
  // leaves lift and settle on their own, more the further out from the trunk they are.
  crown: (h) => ({
    v: `{ float lc = smoothstep(${(+h).toFixed(1)}, ${(+h + 7).toFixed(1)}, position.y); float lw = sin(uLife * 0.7 + lp) * 0.6 + sin(uLife * 1.6 + lp * 1.7) * 0.4; transformed.x += lw * lc * 0.2; transformed.z += lw * lc * 0.11; transformed.y += lc * min(length(position.xz), 14.0) * 0.02 * sin(uLife * 1.9 + lp + position.x * 0.35 + position.z * 0.27); }`,
  }),
  bob: { v: `transformed.y += sin(uLife * 0.9 + lp) * 0.45; float la = sin(uLife * 0.6 + lp * 1.9) * 0.07; ${ROT('la', 'transformed.xy')}` },
  // a lit sign: it pulses, and it is not there at all from half a mile off (out in space nothing else dims it, and a fork's
  // arrows a mile away are bright squares drifting across whatever is behind them)
  sign: {
    v: `transformed.y += 0.0;`,
    f: `diffuseColor.rgb *= (0.82 + 0.26 * sin(uLife * 2.2 + vLifeP)) * (1.0 - smoothstep(420.0, 760.0, 1.0 / gl_FragCoord.w));`,
  },
  // jellyfish and their like: bob, and pulse
  pulse: {
    v: `float lq = sin(uLife * 2.2 + lp); transformed.y += sin(uLife * 0.7 + lp) * 0.8 + lq * 0.15; transformed.xz *= 1.0 + lq * 0.09 * step(position.y, 0.0) + lq * 0.04;`,
    f: `diffuseColor.rgb *= 0.8 + 0.3 * sin(uLife * 2.2 + vLifeP);`,
  },
  // tumbling in free fall
  spin: {
    v: `float la = uLife * (0.12 + fract(lp) * 0.3) + lp; ${ROT('la', 'transformed.xz')} float lc = uLife * (0.07 + fract(lp * 3.3) * 0.2); ${ROT('lc', 'transformed.xy')}`,
  },
  // a wheel on an axle along x at height `y`: a water wheel, a winch drum
  wheel: (y) => ({
    n: `{ float la = uLife * 0.9 + lifePhase(); ${ROT('la', 'objectNormal.yz')} }`,
    v: `{ float la = uLife * 0.9 + lp; vec2 lq = transformed.yz - vec2(${(+y).toFixed(2)}, 0.0); ${ROT('la', 'lq')} transformed.yz = lq + vec2(${(+y).toFixed(2)}, 0.0); }`,
  }),
  // turning steadily about its own upright axis (radar dishes, lamps), or sweeping to and fro (anything on watch)
  yaw: (rate) => ({
    n: `{ float la = uLife * ${(+rate || 1).toFixed(2)} + lifePhase(); ${ROT('la', 'objectNormal.xz')} }`,
    v: `{ float la = uLife * ${(+rate || 1).toFixed(2)} + lp; ${ROT('la', 'transformed.xz')} }`,
  }),
  // A LOAD ON A LINE, a cabin on its hanger ('dangle:<height>_<x>_<z>'): whatever is below the point (x, height, z) and within
  // three metres of the line down from it swings from that point, a little, both ways. The rest of the prop stands still.
  dangle: (a) => {
    const [py, px = 0, pz = 0] = String(a).split('_').map(Number),
      X = px.toFixed(2),
      Z = pz.toFixed(2),
      Y = py.toFixed(2);
    return {
      v: `{ float ld = step(position.y, ${(py - 0.05).toFixed(2)}) * step(abs(position.x - (${X})), 3.0) * step(abs(position.z - (${Z})), 3.0);
        float la = (sin(uLife * 0.9 + lp) * 0.045 + sin(uLife * 1.7 + lp * 2.1) * 0.02) * ld;
        vec2 lq = transformed.xy - vec2(${X}, ${Y}); ${ROT('la', 'lq')} transformed.xy = lq + vec2(${X}, ${Y});
        float lb = sin(uLife * 0.7 + lp * 1.3) * 0.03 * ld;
        vec2 lr = vec2(transformed.z - (${Z}), transformed.y - (${Y})); ${ROT('lb', 'lr')} transformed.z = lr.x + (${Z}); transformed.y = lr.y + (${Y}); }`,
    };
  },
  // A SEARCHLIGHT ('sweep:<height>'): everything above that height leans over about it, slowly, this way and then that, and
  // the beam goes with the lamp.
  sweep: (y) => {
    const Y = (+y).toFixed(2);
    return {
      v: `{ float ld = step(${Y}, position.y);
        float la = sin(uLife * 0.31 + lp) * 0.34 * ld, lb = sin(uLife * 0.23 + lp * 1.7) * 0.26 * ld;
        vec2 lq = vec2(transformed.x, transformed.y - (${Y})); ${ROT('la', 'lq')} transformed.x = lq.x; transformed.y = lq.y + (${Y});
        vec2 lr = vec2(transformed.z, transformed.y - (${Y})); ${ROT('lb', 'lr')} transformed.z = lr.x; transformed.y = lr.y + (${Y}); }`,
    };
  },
  scan: {
    n: `{ float la = sin(uLife * 0.35 + lifePhase()) * 0.8; ${ROT('la', 'objectNormal.xz')} }`,
    v: `{ float la = sin(uLife * 0.35 + lp) * 0.8; ${ROT('la', 'transformed.xz')} }`,
  },
  // something that lives under the surface and comes out of it now and then, nose first, along its own +z
  leap: {
    v: `{ float lk = fract(uLife * 0.21 + lp * 0.31), lj = step(lk, 0.3), lu = lk / 0.3; float la = (lu - 0.5) * 2.2 * lj; ${ROT('la', 'transformed.zy')}
      transformed.y += lj * sin(lu * 3.14159) * 6.5 - (1.0 - lj) * 5.0; transformed.z += (lu - 0.5) * 9.0 * lj; }`,
  },
  // ROCK THAT STANDS IN LAVA (the owner, with pictures of what he meant: "those rocks look too dark from many angles"): black
  // crust broken into plates, fire in every crack between them, finer cracks across the plates, and whole faces of it glowing red
  // where it is hottest, which is low down and in patches that come and go. On a lit material: the crust still takes the light
  // and the shadow; the fire is added to it. The pattern is laid flat on each facet (the rocks are faceted), from the lava's own
  // texture, and every instance has it somewhere else.
  ember: {
    fn: `varying vec3 vEmP; varying vec3 vEmN;`,
    v: `vEmP = position; vEmN = normal;`,
    fh: `uniform sampler2D uLava; varying vec3 vEmP; varying vec3 vEmN;`,
    uniforms: () => ({ uLava: lavaTex() }),
    f: `{ vec3 en = abs(vEmN), ep = vEmP * 0.17 + vLifeP * vec3(0.37, 0.61, 0.83);
      vec2 euv = mix(mix(ep.xy, ep.xz, step(en.z, en.y)), ep.zy, step(max(en.y, en.z), en.x));
      vec4 et = texture2D(uLava, euv);
      float eh = clamp((1.0 - smoothstep(-0.3, 3.0, vEmP.y)) * 0.85 + (et.b - 0.45) * 1.6 + 0.1 * sin(uLife * 0.9 + vLifeP * 5.0), 0.0, 1.0);
      float ew = 0.07 + 0.3 * eh;
      float vein = 1.0 - smoothstep(ew * 0.3, ew, et.r);
      float fine = (1.0 - smoothstep(0.02, 0.06 + 0.16 * eh, et.g)) * (0.3 + 0.7 * eh);
      float face = smoothstep(0.5, 0.95, eh + (et.a - 0.5) * 0.5);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.22, 0.03, 0.02), 0.5 * eh);
      totalEmissiveRadiance += mix(vec3(2.0, 0.14, 0.02), vec3(4.2, 1.4, 0.22), vein * eh) * vein * (0.5 + 0.9 * eh)
        + vec3(2.4, 0.28, 0.03) * fine * 0.7 + vec3(1.35, 0.09, 0.02) * face * (0.6 + 0.8 * et.a); }`,
  },
  // light running down (fall) or up (rise) a column, and a slow throb for things that glow from inside
  fall: { f: `diffuseColor.rgb *= 0.62 + 0.55 * sin(vLifeY * 0.42 + uLife * 7.0 + vLifeP) * sin(vLifeY * 0.13 + uLife * 3.1);` },
  rise: { f: `diffuseColor.rgb *= 0.66 + 0.5 * sin(vLifeY * 0.5 - uLife * 11.0 + vLifeP);` },
  throb: { f: `diffuseColor.rgb *= 0.78 + 0.34 * sin(uLife * 1.7 + vLifeP * 3.0);` },
  // firelight
  flicker: { f: `diffuseColor.rgb *= 0.82 + 0.2 * sin(uLife * 11.0 + vLifeP * 7.0) * sin(uLife * 6.3 + vLifeP * 3.0) + 0.08 * sin(uLife * 23.0 + vLifeP);` },
};

// `ember`, for a thing that is alive and stands over the lake: lit red from below as well (its belly and the undersides of
// everything on it), and never quite black anywhere, so that it reads against a dark canyon wall
const BEAST_GLOW = { value: 1 }; // (how bright the fire in it shows: the show turns it up while it lies, and it breathes)
LIFE.beast = {
  ...LIFE.ember,
  fh: LIFE.ember.fh + ' uniform float uBeast;',
  uniforms: () => ({ ...LIFE.ember.uniforms(), uBeast: BEAST_GLOW }),
  // (`sol`: what is COLD on it: cold glass, which is much bluer than it is red (Deeps.js `SOL`). It does not crack and does not
  //  glow; it takes the light and that is all. A little of it: its brows, the tips of its spikes, a plate here and there. It is
  //  what the fire in the rest of it is seen against. Everything else on it is as it was.)
  f: LIFE.ember.f
    .replace('{ vec3 en = abs(vEmN)', '{ float sol = smoothstep(2.2, 3.0, diffuseColor.b / max(diffuseColor.r, 0.003)); vec3 en = abs(vEmN)')
    .replace('vec3(0.22, 0.03, 0.02), 0.5 * eh);', 'vec3(0.22, 0.03, 0.02), 0.5 * eh * (1.0 - sol));')
    .replace('totalEmissiveRadiance += mix(vec3(2.0, 0.14, 0.02)', 'totalEmissiveRadiance += (1.0 - sol) * (mix(vec3(2.0, 0.14, 0.02)')
    .replace(
      /\* \(0\.6 \+ 0\.8 \* et\.a\); \}\s*$/,
      `* (0.6 + 0.8 * et.a));
      float lit = max(0.0, -vEmN.y), seam = 1.0 - smoothstep(0.015, 0.06, et.r);
      totalEmissiveRadiance += (vec3(1.0, 0.2, 0.035) * (0.07 + 0.3 * lit * lit) * (0.55 + 0.45 * et.a) * (1.0 - 0.6 * sol) + vec3(2.2, 0.3, 0.03) * seam * 0.4 * (1.0 - sol)) * uBeast; }`,
    ),
};
if (!/1\.0 - sol\) \* \(mix/.test(LIFE.beast.f) || !/uBeast; \}$/.test(LIFE.beast.f))
  throw new Error('LIFE.beast: the ember shader it is made from has changed');

export { propKit } from './PropDef.js'; // (how a prop is defined: its own file, so that a worker thread can make props too)
