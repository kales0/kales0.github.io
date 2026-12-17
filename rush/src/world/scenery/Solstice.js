// World dressing: the eleven districts of Halcyon. Everything is generated from the
// track itself (so it always fits the circuit), instanced per district, and culled by
// district bounds. Tens of thousands of objects, a few hundred draw calls.
import { PX } from '../../core/Px.js';
import { spent, slots } from '../../core/Slice.js';
import {
  AdditiveBlending,
  Object3D,
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  Sphere,
  SphereGeometry,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Points,
  ShaderMaterial,
  TorusGeometry,
  Vector3,
  Vector4,
  BoxGeometry,
  Quaternion,
  Euler,
} from 'three';
import { buildProps, makeTowerGeos, makeTowerMaterial } from '../Props.js';
import { Geo } from '../Geo.js';
import { Scatter } from '../Scatter.js';
import { SOLSTICE_DISTRICTS } from '../../game/districts.js';
import { SceneryBase } from '../SceneryBase.js';
import { skyBirds, birdRoute, BIRD_SPREAD } from './SolsticeLife.js'; // (and the sky whale's and the sky jelly's motions: LIFE.skywhale, LIFE.skyjelly)
import { Maelstrom, WHIRL } from '../../render/Maelstrom.js';
import { makeIsland, hillsHeight, flatHeight, shore } from '../Terrain.js';
import { TrackFrame, FLAG, featureOf, isFeature } from '../../track/Track.js';
import { sectionPoint } from '../../track/Section.js';
import { START_U } from '../../game/Race.js';
import { makeRng, fbm3, smoothstep, clamp, wrap } from '../../core/math.js';
import { Sparks } from '../../render/Particles.js';
import { applySurface, surfaceKey } from '../../render/SurfaceTex.js';
import { plumes } from '../../render/Plume.js';
import { interceptorPlumes } from '../Interceptor.js';
import { mesaEdge } from '../props/mesaedge.js';
import { softFlames } from '../props/softflame.js';
import { FIG_COLOUR } from '../Crowd.js';

const SL = slots(57); // (one count for each loop below that asks whether its time is up: core/Slice.js)

const UP = new Vector3(0, 1, 0);
// THE START STANDS' LAMPS AFTER DARK (16 December): how strongly their light falls on the crowd under them (`_crowdLamps`) and, as light
// added, on the concrete of their tiers (`_standLight`).
const STAND_CROWD = 0.75,
  STAND_TREAD = 0.12,
  GRID_FLOOD = 0.04; // (and how strongly the start straight's floodlights light its road: `_gridLight`)
// props that are pure dressing and can be thinned on lower tiers without leaving gaps in anything structural
const FILLERS = new Set([
  'cypress',
  'tree',
  'bush',
  'palm',
  'rock',
  'boulder',
  'pod',
  'coral',
  'lamp',
  'boat',
  'huts',
  'pier',
  'house',
  'container',
  'stall',
  'balloonbunch',
  'skylantern',
  'jelly',
  'mushroom',
  'tentacle',
  'block',
]);
// (strewn things that leave no footprint behind them: see `_footAt`)
const SOFT = new Set(['cypress', 'tree', 'bush', 'palm', 'rock', 'boulder', 'pod', 'coral', 'mushroom', 'tentacle', 'jelly']);
const TINTS = {
  autumn: [0xe08a2e, 0xd9642a, 0xc9a23a, 0x8fae4e, 0xf0b040, 0xb84a2a],
  leaf: [0x5c9a44, 0x7fb04e, 0x4f8a3c, 0x9cba58],
  xeno: [0xff6ab0, 0x8a5cf0, 0x3fd0c0, 0xffb040],
  cloth: [0xd8343a, 0xf2b632, 0x2aa6a0, 0xff5fa8, 0x7b4bd6, 0xfdf8ee],
  hull: [0xa3472a, 0x29405e, 0x2aa6a0, 0xf3e3c8, 0xd8343a],
  roof: [0xfdf8ee, 0xf3d9b0, 0xbfd8e8, 0xf2c4a0, 0xd8c8f0, 0xbfe0d0],
  // (cargo pods: the cloth colours, but the plain white one is a grey-blue livery: a white pod read as an unpainted blank)
  pod: [0xd8343a, 0xf2b632, 0x2aa6a0, 0xff5fa8, 0x7b4bd6, 0xaebccb],
};

export class SolsticeScenery extends SceneryBase {
  constructor(gfx, track, sunDir, ctx) {
    super(gfx, track, sunDir, ctx);
    this.fillers = FILLERS;
    this.seats = { grandstand: [8, 44, 1.2, 1.2, 0, -2.2], hoverstand: [4, 28, 1.1, 1.1, -1, -2] };
    this.hoverProp = 'hoverstand';
    // (rows where the ground must stay under the road however the road is rolled: the helix, and the Maelstrom, whose banked bowl
    // the city's flat ground otherwise stood through at the inside kerb)
    {
      const hs = ['Triple Helix', 'The Maelstrom'].map((n) => featureOf(track, n)).filter(Boolean);
      if (hs.length) this.clearRows = (i) => hs.some((h) => i > h.u0 - 12 && i < h.u1 + (isFeature(track, h, 'The Maelstrom') ? 260 : 12));
    } // (the Maelstrom's tight coil runs on for 230 rows after the part that bears its name)
    this.crowdColors = [0xd8343a, 0xf2b632, 0x2aa6a0, 0xff5fa8, 0x7b4bd6, 0xfdf8ee, 0x39d3e6, 0xff8a3a, 0x4f8a3c];
  }
  // the Lantern Parade's paper dragons are danced (LIFE.dragondance, SolsticeLife.js): their movers get that material, each its
  // own tempo. (Everything else moved by `_mover` is as it was.)
  // The parade's lantern carp swim (LIFE.koiswim) the same way, each its own tempo. The serpent rings over the jumps swim round
  // themselves (LIFE.serpring); and a ring that the shared code turns tail first (every other one turns the other way) is turned
  // over (half a turn about its own x, which keeps it where it is and in its plane), so every serpent goes round head first.
  _mover(prop, fn, mat) {
    if (prop === 'x_hoop' && fn) {
      const o = new Object3D(),
        x0 = new Vector3(),
        x1 = new Vector3(),
        ax = new Vector3();
      fn(o, 0);
      x0.set(1, 0, 0).applyQuaternion(o.quaternion);
      ax.set(0, 0, 1).applyQuaternion(o.quaternion);
      fn(o, 1);
      x1.set(1, 0, 0).applyQuaternion(o.quaternion);
      // (the body runs counter-clockwise from the head, so the head leads when the ring turns clockwise about its own z)
      if (x0.cross(x1).dot(ax) > 0) {
        const over = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI),
          f0 = fn;
        fn = (ob, time) => {
          f0(ob, time);
          ob.quaternion.multiply(over);
        };
      }
    }
    const grp = super._mover(prop, fn, mat);
    const life = { x_dragon: 'dragondance', x_koi: 'koiswim', x_hoop: 'serpring' }[prop];
    if (life && grp.children.length) {
      const n = (this._lifeN = this._lifeN || {}),
        k = (n[prop] = (n[prop] || 0) + 1) - 1,
        kind = life === 'serpring' ? life : life + ':' + (k % 2);
      grp.children[0].material = this._lifeMat(kind, false);
      if (grp.children[1]) grp.children[1].material = this._lifeMat(kind, true);
      // (the rings share one material, so they are drawn together as movers of one shape and material are; that is done only for
      //  a material some instanced mesh already draws with: so a hidden, empty one is made with it, as for the sky whales)
      if (life === 'serpring' && !this._ringInst) {
        this._ringInst = true;
        for (const m of grp.children) {
          if (!m.isMesh) continue;
          const im = new InstancedMesh(m.geometry, m.material, 1);
          im.count = 0;
          im.visible = false;
          this.group.add(im);
        }
      }
    }
    return grp;
  }
  makeProps() {
    this.cloth = { flag: [0.1, 4.5, 10, 12.6] };
    const K = buildProps();
    // what is alive, or caught by the wind, or afloat
    const tag = {
      sway: ['cypress', 'tree', 'palm', 'bush', 'tentacle', 'mushroom', 'balloonbunch', 'coral', 'pod'],
      flutter: ['flag'],
      skyjelly: ['jelly'], // (a jellyfish's pulse: SolsticeLife.js)
      bob: ['boat', 'junk', 'skylantern', 'buoy'],
      'string:0.8': ['bunting'],
      turn: ['windmill'],
    };
    for (const kind in tag) for (const p of tag[kind]) if (K[p]) K[p].anim = kind;
    return K;
  }
  begin() {
    this.towers = makeTowerGeos().map((g) => ({ ...g, mats: [], cols: [] }));
    // FLOODLIT (the owner, 13 December, at nightfall: "I really cannot see our fighters here at all at night and the rocket on
    // the launch pad could use some lights shining on it"). The fort's aprons, the carrier's deck and the launch pads are
    // floodlit after dark: what stands on them is drawn with the prop material, grain and all, giving back as light a part of
    // its own colour, a cool white, more on what faces out and down than on what faces the sky (the lamps are low and all
    // round). Nothing by day. `mat: 'floodlit'` on a prop (Props.js: `rocket`, `jet`).
    // CRYSTAL-LIT (r13 round 2, GPU review 2: at nightfall by the Cliffhanger, s 13680-13740, "flat cyan crystal shards hang in the
    // air right of the road with nothing holding them"). They were a floating island's lift crystals (`floatrock`); the rock over
    // them took no light after dark and was lost against the night sky, so the glowing crystals hung alone. The crystals light
    // the rock they are set in: after dark the faces that look down glow a cool cyan in their own colour (the lower beds most,
    // the sides a little, the top not at all). `mat: 'crystallit'` (Props.js `floatrock`).
    {
      const uFlood = (this._flood = { value: (this.ctx.preset || {}).night ? 1 : 0 });
      for (const [key, glsl] of [
        [
          'floodlit',
          `{ float fup = dot(normalize(vNormal), normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
                totalEmissiveRadiance += diffuseColor.rgb * vec3(0.46, 0.5, 0.58) * uFlood * (0.5 + 0.5 * (1.0 - max(fup, 0.0))); }`,
        ],
        [
          'crystallit',
          `{ float fup = dot(normalize(vNormal), normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
                float dn = clamp(0.25 - fup, 0.0, 1.25);
                totalEmissiveRadiance += diffuseColor.rgb * vec3(0.1, 0.32, 0.4) * uFlood * dn * dn; }`,
        ],
      ]) {
        const mat = this.gfx.register(new MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.02 }));
        const install = () => {
          const d = Object.getOwnPropertyDescriptor(mat, 'onBeforeCompile');
          if (d && d.get) return;
          let inner = d ? d.value : null;
          Object.defineProperty(mat, 'onBeforeCompile', {
            configurable: true,
            get: () => (sh, r) => {
              if (inner) inner(sh, r);
              applySurface(sh, null);
              sh.uniforms.uFlood = uFlood;
              sh.fragmentShader = sh.fragmentShader
                .replace('#include <common>', '#include <common>\nuniform float uFlood;')
                .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + glsl);
            },
            set: (f) => {
              inner = f;
            },
          });
          mat.needsUpdate = true;
        };
        install();
        (this._lifeInstalls = this._lifeInstalls || []).push(install);
        mat.customProgramCacheKey = () => key + surfaceKey() + (mat.defines && mat.defines.USE_CSM ? ':csm' : '');
        this.sc.mats = { ...(this.sc.mats || {}), [key]: mat };
      }
    }
    // LAND CLAIMS (review part 6). The districts are islands, and some of them overlap: the Terrace Hills' ellipse ran over most
    // of Fort Halberd and the west of Meridian City, so the fort's hangars, jets and containers stood fifty metres down inside a
    // hillside (seen through it from below, hidden from above), and the city's trees and lamps likewise. A district that claims
    // its ground says so here, before anything is built (the hills are strewn before the city and the fort exist): a lower
    // ranked island is held under the claimant's level inside its outline and rises from there at a hill's slope, and nothing
    // is strewn on it where the claimant's ground is the one drawn. (Islands built AFTER another are kept off it by
    // `strewOnGround`.)
    this.strewOnGround = true;
    this._claims = [];
    for (const [key, at, rank, level] of [
      ['city', () => this._cityAt(), 3, 11],
      ['fort', () => this._fortAt(), 2, 8],
    ]) {
      try {
        const c = at();
        this._claims.push({ key, rank, level, cx: c.cx, cz: c.cz, rx: c.rx, rz: c.rz });
      } catch (e) {
        if (!/^no feature /.test(e.message)) throw e;
      }
    }
  }
  /**
   * A FLOATING STAND beside the track (r13, SOL-G14: "the half-pipe and wall stretches have nothing beside the road for well over
   * 150 m"). Two dozen were asked for round the lap and two were put up: SceneryBase's `_hover` asks the occupancy grid, whose
   * cells are 16 m, for 18 m round the stand, and at 26-44 m from the road that always takes in the road's own cells at the
   * stand's height. Here the road itself is asked: no piece of it (main lap and routes) at the stand's height, from 14 m below
   * its deck to 18 m above (its pods and its roof), within its half width and 20 m of the stand; no land up into it; nothing
   * else already put down there. (Only at the distance asked: with fallbacks further out, 32 went up and cost too much.)
   */
  _hover(u, side, dist = 30, lift = 4, prop = this.hoverProp) {
    const f = this.frame(u),
      y = f.p.y + lift + Math.abs(f.r.y) * 10;
    for (const dd of [dist]) {
      const x = f.p.x + f.r.x * side * (f.hw + dd),
        z = f.p.z + f.r.z * side * (f.hw + dd);
      // (and no two within 170 m: they came in clusters of five, by the Plunge and down the parade, where one or two say as much)
      const H = this._standsAt || (this._standsAt = []);
      if (H.some((q) => Math.hypot(q[0] - x, q[1] - z) < 170)) continue;
      if (!this._hoverClear(x, y, z)) continue;
      H.push([x, z]);
      this._stand(prop, x, y, z, Math.atan2(-f.r.x * side, -f.r.z * side));
      this._footAt(x, z, 20);
      return true;
    }
    return false;
  }
  _hoverClear(x, y, z) {
    if (this.groundAt(x, z, -1e9) > y - 12 || this._crowded(x, z, 20)) return false;
    for (const t of [this.track, ...(this.track.routes || [])]) {
      const P = t.pos;
      for (let i = 0; i < t.count; i += 2) {
        const py = P[i * 3 + 1];
        if (py < y - 14 || py > y + 18) continue;
        if (Math.hypot(P[i * 3] - x, P[i * 3 + 2] - z) < t.halfWidth[i] + 20) return false;
      }
    }
    return true;
  }
  /** Where Meridian City's island is (one place for the claim and the district). */
  _cityAt() {
    const a = this.feat('Amber Hairpin', 0.5).p,
      b = this.feat('Upside-Down Mile', 0.5).p,
      m = this.feat('The Maelstrom', 0).p;
    return { cx: b.x + 110, cz: (a.z + m.z) / 2 + 40, rx: 520, rz: 620 };
  }
  /** The middle of the Maelstrom's whirlpool: the middle of the tight coil of road over it (null: this circuit has none). */
  _whirlAt() {
    if (this._whirlXZ !== undefined) return this._whirlXZ;
    const t = this.track,
      f = featureOf(t, 'The Maelstrom');
    if (!f) return (this._whirlXZ = null);
    let sx = 0,
      sz = 0,
      cnt = 0;
    for (let u = f.u1 + 20; u < f.u1 + 230; u += 4) {
      const i = wrap(Math.floor(u), t.count) * 3;
      sx += t.pos[i];
      sz += t.pos[i + 2];
      cnt++;
    }
    return (this._whirlXZ = { x: sx / cnt, z: sz / cnt });
  }
  /** Where Fort Halberd's island is: beside the runway up to the Cannon, to its left. */
  _fortAt() {
    const jf = featureOf(this.track, 'The Cannon');
    if (!jf) throw new Error('no feature The Cannon');
    const run = this.frame(jf.u0 - 110),
      nx = -run.r.x,
      nz = -run.r.z;
    return { cx: run.p.x + nx * 250 - run.t.x * 60, cz: run.p.z + nz * 250 - run.t.z * 60, rx: 560, rz: 190 };
  }
  /** Metres outside claim `c`'s outline (negative inside), measured along the line from its middle. */
  _outside(c, x, z) {
    const dx = x - c.cx,
      dz = z - c.cz,
      r = Math.hypot(dx / c.rx, dz / c.rz),
      d = Math.hypot(dx, dz);
    return r < 1e-6 ? -Math.min(c.rx, c.rz) : d * (1 - 1 / r);
  }
  /** Island `key`'s height `h` at (x, z), held down under every higher claim. */
  _capped(key, rank, x, z, h) {
    for (const c of this._claims) {
      if (c.rank <= rank || c.key === key) continue;
      const out = this._outside(c, x, z);
      if (out > 400) continue;
      // (just under the claimant's ground inside it; outside, a slope of about 25 degrees with the hills' own unevenness)
      const cap = c.level - 0.6 + Math.max(0, out) * (0.32 + 0.3 * fbm3(x * 0.011, 3.7, z * 0.011, 3));
      if (h > cap) h = cap;
    }
    return h;
  }
  /** Is (x, z) ground that a higher claim has taken from island `isl` (so nothing of `isl` is to stand there)? */
  _claimed(isl, x, z) {
    for (const c of this._claims) {
      if (c.rank <= isl.rank || c.key === isl.key) continue;
      if (this._outside(c, x, z) < 0.15 * Math.min(c.rx, c.rz) && isl.heightAt(x, z) < c.level + 2) return true;
    }
    return false;
  }
  _island(o) {
    const key = o.key,
      rank = o.rank || 0;
    // THE WHIRLPOOL KEEPS ITS SEA. The fort's and the city's islands both ran over the middle of the Maelstrom: half a
    // whirlpool came out from under the shore (the owner, 13 December: "what is wrong with the water here"). No island stands
    // within 230 m of its middle: the land is held under the sea there and comes up from the basin's edge as a cliff. And the
    // whirlpool is a hole sixty metres deep (render/Maelstrom.js): under it the sea bed goes down well below that.
    {
      const W = this._whirlAt(),
        h1 = o.height;
      if (W)
        o = {
          ...o,
          height: (x, z, r) => {
            const h = h1(x, z, r),
              d = Math.hypot(x - W.x, z - W.z);
            if (d > 330) return h;
            const k = Math.max(0, Math.min(1, (d - 130) / 95));
            return Math.min(h, -7 + Math.max(0, d - 230) * 0.55 - 85 * (1 - k * k * (3 - 2 * k)));
          },
        };
    }
    if (key && this._claims && this._claims.length) {
      const h0 = o.height;
      o = { ...o, height: (x, z, r) => this._capped(key, rank, x, z, h0(x, z, r)) };
    }
    const isl = super._island(o);
    isl.key = key;
    isl.rank = rank;
    return isl;
  }
  /**
   * After every district is down and before anything is made: what was put on the sea where the land (as it is finally drawn)
   * has come up, and what hovers where the land has risen round it. The bay's rings and the Maelstrom's ring of buoys are laid
   * on open water round a point, and the mesa, the hills and the city stand in parts of those rings (boats and lamps on piles
   * inside the mesa's foot, sea stacks in a hillside, a buoy ring across the city): such a thing is taken out (with whatever
   * stands on it). Lanterns and jellies, which drift, are lifted clear of a hill they were put inside.
   */
  _unbury() {
    const SEA = new Set(['boat', 'buoy', 'huts', 'pier', 'junk', 'warship', 'seastack', 'lamppile']),
      MOORED = new Set(['pier', 'huts', 'seastack', 'lamppile']),
      RIDES = new Set(['palm', 'lighthouse', 'lamp']),
      DRIFT = { skylantern: 10, jelly: 8 },
      gone = [],
      ground = (x, z) => this.groundAt(x, z, -1e9),
      out = {};
    for (const [key, b] of this.sc.batches) {
      const M = b.mats,
        district = key.split('/')[0];
      if (SEA.has(b.prop)) {
        for (let i = M.length - 16; i >= 0; i -= 16) {
          const x = M[i + 12],
            z = M[i + 14],
            s = Math.hypot(M[i], M[i + 1], M[i + 2]),
            r = (b.prop === 'pier' ? 9 : b.prop === 'seastack' ? 7 : b.prop === 'huts' ? 6 : 2.5) * s;
          // (a hull wants water all round it; a pier, a hut on stilts or a sea stack may meet the shore, but not stand on it)
          let wet = ground(x, z) < -0.4;
          if (!MOORED.has(b.prop)) for (let k = 0; k < 4 && wet; k++) wet = ground(x + Math.cos(k * 1.571) * r, z + Math.sin(k * 1.571) * r) < 0.6;
          if (wet) continue;
          gone.push({ x, z, r: b.prop === 'seastack' ? 9 * s : 0.6, d: district });
          M.splice(i, 16);
          b.cols.splice((i / 16) * 3, 3);
          this.sc.count--;
          out[b.prop] = (out[b.prop] || 0) + 1;
        }
      } else if (DRIFT[b.prop]) {
        for (let i = 0; i < M.length; i += 16) {
          const g = ground(M[i + 12], M[i + 14]),
            s = Math.hypot(M[i], M[i + 1], M[i + 2]),
            lo = g + DRIFT[b.prop] * s;
          if (M[i + 13] < lo) {
            M[i + 13] = lo;
            out[b.prop + ' lifted'] = (out[b.prop + ' lifted'] || 0) + 1;
          }
        }
      }
    }
    // (what stood on something taken out: the palms and the lighthouse on a sea stack, the lamp on its piles)
    if (gone.length)
      for (const [key, b] of this.sc.batches) {
        if (!RIDES.has(b.prop)) continue;
        const M = b.mats,
          district = key.split('/')[0];
        for (let i = M.length - 16; i >= 0; i -= 16) {
          const x = M[i + 12],
            z = M[i + 14];
          if (!gone.some((g) => g.d === district && Math.hypot(x - g.x, z - g.z) < g.r)) continue;
          M.splice(i, 16);
          b.cols.splice((i / 16) * 3, 3);
          this.sc.count--;
          out[b.prop + ' (rode)'] = (out[b.prop + ' (rode)'] || 0) + 1;
        }
      }
    this.stats.unburied = out;
  }
  *_propsAhead(list = null) {
    if (!list && !this._unburiedDone) {
      this._unburiedDone = true;
      this._unbury();
    }
    yield* super._propsAhead(list);
  }
  /**
   * FOOTPRINTS (review part 6: "poor overlaps that are not intended"). The occupancy grid only knows the road, so things strewn
   * one after another were put down through each other: hangars in hangars, jets and containers inside hangars and fuel tanks,
   * a bunker in a hangar, derricks in derricks. Every building, machine and vehicle strewn here (and the city's towers and
   * blocks) leaves a disc of ground behind it, and nothing is strewn into one. Plants and stones keep clear of them too but
   * leave none (a tree may grow beside a tree).
   */
  _footAt(x, z, r) {
    const F = this._feet || (this._feet = new Map()),
      k = Math.floor(x / 48) + ',' + Math.floor(z / 48);
    (F.get(k) || F.set(k, []).get(k)).push(x, z, r);
  }
  _crowded(x, z, r) {
    const F = this._feet;
    if (!F) return false;
    const i0 = Math.floor(x / 48),
      j0 = Math.floor(z / 48);
    for (let i = i0 - 1; i <= i0 + 1; i++)
      for (let j = j0 - 1; j <= j0 + 1; j++) {
        const L = F.get(i + ',' + j);
        if (L) for (let q = 0; q < L.length; q += 3) if (Math.hypot(x - L[q], z - L[q + 1]) < (r + L[q + 2]) * 0.95) return true;
      }
    return false;
  }
  *_strewSteps(isl, rng, n, prop, o = {}) {
    if (isl && isl.key && this._claims && this._claims.some((c) => c.rank > isl.rank)) {
      const w = o.where;
      o = { ...o, where: (x, z) => !this._claimed(isl, x, z) && (!w || w(x, z)) };
    }
    const soft = SOFT.has(prop),
      r0 = o.r === undefined ? 3 : o.r,
      big = (o.sc || [0.8, 1.3])[1],
      w2 = o.where;
    // (r is the clearance the district asked for; the disc kept is that at the size it was put down at, but never more than 40 m)
    o = { ...o, where: (x, z) => !this._crowded(x, z, Math.min(40, r0 * big) * (soft ? 0.4 : 1)) && (!w2 || w2(x, z)) };
    if (soft) return yield* super._strewSteps(isl, rng, n, prop, o);
    const sc = this.sc,
      add = sc.add,
      self = this;
    sc.add = function (p, x, y, z, ry, s, ...rest) {
      self._footAt(x, z, Math.min(40, r0 * s));
      return add.call(this, p, x, y, z, ry, s, ...rest);
    };
    try {
      return yield* super._strewSteps(isl, rng, n, prop, o);
    } finally {
      sc.add = add;
    }
  }
  /**
   * WHAT A CRANE IS LIFTING (the review of 12 December: "a crane must be able to reach what it serves"). They were strewn on their
   * own, the load swinging over bare ground and nothing anywhere under the jib. Every crane of district `key` is given the stack
   * of containers it is working, set down square to the jib under the hook (30 m out), two or three high, the load hanging over
   * the top of it; where there is no room or no level ground under the hook, the crane is turned until there is.
   */
  *_craneLoads(isl, key) {
    const b = this.sc.batches.get(key + '/crane');
    if (!b) return;
    const M = b.mats,
      sc = this.sc.group(key),
      tints = TINTS.pod;
    for (let i = 0; i < M.length; i += 16) {
      if (spent()) yield;
      const x = M[i + 12],
        y = M[i + 13],
        z = M[i + 14],
        s = Math.hypot(M[i], M[i + 1], M[i + 2]),
        ry0 = Math.atan2(-M[i + 2], M[i]);
      let done = false;
      for (let k = 0; k < 12 && !done; k++) {
        const ry = ry0 + k * 0.5236,
          hx = x + Math.cos(ry) * 30 * s,
          hz = z - Math.sin(ry) * 30 * s;
        let lo = Infinity,
          hi = -Infinity;
        for (let q = 0; q < 6; q++) {
          const g = isl.heightAt(hx + Math.cos(q * 1.047) * 6.5, hz + Math.sin(q * 1.047) * 6.5);
          lo = Math.min(lo, g);
          hi = Math.max(hi, g);
        }
        if (hi - lo > 0.8 || Math.abs(lo - y) > 3 || this._crowded(hx, hz, 6.5) || !this.occ.free(hx, hz, 7, lo, lo + 9)) continue;
        // (the crane turned to this heading: its matrix's rotation rewritten about Y, its scale kept)
        const c = Math.cos(ry) * s,
          sn = Math.sin(ry) * s;
        M[i] = c;
        M[i + 2] = -sn;
        M[i + 8] = sn;
        M[i + 10] = c;
        const high = 2 + ((i / 16) % 2);
        for (let h = 0; h < high; h++) sc.add('container', hx, lo + h * 2.6, hz, ry + (h % 2 ? 0.04 : -0.03), 1, tints[(i / 16 + h * 3) % tints.length]);
        // (a second stack beside it, one lower: what has been lifted already)
        const bx = hx - Math.sin(ry) * 2.9,
          bz = hz - Math.cos(ry) * 2.9;
        if (Math.abs(isl.heightAt(bx, bz) - lo) < 0.6) sc.add('container', bx, lo, bz, ry, 1, tints[(i / 16 + 2) % tints.length]);
        this._footAt(hx, hz, 8);
        done = true;
      }
    }
  }
  /**
   * Can a searchlight at (x, y, z) sweep its beam without touching a road? The beam leans with its lamp up to 0.43 of a radian
   * from upright (`sweep:3`, the same law: `afterScatter`) and is 240 m long, about 9 m across at its end: a road H metres over
   * the lamp is out of its reach if it is further off in plan than the beam can lean at that height.
   */
  _beamClear(x, y, z) {
    const o = this.occ,
      c = o.cell,
      n = Math.ceil(130 / c),
      cx = Math.floor((x - o.x0) / c),
      cz = Math.floor((z - o.z0) / c);
    for (let dz = -n; dz <= n; dz++)
      for (let dx = -n; dx <= n; dx++) {
        const xx = cx + dx,
          zz = cz + dz;
        if (xx < 0 || zz < 0 || xx >= o.nx || zz >= o.nz) continue;
        const k = zz * o.nx + xx;
        if (o.lo[k] === Infinity || o.hi[k] < y + 4) continue;
        const H = Math.max(0, o.lo[k] - y - 6),
          d = Math.max(0, Math.hypot(dx, dz) - 0.71) * c;
        if (H < 245 && d < 0.47 * H + 12) return false;
      }
    return true;
  }
  steps() {
    return [
      this._mesa,
      this._bay,
      this._hills,
      this._city,
      this._maelstrom,
      this._fort,
      this._xeno,
      this._armillary,
      this._canyon,
      this._carnival,
      this._horizon,
      this._trackside,
      this._landingPiers,
    ];
  }
  afterScatter(reg) {
    this._fires = softFlames(this); // (r16: the sky lanterns' flames, soft fire, one draw: props/softflame.js)
    // searchlight beams are translucent: give that batch the additive material
    // Searchlights. Each beam leans its own way and sweeps slowly about that lean (worked out in the vertex shader from where
    // the lamp stands, so it costs nothing per lamp), is bright through its middle and nothing at its edge, and dies away up
    // its length instead of stopping.
    const uTime = { value: 0 };
    this.timeUniforms.push(uTime);
    const search = new ShaderMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uTime },
      vertexShader: `uniform float uTime; varying float vH, vWy; varying vec3 vN, vV, vC;
        vec3 rx(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c); }
        vec3 rz(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z); }
        void main() {
          mat4 im = mat4(1.0);
          #ifdef USE_INSTANCING
            im = instanceMatrix;
          #endif
          // (THE BEAM GOES WITH THE LAMP: the same lean, by the same law, as the lamp's own 'sweep:3' in SceneryBase's LIFE, from
          //  the same phase. It used to lean by a law of its own, twice as far, and left the barrel pointing one way and its
          //  light another.)
          vec3 o = im[3].xyz; float lp = o.x * 0.37 + o.z * 0.71 + o.y * 0.13;
          float la = sin(uTime * 0.31 + lp) * 0.34, lb = sin(uTime * 0.23 + lp * 1.7) * 0.26;
          vec3 p = position - vec3(0.0, 3.0, 0.0), n = normal;
          p.xy = vec2(p.x * cos(la) - p.y * sin(la), p.x * sin(la) + p.y * cos(la)); n.xy = vec2(n.x * cos(la) - n.y * sin(la), n.x * sin(la) + n.y * cos(la));
          p.zy = vec2(p.z * cos(lb) - p.y * sin(lb), p.z * sin(lb) + p.y * cos(lb)); n.zy = vec2(n.z * cos(lb) - n.y * sin(lb), n.z * sin(lb) + n.y * cos(lb));
          p += vec3(0.0, 3.0, 0.0);
          vH = (position.y - 3.0) / 240.0; vC = color; vWy = (modelMatrix * im * vec4(p, 1.0)).y;
          vec4 mv = modelViewMatrix * im * vec4(p, 1.0); vN = normalize(mat3(modelViewMatrix * im) * n); vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv; }`,
      // (a beam is seen from beside it or below. From the road high over the fort you look DOWN on it, with the sea behind it,
      //  and it read as a sheet of light lying on the water: the higher the eye is over a part of the beam, the fainter that
      //  part is drawn, and the whole beam dies away sooner up its length.)
      fragmentShader: `precision highp float; varying float vH, vWy; varying vec3 vN, vV, vC;
        void main() { float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.7), along = (1.0 - smoothstep(0.1, 0.85, vH)) * smoothstep(0.0, 0.025, vH);
          float above = 1.0 - 0.8 * smoothstep(10.0, 110.0, cameraPosition.y - vWy);
          gl_FragColor = vec4(vC * 2.9 * edge * along * above, 1.0); }`,
    });
    this.group.traverse((o) => {
      if (o.isInstancedMesh && o.geometry === this.props.searchlight.glow) {
        o.material = search;
        o.frustumCulled = false;
      }
    });
    this._buildTowers(reg);
    this._canyonLight(reg);
    this._faceLight(reg);
    this._standLight(reg);
    this._gridLight(reg);
    this._bayLights();
  }
  /** The balloon's geometry with tint `k` baked into its unsaturated vertex colours (one copy a tint, shared). */
  _balloonGeo(k, geo) {
    if (this._balloonGeos[k]) return this._balloonGeos[k];
    const g = geo.clone(),
      C = g.getAttribute('color'),
      T = this._balloonTints[k];
    if (C) {
      const A = C.array.slice();
      for (let v = 0; v < A.length; v += 3) {
        const mx = Math.max(A[v], A[v + 1], A[v + 2]),
          sat = (mx - Math.min(A[v], A[v + 1], A[v + 2])) / Math.max(mx, 1e-3),
          w = 1 - Math.min(1, Math.max(0, (sat - 0.42) / 0.1));
        A[v] *= 1 + (T.r - 1) * w;
        A[v + 1] *= 1 + (T.g - 1) * w;
        A[v + 2] *= 1 + (T.b - 1) * w;
      }
      g.setAttribute('color', new C.constructor(A, 3));
    }
    return (this._balloonGeos[k] = g);
  }
  *skyLife(reg) {
    // (r15, review S5 "the basket is a plain brown cube": the balloon's colour was its material's, so it dyed the basket, the
    //  sandbags and the pilot with the envelope. Now one plain material, and each of the five colours baked into a copy of the
    //  balloon's vertex colours on its unsaturated parts only (the envelope's white and cream gores, its band, skirt, tapes and
    //  frame): the wicker, the bags and the pilot keep their own. `_balloonGeo`.)
    this.balloonMats = [reg(new MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }))];
    this._balloonTints = TINTS.cloth.slice(0, 5).map((c) => new Color(c));
    this._balloonGeos = [];
    if (spent()) yield;
    yield* this._skyLife();
  }

  // ── 1 · Skyport Aurelia & the mesa ───────────────────────────────────
  *_mesa() {
    if (spent()) yield;

    const sc = this.sc.group('skyport'),
      rng = makeRng(11),
      track = this.track;
    if (spent()) yield;
    const c0 = this.feat('Cliffhanger', 0),
      c1 = this.feat('Cliffhanger', 1);
    if (spent()) yield;
    const W = 64;
    const off = (f, k) => [f.p.x - f.n.x * (W + 5) + f.t.x * k, f.p.z - f.n.z * (W + 5) + f.t.z * k];
    if (spent()) yield;
    const [ax, az] = off(c0, -170),
      [bx, bz] = off(c1, 190);
    if (spent()) yield;
    // (r13, the coordinator's item (a), "the mesa's broken edges at s 12960-13900: shards of plain brown slab": the Cliffhanger
    //  ridge was part of the mesa's island and ran 180 m past the north edge of that island's grid, so it stopped in a straight
    //  cut, a thin brown shell seen edge on as the road comes south; the plateau's south end was cut at the grid's edge too. The
    //  ridge is an island of its own now, its grid round all of it (and finer, 4 by 8 m: its walls were one facet each), the
    //  plateau's island is drawn round the plateau alone, and the ridge's walls stand on a talus of fallen rock (the apron below)
    //  and carry bedded sandstone, props/mesaedge.js.)
    const segs = [
      { ax, az, bx, bz, w: W, top: 132, talus: () => 1 },
      // (the plateau's north face, the Sky Ladder's, has a talus too: the floodlights that light the face at night stand on it)
      { ax: 0, az: 110, bx: 0, bz: -318, w: 205, top: 273.6, talus: (x, z) => smoothstep((z - 170) / 90) },
    ];
    yield;
    const heightOf = (list) => (x, z) => {
      let h = -8;
      for (const s of list) {
        const dx = s.bx - s.ax,
          dz = s.bz - s.az,
          l2 = dx * dx + dz * dz;
        const t = clamp(((x - s.ax) * dx + (z - s.az) * dz) / l2, 0, 1);
        const d = Math.hypot(x - (s.ax + dx * t), z - (s.az + dz * t));
        const ragged = (fbm3(x * 0.008, 3.3, z * 0.008, 4) - 0.5) * 60;
        const k = smoothstep((s.w - d + ragged) / 26);
        const top = s.top + (fbm3(x * 0.02, 9, z * 0.02, 3) - 0.5) * (s.top > 200 ? 1.2 : 14);
        h = Math.max(h, -8 + (top + 8) * k);
        // the talus: the rock that has fallen off the wall lies against its foot, 26 m up the wall and 40 m out from it, steep
        // at the top and spreading out into the sea, uneven with the blocks in it
        const tk = s.talus ? s.talus(x, z) : 0;
        if (tk > 0) {
          const q = clamp((s.w + ragged + 40 - d) / 40, 0, 1),
            lump = 0.8 + 0.4 * fbm3(x * 0.05, 1.7, z * 0.05, 2);
          h = Math.max(h, -8 + 34 * tk * lump * q ** 1.6);
        }
      }
      return h;
    };
    if (spent()) yield;
    yield;
    // THE SKY LADDER'S CLEFT (r13, SOLSTICE-H5). The land is kept under the road by a grid 16 m a cell that holds the ground
    // below the LOWEST road in each cell; where the road climbs the plateau's north face almost on end, the lowest road is the
    // foot of the climb at sea level, and the grid scooped a bowl 200 m across out of the whole north end of the plateau: the
    // "near-black flat face" at s 14400-14640 was the bowl's smooth back. Here the land is brought back up (`lift`) everywhere
    // but in a cleft as wide as the road and its tube, whose floor follows the road up the face.
    const plateauH = heightOf([segs[1]]),
      climb = [];
    for (let u = track.count - 240; u < track.count; u += 0.5) {
      const f = this.frame(u);
      if (f.p.z > 60) climb.push({ x: f.p.x, y: f.p.y, z: f.p.z, hw: f.hw });
    }
    const lift = (x, z, h) => {
      if (z < 70 || z > 520 || Math.abs(x) > 160) return h;
      let lim = Infinity;
      for (const q of climb) if (Math.abs(z - q.z) < 3 && Math.abs(x - q.x) < q.hw + 12) lim = Math.min(lim, q.y - 3);
      return Math.max(h, Math.min(plateauH(x, z), lim));
    };
    const mesa = this._island({
      cx: -40,
      cz: -102,
      rx: 360,
      rz: 425,
      res: 84, // (120 put the start line 6 % over in triangles: the grid sits under the grid stands; the coordinator, 13 December)
      biome: 'mesa',
      height: plateauH,
      lift,
      clearance: 1.25,
      flatTop: 273,
      maxH: 270,
      cast: true,
    });
    if (spent()) yield;
    {
      const r = segs[0],
        x0 = Math.min(r.ax, r.bx) - 160,
        x1 = Math.max(r.ax, r.bx) + 160,
        z0 = Math.min(r.az, r.bz) - 160,
        z1 = Math.max(r.az, r.bz) + 160;
      this.ridge = this._island({
        cx: (x0 + x1) / 2,
        cz: (z0 + z1) / 2,
        rx: (x1 - x0) / 2 / 1.12,
        rz: (z1 - z0) / 2 / 1.12,
        res: 110,
        biome: 'mesa',
        height: heightOf([r]),
        clearance: 1.25,
        maxH: 270,
        cast: true,
      });
      this.ridgeSeg = r;
    }
    if (spent()) yield;
    this.mesa = mesa;
    yield;

    // grandstands, pits, floodlights along the start straight
    const n = track.count;
    for (let u = 8; u < 150; u += 26) {
      if (spent(SL[0])) yield;
      const f = this.frame(u);
      for (const side of [1, -1]) {
        if (spent(SL[1])) yield;
        if (side < 0 && u > 34 && u < 90) continue; // pit lane side
        const x = f.p.x + f.r.x * side * (f.hw + 9),
          z = f.p.z + f.r.z * side * (f.hw + 9);
        const y = mesa.heightAt(x, z),
          ry = Math.atan2(-f.r.x * side, -f.r.z * side);
        this._stand('grandstand', x, y, z, ry);
        (this._startStands || (this._startStands = [])).push([x, y, z, ry]); // (for the light of their roof lamps on the crowd: `_crowdLamps`)
      }
    }
    if (spent()) yield;
    {
      const f = this.frame(62);
      const x = f.p.x - f.r.x * 46,
        z = f.p.z - f.r.z * 46;
      sc.add('pitbox', x, mesa.heightAt(x, z), z, Math.atan2(f.r.x, f.r.z));
      sc.add('ctower', x - f.r.x * 30 + f.t.x * 50, 273, z - f.r.z * 30 + f.t.z * 50, 0, 1.2);
      this._footAt(x, z, 26);
      this._footAt(x - f.r.x * 30 + f.t.x * 50, z - f.r.z * 30 + f.t.z * 50, 10);
    }
    if (spent()) yield;
    for (let u = 0; u < 160; u += 20) {
      if (spent(SL[39])) yield;
      for (const side of [1, -1]) {
        if (spent()) yield;
        const f = this.frame(u);
        const x = f.p.x + f.r.x * side * (f.hw + 4.5),
          z = f.p.z + f.r.z * side * (f.hw + 4.5);
        sc.add('floodlight', x, 273.5, z, Math.atan2(-f.r.x * side, -f.r.z * side));
      }
    }
    if (spent()) yield;
    for (let u = 4; u < 156; u += 6) {
      if (spent(SL[40])) yield;
      for (const side of [1, -1]) {
        if (spent()) yield;
        const f = this.frame(u);
        sc.add('flag', f.p.x + f.r.x * side * (f.hw + 2.6), 273.6, f.p.z + f.r.z * side * (f.hw + 2.6), this.wind, 1, rng.pick(TINTS.cloth));
      }
    }
    if (spent()) yield;
    for (let u = 10; u < 150; u += 14) {
      if (spent(SL[41])) yield;
      this._bunting(this.frame(u));
    }
    if (spent()) yield;
    {
      const f = this.frame(START_U);
      sc.addBasis('gantry', f.p.x, f.p.y, f.p.z, f.r, f.n, f.t, Math.max(1, f.hw / 9), 1, 1);
      this.startFrame = f;
    }
    // airship masts with docked ships (first, and their guys' anchors 36 m out are kept clear: houses and lamps were put down
    // under the guy wires, and a lamp and a billboard inside the lattice)
    for (let i = 0; i < 6; i++) {
      if (spent(SL[2])) yield;
      const a = (i / 6) * 6.283 + 0.4,
        x = Math.cos(a) * 150,
        z = -110 + Math.sin(a) * 170;
      if (mesa.heightAt(x, z) < 268 || !this.occ.free(x, z, 30, 270, 380)) continue;
      sc.add('mast', x, 273, z, 0, 1);
      this._footAt(x, z, 37);
      sc.add('airship', x + 14, 348, z + 30, a, 1, rng.pick(TINTS.cloth));
    }
    // the town on the plateau
    if (spent()) yield;
    yield* this._strewSteps(mesa, rng, 260, 'house', { min: 268, sc: [0.9, 1.5], r: 6, tints: TINTS.roof });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(mesa, rng, 46, 'block', { min: 268, sc: [0.6, 1.0], r: 16, height: 26 });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(mesa, rng, 260, 'cypress', { min: 100, sc: [0.9, 1.8] });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(mesa, rng, 140, 'tree', { min: 100, tints: TINTS.autumn });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(mesa, rng, 70, 'lamp', { min: 268, r: 1 });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(mesa, rng, 9, 'hangar', { min: 268, r: 24, height: 16 });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(mesa, rng, 12, 'billboard', { min: 268, r: 10, height: 18 });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(mesa, rng, 30, 'stall', { min: 268, r: 4 });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(mesa, rng, 10, 'tent', { min: 268, r: 14, sc: [0.7, 1.1], height: 26 });
    if (spent()) yield;
    yield;
    // spectators floating off the cliff edge by the Plunge and the Ladder
    if (spent()) yield;
    for (const [u, s] of [
      [170, 1],
      [185, -1],
      [205, 1],
    ]) {
      if (spent(SL[42])) yield;
      this._hover(u, s, 26, 6);
    }
    if (spent()) yield;
    yield;
    // the Sky Ladder's rungs (r13, SOL-R1)
    if (spent()) yield;
    this._ladderRungs();
    const lad = this.featU('Sky Ladder', 0.6);
    if (spent()) yield;
    this._hover(lad, 1, 34, 0);
    if (spent()) yield;
    this._hover(lad + 30, -1, 34, 0);
    if (spent()) yield;
    const vr = this.featU('Victory Roll', 0.5);
    if (spent()) yield;
    this._hover(vr, -1, 30, 2);
    if (spent()) yield;
    const ch = this.featU('Cliffhanger', 0.5);
    if (spent()) yield;
    for (const d of [-60, 0, 60]) {
      if (spent(SL[3])) yield;
      const f = this.frame(ch + d);
      const x = f.p.x + f.n.x * 46,
        z = f.p.z + f.n.z * 46;
      if (this.occ.free(x, z, 18, 30, 70)) this._stand('hoverstand', x, f.p.y + 2, z, Math.atan2(-f.n.x, -f.n.z));
    }
    if (spent()) yield;
    yield* this._ridgeEdge();
    if (spent()) yield;
    yield* this._plateauEdge();
  }
  /**
   * THE PLATEAU'S WALLS (r13, item (a) and SOLSTICE-H5: "the huge rock tower the road passes and then climbs is a near-black flat
   * face filling the frame at s 14400-14640"; by day "red sandstone with banding" but one facet a wall). Bedded sandstone over
   * the north face (the Sky Ladder's) and both flanks (seen from the Cliffhanger and the sea bridge), and at the foot of the
   * north face a row of floodlights on its talus, turned up at the face: a landmark lit at night. Their light is laid over
   * the face's skin after dark (`_faceLight`).
   */
  *_plateauEdge() {
    const sc = this.sc.group('skyport'),
      rng = makeRng(141),
      roadOn = (p, out) => {
        for (let d = 0; d <= 170; d += 6) if (this.roadNear(p.x + out.x * d, -1e4, 1e4, p.z + out.z * d, 22)) return true;
        return false;
      },
      line = (p0, along, out, len) => ({ p0, along, out, len, skip: (p) => roadOn(p, out) }),
      V = (x, z) => new Vector3(x, 0, z);
    if (spent()) yield;
    // the north face: its skin is kept, for the floodlights' light
    this._faceSkin = yield* mesaEdge(this, [line(V(-215, 420), V(1, 0), V(0, -1), 430)], {
      seed: 51,
      band: [18, 290],
      step: 4,
      reach: 190,
      shrubs: 24,
      rng,
      add: (p, x, y, z, ry, s) => {
        if (this.occ.free(x, z, 2, y, y + 3)) sc.add(p, x, y, z, ry, s, rng.pick([0x7a8a44, 0x8f9a52, 0x6f7d3e, 0x9a9a5a]));
      },
    });
    if (spent()) yield;
    // THE CLEFT'S WALLS (r14; docs/archive 4bg "the cleft's walls on the Sky Ladder"): the north face's skin stops short of the road's
    // slot, so the two walls of the cleft the road climbs (x = +-25, z 100-215, up to 270 m) were the land's bare grid, smooth
    // brown faces either side of the driver all the way up. The same bedded skin on each, laid along the road looking out at it.
    const rc = makeRng(571);
    this._cleftSkin = yield* mesaEdge(
      this,
      [-1, 1].map((sd) => ({ p0: V(0, 92), along: V(0, 1), out: V(sd, 0), len: 128 })), // (no `skip`: the road is the point)
      {
        seed: 57,
        band: [30, 290],
        step: 4,
        reach: 40,
        shrubs: 8,
        rng: rc,
        add: (p, x, y, z, ry, s) => {
          if (this.occ.free(x, z, 2, y, y + 3)) sc.add(p, x, y, z, ry, s, rc.pick([0x7a8a44, 0x8f9a52, 0x6f7d3e, 0x9a9a5a]));
        },
      },
    );
    if (spent()) yield;
    // (the flanks were skinned too, but that cost 4 % at the start line, which looks along the plateau: left out, r13)
    // THE PLATEAU'S SOUTH END (r15, docs/archive 4bh NOT DONE: "the red shapes at s 420-480": the road runs down this face to Lantern
    // Bay, and either side of it the face was the land's bare grid, big flat dark red facets at nightfall, seen below the road
    // and from the bay). The same bedded skin, on five lines round the end's half circle (centre 0, -318), each looking in at
    // the face from 300 m out; the stations whose look crosses the road are skipped. Pieces cast no shadow and go beyond 1.1 km.
    const rs = makeRng(613),
      arc = [];
    for (let i = 0; i < 5; i++) {
      const th = ((210 + i * 30) * Math.PI) / 180,
        d = V(Math.cos(th), Math.sin(th)),
        tg = V(-Math.sin(th), Math.cos(th)),
        half = 300 * Math.tan(Math.PI / 12);
      // (each side's lines look at a point 45 m to its own side of the road, so that their looks never cross it and are skipped)
      const cx = i === 2 ? 0 : Math.sign(d.x) * 45;
      arc.push(line(V(cx + d.x * 300 - tg.x * half, -318 + d.z * 300 - tg.z * half), tg, d.clone().multiplyScalar(-1), 2 * half));
    }
    // THE HOLLOW UNDER THE ROAD'S DESCENT (r16; docs/archive 4bi NOT DONE: "the hollow each side of the road's descent is still flat dark
    // red land"). The road flies down the end's middle 100-120 m over a bowl in the face some 220 m across, and that bowl's face
    // leans at about 44 degrees: just under the 45 that cliffSkin counts as a wall (3 m up in 3 m), so every station looking at it
    // found no wall, and the middle line's stations near the road were skipped besides. One more line across the bowl from the
    // bay, looking north up it, counting 33 degrees and more as a wall, right under the road too (the deck is 100 m over it), and
    // stopping its beds 40 m under the deck where the face climbs up to meet the road.
    arc.push({
      p0: V(-118, -560),
      along: V(1, 0),
      out: V(0, 1),
      len: 236, // (r16b: the diagonal line left of the road seen from the bay is the land's own spur at the bowl's rim, the beds
      //  running over it; laying this line 64 m wider changed nothing there and cost a piece)
      steep: 2,
      band: [5, 228],
      reach: 250,
    });
    this._southSkin = yield* mesaEdge(this, arc, {
      seed: 63,
      band: [18, 272],
      step: 4,
      reach: 200,
      shrubs: 16,
      rng: rs,
      add: (p, x, y, z, ry, s) => {
        if (this.occ.free(x, z, 2, y, y + 3)) sc.add(p, x, y, z, ry, s, rs.pick([0x7a8a44, 0x8f9a52, 0x6f7d3e, 0x9a9a5a]));
      },
    });
    if (spent()) yield;
    if (spent()) yield;
    // the floodlights at the north face's foot, on its talus, each turned up at the face 140 m over it
    this._faceLamps = [];
    for (let x = -165; x <= 165; x += 30) {
      if (spent()) yield;
      if (Math.abs(x) < 24) continue; // (the road's slot up the face)
      let z = 430;
      while (z > 200 && this.mesa.heightAt(x, z) < 22) z -= 1.5;
      if (z <= 200) continue;
      let zf = z;
      while (zf > 150 && this.mesa.heightAt(x, zf) < 120) zf -= 2;
      const lz = z + 7,
        ly = this.mesa.heightAt(x, lz);
      if (ly < 2 || !this.occ.free(x, lz, 3, ly, ly + 4)) continue;
      const ry = Math.atan2(0, zf - lz); // (the lamp's front, +z, turned to the face)
      sc.add('cliffwash', x, ly, lz, ry, 1);
      const H = [x, ly + 1.6, lz - 0.6],
        T = [x, 150, zf],
        D = [T[0] - H[0], T[1] - H[1], T[2] - H[2]],
        dl = Math.hypot(...D);
      this._faceLamps.push({ H, D: D.map((v) => v / dl) });
    }
  }
  /**
   * THE START STANDS' ROOF LAMPS ON THEIR TIERS, after dark (16 December, with `_crowdLamps`): the crowd under the lamps was lit and
   * the concrete it stands on was black, figures like cut-outs on nothing. The same light, laid on the treads and the risers of
   * every tier of the ten grandstands of the start straight as a skin added to what is under it (as `_canyonLight`): one draw,
   * about 7000 triangles, nothing by day (`onPreset`). By the same law as the crowd's: brightest under each of the six lamps and
   * on the front rows, two thirds of that at the back.
   */
  _standLight(reg) {
    const S = this._startStands;
    if (!S || !S.length) return;
    const WARM = [1.0, 0.86, 0.68],
      pos = [],
      col = [],
      I = (x, z) => (0.8 + 0.2 * Math.cos((Math.PI * (x - 4)) / 4)) * (1 - 0.38 * clamp(-z / 16, 0, 1));
    for (const [px, py, pz, ry] of S) {
      const c = Math.cos(ry),
        sn = Math.sin(ry),
        put = (x, y, z, k) => {
          pos.push(px + x * c + z * sn, py + y, pz - x * sn + z * c);
          const v = I(x, z) * k;
          col.push(WARM[0] * v, WARM[1] * v, WARM[2] * v);
        },
        quad = (a, b, cc, d) => {
          for (const V of [a, b, cc, a, cc, d]) put(...V);
        };
      for (let i = 0; i < 8; i++) {
        const top = (i + 1) * 1.2 + 0.02,
          z0 = -i * 2.2 - 1.1,
          z1 = -i * 2.2 + 1.1;
        for (let x = -22; x < 22; x += 2) {
          // the tread, and (above the first, which the parapet hides) the riser facing the lamps
          quad([x, top, z1, 1], [x + 2, top, z1, 1], [x + 2, top, z0, 1], [x, top, z0, 1]);
          if (i) quad([x, i * 1.2, z1 + 0.02, 0.6], [x + 2, i * 1.2, z1 + 0.02, 0.6], [x + 2, top, z1 + 0.02, 0.6], [x, top, z1 + 0.02, 0.6]);
        }
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
    g.computeBoundingSphere();
    const mat = reg(
      new MeshBasicMaterial({
        color: new Color().setScalar(STAND_TREAD),
        vertexColors: true,
        blending: AdditiveBlending,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        fog: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -4,
        toneMapped: false,
      }),
    );
    const m = new Mesh(g, mat);
    m.matrixAutoUpdate = false;
    m.renderOrder = 3;
    m.visible = !!(this.ctx.preset || {}).night;
    this.group.add(m);
    this._standLit = m;
  }
  /**
   * LANTERN BAY'S SMALL LIGHTS, SEEN FROM AFAR (16 December). The owner, coming down The Plunge: "the old build has lots of little
   * lights in the water you could see on the way down making it look very interesting .. the current build it feels less lit in
   * comparison.. more empty". The lights are there: the lamps on the piers, the lanterns at the huts' doors and their windows, the
   * boats' wheelhouses, masthead and side lamps, the street lamps of the shores. But each is a box of glow a few tenths of a metre
   * across, and from the top of The Plunge (300 m to 900 m off) that is under a pixel: it blinks or is not drawn. So every light
   * of those props within 900 m of the bay's middle is also a point of light at least two pixels across, warm or in its own
   * colour, and, over water, its reflection: a streak straight down from it in the water, as a lamp's is. Faded in from 110 m out
   * (nearer, the lamp itself is seen) and out by 3 km. ONE draw for all of them; nothing by day (`onPreset`).
   */
  _bayLights() {
    const c = this.bayCentre;
    if (!c) return;
    const KINDS = new Set(['pier', 'huts', 'boat', 'lamp', 'junk', 'lighthouse', 'buoy']),
      R = 900,
      // (each prop's lights, once: its glow boxes clustered into the lamps they make, the middle and the colour of each)
      spots = {},
      lightsOf = (k) => {
        if (spots[k]) return spots[k];
        const g = this.props[k] && this.props[k].glow,
          out = (spots[k] = []);
        if (!g) return out;
        const P = g.attributes.position.array,
          C = g.attributes.color && g.attributes.color.array,
          cl = new Map();
        // (by squares of 2 m: a lamp's glass, a window, a lantern are each one point; a long strip of light is a few)
        for (let i = 0; i < P.length; i += 3) {
          const key = Math.floor(P[i] / 2) + ',' + Math.floor(P[i + 1] / 2) + ',' + Math.floor(P[i + 2] / 2);
          let q = cl.get(key);
          if (!q) cl.set(key, (q = { x: 0, y: 0, z: 0, r: 0, g: 0, b: 0, n: 0 }));
          q.x += P[i];
          q.y += P[i + 1];
          q.z += P[i + 2];
          if (C) {
            q.r += Math.abs(C[i]);
            q.g += Math.abs(C[i + 1]);
            q.b += Math.abs(C[i + 2]);
          }
          q.n++;
        }
        for (const q of cl.values()) {
          const r = C ? q.r / q.n : 2.4,
            gg = C ? q.g / q.n : 1.5,
            b = C ? q.b / q.n : 0.6,
            m = Math.max(r, gg, b, 1e-3);
          out.push([q.x / q.n, q.y / q.n, q.z / q.n, r / m, gg / m, b / m]);
        }
        return out;
      },
      pos = [],
      col = [],
      refl = [],
      v = new Vector3(),
      M = new Matrix4();
    for (const b of this.sc.batches.values()) {
      if (!KINDS.has(b.prop)) continue;
      const L = lightsOf(b.prop);
      if (!L.length) continue;
      for (let i = 0; i < b.mats.length; i += 16) {
        if (Math.hypot(b.mats[i + 12] - c.x, b.mats[i + 14] - c.z) > R) continue;
        M.fromArray(b.mats, i);
        for (const l of L) {
          v.set(l[0], l[1], l[2]).applyMatrix4(M);
          if (v.y < 0.3) continue;
          const wet = this.groundAt(v.x, v.z, -1e9) < -0.8;
          for (const k of wet ? [0, 1] : [0]) {
            pos.push(v.x, v.y, v.z);
            col.push(l[3], l[4], l[5]);
            refl.push(k);
          }
        }
      }
    }
    if (!pos.length) return;
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
    g.setAttribute('refl', new BufferAttribute(new Float32Array(refl), 1));
    g.computeBoundingSphere();
    const mat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uPxK: PX },
      vertexShader: `attribute vec3 color; attribute float refl; uniform float uPxK; varying vec3 vC; varying float vA, vR;
        void main() {
          vec3 p = position;
          // (a reflection: drawn where the lamp's mirror image is, below the water, at the depth of the water's surface under the
          //  lamp, so the sea does not hide it and the land in front still does)
          vec4 at = viewMatrix * vec4(p.x, refl > 0.5 ? 0.05 : p.y, p.z, 1.0);
          vec4 mv = viewMatrix * vec4(p.x, refl > 0.5 ? -p.y : p.y, p.z, 1.0);
          float d = -at.z;
          vA = smoothstep(110.0, 220.0, d) * (1.0 - smoothstep(2200.0, 3000.0, d)) * (refl > 0.5 ? 0.42 : 1.0);
          vC = color; vR = refl;
          gl_PointSize = clamp(1500.0 / max(d, 1.0), 4.0, 12.0) * (refl > 0.5 ? 2.2 : 1.0) * uPxK;
          vec4 cp = projectionMatrix * mv, ca = projectionMatrix * at;
          gl_Position = vec4(cp.xy, ca.z / max(ca.w, 1e-4) * cp.w, cp.w);
          if (vA < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        }`,
      fragmentShader: `precision highp float; varying vec3 vC; varying float vA, vR;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          // (a lamp: a round point; its reflection: a streak, narrow and long, broken by the ripples)
          float a = vR > 0.5 ? exp(-c.x * c.x * 90.0) * smoothstep(0.5, 0.1, abs(c.y)) * (0.75 + 0.25 * sin(c.y * 40.0)) : smoothstep(0.5, 0.0, length(c));
          a *= vA;
          if (a < 0.003) discard;
          // (and a hard bright core in the middle of a lamp, so that even at four pixels it reads as a point of light)
          float core = vR > 0.5 ? 0.0 : smoothstep(0.22, 0.0, length(c)) * vA;
          gl_FragColor = vec4(vC * (2.4 * a * a + 3.0 * core), a);
        }`,
    });
    const pts = new Points(g, mat);
    pts.frustumCulled = false;
    pts.matrixAutoUpdate = false;
    pts.renderOrder = 5;
    pts.visible = !!(this.ctx.preset || {}).night;
    this.group.add(pts);
    this._bayLit = pts;
    this.stats.bayLights = pos.length;
  }
  /**
   * AN AIRLINER, HIGH OVER THE CIRCUIT (16 December). The owner, from 1322 m up at Carnival Point: "the planes in the sky look awful
   * and seem to haver a front cone just floating fully disconnected". The prop `liner` (world/Props.js) lays the kit's `cyl`, which
   * stands on its foot, along the craft as if it were centred: its fuselage ran from 0 to 60 m and its nose cone hung 4.5 m clear
   * of the far end. Not that prop's fault to mend from here (it is shared); this circuit's airliners are built here, joined: a
   * fuselage centred on the craft with its nose and its tail cone on its ends, wings and engines a little ahead of the middle,
   * the tailplane and the fin on the tail. And at nightfall an airliner is seen by ITS LIGHTS: red on the left wing tip, green on
   * the right, white on the tail, a red beacon flashing above and below, white strobes on the tips, and the cabin windows, warm,
   * in a row down each side; points that keep at least three pixels however high it flies. One draw for its body and one for
   * its lights (`mover` still moves it). Its trails as they were.
   */
  _airliner(mover, fn) {
    if (!this._linerGeo) {
      const s = new Geo(),
        BODY = [0.78, 0.8, 0.84],
        WING = [0.62, 0.64, 0.68],
        TAIL = [0.72, 0.2, 0.12];
      s.add(new CylinderGeometry(3, 3, 60, 14, 1, true), BODY, 0, 0, 0, Math.PI / 2, 0, 0); // (z -30 to 30: +z is the tail)
      s.add(new SphereGeometry(3, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), BODY, 0, 0, -30, -Math.PI / 2, 0, 0, 1, 2.4, 1); // (the nose, rounded, -30 to -37)
      s.add(new ConeGeometry(3, 12, 14, 1, true), BODY, 0, 0, 36, Math.PI / 2, 0, 0); // (the tail cone, 30 to 42)
      // (the wings swept back from the root, each its own panel)
      for (const k of [-1, 1]) s.add(new BoxGeometry(30, 0.7, 8), WING, k * 16, -1.6, 4, 0, -k * 0.42, 0);
      for (const x of [-11, 11]) {
        s.add(new CylinderGeometry(1.5, 1.3, 7, 10), WING, x, -3.6, -5, Math.PI / 2, 0, 0);
        s.add(new BoxGeometry(0.5, 1.6, 4), WING, x, -2.4, -3.5);
      }
      s.add(new BoxGeometry(22, 0.6, 6), WING, 0, 1.2, 35);
      s.add(new BoxGeometry(0.8, 10, 8), TAIL, 0, 6.5, 35, 0.3, 0, 0);
      this._linerGeo = s.build();
      // the lights: [x, y, z, r, g, b, kind] (kind 0 steady, 1 the beacon's slow flash, 2 the strobes' double flash, 3 a window)
      const L = [
        [-30, -1.6, 10.5, 1.0, 0.08, 0.05, 0],
        [30, -1.6, 10.5, 0.1, 1.0, 0.35, 0],
        [0, 1.5, 42.5, 1.0, 1.0, 0.95, 0],
        [0, 3.2, -4, 1.0, 0.1, 0.05, 1],
        [0, -3.2, -4, 1.0, 0.1, 0.05, 1],
        [-30.2, -1.6, 11.5, 1.0, 1.0, 1.0, 2],
        [30.2, -1.6, 11.5, 1.0, 1.0, 1.0, 2],
      ];
      for (let z = -24; z <= 24; z += 3) for (const x of [-3.05, 3.05]) L.push([x, 0.9, z, 1.0, 0.72, 0.4, 3]);
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(L.flatMap((l) => l.slice(0, 3))), 3));
      g.setAttribute('color', new BufferAttribute(new Float32Array(L.flatMap((l) => l.slice(3, 6))), 3));
      g.setAttribute('kind', new BufferAttribute(new Float32Array(L.map((l) => l[6])), 1));
      g.boundingSphere = new Sphere(new Vector3(0, 0, 0), 60);
      const uTime = { value: 0 };
      this.timeUniforms.push(uTime);
      this._linerLights = new Points(
        g,
        new ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: AdditiveBlending,
          uniforms: { uPxK: PX, uTime, uNight: { value: 1 } },
          vertexShader: `attribute vec3 color; attribute float kind; uniform float uTime, uPxK, uNight; varying vec3 vC; varying float vA;
            void main() {
              vec4 mv = modelViewMatrix * vec4(position, 1.0);
              float d = -mv.z, on = 1.0, t = uTime + position.x * 0.0;
              if (kind > 0.5 && kind < 1.5) on = step(fract(t * 0.8), 0.12);
              else if (kind > 1.5 && kind < 2.5) { float f = fract(t * 0.7); on = step(f, 0.04) + step(0.1, f) * step(f, 0.14); }
              vC = color * (kind > 2.5 ? 0.55 : 1.0);
              vA = on * mix(0.25, 1.0, uNight) * (kind > 2.5 ? smoothstep(9000.0, 2500.0, d) : 1.0);
              gl_PointSize = clamp((kind > 2.5 ? 260.0 : 900.0) / max(d, 1.0) * 6.0, kind > 2.5 ? 1.5 : 3.0, 14.0) * uPxK;
              gl_Position = projectionMatrix * mv;
              if (vA < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            }`,
          fragmentShader: `precision highp float; varying vec3 vC; varying float vA;
            void main() { float r = length(gl_PointCoord - 0.5), a = smoothstep(0.5, 0.0, r) * vA; if (a < 0.003) discard;
              gl_FragColor = vec4(vC * (2.2 * a * a + 2.4 * smoothstep(0.2, 0.0, r) * vA), a); }`,
        }),
      );
      this._linerLights.frustumCulled = false;
    }
    const grp = new Group(),
      m = new Mesh(this._linerGeo, this.propMat);
    m.castShadow = false;
    grp.add(m);
    const lights = new Points(this._linerLights.geometry, this._linerLights.material);
    lights.frustumCulled = false;
    grp.add(lights);
    this.group.add(grp);
    this.movers.push({ grp, fn });
    void mover;
    return grp;
  }
  /**
   * THE START STRAIGHT'S FLOODLIGHTS ON ITS ROAD, after dark (16 December). Sixteen lighting pylons stand along the grid, both sides
   * every 40 m (`_mesa`), their heads tipped down at the road, and they lit nothing: with the road's own fill taken down at night
   * (WORLD.look.roadSpill) the grid under them was dark. Their light, laid on the road as a skin added to it (as `_canyonLight`):
   * each head 28 m up throws a cone at the middle of the road, cool white against the stands' warm lamps, brightest under the
   * pylons and falling off between them. One draw, about 4000 triangles, nothing by day (`onPreset`).
   */
  _gridLight(reg) {
    const t = this.track,
      COOL = [0.82, 0.9, 1.0],
      K = GRID_FLOOD,
      L = [],
      p = new Vector3(),
      n = new Vector3();
    for (let u = 0; u < 160; u += 20)
      for (const side of [1, -1]) {
        const f = this.frame(u),
          bx = f.p.x + f.r.x * side * (f.hw + 4.5),
          bz = f.p.z + f.r.z * side * (f.hw + 4.5),
          H = [bx - f.r.x * side, 273.5 + 28, bz - f.r.z * side],
          A = [f.p.x + f.r.x * side * f.hw * 0.15, f.p.y, f.p.z + f.r.z * side * f.hw * 0.15],
          D = [A[0] - H[0], A[1] - H[1], A[2] - H[2]],
          dl = Math.hypot(...D);
        L.push({ H, D: D.map((v) => v / dl) });
      }
    const light = (x, y, z) => {
        let I = 0;
        for (const l of L) {
          const lx = x - l.H[0],
            ly = y - l.H[1],
            lz = z - l.H[2],
            d = Math.hypot(lx, ly, lz),
            c = (lx * l.D[0] + ly * l.D[1] + lz * l.D[2]) / d,
            beam = smoothstep((c - 0.93) / 0.045);
          I += (beam * Math.max(0, -ly / d)) / (1 + (d / 30) ** 2);
        }
        return Math.min(1.4, I);
      },
      NA = 12,
      rows = [],
      pos = [],
      col = [];
    for (let u = -14; u <= 176; u += 1) {
      const i = wrap(Math.round(u), t.count),
        w = t.halfWidth[i],
        row = [];
      for (let k = 0; k <= NA; k++) {
        sectionPoint(t, i, -w + (2 * w * k) / NA, 0.05, p, n);
        const I = light(p.x, p.y, p.z) * K;
        row.push([p.x, p.y, p.z, COOL[0] * I, COOL[1] * I, COOL[2] * I]);
      }
      rows.push(row);
    }
    for (let r = 0; r + 1 < rows.length; r++)
      for (let k = 0; k < NA; k++) {
        const a = rows[r][k],
          b = rows[r][k + 1],
          c = rows[r + 1][k + 1],
          d = rows[r + 1][k];
        if (a[3] + b[3] + c[3] + d[3] < 0.002) continue;
        for (const V of [a, b, c, a, c, d]) {
          pos.push(V[0], V[1], V[2]);
          col.push(V[3], V[4], V[5]);
        }
      }
    if (!pos.length) return;
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
    g.computeBoundingSphere();
    const m = new Mesh(
      g,
      reg(
        new MeshBasicMaterial({
          vertexColors: true,
          blending: AdditiveBlending,
          transparent: true,
          depthWrite: false,
          fog: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -4,
          toneMapped: false,
        }),
      ),
    );
    m.matrixAutoUpdate = false;
    m.renderOrder = 3;
    m.visible = !!(this.ctx.preset || {}).night;
    this.group.add(m);
    this._gridLit = m;
  }
  /** The north face's floodlights' light, after dark: an additive copy of the lit part of its skin (as `_canyonLight`). */
  _faceLight(reg) {
    const L = this._faceLamps,
      lods = this._faceSkin;
    if (!L || !L.length || !lods) return;
    const WARM = [1.0, 0.62, 0.3],
      light = (x, y, z, nx, ny, nz) => {
        let I = 0;
        for (const l of L) {
          const lx = l.H[0] - x,
            ly = l.H[1] - y,
            lz = l.H[2] - z,
            d = Math.hypot(lx, ly, lz);
          if (d < 0.5 || d > 260) continue;
          const face = Math.max(0, (nx * lx + ny * ly + nz * lz) / d),
            c = -(l.D[0] * lx + l.D[1] * ly + l.D[2] * lz) / d,
            beam = smoothstep((c - 0.935) / 0.05);
          I += (face * 0.4 + 0.6 * Math.sqrt(face)) * ((1.6 * beam) / (1 + (d / 110) ** 2) + 0.15 / (1 + (d / 12) ** 2));
        }
        return Math.min(1.2, I);
      },
      pos = [],
      col = [];
    for (const lod of lods) {
      const m = lod.levels[0].object,
        G = m.geometry,
        P = G.attributes.position.array,
        N = G.attributes.normal.array,
        C = G.attributes.color.array,
        idx = G.index.array,
        o = lod.position,
        I = new Float32Array(P.length / 3);
      for (let v = 0; v < I.length; v++) I[v] = light(P[v * 3] + o.x, P[v * 3 + 1] + o.y, P[v * 3 + 2] + o.z, N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) * 0.55;
      for (let f = 0; f < idx.length; f += 3) {
        const a = idx[f],
          b = idx[f + 1],
          c = idx[f + 2];
        if (I[a] + I[b] + I[c] < 0.012) continue;
        for (const v of [a, b, c]) {
          pos.push(P[v * 3] + o.x + N[v * 3] * 0.2, P[v * 3 + 1] + o.y + N[v * 3 + 1] * 0.2, P[v * 3 + 2] + o.z + N[v * 3 + 2] * 0.2);
          col.push(C[v * 3] * WARM[0] * I[v], C[v * 3 + 1] * WARM[1] * I[v], C[v * 3 + 2] * WARM[2] * I[v]);
        }
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
    g.computeBoundingSphere();
    const mat = reg(
      new MeshBasicMaterial({
        vertexColors: true,
        blending: AdditiveBlending,
        transparent: true,
        depthWrite: false,
        fog: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -4,
        toneMapped: false,
      }),
    );
    const m = new Mesh(g, mat);
    m.matrixAutoUpdate = false;
    m.renderOrder = 3;
    m.visible = !!(this.ctx.preset || {}).night;
    this.group.add(m);
    this._faceLit = m;
    this.stats.faceLight = pos.length / 9;
  }
  /**
   * THE CLIFFHANGER RIDGE'S EDGES (r13, item (a)): bedded sandstone over its walls (props/mesaedge.js) on every side but the
   * stretch the road rides along, a talus of fallen blocks at its foot, shrubs on its ledges, trees on its top.
   */
  *_ridgeEdge() {
    const r = this.ridgeSeg,
      isl = this.ridge,
      sc = this.sc.group('skyport'),
      rng = makeRng(131);
    if (!r || !isl) return;
    const A = new Vector3(r.ax, 0, r.az),
      B = new Vector3(r.bx, 0, r.bz),
      len = A.distanceTo(B),
      t = B.clone().sub(A).normalize(),
      m = new Vector3(-t.z, 0, t.x),
      W = r.w,
      // (a station whose look into the wall crosses a road is left out: the road rides the west wall, and the land is cut away
      //  under it; the skin goes back into the land either side of the gap)
      roadOn = (p, out) => {
        for (let d = 0; d <= 160; d += 6) if (this.roadNear(p.x + out.x * d, -1e4, 1e4, p.z + out.z * d, 22)) return true;
        return false;
      },
      line = (p0, along, out, L) => ({ p0, along, out, len: L, skip: (p) => roadOn(p, out) }),
      side = (k) => line(A.clone().addScaledVector(m, k * (W + 85)), t.clone(), m.clone().multiplyScalar(-k), len),
      end = (P, k) => {
        const half = 0.8 * (W + 30);
        return line(
          P.clone()
            .addScaledVector(t, k * (W + 85))
            .addScaledVector(m, -half),
          m.clone(),
          t.clone().multiplyScalar(-k),
          2 * half,
        );
      };
    if (spent()) yield;
    yield* mesaEdge(this, [side(1), side(-1), end(A, -1), end(B, 1)], {
      seed: 21,
      band: [16, 150],
      step: 4,
      reach: 170,
      shrubs: 46,
      rng,
      add: (p, x, y, z, ry, s) => {
        if (this.occ.free(x, z, 2, y, y + 3)) sc.add(p, x, y, z, ry, s, rng.pick([0x7a8a44, 0x8f9a52, 0x6f7d3e, 0x9a9a5a]));
      },
    });
    if (spent()) yield;
    // the talus: blocks fallen off the wall lying on the apron of scree at its foot, the big ones nearer the wall
    for (let i = 0, placed = 0; i < 1600 && placed < 150; i++) {
      if (spent()) yield;
      const u = rng.range(-0.15, 1.15) * len,
        k = rng() < 0.5 ? -1 : 1,
        x0 = A.x + t.x * u + m.x * k * W,
        z0 = A.z + t.z * u + m.z * k * W;
      // out from the wall's foot (the land's own edge is ragged: look along the line for the foot)
      let d = 0;
      while (d < 70 && isl.heightAt(x0 + m.x * k * d, z0 + m.z * k * d) > 26) d += 2;
      const out = d + rng() ** 1.5 * 34,
        x = x0 + m.x * k * out,
        z = z0 + m.z * k * out,
        y = isl.heightAt(x, z);
      if (y < -1.5 || y > 27) continue;
      const big = out - d < 12 && rng() < 0.6,
        s = big ? rng.range(0.35, 0.7) : rng.range(0.5, 1.3);
      if (!this.occ.free(x, z, big ? 7 * s : 4 * s, y - 2, y + 8 * s)) continue;
      if (big) sc.add('taluslump', x, y - 1.2 * s, z, rng() * 6.283, s);
      else sc.add('talusrubble', x, y - 0.3 * s, z, rng() * 6.283, s);
      placed++;
    }
    if (spent()) yield;
    yield* this._strewSteps(isl, rng, 34, 'cypress', { min: 110, sc: [0.9, 1.6] });
    if (spent()) yield;
    yield* this._strewSteps(isl, rng, 22, 'tree', { min: 110, tints: TINTS.autumn });
  }

  // ── 2 · Lantern Bay ──────────────────────────────────────────────────
  *_bay() {
    const sc = this.sc.group('bay'),
      rng = makeRng(22);
    if (spent()) yield;
    const c = this.feat('Solar Crown', 0.5).p;
    if (spent()) yield;
    const a = this.feat('The Plunge', 1).p;
    if (spent()) yield;
    const cx = (c.x + a.x) / 2,
      cz = (c.z + a.z) / 2 - 60;
    if (spent()) yield;
    this.bayCentre = new Vector3(cx, 0, cz);
    if (spent()) yield;
    yield;
    const D = this.density;
    const ring = (n, r0, r1, fn) => {
      for (let i = 0; i < n * D; i++) {
        const an = rng() * 6.283,
          r = r0 + (r1 - r0) * Math.sqrt(rng());
        fn(cx + Math.cos(an) * r * 0.8, cz + Math.sin(an) * r * 1.25, an);
      }
    };
    if (spent()) yield;
    // (r13, SOL-G15: the huts, the piers, the moored boats and the lamps on piles were strewn at random over the whole bay, and
    //  from the climb it read as confetti ("hundreds of small boats, planks and wreck pieces pointing every which way"). They
    //  are laid out as harbours along the shores now, in `_harbours`, once every island of the bay is raised. The random
    //  numbers they took here are still drawn, exactly as before, so the junks, buoys and sea stacks after them stay put.)
    ring(70, 60, 430, (x, z) => {
      if (this.occ.free(x, z, 16, -2, 14)) rng.pick(TINTS.roof, rng() * 6.283, rng.range(0.9, 1.3));
    });
    if (spent()) yield;
    yield;
    ring(46, 60, 420, (x, z) => this.occ.free(x, z, 22, -2, 10) && rng());
    if (spent()) yield;
    yield;
    ring(170, 40, 620, (x, z) => {
      if (this.occ.free(x, z, 8, -2, 14)) rng.pick(TINTS.hull, rng(), rng.range(0.8, 1.5));
    });
    if (spent()) yield;
    yield;
    ring(12, 200, 640, (x, z) => {
      if (this.occ.free(x, z, 22, -2, 36)) {
        // (on the wind too, as the open-sea traffic: r13 round 2)
        const h = rng();
        sc.add('junk', x, 0, z, (this.wind || 0) + (h < 0.5 ? 1.35 : -1.35) + (((h * 2) % 1) - 0.5) * 0.35, rng.range(1, 1.5));
      }
    });
    if (spent()) yield;
    yield;
    ring(40, 100, 700, (x, z) => sc.add('buoy', x, 0, z, 0, 1.2));
    if (spent()) yield;
    yield;
    ring(120, 60, 430, () => {});
    if (spent()) yield;
    yield;
    ring(9, 330, 620, (x, z, an) => {
      if (this.occ.free(x, z, 30, -5, 60)) {
        const s = rng.range(1, 2.2);
        sc.add('seastack', x, -4, z, an, s);
        // (they stand ON the green cap, which is a lens nine wide and three thick about y = 30: they used to be put six metres
        //  down in the rock, and where a tree is well inside a rock the rock is the one taken out (world/Declash.js): one
        //  stack went, and left four palms standing fifty-eight metres up in the air)
        for (let k = 0; k < 4; k++) {
          // (within the middle half of the cap, and rooted well into it: the cap is a faceted lens, thin at its rim, and three
          //  palms near the rim still stood clear of it)
          const px = rng.range(-6, 6) * 0.7,
            pz = rng.range(-6, 6) * 0.7;
          sc.add('palm', x + px * s, 31.2 * s - 1.5, z + pz * s, rng() * 6, 1.2);
        }
      }
    });
    if (spent()) yield;
    yield;
    {
      const x = cx - 380,
        z = cz + 260;
      if (this.occ.free(x, z, 30, -5, 90)) {
        sc.add('seastack', x, -6, z, 1, 1.6);
        sc.add('lighthouse', x, 38, z, 0, 1.2);
      }
    }
    // the Crown's pylons and stays (r13, SOL-R1)
    if (spent()) yield;
    this._crownStays(sc);
    // floating stands around the Crown
    if (spent()) yield;
    const u0 = this.featU('Solar Crown', 0),
      u1 = this.featU('Solar Crown', 1);
    if (spent()) yield;
    for (const t of [0.12, 0.3, 0.7, 0.88]) {
      if (spent(SL[43])) yield;
      this._hover(u0 + (u1 - u0) * t, t < 0.5 ? -1 : 1, 44, 0);
    }
    if (spent()) yield;
    yield;
    this._hover(this.featU('The Plunge', 1) + 30, 1, 26, 4);
    if (spent()) yield;
    this._hover(this.featU('The Plunge', 1) + 50, -1, 26, 4);
    if (spent()) yield;
    yield;
  }

  // ── 3 · Terrace Hills & Echo Gorge ───────────────────────────────────
  *_hills() {
    const sc = this.sc.group('hills'),
      rng = makeRng(33);
    if (spent()) yield;
    const h0 = this.feat('Triple Helix', 0.45).p,
      gap = this.feat('Skipping Stone', 0.5);
    if (spent()) yield;
    const cx = (h0.x + gap.p.x) / 2 - 40,
      cz = (h0.z + gap.p.z) / 2 - 30;
    if (spent()) yield;
    const base = hillsHeight(4.2, 185, 10);
    if (spent()) yield;
    const height = (x, z, r) => {
      let h = base(x, z, r);
      // Echo Gorge: a river cut right under the jump
      const d = (x - gap.p.x) * gap.t.x + (z - gap.p.z) * gap.t.z,
        l = (x - gap.p.x) * gap.r.x + (z - gap.p.z) * gap.r.z;
      const g = Math.exp(-(d * d) / (70 * 70)) * smoothstep((520 - Math.abs(l)) / 200);
      return h * (1 - g) + -3 * g;
    };
    if (spent()) yield;
    yield;
    const isl = this._island({
      cx,
      cz,
      rx: 690,
      rz: 430,
      res: 128,
      biome: 'hills',
      height,
      clearance: 5,
      terrace: 9,
      maxH: 170,
      cast: true,
      key: 'hills',
      rank: 1,
    });
    if (spent()) yield;
    this.hills = isl;
    yield;
    yield* this._strewSteps(isl, rng, 1100, 'cypress', { min: 6, sc: [0.8, 2.2] });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 700, 'tree', { min: 5, sc: [0.8, 1.9], tints: TINTS.autumn });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 300, 'bush', { min: 4, tints: TINTS.leaf });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 240, 'house', { min: 8, max: 120, sc: [0.9, 1.4], r: 6, slopeMax: 4, flat: 1, tints: TINTS.roof });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 22, 'barn', { min: 8, max: 110, r: 12, slopeMax: 4, flat: 1, height: 14 });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 26, 'windmill', { min: 40, sc: [1.2, 2.4], r: 8, height: 26 });
    if (spent()) yield;
    yield;
    // (r14, issues SOLSTICE-H16: through the Triple Helix the driver hangs head down and the meadow under it fills half the
    //  view, "one flat uniform bright-green ground plane with a single shadow shape". Their own dice, so that nothing strewn
    //  after them moves.)
    {
      const hf = featureOf(this.track, 'Triple Helix');
      if (hf) {
        let hx = 0,
          hz = 0,
          hn = 0;
        for (let u = hf.u0; u <= hf.u1; u += 10, hn++) {
          const fr = this.frame(u);
          hx += fr.p.x;
          hz += fr.p.z;
        }
        // (the trees already stand round it: what is bare is the meadow right under the coils, where the road clears the
        //  grass by 12 to 20 m and nothing tall may stand. So low things: bushes and stones, `height` small enough to pass
        //  under the road.)
        const sub = Object.assign(Object.create(isl), { cx: hx / hn, cz: hz / hn, rx: 85, rz: 85, rect: false }),
          r2 = makeRng(1414);
        yield* this._strewSteps(sub, r2, 70, 'bush', { min: 4, tints: TINTS.leaf, r: 2, height: 4, sc: [0.8, 1.6] });
        yield* this._strewSteps(sub, r2, 26, 'rock', { min: 3, r: 2, height: 3, sc: [0.5, 1.4] });
      }
    }
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 90, 'rock', { min: 2, sc: [0.6, 2.4] });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 14, 'spire', { min: 20, sc: [0.7, 1.6], r: 12, height: 60 });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 120, 'lamp', { min: 8, max: 100, r: 1 });
    if (spent()) yield;
    yield;
    for (const t of [0.2, 0.55, 0.85]) {
      if (spent(SL[44])) yield;
      this._hover(this.featU('Triple Helix', t), t > 0.5 ? 1 : -1, 30, 2);
    }
    if (spent()) yield;
    yield;
    this._hover(this.featU('Skipping Stone', 1) + 20, 1, 34, 6);
    if (spent()) yield;
    this._hover(this.featU('Skipping Stone', 1) + 40, -1, 34, 6);
    if (spent()) yield;
    yield;
  }

  // ── 4 · Meridian City ────────────────────────────────────────────────
  *_city() {
    if (spent()) yield;

    const sc = this.sc.group('city'),
      rng = makeRng(44);
    if (spent()) yield;
    const { cx, cz } = this._cityAt();
    if (spent()) yield;
    const isl = this._island({
      cx,
      cz,
      rx: 520,
      rz: 620,
      res: 72,
      biome: 'city',
      height: flatHeight(11, 2, 1.2),
      clearance: 6,
      maxH: 30,
      key: 'city',
      rank: 3,
    });
    if (spent()) yield;
    const pitch = 66,
      ang = 0.26,
      ca = Math.cos(ang),
      sa = Math.sin(ang);
    if (spent()) yield;
    const D = this.density,
      stood = new Map(); // (the towers that were built, by their place in the grid: the bridges go between neighbours)
    for (let i = -11; i <= 11; i++) {
      if (spent(SL[45])) yield;
      for (let j = -12; j <= 12; j++) {
        if (spent()) yield;
        if (D < 1 && rng() > D) continue;
        const lx = i * pitch + rng.range(-9, 9),
          lz = j * pitch + rng.range(-9, 9);
        const x = cx + lx * ca - lz * sa,
          z = cz + lx * sa + lz * ca;
        const r = Math.hypot((x - cx) / isl.rx, (z - cz) / isl.rz);
        if (r > 0.93) continue;
        const g = isl.heightAt(x, z);
        if (g < 6) continue;
        const ry = ang + Math.floor(rng() * 4) * 1.5708;
        // downtown core is tallest
        const core = Math.pow(1 - r, 1.3) + rng.range(-0.15, 0.25);
        const order = core > 0.75 ? [3, 1, 4, 0, 2] : core > 0.5 ? [1, 4, 0, 2] : core > 0.28 ? [0, 4, 2] : [2];
        let done = false;
        for (const gi of order) {
          const T = this.towers[gi],
            s = rng.range(0.82, 1.2),
            hgt = T.h * s;
          if (!this.occ.free(x, z, Math.max(T.w, T.d) * s * 0.72, g, g + hgt + 16)) continue;
          const M = new Matrix4().compose(new Vector3(x, g - 2, z), new Quaternion().setFromEuler(new Euler(0, ry, 0)), new Vector3(s, s, s));
          for (let k = 0; k < 16; k++) T.mats.push(M.elements[k]);
          this._footAt(x, z, Math.hypot(T.w, T.d) * s * 0.5);
          const tint = new Color(rng.pick([0xffffff, 0xffe9d0, 0xd8ecff, 0xffd6e0, 0xe6ffe9, 0xfff3c0]));
          T.cols.push(tint.r, tint.g, tint.b);
          // (made for a roof 30 m square; where the road passes over the roof, the one without a landing pad)
          sc.add(
            this.occ.roadOver(x, z, Math.max(T.w, T.d) * s * 0.7, g - 2 + hgt) ? 'towercapb' : 'towercap',
            x,
            g - 2 + hgt,
            z,
            ry,
            (T.w * s) / 30,
            null,
            s,
            0,
            0,
            (T.d * s) / 30,
          );
          stood.set(i + ',' + j, { x, z, ry, hw: (T.w * s) / 2, hd: (T.d * s) / 2, g, top: g - 2 + hgt });
          if (rng() < 0.3)
            sc.add(
              'neon',
              x + Math.cos(ry) * (T.w * s * 0.5 + 0.4),
              g + hgt * rng.range(0.3, 0.7),
              z - Math.sin(ry) * (T.w * s * 0.5 + 0.4),
              ry,
              rng.range(2, 4),
            );
          if (rng() < 0.12 && hgt > 120) sc.add('billboard', x, g - 2 + hgt, z, ry, 1.6);
          done = true;
          break;
        }
        if (!done && this.occ.free(x, z, 22, g, g + 30)) {
          sc.add('block', x, g - 1, z, ry, rng.range(0.8, 1.2), rng.pick(TINTS.roof));
          this._footAt(x, z, 18);
        }
      }
    }
    if (spent()) yield;
    yield* this._strewSteps(isl, rng, 260, 'tree', { min: 8, tints: TINTS.leaf, sc: [0.9, 1.6] });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 220, 'lamp', { min: 8, r: 1 });
    if (spent()) yield;
    yield;
    // SKY BRIDGES: from the wall of one tower to the wall of the next. (They were strewn over the city at random, fifty to
    // ninety metres up: three in twenty-six happened to touch a building.) For every pair of neighbours in the grid: how far
    // it is from face to face along the line between them, a height both towers reach, and nothing of the road in the way.
    {
      const r2 = makeRng(4407),
        face = (A, dx, dz) => {
          // (how far from the middle of tower A to its wall, going the way (dx, dz))
          const c = Math.cos(A.ry),
            n = Math.sin(A.ry),
            ax = Math.abs(dx * c - dz * n),
            az = Math.abs(dx * n + dz * c);
          return Math.min(A.hw / Math.max(ax, 1e-6), A.hd / Math.max(az, 1e-6));
        };
      for (const [key, A] of stood) {
        if (spent()) yield;
        const [i, j] = key.split(',').map(Number);
        for (const [di, dj] of [
          [1, 0],
          [0, 1],
        ]) {
          const B = stood.get(i + di + ',' + (j + dj));
          if (!B || r2() > 0.3) continue;
          const L = Math.hypot(B.x - A.x, B.z - A.z),
            dx = (B.x - A.x) / L,
            dz = (B.z - A.z) / L,
            fa = face(A, dx, dz),
            fb = face(B, dx, dz),
            span = L - fa - fb,
            lowest = Math.min(A.top, B.top),
            base = Math.max(A.g, B.g);
          if (span < 14 || span > 62 || lowest - base < 70) continue;
          const y = base + r2.range(42, lowest - base - 16),
            mx = A.x + dx * (fa + span / 2),
            mz = A.z + dz * (fa + span / 2);
          let clear = true;
          for (const f of [0.2, 0.5, 0.8])
            if (!this.occ.free(A.x + dx * (fa + span * f), A.z + dz * (fa + span * f), span * 0.22, y - 8, y + 10)) clear = false;
          if (!clear) continue;
          sc.add('skybridge', mx, y, mz, Math.atan2(-dz, dx), (span + 2.4) / 60, null, 1, 0, 0, 1);
          // (its collars, not stretched, one at each wall, their +x into it)
          sc.add('skycollar', A.x + dx * fa, y, A.z + dz * fa, Math.atan2(dz, -dx), 1);
          sc.add('skycollar', B.x - dx * fb, y, B.z - dz * fb, Math.atan2(-dz, dx), 1);
        }
      }
    }
    if (spent()) yield;
    yield;
    const cu = this.featU('Upside-Down Mile', 0.5);
    if (spent()) yield;
    for (const d of [-90, -30, 40, 100]) {
      if (spent(SL[4])) yield;
      const f = this.frame(cu + d);
      const side = d % 60 ? 1 : -1;
      const x = f.p.x + f.r.x * side * 34,
        z = f.p.z + f.r.z * side * 34;
      if (this.occ.free(x, z, 18, f.p.y - 30, f.p.y)) this._stand('hoverstand', x, f.p.y - 16, z, Math.atan2(-f.r.x * side, -f.r.z * side));
    }
    if (spent()) yield;
    for (const t of [0.2, 0.5, 0.8]) {
      if (spent(SL[46])) yield;
      this._hover(this.featU('Amber Hairpin', t), 1, 24, 3);
    }
    if (spent()) yield;
    yield;
  }

  // ── 5 · The Maelstrom ────────────────────────────────────────────────
  *_maelstrom() {
    if (spent()) yield;
    const sc = this.sc.group('maelstrom'),
      rng = makeRng(55),
      t = this.track;
    // centre of the tight coil
    if (spent()) yield;
    const f = featureOf(t, 'The Maelstrom');
    if (spent()) yield;
    void f;
    const { x: cx, z: cz } = this._whirlAt();
    this.whirl = new Vector3(cx, 0, cz);
    if (spent()) yield;
    yield;
    // THE WHIRLPOOL (render/Maelstrom.js): a funnel in the sea, the road coiled over it. The sea is not drawn where it is, and
    // lies flat round its rim (`seaCalm`: SceneryBase._seaChart).
    const day = ((p) => (p.seaLight === undefined ? 1 : p.seaLight))(this.ctx.preset || {});
    this.maelstrom = new Maelstrom(cx, cz, this.ctx.sky.cubeRT.texture, this.sunDir, day);
    this.whirlMat = this.maelstrom.material;
    this.group.add(this.maelstrom.mesh);
    (this.seaCalm || (this.seaCalm = [])).push([cx, cz, WHIRL.RO + 6]);
    if (this.ctx.ground && this.ctx.ground.material.uniforms.uHole) this.ctx.ground.material.uniforms.uHole.value.set(cx, cz, this.maelstrom.hole);
    if (spent()) yield;
    yield;
    for (let i = 0; i < 22 * this.density; i++) {
      if (spent(SL[6])) yield;
      const a = rng() * 6.283,
        r = rng.range(330, 600),
        x = cx + Math.cos(a) * r,
        z = cz + Math.sin(a) * r;
      if (!this.occ.free(x, z, 30, -6, 70)) continue;
      sc.add('seastack', x, -6, z, a, rng.range(0.8, 2.0));
    }
    if (spent()) yield;
    for (let i = 0; i < 9; i++) {
      if (spent(SL[7])) yield;
      const a = rng() * 6.283,
        r = rng.range(205, 420), // (clear of the funnel and of the flat water at its rim)
        x = cx + Math.cos(a) * r,
        z = cz + Math.sin(a) * r;
      if (this.occ.free(x, z, 22, -4, 40)) sc.add('junk', x, -2, z, a + 1.9, 1.2, null, 1.2, rng.range(-0.5, 0.5), rng.range(-0.4, 0.4));
    }
    if (spent()) yield;
    for (let i = 0; i < 40; i++) {
      if (spent(SL[8])) yield;
      const a = (i / 40) * 6.283;
      sc.add('buoy', cx + Math.cos(a) * 480, 0, cz + Math.sin(a) * 480, 0, 1.6);
    }
    if (spent()) yield;
    for (const tt of [0.3, 0.75]) {
      if (spent(SL[47])) yield;
      this._hover(f.u0 + (f.u1 - f.u0) * tt, 1, 28, 6);
    }
    if (spent()) yield;
    yield;
  }

  // A CARRIER LAID IN BAYS (world/Props.js, `carrierBay`): as many bays as `kinds` names, set end to end along Z and stretched a
  // little to fill `len`, the bow at the forward end and the stern at the after end, their decks at `p` level with Y up. `flip[i]`
  // turns bay i end for end, which puts its +x side (where a lift is) to -X. Returns the basis's X as used and the middle of
  // each bay along Z (from p).
  _carrierDeck(sc, p, X, Y, Z, sx, len, kinds, flip) {
    // (kept right-handed here: Scatter.addBasis would otherwise turn Z round, and the bow would point aft)
    if (X.dot(new Vector3().crossVectors(Y, Z)) < 0) X = X.clone().negate();
    const n = kinds.length,
      k = len / (n * 26),
      nX = X.clone().negate(),
      nZ = Z.clone().negate(),
      d = [];
    for (let i = 0; i < n; i++) {
      const at = -len / 2 + (i + 0.5) * (len / n),
        q = p.clone().addScaledVector(Z, at);
      sc.addBasis(kinds[i], q.x, q.y, q.z, flip[i] ? nX : X, Y, flip[i] ? nZ : Z, sx, 1, k);
      d.push(at);
    }
    const b = p.clone().addScaledVector(Z, len / 2),
      s = p.clone().addScaledVector(Z, -len / 2);
    sc.addBasis('carrierbow', b.x, b.y, b.z, X, Y, Z, sx, 1, 1);
    sc.addBasis('carrierstern', s.x, s.y, s.z, X, Y, Z, sx, 1, 1);
    return { X, d };
  }

  // ── 6 · Fort Halberd ─────────────────────────────────────────────────
  *_fort() {
    if (spent()) yield;
    const sc = this.sc.group('fort'),
      rng = makeRng(66),
      t = this.track;
    if (spent()) yield;
    const jf = featureOf(t, 'The Cannon');
    if (spent()) yield;
    const lip = this.frame(jf.u0),
      run = this.frame(jf.u0 - 110),
      land = this.frame(jf.u1 + 60);
    if (spent()) yield;
    if (spent()) yield;
    const { cx, cz } = this._fortAt(); // (the base sits to the left of the runway)
    const isl = this._island({ cx, cz, rx: 560, rz: 190, res: 64, biome: 'fort', height: flatHeight(8, 6, 0.8), clearance: 4, maxH: 20, key: 'fort', rank: 2 });
    if (spent()) yield;
    const ry = Math.atan2(run.t.x, run.t.z);
    // the carrier that carries the launcher
    if (spent()) yield;
    {
      let u = jf.u0 - 2;
      while (this.frame(u).t.y > 0.03) {
        if (spent(SL[48])) yield;
        u -= 2;
      } // walk back down the ramp to the flat deck
      yield;
      const a = this.frame(u - 86),
        b = this.frame(u + 2);
      const mid = a.p.clone().add(b.p).multiplyScalar(0.5),
        len = a.p.distanceTo(b.p) + 60;
      // (laid in nine bays, world/Props.js `carrierBay`: a lift to port aft, two to starboard either side of the island, the island
      //  on its own bay; the interceptors on their painted rings, one to a bay each side, noses forward and out, none on a lift)
      const deck = new Vector3(mid.x, mid.y - 1.05, mid.z),
        KIND = ['carrier', 'carrier', 'carrierlift', 'carrierlift', 'carrierplain', 'carrierlift', 'carrier', 'carrier', 'carrier'],
        // (which bays are turned end for end, to bring their +x side, a lift's side, to starboard: +r)
        port = this._carrierDeck(sc, deck, a.r, UP, a.t, 1, len, KIND, [false, false, false, true, true, true, false, false, false]);
      sc.add('island', mid.x + a.r.x * 26, mid.y - 1.05, mid.z + a.r.z * 26, ry, 1);
      for (let i = 1; i < KIND.length - 1; i++)
        for (const s of [1, -1]) {
          if (spent(SL[9])) yield;
          // (+r is starboard; the lifts: bay 2 to port, bays 3 and 5 to starboard; the island over bay 4 to starboard)
          if (s > 0 && i >= 3 && i <= 5) continue;
          if (s < 0 && i === 2) continue;
          const d = port.d[i],
            jx = mid.x + a.r.x * s * 27 + a.t.x * d,
            jz = mid.z + a.r.z * s * 27 + a.t.z * d;
          // (r13 round 2: three of the starboard ones are the flight that flies (`_flight`, in `_skyLife`): they are drawn by it)
          if (s > 0 && (i === 1 || i === 6 || i === 7)) {
            (this._flight = this._flight || { r: a.r.clone(), t: a.t.clone(), mid: mid.clone(), jets: [] }).jets.push({
              p: new Vector3(jx, mid.y - 1.04, jz),
              yaw: ry + s * 0.6 + 3.14,
            });
            continue;
          }
          sc.add('jet', jx, mid.y - 1.04, jz, ry + s * 0.6 + 3.14, 1);
        }

      // (a searchlight's beam is 240 m of light and leans as it sweeps: it only stands where no road higher than the lamp passes
      //  within reach of its beam (`_beamClear`). It stands square on the deck: it was tipped up to a quarter of a radian, pad and all, to make the
      //  beams lean; the lean is the sweep's own now, the beam with the lamp: `afterScatter`)
      for (let k = 0; k < 6; k++) {
        if (spent(SL[10])) yield;
        const d = (k % 2 ? 1 : -1) * (22 + a.hw),
          x = mid.x + a.r.x * d + a.t.x * (-len * 0.4 + k * 30),
          z = mid.z + a.r.z * d + a.t.z * (-len * 0.4 + k * 30);
        rng();
        rng();
        if (this.occ.free(x, z, 30, mid.y - 4, mid.y + 250) && this._beamClear(x, mid.y - 1, z)) sc.add('searchlight', x, mid.y - 1, z, k * 1.3, 1);
      }
    }
    // sky-carrier catching the landing
    if (spent()) yield;
    {
      const a = this.frame(jf.u1 + 2),
        b = this.frame(jf.u1 + 66);
      const mid = a.p.clone().add(b.p).multiplyScalar(0.5),
        len = a.p.distanceTo(b.p);
      yield;
      const Y = new Vector3().crossVectors(a.r, a.t).negate();
      const wide = Math.max(1, b.hw / 21),
        dn = wide > 1 ? 1.2 : 0; // a wider landing needs a wider ship under it, and a little lower so the road is the deck
      const nb = Math.max(2, Math.round(len / 26));
      this._carrierDeck(
        sc,
        new Vector3(mid.x - a.n.x * dn, mid.y - a.n.y * dn, mid.z - a.n.z * dn),
        a.r,
        a.n,
        a.t,
        0.66 * wide,
        len,
        new Array(nb).fill('carrierbare'),
        Array.from({ length: nb }, (_, i) => i % 2 === 1),
      );
      void Y;
      this._hover(jf.u1 + 30, 1, 30, 4);
      this._hover(jf.u1 + 50, -1, 30, 4);
    }
    // the fleet, line astern under the flight path
    if (spent()) yield;
    for (let k = 0; k < 9; k++) {
      if (spent(SL[11])) yield;
      const f = this.frame(jf.u0 + (jf.u1 - jf.u0) * (0.08 + k * 0.105));
      const s = k % 2 ? 1 : -1;
      const x = f.p.x + f.r.x * s * (70 + (k % 3) * 40),
        z = f.p.z + f.r.z * s * (70 + (k % 3) * 40);
      sc.add('warship', x, 0, z, ry + 3.1416, rng.range(0.9, 1.3));
    }
    if (spent()) yield;
    // THE ROCKETS, before anything else is put down: a rocket goes UP, so its pad is where the sky is open. (They were strewn
    // like the bunkers and one stood under the road, set to launch through it: the review of 12 December.) Every flat place in
    // the fort is scored by how far it is, in plan, from road at any height; the most open are taken, well apart, none nearer
    // than 60 m to any of it. They stand square to the runway.
    {
      const spots = [];
      for (let gx = -isl.rx + 30; gx <= isl.rx - 30; gx += 20) {
        if (spent()) yield;
        for (let gz = -isl.rz + 30; gz <= isl.rz - 30; gz += 20) {
          const x = isl.cx + gx,
            z = isl.cz + gz,
            h = isl.heightAt(x, z);
          if (h < 5 || this._claimed(isl, x, z) || this._crowded(x, z, 22)) continue;
          let lo = h,
            hi = h;
          for (let q = 0; q < 8; q++) {
            const y = isl.heightAt(x + Math.cos(q * 0.7854) * 16, z + Math.sin(q * 0.7854) * 16);
            lo = Math.min(lo, y);
            hi = Math.max(hi, y);
          }
          if (hi - lo > 1.2) continue;
          const gap = this.occ.skyGap(x, z, 260);
          if (gap >= 60) spots.push({ x, z, y: lo, gap });
        }
      }
      spots.sort((a, b) => b.gap - a.gap);
      const took = [];
      for (const p of spots) {
        if (took.length >= Math.max(1, Math.round(3 * this.density))) break;
        if (took.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 170)) continue;
        took.push(p);
        sc.add('rocket', p.x, p.y, p.z, ry + took.length * 1.5708, 1.1);
        this._footAt(p.x, p.z, 24);
      }
      this.stats.rockets = took.map((p) => [Math.round(p.x), Math.round(p.z), Math.round(p.gap)]);
    }
    if (spent()) yield;
    // THE FLIGHT LINE (the review of 12 December, "always consider narritives"). The fighters were strewn like the containers,
    // one boxed in by fuel tanks, another nose to nose with a stack of crates: none of them could have gone anywhere. Now they
    // stand in two rows facing a taxiway that runs the length of the base beside the runway, and a link from the end of it to
    // the runway itself; nothing else is put down on the taxiway, the link or the stands. (Each jet's nose is to the taxiway.)
    {
      const tx = run.t.x,
        tz = run.t.z,
        tl = Math.hypot(tx, tz) || 1,
        T = [tx / tl, tz / tl],
        N = [-T[1], T[0]],
        // (the side of the base nearer the runway: the taxiway runs a third of the way from its middle towards it)
        sgn = (run.p.x - cx) * N[0] + (run.p.z - cz) * N[1] > 0 ? 1 : -1,
        ox = cx + N[0] * sgn * 60,
        oz = cz + N[1] * sgn * 60,
        ok = (x, z) => isl.heightAt(x, z) >= 5 && !this._claimed(isl, x, z) && this.occ.free(x, z, 8, 6, 24);
      // the taxiway and its link to the runway: kept clear
      let end = null;
      for (let s = -440; s <= 440; s += 16) {
        const x = ox + T[0] * s,
          z = oz + T[1] * s;
        if (!ok(x, z)) continue;
        this._footAt(x, z, 11);
        end = [x, z];
      }
      if (end) {
        const sx = end[0],
          sz = end[1];
        for (let d = 0; d < 260; d += 14) {
          const x = sx + N[0] * sgn * d,
            z = sz + N[1] * sgn * d;
          if (isl.heightAt(x, z) < 5) break;
          this._footAt(x, z, 10);
        }
      }
      // the stands, both sides, noses to the taxiway
      let n = 0;
      const want = Math.round(24 * this.density);
      for (let s = -400; s <= 400 && n < want; s += 24)
        for (const side of [1, -1]) {
          if (spent()) yield;
          const x = ox + T[0] * s + N[0] * side * 21,
            z = oz + T[1] * s + N[1] * side * 21;
          if (!ok(x, z) || this._crowded(x, z, 7)) continue;
          let lo = Infinity,
            hi = -Infinity;
          for (let q = 0; q < 6; q++) {
            const y = isl.heightAt(x + Math.cos(q * 1.047) * 7, z + Math.sin(q * 1.047) * 7);
            lo = Math.min(lo, y);
            hi = Math.max(hi, y);
          }
          if (hi - lo > 0.8) continue;
          // (nose along -z in its own frame: turned to look at the taxiway, -N * side)
          sc.add('jet', x, lo, z, Math.atan2(N[0] * side, N[1] * side), 1);
          this._footAt(x, z, 9);
          n++;
        }
      this.stats.jets = n;
    }
    // THE SEARCHLIGHTS, before the sheds and the stores take the ground: a beam leans as it sweeps and is 240 m long, so a lamp
    // only stands where it cannot reach a road (`_beamClear`). Most of the fort is under the road somewhere; every level place
    // is looked at and the most open taken, well apart. (Strewn at random, none of the dozen asked for found such a place.)
    {
      const spots = [];
      for (let gx = -isl.rx + 20; gx <= isl.rx - 20; gx += 16) {
        if (spent()) yield;
        for (let gz = -isl.rz + 20; gz <= isl.rz - 20; gz += 16) {
          const x = isl.cx + gx,
            z = isl.cz + gz,
            h = isl.heightAt(x, z);
          if (h < 5 || this._claimed(isl, x, z) || this._crowded(x, z, 9) || Math.abs(this.groundAt(x, z, -1e9) - h) > 1) continue;
          if (Math.abs(isl.heightAt(x + 4, z) - h) + Math.abs(isl.heightAt(x, z + 4) - h) > 0.8 || !this._beamClear(x, h, z)) continue;
          spots.push({ x, z, y: h, k: rng() });
        }
      }
      spots.sort((p, q) => p.k - q.k);
      const took = [];
      for (const p of spots) {
        if (took.length >= Math.round(8 * this.density)) break;
        if (took.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 45)) continue;
        took.push(p);
        sc.add('searchlight', p.x, p.y, p.z, p.k * 6.283, 1);
        this._footAt(p.x, p.z, 7);
      }
      this.stats.searchlights = took.length;
    }
    if (spent()) yield;
    yield* this._strewSteps(isl, rng, 9, 'hangar', { min: 5, r: 26, height: 16 });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 16, 'bunker', { min: 5, r: 12 });
    if (spent()) yield;
    yield;
    // (a dish, a dome and a gun all look at the sky: none stands where a road passes over it, at any height)
    yield* this._strewSteps(isl, rng, 10, 'radar', { min: 5, r: 9, height: 22, sky: 24 });
    // (what turns on each pylon is a prop of its own, set where the pylon stands: the array turns and the pylon, its door and its
    //  ladder stand still. They were one prop, and all of it turned.)
    {
      const b = this.sc.batches.get('fort/radar');
      if (b)
        for (let i = 0; i + 15 < b.mats.length; i += 16) {
          const m = b.mats;
          sc.add('radarhead', m[i + 12], m[i + 13], m[i + 14], Math.atan2(-m[i + 2], m[i]), Math.hypot(m[i], m[i + 1], m[i + 2]));
        }
    }
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 7, 'radome', { min: 5, r: 9, height: 18, sky: 14 });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 14, 'turret', { min: 4, r: 10, height: 14, sky: 24 });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 20, 'tank', { min: 5, r: 12.5 });
    if (spent()) yield;
    yield;
    // (cranes before the containers: each is given the stack it is working, under its hook: `_craneLoads`)
    yield* this._strewSteps(isl, rng, 6, 'crane', { min: 5, r: 12, height: 50 });
    if (spent()) yield;
    yield;
    yield* this._craneLoads(isl, 'fort');
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 180, 'container', { min: 5, r: 6, tints: TINTS.pod });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 30, 'floodlight', { min: 5, r: 3, height: 28 });
    if (spent()) yield;
    yield;
    // halos along the shot
    this.halos = [];
    yield;
    // (rings of light, and they turn: so each is twelve arcs with gaps between, or the turning cannot be seen. They hang in
    //  a group of their own, as things the game moves do.)
    const haloGeo = new Geo(),
      haloGroup = new Group();
    for (let i = 0; i < 12; i++) haloGeo.add(new TorusGeometry(26, 0.9, 6, 6, 0.38), [1, 1, 1], 0, 0, 0, 0, 0, i * 0.5236);
    this.group.add(haloGroup);
    if (spent()) yield;
    for (const tt of [0.22, 0.5, 0.78]) {
      if (spent(SL[12])) yield;
      const f = this.frame(jf.u0 + (jf.u1 - jf.u0) * tt);
      const m = new Mesh(haloGeo.build(), new MeshBasicMaterial({ color: new Color(3.4, 0.6, 1.8), toneMapped: false }));
      m.position.copy(f.p);
      m.lookAt(f.p.clone().add(f.t));
      haloGroup.add(m);
      this.halos.push(m);
    }
    if (spent()) yield;
    void lip;
    void land;
    yield;
  }

  // ── 7 · Xeno Gardens ─────────────────────────────────────────────────
  *_xeno() {
    if (spent()) yield;

    const sc = this.sc.group('xeno'),
      rng = makeRng(77);
    if (spent()) yield;
    const a = this.feat('Trinity I', 0).p,
      b = this.feat('Trinity III', 1).p;
    if (spent()) yield;
    const cx = (a.x + b.x) / 2,
      cz = (a.z + b.z) / 2;
    if (spent()) yield;
    const isl = this._island({
      cx,
      cz,
      rx: 380,
      rz: 470,
      res: 80,
      biome: 'xeno',
      height: (x, z, r) => -8 + (14 + fbm3(x * 0.006, 7, z * 0.006, 4) * 60) * shore(r, 0.35),
      clearance: 8,
      maxH: 60,
    });
    if (spent()) yield;
    // (the headlands are made BEFORE anything is strewn on the lowland: they rise out of it, and what was strewn on the lowland
    //  first stood inside them, two hundred pods and corals and a hundred bushes buried up to fifty metres deep)
    const heads = [],
      r2 = makeRng(177);
    if (this.ctx.theme && this.ctx.theme.extras) {
      const t = this.track,
        ft = (nm) => featureOf(t, nm),
        lp = ft('Lantern Parade'),
        t1 = ft('Trinity I'),
        t3 = ft('Trinity III'),
        run = ft('Serpent Run'),
        stretches = [];
      if (lp && t1) stretches.push([lp.u1 + 12, t1.u0 - 4, 31]);
      if (t3 && run) stretches.push([t3.u1 + 4, run.u1 + 24, 53]);
      for (const [u0, u1, seed] of stretches) {
        if (spent(SL[15])) yield;
        const pts = [];
        let x0 = 1e9,
          x1 = -1e9,
          z0 = 1e9,
          z1 = -1e9;
        for (let u = u0; u <= u1; u += 5) {
          if (spent(SL[16])) yield;
          const f = this.frame(u);
          pts.push(f.p.x, f.p.z, f.p.y);
          x0 = Math.min(x0, f.p.x);
          x1 = Math.max(x1, f.p.x);
          z0 = Math.min(z0, f.p.z);
          z1 = Math.max(z1, f.p.z);
        }
        const near = (x, z) => {
          let bd = 1e18,
            by = 0;
          for (let k = 0; k < pts.length; k += 3) {
            const d = (pts[k] - x) ** 2 + (pts[k + 1] - z) ** 2;
            if (d < bd) {
              bd = d;
              by = pts[k + 2];
            }
          }
          near.y = by;
          return Math.sqrt(bd);
        };
        // the headland: as high as the road (less a little) along it, falling away in broken ground to the lowland the island has everywhere else
        const height = (x, z, r) => {
          const d = near(x, z),
            by = near.y,
            n = fbm3(x * 0.009, seed, z * 0.009, 4) - 0.5,
            W = 175 + n * 110,
            k = 1 - smoothstep((d - W * 0.3) / (W * 0.7)),
            low = 14 + fbm3(x * 0.006, 7, z * 0.006, 4) * 60;
          return -8 + (low + (by - 3.4 + n * 3.5 - low) * k) * shore(r, 0.3);
        };
        const hisl = this._island({
          cx: (x0 + x1) / 2,
          cz: (z0 + z1) / 2,
          rx: (x1 - x0) / 2 + 210,
          rz: (z1 - z0) / 2 + 210,
          res: 96,
          biome: 'xeno',
          height,
          clearance: 3.4,
          maxH: 150,
        });
        heads.push({ isl: hisl, u0, u1 });
      }
    }
    yield;
    yield* this._strewSteps(isl, rng, 90, 'mushroom', { min: 3, sc: [0.6, 3.4], r: 7, height: 20 });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 60, 'tentacle', { min: 3, sc: [0.8, 2.6], r: 5, height: 40 });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 240, 'coral', { min: 2, sc: [0.6, 2.2], r: 4, height: 16, tints: TINTS.xeno });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 520, 'pod', { min: 2, sc: [0.6, 2.0], r: 2 });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 200, 'bush', { min: 2, tints: TINTS.xeno });
    if (spent()) yield;
    yield;
    for (let i = 0; i < 16 * this.density; i++) {
      if (spent(SL[13])) yield;
      const x = cx + rng.range(-360, 360),
        z = cz + rng.range(-450, 450),
        y = rng.range(50, 170),
        s = rng.range(0.7, 1.8);
      if (!this.occ.free(x, z, 26 * s, y - 40 * s, y + 30 * s)) continue;
      // (high enough over the land that the giant mushrooms strewn on it, up to seventy metres, stand clear under it: two stood
      //  inside one: tools/bury-audit.mjs)
      if (y - 40 * s < this.groundAt(x, z, -1e9) + 72) continue;
      sc.add('floatrock', x, y, z, rng() * 6.283, s, 0xd9b0ff);
      sc.add('mushroom', x + rng.range(-6, 6), y + 2 * s, z + rng.range(-6, 6), 0, s * rng.range(0.6, 1.2));
      for (let k = 0; k < 14; k++) {
        if (spent(SL[14])) yield;
        const an = rng() * 6.283,
          rr = rng.range(4, 15) * s;
        this.crowd.push(x + Math.cos(an) * rr, y + 2.2 * s, z + Math.sin(an) * rr);
      }
    }
    if (spent()) yield;
    yield;
    // The Crossroads lap goes over the Gardens, not through them on the ground. So on the two calm stretches either side of
    // the loops (from the end of the Lantern Parade up to the first loop, and from the last loop down the Serpent Run) the
    // Gardens come up to it as land: a headland rises out of the lowland to carry the road, and the mushrooms grow on that,
    // scattered the way the rest of the island's are, with the big ones standing beside the road where the ground allows
    // and their caps out over it. Nothing floats, nothing is planted in a row. (A first try hung them on drifting rocks every
    // twelve metres along the road over open sea: a hedge in the sky.)
    for (const { isl, u0, u1 } of heads) {
      {
        yield;
        yield* this._strewSteps(isl, rng, 54, 'mushroom', { min: 3, sc: [0.5, 2.6], r: 7, height: 20 });
        yield;
        yield* this._strewSteps(isl, rng, 22, 'tentacle', { min: 3, sc: [0.8, 2.4], r: 5, height: 40 });
        yield;
        yield* this._strewSteps(isl, rng, 130, 'coral', { min: 2, sc: [0.6, 2.2], r: 4, height: 16, tints: TINTS.xeno });
        yield;
        yield* this._strewSteps(isl, rng, 260, 'pod', { min: 2, sc: [0.6, 2.0], r: 2 });
        yield;
        yield* this._strewSteps(isl, rng, 110, 'bush', { min: 2, tints: TINTS.xeno });
        yield;
        // beside the road: singly, in twos and threes, at no regular distance, on whichever side the ground is near enough
        for (let u = u0 + r2.range(4, 14); u < u1; u += r2.range(9, 30)) {
          if (spent(SL[17])) yield;
          const f = this.frame(u);
          if (Math.abs(f.t.y) > 0.22 || f.n.y < 0.86 || f.kc > 1e-4 || f.hw > 24) continue;
          const X = new Vector3(f.r.x, 0, f.r.z).normalize(),
            side = r2() < 0.5 ? 1 : -1,
            group = r2() < 0.35 ? 3 : r2() < 0.5 ? 2 : 1;
          for (let q = 0; q < group; q++) {
            const sm = q ? r2.range(0.7, 1.5) : r2.range(1.3, 2.5),
              d = f.hw + 1.8 * sm + r2.range(3, 9) + q * r2.range(7, 15),
              al = q ? r2.range(-14, 14) : 0;
            const x = f.p.x + X.x * side * d + f.t.x * al,
              z = f.p.z + X.z * side * d + f.t.z * al,
              g = this.groundAt(x, z, -1e9),
              drop = f.p.y - g;
            if (!(drop > 0.5 && drop < 16)) continue;
            // tall enough that the rim of the cap passes well over the cars, and never squat
            const sy = Math.max(sm * r2.range(0.9, 1.15), (drop + r2.range(11, 17)) / 14.5);
            if (this.roadNear(x, g - 2, f.p.y + 6, z, 1.9 * sm + 1) || this.roadNear(x, f.p.y + 8, g + 20 * sy + 4, z, 8 * sm)) continue;
            sc.add('mushroom', x, g - 0.8, z, r2() * 6.283, sm, null, sy, side * X.z * r2.range(0.02, 0.1), -side * X.x * r2.range(0.02, 0.1));
            for (let k = 0, nk = 2 + Math.floor(r2() * 4); k < nk; k++) {
              const an = r2() * 6.283,
                rr = r2.range(3, 13) * sm,
                px = x + Math.cos(an) * rr,
                pz = z + Math.sin(an) * rr,
                pg = this.groundAt(px, pz, -1e9);
              if (this.roadNear(px, pg - 2, pg + 12, pz, 3)) continue;
              if (k % 3 === 0) sc.add('mushroom', px, pg - 0.3, pz, r2() * 6.283, sm * r2.range(0.16, 0.42));
              else
                sc.add(
                  k % 3 === 1 ? 'coral' : 'pod',
                  px,
                  pg - 0.3,
                  pz,
                  r2() * 6.283,
                  r2.range(0.8, 2),
                  k % 3 === 1 ? TINTS.xeno[Math.floor(r2() * TINTS.xeno.length)] : null,
                );
            }
          }
          if (r2() < 0.3) {
            const dj = f.hw + r2.range(4, 12),
              sj = r2() < 0.5 ? 1 : -1;
            sc.add('jelly', f.p.x + X.x * sj * dj, f.p.y + r2.range(7, 17), f.p.z + X.z * sj * dj, r2() * 6.283, r2.range(0.5, 1.1));
          }
        }
        yield;
      }
    }
    if (spent()) yield;
    for (let i = 0; i < 70 * this.density; i++) {
      if (spent(SL[18])) yield;
      const x = cx + rng.range(-420, 420),
        z = cz + rng.range(-520, 520),
        y = rng.range(40, 230);
      if (this.occ.free(x, z, 6, y - 12, y + 6)) sc.add('jelly', x, y, z, 0, rng.range(0.8, 2.6));
    }
    if (spent()) yield;
    // (NO MONOLITHS. Six black slabs with bars of light were hung about the Trinity islands at random heights and tilts; one came
    //  down beside the road like a tower fallen into the island. The owner: "what even is this thjing in the center",
    //  "the 'monolith' looks poorly designed, and the weird circles under it look bad". Taken out, rings and all.)
    if (spent()) yield;
    for (const n of ['Trinity I', 'Trinity II', 'Trinity III']) {
      if (spent(SL[49])) yield;
      this._hover(this.featU(n, 0.5), n === 'Trinity II' ? 1 : -1, 46, -30);
    }
    if (spent()) yield;
    yield;
  }

  /** How far from point `c` the furthest part of any route's driving space is, looking `span` samples either side of `u` (0 if no route is near). */
  _reach(c, u, span) {
    let far = 0;
    const q = new Vector3();
    for (const r of this.track.routes || []) {
      if (u < r.uA - span || u > r.uB + span) continue;
      for (let w = u - span; w <= u + span; w += 2) {
        if (w < r.uA || w > r.uB) continue;
        const j = Math.max(0, Math.min(r.count - 1, Math.round(r.fromMain(w)))),
          i = j * 3,
          hw = r.halfWidth[j] + 1.5;
        for (const a of [-hw, hw])
          for (const h of [0, 5]) {
            q.set(
              r.pos[i] + r.rgt[i] * a + r.nrm[i] * h,
              r.pos[i + 1] + r.rgt[i + 1] * a + r.nrm[i + 1] * h,
              r.pos[i + 2] + r.rgt[i + 2] * a + r.nrm[i + 2] * h,
            );
            far = Math.max(far, q.distanceTo(c));
          }
      }
    }
    return far;
  }
  /**
   * THE SOLAR CROWN'S STAYS (r13, issues/solstice-r13.md SOL-R1: from the top of the loop, s 1100-1300, "beyond the channel walls
   * there is mostly sky"; and the loop, 130 m across and 180 m high, stood in the bay on its foot alone). It is braced now as a
   * cable-stayed structure is: an A-frame pylon of concrete in the sea each side, 62 m off the loop's plane, level with its middle,
   * its legs along the line of travel; a fan of twelve stays from the steel anchorage in each pylon's head to the lips of the
   * loop's upper part, each in a socket on a clevis at the deck's edge and strung with small lamps (props/crownpylon.js). The
   * stays meet the loop beside the car and run out over its lips: from the seat they are the lines over the walls. Highest
   * anchor to highest socket, front anchors to the front column, so no two stays cross.
   */
  _crownStays(sc) {
    const t = this.track,
      f = this.feature('Solar Crown');
    // the loop part (the road's up turned away from the sky), its middle, its top
    let top = null;
    const c = new Vector3();
    let n = 0;
    const loop = [];
    for (let u = Math.ceil(f.u0); u <= f.u1; u += 2) {
      const fr = this.frame(u);
      if (fr.n.y > 0.9) continue;
      loop.push(fr);
      c.add(fr.p);
      n++;
      if (!top || fr.p.y > top.p.y) top = fr;
    }
    if (n < 20) return;
    c.multiplyScalar(1 / n);
    const X = new Vector3(top.r.x, 0, top.r.z).normalize(),
      Tz = new Vector3(top.t.x, 0, top.t.z).normalize();
    const PY = { apex: 140, head: 152, base: 30 };
    const q = new Vector3(),
      pin = new Vector3(),
      sock = new Vector3(),
      D = new Vector3(),
      A = new Vector3(),
      B = new Vector3();
    for (const side of [-1, 1]) {
      const bx = c.x + X.x * side * 62,
        bz = c.z + X.z * side * 62;
      const g = this.groundAt(bx, bz, -1e9);
      if (g > -1) continue; // (only in the sea)
      // local +x towards the loop, local z along the line of travel
      const lx = new Vector3(-X.x * side, 0, -X.z * side),
        ry = Math.atan2(-lx.z, lx.x),
        lz = new Vector3(Math.sin(ry), 0, Math.cos(ry));
      sc.add('crownpylon', bx, 0, bz, ry, 1);
      this._footAt(bx, bz, 40);
      // the anchors: every 32 m round the loop's upper part, on this side's lip
      const anchors = [];
      for (const fr of loop) {
        if (fr.p.y < c.y - 60) continue;
        if (anchors.length && fr.u - anchors[anchors.length - 1].u < 16) continue;
        const i = Math.round(fr.u),
          a = side * Math.sign(fr.r.dot(X)) * fr.hw;
        sectionPoint(t, i, a, -0.35, q);
        q.addScaledVector(fr.r, side * Math.sign(fr.r.dot(X)) * 0.55);
        anchors.push({ u: fr.u, p: q.clone(), front: fr.p.clone().sub(c).dot(lz) > 0 });
      }
      for (const col of [false, true]) {
        const list = anchors.filter((a) => a.front === col).sort((a, b) => b.p.y - a.p.y);
        list.forEach((a, k) => {
          if (k > 5) return;
          // the socket's mouth: on the head's loop face, row (5 - k) of six, column front or back
          const ly = PY.apex + 1 + (5 - k) * 1.9,
            lzz = col ? 1.9 : -1.9;
          sock.set(bx, ly, bz).addScaledVector(lx, 2.9).addScaledVector(lz, lzz);
          pin.copy(a.p);
          D.subVectors(sock, pin);
          const len = D.length();
          D.multiplyScalar(1 / len);
          A.crossVectors(D, UP);
          if (A.lengthSq() < 1e-6) A.set(1, 0, 0);
          A.normalize();
          B.crossVectors(A, D);
          sc.addBasis('staysock', pin.x, pin.y, pin.z, A, D, B, 1, 1, 1);
          sc.addBasis('crownstay', pin.x + D.x * 4.6, pin.y + D.y * 4.6, pin.z + D.z * 4.6, A, D, B, 1, len - 4.6, 1);
          for (let d = 9; d < len - 6; d += 6) sc.addBasis('staylamp', pin.x + D.x * d, pin.y + D.y * d, pin.z + D.z * d, A, D, B, 1, 1, 1);
        });
      }
    }
  }
  /**
   * THE SKY LADDER'S RUNGS (r13, issues/solstice-r13.md SOL-R1: s 14580-14700, where the road leaves the sea bridge and curls up
   * the mesa's face, "beyond the channel walls there is mostly sky"). The bridge's gates go on up the climb as the ladder's rungs,
   * every 24 m from where they stop to the top of the face: a post off each lip along the road's up, a girder across with a
   * banner and a lamp strip, 7.5 m clear over the higher lip (props in Props.js: rungpost, rungbeam, rungfoot).
   */
  _ladderRungs() {
    const sc = this.sc,
      t = this.track,
      f = this.feature('Sky Ladder'),
      L = new Vector3(),
      c = new Vector3(),
      nr = new Vector3();
    // (r14, issues SOLSTICE-H23: "top of the Sky Ladder and the drop back, s 14700-14820: only sky either side, nothing near the
    //  road": the rungs go on over the crest and down the drop, to u1 + 40)
    for (let u = f.u0 - 24; u <= f.u1 + 40; u += 12) {
      const fr = this.frame(u),
        i = Math.round(u);
      if (fr.flags & FLAG.GATES || this.airborne(u)) continue;
      const lips = [-1, 1].map((sd) => {
        sectionPoint(t, i, sd * (fr.hw + 0.2), -0.25, L);
        return { sd, p: L.clone(), up: L.clone().sub(fr.p).dot(fr.n), a: L.clone().sub(fr.p).dot(fr.r) };
      });
      const hb = Math.max(lips[0].up, lips[1].up) + 7.5;
      c.copy(fr.p).addScaledVector(fr.n, hb);
      const span = lips[1].a - lips[0].a + 0.62;
      c.addScaledVector(fr.r, (lips[0].a + lips[1].a) / 2);
      sc.addBasis('rungbeam', c.x, c.y, c.z, fr.r, fr.n, fr.t, span, 1, 1);
      for (const q of lips) {
        nr.copy(fr.r).multiplyScalar(q.sd);
        const len = hb - q.up + 0.45;
        sc.addBasis('rungpost', q.p.x, q.p.y, q.p.z, nr, fr.n, fr.t, 1, len, 1);
        // the knee: at the post's inner face, just under the girder
        const kx = q.a - q.sd * 0.25,
          ky = hb - 0.45;
        sc.addBasis(
          'rungknee',
          fr.p.x + fr.r.x * kx + fr.n.x * ky,
          fr.p.y + fr.r.y * kx + fr.n.y * ky,
          fr.p.z + fr.r.z * kx + fr.n.z * ky,
          nr,
          fr.n,
          fr.t,
          1,
          1,
          1,
        );
        sc.addBasis('rungfoot', q.p.x + fr.n.x * 0.29, q.p.y + fr.n.y * 0.29, q.p.z + fr.n.z * 0.29, nr, fr.n, fr.t, 1, 1, 1);
      }
    }
  }
  /** A string of pennants across the road, held up at each end by a little brass hover-buoy (nothing here is nailed down). */
  _bunting(f) {
    if (this.airborne(f.u)) return; // never over the bumps
    const sc = this.sc,
      w = f.hw + 3,
      c = f.p.clone().addScaledVector(f.n, 9.5);
    sc.addBasis('bunting', c.x, c.y, c.z, f.r, f.n, f.t, w * 2, 1, 1);
    for (const s of [-1, 1])
      sc.addBasis('hoverbuoy', c.x + f.r.x * s * w - f.n.x * 0.8, c.y + f.r.y * s * w - f.n.y * 0.8, c.z + f.r.z * s * w - f.n.z * 0.8, f.r, f.n, f.t, 2, 2, 2);
  }

  // ── 8 · The Armillary ────────────────────────────────────────────────
  // The pipe runs through the instrument the festival is timed by: brass rings, each set at its own angle, with the
  // evening's paper lanterns drifting up around them.
  *_armillary() {
    const sc = this.sc.group('armillary'),
      rng = makeRng(88),
      t = this.track;
    if (spent()) yield;
    const f = featureOf(t, 'The Barrel');
    if (spent()) yield;
    for (let u = f.u0 - 30, k = 0; u < f.u1 + 30; u += 34, k++) {
      if (spent(SL[20])) yield;
      const fr = this.frame(u),
        rc = fr.kc > 1e-3 ? 1 / fr.kc : 14;
      const c = fr.p.clone().addScaledVector(fr.n, Math.min(rc, 14));
      const roll = rng() * 6.283,
        s0 = rng.range(1.12, 1.5);
      // (Crossroads Cup) a road runs over the top of the pipe: a ring either goes right round it as well, or is left out
      const over = this._reach(c, u, 14),
        s = over ? Math.max(s0, (over + 4) / 24) : s0;
      if (s > 1.9) {
        rng();
        continue;
      }
      const X = fr.r.clone().multiplyScalar(Math.cos(roll)).addScaledVector(fr.n, Math.sin(roll)),
        Y = new Vector3().crossVectors(fr.t, X);
      // one ring square to the road, and a smaller one leaning through it
      sc.addBasis('sunring', c.x, c.y, c.z, X, Y, fr.t, s, s, s);
      // (the second ring wholly inside the first, or wholly outside it when it must clear a road: the bands never cross, and
      // the pair is pinned at the shared X axis by the bosses on each band; leaned far enough that each ring's lanterns, half a
      // step off the pivots, clear the other band)
      const lean = (k % 2 ? 1 : -1) * rng.range(0.5, 0.68),
        s2 = over ? s * 1.13 : s * 0.88;
      const Y2 = Y.clone().multiplyScalar(Math.cos(lean)).addScaledVector(fr.t, Math.sin(lean)),
        Z2 = new Vector3().crossVectors(X, Y2);
      sc.addBasis('sunring', c.x, c.y, c.z, X, Y2, Z2, s2, s2, s2);
    }
    if (spent()) yield;
    for (let i = 0; i < 260 * this.density; i++) {
      if (spent(SL[21])) yield;
      const fr = this.frame(f.u0 - 200 + rng() * (f.u1 - f.u0 + 400)),
        a = rng() * 6.283,
        R = rng.range(46, 170);
      const x = fr.p.x + (fr.r.x * Math.cos(a) + fr.n.x * Math.sin(a)) * R,
        y = fr.p.y + 13 + (fr.r.y * Math.cos(a) + fr.n.y * Math.sin(a)) * R,
        z = fr.p.z + (fr.r.z * Math.cos(a) + fr.n.z * Math.sin(a)) * R;
      const s = rng.range(0.8, 2.6);
      // (a sky lantern is going UP: none under a road, at any height)
      if (y < 8 || !this.occ.free(x, z, 6, y - 6, y + 8) || this.occ.roadOver(x, z, 4 * s, y)) continue;
      sc.add('skylantern', x, y, z, rng() * 6.283, s, rng.pick([0xffffff, 0xffd9a0, 0xffb0c8, 0xfff0b0]));
    }
    if (spent()) yield;
    const sr = this.featU('Serpent Run', 0.5);
    if (spent()) yield;
    this._hover(sr - 30, 1, 30, 4);
    if (spent()) yield;
    this._hover(sr + 40, -1, 30, 4);
    // (Crossroads Cup) the parade quay: the crowd along both sides in hover stands, lanterns going up, flags at the rails
    if (spent()) yield;
    const pq = featureOf(t, 'Lantern Parade');
    if (spent()) yield;
    if (pq) {
      // (r13: one every 72 samples, sides in turn: at 36 the stands, which now go up where they were asked for, stood in an
      //  unbroken row down both sides of the parade, ten of them, and cost more than the parade itself)
      for (let u = pq.u0 - 10, k = 0; u < pq.u1 + 10; u += 72, k++) {
        if (spent(SL[50])) yield;
        this._hover(u, k % 2 ? 1 : -1, 22, 5);
      }
      for (let u = pq.u0, k = 0; u < pq.u1; u += 9, k++) {
        if (spent(SL[51])) yield;
        for (const side of [1, -1]) {
          if (spent()) yield;
          // (on the quay beside the road where there is one; where the road is out over the water, fixed to its edge)
          const f = this.frame(u),
            q = f.hw + 2.4,
            d = this.groundAt(f.p.x + f.r.x * side * q, f.p.z + f.r.z * side * q, -1e9) > f.p.y - 0.4 ? q : f.hw + 0.9;
          sc.add('flag', f.p.x + f.r.x * side * d, f.p.y - 0.25, f.p.z + f.r.z * side * d, this.wind, 1.2, rng.pick(TINTS.cloth));
        }
      }
      for (let i = 0; i < 150 * this.density; i++) {
        if (spent(SL[22])) yield;
        const f = this.frame(pq.u0 + rng() * (pq.u1 - pq.u0)),
          side = rng() < 0.5 ? 1 : -1,
          d = f.hw + rng.range(6, 70),
          y = f.p.y + rng.range(5, 60),
          ls = rng.range(0.8, 2.2),
          lx = f.p.x + f.r.x * side * d,
          lz = f.p.z + f.r.z * side * d;
        if (this.occ.roadOver(lx, lz, 4 * ls, y)) continue;
        sc.add('skylantern', lx, y, lz, rng() * 6.283, ls, rng.pick([0xffffff, 0xffd9a0, 0xffb0c8, 0xfff0b0]));
      }
    }
  }

  // ── 9 · Rust Canyon ──────────────────────────────────────────────────
  *_canyon() {
    if (spent()) yield;
    const sc = this.sc.group('canyon'),
      rng = makeRng(99),
      t = this.track;
    if (spent()) yield;
    const f = featureOf(t, 'The Bobsled');
    if (spent()) yield;
    const a = this.frame(f.u0 - 40).p,
      b = this.frame(f.u1 + 260).p;
    if (spent()) yield;
    const cx = (a.x + b.x) / 2,
      cz = (a.z + b.z) / 2;
    if (spent()) yield;
    const height = (x, z, r) => -8 + (150 + (fbm3(x * 0.004, 2, z * 0.004, 4) - 0.5) * 70) * shore(r + (fbm3(x * 0.006, 5, z * 0.006, 3) - 0.5) * 0.3, 0.14);
    if (spent()) yield;
    const isl = this._island({
      cx,
      cz,
      rx: 330,
      rz: Math.abs(b.z - a.z) / 2 + 210,
      res: 110,
      biome: 'canyon',
      height,
      clearance: 9,
      steep: true,
      maxH: 170,
      cast: true,
    });
    if (spent()) yield;
    yield* this._strewSteps(isl, rng, 18, 'derrick', { min: 90, r: 9, height: 40, slopeMax: 6 });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 26, 'tank', { min: 90, r: 12.5, slopeMax: 5 });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 8, 'crane', { min: 90, r: 10, height: 50, slopeMax: 6 });
    if (spent()) yield;
    yield;
    yield* this._craneLoads(isl, 'canyon');
    if (spent()) yield;
    yield* this._strewSteps(isl, rng, 22, 'excavator', { min: 60, r: 12, slopeMax: 7 });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 34, 'pipes', { min: 80, r: 21, slopeMax: 6, flat: 2 });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 16, 'cablecar', { min: 60, r: 5, height: 32 });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 120, 'container', { min: 90, r: 6, slopeMax: 4, tints: TINTS.pod });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 240, 'rock', { min: 4, sc: [0.8, 3] });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 30, 'spire', { min: 20, sc: [0.6, 1.5], r: 12, height: 60, slopeMax: 30 });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 160, 'bush', { min: 10, tints: [0xb9c36a, 0xd9b060] });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 60, 'lamp', { min: 90, r: 1 });
    if (spent()) yield;
    yield;
    // natural arches leaping the run
    for (let u = f.u0 + 20; u < f.u1 + 250; u += 60) {
      if (spent(SL[23])) yield;
      const fr = this.frame(u);
      const s = 1.5;
      sc.addBasis(
        'arch',
        fr.p.x,
        fr.p.y + 4,
        fr.p.z,
        new Vector3(fr.r.x, 0, fr.r.z).normalize(),
        UP,
        new Vector3().crossVectors(new Vector3(fr.r.x, 0, fr.r.z).normalize(), UP),
        s,
        s,
        s,
        0xe0a070,
      );
    }
    // FLOODLIGHTS ALONG THE RUN (r13, SOL-G5: at nightfall the trench, s 10680-11700, was black walls and two cyan lines). A mast on
    // the canyon floor outside the run's lip every 40 m, sides in turn, its arm out over the lip and its lamps turned down into
    // the run; what they light is drawn in `_canyonLight` (afterScatter), once the land is made.
    this._canyonIsl = isl;
    this._canyonLamps = [];
    const p = new Vector3(),
      q = new Vector3();
    for (let u = 5340, k = 0; u < 5850; u += 20, k++) {
      if (spent(SL[23])) yield;
      const i = wrap(Math.round(u), t.count),
        side = k % 2 ? 1 : -1,
        w = t.halfWidth[i],
        kc = t.kc[i],
        span = kc > 1e-4 ? Math.min(w, Math.PI / kc) : w;
      // the lip, and the run's widest point (on a curved section, where its wall stands upright), all in this sample's frame
      sectionPoint(t, i, side * span, 0, p, null);
      const fr = this.frame(u),
        ox = fr.r.x * side,
        oz = fr.r.z * side,
        ol = Math.hypot(ox, oz) || 1,
        out = [ox / ol, oz / ol],
        reach = kc > 1e-4 ? Math.max(Math.abs((p.x - fr.p.x) * out[0] + (p.z - fr.p.z) * out[1]), Math.min(1 / kc, w)) : w,
        // (the mast 1.6 m outside the run's widest point; the head 4.5 m over the lip, the arm 3.3 m back in over the run)
        mx = fr.p.x + out[0] * (reach + 1.6),
        mz = fr.p.z + out[1] * (reach + 1.6),
        gy = this.groundAt(mx, mz, -1e9),
        hy = Math.max(p.y + 4.5, gy + 4);
      if (hy - gy > 60) continue;
      const ry = Math.atan2(-out[0], -out[1]);
      sc.add('runlamp', mx, hy, mz, ry, 1);
      sc.add('runmast', mx, gy - 0.2, mz, ry, 1, null, hy - gy - 0.9);
      sc.add('runfoot', mx, gy, mz, ry, 1);
      // the lamps' light: from their lenses, aimed across the run over the road at the opposite wall, 3 m over its lip (r13 round
      // 2, the coordinator: "it must light the WALLS in pools under each mast and leave the road a dark road")
      sectionPoint(t, i, -side * span, 0, q, null);
      q.y += 3;
      const H = [mx - out[0] * 3.3, hy - 1.2, mz - out[1] * 3.3],
        D = [q.x - H[0], q.y - H[1], q.z - H[2]],
        dl = Math.hypot(...D);
      this._canyonLamps.push({ H, D: D.map((v) => v / dl), i });
    }
  }

  /**
   * THE LIGHT OF THE RUN'S FLOODLIGHTS (r13, SOL-G5), after dark: what the lamps placed in `_canyon` light, laid over the run and the
   * canyon's land as a skin of light added to what is under it (additive, not lit by anything else): over the run, a strip
   * through the trench sampled across its section every 4 m; over the land, the land's own triangles near each lamp, a hand
   * proud of it. Each point takes from every lamp near it as a lamp lights: how squarely it faces the lamp, how near the
   * middle of the beam it lies, and less with distance; warm, the colour of the lenses. Nothing by day (`onPreset`).
   */
  _canyonLight(reg) {
    const L = this._canyonLamps,
      t = this.track;
    if (!L || !L.length) return;
    const WARM = [1.0, 0.56, 0.22],
      // (r13 round 2, GPU review 2: "the inside of the bobsled run is ONE EVEN PALE GREY-BEIGE PIPE from lip to lip: no pools under
      //  masts and no dark between them". The run's surface is near black at night, so even a few hundredths of light added to it
      //  turned it pale: the beam was 75 degrees wide and fell off with distance alone, and the tails of 23 lamps 45 m apart summed
      //  to a pale wash the length of the run. A floodlight's pool is made by its CONE: now the light is the beam (full within
      //  about 20 degrees of its axis, nothing past 30) over a gentle fall with distance, plus a faint spill that is gone within a
      //  few metres of the lamp. Under each mast a warm pool some 15 m long; between them the run is as dark as the road elsewhere.)
      light = (x, y, z, nx, ny, nz, spill, fall = 4, bf = 14) => {
        let I = 0;
        for (const l of L) {
          const lx = l.H[0] - x,
            ly = l.H[1] - y,
            lz = l.H[2] - z,
            d = Math.hypot(lx, ly, lz);
          if (d > 55 || d < 0.01) continue;
          const face = Math.max(0, (nx * lx + ny * ly + nz * lz) / d),
            c = -(l.D[0] * lx + l.D[1] * ly + l.D[2] * lz) / d,
            beam = smoothstep((c - 0.87) / 0.08);
          I += face * ((2.0 * beam) / (1 + (d / bf) ** 2) + spill / (1 + (d / fall) ** 2));
        }
        return Math.min(1, I);
      },
      pos = [],
      col = [];
    const pushCol = (c) => col.push(...c);
    // the run: across its section, every other sample
    const p = new Vector3(),
      n = new Vector3(),
      NA = 14,
      rows = [];
    for (let u = 5320; u <= 5870; u += 2) {
      const i = wrap(Math.round(u), t.count),
        w = t.halfWidth[i],
        kc = t.kc[i],
        span = kc > 1e-4 ? Math.min(w, Math.PI / kc) : w,
        row = [];
      for (let k = 0; k <= NA; k++) {
        sectionPoint(t, i, -span + (2 * span * k) / NA, 0.07, p, n);
        // (the walls, from a little under halfway up to the lips, take it all; the road down the middle of the run a third of it:
        //  16 December, the road's own fill taken down to almost nothing at night, the run's floor is lit by these lamps' pools
        //  and the headlamps, dark between the masts, where it was one even grey)
        const wf = 0.32 + 0.68 * smoothstep((Math.abs(-span + (2 * span * k) / NA) / span - 0.45) / 0.35),
          I = light(p.x, p.y, p.z, n.x, n.y, n.z, 0.05, 4, 16) * 0.45 * wf;
        row.push([p.x, p.y, p.z, WARM[0] * I, WARM[1] * I, WARM[2] * I]);
      }
      rows.push(row);
    }
    for (let r = 0; r + 1 < rows.length; r++)
      for (let k = 0; k < NA; k++) {
        const a = rows[r][k],
          b = rows[r][k + 1],
          c = rows[r + 1][k + 1],
          d = rows[r + 1][k];
        if (a[3] + b[3] + c[3] + d[3] < 0.004) continue;
        for (const V of [a, b, c, a, c, d]) {
          pos.push(V[0], V[1], V[2]);
          pushCol([V[3], V[4], V[5]]);
        }
      }
    // the land near the lamps: its own triangles, lifted 15 cm off it along their face, coloured by its own colour
    // (r14, the GPU review: "the canyon walls beyond the run are black": the land within MOONR of the masts also takes a faint cold
    //  moonlight, by how squarely each face looks up at the moon: walls and ledges read as rock in the dark, the run stays as it was)
    const isl = this._canyonIsl,
      MOONR = 150,
      MOON = [0.36, 0.83, 0.42],
      MOONI = 0.11,
      COLD = [0.55, 0.68, 1.0];
    if (isl && isl.built) {
      const G = isl.mesh.geometry,
        P = G.attributes.position.array,
        C = G.attributes.color.array,
        idx = G.index.array;
      for (let f = 0; f < idx.length; f += 3) {
        const ia = idx[f] * 3,
          ib = idx[f + 1] * 3,
          ic = idx[f + 2] * 3,
          cx = (P[ia] + P[ib] + P[ic]) / 3,
          cy = (P[ia + 1] + P[ib + 1] + P[ic + 1]) / 3,
          cz = (P[ia + 2] + P[ib + 2] + P[ic + 2]) / 3;
        let near = false;
        for (const l of L) if (Math.abs(l.H[0] - cx) < MOONR && Math.abs(l.H[2] - cz) < MOONR && Math.abs(l.H[1] - cy) < 90) near = true;
        if (!near) continue;
        const ux = P[ib] - P[ia],
          uy = P[ib + 1] - P[ia + 1],
          uz = P[ib + 2] - P[ia + 2],
          vx = P[ic] - P[ia],
          vy = P[ic + 1] - P[ia + 1],
          vz = P[ic + 2] - P[ia + 2];
        let nx = uy * vz - uz * vy,
          ny = uz * vx - ux * vz,
          nz = ux * vy - uy * vx;
        const nl = Math.hypot(nx, ny, nz) || 1;
        nx /= nl;
        ny /= nl;
        nz /= nl;
        if (ny < -0.2) {
          nx = -nx;
          ny = -ny;
          nz = -nz;
        }
        const out = [],
          // (the moon on the rock: faces turned to it a little lighter, cold, so the canyon's walls and ledges read beyond the run)
          mf = Math.max(0, nx * MOON[0] + ny * MOON[1] + nz * MOON[2]) ** 1.5 * MOONI;
        let sum = 0;
        for (const iv of [ia, ib, ic]) {
          const I = light(P[iv], P[iv + 1], P[iv + 2], nx, ny, nz, 0.1, 6, 26) * 0.55;
          sum += I + mf;
          out.push([
            P[iv] + nx * 0.15,
            P[iv + 1] + ny * 0.15,
            P[iv + 2] + nz * 0.15,
            C[iv] * (WARM[0] * I + COLD[0] * mf),
            C[iv + 1] * (WARM[1] * I + COLD[1] * mf),
            C[iv + 2] * (WARM[2] * I + COLD[2] * mf),
          ]);
        }
        if (sum < 0.01) continue;
        for (const V of out) {
          pos.push(V[0], V[1], V[2]);
          pushCol([V[3], V[4], V[5]]);
        }
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
    g.computeBoundingSphere();
    const mat = reg(
      new MeshBasicMaterial({
        vertexColors: true,
        blending: AdditiveBlending,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        fog: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -4,
        toneMapped: false,
      }),
    );
    const m = new Mesh(g, mat);
    m.matrixAutoUpdate = false;
    m.renderOrder = 3;
    m.visible = !!(this.ctx.preset || {}).night;
    this.group.add(m);
    this._runLight = m;
    this.stats.runLight = pos.length / 9;
  }

  // ── 10 · Carnival Point ──────────────────────────────────────────────
  *_carnival() {
    if (spent()) yield;
    const sc = this.sc.group('carnival'),
      rng = makeRng(111),
      t = this.track;
    if (spent()) yield;
    const f = featureOf(t, 'The Rollers');
    if (spent()) yield;
    const m = this.frame((f.u0 + f.u1) / 2 + 60);
    if (spent()) yield;
    const cx = m.p.x - 30,
      cz = m.p.z + 40;
    const isl = this._island({ cx, cz, rx: 360, rz: 460, res: 64, biome: 'fair', height: flatHeight(9, 12, 2.5), clearance: 6, maxH: 30 });
    if (spent()) yield;
    this.carnival = new Vector3(cx, 60, cz);
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 22, 'tent', { min: 6, sc: [0.8, 1.8], r: 14, height: 28 });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 130, 'stall', { min: 6, r: 4, tints: TINTS.cloth });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 5, 'coaster', { min: 6, r: 36, height: 46, sc: [0.9, 1.5] });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 260, 'balloonbunch', { min: 6, r: 1.5, sc: [1, 2.4] });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 120, 'flag', { min: 6, r: 1, tints: TINTS.cloth, sc: [1, 2], rot: this.wind });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 200, 'lamp', { min: 6, r: 1 });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 220, 'palm', { min: 5, sc: [0.9, 1.6] });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 120, 'tree', { min: 6, tints: TINTS.autumn });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 10, 'billboard', { min: 6, r: 10, height: 18, sc: [1, 1.8] });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(isl, rng, 60, 'house', { min: 6, r: 6, tints: TINTS.roof });
    if (spent()) yield;
    yield;
    // the pennants are strung across the approach and the run out, either side of the Rollers, not over them
    for (let u = f.u0 - 110; u < f.u1 + 150; u += 13) {
      if (spent(SL[52])) yield;
      this._bunting(this.frame(u));
    }
    if (spent()) yield;
    for (const d of [0.1, 0.5, 0.9]) {
      if (spent(SL[24])) yield;
      this._hover(f.u0 + (f.u1 - f.u0) * d, 1, 26, 8);
      this._hover(f.u0 + (f.u1 - f.u0) * d + 12, -1, 26, 8);
    }
    if (spent()) yield;
    for (let i = 0; i < 12; i++) {
      if (spent(SL[25])) yield;
      const x = cx + rng.range(-300, 300),
        z = cz + rng.range(-400, 400);
      sc.add('pier', x, 0, z, rng() * 3, 1);
    }
    // the big wheel
    if (spent()) yield;
    const side = this.frame(f.u0 + 30);
    if (spent()) yield;
    const wx = side.p.x - side.r.x * 150,
      wz = side.p.z - side.r.z * 150,
      R = 78;
    if (this.occ.free(wx, wz, 30, 0, 180)) {
      const s = new Geo(),
        g = new Geo();
      s.torus(R, 1.4, 0, 0, 0, 0xd8343a, 0, 0, 6.2832, 48);
      s.torus(R * 0.55, 0.8, 0, 0, 0, 0xfdf8ee, 0, 0, 6.2832, 36);
      for (let i = 0; i < 16; i++) {
        if (spent(SL[26])) yield;
        const an = (i / 16) * 6.2832;
        s.beam(0.7, R, 0.7, (Math.sin(an) * R) / 2, (Math.cos(an) * R) / 2, 0, 0xfdf8ee, 0, 0, -an);
        g.ball(2.2, Math.sin(an) * R, Math.cos(an) * R, 0, i % 2 ? [3.2, 0.5, 1.6] : [0.3, 2.2, 2.8], 1, 1, 1, 7);
        s.box(5, 4.4, 4, Math.sin(an) * R, Math.cos(an) * R - 6, 0, [0xd8343a, 0xf2b632, 0x2aa6a0, 0xff5fa8][i % 4]);
      }
      const wheel = new Group();
      wheel.add(new Mesh(s.build(), this.propMat), new Mesh(g.build(), this.glowMat));
      wheel.children[0].castShadow = true;
      wheel.position.set(wx, R + 14, wz);
      wheel.rotation.y = Math.atan2(side.t.x, side.t.z);
      this.group.add(wheel);
      this.wheel = wheel;
      const legs = new Geo();
      for (const k of [-1, 1]) {
        if (spent(SL[54])) yield;
        for (const j of [-1, 1]) {
          if (spent(SL[53])) yield;
          legs.beam(1.6, R + 26, 1.6, k * 22, (R + 14) / 2, j * 7, 0xfdf8ee, 0, 0, k * 0.36);
        }
      }
      const lm = new Mesh(legs.build(), this.propMat);
      lm.position.set(wx, 0, wz);
      lm.rotation.y = wheel.rotation.y;
      lm.castShadow = true;
      this.group.add(lm);
    }
  }

  // ── Lantern Bay's harbours ──────────────────────────────────────────────
  /**
   * LANTERN BAY'S HARBOURS (r13, the GPU review SOL-G15: from the climb and under the half-pipe the bay was "strewn with hundreds
   * of small boats, planks and wreck pieces pointing every which way, like confetti … random debris rather than a harbour").
   * The stilt huts, the piers, the boats and the lamps on piles were each strewn at random over the whole bay. A harbour is
   * the other way about: a fishing hamlet stands where the shore is, its huts on stilts in a row along the water's edge with
   * their walkways out, a jetty (one pier, or two end to end) straight out from the beach with the boats lying alongside it,
   * bow to the sea, and a pair of lit piles each side of the channel out; a few boats lie off it on their moorings, all head
   * to the wind. So the bay reads as a ring of hamlets round open water. Built after every island of the bay is raised (the
   * hills and the gardens are made after the bay), so the shores are known; each hamlet takes its shore's own line.
   */
  *_harbours() {
    const c = this.bayCentre;
    if (!c) return;
    const sc = this.sc.group('bay'),
      rng = makeRng(2207),
      wet = (x, z) => this.groundAt(x, z, -1e9) < -0.8,
      // what already stands in the water here (sea stacks, junks, buoys) and what each hamlet puts down: nothing goes in a disc
      keep = [];
    for (const b of this.sc.batches.values()) {
      const r = { seastack: 10, junk: 18, buoy: 3, warship: 60, lighthouse: 6 }[b.prop];
      if (!r) continue;
      for (let i = 0; i < b.mats.length; i += 16) {
        const x = b.mats[i + 12],
          z = b.mats[i + 14];
        if (Math.hypot(x - c.x, z - c.z) < 900) keep.push(x, z, r * Math.hypot(b.mats[i], b.mats[i + 1], b.mats[i + 2]));
      }
    }
    const clear = (x, z, r) => {
        for (let q = 0; q < keep.length; q += 3) if (Math.hypot(x - keep[q], z - keep[q + 1]) < r + keep[q + 2]) return false;
        return true;
      },
      // the first dry ground out from the middle of the bay along a heading (null: open sea that way)
      shoreAt = (a) => {
        const dx = Math.cos(a),
          dz = Math.sin(a);
        for (let r = 30; r < 720; r += 2) if (!wet(c.x + dx * r, c.z + dz * r)) return { x: c.x + dx * r, z: c.z + dz * r, r };
        return null;
      },
      // the water's edge along a line: from (x, z) seaward along (nx, nz), the first wet point after the land
      edge = (x, z, nx, nz) => {
        let dry = false;
        for (let d = -40; d < 90; d += 1.5) {
          if (!wet(x + nx * d, z + nz * d)) dry = true;
          else if (dry) return [x + nx * d, z + nz * d];
        }
        return null;
      },
      hamlets = [],
      mouths = [], // (where each hamlet's lit channel ends, out in the bay)
      why = (this._harbourWhy = { sea: 0, near: 0, ragged: 0, jetty: 0 });
    const N = 30;
    for (let i = 0; i < N; i++) {
      if (spent()) yield;
      const a = ((i + rng.range(-0.25, 0.25)) / N) * 6.283,
        S = shoreAt(a),
        S0 = shoreAt(a - 0.04),
        S1 = shoreAt(a + 0.04);
      if (!S || !S0 || !S1 || S.r < 60) {
        why.sea++;
        continue;
      }
      if (hamlets.some((h) => Math.hypot(h[0] - S.x, h[1] - S.z) < 130)) {
        why.near++;
        continue;
      }
      // the shore's own line here, and its normal out to the water
      let tx = S1.x - S0.x,
        tz = S1.z - S0.z;
      const tl = Math.hypot(tx, tz) || 1;
      tx /= tl;
      tz /= tl;
      let nx = -tz,
        nz = tx;
      if (nx * (c.x - S.x) + nz * (c.z - S.z) < 0) {
        nx = -nx;
        nz = -nz;
      }
      // (a ragged bit of coast, where the line across three headings is far off the heading in: no hamlet there)
      if (Math.abs(nx * Math.cos(a) + nz * Math.sin(a)) < 0.45) {
        why.ragged++;
        continue;
      }
      const ry = Math.atan2(-nz, nx), // (a pier and a hut have their length, and their walkway out, along their own +x)
        bow = Math.atan2(-nx, -nz), // (a boat's bow is its -z)
        at = (d, o) => [S.x + nx * d + tx * o, S.z + nz * d + tz * o];
      // the jetty: one pier, or two end to end, straight out from the beach
      let len = 0;
      for (let k = 0; k < 2; k++) {
        const [x, z] = at(19 + 40 * k, 0),
          [x2, z2] = at(40 * k + 2, 0);
        if (!wet(x, z) || !wet(x2, z2) || !this.occ.free(x, z, 22, -2, 14) || !clear(x, z, 20)) {
          why.jetty++;
          break;
        }
        if (k === 1 && rng() < 0.4) break;
        sc.add('pier', x, 0, z, ry, 1);
        // (its deck, as a row of discs as wide as it: a boat may lie alongside, a hut a few metres off)
        for (let d = -18; d <= 18; d += 4.5) keep.push(x + nx * d, z + nz * d, 2.6);
        len = 40 * k + 40;
      }
      if (!len) continue;
      hamlets.push([S.x, S.z]);
      mouths.push(at(len + 200, 0));
      // the boats alongside, both sides, bow out: not every berth taken
      for (const side of [-1, 1])
        for (let d = 9; d < len - 4; d += 12.5) {
          if (spent()) yield;
          const sz = rng.range(0.8, 1.15),
            tint = rng.pick(TINTS.hull),
            take = rng() < 0.7,
            [x, z] = at(d + rng.range(-1, 1), side * (2.9 + 2.3 * sz + 0.4));
          if (take && wet(x, z) && clear(x, z, 2.4) && this.occ.free(x, z, 6, -2, 12)) {
            sc.add('boat', x, 0, z, bow + rng.range(-0.03, 0.03), sz, tint);
            keep.push(x, z, 4.8 * sz);
          }
        }
      // the huts on stilts in a row along the edge either side of the jetty root, walkways out
      for (const side of [-1, 1])
        for (let k = 1; k <= 3; k++) {
          if (spent()) yield;
          const o = side * (k * 21 + rng.range(-2, 2)),
            [bx, bz] = at(0, o),
            e = edge(bx, bz, nx, nz),
            sc1 = rng.range(0.9, 1.15),
            tint = rng.pick(TINTS.roof);
          if (!e) break;
          const x = e[0] + nx * 12 * sc1,
            z = e[1] + nz * 12 * sc1;
          if (!wet(x, z) || !clear(x, z, 8 * sc1) || !this.occ.free(x, z, 16, -2, 14)) break;
          sc.add('huts', x, 0, z, ry + rng.range(-0.12, 0.12), sc1, tint);
          keep.push(x, z, 9 * sc1);
        }
      // the channel out: two pairs of lit piles beyond the jetty's head
      // (LIT FAIRWAYS, 16 December: the owner, of the way down The Plunge, "the old build has lots of little lights in the water you
      //  could see on the way down ... the current build it feels less lit in comparison.. more empty". The lit piles strewn over
      //  the whole bay were laid out as two pairs a hamlet in round 13, and open water was left dark and empty. Now each hamlet's
      //  channel is marked out to sea, a pair of lit piles every 26 m for up to 180 m: lines of warm lights over dark water that
      //  lead into each harbour, a fishing village's fairway, not confetti. Where the water ends or anything is in the way, the
      //  pair is left out.)
      for (let d = len + 14; d < len + 200; d += 26)
        for (const side of [-1, 1]) {
          const [x, z] = at(d, side * 13);
          if (!wet(x, z) || !clear(x, z, 2) || !this.occ.free(x, z, 3, 0, 10)) continue;
          sc.add('lamppile', x, 0, z, x + z, 1);
          sc.add('lamp', x, 3.4, z, 0, 0.8);
          keep.push(x, z, 2);
        }
      // and a few boats lying off on their moorings, head to the wind
      for (let k = 0; k < 3; k++) {
        const [x, z] = at(len + rng.range(20, 70), rng.range(-55, 55)),
          sz = rng.range(0.8, 1.3),
          tint = rng.pick(TINTS.hull);
        if (wet(x, z) && clear(x, z, 7) && this.occ.free(x, z, 8, -2, 14)) {
          sc.add('boat', x, 0, z, 2.2 + rng.range(-0.25, 0.25), sz, tint);
          keep.push(x, z, 6 * sz);
        }
      }
    }
    // THE FAIRWAYS ACROSS THE BAY (16 December, with the lit channels above): from the end of each hamlet's lit channel, its
    // fairway runs on to the middle of the bay marked by lit buoys, one every 40 m, sides in turn, their green lanterns riding the
    // swell. From The Plunge they are lines of small lights over the dark water converging on the middle of the bay.
    for (const [mx, mz] of mouths) {
      const dx = c.x - mx,
        dz = c.z - mz,
        L = Math.hypot(dx, dz);
      if (L < 120) continue;
      const ux = dx / L,
        uz = dz / L;
      for (let d = 30, k = 0; d < L - 70; d += 40, k++) {
        if (spent()) yield;
        const o = k % 2 ? 11 : -11,
          x = mx + ux * d - uz * o,
          z = mz + uz * d + ux * o;
        if (!wet(x, z) || !clear(x, z, 4) || !this.occ.free(x, z, 4, -2, 9)) continue;
        sc.add('buoy', x, 0, z, 0, 1.2);
        keep.push(x, z, 4);
      }
    }
  }

  // ── far horizon: sea stacks and sky islands for depth ────────────────
  *_horizon() {
    const sc = this.sc.group('horizon'),
      rng = makeRng(123),
      b = this.track.bounds;
    yield* this._harbours();
    if (spent()) yield;
    const cx = (b.minX + b.maxX) / 2,
      cz = (b.minZ + b.maxZ) / 2;
    if (spent()) yield;
    for (let i = 0; i < 46; i++) {
      if (spent(SL[27])) yield;
      const a = rng() * 6.283,
        r = rng.range(2300, 7000),
        s = rng.range(3, 11),
        x = cx + Math.cos(a) * r,
        z = cz + Math.sin(a) * r,
        sy = s * rng.range(0.7, 1.6);
      // (four shapes of stack in turn, so the skyline is not one drum repeated: the GPU review, SOL-G3. By the count, not by the
      //  random stream, so nothing else on the horizon moves)
      if (this.occ.free(x, z, 18 * s, -10, 44 * sy)) sc.add(['seastack', 'seaspire', 'seatwin', 'seacrag'][i % 4], x, -10, z, a, s, null, sy);
    }
    if (spent()) yield;
    for (let i = 0; i < 40; i++) {
      if (spent(SL[28])) yield;
      const a = rng() * 6.283,
        r = rng.range(900, 4200),
        s = rng.range(1.5, 6),
        x = cx + Math.cos(a) * r,
        z = cz + Math.sin(a) * r,
        y = rng.range(260, 900);
      if (this.occ.free(x, z, 30 * s, y - 50 * s, y + 20 * s)) {
        sc.add('floatrock', x, y, z, a, s);
        if (rng() < 0.5)
          for (let k = 0; k < 5; k++) {
            if (spent(SL[55])) yield;
            sc.add('cypress', x + rng.range(-9, 9) * s, y + 1.5 * s, z + rng.range(-9, 9) * s, 0, s * 0.8);
          }
      }
    }
    // open-sea traffic
    if (spent()) yield;
    for (let i = 0; i < 60; i++) {
      if (spent(SL[29])) yield;
      const a = rng() * 6.283,
        r = rng.range(700, 3200),
        x = cx + Math.cos(a) * r,
        z = cz + Math.sin(a) * r;
      // (r13 round 2, the coordinator after GPU review 2: "loose boats still scattered across the bay at s 360-480 at noon",
      //  pointing every which way. Boats under sail at sea are all on the wind: each now sails across it on one tack or the
      //  other, within 10 degrees. The same random numbers are drawn, so nothing else moves.)
      if (this.occ.free(x, z, 20, -2, 30)) {
        const kind = rng() < 0.2 ? 'junk' : 'boat',
          h = rng();
        sc.add(kind, x, 0, z, (this.wind || 0) + (h < 0.5 ? 1.35 : -1.35) + (((h * 2) % 1) - 0.5) * 0.35, rng.range(1, 2), rng.pick(TINTS.hull));
      }
    }
  }

  // ── things that follow the road everywhere ───────────────────────────
  /**
   * THE LANDING AT s 3538 STOOD ON NOTHING (round 15: "a lower road crosses right under its nose, so the pier could not stand
   * there"). There is no lower road: Extras' `routesStep` asks the coarse road grid (Occupancy, 16 m cells and their neighbours)
   * whether any road lies more than 9 m under the deck within about 40 m, and the road it found is this landing's OWN descent,
   * 33-48 m on and 9-13 m lower. So the landing gets the pier every other landing has, made the same way and of the same props
   * (x_pierlad / x_pier lifts, x_pierfoot, x_pierhead): under the girders' second panel point, two rows in from the nose, the
   * head's bearings under the strut there. Only where the shared step refused it for that reason alone (no other road within
   * the deck's half-width + 4 m below, high over open ground, the right way up).
   */
  *_landingPiers() {
    if (spent()) yield;
    // (round 17: the shared step now asks the exact question itself (Extras `through`: does a road pass where the pier stands?)
    //  and stands this pier, the same props by the same arithmetic; this step would stand a second one in it)
    if (!this._ownLandingPier) return;
    const sc = this.sc.group('routes'),
      t = this.track,
      n = t.count,
      surf = (i) => (t.open && (i < 0 || i >= n) ? false : !!(t.flags[t._ix(i)] & 1)),
      kc = (i) => t.kc[t._ix(i)] > 1e-4;
    let k = 0;
    for (let i = 0; i < n; i++) {
      if (spent(SL[30])) yield;
      if (!surf(i) || surf(i - 1) || (t.open && i === 0) || kc(i)) continue;
      let len = 15;
      for (let r = 1; r <= 15; r++)
        if (!surf(i + r) || kc(i + r)) {
          len = r - 1;
          break;
        }
      if (len < 4) continue;
      // (the girder's depth at its second panel point, as render/TrackMesh.js `_buildNoses` draws it)
      const rp = Math.min(4, len - 1),
        span = Math.min(len, 14),
        rr = 2,
        dep = rr <= rp ? 0.46 + (1.9 - 0.46) * Math.pow(rr / rp, 0.7) : 0.95,
        depth = 0.25 + 2.75 * Math.pow(Math.max(0, 1 - rr / span), 0.85),
        f = this.frame(i + rr);
      if (f.n.y < 0.75) continue;
      const w = Math.max(0.6, f.hw / 11),
        top = f.p.y - f.n.y * (dep + depth + 0.11) - Math.abs(f.r.y) * 7.4 * w,
        g = this.groundAt(f.p.x, f.p.z, this.ctx.theme.floor ?? 0),
        gap = top - g;
      if (gap < 9 || gap > 400) continue;
      // (the shared step stands one wherever the grid sees no road beneath: then it is already there)
      if (!(this.occ.roadAbove(f.p.x, f.p.z, 8) < f.p.y - 9)) continue;
      // (a real road under it, of the circuit or a route, within its half-width + 4 m of the pier: then a portal is wanted, not this)
      let under = false;
      for (const T of [t, ...(t.routes || [])]) {
        for (let j = 0; j < T.count && !under; j++) {
          if (T === t && Math.abs(j - i) < 40) continue;
          const y = T.pos[j * 3 + 1];
          if (y > f.p.y - 9) continue;
          if (Math.hypot(T.pos[j * 3] - f.p.x, T.pos[j * 3 + 2] - f.p.z) < T.halfWidth[j] + 4 + 2 * w) under = true;
        }
      }
      if (under) continue;
      const ry = Math.atan2(f.t.x, f.t.z),
        ws = Math.min(1.45 * w, Math.max(w, gap / 45)),
        H = gap - 2.0 * w,
        N = Math.max(1, Math.round(H / 12)),
        h = H / N,
        T = 0.2 * Math.min(1, H / 50),
        lad = k++ % 2 === 0 ? 'x_pierlad' : 'x_pier';
      for (let q = 0; q < N; q++) sc.add(lad, f.p.x, g + q * h, f.p.z, ry, ws * (1 - (T * q) / N), null, h);
      sc.add('x_pierfoot', f.p.x, g, f.p.z, ry, ws);
      sc.add('x_pierhead', f.p.x, top, f.p.z, ry, w);
      this._landingPierAt = [+f.p.x.toFixed(1), +top.toFixed(1), +f.p.z.toFixed(1), +g.toFixed(1)];
    }
  }
  *_trackside() {
    if (spent()) yield;
    const sc = this.sc.group('trackside'),
      t = this.track,
      n = t.count;
    // sign-posts of light before every set piece: a pair of tall beacons
    if (spent()) yield;
    for (const f of t.features) {
      if (spent(SL[30])) yield;
      const fr = this.frame(f.u0 - 14);
      if (fr.kc > 1e-3 || Math.abs(fr.r.y) > 0.4 || fr.n.y < 0.5) continue;
      for (const s of [1, -1]) {
        if (spent(SL[56])) yield;
        // (on the ground beside the road where there is ground at the road's height; where the road is on a bridge or banked
        //  out over the sea, fixed to the edge of the road itself, at the height that edge is: one stood in the air 2.5 m
        //  off the low side of a banked bridge)
        const q = fr.hw + 2.4,
          d = this.groundAt(fr.p.x + fr.r.x * s * q, fr.p.z + fr.r.z * s * q, -1e9) > fr.p.y + fr.r.y * s * q - 0.4 ? q : fr.hw + 0.9;
        sc.add(
          'flag',
          fr.p.x + fr.r.x * s * d,
          fr.p.y + fr.r.y * s * d - 0.25,
          fr.p.z + fr.r.z * s * d,
          this.wind,
          1.5,
          f.type === 'jump' ? 0xff5fa8 : 0x39d3e6,
        );
      }
    }
    if (spent()) yield;
    void n;
    yield;
  }

  _buildTowers(reg) {
    const mat = makeTowerMaterial(reg);
    // (r13, SOL-G7: each tower takes its own place on the window sheet, shifted by whole bays and floors by where it stands, so no
    //  two show the same lights. Parts with no windows have u below zero and are left where they are: Props.js makeTowerMaterial.)
    const install = () => {
      const d = Object.getOwnPropertyDescriptor(mat, 'onBeforeCompile');
      if (d && d.get) return;
      let inner = d ? d.value : null;
      Object.defineProperty(mat, 'onBeforeCompile', {
        configurable: true,
        get: () => (sh, r) => {
          if (inner) inner(sh, r);
          sh.vertexShader = sh.vertexShader.replace(
            '#include <uv_vertex>',
            `#include <uv_vertex>
            #ifdef USE_INSTANCING
            if (uv.x >= 0.0) {
              vec2 ip = instanceMatrix[3].xz;
              vec2 o = floor(fract(sin(vec2(dot(ip, vec2(12.9898, 78.233)), dot(ip, vec2(39.346, 11.135)))) * 43758.5453) * vec2(16.0, 32.0)) / vec2(16.0, 32.0);
              vMapUv += o; vEmissiveMapUv += o;
            }
            #endif`,
          );
        },
        set: (f) => {
          inner = f;
        },
      });
      mat.needsUpdate = true;
    };
    install();
    (this._lifeInstalls = this._lifeInstalls || []).push(install);
    mat.customProgramCacheKey = () => 'towerwin' + (mat.defines && mat.defines.USE_CSM ? ':csm' : '');
    for (const T of this.towers) {
      const count = T.mats.length / 16;
      if (!count) continue;
      const im = new InstancedMesh(T.geo, mat, count);
      im.instanceMatrix.array.set(T.mats);
      const c = new Color();
      for (let i = 0; i < count; i++) im.setColorAt(i, c.setRGB(T.cols[i * 3], T.cols[i * 3 + 1], T.cols[i * 3 + 2]));
      im.castShadow = true;
      im.receiveShadow = true;
      im.matrixAutoUpdate = false;
      im.computeBoundingSphere();
      im.computeBoundingBox();
      this.group.add(im);
      this.stats.props += count;
      this.stats.draws++;
    }
  }

  // ── life in the sky ──────────────────────────────────────────────────
  *_skyLife() {
    if (spent()) yield;
    const rng = makeRng(7),
      b = this.track.bounds,
      P = this.props;
    if (spent()) yield;
    const cx = (b.minX + b.maxX) / 2,
      cz = (b.minZ + b.maxZ) / 2;
    if (spent()) yield;
    const mover = (prop, tint, fn) => {
      const grp = new Group();
      const m = new Mesh(P[prop].solid, this.propMat);
      m.castShadow = false;
      grp.add(m);
      if (P[prop].glow) grp.add(new Mesh(P[prop].glow, this.glowMat));
      void tint;
      this.group.add(grp);
      this.movers.push({ grp, fn });
      return grp;
    };
    // WHAT FLIES, AND WHERE IT MAY (the review of 12 December: "none may pass through road, a tower, a floating island or each
    // other"). Every path is walked before anything is put on it: each point of it, with the size of the thing at that scale,
    // must be clear of the road (at any height near it), of the land, of every tower, of every floating island and sun ring,
    // and of every path already taken. Each kind keeps to its own height: balloons low (150 to 380 m), airships over the
    // tallest tower (430 to 640 m), the whales above them all (720 m up), the airliners far above that.
    const obst = [];
    for (const bt of this.sc.batches.values()) {
      if (bt.prop !== 'floatrock' && bt.prop !== 'sunring' && bt.prop !== 'mast' && bt.prop !== 'airship') continue;
      const g = P[bt.prop].solid;
      if (!g.boundingSphere) g.computeBoundingSphere();
      const bs = g.boundingSphere;
      for (let i = 0; i + 15 < bt.mats.length; i += 16) {
        const k = Math.hypot(bt.mats[i], bt.mats[i + 1], bt.mats[i + 2]);
        obst.push([bt.mats[i + 12] + bs.center.x * k, bt.mats[i + 13] + bs.center.y * k, bt.mats[i + 14] + bs.center.z * k, bs.radius * k]);
      }
    }
    const taken = [],
      clearAt = (x, y, z, R) => {
        if (!this.occ.free(x, z, R + 10, y - R - 10, y + R + 10)) return false;
        if (this.groundAt(x, z, -1e9) > y - R - 30) return false;
        for (const o of obst) if ((o[0] - x) ** 2 + (o[1] - y) ** 2 + (o[2] - z) ** 2 < (o[3] + R + 15) ** 2) return false;
        for (const T of this.towers)
          for (let k = 0; k < T.mats.length; k += 16)
            if (
              Math.hypot(T.mats[k + 12] - x, T.mats[k + 14] - z) < R + 60 &&
              y - R < T.mats[k + 13] + T.h * Math.hypot(T.mats[k + 4], T.mats[k + 5], T.mats[k + 6]) * 1.15 + 20
            )
              return false;
        for (const t of taken) for (const q of t.pts) if ((q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2 < (q[3] + R + 12) ** 2) return false;
        return true;
      },
      // (a path: a closed loop of points, each [x, y, z, R]; taken if every point is clear)
      // (where a mover's body is, from where it is put: the middle of its bounding sphere, which turns with it about y)
      body = (prop, k) => {
        const g = P[prop].solid;
        if (!g.boundingSphere) g.computeBoundingSphere();
        const c = g.boundingSphere.center;
        return { dy: c.y * k, R: (g.boundingSphere.radius + Math.hypot(c.x, c.z)) * k };
      },
      take = (pts) => {
        for (const q of pts) if (!clearAt(q[0], q[1], q[2], q[3])) return false;
        taken.push({ pts });
        return true;
      };
    this.stats.sky = { balloon: 0, airship: 0, whale: 0 };
    // airships on patrol (first: the biggest loops, the fewest places for them)
    if (spent()) yield;
    {
      const B = body('airship', 2.2),
        R0 = B.R; // (the airship's own size, drawn at 2.2)
      for (let i = 0; i < 4; i++) {
        if (spent(SL[32])) yield;
        let done = false;
        for (let k = 0; k < 30 && !done; k++) {
          if (spent()) yield;
          const r = 900 + i * 420 + ((k % 6) - 2.5) * 70,
            y = 450 + i * 50 + Math.floor(k / 6) * 26,
            sp = 0.012 + i * 0.003,
            ph = i * 1.7,
            pts = [];
          if (y > 660) break;
          for (let j = 0; j < 72; j++) {
            const an = (j / 72) * 6.283;
            pts.push([cx + Math.cos(an) * r, y + B.dy, cz + Math.sin(an) * r * 1.2, R0]);
          }
          if (!take(pts)) continue;
          done = true;
          this.stats.sky.airship++;
          const g = mover('airship', null, (o, t) => {
            const a = t * sp + ph;
            o.position.set(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r * 1.2);
            o.rotation.y = -a + Math.PI;
          });
          g.scale.setScalar(2.2);
        }
      }
    }
    // THE FLIGHT (r13 round 2, the coordinator: "NO FIGHTER FLIES on Solstice: `jetfly` is defined and never placed"; the owner
    // asked for these fighters himself, gear that tucks, engines lit when on, and to see them at nightfall). Three of the sea
    // carrier's interceptors, on their rings on the starboard side, away from the road down the deck's middle and from the fort
    // (and its rockets) to port: each in turn lifts straight up off its ring on its drives, tucks its gear at 6 m, runs out to
    // starboard climbing, flies a long oval round the bay well clear of the road, comes back, hovers over its ring and lets down
    // on to it, gear out, and sits there until its next turn. Parked it is the deck's `jet` (gear down, floodlit); off the deck
    // it is `jetfly` (gear up, drives alight, its running lights), with the game's exhaust (render/Plume.js) hung on it only
    // while it flies. The oval is walked like every other flight path (clear of road, land, towers, islands and the others).
    if (spent()) yield;
    if (this._flight && this.props.jetfly && this.props.jet) {
      const F = this._flight,
        R = F.r.clone().setY(0).normalize(),
        T = F.t.clone().setY(0).normalize(),
        Bj = body('jetfly', 1),
        HOV = 14;
      let path = null;
      for (const side of [1, -1])
        for (const off of [700, 850, 1000])
          for (const dy of [170, 230, 300]) {
            if (path) break;
            const C = F.mid.clone().addScaledVector(R, side * off),
              A = 560,
              B = 320,
              y = F.mid.y + dy,
              pts = [];
            for (let j = 0; j < 48; j++) {
              const an = (j / 48) * 6.283;
              pts.push([C.x + T.x * Math.cos(an) * A + R.x * Math.sin(an) * B, y, C.z + T.z * Math.cos(an) * A + R.z * Math.sin(an) * B, Bj.R + 30]);
            }
            // (and the run out to it and back, beyond 80 m from the deck)
            const E = new Vector3(C.x - R.x * side * B, y, C.z - R.z * side * B);
            for (let k = 0.2; k < 1; k += 0.1) {
              const q = F.mid.clone().lerp(E, k);
              if (q.distanceTo(F.mid) > 80) pts.push([q.x, F.mid.y + HOV + (y - F.mid.y - HOV) * k, q.z, Bj.R + 20]);
            }
            if (take(pts)) path = { C, A, B, y, side };
          }
      this.stats.sky.jets = 0;
      if (path) {
        if (!this._jetTime) this.timeUniforms.push((this._jetTime = { value: 0 }));
        const { C, A, B, y, side } = path,
          PER = 96,
          sm = (x) => x * x * (3 - 2 * x),
          // where the oval is entered and left: its point nearest the carrier
          a0 = side > 0 ? -Math.PI / 2 : Math.PI / 2,
          ov = (an) => new Vector3(C.x + T.x * Math.cos(an) * A + R.x * Math.sin(an) * B, y, C.z + T.z * Math.cos(an) * A + R.z * Math.sin(an) * B),
          E = ov(a0);
        F.jets.forEach((J, j) => {
          const P0 = J.p,
            H = P0.clone().setY(P0.y + HOV),
            ph = j * 9.5,
            at = (tt, out) => {
              // seconds into this jet's cycle: 0-8 parked, 8-12 up, 12-20 out, 20-80 the oval, 80-88 back, 88-92 down, 92-96 parked
              const c = (((tt + ph) % PER) + PER) % PER;
              if (c < 8 || c >= 92) return (out.copy(P0), 0);
              if (c < 12) return (out.copy(P0).setY(P0.y + HOV * sm((c - 8) / 4)), 1);
              if (c < 20) {
                const k = sm((c - 12) / 8);
                return (
                  out
                    .copy(H)
                    .lerp(E, k)
                    .setY(H.y + (y - H.y) * k * k),
                  2
                );
              }
              if (c < 80) return (out.copy(ov(a0 + side * ((c - 20) / 60) * 6.283)), 3);
              if (c < 88) {
                const k = sm((c - 80) / 8);
                return (
                  out
                    .copy(E)
                    .lerp(H, k)
                    .setY(y + (H.y - y) * (1 - (1 - k) * (1 - k))),
                  4
                );
              }
              return (out.copy(P0).setY(P0.y + HOV * (1 - sm((c - 88) / 4))), 5);
            };
          const parked = mover('jet', null, (o, tt) => {
            const ph2 = at(tt, o.position);
            o.rotation.set(0, J.yaw, 0);
            o.visible = ph2 === 0 || (ph2 === 1 && o.position.y < P0.y + 6) || (ph2 === 5 && o.position.y < P0.y + 6);
          });
          parked.children[0].material = this.sc.mats && this.sc.mats.floodlit ? this.sc.mats.floodlit : this.propMat;
          const q = new Vector3(),
            q2 = new Vector3();
          let yawNow = J.yaw;
          const fly = mover('jetfly', null, (o, tt) => {
            const ph2 = at(tt, o.position);
            o.visible = !(ph2 === 0 || (ph2 === 1 && o.position.y < P0.y + 6) || (ph2 === 5 && o.position.y < P0.y + 6));
            if (!o.visible) return;
            let bank = 0;
            if (ph2 >= 2 && ph2 <= 4) {
              at(tt + 0.25, q);
              const vx = q.x - o.position.x,
                vz = q.z - o.position.z;
              if (vx * vx + vz * vz > 0.01) {
                const want = Math.atan2(-vx, -vz);
                let d = want - yawNow;
                d = Math.atan2(Math.sin(d), Math.cos(d));
                yawNow += d * (ph2 === 3 ? 1 : 0.35);
                if (ph2 === 3) bank = side * 0.55;
              }
              void q2;
            } else if (ph2 === 1) yawNow = J.yaw;
            o.rotation.set(0, yawNow, bank, 'YXZ');
          });
          fly.add(plumes(interceptorPlumes('solstice', false), this._jetTime));
          this.stats.sky.jets++;
        });
      }
    }
    // sky whales, because why not: over everything else
    if (spent()) yield;
    for (let i = 0; i < 3; i++) {
      if (spent(SL[33])) yield;
      const sz = 2.6 + i,
        B = body('whale', sz),
        R0 = B.R;
      let done = false;
      for (let k = 0; k < 24 && !done; k++) {
        if (spent()) yield;
        const r = 700 + i * 520 + ((k % 4) - 1.5) * 90,
          y = 720 + i * 150 + Math.floor(k / 4) * 40,
          sp = 0.02 - i * 0.004,
          ph = i * 2.4,
          pts = [];
        for (let j = 0; j < 72; j++) {
          const an = (j / 72) * 6.283;
          for (const dy of [-25, 25]) pts.push([cx + 200 + Math.cos(an) * r, y + dy + B.dy, cz + Math.sin(an) * r, R0]);
        }
        if (!take(pts)) continue;
        done = true;
        this.stats.sky.whale++;
        // (it swims: the body bends and the flukes stroke in its own material, LIFE.skywhale (SolsticeLife.js), which knows
        //  which whale it is by its size; here only its line: round the circle, rising and sinking, the nose up as it climbs
        //  and down as it sinks, banked into the turn, never turned on the spot)
        const vh = sp * r;
        const g = mover('whale', null, (o, t) => {
          const a = t * sp + ph;
          o.position.set(cx + 200 + Math.cos(a) * r, y + Math.sin(t * 0.2 + ph) * 25, cz + Math.sin(a) * r);
          o.rotation.set(Math.atan2(5 * Math.cos(t * 0.2 + ph), vh), -a + Math.PI, -0.16 - Math.sin(t * 0.05 + ph) * 0.05, 'YXZ');
        });
        g.children[0].material = this._lifeMat('skywhale', false);
        if (g.children[1]) g.children[1].material = this._lifeMat('skywhale', true);
        // (so that the three are drawn together, as movers of one shape and material are (`_instanceMovers`): that is done only
        //  for a material some instanced mesh already draws with, which this one is not; so a hidden, empty one is made with it)
        if (!this._whaleInst) {
          this._whaleInst = true;
          for (const m of g.children) {
            const im = new InstancedMesh(m.geometry, m.material, 1);
            im.count = 0;
            im.visible = false;
            this.group.add(im);
          }
        }
        g.scale.setScalar(sz);
      }
    }
    // hot-air balloons drifting on the evening air, each round a circle of its own that nothing else comes into
    if (spent()) yield;
    for (let i = 0; i < 26 * this.density; i++) {
      if (spent(SL[31])) yield;
      const x = cx + rng.range(-1700, 1700),
        z = cz + rng.range(-1900, 1900),
        y = rng.range(150, 380),
        ph = rng() * 6,
        s = rng.range(1.4, 3),
        B = body('balloon', s),
        R0 = B.R,
        pts = [];
      for (let j = 0; j < 12; j++) {
        const an = (j / 12) * 6.283;
        for (const dy of [-6, 6]) pts.push([x + Math.cos(an) * 30, y + dy + B.dy, z + Math.sin(an) * 30, R0]);
      }
      if (!take(pts)) continue;
      this.stats.sky.balloon++;
      const g = mover('balloon', null, (o, t) => {
        o.position.set(x + Math.sin(t * 0.05 + ph) * 30, y + Math.sin(t * 0.3 + ph) * 6, z + Math.cos(t * 0.04 + ph) * 30);
      });
      g.scale.setScalar(s);
      g.children[0].material = this.balloonMats ? this.balloonMats[0] : this.propMat;
      if (this._balloonTints) g.children[0].geometry = this._balloonGeo(i % 5, g.children[0].geometry);
    }
    // airliners with contrails, high overhead
    if (spent()) yield;
    const trailMat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `precision highp float; varying vec2 vUv; void main(){ float a = smoothstep(0.0, 0.04, vUv.y) * (1.0 - vUv.y) * (1.0 - abs(vUv.x * 2.0 - 1.0)); gl_FragColor = vec4(vec3(1.6, 1.25, 1.05), a * 0.75); }`,
    });
    if (spent()) yield;
    for (let i = 0; i < 3; i++) {
      if (spent(SL[34])) yield;
      const dir = rng() * 6.283,
        y = 1500 + i * 500,
        off = rng.range(-1500, 1500),
        sp = 150 + i * 30,
        span = 16000,
        ph = rng() * span;
      const g = this._airliner(mover, (o, t) => {
        const d = ((t * sp + ph) % span) - span / 2;
        o.position.set(cx + Math.cos(dir) * d - Math.sin(dir) * off, y, cz + Math.sin(dir) * d + Math.cos(dir) * off);
        o.rotation.y = Math.atan2(-Math.cos(dir), -Math.sin(dir));
      });
      g.scale.setScalar(2.5);
      const tg = new BufferGeometry();
      const L = 1400;
      tg.setAttribute('position', new BufferAttribute(new Float32Array([-2.5, 0, 12, 2.5, 0, 12, -9, 0, L, 9, 0, L]), 3));
      tg.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2));
      tg.setIndex([0, 2, 1, 1, 2, 3]);
      for (const x of [-10, 10]) {
        if (spent(SL[35])) yield;
        const tm = new Mesh(tg, trailMat);
        tm.position.x = x;
        tm.frustumCulled = false;
        g.add(tm);
      }
    }
    // birds: three flocks, each streaming round its own part of the island, every bird jointed and beating, gliding and
    // banking as a bird does, all in the vertex shader (SolsticeLife.js `skyBirds`)
    if (spent()) yield;
    {
      // (each flock's line is walked first, as everything else that flies here: clear of the land and what stands on it by the
      //  flock's spread, of towers, floating islands, airships, balloons and whales. Where its own place is not clear, it is
      //  flown higher, then smaller.)
      const anchors = [new Vector3(0, 300, -150), this.bayCentre.clone().setY(120), this.carnival.clone().setY(160)],
        sz = [1, 1, 1];
      for (let f = 0; f < 3; f++) {
        let ok = false;
        for (const s of [1, 0.75, 0.5])
          for (let dy = 0; dy <= 300 && !ok; dy += 25) {
            if (spent()) yield;
            const c = anchors[f].clone();
            c.y += dy;
            const pts = [];
            for (let j = 0; j < 160; j++) {
              const q = birdRoute((j / 160) * 6.283 * 4, c, f, s);
              pts.push([q[0], q[1], q[2], BIRD_SPREAD]);
            }
            if (take(pts)) {
              ok = true;
              anchors[f].y = c.y;
              sz[f] = s;
            }
          }
        if (!ok) anchors[f].y += 300; // (nowhere clear: well up out of the way)
      }
      this.stats.sky.birds = anchors.map((c, f) => Math.round(c.y) + '@' + sz[f]).join(' ');
      const B = skyBirds(rng, Math.round(360 * this.density), anchors[0], anchors[1], anchors[2], sz);
      this.birdMat = B.mat;
      this.group.add(B.mesh);
    }
    // paper lanterns rising over the bay
    if (spent()) yield;
    const LN = Math.round(1400 * this.density),
      lp = new Float32Array(LN * 3),
      ls = new Float32Array(LN);
    if (spent()) yield;
    // (each rises from the water to 306 m and starts again: none where a road, a floating island or a sea stack's cap is over it,
    //  or it would rise through it)
    const overhead = (x, z) => this.occ.skyGap(x, z, 24) < 24 || obst.some((o) => o[1] - o[3] < 330 && Math.hypot(o[0] - x, o[2] - z) < o[3] + 12);
    for (let i = 0; i < LN; i++) {
      if (spent(SL[38])) yield;
      let a = rng() * 6.283,
        r = Math.sqrt(rng()) * 620;
      for (let k = 0; k < 24 && overhead(this.bayCentre.x + Math.cos(a) * r, this.bayCentre.z + Math.sin(a) * r * 1.2); k++) {
        a = rng() * 6.283;
        r = Math.sqrt(rng()) * 620;
      }
      lp[i * 3] = this.bayCentre.x + Math.cos(a) * r;
      lp[i * 3 + 1] = rng() * 300;
      lp[i * 3 + 2] = this.bayCentre.z + Math.sin(a) * r * 1.2;
      ls[i] = rng();
    }
    if (spent()) yield;
    const lg = new BufferGeometry();
    if (spent()) yield;
    lg.setAttribute('position', new BufferAttribute(lp, 3));
    if (spent()) yield;
    lg.setAttribute('seed', new BufferAttribute(ls, 1));
    if (spent()) yield;
    this.lanternMat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uPxK: PX, uTime: { value: 0 } },
      vertexShader: `attribute float seed; uniform float uTime; varying float vA;
        uniform float uPxK; void main(){ vec3 p = position; float h = mod(p.y + uTime * (5.0 + seed * 6.0), 300.0);
          p.y = 6.0 + h; p.x += sin(uTime * 0.3 + seed * 40.0) * 8.0; p.z += cos(uTime * 0.25 + seed * 31.0) * 8.0;
          vA = smoothstep(0.0, 20.0, h) * smoothstep(300.0, 220.0, h) * (0.7 + 0.3 * sin(uTime * 3.0 + seed * 90.0));
          vec4 mv = viewMatrix * vec4(p, 1.0); gl_PointSize = (clamp(1500.0 / -mv.z, 1.5, 26.0)) * uPxK; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `precision highp float; varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c); float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(vec3(3.2, 1.3, 0.35) * a * a * vA, a * vA); }`,
    });
    if (spent()) yield;
    const lant = new Points(lg, this.lanternMat);
    if (spent()) yield;
    lant.frustumCulled = false;
    this.group.add(lant);
    // fireworks over the carnival
    if (spent()) yield;
    this.fireworks = new Sparks(500);
    if (spent()) yield;
    this.group.add(this.fireworks.points);
    if (spent()) yield;
    this._fwT = 0;
    // LIFE ON THE LAUNCH PADS. A lifter on her pad is fuelled with cold propellant, and it boils off: a thin white vapour leaks
    // from the hold-down ring under her tail (round 0, 8.4, 0 in the pad's own frame, between its claws: world/Launcher.js) and from the relief stubs on
    // the tops of the two propellant spheres on the terrace, pale and slow, drifting off down the wind that streams the flags.
    // Never thick, never a cone: a few soft puffs a vent, each growing as it thins.
    if (spent()) yield;
    {
      const w = this.wind || 0,
        wind = [Math.cos(w) * 0.9, -Math.sin(w) * 0.9];
      this._smoke(
        [0, 1.5708, 3.1416, 4.7124].flatMap((a) => this._emitters('rocket', [Math.cos(a + 0.785) * 3.0, 8.4, Math.sin(a + 0.785) * 3.0])),
        {
          per: 6,
          color: [0.94, 0.96, 1.0],
          rise: 4,
          spread: 3.0,
          size: 3.6,
          life: 9,
          wind,
          alpha: 0.42,
          grow: 2.0,
          range: 1000,
          seed: 41,
        },
      );
      if (spent()) yield;
      this._smoke([...this._emitters('rocket', [-5.66, 7.75, -11.42]), ...this._emitters('rocket', [5.66, 7.75, -11.42])], {
        per: 5,
        color: [0.94, 0.96, 1.0],
        rise: 5,
        spread: 1.2,
        size: 2.4,
        life: 7,
        wind: [wind[0] * 0.8, wind[1] * 0.8],
        alpha: 0.4,
        grow: 2.2,
        range: 800,
        seed: 43,
      });
      if (spent()) yield;
      // THE VAPOUR SPILLS (the review of 13 December: the boil-off under her tail was "mostly hidden by the four engine pods").
      // It is heavier than the air, cold: it goes where the pad leads it. From each pit it runs out along the blast channel at
      // deck level (between the kerbs, the diagonals, 7.3 to 10.8 m out in the pad's own frame: world/Launcher.js), rolls off the
      // deck's edge down to the terrace, spreads across it in a fan, and pours off the terrace's edge to the ground, thinning as it
      // goes. Not thicker: the same pale, soft puffs, now where they can be seen from the road.
      this._spill('rocket', [0.7854, 2.3562, 3.927, 5.4978], { r0: 7.6, deck: 5.0, edge: 10.8, terrace: 3.4, rim: 14.75, out: 17.5 });
    }
  }
  /**
   * Cold vapour running out from a point along a heading, hugging what it runs over (see the launch pads, above): one draw call for
   * every channel of every placement of `prop`. In the prop's own frame: it starts `r0` out on the bearing `a` (each of `bearings`)
   * at `deck` height, keeps level to `edge`, falls to `terrace` over the next metre and a half, keeps to it to `rim`, falls to the
   * ground (0) beyond it, and is gone by `out`. Each puff grows and spreads sideways as it goes, narrow in the channel and fanning
   * out once it is off the deck. Its whole life is worked out in the vertex shader from the time: frame rate cannot change it.
   */
  _spill(prop, bearings, { r0, deck, edge, terrace, rim, out }, { per = 14, life = 8, size = 3.2, alpha = 0.36, color = [0.93, 0.95, 1.0] } = {}) {
    const P = [],
      D = [],
      S = [],
      Q = [],
      m = new Matrix4(),
      rng = makeRng(47),
      a0 = new Vector3(),
      a1 = new Vector3();
    for (const b of this.sc.batches.values()) {
      if (b.prop !== prop) continue;
      for (let i = 0; i < b.mats.length; i += 16) {
        m.fromArray(b.mats, i);
        const k = Math.hypot(b.mats[i], b.mats[i + 1], b.mats[i + 2]); // (the placement's scale)
        for (const a of bearings) {
          a0.set(Math.cos(a) * r0, deck + 0.25, Math.sin(a) * r0).applyMatrix4(m);
          a1.set(Math.cos(a) * out, deck + 0.25, Math.sin(a) * out).applyMatrix4(m);
          const dx = a1.x - a0.x,
            dz = a1.z - a0.z,
            L = Math.hypot(dx, dz);
          for (let j = 0; j < per; j++) {
            P.push(a0.x, a0.y, a0.z);
            D.push(dx / L, dz / L, L, k);
            S.push((j + rng() * 0.7) / per, rng(), rng() * 2 - 1);
            Q.push((edge - r0) * k, (rim - r0) * k, (deck - terrace) * k, terrace * k);
          }
        }
      }
    }
    if (!P.length) return;
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
    g.setAttribute('dir', new BufferAttribute(new Float32Array(D), 4));
    g.setAttribute('seed', new BufferAttribute(new Float32Array(S), 3));
    g.setAttribute('prof', new BufferAttribute(new Float32Array(Q), 4));
    g.computeBoundingSphere();
    g.boundingSphere.radius += 30;
    const uTime = { value: 0 };
    this.timeUniforms.push(uTime);
    const mat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uPxK: PX, uTime, uCol: { value: new Vector3(...color) }, uP: { value: new Vector3(life, size, alpha) } },
      vertexShader: `attribute vec4 dir, prof; attribute vec3 seed; uniform float uTime; uniform vec3 uP; varying float vA;
        uniform float uPxK; void main(){
          float ph = fract(uTime / uP.x * (0.8 + seed.y * 0.4) + seed.x);
          float d = ph * dir.z;
          vec3 fw = vec3(dir.x, 0.0, dir.y), sd = vec3(-dir.y, 0.0, dir.x);
          float off = smoothstep(prof.x - 0.4, prof.x + 2.5 * dir.w, d);
          float y = -prof.z * smoothstep(prof.x, prof.x + 1.5 * dir.w, d) - prof.w * smoothstep(prof.y, prof.y + 2.5 * dir.w, d);
          vec3 p = position + fw * d + sd * seed.z * dir.w * (0.45 + 3.2 * off * ph) + vec3(0.0, y + 0.35 * ph * dir.w, 0.0);
          vec4 mv = viewMatrix * vec4(p, 1.0);
          vA = smoothstep(0.0, 0.1, ph) * (1.0 - smoothstep(0.55, 1.0, ph)) * smoothstep(900.0, 500.0, -mv.z);
          gl_PointSize = (clamp(uP.y * dir.w * (0.55 + 1.3 * ph) * 520.0 / -mv.z, 0.0, 90.0)) * uPxK;
          gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `precision highp float; uniform vec3 uCol; uniform vec3 uP; varying float vA;
        void main(){ float r = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.05, r) * vA * uP.z; if (a < 0.004) discard; gl_FragColor = vec4(uCol, a); }`,
    });
    const pts = new Points(g, mat);
    pts.renderOrder = 5;
    pts.matrixAutoUpdate = false;
    this.group.add(pts);
  }

  /**
   * THE CROWD BY ITS OWN LAMPS AFTER DARK (16 December). The owner, of the start stands at nightfall: "I cannot even see the crowd in
   * the stands .. even though there is lights in the ceilings above them". The crowd is drawn unlit, and the nightfall sky's
   * `crowdDim` (0.16) darkened every figure on the circuit alike, the glow sticks and lamps they hold among them. Now, in the
   * figures' own shader (no draw added): what they hold that glows (`lit = 0` in `FIG_COLOUR`) is at full strength everywhere,
   * and their cloth and skin take the preset's dark, plus, in the grandstands of the start straight, the light of the six lamps
   * under each stand's roof fascia (Props.js 'grandstand': x = -20 to 20 every 8 m, 14 m up, at the front edge): strongest on
   * the front rows and under each lamp, warm white. Figures anywhere else stay as dark as the night they sit in.
   */
  _crowdLamps(p) {
    const m = this.crowdMat;
    if (!m) return;
    const AT = 'vColor.rgb = mix(vColor.rgb, mix(vec3(fl), vec3(0.34, 0.33, 0.36), 0.45) * mix(0.75, 1.0, lit), fd * 0.6);';
    if (!this._crowdLit) {
      const S = (this._startStands || []).slice(0, 12);
      if (!FIG_COLOUR.includes(AT) || !S.length) return; // (the figure's shader has changed: keep the old way, the dim on the material)
      const U = (this._crowdLit = { uCrowdDim: { value: 1 }, uStands: { value: S.map((a) => new Vector4(a[0], a[1], a[2], a[3])) } }),
        below = m.onBeforeCompile;
      m.onBeforeCompile = (sh, r) => {
        below.call(m, sh, r);
        sh.uniforms.uCrowdDim = U.uCrowdDim;
        sh.uniforms.uStands = U.uStands;
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', `#include <common>\nuniform float uCrowdDim; uniform vec4 uStands[${S.length}];`)
          .replace(
            AT,
            AT +
              `
            {
              vec3 lamp = vec3(0.0);
              for (int s = 0; s < ${S.length}; s++) {
                vec3 d = fw - uStands[s].xyz;
                float cy = cos(uStands[s].w), sy = sin(uStands[s].w);
                float lx = d.x * cy - d.z * sy, lz = d.x * sy + d.z * cy;
                float inside = step(abs(lx), 22.6) * step(-17.5, lz) * step(lz, 2.0) * step(-1.0, d.y) * step(d.y, 12.0);
                float under = 0.8 + 0.2 * cos(3.14159 * (lx - 4.0) / 4.0);
                lamp += inside * under * mix(1.0, 0.62, clamp(-lz / 16.0, 0.0, 1.0)) * vec3(1.0, 0.86, 0.68);
              }
              vColor.rgb *= mix(vec3(1.0), vec3(uCrowdDim) + lamp * ${STAND_CROWD.toFixed(3)}, lit);
            }`,
          );
      };
      const key = m.customProgramCacheKey;
      m.customProgramCacheKey = () => key.call(m) + ':standlamps';
      m.needsUpdate = true;
    }
    // (the dim is in the shader now, on cloth and skin only: the material itself is left at full)
    this._crowdLit.uCrowdDim.value = p.crowdDim === undefined ? 1 : p.crowdDim;
    m.color.setScalar(1);
  }
  onPreset(p) {
    super.onPreset(p);
    this._crowdLamps(p);
    if (this._flood) this._flood.value = p.night ? 1 : 0;
    if (this._runLight) this._runLight.visible = !!p.night;
    if (this._faceLit) this._faceLit.visible = !!p.night;
    if (this._standLit) this._standLit.visible = !!p.night;
    if (this._gridLit) this._gridLit.visible = !!p.night;
    if (this._bayLit) this._bayLit.visible = !!p.night;
    if (this.whirlMat) this.whirlMat.uniforms.uDay.value = p.seaLight === undefined ? 1 : p.seaLight;
  }
  onSky(tex) {
    if (this.whirlMat) this.whirlMat.uniforms.uSky.value = tex;
  }
  tick(dt, time, camera, focus) {
    if (this._fires) this._fires.update(camera, time);
    // (r15: the plateau's south-end skin is out of sight behind the plateau's own edge from anywhere on its top, the start line
    //  among them, where it was a dozen draws for nothing: not drawn while the camera is up there)
    if (this._southSkin) {
      const c = camera.position,
        on = !(c.y > 262 && c.z > -330 && Math.abs(c.x) < 200);
      if (on !== this._southOn) {
        this._southOn = on;
        for (const l of this._southSkin) l.visible = on;
      }
    }
    if (this.whirlMat) this.whirlMat.uniforms.uTime.value = time;
    if (this.birdMat) this.birdMat.uniforms.uTime.value = time;
    if (this.lanternMat) this.lanternMat.uniforms.uTime.value = time;
    if (this.wheel) this.wheel.children.forEach((c) => (c.rotation.z = -time * 0.12));
    if (this.halos)
      for (let i = 0; i < this.halos.length; i++) {
        this.halos[i].rotation.z = time * (0.4 + i * 0.2);
        this.halos[i].scale.setScalar(1 + 0.03 * Math.sin(time * 1.7 + i * 2.1));
      }
    // fireworks only while someone is close enough to enjoy them
    if (this.fireworks) {
      this._fwT -= dt;
      const c = this.carnival;
      if (this._fwT <= 0 && camera.position.distanceToSquared(c) < 2600 * 2600) {
        this._fwT = 0.35 + Math.random() * 0.9;
        const hue = Math.random(),
          col = hue < 0.33 ? [3.4, 0.6, 1.8] : hue < 0.66 ? [0.4, 2.6, 3.2] : [3.4, 2.2, 0.5];
        this.fireworks.burst(
          70,
          c.x + (Math.random() - 0.5) * 500,
          150 + Math.random() * 160,
          c.z + (Math.random() - 0.5) * 600,
          0,
          6,
          0,
          70,
          col[0],
          col[1],
          col[2],
          1.9,
          13,
          9,
          1.2,
        );
      }
      this.fireworks.update(dt);
    }
    void focus;
  }
}
void BoxGeometry;

/**
 * This world, as the game knows it: its sky, what lies under the circuit, how the road is painted, who builds the scenery and the
 * districts a lap passes through. A file in this folder that exports WORLD is a world (its id is the file's name in lower case);
 * tools/registry.mjs finds it, nothing lists it.
 */
// Halcyon — ocean moon, golden hour. Warm stone, terracotta, amber and cyan light.
export const WORLD = {
  sky: null, // the time of day is not a signature sky here…
  skyDefault: 'dusk', // …but it is always played at nightfall (the owner, 13 December: "I love the map 1 of prix 1 in this time of day can we just make this the default")
  ground: 'ocean',
  sea: { height: 1, white: 0.5 }, // (a fair evening with a breeze on it: render/Ocean.js)
  floor: 1.5,
  // (TrackMesh defaults, but: the Barrel's road dark and its wall a tinted field, as the owner asked on 14 December; and THE ROAD'S
  //  OWN FILL AT NIGHT. `roadSpill` is [light thrown from the kerbs, fill across the whole road]; the default fill, 0.028, was
  //  measured on his card, 16 December, to be nearly all the light any road or pipe here has after dark: with every scene light
  //  off the road still read the same mid grey, and as a top-up to a level it hid every pool of lamplight under it. The owner,
  //  16 December: "general ambient lighting was jacked up without be asking for it", "shadows are fun, exciting". So the fill
  //  across is near nothing and the kerbs' light a little stronger: the road reads by its lit edges, its centre lights, the
  //  headlamps and the lamps over it, and is dark between them.)
  // (fill: the scene's general fill, 0.25 by default: Graphics. 0.08 from 16 December, 0.12 from the 17th: the owner, "you can raise
  //  the ambient light on Solstice map just a little, but less then it used to be for sure")
  look: { pipeFill: 0.012, pipeField: true, roadSpill: [0.075, 0.005], fill: 0.12 },
  Scenery: SolsticeScenery,
  districts: SOLSTICE_DISTRICTS,
  labels: [
    'Raising islands',
    'Raising islands',
    'Founding Skyport Aurelia',
    'Lighting lanterns',
    'Planting terraces',
    'Building Meridian City',
    'Stirring the Maelstrom',
    'Arming Fort Halberd',
    'Growing Xeno Gardens',
    'Hanging the Armillary',
    'Digging Rust Canyon',
    'Opening the carnival',
    'Filling the stands',
    'Releasing the birds',
  ],
  ui: ['#ffc247', '#ff4fa3'],
  music: { root: 0, tempo: 1.0 },
};
