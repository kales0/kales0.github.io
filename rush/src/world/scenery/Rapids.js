// JADE RAPIDS — the Frontier Cup's Halcyon. The same river country as Monsoon Falls (jade water, teak, thatch, coral
// blossom), with three things put right: the road is the river, not a road laid in it; the water is worth looking at; and the
// Veil is a waterfall, coming off the top of a cliff and landing in the river, not a sheet hanging in the air.
import { registerPalette, surface } from '../Surface.js';
import { normalsSteps, nonIndexedSteps } from '../NormalsSteps.js';
import { spent, slots } from '../../core/Slice.js';
import {
  Vector3,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Mesh,
  OctahedronGeometry,
  Quaternion,
  Shape,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import { propKit } from '../SceneryBase.js';
import { MonsoonScenery, MONSOON, sweepGeo, lumpGeo, tipGeo, ringsGeo, rgb3, mix3 } from './Monsoon.js';
import { waterMaterial, fallMaterial, waterEnv } from '../../render/Water.js';
import { Sparks } from '../../render/Particles.js';
import { riverCoord } from '../../render/TrackMesh.js';
import { makeRng, smoothstep, fbm3, lerp } from '../../core/math.js';
import { FLAG } from '../../track/Track.js';
import { veilShape, reserveVeil, buildVeilMountain, buildPlunge } from '../VeilMountain.js';
import { cliffSkin } from '../props/cliffskin.js';
import { bough, curve, leafMass, leafCards, cardStrip } from '../props/canopy.js';
import { hillSkin } from '../props/hillskin.js';
import { fishnet, junk, marker } from '../props/lagoon.js';
import { leapFish, fishLeap } from '../props/leapfish.js';

const SL = slots(14); // (one count for each loop below that asks whether its time is up: core/Slice.js)

const UP = new Vector3(0, 1, 0);
// (what `_afloat` moors in the strip of water beside the road: its half width and length at scale 1, how far it sits down in
//  the water, and how many of Monsoon Falls' count this narrower water takes)
const BANKED = { sampan: { half: 1.9, len: 13, sink: 0, share: 0.08 }, log: { half: 2.5, len: 12, sink: 0.05, share: 0.4 } };

const SceneryUpdate = MonsoonScenery.prototype.update;
// (what `_dress` puts on a bare bank: [prop, weight, scale, radius, height, steepest rise in 2 m it stands on])
const DRESS = [
  ['mossrock', 5, [1.2, 3.2], 4, 3, 1.6],
  ['fern', 6, [1, 2.4], 2, 2, 0.8],
  ['bloom', 2, [0.8, 1.6], 2, 7, 0.6],
  ['palm', 3, [0.9, 1.5], 2, 17, 0.6],
  ['kapok', 1, [0.7, 1.2], 6, 42, 0.5],
];
const BLOOMS = [0xff8ab8, 0xff6a5a, 0xffffff, 0xffb040];

export class RapidsScenery extends MonsoonScenery {
  constructor(...a) {
    super(...a);
    this.strewOnGround = true; // (things are strewn only where the land that is drawn is at the height they are put: SceneryBase._strewSteps)
    this.riverDrop = 0.07; // the river's surface is the road's (the old one lay 1.3 m under an asphalt road)
    this.bankOff = 6; // and the river is as wide as the road: the banks stand 6 m outside its edge, all the way round
    this.oneFall = true; // Skyfall is the river going over the edge, the whole width of it: no extra sheets standing beside the road, coming from nowhere
    this._rc = riverCoord(this.track, this._look());
    // (the side roads stand on this country's own masonry river piers, as the circuit does, not on the kit's concrete ones:
    //  Extras.js `routesStep` reads `extras.pier`. The seven under the Veil's side road were the only concrete in the valley.)
    const th = this.ctx.theme;
    if (th && th.extras && !th.extras.pier) th.extras = { ...th.extras, pier: { shaft: 'pier' } };
  }
  _look() {
    const l = this.ctx.theme && this.ctx.theme.look;
    return (l && l.river) || { a: [0.03, 0.35, 0.37], b: [0.09, 0.62, 0.55], foam: [0.84, 0.97, 0.94], speed: 13, streaks: 0.2 };
  }
  /** The light on the water is the sky's: the same on the river the scenery lays and on the water the road is. */
  _tint() {
    const p = this.ctx.preset || {},
      L = p.light || [1, 1, 1],
      k = Math.max(0.12, (p.intensity === undefined ? 3.4 : p.intensity) / 3.4) * (p.night ? 0.6 : 1);
    return [L[0] * k, L[1] * k, L[2] * k];
  }
  onPreset(p) {
    super.onPreset(p);
    this._lightRoad();
  }
  /** One clock: the river the scenery lays runs on the road's own time, or the two would be the same water out of step. */
  _oneClock() {
    const tr = this.gfx.scene && this.gfx.scene.getObjectByName('track');
    let clock = null;
    if (tr)
      tr.traverse((o) => {
        const u = o.material && o.material.uniforms;
        if (u && u.uTint && u.uFoam && u.uTime) clock = u.uTime;
      });
    if (!clock) return false;
    for (const m of this._rivers || []) m.uniforms.uTime = clock;
    this._lightRoad();
    return true;
  }
  _skyTex() {
    const s = this.ctx.sky;
    return (s && s.cubeRT && s.cubeRT.texture) || null;
  }
  onSky(tex) {
    if (super.onSky) super.onSky(tex);
    this.ctx.sky = { cubeRT: { texture: tex } };
    this._lightRoad();
  }
  _lightRoad() {
    const tr = this.gfx.scene && this.gfx.scene.getObjectByName('track'),
      c = this._tint(),
      sky = this._skyTex();
    if (tr)
      tr.traverse((o) => {
        const u = o.material && o.material.uniforms;
        if (u && u.uTint && u.uFoam) {
          u.uTint.value.set(c[0], c[1], c[2]);
          waterEnv(o.material, sky, this.sunDir);
        }
      });
    for (const m of this._waters || []) {
      m.uniforms.uTint.value.set(c[0], c[1], c[2]);
      waterEnv(m, sky, this.sunDir);
    }
    if (this._plunge) this._plunge.light(c, this.sunDir);
  }
  /** Nothing is stood beside the Leap as a "cascade" (a strip of water in a frame, in mid air): the fall there is the river. */
  // The big trees, drawn again for this river: a round trunk in three lengths on eight thin buttresses, limbs going out to a
  // crown of seven rounded pads with a tuft on each, vines off the undersides. And the trunk stands still: only the crown
  // moves in the wind (`crown` in SceneryBase's LIFE), where Monsoon Falls' trees bend from the root like rubber.
  makeProps() {
    const K = super.makeProps(),
      [N, def] = propKit(),
      TEAK = 0x8a5632,
      DTEAK = 0x55331f,
      LEAF = 0x2f9a4c,
      DLEAF = 0x1c6a3c,
      LIME = 0x8fd04a,
      MOSS = 0x5c8a3a,
      Y = new Vector3(0, 1, 0);
    registerPalette({ teak: TEAK, dteak: DTEAK, leaf: LEAF, dleaf: DLEAF, lime: LIME, moss: MOSS });
    for (const h of [0x9a9684, 0xb9b3a0, 0xc9c4b2, 0x7d7a6c]) surface(h, 'masonry');
    // (r16 and before: a round trunk in three lengths, limbs to seven rounded pads with a tuft on each; far, seven lumps.)
    // THE KAPOK, REBUILT (r17 W2, the review: "a straight trunk under a flat lumpy disc of one green; read as lollipops /
    // bonsai"). The same tree in the same place and the same size: a buttressed trunk forty metres up and a broad umbrella of
    // a crown some forty-five across. But the trunk TAPERS into the crown and FORKS: six boughs leave it in two tiers (a
    // kapok's are near level, climbing at their ends), each forks once, and the leaf hangs where the wood goes: a cluster at
    // every bough's end and one over the top, each cluster a domed mass flat beneath with a darker one tucked under it, and
    // crossed cut-out leaf cards (`leafcard`) standing out of its rim so the outline is sprays, not a smooth line. Between the
    // clusters the crown is OPEN: the boughs show and the sky comes through. Three greens (an olive, a mid and a dark under-
    // leaf), not one. Bark: `plaster` (smooth, grey-brown, fissured), as before.
    // (FAR, from 350 m: the same trunk, open and five-sided; the same four crossed fins for the eight buttresses; the boughs to
    //  every other cluster, three-sided; every cluster where it is, each its domed mass in twenty faces with its own colours;
    //  two long crossed cards through the crown's waist for its ragged edge. The outline, steps and colours are the near one's.)
    const KG = [0x4f7d36, 0x3c6c30, 0x5d8a3c],
      KU = 0x1d3f1f;
    const kapok = (s, far) => {
      const r = makeRng(4);
      s.surf('plaster');
      if (far) s.add(new CylinderGeometry(0.85, 2.4, 33, 5, 1, true), DTEAK, 0, 16.5, 0, 0, 0, 0, 1, 1, 1, TEAK);
      else {
        let y = 0;
        for (const [rb, rt, h] of [
          [2.4, 1.75, 11],
          [1.75, 1.25, 11],
          [1.25, 0.8, 11],
        ]) {
          // (open: each length's ends are inside the next, or in the ground, or in the crown's leader)
          s.add(new CylinderGeometry(rt, rb, h, 8, 1, true), DTEAK, 0, y + h / 2, 0, 0, 0, 0, 1, 1, 1, TEAK);
          y += h;
        }
      }
      for (let i = 0; i < (far ? 4 : 8); i++) {
        const a = i * 0.785 + 0.2,
          L = 3.4 + (i % 2) * 1.4,
          h = 6.5 + (i % 3) * 1.3;
        if (far) s.add(new ConeGeometry(1, (h + 6.5 + ((i + 4) % 3) * 1.3) / 2, 4, 1, true), DTEAK, 0, 3.1, 0, 0, -a, 0, 1.7 + L * 0.84, 1, 0.16, TEAK);
        else s.add(new ConeGeometry(1, h, 4), DTEAK, Math.cos(a) * (1.7 + L * 0.34), 3.1, Math.sin(a) * (1.7 + L * 0.34), 0, -a, 0, L * 0.5, 1, 0.16, TEAK);
      }
      // the clusters: [x, y, z, R] (R the half spread of its mass), first the one over the top
      const CL = [[0.6, 36.2, -0.4, 7.2]],
        B = []; // the boughs: [from, to] (to = a cluster)
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047 + r() * 0.45,
          d = r.range(10.5, 14.5),
          lo = i % 2 === 0,
          y0 = lo ? 24.5 + r() * 1.5 : 28.5 + r() * 1.5,
          R = r.range(5.6, 7.2);
        CL.push([Math.cos(a) * d, (lo ? 30.6 : 33.4) + r.range(-0.6, 0.8), Math.sin(a) * d, R]);
        B.push([a, y0, CL.length - 1]);
      }
      s.surf('plaster');
      // (the leader: the trunk's own line carried up into the top cluster)
      if (!far) bough(s, DTEAK, curve([0, 32.5, 0], [0.2, 34, -0.1], [0.6, 35.6, -0.4], 2), (t) => 0.8 - t * 0.45, 4, TEAK);
      B.forEach(([a, y0, ci], k) => {
        const [x, y, z, R] = CL[ci],
          ca = Math.cos(a),
          sa = Math.sin(a),
          from = [ca * 0.5, y0, sa * 0.5],
          end = [x * 0.86, y - R * 0.22, z * 0.86],
          mid = [ca * Math.hypot(x, z) * 0.5, y0 + 1.2, sa * Math.hypot(x, z) * 0.5];
        if (!far || k % 2) bough(s, DTEAK, curve(from, mid, end, far ? 2 : 3), (t) => 0.62 - t * 0.36, far ? 3 : 4, TEAK);
        if (far) return;
        // its fork: a lesser limb from two-thirds along, out to the side and up into the same cluster's far edge
        const f0 = curve(from, mid, end, 3)[2],
          side = k % 2 ? 1 : -1,
          f1 = [x * 0.95 - sa * side * R * 0.55, y - R * 0.05, z * 0.95 + ca * side * R * 0.55];
        bough(s, DTEAK, [f0, [(f0[0] + f1[0]) / 2, (f0[1] + f1[1]) / 2 + 0.6, (f0[2] + f1[2]) / 2], f1], (t) => 0.3 - t * 0.17, 3, TEAK);
        // a hanging vine off every other bough
        if (k % 2 === 0) {
          const vp = curve(from, mid, end, 4)[2]; // (from a point ON the bough, under it)
          s.add(new CylinderGeometry(0.05, 0.05, 9 + k, 3, 1, true), MOSS, vp[0], vp[1] - (9 + k) / 2 - 0.4, vp[2]);
        }
      });
      s.surf(null);
      // the leaf: each cluster a domed mass, flat under, and a darker smaller one under its inner side (the shade inside)
      CL.forEach(([x, y, z, R], c) => {
        const col = KG[c % 3],
          seed = 7 + c * 4.1;
        leafMass(s, col, KU, x, y, z, R, 1, 0.42, 1, seed, far ? 0 : 1, 0.55, 0.6);
      });
      if (far) {
        leafCards(
          s,
          KG[0],
          0,
          0,
          [
            [0.4, 0, 32.4, 44, 4.4, 0, 10, 1],
            [1.97, 0, 32.4, 44, 4.4, 0, 10, 1],
          ],
          false,
        );
        return;
      }
      // the cards: three to a cluster fanned out of its rim, each seen face-on where it breaks the outline (two to the top one)
      CL.forEach(([x, y, z, R], c) => {
        const cards = [],
          d = Math.hypot(x, z),
          a0 = d > 1 ? Math.atan2(z, x) : 0.8;
        // (two round the rim either side, and a third between them: higher and leaning out, or, on every other cluster, hanging
        //  out of the flat underside and leaning down. The top cluster: three round it.)
        for (let m = 0; m < 3; m++) {
          const a = c ? a0 + (m === 1 ? 0.1 : (m - 1) * 0.5) : a0 + m * 2.09,
            hang = c && m === 1 && c % 2 === 0;
          cards.push([
            a,
            (c ? d * Math.cos(a - a0) : 0) + R * (hang ? 0.55 : 0.88),
            y + (hang ? -R * 0.32 : m === 1 ? 0.7 : -0.3),
            6,
            4,
            hang ? -0.5 : m === 1 ? 0.4 : 0.15,
            3,
            2,
          ]);
        }
        leafCards(s, KG[(c + 2) % 3], 0, 0, cards, true);
      });
    };
    def('kapok', (s) => kapok(s, false), {
      cast: true,
      anim: 'crown:24',
      // (FROM THREE HUNDRED METRES: the review of 11 December found the far version of this tree 499 000 triangles of the start
      //  line, because nothing in a kapok is small enough to be left out by rule. 250 triangles for 1398.)
      far: (s) => kapok(s, true),
    });
    // the aqueduct: a pier one unit wide and one tall (scale X to the width, Y to the height), in three courses, on a footing; and
    // an arch 24 long between piers (scale Z to the span), its top at y = 0, one unit wide
    // THE AQUEDUCT'S PIERS. (THE REVIEW: a stack of three boxes on a slab.) One unit wide and one tall (X scaled to the trough's
    // width, some forty metres; Y to the height, from three metres under the ground to the trough), and 4.8 m deep along the
    // aqueduct. A pier of coursed stone, battered (wider at the foot), its arrises chamfered; on each end a buttress strip
    // standing proud of the pier and of the arches' faces, stepped back twice on sloped weatherings as it rises; the
    // projecting stones the builders left for their scaffolds in rows across the faces under the arches; and the weather on
    // it: darker and green at the foot where the river's damp climbs, dark streaks down from the trough where water seeps,
    // pale lime bleeding out of the joints. Its footing, where it meets the ground, is `aqfoot`; its imposts are on `aqarch`.
    // (Its faces under the arches' faces stand a few centimetres inside them, so that the two are never one plane.)
    const STN = rgb3(0xb6b09c),
      STN2 = rgb3(0xa49e8a),
      MOSSY = rgb3(0x66734c),
      DAMP = rgb3(0x6f6b5d),
      LIMEW = rgb3(0xd8d4c4),
      KX = 1 / 42.8; // (a metre across, in this prop's own X: the trough is about this wide)
    const stoneCol = (x, y, z, ny, foot = 0) => {
      const n = fbm3(x * 9.0, y * 3.1, z * 0.4, 3),
        streak = fbm3(x * 23 + z * 1.7, 0.3, z * 0.9, 2), // (one value down a whole column: a streak runs from top to foot)
        top = smoothstep((y - 0.35) / 0.65),
        low = 1 - smoothstep((y - foot) / 0.22);
      let c = mix3(STN, STN2, n);
      c = mix3(c, DAMP, Math.max(0, streak - 0.52) * 2.2 * (0.35 + top * 0.65));
      c = mix3(c, LIMEW, Math.max(0, 0.42 - streak) * 1.1 * top);
      c = mix3(c, MOSSY, low * (0.55 + 0.45 * n) + Math.max(0, ny) * 0.25);
      return c;
    };
    const pierRing = (y, hx, hz, cx, cz, nx) => {
      // (a chamfered rectangle, going round, with corners along the long faces so that the streaks have somewhere to run)
      const pts = [];
      for (let i = 0; i <= nx; i++) pts.push([-hx + cx + (2 * (hx - cx) * i) / nx, hz]);
      pts.push([hx, hz - cz]);
      for (const zz of [0.45, 0, -0.45]) pts.push([hx, zz * (hz - cz) * 2]);
      pts.push([hx, -hz + cz]);
      for (let i = 0; i <= nx; i++) pts.push([hx - cx - (2 * (hx - cx) * i) / nx, -hz]);
      pts.push([-hx, -hz + cz]);
      for (const zz of [-0.45, 0, 0.45]) pts.push([-hx, zz * (hz - cz) * 2]);
      pts.push([-hx, hz - cz]);
      return { y, pts };
    };
    def(
      'aqpier',
      (s) => {
        // (NOT SETTLED: Geo's cure for flush faces grows a part one to three centimetres; this prop is drawn stretched to many times its height, and its thin layers grew into each other and up through what stands on it. Its own layers are kept apart by hand.)
        s._settled = true;
        s.surf('masonry');
        // the pier: battered, chamfered
        s.add(
          ringsGeo(
            [0, 0.12, 0.3, 0.5, 0.7, 0.88, 1].map((y) => pierRing(y, 0.497 + (1 - y) * 0.006, 2.4 + (1 - y) * 0.3, 0.4 * KX, 0.4, 7)),
            (x, y, z, ny) => stoneCol(x, y, z, ny, 0.04),
          ),
          [1, 1, 1],
        );
        // the buttress strip on each end, stepped back twice, each set-off on a sloped weathering
        const st = [
          [0, 0.42, 0.62, 1.0],
          [0.44, 0.74, 0.42, 0.85],
          [0.76, 1.0, 0.24, 0.72],
        ];
        const face = (y, out) => 0.497 + out * KX + (1 - y) * 0.006;
        for (const k of [-1, 1]) {
          const ring = (y, xo, hz, xi = 0.47) => ({
            y,
            pts: [
              [k * xi, -hz],
              [k * (xo - 0.06 * KX), -hz],
              [k * xo, -hz + 0.06],
              [k * xo, hz - 0.06],
              [k * (xo - 0.06 * KX), hz],
              [k * xi, hz],
            ],
          });
          // (its foot and head a hair inside the pier's own, and each weathering's inner face a hair further in than the stage's:
          //  tools/zfight.mjs found them in one plane with the pier's base and top, and with each other, inside the pier)
          st.forEach(([y0, y1, out, hz], i) => {
            const top = i < 2 ? y1 - 0.008 : 0.997,
              y0b = i ? y0 : 0.003;
            s.add(
              ringsGeo([ring(y0b, face(y0b, out), hz), ring(top, face(top, out), hz)], (x, y, z, ny) => stoneCol(x, y, z + 7, ny, 0.04)),
              [1, 1, 1],
            );
            // (the weathering: from the face of this stage, sloping back up into the face of the next)
            if (i < 2) {
              const nx = st[i + 1];
              s.add(
                ringsGeo([ring(top, face(top, out), hz, 0.462), ring(nx[0] + 0.004, face(nx[0], nx[2]) - 0.1 * KX, nx[3] - 0.04, 0.462)], (x, y, z, ny) =>
                  mix3(stoneCol(x, y, z + 7, ny, 0.04), LIMEW, 0.25),
                ),
                [1, 1, 1],
              );
            }
          });
        }
        // the scaffold stones, in rows across the faces under the arches (thin in Y: the pier is stretched)
        for (const y of [0.34, 0.58, 0.82])
          for (const x of [-0.36, -0.12, 0.12, 0.36])
            for (const k of [-1, 1])
              s.add(new BoxGeometry(0.62 * KX, 0.009, 0.5), [0.66, 0.63, 0.55], x + ((y * 31) % 0.05), y, k * (2.4 + (1 - y) * 0.3 + 0.2));
        s.surf(null);
      },
      { cast: true },
    );
    // THE FOOT OF A PIER, where it stands on the ground: drawn its true height (not stretched), as wide as the pier, and set
    // down three metres into the ground that it was dug into. A plinth in two steps, each with a sloped wash on top, the
    // ground's green on it, and the stones that came off it lying round its foot.
    def(
      'aqfoot',
      (s) => {
        s.surf('masonry');
        const ring = (y, hx, hz) => pierRing(y, hx, hz, 0.25 * KX, 0.25, 8);
        const col = (x, y, z, ny) => stoneCol(x * 0.3, (y + 2.5) / 30, z, ny, 0.12);
        s.add(ringsGeo([ring(-3, 0.5 + 1.2 * KX, 3.85), ring(0.55, 0.5 + 1.2 * KX, 3.85), ring(0.8, 0.5 + 0.9 * KX, 3.55)], col), [1, 1, 1]);
        s.add(ringsGeo([ring(0.76, 0.5 + 0.75 * KX, 3.4), ring(1.4, 0.5 + 0.75 * KX, 3.4), ring(1.62, 0.5 + 0.42 * KX, 3.08)], col), [1, 1, 1]);
        s.surf(null);
        const r = makeRng(23);
        for (let i = 0; i < 7; i++) {
          const side = i % 2 ? 1 : -1,
            along = i < 5;
          const x = along ? r.range(-0.46, 0.46) : side * (0.5 + 1.6 * KX),
            z = along ? side * r.range(4.1, 4.9) : r.range(-3.2, 3.2),
            rr = r.range(0.35, 0.8);
          // (dressed blocks fallen from it, not boulders: each tipped about X only, which the pier's stretch along X cannot skew)
          s.box(rr * 1.6 * KX, rr * 0.8, rr * 1.1, x, -0.15 * rr, z, i % 3 ? 0x9a9684 : 0x7d7a6c, 0, r.range(-0.25, 0.25));
        }
      },
      { cast: true },
    );
    def(
      'aqarch',
      (s) => {
        const sh = new Shape();
        sh.moveTo(-12, -11.5);
        sh.lineTo(-12, 0);
        sh.lineTo(12, 0);
        sh.lineTo(12, -11.5);
        sh.lineTo(9.6, -11.5);
        sh.absarc(0, -11.5, 9.6, 0, Math.PI, false);
        sh.lineTo(-12, -11.5);
        const geo = new ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false, curveSegments: 16 });
        geo.translate(0, 0, -0.5);
        geo.rotateY(Math.PI / 2);
        s.add(geo, 0xb9b3a0, 0, 0, 0);
        s.box(1 + 0.64 / 21.4, 0.55, 24, 0, -0.55, 0, 0x7d7a6c);
        // (THE REVIEW OF 12 DECEMBER: a flat cut-out with a stone on top.) A ring of voussoirs round the opening, long and
        // short in turn, standing proud of both faces, and a keystone that stands prouder and drops below them; the blocks the
        // arch springs from; a course under the channel and a coping that overhangs it, on a row of corbels.
        // (THE PROJECTIONS IN METRES. This arch is drawn as wide as the trough, some forty metres, so its own X is forty times a
        //  metre: the voussoirs stood two metres proud of the face. Now each stands as proud as the stone would: a hand or two.)
        const R = 9.6,
          px = (m) => 1 + (2 * m) / 42.8;
        for (let i = 0; i < 15; i++) {
          if (i === 7) continue;
          const th = Math.PI * ((i + 0.5) / 15),
            d = i % 2 ? 1.25 : 1.7,
            y = -11.5 + Math.sin(th) * (R + d / 2),
            z = Math.cos(th) * (R + d / 2);
          s.add(new BoxGeometry(px(0.14), d, 1.86), i % 2 ? 0xc9c4b2 : 0xb9b3a0, 0, y, z, Math.PI / 2 - th, 0, 0);
        }
        s.box(px(0.3), 2.4, 1.7, 0, -2.4, 0, 0xc9c4b2);
        for (const k of [-1, 1]) s.box(px(0.2), 0.7, 2.4, 0, -11.9, k * 10.8, 0x9a9684);
        // the imposts the arch springs from, a moulded band across each end of the pier under it: a fillet and a projecting slab
        for (const k of [-1, 1]) {
          s.box(px(0.36), 0.36, 2.7, 0, -11.48, k * 10.65, 0x9a9684);
          s.box(px(0.24), 0.22, 2.6, 0, -11.7, k * 10.7, 0xb9b3a0);
        }
        s.box(px(0.2), 0.3, 24.4, 0, -1.2, 0, 0x9a9684);
        for (let z = -10.5; z <= 10.6; z += 3) s.box(px(0.42), 0.22, 0.5, 0, -0.77, z, 0x9a9684);
      },
      { cast: true },
    );
    // THE LAGOON'S WORKING THINGS (RAP-10: props/lagoon.js; placed by `_lagoon`). Each with its far version from the same builder
    // (cords, the net, small fittings left out; every outline kept), and casting no shadow: drawn near and far alike and in the
    // shadow maps they were 2-4 % on the start line.
    def('fishnet', (s, g) => fishnet(s, g, false), { glowAnim: 'flicker', far: (s) => fishnet(s, null, true) });
    def('junk', (s, g) => junk(s, g, false), { glowAnim: 'flicker', far: (s) => junk(s, null, true) });
    def('marker', (s, g) => marker(s, g, false), { glowAnim: 'flicker', far: (s) => marker(s, null, true) });
    // THE FISH THAT LEAP THE RAPIDS (A3, 16 December: a ball and a cone that came up out of the water nose first and went back
    // the same way, and none of them stood anywhere: the parent's places for them are on the road or the bank here). A river
    // fish with a spine that bends, leaping as salmon leap falls: props/leapfish.js, `LIFE.salmon`. Placed by `_afloat` below.
    def('fish', (s) => leapFish(s, false), { anim: 'salmon', far: (s) => leapFish(s, true) });
    // (the dragonflies are props/flyers.js now, one instanced flock flown by Monsoon's `skyLife`; they do not glow, as these did not)
    // vines hanging down a cliff from a cushion of moss on a ledge. Local: X along the face, Y up (they hang ten metres down from 0), Z out of the rock
    // (a few long strands close together and some short ones about them, each a little crooked, the leaves hanging: evenly
    //  spaced and all one length, with the leaves out sideways, it was a trellis.) (THE TRIANGLE AUDIT OF 12 DECEMBER: every
    //  leaf was a ball and every length of stem a cylinder with ends, 2600 triangles a vine, 123 000 at the start line. Each
    //  strand is one bent stem now, three-sided and open, and each leaf a blade of eight triangles, a diamond with a midrib,
    //  hanging from its stalk and turned its own way: lighter, and leaves, not beads.)
    const leaf = (s, x, y, z, k, col, ry, tilt) =>
      s.add(new OctahedronGeometry(1, 0), col, x, y, z, tilt, ry, 0.25 * Math.sign(x || 1), 0.2 * k, 0.5 * k, 0.05);
    def('cliffvine', (s) => {
      const r = makeRng(9);
      s.surf('foliage');
      for (let i = 0; i < 9; i++) {
        const L = i < 5 ? r.range(5, 10) : r.range(2, 5.5),
          z = r.range(0.1, 0.4),
          P = [];
        let x = r.range(-3, 3) * (i < 5 ? 0.45 : 1);
        for (let k = 0; k <= 4; k++) {
          P.push([x, -(L * k) / 4, z + Math.sin(k * 1.3 + i) * 0.08]);
          x += r.range(-0.22, 0.22);
        }
        s.add(
          sweepGeo(P, (t, j, n) => [Math.cos((j / n) * 6.2832) * (0.05 - t * 0.02), Math.sin((j / n) * 6.2832) * (0.05 - t * 0.02)], 3, {
            up: [0, 0, 1],
            caps: false,
          }),
          DLEAF,
        );
        const nl = i < 5 ? 6 : 3;
        for (let j = 0; j < nl; j++) {
          const t = (j + 0.6) / nl,
            q = Math.min(3, Math.floor(t * 4)),
            f = t * 4 - q,
            px = P[q][0] + (P[q + 1][0] - P[q][0]) * f,
            py = P[q][1] + (P[q + 1][1] - P[q][1]) * f;
          leaf(s, px + (j % 2 ? 0.16 : -0.16), py - 0.18, z + 0.1, r.range(0.8, 1.3), r() < 0.4 ? LIME : LEAF, r.range(-0.6, 0.6), r.range(-0.3, 0.3));
        }
        leaf(s, P[4][0], P[4][1] - 0.25, z + 0.06, 1.1, LIME, r.range(-0.5, 0.5), 0);
      }
      // the cushion of moss they root in, along the ledge
      for (let i = 0; i < 4; i++) s.rock(0.55, r.range(-2.5, 2.5), 0.05, 0.25, i % 2 ? LEAF : MOSS, 1.5, 0.5, 0.8, 30 + i, 0, 0.3);
      s.surf(null);
    });
    // A STAKE OF THE FISH WEIR, with its lamp. (THE REVIEW: two canes and a dot.) Two canes driven into the bed side by side,
    // their nodes standing out, lashed together twice; a crook of cane from the taller one, and from it on a cord the lamp: a
    // cage of four ribs under a cap, with a foot, the light in it.
    // (FAR, from 120 m: the same two canes, the crook and the lamp's cap and foot round its light (the light is drawn at any
    //  distance, and hung beside a bare post when the crook was left out); the nodes, lashings, cord and cage left out.)
    const weirstake = (s, g, far) => {
      for (const [x, z, r, h] of [
        [0, 0, 0.1, 3.4],
        [0.22, 0.1, 0.08, 2.6],
      ]) {
        s.cyl(r * 0.75, r, h, x, -0.6, z, 0xcdb85c, far ? 4 : 6);
        if (!far) for (let y = 0.2; y < h - 0.8; y += 0.85) s.add(new CylinderGeometry(r * 1.15, r * 1.15, 0.06, 6, 1, true), 0xb8a050, x, y, z);
      }
      if (!far) {
        s.surf('cloth');
        for (const y of [0.6, 1.5]) s.add(new TorusGeometry(0.15, 0.03, 3, 8), 0xb8a070, 0.11, y, 0.05, Math.PI / 2, 0, 0, 1.45, 0.85, 1);
        s.surf(null);
      }
      s.add(new CylinderGeometry(0.04, 0.05, 0.75, far ? 3 : 4), 0xcdb85c, 0.25, 2.88, 0, 0, 0, -1.1);
      // (r16, the review of round 15: far off the cap, the light and the foot each hung on nothing: the cord did not reach the cap
      //  and the cage was left out. The cord runs down to the cap now, and the cage's four ribs are kept far off, a little thicker.)
      s.box(far ? 0.03 : 0.02, 0.32, far ? 0.03 : 0.02, 0.56, 2.84, 0, DTEAK);
      s.add(new ConeGeometry(0.16, 0.12, far ? 4 : 6), DTEAK, 0.56, 2.8, 0);
      //  (and the ribs run from the foot to the cap: they stopped 15 cm over the foot)
      for (let i = 0; i < 4; i++)
        s.box(far ? 0.03 : 0.02, 0.46, far ? 0.03 : 0.02, 0.56 + Math.cos(i * 1.571 + 0.78) * 0.12, 2.4, Math.sin(i * 1.571 + 0.78) * 0.12, DTEAK);
      s.cyl(0.13, 0.1, 0.05, 0.56, 2.36, 0, DTEAK, far ? 4 : 6);
      if (!far) g.ball(0.11, 0.56, 2.58, 0, [3.4, 1.7, 0.5], 1, 1.3, 1, 6);
    };
    def('weirstake', (s, g) => weirstake(s, g, false), {
      glowAnim: 'flicker',
      cell: 1000, // (big squares: see Monsoon.js's palm)
      far: (s) => weirstake(s, null, true),
    });
    for (const k in N) K[k] = N[k];
    return K;
  }
  // (no `cascade` sheets, and no `guardian`: Monsoon Falls' two statues either side of Skyfall are stacks of plain boxes, and on this cliff's ledges that is all they read as)
  begin(reg) {
    super.begin(reg);
    const sc = this.sc,
      addBasis = sc.addBasis.bind(sc),
      add = sc.add.bind(sc);
    sc.addBasis = (prop, ...a) => (prop === 'cascade' ? undefined : addBasis(prop, ...a));
    // (the dyed parts of these go down with them, in the same place, and take the tint; the things themselves do not: Monsoon.js `defDyed`)
    const DYED = { bloom: '_petals', lily: '_petals', sampan: '_linen', stilthouse: '_linen', pennant: '_linen' };
    // (A FLOWER IS NOT GROWN INSIDE A BOULDER. The bury audit of 12 December found blooms and a lily wholly inside river boulders:
    //  the flowers are strewn first and the boulders after, each by its own rule, and Declash lets a low plant and a rock be
    //  where they are, since a fern against a stone is right. Inside it is not: a boulder is not put down over a flower that
    //  is already there, and a flower not inside a boulder. The boulder by its big stone, 3.4 m at scale 1, stretched 1.2 one
    //  way and 0.7 the other; a bloom or a lily by its middle.)
    const CELL = 24,
      near = new Map(),
      key = (x, z) => Math.floor(x / CELL) * 65536 + Math.floor(z / CELL),
      clash = (x, z, r, want) => {
        const cx = Math.floor(x / CELL),
          cz = Math.floor(z / CELL);
        for (let i = -1; i <= 1; i++)
          for (let j = -1; j <= 1; j++) {
            const L = near.get((cx + i) * 65536 + cz + j);
            if (L) for (const e of L) if (e[3] === want && (e[0] - x) ** 2 + (e[1] - z) ** 2 < (r + e[2]) ** 2) return true;
          }
        return false;
      },
      mark = (x, z, r, kind) => {
        const k = key(x, z);
        let L = near.get(k);
        if (!L) near.set(k, (L = []));
        L.push([x, z, r, kind]);
      };
    this._markBoat = (x, z, r) => mark(x, z, r, 'boat');
    sc.add = (prop, x, y, z, ry, s, tint = null, ...a) => {
      if (prop === 'guardian') return undefined;
      // (no tree is planted at the foot of a karst tower already standing that would put the tower out: Monsoon.js `_karstSteps`)
      if (this._treeBeatsKarst && this._treeBeatsKarst(prop, x, z, s || 1)) return undefined;
      if (prop === 'mossrock') {
        if (clash(x, z, 3.3 * (s || 1), 'plant')) return undefined;
        mark(x, z, 3.3 * (s || 1), 'rock');
      } else if (prop === 'bloom' || prop === 'lily') {
        if (clash(x, z, 0.4, 'rock') || clash(x, z, 1, 'boat')) return undefined;
        mark(x, z, 0.4, 'plant');
      } else if (prop === 'reeds' && clash(x, z, 1.5, 'boat')) return undefined; // (nor reeds up through a moored boat or raft)
      if (DYED[prop]) {
        add(prop + DYED[prop], x, y, z, ry, s, tint, ...a);
        return add(prop, x, y, z, ry, s, null, ...a);
      }
      return add(prop, x, y, z, ry, s, tint, ...a);
    };
    // (and when a house or a boat is taken out because it was put down inside another, its dyed parts go with it: they are not
    //  in the reckoning themselves, Declash.js skips anything named like a line, and a door cloth was left hanging in the air)
    const dec = sc.declashSteps.bind(sc);
    sc.declashSteps = function* () {
      const out = yield* dec();
      const at = (m, i) => m[i + 12].toFixed(2) + ',' + m[i + 13].toFixed(2) + ',' + m[i + 14].toFixed(2),
        have = {};
      for (const b of sc.batches.values())
        if (DYED[b.prop]) for (let i = 0; i < b.mats.length; i += 16) (have[b.prop] = have[b.prop] || new Set()).add(at(b.mats, i));
      for (const b of sc.batches.values()) {
        const base = Object.keys(DYED).find((k) => k + DYED[k] === b.prop);
        if (!base) continue;
        const keep = have[base] || new Set(),
          mats = [],
          cols = [];
        for (let i = 0; i < b.mats.length; i += 16) {
          if (!keep.has(at(b.mats, i))) {
            sc.count--;
            continue;
          }
          for (let k = 0; k < 16; k++) mats.push(b.mats[i + k]);
          const c0 = (i / 16) * 3;
          cols.push(b.cols[c0], b.cols[c0 + 1], b.cols[c0 + 2]);
        }
        b.mats = mats;
        b.cols = cols;
      }
      for (const [k, b] of sc.batches) if (!b.mats.length) sc.batches.delete(k);
      return out;
    };
  }

  // The ground, for whoever asks what stands on it (tools/float-audit.mjs, motion-audit.mjs, bury-audit.mjs): the land AS DRAWN.
  // The land's computed height (`groundAt`) dips into the river's trench and climbs its banks between the corners of a grid
  // thirteen metres across; what is drawn is flat between those corners, and that is what everything here is stood on (below).
  // Asked for the computed height, the tools saw palms beside the river six metres over a ground nobody can see.
  _hAt(x, z) {
    return this.meshGround(x, z, -1e9);
  }
  // WHAT FLOATS, MOORED WHERE THERE IS WATER. Monsoon Falls' river was wide, and its boats and loose logs were put anywhere from
  // fourteen to sixty metres off its middle. Here the river IS the road, and the only water that is not the road is the strip
  // between the stone kerb (2 m outside the edge) and the bank (10 m outside it): the bury audit of 12 December found the
  // sampans on the grass behind the grandstands, 52 m off, and rafts of logs on the bank. So a boat (or a raft) lies in that
  // strip, along the flow as a moored boat lies, never on a fall or a rapid, its whole length over water that is deeper than
  // the bed under it, nothing of the road low over it, and not on top of the last one.
  _afloat(prop, i0, i1, n, rng, o = {}) {
    if (prop === 'fish') return this._leapers(i0, i1, n, rng, o);
    const B = BANKED[prop];
    if (!B) return super._afloat(prop, i0, i1, n, rng, o);
    // (the old placement is run first with nothing put down, so that it takes from `rng` exactly what it always took and
    //  everything strewn after it is where it always was; these are placed from a sequence of their own)
    {
      const add = this.sc.add;
      this.sc.add = () => undefined;
      try {
        super._afloat(prop, i0, i1, n, rng, o);
      } finally {
        this.sc.add = add;
      }
      rng = makeRng(7919 + i0 * 31 + i1 * 17 + (prop === 'log' ? 1 : 0));
    }
    const R = this.river,
      { sc = [0.8, 1.2], tints = null } = o,
      put = this._moored || (this._moored = []);
    n = Math.round(n * this.density * B.share);
    for (let k = 0, placed = 0; k < n * 4 && placed < n; k++) {
      const j = Math.min(R.length - 2, Math.max(0, Math.round(i0 + rng() * (i1 - i0)))),
        q = R[j];
      if (q.fall > 0.05 || q._h === undefined) continue;
      const f = this.frame(q.u),
        side = rng() < 0.5 ? 1 : -1,
        s = rng.range(sc[0], sc[1]),
        c = f.hw + 6,
        x = q.p.x + q.r.x * side * c,
        z = q.p.z + q.r.z * side * c,
        tx = q.r.z,
        tz = -q.r.x,
        w = this.waterAt(x, z);
      if (w === null || Math.abs(w - q.p.y) > 0.4 || c + B.half * s > q._h - 0.8 || this.whiteWater(x, z)) continue;
      if (put.some((p) => (p[0] - x) ** 2 + (p[1] - z) ** 2 < (p[2] + B.len * s) ** 2)) continue;
      if (this.occ.roadOver(x, z, B.len * s * 0.5 + 2, w + 1.5)) continue;
      let wet = true;
      for (const a of [-0.5, 0, 0.5])
        for (const b of [-1, 1]) {
          const px = x + tx * a * B.len * s + q.r.x * b * B.half * s,
            pz = z + tz * a * B.len * s + q.r.z * b * B.half * s,
            pw = this.waterAt(px, pz);
          if (pw === null || Math.abs(pw - w) > 0.3 || this.meshGround(px, pz, -1e9) > w - 0.5) wet = false;
        }
      if (!wet) continue;
      put.push([x, z, B.len * s * 0.5]);
      if (this._markBoat) this._markBoat(x, z, B.len * s * 0.5);
      this.sc.add(prop, x, w - B.sink, z, Math.atan2(tx, tz) + (rng() < 0.5 ? 0 : Math.PI) + (rng() - 0.5) * 0.16, s, tints ? rng.pick(tints) : null);
      placed++;
    }
  }
  /**
   * THE LEAPING FISH: in the water between the road's edge and the bank, never on the road, under it or in a boat; leaping
   * upstream (the way the cars go: the river runs against them), on white water where there is some, as fish run rapids.
   * The parent's tries are taken from `rng` first, so everything strewn after is where it always was.
   */
  _leapers(i0, i1, n, rng, o) {
    {
      const add = this.sc.add;
      this.sc.add = () => undefined;
      try {
        super._afloat('fish', i0, i1, n, rng, o);
      } finally {
        this.sc.add = add;
      }
    }
    rng = makeRng(4421 + i0 * 31 + i1 * 17);
    const R = this.river,
      put = this._moored || (this._moored = []),
      fish = this._fish || (this._fish = []),
      want = Math.round(n * this.density * 0.6);
    for (let k = 0, placed = 0; k < want * 6 && placed < want; k++) {
      const j = Math.min(R.length - 2, Math.max(0, Math.round(i0 + rng() * (i1 - i0)))),
        q = R[j];
      if (q.fall > 0.05 || q._h === undefined) continue;
      const f = this.frame(q.u),
        side = rng() < 0.5 ? 1 : -1,
        s = rng.range(0.75, 1.1),
        room = q._h - f.hw - 1.5;
      if (room < 3) continue;
      const c = f.hw + 1.5 + rng.range(0.25, 0.75) * room,
        x = q.p.x + q.r.x * side * c,
        z = q.p.z + q.r.z * side * c,
        tl = Math.hypot(f.t.x, f.t.z) || 1,
        tx = f.t.x / tl,
        tz = f.t.z / tl,
        w = this.waterAt(x, z),
        half = 5.5 * s; // (the leap is at most 9 long; the splash a metre or two either end)
      if (w === null || Math.abs(w - q.p.y) > 0.6) continue;
      if (put.some((p) => (p[0] - x) ** 2 + (p[1] - z) ** 2 < (p[2] + half) ** 2)) continue;
      if (fish.some((p) => (p[0] - x) ** 2 + (p[2] - z) ** 2 < 14 ** 2)) continue;
      if (this.occ.roadOver(x, z, half + 2, w + 12)) continue;
      let wet = true;
      for (const a of [-1, -0.5, 0, 0.5, 1]) {
        const px = x + tx * a * half,
          pz = z + tz * a * half,
          pw = this.waterAt(px, pz);
        if (pw === null || Math.abs(pw - w) > 0.5 || this.meshGround(px, pz, -1e9) > w - 0.8) wet = false;
      }
      if (!wet) continue;
      const ry = Math.atan2(tx, tz) + (rng() - 0.5) * 0.3;
      this.sc.add('fish', x, w, z, ry, s);
      fish.push([x, w, z, ry, s, x * 0.37 + z * 0.71 + w * 0.13]);
      placed++;
    }
  }
  /** Where each fish's leap breaks the water, pressed into the river's foam map as the cars' wakes are (the JS twin of `LIFE.salmon`). */
  _fishFoam(time, focus) {
    const st = this.waterStamps || (this.waterStamps = []),
      t = this._lifeTime ? this._lifeTime.value : time;
    for (const F of this._fish) {
      const [x, w, z, ry, s, lp] = F;
      if ((x - focus.x) ** 2 + (z - focus.z) ** 2 > 300 * 300) continue;
      const L = fishLeap(lp, t),
        sx = Math.sin(ry),
        sz = Math.cos(ry);
      for (let e = 0; e < 2; e++) {
        const k = e ? L.back : L.out;
        if (k < 0) {
          F[6 + e] = 0;
          continue;
        }
        const d = (e ? 0.5 : -0.5) * L.R * s,
          px = x + sx * d,
          pz = z + sz * d,
          big = e ? 1.25 : 0.8;
        st.push(px, pz, (1.2 + 2.6 * k) * s * big, 0.9 * (1 - k));
        // the crown: thrown up and out round the hole as it breaks the surface, once; going in, more and higher, and some
        // thrown on along the way it was going
        if (!F[6 + e] && this.spray) {
          F[6 + e] = 1;
          for (let i = 0; i < 10; i++) {
            const a = (i / 10) * 6.2832 + Math.random() * 0.6,
              o = (1.6 + Math.random() * 1.4) * s * big;
            this.spray.burst(
              3,
              px + Math.cos(a) * 0.5 * s,
              w + 0.1,
              pz + Math.sin(a) * 0.5 * s,
              Math.cos(a) * o,
              (4.2 + Math.random() * 2.4) * big * s,
              Math.sin(a) * o,
              1.2,
              1.15,
              1.3,
              1.3,
              0.9,
              0.14 * s * big,
              12,
              0.9,
            );
          }
          const fw = e ? 2.5 : -1.5;
          this.spray.burst(20, px, w + 0.2, pz, sx * fw * s, 7.5 * big * s, sz * fw * s, 2.2 * s, 1.2, 1.35, 1.35, 1.2, 0.38 * s * big, 12, 0.6);
        }
      }
    }
  }
  // Whatever is strewn over the land stands on the land AS DRAWN. The parent puts each thing at the height the land was computed
  // to have at that spot, and the drawn land is flat between corners thirteen metres apart: on a steep face (and this world now
  // has a mountain of them) that is metres off, and a boulder hung in the air over the slope. The same things are chosen, in
  // the same places; only their height is put right.
  *_strewSteps(isl, rng, n, prop, o) {
    const g = super._strewSteps(isl, rng, n, prop, o),
      sc = this.sc,
      add = sc.add,
      fix = isl && isl.rect && isl.heightAt;
    // (and a boulder on a steep face is let into it, by as much as the face is steep: stood on the slope at its middle, its downhill half hangs in the air)
    if (spent()) yield;
    const put = fix
      ? (pr, x, y, z, ...r) => {
          const m = this.meshGround(x, z, -1e9);
          let dy = m - isl.heightAt(x, z);
          if (pr === 'mossrock') {
            const g = Math.max(Math.abs(this.meshGround(x + 2, z, -1e9) - m), Math.abs(this.meshGround(x, z + 2, -1e9) - m)) / 2;
            if (g > 1) return undefined;
            dy -= (r[1] || 1) * g * 1.1;
          } // (and on a face steeper than one in one there is no boulder at all: nothing holds it there)
          return add.call(sc, pr, x, y + dy, z, ...r);
        }
      : add;
    if (spent()) yield;
    for (;;) {
      if (spent(SL[0])) yield;
      sc.add = put;
      let r;
      try {
        r = g.next();
      } finally {
        sc.add = add;
      }
      if (r.done) return r.value;
      yield r.value;
    }
  }
  /**
   * Where the water is (SceneryBase `_contactFoam`): the river, all of it, as wide as it is drawn at each point (`_h`, set when its
   * strip is built), wherever it is not falling; and the pool on the Veil's shelf. `waterAt`: the height of the surface at a point,
   * or null. `waterNear`: the same for anything within r of a point.
   */
  /** The stretches of both rivers by the 64 m square of ground each starts in (for _waterSeek). Made again if the rivers have changed since. */
  _seekCells() {
    const A = this.river || null,
      B = this.upper || null,
      G0 = this._seekG,
      stamp = this._hStamp || 0;
    if (G0 && G0.A === A && G0.B === B && G0.stamp === stamp && G0.nA === (A ? A.length : 0) && G0.nB === (B ? B.length : 0)) return G0;
    const C = 64,
      map = new Map(),
      rivers = [A, B].filter(Boolean);
    let h = 0,
      order = 0;
    rivers.forEach((R, ri) => {
      for (let i = 0; i + 1 < R.length; i++, order++) {
        const a = R[i],
          b = R[i + 1];
        if (a._h === undefined || b._h === undefined) continue;
        const key = (Math.floor(a.p.x / C) + 32768) * 65536 + Math.floor(a.p.z / C) + 32768;
        let L = map.get(key);
        if (!L) map.set(key, (L = []));
        L.push(ri * 1048576 + i, order);
        h = Math.max(h, a._h, b._h);
      }
    });
    return (this._seekG = { cell: C, map, rivers, h, A, B, stamp, nA: A ? A.length : 0, nB: B ? B.length : 0 });
  }
  _waterSeek(x, z, r) {
    {
      const V = this._veilV(),
        [s, d] = V.sd(x, z),
        e = d - V.df(s);
      if (e > -0.5 - r && s > -30 && s < V.Lw + 30 && V.poolIn(s, Math.max(0, e - r)) > 0.5) return V.TOP + 0.2;
    } // (the pool on the shelf is over the lake: it is asked first)
    // Every stretch of river that could be under the place is asked, as it always was; they are found by the square of ground they
    // start in rather than by going through all of them (this is asked for every copy of every prop in the world).
    const G = this._seekCells(),
      C = G.cell,
      Q = G.h + Math.abs(r) + 62, // (no stretch further off than this passes the first test below)
      x0 = Math.floor((x - Q) / C),
      x1 = Math.floor((x + Q) / C),
      z0 = Math.floor((z - Q) / C),
      z1 = Math.floor((z + Q) / C);
    let best = null,
      bd = 1e9,
      bi = 1e9;
    const one = (R, i, order) => {
      const a = R[i],
        b = R[i + 1];
      if (a._h === undefined || b._h === undefined) return;
      const ax = a.p.x,
        az = a.p.z,
        dx = b.p.x - ax,
        dz = b.p.z - az,
        L2 = dx * dx + dz * dz;
      if (L2 > 2500 || L2 < 1e-6) return;
      const reach = Math.max(a._h, b._h) + r + 12;
      if (Math.abs(x - ax) > reach + 50 || Math.abs(z - az) > reach + 50) return;
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / L2)),
        d = Math.hypot(x - ax - dx * t, z - az - dz * t),
        h = a._h + (b._h - a._h) * t + r;
      if (d > h) return;
      if (Math.abs(b.p.y - a.p.y) / Math.sqrt(L2) > 0.12 || a.fall > 0.3 || b.fall > 0.3) return; // (not on a fall or a rapid: that is white already, and it is not level)
      const q = d / h;
      // (the nearest wins; of two exactly as near, the one earlier along the river, whichever square was looked in first)
      if (q < bd || (q === bd && order < bi)) {
        bd = q;
        bi = order;
        best = a.p.y + (b.p.y - a.p.y) * t + 0.05;
      }
    };
    if (!((x1 - x0 + 1) * (z1 - z0 + 1) < 400)) {
      let order = 0;
      for (const R of G.rivers) for (let i = 0; i + 1 < R.length; i++) one(R, i, order++);
      return best;
    }
    for (let cz = z0; cz <= z1; cz++)
      for (let cx = x0; cx <= x1; cx++) {
        const L = G.map.get((cx + 32768) * 65536 + cz + 32768);
        if (L) for (let e = 0; e < L.length; e += 2) one(G.rivers[L[e] >> 20], L[e] & 1048575, L[e + 1]);
      }
    return best;
  }
  /** This world's liquids: the sea round the island, and the lake under the Veil (still water: the river itself, which runs fast, is not listed). */
  liquids() {
    const L = super.liquids(),
      V = this._veilV && this._veilV(),
      y = V && V.lakeY();
    if (y !== null && y !== undefined) {
      const r = this.ctx.theme.look.river;
      L.push({
        kind: 'water',
        level: y,
        surf: false,
        small: true,
        thin: true, // (the lake has its net of light: a wave on it is that water lifted, not a hump of sea laid over it. render/Swell.js)
        deep: r.a,
        lit: r.b,
        where: (x, z) => {
          const [s, d] = V.sd(x, z);
          if (s < -140 || s > V.Lw + 140 || d > 6) return false;
          const w = this.waterAt(x, z);
          return w !== null && Math.abs(w - y) < 0.25;
        },
      });
    }
    return L;
  }
  waterAt(x, z) {
    return this._waterSeek(x, z, 0);
  }
  /** Is this water white already (under the Veil, as far out as its foam goes)? What stands there gets its white collar but no dark shallows round it. */
  whiteWater(x, z) {
    const V = this._veilV(),
      [s, d] = V.sd(x, z);
    return s > -25 && s < V.Lw + 25 && d < 8 && d > -95;
  }
  waterNear(x, z, r) {
    return this._waterSeek(x, z, r);
  }

  steps() {
    const base = super.steps();
    return [base[0], this._reserve, ...base.slice(1), this._banks, this._weir, this._carry, this._cliffs, this._lagoon, this._closeup];
  }
  /**
   * THE PLANTS BESIDE THE ROAD (r13 RAP-R2): every fern within 25 m of the road's edge, and every palm within 40 m, becomes its close version
   * (`fernnear`, `palmnear`: props/plants.js), with leaflets on a midrib and a ringed trunk; the rest, seen from further off, stay as
   * they were. Last of all the steps, so whatever put them down has done so.
   */
  *_closeup() {
    if (spent()) yield;
    const t = this.track,
      C = 24,
      grid = new Map(),
      key = (i, j) => i * 100003 + j;
    for (let u = 0; u < t.count; u += 2) {
      const k = key(Math.floor(t.pos[u * 3] / C), Math.floor(t.pos[u * 3 + 2] / C));
      let a = grid.get(k);
      if (!a) grid.set(k, (a = []));
      a.push(u);
    }
    if (spent()) yield;
    const edge = (x, y, z) => {
      const i0 = Math.floor(x / C),
        j0 = Math.floor(z / C);
      let best = 1e9;
      for (let i = i0 - 1; i <= i0 + 1; i++)
        for (let j = j0 - 1; j <= j0 + 1; j++)
          for (const u of grid.get(key(i, j)) || []) {
            const dx = t.pos[u * 3] - x,
              dy = t.pos[u * 3 + 1] - y,
              dz = t.pos[u * 3 + 2] - z;
            if (Math.abs(dy) > 25) continue;
            best = Math.min(best, Math.sqrt(dx * dx + dz * dz) - t.halfWidth[u]);
          }
      return best;
    };
    const near = { fern: 'fernnear', palm: 'palmnear' },
      reach = { fern: 25, palm: 40 }; // (a palm is fifteen metres tall: at forty metres off it still fills the side window)
    for (const [k, b] of [...this.sc.batches]) {
      if (spent()) yield;
      const to = near[b.prop];
      if (!to) continue;
      const keep = [],
        keepC = [],
        nk = k.slice(0, k.length - b.prop.length) + to;
      let nb = this.sc.batches.get(nk);
      for (let i = 0, c = 0; i < b.mats.length; i += 16, c += 3) {
        const M = b.mats.slice(i, i + 16),
          col = b.cols.slice(c, c + 3);
        if (edge(M[12], M[13], M[14]) < reach[b.prop]) {
          if (!nb) this.sc.batches.set(nk, (nb = { prop: to, mats: [], cols: [], tinted: false }));
          nb.mats.push(...M);
          nb.cols.push(...col);
          nb.tinted = nb.tinted || b.tinted;
        } else {
          keep.push(...M);
          keepC.push(...col);
        }
      }
      b.mats = keep;
      b.cols = keepC;
    }
    yield;
  }
  // THE BARE WALLS (the driver's eye, 13 December): where the river cuts down through the plateau before the Leap, and where the
  // plateau ends at the Leap's lip in a slot, the land's walls were a few great flat facets. Bedded rock is laid over them
  // beside the road (props/cliffskin.js). Lap positions in samples: the gorge s 5480-6100; the slot s 6280-6640.
  /**
   * THE EMPTY BANKS (the driver's eye and the GPU review, 13 December: "wide open river, nothing near the road", "bare flat banks",
   * "big flat low-poly triangles close to the road, the first thing seen after the jump"). The country's own things put on the
   * banks between lap positions u0 and u1 (samples), both sides, `d` metres outside the road's edge, on the land as it is drawn:
   * boulders (let into a slope by as much as it is steep), ferns and flowers round them, palms and the odd great tree; and,
   * where `huts` is given, a fisher's house on its stilts at the water's edge. Each kind as [prop, weight, [scale lo, hi],
   * radius at scale 1, height at scale 1, steepest ground it will stand on (rise in 2 m)].
   */
  *_dress(u0, u1, { seed = 1, step = 9, d = [12, 70], kinds = DRESS, tints = null } = {}) {
    if (spent()) yield;
    const rng = makeRng(seed),
      sc = this.sc.group('dress'),
      mine = [],
      W = kinds.reduce((a, k) => a + k[1], 0);
    for (let u = u0; u < u1; u += step / 2) {
      if (spent(SL[13])) yield;
      for (const side of [-1, 1]) {
        const f = this.frame(u + rng() * 2),
          a = new Vector3(f.r.x, 0, f.r.z);
        if (a.lengthSq() < 0.1) continue;
        a.normalize();
        let pick = rng() * W,
          K = kinds[0];
        for (const k of kinds)
          if ((pick -= k[1]) <= 0) {
            K = k;
            break;
          }
        const [prop, , sR, r0, h0, steep] = K,
          dd = f.hw + d[0] + (d[1] - d[0]) * rng() ** 1.4,
          x = f.p.x + a.x * side * dd + (rng() - 0.5) * 6,
          z = f.p.z + a.z * side * dd + (rng() - 0.5) * 6,
          sz = sR[0] + (sR[1] - sR[0]) * rng(),
          ry = rng() * 6.283;
        const y = this.meshGround(x, z, -1e9);
        if (y < -1e8 || Math.abs(y - f.p.y) > 45) continue;
        const wet = this.waterAt(x, z);
        if (wet !== null && wet > y - 0.3) continue; // (not in the water)
        const g = Math.max(Math.abs(this.meshGround(x + 2, z, -1e9) - y), Math.abs(this.meshGround(x, z + 2, -1e9) - y));
        if (g > steep) continue;
        const R = r0 * sz;
        if (mine.some((m) => Math.hypot(m[0] - x, m[1] - z) < m[2] + R)) continue;
        if (this.roadNear(x, y - 4, y + h0 * sz + 4, z, R + 2)) continue;
        if (!this.occ.free(x, z, R, y + 0.5, y + h0 * sz)) continue;
        mine.push([x, z, R]);
        const sink = prop === 'mossrock' ? sz * (0.5 + g * 0.55) : prop === 'kapok' || prop === 'palm' ? 0.3 : 0.1;
        sc.add(prop, x, y - sink, z, ry, sz, tints && prop === 'bloom' ? tints[Math.floor(rng() * tints.length)] : null);
      }
    }
    if (spent()) yield;
  }
  *_cliffs() {
    if (spent()) yield;
    // (the bare banks first: RAP-9 above Skyfall s 4080-4200, RAP-12 s 5160-5340, G5 below the Leap s 6660-6800)
    yield* this._dress(2040, 2110, { seed: 21, tints: BLOOMS });
    yield* this._dress(2575, 2675, { seed: 22, tints: BLOOMS });
    yield* this._dress(3330, 3405, { seed: 23, d: [8, 60], tints: BLOOMS });
    // (and the long empty reach below the Leap, RAP-11 / G10 s 7020-7500. Not s 360-900 off the line: that is the open lagoon, its banks
    //  fifty metres and more off, and what was put there was not seen from the road but was drawn in the start line's frame)
    yield* this._dress(3510, 3750, { seed: 24, step: 11, d: [14, 90], tints: BLOOMS });
    // (r13 RAPIDS-H7: s 7140-7440 still "a flat open plain, nothing within about 50 m of the road for about 300 m" from the seat: a
    //  second, closer and denser pass there)
    yield* this._dress(3565, 3725, { seed: 25, step: 5, d: [10, 55], tints: BLOOMS });
    if (spent()) yield;
    // (RAP-R1: the open grassy slopes in 13 m flat facets, below the Leap s 6660-7120 and round the lagoon s 380-940: a skin of turf
    //  over them, props/hillskin.js)
    yield* hillSkin(this, 3330, 3725, { seed: 2, clear: 11, reach: 170 }); // (r14, RAPIDS-H7: on to u 3725: the plain at s 7120-7440 was still bare 13 m facets from the drone, with nothing on them)
    if (spent()) yield;
    yield* hillSkin(this, 1110, 1300, { seed: 6, clear: 11, reach: 170, side: -1 }); // (GPU review 2: the flat to the left at s 2420-2460, across from the cliff)
    if (spent()) yield;
    // (r13 RAPIDS-H5: the hillsides along the flume and Cloud Tarn, s 4750-5340, and the bumps right of the river at s 5460-5560)
    yield* hillSkin(this, 2375, 2670, { seed: 8, clear: 10, reach: 140 });
    if (spent()) yield;
    yield* hillSkin(this, 2725, 2785, { seed: 10, clear: 10, reach: 110 });
    if (spent()) yield;
    yield* hillSkin(this, 190, 470, { seed: 4, clear: 11, reach: 140, tile: 80, far: 320 });
    if (spent()) yield;
    // (r17 W1, the review: "the land beside the river: big flat-shaded green facets, one green ... at the seat's height it fills the
    //  lower third of the view" (drone 1130, 6600; seat 3000, 6600). The turf on the three stretches it named that had none: s 980-1320
    //  round the heavy place, s 2860-3180, and s 6380-6660 on to the plain below the Leap. Big tiles (240 m): every tile is a draw.)
    yield* hillSkin(this, 490, 660, { seed: 14, clear: 11, reach: 140, tile: 80, far: 320 });
    if (spent()) yield;
    yield* hillSkin(this, 1430, 1590, { seed: 16, clear: 11, reach: 140, tile: 80, far: 320 });
    if (spent()) yield;
    yield* hillSkin(this, 3190, 3330, { seed: 18, clear: 11, reach: 140, tile: 80, far: 320 });
    if (spent()) yield;
    yield* cliffSkin(this, 2740, 3150, { seed: 3, band: [-30, 70], crest: true }); // (r17 W5: crest, the rim broken into tors: it was one ruled line) // (on to the slot: s 6100-6300 was bare between them)
    if (spent()) yield;
    yield* cliffSkin(this, 3140, 3370, { seed: 7, band: [-110, 150], reach: 170, clear: 4, steep: 1.6 }); // (r13, GPU review 2: band to +150 m and on to u 3370: the right-hand block past the lip stands 100 m over the flight and its upper face, over +50, was still big smooth facets) // (steep 1.6: the slot's upper slopes, 30-40 degrees, were left as flat facets above the beds)
    if (spent()) yield;
    // (the GPU review, 13 December: the cliff on the right after the Veil wall ride, s 2340-2460, "a few very large smooth grey-green triangles")
    yield* cliffSkin(this, 1160, 1240, { seed: 11, band: [-20, 190], reach: 200, steep: 1.8 }); // (r13 RAPIDS-H3: steep 1.8, its upper slopes over the beds were still big flat triangles)
    if (spent()) yield;
    yield* cliffSkin(this, 780, 870, { seed: 13, band: [-20, 190], reach: 200, steep: 1.8 }); // (r13 RAPIDS-H3: the same cliff on the Veil approach, s 1560-1740, had no skin before s 1680) // (the wall goes 165 m up: the band stopped at 90, and the far part of it was smooth)
    if (spent()) yield;
    // The wall behind Skyfall (the driver's eye: "the cliff behind Skyfall is big flat faceted triangles", s 3480-3840): the escarpment
    // runs across the valley, so the road comes at it head on: the skin is laid along a line across the valley in front of its foot,
    // looking into it, either side of the chute the road climbs (the rock under the fall itself is `_carry`'s).
    const C = this.cliffA,
      Lf = this._lift;
    if (C && Lf) {
      const d = C.dA,
        X = new Vector3(-d.z, 0, d.x),
        o0 = new Vector3(Lf.x, C.footY, Lf.z),
        sky = this.feature('Skyfall'),
        hw = Lf.hw;
      yield* cliffSkin(this, 0, 0, {
        seed: 5,
        crest: true,
        step: 6, // (a wall seen from a hundred metres and more: a station every six metres; it is 2 triangles a row a station)
        reach: 330, // (the wall is benched: four risers with a bench between each, its foot up to 230 m in front of the top)
        band: [-12, 300],
        line: {
          p0: o0
            .clone()
            .addScaledVector(d, Lf.alA - 250) // (in front of the lowest foot, clear of the road across the valley below it, s 3500-3700)
            .addScaledVector(X, -440),
          along: X,
          out: d.clone(),
          len: 880,
          // (not in front of the chute; and where a road crosses in front of the wall the face is looked for beyond it: the line
          //  lay on the road at s 3500-3700 and every station of the wall beside the chute was skipped, RAP-5)
          skip: (p) => Math.abs((p.x - o0.x) * X.x + (p.z - o0.z) * X.z) < hw + 26,
          near: (x, z) => this.roadNear(x, -1e4, 1e4, z, 18),
        },
      });
      void sky;
    }
    if (spent()) yield;
    // The Leap's ridge, seen head on as the road comes to the lip (RAP-1, ranked worst on the whole list: "two huge flat grey faces
    // like concrete" either side of the slot, s 6290-6330). The plateau ends at the lip in a cliff that faces away from the driver;
    // 120 to 230 m past it a second ridge stands across the valley, and it is ITS faces, looking back up the valley at the road,
    // that were the two great flat facets (the left a block 330 m high from x -870, the right rising from x -770). The line was
    // laid 170 m short of the lip looking 200 m on, so it never got past the plateau. Now: a line across the valley just past
    // the lip, looking 280 m down it, from the valley floor up, either side of the flight.
    const lp = this.lip;
    if (lp) {
      const d = new Vector3(lp.t.x, 0, lp.t.z).normalize(),
        X = new Vector3(-d.z, 0, d.x),
        o0 = lp.p.clone(),
        hw = lp.hw;
      yield* cliffSkin(this, 0, 0, {
        seed: 9,
        step: 5,
        reach: 280,
        crest: true,
        steep: 1.6,
        band: [-240, 80],
        line: {
          p0: o0.clone().addScaledVector(d, 15).addScaledVector(X, -340),
          along: X,
          out: d,
          len: 680,
          skip: (p) => Math.abs((p.x - o0.x) * X.x + (p.z - o0.z) * X.z) < hw + 32, // (the flight and the slot's own walls, which the gorge's skin has)
        },
      });
    }
    if (spent()) yield;
  }
  // THE LAGOON (RAP-10, s 360-900: "wide open river, nothing near the road" for 300 m and more). What a river people fish and
  // trade on has out on its water, each standing up against the sky: channel markers either side of the fairway, lift-net
  // platforms on their stilts off it, and a junk or two riding at anchor further out, bow to the stream. Each only where it is
  // all on water (the net and the hull too) and clear of the road and of what is already there.
  *_lagoon() {
    if (spent()) yield;
    const sc = this.sc.group('lagoon'),
      rng = makeRng(404),
      wet = (x, z, y) => {
        const w = this.waterAt(x, z);
        return w !== null && Math.abs(w - y) < 0.6 && this.meshGround(x, z, -1e9) < w - 0.8;
      };
    const at = (u, side, lat, along = 0) => {
      const f = this.frame(u),
        a = new Vector3(f.r.x, 0, f.r.z).normalize(),
        t = new Vector3(f.t.x, 0, f.t.z).normalize(),
        x = f.p.x + a.x * side * (f.hw + lat) + t.x * along,
        z = f.p.z + a.z * side * (f.hw + lat) + t.z * along;
      return { f, a, t, x, z, y: this.waterAt(x, z) };
    };
    // (anything already put down within r of a point: reeds, stones, the weir's stakes, the boats)
    const taken = (x, z, r) => {
      for (const b of this.sc.batches.values()) {
        const m = b.mats;
        if (!m) continue;
        for (let i = 0; i + 14 < m.length; i += 16) {
          const dx = m[i + 12] - x,
            dz = m[i + 14] - z;
          if (dx * dx + dz * dz < r * r) return true;
        }
      }
      return false;
    };
    // all of a footprint on water: a few points of it, in its own frame (X across, Z along its +Z), turned by ry
    const allWet = (x, z, y, ry, pts) => pts.every(([px, pz]) => wet(x + Math.cos(ry) * px + Math.sin(ry) * pz, z - Math.sin(ry) * px + Math.cos(ry) * pz, y));
    // the markers: either side of the fairway, every eighty metres, in turn
    // (r13 RAP-R5, from the seat every 60 m: "fairly small". The lagoon's road is sixty metres of water, and an eight-metre pylon
    //  ten metres off its edge was a peg on the horizon. Each is now drawn larger, as such things are (a channel pylon twelve
    //  metres over the water, a lift-net's deck eight metres square, a junk twenty-four metres long) and stands nearer the line.)
    const MK = 2,
      FN = 1.3,
      JK = 1.3;
    let k = 0;
    for (let u = 185; u < 450; u += 30, k++) {
      if (spent(SL[13])) yield;
      const q = at(u, k % 2 ? 1 : -1, 1.6 * MK + 1.5 + rng() * 2);
      if (
        q.y === null ||
        !allWet(q.x, q.z, q.y, 0, [
          [0, 0],
          [1.6 * MK, 0],
          [-1.6 * MK, 0],
          [0, 1.6 * MK],
          [0, -1.6 * MK],
        ])
      )
        continue;
      if (this.roadNear(q.x, q.y - 2, q.y + 8 * MK, q.z, 1.7 * MK)) continue;
      sc.add('marker', q.x, q.y, q.z, rng() * 6.283, MK);
    }
    // the lift-net platforms: on their stilts on the low bank just outside the water, the net out over the water's margin towards
    // the fairway (the water here is the road and ten metres more each side: the lagoon's banks are low flats)
    const groundOk = (x, z, y, ry, pts) =>
      pts.every(([px, pz]) => {
        const g = this.meshGround(x + Math.cos(ry) * px + Math.sin(ry) * pz, z - Math.sin(ry) * px + Math.cos(ry) * pz, -1e9);
        return g > y - 3.3 && g < y - 0.2;
      });
    for (const [u, side] of [
      [205, 1],
      [262, -1],
      [318, 1],
      [372, -1],
      [428, 1],
    ]) {
      if (spent(SL[13])) yield;
      for (let tries = 0; tries < 5; tries++) {
        const q = at(u + tries * 6, side, 17 + (tries % 2) * 2);
        const f = q.f,
          w = this.waterAt(f.p.x + q.a.x * side * (f.hw + 4), f.p.z + q.a.z * side * (f.hw + 4));
        if (w === null) continue;
        const ry = Math.atan2(-q.a.x * side, -q.a.z * side) + (rng() - 0.5) * 0.3; // (its +Z, the net, towards the water)
        if (
          !groundOk(q.x, q.z, w, ry, [
            [-3 * FN, -3 * FN],
            [3 * FN, -3 * FN],
            [-3 * FN, 3 * FN],
            [3 * FN, 3 * FN],
            [0, 0],
          ])
        )
          continue;
        // (not asked of the occupancy plan: it holds the whole strip 35 m either side of the lagoon's road for the cars, and nothing
        //  would stand there; it is the road and the props already put down that this must keep off)
        if (this.roadNear(q.x, w - 3, w + 12 * FN, q.z, 6 * FN) || taken(q.x, q.z, 5 * FN)) continue;
        sc.add('fishnet', q.x, w, q.z, ry, FN);
        break;
      }
    }
    // the junks, moored in the margin alongside the fairway, bow up the stream (the river runs to the sea past the start)
    for (const [u, side] of [
      [240, -1],
      [345, 1],
      [410, -1],
    ]) {
      if (spent(SL[13])) yield;
      for (let tries = 0; tries < 8; tries++) {
        const q = at(u + tries * 8, side, 2.6 * JK + 3);
        if (q.y === null) continue;
        const ry = Math.atan2(-q.t.x, -q.t.z);
        if (
          !allWet(q.x, q.z, q.y, ry, [
            [0, -8.5 * JK],
            [0, 8.5 * JK],
            [-2.4 * JK, 0],
            [2.4 * JK, 0],
            [-2 * JK, -6 * JK],
            [2 * JK, -6 * JK],
          ])
        )
          continue;
        if (this.roadNear(q.x, q.y - 3, q.y + 15 * JK, q.z, 2.6 * JK)) continue;
        if (taken(q.x, q.z, 4 * JK) || taken(q.x + q.t.x * 8, q.z + q.t.z * 8, 3.5 * JK) || taken(q.x - q.t.x * 8, q.z - q.t.z * 8, 3.5 * JK)) continue;
        sc.add('junk', q.x, q.y, q.z, ry, JK);
        break;
      }
    }
    if (spent()) yield;
  }
  // What the high river stands on. The land may not come up under a road any higher than the lowest road near it, so where
  // the road climbs Skyfall almost on end the cliff stops short of it, and the river went up through the air in front of the
  // rock; and beyond the Leap the road comes down ninety metres on nothing. So: (1) Skyfall has rock under it all the way
  // up, built to the road, a buttress of the plateau that the water runs down; (2) the landing after the Leap is an
  // aqueduct, a stone trough on arches, two tiers where it is tall.
  /**
   * The land round Skyfall, put right after the ceiling grid has had its way with it (Terrain.js `lift`). Three things:
   *  - the plateau, which the grid cuts away for fifty metres round the climb (it keeps ground below the LOWEST road in a
   *    cell, and under a road that climbs on end that is its foot): put back, except in the chute the river itself runs down;
   *  - the climb: ground to just under the lowest the road is within a cell either way, so the water is on rock all the way;
   *  - the wall. It was one flat face a kilometre wide. Now buttresses stand out from it, further in some places than
   *    others, in three benches with a riser between each, and the foot of it wanders.
   */
  landLift(x, z, h) {
    return this._veilV().lift(x, z, this._skyLift(x, z, h));
  }
  /** The Veil's mountain: where it is, how high, and what it does to the land (world/VeilMountain.js). */
  _veilV() {
    return this._vm || (this._vm = veilShape(this));
  }
  _skyLift(x, z, h) {
    const C = this.cliffA;
    if (!C) return h;
    if (this._lift === undefined) {
      const sky = this.feature('Skyfall'),
        f0 = this.frame(sky.u0 - 12),
        d = C.dA,
        ys = [];
      let hw = 0;
      for (let u = sky.u0 - 12; u < sky.u1 + 330; u++) {
        const f = this.frame(u);
        if (!(f.flags & FLAG.SURFACE)) break;
        const al = Math.round((f.p.x - f0.p.x) * d.x + (f.p.z - f0.p.z) * d.z);
        if (al < 0) continue;
        ys[al] = Math.min(ys[al] ?? 1e9, f.p.y);
        hw = Math.max(hw, f.hw);
        if (u > sky.u1 + 60 && Math.abs(f.t.y) < 0.03) break;
      }
      for (let i = 1; i < ys.length; i++) if (ys[i] === undefined) ys[i] = ys[i - 1];
      this._lift = ys.length > 20 ? { x: f0.p.x, z: f0.p.z, d, ys, hw, alA: (C.A.x - f0.p.x) * d.x + (C.A.z - f0.p.z) * d.z } : null;
    }
    const L = this._lift;
    if (!L) return h;
    const dx = x - L.x,
      dz = z - L.z,
      al = dx * L.d.x + dz * L.d.z,
      ls = -dx * L.d.z + dz * L.d.x,
      lat = Math.abs(ls);
    if (al < L.alA - 300 || al > L.alA + 900 || lat > 960) return h;
    const N = L.ys.length,
      n = fbm3(x * 0.004, 2.2, z * 0.004, 4),
      fine = fbm3(x * 0.021, 1.3, z * 0.021, 3),
      tgt = C.topY - 7 + (n - 0.5) * 34;
    let y = 1e9;
    for (let i = Math.max(0, Math.floor(al - 15)); i <= Math.min(N - 1, Math.ceil(al + 15)); i++) y = Math.min(y, L.ys[i]);
    if (y > 1e8) y = al < 0 ? L.ys[0] : L.ys[N - 1] - 14;
    const under = lat < L.hw + 22,
      roadCap = under ? y - 4.5 - fine * 6 : 1e9;
    let out = h;
    if (al > L.alA - 6 && al < N + 50 && lat < L.hw + 160) out = Math.max(out, Math.min(lerp(h, tgt, smoothstep((al - L.alA + 6) / 14)), roadCap));
    if (al >= 0 && al <= N + 40) {
      const side = smoothstep((lat - L.hw - 14) / 90);
      out = Math.max(out, h + (y - 4.5 - fine * 9 - side * side * 150 - h) * (1 - side * 0.999) * (1 - smoothstep((al - N) / 40)));
    }
    if (al < L.alA) {
      const B = 30 + 170 * fbm3(ls * 0.005, 9.1, 0.3, 3) ** 2 + 26 * fbm3(ls * 0.03, 2.2, 1.1, 2),
        t = (al - (L.alA - 6 - B)) / B;
      if (t > 0) {
        const S = smoothstep,
          frac = 0.3 * S(t / 0.07) + 0.28 * S((t - 0.36) / 0.07) + 0.24 * S((t - 0.68) / 0.07) + 0.18 * S((t - 0.93) / 0.07),
          hb = C.footY + (tgt - C.footY) * frac + (fine - 0.5) * 12,
          c = this.occ.ceiling(x, z, true) + 4.6;
        out = Math.max(out, Math.min(lerp(h, hb, 1 - smoothstep((lat - 420) / 520)), c, roadCap));
      }
    }
    return out;
  }
  /** The line of the aqueduct, a station every two metres: from the lip of the Leap, level under the flight, and on down the landing until the road is on the ground. */
  _aq() {
    if (this._aqSt) return this._aqSt;
    const leap = this.feature('The Leap'),
      st = [];
    for (let u = leap.u1 + 1; u < leap.u1 + 170; u += 2) {
      const f = this.frame(u);
      if (!(f.flags & FLAG.SURFACE)) continue;
      const g = this.groundAt(f.p.x, f.p.z, -1e9);
      if (f.p.y - g < 5) break;
      st.push({ p: f.p.clone(), a: new Vector3(f.r.x, 0, f.r.z).normalize(), b: UP, hw: f.hw, u, g });
    }
    if (st.length) {
      const s0 = st[0],
        lf = this.frame(leap.u0 - 2),
        dx = lf.p.x - s0.p.x,
        dz = lf.p.z - s0.p.z,
        N = Math.floor(Math.hypot(dx, dz) / 2),
        pre = [];
      // (RAP-6, "the Leap lip a plain grey slab": this level stretch went all the way back to the lip, and over the hollow between
      //  the lip and the ridge past it, where the road is high in the air above it, it was a dry trough floor 38 m wide hanging
      //  under the flight with nothing in it. It goes back now only as far as the ridge, from which the trough comes out)
      for (let k = 1; k <= N; k++) {
        const x = s0.p.x + (dx * k) / N,
          z = s0.p.z + (dz * k) / N,
          g = this.groundAt(x, z, -1e9);
        if (s0.p.y - g < 5) break;
        pre.unshift({ p: new Vector3(x, s0.p.y, z), a: s0.a, b: UP, hw: s0.hw, u: s0.u - 2 * k, g });
      }
      st.unshift(...pre);
      this._aqPre = pre.length;
    }
    return (this._aqSt = st);
  }
  // Before anything is planted: the ground the aqueduct will stand on is taken, so that no tree, hut or rock is put where a
  // pier or an arch is going to be. (It is built last, and the first time it was built through the trees that were there.)
  *_reserve() {
    if (spent()) yield;

    for (const q of this._aq()) {
      if (spent(SL[9])) yield;
      for (let x = -(q.hw + 18); x <= q.hw + 18; x += 9) {
        if (spent()) yield;
        const px = q.p.x + q.a.x * x,
          pz = q.p.z + q.a.z * x;
        this.occ._mark(px, pz, q.g - 2, false);
        this.occ._mark(px, pz, q.p.y + 2, false);
      }
    }
    if (spent()) yield;
    reserveVeil(this, this._veilV());
    if (spent()) yield;
    yield;
  }
  *_carry() {
    if (spent()) yield;

    const lin = (c) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255].map((v) => v ** 2.2),
      ROCK = [lin(0x93a096), lin(0x5f6e66), lin(0xaab8a6)],
      MOSS = lin(0x5c8a3a),
      STONE = [lin(0xb9b3a0), lin(0x9a9684), lin(0xc9c4b2)];
    if (spent()) yield;
    const sky = this.feature('Skyfall'),
      flume = this.feature('Log Flume'),
      leap = this.feature('The Leap'),
      gapAt = (f) => f.p.y - this.groundAt(f.p.x, f.p.z, -1e9),
      nz = (a, b) => fbm3(a, b, 3.3, 3);
    if (spent()) yield;
    const S = this;
    const facet = function* (geo) {
      const m = new Mesh(yield* nonIndexedSteps(geo), S.terrainMat);
      yield* normalsSteps(m.geometry);
      m.castShadow = true;
      m.receiveShadow = true;
      m.matrixAutoUpdate = false;
      S.group.add(m);
      return m;
    };
    if (spent()) yield;
    {
      const st = [];
      let on = false;
      for (let u = sky.u0 - 40; u < sky.u1 + 360; u += 2) {
        if (spent(SL[1])) yield;
        const f = this.frame(u);
        if (!(f.flags & FLAG.SURFACE)) continue;
        const g = gapAt(f);
        if (!on && g < 5) continue;
        if (on && g < 3 && u > sky.u1 + 40) break;
        // (RAPIDS-G8 / RAP-13: and it ends where the flume's trestles begin. It went on along the whole flume, the road being more than
        //  three metres off the ground all the way: a slab of rock up to 26 m deep under the flume, "a flat dark-grey slab like a
        //  plain road beside the halfpipe" from the drone, hanging over the gorge, with the trestles standing up through it)
        if (on && flume && u > Math.max(sky.u1 + 40, flume.u0 - 86)) break;
        on = true;
        st.push({ p: f.p.clone(), a: new Vector3(f.r.x, f.r.y, f.r.z), b: new Vector3(f.n.x, f.n.y, f.n.z), hw: f.hw, u, g });
      }
      // The cliff itself is the land (see `landLift`): it comes up to within a few metres of the road all the way. This is only
      // the rock the water is actually on, between the land and the river: as deep as the gap to the ground behind it and no
      // deeper, ragged along both edges, the colour of the cliff. It has no shape of its own to see.
      const R0 = lin(0x5f7f78);
      if (st.length > 6)
        yield* facet(
          yield* this._loftSteps(
            st,
            (i, q) => {
              const end = smoothstep(Math.min(i, st.length - 1 - i) / 4),
                W = q.hw + 11 + 7 * nz(q.u * 0.07, 1.7),
                D = Math.min(26, q.g * 0.9 + 3) * end + 1.5,
                out = [];
              // (RAP-9, the drone at s 4100: "flat olive strips either side of the vertical climb". They were this rock's top, one flat
              //  strip each side of the water from the road's edge to its own. Now it rises from under the road's edge into a broken
              //  ridge of stone a metre or two high a few metres out, and falls a little to its own edge: ledges, not a pavement)
              const rg = (k) => 0.3 + 1.9 * nz(q.u * 0.23, k) ** 1.5 * end,
                pts = [
                  [-W - 3 * nz(q.u * 0.31, 2), -1.2 + 0.6 * rg(11)],
                  [-(q.hw + 6 + 2 * nz(q.u * 0.19, 12)), -1.2 + rg(13)],
                  [-(q.hw + 2.6), -1.05],
                  [q.hw + 2.6, -1.05],
                  [q.hw + 6 + 2 * nz(q.u * 0.19, 14), -1.2 + rg(15)],
                  [W + 3 * nz(q.u * 0.31, 4), -1.2 + 0.6 * rg(16)],
                  [W + 2 + 5 * nz(q.u * 0.17, 6), -D * 0.5],
                  [W - 3 + 6 * nz(q.u * 0.12, 8), -D],
                  [-(W - 3 + 6 * nz(q.u * 0.12, 9)), -D],
                  [-(W + 2 + 5 * nz(q.u * 0.17, 7)), -D * 0.5],
                ];
              // (r13, RAPIDS-H4: still "flat featureless strips either side" from the seat up the climb: the rock is now broken into blocks
              //  six to eight metres long along the river, each standing proud of or back from its neighbours by up to 0.8 m, with a
              //  joint between, and each its own shade: jointed rock, not a smooth flank)
              const blk = Math.floor((q.u * 2 + 5 * nz(q.u * 0.05, 21)) / 7),
                hb = (v) => (Math.sin(v * 91.37 + 3.1) * 43758.5453) % 1;
              for (const k of [0, 1, 4, 5, 6]) pts[k][1] += (Math.abs(hb(blk * 3 + k)) - 0.4) * 1.4 * end;
              pts.forEach(([x, y], k) => {
                const wy = q.p.y + q.b.y * y + q.a.y * x,
                  n = nz(q.u * 0.21, k * 1.9),
                  band = 0.78 + 0.15 * Math.sin(wy * 0.22 + n * 5) + (n - 0.5) * 0.3,
                  sh = (k < 6 ? (k === 1 || k === 4 ? 0.95 : 0.72) * band : band) * (0.84 + 0.3 * Math.abs(hb(blk * 7 + (x < 0 ? 1 : 2)))); // (its face beside the water banded with the cliff's beds too: it was one flat shade, "bare flat banks"; the ridges' crests lighter)
                out.push([x, y, R0[0] * sh, R0[1] * sh, R0[2] * sh]);
              });
              return out;
            },
            { closed: true },
          ),
        );
      // and boulders and spires down both flanks of the fall, half in the rock, so that its edge is broken stone and not a line
      const rng = makeRng(311),
        sc2 = this.sc.group('skyrock');
      for (let i = 3; i < st.length - 3; i += 4) {
        if (spent(SL[10])) yield;
        for (const k of [-1, 1]) {
          if (spent()) yield;
          if (rng() < 0.35) continue;
          const q = st[i],
            sc = rng.range(1.6, 3.6),
            rad = 4.4 * sc,
            d = q.hw + 9 + rad + rng.range(0, 6); // (clear of the road and the river by its own size)
          const x = q.p.x + q.a.x * k * d - q.b.x * (3 + rng() * 5),
            y = q.p.y + q.a.y * k * d - q.b.y * (3 + rng() * 5),
            z = q.p.z + q.a.z * k * d - q.b.z * (3 + rng() * 5);
          if (this.roadNear(x, y - rad - 3, y + rad + 3, z, rad + 1)) continue;
          const gy = this.groundAt(x, z, -1e9);
          if (gy < y - 40) continue;
          sc2.add('mossrock', x, gy - 0.25 * rad, z, rng() * 6.283, sc);
        }
      } // (on the ground beside the fall, wherever that is: not at the height of the road)
      // and on the rock's own face beside the river, up the climb and over the lip (the driver's eye, s 4080-4200: "bare flat banks,
      // nothing near the road"): stones let into it, and where it lies level ferns and the odd flower, as on any bank of this river
      for (let i = 2; i < st.length - 2; i += 3) {
        if (spent(SL[10])) yield;
        const q = st[i];
        const level = q.b.y > 0.92;
        for (const k of [-1, 1]) {
          if (rng() < 0.3) continue;
          // (the rock's top here, as the loft above draws it: up from under the road's edge to the broken ridge a few metres out)
          const lat = k * (q.hw + 3 + rng() * 6),
            e2 = smoothstep(Math.min(i, st.length - 1 - i) / 4),
            rx = q.hw + 6 + 2 * nz(q.u * 0.19, k < 0 ? 12 : 14),
            ry = -1.2 + (0.3 + 1.9 * nz(q.u * 0.23, k < 0 ? 13 : 15) ** 1.5 * e2),
            tA = Math.min(1, Math.max(0, (Math.abs(lat) - q.hw - 2.6) / (rx - q.hw - 2.6))),
            hS = Math.abs(lat) < rx ? -1.05 + (ry + 1.05) * tA : ry,
            x = q.p.x + q.a.x * lat + q.b.x * hS,
            y = q.p.y + q.a.y * lat + q.b.y * hS,
            z = q.p.z + q.a.z * lat + q.b.z * hS,
            pick = rng();
          if (this.roadNear(x, y, y + 4, z, 2.5)) continue;
          // (where the rock is on end, beside the climb, only stones, let into its face by half their size: nothing grows out sideways)
          if (!level) {
            const sc = rng.range(0.7, 1.5),
              l2 = k * (q.hw + 4.6 * sc + 1.5 + rng() * 4); // (clear of the road by its own size)
            sc2.add(
              'mossrock',
              q.p.x + q.a.x * l2 - q.b.x * (1.2 + 2 * sc),
              q.p.y + q.a.y * l2 - q.b.y * (1.2 + 2 * sc),
              q.p.z + q.a.z * l2 - q.b.z * (1.2 + 2 * sc),
              rng() * 6.283,
              sc,
            );
            continue;
          }
          if (pick < 0.45) sc2.add('mossrock', x, y - 0.6, z, rng() * 6.283, rng.range(0.6, 1.4));
          else if (pick < 0.85) sc2.add('fern', x, y - 0.1, z, rng() * 6.283, rng.range(0.9, 1.8));
          else sc2.add('bloom', x, y - 0.1, z, rng() * 6.283, rng.range(0.7, 1.2), [0xff8ab8, 0xff6a5a, 0xffffff][Math.floor(rng() * 3)]);
        }
      }
      yield;
    }
    if (spent()) yield;
    {
      const st = this._aq();
      if (st.length > 5) {
        const sc = this.sc.group('aqueduct'),
          W = (q) => q.hw + 11;
        const piers = [],
          at = [];
        for (let i = 0; i < st.length; i += 12) {
          if (spent(SL[2])) yield;
          piers.push(st[i]);
          at.push(i);
        }
        if (piers[piers.length - 1] !== st[st.length - 1]) {
          piers.push(st[st.length - 1]);
          at.push(st.length - 1);
        }
        // Where the trough comes down the ramp its arches are still level, so there would be a wedge of air over each one. It is
        // masonry: the wall under the trough goes down to the top of the arch below it, whatever the slope.
        for (const q of st) {
          if (spent(SL[11])) yield;
          q.bot = -5.2;
        }
        for (let k = 0; k + 1 < at.length; k++) {
          if (spent(SL[3])) yield;
          const top = Math.min(st[at[k]].p.y, st[at[k + 1]].p.y) - 5.2;
          for (let i = at[k]; i <= at[k + 1]; i++) {
            if (spent(SL[12])) yield;
            st[i].bot = Math.min(st[i].bot, top - st[i].p.y - 0.4);
          }
        }
        yield* facet(
          yield* this._loftSteps(
            st,
            (i, q) => {
              const w = W(q),
                c = STONE[Math.floor(q.u / 6) % 3],
                d = c.map((v) => v * 0.8);
              // (r13 RAP-R3, the GPU review: "its walls ... are large smooth grey planes with almost no stone detail". The outer faces are
              //  coursed masonry now: a coping stone standing proud along the top with a drip under it, then courses a metre high, each its
              //  own shade, with a dark mortar line between, the stones darker and greener towards the foot where the damp climbs, and dark
              //  seep stains running down from the trough at places. Same count of points at every station: the courses below `bot` close
              //  up to nothing.)
              const side = (sg) => {
                const out = [],
                  X = sg * (w + 1.4),
                  hs = (a, b) => {
                    const v = Math.sin(a * 127.1 + b * 311.7 + sg * 74.7) * 43758.5453;
                    return v - Math.floor(v);
                  },
                  seep = hs(Math.floor(q.u / 5), 9) < 0.22 ? 0.72 : 1;
                // the coping: proud of the face by 0.35 m, 0.55 m deep, its underside a shadow line
                out.push([X, 0.75, ...c], [X + sg * 0.35, 0.75, ...c], [X + sg * 0.35, 0.2, ...d], [X, 0.2, ...d.map((v) => v * 0.7)]);
                for (let k = 0; k < 10; k++) {
                  const y0 = Math.max(q.bot, 0.12 - k),
                    y1 = Math.max(q.bot, 0.12 - (k + 1)),
                    damp = Math.min(1, k / 12),
                    sh = (0.74 + 0.42 * hs(k, Math.floor((q.u + k * 1.3) / 2))) * (1 - 0.18 * damp) * (k < 5 ? seep + (1 - seep) * (k / 5) : 1),
                    ck = [c[0] * sh * (1 - 0.15 * damp), c[1] * sh, c[2] * sh * (1 - 0.25 * damp)],
                    mortar = c.map((v) => v * 0.38);
                  out.push([X, y0, ...mortar], [X, Math.max(q.bot, y0 - 0.1), ...ck], [X, Math.max(q.bot, y1 + 0.01), ...ck]);
                }
                const low = c.map((v) => v * 0.62);
                out.push([X, q.bot, low[0] * 0.9, low[1], low[2] * 0.85]);
                return sg > 0 ? out : out.reverse();
              };
              return [[-w, 0.75, ...c], [-w, -1.0, ...d], [w, -1.0, ...d], [w, 0.75, ...c], ...side(1), ...side(-1)];
            },
            { closed: true },
          ),
        ); // (round the same way as every other loft here: the other way it is inside out, and was: nothing of it showed)
        // (RAP-6: where the trough runs on under the flight, out of the ridge, before the road comes down onto it, there is no road in
        //  it and it was a dry grey floor seen from the air, "a plain grey slab": the river runs in it, level with the road's water)
        const nPre = this._aqPre || 0;
        // (r13 RAP-R6: "the trough's water doesn't quite match the road's water where they meet". It was its own strip, its own
        //  colours, its own pattern three times the road's, its own speed: a seam across the trough at s 6640. Now it is the road's
        //  own water (the same material, in metres, `_flowMat` with `_metres`), laid in the river's own coordinates carried on back
        //  from where the road comes down onto it, so the pattern runs on across the join without a line.)
        if (nPre > 1) {
          const path = st.slice(0, nPre + 1).map((q) => ({ p: new Vector3(q.p.x, q.p.y - 0.04, q.p.z), r: q.a })),
            half = W(st[0]) - 0.1,
            L = this._look();
          this._metres = true;
          const m = super._ribbon(path, { half, a: L.a, b: L.b, foam: L.foam, speed: L.speed, streaks: L.streaks });
          this._metres = false;
          if (m && this._rc) {
            const n = path.length,
              wp = new Float32Array(n * 6),
              c1 = this._rc(st[nPre].u),
              dir = Math.sign(this._rc(st[nPre].u + 4) - c1) || 1;
            let c = c1;
            for (let i = n - 1; i >= 0; i--) {
              if (i < n - 1) c -= dir * path[i].p.distanceTo(path[i + 1].p);
              for (let k = 0; k < 2; k++) {
                const j = (i * 2 + k) * 3;
                wp[j] = (k ? 1 : -1) * half;
                wp[j + 1] = c;
                wp[j + 2] = k ? 1 : -1;
              }
            }
            m.geometry.setAttribute('wp', new BufferAttribute(wp, 3));
          }
        }
        piers.forEach((q, i) => {
          const Z = new Vector3().crossVectors(q.a, UP),
            wide = 2 * (W(q) + 1.4),
            h = q.p.y - 5.2 - q.g;
          sc.addBasis('aqpier', q.p.x, q.g - 3, q.p.z, q.a, UP, Z, wide, h + 3, 1);
          sc.addBasis('aqfoot', q.p.x, q.g, q.p.z, q.a, UP, Z, wide, 1, 1); // (its footing, its true height)
          const n = piers[i + 1];
          if (!n) return;
          const span = Math.hypot(n.p.x - q.p.x, n.p.z - q.p.z),
            mx = (q.p.x + n.p.x) / 2,
            mz = (q.p.z + n.p.z) / 2,
            top = Math.min(q.p.y, n.p.y) - 5.2,
            low = Math.max(q.g, n.g);
          if (span < 8) return;
          if (top - 12 > low) sc.addBasis('aqarch', mx, top + 0.2, mz, q.a, UP, Z, wide, 1, span / 24);
          if (top - low > 52) sc.addBasis('aqarch', mx, low + (top - low) * 0.5, mz, q.a, UP, Z, wide * 0.96, 1, span / 24);
        });
      }
      yield;
    }
  }
  // Where the road is the river its edge is a wall you cannot see: the water simply goes on to the bank. So the edge is
  // built: a fish weir of river stones, a metre high, mossed, along both kerbs wherever the road is water, with a bamboo
  // stake and a float lantern every thirty metres. You can see what you are going to hit. (Not where a side road leaves or
  // joins, not in the pipe, not on the loop or the falls.)
  *_weir() {
    if (spent()) yield;

    // (it lets the frame go every few milliseconds inside its loops: see tools/auto-yield.mjs, which put the checks in, and core/Slice.js)
    if (spent()) yield;
    const S = this;
    const t = this.track,
      lin = (c) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255].map((v) => v ** 2.2),
      ST = [lin(0x93a096), lin(0x5f6e66), lin(0x7d8a78)],
      MO = lin(0x5c8a3a);
    if (spent()) yield;
    const hs = (i, k) => {
      const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
    if (spent()) yield;
    const ok = (u, side) => {
      const f = this.frame(u);
      return (
        f.flags & FLAG.RIVER &&
        f.flags & FLAG.SURFACE &&
        f.n.y > 0.93 &&
        Math.abs(f.t.y) < 0.12 &&
        !(f.kc > 1e-4) &&
        !(f.flags & (side > 0 ? FLAG.OPEN_R : FLAG.OPEN_L)) &&
        !(f.flags & FLAG.LAUNCH)
      );
    };
    if (spent()) yield;
    for (const side of [1, -1]) {
      if (spent(SL[4])) yield;
      let run = [];
      const flush = function* () {
        if (run.length > 5) {
          const geo = yield* S._loftSteps(run, (i, q) => {
            const j = hs(Math.floor(q.u / 3), side),
              h = 0.75 + 0.55 * j,
              c = ST[Math.floor(hs(Math.floor(q.u / 3), 7) * 3)],
              end = Math.min(1, Math.min(i, run.length - 1 - i) / 2),
              k = (0.85 + 0.3 * hs(q.u, 3)) * end;
            const pts = [
              [q.hw + 0.12, -0.5, ...c.map((v) => v * 0.8)],
              [q.hw + 0.3 + 0.15 * j, h * 0.62 * k, ...c],
              [q.hw + 0.95, h * k, ...(j > 0.55 ? MO : c)],
              [q.hw + 1.6 - 0.15 * j, h * 0.55 * k, ...c.map((v) => v * 0.85)],
              [q.hw + 2.0, -0.8, ...c.map((v) => v * 0.7)],
            ];
            return side > 0 ? pts : pts.reverse();
          }); // (the left kerb's is the right kerb's mirrored, and a mirrored loft is inside out unless it is gone round the other way: it was, and you saw through it)
          const m = new Mesh(yield* nonIndexedSteps(geo), S.terrainMat);
          yield* normalsSteps(m.geometry);
          m.castShadow = false;
          m.receiveShadow = true;
          m.matrixAutoUpdate = false;
          S.group.add(m);
        }
        run = [];
      };
      for (let u = 0; u < t.count; u += 2) {
        if (spent(SL[5])) yield;
        if (ok(u, side)) {
          const f = this.frame(u);
          run.push({ p: f.p.clone(), a: new Vector3(f.r.x * side, f.r.y * side, f.r.z * side), b: UP, hw: f.hw, u });
          if (u % 30 === 0) this.sc.add('weirstake', f.p.x + f.r.x * side * (f.hw + 1), f.p.y, f.p.z + f.r.z * side * (f.hw + 1), u * 0.7, 1);
        } else yield* flush();
      }
      yield* flush();
      yield;
    }
  }

  // (Every strip of water in this world is the moving water of render/Water.js.)
  /**
   * Where the river lies, for the parent's terrain and for the water. Where the road is in the river it is the road's own
   * surface (level water, and on a slope or up a fall the water follows it). Where the road has left the water (rolled on to
   * a wall, a twist, anything `dry`) the river runs on underneath at the level it had, and lower if any part of the road
   * above comes down to it. Under a loop it goes straight from the way in to the way out. In a pipe or in the air there is none.
   */
  riverPath(u0, u1) {
    const t = this.track,
      N = t.count,
      out = [];
    let level = null;
    // (a stretch that starts just after a jump starts under it instead: the river is there under the flight, from the foot of
    // the fall to where the cars come down, at the level of the lower end)
    {
      const j = t.features.find((f) => f.type === 'jump' && u0 > f.u1 && u0 < f.u1 + 60);
      if (j) u0 = Math.ceil(j.u0 + 8);
    }
    for (let u = u0; u <= u1; u += 5) {
      const f = this.frame(((u % N) + N) % N),
        ft = t.featureAt(f.u);
      if (!(f.flags & 1) && ft && ft.type === 'jump') {
        const lv = Math.min(this.frame(ft.u0 - 3).p.y, this.frame(ft.u1 + 3).p.y) - this.riverDrop,
          l = Math.hypot(f.r.x, f.r.z);
        if (l < 0.5) continue;
        out.push({ p: new Vector3(f.p.x, lv, f.p.z), r: new Vector3(f.r.x / l, 0, f.r.z / l), fall: 0, u: f.u, climb: false });
        level = lv;
        continue;
      }
      if (!(f.flags & 1) || f.kc > 1e-3) continue;
      if (ft && ft.type === 'loop') continue;
      const l = Math.hypot(f.r.x, f.r.z),
        wet = f.flags & FLAG.RIVER && Math.abs(f.r.y) < 0.08;
      if (wet) {
        const r = new Vector3(f.r.x / l, 0, f.r.z / l),
          up = f.n.clone().addScaledVector(r, -f.n.dot(r));
        if (up.lengthSq() < 0.04) continue;
        up.normalize();
        out.push({ p: f.p.clone().addScaledVector(up, -this.riverDrop), r, fall: Math.min(1, Math.abs(f.t.y) * 1.2), u: f.u, climb: Math.abs(f.t.y) > 0.5 });
        if (Math.abs(f.t.y) < 0.12) level = f.p.y - this.riverDrop;
        continue;
      }
      if (level === null) continue;
      // dry: the lowest the road above gets is its low kerb and the 1.6 m of structure under it
      const low = f.p.y - Math.abs(f.r.y) * f.hw - Math.abs(f.n.y) * 1.6 - 1.0;
      level = Math.min(level, low);
      const fx = Math.hypot(f.t.x, f.t.z);
      if (fx < 0.3) continue;
      // (which way is "across" must not change from one point to the next: where the road above rolls on to a wall its own right
      // swings through the vertical, the old rule changed sign there, and the strip of water between those two points was a bow tie:
      // two triangles crossed over. Under a road twenty metres wide nobody saw it. Across a lake they did.)
      const rr = new Vector3(f.t.z / fx, 0, -f.t.x / fx).multiplyScalar(f.r.x * f.t.z - f.r.z * f.t.x >= 0 || l < 0.3 ? 1 : -1),
        was = out[out.length - 1];
      if (was && was.r.dot(rr) < 0) rr.negate();
      out.push({ p: new Vector3(f.p.x, level, f.p.z), r: rr, fall: 0, u: f.u, climb: false, dry: true });
    }
    // Under the Veil the river opens out into a lake (VeilMountain.js): it is this same strip of water, its far bank moved out.
    // (`wide`: that much more on each side of a centre line moved over by as much, so the near bank stays where it was)
    // (And it is level with the river at both ends of it. The rule above lets the water down under a road that has left it, to clear
    // the road's underside, and here that made a lake two metres below the river it runs out into, with a fold in the water at each
    // end. Nothing of this road comes down to the water but the two ramps, and a ramp may stand in it: it comes up out of the river.)
    {
      const V = this._veilV(),
        f = V.f;
      let a = -1,
        b = -1;
      out.forEach((q, i) => {
        if (q.dry && q.u > f.u0 - 80 && q.u < f.u1 + 80) {
          if (a < 0) a = i;
          b = i;
        }
      });
      if (a > 0 && b < out.length - 1) {
        const yA = out[a - 1].p.y,
          yB = out[b + 1].p.y;
        for (let i = a; i <= b; i++) {
          const q = out[i];
          q.p.y = lerp(yA, yB, (i - a + 1) / (b - a + 2));
          const E = V.lakeE(V.sd(q.p.x, q.p.z)[0]);
          if (E > 0) {
            q.p.x += (V.N.x * E) / 2;
            q.p.z += (V.N.z * E) / 2;
            q.wide = E / 2;
            q.far = q.r.x * V.N.x + q.r.z * V.N.z < 0 ? -1 : 1;
          }
        }
      }
    } // (`far`: which way along `r` the far bank is; the near one is a cliff with a road on it, and nothing is to be put there)
    return out;
  }
  _ribbon(path, o = {}) {
    // The river itself (a path that follows the lap, level, opaque) is laid in the river's own coordinates and with the road's
    // own water: it is as wide as the road and 10 m more each side (the banks come down into it), and where the road is, the
    // two show the same water running the same way. Anything else (a fall, a foot of foam) is its own strip.
    const river = path[0].u !== undefined && !o.across && (o.alpha === undefined || o.alpha >= 1);
    if (!river) {
      this._half = typeof o.half === 'number' ? o.half : 36;
      this._metres = false;
      return super._ribbon(path, o);
    }
    const t = this.track,
      N = t.count,
      L = this._look(),
      beside = (u) => (t.routes || []).some((r) => !r.offset && u > r.uA - 12 && u < r.uB + 12);
    // (ten metres wider than the road each side, where the banks come down into it; but not where another channel runs alongside)
    let lastHalf = 23;
    const hwAt = (q) =>
      (q.u === undefined ? lastHalf : (lastHalf = t.halfWidth[Math.min(N - 1, Math.max(0, Math.round(q.u)))] + (beside(q.u) ? 1.5 : 10))) +
      (q.fall || 0) * 5 +
      (q.wide || 0);
    this._metres = true;
    const m = super._ribbon(path, { ...o, a: L.a, b: L.b, foam: L.foam, speed: L.speed, streaks: L.streaks, half: hwAt });
    this._metres = false;
    if (!m) return m;
    const n = path.length,
      wp = new Float32Array(n * 6);
    let c = 0;
    for (let i = 0; i < n; i++) {
      const q = path[i],
        h = hwAt(q);
      q._h = h;
      this._hStamp = (this._hStamp || 0) + 1; // (the river is wider or narrower here than it was: _waterSeek's squares are made again)
      if (q.u !== undefined) c = this._rc(q.u);
      else c -= path[i].p.distanceTo(path[i - 1].p); // (where the strip has been widened to one side, across is still measured from the river's own middle, not the strip's: measured
      // from a middle that moves, the water's coordinates bend, and every diagonal of the strip is a crease. And a widened strip has no
      // banks at its edges, which are under the land: its shores are drawn where they are, VeilMountain.js.)
      for (let k = 0; k < 2; k++) {
        const j = (i * 2 + k) * 3,
          sg = k ? 1 : -1;
        wp[j] = sg * h + (q.far || 0) * (q.wide || 0);
        wp[j + 1] = c;
        wp[j + 2] = sg * (1 - smoothstep((q.wide || 0) / 2));
      }
    }
    m.geometry.setAttribute('wp', new BufferAttribute(wp, 3));
    return m;
  }
  // (`lake`: a still sheet whose uv is (0…1 across its width, metres along) and `scale` its width and 1: the water is laid in true
  //  metres, with no bank of foam at its two sides, which are not banks. Cloud Tarn: it was given this strip's own scale, the
  //  last strip's half width, and its pattern came out squeezed fifty times across into white streaks over the whole lake.)
  _flowMat({ a, b, foam = [1, 1, 1], speed = 9, streaks = 0.3, alpha = 1, across = false, edge = 0.06, lake = null }) {
    const uTime = this._flowTime || (this._flowTime = { value: 0 });
    if (!this.timeUniforms.includes(uTime)) this.timeUniforms.push(uTime);
    const p = this.ctx.preset || {},
      L = p.light || [1, 1, 1],
      k = Math.max(0.12, (p.intensity === undefined ? 3.4 : p.intensity) / 3.4) * (p.night ? 0.6 : 1);
    const mat = lake
      ? waterMaterial({ a, b, foam, speed, streaks, scale: [lake, 1], offset: 0.5, bank: 0, shore: false, tint: [L[0] * k, L[1] * k, L[2] * k] }, uTime)
      : this._metres
        ? waterMaterial({ a, b, foam, speed, streaks, metres: true, bank: 0.16, fallAttr: true, tint: [L[0] * k, L[1] * k, L[2] * k] }, uTime)
        : waterMaterial(
            {
              a,
              b,
              foam,
              speed,
              streaks: Math.min(1, streaks * 1.9),
              alpha,
              scale: across ? [1, this._half] : [this._half, 1],
              across,
              fade: alpha < 1 ? Math.max(0.1, edge) : 0,
              bank: alpha < 1 ? 0 : 0.1,
              fallAttr: true,
              tint: [L[0] * k, L[1] * k, L[2] * k],
            },
            uTime,
          );
    (this._waters || (this._waters = [])).push(mat);
    if (this._metres) (this._rivers || (this._rivers = [])).push(mat);
    waterEnv(mat, this._skyTex(), this.sunDir);
    return mat;
  }

  /**
   * The Veil. The road runs sideways along a cliff and the river comes over the top of that cliff in front of it: you drive
   * behind a waterfall. It leaves a lip of rock sixty metres up, falls clear of the road and lands in the river below, where
   * it boils.
   */
  *_veil() {
    if (spent()) yield;

    // (it lets the frame go every few milliseconds inside its loops: see tools/auto-yield.mjs, which put the checks in, and core/Slice.js)
    if (spent()) yield;
    const sc = this.sc.group('veil'),
      f = this.feature('Veil Wall'),
      rng = makeRng(131),
      t = this.track,
      foot = [],
      st = [];
    if (spent()) yield;
    const riverY = (u) => {
      const q = this.river[this._ri(u)];
      return q ? q.p.y : this.frame(u).p.y - 40;
    };
    // The river above comes to the edge of the cliff the road is bolted to and goes over it: off a lip thirty metres above the
    // road, out over the top of it in an arc, and down past the far side of it into the river below. From the road it is a vault
    // of falling water with the cliff for one wall. It runs the length of the wall ride and thins to nothing at each end.
    // (It is the pool on the mountain's shelf going over its rim: VeilMountain.js. It goes over for the length of the wall ride and
    // four metres more each end, where the rim comes up out of the water and it thins to nothing.)
    if (spent()) yield;
    const V = this._veilV();
    if (spent()) yield;
    for (let u = f.u0 - 4; u <= f.u1 + 4; u += 1) {
      if (spent(SL[6])) yield;
      const uc = Math.min(Math.max(u, f.u0), f.u1),
        fr = this.frame(uc),
        N = new Vector3(fr.n.x, 0, fr.n.z).normalize(),
        T = new Vector3(fr.t.x, 0, fr.t.z).normalize();
      // (It is not one curtain. Rock stands up out of the rim in four places and the water goes round it: five falls, no two the same
      // width, with daylight between them. And each thins raggedly at its edges: a curtain with a straight edge is a sheet of plastic.)
      const c = fr.p.clone().addScaledVector(T, (u - uc) * t.ds),
        sv = V.sd(c.x, c.z)[0],
        kv = V.veilK(sv),
        k = kv * lerp(0.3 + 0.7 * fbm3(u * 0.43, 2.2, 0.7, 2), 1, kv * kv);

      st.push({ c, N, T, k, top: V.TOP, lip: -(V.df(sv) - 0.4), bot: Math.min(riverY(uc), fr.p.y - 13) - 0.8, s: u * t.ds });
    }
    if (spent()) yield;
    yield;
    // (r13 RAPIDS-H2, the GPU review from the seat: "a flat white smeared wash with no structure ... it ends in a hard straight
    // vertical edge, with a rectangle of blue sky showing past it". The sheet was one even curtain with every fall's edge on one
    // station line, and the second layer's own pattern was lost (its index was written inside a comment, so both layers drew the
    // same strands). Now: each fall's edges are torn, the tear wandering in and out by height and widening as the water falls,
    // thinning to nothing over several metres (the alpha ramp is in `fq.x`); inside each fall the water runs in long ropes, thick
    // and thin, that open into see-through gaps lower down; the curtain bellies in and out; the two layers draw their own strands.)
    const M = 30,
      ROW = M + 3,
      SH = 2,
      n = st.length,
      pos = new Float32Array(n * ROW * SH * 3),
      uv = new Float32Array(n * ROW * SH * 2),
      fq = new Float32Array(n * ROW * SH * 2),
      idx = [],
      edge = new Float32Array(n);
    // how far each station is (in metres) from the nearest place where no water goes over: a gap between falls, or an end
    {
      let last = -1e9;
      for (let i = 0; i < n; i++) {
        if (st[i].k < 0.3) last = i;
        edge[i] = (i - last) * t.ds;
      }
      last = 1e9;
      for (let i = n - 1; i >= 0; i--) {
        if (st[i].k < 0.3) last = i;
        edge[i] = Math.min(edge[i], (last - i) * t.ds, 40);
      }
    }
    if (spent()) yield;
    for (let sh = 0; sh < SH; sh++) {
      if (spent(SL[13])) yield;
      for (let i = 0; i < n; i++) {
        if (spent()) yield;
        const q = st[i];
        let d = 0,
          px = 0,
          py = 0;
        for (let j = 0; j < ROW; j++) {
          // two points of the stream on top of the cliff, running to the lip; then the arc of the fall
          const s = Math.max(0, (j - 2) / M),
            belly = j < 2 ? 0 : (fbm3(i * 0.06 + sh * 3.1, s * 1.7, 4.4, 2) - 0.5) * 5 * s,
            out = j < 2 ? q.lip - 7 + j * 4.5 : q.lip + (17 + sh * 1.6) * Math.pow(s, 0.92) + sh * 0.5 + belly,
            y = j < 2 ? q.top + 0.5 - j * 0.15 : q.top + 0.2 - (q.top + 0.2 - q.bot) * s * s; // (it leaves the pool at the pool's own level: a step down to the rock there showed the rim as a pale line along the top of every fall)
          if (j > 2) d += Math.hypot(out - px, y - py);
          px = out;
          py = y;
          const o = (sh * n + i) * ROW + j;
          pos[o * 3] = q.c.x + q.N.x * out;
          pos[o * 3 + 1] = y;
          pos[o * 3 + 2] = q.c.z + q.N.z * out;
          uv[o * 2] = q.s;
          uv[o * 2 + 1] = d;
          // the torn edge: where it is (wandering by height, more so lower down) and how wide its fade to nothing is
          const jit = (fbm3(i * 0.31 + sh * 11.3, j * 0.42, 1.7, 3) - 0.5) * (3 + 22 * s),
            wide = 2 + 14 * s,
            ke = Math.min(1, Math.max(0, (edge[i] + jit - 1) / wide)),
            // the ropes inside a fall: long down, narrow across; they open as the water falls
            rope = fbm3(i * 0.23 + sh * 5.7, j * 0.04, 7.3, 2),
            rk = 0.03 + 0.97 * smoothstep((rope - 0.42) / 0.14) ** 2, // (only below a quarter does it show through: `fallMaterial` takes its alpha from fq.x through smoothstep(0, 0.25))
            ri = lerp(1, rk, smoothstep((s - 0.08) / 0.47)),
            kk = q.k >= 0.3 ? Math.max(q.k, 0.6) * ke * ri : q.k * ke;
          fq[o * 2] = j === 0 ? 0 : j === 1 ? kk * 0.17 : kk; // (it comes in over seven metres of the pool, out of nothing: it used to start at a line)
          fq[o * 2 + 1] = sh;
          if (i && j) {
            const A = o - ROW - 1,
              B = o - ROW,
              C = o - 1;
            idx.push(A, B, C, B, o, C);
          }
        }
        if (!sh) foot.push({ p: new Vector3(q.c.x + q.N.x * 15.4, q.bot + 1.1, q.c.z + q.N.z * 15.4), r: q.N, fall: 0.5, k: q.k });
      }
    }
    if (spent()) yield;
    const g = new BufferGeometry();
    if (spent()) yield;
    g.setAttribute('position', new BufferAttribute(pos, 3));
    if (spent()) yield;
    g.setAttribute('uv', new BufferAttribute(uv, 2));
    if (spent()) yield;
    g.setAttribute('fq', new BufferAttribute(fq, 2));
    if (spent()) yield;
    g.setIndex(idx);
    if (spent()) yield;
    yield* normalsSteps(g);
    if (spent()) yield;
    g.computeBoundingSphere();
    if (spent()) yield;
    g.computeBoundingBox();
    if (spent()) yield;
    const uTime = this._flowTime || (this._flowTime = { value: 0 });
    if (spent()) yield;
    if (!this.timeUniforms.includes(uTime)) this.timeUniforms.push(uTime);
    if (spent()) yield;
    const L = this._look(),
      mat = fallMaterial({ a: L.a, b: [0.22, 0.74, 0.68], foam: [0.94, 1.0, 0.98], tear: 22, wobble: 0.45, tint: this._tint(), lip: 8 }, uTime);
    if (spent()) yield;
    (this._waters || (this._waters = [])).push(mat);
    if (spent()) yield;
    waterEnv(mat, this._skyTex(), this.sunDir);
    if (spent()) yield;
    const m = new Mesh(g, mat);
    if (spent()) yield;
    m.matrixAutoUpdate = false;
    m.renderOrder = 5;
    this.group.add(m);
    // where it lands: the foam, the mist, the spray and the rainbow (VeilMountain.js `buildPlunge`)
    if (spent()) yield;
    this._plunge = buildPlunge(this, V, st);
    if (spent()) yield;
    if (this._plunge) this._plunge.light(this._tint(), this.sunDir);
    if (spent()) yield;
    this.veilLip = st.filter((q, i) => i % 14 === 0 && q.k > 0.5).map((q) => new Vector3(q.c.x - q.N.x * 2, q.top, q.c.z - q.N.z * 2));
    if (spent()) yield;
    yield;
    // the cliff it comes off, the pool behind the lip, the cascades that fill it, and the mountain they come down
    yield* buildVeilMountain(this, V);
    if (spent()) yield;
    this._hover(f.u0 - 90, -1, 30, 8);
    if (spent()) yield;
    this._hover(f.u1 + 90, -1, 30, 8); // (on the far bank: the near one is a mountain now)
    if (spent()) yield;
    yield;
  }

  /**
   * Where the road is open river there is no kerb and no rail to see: what marks the edge of the fast water (and what a
   * car is turned back by) is the bank. Reeds and mossed stones along both sides, never evenly.
   */
  *_banks() {
    if (spent()) yield;

    // (it lets the frame go every few milliseconds inside its loops: see tools/auto-yield.mjs, which put the checks in, and core/Slice.js)
    if (spent()) yield;
    const sc = this.sc.group('banks'),
      rng = makeRng(207),
      t = this.track;
    if (spent()) yield;
    for (let u = 6; u < t.count - 6; u += 5) {
      if (spent(SL[7])) yield;
      if (!(t.flags[u] & FLAG.RIVER) || Math.abs(t.rgt[u * 3 + 1]) > 0.06 || Math.abs(t.tan[u * 3 + 1]) > 0.2 || t.kc[u] > 1e-4) continue;
      const f = this.frame(u);
      if (f.hw > 30 && rng() < 0.5) continue;
      for (const side of [1, -1]) {
        if (spent(SL[8])) yield;
        if (f.flags & (side > 0 ? FLAG.OPEN_R : FLAG.OPEN_L)) continue;
        const k = rng();
        if (k < 0.3) continue;
        // (each stands clear of the water by its own size: reeds are a clump 2.3 m across at scale 1, a rock 4.2)
        const reed = k < 0.72,
          scl = reed ? rng.range(0.7, 1.5) : rng.range(0.5, 1.0),
          rad = (reed ? 2.3 : 4.2) * scl + 0.4,
          d = f.hw + rad + rng.range(0.2, 1.6),
          x = f.p.x + f.r.x * side * d,
          z = f.p.z + f.r.z * side * d;
        if (this.roadNear(x, f.p.y - 3, f.p.y + 6, z, rad)) continue;
        if (this.groundAt(x, z, -1e9) < f.p.y - 3.5) continue; // (a bank is ground: where the river is carried high over the country there is none, and nothing grows in the air beside it)
        if (reed) sc.add('reeds', x, f.p.y - 0.2, z, rng() * 6.283, scl);
        else sc.add('mossrock', x, f.p.y - rng.range(1.4, 2.4), z, rng() * 6.283, scl);
      }
      if (u % 50 === 0) yield;
    }
    if (spent()) yield;
    yield;
  }

  /** Where the Veil lands it churns the river white, for as long as anyone is near enough to see. */
  // Where the river meets what holds it in (the weir along each kerb) it breaks: spray thrown up along both edges, wherever you
  // are looking, and a patch of white water under each burst. Only near the camera: it is a few hundred points, not a river of them.
  _breakers(dt, camera, focus) {
    const t = this.track,
      n = t.count,
      c = focus || camera.position;
    if (!this.spray) {
      this.spray = new Sparks(700);
      this.group.add(this.spray.points);
      this._bu = -1;
      this._bAcc = 0;
    }
    // the sample of road nearest whoever is watching: found once, then followed
    {
      let best = 1e18,
        bi = this._bu;
      const scan = (i0, i1, st) => {
        for (let i = i0; i <= i1; i += st) {
          const k = ((i % n) + n) % n,
            dx = t.pos[k * 3] - c.x,
            dy = t.pos[k * 3 + 1] - c.y,
            dz = t.pos[k * 3 + 2] - c.z,
            d = dx * dx + dy * dy * 4 + dz * dz;
          if (d < best) {
            best = d;
            bi = k;
          }
        }
      };
      if (this._bu < 0) scan(0, n - 1, 4);
      else scan(this._bu - 40, this._bu + 40, 1);
      if (best > 400 * 400) scan(0, n - 1, 4);
      this._bu = bi;
    }
    this._bAcc += dt * 230;
    const st = this.waterStamps || (this.waterStamps = []);
    while (this._bAcc >= 1) {
      this._bAcc -= 1;
      const k = (((this._bu + Math.round((Math.random() * 2 - 0.6) * 46)) % n) + n) % n,
        f = t.flags[k];
      if (!(f & FLAG.RIVER) || !(f & FLAG.SURFACE) || t.kc[k] > 1e-4 || Math.abs(t.tan[k * 3 + 1]) > 0.12 || Math.abs(t.rgt[k * 3 + 1]) > 0.08) continue;
      const sd = Math.random() < 0.5 ? -1 : 1;
      if (f & (sd > 0 ? FLAG.OPEN_R : FLAG.OPEN_L)) continue;
      const a = sd * (t.halfWidth[k] - 0.2 - Math.random() * 0.7),
        x = t.pos[k * 3] + t.rgt[k * 3] * a,
        y = t.pos[k * 3 + 1] + 0.15,
        z = t.pos[k * 3 + 2] + t.rgt[k * 3 + 2] * a,
        big = Math.random() < 0.18;
      // thrown up and back off the stone, in towards the river
      this.spray.burst(
        big ? 9 : 4,
        x,
        y,
        z,
        -t.rgt[k * 3] * sd * (1 + Math.random() * 1.6),
        big ? 5.5 : 3.2,
        -t.rgt[k * 3 + 2] * sd * (1 + Math.random() * 1.6),
        big ? 3.6 : 2.2,
        1.1,
        1.3,
        1.3,
        big ? 0.9 : 0.6,
        big ? 0.13 : 0.09,
        15,
        1.1,
      );
      if (big) st.push(x, z, 1.5, 0.5);
    }
    this.spray.update(dt);
  }
  update(dt, time, camera, focus) {
    this._breakers(dt, camera, focus);
    if (this._plunge) this._plunge.tick(dt, focus || camera.position);
    const n = (this._rivers || []).length;
    if (n && this._clockedN !== n && this._oneClock()) this._clockedN = n;
    if (this._fish && focus) this._fishFoam(time, focus);
    if (this.veilFoot && focus) {
      const st = this.waterStamps || (this.waterStamps = []);
      for (const p of this.veilFoot) if ((p.x - focus.x) ** 2 + (p.z - focus.z) ** 2 < 6400) st.push(p.x, p.z, 7, 0.9);
    }
    return SceneryUpdate.call(this, dt, time, camera, focus);
  }
  *skyLife() {
    yield* super.skyLife();
    // THE HOOPS OVER THE GAPS stand clear of the ground. (The motion audit of 12 December: the bamboo hoop over the first
    // gap is a whole ring round the line of flight, centred on the road, and it turns; the road there is thirteen metres over
    // the bank, the ring is twenty-two across the middle, and a third of it was in the ground, grinding round through the
    // earth.) Each is lifted, with its middle, until the lowest it comes as it turns (and swells when it is gone through) is
    // half a metre over the ground under it, and no further than leaves the road inside it with room either side.
    if (spent()) yield;
    for (const H of this._hoops || []) {
      const reach = H.R * 1.16; // (the ring, swollen by the flash, and the thickness of the cane)
      let lift = 0;
      for (let a = 0; a < 6.2832; a += 0.1) {
        const c = Math.cos(a) * reach,
          x = H.p.x + H.X.x * c,
          z = H.p.z + H.X.z * c;
        lift = Math.max(lift, this._hAt(x, z) + 0.5 - (H.p.y + Math.sin(a) * reach));
      }
      let wide = 0;
      for (let i = 0; i < this.track.count; i += 4) {
        const dx = this.track.pos[i * 3] - H.p.x,
          dz = this.track.pos[i * 3 + 2] - H.p.z;
        if (dx * dx + dz * dz < 900) wide = Math.max(wide, this.track.halfWidth[i]);
      }
      lift = Math.min(lift, Math.sqrt(Math.max(0, H.R * H.R - (wide + 2) ** 2)));
      if (lift <= 0) continue;
      for (const m of this.movers)
        if (m.grp.children[0] && /^x_hoop/.test(m.grp.children[0].name) && m.grp.position.distanceToSquared(H.p) < 0.01) m.grp.position.y += lift;
      H.p.y += lift;
    }
    // the Veil: mist standing where it lands, and spray coming off the lip
    if (spent()) yield;
    if (this.veilFoot && this.veilFoot.length)
      this._smoke(this.veilFoot, {
        per: 7,
        color: [1.5, 1.7, 1.7],
        rise: 13,
        spread: 6,
        size: 8,
        life: 3.4,
        wind: [1.5, 0.6],
        alpha: 0.34,
        grow: 2.2,
        range: 1100,
        seed: 21,
      });
    if (spent()) yield;
    if (this.veilFeet && this.veilFeet.length)
      this._smoke(this.veilFeet, {
        per: 6,
        color: [1.5, 1.7, 1.7],
        rise: 10,
        spread: 5,
        size: 9,
        life: 3.6,
        wind: [1.5, 0.6],
        alpha: 0.3,
        grow: 2.2,
        range: 1500,
        seed: 27,
      });
    if (spent()) yield;
    if (this.veilLip && this.veilLip.length)
      this._smoke(this.veilLip, {
        per: 3,
        color: [1.6, 1.8, 1.8],
        rise: 3,
        spread: 3,
        size: 3,
        life: 1.6,
        wind: [1, 0.4],
        alpha: 0.3,
        grow: 1.6,
        range: 700,
        seed: 22,
      });
  }
}

/** This world, as the game knows it: what it starts from, and what it changes. (A file in this folder that exports WORLD is a world.) */
export const WORLD = {
  ...MONSOON,
  Scenery: RapidsScenery,
  look: {
    ...MONSOON.look,
    river: { a: [0.03, 0.35, 0.37], b: [0.09, 0.62, 0.55], foam: [0.84, 0.97, 0.94], speed: 13, streaks: 0.2, flip: ['Log Flume', -150] },
  },
};
