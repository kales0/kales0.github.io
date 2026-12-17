// OBSIDIAN DEEPS — the Frontier Cup's Kessra. A town in a slot canyon on a planet of fire: people are down here because it is
// the only shade there is. The canyon is the circuit: it bends the whole way, blind side canyons open off it, it braids into
// three and runs together again at a lake of fire, and where it is widest the market fills it wall to wall. The fire is
// coming through the walls: it falls from tubes high in the rock, it stands in the bottom of the slot, and it spits.
// (The props and the wall-finding come from the Narrows, the world this one grew out of; everything that is placed is placed here.)
import { registerPalette, surface, surfOf } from '../Surface.js';
import { spent, slots } from '../../core/Slice.js';
import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  CatmullRomCurve3,
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  DataUtils,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Float16BufferAttribute,
  IcosahedronGeometry,
  LatheGeometry,
  Matrix3,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  Vector4,
} from 'three';
import { heatGlow, LAVA, LAVA_PLATES, lavaFallMaterial, lavaFlowMaterial, mistMaterial } from '../../render/Lava.js';
import { lavaCascade, joinRuns } from '../LavaRun.js';
import { makeRng, fbm3, ridged3, smoothstep, lerp } from '../../core/math.js';
import { TrackFrame } from '../../track/Track.js';
import { START_U } from '../../game/Race.js';
import { NarrowsScenery, NARROWS, deepsSurf, farFrom, keepShape, AWNING_BAYS, AWNING_SWEEP } from './Narrows.js';
import { sled } from '../props/sled.js';
import { rugAtlas, rugMaterial, RUG_DYES } from '../props/rugs.js';
import {
  MAINS,
  wallpipe,
  pipeclamp,
  pipearm,
  pipecorbel,
  pipevalve,
  pipeloop,
  pipeend,
  pipestart,
  pipehouse,
  pipeone,
  branchtee,
  cablestation,
  gondola,
  cablelamp,
} from '../props/wallworks.js';
import { propKit } from '../SceneryBase.js';
import { landColour } from '../Terrain.js';
import { applySurface, surfaceKey } from '../../render/SurfaceTex.js';
import { Geo, rgb, hipGeo } from '../Geo.js';
import { BAZAAR } from '../../track/layouts/deeps.js';
import { ribpair } from '../props/ribpair.js';
import { hoodoo } from '../props/hoodoo.js';
import { sweep } from '../props/sweep.js';
import { rockarch } from '../props/rockarch.js';
import { monoSeam } from '../props/monoseam.js';
import {
  frontArch as frontArch0,
  frontShutter,
  frontRound as frontRound0,
  upwin as upwin0,
  cornice as cornice0,
  balcony as balcony0,
  wallwear,
  smallWin,
  unseen,
  cullUnseen,
  corniceFar,
} from '../props/fronts.js';
// (round 14: the faces of the wall props that look into the wall or down at the street are left out: props/fronts.js `cullUnseen`.
//  upwin, balcony and cornice hang overhead: their undersides are seen, only their backs go)
const frontArch = unseen(frontArch0),
  frontRound = unseen(frontRound0),
  upwin = unseen(upwin0, { floor: -Infinity }),
  cornice = unseen(cornice0, { floor: -Infinity }),
  balcony = unseen(balcony0, { floor: -Infinity });

// (round 15, FEWER DRAWS: the squares the town's street trim is cut into (fronts, pilasters, cornices, shades, windows, balconies,
//  wall wear). Every kind is a draw in every square it has in view, and a lit one two or three (near, far, lights): at 150 m a
//  side the street from s 6300-6900 drew each kind in up to seven squares. Each copy still takes its far shape at its own
//  distance (world/Scatter.js), and a square is drawn while its nearest edge is within the kind's `reach`, so a bigger square
//  leaves nothing out; it only draws a few more copies past their reach, in their far shape.)
const TOWN_CELL = 300;
// THE DEEPS' LIGHT, its own numbers in one place (16 December; the owner: "a general ambient brightness is lazy and terrible game
// design", "lighting should feel like it has sources", "shadows are fun, exciting", "work to bold colors"). What was a lift is
// down; what gives light is up. Each value's old one is beside it, so any one can be put back.
const LIGHT = {
  lakeFar: 180, // metres over the lake the lake's red light reaches on the rock. KEPT AT FULL: the owner, 16 December, when n2 had
  lakeGain: 0.6, // cut it to 110 m and 0.36: "wait you should not be reducing lava glow, that is kinda the whole point"
  crystal: 1.0, // (was 0.55) the light of a geode crown on its roof, its wall and the street under it
  lampGlow: [0.44, 0.38, 0.32], // (was [0.34, 0.3, 0.26] times the colour squared; now times its cube): `lamplit`, see begin()
  roadSpill: [0.07, 0.006], // (was the default [0.06, 0.028]) the road's own light: at the kerbs by their lights, hardly any across
};
// THE SHELF IN FRONT OF A WALL THAT STANDS IN A ROAD (the market's terraces): the wall that is drawn stands this far inside where a
// car is stopped, and what is fixed to it below the height of a car stands out no further: room for a step, a jar, a drainpipe.
const SHELF = 0.45;
const FALL_ROLL = 10; // (metres of flow a fall's chute stands for: Lava.js lavaFallMaterial `roll`, one for every wall fall)
const SL = slots(148); // (one count for each loop below that asks whether its time is up: core/Slice.js)

const TF = new TrackFrame();
const WOOD = 0x8a5a44,
  DWOOD = 0x4f342c,
  IRON = 0x3a3040,
  OBS = 0x241c2c,
  OBS2 = 0x3a2c48,
  MAUVE = 0x8a6aa0,
  GOLD = 0xd9a23a,
  COPPER = 0x3fbfa8,
  PLASTER = 0xe8d2c8,
  DPLASTER = 0xb89a94,
  CLOTHS = [0xffb347, 0xd9788a, 0x2aa6a0, 0xf0e2d0, 0xc8324a],
  // the market's own colours: cloth and paint, as loud as the rock is dark
  BASALT = [0x5a4c60, 0x685462, 0x4c4258, 0x745a66, 0x594e6e], // (the canyon's own stone, for walls that were whitewash)
  GEODE = [0xff3df0, 0x35e0ff, 0x8a5cff, 0x5cff9a, 0xffd23a], // (Cinder Crown's crystal: the same five)
  BRIGHT = [0xff8a3a, 0xe0407a, 0x22b8b0, 0xf4e6c8, 0x8a5cff, 0xd8c038, 0x3fa0e8, 0xc8324a],
  WASH = [0xe8d2c8, 0xd8a8b0, 0xf0e0c0, 0xc8b0d8, 0xb8d8d0, 0xe6b890, 0xa8c0d8],
  EMBER = LAVA.glow, // (every colour of fire in this world is taken from render/Lava.js: one lava, one set of colours)
  HOT = LAVA.hot,
  TEALG = [0.3, 2.8, 2.4],
  PINKG = [3.2, 0.5, 1.9],
  VIOG = [1.7, 0.7, 3.4],
  LIMEG = [1.5, 3.0, 0.5],
  WING = [3.2, 1.9, 0.7];
const SIGNS = [TEALG, PINKG, WING, VIOG, LIMEG];
// (a colour of the market washed halfway to white: the paint of a house front, under which stone still reads as stone)
const pale = (h) => (((((h >> 16) & 255) + 255) >> 1) << 16) | (((((h >> 8) & 255) + 255) >> 1) << 8) | (((h & 255) + 255) >> 1);
const lin = (h) =>
  [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255].map((c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));

/** What this world adds to the Narrows' props: the Kings, the fire's own furniture, the old bridge, and the whole of the market. */
registerPalette({ wood: WOOD, dwood: DWOOD, iron: IRON, obsidian: OBS, basalt: OBS2, gold: GOLD, copper: COPPER, plaster: PLASTER, dplaster: DPLASTER });
for (const h of BASALT) surface(h, 'rock');
// (the materials audit of 12 December: colours that are used as one thing everywhere they are used, said outright)
surface(0x2c2834, 'rock'); // (basalt: `BAS`, the columns of the start, the stands, the posts)
surface(0xb9735a, 'plaster'); // (fired clay, and the dark of it: jars, pots, chimney pots, urns. Plaster is the nearest surface
surface(0x8a4f40, 'plaster'); //  to a jar's skin: matte, mottled, crazed; the others are tiled, boarded, coursed or riveted)
surface(0x0e1014, 'metal'); // (the boards of the road signs over a fork, and the steel of the gantry they hang from: world/Extras.js.
surface(0x2a2e38, 'metal'); //  Every circuit's own default made them rock here and snow on the ice: they are painted plate)
function deepsProps() {
  // (what each prop is made of where its colours do not say: Narrows.js, `deepsSurf`, thought through prop by prop)
  const [K, def0] = propKit({ surf: deepsSurf });
  const def = (name, fn, opts) => def0(name, keepShape(fn), opts); // (the far versions made for this kit keep their shapes: Narrows.js, `keepShape`)
  const lean = (s, geo, col, x, y, z, rx = 0, ry = 0, rz = 0) => s.add(geo, col, x, y, z, rx, ry, rz);
  // (what the Cinderback's parts and the start's are made with: see each)
  const SKIN = 0x35222b,
    BONE = [0.5, 0.45, 0.4],
    MAW = [LAVA.mid[0] * 0.13, LAVA.mid[1] * 0.13, LAVA.mid[2] * 0.13], // (the inside of its mouth, away from the fire in its throat)
    UPV = new Vector3(0, 1, 0),
    QV = new Quaternion(),
    // flat faces: a plate's facets are what catch the light
    facet = (geo) => {
      const f = geo.index ? geo.toNonIndexed() : geo;
      f.computeVertexNormals();
      geo.dispose();
      return f;
    },
    // A LOFT: rings of the same number of points, each ring a convex outline in its own plane z = const ([x, y] pairs, `z`),
    // joined face to face along Z and closed at both ends; every face flat. For a shape with an irregular section that runs
    // along something (a trough of slag, a rock, a beam of stone): what boxes cannot be. Faces are turned to look away from
    // the middle of the two rings they join (each ring convex), so the order the points are given in does not matter.
    loft = (rings, caps = true) => {
      const pos = [],
        tri = (a, b, c, m) => {
          const ux = b[0] - a[0],
            uy = b[1] - a[1],
            uz = b[2] - a[2],
            vx = c[0] - a[0],
            vy = c[1] - a[1],
            vz = c[2] - a[2],
            nx = uy * vz - uz * vy,
            ny = uz * vx - ux * vz,
            nz = ux * vy - uy * vx,
            cx = (a[0] + b[0] + c[0]) / 3 - m[0],
            cy = (a[1] + b[1] + c[1]) / 3 - m[1],
            cz = (a[2] + b[2] + c[2]) / 3 - m[2];
          if (nx * cx + ny * cy + nz * cz < 0) pos.push(...a, ...c, ...b);
          else pos.push(...a, ...b, ...c);
        },
        mid = (r) => [r.pts.reduce((t, p) => t + p[0], 0) / r.pts.length, r.pts.reduce((t, p) => t + p[1], 0) / r.pts.length, r.z];
      for (let i = 0; i + 1 < rings.length; i++) {
        const A = rings[i],
          B = rings[i + 1],
          ma = mid(A),
          mb = mid(B),
          m = [(ma[0] + mb[0]) / 2, (ma[1] + mb[1]) / 2, (ma[2] + mb[2]) / 2],
          n = A.pts.length;
        for (let k = 0; k < n; k++) {
          const a0 = [...A.pts[k], A.z],
            a1 = [...A.pts[(k + 1) % n], A.z],
            b0 = [...B.pts[k], B.z],
            b1 = [...B.pts[(k + 1) % n], B.z];
          tri(a0, a1, b1, m);
          tri(a0, b1, b0, m);
        }
      }
      if (caps)
        for (const [r, o] of [
          [rings[0], rings[1]],
          [rings[rings.length - 1], rings[rings.length - 2]],
        ]) {
          const c = mid(r),
            away = [c[0], c[1], o.z],
            n = r.pts.length;
          for (let k = 0; k < n; k++) tri(c, [...r.pts[k], r.z], [...r.pts[(k + 1) % n], r.z], away);
        }
      const geo = new BufferGeometry();
      geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
      geo.computeVertexNormals();
      return geo;
    },
    // a block w by t by d whose under face is smaller than its upper by `inset` all round: a scute
    plate = (w, t, d, inset) => {
      const p = new BoxGeometry(w, t, d),
        a = p.attributes.position;
      for (let i = 0; i < a.count; i++)
        if (a.getY(i) < 0) a.setXYZ(i, a.getX(i) - Math.sign(a.getX(i)) * inset, a.getY(i), a.getZ(i) - Math.sign(a.getZ(i)) * inset);
      return facet(p);
    },
    // a cone standing on its base at the origin, its facets flat
    spike = (r, h, seg = 6) => {
      const c = new ConeGeometry(r, h, seg);
      c.translate(0, h / 2, 0);
      return facet(c);
    },
    // COLD GLASS: the one colour on the Cinderback that never cracks and never glows (the owner: "he is kinda too uniform as 1
    // texture, could we add some more solid bits to add a bit of contrast .. some on his face .. some on his shell .. it would
    // improve contrast and eye visibility at a distance"). `beast` (SceneryBase.js) knows it by how blue it is, and leaves the
    // fire out of it: black, whole, against everything round it that is cracked and alight.
    SOL = [0.011, 0.019, 0.042],
    // a spike that is `col`, cracked and alight like what it stands on, all but its TIP: the last quarter of it is cold glass
    // (of the first, which was cold for two thirds of its length, the owner: "it feels like you fully replaced the texture I
    //  liked .. I wanted that texture and lava glow still, just portions of him detailed differently")
    tipped = (r, h, seg, col) => {
      const cone = new ConeGeometry(r, h, seg, 5);
      cone.translate(0, h / 2, 0);
      const c = facet(cone),
        a = c.attributes.position,
        k = rgb(col),
        cs = new Float32Array(a.count * 3);
      for (let i = 0; i < a.count; i++) {
        const t = smoothstep((a.getY(i) / h - 0.6) / 0.25);
        for (let j = 0; j < 3; j++) cs[i * 3 + j] = k[j] + (SOL[j] - k[j]) * t;
      }
      c.setAttribute('color', new BufferAttribute(cs, 3));
      return c;
    },
    // A CRYSTAL SPAR (round 12: the owner's GPU review saw the crystals as "plain prisms in one flat colour"): a six-sided prism
    // from y0 to y1 of a spar `h` long and `r` across, its faces flat and each its own shade (a crystal's faces each catch the
    // light differently), the six-faced point from 0.8 h to the tip. `col(t, face)` gives the colour at height t (0..1 of h)
    // for face 0..5 (7: the point). Closed at the foot; the top open unless it reaches the point. One spar, two materials: the
    // lower part solid (lit), the upper glowing, by calling this twice.
    // (ROUND 13, the owner's GPU review again: "still clean six-sided prisms in one flat lilac or cyan per face band. No chips,
    //  inclusions or growth steps; reads as a primitive". So a spar is now grown, not turned: its six faces of UNEQUAL width
    //  (corners neither evenly spaced nor equally far out), the point OFF its axis and its six facets of unequal height, so
    //  they meet as a real termination does and not as a pencil's; and, with `o.fine`, a GROWTH STEP a third of the way up
    //  (the spar narrows by a ledge where it stopped growing and began again) and PHANTOM BANDS: thin darker rings inside it
    //  where an old surface was overgrown, which show through both the dark lower part and the lit upper. `o.top`: a spar
    //  broken off at that height (0..1 of h), its break a tilted flat face, chipped at one corner. Everything comes from h,
    //  r and `o.seed`, so the two halves of one spar drawn by two calls still meet exactly.)
    sparGeo = (h, r, y0, y1, col, cap0 = true, o = {}) => {
      const P = [],
        C = [],
        R = makeRng(((o.seed || 0) * 977 + Math.round(h * 131 + r * 1777)) | 0),
        ang = Array.from({ length: 6 }, (_, k) => (k / 6) * Math.PI * 2 + 0.26 + (R() - 0.5) * 0.28),
        crf = Array.from({ length: 6 }, () => 0.84 + R() * 0.3),
        ph = Array.from({ length: 6 }, () => (0.72 + R() * 0.14) * h), // (where each facet of the point starts)
        phm = ph.reduce((p, q) => p + q, 0) / 6,
        apex = [(R() - 0.5) * 0.36 * r, h, (R() - 0.5) * 0.36 * r],
        // (the facets of unequal height only on a spar drawn in detail: every one of them is two more triangles a face, and the
        //  lit spars are drawn at every distance)
        _eq = o.fine ? 0 : ph.fill(phm),
        STEP = o.fine || o.sameAs ? (0.3 + R() * 0.12) * h : -1, // (`sameAs`: the plain half of a spar whose other half is fine: the same narrowing)
        top = o.top ? Math.min(o.top, 0.7) * h : 0,
        tilt = [(R() - 0.5) * 0.5, (R() - 0.5) * 0.5],
        bands = o.fine ? [0.1 + R() * 0.05, 0.22 + R() * 0.05, 0.4 + R() * 0.06] : [],
        rad = (y, k) => r * crf[k] * (1 - 0.12 * (y / h)) * (STEP > 0 && y > STEP + 1e-6 ? 0.91 : 1),
        // (corner k at height y; above its facet's start it runs in to the apex)
        corner = (y, k, low = false) => {
          const kk = ((k % 6) + 6) % 6,
            a = ang[kk],
            rr = low ? r * crf[kk] * (1 - 0.12 * (y / h)) : rad(y, kk);
          if (y <= ph[kk]) return [Math.cos(a) * rr, y, Math.sin(a) * rr];
          const f = Math.min(1, (y - ph[kk]) / (h - ph[kk])),
            r0 = rad(ph[kk], kk);
          return [Math.cos(a) * r0 * (1 - f) + apex[0] * f, y, Math.sin(a) * r0 * (1 - f) + apex[2] * f];
        },
        shade = (t, f) => {
          const c = col(t, f);
          let k = 1;
          for (const bt of bands) if (Math.abs(t - bt) < 0.004) k = 0.62;
          return k === 1 ? c : [c[0] * k, c[1] * k, c[2] * k];
        },
        tri = (a, b, c, ca, cb, cc) => (P.push(...a, ...b, ...c), C.push(...ca, ...cb, ...cc)),
        pmin = Math.min(...ph),
        hi = top ? Math.min(y1, top) : y1 >= h - 1e-6 ? Math.max(y0, pmin) : y1,
        cuts = new Set([y0, hi]);
      // rings: the step, the bands (each a dark ring between two plain ones), and below the lowest facet of the point
      if (STEP > y0 && STEP < hi) cuts.add(STEP);
      for (const bt of bands) for (const d of [-0.025, 0, 0.025]) if ((bt + d) * h > y0 && (bt + d) * h < hi) cuts.add((bt + d) * h);
      const ys = [...cuts].sort((p, q) => p - q),
        pointAt = !top && y1 >= h - 1e-6;
      for (let j = 0; j + 1 < ys.length; j++) {
        const ya = ys[j],
          yb = ys[j + 1];
        if (yb - ya < 1e-6) continue;
        for (let k = 0; k < 6; k++) {
          const ya2 = Math.abs(ya - STEP) < 1e-6 ? ya + 1e-4 : ya, // (above the ledge: the narrower spar)
            a0 = corner(ya2, k),
            a1 = corner(ya2, k + 1),
            b0 = corner(yb, k),
            b1 = corner(yb, k + 1),
            ca = shade(ya / h, k),
            cb = shade(yb / h, k);
          tri(a0, b0, a1, ca, cb, ca);
          tri(a1, b0, b1, ca, cb, cb);
        }
        // the ledge of the growth step, outward and up
        if (Math.abs(yb - STEP) < 1e-6 && STEP > 0)
          for (let k = 0; k < 6; k++) {
            const o0 = corner(yb, k, true),
              o1 = corner(yb, k + 1, true),
              i0 = corner(yb + 1e-4, k),
              i1 = corner(yb + 1e-4, k + 1),
              cc = shade(yb / h, 6);
            tri(o0, i0, o1, cc, cc, cc);
            tri(o1, i0, i1, cc, cc, cc);
          }
      }
      if (pointAt) {
        // the termination: from the last ring each corner runs up to where its facet starts, then every facet to the apex
        const yl = hi;
        for (let k = 0; k < 6; k++) {
          const kk = (k + 1) % 6,
            a0 = corner(yl, k),
            a1 = corner(yl, kk),
            p0 = corner(ph[k], k),
            p1 = corner(ph[kk], kk),
            c0 = shade(yl / h, k),
            cp = shade(ph[k] / h, 6);
          if (yl < Math.max(ph[k], ph[kk]) - 1e-6) {
            tri(a0, p0, a1, c0, cp, c0);
            tri(a1, p0, p1, c0, cp, cp);
          }
          tri(p0, apex, p1, cp, shade(1, 6), cp);
        }
      } else if (top && y1 > top) {
        // the break: a tilted face across the top, one corner chipped lower
        const c = [tilt[0] * r, 0, tilt[1] * r],
          ring = Array.from({ length: 6 }, (_, k) => {
            const q = corner(top, k);
            q[1] = top + tilt[0] * q[0] + tilt[1] * q[2] - (k === 2 ? 0.18 * r : 0);
            return q;
          }),
          cc = shade(top / h, 6);
        const ce = [c[0] * 0.3, top + 0.04 * r, c[2] * 0.3];
        for (let k = 0; k < 6; k++) {
          const a0 = corner(top, k),
            a1 = corner(top, k + 1),
            ck = shade(top / h, k);
          tri(a0, ring[k], a1, ck, cc, ck);
          tri(a1, ring[k], ring[(k + 1) % 6], ck, cc, cc);
          tri(ring[k], ce, ring[(k + 1) % 6], cc, cc, cc);
        }
      }
      if (cap0) for (let k = 0; k < 6; k++) tri(corner(y0, k), corner(y0, k + 1), [0, y0, 0], shade(y0 / h, 0), shade(y0 / h, 0), shade(y0 / h, 0));
      const geo = new BufferGeometry();
      geo.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
      geo.setAttribute('color', new BufferAttribute(new Float32Array(C), 3));
      geo.computeVertexNormals();
      return geo;
    },
    FACE = [1, 0.72, 0.5, 0.64, 0.92, 0.8, 1.25], // (each face its own shade; the point brightest)
    WHT = [1, 1, 1],
    ASH = 0x42363e,
    RUST = 0x471a15,
    // (stand a thing made along +Y along N instead)
    aim = (geo, nx, ny, nz) => geo.applyQuaternion(QV.setFromUnitVectors(UPV, new Vector3(nx, ny, nz).normalize()));
  // ── FITTER'S PARTS (the quality pass of 12 December: "mechanical stuff need to LOOK functional, and have layers and depth"):
  //    what every built thing below is put together with, so that a beam ends in a plate, a plate is held by bolts, a pipe
  //    runs from somewhere to somewhere, and a wheel has a tyre with a section, a rim and a hub. ──
  // a round bar from a to b (a pipe, a tube, a stay, a cable); `cap`: closed ends, for one whose end is seen
  const tube = (s, col, a, b, r, seg = 6, cap = false) => {
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        dz = b[2] - a[2],
        L = Math.hypot(dx, dy, dz);
      s.add(aim(new CylinderGeometry(r, r, L, seg, 1, !cap), dx, dy, dz), col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    },
    // a hexagon bolt head with its washer, standing out of a face along (nx, ny, nz)
    // (round 14: the washer six-sided like the head, and neither has the face it sits on: 56 triangles a bolt, now 36, the same
    //  outline at the size a bolt is ever seen)
    bolt = (s, col, x, y, z, nx, ny, nz, r = 0.06) => {
      // (round 14: a bolt is a `stud` decal on the face it is screwed into, the washer's width across: a hex head on its washer
      //  with its own relief, 2 triangles where the washer and head were 36. `s.boltGeo` keeps the old one, for a prop that wants it)
      //  (not in a far version: a bolt is a pixel there, and the kit's own far version left it out as a small part)
      if (!s.boltGeo) return s.lod || s.far ? s : s.decal('stud', r * 3.6, r * 3.6, x, y, z, { n: [nx, ny, nz], col });
      const L = Math.hypot(nx, ny, nz),
        ux = nx / L,
        uy = ny / L,
        uz = nz / L;
      for (const [rr, h0, h1] of [
        [r * 1.7, 0, r * 0.35],
        [r, r * 0.3, r * 1.4],
      ]) {
        const sd = aim(new CylinderGeometry(rr, rr, h1 - h0, 6, 1, true), nx, ny, nz),
          cap = aim(new CircleGeometry(rr, 6).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), nx, ny, nz);
        sd.translate(ux * (h0 + h1) * 0.5, uy * (h0 + h1) * 0.5, uz * (h0 + h1) * 0.5);
        cap.translate(ux * h1, uy * h1, uz * h1);
        s.add(sd, col, x, y, z);
        s.add(cap, col, x, y, z);
      }
    },
    // an I-beam along Z from z0 to z1, its top at y, `h` deep, `w` wide
    ibeam = (s, col, x, y, z0, z1, h, w) => {
      const L = z1 - z0,
        zc = (z0 + z1) / 2,
        f = Math.max(0.04, h * 0.1);
      s.add(new BoxGeometry(w, f, L), col, x, y - f / 2, zc);
      s.add(new BoxGeometry(w, f, L), col, x, y - h + f / 2, zc);
      s.add(new BoxGeometry(f * 0.8, h - 2 * f, L), col, x, y - h / 2, zc);
    },
    // A WHEEL that looks like one, its axle along X, its middle at (x, y, z): a tyre with a real section (rounded shoulders,
    // a tread band, sidewalls that turn in to the bead), a dished rim, a hub with its studs, a cap. `out`: which way its face
    // looks (+1 or -1 in X)
    wheel = (s, x, y, z, r, w, out, tyre, rim, hub, seg = 12, inner = false) => {
      // (`inner`: the inside wheel of a twin pair, whose face nobody sees: its tyre and rim only)
      const prof = [
        [r * 0.62, -w * 0.5],
        [r * 0.9, -w * 0.52],
        [r, -w * 0.34],
        [r, w * 0.34],
        [r * 0.9, w * 0.52],
        [r * 0.62, w * 0.5],
      ].map(([a, b]) => new Vector2(a, b));
      s.surf('paint'); // (rubber: the plainest of the surfaces, matte and without seams)
      s.add(new LatheGeometry(prof, seg), tyre, x, y, z, 0, 0, Math.PI / 2);
      // tread: blocks across the crown, every other facet (not on the inside wheel of a pair: its crown is hidden behind the
      // outside one's, and the dish of its rim faces the other wheel; part 6, trimming what nobody can see)
      for (let i = 0; i < (inner ? 0 : seg); i += 2) {
        const a = ((i + 0.5) / seg) * 6.2832;
        s.add(new BoxGeometry(w * 0.74, r * 0.07, r * 0.26), tyre, x, y + Math.cos(a) * r * 0.995, z + Math.sin(a) * r * 0.995, a, 0, 0);
      }
      s.surf('metal');
      // the rim: a dish from the bead in to the hub
      s.add(new CylinderGeometry(r * 0.63, r * 0.63, w * 0.9, seg, 1, true), rim, x, y, z, 0, 0, Math.PI / 2);
      if (!inner) {
        s.add(new CylinderGeometry(r * 0.36, r * 0.6, w * 0.08, seg), rim, x + out * w * 0.3, y, z, 0, 0, Math.PI / 2);
        s.add(new CylinderGeometry(r * 0.24, r * 0.3, w * 0.22, 8), hub, x + out * w * 0.38, y, z, 0, 0, Math.PI / 2);
        // (round 14: the five wheel nuts, 16 triangles each on the hub's face, are `stud` decals there: 2 each)
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * 6.2832;
          s.decal('stud', r * 0.09, r * 0.09, x + out * w * 0.49, y + Math.cos(a) * r * 0.18, z + Math.sin(a) * r * 0.18, { n: [out, 0, 0], col: 0x8a8790 });
        }
        s.add(new CylinderGeometry(r * 0.09, r * 0.12, w * 0.12, 6), 0x8a8790, x + out * w * 0.55, y, z, 0, 0, Math.PI / 2);
      }
      s.surf(null);
    },
    // a lamp in a guard: a lit glass in a cage of four bars between two rings, for anything that carries a working light
    caged = (s, g, col, x, y, z, r, h, lit) => {
      s.add(new CylinderGeometry(r * 1.25, r * 1.25, h * 0.14, 8), col, x, y + h * 0.07, z);
      s.add(new CylinderGeometry(r * 1.15, r * 1.25, h * 0.12, 8), col, x, y + h * 0.94, z);
      for (let i = 0; i < 4; i++) {
        const a = i * 1.5708 + 0.785;
        s.add(new BoxGeometry(r * 0.16, h * 0.8, r * 0.16), col, x + Math.cos(a) * r * 1.12, y + h * 0.5, z + Math.sin(a) * r * 1.12);
      }
      g.add(new CylinderGeometry(r * 0.92, r * 0.92, h * 0.74, 8), lit, x, y + h * 0.51, z);
    },
    // a sheet seen from both sides (cloth, a shield, a hood): the shape and the same shape turned inside out, so that nothing
    // is seen through from behind
    both = (geo) => {
      const b = geo.clone(),
        n = b.attributes.normal;
      if (b.index) {
        const a = b.index.array;
        for (let i = 0; i < a.length; i += 3) {
          const t = a[i + 1];
          a[i + 1] = a[i + 2];
          a[i + 2] = t;
        }
      }
      for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
      return [geo, b];
    };
  def(
    'towerstand',
    (s, g) => {
      // a stand on a scaffold tower, footed wherever the canyon floor is: shade over it, lamps under it
      s.box(30, 1.2, 12, 0, -1.2, 0, WOOD);
      for (let i = 0; i < 4; i++) s.box(28, 1.1, 2, 0, i * 1.1, -1 - i * 2, i % 2 ? DWOOD : WOOD);
      for (const x of [-14, 14])
        for (const z of [-5, 5]) {
          s.box(0.9, 90, 0.9, x, -91.2, z, DWOOD);
          s.cyl(0.25, 0.25, 11, x, 0, z, IRON, 5);
        }
      for (let y = -14; y > -86; y -= 14) {
        for (const z of [-5, 5]) s.add(new BoxGeometry(31.4, 0.5, 0.5), IRON, 0, y, z, 0, 0, (y / 14) % 2 ? 0.42 : -0.42);
        for (const x of [-14, 14]) s.add(new BoxGeometry(0.5, 0.5, 13.6), IRON, x, y - 7, 0, (y / 14) % 2 ? 0.9 : -0.9, 0, 0);
      }
      for (let i = 0; i < 3; i++)
        s.add(new BoxGeometry(9.6, 0.12, 13.4, 2, 1, 3), CLOTHS[i], -10 + i * 10, 10.6 + (i % 2) * 0.5, 0, -0.14, 0, i % 2 ? 0.06 : -0.06);
      for (const x of [-12, 0, 12]) g.box(0.8, 1, 0.8, x, -2.6, 5.4, EMBER);
    },
    { cast: true },
  );
  def(
    'shadesail',
    (s, g) => {
      // one unit long, strung wall to wall: scale X to the span. Two cables, and four sails pitched between them the way a shade
      // sail is pitched: opposite corners high, the other two low, so the cloth is a saddle and sheds the wind
      for (const z of [-6.4, 6.4]) s.add(new BoxGeometry(1, 0.09, 0.09), IRON, 0, 0, z);
      for (let i = 0; i < 4; i++) {
        const x0 = -0.42 + i * 0.28,
          w = 0.2,
          sg = i % 2 ? 1 : -1,
          geo = new BoxGeometry(w, 0.07, 11.6, 6, 1, 6),
          P = geo.attributes.position;
        for (let k = 0; k < P.count; k++) {
          const a = P.getX(k) / (w / 2),
            b = P.getZ(k) / 5.8;
          P.setY(k, P.getY(k) + sg * 2.1 * a * b - 1.5 * (1 - a * a) * (1 - b * b) - 2.3);
          P.setX(k, P.getX(k) * (1 - 0.16 * b * b));
          P.setZ(k, P.getZ(k) * (1 - 0.1 * a * a));
        }
        geo.computeVertexNormals();
        s.add(geo, CLOTHS[(i * 3) % 5], x0, 0, 0);
        for (const [a, b] of [
          [-1, -1],
          [1, 1],
          [-1, 1],
          [1, -1],
        ]) {
          const lx = x0 + a * w * 0.42,
            lz = b * 5.8,
            y = sg * 2.1 * a * b - 2.3;
          s.add(new BoxGeometry(0.0012, -y, 0.06), IRON, lx, y / 2, lz + b * 0.3);
          if (sg * a * b < 0) {
            s.add(new BoxGeometry(0.0012, 1.5, 0.06), IRON, lx, y - 0.75, lz);
            g.add(new BoxGeometry(0.0085, 0.9, 0.7), EMBER, lx, y - 1.9, lz);
          }
        }
      }
    },
    { glowAnim: 'flicker' },
  );
  def('volcano', (s, g) => {
    // FAR OFF ACROSS THE FIRE: a volcano. (It was three cylinders stacked, with boards of light on them.) A cone turned from a
    // concave profile, its flanks cut by gullies and roughened by noise so its edge is ragged against the sky, the lower slopes
    // spreading out in a skirt of old flows; a broken crater rim, one side lower where it has spilled; the lake of fire in the
    // throat; and the flows that come out of the notch and down the gullies, each a ribbon draped on the flank, hot at the top
    // and cooling as it goes (the one lava of render/Lava.js). The crater's top at y = 197 (the smoke leaves there: `craters`).
    const R = makeRng(77),
      prof = [
        [292, -12],
        [250, 4],
        [196, 30],
        [150, 62],
        [112, 98],
        [80, 134],
        [58, 166],
        [46, 190],
        [44, 197],
        [36, 199],
        [30, 188],
        [0.5, 180],
      ],
      SEG = 32,
      cone = new LatheGeometry(
        prof.map(([r, y]) => new Vector2(r, y)),
        SEG,
      ),
      p = cone.attributes.position,
      notch = 0.6; // (the bearing of the low side of the rim)
    // (gullies: the radius pulled in along a few bearings, more on the steep upper flank; noise over all of it; the rim notched)
    const rOf = (a, y) => {
      const gully = Math.pow(Math.abs(Math.sin(a * 4.5 + Math.sin(a * 2) * 0.6)), 6) * 0.07 * smoothstep(y / 120);
      const rough = (fbm3(Math.cos(a) * 3, y * 0.02, Math.sin(a) * 3, 3) - 0.5) * 0.16;
      return 1 - gully + rough;
    };
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k),
        y = p.getY(k),
        z = p.getZ(k),
        r = Math.hypot(x, z);
      if (r < 1) continue;
      const a = Math.atan2(z, x),
        f = rOf(a, y);
      let yy = y;
      if (y > 185) yy -= Math.max(0, Math.cos(a - notch)) ** 3 * 14 + (fbm3(Math.cos(a) * 5, 1, Math.sin(a) * 5, 2) - 0.5) * 6;
      p.setXYZ(k, x * f, yy, z * f);
    }
    cone.computeVertexNormals();
    s.surf('rock').add(cone, 0x2a1f33, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0x46304a);
    // a skirt of old flows round the foot
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 6.283 + R() * 0.4,
        r = 230 + R() * 40;
      s.rock(40 + R() * 22, Math.cos(a) * r, -4, Math.sin(a) * r, 0x2a1f33, 1.6, 0.35, 1.2, 80 + i, 1, 0.4);
    }
    s.surf(null);
    g.cyl(30, 30, 2, 0, 186, 0, LAVA.bright, 12);
    // the flows: ribbons draped down the flank from the notch and from two gullies
    for (const [a0, w0, reach] of [
      [notch, 14, 0.95],
      [notch + 0.7, 9, 0.7],
      [notch - 0.9, 7, 0.55],
    ]) {
      const N = 14,
        pts = [],
        col = [];
      for (let i = 0; i <= N; i++) {
        const t = (i / N) * reach,
          y = 184 - t * 192,
          a = a0 + Math.sin(t * 7 + a0) * 0.05;
        let r = 0;
        // (on the outer flank only: the profile turns back into the crater after its eighth point)
        for (let j = 1; j <= 8; j++)
          if (prof[j][1] >= y && prof[j - 1][1] <= y + 1e-3) {
            const [ra, ya] = prof[j - 1],
              [rb, yb] = prof[j];
            r = ra + ((rb - ra) * (y - ya)) / (yb - ya || 1);
          }
        if (!r) r = prof[0][0];
        r = r * rOf(a, y) + 1.6;
        pts.push([Math.cos(a) * r, y, Math.sin(a) * r, a, w0 * (1 + t * 1.2)]);
        col.push(t < 0.3 ? LAVA.hot : t < 0.65 ? LAVA.glow : LAVA.mid);
      }
      // (one ribbon, continuous: each station's two edges across the slope, the quads between them turned to face out)
      const P3 = [],
        C3 = [],
        edge = (q, k) => [q[0] - Math.sin(q[3]) * k * q[4] * 0.5, q[1], q[2] + Math.cos(q[3]) * k * q[4] * 0.5];
      for (let i = 0; i < N; i++) {
        const A = edge(pts[i], -1),
          B = edge(pts[i], 1),
          C = edge(pts[i + 1], 1),
          D = edge(pts[i + 1], -1),
          a = pts[i][3],
          // (outward: the cross of the two sides should point away from the axis)
          ux = B[0] - A[0],
          uy = B[1] - A[1],
          uz = B[2] - A[2],
          vx = D[0] - A[0],
          vy = D[1] - A[1],
          vz = D[2] - A[2],
          out = (uy * vz - uz * vy) * Math.cos(a) + (ux * vy - uy * vx) * Math.sin(a) > 0;
        for (const T of out ? [A, B, C, A, C, D] : [A, C, B, A, D, C]) P3.push(...T);
        for (let k = 0; k < 6; k++) C3.push(...col[i]);
      }
      const rib = new BufferGeometry();
      rib.setAttribute('position', new BufferAttribute(new Float32Array(P3), 3));
      rib.setAttribute('color', new BufferAttribute(new Float32Array(C3), 3));
      rib.computeVertexNormals();
      g.add(rib, [1, 1, 1]);
    }
  });
  def(
    'lavamouth',
    (s, g) => {
      // where a lava tube breaks out of the canyon wall: a lip of slag round a hot throat. Faces +Z, origin on the lip. One unit: half the fall's width
      for (let i = 0; i < 11; i++) {
        const a = (i / 10) * 3.1416,
          r = 1.5;
        s.rock(0.62 + (i % 3) * 0.16, Math.cos(a) * r, Math.sin(a) * r * 0.72 - 0.05, -0.1, 0x2a1f33, 1.2, 1, 1.5, 31 + i, 1, 0.3, 0x46304a);
      }
      s.rock(0.85, -1.55, -0.6, 0.2, 0x2a1f33, 1, 1.3, 1.3, 40, 1, 0.3, 0x46304a);
      s.rock(0.85, 1.55, -0.6, 0.2, 0x2a1f33, 1, 1.3, 1.3, 41, 1, 0.3, 0x46304a);
      s.rock(1.4, 0, -0.2, -1.3, 0x2a1f33, 1.5, 1, 1, 42, 1, 0.3, 0x46304a);
      g.box(2.5, 1.1, 0.5, 0, -0.14, -0.5, [3.5, 0.72, 0.07]);
    },
    { anim: 'ember', glowAnim: 'flicker', reach: 520, lights: true },
  );
  def(
    'hornito',
    (s, g) => {
      // a spatter cone standing in the fire: what a vent builds round itself out of what it throws. Its throat is open and lit; runnels of
      // it have come down the outside and are still warm. Stands on y = 0 with a skirt well below it. One unit: about nine metres tall
      // (round 12: the cone is built up of spatter, not turned: its faces pushed out in lumps and lobes where gobbets landed and
      //  stuck, in rough courses up it. It was a smooth nine-sided cone. The lumps only push OUT, by up to a quarter metre, so
      //  the runnels below, laid on the smooth flank, still lie on it or in the hollows between the lumps)
      {
        const cone = new CylinderGeometry(2.1, 5.4, 6.4, 18, 7),
          P = cone.attributes.position;
        for (let i = 0; i < P.count; i++) {
          const x = P.getX(i),
            y = P.getY(i),
            z = P.getZ(i),
            r = Math.hypot(x, z);
          if (r < 0.01 || Math.abs(y) > 3.19) continue;
          const d = 1 + (0.25 * Math.max(0, fbm3(x * 0.55, y * 0.9, z * 0.55, 3) - 0.35)) / Math.max(1, r * 0.4) + 0.03 * Math.sin(y * 4.1);
          P.setXYZ(i, x * d, y, z * d);
        }
        s.add(facet(cone), OBS, 0, 2.6, 0, 0, 0.3, 0, 1, 1, 1, OBS2);
      }
      s.add(new CylinderGeometry(5.4, 7.2, 4, 9, 1), OBS, 0, -2.6, 0, 0, 0.3, 0);
      s.add(new CylinderGeometry(1.5, 2.2, 2.6, 8, 1, true), OBS2, 0, 7.1, 0, 0, 0.1, 0);
      for (let i = 0; i < 9; i++) {
        const a = i * 0.698 + 0.2;
        s.rock(
          0.9 + (i % 3) * 0.35,
          Math.cos(a) * (2.3 + (i % 2) * 0.7),
          5.4 + (i % 3) * 0.9,
          Math.sin(a) * (2.3 + (i % 2) * 0.7),
          i % 2 ? OBS : OBS2,
          1,
          0.8,
          1,
          60 + i,
          1,
          0.34,
        );
      }
      g.cyl(1.25, 1.25, 0.3, 0, 7.6, 0, [4.2, 1.7, 0.3], 8);
      g.cyl(1.7, 1.2, 0.5, 0, 8.1, 0, [3.5, 0.72, 0.07], 8);
      // the runnels down its outside: (round 12) lava that has come over the lip and down the flank, wandering, narrowing as it
      // cools, darker towards its foot; laid ON the cone's faces (its crest a few centimetres proud of the flats). They were three
      // flat glowing boards leant against it ("a plain cone with two flat glowing yellow bars", the owner's GPU review, DEEPS-G18)
      const flank = (y) => (5.4 - ((y + 0.6) / 6.4) * 3.3) * Math.cos(Math.PI / 18) + 0.02;
      for (const [a, w] of [
        [0.5, 0.5],
        [2.4, 0.36],
        [4.3, 0.44],
      ]) {
        const pts = [];
        for (let j = 0; j <= 8; j++) {
          const y = 5.7 - j * 0.68,
            aa = a + Math.sin(j * 1.3 + a * 3) * 0.07;
          pts.push([Math.cos(aa) * flank(y), y, Math.sin(aa) * flank(y)]);
        }
        g.add(
          sweep(
            pts,
            4,
            (j) => [0.1, w * (1 - j * 0.07)],
            [Math.cos(a), 0, Math.sin(a)],
            (j) => {
              const k = 1 - j * 0.085;
              return [3.5 * k, 0.72 * k, 0.07 * k];
            },
          ),
          WHT,
        );
      }
    },
    { cast: true, glowAnim: 'flicker' },
  );
  def(
    'chute',
    (s, g) => {
      // what leads a fall out from the wall to where it can drop clear: a trough of its own black slag, and the lava in it.
      // (The owner, of the first, which was a plank with a line of light along it: "all these lava chutes look too thin and the
      //  lava coming down is too thin .. lava is gloppy and thick".) A body of slag nearly four units deep, narrower below; walls
      // standing over the flow each side; a thick apron under the lip. The lava in it is HEAPED, higher down its middle than at
      // its walls, as a thick thing lies. One unit wide either side of the middle (scale X), one deep (scale Y: the scenery makes
      // a wider chute deeper), one long back from the lip towards the wall (scale Z); the top of the flow's edges at y = 0.
      // (REBUILT, 12 December: it was a tapered box with two boards on it. Slag is not sawn: it is what ran over and set, in
      //  rolls and lumps, black glass with a dull skin. Now the body and each wall is lofted through seven sections from the lip
      //  back to the wall, every section a little different (the walls rise and fall, bulge out and in, their tops are ragged),
      //  the outside hung with drips that set as they ran, two ribs under it where it rests on the rock, and the inside of each
      //  wall glazed and scorched where the lava touches it.)
      const R = makeRng(91),
        J = (a) => (R() - 0.5) * 2 * a,
        N = 7,
        rings = (fn) => Array.from({ length: N }, (_, i) => ({ z: -0.02 - (i / (N - 1)) * 0.96, pts: fn(i) }));
      // the body: wide at the top, narrowing to its keel
      s.add(
        loft(
          rings(() => [
            [-1.12 + J(0.05), -0.45],
            [-1.18 + J(0.07), -1.3 + J(0.1)],
            [-0.98 + J(0.08), -2.5 + J(0.15)],
            [-0.6 + J(0.06), -3.7 + J(0.12)],
            [J(0.1), -4.05 + J(0.12)],
            [0.6 + J(0.06), -3.7 + J(0.12)],
            [0.98 + J(0.08), -2.5 + J(0.15)],
            [1.18 + J(0.07), -1.3 + J(0.1)],
            [1.12 + J(0.05), -0.45],
          ]),
        ),
        OBS,
      );
      // the walls standing over the flow either side, ragged along their tops, from the lip back to the wall
      for (const k of [-1, 1])
        s.add(
          loft(
            Array.from({ length: N }, (_, i) => {
              const z = -(i / (N - 1)) * 0.98,
                t = 1.05 + J(0.22) + (i % 2) * 0.12,
                o = 1.18 + J(0.06);
              return {
                z,
                pts: [
                  [k * 0.9, -0.6],
                  [k * (0.9 + J(0.02)), t - 0.25],
                  [k * (0.98 + J(0.04)), t],
                  [k * (o - 0.06), t - 0.1 + J(0.08)],
                  [k * (o + 0.06), 0.3 + J(0.1)],
                  [k * (o - 0.12), -0.6], // (its foot tucked inside the body's top edge, not running down level with the body's flank: zfight r12)
                ],
              };
            }),
          ),
          OBS2,
        );
      // where the lava runs against the walls: glazed and scorched (a darker skin just above its edge)
      for (const k of [-1, 1]) s.add(new BoxGeometry(0.03, 0.3, 0.98), 0x120c14, k * 0.885, 0.12, -0.5);
      // drips down the outside, set where they ran
      for (let i = 0; i < 8; i++) {
        const k = i % 2 ? 1 : -1,
          z = -0.08 - (i >> 1) * 0.24 - R() * 0.08,
          L = 0.7 + R() * 1.3,
          dr = new CylinderGeometry(0.07, 0.15, L, 5);
        // (half sunk in the flank, not lying in it: zfight r12. The bead it ends in is ON its end: it was put at a fixed
        //  0.4 below the drip's top line and hung up to a quarter of a metre clear of a short drip)
        const jx = J(0.03),
          r0 = R() * 0.6,
          x0 = k * (1.22 + jx);
        s.add(dr, OBS, x0, -0.6 - L / 2 - r0, z, 0, 0, k * 0.06);
        s.add(new SphereGeometry(0.12, 5, 3), OBS, x0 + k * Math.sin(0.06) * (L / 2), -0.6 - L - r0 + 0.03, z);
      }
      for (const k of [-1, 1]) {
        s.add(facet(new BoxGeometry(0.3, 2.2, 0.5)), OBS2, k * 0.62, -3.6, -0.55, 0, 0, k * 0.35); // (a rib under it)
        s.add(facet(new BoxGeometry(0.3, 2.0, 0.4)), OBS, k * 0.55, -3.5, -0.2, 0, 0, k * 0.3);
      }
      // (Nothing across its lip or in front of it: it had an apron there and a post at each corner, and since its length is
      //  scaled they stood out past the lip, and the lava went through them. The owner: "chute lava is clipping through the
      //  edge not flowing over it". Its floor stops short of the lip and below the flow: the lava rolls over the end of it.)
      // (the lava in it is the fall's own sheet, lying here before it goes over: `_fall`, `back`)
    },
    { glowAnim: 'flicker' },
  );
  // ── THE KINGS ── whoever had the canyon first cut their kings out of the walls at the mouth of it, forty-odd metres from chin to crown, to
  // watch who comes down. The mouths are spouts: the fire in the wall behind was led out through them. Faces +Z; feet on y = 0.
  def(
    'king',
    (s, g) => {
      // (weathered pale against the black of the wall behind: the stone they were cut from was faced, and the facing has lasted)
      // (QUALITY PASS, 12 December: every block of it had knife edges, so it read as boxes. Stone that has stood in the heat for
      //  centuries has lost its arrises: every block is now cut with its twelve edges chamfered (`cut`), in proportion to its
      //  size, and the silhouette the owner liked is unchanged. The facing is coursed, dressed stone: 'masonry' by the kit rule.)
      const cut = (w, h, d) => {
          const c = Math.min(w, h, d) * 0.14,
            oct = (W, H, k) => [
              [-W / 2 + k, -H / 2],
              [W / 2 - k, -H / 2],
              [W / 2, -H / 2 + k],
              [W / 2, H / 2 - k],
              [W / 2 - k, H / 2],
              [-W / 2 + k, H / 2],
              [-W / 2, H / 2 - k],
              [-W / 2, -H / 2 + k],
            ];
          return loft([
            { z: -d / 2, pts: oct(w - 2 * c, h - 2 * c, c * 0.4) },
            { z: -d / 2 + c, pts: oct(w, h, c) },
            { z: d / 2 - c, pts: oct(w, h, c) },
            { z: d / 2, pts: oct(w - 2 * c, h - 2 * c, c * 0.4) },
          ]);
        },
        kb = (w, h, d, x, y, z, col) => s.add(cut(w, h, d), col, x, y + h / 2, z);
      const A = OBS2,
        B = 0x6a5578,
        C = 0x8a7390,
        D = 0xb09aa8;
      // the plinth it stands on, well down into the fire, and the block of the shoulders
      kb(34, 14, 28, 0, -12, -2, A);
      kb(31, 2.2, 25, 0, 2, -2, B);
      kb(28, 2, 22, 0, 4.2, -2, C);
      for (let i = -3; i <= 3; i++) g.box(1.3, 0.5, 0.3, i * 4, 2.9, 10.56, i % 2 ? EMBER : [1.2, 0.5, 2.4]);
      // neck and jaw
      kb(17, 6, 15, 0, 6.2, -1.5, C);
      lean(s, cut(20, 9, 16), D, 0, 16, 0.6, 0.1, 0, 0);
      lean(s, cut(11, 3.4, 5), C, 0, 11.6, 8.6, 0.42, 0, 0); // chin
      // the mouth: a square throat between two heavy lips, lit from inside
      kb(13, 1.7, 3.2, 0, 14.2, 7.4, B);
      kb(14, 2, 3.4, 0, 19.4, 7.6, B);
      for (const k of [-1, 1]) kb(1.8, 3.7, 3.2, k * 5.9, 15.8, 7.4, B);
      kb(10.4, 3.6, 0.5, 0, 15.9, 6.2, 0x120c14);
      g.box(9.6, 3.2, 0.3, 0, 16, 6.5, [2.6, 0.535, 0.052]);
      // the face: a long slab, the cheeks cut back from it either side
      kb(22, 17, 16, 0, 20.4, -1.2, D);
      for (const k of [-1, 1]) {
        lean(s, cut(6, 15, 5), C, k * 9.2, 27, 6.2, 0, k * 0.5, 0);
        lean(s, cut(4.6, 6.4, 3), B, k * 7.4, 23.4, 7.6, -0.2, k * 0.34, 0);
        // the sockets: deep, black, the eye itself a slit far back in each (lit by the show, not here)
        kb(6.2, 3.6, 1, k * 5.9, 29.2, 6.4, 0x120c14);
        lean(s, cut(7.4, 1.6, 3.4), B, k * 5.9, 33.4, 7.2, 0.3, 0, -k * 0.16); // lid
        lean(s, cut(6.6, 1, 2.4), C, k * 5.9, 28.6, 7.3, -0.3, 0, 0);
        // ears: long lobes, a ring of old copper through each
        kb(2.6, 17, 7, k * 12.3, 17, -1.6, C);
        kb(2.2, 5, 5, k * 12.5, 12.4, -1.2, B);
        s.torus(2.6, 0.5, k * 13.6, 11.6, 0.6, COPPER, 0, Math.PI / 2, 6.2832, 14);
        // the bands cut across each cheek, and gold still in them
        for (let i = 0; i < 3; i++) lean(s, cut(4.4, 0.5, 0.4), GOLD, k * 8.1, 21.6 + i * 1.7, 8.75 - i * 0.12, -0.2, k * 0.34, k * 0.2);
      }
      // nose: a blade from the brow to the lip, flared at the foot
      lean(s, cut(3.4, 13.5, 4.6), D, 0, 27.6, 9.2, -0.13, 0, 0);
      lean(s, cut(5.6, 2.6, 3.4), C, 0, 22.2, 9.5, 0.1, 0, 0);
      lean(s, cut(1.2, 13, 1.2), MAUVE, 0, 28, 11.2, -0.13, 0.7854, 0);
      // the brow: one heavy bar, broken in the middle, a jewel of lava glass set where it breaks
      for (const k of [-1, 1]) lean(s, cut(12.6, 3.6, 6), B, k * 6.2, 35.6, 6.6, 0.12, 0, -k * 0.1);
      kb(4.4, 4.8, 2.6, 0, 34.2, 8.8, C);
      g.add(new CylinderGeometry(0, 1.3, 2.6, 4), TEALG, 0, 37.6, 10.2, 1.5708, 0.7854, 0);
      // the crown: three courses stepping in, a tall crest, and two blades swept back from it
      kb(26, 4.4, 19, 0, 37.4, -1.8, C);
      kb(27.4, 1, 20.4, 0, 41.8, -1.8, GOLD);
      kb(22, 5, 16.5, 0, 42.8, -2.2, D);
      kb(16.5, 5.4, 13, 0, 47.8, -2.6, C);
      kb(17.6, 0.9, 14, 0, 53.2, -2.6, GOLD);
      lean(s, cut(4.4, 13, 12), B, 0, 59, -3.2, -0.1, 0, 0);
      for (const k of [-1, 1]) {
        lean(s, cut(2, 15, 9), C, k * 6.6, 57, -4.2, -0.2, 0, -k * 0.5);
        for (let i = 0; i < 5; i++) kb(2.2, 3.2 + (i % 2) * 1.2, 2.2, k * (2.6 + i * 2.4), 42.8, 7.2, i % 2 ? C : B);
      }
      for (let i = 0; i < 5; i++) g.box(1.1, 1.1, 0.3, -8 + i * 4, 39, 7.86, i % 2 ? [1.2, 0.5, 2.4] : EMBER);
      // what the years have done: a corner off the crown, rubble round the plinth
      s.rock(4, 12, 1.4, 11.5, A, 1.4, 0.7, 1, 71, 1, 0.3, B);
      s.rock(3.2, -13.6, 1, 9.6, A, 1, 0.8, 1.3, 72, 1, 0.3, B);
      s.rock(2.6, -9.6, 54.4, 4.6, B, 1.3, 0.7, 1, 73, 1, 0.3, C);
    },
    { cast: true, glowAnim: 'throb' },
  );
  def(
    'brazier',
    (s, g) => {
      // a bowl of black iron on three legs, the fire in it real (Shows.js: its flames sit 2.8 units up). One unit: a bowl two
      // metres across. (REBUILT, 12 December: it was an open cone on three sticks. Now a smith's work: the bowl beaten to a
      // dish with its lip rolled over, three riveted straps down its outside; three legs
      // forged from bar, each curling out at the top under the bowl and in a scroll at its foot, on a pad; a ring tying them
      // half way up; a grate across the bowl, and the coals on it.)
      s.surf('iron');
      s.add(
        new LatheGeometry(
          [
            [0.001, 1.96],
            [0.45, 1.98],
            [0.76, 2.24],
            [1.0, 2.64],
            [1.06, 2.76],
            [1.0, 2.8],
            [0.93, 2.7],
            [0.7, 2.33],
            [0.001, 2.2],
          ].map(([r, y]) => new Vector2(r, y)),
          12,
        ),
        IRON,
      );
      s.add(new TorusGeometry(1.03, 0.045, 4, 16), IRON, 0, 2.77, 0, Math.PI / 2, 0, 0);
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094 + 1.047,
          c = Math.cos(a),
          sn = Math.sin(a);
        tube(s, 0x2a2430, [c * 0.48, 2.0, sn * 0.48], [c * 0.79, 2.26, sn * 0.79], 0.035, 4);
        tube(s, 0x2a2430, [c * 0.79, 2.26, sn * 0.79], [c * 1.04, 2.68, sn * 1.04], 0.035, 4);
        for (const t of [0.3, 0.7]) bolt(s, 0x2a2430, c * (0.62 + t * 0.4), 2.1 + t * 0.55, sn * (0.62 + t * 0.4), c * 0.8, -0.5, sn * 0.8, 0.03);
      }
      // the legs: from under the bowl out and down to a scroll and a pad; the ring that ties them
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094,
          c = Math.cos(a),
          sn = Math.sin(a),
          P = (r, y) => [c * r, y, sn * r];
        tube(s, IRON, P(0.42, 2.02), P(0.78, 1.72), 0.055, 6);
        tube(s, IRON, P(0.78, 1.72), P(0.92, 0.95), 0.055, 6);
        tube(s, IRON, P(0.92, 0.95), P(0.86, 0.2), 0.055, 6);
        s.add(new TorusGeometry(0.12, 0.04, 4, 8, 4.4), IRON, c * 0.96, 0.2, sn * 0.96, 0, -a + Math.PI / 2, 1.2);
        s.add(new TorusGeometry(0.1, 0.035, 4, 8, 4.0), IRON, c * 0.86, 1.86, sn * 0.86, 0, -a + Math.PI / 2, -2.2);
        s.cyl(0.1, 0.12, 0.06, c * 0.86, 0, sn * 0.86, IRON, 6);
      }
      s.add(new TorusGeometry(0.91, 0.03, 4, 18), IRON, 0, 0.95, 0, Math.PI / 2, 0, 0);
      // the grate and the coals on it
      for (let i = -2; i <= 2; i++) s.box(0.04, 0.04, 1.6 - Math.abs(i) * 0.25, i * 0.3, 2.48, 0, 0x2a2430);
      s.surf(null);
      for (let i = 0; i < 6; i++)
        s.rock(0.2 + (i % 3) * 0.05, Math.cos(i * 1.05) * (i ? 0.48 : 0), 2.58, Math.sin(i * 1.05) * (i ? 0.48 : 0), OBS, 1, 0.7, 1, 80 + i, 0, 0.3);
      g.cyl(0.86, 0.66, 0.14, 0, 2.5, 0, [4, 1.2, 0.16], 10);
    },
    { glowAnim: 'flicker' },
  );
  // ── the old bridge ──
  def(
    'bridgepier',
    (s, g) => {
      // one of the piers the three roads stood on: a tower of dressed stone out of the fire, corbelled at each of the three levels the
      // decks left it at. One unit tall to the top deck (scale Y); 9 m square at scale 1
      s.box(9, 1, 9, 0, -0.34, 0, DPLASTER);
      s.box(8, 0.94, 8, 0, 0, 0, PLASTER);
      for (const y of [0.31, 0.63, 0.94]) {
        s.box(10.6, 0.03, 10.6, 0, y, 0, DPLASTER);
        s.box(9.4, 0.02, 9.4, 0, y - 0.022, 0, 0xc8a8a0);
      }
      for (const k of [-1, 1]) {
        g.box(1.2, 0.07, 0.2, k * 2.2, 0.46, 4.06, WING);
        g.box(1.2, 0.07, 0.2, k * 2.2, 0.46, -4.06, WING);
        // a buttress up each corner, a blind arch sunk in every face of every storey, a slit of light in the top one
        for (const j of [-1, 1]) s.box(1.5, 0.94, 1.5, k * 4, 0, j * 4, DPLASTER);
        for (const [y, h] of [
          [0.04, 0.22],
          [0.35, 0.23],
          [0.67, 0.22],
        ]) {
          s.box(3.6, h, 0.3, 0, y, k * 3.96, 0x8a6a78);
          s.box(0.3, h, 3.6, k * 3.96, y, 0, 0x8a6a78);
        }
        g.box(0.5, 0.1, 0.2, 0, 0.74, k * 4.14, WING);
        g.box(0.2, 0.1, 0.5, k * 4.14, 0.74, 0, WING);
      }
      s.box(2.4, 0.06, 2.4, 0, 0.94, 0, IRON);
    },
    { cast: true },
  );
  // ── WHAT IS STRUNG ACROSS THE CANYON ──
  // Not sails pitched taut (the first ones: static, and "boring"): lines, several deep, hung with woven pennants and long
  // ribbons, all of it in the wind that blows down the canyon. Each piece is its own small prop (so none of it is stretched by
  // the span it hangs across), put along the line by `_strings`; all of them move with `stream` (SceneryBase LIFE).
  {
    // a patch of cloth in the plane z = 0, both faces, one colour
    const tri = (s, ax, ay, bx, by, cx, cy, col, z = 0) => {
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array([ax, ay, z, bx, by, z, cx, cy, z, ax, ay, z, cx, cy, z, bx, by, z]), 3));
      g.computeVertexNormals();
      s.add(g, col, 0, 0, 0);
    };
    // the weave: bands of triangles point up and point down by turns, two colours to a band, a different pair on the next
    const WEAVES = [
      [0xe8b23a, 0x1f8f96, 0xd9486a, 0xf2e6d0, 0x3a2c7a],
      [0xd9486a, 0xf2e6d0, 0x2aa6a0, 0xe86a2a, 0x5a2c86],
      [0x2aa6a0, 0xe8b23a, 0x3a2c7a, 0xd9788a, 0xf2e6d0],
    ];
    for (let v = 0; v < 3; v++) {
      const B = (s, g, far = false) => {
        // a woven pennant: hangs from y = 0. 0: a long point; 1: a banner with a swallow tail; 2: a short broad one
        const C = WEAVES[v],
          H = v === 0 ? 3.4 : v === 1 ? 5.2 : 2.2,
          W = v === 0 ? 0.9 : v === 1 ? 0.7 : 1.1,
          bands = v === 1 ? 7 : 5,
          half = (y) => (v === 1 ? W : W * (1 - (y / H) * 0.92)); // (y: how far down)
        for (let b = 0; b < bands; b++) {
          const y0 = (H * b) / bands,
            y1 = (H * (b + 1)) / bands,
            w0 = half(y0),
            w1 = half(y1),
            c1 = C[b % C.length],
            c2 = C[(b + 2) % C.length],
            m = 3;
          if (far) {
            // (far: each band one piece of cloth in the colour its weave blends to from there, where a tooth is two pixels: 90 triangles become 20)
            const A = rgb(c1),
              B2 = rgb(c2),
              mix = [(A[0] + B2[0]) / 2, (A[1] + B2[1]) / 2, (A[2] + B2[2]) / 2];
            const was = s.cur;
            s.cur = s.cur ?? surfOf(c1, s.base); // (the same surface the woven cloth has, which its colour chose)
            tri(s, -w0, -y0, w0, -y0, w1, -y1, mix);
            tri(s, -w0, -y0, w1, -y1, -w1, -y1, mix);
            s.cur = was;
            continue;
          }
          for (let k = 0; k < m; k++) {
            const f0 = k / m,
              f1 = (k + 1) / m,
              fm = (k + 0.5) / m;
            // (a tooth pointing down in one colour, and the two halves either side of it in the other)
            tri(s, -w0 + 2 * w0 * f0, -y0, -w0 + 2 * w0 * f1, -y0, -w1 + 2 * w1 * fm, -y1, c1);
            tri(s, -w0 + 2 * w0 * f0, -y0, -w1 + 2 * w1 * fm, -y1, -w1 + 2 * w1 * f0, -y1, c2);
            tri(s, -w0 + 2 * w0 * f1, -y0, -w1 + 2 * w1 * f1, -y1, -w1 + 2 * w1 * fm, -y1, c2);
          }
        }
        if (v === 1) {
          tri(s, -W, -H, 0, -H, -W, -H - 1.1, C[0]);
          tri(s, W, -H, W, -H - 1.1, 0, -H, C[0]);
        }
      };
      def('pennant_' + v, B, { anim: 'stream', reach: 520, far: (s) => B(s, null, true) });
    }
    for (let v = 0; v < 2; v++)
      def(
        'ribbon_' + v,
        (s) => {
          // a long ribbon tied to the line at the origin and streaming downwind (+Z): it turns over as it goes, so that it is never
          // edge on from anywhere, and it is banded along its length
          const C = WEAVES[v + 1],
            L = v ? 22 : 14,
            n = v ? 20 : 14,
            wd = v ? 0.42 : 0.55;
          for (let i = 0; i < n; i++) {
            const z0 = (L * i) / n,
              z1 = (L * (i + 1)) / n,
              a0 = z0 * 0.33,
              a1 = z1 * 0.33,
              y0 = -z0 * z0 * 0.006,
              y1 = -z1 * z1 * 0.006,
              g = new BufferGeometry(),
              P = [
                [-Math.cos(a0) * wd, y0 - Math.sin(a0) * wd, z0],
                [Math.cos(a0) * wd, y0 + Math.sin(a0) * wd, z0],
                [Math.cos(a1) * wd, y1 + Math.sin(a1) * wd, z1],
                [-Math.cos(a1) * wd, y1 - Math.sin(a1) * wd, z1],
              ],
              q = [];
            for (const k of [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]) q.push(...P[k]);
            g.setAttribute('position', new BufferAttribute(new Float32Array(q), 3));
            g.computeVertexNormals();
            s.add(g, C[(i >> 1) % 2 ? (i % 6 === 3 ? 4 : 1) : 0], 0, 0, 0);
          }
        },
        { anim: 'stream', reach: 560 },
      );
    // (THERE IS NO `mast` ANY MORE. It was "what a line is tied to where there is no wall for it", and the only lines it was ever put
    //  under were the market's shade lines, which have not been strung since lines of flags were forbidden low over a road
    //  (`_stringLine`): thirty-two of them stood in the market's streets holding nothing, two in the open street. The owner:
    //  "just random poles in the middle of the road here wtf". See `_bazaar`.)
    // the line itself: one unit long in X (scale it to the length of a piece). (A rope, round: it was a square bar; the colour of
    // tarred hemp, not black.)
    // (closed at its ends: where a line meets its anchor the last piece is let into the rock, and its end was seen open from below;
    //  given the grain of rope, laid hemp, not paint)
    def(
      'cord',
      (s) =>
        s
          .surf('cloth')
          .add(new CylinderGeometry(0.038, 0.038, 1, 6, 1, false), 0x3e3028, 0, -0.035, 0, 0, 0, Math.PI / 2)
          .surf(null),
      { reach: 520 },
    );
  }
  // ── the Coils: what grows in a slot, what spans it, and what died in it ──
  // (one builder for near and far, so the two cannot drift apart: the far one is the same spars from the same seeds, without
  //  their growth steps and bands and without the crust of small ones round their feet)
  const crystalClump = (s, g, k, far = false) => {
    // crystal, where the rock is hot and wet: a clump of spars, the tallest six metres, lit from inside in their upper halves
    // (violet, or the blue-green of the town's lamps). Stands on y = 0, or is laid over on its side out of a wall
    // (r17, the review of round 16, W3: "fans of bright prisms in candy colours, flat-shaded". A crystal of the deep reads as
    //  MINERAL when most of it is dark, smoky stone of its own colour, the light sits deep inside it and only its point burns:
    //  so the body darkens to its root, where it comes out of the host rock; the lit part begins at a different height in each
    //  spar (not one band across the clump), and goes from a deep, saturated glow inside to a pale, nearly white light at the
    //  point; one face of each spar catches the light far more than the rest (the bright edge), the one opposite is deepest.)
    const body = k ? 0x1d5f68 : 0x4a2672,
      deep = k ? [0.04, 0.32, 0.36] : [0.3, 0.07, 0.48],
      pale = k ? [1.5, 2.7, 2.6] : [2.3, 1.55, 2.9],
      GF = [1.3, 0.62, 0.42, 0.55, 0.88, 0.7, 1.35], // (the faces' share of the light: one bright edge, one deep face)
      B = rgb(body),
      RR = makeRng(71 + k),
      // (where the light begins in a spar: its own height, from its seed)
      split = (seed) => 0.5 + ((seed * 37) % 7) * 0.033,
      // (one spar, the lower part the dark stone of it, the upper lit from inside: two calls, one shape)
      // (`fine` only in the dark lower part: the lit upper part is drawn at every distance (it lights the canyon), so it is
      //  kept plain, the same outline from the same seed; `lit`: false for the small spars of the crust, which are dark)
      spar = (x, y, z, h, r, rx, rz, seed, fine, top = 0, glows = true) => {
        const o = { fine: fine && !far, seed, top },
          sp = split(seed);
        s.add(
          sparGeo(
            h,
            r,
            0,
            top || !glows ? h : h * sp,
            (t, f) => {
              // (dark at the root, in the rock; a little lighter up the spar; each face its own shade)
              const q = (0.38 + 0.95 * t) * (0.8 + 0.2 * FACE[f]);
              return [B[0] * q, B[1] * q, B[2] * q];
            },
            true,
            o,
          ),
          WHT,
          x,
          y,
          z,
          rx,
          0,
          rz,
        );
        if (!top && glows)
          g.add(
            sparGeo(
              h,
              r,
              h * sp,
              h,
              (t, f) => {
                const u = Math.max(0, (t - sp) / (1 - sp)),
                  m = u * u * u,
                  q = (0.55 + 0.6 * u) * GF[f];
                return [(deep[0] + (pale[0] - deep[0]) * m) * q, (deep[1] + (pale[1] - deep[1]) * m) * q, (deep[2] + (pale[2] - deep[2]) * m) * q];
              },
              false,
              { seed, fine: false, top: 0, sameAs: fine && !far },
            ),
            WHT,
            x,
            y,
            z,
            rx,
            0,
            rz,
          );
      };
    // (round 13: a druse grows out of rock, so it stands in a bed of its HOST ROCK, the canyon's basalt, broken and lumpy;
    //  the big spars come out of it, and round their feet a crust of small ones, some snapped off where something struck
    //  them. Before, six bare spars stood on the ground with nothing round their feet)
    s.surf('rock');
    s.rock(1.5, 0, -0.35, 0, BASALT[2], 1.35, 0.42, 1.2, 41 + k, far ? 0 : 1, 0.4, 0x2a2030);
    s.rock(0.8, 1.1, -0.3, -0.7, BASALT[0], 1.0, 0.5, 0.9, 43 + k, far ? 0 : 1, 0.45, 0x2a2030);
    s.rock(0.7, -1.2, -0.3, 0.6, BASALT[4], 1.0, 0.55, 1.0, 44 + k, far ? 0 : 1, 0.45, 0x2a2030);
    s.surf(null);
    let n = 0;
    // (sizes mixed, not a fan in steps: one great spar, one middling, the rest short and thick or long and thin)
    for (const [x, z, h, r, rx, rz] of [
      [0, 0, 6.2, 0.66, 0.06, -0.05],
      [0.9, 0.3, 3.4, 0.58, 0.12, -0.44],
      [-0.8, 0.5, 4.6, 0.38, 0.22, 0.46],
      [0.2, -0.9, 2.2, 0.48, -0.5, 0.1],
      [-0.5, -0.6, 3.0, 0.3, -0.42, 0.5],
      [0.7, -0.5, 1.3, 0.34, -0.3, -0.6],
    ])
      // (REBUILT, round 12, then grown properly in round 13: see `sparGeo`)
      spar(x, -0.3, z, h, r * 0.78, rx, rz, n++, true);
    // the crust round their feet: small spars splayed out of the host rock, every third one broken
    for (let i = 0; i < (far ? 0 : 9); i++) {
      const a = (i / 11) * 6.283 + RR() * 0.4,
        d = 0.9 + RR() * 0.9,
        h = 0.5 + RR() * 0.9;
      spar(
        Math.cos(a) * d,
        -0.25 - RR() * 0.1,
        Math.sin(a) * d,
        h,
        0.07 + h * 0.07,
        Math.sin(a) * (0.5 + RR() * 0.4),
        -Math.cos(a) * (0.5 + RR() * 0.4),
        20 + i,
        false,
        i % 3 === 1 ? 0.45 + RR() * 0.2 : 0,
        i % 4 === 0, // (r17: most of the crust dark, as its comment always said; a lit point here and there)
      );
    }
    // and one of the big ones snapped off low, its stump left in the bed
    spar(-0.2, -0.3, 1.0, 3.4, 0.4, 0.38, 0.12, 40, true, 0.3);
  };
  for (let k = 0; k < 2; k++)
    def('crystal_' + k, (s, g) => crystalClump(s, g, k), {
      glowAnim: 'throb',
      reach: 650,
      lights: true,
      far: (s) => crystalClump(s, new Geo(), k, true),
    });
  // (REBUILT, round 12: a black five-sided half torus with glowing sticks under it; the owner's GPU review: rock overhead "pure
  //  black shapes with no form". Now the wall's own basalt reaching across, ragged and bedded, with its fire in a crack and its
  //  drips: world/props/rockarch.js. Lit by the lake as the walls are (`lakelit`) and warmed below (`underlit`).)
  def(
    'rockarch',
    (s, g) => {
      rockarch(s, g);
      underlit(s);
    },
    { cast: true, glowAnim: 'throb', reach: 1100, lights: true, mat: 'lakelit', far: farFrom((s, g) => (rockarch(s, g), underlit(s))) },
  );
  def(
    'emberrock',
    (s, g) => {
      // rock standing in the margin of a flow of lava: three angular lumps. What makes them red hot is their material (`ember`
      // in SceneryBase's LIFE: fire in the cracks, faces glowing, hottest at the foot)
      s.rock(1.1, 0, 0.5, 0, OBS, 1, 0.85, 1, 3, 1, 0.5);
      s.rock(0.8, 1.0, 0.3, 0.5, OBS2, 1, 0.8, 1, 5, 1, 0.5);
      s.rock(0.6, -0.7, 0.2, -0.8, OBS, 1, 0.85, 1, 8, 1, 0.5);
    },
    { anim: 'ember', reach: 600 },
  );
  def(
    'emberboulder',
    (s, g) => {
      // BOULDERS at a flow's edge (the owner: "more larger and bigger clusters of rocks, more boulders, big rocks"): one five
      // metres across with four smaller against it. Black above; red hot where they stand in the heat, which is a skirt of
      // the `ember` material's doing (fire in their cracks, their lower faces glowing)
      const lump = (r, x, y, z, seed, col, sy = 0.8) => s.rock(r, x, y, z, col, 1, sy, 1, seed, 1, 0.52);
      lump(2.6, 0, 1.3, 0, 11, OBS, 0.9);
      lump(1.7, 2.9, 0.7, 1.1, 12, OBS2);
      lump(1.3, -2.4, 0.5, -1.6, 14, OBS, 0.95);
      lump(0.9, 0.8, 0.3, 2.9, 17, OBS2);
      lump(0.7, -1.6, 0.2, 2.2, 19, OBS);
    },
    { anim: 'ember', reach: 900 },
  );
  // LIT FROM BELOW (the review of 13 December: the overhangs and the rock hanging from the roofs read as black cut-outs against
  // walls that the fire lights). Baked into the colours of everything built so far in `s` (from vertex `v0`): a face that looks
  // down takes on the warm of the fire below it, the more the more squarely it looks down; a face that looks up the cool of
  // the sky over the canyon. Drawn with `lakelit` (begin(), below), which lights the rock by the lake as the walls are lit, so
  // the warmed undersides glow as the wall beside them does.
  const underlit = (s, v0 = 0, warm = 0x8a3a22, cool = 0x3a3c52, kw = 0.62, kc = 0.3) => {
    const W = rgb(warm),
      C = rgb(cool);
    for (let i = v0 * 3; i < s.c.length; i += 3) {
      const ny = s.n[i + 1],
        k = ny < 0 ? kw * Math.min(1, -ny * 1.25) : kc * Math.max(0, ny - 0.3) * 1.4,
        T = ny < 0 ? W : C;
      for (let j = 0; j < 3; j++) s.c[i + j] = s.c[i + j] * (1 - k) + T[j] * k;
    }
  };
  def(
    'hangrock',
    (s) => {
      // rock hanging from a roof of rock: origin IN the roof, all of it below that
      // (a mass of it in the roof, and the teeth that hang from it: dripstone of black glass, long and fine, a few of them
      //  broken off short, a glaze of the town's crystal in the cracks catching what light there is)
      // (the mass of it the roof's own basalt, round 12; the dripstone stays black glass)
      // (GPU review 2, DEEPS-H16: "a faceted ball with cone spikes", 304 triangles. Now the mass is four blocks of the roof's
      //  basalt, broken along its joints and finer in their surface, one sagging out of the next; and the teeth are DRIPSTONE:
      //  each grown in rings (fatter where it paused, thinner where it ran), bent a little, lumpy round, its point fine; two
      //  have dropped off short and show a broken end, and a curtain of small ones hangs along the edge of the mass.)
      s.rock(1.9, 0, -0.25, 0, BASALT[0], 1.45, 0.75, 1.2, 21, 2, 0.42, BASALT[3]);
      s.rock(1.25, 1.55, -0.55, 0.55, BASALT[2], 1, 1.0, 0.95, 22, 2, 0.45, BASALT[0]);
      s.rock(1.0, -1.45, -0.5, -0.45, BASALT[4], 1.1, 0.9, 0.9, 29, 1, 0.45);
      s.rock(0.8, 0.4, -1.2, -0.3, BASALT[1], 1.2, 0.8, 1.1, 31, 1, 0.4);
      const drip = (x, y, z, r, h, seed, broke = false) => {
        const NS = 6,
          NH = broke ? 3 : r < 0.15 ? 3 : 6,
          gm = new CylinderGeometry(r, broke ? r * 0.45 : 0.015, h, NS, NH, false),
          p = gm.attributes.position,
          rr = makeRng(seed);
        const ring = [];
        for (let k = 0; k <= NH; k++) ring.push(0.85 + rr() * 0.3);
        const lump = [];
        for (let k = 0; k < NS; k++) lump.push(0.82 + rr() * 0.36);
        const bx = (rr() - 0.5) * 0.5,
          bz = (rr() - 0.5) * 0.5;
        for (let i = 0; i < p.count; i++) {
          const X = p.getX(i),
            Y = p.getY(i),
            Z = p.getZ(i),
            t = 0.5 - Y / h, // (0 at its root, 1 at its point)
            k = Math.round((1 - t) * NH),
            a = Math.round(((Math.atan2(Z, X) + Math.PI) / (Math.PI * 2)) * NS) % NS,
            f = t < 0.02 ? 1 : ring[k] * lump[a];
          p.setXYZ(i, X * f + bx * t * t * h * 0.15, Y, Z * f + bz * t * t * h * 0.15);
        }
        gm.computeVertexNormals();
        s.add(gm, seed % 2 ? OBS : OBS2, x, y - h / 2, z);
        // (a bead of the same glass at its root, where it grows out of the rock)
        if (r > 0.15) s.rock(r * 1.25, x, y + 0.05, z, OBS2, 1, 0.6, 1, seed + 3, 0, 0.3);
      };
      for (const [x, z, r, h, seed, b] of [
        [-1.2, -0.4, 0.5, 3.4, 23],
        [0.4, 0.9, 0.42, 4.3, 24],
        [1.3, -0.7, 0.34, 2.5, 25],
        [-0.3, -1.2, 0.3, 1.0, 26, true],
        [2.1, 0.9, 0.3, 2.9, 27],
        [-1.9, 0.8, 0.26, 1.3, 28],
        [0.9, 0.1, 0.36, 0.9, 32, true],
        [-0.6, 0.5, 0.22, 2.0, 33],
      ])
        drip(x, -0.75, z, r, h, seed, !!b);
      // the curtain of little ones along the edge of the mass
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + 0.3;
        drip(Math.cos(a) * 2.2, -0.55, Math.sin(a) * 1.5, 0.09 + (i % 3) * 0.03, 0.5 + ((i * 5) % 4) * 0.3, 40 + i);
      }
      underlit(s);
    },
    { reach: 500, mat: 'lakelit' },
  );
  def(
    'hangember',
    (s) => {
      // the same under a lip that lava goes over: teeth of rock, red hot (the `ember` material: all of it is below where that cools)
      s.rock(1.3, 0, -0.4, 0, OBS, 1.2, 1.0, 1, 25, 1, 0.5);
      s.rock(0.9, 1.3, -0.9, 0.2, OBS2, 0.8, 1.8, 0.8, 26, 1, 0.5);
      s.rock(0.7, -1.1, -1.1, -0.2, OBS, 0.7, 2.0, 0.7, 27, 1, 0.5);
    },
    { anim: 'ember', reach: 600 },
  );
  def(
    'geodecrown',
    (s, g) => {
      // GEODE AS A BUILDING STONE (the owner: "all of the buildings .. look more like something from a maritime village than a
      // volcano planet .. I want us to have these people using geodes as a construction material and incorporating it into their
      // buildings .. some geode colors brought in would be good to match with the other map": Cinder Crown's geodes, and its five
      // colours). A split stone set on a roof with the crystal standing out of it. The crystal is white here: each is given its
      // colour where it is put.
      const r = makeRng(47);
      s.rock(1.5, 0, 0.1, 0, OBS, 1.3, 0.45, 1.3, 6, 1, 0.4);
      for (let i = 0; i < 6; i++) {
        const a = r() * 6.283,
          off = i ? 0.3 + r() * 0.6 : 0,
          h = i ? 1.6 + r() * 2.6 : 4.6,
          w = h * 0.13 + 0.16,
          k = 0.9 + r() * 0.6,
          x = Math.cos(a) * off,
          z = Math.sin(a) * off;
        // (THEY GIVE LIGHT: the owner, "the market has crystals on the roofs .. could they be emitting some light and acting as
        //  a light source for the market space .. true for all buildings really, if they have a crystal on the roof it should
        //  be emitting some light". Twice as bright in themselves as they were, bright enough to bloom; and each lights what
        //  is under and around it: `_crystalLights`, below.)
        // (round 12: they stood bolt upright, five-sided sticks with cones on, and from the road read as one white block. Now
        //  spars as a druse grows them: faceted, each face its own shade, brightening to the point, splayed out from the middle)
        const lean = i ? 0.25 + off * 0.45 : 0.06;
        g.add(
          aim(
            // (round 13: "plain flat WHITE prisms": 0.7..2.9 times its colour washed every one to white in the bloom, whatever
            //  colour it was put with. Now the body holds its colour and only the point blooms)
            sparGeo(
              h,
              w * 1.05,
              0,
              h,
              (t, f) => {
                const q = k * (0.38 + 1.6 * t * t * t) * FACE[f];
                return [q, q, q];
              },
              false, // (its foot is in the stone: no cap, it is drawn everywhere, every triangle counts)
              { seed: i },
            ),
            Math.cos(a) * lean,
            1,
            Math.sin(a) * lean,
          ),
          WHT,
          x,
          0.1,
          z,
        );
      }
    },
    // (`tintGlow`: the colour it is put with goes into the crystal, which is what it was made white for. Without it the tint went
    //  only into the dark rind and every crystal on every roof was drawn white: seen in the market, 12 December)
    { glowAnim: 'throb', reach: 700, lights: true, tintGlow: true },
  );
  def(
    'geodeeye',
    (s, g) => {
      // a geode cut across and set in a wall the way a window is: a ring of its dark rind, the hollow lined with crystal and lit.
      // It looks along +Z
      s.cyl(1.75, 1.75, 0.5, 0, 0, 0, OBS, 10, Math.PI / 2);
      g.cyl(1.35, 1.35, 0.6, 0, 0, 0, [0.45, 0.45, 0.45], 10, Math.PI / 2);
      for (let i = 0; i < 8; i++) g.cone(0.24, 0.7, Math.cos(i * 0.785) * 0.9, Math.sin(i * 0.785) * 0.9 - 0.35, 0.3, [1.4, 1.4, 1.4], 4);
    },
    { glowAnim: 'throb', reach: 500, lights: true, tintGlow: true }, // (the same: its crystal takes the colour it is put with)
  );
  // ── THE START (the owner: "the starting line looks boring redo the gate, stands everything .. make it much more awesome and
  //    in theme"). What was there was the Narrows': plaster stands under cloth, pink urns, pennons. This is a planet of fire and
  //    black glass, and these people build in basalt and geode: ──
  const BAS = 0x2c2834, // (basalt: between the two obsidians)
    GEO5 = [
      [2.6, 0.35, 2.1],
      [0.35, 2.1, 2.6],
      [1.5, 0.45, 2.6],
      [0.5, 2.4, 0.9],
      [2.6, 1.6, 0.3],
    ], // (the Cinder Crown's five geode colours, as light)
    // a column of basalt: six-sided, as it cools
    column = (s, r, h, x, y, z, col) => s.add(facet(new CylinderGeometry(r, r * 1.05, h, 6)), col, x, y + h / 2, z, 0, (Math.abs(x) * 0.7 + z * 0.3) % 1.04, 0),
    // a crystal standing out of something, along (nx, ny, nz): dark at its root, bright at its point
    crystal = (g, x, y, z, h, c, nx = 0, ny = 1, nz = 0) => {
      // (one spar, lit from inside: deep at its root, brightening to its point, each face its own shade: `sparGeo`. It was a
      //  five-sided stick in one colour with a cone on it)
      const w = h * 0.11 + 0.18,
        b = sparGeo(
          h,
          w * 1.1,
          0,
          h,
          (t, f) => {
            const k = (0.32 + 0.98 * t * t) * FACE[f];
            return [c[0] * k, c[1] * k, c[2] * k];
          },
          true,
          { seed: Math.round(x * 7 + y * 3 + z * 5) },
        );
      g.add(aim(b, nx, ny, nz), WHT, x, y, z);
    },
    // a bowl of fire on top of something. (The owner, of the first, which had cones of light standing in it for flames: "you
    // must make fire look like fire, small embers, smoke, flickering, particles, you cannot just do a cone".) The bowl holds a
    // bed of coals; THE FIRE IS THE SHOW'S (shows/deeps.js, from `scenery.fires`): the scenery says where each bowl is.
    // (REBUILT, 12 December: it was a plain cone of a tub. Now a bowl CARVED from one block of basalt: a foot ring, a waist,
    //  the body flaring to a thick rolled lip, hollowed inside; bound round with an iron hoop, as such a bowl is, because the
    //  heat cracks stone, its hoop held by four straps down to the foot; the coals heaped in it, glowing where they touch.)
    bowl = (s, g, x, y, z, k = 1) => {
      s.surf('rock');
      s.add(
        new LatheGeometry(
          [
            [0.001, 0],
            [1.15, 0],
            [1.2, 0.18],
            [0.92, 0.32],
            [1.3, 0.62],
            [2.05, 1.12],
            [2.42, 1.34],
            [2.38, 1.5],
            [2.1, 1.52],
            [1.6, 1.2],
            [0.001, 1.0],
          ].map(([r, h]) => new Vector2(r * k, h * k)),
          16,
        ),
        OBS,
        x,
        y,
        z,
        0,
        0,
        0,
        1,
        1,
        1,
        0x4a3a40,
      );
      // (CARVED, 13 December: two roll mouldings, at its waist and at its neck, cut in the stone; the lip blackened by the fire where it rolls over, and lit from the coals inside it: a dull red rim just under
      //  the roll; the coals heaped in it now half crusted, half alight, with the heat breaking through between them)
      s.add(new TorusGeometry(1.29 * k, 0.07 * k, 4, 16), OBS2, x, y + 0.62 * k, z, Math.PI / 2, 0, 0);
      s.add(new TorusGeometry(0.98 * k, 0.06 * k, 4, 16), OBS2, x, y + 0.34 * k, z, Math.PI / 2, 0, 0);
      g.add(new TorusGeometry(1.86 * k, 0.05 * k, 3, 16), [1.6, 0.32, 0.06], x, y + 1.42 * k, z, Math.PI / 2, 0, 0);
      s.surf('iron');
      s.add(new TorusGeometry(2.12 * k, 0.09 * k, 4, 18), IRON, x, y + 1.1 * k, z, Math.PI / 2, 0, 0);
      for (let i = 0; i < 4; i++) {
        const a = i * 1.5708 + 0.4,
          c = Math.cos(a),
          sn = Math.sin(a);
        tube(s, IRON, [x + c * 2.1 * k, y + 1.1 * k, z + sn * 2.1 * k], [x + c * 1.3 * k, y + 0.62 * k, z + sn * 1.3 * k], 0.06 * k, 4);
        tube(s, IRON, [x + c * 1.3 * k, y + 0.62 * k, z + sn * 1.3 * k], [x + c * 1.2 * k, y + 0.12 * k, z + sn * 1.2 * k], 0.06 * k, 4);
        bolt(s, IRON, x + c * 2.15 * k, y + 1.1 * k, z + sn * 2.15 * k, c, 0, sn, 0.07 * k);
      }
      s.surf(null);
      g.add(new CylinderGeometry(1.75 * k, 1.75 * k, 0.3 * k, 12), LAVA.hot, x, y + 1.24 * k, z);
      for (let i = 0; i < 6; i++)
        g.rock(
          (0.24 + (i % 2) * 0.08) * k,
          x + Math.cos(i * 1.05 + 0.45) * 0.75 * k,
          y + 1.48 * k,
          z + Math.sin(i * 1.05 + 0.45) * 0.75 * k,
          LAVA.hot,
          1,
          0.6,
          1,
          50 + i,
          0,
          0.3,
        );
      for (let i = 0; i < 7; i++)
        s.rock(
          (0.42 + (i % 3) * 0.1) * k,
          x + Math.cos(i * 0.9) * (i ? 1.15 : 0) * k,
          y + (1.42 + (i % 2) * 0.08) * k,
          z + Math.sin(i * 0.9) * (i ? 1.15 : 0) * k,
          i % 2 ? OBS : OBS2,
          1,
          0.7,
          1,
          30 + i,
          0,
          0.3,
        );
    };
  // A SEAM OF FIRE IN A COLUMN OF BASALT: a jagged crack up the face of a column of radius `r` standing at x, z, from y0 to y1, its
  // runs broken with rock between, half sunk in the faces (its crest stands a few centimetres proud of a flat of the six-sided
  // drum, and goes into the rock at the corners). Glow, hottest and widest low down; colour of its own (`sweep`).
  const seam = (g, x, z, r, y0, y1, a0, seed) => {
    const R = makeRng(seed);
    let y = y0,
      a = a0;
    while (y < y1 - 1.5) {
      const L = Math.min(y1 - y, 2.5 + R() * 5.5),
        n = Math.max(3, Math.round(L / 0.6)),
        pts = [];
      for (let j = 0; j < n; j++) {
        const yy = y + (j / (n - 1)) * L,
          aa = a + (j ? (R() - 0.5) * 0.22 : 0),
          rr = r * (1 - ((yy - y0) / (y1 - y0 + 3)) * 0.03 * 6) * 0.866 - 0.06; // (the flat of the six-sided drum, less its thickness)
        a = aa;
        pts.push([x + Math.cos(aa) * rr, yy, z + Math.sin(aa) * rr]);
      }
      const heat = 1 - (y - y0) / (y1 - y0);
      g.add(
        sweep(
          pts,
          4,
          (j) => {
            const t = j / (n - 1),
              w = (0.06 + 0.12 * heat) * Math.sin(Math.PI * Math.min(1, 0.15 + t * 0.85)) + 0.02;
            return [0.09, w * 1.6]; // (into the rock and out of it 3 cm past the flat; across, as wide as the crack is)
          },
          [Math.cos(a), 0, Math.sin(a)], // (the ring's first axis out of the column: the path runs up it, so not 'up')
          (j) => {
            const t = j / (n - 1),
              k = (0.35 + 0.65 * heat) * (0.55 + 0.45 * Math.sin(Math.PI * t));
            return [LAVA.glow[0] * k, LAVA.glow[1] * k, LAVA.glow[2] * k];
          },
        ),
        [1, 1, 1],
      );
      y += L + 0.8 + R() * 2.2; // (rock between the runs)
      a += (R() - 0.5) * 0.6;
    }
  };
  def(
    'gantry',
    (s, g) => {
      // THE FORGE GATE. Each side of the line, a stand of basalt columns as the rock itself grows them, the tallest thirty
      // metres, fire in the joints between them, a bowl of fire on the two tallest and geode crystal on others, and a basin of
      // lava at its foot. Between them an ARCH of the same columns laid end to end, fire showing between every two; hanging
      // from its crown over the line, a GEODE the size of a house, split, its crystals pointing down in the five colours; and
      // under that the lintel with the chequer on it, done in black glass and fire. Measured for a road nine metres either
      // side of its middle (the scenery scales it to the road).
      const COLS = [
        [0, 0, 1.7, 31],
        [1.9, 1.6, 1.5, 26],
        [-1.6, 1.9, 1.4, 24],
        [2.6, -1.2, 1.5, 22],
        [0.4, -2.6, 1.5, 28],
        [-2.2, -1.4, 1.4, 20],
        [3.9, 0.9, 1.3, 15],
        [4.6, -1.6, 1.3, 11],
        [-3.3, 0.6, 1.3, 14],
        [-0.8, 3.6, 1.2, 10],
        [1.6, -4.4, 1.2, 12],
        [5.7, 0.2, 1.2, 7],
        [-3.5, -2.6, 1.1, 8],
        [3, 3.2, 1.2, 9],
        [6.6, -1.8, 1.1, 4.5],
        [-1.2, -4.6, 1.1, 6],
      ];
      for (const k of [-1, 1]) {
        COLS.forEach(([dx, dz, r, h], i) => {
          const x = k * (15.6 + dx);
          column(s, r, h + 3, x, -3, dz, i % 3 === 0 ? OBS : i % 3 === 1 ? OBS2 : BAS);
          if (h > 13) seam(g, x, dz, r, 1.5, h - 2, k > 0 ? 3.1 + i * 0.9 : 0.1 - i * 0.9, 31 + i + (k > 0 ? 40 : 0)); // (a crack, not a bar: `seam`)
          if (i === 0 || i === 4) bowl(s, g, x, h, dz);
          else if (i % 3 === 1 || i === 6) crystal(g, x, h - 0.3, dz, 3 + (i % 4), GEO5[i % 5]);
        });
        s.add(new CylinderGeometry(2.7, 3.1, 1.3, 10), OBS, k * 12.9, 0.65, -5.6);
        g.add(new CylinderGeometry(2.2, 2.2, 0.3, 10), LAVA.hot, k * 12.9, 1.25, -5.6);
        s.add(new CylinderGeometry(2.7, 3.1, 1.3, 10), OBS, k * 12.9, 0.65, 5.6);
        g.add(new CylinderGeometry(2.2, 2.2, 0.3, 10), LAVA.hot, k * 12.9, 1.25, 5.6);
      }
      // the arch: two courses of columns end to end, and the fire in it
      for (let i = 0; i < 16; i++)
        for (const [z, off] of [
          [-1.35, 0],
          [1.35, 0.5],
        ]) {
          const ph = ((i + off + 0.25) / 16.5) * Math.PI,
            jut = ((i * 5 + (z > 0 ? 2 : 0)) % 4) * 0.22,
            x = Math.cos(ph) * (13.5 + jut),
            y = 17 + Math.sin(ph) * (12.5 + jut);
          s.add(
            aim(facet(new CylinderGeometry(1.65, 1.65, 3.1, 6)), -Math.sin(ph), Math.cos(ph), 0),
            (i + (z > 0 ? 1 : 0)) % 3 === 0 ? OBS2 : (i + (z > 0 ? 1 : 0)) % 3 === 1 ? OBS : BAS,
            x,
            y,
            z,
          );
          if (!off)
            g.add(aim(new CylinderGeometry(1.1, 1.1, 2.9, 6), -Math.sin(ph), Math.cos(ph), 0), LAVA.mid, Math.cos(ph) * 13.3, 17 + Math.sin(ph) * 12.3, 0);
        }
      // the geode
      s.rock(4.4, 0, 27, 0, OBS, 1.25, 0.55, 1.15, 12, 1, 0.3);
      [
        [0, 0, 7],
        [1.6, 0.6, 5.2],
        [-1.5, 0.8, 4.8],
        [0.5, -1.5, 4.4],
        [-0.8, -1.3, 5.6],
        [2.8, -0.5, 3.4],
        [-2.9, -0.2, 3.6],
        [1.2, 1.9, 3.2],
        [-1.6, 2.1, 3],
      ].forEach(([x, z, h], i) => crystal(g, x, 26.6, z, h, GEO5[i % 5], x * 0.14, -1, z * 0.14));
      // the lintel and the chequer
      s.box(24.4, 4.2, 2.8, 0, 12.2, 0, OBS);
      for (const y of [11.6, 16.4]) s.box(25.4, 0.7, 3.6, 0, y, 0, BAS);
      for (let i = 0; i < 14; i++)
        for (let j = 0; j < 2; j++) if ((i + j) % 2) for (const z of [1.42, -1.42]) g.box(1.62, 1.62, 0.16, -10.56 + i * 1.625, 12.75 + j * 1.62, z, LAVA.hot);
    },
    { glowAnim: 'fall', cast: true },
  );
  const forgestandB = (s, g) => {
    // A STAND, cut from the rock: eight tiers of basalt (the same seats as the Narrows' `ledgestand`: 44 wide, a tier 1.2 up
    // and 2.2 back), a seam of fire along its foot; behind it a wall of basalt columns like the pipes of an organ, crystal
    // on some and  and over the crowd, in place of cloth, five great SHARDS of obsidian that
    // stand out from the wall like teeth, a vein of crystal light down the under side of each. A bowl of fire on a column at
    // each end and two between.
    for (let i = 0; i < 8; i++) s.box(44, 1.2, 2.2, 0, i * 1.2, -i * 2.2, i % 2 ? OBS2 : BAS);
    s.box(45, 0.9, 1.1, 0, 0, 1.6, OBS);
    g.box(44, 0.3, 0.3, 0, 0.5, 1.08, LAVA.glow);
    for (let j = 0; j <= 20; j++) {
      const x = -22 + j * 2.2,
        h = 15 + 7 * Math.abs(Math.sin(j * 0.9)) + (j % 3) * 1.5,
        z = -18.6 - (j % 2) * 0.9;
      column(s, 1.3, h + 2, x, -2, z, j % 3 === 0 ? OBS : j % 3 === 1 ? BAS : OBS2);
      if (j % 4 === 2) crystal(g, x, h - 0.3, z, 3.2 + (j % 3), GEO5[(j >> 1) % 5]);
    }
    for (let m = 0; m < 5; m++) {
      const x = -17.6 + m * 8.8,
        len = 21 + (m % 2) * 3,
        sh = new BoxGeometry(8.4, 1.3, len),
        a = sh.attributes.position;
      // (a shard: its full width and thickness at the wall, a point at the far end)
      for (let i = 0; i < a.count; i++) if (a.getZ(i) > 0) a.setXYZ(i, a.getX(i) * 0.1, a.getY(i) * 0.3 - 0.2, a.getZ(i));
      s.add(facet(sh), m % 2 ? OBS2 : OBS, x, 20.2, -19 + len / 2 - 1, -0.3, 0, 0);
      g.add(new BoxGeometry(0.5, 0.25, len * 0.62), GEO5[m], x, 19.25, -19 + len * 0.36, -0.3, 0, 0);
      crystal(g, x + 3.4, 20.6, -18.4, 3.4, GEO5[(m + 2) % 5], 0.2, 1, 0.3);
    }
    for (const x of [-21.6, -7.2, 7.2, 21.6]) {
      column(s, 0.75, 10, x, -1, 2.6, OBS2);
      bowl(s, g, x, 9, 2.6, 0.55);
    }
  };
  // (round 14: its bolts are decals now, and twelve of it fell under the weight at which the kit gives a far version
  //  (PropDef heavyBatch): the far version is asked for by hand, the same builder with what is small from 340 m left out)
  def('forgestand', forgestandB, { cast: true, glowAnim: 'flicker', far: farFrom(forgestandB) });
  def(
    'spantower',
    (s, g) => {
      // (the Narrows' was a square tower of plaster.) The same height on the same footing: a stand of basalt columns with a bowl
      // of fire on the tallest and crystal on two others
      [
        [0, 0, 2.1, 31],
        [2.3, 1.4, 1.7, 25],
        [-2.1, 1.7, 1.6, 21],
        [1.2, -2.4, 1.7, 27],
        [-2.4, -1.5, 1.6, 17],
        [3.2, -1.2, 1.3, 12],
        [-0.4, 3.2, 1.3, 13],
      ].forEach(([x, z, r, h], i) => {
        // (each column in drums, as the rock breaks across: see `drums`. REBUILT 12 December: they were plain sticks)
        drums(s, r, h + 3, Math.max(2, Math.round(h / 6)), x, -3, z, i % 3 === 0 ? OBS : i % 3 === 1 ? OBS2 : BAS, i % 3 === 2 ? OBS : BAS, i * 0.21);
        // (a seam of the fire in the rock showing through: it was one straight glowing bar down each column, and from the road
        //  "plain dark boxes with a glowing rectangle" (the owner's GPU review, DEEPS-G7). Now a crack, as basalt cracks: jagged,
        //  wandering round the column, broken into runs with dark rock between, wider and hotter low down where the heat comes up)
        if (h > 15) seam(g, x, z, r, 1.5, h - 2, i * 1.7 + 0.4, 11 + i);
        if (!i) bowl(s, g, x, h, z);
        else if (i === 2 || i === 4) crystal(g, x, h - 0.3, z, 4, GEO5[i]);
      });
      // the iron ladder up the tallest to its bowl, on stand-offs, for whoever keeps the fire; a band round it at each stage
      s.surf('iron');
      for (const dx of [-0.32, 0.32]) tube(s, IRON, [dx, 0, -2.35], [dx, 30.2, -2.35], 0.04, 5);
      for (let y = 0.6; y < 30; y += 0.6) s.box(0.64, 0.05, 0.05, 0, y, -2.35, IRON);
      for (let y = 4; y < 30; y += 6.5) {
        s.box(0.08, 0.08, 0.3, -0.32, y, -2.2, IRON);
        s.box(0.08, 0.08, 0.3, 0.32, y, -2.2, IRON);
        s.add(new TorusGeometry(2.2, 0.07, 4, 12), IRON, 0, y, 0, Math.PI / 2, 0, 0);
      }
      s.surf(null);
      // what has come off it, lying round its foot
      for (let i = 0; i < 5; i++) {
        const a = i * 1.3 + 0.4;
        s.add(facet(new CylinderGeometry(0.9, 0.95, 1.6 + (i % 2), 6)), i % 2 ? OBS2 : BAS, Math.cos(a) * 5.2, 0.2, Math.sin(a) * 5.2, 1.3 + i * 0.2, a, 0.2);
      }
    },
    { glowAnim: 'flicker', cast: true },
  );
  def(
    'whirligig',
    (s, g) => {
      // (The Narrows' is four vanes of cloth turning in the wind. The owner: "these spinning things are silly the theme of the map
      //  is not wind do something cooler".) Here: a GEODE ORRERY. A stele of basalt with a split geode on its head and a crystal
      // standing out of that; and round it, in the air, five shards of the same crystal that go round it slowly, each at its own
      // height, in the five colours. (What holds them up is what makes them glow: the whole thing turns, and they throb.)
      column(s, 0.62, 6.4, 0, -1, 0, OBS2);
      s.add(facet(new CylinderGeometry(0.95, 1.1, 0.7, 6)), OBS, 0, 0.35, 0);
      s.add(new CylinderGeometry(0.98, 0.98, 0.32, 10), IRON, 0, 5.55, 0); // (the collar the arms come out of)
      s.add(new CylinderGeometry(0.7, 0.7, 0.2, 8), IRON, 0, 4.5, 0); // (and the one the braces come from)
      s.rock(1.35, 0, 6, 0, OBS, 1, 0.75, 1, 51, 1, 0.3);
      crystal(g, 0, 6.2, 0, 3.4, GEO5[0]);
      crystal(g, 0.4, 6.2, 0.3, 2, GEO5[2], 0.4, 1, 0.2);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.2566,
          x = Math.cos(a) * 2.9,
          z = Math.sin(a) * 2.9,
          y = 6.6 + ((i * 3) % 5) * 0.55,
          h = 1.5 + (i % 3) * 0.45;
        // (GPU review 2, DEEPS-H18: the shards "look detached, floating beside the top of the column". An orrery carries its
        //  bodies on arms: each shard is held now in a cradle of iron at the end of an arm out of a collar round the geode's
        //  foot, braced from under; the whole of it turns, arms and all.)
        tube(s, IRON, [Math.cos(a) * 0.9, 5.55, Math.sin(a) * 0.9], [x * 0.98, y - 0.12, z * 0.98], 0.06, 5, true);
        tube(s, IRON, [Math.cos(a) * 0.6, 4.6, Math.sin(a) * 0.6], [x * 0.62, 5.55 + (y - 5.67) * 0.62, z * 0.62], 0.04, 5, true);
        s.add(new TorusGeometry(0.22, 0.04, 4, 8), IRON, x, y - 0.12, z, Math.PI / 2, 0, 0);
        // (a shard with a point at each end, leaning the way it goes)
        crystal(g, x, y, z, h, GEO5[i], -Math.sin(a) * 0.35, 1, Math.cos(a) * 0.35);
        crystal(g, x, y, z, h * 0.55, GEO5[i], Math.sin(a) * 0.35, -1, -Math.cos(a) * 0.35);
      }
    },
    { anim: 'yaw:0.45', glowAnim: 'throb' },
  );
  def(
    'basaltpier',
    (s, g) => {
      // a tower of the rock itself: seven columns of basalt out of the fire, the tallest one unit tall (scale Y), fire in the
      // joints between them. Nine metres through at scale 1. (What the Great Wheel's rollers stand on: they stood on the old
      // bridge's piers, dressed pale stone, and the owner: "the pillars are the older style but we did a new aesthetic".)
      [
        [0, 0, 2.6, 1],
        [2.9, 1.6, 2.1, 0.86],
        [-2.7, 2, 2, 0.78],
        [1.4, -3, 2.1, 0.92],
        [-3, -1.7, 2, 0.7],
        [3.9, -1.6, 1.6, 0.6],
        [-0.6, 3.9, 1.6, 0.64],
      ].forEach(([x, z, r, h], i) => {
        column(s, r, h, x, 0, z, i % 3 === 0 ? OBS : i % 3 === 1 ? OBS2 : BAS);
        // THE FIRE IN IT (round 12, the owner's GPU review, DEEPS-G10: "the pillars either side carry thin vertical glowing yellow
        // bars, which read as flat glowing strips". It was one glowing box down each column, and the tower is stretched sixty to
        // ninety metres tall where it stands: a bar of light the height of a cliff.) Now a crack in a flat of each column, in
        // broken runs with rock between, wandering a hand's breadth either way as it climbs, widest and hottest low down: a ribbon
        // lying on the face 3 cm proud of it, its width across the face (in metres, which the tower's stretch does not touch).
        const ry = (Math.abs(x) * 0.7 + z * 0.3) % 1.04,
          fa = Math.PI / 6, // (the middle of a flat of the six-sided drum, in its own frame)
          ox = Math.sin(fa) * Math.cos(ry) + Math.cos(fa) * Math.sin(ry),
          oz = -Math.sin(fa) * Math.sin(ry) + Math.cos(fa) * Math.cos(ry),
          tx = oz,
          tz = -ox,
          R = makeRng(61 + i * 7),
          P = [],
          C = [],
          I = [];
        let y = h * 0.03;
        while (y < h * 0.9) {
          const L = Math.min(h * 0.93 - y, h * (0.07 + R() * 0.14)),
            n = 9,
            b = P.length / 3;
          let off = (R() - 0.5) * r * 0.5;
          for (let j = 0; j < n; j++) {
            const yy = y + (j / (n - 1)) * L,
              heat = 1 - yy / h,
              w = (0.05 + 0.13 * heat) * Math.sin(Math.PI * (0.12 + 0.76 * (j / (n - 1)))) + 0.015,
              rr = r * 0.866 * (1 + 0.025 * (1 - yy / h)) + 0.03;
            off = Math.max(-r * 0.4, Math.min(r * 0.4, off + (j ? (R() - 0.5) * 0.24 : 0)));
            const cx = x + ox * rr + tx * off,
              cz = z + oz * rr + tz * off,
              k = (0.35 + 0.65 * heat) * (0.5 + 0.5 * Math.sin(Math.PI * (j / (n - 1))));
            P.push(cx - tx * w, yy, cz - tz * w, cx + tx * w, yy, cz + tz * w);
            for (let e = 0; e < 2; e++) C.push(LAVA.glow[0] * k, LAVA.glow[1] * k, LAVA.glow[2] * k);
            if (j) {
              const a = b + (j - 1) * 2;
              I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); // (facing out of the column)
            }
          }
          const geo = new BufferGeometry();
          geo.setAttribute('position', new BufferAttribute(new Float32Array(P.splice(0)), 3));
          geo.setAttribute('color', new BufferAttribute(new Float32Array(C.splice(0)), 3));
          geo.setIndex(I.splice(0).map((v) => v - b));
          geo.computeVertexNormals();
          g.add(geo, [1, 1, 1]);
          y += L + h * (0.02 + R() * 0.06); // (rock between the runs)
        }
      });
    },
    { glowAnim: 'throb', cast: true },
  );
  def('firebowl', (s, g) => bowl(s, g, 0, 0, 0, 1), { glowAnim: 'flicker' });
  // ── THE ORGANISERS' LIGHTS (the owner: "we could have some additional spotlights in the canyon .. casting diagonal light
  //    illuminating some of the track and opposing walls just to add some contrast, it'd be nice if we could see the soft
  //    lightbeams in the air while driving .. they could have physical props as if the race organizers installed spotlights") ──
  const floodrigNear = (s, g) => {
    // a rig bolted to the canyon wall (the wall is behind it, at −Z): a plate against the rock, two beams out from it braced
    // from below, a deck with a hazard edge, the generator and its cable drum on the deck, and a mast at the outer end that
    // its lamp is on (`floodhead`, put on by the scenery at 0, 5.2, 7.6, looking where its beam goes)
    // (REBUILT, 12 December: it was eleven boxes. Now what a contractor would bolt to a cliff: a fabricated back plate with
    //  its edge flange, ribs and anchor bolts, set off the rock on four stand-offs; two I-beams cantilevered out of it on
    //  end plates, each held up by a tube strut from a lug low on the plate; a deck of grating in a channel frame with a
    //  kick plate and a hand rail round its three open sides; a generator on a skid with its louvres, exhaust, fuel cap and
    //  a lit panel; a cable drum on its A-frames with the cable wound on it and run across the deck to the mast; the mast
    //  on a base flange with gussets and a pan bearing on its head, which the lamp's yoke (`floodyoke`) turns on.)
    const STEEL = 0x2b2a33,
      DST = 0x1e1d24,
      HAZ = 0xe2b21c,
      BLK = 0x18161c,
      CABLE = 0x121014;
    // the back plate, its flange, ribs, bolts; the stand-offs into the rock behind it
    s.box(4.4, 5.4, 0.3, 0, -1.8, 0.25, STEEL);
    for (const k of [-1, 1]) {
      s.box(0.14, 5.4, 0.5, k * 2.13, -1.8, 0.5, DST);
      s.box(4.4, 0.14, 0.5, 0, k > 0 ? 3.46 : -1.8, 0.5, DST);
    }
    for (const x of [-0.8, 0.8]) s.box(0.12, 5.1, 0.4, x, -1.65, 0.6, DST);
    for (const x of [-1.85, -1.2, 1.2, 1.85]) for (const y of [-1.3, 0.6, 2.9]) bolt(s, 0x55525c, x, y, 0.4, 0, 0, 1, 0.07);
    for (const x of [-1.7, 1.7]) for (const y of [-1.2, 3.0]) s.box(0.36, 0.36, 1.9, x, y - 0.18, -0.85, DST);
    // the cantilevers, their end plates, the struts under them and the lugs the struts are pinned to
    for (const k of [-1, 1]) {
      ibeam(s, STEEL, k * 1.6, 2.0, 0.4, 8.6, 0.55, 0.42);
      s.box(0.7, 0.9, 0.06, k * 1.6, 1.3, 0.43, DST);
      for (const y of [1.45, 1.95]) for (const d of [-0.22, 0.22]) bolt(s, 0x55525c, k * 1.6 + d, y, 0.46, 0, 0, 1, 0.045);
      s.box(0.08, 0.46, 0.5, k * 1.6, -1.55, 0.6, DST);
      tube(s, STEEL, [k * 1.6, -1.3, 0.75], [k * 1.6, 1.42, 6.1], 0.13, 8);
      s.box(0.08, 0.36, 0.5, k * 1.6, 1.12, 6.0, DST);
      s.add(new CylinderGeometry(0.07, 0.07, 0.22, 6), 0x55525c, k * 1.6, -1.3, 0.78, 0, 0, Math.PI / 2);
    }
    // the deck: a channel frame, grating, the kick plate in hazard stripes, the hand rail
    s.box(4.8, 0.2, 0.14, 0, 2.0, 3.85, DST);
    s.box(4.8, 0.2, 0.14, 0, 2.0, 8.35, DST);
    for (const k of [-1, 1]) s.box(0.14, 0.2, 4.6, k * 2.33, 2.0, 6.1, DST);
    s.box(4.6, 0.05, 4.4, 0, 2.12, 6.1, STEEL);
    for (let i = 0; i < 14; i++) s.box(0.04, 0.05, 4.4, -2.1 + i * 0.32, 2.16, 6.1, DST);
    s.surf('paint');
    for (let i = 0; i < 8; i++) s.box(0.6, 0.3, 0.05, -2.1 + i * 0.6, 2.2, 8.44, i % 2 ? HAZ : BLK);
    for (const k of [-1, 1]) for (let i = 0; i < 7; i++) s.box(0.05, 0.3, 0.62, k * 2.42, 2.2, 4.2 + i * 0.62, i % 2 ? HAZ : BLK);
    s.surf(null);
    // (the rail stands just inside the kick plates, on the channel, clear of them: it went through them and its posts' faces
    //  came out level with the plates' outer faces, fighting: zfight r12)
    for (const [x, z] of [
      [-2.33, 3.95],
      [2.33, 3.95],
      [-2.33, 6.1],
      [2.33, 6.1],
      [-2.33, 8.34],
      [2.33, 8.34],
      [0, 8.34],
    ])
      tube(s, HAZ, [x, 2.2, z], [x, 3.35, z], 0.04, 6);
    for (const y of [2.8, 3.35]) {
      tube(s, HAZ, [-2.33, y, 8.34], [2.33, y, 8.34], 0.035, 6);
      for (const k of [-1, 1]) tube(s, HAZ, [k * 2.33, y, 3.95], [k * 2.33, y, 8.34], 0.035, 6);
    }
    // the generator: a skid, a housing with louvres, a door, its exhaust and rain cap, the fuel cap, a panel with lamps
    s.box(1.9, 0.14, 1.5, -1.3, 2.17, 5, DST);
    s.surf('paint');
    s.box(1.7, 1.25, 1.3, -1.3, 2.31, 5, HAZ);
    s.box(1.76, 0.12, 1.36, -1.3, 3.56, 5, BLK);
    s.surf(null);
    for (let i = 0; i < 6; i++) s.box(0.04, 0.07, 0.9, -0.43, 2.55 + i * 0.13, 5, BLK);
    for (let i = 0; i < 5; i++) s.box(1.0, 0.07, 0.04, -1.45, 2.58 + i * 0.14, 5.66, BLK);
    s.box(0.05, 0.9, 0.04, -2.15, 2.45, 5.66, BLK);
    s.box(0.18, 0.05, 0.05, -1.95, 2.95, 5.68, 0x8a8790);
    tube(s, 0x55525c, [-1.7, 3.68, 4.7], [-1.7, 4.5, 4.7], 0.08, 8, true);
    s.add(new CylinderGeometry(0.14, 0.14, 0.03, 8), 0x55525c, -1.7, 4.56, 4.75, 0.5, 0, 0);
    s.cyl(0.1, 0.1, 0.1, -0.8, 3.62, 4.6, 0x8a8790, 8);
    s.box(0.5, 0.42, 0.1, -0.85, 2.85, 5.68, DST);
    g.box(0.08, 0.08, 0.04, -0.98, 3.12, 5.74, [0.3, 3.4, 0.6]);
    g.box(0.08, 0.08, 0.04, -0.82, 3.12, 5.74, [3.6, 2.2, 0.3]);
    // the cable drum: two A-frames, the axle, flanges, the cable wound on it; and the cable over the deck to the mast and
    // from the generator down the plate to where the power comes in
    for (const x of [0.75, 2.05]) {
      tube(s, STEEL, [x, 2.15, 4.4], [x, 3.1, 4.9], 0.05, 6);
      tube(s, STEEL, [x, 2.15, 5.4], [x, 3.1, 4.9], 0.05, 6);
    }
    s.add(new CylinderGeometry(0.06, 0.06, 1.5, 6), 0x55525c, 1.4, 3.1, 4.9, 0, 0, Math.PI / 2);
    for (const x of [0.85, 1.95]) s.add(new CylinderGeometry(0.72, 0.72, 0.05, 14), STEEL, x, 3.1, 4.9, 0, 0, Math.PI / 2);
    s.add(new CylinderGeometry(0.52, 0.52, 1.05, 14), CABLE, 1.4, 3.1, 4.9, 0, 0, Math.PI / 2);
    tube(s, CABLE, [1.4, 2.6, 5.2], [1.0, 2.2, 6.4], 0.05, 5);
    tube(s, CABLE, [1.0, 2.2, 6.4], [0.25, 2.2, 7.4], 0.05, 5);
    tube(s, CABLE, [-0.6, 2.5, 5.2], [-0.2, 2.2, 6.6], 0.05, 5);
    tube(s, CABLE, [-0.2, 2.2, 6.6], [-0.2, 2.2, 7.5], 0.05, 5);
    tube(s, CABLE, [-1.3, 2.4, 4.3], [-1.3, 2.2, 0.5], 0.05, 5);
    tube(s, CABLE, [-1.3, 2.05, 0.45], [-1.3, -1.6, 0.45], 0.05, 5);
    s.box(0.5, 0.6, 0.22, -1.3, -1.6, 0.4, DST);
    // the mast: base flange, gussets, the tube, the pan bearing on its head
    s.cyl(0.55, 0.55, 0.06, 0, 2.17, 7.6, STEEL, 10);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.5708 + 0.785;
      bolt(s, 0x55525c, Math.cos(a) * 0.42, 2.23, 7.6 + Math.sin(a) * 0.42, 0, 1, 0, 0.04);
      s.add(new BoxGeometry(0.04, 0.4, 0.32), STEEL, Math.cos(a + 0.785) * 0.34, 2.43, 7.6 + Math.sin(a + 0.785) * 0.34, 0, -(a + 0.785), 0);
    }
    s.cyl(0.2, 0.22, 1.12, 0, 2.23, 7.6, STEEL, 10);
    s.cyl(0.3, 0.3, 0.1, 0, 3.25, 7.6, DST, 10);
    s.cyl(0.36, 0.36, 0.12, 0, 3.33, 7.6, 0x55525c, 12);
    // the red lamp on the corner, on its own post, in a guard
    tube(s, HAZ, [-2.2, 2.2, 8.2], [-2.2, 3.5, 8.2], 0.04, 6);
    caged(s, g, BLK, -2.2, 3.5, 8.2, 0.12, 0.34, [3.2, 0.3, 0.2]);
  };
  def('floodrig', floodrigNear, {
    reach: 900,
    // (far: the same builder, what cannot be seen from there left out: `farFrom`)
    far: farFrom(floodrigNear),
  });
  def(
    'floodyoke',
    (s) => {
      // the fork a floodlamp tilts in: turned to the way its lamp looks and no more (it stands upright, whatever the lamp is
      // tilted to), its pivot at the origin, its foot on the pan bearing of `floodrig`'s mast 1.75 m below. The lamp's
      // trunnions go into the bearings at the top of its arms.
      const STEEL = 0x2b2a33,
        DST = 0x1e1d24;
      s.cyl(0.4, 0.4, 0.1, 0, -1.75, 0, DST, 12);
      s.box(3.2, 0.24, 0.42, 0, -1.65, 0, STEEL);
      s.box(1.2, 0.1, 0.5, 0, -1.43, 0, DST);
      for (const k of [-1, 1]) {
        s.box(0.2, 1.75, 0.42, k * 1.48, -1.65, 0, STEEL);
        s.add(new BoxGeometry(0.05, 0.5, 0.38), DST, k * 1.3, -1.25, 0, 0, 0, k * 0.8);
        s.add(new CylinderGeometry(0.24, 0.24, 0.26, 10), DST, k * 1.5, 0, 0, 0, 0, Math.PI / 2);
        s.add(new CylinderGeometry(0.1, 0.1, 0.1, 6), 0x55525c, k * 1.66, 0, 0, 0, 0, Math.PI / 2);
      }
      // the tilt lock: a handwheel on a screw by the right bearing
      s.add(new TorusGeometry(0.16, 0.025, 4, 10), 0x8a8790, 1.72, -0.32, 0, 0, Math.PI / 2, 0);
      s.add(new CylinderGeometry(0.025, 0.025, 0.2, 5), 0x8a8790, 1.64, -0.32, 0, 0, 0, Math.PI / 2);
      // the cable up the left arm into the lamp
      s.add(new CylinderGeometry(0.04, 0.04, 1.5, 5, 1, true), 0x121014, -1.62, -0.95, -0.12);
    },
    { reach: 900 },
  );
  const floodheadNear = (s, g) => {
    // one lamp: a drum the size of a car on a yoke, looking along +Z, a hazard band round its rim, and the lens
    // (REBUILT, 12 December: a can and a disc. Now a lamp: the trunnions it tilts on (in `floodyoke`), a body that tapers to
    // a back finned for the heat, the ballast box and cable gland on its back, a carrying handle, the front bezel in hazard
    // yellow with its bolts, a reflector ring inside the glass, a guard of bars over the lens, and two barn doors hinged
    // top and bottom to cut the beam.)
    const STEEL = 0x2b2a33,
      DST = 0x1e1d24,
      HAZ = 0xe2b21c;
    s.add(
      new LatheGeometry(
        [
          [0.001, -0.42],
          [0.55, -0.42],
          [0.8, -0.3],
          [0.98, 0.1],
          [1.12, 0.9],
          [1.15, 1.32],
        ].map(([r, y]) => new Vector2(r, y)),
        16,
      ),
      STEEL,
      0,
      0,
      0,
      Math.PI / 2,
    );
    for (let i = 0; i < 5; i++) s.add(new TorusGeometry(0.88 + i * 0.035, 0.04, 4, 16), DST, 0, 0, -0.12 + i * 0.13);
    for (const k of [-1, 1]) s.add(new CylinderGeometry(0.12, 0.12, 0.42, 8), 0x55525c, k * 1.22, 0, 0, 0, 0, Math.PI / 2);
    s.box(0.9, 0.5, 0.6, 0, 0.62, -0.55, DST);
    s.add(new CylinderGeometry(0.08, 0.1, 0.22, 6), 0x55525c, -0.6, 0, -0.5, Math.PI / 2);
    for (const k of [-1, 1]) s.add(new BoxGeometry(0.06, 0.32, 0.06), 0x55525c, k * 0.42, 1.2, 0.5);
    s.box(0.9, 0.06, 0.06, 0, 1.38, 0.5, 0x55525c);
    s.surf('paint');
    s.add(new CylinderGeometry(1.26, 1.24, 0.34, 18, 1, true), HAZ, 0, 0, 1.45, Math.PI / 2);
    s.add(new TorusGeometry(1.18, 0.08, 4, 18), HAZ, 0, 0, 1.62);
    s.surf(null);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.2832 + 0.39;
      bolt(s, 0x55525c, Math.cos(a) * 1.18, Math.sin(a) * 1.18, 1.66, 0, 0, 1, 0.04);
    }
    s.add(new CylinderGeometry(1.1, 0.82, 0.1, 18, 1, true), 0xb8b4bc, 0, 0, 1.55, Math.PI / 2);
    g.add(new CylinderGeometry(1.02, 1.02, 0.08, 16), [7, 5, 2.8], 0, 0, 1.6, Math.PI / 2);
    for (const x of [-0.5, 0, 0.5]) s.box(0.04, 2.0 - Math.abs(x) * 0.6, 0.04, x, -(2.0 - Math.abs(x) * 0.6) / 2, 1.72, DST);
    s.box(2.04, 0.04, 0.04, 0, -0.02, 1.72, DST);
    // the barn doors, top and bottom, open
    for (const k of [-1, 1]) {
      s.add(new BoxGeometry(1.5, 0.05, 0.9), DST, 0, k * (1.22 + 0.45 * Math.sin(0.5)), 1.66 + 0.45 * Math.cos(0.5), k * -0.5, 0, 0);
      s.add(new CylinderGeometry(0.035, 0.035, 1.5, 5), 0x55525c, 0, k * 1.22, 1.66, 0, 0, Math.PI / 2);
    }
  };
  def('floodhead', floodheadNear, {
    reach: 900,
    // (far: the same builder, what cannot be seen from there left out: `farFrom`)
    // (and the guard bars over the lens, dark on the light, are kept however thin: they show against it)
    far: farFrom(floodheadNear, { thin: 0.3 }),
  });
  // GLASS TUBE, BENT (what every neon sign here is made of: the big one over the road to the market, and the shops' own).
  // `g` is the glowing half of a prop; `zf()` is how far in front of the board the tubes stand; `seg` the length of tube
  // between rings (shorter for a small sign).
  const neonKit = (g, zf, seg = 0.5, round = 6, lean = false) => {
    // (`lean`: a short piece of tube is three lengths and not six, and its ends are capped with four sides and not six: for the
    //  shop signs, whose letters are dozens of short pieces; light, so only the line of the tube shows)
    // one smooth length of tube through these places
    const neon = (pts, col, r = 0.26, closed = false) => {
        const curve = new CatmullRomCurve3(
          pts.map(([x, y]) => new Vector3(x, y, zf())),
          closed,
          'centripetal',
        );
        g.add(new TubeGeometry(curve, Math.max(lean ? 3 : 6, Math.round(curve.getLength() / seg)), r, round, closed), col);
        if (!closed) for (const e of [pts[0], pts[pts.length - 1]]) g.add(new SphereGeometry(r, lean ? 4 : 6, lean ? 2 : 4), col, e[0], e[1], zf());
      },
      // straight runs, each corner turned on a radius: the places a tube like that passes through
      bend = (P, rad) => {
        const out = [P[0]];
        for (let i = 1; i < P.length - 1; i++) {
          const a = P[i - 1],
            b = P[i],
            c = P[i + 1],
            la = Math.hypot(a[0] - b[0], a[1] - b[1]),
            lc = Math.hypot(c[0] - b[0], c[1] - b[1]),
            r = Math.min(rad, la * 0.45, lc * 0.45),
            p0 = [b[0] + ((a[0] - b[0]) / la) * r, b[1] + ((a[1] - b[1]) / la) * r],
            p1 = [b[0] + ((c[0] - b[0]) / lc) * r, b[1] + ((c[1] - b[1]) / lc) * r];
          // (the run up to the corner, pinned straight; then round it)
          out.push([(out[out.length - 1][0] + p0[0]) / 2, (out[out.length - 1][1] + p0[1]) / 2], p0);
          for (const t of [0.3, 0.5, 0.7])
            out.push([(1 - t) * (1 - t) * p0[0] + 2 * t * (1 - t) * b[0] + t * t * p1[0], (1 - t) * (1 - t) * p0[1] + 2 * t * (1 - t) * b[1] + t * t * p1[1]]);
          out.push(p1);
        }
        const z = P[P.length - 1],
          y = out[out.length - 1];
        out.push([(y[0] + z[0]) / 2, (y[1] + z[1]) / 2], z);
        return out;
      },
      bent = (P, col, r, rad = 0.5) => neon(bend(P, rad), col, r),
      ring = (cx, cy, rx, ry, col, r, n = 12) =>
        neon(
          Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * 6.2832) * rx, cy + Math.sin((i / n) * 6.2832) * ry]),
          col,
          r,
          true,
        ),
      arc = (cx, cy, rx, ry, a0, a1, col, r, n = 7) =>
        neon(
          Array.from({ length: n }, (_, i) => [cx + Math.cos(a0 + ((a1 - a0) * i) / (n - 1)) * rx, cy + Math.sin(a0 + ((a1 - a0) * i) / (n - 1)) * ry]),
          col,
          r,
        ),
      // THE ALPHABET: ten letters, each in a cell one wide and one high; `at` puts a place in the cell on the board
      LETTER = [
        (at, c, r) => (neon([at(0, 1), at(0, 0.3), at(0.45, 0), at(1, 0.3)], c, r), ring(...at(0.85, 0.85), r * 1.5, r * 1.5, c, r * 0.8, 8)),
        (at, c, r, w, h) => (ring(...at(0.5, 0.72), 0.3 * w, 0.26 * h, c, r), neon([at(0.5, 0.44), at(0.5, 0)], c, r)),
        (at, c, r, w) => bent([at(0, 1), at(1, 1), at(0, 0), at(1, 0)], c, r, 0.18 * w),
        (at, c, r) => neon([at(0, 0.15), at(0.25, 0.92), at(0.5, 0.3), at(0.75, 0.92), at(1, 0.15)], c, r),
        (at, c, r) => (neon([at(0, 0), at(0, 0.68), at(0.5, 1), at(1, 0.68), at(1, 0)], c, r), neon([at(0.28, 0.36), at(0.72, 0.36)], c, r)),
        (at, c, r) =>
          neon(
            Array.from({ length: 12 }, (_, i) => at(0.5 + Math.cos(i * 0.72) * (0.5 - i * 0.036), 0.5 + Math.sin(i * 0.72) * (0.5 - i * 0.036))),
            c,
            r,
          ),
        (at, c, r, w) => (bent([at(0, 1), at(0, 0.55), at(1, 0.55), at(1, 1)], c, r, 0.2 * w), neon([at(0.5, 0.55), at(0.5, 0)], c, r)),
        (at, c, r, w, h) => (ring(...at(0.5, 0.5), 0.5 * w, 0.3 * h, c, r), ring(...at(0.5, 0.5), 0.1 * w, 0.1 * w, c, r * 0.8, 8)),
        (at, c, r, w) => bent([at(0.75, 1), at(0.15, 0.52), at(0.85, 0.48), at(0.25, 0)], c, r, 0.12 * w),
        (at, c, r) => (neon([at(0.1, 1), at(0.45, 0.5), at(0.1, 0)], c, r), neon([at(0.9, 1), at(0.55, 0.5), at(0.9, 0)], c, r)),
      ],
      write = (x, y, w, h, gap, word, col, r, flip = 1) =>
        word.forEach((k, i) => LETTER[k]((u, v) => [x + flip * (i * (w + gap) + u * w), y + v * h], col, r, w, h));
    return { neon, bend, bent, ring, arc, LETTER, write };
  };
  // THE SHOPS' OWN SIGNS (the owner: "can we make some slightly smaller signs hovering above some of the shops .. that are
  // also alien and advertising various things, so alien language, same neon aesthetic .. invent some fun logos for different
  // business types but try to not use normal things .. an alien vegetable, or an alien animal, maybe shoes .. each sign should
  // have a multi-hue single color design so once we add a bunch of signs there is a sea of color"). Eight trades, each a board
  // ten metres by six and a half with its mark in bent tube and two lines of the market's writing, and each made three times,
  // in three colours: TWENTY-FOUR signs, every one of them all one colour in three shades of it (the mark, the writing, the border).
  // Each rides on a lifter with a ring of light under it, and bobs (`bob`): what holds it up, and that it is held.
  {
    const hue = (h, v) => {
        const f = (n) => {
          const k = (n + (((h % 1) + 1) % 1) * 6) % 6;
          return v * (1 - Math.max(0, Math.min(k, 4 - k, 1)) * 0.96);
        };
        return [f(5), f(3), f(1)];
      },
      S = 2.2,
      P = (u, v) => [-2.45 + u * S, 0.05 + v * S],
      SHOPS = [
        {
          // GREENGROCER: a root with a face on it and three fronds that curl over
          w: [3, 7, 1, 5],
          w2: [9, 0, 4, 2, 6],
          draw: (L, O, A, C, R, r) => {
            L(
              [
                [0, -0.7],
                [0.48, -0.4],
                [0.6, 0.05],
                [0.3, 0.42],
                [0, 0.5],
                [-0.3, 0.42],
                [-0.6, 0.05],
                [-0.48, -0.4],
              ],
              C[0],
              R,
              true,
            );
            L(
              [
                [0, -0.7],
                [0.07, -0.86],
                [-0.05, -0.98],
              ],
              C[2],
              r,
            );
            for (const k of [-1, 1])
              L(
                [
                  [k * 0.13, 0.5],
                  [k * 0.4, 0.78],
                  [k * 0.66, 0.95],
                  [k * 0.84, 0.82],
                  [k * 0.7, 0.66],
                ],
                C[1],
                r,
              );
            L(
              [
                [0, 0.5],
                [0, 0.8],
                [0.1, 0.98],
                [0.22, 0.9],
              ],
              C[1],
              r,
            );
            for (const k of [-1, 1]) O(k * 0.2, 0.05, 0.12, 0.15, C[1], r, 8);
            A(0, -0.2, 0.22, 0.13, 3.5, 5.9, C[2], r);
          },
        },
        {
          // LIVESTOCK: six legs, a long neck, two tails, eyes on stalks
          w: [9, 0, 4],
          w2: [5, 5, 2, 8],
          draw: (L, O, A, C, R, r) => {
            L(
              [
                [-0.75, -0.1],
                [-0.45, 0.2],
                [0.15, 0.22],
                [0.5, 0.02],
                [0.62, 0.4],
                [0.55, 0.68],
              ],
              C[0],
              R,
            );
            L(
              [
                [-0.75, -0.1],
                [-0.5, -0.32],
                [0.2, -0.34],
                [0.5, 0.02],
              ],
              C[0],
              R,
            );
            O(0.62, 0.8, 0.17, 0.14, C[0], R, 10);
            for (const k of [-1, 1])
              (L(
                [
                  [0.62 + k * 0.07, 0.93],
                  [0.62 + k * 0.2, 1.06],
                ],
                C[1],
                r,
              ),
                O(0.62 + k * 0.24, 1.1, 0.045, 0.045, C[1], r, 6));
            for (const lx of [-0.5, -0.1, 0.3])
              L(
                [
                  [lx, -0.33],
                  [lx - 0.06, -0.62],
                  [lx + 0.08, -0.85],
                  [lx + 0.2, -0.85],
                ],
                C[2],
                r,
              );
            L(
              [
                [-0.75, -0.1],
                [-0.98, 0.1],
                [-1.0, 0.4],
                [-0.82, 0.5],
              ],
              C[1],
              r,
            );
            L(
              [
                [-0.75, -0.1],
                [-1.02, -0.2],
                [-1.1, 0.02],
              ],
              C[1],
              r,
            );
          },
        },
        {
          // COBBLER: a boot with a curled toe and a fin at the ankle
          w: [2, 8, 6, 1],
          w2: [7, 3, 0],
          draw: (L, O, A, C, R, r) => {
            L(
              [
                [-0.55, 0.85],
                [-0.55, -0.2],
                [-0.55, -0.55],
                [0.1, -0.55],
                [0.5, -0.55],
                [0.85, -0.45],
                [0.98, -0.15],
                [0.82, 0.08],
                [0.66, -0.05],
                [0.74, -0.2],
              ],
              C[0],
              R,
            );
            L(
              [
                [-0.1, 0.85],
                [-0.1, 0.3],
                [-0.06, 0.05],
                [0.3, -0.12],
                [0.6, -0.1],
              ],
              C[0],
              R,
            );
            L(
              [
                [-0.64, 0.85],
                [-0.01, 0.85],
              ],
              C[1],
              R,
            );
            L(
              [
                [-0.55, 0.3],
                [-0.9, 0.5],
                [-0.8, 0.15],
                [-1.0, 0.2],
                [-0.85, -0.1],
                [-0.55, -0.05],
              ],
              C[1],
              r,
            );
            for (const x of [-0.35, 0.05, 0.45]) O(x, -0.72, 0.1, 0.09, C[2], r, 7);
          },
        },
        {
          // DRINKS: a flask, what is in it on the move, bubbles, and a straw that is somebody's arm
          w: [6, 1, 3],
          w2: [4, 9, 7, 7, 2],
          draw: (L, O, A, C, R, r) => {
            L(
              [
                [-0.15, 0.9],
                [-0.15, 0.35],
                [-0.38, -0.15],
                [-0.6, -0.6],
                [-0.45, -0.8],
                [0, -0.82],
                [0.45, -0.8],
                [0.6, -0.6],
                [0.38, -0.15],
                [0.15, 0.35],
                [0.15, 0.9],
              ],
              C[0],
              R,
            );
            L(
              [
                [-0.27, 0.9],
                [0.27, 0.9],
              ],
              C[1],
              R,
            );
            L(
              [
                [-0.42, -0.2],
                [-0.2, -0.1],
                [0, -0.22],
                [0.2, -0.1],
                [0.42, -0.2],
              ],
              C[2],
              r,
            );
            O(-0.12, -0.48, 0.08, 0.08, C[1], r, 7);
            O(0.17, -0.58, 0.055, 0.055, C[1], r, 6);
            O(0.5, 0.5, 0.07, 0.07, C[1], r, 6);
            O(0.7, 0.78, 0.1, 0.1, C[1], r, 7);
            L(
              [
                [0.05, -0.5],
                [0.06, 0.2],
                [0.02, 0.9],
                [-0.2, 1.1],
                [-0.5, 1.0],
                [-0.55, 0.78],
              ],
              C[2],
              r,
            );
          },
        },
        {
          // THE EYE-MAKER: one eye, three pupils, lashes
          w: [7, 7, 0],
          w2: [1, 4, 6, 3],
          draw: (L, O, A, C, R, r) => {
            A(0, -0.25, 0.98, 0.85, 0.45, 2.69, C[0], R, 9);
            A(0, 0.25, 0.98, 0.85, 3.59, 5.83, C[0], R, 9);
            O(0, 0, 0.36, 0.36, C[1], R, 12);
            for (const [x, y] of [
              [0, 0.14],
              [-0.13, -0.1],
              [0.13, -0.1],
            ])
              O(x, y, 0.06, 0.06, C[2], r, 6);
            for (const a of [0.75, 1.16, 1.57, 1.98, 2.39])
              L(
                [
                  [Math.cos(a) * 0.98, Math.sin(a) * 0.85 - 0.2],
                  [Math.cos(a) * 1.2, Math.sin(a) * 1.1 - 0.2],
                ],
                C[2],
                r,
              );
          },
        },
        {
          // NOODLES: a bowl, three of them standing up out of it, steam, and the two claws you eat them with
          w: [5, 3, 5],
          w2: [8, 2, 0, 9],
          draw: (L, O, A, C, R, r) => {
            A(0, -0.15, 0.8, 0.7, 3.1416, 6.2832, C[0], R, 9);
            L(
              [
                [-0.9, -0.15],
                [0.9, -0.15],
              ],
              C[0],
              R,
            );
            L(
              [
                [-0.3, -0.92],
                [0.3, -0.92],
              ],
              C[2],
              R,
            );
            for (const k of [-0.4, 0, 0.4])
              L(
                [
                  [k, -0.12],
                  [k + 0.12, 0.1],
                  [k - 0.1, 0.3],
                  [k + 0.1, 0.5],
                  [k, 0.64],
                ],
                C[1],
                r,
              );
            L(
              [
                [0.6, 0.5],
                [0.76, 0.7],
                [0.56, 0.86],
                [0.68, 1.04],
              ],
              C[2],
              r,
            );
            L(
              [
                [-0.95, 0.95],
                [-0.25, -0.1],
              ],
              C[2],
              r,
            );
            L(
              [
                [-0.72, 1.05],
                [-0.08, -0.1],
              ],
              C[2],
              r,
            );
          },
        },
        {
          // PARTS: a cog, and the spark in it
          w: [2, 6, 8],
          w2: [3, 1, 1, 5, 9],
          draw: (L, O, A, C, R, r) => {
            O(0, 0, 0.6, 0.6, C[0], R, 14);
            for (let i = 0; i < 8; i++) {
              const a = (i / 8) * 6.2832,
                c = Math.cos(a),
                sn = Math.sin(a);
              L(
                [
                  [c * 0.6, sn * 0.6],
                  [c * 0.88, sn * 0.88],
                ],
                C[0],
                R,
              );
              L(
                [
                  [c * 0.88 - sn * 0.13, sn * 0.88 + c * 0.13],
                  [c * 0.88 + sn * 0.13, sn * 0.88 - c * 0.13],
                ],
                C[1],
                r,
              );
            }
            L(
              [
                [0.14, 0.4],
                [-0.02, 0.2],
                [-0.14, 0.02],
                [0.0, 0.01],
                [0.14, 0.0],
                [0.02, -0.2],
                [-0.1, -0.4],
              ],
              C[2],
              R,
            );
          },
        },
        {
          // THE HATTER: a tall hat, its band, the thing on top of it
          w: [4, 0, 8, 1],
          w2: [6, 6, 2],
          draw: (L, O, A, C, R, r) => {
            L(
              [
                [-0.45, -0.35],
                [-0.4, 0.2],
                [-0.3, 0.75],
                [-0.1, 0.92],
                [0.1, 0.95],
                [0.32, 0.84],
                [0.42, 0.7],
                [0.45, 0.2],
                [0.45, -0.35],
              ],
              C[0],
              R,
            );
            O(0, -0.4, 0.95, 0.2, C[0], R, 14);
            L(
              [
                [-0.41, -0.05],
                [0.45, -0.05],
              ],
              C[2],
              r,
            );
            L(
              [
                [0.1, 0.95],
                [0.3, 1.12],
              ],
              C[1],
              r,
            );
            O(0.36, 1.18, 0.07, 0.07, C[1], r, 6);
            for (const k of [-1, 0, 1]) O(k * 0.22, 0.35, 0.06, 0.06, C[1], r, 6);
          },
        },
      ];
    // (TWENTY-FOUR, no two alike: each trade's sign is made three times, in three colours a third of the way round the wheel
    //  from each other, and no two of the twenty-four share a colour. The owner, of sixteen signs hung fifty times: "too many
    //  signs floating above shops in the market, could do half as many and I am seeing a lot of repetitive signs, either make
    //  more unique designs or hue shift them".)
    SHOPS.forEach((shop, n) =>
      [0, 1, 2].forEach((v) =>
        def(
          'shopsign' + (n * 3 + v),
          (s, g) => {
            let ZF = 0.3;
            const h = ((n * 3 + v * 8) % 24) / 24,
              K = neonKit(g, () => ZF, 0.6, 4, true), // (a tube four-sided in 0.6 m pieces: it is light, unlit and flat-coloured, so its section cannot be seen, only its line; the bends keep their points. Part 6: 8000 triangles a sign was mostly tube)
              pale = hue(h + 0.05, 4.6).map((c) => c + 0.9),
              C = [hue(h, 6.2), pale, hue(h - 0.06, 3.4)];
            s.box(10.2, 6.9, 0.44, 0, -3.45, 0, 0x15111b);
            for (const k of [-1, 1]) {
              s.box(10.7, 0.3, 0.7, 0, k * 3.5 - 0.15, 0, 0x2b2a33);
              s.box(0.3, 7.3, 0.7, k * 5.2, -3.65, 0, 0x2b2a33);
            }
            // BOTH FACES (the owner: "signs should be double sided"): the same sign on its back, the right way round for
            // whoever is looking at that side.
            for (const mx of [1, -1]) {
              ZF = 0.3 * mx;
              const Lm = (pts, c, r, closed) =>
                  K.neon(
                    pts.map(([u, w]) => [mx * P(u, w)[0], P(u, w)[1]]),
                    c,
                    r,
                    closed,
                  ),
                Om = (u, w, ru, rv, c, r, k) => K.ring(mx * P(u, w)[0], P(u, w)[1], ru * S, rv * S, c, r, k),
                Am = (u, w, ru, rv, a0, a1, c, r, k) =>
                  K.neon(
                    Array.from({ length: k || 7 }, (_, q) => {
                      const a = a0 + ((a1 - a0) * q) / ((k || 7) - 1);
                      return [mx * (P(u, w)[0] + Math.cos(a) * ru * S), P(u, w)[1] + Math.sin(a) * rv * S];
                    }),
                    c,
                    r,
                  );
              K.bent(
                [
                  [0, -3.0],
                  [4.75, -3.0],
                  [4.75, 3.0],
                  [-4.75, 3.0],
                  [-4.75, -3.0],
                  [-0.15, -3.0],
                ],
                C[2],
                0.07,
                0.8,
              );
              shop.draw(Lm, Om, Am, C, 0.085, 0.06);
              K.write(mx * 0.55, 0.35, 0.62, 1.05, 0.26, shop.w, C[1], 0.075, mx);
              K.write(mx * 0.55, -1.75, 0.4, 0.66, 0.17, shop.w2, C[2], 0.055, mx);
            }
            s.add(new CylinderGeometry(0.45, 0.66, 0.95, 8), 0x2b2a33, 0, -4.4, 0);
            g.add(new TorusGeometry(0.62, 0.09, 6, 14), C[0], 0, -5.0, 0, Math.PI / 2);
            g.add(new TorusGeometry(0.4, 0.07, 6, 12), C[1], 0, -5.35, 0, Math.PI / 2);
          },
          { anim: 'bob', reach: 560, lights: true },
        ),
      ),
    );
  }
  // WHAT IS PARKED AT THE MARKET'S DOOR (the owner: "wanna park some alien trucks and things in these spaces"). Three things on
  // wheels, each standing on them: a HAULER (six wheels, a load under a tarpaulin, a cab over the front axle, two stacks), a
  // TANKER (a ribbed tank with a sight glass down it, on eight), and a TRIKE (three wheels, a canopy, crates). Their noses
  // are at +Z. Tinted: the tarpaulin, the tank, the trike's body.
  // (REBUILT, 12 December: they were boxes on balls. Now each is a vehicle a fitter would know: a ladder frame of two rails
  //  and cross members; axles on leaf springs with a damper at each wheel; wheels with tyres that have a section and a tread,
  //  dished rims, hubs and studs; mudguards; a cab with its glass lit from inside, doors, steps, mirrors on arms, marker
  //  lamps, a grille, a bumper with its lamps set in it; fuel and air tanks strapped to the frame; exhausts with heat shields
  //  and rain caps; lamps at the tail.)
  {
    const TYRE = 0x15121a,
      HULL = 0x2b2a33,
      DST = 0x1e1d24,
      RIM = 0x55525c,
      CHR = 0x8a8790,
      GLASS = [0.16, 0.5, 0.66],
      HEAD = [4.2, 3.4, 1.8],
      TAIL = [3.4, 0.3, 0.3],
      AMB = [3.6, 1.6, 0.3];
    // a ladder frame: two channel rails from z0 to z1 at ±x, their top at y, and cross members
    const frame = (s, x, y, z0, z1) => {
        for (const k of [-1, 1]) {
          s.box(0.12, 0.42, z1 - z0, k * x, y - 0.42, (z0 + z1) / 2, DST);
          for (const yy of [y - 0.06, y - 0.42]) s.box(0.22, 0.06, z1 - z0, k * (x - 0.05), yy, (z0 + z1) / 2, HULL);
        }
        for (let z = z0 + 0.4; z < z1; z += 1.9) s.box(x * 2, 0.3, 0.16, 0, y - 0.38, z, DST);
      },
      // an axle on two leaf springs, a damper at each end, its wheels: `tw` half the track, the frame rails at ±fx
      axle = (s, z, r, w, tw, fx, fy, twin = false) => {
        s.add(new CylinderGeometry(0.13, 0.13, tw * 2 - w * 0.6, 8), DST, 0, r, z, 0, 0, Math.PI / 2);
        s.add(new CylinderGeometry(0.3, 0.3, 0.5, 10), DST, 0, r, z, Math.PI / 2, 0, 0);
        for (const k of [-1, 1]) {
          s.box(0.16, 0.08, 1.6, k * fx, r + 0.13, z, DST);
          s.box(0.16, 0.1, 1.1, k * fx, r + 0.21, z, HULL); // (up to the hanger at r + 0.31)
          s.box(0.18, Math.max(0.1, fy - 0.42 - r - 0.31), 0.18, k * fx, r + 0.31, z, DST);
          tube(s, CHR, [k * (fx + 0.22), r - 0.05, z + 0.25], [k * (fx + 0.12), fy - 0.25, z + 0.55], 0.06, 6);
          wheel(s, k * tw, r, z, r, w, k, TYRE, RIM, HULL);
          if (twin) wheel(s, k * (tw - w * 1.02), r, z, r, w, k, TYRE, RIM, HULL, 12, true);
        }
      },
      // A GUARD OVER A WHEEL: one curved shell of plate from `a0` in front of the wheel's top to `a1` behind it (angles from
      // straight up, + towards the nose), five centimetres thick (an outer skin and an inner one turned to face the tyre), its
      // two edges rolled, on a stay down to the axle at the back. (It was five flat tiles stood round the wheel, apart.)
      guard = (s, col, x, z, r, w, y = r, a0 = -1.25, a1 = 1.25) => {
        const R = r + 0.16,
          th0 = Math.PI / 2 - a1,
          len = a1 - a0;
        s.add(new CylinderGeometry(R, R, w + 0.14, 10, 1, true, th0, len), col, x, y, z, 0, 0, Math.PI / 2);
        s.add(both(new CylinderGeometry(R - 0.05, R - 0.05, w + 0.14, 10, 1, true, th0, len))[1], col, x, y, z, 0, 0, Math.PI / 2);
        for (const e of [-1, 1]) s.add(new TorusGeometry(R - 0.025, 0.03, 3, 10, len), col, x + e * (w / 2 + 0.07), y, z, Math.PI - th0 - len, Math.PI / 2, 0);
      },
      // A CAB over the front axle, its front at zf, `w` wide, `h` tall from y0, `L` long: a windscreen raked back and lit from
      // inside, side glass, doors with handles, two steps under each, mirrors on arms, a visor, marker lamps on the roof, the
      // grille, the bumper with its lamps
      cab = (s, g, zf, y0, w, h, L, col, ft) => {
        s.box(w * 0.6, y0 - ft, L * 0.8, 0, ft, zf - L / 2, DST); // (the mounts it sits on, on the frame)
        const body = new BoxGeometry(w, h, L),
          P = body.attributes.position;
        for (let i = 0; i < P.count; i++) if (P.getY(i) > 0 && P.getZ(i) > 0) P.setZ(i, P.getZ(i) - h * 0.22);
        s.add(facet(body), col, 0, y0 + h / 2, zf - L / 2);
        s.box(w + 0.1, 0.12, L - h * 0.22 + 0.1, 0, y0 + h, zf - L / 2 - h * 0.11, DST);
        // glass: the windscreen in the raked face, the side windows; a pillar down the middle of the screen
        // (THE SCREEN LIES IN THE RAKED FACE. The face leans back 0.22 h over the cab's WHOLE height; the glass was leant as if over
        //  half of it, twice as steep, and stood off the face from 3 cm at its head to 27 at its foot, its head's back edge in
        //  the face itself: the owner, "these ships also have a issue causing the teal colored winsheilds to flicker buggy".
        //  Now at the face's own lean, 5 cm proud of it all over.)
        const rake = Math.atan2(h * 0.22, h),
          zs = zf - h * 0.22 * 0.74;
        g.add(new BoxGeometry(w * 0.86, h * 0.44, 0.06), GLASS, 0, y0 + h * 0.74, zs + 0.02, -rake, 0, 0);
        s.add(new BoxGeometry(0.1, h * 0.46, 0.1), DST, 0, y0 + h * 0.74, zs + 0.05, -rake, 0, 0);
        for (const k of [-1, 1]) {
          g.box(0.06, h * 0.34, L * 0.42, k * (w / 2 + 0.01), y0 + h * 0.56, zf - L * 0.42, GLASS);
          // door seam, handle, steps, mirror
          s.box(0.04, h * 0.9, 0.04, k * (w / 2 + 0.02), y0 + 0.05, zf - L * 0.72, DST);
          s.box(0.05, 0.06, 0.3, k * (w / 2 + 0.04), y0 + h * 0.45, zf - L * 0.62, CHR);
          for (let i = 0; i < 2; i++) s.box(0.16, 0.06, 0.5, k * (w / 2 - 0.12), y0 - 0.45 - i * 0.42, zf - 0.42, CHR);
          for (const dz of [-0.14, -0.7]) s.box(0.06, 0.92, 0.06, k * (w / 2 - 0.12), y0 - 0.92, zf + dz, DST);
          tube(s, DST, [k * (w / 2), y0 + h * 0.62, zf - h * 0.15], [k * (w / 2 + 0.55), y0 + h * 0.7, zf - h * 0.05], 0.035, 5);
          s.box(0.1, 0.62, 0.32, k * (w / 2 + 0.58), y0 + h * 0.5, zf - h * 0.05, DST);
          g.box(0.02, 0.5, 0.24, k * (w / 2 + 0.53), y0 + h * 0.55, zf - h * 0.05, [0.3, 0.5, 0.6]);
          // marker lamps on the roof edge, the headlamps in the bumper
          g.box(0.18, 0.1, 0.1, k * w * 0.4, y0 + h + 0.12, zf - h * 0.24, AMB);
          s.box(0.7, 0.42, 0.12, k * w * 0.32, y0 - 0.42, zf + 0.06, DST);
          g.box(0.56, 0.3, 0.06, k * w * 0.32, y0 - 0.36, zf + 0.13, HEAD);
          g.box(0.2, 0.14, 0.06, k * w * 0.44, y0 - 0.7, zf + 0.13, AMB);
        }
        g.box(0.18, 0.1, 0.1, 0, y0 + h + 0.12, zf - h * 0.24, AMB);
        s.box(w * 0.9, 0.14, 0.4, 0, y0 + h * 0.98, zf - h * 0.2, DST); // the visor
        for (let i = 0; i < 4; i++) s.box(w * 0.5, 0.06, 0.06, 0, y0 + 0.12 + i * 0.12, zf + 0.04, CHR); // the grille
        s.box(w + 0.2, 0.36, 0.32, 0, y0 - 0.86, zf + 0.04, HULL); // the bumper
        for (const k of [-1, 1]) s.box(0.14, 0.2, 0.3, k * w * 0.18, y0 - 1.0, zf + 0.25, CHR); // tow eyes
      },
      // the lamps at the tail, in their housings on the back of the frame
      // (`y`: the foot of the bar; `top`: what the lamp housings hang from)
      tail = (s, g, z, y, top, x) => {
        s.box(x * 2 + 0.4, 0.3, 0.2, 0, y, z, HULL);
        for (const k of [-1, 1]) {
          s.box(0.7, top - y - 0.3, 0.14, k * x, y + 0.3, z - 0.03, DST);
          g.box(0.26, 0.22, 0.06, k * (x + 0.16), y + 0.4, z - 0.12, TAIL);
          g.box(0.22, 0.22, 0.06, k * (x - 0.16), y + 0.4, z - 0.12, AMB);
        }
        s.box(0.8, 0.4, 0.04, 0, y + 0.34, z - 0.1, 0xd8d0b8);
      },
      // an exhaust up the back of a cab: the pipe, a heat shield round its middle, a rain cap on it, two clamps
      stack = (s, x, y0, y1, z) => {
        s.cyl(0.16, 0.16, y1 - y0, x, y0, z, CHR, 8);
        for (const geo of both(new CylinderGeometry(0.22, 0.22, (y1 - y0) * 0.3, 10, 1, true, 0, Math.PI)))
          s.add(geo, DST, x, y0 + (y1 - y0) * 0.7, z, 0, Math.sign(x) > 0 ? 0 : Math.PI, 0);
        s.add(new CylinderGeometry(0.2, 0.2, 0.04, 8), CHR, x, y1 + 0.06, z, 0.5, 0, 0);
        for (const t of [0.3, 0.6]) s.box(0.08, 0.08, 0.36, x, y0 + (y1 - y0) * t, z + 0.18, DST);
      },
      // a tank strapped to the side of the frame
      sidetank = (s, x, y, z, L, r, col, rail) => {
        s.add(new CylinderGeometry(r, r, L, 12), col, x, y, z, Math.PI / 2, 0, 0);
        for (const d of [-1, 1]) {
          s.add(new TorusGeometry(r + 0.02, 0.03, 4, 12), DST, x, y, z + d * L * 0.3);
          const a = Math.abs(x) - r * 0.4 - rail;
          s.box(a, 0.1, 0.1, Math.sign(x) * (rail + a / 2), y + r * 0.5, z + d * L * 0.3, DST);
        }
        s.add(new CylinderGeometry(0.08, 0.08, 0.1, 8), CHR, x + Math.sign(x) * 0.0, y + r, z + L * 0.3);
      };
    def(
      'hauler',
      (s, g) => {
        // three axles: a pair at the back with twin wheels, one under the cab; a subframe on the rails lifts the bed clear
        // of the wheels
        frame(s, 0.7, 1.75, -8.2, 6.8);
        axle(s, -5.6, 1.0, 0.7, 1.95, 0.7, 1.75, true);
        axle(s, -3.4, 1.0, 0.7, 1.95, 0.7, 1.75, true);
        axle(s, 4.6, 1.0, 0.7, 1.95, 0.7, 1.75);
        for (const k of [-1, 1]) s.box(0.22, 0.45, 9.6, k * 0.7, 1.75, -3.4, HULL);
        // the bed: a deck of planks in a steel edge, stake pockets and a headboard; mudguards over the wheels
        s.box(4.5, 0.2, 9.6, 0, 2.2, -3.4, HULL);
        s.surf('wood');
        s.box(4.3, 0.06, 9.4, 0, 2.4, -3.4, 0x6a4a3a);
        s.surf(null);
        for (const k of [-1, 1]) for (let i = 0; i < 6; i++) s.box(0.14, 0.32, 0.14, k * 2.28, 2.1, -7.8 + i * 1.8, DST);
        s.box(4.5, 3.0, 0.14, 0, 2.4, 1.33, HULL);
        for (let i = 0; i < 5; i++) s.box(0.1, 3.0, 0.06, -1.8 + i * 0.9, 2.4, 1.43, DST);
        for (const k of [-1, 1]) {
          guard(s, HULL, k * 1.95, 4.6, 1.0, 0.7);
          s.box(0.9, 0.7, 0.05, k * 1.6, 0.35, -6.75, 0x15121a); // mudflaps behind the back wheels, hung under the bed
          s.box(0.9, 0.05, 0.3, k * 1.6, 2.15, -6.75, DST);
          s.box(0.08, 1.15, 0.08, k * 1.6, 1.05, -6.72, DST);
        }
        // the load under its tarpaulin, the hoops showing through it, the straps over it to the rail, and their ratchets
        s.surf('cloth');
        s.box(4.3, 1.8, 9.0, 0, 2.46, -3.4, [1, 1, 1]);
        // (the half barrel over it, the right way up: it stood on its end out of the side of the load)
        s.add(new CylinderGeometry(2.15, 2.15, 9.0, 12, 1, false, Math.PI / 2, Math.PI), [0.9, 0.9, 0.9], 0, 4.26, -3.4, Math.PI / 2, 0, 0);
        for (const z of [-7.5, -5.4, -3.4, -1.4, 0.7]) s.add(new TorusGeometry(2.17, 0.06, 4, 10, Math.PI), [0.8, 0.8, 0.8], 0, 4.26, z);
        s.surf(null);
        for (const z of [-6.5, -4.4, -2.4, -0.4]) {
          s.add(new TorusGeometry(2.2, 0.03, 3, 10, Math.PI), 0xd8a020, 0, 4.26, z);
          for (const k of [-1, 1]) {
            s.box(0.04, 1.8, 0.08, k * 2.2, 2.46, z, 0xd8a020);
            s.box(0.12, 0.26, 0.14, k * 2.24, 2.6, z, CHR);
          }
        }
        // the cab, the stacks behind it, the fuel and air tanks on the frame, the battery box
        cab(s, g, 7.0, 2.15, 4.2, 2.5, 3.4, [0.42, 0.4, 0.46], 1.75);
        for (const k of [-1, 1]) {
          stack(s, k * 1.7, 2.0, 5.6, 3.28);
          g.cyl(0.13, 0.13, 0.06, k * 1.7, 5.62, 3.28, [3.4, 1.2, 0.25], 6);
        }
        sidetank(s, 1.3, 1.1, 2.3, 1.6, 0.42, CHR, 0.76);
        sidetank(s, -1.15, 1.25, 2.6, 1.0, 0.28, HULL, 0.76);
        s.box(0.6, 0.55, 0.8, -1.2, 0.75, 1.6, DST);
        s.box(0.5, 0.08, 0.1, -0.95, 1.2, 1.6, DST);
        tail(s, g, -8.25, 1.33, 2.2, 1.5);
      },
      { reach: 700 },
    );
    def(
      'tanker',
      (s, g) => {
        // four axles: two pairs; the tank on saddles; its rings, walkway, rail, hatches, ladder, valves and hose
        frame(s, 0.55, 1.6, -7.9, 6.3);
        for (const z of [-5.8, -3.2]) axle(s, z, 1.05, 0.7, 1.75, 0.55, 1.6, true);
        for (const z of [1.6, 4.4]) axle(s, z, 1.05, 0.7, 1.75, 0.55, 1.6);
        s.add(new CylinderGeometry(2.1, 2.1, 9.6, 18), [1, 1, 1], 0, 4.0, -2.6, Math.PI / 2);
        for (const z of [-7.4, 2.2])
          s.add(new SphereGeometry(2.1, 18, 6, 0, 6.2832, z < 0 ? Math.PI / 2 : 0, Math.PI / 2), [0.92, 0.92, 0.92], 0, 4.0, z, Math.PI / 2, 0, 0, 1, 0.5, 1);
        for (const z of [-6.6, -4.6, -2.6, -0.6, 1.4]) s.add(new TorusGeometry(2.13, 0.09, 3, 18), HULL, 0, 4.0, z);
        for (const z of [-6.0, -0.2]) {
          s.box(2.6, 0.75, 0.6, 0, 1.6, z, DST);
          for (const k of [-1, 1]) s.box(0.06, 0.6, 0.5, k * 0.9, 1.6, z + 0.33, HULL);
        }
        s.box(0.9, 0.08, 7.6, 0, 6.08, -2.6, DST);
        for (let i = 0; i < 6; i++) s.box(0.05, 0.06, 7.6, -0.375 + i * 0.15, 6.16, -2.6, HULL); // (the walkway's grating: seen only from above)
        for (const k of [-1, 1]) {
          for (let i = 0; i < 6; i++) tube(s, 0xe2b21c, [k * 0.46, 6.15, -6.2 + i * 1.44], [k * 0.46, 7.0, -6.2 + i * 1.44], 0.03, 5);
          tube(s, 0xe2b21c, [k * 0.46, 7.0, -6.3], [k * 0.46, 7.0, 1.0], 0.03, 5);
          // the sight glass in its frame, down each side
          s.box(0.1, 0.7, 8.6, k * 2.12, 3.55, -2.6, DST);
          g.box(0.12, 0.5, 8.4, k * 2.14, 3.65, -2.6, [0.5, 3.6, 1.2]);
          for (let i = 0; i < 6; i++) s.box(0.14, 0.7, 0.06, k * 2.14, 3.55, -6.6 + i * 1.6, DST);
          // the under-run guard between the axle pairs, on its brackets
          s.box(0.08, 0.36, 2.2, k * 1.95, 0.8, -0.8, HULL);
          for (const z of [-1.5, -0.1]) s.box(1.36, 0.08, 0.08, k * 1.29, 1.0, z, DST);
        }
        for (const z of [-5.2, -0.4]) {
          s.cyl(0.55, 0.62, 0.3, 0, 6.16, z, HULL, 12);
          s.dome(0.55, 0, 6.46, z, DST, 0.35, 12);
          s.box(0.2, 0.12, 0.3, 0, 6.4, z - 0.6, CHR);
        }
        s.cyl(0.12, 0.12, 0.6, 0.0, 6.16, -2.6, CHR, 6);
        s.add(new CylinderGeometry(0.22, 0.22, 0.1, 8), 0xc8324a, 0.0, 6.8, -2.6);
        // the ladder up the back on its stand-offs, the discharge valve and its wheel, a hose coiled in its tray
        for (const k of [-1, 1]) {
          tube(s, CHR, [k * 0.35, 1.2, -8.65], [k * 0.35, 6.7, -8.65], 0.04, 5, true);
          tube(s, CHR, [k * 0.35, 2.0, -8.65], [k * 0.35, 2.0, -7.6], 0.03, 5);
          tube(s, CHR, [k * 0.35, 5.0, -8.65], [k * 0.35, 5.0, -8.2], 0.03, 5);
          tube(s, CHR, [k * 0.35, 6.6, -8.65], [k * 0.35, 6.2, -7.3], 0.03, 5);
        }
        for (let i = 0; i < 9; i++) s.box(0.7, 0.05, 0.05, 0, 1.5 + i * 0.6, -8.65, CHR);
        tube(s, HULL, [0, 2.3, -7.7], [0, 1.5, -8.1], 0.16, 8, true);
        s.add(new TorusGeometry(0.22, 0.03, 4, 10), 0xc8324a, 0.0, 1.5, -8.25);
        s.box(1.4, 0.3, 1.0, -1.2, 1.0, -7.4, DST);
        for (let i = 0; i < 3; i++) s.add(new TorusGeometry(0.4, 0.06, 4, 12), 0x15121a, -1.2, 1.36 + i * 0.1, -7.4, Math.PI / 2, 0, 0);
        // a hazard placard, front and back: what it carries burns
        s.surf('paint');
        for (const z of [-8.47, 3.27]) s.add(new BoxGeometry(0.7, 0.7, 0.04), 0xc8324a, 0, 4.0, z, 0, 0, Math.PI / 4);
        s.surf(null);
        cab(s, g, 6.6, 2.25, 3.4, 2.2, 3.0, [0.4, 0.38, 0.44], 1.6);
        for (const k of [-1, 1]) stack(s, k * 1.5, 1.8, 5.0, 3.42);
        sidetank(s, 1.3, 1.05, 2.9, 0.7, 0.36, CHR, 0.61);
        tail(s, g, -7.95, 1.18, 1.95, 1.3);
      },
      { reach: 700 },
    );
    def(
      'trike',
      (s, g) => {
        // a cargo trike: the front wheel in a fork with its lamp, the rider's bench under a canopy on four posts, a handlebar,
        // a bed of slats with low sides behind, the load lashed down in it, mudguards, an axle with its drum in the middle
        const BODY = [1, 1, 1];
        // the front: fork, wheel, mudguard, the lamp on the fork crown
        wheel(s, 0, 0.62, 2.6, 0.62, 0.32, 1, TYRE, RIM, HULL);
        for (const k of [-1, 1]) tube(s, CHR, [k * 0.24, 0.62, 2.6], [k * 0.16, 2.0, 2.15], 0.05, 6);
        s.add(new BoxGeometry(0.56, 0.12, 0.3), CHR, 0, 2.0, 2.15);
        guard(s, BODY, 0, 2.6, 0.62, 0.3, 0.62, -0.95, 0.9);
        s.add(new CylinderGeometry(0.16, 0.2, 0.26, 10), DST, 0, 2.15, 2.4, Math.PI / 2, 0, 0);
        g.add(new CylinderGeometry(0.14, 0.14, 0.04, 10), HEAD, 0, 2.15, 2.54, Math.PI / 2, 0, 0);
        // the steering column and handlebar; the body: a cowl and a footboard; the bench
        tube(s, DST, [0, 2.05, 2.1], [0, 2.7, 1.55], 0.05, 6);
        tube(s, DST, [-0.6, 2.75, 1.5], [0.6, 2.75, 1.5], 0.04, 6);
        for (const k of [-1, 1]) s.add(new CylinderGeometry(0.05, 0.05, 0.22, 6), 0x15121a, k * 0.62, 2.75, 1.5, 0, 0, Math.PI / 2);
        const cowl = new BoxGeometry(1.5, 1.4, 1.0),
          CP = cowl.attributes.position;
        for (let i = 0; i < CP.count; i++) if (CP.getY(i) > 0) CP.setX(i, CP.getX(i) * 0.6);
        s.add(facet(cowl), BODY, 0, 1.4, 1.2);
        s.box(2.2, 0.12, 1.8, 0, 0.7, 0.6, HULL);
        s.surf('cloth');
        s.box(1.8, 0.24, 0.8, 0, 1.5, 0.2, 0x4a3440);
        s.box(1.8, 0.8, 0.16, 0, 1.6, -0.24, 0x4a3440);
        s.surf(null);
        s.box(1.9, 0.7, 0.9, 0, 0.82, 0.2, BODY);
        // the canopy on its four posts, cloth stretched over three bows
        for (const k of [-1, 1]) for (const z of [-0.2, 1.4]) tube(s, CHR, [k * 0.95, 0.76, z], [k * 0.95, 3.2, z], 0.04, 6);
        s.surf('cloth');
        for (const geo of both(new CylinderGeometry(1.25, 1.25, 2.4, 10, 1, true, -1.0, 2.0))) s.add(geo, BODY, 0, 2.5, 0.6, -Math.PI / 2, 0, 0);
        s.surf(null);
        for (const z of [-0.2, 0.6, 1.4]) s.add(new TorusGeometry(1.27, 0.03, 4, 8, 2.0), DST, 0, 2.5, z, 0, 0, Math.PI / 2 - 1.0);
        // the bed: a floor of slats, low sides, the axle under it, its drum, the rear wheels and their mudguards
        s.box(2.6, 0.14, 3.0, 0, 1.0, -2.0, HULL);
        s.surf('wood');
        for (let i = 0; i < 7; i++) s.box(0.32, 0.06, 2.9, -1.08 + i * 0.36, 1.14, -2.0, 0x6a4a3a);
        for (const k of [-1, 1]) s.box(0.08, 0.5, 3.0, k * 1.28, 1.14, -2.0, 0x5a3a2c);
        s.box(2.48, 0.5, 0.08, 0, 1.14, -3.46, 0x5a3a2c); // (between the sides, not flush with their outer faces: zfight r12)
        s.surf(null);
        s.add(new CylinderGeometry(0.08, 0.08, 2.7, 8), DST, 0, 0.62, -2, 0, 0, Math.PI / 2);
        s.add(new CylinderGeometry(0.24, 0.24, 0.4, 10), DST, 0, 0.62, -2, 0, 0, Math.PI / 2);
        for (const k of [-1, 1]) {
          s.box(0.12, 0.42, 0.14, k * 0.85, 0.62, -2, DST);
          wheel(s, k * 1.5, 0.62, -2, 0.62, 0.34, k, TYRE, RIM, HULL);
          guard(s, BODY, k * 1.5, -2, 0.62, 0.32, 0.62, -1.25, 0.95);
          g.box(0.16, 0.16, 0.05, k * 1.1, 1.04, -3.53, TAIL);
        }
        // the load: three crates, a sack, a jar, and the rope over them to the sides
        s.surf('wood');
        s.box(1.0, 0.9, 1.0, -0.6, 1.17, -2.6, 0x6a4a3a);
        s.box(0.9, 0.8, 0.9, 0.65, 1.17, -2.4, 0x5a4a3a);
        s.box(0.8, 0.7, 0.8, -0.5, 2.07, -2.55, 0x7a5a3a);
        s.surf(null);
        s.surf('cloth');
        s.ball(0.45, 0.6, 1.5, -1.3, 0xb89a74, 1.1, 0.7, 1, 7);
        s.surf(null);
        s.surf('plaster');
        s.cyl(0.3, 0.22, 0.7, -0.6, 1.17, -1.4, 0xb9735a, 9);
        s.cyl(0.14, 0.26, 0.16, -0.6, 1.87, -1.4, 0x8a4f40, 9);
        s.surf(null);
        for (const z of [-2.2, -2.9]) {
          tube(s, 0xb89a74, [-1.28, 1.6, z], [-0.5, 2.8, z], 0.025, 4);
          tube(s, 0xb89a74, [-0.5, 2.8, z], [0.4, 2.1, z], 0.025, 4);
          tube(s, 0xb89a74, [0.4, 2.1, z], [1.28, 1.6, z], 0.025, 4);
        }
      },
      { reach: 500 },
    );
  }
  def(
    'neonsign',
    (s, g) => {
      // THE SIGN OVER THE ROAD TO THE MARKET (the owner: "maybe a big colorful scifi neon sign hovering in the air as we drive in
      // advertising the market, it would be in an alien language but could have a mascot squid on the sign with a hat .. all
      // neon"; and of the first, made of straight bars: "can the neon sign look a lot smoother and with more intentional
      // rounded and angular curves like real neon signs, that look messy .. like it is made from fluorescent glass tubes
      // bent"). So every line on it is a TUBE: round, one length of glass, bent the way glass is bent: either one smooth
      // curve through the places it has to pass (`neon`), or straight runs with every corner turned on a radius (`bent`).
      // Its ends are closed round. Sixty metres by twenty-seven, its middle at the origin, read from +Z: the SQUID (mantle,
      // fins, eyes, a smile, six arms that curl at the ends, a top hat at a tilt, bubbles), three lines of writing in an
      // alphabet of ten letters, three arrows down, two borders with round corners and a row of bulbs. On its back, a line
      // of the same writing. It hangs on four lifters with a ring of light under each: what holds it up. The show rocks it.
      const W = 60,
        H = 27,
        PINK = [6, 0.7, 3.2],
        CYAN = [0.5, 4.2, 6],
        GOLD = [6, 4, 0.5],
        LIME = [0.9, 6, 1.6],
        VIOL = [3.6, 1.1, 7],
        WHITE = [5, 5, 5.5];
      let ZF = 0.95;
      // (THE FACE IS BUILT ONCE AND PUT ON BOTH SIDES. The owner: "back of city sign could just be same as front". The back had
      //  one line of writing; it is the whole sign now, turned about, so it reads the same from the market as from the road.)
      const gf = new g.constructor();
      const { neon, bent, ring, arc, write } = neonKit(gf, () => ZF);
      // the board
      s.box(W + 2, H + 2, 1.5, 0, -H / 2 - 1, 0, 0x15111b);
      for (const k of [-1, 1]) {
        s.box(W + 3.4, 1.1, 2.3, 0, k * (H / 2 + 1) - 0.55, 0, 0x2b2a33);
        s.box(1.1, H + 3.4, 2.3, k * (W / 2 + 1.15), -H / 2 - 1.7, 0, 0x2b2a33);
        // a lifter under each corner, and the ring of light under it
        s.add(new CylinderGeometry(1.5, 2.1, 2.6, 8), 0x2b2a33, k * (W / 2 - 3), -H / 2 - 3, 0);
        g.add(new TorusGeometry(1.9, 0.3, 6, 16), CYAN, k * (W / 2 - 3), -H / 2 - 4.5, 0, Math.PI / 2);
        g.add(new TorusGeometry(1.3, 0.22, 6, 14), VIOL, k * (W / 2 - 3), -H / 2 - 5.4, 0, Math.PI / 2);
      }
      // two borders, round at the corners, and the bulbs between them
      for (const [d, col, rad] of [
        [0.6, LIME, 2.2],
        [2.1, VIOL, 1.4],
      ]) {
        const x = W / 2 - d,
          y = H / 2 - d;
        bent(
          [
            [0, -y],
            [x, -y],
            [x, y],
            [-x, y],
            [-x, -y],
            [-0.2, -y],
          ],
          col,
          0.24,
          rad,
        );
      }
      for (let i = 0; i < 44; i++) {
        const w2 = W - 2.7,
          h2 = H - 2.7,
          d = (i / 44) * 2 * (w2 + h2),
          [x, y] =
            d < w2
              ? [-w2 / 2 + d, h2 / 2]
              : d < w2 + h2
                ? [w2 / 2, h2 / 2 - (d - w2)]
                : d < 2 * w2 + h2
                  ? [w2 / 2 - (d - w2 - h2), -h2 / 2]
                  : [-w2 / 2, -h2 / 2 + (d - 2 * w2 - h2)];
        g.add(new SphereGeometry(0.4, 8, 5), i % 2 ? GOLD : WHITE, x, y, 0.95);
      }
      // THE SQUID
      {
        const cx = -18.5,
          cy = 1.2;
        neon(
          Array.from({ length: 14 }, (_, i) => {
            const a = (i / 14) * 6.2832,
              up = Math.max(0, Math.cos(a));
            return [cx + Math.sin(a) * 5.2 * (1 - 0.32 * up * up), cy + Math.cos(a) * 6 + up * up * 1.8]; // (a mantle: an egg with a point to it)
          }),
          PINK,
          0.34,
          true,
        );
        for (const k of [-1, 1]) {
          ring(cx + k * 2, cy + 0.2, 1.2, 1.45, CYAN, 0.24);
          g.add(new SphereGeometry(0.52, 8, 5), WHITE, cx + k * 2 + 0.25, cy, 0.95);
          neon(
            [
              [cx + k * 3.9, cy + 5],
              [cx + k * 6.6, cy + 6.4],
              [cx + k * 7.3, cy + 5],
              [cx + k * 4.9, cy + 2.6],
            ],
            VIOL,
            0.26,
          ); // (a fin)
        }
        arc(cx, cy - 1.2, 1.9, 1.4, 3.55, 5.87, WHITE, 0.24); // (it is smiling)
        for (let i = 0; i < 6; i++) {
          // an arm: down and out, and curled at its end
          const x0 = cx - 3.6 + i * 1.44,
            out = (i - 2.5) / 2.5,
            len = 6.2 - Math.abs(out) * 1.6,
            ex = x0 + out * 3.4,
            ey = cy - 5.2 - len,
            curl = out < 0 ? -1 : 1;
          neon(
            [
              [x0, cy - 5.1],
              [x0 + out * 0.6, cy - 5.1 - len * 0.35],
              [x0 + out * 2.2 - curl * 0.5, cy - 5.1 - len * 0.72],
              [ex, ey],
              [ex + curl * 1.1, ey - 0.3],
              [ex + curl * 1.5, ey + 0.7],
              [ex + curl * 0.8, ey + 1.1],
            ],
            i % 2 ? VIOL : PINK,
            0.28,
          );
        }
        // its hat: a top hat, at a tilt
        const hat = ([x, y]) => [cx + 0.7 + x * 0.97 - y * 0.24, cy + 7.9 + x * 0.24 + y * 0.97];
        neon(
          [
            [-4.5, 0.25],
            [-2.2, -0.1],
            [0, -0.2],
            [2.2, -0.1],
            [4.5, 0.25],
          ].map(hat),
          GOLD,
          0.32,
        );
        bent(
          [
            [-2.7, 0.1],
            [-2.45, 4.5],
            [2.45, 4.5],
            [2.7, 0.1],
          ].map(hat),
          GOLD,
          0.3,
          0.7,
        );
        neon(
          [
            [-2.6, 1.3],
            [0, 1.15],
            [2.6, 1.3],
          ].map(hat),
          PINK,
          0.26,
        );
        // bubbles
        ring(cx + 8.2, cy + 3.2, 0.9, 0.9, CYAN, 0.2, 10);
        ring(cx + 9.6, cy + 5.4, 0.55, 0.55, CYAN, 0.18, 8);
        ring(cx - 8.6, cy - 2, 0.7, 0.7, LIME, 0.18, 8);
      }
      // the writing
      write(-6.5, 3.4, 3.7, 6.2, 1.75, [4, 1, 8, 5, 0, 7], PINK, 0.32);
      write(-6.5, -2.4, 1.9, 3.3, 1.1, [3, 9, 1, 6, 2, 7, 0, 5, 4, 8, 3], CYAN, 0.2);
      write(-6.5, -8.6, 1.5, 2.7, 0.95, [7, 2, 5, 9, 1, 4, 6], LIME, 0.17);
      // the way in: three arrows down
      for (let i = 0; i < 3; i++)
        bent(
          [
            [14.6 + i * 4.2, -5.6],
            [16.5 + i * 4.2, -9.5],
            [18.4 + i * 4.2, -5.6],
          ],
          GOLD,
          0.3,
          0.5,
        );
      const face = gf.build();
      g.add(face, [1, 1, 1], 0, 0, 0);
      g.add(face.clone(), [1, 1, 1], 0, 0, 0, 0, Math.PI, 0);
    },
    { reach: 2400, glowAnim: 'throb' },
  );
  // (THE GRID'S POSTS, REBUILT 12 December: each was one six-sided stick with a cap. Now a post of the rock as it cools, in
  //  DRUMS: a basalt column breaks across as well as along, and the joints are what make it read as stone and not as a pencil.
  //  Each drum is turned a little from the last, its edges knocked off at the joint. It stands on a stepped plinth cut from
  //  the same rock, and the town's smiths have put iron round it: a collar under the head, a ring to hang a lamp from.)
  const drums = (s, r, h, n, x, y, z, col, col2, seed = 0) => {
    const hd = h / n;
    for (let i = 0; i < n; i++) {
      const rr = r * (1 - i * 0.03);
      s.add(facet(new CylinderGeometry(rr * 0.97, rr, hd - 0.08, 6)), i % 2 ? col2 : col, x, y + i * hd + (hd - 0.08) / 2, z, 0, (seed + i * 0.37) % 1.04, 0);
      s.add(facet(new CylinderGeometry(rr * 0.9, rr * 0.97, 0.08, 6)), col2, x, y + i * hd + hd - 0.04, z, 0, (seed + i * 0.37) % 1.04, 0);
    }
  };
  def(
    'cinderpost',
    (s, g) => {
      // what stands along the grid where the Narrows had pennons: a post of basalt with a bowl of fire on it
      s.add(facet(new CylinderGeometry(0.95, 1.1, 0.3, 6)), OBS, 0, -0.05, 0);
      s.add(facet(new CylinderGeometry(0.78, 0.92, 0.35, 6)), OBS2, 0, 0.27, 0, 0, 0.3, 0);
      drums(s, 0.55, 6.1, 3, 0, 0.44, 0, OBS2, BAS, 0.2);
      s.surf('iron');
      s.cyl(0.6, 0.6, 0.22, 0, 5.6, 0, IRON, 8);
      s.box(0.08, 0.08, 0.4, 0, 5.62, 0.75, IRON);
      s.add(new TorusGeometry(0.12, 0.025, 4, 8), IRON, 0, 5.5, 0.95, 0, Math.PI / 2, 0);
      s.surf(null);
      s.add(facet(new CylinderGeometry(0.75, 0.6, 0.3, 6)), OBS, 0, 6.4, 0, 0, 0.5, 0);
      bowl(s, g, 0, 6.5, 0, 0.5);
    },
    { glowAnim: 'flicker' },
  );
  def(
    'crystalpost',
    (s, g) => {
      // …and between each two of those, one with a geode's crystal on it (the scenery turns each a different way; three colours).
      // The geode sits in an iron cradle of three prongs on the post's head
      s.add(facet(new CylinderGeometry(0.98, 1.12, 0.3, 6)), OBS, 0, -0.05, 0);
      s.add(facet(new CylinderGeometry(0.8, 0.95, 0.35, 6)), BAS, 0, 0.27, 0, 0, 0.3, 0);
      drums(s, 0.6, 4.6, 2, 0, 0.44, 0, BAS, OBS2, 0.6);
      s.add(facet(new CylinderGeometry(0.85, 0.66, 0.3, 6)), OBS, 0, 5.18, 0, 0, 0.2, 0);
      s.surf('iron');
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094 + 0.3,
          c = Math.cos(a),
          sn = Math.sin(a);
        tube(s, IRON, [c * 0.62, 5.2, sn * 0.62], [c * 1.0, 5.75, sn * 1.0], 0.05, 5);
        tube(s, IRON, [c * 1.0, 5.75, sn * 1.0], [c * 0.86, 6.1, sn * 0.86], 0.05, 5);
      }
      s.add(new TorusGeometry(0.98, 0.04, 4, 12), IRON, 0, 5.75, 0, Math.PI / 2, 0, 0);
      s.surf(null);
      s.rock(1.05, 0, 5.75, 0, OBS, 1, 0.6, 1, 21, 1, 0.3);
      crystal(g, 0, 5.75, 0, 4.2, GEO5[0]);
      crystal(g, 0.35, 5.75, 0.2, 2.6, GEO5[1], 0.35, 1, 0.1);
      crystal(g, -0.3, 5.75, -0.25, 2.2, GEO5[4], -0.3, 1, -0.2);
    },
    { glowAnim: 'throb' },
  );
  def(
    'urn',
    (s, g) => {
      // (the Narrows' was pink plaster)
      s.add(facet(new CylinderGeometry(0.95, 0.55, 1.8, 6)), OBS2, 0, 0.9, 0);
      s.add(facet(new CylinderGeometry(0.7, 0.95, 0.45, 6)), OBS, 0, 2.0, 0);
      g.add(new CylinderGeometry(0.62, 0.62, 0.2, 6), LAVA.hot, 0, 2.2, 0);
    },
    { glowAnim: 'flicker' },
  );
  // (REBUILT, round 12: it was seven squashed lumps piled up; the owner's GPU review: "piles of plain discs". Now one column of
  //  banded rock under a cap: world/props/hoodoo.js)
  def('hoodoo', hoodoo, { reach: 1100, far: farFrom(hoodoo) });
  def(
    'geodegiant',
    (s, g) => {
      // A GEODE THE SIZE OF A HOUSE, split, lying open to the sky: the mesa is where these people quarry them (the owner, of the
      // paper lanterns that were here: "I don't like there being balloons outside on the surface .. this is a hot planet, a hot
      // balloon would have terrible lift .. make the surface way cooler, lots more stuff"). Black rind; the cut face a hollow
      // twelve metres across, lit, with crystal standing out of it as long as a mast. White here: coloured where it is put.
      // (r17, the review of round 16, W5: "dark rocks with white spots like cow hide; read as toys". The spars were WHITE
      //  light (the prop never took the colour it is put with: `tintGlow` was missing), and many stood out through the back of
      //  the rind, which overlapped the hollow. Now it is built as a geode is: a rough rind, sawn flat across; the cut shows
      //  a band of dark rind, then pale banded agate, then the hollow, a bowl lined with crystal: the spars grow from its
      //  walls towards the opening, deep in their colour at the root and pale at the point, none through the rind.)
      const r = makeRng(53),
        TILT = 0.95,
        ny = Math.cos(TILT),
        nz = Math.sin(TILT),
        C = [0, 3.7, 0.7], // (the middle of the cut face; it looks along (0, ny, nz))
        E2 = [0, -nz, ny], // (across the face, the other way from x)
        RH = 5.0, // (the hollow's radius at the cut)
        DEPTH = 2.4,
        bowlW = (d) => (d < RH ? -DEPTH * (1 - (d / RH) ** 2) : -0.05),
        at = (u, v, w) => [C[0] + u, C[1] + v * E2[1] + w * ny, C[2] + v * E2[2] + w * nz];
      // the rind: a boulder, sawn across: whatever of it stood above the cut is pressed down on to it, and inside the hollow's
      // ring down on to the bowl, so the rind itself is the hollow's wall
      const v0 = s.p.length;
      s.rock(6.6, C[0], C[1] - 2.2 * ny, C[2] - 2.2 * nz, 0x2a2428, 1.12, 0.95, 1.08, 31, 2, 0.28, OBS); // (big enough across the cut for the agate's ring to lie on it all round)
      {
        const P = s.p,
          N = s.n,
          Cc = s.c;
        for (let i = v0; i < P.length; i += 3) {
          const dx = P[i] - C[0],
            dy = P[i + 1] - C[1],
            dz = P[i + 2] - C[2],
            w = dy * ny + dz * nz,
            u = dx,
            v = dy * E2[1] + dz * E2[2],
            d = Math.hypot(u, v),
            wt = bowlW(d);
          if (w <= wt) continue;
          const q = at(u, v, wt);
          ((P[i] = q[0]), (P[i + 1] = q[1]), (P[i + 2] = q[2]));
          if (d < RH) {
            // (the bowl's wall: facing into the hollow, and lit by its crystal)
            const k = d / RH,
              gx = (-u / RH) * k * 0.9,
              gv = (-v / RH) * k * 0.9,
              L = Math.hypot(gx, gv, 1);
            N[i] = gx / L;
            N[i + 1] = (gv * E2[1] + ny) / L;
            N[i + 2] = (gv * E2[2] + nz) / L;
            for (let c = 0; c < 3; c++) Cc[i + c] = 0.05 + 0.06 * (1 - k); // (dark, the crystal's light on it near the bottom)
          } else ((N[i] = 0), (N[i + 1] = ny), (N[i + 2] = nz));
        }
      }
      // the cut's bands: dark rind outside, pale agate in fine bands, the lip of the hollow (a lathe round the face's axis)
      {
        const prof = [
            [5.95, -1.3],
            [6.1, 0.06],
            [5.9, 0.1],
            [5.6, 0.12],
            [5.3, 0.1],
            [5.02, 0.05],
            [4.9, -0.45],
          ].map(([x, y]) => new Vector2(x, y)),
          lg = new LatheGeometry(prof, 18),
          lp = lg.attributes.position,
          cols = [];
        for (let i = 0; i < lp.count; i++) {
          const rr = Math.hypot(lp.getX(i), lp.getZ(i)),
            c =
              rr > 6.0
                ? [0.06, 0.05, 0.055]
                : rr > 5.75
                  ? [0.24, 0.23, 0.25]
                  : rr > 5.45
                    ? [0.11, 0.1, 0.12]
                    : rr > 5.15
                      ? [0.32, 0.31, 0.33]
                      : [0.12, 0.11, 0.13];
          cols.push(...c);
        }
        lg.setAttribute('color', new BufferAttribute(new Float32Array(cols), 3));
        s.add(lg, WHT, C[0], C[1], C[2], TILT, 0, 0);
      }
      // the crystal: spars from the bowl's wall towards the opening, the tallest from the bottom; none reaches past the cut
      for (let i = 0; i < 18; i++) {
        const a = r() * 6.283,
          d = i < 12 ? Math.sqrt(r()) * 3.9 : 4.0 + r() * 0.7,
          u = Math.cos(a) * d,
          v = Math.sin(a) * d,
          w = bowlW(d) - 0.15,
          // (out of the wall: towards the axis and the open air)
          du = (-u / RH) * 0.75 + (r() - 0.5) * 0.3,
          dv = (-v / RH) * 0.75 + (r() - 0.5) * 0.3,
          dl = Math.hypot(du, dv, 1),
          dw = 1 / dl,
          h = Math.min(1.4 + r() * 3.4 * (1 - d / 6), (0.35 - w) / dw),
          wd = h * 0.11 + 0.2,
          k = 0.8 + r() * 0.4,
          foot = at(u, v, w),
          dir = [du / dl, (dv / dl) * E2[1] + dw * ny, (dv / dl) * E2[2] + dw * nz];
        g.add(
          aim(
            sparGeo(h, wd, 0, h, (t, f) => {
              const q = k * (0.14 + 0.95 * t * t * t) * FACE[f];
              return [q, q, q];
            }),
            dir[0],
            dir[1],
            dir[2],
          ),
          WHT,
          foot[0],
          foot[1],
          foot[2],
        );
      }
    },
    { glowAnim: 'throb', reach: 1400, lights: true, tintGlow: true }, // (r17: `tintGlow`: its crystal takes the colour it is put with, as was always meant)
  );
  def(
    'monolith',
    (s, g) => {
      // A STANDING STONE OF BLACK GLASS, twelve metres, with a band and a seam of crystal let into it (coloured where it is
      // put). (The review of 11 December: it was two boxes.) It tapers and leans a little, its head is struck off at a
      // slant, it stands in a socket of smaller stones, and where the band of crystal is let in, crystal has gone on
      // growing out of it.
      // (THE REVIEW OF 12 DECEMBER: still a box with a sloped top. Now it is knapped: seven faces round and four courses up,
      //  each corner pushed in or out a little, so that every face is a flake of its own and catches the light its own way,
      //  and the top struck off at a slant across the faces. It stands on a stepped socket.)
      const body = new CylinderGeometry(1, 1, 12, 7, 8),
        bp = body.attributes.position,
        r = makeRng(37),
        jit = {};
      for (let i = 0; i < bp.count; i++) {
        const x = bp.getX(i),
          y = bp.getY(i),
          z = bp.getZ(i),
          t = (y + 6) / 12,
          key = Math.round(Math.atan2(z, x) * 100) + ':' + Math.round(y * 10),
          j = jit[key] ?? (jit[key] = Math.hypot(x, z) < 1e-3 ? 1 : 0.9 + r() * 0.2);
        bp.setXYZ(i, x * 1.62 * (1 - 0.22 * t) * j, y + (y > 5.9 ? x * 0.55 : 0), z * 0.76 * (1 - 0.2 * t) * j);
      }
      const flat = body.index ? body.toNonIndexed() : body;
      flat.computeVertexNormals();
      body.dispose();
      s.add(flat, OBS, 0, 6, 0, 0, 0, 0.03);
      s.box(3.8, 1.0, 2.0, 0, 0, 0, OBS2);
      s.box(4.6, 0.4, 2.8, 0, -0.3, 0, OBS);
      for (const [x, z, k] of [
        [2.3, 0.4, 0.9],
        [-2.2, -0.5, 0.7],
        [0.6, 1.3, 0.6],
        [-1, -1.3, 0.55],
      ])
        s.rock(k, x, 0.25, z, OBS2, 1.2, 0.7, 1, 3 + x, 0, 0.4, OBS);
      // THE CRYSTAL IN IT (GPU review 2, DEEPS-H17: "black bollards with a white band": the band and the seam were flat glowing
      // boxes, white because the colour it is put with did not reach its light). Now a groove cut round the stone with a crust
      // of spars grown out of it, all round, each aimed out of the stone's face; and up its front a crack that crystal has
      // filled, spars breaking out of it along its length. Their light is white graded dark to bright, and takes the colour the
      // stone is put with (`tintGlow`), as the geodes on the roofs do: so each stone glows in one of the five.
      const W3 = [0.9, 0.9, 0.9],
        ring = (y, n, h0) => {
          const t = y / 12,
            rx = 1.62 * (1 - 0.22 * t),
            rz = 0.76 * (1 - 0.2 * t);
          // (the groove: a band of darker, rougher stone a little proud of the face)
          s.add(new CylinderGeometry(1, 1, 0.55, 14), OBS2, 0, y, 0, 0, 0, 0.03, rx * 1.02, 1, rz * 1.04);
          for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2 + (i % 3) * 0.13,
              cx = Math.cos(a) * rx,
              cz = Math.sin(a) * rz,
              nl = Math.hypot(cx / (rx * rx), cz / (rz * rz)),
              nx = cx / (rx * rx) / nl,
              nz = cz / (rz * rz) / nl;
            crystal(g, cx * 0.92, y - 0.1 + (i % 2) * 0.18, cz * 0.92, h0 * (0.6 + ((i * 7) % 5) * 0.16), W3, nx, 0.35 + (i % 3) * 0.15, nz);
          }
        };
      ring(8.6, 13, 1.25);
      // the crack up its front, crystal in it: a dark seam and spars breaking out of it along its length
      // (r16, the review of round 15: "the shards on the front face are stuck flat on a vertical face with nothing under them".
      //  The spars that stood out of the crack are gone: the crystal is IN the crack, a lit vein down the middle of the dark
      //  seam, two centimetres proud of it. Seam and vein run unbroken from one point of the crack to the next (they were six
      //  separate strokes, each turned its own way). Shards stand only in the bowls on the ledge.)
      // (r17, the review of round 16, DE4: that vein "reads as a painted crack, not a crystal vein: no width, no depth, no
      //  facets". Now a GROOVE: the glass split open, its lips standing out of the face, dark walls down to a floor of dim
      //  crystal, small lit facets standing in it, widest at the foot; laid on the stone's own faces: props/monoseam.js)
      const bodyTris = flat.attributes.position.array, // (already where it stands: the kit's `add` moved it in place)
        FRONT = Array.from({ length: 8 }, (_, i) => [Math.sin(i * 1.9) * 0.35, 1.45 + i * 0.82]),
        BACK = Array.from({ length: 6 }, (_, i) => [-0.3 + Math.sin(i * 2.2) * 0.3, 1.3 + i * 1.05]),
        crack = (pts, sign, wFoot, wTop, seed) => {
          const v = monoSeam(bodyTris, pts, sign, wFoot, wTop, seed);
          s.add(v.solid, WHT, 0, 0, 0);
          g.add(v.glow, WHT, 0, 0, 0);
        };
      crack(FRONT, 1, 0.34, 0.11, 11);
      // (round 14, DEEPS JOB 2 "the monolith: plain and very dark". Black glass is black; what it lacked was the light of its own
      //  crystal on it, and anything on its back. Now a second, shorter vein of crystal up its back, and THE CRYSTALS' LIGHT ON
      //  THE GLASS: every vertex of the stone near a spar and facing it is lifted toward white, so that the tint the stone is put
      //  with (its crystal's colour) is the colour of that light on it: a glow round the band and up both veins, fading into
      //  the black. The stone is cut eight courses up, not four, so the light has places to fall.)
      crack(BACK, -1, 0.26, 0.09, 12);
      // (round 15, DEEPS JOB 5 "still plain and very dark: what is it, in the story of the place?". These stones stand on the mesa
      //  round the great geodes, eight to a ring: the people of the canyon set them up, a henge about each geode, and every stone
      //  is a shrine to the crystal its band is grown with. So it is made to read as a thing people come to: a ledge of dressed
      //  stone at its foot with three offering bowls on it, a shard of the crystal in each, glowing; a cloth knotted round it
      //  under the band with its two tails hanging, and worn, polished glass where hands have touched it beside the crack.
      //  The stone is tinted with its crystal's colour where it is put (`tintGlow`, and the solid with it): the cloth is pale
      //  and takes that colour, dyed for the stone it is tied to; the shards light in it, as the band does.)
      {
        const CLOTH = [0.92, 0.88, 0.8],
          bandY = 7.15,
          bt = bandY / 12,
          brx = 1.62 * (1 - 0.22 * bt),
          brz = 0.76 * (1 - 0.2 * bt);
        // the ledge: two dressed blocks in front of the socket, a step up to its top
        s.box(2.5, 1.15, 0.72, 0, 0.1, 1.36, OBS2); // (it stands on the socket's foot: the socket is sunk 0.6 where it is put)
        s.box(2.7, 0.08, 0.84, 0, 1.25, 1.36, OBS);
        // the bowls (fired clay, the town's red-brown) and the shard in each
        for (const x of [-0.78, 0, 0.78]) {
          s.add(new CylinderGeometry(0.2, 0.13, 0.16, 8), [0.42, 0.22, 0.16], x, 1.41, 1.4);
          s.add(new CylinderGeometry(0.16, 0.16, 0.02, 8), [0.08, 0.05, 0.06], x, 1.49, 1.4);
          crystal(g, x, 1.47, 1.4, 0.32 + (x === 0 ? 0.12 : 0), W3, x * 0.2, 1, 0.15);
        }
        // the cloth: a band knotted round the stone, the knot at its front right, two tails hanging from it
        s.add(new CylinderGeometry(1, 1, 0.3, 14), CLOTH, 0, bandY, 0, 0, 0, 0.03, brx * 1.05, 1, brz * 1.09);
        const kx = brx * 0.62,
          kz = brz * 0.92;
        s.add(new SphereGeometry(0.17, 6, 4), CLOTH, kx, bandY, kz, 0, 0, 0, 1.2, 0.9, 0.8);
        s.add(new BoxGeometry(0.16, 1.5, 0.05), CLOTH, kx + 0.1, bandY - 0.82, kz + 0.06, 0.06, 0.2, -0.1);
        s.add(new BoxGeometry(0.13, 1.1, 0.05), CLOTH, kx - 0.08, bandY - 0.62, kz + 0.08, 0.1, -0.15, 0.12);
      }
      {
        const L = [];
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          L.push([Math.cos(a) * 2.0, 8.6, Math.sin(a) * 1.15, 2.3, 0.8]);
        }
        // (and the light of the three shards on the ledge, on the stone's foot and the ledge, and a hand-worn sheen up the crack)
        for (const x of [-0.78, 0, 0.78]) L.push([x, 1.7, 1.4, 1.6, 0.55]);
        L.push([0.1, 2.5, 1.0, 1.1, 0.35]);
        // (the vein's light on the glass beside it: stronger and wider at its foot, where the groove is widest)
        for (const [x, y] of FRONT) L.push([x, y, 1.05, 1.5 - (y - 1.45) * 0.07, 0.62 - (y - 1.45) * 0.04]);
        for (const [x, y] of BACK) L.push([x, y, -1.05, 1.3 - (y - 1.3) * 0.06, 0.5 - (y - 1.3) * 0.03]);
        const P3 = s.p,
          N3 = s.n,
          C3 = s.c;
        for (let v = 0; v < P3.length; v += 3) {
          let k = 0;
          for (const [x, y, z, rr, st] of L) {
            const dx = x - P3[v],
              dy = y - P3[v + 1],
              dz = z - P3[v + 2],
              d = Math.hypot(dx, dy, dz);
            if (d >= rr) continue;
            const f = (N3[v] * dx + N3[v + 1] * dy + N3[v + 2] * dz) / Math.max(d, 1e-3);
            if (f > -0.2) k += st * (1 - d / rr) ** 2 * (0.4 + 0.6 * Math.max(0, f));
          }
          if (k <= 0) continue;
          k = Math.min(k, 1.2);
          for (let c = 0; c < 3; c++) C3[v + c] = C3[v + c] + (0.7 - C3[v + c]) * 0.38 * k;
        }
      }
    },
    { glowAnim: 'throb', reach: 1200, lights: true, tintGlow: true },
  );
  // ── THE CINDERBACK'S PARTS ──
  // (The owner, of the first of them: "that turtle needs more details .. no paper thin flat edges .. the open mouth .. ensure the
  //  turtle has depth", and of its belly: "its underside looks weirdly flat .. turtle undersides have texture and more shell".
  //  So: nothing of it is a sheet. Every plate is a bevelled block, every opening has something behind it, and it has a BODY
  //  between its two shells.) Its hide is SKIN, its plates the two obsidians, its claws and teeth BONE.
  def(
    'tortneck',
    (s, g) => {
      // one joint of its neck or its tail, along Z: 4.4 long and five through at scale 1. A barrel of hide in two folds, the fire
      // in it showing where one joint meets the next; a row of scales down its back and two down each flank.
      const NY = 8; // (drawn eight over its origin: `ember` is hottest low. The show allows for it)
      s.add(new CylinderGeometry(2.5, 2.5, 4.7, 10), SKIN, 0, NY, 0, Math.PI / 2);
      for (const z of [-1.3, 1.1]) s.torus(2.42, 0.5, 0, NY, z, OBS, 0, 0, Math.PI * 2, 10);
      g.add(new CylinderGeometry(2.2, 2.2, 5.4, 8), LAVA.mid, 0, NY, 0, Math.PI / 2);
      for (const [an, r, h] of [
        [0, 1.25, 1.6],
        [-0.78, 1.0, 0.9],
        [0.78, 1.0, 0.9],
        [-1.56, 0.9, 0.65],
        [1.56, 0.9, 0.65],
      ])
        for (const z of [-1.2, 1.0]) {
          const c = spike(r, h, 4);
          c.translate(0, 2.4, 0);
          c.rotateZ(an);
          s.add(c, an ? OBS : OBS2, 0, NY, z + (an ? 0.5 : 0));
        }
    },
    { reach: 5000 },
  );
  def(
    'tortshell',
    (s, g) => {
      // THE CINDERBACK'S SHELL AND BODY (the owner, of the Wyrm that was here: "we have wyrms on like 2 or 3 other maps already ..
      // what about a demonic lava turtle .. it better look big and intimidating, and lavay, spikey, very detailed").
      // ABOVE: a dome of FIRE seventy metres by ninety by twenty-four, and over it forty-five six-sided scutes of black glass
      // that do not meet, so the fire shows in every joint: each a stepped slab, a low pyramid on it, a spike out of that, the
      // length of a mast along the spine; a crater in the top with a pool of fire in it.
      // ROUND IT: twenty-four marginal scutes, blocks four metres thick, a spike out of each, fire between each and the next;
      // they arch up at the front, over its neck.
      // BETWEEN: its body, hide, with a collar of it where each leg, the neck and the tail come out.
      // UNDER: its PLASTRON. Twelve scutes in six pairs as a turtle's are (gular, humeral, pectoral, abdominal, femoral, anal),
      // each a bevelled block with a second step and a blunt stud under it, fire in the seam down the middle and in every seam
      // across; and the BRIDGE each side that joins it to the rim between the legs.
      // The rim is YB over the origin and the studs under the plastron come down to it: `ember` is hottest low, so the studs
      // are red hot, the plates over them black with the fire in their cracks.
      const A = 34,
        B = 24,
        C = 44,
        YB = 14,
        P0 = YB - 8.5,
        put = (geo, N, col, x, y, z) => {
          geo.applyQuaternion(QV.setFromUnitVectors(UPV, N));
          s.add(geo, col, x, y, z);
        };
      // (the fire under them: dull red at the rim, brighter at the crown)
      const DOME = LAVA.glow;
      g.add(
        new SphereGeometry(1, 20, 8, 0, 6.2832, 0, Math.PI / 2),
        [LAVA.glow[0] * 0.7, LAVA.glow[1] * 0.7, LAVA.glow[2] * 0.7],
        0,
        YB,
        0,
        0,
        0,
        0,
        A - 1.5,
        B - 1.5,
        C - 1.5,
        DOME,
      );
      let n = 0;
      for (const [ph, cnt] of [
        [0.22, 4],
        [0.5, 9],
        [0.82, 14],
        [1.14, 18],
        [1.44, 21],
      ]) {
        // (as many in each ring as leave a metre of fire between one and the next, and the same distance apart all the
        //  way round it: the ring is an ellipse, so they are set out by length along it, not by angle)
        const K = 240,
          arc = [0];
        for (let k = 1; k <= K; k++)
          arc.push(arc[k - 1] + Math.hypot(A * Math.sin((k / K) * 6.2832), C * Math.cos((k / K) * 6.2832)) * Math.sin(ph) * (6.2832 / K));
        const P = arc[K],
          size = (P / cnt - 0.7) / 1.52;
        for (let i = 0, k = 0; i < cnt; i++, n++) {
          const want = (((i + ph * 3.3) / cnt) % 1) * P;
          if (arc[k] > want) k = 0;
          while (k < K && arc[k + 1] < want) k++;
          const th = ((k + (want - arc[k]) / (arc[k + 1] - arc[k])) / K) * 6.2832,
            sx = Math.sin(ph) * Math.cos(th),
            sy = Math.cos(ph),
            sz = Math.sin(ph) * Math.sin(th),
            N = new Vector3(sx / A, sy / B, sz / C).normalize(),
            h = (ph < 0.6 ? 15 : 11.5 - ph * 2.4) * (0.8 + 0.1 * ((n * 7) % 5)),
            x = A * sx,
            y = YB + B * sy,
            z = C * sz,
            step = facet(new CylinderGeometry(size * 0.56, size * 0.66, 1, 6)),
            pyr = spike(size * 0.5, size * 0.55, 6),
            sp = tipped(size * 0.3, h, 5, OBS);
          // (each scute, as on the turtles in the pictures he sent: a six-sided slab, a smaller one on it, a low pyramid of
          //  the same six sides standing on it, and the spike out of the top of that)
          step.translate(0, 1.8, 0);
          put(step, N, n % 2 ? OBS2 : OBS, x, y, z);
          // (the slabs are of four stones, all of them cracked and alight: the two glasses, an ash and a rust)
          put(facet(new CylinderGeometry(size * 0.79, size * 0.88, 2.6, 6)), N, [OBS, OBS2, ASH, OBS, RUST, OBS2][n % 6], x, y, z);
          pyr.translate(0, 2.3, 0);
          put(pyr, N, n % 4 === 1 ? SOL : n % 2 ? OBS2 : OBS, x, y, z); // (one scute in four has a boss of cold glass)
          sp.translate(0, 2.2 + size * 0.3, 0);
          put(sp, N, WHT, x, y, z);
        }
      }
      for (let i = 0; i < 7; i++) s.rock(3.2, Math.cos(i * 0.9) * 6, YB + B + 0.6, Math.sin(i * 0.9) * 6, i % 2 ? OBS : OBS2, 1, 0.8, 1, 80 + i, 1, 0.4);
      g.cyl(5.4, 5.4, 1.2, 0, YB + B + 0.2, 0, LAVA.hot, 8);
      // the marginals
      const NM = 24;
      for (let i = 0; i < NM; i++) {
        const at = (th) => {
            const cx = Math.cos(th),
              sz = Math.sin(th),
              N = new Vector3(cx / A, 0, sz / C).normalize();
            return { cx, sz, N, yaw: Math.atan2(N.x, N.z), y: YB - 1.9 + 3.6 * Math.pow(Math.max(0, sz), 8) };
          },
          m = at(((i + 0.5) / NM) * 6.2832),
          e = at(((i + 1) / NM) * 6.2832),
          w = Math.hypot(A * m.sz, C * m.cx) * (6.2832 / NM) * 0.9,
          blk = plate(w, 3.8, 8, 0.7),
          fire = new BoxGeometry(1.7, 1.7, 7);
        blk.rotateX(0.22);
        blk.rotateY(m.yaw);
        s.add(blk, i % 4 === 0 ? SOL : [OBS, OBS2, ASH][i % 3], A * m.cx * 0.93, m.y, C * m.sz * 0.93); // (every fourth marginal cold)
        fire.rotateX(0.22);
        fire.rotateY(e.yaw);
        g.add(fire, LAVA.glow, A * e.cx * 0.92, e.y, C * e.sz * 0.92);
        if (m.sz < 0.9) {
          // (none over its neck)
          const sp = tipped(2.4, 10 + (i % 3) * 2.5, 6, OBS2);
          put(sp, new Vector3(m.N.x, 0.1, m.N.z).normalize(), WHT, A * m.cx * 0.93 + m.N.x * 3.2, m.y - 0.6, C * m.sz * 0.93 + m.N.z * 3.2);
        }
      }
      // what is under the dome, and its body
      s.add(new CylinderGeometry(1, 1, 1.6, 20), OBS, 0, YB - 1.2, 0, 0, 0, 0, A * 0.9, 1, C * 0.9);
      s.add(new SphereGeometry(1, 18, 9), SKIN, 0, YB - 4.2, 0, 0, 0, 0, 24, 4, 34.5);
      for (const kx of [-1, 1]) for (const kz of [-1, 1]) s.rock(10.5, kx * 25, YB - 4.4, kz * 27, SKIN, 1, 0.5, 1, 40 + kx + kz * 2, 1, 0.3);
      s.rock(6.5, 0, YB - 7, 32, SKIN, 1.15, 0.8, 1, 45, 1, 0.25);
      s.rock(6, 0, YB - 7, -31, SKIN, 1, 0.75, 1.1, 46, 1, 0.25);
      // the plastron
      [
        [30, 24, 8],
        [24, 15, 14],
        [15, 4, 24],
        [4, -11, 25],
        [-11, -23, 15],
        [-23, -32, 8],
      ].forEach(([z0, z1, hw], r) => {
        const d = z0 - z1,
          zc = (z0 + z1) / 2,
          up = [1.1, 0.5, 0, 0, 0.5, 1.2][r]; // (its ends turn up a little, as a turtle's do)
        g.box(2 * hw - 2.4, 0.3, d + 0.2, 0, P0 + up, zc, LAVA.mid); // (the fire in its seams: behind the plates, seen between them)
        for (const k of [-1, 1]) {
          const w = hw - 0.55,
            x = k * (hw / 2 + 0.05),
            dark = (r + (k > 0 ? 1 : 0)) % 2,
            st = spike(Math.min(w, d) * 0.17, 2.3, 6);
          s.add(plate(w, 1.7, d - 0.5, 0.8), dark ? OBS : OBS2, x, P0 - 0.85 + up, zc);
          s.add(plate(w * 0.68, 0.9, (d - 0.5) * 0.68, 1.1), dark ? OBS2 : OBS, x, P0 - 2.15 + up, zc);
          st.rotateX(Math.PI);
          s.add(st, OBS, x, P0 - 2.6 + up, zc);
        }
      });
      // the bridge
      for (const k of [-1, 1]) {
        g.add(new BoxGeometry(9, 1, 24.5), LAVA.mid, k * 28, P0 + 3.3, 2, 0, 0, k * 0.86);
        for (const [z0, z1] of [
          [15, 4],
          [4, -11],
        ])
          s.add(plate(10.5, 2.4, z0 - z1 - 0.6, 0.7), z0 > 10 ? OBS : OBS2, k * 28.6, P0 + 2.9, (z0 + z1) / 2, 0, 0, k * 0.86);
      }
    },
    { reach: 5000 },
  );
  def(
    'tortleg',
    (s, g) => {
      // one of its legs, standing on its sole (the origin), its front to +Z. A TURTLE'S leg (the owner, of legs forty-five metres
      // long: "you cannot just give a turtle legs 10x longer than usual this needs to be a turtle .. I want it big, just proper
      // proportions"): seventeen metres from sole to hip and as much through. A foot with five toes and a claw on each; a shin
      // and a thigh of hide with the fire showing in the fold of the knee between them; rings of scales, the biggest on its
      // front; spikes on the knee and a spur behind.
      //
      // (16 December: the leg is three parts now, so that it can bend where a tortoise's does: the UPPER ARM (or thigh), a joint
      //  of `tortneck` going from the shoulder inside its body out to the elbow; this, the FOREARM (or shin), the great scaled
      //  column, from the wrist to the elbow; and the FOOT (`tortfoot`), which flexes at the wrist. Drawn from the sole as the
      //  whole leg was, so that `ember` is as hot in the same places: the wrist is TL_WRIST over the origin and the elbow
      //  TL_ELBOW. The show (shows/deeps.js, THE CINDERBACK) puts the wrist and the elbow where its legs' joints are.)
      const put = (geo, nx, ny, nz, col, x, y, z) => s.add(aim(geo, nx, ny, nz), col, x, y, z);
      s.cyl(8.4, 9.3, 2.4, 0, 2.2, 0, SKIN, 10); // (the wrist, where the foot turns under it)
      s.cyl(8.3, 9.1, 11.2, 0, 4.2, 0, SKIN, 10);
      g.cyl(7.6, 7.6, 1.6, 0, 14.4, 0, LAVA.glow, 10); // (the fire in the fold of the elbow)
      s.add(new SphereGeometry(1, 12, 8), SKIN, 0, 15.6, 0, 0, 0, 0, 8.7, 5.2, 8.7); // (the elbow's round)
      s.torus(8.7, 0.85, 0, 4.4, 0, OBS, Math.PI / 2, 0, Math.PI * 2, 12);
      s.torus(8.5, 0.85, 0, 13.6, 0, OBS, Math.PI / 2, 0, Math.PI * 2, 12);
      [
        [5.4, 9.1, 2.5, 0],
        [8.0, 8.9, 2.6, 0.5],
        [10.6, 8.7, 2.6, 0],
        [13.0, 8.6, 2.4, 0.5],
      ].forEach(([y, r, sz, off]) => {
        for (let i = 0; i < 9; i++) {
          const a = ((i + off) / 9) * 6.2832,
            front = 0.75 + 0.5 * Math.max(0, Math.cos(a));
          put(spike(sz * front, 1.5 * front, 4), Math.sin(a), -0.25, Math.cos(a), i % 2 ? OBS : OBS2, Math.sin(a) * (r - 0.4), y, Math.cos(a) * (r - 0.4));
        }
      });
      // spikes on the point of the elbow, and a spur behind it
      for (let i = -1; i <= 1; i++)
        put(spike(1.5, 6 - Math.abs(i), 6), Math.sin(i * 0.5), 0.55, Math.cos(i * 0.5), OBS, Math.sin(i * 0.5) * 7.6, 15.4, Math.cos(i * 0.5) * 7.6);
      put(spike(2, 8, 6), 0, 0.6, -0.8, OBS2, 0, 15, -7.4);
    },
    { reach: 5000 },
  );
  def(
    'tortfoot',
    (s, g) => {
      // ITS FOOT, the sole on the origin, its toes to +Z: a great round pad of glass with five toes and a claw of bone on each, as
      // the foot of the whole leg was. It turns at the wrist (TL_WRIST over the sole): as a giant tortoise lifts a forefoot the
      // wrist bends and the foot hangs, its sole turned back, and it is put down flat again (Commons, "Monster tortoise of
      // galapagos video.webm", 4.5 to 5.4 s). The ball of hide over the wrist keeps the joint closed when it bends.
      const put = (geo, nx, ny, nz, col, x, y, z) => s.add(aim(geo, nx, ny, nz), col, x, y, z);
      s.cyl(9.6, 11.6, 3.2, 0, 0, 0, OBS2, 10);
      s.add(new SphereGeometry(1, 12, 7), SKIN, 0, 3.0, 0, 0, 0, 0, 8.8, 3.4, 8.8);
      for (let i = -2; i <= 2; i++) {
        const a = i * 0.5;
        s.rock(3.1, Math.sin(a) * 10.6, 1.7, Math.cos(a) * 10.6, OBS2, 1, 0.75, 1, 60 + i, 1, 0.25);
        put(spike(1.7, 7.5, 6), Math.sin(a), -0.38, Math.cos(a), BONE, Math.sin(a) * 12.2, 2.4, Math.cos(a) * 12.2);
      }
    },
    { reach: 5000 },
  );
  def(
    'torthead',
    (s, g) => {
      // ITS HEAD, looking along +Z from the end of its neck. (Drawn Y over its origin: `ember` is hottest low down, and a head
      // is not standing in the lake. The show allows for it.) A skull and a snout of rock, the upper beak hooked down at the end
      // of it; a cutting edge down each side of the mouth, a row of teeth under it and a fang at the front; and INSIDE the mouth,
      // above those edges, its ribbed roof, dull red at the front and white hot at the gullet. Eyes of fire with a slit in them,
      // set back under brows; cheeks; nostrils; a crest down the skull and three horns swept back each side of it.
      const Y = 10,
        put = (geo, nx, ny, nz, col, x, y, z, to = s) => to.add(aim(geo, nx, ny, nz), col, x, y, z),
        top = (x, z) => Y + 0.8 + 4.84 * Math.sqrt(Math.max(0.05, 1 - (x / 6.5) ** 2 - ((z - 4.6) / 8.06) ** 2));
      s.rock(6.2, 0, Y + 0.8, 4.6, OBS, 1.05, 0.78, 1.3, 71, 2, 0.2);
      s.rock(4.5, 0, Y + 0.1, 11.2, OBS2, 0.95, 0.68, 1.25, 72, 2, 0.16);
      put(tipped(2.7, 6.4, 6, OBS), 0, -0.72, 0.69, WHT, 0, Y - 0.2, 14.6);
      // the mouth: its roof and its gullet (the jaw is its own thing: the show opens it)
      g.box(6.4, 0.7, 13, 0, Y - 4.6, 8.5, MAW);
      g.ball(2.2, 0, Y - 4.4, 2.8, LAVA.hot);
      for (let j = 0; j < 5; j++) s.add(new CylinderGeometry(0.55, 0.55, 6.2, 6), OBS, 0, Y - 4.6, 4.8 + j * 2.2, 0, 0, Math.PI / 2); // (the ribs of its palate)
      for (const k of [-1, 1]) {
        s.box(1.5, 2.6, 12.5, k * 3.9, Y - 5.6, 9.2, OBS2, -k * 0.1, 0, k * 0.12);
        for (let j = 0; j < 6; j++) {
          const t = spike(j === 5 ? 0.9 : 0.6, j === 5 ? 3 : 1.7, 5);
          t.rotateX(Math.PI);
          s.add(t, BONE, k * (4.25 - j * 0.2), Y - 5.5, 3.8 + j * 2);
        }
        s.rock(3.5, k * 4.9, Y - 1.6, 3.4, SKIN, 0.8, 1, 1.25, 73 + k, 1, 0.25);
        // (ITS BROWS. They were a lump of rock over each eye; the owner: "the turtle's heavy eyebrows look kinda silly .. maybe if
        //  you reshape the eyebrow area a bit so it is a bit more angry?" Each is a slab of cold glass now, thin, set aslant:
        //  low over the inner corner of the eye and rising to a point behind the outer one, so the two make a V. A scowl.)
        s.box(4.4, 0.75, 4.6, k * 4.75, Y + 2.45, 8.9, SOL, k * 0.22, 0.1, k * 0.46);
        put(spike(0.55, 3.2, 5), k * 0.75, 0.6, -0.35, SOL, k * 6.3, Y + 3.5, 7.6);
        // (THE EYE, under the brow and not through it. It was a ball 1.65 across the middle with its top a quarter of a metre
        //  ABOVE the top of the slab over it; the owner: "the turtle's eyes are clipping through the top of his eyebrows". It
        //  is lower and flatter now: its top is under the slab's underside at the middle and inside the slab at the inner
        //  corner, where the brow comes down over it; open at the outer corner, where the brow lifts. Its slit goes with it.)
        g.add(new SphereGeometry(1, 10, 8), LAVA.hot, k * 4.9, Y + 1.35, 8.8, 0, 0, 0, 1.45, 0.95, 1.45);
        s.add(new SphereGeometry(1, 6, 5), SOL, k * 6.1, Y + 1.35, 9.2, 0, 0, 0, 0.4, 0.92, 0.5);
        s.rock(1.9, k * 5.1, Y + 0.3, 8.8, SOL, 0.9, 0.4, 1.4, 77 + k, 1, 0.25);
        g.ball(0.5, k * 1.3, Y + 1.7, 15.4, LAVA.hot);
        for (let j = 0; j < 3; j++) {
          put(tipped(1.4, 9.5 - j * 1.6, 6, OBS), k * (0.3 + j * 0.3), 0.55 - j * 0.1, -0.8, WHT, k * (2.6 + j * 1.8), Y + 3.9 - j * 0.9, 1 - j * 2.3);
          put(facet(new CylinderGeometry(1.7, 2.1, 0.9, 6)), k * 0.42, 0.9, 0, j % 2 ? OBS : SOL, k * 2.8, top(k * 2.8, 2.8 + j * 3.4) - 0.2, 2.8 + j * 3.4);
        }
      }
      for (let j = 0; j < 5; j++) put(spike(0.8, 2.8 - j * 0.3, 5), 0, 1, -0.25, SOL, 0, top(0, 1 + j * 2) - 0.3, 1 + j * 2);
    },
    { reach: 5000 },
  );
  def(
    'tortjaw',
    (s, g) => {
      // ITS LOWER JAW, hinged at the origin and lying along +Z: the show opens it. Not a board (the owner: "no paper thin flat
      // edges .. the open mouth .. ensure the turtle has depth"): a jaw five metres deep with a chin, the lower beak hooked up
      // at the end of it, a cutting edge and teeth along each side, and between those edges the floor of its mouth, a trough
      // with the fire in it and its tongue lying in that; a pouch of hide under its throat and three spikes under its chin.
      const put = (geo, nx, ny, nz, col, x, y, z) => s.add(aim(geo, nx, ny, nz), col, x, y, z);
      const J = 10; // (drawn ten over its hinge, as the head is over its origin)
      s.add(new SphereGeometry(1, 12, 7), OBS, 0, J - 3.6, 7.4, 0, 0, 0, 4.4, 2.7, 7.6);
      g.box(5.2, 0.5, 11, 0, J - 1.2, 7, MAW);
      g.add(new SphereGeometry(1, 10, 6), [LAVA.mid[0] * 0.5, LAVA.mid[1] * 0.5, LAVA.mid[2] * 0.5], 0, J - 0.9, 6.2, 0, 0, 0, 2.3, 0.9, 4.8);
      put(tipped(2, 4.2, 6, OBS), 0, 0.62, 0.78, WHT, 0, J - 1.8, 13.2);
      for (const k of [-1, 1]) {
        s.box(1.3, 2, 12, k * 2.95, J - 1.5, 7.2, OBS2, -k * 0.08);
        for (let j = 0; j < 6; j++) s.add(spike(j === 5 ? 0.85 : 0.55, j === 5 ? 2.6 : 1.6, 5), BONE, k * (3.3 - j * 0.16), J + 0.4, 2.6 + j * 2);
        put(spike(0.9, 3, 5), k * 0.3, -0.85, -0.3, SOL, k * 1.9, J - 5.6, 6.5);
      }
      put(spike(1.1, 3.6, 5), 0, -0.85, -0.2, SOL, 0, J - 6, 9);
      s.rock(3.3, 0, J - 4.4, 2.6, SKIN, 1.1, 0.75, 1.3, 79, 1, 0.25);
    },
    { reach: 5000 },
  );
  def(
    'titanegg',
    (s, g) => {
      // ONE OF ITS EGGS (the owner: "have a clutch of glowing lavay turtle eggs near it that we can see from the track too ..
      // very big turtle very big eggs"): nine metres tall at scale 1. An egg of FIRE, and on it a shell of black glass that has
      // cracked all over as the thing in it grows: eighty plates that no longer meet, so the fire shows between every one and
      // the next; some of them gone near the top, where it will break out. It stands in a ring of hot stone.
      const R = 3.6,
        egg = (p) => {
          // (a ball made an egg: taller, and narrower above its middle than below)
          const k = p.y > 0 ? 1 - 0.2 * p.y * p.y : 1;
          return p.set(p.x * k * R, p.y * 1.32 * R + 4.5, p.z * k * R);
        },
        // (REBUILT, round 12: the owner's GPU review, DEEPS-G19, "an egg made of flat orange triangles". The plates were single
        //  triangles with no thickness, eighty of them: paper thin, seen through edge on, and so few and so even that the egg read as
        //  a lattice. Now 320 plates (an icosahedron cut three times, its corners jittered), each a slab of black glass 0.3 m thick, its outer face smaller than its inner (the edges broken
        //  back, so the cracks are wide at the surface and close up deep down, where the fire is), each pushed out, shrunk and tipped
        //  by its own amount, each its own shade of glass, cooler and greyer where it has been longest from the fire; more gone near
        //  the top where it will break out.)
        ico = new IcosahedronGeometry(1, 3),
        P = ico.attributes.position,
        a = new Vector3(),
        b = new Vector3(),
        c = new Vector3(),
        m = new Vector3(),
        pos = [],
        cols = [],
        G1 = rgb(OBS2),
        G2 = [0.06, 0.05, 0.07],
        GR = [0.16, 0.14, 0.15],
        tri = (A, B, C, O, k) => {
          const ux = B[0] - A[0],
            uy = B[1] - A[1],
            uz = B[2] - A[2],
            vx = C[0] - A[0],
            vy = C[1] - A[1],
            vz = C[2] - A[2],
            nx = uy * vz - uz * vy,
            ny = uz * vx - ux * vz,
            nz = ux * vy - uy * vx,
            mx = (A[0] + B[0] + C[0]) / 3 - O[0],
            my = (A[1] + B[1] + C[1]) / 3 - O[1],
            mz = (A[2] + B[2] + C[2]) / 3 - O[2];
          if (nx * mx + ny * my + nz * mz < 0) pos.push(...A, ...C, ...B);
          else pos.push(...A, ...B, ...C);
          for (let q = 0; q < 3; q++) cols.push(...k);
        };
      // (every corner of the net moved its own way over the egg, the same for each plate that shares it: the cracks wander and the
      //  plates are all sizes, not a geodesic net of straight lines)
      const jit = (v) => {
        const hx = Math.sin(Math.round(v.x * 50) * 12.99 + Math.round(v.y * 50) * 78.23 + Math.round(v.z * 50) * 37.72) * 43758.55,
          hy = Math.sin(Math.round(v.x * 50) * 93.98 + Math.round(v.y * 50) * 67.34 + Math.round(v.z * 50) * 11.13) * 24634.63,
          hz = Math.sin(Math.round(v.x * 50) * 41.37 + Math.round(v.y * 50) * 19.91 + Math.round(v.z * 50) * 73.15) * 35791.21;
        v.x += (hx - Math.floor(hx) - 0.5) * 0.2;
        v.y += (hy - Math.floor(hy) - 0.5) * 0.2;
        v.z += (hz - Math.floor(hz) - 0.5) * 0.2;
        return v.normalize();
      };
      for (let i = 0; i < P.count; i += 3) {
        jit(a.fromBufferAttribute(P, i));
        jit(b.fromBufferAttribute(P, i + 1));
        jit(c.fromBufferAttribute(P, i + 2));
        m.copy(a)
          .add(b)
          .add(c)
          .multiplyScalar(1 / 3);
        const h = Math.sin(i * 12.9898) * 43758.5453,
          r = h - Math.floor(h),
          h2 = Math.sin(i * 78.233) * 43758.5453,
          r2 = h2 - Math.floor(h2);
        if ((m.y > 0.5 && r < 0.42) || (m.y > 0.2 && r < 0.08)) continue; // (a plate that has fallen off)
        const shO = 0.62 + r2 * 0.26, // (its outer face, broken back)
          shI = shO + 0.12,
          lift = 1.015 + r * 0.05,
          tone = r2 < 0.2 ? GR : r < 0.5 ? G1 : G2,
          O = [],
          I = [];
        for (const v of [a, b, c]) {
          const o = v.clone().sub(m).multiplyScalar(shO).add(m).normalize().multiplyScalar(lift),
            n = v
              .clone()
              .sub(m)
              .multiplyScalar(shI)
              .add(m)
              .normalize()
              .multiplyScalar(lift - 0.075);
          egg(o);
          egg(n);
          O.push([o.x, o.y, o.z]);
          I.push([n.x, n.y, n.z]);
        }
        const ctr = [0, 0, 0];
        for (const q of [...O, ...I]) for (let j = 0; j < 3; j++) ctr[j] += q[j] / 6;
        tri(O[0], O[1], O[2], ctr, tone);
        tri(I[0], I[2], I[1], ctr, tone);
        for (let k = 0; k < 3; k++) {
          const k2 = (k + 1) % 3;
          tri(O[k], O[k2], I[k], ctr, tone);
          tri(O[k2], I[k2], I[k], ctr, tone);
        }
      }
      ico.dispose();
      const shell = new BufferGeometry();
      shell.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
      shell.setAttribute('color', new BufferAttribute(new Float32Array(cols), 3));
      shell.computeVertexNormals();
      s.add(shell, [1, 1, 1]);
      const core = new SphereGeometry(1, 14, 10),
        cp = core.attributes.position;
      for (let i = 0; i < cp.count; i++) {
        egg(a.fromBufferAttribute(cp, i));
        cp.setXYZ(i, a.x, a.y, a.z);
      }
      core.computeVertexNormals();
      g.add(core, LAVA.mid, 0, 0, 0, 0, 0, 0, 1, 1, 1, LAVA.glow);
      s.rock(2.2, 2.6, 0.5, 1.2, OBS2, 1, 0.5, 1, 91, 1, 0.5);
      s.rock(1.8, -2.4, 0.4, -1.6, OBS, 1, 0.5, 1, 92, 1, 0.5);
    },
    { anim: 'ember', glowAnim: 'throb', reach: 2500, lights: true },
  );
  def(
    'overhang',
    (s, g) => {
      // rock that hangs out of the wall over the road: a brow of it, twenty metres along the wall, reaching ten out (+Z), with
      // fire in the cracks underneath. Its back is buried in the wall
      // (REBUILT: it was two boxes turned and a few rocks. Rock is not sawn: now the brow is built of lumps of the wall's own
      //  basalt, flattened and leaning out in the way the strata run, the lower lip ragged with blocks that have half come away,
      //  and teeth hanging from its underside where the fire licks it)
      for (const [x, y, z, r, sx, sy, sz, seed] of [
        [-6.5, 1.6, 2.4, 6.2, 1.25, 0.55, 1.15, 101],
        [3.5, 1.9, 2.8, 6.8, 1.3, 0.5, 1.2, 102],
        [9.5, 1.0, 1.6, 4.4, 1.1, 0.7, 1.1, 103],
        [-1.5, 0.2, 6.6, 5.6, 1.4, 0.5, 1.0, 104],
        [-8, 2.2, 5.5, 4.4, 1.0, 0.75, 1.0, 105],
        [7.5, 1.5, 6.5, 5.0, 1.1, 0.6, 1.0, 106],
        [0.5, -1.0, 9.4, 3.8, 1.2, 0.6, 0.9, 107],
        [-4.5, -1.4, 8.6, 3.0, 1.0, 0.7, 1.0, 108],
        // (its root, let deep into the wall behind)
        [-4, 1.4, -2.5, 6.6, 1.5, 0.6, 0.8, 109],
        [6, 1.2, -2.5, 6.2, 1.4, 0.6, 0.8, 110],
      ])
        // (round 12: of the wall's own basalt, as the wall is drawn, not black glass: from the road it read as "pure black shapes
        //  with no form", the owner's GPU review, DEEPS-G3)
        // (round 13: the brow's lumps in finer facets, so its undersides read as broken rock and not as a few big planes)
        s.rock(r, x, y, z, BASALT[seed % 5], sx, sy, sz, seed, 2, 0.42, BASALT[(seed + 2) % 5]);
      for (const [x, z, h, seed] of [
        [-5, 6.8, 2.2, 111],
        [2.2, 8.2, 2.8, 112],
        [6.4, 5.4, 1.8, 113],
        [-1.2, 10.4, 1.6, 114],
      ])
        s.rock(0.9, x, -2.6 - h * 0.4, z, OBS, 0.8, h, 0.8, seed, 1, 0.45);
      // (round 13: the owner's GPU review still saw "two straight, flat, bright-yellow bars" under it: the round-12 cracks were
      //  sweeps along a gentle sine, wide and white-hot. Rock cracks in short straight runs that break at angles: now each crack
      //  is a random walk of half-metre steps, each turned sharply off the last, narrow (4 to 14 cm), widest and hottest in its
      //  middle, with a branch or two forking off it; and dimmer, red-orange, so it glows and does not blow out to white)
      const CR = makeRng(131),
        crack = (x0, z0, l, dx, dz, w0, heat) => {
          const n = Math.max(3, Math.round(l / 0.45) + 1),
            pts = [];
          let x = x0,
            z = z0;
          for (let j = 0; j < n; j++) {
            pts.push([x, 0, z]);
            const turn = (CR() - 0.5) * 1.3;
            x += (dx * Math.cos(turn) - dz * Math.sin(turn)) * 0.45;
            z += (dz * Math.cos(turn) + dx * Math.sin(turn)) * 0.45;
          }
          const ws = pts.map((_, j) => w0 * (0.35 + 0.65 * Math.sin((Math.PI * (j + 0.5)) / n)) * (0.7 + CR() * 0.6));
          g.add(
            sweep(
              pts,
              4,
              (j) => [0.07, ws[j]],
              [0, 1, 0],
              (j) => {
                const k = heat * (0.35 + 0.65 * (ws[j] / w0));
                return [2.1 * k, 0.36 * k, 0.04 * k];
              },
            ),
            WHT,
            0,
            -2.45, // (in the brow's underside, its crest just showing)
            0,
          );
          return pts;
        };
      for (const [x, l] of [
        [-6, 6],
        [1.5, 9],
        [7, 4.5],
      ]) {
        const main = crack(x, 5.4 - l / 2, l, 0, 1, 0.13, 1);
        for (let b = 0; b < (l > 5 ? 2 : 1); b++) {
          const at = main[2 + Math.floor(CR() * (main.length - 4))],
            sg = CR() < 0.5 ? -1 : 1;
          crack(at[0], at[2], 1.2 + CR() * 1.6, sg * 0.8, 0.6, 0.07, 0.7);
        }
      }
      // (less of the warm baked in than other rock gets: the lake's light (`lakelit`) already reddens what looks down, and the two
      //  together made the brow a saturated red balloon from below)
      underlit(s, 0, 0x8a3a22, 0x3a3c52, 0.34);
    },
    { cast: true, glowAnim: 'throb', reach: 900, lights: true, mat: 'lakelit' },
  );
  // (REBUILT, round 12: it was a half torus, three boxes and a lump, one colour; the owner's GPU review saw "beige smooth tubes
  //  with a box crossbar and a box hub on top". Now bone: world/props/ribpair.js, which says what it is)
  def('ribpair', ribpair, { cast: true, reach: 1300, far: farFrom(ribpair) });
  // (round 13: one builder for near and far: the far one is the same crack with the outer row of broken blocks left off)
  const fissureB = (s, g, far = false) => {
    // a crack in the wall that gas comes out of, alight: the show lights it (shows/deeps.js, the jets). Faces +Z, out of the wall.
    // (REBUILT, round 12: it was three boxes of rock turned about with a flat glowing panel on each, and from the road "a flat
    //  yellow panel stuck on a box, a prototype glowing rectangle" (the owner's GPU review, DEEPS-G8). Now a RIFT: a jagged
    //  crack with two branches, its two lips of black glass standing out of the wall either side of it, ragged; the throat
    //  between them dark and deep; the fire far down in it, hottest where the crack is widest; the rock round its mouth sooted
    //  by what comes out of it, and heat-cracked.)
    const R = makeRng(37),
      J = (v) => (R() - 0.5) * 2 * v,
      SOOT = [0.05, 0.04, 0.05];
    // the backing: the wall bulges a little round the crack, as rock does where it has split
    s.surf('rock');
    // (round 13: it was 1.25 m back and its face came forward of the fire, so the crack read as a dark lump with a spark at
    //  one end: now it lies behind the throat, the wall's own face round the crack, and the fire shows down the split)
    s.rock(1.9, 0, 0.3, -1.75, BASALT[2], 0.95, 2.1, 0.55, 61, 0, 0.35, 0x2a2030); // (the wall's own stone: round 12's black glass read as a hole round it)
    // (one broken block: an icosahedron of twenty flat faces, each corner pushed in or out by its own place so the faces
    //  stay joined, stretched along the crack, tipped a little out of the wall on the side away from the crack)
    const SOOTED = [0x2a2230, 0x342a38, 0x231c28],
      LIPS = [BASALT[0], BASALT[2], BASALT[4], 0x3e3446, 0x4a3e50],
      ico0 = new IcosahedronGeometry(1, 0),
      lump = (x, y, z, along, across, deep, al, k, col, skip = false) => {
        const geo = ico0.clone(),
          p = geo.attributes.position,
          sd = R() * 100;
        for (let i = 0; i < p.count; i++) {
          const px = p.getX(i),
            py = p.getY(i),
            pz = p.getZ(i),
            d = 0.8 + 0.4 * fbm3(px * 1.3 + sd, py * 1.3, pz * 1.3 + sd, 1);
          // (the face to the room flattened: a split face, not a pebble)
          p.setXYZ(i, px * d, py * d, Math.min(pz * d, 0.55));
        }
        geo.computeVertexNormals();
        const rx = J(0.12),
          ry = k * (0.1 + R() * 0.18),
          rz = al + J(0.15);
        if (!skip) s.add(geo, col, x, y, z, rx, ry, rz, across, along * 0.5 + 0.06, deep);
      };
    const crack = (x0, y0, x1, y1, n, w0) => {
      const pts = [],
        ws = [];
      for (let j = 0; j < n; j++) {
        const t = j / (n - 1);
        pts.push([x0 + (x1 - x0) * t + (j && j < n - 1 ? J(0.22) : 0), y0 + (y1 - y0) * t, 0]);
        ws.push(w0 * (0.35 + 0.65 * Math.sin(Math.PI * (0.12 + t * 0.76))) * (0.75 + R() * 0.5));
      }
      // the throat: dark, deep, a little wider than the fire in it
      s.add(
        sweep(
          pts.map(([x, y]) => [x, y, -0.76]), // (behind the fire: its front 1 cm behind the fire's back)
          5,
          (j) => [0.42, ws[j] + 0.08],
          [0, 0, 1],
          () => SOOT,
        ),
        [1, 1, 1],
      );
      // THE LIPS, as BROKEN ROCK (round 13: they were two smooth swept tubes, which "read a little like twisted strands when
      // seen up close"). Rock that splits breaks into blocks: along each side of the crack a row of angular, flat-faced
      // blocks, each a little turned and pushed out of the wall as the split forced it, sooted on the side that faces the
      // fire; behind that row, on most of its length, a second, smaller and lower, stepped back into the wall: a broken edge
      // in two steps, never a bead.
      for (let j = 0; j < n; j++) {
        const [x, y] = pts[j],
          [xa, ya] = pts[Math.max(0, j - 1)],
          [xb, yb] = pts[Math.min(n - 1, j + 1)],
          al = -Math.atan2(xb - xa, yb - ya), // (turned to run along the crack)
          step = Math.hypot(xb - xa, yb - ya) / (j && j < n - 1 ? 2 : 1),
          end = j === 0 || j === n - 1 ? 0.6 : 1;
        for (const k of [-1, 1]) {
          const ca = Math.cos(al),
            sa = Math.sin(al),
            // (outward across the crack, in the wall's plane)
            ox = ca * k,
            oy = sa * k,
            bw = (0.26 + R() * 0.14) * end,
            off = ws[j] + bw * 0.95; // (their inner faces just clear of the fire, which shows between)
          lump(x + ox * off, y + oy * off, 0.0 + J(0.06), step * (0.7 + R() * 0.25), bw, 0.36 + R() * 0.1, al, k, SOOTED[(R() * 3) | 0]);
          if (R() < 0.75) {
            const b2 = (0.18 + R() * 0.14) * end,
              o2 = off + bw * 0.75 + b2 * 0.6;
            lump(x + ox * o2 + J(0.06), y + oy * o2 + J(0.12), -0.14 + J(0.05), step * (0.5 + R() * 0.3), b2, 0.3, al + J(0.3), k, LIPS[(R() * 5) | 0], far);
          }
        }
      }
      // the fire far down in it
      g.add(
        sweep(
          pts.map(([x, y]) => [x, y, -0.26]),
          4,
          (j) => [0.06, ws[j] * 0.8],
          [0, 0, 1],
          (j) => {
            const k = 0.45 + 0.55 * (ws[j] / w0);
            return [3.5 * k, 0.72 * k, 0.07 * k];
          },
        ),
        [1, 1, 1],
      );
    };
    crack(0.1, -2.5, -0.2, 2.6, 9, 0.38);
    crack(-0.1, 0.9, 1.0, 2.7, 5, 0.22);
    crack(0.05, -0.9, -1.0, -2.2, 5, 0.2);
    // the soot of what has come out of it, up the rock over the mouth (proud of the backing, under the lips)
    s.rock(0.9, 0.0, 3.1, -0.55, SOOT, 0.9, 1.1, 0.35, 62, 1, 0.3, 0x2a2030);
    ico0.dispose();
    s.surf(null);
  };
  // (lit by the lake as the walls round it are: drawn as a plain prop it read as a black blob on a red-lit wall)
  def('fissure', (s, g) => fissureB(s, g), { glowAnim: 'flicker', reach: 700, lights: true, mat: 'lakelit', far: (s) => fissureB(s, new Geo(), true) });
  // ── the Great Wheel ──
  def(
    'greatwheel',
    (s, g) => {
      // the wheel itself: its rim in the XY plane, its middle at the origin, turned about Z by the show (shows/deeps.js). Two rims of
      // iron ten metres apart (the inner 8 m inside the outer: a truss), tied every ten degrees; teeth round the outside for
      // whatever drives it; and eighteen buckets beyond the rim, each as long as the wheel is deep, with the fire in them.
      const RIM = 70,
        IN = 62,
        IRONW = 0x2c2530,
        IRON2 = 0x4a3a44;
      // (the lava it carries runs in a channel round the whole of it, between its two rims)
      // (round 15, DEEPS JOB 2: "the Great Wheel's pours, front-on: a uniform bright column". Seen on the owner's card from the road
      //  (2692,64,-695) THAT COLUMN WAS THIS CHANNEL, not the pours: from the road the wheel is edge-on, the pours land behind its
      //  edge, and a bare tube of glow in one flat colour stood up the middle of it the whole height of the wheel, joined to
      //  nothing. Now the channel is a trough: an iron wall either side of it (inside and outside, standing past the lava, so
      //  edge-on the iron is seen and not the fire), carried on a bar at every tie; and the lava in it is lava, crusted dark in
      //  patches and bright in its cracks (its colour a vertex, the same draw).)
      const chan = new TorusGeometry(66, 1.1, 5, 144),
        cp = chan.attributes.position,
        cc = new Float32Array(cp.count * 3),
        hash = (n) => {
          const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
          return x - Math.floor(x);
        };
      for (let k = 0; k < cp.count; k++) {
        // (along the ring, metres: patches of crust a few metres long with hot seams between; across the tube a little more crust at
        //  its sides, where it touches the iron)
        const x = cp.getX(k),
          y = cp.getY(k),
          z = cp.getZ(k),
          m = ((Math.atan2(y, x) + Math.PI) * 66) / 3.2,
          i0 = Math.floor(m),
          f = m - i0,
          ff = f * f * (3 - 2 * f),
          n = hash(i0) * (1 - ff) + hash(i0 + 1) * ff,
          seam = Math.pow(Math.abs(Math.sin(m * Math.PI * 0.5 + hash(i0) * 2)), 6),
          side = Math.min(1, Math.abs(z) / 1.1),
          v = Math.max(0.22, Math.min(1.3, 0.3 + 0.75 * n + 0.5 * seam - 0.35 * side * side));
        cc[k * 3] = v;
        cc[k * 3 + 1] = v * v;
        cc[k * 3 + 2] = v * v;
      }
      chan.setAttribute('color', new BufferAttribute(cc, 3));
      g.add(chan, LAVA.glow, 0, 0, 0);
      const wall = (r0, r1, h) => {
        // (a ring of plate, its four faces each its own lathe so that each is flat: inside, foot, outside, head)
        for (const pts of [
          [
            [r0, h],
            [r0, -h],
          ],
          [
            [r0, -h],
            [r1, -h],
          ],
          [
            [r1, -h],
            [r1, h],
          ],
          [
            [r1, h],
            [r0, h],
          ],
        ])
          s.add(
            new LatheGeometry(
              pts.map((q) => new Vector2(...q)),
              72,
            ),
            IRONW,
            0,
            0,
            0,
            Math.PI / 2,
            0,
            0,
          );
      };
      wall(64.35, 64.7, 1.25);
      wall(67.3, 67.65, 1.25);
      for (const z of [-5, 5]) {
        s.add(new TorusGeometry(RIM, 1.5, 6, 72), IRONW, 0, 0, z);
        s.add(new TorusGeometry(IN, 1.0, 5, 72), IRON2, 0, 0, z);
      }
      for (let i = 0; i < 36; i++) {
        const a = (i * Math.PI) / 18,
          sx = -Math.sin(a),
          cy = Math.cos(a);
        for (const z of [-5, 5]) s.add(new BoxGeometry(0.7, RIM - IN, 0.7), IRON2, sx * 66, cy * 66, z, 0, 0, a + (i % 2 ? 0.42 : -0.42));
        s.add(new BoxGeometry(0.7, 0.7, 10), IRONW, sx * (i % 2 ? RIM : IN), cy * (i % 2 ? RIM : IN), 0, 0, 0, a);
        for (const z of [-1.5, 1.5]) s.add(new BoxGeometry(0.5, RIM - IN, 0.5), IRONW, sx * 66, cy * 66, z, 0, 0, a); // (the bars the channel's walls are carried on, rim to rim against their faces)
        // teeth, and a lamp on every other tie
        s.add(new BoxGeometry(3.4, 2.2, 3), i % 2 ? OBS2 : BAS, sx * (RIM + 2.2), cy * (RIM + 2.2), -5, 0, 0, a);
        if (i % 2) g.add(new BoxGeometry(0.9, 0.9, 0.9), GEO5[(i >> 1) % 5], sx * (IN - 1.4), cy * (IN - 1.4), 5.6, 0, 0, a);
        // a FANG of crystal inward from the inner rim on every third tie, and one outward from the outer: you fly through its teeth
        if (i % 3 === 0) {
          for (const z of [-3.2, 0, 3.2]) crystal(g, sx * IN, cy * IN, z, z ? 3.6 : 6.4, GEO5[(i / 3) % 5], -sx, -cy, z * 0.05);
          crystal(g, sx * (RIM + 3), cy * (RIM + 3), 5, 5.5, GEO5[(i / 3 + 2) % 5], sx, cy, 0.3);
        }
        if (i % 2 === 0) {
          // a bucket: a trough open towards the way it is going, hung outside the rim
          const bx = sx * 75,
            by = cy * 75;
          s.add(new BoxGeometry(8.6, 0.7, 10.4), IRONW, bx + sx * -2.6, by + cy * -2.6, 0, 0, 0, a); // its floor, against the rim
          s.add(new BoxGeometry(0.7, 5.6, 10.4), IRONW, bx + Math.cos(a) * 4.1, by + Math.sin(a) * 4.1, 0, 0, 0, a); // its back (it is carried this side first)
          for (const z of [-5.2, 5.2]) s.add(new BoxGeometry(8.6, 5.6, 0.6), IRON2, bx, by, z, 0, 0, a);
          g.add(new BoxGeometry(7.4, 1.6, 9.4), LAVA.glow, bx + sx * -1.6, by + cy * -1.6, 0, 0, 0, a);
          g.add(new SphereGeometry(1, 8, 5), LAVA.hot, bx + sx * -0.7, by + cy * -0.7, 0, 0, 0, a, 3.3, 1.4, 4.4); // (heaped: it is thick)
        }
      }
    },
    { glowAnim: 'throb' },
  );
  def(
    'wheelguide',
    (s, g) => {
      // WHAT HOLDS THE WHEEL UPRIGHT, one either side of it at the height of its middle. (REBUILT, 12 December: it was five boxes
      // and two drums, and the buckets went through it, and through the tower it stood on.) Its origin is the middle of the
      // basalt tower it is bolted to (`basaltpier`, sixteen metres out from the rim); +X is towards the wheel, the rim is at
      // x = 16. The buckets pass between x = 7.7 and 13.6 within five metres of the wheel's plane (|z| < 5.2), the teeth and
      // the crystal fangs just outside that: so nothing of this is nearer the plane than 7.6 m inside x = 7.7. A frame bolted to
      // the tower's face; two box girders reaching out either side of the wheel's plane, braced back to the frame above and
      // below; at the end of each a yoke, and in it a roller on a radial axle, pressed against the side of the rim's outer ring
      // by a ram; a drive motor on one; walkways along the girders with their rails, a ladder up to them, the hoses, and a
      // caged lamp on each yoke that lights the rim going by.
      const ST = 0x3a3040,
        D = 0x24202a,
        SOOT = 0x1a171e,
        HZ = 0xe2b21c,
        RL = 0x55525c;
      // the frame on the tower's face: two posts, rails between them, anchor bolts
      for (const k of [-1, 1]) {
        s.box(1.0, 9.0, 1.0, 6.9, -4.5, k * 8.3, D);
        for (const y of [-3.6, 3.6]) for (const dz of [-0.3, 0.3]) bolt(s, RL, 6.4, y, k * 8.3 + dz, -1, 0, 0, 0.08);
      }
      for (const y of [-4.2, 3.6]) s.box(0.8, 0.6, 17.6, 6.5, y, 0, ST);
      // the girders: a deep box, tapering to the tip, with its stiffeners and a seam of soot along its underside. (Its top
      // falls from 1.2 m at the frame to 0.66 at the yoke: `top`.)
      const top = (x) => 1.2 - ((x - 7.4) / 7.5) * 0.54;
      for (const k of [-1, 1]) {
        const zc = k * 8.3,
          gir = new BoxGeometry(7.5, 2.4, 1.0),
          P = gir.attributes.position;
        for (let i = 0; i < P.count; i++) if (P.getX(i) > 0) P.setY(i, P.getY(i) * 0.55);
        s.add(facet(gir), ST, 11.15, 0, zc);
        for (let i = 0; i < 4; i++) {
          const x = 8.4 + i * 1.75,
            hh = top(x) * 2;
          for (const e of [-1, 1]) s.box(0.12, hh, 0.08, x, -hh / 2, zc + e * 0.54, D);
        }
        // braces back to the frame, above and below
        tube(s, D, [7.2, 4.0, zc], [14.2, top(14.2) - 0.1, zc], 0.2, 8);
        tube(s, D, [7.2, -4.0, zc], [12.6, -top(12.6) + 0.1, zc], 0.2, 8);
        for (const y of [4.0, -4.0]) s.box(0.5, 0.7, 0.6, 7.25, y - 0.35, zc, D);
        // the yoke at the tip: two cheeks across the axle, a crosshead over them
        for (const x of [15.05, 16.95]) {
          s.box(0.16, 2.0, 2.1, x, -1.0, k * 7.75, D);
          s.surf('paint');
          for (let j = 0; j < 4; j++) s.box(0.04, 0.5, 0.5, x + (x > 16 ? 0.1 : -0.1), -0.9 + j * 0.5, k * 8.5, j % 2 ? HZ : SOOT);
          s.surf(null);
        }
        s.box(2.06, 0.4, 2.1, 16.0, 1.0, k * 7.75, ST);
        s.box(0.4, 1.3, 1.0, 14.95, -0.65, zc, D); // (the girder's end plate, the yoke's pivot)
        // the roller: a drum on a radial axle through the cheeks, chamfered, its nuts outside
        s.add(new CylinderGeometry(0.85, 0.85, 1.6, 14), 0x2c2530, 16, 0, k * 7.35, 0, 0, Math.PI / 2);
        for (const e of [-1, 1]) s.add(new CylinderGeometry(0.62, 0.85, 0.1, 14), 0x4a3a44, 16 + e * 0.85, 0, k * 7.35, 0, 0, Math.PI / 2);
        s.add(new CylinderGeometry(0.16, 0.16, 2.5, 8), RL, 16, 0, k * 7.35, 0, 0, Math.PI / 2);
        for (const x of [14.85, 17.15]) s.add(new CylinderGeometry(0.24, 0.24, 0.14, 6), RL, x, 0, k * 7.35, 0, 0, Math.PI / 2);
        // the ram that presses it on: on the outer face of the girder, from a lug on it to a lug on the yoke; its hose
        const zr = k * 9.1;
        s.box(0.5, 0.6, 0.5, 12.0, -0.3, zr - k * 0.15, D);
        s.add(new CylinderGeometry(0.26, 0.26, 2.4, 10), ST, 13.4, 0, zr, 0, 0, Math.PI / 2);
        s.add(new CylinderGeometry(0.11, 0.11, 1.0, 6), 0x8a8790, 15.0, 0, zr, 0, 0, Math.PI / 2);
        s.box(0.5, 0.6, 0.62, 15.3, -0.3, k * 8.85, D);
        tube(s, SOOT, [12.6, 0.24, zr], [8.0, 0.6, zr - k * 0.2], 0.06, 5);
        // the walkway along its top, its grating and its rail; a caged lamp on the crosshead looking at the rim
        const sl = Math.atan2(0.54, 7.5);
        s.add(new BoxGeometry(7.4, 0.08, 1.3), D, 11.1, top(11.1) + 0.04, zc, 0, 0, -sl);
        for (let i = 0; i < 8; i++) s.box(0.05, 0.06, 1.3, 7.7 + i * 0.95, top(7.7 + i * 0.95) + 0.08, zc, ST);
        for (let i = 0; i < 4; i++) {
          const x = 7.8 + i * 2.2;
          tube(s, HZ, [x, top(x) + 0.08, zc + k * 0.6], [x, top(x) + 1.15, zc + k * 0.6], 0.035, 5);
        }
        for (const h of [0.6, 1.15]) tube(s, HZ, [7.8, top(7.8) + h, zc + k * 0.6], [14.4, top(14.4) + h, zc + k * 0.6], 0.03, 5);
        caged(s, g, SOOT, 16.0, 1.2, k * 7.75, 0.18, 0.5, [3.6, 2.8, 1.6]);
      }
      // the drive: a motor and its gearbox on the near yoke, on the far side of it from the rim
      s.add(new CylinderGeometry(0.55, 0.55, 1.3, 12), ST, 16, 0, -9.45, Math.PI / 2, 0, 0);
      for (let i = 0; i < 6; i++) s.add(new TorusGeometry(0.56, 0.04, 3, 12), D, 16, 0, -9.0 - i * 0.18);
      s.box(1.3, 1.0, 0.5, 16, -0.5, -8.8, D);
      // the ladder up the frame from the tower's own ledge, beside the girder, and the hoses down it
      for (const dz of [-0.3, 0.3]) tube(s, RL, [7.6, -4.5, 9.6 + dz], [7.6, 1.6, 9.6 + dz], 0.035, 5);
      for (let i = 0; i < 10; i++) s.box(0.05, 0.05, 0.6, 7.6, -4.2 + i * 0.6, 9.6, RL);
      tube(s, SOOT, [7.1, 3.3, -8.9], [7.1, -4.5, -8.9], 0.07, 5);
    },
    { cast: true, glowAnim: 'throb' },
  );
  // ── what the roads stand on ──
  def(
    'viapier',
    (s, g) => {
      // a pier of the viaducts: two legs of black glass out of the fire, tied with iron, a seam of fire round each leg where it
      // was poured in lifts. One unit tall (scale Y); made for a road 22 m wide at scale 1. (REBUILT, 12 December: it was two
      // boxes and three slabs. Now each leg is an eight-sided column, wider at its foot, each lift of the pour standing a little
      // proud of the one above it with the seam of fire between; a footing in the lava; an iron collar round each leg at each
      // tie, and the ties are girders with their flanges, crossed between with rods. Everything that lies across it is thin in
      // Y: it is stretched to the height of the deck.)
      const LIFT = [-0.3, 0.2, 0.42, 0.64, 0.86, 1.0];
      for (const k of [-1, 1]) {
        s.add(facet(new CylinderGeometry(2.3, 2.6, 0.1, 8)), OBS, k * 5.2, -0.3, 0, 0, 0.39, 0);
        for (let i = 0; i + 1 < LIFT.length; i++) {
          const y0 = LIFT[i],
            y1 = LIFT[i + 1],
            r0 = 1.75 - (y0 + 0.3) * 0.32,
            r1 = 1.75 - (y1 + 0.3) * 0.32;
          s.add(facet(new CylinderGeometry(r1 * 0.98, r0, y1 - y0 - 0.012, 8)), i % 2 ? OBS2 : 0x3e3050, k * 5.2, (y0 + y1) / 2 - 0.006, 0, 0, 0.39, 0);
          if (i) g.add(new CylinderGeometry(r0 * 0.99, r0 * 0.99, 0.008, 8), [3.5, 0.72, 0.07], k * 5.2, y0 - 0.006, 0, 0, 0.39, 0);
        }
        s.surf('iron');
        for (const y of [0.31, 0.53, 0.75]) {
          const r = 1.75 - (y + 0.3) * 0.32 + 0.06;
          s.add(new CylinderGeometry(r, r, 0.014, 8), IRON, k * 5.2, y, 0, 0, 0.39, 0);
        }
        s.surf(null);
      }
      // the ties: girders, a web and two flanges, between the collars; rods crossed between each two
      s.surf('iron');
      for (const y of [0.31, 0.53, 0.75]) {
        s.box(7.4, 0.012, 0.3, 0, y - 0.006, 0, IRON);
        for (const e of [-0.006, 0.006]) s.box(7.4, 0.003, 0.9, 0, y + e - 0.0015, 0, IRON);
      }
      for (const [y0, y1] of [
        [0.31, 0.53],
        [0.53, 0.75],
      ])
        for (const k of [-1, 1])
          for (const z of [-0.36, 0.36])
            s.add(new BoxGeometry(Math.hypot(7.2, y1 - y0), 0.004, 0.1), IRON, 0, (y0 + y1) / 2, z, 0, 0, k * Math.atan2(y1 - y0, 7.2));
      s.surf(null);
    },
    { cast: true, glowAnim: 'throb' },
  );
  def(
    'viahead',
    (s, g) => {
      // …and its head, which is not stretched: pale stone corbelled out under the deck, iron braces meeting between the legs, a fire
      // basket hung either side for whoever is on the road below. (REBUILT, 12 December: boxes. Now dressed stone in coursed
      // blocks, each course stepping out over the one below with its edge chamfered; a bearing beam of stone under the deck; the
      // braces are iron with plates and bolts at both ends; each fire basket is a cage of bars on a chain, the coals in it.)
      s.surf('masonry');
      s.box(15.5, 0.7, 4.2, 0, -0.7, 0, PLASTER);
      s.add(new BoxGeometry(15.7, 0.12, 4.4), DPLASTER, 0, -0.76, 0);
      s.box(13.4, 0.9, 3.6, 0, -1.6, 0, DPLASTER);
      for (const k of [-1, 1]) {
        // the corbels over each leg: three courses stepping out, chamfered
        for (const [y, w, d] of [
          [-2.4, 3.6, 4.0],
          [-3.2, 3.0, 3.4],
          [-3.9, 2.5, 3.0],
        ]) {
          s.box(w, 0.8, d, k * 5.2, y, 0, PLASTER);
          s.add(new BoxGeometry(w + 0.12, 0.1, d + 0.12), DPLASTER, k * 5.2, y + 0.75, 0);
        }
      }
      s.surf('iron');
      for (const k of [-1, 1]) {
        lean(s, new BoxGeometry(0.5, 5.6, 0.7), IRON, k * 2.5, -3.9, 0, 0, 0, k * 0.95);
        for (const e of [-1, 1]) lean(s, new BoxGeometry(0.06, 5.6, 0.9), IRON, k * 2.5, -3.9, e * 0.38, 0, 0, k * 0.95);
        // its plates and bolts, at the head and at the corbel
        s.box(1.0, 1.0, 0.9, k * 4.2, -2.75, 0, 0x2a2430);
        s.box(1.0, 0.9, 0.9, k * 0.7, -2.0, 0, 0x2a2430);
        for (const [x, y] of [
          [k * 4.2, -2.3],
          [k * 0.7, -1.6],
        ])
          // (round 14: the bolts, 24 triangles each, are `stud` decals on the plates' faces: 2)
          for (const z of [-1, 1]) s.decal('stud', 0.22, 0.22, x, y, z * 0.45, { n: [0, 0, z], col: 0x3a3440 });
        // the fire basket: an arm out from the corbel, a chain, a cage of bars and its coals
        s.box(0.14, 0.14, 0.14, k * 7.3, -3.0, 0, IRON);
        s.box(1.6, 0.14, 0.14, k * 6.6, -2.86, 0, IRON);
        for (let i = 0; i < 4; i++) s.add(new TorusGeometry(0.09, 0.025, 3, 6), IRON, k * 7.3, -3.1 - i * 0.15, 0, 0, i % 2 ? Math.PI / 2 : 0, 0);
        s.cyl(0.55, 0.5, 0.08, k * 7.3, -4.45, 0, IRON, 8);
        s.add(new TorusGeometry(0.6, 0.03, 3, 10), IRON, k * 7.3, -3.65, 0, Math.PI / 2, 0, 0);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * 6.2832;
          tube(s, IRON, [k * 7.3 + Math.cos(a) * 0.5, -4.4, Math.sin(a) * 0.5], [k * 7.3 + Math.cos(a) * 0.6, -3.65, Math.sin(a) * 0.6], 0.025, 3);
        }
        for (let i = 0; i < 4; i++) tube(s, IRON, [k * 7.3 + Math.cos(i * 1.57) * 0.6, -3.65, Math.sin(i * 1.57) * 0.6], [k * 7.3, -3.25, 0], 0.02, 3);
        g.box(0.8, 0.6, 0.8, k * 7.3, -4.35, 0, [4, 1.2, 0.16]);
      }
      s.surf(null);
    },
    { cast: true, glowAnim: 'flicker' },
  );
  def(
    'bridgespan',
    (s, g) => {
      // a length of the old deck: stone slabs on two arched ribs, a parapet either side, lamps on it that have not been lit for a long time.
      // One unit long (scale X), 15 m wide, its top at y = 0
      s.add(new BoxGeometry(1, 1.1, 15), PLASTER, 0, -0.55, 0);
      for (const k of [-1, 1]) {
        s.add(new BoxGeometry(1, 1.5, 0.9), DPLASTER, 0, 0.2, k * 7.3);
        s.add(new BoxGeometry(1, 2.6, 1.4), DPLASTER, 0, -2.2, k * 5.4);
        s.add(new BoxGeometry(0.5, 1.8, 1.2), 0xc8a8a0, 0, -4.2, k * 5.4);
      }
      for (let i = 0; i < 4; i++) s.add(new BoxGeometry(0.03, 0.3, 14.2), i % 2 ? 0xc8a8a0 : DPLASTER, -0.375 + i * 0.25, -1.24, 0);
    },
    { cast: true },
  );
  def(
    'foundry',
    (s, g) => {
      // the smelter on the wall above the Elbow: a furnace house on a ledge, three stacks, the tapping floor open to the canyon. Faces +Z.
      // (REBUILT, 12 December: boxes and three tubes. Now a works a founder would know. The ledge is the canyon's rock. The furnace
      //  house is fired brick, buttressed between its bays, a brick band at the floor of the crane and a corbelled cornice; its roof is
      //  pitched plate with a ventilating lantern along the ridge, louvred and lit from the heat under it. The front is open in five
      //  brick arches with the furnaces' glow inside. The three stacks are brick, banded in iron, with corbelled caps, and stand
      //  through the roof; a flue runs from the house's end into the tall one. Along the front, on brackets, the runway of a crane,
      //  its trolley and hook. The tapping floor is steel plate on joists over two raking struts, with a rail round it; on it the
      //  stands the show's crucible turns in, the runner from the middle furnace to it glowing, and lamps in cages along the front.)
      const STEEL = 0x2e2a34,
        BRICK = 0x6a4a58,
        DBRICK = 0x4a3440;
      // the ledge
      s.surf('rock');
      s.add(facet(new BoxGeometry(40, 5, 22, 4, 1, 3)), OBS2, 0, -2.5, -10);
      // the house: brick, its bays between buttresses, the band, the cornice
      s.surf('masonry');
      s.box(34, 16, 18, 0, 0, -11, BRICK);
      for (let x = -17; x <= 17; x += 6.8) {
        s.box(1.4, 15.4, 1.2, x, 0, -1.6, DBRICK);
        s.box(1.6, 0.6, 1.4, x, 15.0, -1.6, DBRICK);
      }
      for (const k of [-1, 1]) for (const z of [-17, -11.5, -6]) s.box(1.1, 14, 1.4, k * 17.2, 0, z, DBRICK);
      s.box(34.6, 0.5, 18.6, 0, 9.6, -11, DBRICK);
      s.box(35.2, 0.4, 19.2, 0, 15.6, -11, DBRICK);
      s.box(35.6, 0.35, 19.6, 0, 16.0, -11, BRICK);
      // the five arches of the front, the furnaces' glow in them
      for (let i = 0; i < 5; i++) {
        const x = -13.6 + i * 6.8;
        // (r11: the opening's dark fill and the furnace glow were drawn inside the wall (z -2.35..-2.05, the wall's face at
        //  z = -2) and the glowing half-disc flush in the wall's face: from the road the arches read as brick with a lit
        //  lunette. Each now stands proud of the wall in layers: the dark of the opening 4 cm out, the furnace mouth's
        //  glow 4 cm in front of that, the arch ring round them.)
        s.box(5.0, 7.6, 0.12, x, 0, -1.9, 0x1a1218);
        s.add(new TorusGeometry(2.6, 0.45, 4, 9, Math.PI), DBRICK, x, 7.4, -1.9, 0, 0, 0, 1, 0.8, 1.4);
        s.add(new CircleGeometry(2.5, 9, 0, Math.PI), 0x1a1218, x, 7.4, -1.84, 0, 0, 0, 1, 0.8, 1);
        g.box(4.0, 4.8, 0.06, x, 0.4, -1.8, i % 2 ? [4, 1.2, 0.16] : EMBER);
        g.add(new CircleGeometry(1.7, 7, 0, Math.PI), [1.8, 0.4, 0.06], x, 7.4, -1.79, 0, 0, 0, 1, 0.8, 1);
      }
      // the roof: pitched plate over a soffit, the lantern along the ridge with its louvres
      s.surf('metal');
      s.box(36, 0.12, 20, 0, 16.3, -11, STEEL);
      s.add(hipGeo(36, 20, 4, 36), 0x3a3440, 0, 16.4, -11);
      s.box(24, 2.2, 3.4, 0, 19.0, -11, STEEL);
      s.add(hipGeo(25, 4.6, 1.2, 25), 0x3a3440, 0, 21.2, -11);
      for (const k of [-1, 1]) {
        for (let i = 0; i < 16; i++) s.add(new BoxGeometry(1.2, 0.12, 0.5), 0x1a1820, -11.25 + i * 1.5, 20.0, -11 + k * 1.75, k * -0.5, 0, 0);
        g.box(23, 1.4, 0.1, 0, 19.4, -11 + k * 1.62, [1.6, 0.35, 0.05]);
      }
      // the stacks: brick, through the roof, banded, a corbelled cap, a hot mouth
      for (const [x, h, r] of [
        [-11, 30, 2.6],
        [0, 38, 3.2],
        [11, 26, 2.4],
      ]) {
        s.surf('masonry');
        s.cyl(r * 0.72, r, h + 3, x, 14, -13, 0x4a3a44, 12, 0, 0, 0x2a2228);
        s.cyl(r * 0.92, r * 0.78, 1.4, x, 14 + h + 1.6, -13, 0x3a2c36, 12);
        s.cyl(r * 0.8, r * 0.92, 0.6, x, 14 + h + 3, -13, 0x2a2228, 12);
        s.surf('iron');
        for (const t of [0.25, 0.5, 0.75]) s.add(new TorusGeometry(r * (1 - t * 0.28) + 0.06, 0.12, 4, 12), IRON, x, 14 + (h + 3) * t, -13, Math.PI / 2, 0, 0);
        // a ladder up its back, on stand-offs
        for (const dx of [-0.3, 0.3]) tube(s, IRON, [x + dx, 20, -13 - r * 0.95 - 0.4], [x + dx, 14 + h, -13 - r * 0.74 - 0.4], 0.05, 4);
        s.surf(null);
        g.cyl(r * 0.62, r * 0.62, 0.4, x, 14 + h + 3.3, -13, EMBER, 10);
      }
      // the flue from the house's end into the tall stack
      s.surf('iron');
      tube(s, IRON, [-16, 13, -7], [-16, 22, -7], 1.1, 10, true);
      tube(s, IRON, [-16, 22, -7], [-2.6, 26, -12.4], 1.1, 10, true);
      for (const y of [14, 18]) s.add(new TorusGeometry(1.15, 0.1, 4, 10), STEEL, -16, y, -7, Math.PI / 2, 0, 0);
      // the crane's runway along the front on brackets, its trolley, the hook on its falls
      s.surf('metal');
      s.box(34, 0.24, 1.2, 0, 10.6, -0.4, STEEL);
      s.box(34, 0.24, 1.2, 0, 9.0, -0.4, STEEL);
      s.box(34, 1.4, 0.18, 0, 9.24, -0.4, STEEL);
      for (let x = -17; x <= 17; x += 6.8) {
        s.box(0.4, 1.2, 1.6, x, 9.4, -1.0, STEEL);
        tube(s, STEEL, [x, 7.4, -1.0], [x, 9.1, 0.0], 0.12, 4);
      }
      // (the trolley is parked over the end bay, its hook run up: the crucible swings under the middle of the runway)
      s.box(2.4, 1.0, 1.8, -13.6, 10.84, -0.4, 0x8a6a20);
      for (const dx of [-0.8, 0.8]) s.cyl(0.25, 0.25, 0.3, -13.6 + dx, 10.84, 0.55, STEEL, 8, Math.PI / 2);
      for (const dx of [-0.25, 0.25]) tube(s, 0x1a1820, [-13.6 + dx, 9.0, -0.1], [-13.6 + dx, 6.2, -0.1], 0.03, 4);
      s.box(0.9, 0.6, 0.4, -13.6, 5.7, -0.1, 0x8a6a20);
      s.add(new TorusGeometry(0.4, 0.1, 4, 8, Math.PI * 1.5), STEEL, -13.6, 5.4, -0.1, 0, 0, Math.PI);
      // the tapping floor: plate on joists, two raking struts to the rock, a rail round it
      s.box(30, 0.2, 12.5, 0, -0.4, 4.75, STEEL);
      for (let x = -14; x <= 14; x += 3.5) ibeam(s, 0x24202a, x, -0.4, -1.5, 11, 0.7, 0.3);
      s.box(30, 0.7, 0.3, 0, -1.1, 10.9, 0x24202a);
      for (const k of [-1, 1]) {
        tube(s, 0x24202a, [k * 12, -1.1, 10.4], [k * 12, -12.5, -0.5], 0.42, 6, true);
        s.box(1.6, 1.2, 0.3, k * 12, -13, -0.4, STEEL);
        for (const y of [-12.7, -12.1]) for (const dx of [-0.5, 0.5]) bolt(s, 0x8a8790, k * 12 + dx, y, -0.25, 0, 0, 1, 0.08);
        tube(s, 0x24202a, [k * 12, -6.5, 5.0], [k * 4, -1.1, 10.4], 0.2, 5);
      }
      // (the rail stands 15 cm in from the plate's edges: its posts were flush with the plate's front edge, faces fighting)
      for (let x = -14.85; x <= 14.86; x += 2.475) s.box(0.1, 1.1, 0.1, x, -0.3, 10.8, STEEL);
      for (const y of [0.8, 0.3]) s.box(29.7, 0.08, 0.1, 0, y, 10.8, STEEL);
      for (const k of [-1, 1])
        for (let z = -1; z <= 10.81; z += 2.95) {
          s.box(0.1, 1.1, 0.1, k * 14.85, -0.3, z, STEEL);
          if (z < 10.7) s.box(0.1, 0.08, 2.95, k * 14.85, 0.8, z + 1.475, STEEL);
        }
      // THE CRUCIBLE'S STANDS. The show hangs its crucible over this floor (shows/deeps.js, the pour: a pot ten metres across, its
      // middle 4.5 up and 8 out, trunnions 6.4 either side of it along X, tipped about them to pour over the edge). It was hung on
      // nothing; now each trunnion turns in a bearing housing on a pedestal of plate, braced to the floor, and the right-hand one
      // has the worm box and the hand wheel that tip it. The runner from the middle furnace's tap hole leads to its back lip.
      s.surf('iron');
      for (const k of [-1, 1]) {
        const x = k * 7.3;
        s.box(1.5, 3.4, 1.8, x, -0.3, 8, STEEL);
        s.box(2.2, 0.3, 2.6, x, -0.3, 8, 0x24202a);
        s.add(new CylinderGeometry(1.15, 1.15, 1.6, 10), 0x2a2228, x, 4.5, 8, 0, 0, Math.PI / 2);
        s.box(1.7, 0.5, 2.2, x, 3.1, 8, STEEL);
        for (const dz of [-1, 1]) {
          tube(s, 0x24202a, [x, 1.6, 8 + dz * 0.9], [x + k * 1.1, -0.3, 8 + dz * 2.4], 0.16, 5);
          bolt(s, 0x8a8790, x + k * 0.81, 3.35, 8 + dz * 0.8, k, 0, 0, 0.08);
        }
      }
      // the worm box and the hand wheel on the right-hand stand
      s.box(0.9, 1.0, 1.4, 8.5, 3.9, 8, 0x2a2228);
      s.add(new CylinderGeometry(0.12, 0.12, 1.6, 6), STEEL, 8.5, 4.4, 9.4, Math.PI / 2, 0, 0);
      s.add(new TorusGeometry(0.6, 0.06, 4, 12), STEEL, 8.5, 4.4, 10.2, 0, 0, 0);
      for (let i = 0; i < 3; i++) s.add(new BoxGeometry(1.15, 0.06, 0.06), STEEL, 8.5, 4.4, 10.2, 0, 0, (i * Math.PI) / 3);
      // the runner: a trough of iron from the tap hole out to where the crucible's back lip comes under it
      s.box(1.0, 0.5, 4.4, 0, 8.6, -0.2, 0x2a2228);
      for (const dx of [-0.4, 0.4]) tube(s, STEEL, [dx, 8.6, 1.6], [dx, 7.4, -1.6], 0.06, 4); // (its stays back to the wall)
      s.surf(null);
      g.box(0.5, 0.1, 4.3, 0, 9.05, -0.2, HOT);
      g.box(0.7, 0.5, 0.2, 0, 8.7, -2.15, HOT);
      for (const x of [-13.5, -10, 11, 13.5]) caged(s, g, STEEL, x, -0.3, 9.8, 0.18, 0.6, [3.2, 1.9, 0.7]);
    },
    { cast: true, glowAnim: 'flicker' },
  );
  marketProps(def, lean, { tube, bolt, wheel, caged, both, ibeam, facet });
  return K;
}

/**
 * THE BAZAAR'S FURNITURE. Shop fronts are made to stand against a wall that is somebody else's (the terraces are one long lofted
 * wall each: see `_terrace`): local +Z is out into the street, the wall is the plane z = 0, and nothing here below four and a half
 * metres stands out from it further than the shelf the walls are set back by (`SHELF`), because a car may be hard against it.
 */
function marketProps(def, lean, { tube, bolt, wheel, caged, both, ibeam, facet }) {
  // ── fronts: one bay of a terrace each, five metres wide ──
  // (REBUILT, round 12, in props/fronts.js: the owner's GPU review, DEEPS-G1, "the facades are big flat colour panels ... up close
  //  they show no relief", G18 "the round window sits on top of a plank block". Now recessed openings in dressed stone surrounds,
  //  panelled doors, a propped shutter on its ledges and stays, a lamp to each front whose light is baked round it. The tint where
  //  they are placed is the house's paint (a pale wash of the market's colours: `_bazaar`). `lamplit`: the paler colours and the
  //  baked lamplight give back a little light at dusk, as the cliff houses do.)
  const FO = { glowAnim: 'flicker', reach: 230, lights: true, cell: TOWN_CELL, mat: 'lamplit' };
  const shutterB = unseen((s, g) => frontShutter(s, g, [TEALG, PINKG]));
  def('front_arch', frontArch, { ...FO, far: farFrom(frontArch) });
  def('front_shutter', shutterB, { ...FO, far: farFrom(shutterB) });
  def('front_round', frontRound, { ...FO, far: farFrom(frontRound) });
  // (over the fronts: a balcony on corbels; and where the render has come away from a wall, the stone under it. props/fronts.js)
  def('balcony', balcony, { glowAnim: 'flicker', reach: 240, cell: TOWN_CELL, mat: 'lamplit', far: farFrom(balcony) });
  for (let k = 0; k < 2; k++) def('wallwear_' + k, (s, g) => wallwear(s, g, 3 + k * 7), { reach: 160, cell: TOWN_CELL });
  // ── trim: what breaks a wall up. Each is a few boxes, and there is one of each to a bay ──
  def(
    'pilaster',
    // (round 14: `unseen`: its backs in the wall and its foot on the street left out; the downpipe open-ended, its head in the
    //  hopper and its foot in the gully. 192 -> 150 triangles, a thousand placed)
    unseen((s, g) => {
      // between one house and the next: a strip of the wall standing proud, a foot and a head to it, a lamp bracket half way up. One unit
      // tall (scale Y to the wall). Tinted. (REBUILT, 12 December: a strip and two slabs. Now a plinth in two steps, the shaft with a
      // sunk panel down it, a capital in two steps over a band, and the lamp on a bracket with its cap. A thousand of these are
      // put: it stays a hundred triangles.)
      s.box(0.72, 0.06, 0.32, 0, 0, 0.02, [0.46, 0.44, 0.46]);
      s.box(0.62, 0.05, 0.27, 0, 0.06, 0.02, [0.56, 0.54, 0.56]);
      s.box(0.5, 0.86, 0.2, 0, 0.1, 0.02, [1, 1, 1]);
      s.box(0.3, 0.7, 0.04, 0, 0.17, 0.12, [0.8, 0.78, 0.8]);
      s.box(0.56, 0.02, 0.24, 0, 0.9, 0.02, [0.62, 0.6, 0.62]);
      s.box(0.7, 0.035, 0.32, 0, 0.94, 0.02, [0.7, 0.68, 0.7]);
      s.surf('iron');
      s.box(0.1, 0.018, 0.4, 0, 0.6, 0.15, IRON);
      s.box(0.2, 0.008, 0.2, 0, 0.592, 0.36, IRON);
      // (round 12, DEEPS-G1: "pipes". The roof's downpipe beside it, the whole height of the wall: a hopper under the cornice, three
      //  brackets holding it 4 cm off the wall, its foot in a gully. Heights are in units of the wall: a bracket is a few cm.)
      s.add(new CylinderGeometry(0.055, 0.055, 0.88, 6, 1, true), IRON, 0.47, 0.44, 0.06);
      s.add(new CylinderGeometry(0.12, 0.06, 0.035, 6), IRON, 0.47, 0.895, 0.06);
      for (const y of [0.22, 0.5, 0.78]) s.box(0.16, 0.008, 0.06, 0.47, y, 0.0, 0x2a2430);
      s.box(0.22, 0.012, 0.22, 0.47, 0, 0.08, 0x2a2430);
      s.surf(null);
      g.box(0.15, 0.03, 0.15, 0, 0.56, 0.36, WING);
    }),
    {
      reach: 160,
      cell: TOWN_CELL,
      // (round 14: far, past 120 m: the plinth, the shaft, the capital, the downpipe and the lamp bracket, from the same numbers; no panel, band
      //  or hopper. 152 -> 54)
      far: (s) => {
        s.box(0.72, 0.11, 0.32, 0, 0, 0.02, [0.5, 0.48, 0.5]);
        s.box(0.5, 0.86, 0.2, 0, 0.1, 0.02, [1, 1, 1]);
        s.box(0.7, 0.075, 0.32, 0, 0.9, 0.02, [0.68, 0.66, 0.68]);
        s.surf('iron');
        // (the lamp's bracket and cap stay: the lamp's light is drawn at every distance, and would hang in the air without them)
        s.box(0.1, 0.018, 0.4, 0, 0.6, 0.15, IRON);
        s.box(0.2, 0.008, 0.2, 0, 0.592, 0.36, IRON);
        s.add(new CylinderGeometry(0.055, 0.055, 0.9, 4, 1, true), IRON, 0.47, 0.45, 0.06, 0, Math.PI / 4, 0);
        s.surf(null);
        cullUnseen(s);
      },
    },
  );
  // (cornice and upper window REBUILT, round 12, in props/fronts.js: the corona, beam ends, dentils and bed moulding of a cornice;
  //  a window in an architrave with keystone, hood and sill on corbels, a casement deep in it, louvred shutters folded back)
  def('cornice', cornice, { reach: 160, cell: TOWN_CELL, far: corniceFar }); // (round 14: a far version, 336 -> 72: props/fronts.js)
  def('upwin', upwin, { glowAnim: 'flicker', reach: 240, cell: TOWN_CELL, mat: 'lamplit', far: farFrom(upwin) });
  // ── life: what grows on the walls down here, what burns, what hangs ──
  // (round 14: its far version, drawn past 120 m, where a leaf is four pixels: the same ropes and mat, half the leaves each a third
  //  bigger (the mat over the parapet keeps all its leaves), each leaf of eight faces (the lens without its shoulders), the stems
  //  three-sided. 2276 triangles near, 874 far.)
  const vineB = (s, g) => {
    // the canyon's own creeper, the colour of the dusk: it roots in the parapets and hangs down the walls in ropes, and it flowers.
    // Origin at the top of the wall; it hangs below that, against the wall (never further out than a hand's breadth)
    // (REBUILT, round 12: it was flat cards, a stick of one plane and two planes for leaves at each node, under three boxes; the
    //  owner's GPU review: "flat pink diamond cards on sticks under flat pink slabs". Cards are paper thin and seen through
    //  from behind. Now: each rope a stem that wanders as it hangs and thins to its tip; the leaves are leaves, pointed, cupped,
    //  with a thickness and a midrib's fold, in pairs at the nodes and turned each their own way, darker underneath; where it
    //  comes over the parapet a mat of it in lumps of leaf; a flower glowing at the end of each rope and on some nodes.)
    const LEAF = [0x8a48b8, 0xb070e0, 0x6a3496, 0xc88cf0],
      STEM = [0.18, 0.09, 0.26],
      R = makeRng(29),
      // A LEAF (round 13: the round-12 leaf was still a six-point diamond, and the owner's GPU review saw "flat diamond cards on
      // thin stems". Now a leaf's outline: rounded at the shoulders and drawn out to a point, widest a little below its middle;
      // a lens in section, thickest along the raised midrib and thinning to its edge, so it is never a card and never seen
      // through; the tip curled back; the midrib pale, the blade darkening to its margin, the underside dull and dark.)
      // 0.62 long, 0.34 across, its stalk end at the origin, its face to +Z. Twenty faces, closed.
      LEAFG = (() => {
        const L = (x, y, z, k) => ({ p: [x, y, z], k }),
          B = L(0, 0, 0, 0.8),
          T = L(0, 0.62, -0.05, 0.95),
          top = [L(0, 0.22, 0.022, 1.3), L(0, 0.44, 0.012, 1.2)],
          bot = [L(0, 0.22, -0.016, 0.5), L(0, 0.44, -0.02, 0.5)],
          E = (sx) => [L(0.15 * sx, 0.16, -0.008, 0.78), L(0.17 * sx, 0.34, -0.014, 0.74), L(0.1 * sx, 0.51, -0.03, 0.8)],
          P = [],
          C = [],
          tri = (a, b, c, under) => {
            for (const v of [a, b, c]) {
              P.push(...v.p);
              const k = under ? Math.min(v.k, 0.55) : v.k;
              C.push(k, k, k);
            }
          };
        for (const sx of [1, -1]) {
          const e = E(sx);
          for (const [M, under] of [
            [top, false],
            [bot, true],
          ]) {
            const f = sx > 0 !== under; // (which way round, so every face looks out)
            const T3 = (a, b, c) => (f ? tri(a, b, c, under) : tri(a, c, b, under));
            T3(B, e[0], M[0]);
            T3(M[0], e[0], e[1]);
            T3(M[0], e[1], M[1]);
            T3(M[1], e[1], e[2]);
            T3(M[1], e[2], T);
          }
        }
        const geo = new BufferGeometry();
        geo.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
        geo.setAttribute('color', new BufferAttribute(new Float32Array(C), 3));
        geo.computeVertexNormals();
        return geo;
      })(),
      // (the far leaf: the same outline at its widest, the midrib's crest, the same point; eight faces)
      LEAFF = (() => {
        const P = [],
          C = [],
          tri = (a, b, c, k) => {
            P.push(...a, ...b, ...c);
            C.push(k, k, k, k, k, k, k, k, k);
          };
        for (const sx of [1, -1]) {
          const B = [0, 0, 0],
            E = [0.17 * sx, 0.3, -0.014],
            M = [0, 0.32, 0.018],
            Mb = [0, 0.32, -0.018],
            T = [0, 0.62, -0.05];
          if (sx > 0) {
            tri(B, E, M, 1.1);
            tri(M, E, T, 1.1);
            tri(B, Mb, E, 0.5);
            tri(Mb, T, E, 0.5);
          } else {
            tri(B, M, E, 1.1);
            tri(M, T, E, 1.1);
            tri(B, E, Mb, 0.5);
            tri(Mb, E, T, 0.5);
          }
        }
        const geo = new BufferGeometry();
        geo.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
        geo.setAttribute('color', new BufferAttribute(new Float32Array(C), 3));
        geo.computeVertexNormals();
        return geo;
      })(),
      FAR = !!s.far,
      LS = FAR ? 1.42 : 1, // (far: a rope's leaf bigger by two fifths, for the one left out beside it)
      leaf = () => (FAR ? LEAFF : LEAFG).clone(); // (a copy each time: adding a shape moves it where it goes)
    let nth = 0; // (far: every other leaf is left out)
    for (let i = 0; i < 5; i++) {
      // (all of it from x = 1.0 to 3.2, none of it nearer the middle: the wind (`awn`) moves only what is more than 0.45 m either
      //  side of x = 0, and a rope or a leaf across that line was torn in two as it moved, the middle rope not moving at all. The
      //  scenery puts it 2.1 m along to make up for it.)
      const x0 = 1.2 + i * 0.45 + (i % 2) * 0.06,
        n = 3 + ((i * 2) % 4),
        L = n * 0.86 + 0.3,
        pts = [];
      for (let k = 0; k <= n * 2; k++) {
        const y = -0.2 - (k / (n * 2)) * L;
        pts.push([x0 + Math.sin(k * 0.55 + i) * 0.16, y, 0.08 + 0.025 * Math.sin(k * 1.1 + i)]);
      }
      s.surf('foliage');
      s.add(
        sweep(
          pts,
          FAR ? 3 : 4,
          (k) => {
            const r = 0.045 * (1 - (k / (n * 2)) * 0.6);
            return [r, r];
          },
          [0, 0, 1],
          () => STEM,
        ),
        [1, 1, 1],
      );
      for (let k = 0; k < n * 2; k++) {
        const p = pts[k + 1];
        for (const sg of [-1, 1]) {
          if (k % 2 && sg > 0) continue; // (a pair at every node, one between)
          const tw = R() - 0.5,
            sc = (0.62 + R() * 0.3) * LS;
          if (FAR && nth++ % 2) continue;
          // (out from the stem either side, its stalk end IN the stem, tipped down and out from the wall, never through it)
          s.add(leaf(), LEAF[(i + k + (sg > 0 ? 1 : 0)) % 4], p[0], p[1], p[2] + 0.02, -0.35 + tw * 0.3, 0, -sg * (1.75 + tw * 0.7) + (k % 2) * 0.9, sc, sc, 1);
        }
      }
      g.ball(0.11, pts[pts.length - 1][0], pts[pts.length - 1][1] - 0.06, pts[pts.length - 1][2] + 0.02, VIOG, 1, 1.2, 1, 5);
      if (i % 2) g.ball(0.08, pts[3][0] + 0.16, pts[3][1], pts[3][2] + 0.1, PINKG, 1, 1, 1, 5);
    }
    // the mat where it comes over the parapet: leaves crowded over a dark tangle of stems (it was boxes, then smooth lumps, and
    // from the road "a slab": round 13, the tangle is a few looping stems under the leaves, and the leaves are many and lie
    // every way, so no flat face of anything shows)
    for (let j = 0; j < 4; j++) {
      const x = 1.15 + j * 0.5;
      s.add(
        sweep(
          Array.from({ length: 6 }, (_, q) => [x + q * 0.1, -0.12 - 0.12 * Math.sin(q * 1.3 + j), 0.07 + 0.03 * Math.cos(q * 1.7 + j)]),
          FAR ? 3 : 4,
          () => [0.04, 0.04],
          [0, 0, 1],
          () => STEM,
        ),
        [1, 1, 1],
      );
    }
    for (let j = 0; j < 30; j++) {
      const x = 1.12 + j * 0.067 + (R() - 0.5) * 0.08,
        y = -0.02 - R() * 0.4,
        sc = (0.55 + R() * 0.3) * (FAR ? 1.12 : 1);
      const ax = R(),
        ay = R(),
        az = R(),
        rz = R();
      s.add(leaf(), LEAF[j % 4], x, y, 0.1 + ax * 0.08, -0.4 - ay * 0.6, (az - 0.5) * 0.8, Math.PI + (rz - 0.5) * 2.6, sc, sc, 1);
    }
    s.surf(null);
  };
  def('vine', vineB, {
    // (`awn`, not `hang`: it may only be blown OUT from the wall it is on, never into it)
    anim: 'awn:0',
    glowAnim: 'throb',
    reach: 260,
    far: (s) => {
      s.far = true;
      vineB(s, new Geo());
    },
  });
  def(
    'planter',
    (s, g) => {
      // a trough on a parapet, and the spear-leaved thing they grow in them: purple, lit at the tips. (REBUILT, 12 December: a box
      // and seven sticks. Now a fired-clay trough with its rim rolled out and two feet under it, the earth in it, and the plant: a
      // crown of blades each bent over under its own weight in three lengths, the lit tips on the tallest.)
      s.surf('plaster');
      const tr = new BoxGeometry(2.2, 0.42, 0.52),
        TP = tr.attributes.position;
      for (let i = 0; i < TP.count; i++) if (TP.getY(i) < 0) TP.setXYZ(i, TP.getX(i) * 0.93, TP.getY(i), TP.getZ(i) * 0.8);
      s.add(facet(tr), 0x8a4f40, 0, 0.27, 0);
      s.box(2.3, 0.07, 0.6, 0, 0.44, 0, 0xb9735a);
      for (const k of [-1, 1]) s.box(0.24, 0.06, 0.4, k * 0.8, 0, 0, 0x6a3a30);
      s.surf('ground');
      s.box(2.12, 0.04, 0.44, 0, 0.45, 0, 0x2a1c20);
      s.surf('foliage');
      for (let i = 0; i < 9; i++) {
        const x = -0.88 + i * 0.22,
          l = 0.8 + ((i * 5) % 3) * 0.35,
          lean0 = (i - 4) * 0.13 + (i % 2 ? 0.1 : -0.1),
          zl = (i % 3) - 1;
        let px = x,
          py = 0.48,
          pz = zl * 0.06,
          a = lean0;
        for (let j = 0; j < 3; j++) {
          const L = l / 3,
            nx = px + Math.sin(a) * L,
            ny = py + Math.cos(a) * L,
            nz = pz + zl * 0.04;
          s.add(
            new CylinderGeometry(0.075 * (1 - (j + 1) / 3.4), 0.075 * (1 - j / 3.4), L, 4, 1, j < 2),
            i % 2 ? 0x8a48b8 : 0x6a3496,
            (px + nx) / 2,
            (py + ny) / 2,
            (pz + nz) / 2,
            0,
            0,
            -a,
          );
          px = nx;
          py = ny;
          pz = nz;
          a += lean0 * 0.7;
        }
        if (i % 3 === 0) g.box(0.07, 0.07, 0.07, px, py, pz, PINKG);
      }
      s.surf(null);
    },
    { anim: 'sway', glowAnim: 'throb', reach: 260 },
  );
  const chimneyNear = (s, g) => {
    // a stack of clay pots on a roof, something always cooking under it. (REBUILT, 12 December: three drums stacked, one tapered
    // stick. Now what a chimney on a mud-brick roof is: a short plastered stack standing in a stone flashing, a slab over it, and
    // set in that two chimney pots of fired clay, turned on a wheel (a foot, a belly, a neck and a rolled lip), the tall one with
    // an iron band where it cracked; the glow of the fire down inside it. The smoke still leaves at 0, 2.1, 0: `_emitters`.)
    s.surf('rock');
    s.box(1.08, 0.12, 0.9, 0, -0.04, 0, 0x3a2a56);
    s.surf('plaster');
    s.box(0.92, 0.64, 0.74, 0, 0.06, 0, DPLASTER);
    s.box(1.02, 0.08, 0.84, 0, 0.7, 0, 0xa08a84);
    const pot = (x, z, y0, k, c) =>
      s.add(
        new LatheGeometry(
          [
            [0.0, 0],
            [0.33, 0],
            [0.33, 0.1],
            [0.29, 0.2],
            [0.26, 0.96],
            [0.31, 1.0],
            [0.31, 1.1],
            [0.27, 1.18],
            [0.22, 1.18],
          ].map(([r, y]) => new Vector2(r * k, y * k)),
          s.far ? 6 : 8,
        ),
        c,
        x,
        y0,
        z,
      );
    pot(0.1, 0, 0.78, 1.0, 0xb9735a);
    pot(-0.3, 0.12, 0.78, 0.62, 0x8a4f40);
    s.surf('iron');
    s.add(new TorusGeometry(0.285, 0.025, 3, 8), IRON, 0.1, 1.38, 0, Math.PI / 2, 0, 0);
    s.surf(null);
    s.cyl(0.21, 0.21, 0.02, 0.1, 1.86, 0, 0x120c10, 8); // (dark down inside it)
    g.cyl(0.19, 0.19, 0.04, 0.1, 1.88, 0, [1.6, 0.329, 0.032], 8);
  };
  def('chimney', chimneyNear, {
    reach: 520,
    // (far: the same builder, what cannot be seen from there left out: `farFrom`)
    far: farFrom(chimneyNear),
  });
  def(
    'lantern',
    (s, g) => {
      // two lamps of lava glass on a bracket out from the wall, four and a half metres up: origin at the wall
      s.box(0.07, 0.07, 1.5, 0, 0.5, 0.75, IRON);
      s.add(new BoxGeometry(0.05, 0.05, 1.1), IRON, 0, 0.14, 0.5, -0.7, 0, 0);
      for (const [z, d] of [
        [0.8, 0.5],
        [1.4, 0.8],
      ]) {
        s.box(0.03, d, 0.03, 0, 0.5 - d, z, IRON);
        g.add(new CylinderGeometry(0.13, 0.2, 0.36, 5), z > 1 ? [4, 1.2, 0.16] : [3.2, 0.9, 1.6], 0, 0.34 - d, z);
        s.add(new CylinderGeometry(0.22, 0.13, 0.08, 5), COPPER, 0, 0.55 - d, z);
      }
    },
    { glowAnim: 'flicker', reach: 520, lights: true },
  );
  // ── signs: set on brackets well overhead, every one a different hand ──
  const glyph = (g, col, k) => {
    // letters nobody here can read: bars, hooks and dots on a grid three wide and four tall
    const P = [
      [1, 1, 0, 1, 0, 1, 1, 1, 0, 0, 1, 1],
      [0, 1, 1, 1, 1, 0, 0, 1, 0, 1, 1, 0],
      [1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 0, 0],
      [1, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0, 1],
    ][k % 4];
    for (let i = 0; i < 12; i++) if (P[i]) g.box(i % 2 ? 0.5 : 0.24, 0.24, 0.08, -0.5 + (i % 3) * 0.5, 1.5 - ((i / 3) | 0) * 0.46, 0, col);
  };
  const signNear = (k) => (s, g) => {
    // hangs out over the street from a bracket in the wall: origin at the wall, the board a metre and a half out. Both faces lit.
    // (QUALITY PASS, 12 December: the letters stood 0.6 to 0.8 m off the end of the board, lit in the air beside it, and the
    //  board hung 0.3 m under its bracket on nothing. Now the letters are on the board's two faces, the board hangs from the
    //  bracket on two iron straps and links, the bracket is fixed to the wall by a plate and two bolts, and the board has a
    //  moulded frame round it. Three hundred of these are put: a few hundred triangles each.)
    s.surf('iron');
    s.box(0.12, 0.12, 2.6, 0, 2.5, 1.3, IRON);
    lean(s, new BoxGeometry(0.08, 0.08, 2.2), IRON, 0, 1.7, 1.0, -0.7, 0, 0);
    s.box(0.34, 1.3, 0.06, 0, 1.6, 0.03, IRON); // the wall plate
    for (const y of [1.8, 2.75]) s.add(new CylinderGeometry(0.05, 0.05, 0.06, 6), 0x2a2430, 0, y, 0.08, Math.PI / 2, 0, 0);
    s.box(0.1, 0.1, 0.1, 0, 2.5, 2.6, IRON); // the knob at its end
    const top = k % 2 ? 2.2 : 2.16; // (the top of the board under each hook)
    for (const z of k % 2 ? [0.75, 2.25] : [1.6, 2.2]) {
      // a strap round the arm, a link down from it to an eye on the board
      s.box(0.16, 0.16, 0.05, 0, 2.48, z, IRON);
      s.box(0.04, 2.48 - top, 0.04, 0, top, z, IRON);
      s.box(0.18, 0.08, 0.06, 0, top - 0.02, z, IRON);
    }
    s.surf(null);
    if (k % 2) {
      s.box(0.16, 2.9, 2.0, 0, -0.7, 1.5, 0x1a1218);
      // its frame: a moulding round both faces
      s.surf('wood');
      for (const sg of [-1, 1]) {
        s.box(0.06, 0.1, 2.0, sg * 0.1, 2.1, 1.5, DWOOD);
        s.box(0.06, 0.1, 2.0, sg * 0.1, -0.7, 1.5, DWOOD);
        s.box(0.06, 2.9, 0.1, sg * 0.1, -0.7, 0.55, DWOOD);
        s.box(0.06, 2.9, 0.1, sg * 0.1, -0.7, 2.45, DWOOD);
      }
      s.surf(null);
      for (const sg of [-1, 1]) {
        const q = new g.constructor();
        glyph(q, SIGNS[k], k);
        // (the glyph grid runs from x = -0.75 to 0.75 and from y = 0.08 to 1.62: centred on the board, 1.5 out and 0.75 up)
        g.add(q.build(), SIGNS[k], sg * 0.1, -0.05, 1.5, 0, sg * 1.5708, 0, 0.72, 0.9, 1);
      }
      g.box(0.2, 0.08, 1.7, 0, 1.92, 1.5, SIGNS[(k + 1) % 5]);
    } else {
      s.add(new CylinderGeometry(1.2, 1.2, 0.16, 10), 0x1a1218, 0, 1.0, 1.9, 0, 0, 1.5708);
      s.surf('wood');
      s.add(new TorusGeometry(1.18, 0.07, 4, 10), DWOOD, 0.0, 1.0, 1.9, 0, Math.PI / 2, 0, 1, 1, 2.4);
      s.surf(null);
      for (const sg of [-1, 1]) {
        g.add(new CylinderGeometry(1.0, 1.0, 0.03, 10, 1, true), SIGNS[k], sg * 0.1, 1.0, 1.9, 0, 0, 1.5708);
        const q = new g.constructor();
        glyph(q, SIGNS[(k + 2) % 5], k + 1);
        g.add(q.build(), SIGNS[(k + 2) % 5], sg * 0.11, 0.55, 1.9, 0, sg * 1.5708, 0, 0.5, 0.52, 1);
      }
    }
  };
  for (let k = 0; k < 4; k++)
    def('sign_' + k, signNear(k), {
      glowAnim: k % 2 ? 'flicker' : 'sign',
      reach: 300,
      // (far: the same builder, what cannot be seen from across the street left out: `farFrom`; its letters are glow, drawn either way)
      far: farFrom(signNear(k)),
    });
  def(
    'shade',
    (s) => {
      // A SHADE OVER A FRONT. (It was a sagging board on two sticks.) Cloth in stripes (tinted: the stripes are the tint and a
      // pale ground), laced to a timber batten on iron eyes in the wall, sloping out and down to a round pole along its front
      // edge, sagging between, with a scalloped valance hanging off the pole; held up by two ropes from eyes higher on the wall
      // to the ends of the pole. It moves in the air off the fire (`awn`): everything below the batten billows out a little, more
      // the further it hangs from it; the batten and the eyes, at and above y = 5.66, stay on the wall.
      const geo = new BoxGeometry(4.6, 0.06, 2.9, 4, 1, 3),
        P = geo.attributes.position,
        sag = (x, z) => -0.26 * z - 0.14 * Math.sin(((x + 2.3) / 4.6) * Math.PI) * Math.sin((z / 2.9) * Math.PI * 0.85);
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i),
          z = P.getZ(i) + 1.45;
        P.setY(i, P.getY(i) + sag(x, z));
      }
      geo.computeVertexNormals();
      s.surf('cloth').add(geo, [1, 1, 1], 0, 5.6, 1.5);
      // the pale stripes, lying a hand over the cloth (each its own strip, following the sag)
      for (let i = 0; i < 4; i++) {
        // (and under it: the stripes are woven through, and the underside is what a driver sees. Round 12, DEEPS-G1: from the seat
        //  the shade was one flat sheet of colour overhead. Round 14: the stripe over the cloth and its twin under it were two
        //  strips of 28 triangles with the cloth between: now one strip as deep as the two and the cloth together (its top and
        //  underside where theirs were, the same 14 cm edge): 112 triangles fewer, nothing drawn differently)
        const x0 = -1.72 + i * 1.15,
          st = new BoxGeometry(0.42, 0.14, 2.9, 1, 1, 3),
          Q = st.attributes.position;
        for (let j = 0; j < Q.count; j++) Q.setY(j, Q.getY(j) + sag(x0 + Q.getX(j), Q.getZ(j) + 1.45));
        st.computeVertexNormals();
        s.add(st, 0xf0e2d0, x0, 5.6, 1.5);
      }
      // the frame it is laced to: a rail of timber down each side from the batten to the pole, under the cloth
      s.surf('wood');
      for (const k of [-1, 1]) tube(s, DWOOD, [k * 2.22, 5.53, 0.1], [k * 2.22, 4.8, 2.9], 0.045, 5);
      // the valance off the front pole: scallops
      {
        // (one strip, its lower edge cut in scallops)
        const v = new BoxGeometry(4.7, 0.34, 0.03, 16, 1, 1),
          V = v.attributes.position;
        {
          // (round 14: its top is inside the pole: left out, 32 triangles)
          const ix = Array.from(v.index.array),
            G = v.groups[2];
          ix.splice(G.start, G.count);
          v.setIndex(ix);
          v.clearGroups();
        }
        for (let j = 0; j < V.count; j++) if (V.getY(j) < 0) V.setY(j, V.getY(j) + 0.2 * (1 - Math.abs(Math.sin(((V.getX(j) + 2.35) / 4.7) * Math.PI * 8))));
        v.computeVertexNormals();
        s.add(v, [1, 1, 1], 0, 4.72, 2.96);
      }
      s.surf('wood');
      s.add(new CylinderGeometry(0.06, 0.06, 4.8, 6), DWOOD, 0, 4.86, 2.92, 0, 0, Math.PI / 2);
      s.box(4.8, 0.14, 0.12, 0, 5.66, 0.06, DWOOD);
      s.surf('iron');
      for (const x of [-1.8, 0, 1.8]) s.box(0.06, 0.18, 0.1, x, 5.8, 0.05, IRON);
      for (const k of [-1, 1]) {
        s.box(0.08, 0.14, 0.12, k * 2.25, 6.9, 0.06, IRON);
        s.surf('cloth');
        tube(s, 0x3e3028, [k * 2.25, 6.86, 0.12], [k * 2.36, 4.86, 2.92], 0.03, 4);
        s.surf('iron');
      }
      s.surf(null);
    },
    {
      anim: 'awn:5.66',
      reach: 240,
      cell: TOWN_CELL,
      // (round 14: its far version, drawn past 120 m: the same cloth on the same sag and the same four stripes, each in fewer
      //  pieces, the batten, the pole and the valance as a plain strip at its scallops' mean depth; no ropes or eyes. 452 -> 132)
      far: (s) => {
        const sag = (x, z) => -0.26 * z - 0.14 * Math.sin(((x + 2.3) / 4.6) * Math.PI) * Math.sin((z / 2.9) * Math.PI * 0.85),
          bend = (geo, x0) => {
            const P = geo.attributes.position;
            for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) + sag(x0 + P.getX(i), P.getZ(i) + 1.45));
            geo.computeVertexNormals();
            return geo;
          };
        s.surf('cloth').add(bend(new BoxGeometry(4.6, 0.06, 2.9, 2, 1, 2), 0), [1, 1, 1], 0, 5.6, 1.5);
        for (let i = 0; i < 4; i++) s.add(bend(new BoxGeometry(0.42, 0.14, 2.9, 1, 1, 2), -1.72 + i * 1.15), 0xf0e2d0, -1.72 + i * 1.15, 5.6, 1.5);
        s.add(new BoxGeometry(4.7, 0.24, 0.03), [1, 1, 1], 0, 4.77, 2.96);
        s.surf('wood');
        s.add(new CylinderGeometry(0.06, 0.06, 4.8, 6, 1, true), DWOOD, 0, 4.86, 2.92, 0, 0, Math.PI / 2);
        s.box(4.8, 0.14, 0.12, 0, 5.66, 0.06, DWOOD);
        // (r16: the two ropes that hold the pole up, and their eyes in the wall: without them the cloth stood out on nothing)
        for (const k of [-1, 1]) {
          s.surf('iron').box(0.08, 0.14, 0.12, k * 2.25, 6.9, 0.06, IRON);
          s.surf('cloth');
          tube(s, 0x3e3028, [k * 2.25, 6.86, 0.12], [k * 2.36, 4.86, 2.92], 0.035, 3);
        }
        s.surf(null);
        cullUnseen(s);
      },
    },
  );
  // ── on the roofs of the right-hand terrace (nobody drives there) ──
  def(
    'apse',
    (s, g) => {
      // what is on the round end of a terrace (a drum 3.85 m in radius, its middle at the origin, its nose towards +Z): a door in the
      // nose with a fanlight, slits of light round the ground floor, three windows above, a string course. Tinted: the door's surround
      const R0 = 3.85;
      // (GPU review 2, DEEPS-H18: alone, its door, windows and rail "hang in the air with no wall joining them". In the world
      //  it is always on the drum of a terrace, whose wall is the terrace's own; this is a skin of that wall fifteen
      //  centimetres inside it, as far round as the windows go, so the parts are joined to something seen from anywhere.)
      s.add(new CylinderGeometry(R0 - 0.15, R0 - 0.15, 5.2, 14, 1, true, -1.5, 3.0), [1, 1, 1], 0, 2.4, 0);
      s.box(1.9, 3.0, 0.3, 0, 0, R0 - 0.1, 0x1a1218);
      s.box(1.5, 2.6, 0.1, 0, 0.1, R0 + 0.08, 0x4f342c);
      for (let i = 0; i < 2; i++) s.box(1.3, 0.1, 0.06, 0, 0.8 + i * 1.1, R0 + 0.14, IRON);
      for (const k of [-1, 1]) s.box(0.34, 3.0, 0.36, k * 1.1, 0, R0 - 0.02, [1, 1, 1]);
      s.add(new TorusGeometry(1.1, 0.2, 4, 7, Math.PI), [1, 1, 1], 0, 3.0, R0 + 0.12);
      g.add(new CircleGeometry(0.9, 7, 0, Math.PI), [0.9, 0.5, 0.2], 0, 3.0, R0 + 0.1);
      s.box(2.6, 0.16, 0.5, 0, 0, R0 + 0.04, DPLASTER);
      // (round 12, DEEPS-G1: the windows were lit slabs in black frames standing on the drum. Now each is set in the wall with an
      //  architrave, a sill on corbels and a casement: props/fronts.js `smallWin`, turned to face out of the drum where it is)
      for (const [a, y, w, h] of [
        [-1.25, 1.1, 0.6, 1.3],
        [-0.62, 1.1, 0.6, 1.3],
        [0.62, 1.1, 0.6, 1.3],
        [1.25, 1.1, 0.6, 1.3],
        [-0.9, 4.45, 0.8, 1.0],
        [0, 4.45, 0.8, 1.0],
        [0.9, 4.45, 0.8, 1.0],
      ]) {
        const q = new s.constructor(),
          qg = new g.constructor();
        smallWin(q, qg, w, h);
        s.add(q.build(), [1, 1, 1], Math.sin(a) * (R0 - 0.03), y, Math.cos(a) * (R0 - 0.03), 0, a, 0);
        g.add(qg.build(false), [1, 1, 1], Math.sin(a) * (R0 - 0.03), y, Math.cos(a) * (R0 - 0.03), 0, a, 0);
      }
      s.add(new TorusGeometry(R0 + 0.06, 0.14, 4, 12, Math.PI), DPLASTER, 0, 4.0, 0, Math.PI / 2);
    },
    { glowAnim: 'flicker', reach: 460, lights: true },
  );
  def(
    'roofgrille',
    (s, g) => {
      // let into the tiles of the roofs where the strips are: the grille of a lifter, burning blue through its bars. Lies flat (its
      // top is +Y), across the roof in X, 1.2 m of roof along Z. (REBUILT, 12 December: it was a slab with two strips of light on
      // it. Now a curb of angle iron round the opening with a plate at each corner and its bolts, a rib down the middle, and a
      // grille of louvre bars across it, tilted, the light coming up between them from the lifter underneath.)
      s.surf('iron');
      for (const k of [-1, 1]) {
        s.box(5.7, 0.14, 0.08, 0, -0.04, k * 0.56, IRON);
        s.box(0.08, 0.14, 1.04, k * 2.81, -0.04, 0, IRON);
        s.box(0.3, 0.03, 0.3, k * 2.72, 0.1, 0.46, 0x2a2430);
        s.box(0.3, 0.03, 0.3, k * 2.72, 0.1, -0.46, 0x2a2430);
      }
      s.box(5.6, 0.1, 0.07, 0, -0.06, 0, IRON);
      s.box(5.6, 0.03, 1.05, 0, -0.22, 0, 0x16131a); // (the dark under it, so that nothing is seen through)
      s.surf('metal');
      for (let i = 0; i < 18; i++) s.add(new BoxGeometry(0.05, 0.14, 1.04), 0x2a2430, -2.55 + i * 0.3, 0.03, 0, 0, 0, 0.5);
      s.surf(null);
      g.box(5.3, 0.04, 0.42, 0, -0.16, -0.26, [0.5, 2.7, 3.1]);
      g.box(5.3, 0.04, 0.42, 0, -0.16, 0.26, [0.5, 2.7, 3.1]);
    },
    { glowAnim: 'throb', reach: 700, lights: true },
  );
  def(
    'blindarch',
    (s) => {
      // a store nobody has opened this year: what a wall has in it where there is no shop. An arched door, planked and strapped,
      // shut. Nothing lit. Faces +Z; four metres tall; tinted: its surround
      s.box(2.2, 2.6, 0.24, 0, 0, -0.1, 0x241820);
      s.add(new CircleGeometry(1.1, 7, 0, Math.PI), 0x241820, 0, 2.6, 0.03);
      s.box(1.9, 2.5, 0.08, 0, 0.05, 0.06, 0x4f342c);
      for (let i = 0; i < 3; i++) s.box(1.9, 0.1, 0.05, 0, 0.5 + i * 0.75, 0.12, IRON);
      for (const k of [-1, 1]) s.box(0.34, 2.6, 0.3, k * 1.25, 0, 0.02, [1, 1, 1]);
      s.add(new TorusGeometry(1.25, 0.2, 4, 7, Math.PI), [1, 1, 1], 0, 2.6, 0.08);
    },
    { reach: 460 },
  );
  def(
    'roofdome',
    (s, g) => {
      // tinted: the dome. A lantern on top of it, lit
      // (eight sides: there are two hundred of these in view at once, and from a car a dome of eight is a dome)
      s.dome(3.2, 0, 0, 0, [1, 1, 1], 0.86, 8);
      s.cyl(3.4, 3.5, 0.5, 0, -0.1, 0, DPLASTER, 8);
      s.cyl(0.5, 0.6, 1, 0, 2.6, 0, IRON, 5);
      g.cyl(0.42, 0.42, 0.7, 0, 3.5, 0, WING, 5);
      s.cone(0.6, 0.9, 0, 4.2, 0, COPPER, 5);
    },
    { glowAnim: 'flicker' },
  );
  const catcherNear = (s, g) => {
    // a wind tower: tall, four-sided, slatted at the top to turn what moves along the canyon down into the house. Tinted: its plaster.
    // (REBUILT, 12 December: a tapered box with eight flat slats leaning on it. Now a plinth, the shaft with a sunk panel up
    //  each face, a string course; the chamber at the top open on all four sides, each opening framed, split by a mullion and
    //  filled with louvres tilted down into the shaft; a cornice of beam ends over it; a copper cap with its finial and the lamp.)
    s.surf('plaster');
    s.add(new CylinderGeometry(2.25, 2.35, 0.6, 4), [0.84, 0.82, 0.84], 0, 0.3, 0, 0, 0.7854, 0);
    s.add(new CylinderGeometry(1.5, 2.0, 8.4, 4), [1, 1, 1], 0, 4.8, 0, 0, 0.7854, 0);
    for (let k = 0; k < 4; k++) {
      const a = k * 1.5708,
        c = Math.sin(a),
        sn = Math.cos(a);
      // the sunk panel: a darker inset on each face, leaning with the face
      s.add(
        new BoxGeometry(1.3, 6.4, 0.06),
        [0.86, 0.84, 0.86],
        c * 1.24,
        4.6,
        sn * 1.24,
        -Math.atan2(0.25, 8.4) * (sn !== 0 ? Math.sign(sn) : 0),
        a,
        Math.atan2(0.25, 8.4) * (c !== 0 ? Math.sign(c) : 0),
      );
    }
    s.add(new CylinderGeometry(1.95, 1.75, 0.35, 4), DPLASTER, 0, 9.15, 0, 0, 0.7854, 0);
    // the chamber: four corner piers, the floor, a lintel all round
    for (const [x, z] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ])
      s.box(0.5, 2.9, 0.5, x * 1.15, 9.3, z * 1.15, [0.95, 0.93, 0.95]);
    s.box(2.8, 0.4, 2.8, 0, 12.2, 0, DPLASTER);
    s.box(2.4, 0.1, 2.4, 0, 9.3, 0, 0x1a1218);
    s.box(2.2, 2.6, 2.2, 0, 9.4, 0, 0x1a1218); // (the dark of the shaft behind the louvres)
    s.surf('wood');
    for (let k = 0; k < 4; k++) {
      const a = k * 1.5708,
        c = Math.sin(a),
        sn = Math.cos(a);
      s.box(0.12, 2.8, 0.14, c * 1.2, 9.35, sn * 1.2, DWOOD, a);
      // (round 14: tried as a `louvre` decal on the shaft's face (240 -> 16 triangles): from above the slats lost their lean and
      //  read as a flat grid in the opening. The slats stay)
      for (let i = 0; i < 5; i++) lean(s, new BoxGeometry(1.8, 0.06, 0.34), DWOOD, c * 1.22, 9.75 + i * 0.5, sn * 1.22, 0.55, a, 0);
      for (let i = 0; i < (s.far ? 0 : 4); i++)
        s.box(0.16, 0.16, 0.5, c * 1.5 + (sn ? -0.9 + i * 0.6 : 0), 12.5, sn * 1.5 + (c ? -0.9 + i * 0.6 : 0), DWOOD, a);
    }
    s.surf('plaster');
    s.box(3.2, 0.3, 3.2, 0, 12.6, 0, [0.9, 0.88, 0.9]);
    s.surf(null);
    s.add(new CylinderGeometry(0.2, 2.25, 1.6, 4), COPPER, 0, 13.7, 0, 0, 0.7854, 0);
    s.cyl(0.06, 0.08, 0.7, 0, 14.4, 0, COPPER, 5);
    s.add(new SphereGeometry(0.12, 6, 4), GOLD, 0, 15.15, 0);
    g.box(0.3, 0.3, 0.3, 0, 14.5, 0, TEALG);
  };
  def('catcher', catcherNear, {
    glowAnim: 'throb',
    // (far: the same builder, what cannot be seen from there left out: `farFrom`)
    far: farFrom(catcherNear),
  });
  const condenserNear = (s, g) => {
    // what takes water out of the air down here: a mast with a stack of chilled plates on it and a tank at its foot. (REBUILT,
    // 12 December: a drum, a stick, four discs. Now a cistern of copper gone green with its bands and a lid; a mast of three
    // legs and their rungs out of it; on it the plates, each a dish with a rolled rim and fins under it, the drip from each
    // run down a gutter to a pipe into the cistern; a coil and its compressor that chills them; three guys to the roof; the
    // beacon in its cage on top.)
    s.surf('metal');
    s.cyl(0.9, 1.0, 1.6, 0, 0, 0, 0x4a8a7a, 10);
    for (const y of [0.25, 0.8, 1.35]) s.add(new TorusGeometry(0.97 - y * 0.04, 0.035, 3, 10), 0x2a5a50, 0, y, 0, Math.PI / 2, 0, 0);
    s.cyl(0.92, 0.6, 0.18, 0, 1.6, 0, 0x3a7a6a, 10);
    s.surf('iron');
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094;
      tube(s, IRON, [Math.cos(a) * 0.32, 1.7, Math.sin(a) * 0.32], [Math.cos(a) * 0.14, 8.6, Math.sin(a) * 0.14], 0.04, 5);
    }
    for (let y = 2.4; y < 8.4; y += 1.4) {
      const r = 0.32 - ((y - 1.7) / 6.9) * 0.18;
      s.add(new TorusGeometry(r, 0.02, 3, 6), IRON, 0, y, 0, Math.PI / 2, 0, 0);
    }
    s.surf('metal');
    for (let i = 0; i < 4; i++) {
      const R = 1.25 - i * 0.2,
        y = 3.4 + i * 1.05;
      s.add(new CylinderGeometry(R, R * 0.92, 0.1, 10, 1, false), i % 2 ? 0xc8d8e0 : 0x8aa0b0, 0, y, 0);
      s.add(new CylinderGeometry(R * 0.92, R * 0.3, 0.12, 10, 1, true), i % 2 ? 0xb0c4cc : 0x7890a0, 0, y - 0.11, 0);
      s.add(new TorusGeometry(R, 0.03, 3, 10), 0x6a8090, 0, y + 0.05, 0, Math.PI / 2, 0, 0);
      for (let j = 0; j < 2; j++) s.box(0.02, 0.12, R * 1.1, 0, y - 0.2, 0, 0x6a8090, -j * 1.571);
    }
    // the gutter and down pipe, the coil, the compressor on the cistern's lid
    tube(s, 0x2a5a50, [1.15, 3.32, 0.2], [0.75, 1.75, 0.2], 0.04, 5);
    for (let i = 0; i < 3; i++) s.add(new TorusGeometry(0.42, 0.03, 3, 8), 0x8a8790, 0, 2.3 + i * 0.14, 0, Math.PI / 2, 0, 0);
    s.box(0.5, 0.36, 0.4, -0.4, 1.78, -0.3, 0x2a2e38);
    tube(s, 0x8a8790, [-0.4, 2.1, -0.3], [-0.38, 2.3, -0.1], 0.03, 4);
    s.surf('cloth');
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + 0.5;
      tube(s, 0x3e3028, [Math.cos(a) * 0.15, 8.0, Math.sin(a) * 0.15], [Math.cos(a) * 2.6, 0, Math.sin(a) * 2.6], 0.015, 3);
    }
    s.surf('iron');
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + 0.5;
      s.box(0.16, 0.08, 0.16, Math.cos(a) * 2.6, 0, Math.sin(a) * 2.6, IRON);
    }
    caged(s, g, IRON, 0, 8.55, 0, 0.12, 0.42, PINKG);
    s.surf(null);
    g.box(0.5, 0.2, 0.06, 0, 1.0, 0.97, TEALG);
  };
  def('condenser', condenserNear, {
    cast: false,
    glowAnim: 'throb',
    reach: 520,
    // (far: the same builder, what cannot be seen from there left out: `farFrom`)
    far: farFrom(condenserNear),
  });
  def(
    'dish',
    (s, g) => {
      // a listening dish on a yoke, turning, turning. (It turned over a post that did not reach it: the bowl hung in the air
      // above a stub, and in motion the gap showed from every side. The owner: "things with animations need to be checked in
      // motions". A turntable on the post, a neck from it to the hub at the bowl's back, and a yoke: two arms from the
      // turntable to the bowl's flanks, and a tie between them. Everything turns together about the post.)
      s.cyl(0.12, 0.14, 0.8, 0, 0, 0, IRON, 6);
      s.cyl(0.26, 0.26, 0.12, 0, 0.74, 0, IRON, 8);
      tube(s, IRON, [0, 0.8, 0], [0, 1.4, -0.07], 0.085, 6);
      s.add(new CylinderGeometry(0.2, 0.2, 0.14, 8), IRON, 0, 1.39, -0.07, 0.9, 0, 0);
      for (const k of [-1, 1]) {
        tube(s, IRON, [k * 0.2, 0.82, 0], [k * 0.86, 1.45, 0.02], 0.045, 5);
        tube(s, IRON, [k * 0.86, 1.45, 0.02], [k * 0.8, 1.58, 0.15], 0.045, 5);
        s.add(new CylinderGeometry(0.09, 0.09, 0.1, 6), IRON, k * 0.83, 1.57, 0.15, 0, 0, Math.PI / 2);
      }
      tube(s, IRON, [-0.58, 1.19, 0.01], [0.58, 1.19, 0.01], 0.035, 5);
      // (The bowl has a back, a rim and an inside: it was an open cone with one face, and from where its inside showed there
      //  was nothing there. The owner: "turning satellite dishes but as they turn they disappear and reappear".)
      lean(
        s,
        new LatheGeometry(
          [
            [0.001, -0.36],
            [0.3, -0.3],
            [1.5, 0.3],
            [1.44, 0.36],
            [0.26, -0.2],
            [0.001, -0.24],
          ].map(([r, y]) => new Vector2(r, y)),
          12,
        ),
        0xc8d0d8,
        0,
        1.6,
        0.2,
        0.9,
        0,
        0,
      );
      lean(s, new CylinderGeometry(0.04, 0.04, 1.3, 4), IRON, 0, 2.1, 0.7, 0.9, 0, 0);
      g.box(0.16, 0.16, 0.16, 0, 2.5, 1.2, PINKG);
    },
    { anim: 'yaw:0.5', reach: 420 },
  );
  const rooftankNear = (s, g) => {
    // tinted: the tank. On four legs, a pipe down off it. (REBUILT, 12 December: a drum on four sticks. Now a riveted tank of
    // plate in three courses, a band at each seam; a coned lid with its hatch and a vent; a stand of angle iron, braced across
    // on every side; a ladder up one leg to the lid; the outlet with its valve and handwheel, down the stand to the roof, and an
    // overflow beside it; a level gauge glowing on its side.)
    s.surf('metal');
    // (far, `s.far`: the drum, its lid and its foot ring ten-sided: the same outline there)
    s.cyl(1.5, 1.5, 2.4, 0, 1.4, 0, [1, 1, 1], s.far ? 10 : 14);
    // (round 14: the bands at its foot and head are the outline and stay, three-sided; the two seams between the courses, 112
    //  triangles a ring, are a riveted lap joint laid on each of the drum's 14 faces: a `rivets` strip, 2 triangles a face)
    for (const y of [1.42, 3.78]) s.add(new TorusGeometry(1.52, 0.04, 3, s.far ? 10 : 14), [0.7, 0.7, 0.7], 0, y, 0, Math.PI / 2, 0, 0);
    if (!s.far)
      for (const y of [2.2, 3.0])
        for (let i = 0; i < 14; i++) {
          // (s.cyl's faces: CylinderGeometry starts its sides at +z, so the middle of face i is at (i + 0.5) / 14 of a turn)
          const a = ((i + 0.5) / 14) * Math.PI * 2,
            ap = 1.5 * Math.cos(Math.PI / 14);
          s.decal('rivets', 0.66, 0.165, Math.sin(a) * ap, y, Math.cos(a) * ap, { n: [Math.sin(a), 0, Math.cos(a)], rep: [4, 1], col: [0.7, 0.7, 0.7] });
        }
    else for (const y of [2.2, 3.0]) s.add(new TorusGeometry(1.52, 0.04, 3, 10), [0.7, 0.7, 0.7], 0, y, 0, Math.PI / 2, 0, 0);
    s.add(new ConeGeometry(1.6, 0.6, s.far ? 10 : 14), [0.85, 0.85, 0.85], 0, 4.1, 0);
    s.box(0.6, 0.12, 0.6, 0.5, 4.04, 0.2, [0.6, 0.6, 0.6], 0.3, 0.25, 0);
    s.cyl(0.08, 0.08, 0.5, -0.5, 4.0, -0.2, IRON, 5);
    s.add(new ConeGeometry(0.16, 0.14, 6), IRON, -0.5, 4.55, -0.2);
    s.cyl(1.55, 1.55, 0.1, 0, 1.3, 0, IRON, s.far ? 10 : 14);
    s.surf('iron');
    for (const [x, z] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      s.box(0.16, 1.4, 0.04, x, 0, z + 0.06 * z, IRON);
      s.box(0.04, 1.4, 0.16, x + 0.06 * x, 0, z, IRON);
      s.box(0.3, 0.04, 0.3, x, 0, z, 0x2a2430);
    }
    for (const k of [-1, 1]) {
      // (corner to corner of each side: two metres across, 1.3 up)
      for (const e of [-1, 1]) {
        lean(s, new BoxGeometry(0.05, 2.38, 0.05), IRON, k * 1.04, 0.7, 0, e * 1.0, 0, 0);
        lean(s, new BoxGeometry(0.05, 2.38, 0.05), IRON, 0, 0.7, k * 1.04, 0, 0, e * 1.0);
      }
    }
    // the ladder up to the lid
    for (const dz of [-0.2, 0.2]) tube(s, IRON, [1.62, 0, dz], [1.62, 4.2, dz], 0.025, 4);
    for (let y = 0.3; y < 4.1; y += 0.35) s.box(0.04, 0.03, 0.4, 1.62, y, 0, IRON);
    // the outlet, its valve and handwheel; the overflow
    tube(s, IRON, [0, 1.3, 0], [0, 0.5, 0], 0.1, 6);
    tube(s, IRON, [0, 0.5, 0], [1.8, 0.5, 0.5], 0.1, 6);
    tube(s, IRON, [1.8, 0.5, 0.5], [1.8, -1.6, 0.5], 0.1, 6);
    s.cyl(0.16, 0.16, 0.26, 0.9, 0.38, 0.25, 0x2a2430, 6);
    s.add(new TorusGeometry(0.14, 0.02, 3, 8), 0xc8324a, 0.9, 0.75, 0.25, Math.PI / 2, 0, 0);
    tube(s, IRON, [-1.4, 3.6, 0.6], [-1.75, 3.4, 0.6], 0.05, 5);
    tube(s, IRON, [-1.75, 3.4, 0.6], [-1.75, -1.6, 0.6], 0.05, 5);
    s.surf(null);
    s.box(0.12, 1.3, 0.08, 0, 1.75, 1.52, 0x2a2430);
    g.box(0.06, 1.1, 0.06, 0, 1.85, 1.56, LIMEG);
  };
  def('rooftank', rooftankNear, {
    cast: false,
    reach: 520,
    // (far: the same builder, what cannot be seen from there left out: `farFrom`)
    far: farFrom(rooftankNear),
  });
  // (REBUILT, round 13: a box hull and boxes, burning out of cones; seen as "orange flat squares" in the sky after the big ramp,
  //  DEEPS-G21. Now a working freight lifter: world/props/sled.js, which says what it is)
  def('sled', sled, { glowAnim: 'throb' });
  // THE WORKS ON THE WALLS (DEEPS-H5 / H11, DEE-R2 / R3: the empty stretches): the heat mains up the rock, the cableway across the
  // canyon and the lamp lines over the road. world/props/wallworks.js, which says what each is; placed by `_works`.
  {
    const farOf = (fn) => (s) => {
      s.far = true;
      fn(s, new Geo());
    };
    // (THE STEAM MAINS: ten parts, each drawn as copies of one shape with a far version of its own. What reaches to the rock is one
    //  unit long and scaled to what was measured: `pipearm`, `pipeone`. None casts a shadow: nothing on the walls does at dusk.)
    def('wallpipe', wallpipe, { reach: 900, far: farOf(wallpipe) });
    def('pipeclamp', pipeclamp, { reach: 700, glowAnim: 'flicker', far: farOf(pipeclamp) });
    def('pipearm', pipearm, { reach: 600, far: farOf(pipearm) });
    def('pipecorbel', pipecorbel, { reach: 600, far: farOf(pipecorbel) });
    def('pipevalve', pipevalve, { reach: 700, far: farOf(pipevalve) });
    def('pipeloop', pipeloop, { reach: 900, far: farOf(pipeloop) });
    def('pipeend', pipeend, { reach: 900, far: farOf(pipeend) });
    def('pipestart', pipestart, { reach: 900, far: farOf(pipestart) });
    def('pipehouse', pipehouse, { reach: 1200, far: farOf(pipehouse) });
    def('pipeone', pipeone, { reach: 700, far: farOf(pipeone) });
    def('branchtee', branchtee, { reach: 500, far: farOf(branchtee) });
    // (r14 had it `lod: false`: the automatic far version lost the lit front and the name board. r15: a hand-made far version, the
    //  builder with `s.far` (props/wallworks.js), which keeps the door, window, lamps, vent and board; it fills no glow of its own,
    //  so the near version's lights, every one, are drawn with it)
    def('cablestation', cablestation, {
      reach: 1200,
      cast: false,
      far: (s) => {
        s.far = true;
        cablestation(s, new Geo());
      },
    });
    def('gondola', gondola, { reach: 1000, far: farOf(gondola) });
    def('cablelamp', cablelamp, { reach: 800 });
  }
  // ── standing along the edges of the market, outside the road ──
  // (THE STALLS, REBUILT 12 December: each was four sticks, a box and a sheet. Now a stall a carpenter has put up: four posts
  //  on stone pads, knee braces to the rails that carry the roof, the roof a sheet of cloth over three bows, sagging between
  //  them, with a valance of points along its front and ties at its corners; the counter framed and planked, a top board on it
  //  with its edge rounded, a shelf behind; and each trade's goods.)
  const stallFrame = (s) => {
    for (const [x, z] of [
      [-2.4, -1.5],
      [2.4, -1.5],
      [-2.4, 1.5],
      [2.4, 1.5],
    ]) {
      const h = 3.7 + (z < 0 ? 0.6 : 0);
      s.surf('rock');
      s.box(0.36, 0.12, 0.36, x, 0, z, 0x4c4258);
      s.surf('wood');
      s.box(0.14, h, 0.14, x, 0.12, z, DWOOD);
      // a knee brace from the post to the rail along the front and back
      lean(s, new BoxGeometry(0.07, 0.9, 0.07), DWOOD, x - Math.sign(x) * 0.3, h - 0.15, z, 0, 0, Math.sign(x) * 0.78);
    }
    for (const z of [-1.5, 1.5]) s.box(5.0, 0.12, 0.12, 0, 3.75 + (z < 0 ? 0.6 : 0), z, DWOOD);
    for (const x of [-2.4, 2.4]) lean(s, new BoxGeometry(0.1, 0.1, 3.06), DWOOD, x, 4.1, 0, Math.atan2(0.6, 3.0), 0, 0);
    // the counter: a frame, its planks, the top board, a shelf behind it
    s.box(4.8, 0.1, 1.3, 0, 0.12, 1.2, DWOOD);
    for (const x of [-2.3, 0, 2.3]) s.box(0.1, 0.9, 0.1, x, 0.12, 1.82, DWOOD);
    for (let i = 0; i < 5; i++) s.box(4.6, 0.16, 0.05, 0, 0.2 + i * 0.17, 1.84, i % 2 ? WOOD : 0x7a4e3c);
    for (const x of [-2.35, 2.35]) s.box(0.05, 0.86, 1.2, x, 0.16, 1.2, WOOD);
    s.box(4.95, 0.09, 1.55, 0, 1.0, 1.2, DWOOD);
    s.add(new CylinderGeometry(0.045, 0.045, 4.95, 5), DWOOD, 0, 1.045, 1.97, 0, 0, Math.PI / 2);
    s.box(4.6, 0.06, 0.4, 0, 1.6, -1.3, WOOD);
    for (const x of [-2.2, 2.2]) s.box(0.06, 0.3, 0.06, x, 1.3, -1.3, DWOOD);
    // the roof: cloth over three bows, sagging between them; the valance; ties at the corners
    s.surf('cloth');
    const geo = new BoxGeometry(5.6, 0.07, 4.2, 6, 1, 4),
      P = geo.attributes.position;
    for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) - 0.16 * P.getZ(i) - 0.14 * (0.5 - 0.5 * Math.cos((P.getX(i) / 2.8) * Math.PI * 2)) * 0.6 + 0.04);
    geo.computeVertexNormals();
    s.add(geo, [1, 1, 1], 0, 4, 0.1);
    for (let i = 0; i < 7; i++) s.add(new BoxGeometry(0.46, 0.46, 0.04), [0.5, 0.46, 0.44], -2.4 + i * 0.8, 3.48, 2.21, 0, 0, Math.PI / 4);
    s.surf('wood');
    for (const x of [-2.4, 0, 2.4]) lean(s, new BoxGeometry(0.06, 0.06, 4.24), DWOOD, x, 3.88, 0.1, Math.atan2(0.67, 4.2), 0, 0); // (the bows, under the cloth)
    s.surf('cloth');
    for (const [x, z] of [
      [-2.8, 2.2],
      [2.8, 2.2],
    ])
      tube(s, 0x3e3028, [x, 3.62, z], [x * 0.86, 3.75, 1.5], 0.015, 3);
    s.surf(null);
  };
  for (let k = 0; k < 3; k++)
    def(
      'stall_' + k,
      (s, g) => {
        // tinted: its cloth. Each a different trade: jars and pots; bolts of cloth and hanging lamps; crates of something that glows
        stallFrame(s);
        if (k === 0) {
          s.surf('plaster');
          for (let i = 0; i < 6; i++) {
            const x = -1.9 + i * 0.76,
              h = 0.5 + (i % 3) * 0.22,
              c = [0xb9735a, 0x8a4f40, 0x22b8b0, 0xd8c038][i % 4];
            s.add(
              new LatheGeometry(
                [
                  [0.001, 0],
                  [0.15, 0],
                  [0.25, h * 0.45],
                  [0.2, h * 0.85],
                  [0.11, h * 0.95],
                  [0.14, h * 1.08],
                  [0.001, h * 1.06],
                ].map(([r, y]) => new Vector2(r, y)),
                7,
              ),
              c,
              x,
              1.1,
              1.2,
            );
          }
          for (const x of [-1.4, 1.5])
            s.add(
              new LatheGeometry(
                [
                  [0.001, 0],
                  [0.34, 0],
                  [0.52, 0.55],
                  [0.38, 1.1],
                  [0.3, 1.22],
                  [0.001, 1.2],
                ].map(([r, y]) => new Vector2(r, y)),
                8,
              ),
              0xb9735a,
              x,
              0,
              -0.5,
            );
          s.surf(null);
        } else if (k === 1) {
          // (bolts of cloth lying on the counter: each its own thickness, none touching the next. They were five of one size,
          //  each 1.2 m long and 0.9 m from the next, so every one ran 0.3 m into its neighbour in the same surface: the
          //  owner, "this prop has overlapping shapes that are flickering".)
          s.surf('cloth');
          for (let i = 0; i < 5; i++) {
            const r = 0.16 + ((i * 2) % 3) * 0.035;
            s.add(new CylinderGeometry(r, r, 0.76, 7), BRIGHT[(i * 3) % 8], -1.8 + i * 0.9, 1.1 + r + 0.01, 1.2 + (i % 2 ? 0.14 : -0.1), 0, 0, 1.5708);
          }
          s.surf('iron');
          s.box(4.6, 0.08, 0.08, 0, 3.5, 0, IRON);
          for (let i = 0; i < 4; i++) {
            s.box(0.03, 0.5 + (i % 2) * 0.3, 0.03, -1.6 + i * 1.1, 2.9 - (i % 2) * 0.3, 0, IRON);
            s.add(new ConeGeometry(0.26, 0.14, 6), COPPER, -1.6 + i * 1.1, 2.97 - (i % 2) * 0.3, 0);
            g.add(new CylinderGeometry(0.16, 0.22, 0.42, 6), SIGNS[i % 5], -1.6 + i * 1.1, 2.72 - (i % 2) * 0.3, 0);
          }
          s.surf(null);
        } else {
          s.surf('wood');
          for (let i = 0; i < 3; i++) {
            const x = -1.5 + i * 1.5;
            s.box(1.1, 0.6, 0.9, x, 1.1, 1.2, i % 2 ? DWOOD : WOOD);
            for (const e of [-1, 1]) s.box(1.14, 0.06, 0.94, x, 1.1 + (e > 0 ? 0.5 : 0.05), 1.2, 0x3a2420);
            g.box(0.9, 0.16, 0.7, x, 1.66, 1.2, [TEALG, LIMEG, PINKG][i]);
          }
          s.box(1.3, 1.1, 1.3, 1.5, 0, -0.6, WOOD);
          s.box(1.2, 0.9, 1.2, -1.4, 0, -0.4, DWOOD);
          for (const [x, y, w] of [
            [1.5, 0.15, 1.34],
            [1.5, 0.9, 1.34],
            [-1.4, 0.1, 1.24],
            [-1.4, 0.75, 1.24],
          ])
            s.box(w, 0.06, w, x, y, x > 0 ? -0.6 : -0.4, 0x3a2420);
          s.surf(null);
          g.box(1.0, 0.14, 1.0, -1.4, 0.92, -0.4, TEALG);
        }
      },
      { anim: 'sway', glowAnim: 'throb', reach: 520 },
    );
  def(
    'skiff',
    (s, g) => {
      // a freight sled, parked: a flat boat of a thing on four landing feet, its lifters dark, half its load still on it. Tinted: its
      // paint. (REBUILT, 12 December: a hull, two boxes and four sticks. Now: the hull with a rubbing strake round it and a deck
      // rail on stanchions; a cabin with its glass, a door, a roof hatch and an aerial; each lifter a pod in a cowl, its intake
      // grille facing forward and its nozzle ring behind, on a pylon from the hull; four landing legs, each a strut and a ram to
      // a knee with a pad; the load lashed with straps; lamps port and starboard.)
      const hull = new BoxGeometry(7.2, 0.9, 2.8, 6, 1, 2),
        P = hull.attributes.position;
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i) / 3.6;
        P.setZ(i, P.getZ(i) * (1 - 0.5 * Math.max(0, x) ** 2));
        if (P.getY(i) < 0) P.setY(i, P.getY(i) * (1 - 0.6 * x * x));
      }
      hull.computeVertexNormals();
      s.add(hull, [1, 1, 1], 0, 1.3, 0);
      // the strake, the deck, its rail
      const half = (x) => 1.42 * (1 - 0.5 * Math.max(0, x / 3.6) ** 2);
      for (const k of [-1, 1])
        for (let i = 0; i < 6; i++) {
          const x0 = -3.6 + i * 1.2,
            x1 = x0 + 1.2;
          tube(s, 0x2a2430, [x0, 1.62, k * half(x0)], [x1, 1.62, k * half(x1)], 0.07, 5);
          if (i) tube(s, 0x8a8790, [x0, 1.75, k * (half(x0) - 0.08)], [x0, 2.35, k * (half(x0) - 0.08)], 0.025, 4);
          tube(s, 0x8a8790, [x0, 2.35, k * (half(x0) - 0.08)], [x1, 2.35, k * (half(x1) - 0.08)], 0.025, 4);
        }
      s.box(7.0, 0.05, 2.5, -0.1, 1.72, 0, 0x2a2430);
      // the cabin: its glass, door, hatch, aerial
      s.box(1.6, 0.9, 2.2, -2.4, 1.75, 0, 0x2a2e38);
      s.box(1.5, 0.5, 2.0, -2.4, 2.65, 0, [0.7, 0.7, 0.72]);
      s.box(1.7, 0.08, 2.3, -2.4, 3.15, 0, 0x2a2430);
      g.box(0.06, 0.32, 1.6, -1.64, 2.85, 0, [0.3, 0.55, 0.7]);
      for (const k of [-1, 1]) g.box(1.0, 0.3, 0.06, -2.4, 2.85, k * 1.01, [0.3, 0.55, 0.7]);
      s.box(0.7, 0.8, 0.05, -2.6, 1.8, 1.11, 0x1e1d24);
      s.box(0.5, 0.1, 0.5, -2.6, 3.23, 0, 0x55525c);
      tube(s, 0x8a8790, [-3.0, 3.2, -0.6], [-3.0, 4.4, -0.6], 0.02, 4);
      // the lifters: pod, cowl, grille, nozzle ring; the pylon
      for (const k of [-1, 1]) {
        s.add(new CylinderGeometry(0.46, 0.46, 2.2, 10), 0x3a3440, -0.6, 1.0, k * 1.62, 0, 0, 1.5708);
        s.add(new CylinderGeometry(0.56, 0.5, 0.3, 10, 1, true), 0x2a2430, 0.45, 1.0, k * 1.62, 0, 0, 1.5708);
        for (let i = 0; i < 4; i++) s.box(0.04, 0.84, 0.05, 0.6, 0.58, k * 1.62 - 0.33 + i * 0.22, 0x2a2430);
        s.add(new TorusGeometry(0.36, 0.06, 4, 10), 0x55525c, -1.72, 1.0, k * 1.62, 0, Math.PI / 2, 0);
        s.box(0.9, 0.5, 0.3, -0.6, 1.35, k * 1.3, 0x2a2430);
        g.add(new CylinderGeometry(0.3, 0.3, 0.06, 8), [0.3, 0.9, 1.0], -1.74, 1.0, k * 1.62, 0, 0, 1.5708);
      }
      // the landing legs: strut, ram, knee, pad
      for (const [x, z] of [
        [-2.6, -1.2],
        [-2.6, 1.2],
        [2.0, -0.9],
        [2.0, 0.9],
      ]) {
        const zo = z * 1.3;
        tube(s, IRON, [x, 1.05, z], [x, 0.55, zo], 0.08, 6);
        tube(s, IRON, [x, 0.55, zo], [x, 0.06, zo], 0.07, 6);
        tube(s, 0x8a8790, [x + 0.3, 1.0, z * 0.9], [x + 0.08, 0.5, zo], 0.04, 5);
        s.add(new SphereGeometry(0.1, 6, 4), 0x2a2430, x, 0.55, zo);
        s.cyl(0.32, 0.36, 0.08, x, 0, zo, IRON, 8);
      }
      // the load and its straps
      s.surf('wood');
      s.box(1.2, 0.8, 1.1, 0.4, 1.76, 0.3, WOOD);
      s.box(0.9, 0.7, 0.9, 1.5, 1.76, -0.3, DWOOD);
      s.surf('plaster');
      s.cyl(0.34, 0.3, 0.9, 0.6, 1.76, -0.7, 0xb9735a, 7);
      s.surf(null);
      for (const [x, w, h, z] of [
        [0.4, 1.1, 0.8, 0.3],
        [1.5, 0.9, 0.7, -0.3],
      ]) {
        s.box(0.06, 0.02, w + 0.04, x, 1.76 + h, z, 0xd8a020);
        for (const e of [-1, 1]) s.box(0.06, h, 0.02, x, 1.76, z + e * (w / 2 + 0.02), 0xd8a020);
      }
      for (const k of [-1, 1]) {
        g.box(0.12, 0.12, 0.12, 3.3, 1.55, k * 0.6, k > 0 ? [0.4, 3.2, 0.8] : [3.4, 0.5, 0.4]);
        g.box(0.08, 0.2, 0.2, -3.62, 1.4, k * 0.9, [3.4, 0.3, 0.3]);
      }
      g.box(0.1, 0.1, 0.1, 3.5, 1.5, 0, PINKG);
    },
    { cast: true, glowAnim: 'throb', reach: 420 },
  );
  def(
    'banner',
    (s) => {
      // a tall cloth on a mast, the kind that says whose pitch this is. Tinted
      s.cyl(0.1, 0.14, 11, 0, 0, 0, DWOOD, 5);
      s.box(1.7, 0.1, 0.1, 0.8, 10.4, 0, DWOOD);
      s.add(new BoxGeometry(1.5, 7, 0.05, 2, 8, 1), [1, 1, 1], 0.86, 6.8, 0);
    },
    { anim: 'flutter', reach: 520 },
  );
  def(
    'jars',
    (s, g) => {
      // what will not fit in the shop: storage jars, a crate, a basket of the glowing fruit they grow in the dark. (REBUILT, 12
      // December: each jar was two cones, the crate a box. Now the jars are thrown pots of fired clay (plaster: the nearest
      // surface to its matte, mottled skin), each with a foot, a shoulder, a neck and a rolled rim, two glazed; one stoppered
      // with a lid of wood, one with a rope round its neck; the crate is boards on a frame with its corner posts and a lid
      // askew; the basket is woven (cloth) with a rim, the fruit heaped in it.)
      const jar = (x, z, r, h, c, glaze) => {
        s.surf(glaze ? 'paint' : 'plaster');
        s.add(
          new LatheGeometry(
            [
              [0.0, 0],
              [0.55, 0],
              [0.62, 0.06],
              [0.9, 0.36],
              [1.0, 0.56],
              [0.86, 0.78],
              [0.48, 0.9],
              [0.42, 0.96],
              [0.52, 1.0],
              [0.4, 1.0],
            ].map(([a, b]) => new Vector2(a * r, b * h)),
            9,
          ),
          c,
          x,
          0,
          z,
        );
        s.surf(null);
      };
      jar(0, 0, 0.6, 1.5, 0xb9735a, false);
      jar(1.1, 0.3, 0.46, 1.1, 0x8a4f40, false);
      jar(-0.9, 0.5, 0.4, 0.9, 0x22b8b0, true);
      jar(0.4, -0.9, 0.5, 1.2, 0xd8a8b0, true);
      s.surf('wood');
      s.cyl(0.27, 0.25, 0.08, 0, 1.5, 0, DWOOD, 8); // a lid on the big one
      s.cyl(0.05, 0.05, 0.08, 0, 1.58, 0, DWOOD, 5);
      s.surf('cloth');
      s.add(new TorusGeometry(0.22, 0.03, 3, 8), 0x8a7050, 1.1, 1.0, 0.3, Math.PI / 2, 0, 0); // a rope round a neck
      // the crate: four corner posts, boards between them, a lid pushed back
      s.surf('wood');
      for (const [dx, dz] of [
        [-0.5, -0.5],
        [0.5, -0.5],
        [-0.5, 0.5],
        [0.5, 0.5],
      ])
        s.box(0.1, 0.8, 0.1, -1.5 + dx, 0, -0.7 + dz, DWOOD);
      for (let i = 0; i < 3; i++)
        for (const k of [-1, 1]) {
          s.box(1.0, 0.22, 0.04, -1.5, 0.04 + i * 0.26, -0.7 + k * 0.52, i % 2 ? WOOD : 0x7a4e3a);
          s.box(0.04, 0.22, 1.0, -1.5 + k * 0.52, 0.04 + i * 0.26, -0.7, i % 2 ? 0x7a4e3a : WOOD);
        }
      s.box(1.0, 0.04, 1.0, -1.5, 0.06, -0.7, DWOOD); // (its floor)
      s.add(new BoxGeometry(1.1, 0.05, 1.1), WOOD, -1.62, 0.83, -0.86, 0.03, 0.3, 0);
      // the basket on it, the fruit heaped in it
      s.surf('cloth');
      s.cyl(0.48, 0.36, 0.36, -1.45, 0.85, -0.6, 0x9a7a4a, 8);
      s.add(new TorusGeometry(0.47, 0.04, 3, 8), 0x7a5a3a, -1.45, 1.21, -0.6, Math.PI / 2, 0, 0);
      s.surf(null);
      g.cyl(0.42, 0.42, 0.06, -1.45, 1.15, -0.6, LIMEG, 8);
      for (let i = 0; i < 5; i++) g.ball(0.12, -1.45 + Math.cos(i * 1.3) * 0.22, 1.23 + (i % 2) * 0.05, -0.6 + Math.sin(i * 1.3) * 0.22, LIMEG, 1, 1, 1, 4);
    },
    { glowAnim: 'throb', reach: 260 },
  );
  def(
    'lampmast',
    (s, g) => {
      // a street lamp: a hooked iron mast with a bulb of lava glass hung from it. Tinted: the glass. (REBUILT, 12 December: a
      // stick, a stick and a cone. Now a smith's lamp: a foot flange bolted down, a mast tapering in two lengths with a collar
      // at the joint and a knop under the hook, the hook itself a curve of bar with a scroll under it to stiffen it, a chain,
      // and the lamp: a cap, a cage of four bars round the glass, a finial below.)
      s.surf('iron');
      s.cyl(0.3, 0.34, 0.08, 0, 0, 0, IRON, 8);
      for (let i = 0; i < 4; i++) s.cyl(0.035, 0.035, 0.06, Math.cos(i * 1.57 + 0.78) * 0.24, 0.08, Math.sin(i * 1.57 + 0.78) * 0.24, 0x2a2430, 5);
      s.cyl(0.13, 0.19, 0.5, 0, 0.08, 0, IRON, 8);
      s.cyl(0.1, 0.14, 3.2, 0, 0.58, 0, IRON, 8);
      s.cyl(0.15, 0.15, 0.14, 0, 3.7, 0, 0x2a2430, 8);
      s.cyl(0.075, 0.1, 2.5, 0, 3.84, 0, IRON, 8);
      s.add(new SphereGeometry(0.15, 8, 5), 0x2a2430, 0, 6.38, 0);
      // the hook: a curve of bar out and over, and its scroll
      let p0 = [0, 6.3, 0];
      for (let i = 1; i <= 6; i++) {
        const a = (i / 6) * 2.2,
          p1 = [0.62 - Math.cos(a) * 0.62 + (i === 6 ? 0.05 : 0), 6.3 + Math.sin(a) * 0.55, 0];
        tube(s, IRON, p0, p1, 0.06, 6);
        p0 = p1;
      }
      s.add(new TorusGeometry(0.2, 0.03, 4, 10, 4.6), IRON, 0.34, 5.92, 0, 0, 0, 0.6);
      tube(s, IRON, [0.06, 5.75, 0], [0.5, 6.12, 0], 0.03, 4);
      // the chain and the lamp
      for (let i = 0; i < 3; i++) s.add(new TorusGeometry(0.06, 0.018, 3, 6), 0x2a2430, 1.2, 6.62 - i * 0.1, 0, 0, i % 2 ? Math.PI / 2 : 0, 0);
      s.add(new ConeGeometry(0.42, 0.26, 8), IRON, 1.2, 6.3, 0);
      s.cyl(0.36, 0.36, 0.04, 1.2, 6.15, 0, 0x2a2430, 8);
      for (let i = 0; i < 4; i++) s.box(0.04, 0.6, 0.04, 1.2 + Math.cos(i * 1.57 + 0.78) * 0.3, 5.56, Math.sin(i * 1.57 + 0.78) * 0.3, IRON);
      s.cyl(0.22, 0.32, 0.06, 1.2, 5.5, 0, 0x2a2430, 8);
      s.add(new ConeGeometry(0.08, 0.22, 6), IRON, 1.2, 5.38, 0, Math.PI, 0, 0);
      s.surf(null);
      g.add(new CylinderGeometry(0.22, 0.3, 0.6, 8), [3.4, 1.9, 0.6], 1.2, 5.86, 0);
    },
    { glowAnim: 'flicker', tintGlow: true, reach: 600 },
  );
  def(
    'roofarch',
    (s) => {
      // what carries the roofs over a cross alley: a flat arch between the two shops, a pier at each springing. One unit long (scale X); spans Z
      s.add(new BoxGeometry(1, 1.0, 8.2), PLASTER, 0, -0.9, 0);
      for (const k of [-1, 1]) {
        s.add(new BoxGeometry(0.06, 1.0, 8.2), DPLASTER, k * 0.47, -1.8, 0);
        s.add(new BoxGeometry(0.035, 1.0, 8.2), DPLASTER, k * 0.45, -2.3, 0, 0, 0, k * 0.5);
      }
    },
    { cast: true, reach: 520 },
  );
}

const frameOn = (path, u) => {
  path.frameAt(u, TF);
  return {
    u,
    p: new Vector3(TF.px, TF.py, TF.pz),
    t: new Vector3(TF.tx, TF.ty, TF.tz),
    n: new Vector3(TF.nx, TF.ny, TF.nz),
    r: new Vector3(TF.rx, TF.ry, TF.rz),
    hw: TF.halfWidth,
    flags: TF.flags,
  };
};

export class DeepsScenery extends NarrowsScenery {
  constructor(gfx, track, sunDir, ctx) {
    super(gfx, track, sunDir, ctx);
    this.canyonHalf = 31;
    this.bridgeCrowd = 0.3;
    this.landSurf = null; // (the land here has its own shader, heat and grain: render/Lava.js)
    this.landRefine = false; // (the canyon's walls keep their grid: cut finer they cost 280 thousand triangles more and looked the same: Terrain.js `refine`)
    this.hoverProp = 'towerstand';
    // (the market's signs hang in the air over the shops they are for, each on the lifter ring under it, and ride up and down)
    this.airWhy = Object.fromEntries(Array.from({ length: 24 }, (_, i) => ['shopsign' + i, 'a lifter ring under it']));
    this.seats = { ...this.seats, towerstand: [4, 28, 1.1, 1.1, -1, -2], forgestand: [8, 44, 1.2, 1.2, 0, -2.2] };
    this.clearRows = null;
    this.fillers = new Set([
      ...this.fillers,
      'upwin',
      'vine',
      'planter',
      'chimney',
      'lantern',
      'jars',
      'banner',
      'lampmast',
      'condenser',
      'shade',
      'sign_0',
      'sign_1',
      'sign_2',
      'sign_3',
      'dish',
      'rooftank',
      'front_round',
      'awning',
      'hoist',
    ]);
  }
  makeProps() {
    const P = Object.assign(super.makeProps(), deepsProps());
    // (the Narrows' small things with a light in them: not worth drawing from across the map either. See `reach` in PropDef.js)
    for (const [k, r] of [
      ['spikeplant', 480],
      ['whirligig', 520],
      ['awning', 520],
      ['hoist', 520],
      ['pennon', 520],
      ['lampstick', 700],
    ])
      if (P[k]) P[k].reach = r;
    // (and nothing up on the canyon walls throws a shadow that anybody can see at dusk, at a cost of three more draws of every square of it)
    for (const k of ['cliffhouse', 'cliffhall', 'cliffhall_b', 'clifftower', 'clifftower_b', 'adobe', 'slab', 'awning', 'viahead', 'hoist'])
      if (P[k]) P[k].cast = false;
    return P;
  }
  steps() {
    // (this world's districts are strung out along five kilometres of canyon: see `spreadCut` in Scatter.buildSteps)
    this.sc.spreadCut = 700;
    // THE TOWN IN THE WALLS, LIT (the owner: from across the canyon the cliff houses "still read as dark blocks with lit windows").
    // Their own material: the prop material, grain and all, which gives back as light a part of every colour, the more the lighter
    // the colour is (its square). A house's own lamps are baked into its colours as pools of warm, pale plaster (Narrows.js
    // `bakeLamps`), its bands of lime wash and courses of pale stone are paler than its walls, and so, at dusk, from across the
    // canyon, those are what glow: the walls read by their own lamplight, and the dark rock round them stays dark.
    // (16 December: by the colour's CUBE, not its square, and a little more of it (`LIGHT.lampGlow`): the pale pools under the lamps
    //  give back what they did, the mid paint of the market's fronts much less, so a front reads by its lamps, not as an even pastel.)
    {
      const mat = this.gfx.register(new MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.02 }));
      // (the shadow system puts its own hook on lit materials and takes it off again at every change of quality: ours runs theirs
      //  first and is put back whenever it has been replaced, as SceneryBase does for the prop material)
      const install = () => {
        const d = Object.getOwnPropertyDescriptor(mat, 'onBeforeCompile');
        if (d && d.get) return;
        let inner = d ? d.value : null;
        Object.defineProperty(mat, 'onBeforeCompile', {
          configurable: true,
          get: () => (sh, r) => {
            if (inner) inner(sh, r);
            applySurface(sh, null);
            sh.fragmentShader = sh.fragmentShader.replace(
              '#include <emissivemap_fragment>',
              `#include <emissivemap_fragment>
              totalEmissiveRadiance += diffuseColor.rgb * diffuseColor.rgb * diffuseColor.rgb * vec3(${LIGHT.lampGlow.join(', ')});`,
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
      mat.customProgramCacheKey = () => 'lamplit' + surfaceKey() + (mat.defines && mat.defines.USE_CSM ? ':csm' : '');
      this.sc.mats = { ...(this.sc.mats || {}), lamplit: mat };
    }
    // ROCK LIT BY THE LAKE (for the props that are the canyon's own rock hanging over the road: `overhang`, `hangrock`). The prop
    // material, grain and all, with the light the walls themselves take from the lake of fire (render/Lava.js `heatGlow`, its
    // far term, the same numbers as the land's): red, less with height over the lake, each facet by how it faces the fire, so
    // what looks down is lit and what looks up is not. With the warm their undersides are given (`underlit`), they now read as
    // the wall reads beside them, not as black shapes cut out of it.
    {
      const mat = this.gfx.register(new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0.02 }));
      const install = () => {
        const d = Object.getOwnPropertyDescriptor(mat, 'onBeforeCompile');
        if (d && d.get) return;
        let inner = d ? d.value : null;
        Object.defineProperty(mat, 'onBeforeCompile', {
          configurable: true,
          get: () => (sh, r) => {
            if (inner) inner(sh, r);
            applySurface(sh, null);
            sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vLakeY;').replace(
              '#include <project_vertex>',
              `#include <project_vertex>
              { vec4 lp4 = vec4(transformed, 1.0);
                #ifdef USE_INSTANCING
                  lp4 = instanceMatrix * lp4;
                #endif
                vLakeY = (modelMatrix * lp4).y; }`,
            );
            sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLakeY;').replace(
              '#include <emissivemap_fragment>',
              `#include <emissivemap_fragment>
              { float hf = 1.0 - smoothstep(0.0, ${LIGHT.lakeFar.toFixed(1)}, vLakeY - 0.3);
                vec3 fn = inverseTransformDirection(normal, viewMatrix);
                totalEmissiveRadiance += diffuseColor.rgb * vec3(5.5, 0.55, 0.07) * hf * sqrt(hf) * clamp(0.72 - 0.62 * fn.y, 0.12, 1.0) * ${LIGHT.lakeGain.toFixed(3)}; }`,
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
      mat.customProgramCacheKey = () => 'lakelit' + surfaceKey() + (mat.defines && mat.defines.USE_CSM ? ':csm' : '');
      this.sc.mats = { ...(this.sc.mats || {}), lakelit: mat };
    }
    return [
      this._land,
      this._rim,
      this._gate,
      this._slotWalls,
      this._canyon,
      this._coils,
      this._trident,
      this._firefall,
      this._bazaar,
      this._smelter,
      this._span,
      this._braids,
      this._out,
      this._mesa,
      this._seams,
      this._highlines,
      this._works,
      this._titan,
      this._volcano,
      this._outcrop,
      this._marketLines,
      this._marketFloor,
      this._floods,
      this._settle,
      this._horizon,
      this._fire,
    ];
  }
  /** Nothing is strung across the canyon over a run of rollers or a jump: a car leaves the road there, and goes where the sails would be. */
  _across(prop, u, lift, sy) {
    if (lift > 0 && this.airborne(u, 30, 70)) return null;
    if (prop === 'shadesail') return this._strings(u, lift); // (what used to be a sail pitched across is now lines of cloth: see below)
    return super._across(prop, u, lift, sy);
  }
  /**
   * LINES OF CLOTH ACROSS THE CANYON at lap position u, about `lift` over the road: three lines one behind another (a few metres
   * apart along the canyon, at different heights and with different sags, so that there is depth to it), each hung with woven
   * pennants and, every so often, a long ribbon. Everything faces down the canyon: the wind in a canyon is along it.
   */
  _strings(u, lift) {
    const rng = makeRng(Math.round(u * 7 + lift * 13) + 5),
      ds = this.track.ds;
    let any = null;
    for (const [off, up, sag] of [
      [-7, 0, 0.055],
      [1, -5, 0.085],
      [8, 4, 0.04],
    ]) {
      // (never square across: each goes from this wall here to the other some way up or down the canyon, so they cross)
      const skew = (off < 0 ? -1 : off > 4 ? -0.7 : 1) * 16,
        a = this._onWall(u + (off - skew) / ds, -1, lift + up),
        b = this._onWall(u + (off + skew) / ds, 1, lift + up);
      if (!a || !b) continue;
      const span = Math.hypot(b.x - a.x, b.z - a.z);
      if (span < 20 || span > 280) continue;
      const f = this.frame(u + off / ds);
      this._stringLine(new Vector3(a.x, a.y, a.z), new Vector3(b.x, b.y, b.z), span * sag, new Vector3(f.t.x, 0, f.t.z).normalize(), rng);
      any = any || { a, b, X: new Vector3(b.x - a.x, 0, b.z - a.z).normalize(), span, y: a.y };
    }
    return any;
  }
  /** One line from A to B, sagging `sag` in the middle, the wind along `wind`: the cord in pieces, and what hangs on it. */
  _stringLine(A, B, sag, wind, rng, dense = 1, lamps = false) {
    // NEVER UNDER A ROAD, NOR LOW OVER ONE (the owner, of lines strung across the lake below the Braids and at the height of
    // the road by the Wheel: "flags are below the track here they should never go below track, preferred we just hang flags
    // generally high up and at angles crisscrossing the canyon"; "similar, flags kinda low here"). A line that would pass
    // anywhere with a road above it, or less than twenty metres under it, is lifted twelve metres at a time (its ends taken
    // out to the walls again at the new height) until it is clear; and if the walls give out first, it is not strung.
    {
      const low = () => {
        const n = Math.max(4, Math.round(A.distanceTo(B) / 6));
        for (let i = 0; i <= n; i++) {
          const k = i / n,
            x = A.x + (B.x - A.x) * k,
            z = A.z + (B.z - A.z) * k,
            y = A.y + (B.y - A.y) * k - sag * 4 * k * (1 - k);
          if (this.roadNear(x, y - 20, y + 600, z, 12)) return true;
        }
        return false;
      };
      for (let tries = 0; low(); tries++) {
        if (tries > 7) return;
        const mx = (A.x + B.x) / 2,
          mz = (A.z + B.z) / 2,
          ends = [A, B].map((E) => {
            const dx = E.x - mx,
              dz = E.z - mz,
              l = Math.hypot(dx, dz) || 1,
              hit = this._wall(mx, mz, dx / l, dz / l, E.y + 12, 2, l + 90);
            return hit && new Vector3(hit.x, E.y + 12, hit.z);
          });
        if (!ends[0] || !ends[1]) return;
        A = ends[0];
        B = ends[1];
      }
    }
    // NOR THROUGH A CHUTE (a line of pennants went through the trough of one where it leaves the wall: tools/clash-audit.mjs)
    for (const c of this.chutes || []) {
      const cx = c.x1 - c.x0,
        cz = c.z1 - c.z0,
        cl = Math.hypot(cx, cz) || 1;
      for (let i = 0; i <= 24; i++) {
        const k = i / 24,
          x = A.x + (B.x - A.x) * k - c.x0,
          z = A.z + (B.z - A.z) * k - c.z0,
          y = A.y + (B.y - A.y) * k - sag * 4 * k * (1 - k),
          along = (x * cx + z * cz) / cl,
          off = Math.abs(x * cz - z * cx) / cl;
        if (along > -2 && along < cl + 2 && off < c.w * 0.7 + 1.5 && y > c.y - 12 && y < c.y + 3) return;
      }
    }
    // (every line strung is remembered, so that what is built on the walls afterwards can keep clear of it: `_mains`)
    (this._lines = this._lines || []).push({ A: A.clone(), B: B.clone(), sag });
    const sc = this.sc,
      UPV = new Vector3(0, 1, 0),
      span = A.distanceTo(B),
      n = Math.max(6, Math.round(span / 5)),
      at = (k) => new Vector3().lerpVectors(A, B, k).setY(A.y + (B.y - A.y) * k - sag * 4 * k * (1 - k)),
      // (cloth hangs in the plane of its line, and is blown out of it downwind)
      X = new Vector3(B.x - A.x, 0, B.z - A.z).normalize(),
      Zv = new Vector3().crossVectors(X, UPV);
    if (Zv.dot(wind) < 0) {
      X.negate();
      Zv.negate();
    }
    for (let i = 0; i < n; i++) {
      const p = at(i / n),
        q = at((i + 1) / n),
        d = q.clone().sub(p),
        len = d.length();
      d.normalize();
      const side = new Vector3().crossVectors(d, UPV).normalize(),
        up = new Vector3().crossVectors(side, d);
      sc.addBasis('cord', (p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2, d, up, new Vector3().crossVectors(d, up), len + 0.05, 1, 1);
    }
    // (a lamp line: a lamp every six metres hung from the messenger, nothing else on it)
    if (lamps) {
      const m = Math.round(span / 6);
      for (let i = 1; i < m; i++) {
        const p = at(i / m);
        sc.addBasis('cablelamp', p.x, p.y - 0.03, p.z, X, UPV, Zv, 2, 2, 2); // (a festoon of big lamps: they are seen from the road thirty metres under them)
      }
      return true;
    }
    // pennants every three metres or so, in runs with gaps; a ribbon every fifteen
    const m = Math.round(span / 3.1);
    for (let i = 2; i < m - 1; i++) {
      const k = i / m,
        p = at(k);
      if (rng() < 0.2 / dense) continue;
      const v = i % 7 === 3 ? 1 : (i * 5) % 3 === 0 ? 2 : 0,
        sx = 0.85 + rng() * 0.4;
      sc.addBasis('pennant_' + v, p.x, p.y - 0.04, p.z, X, UPV, Zv, sx, 0.8 + rng() * 0.5, 1);
      if (i % 5 === 2 && span > 30) sc.addBasis('ribbon_' + ((i >> 2) % 2), p.x, p.y - 0.1, p.z, X, UPV, Zv, 1, 1, 0.75 + rng() * 0.5);
    }
  }
  /** Where the ground first stands higher than Y along a line out from (x, z): { x, z, d } or null. */
  // ── THE WALLS OF THE COILS ──
  // The land cannot make a slot. It is a grid of ten-metre squares, and so that it never comes up through a road it is held down
  // for forty metres either side of every road (Occupancy.ceiling): the nearest a cliff of LAND can stand to a kerb is about that.
  // (The first Coils were drawn with walls 'at the kerb' in the land, and what the owner drove was a road on a shelf eighty metres
  // wide. He said it was not claustrophobic, and it was not.) So the walls of the Coils are built: a skin of rock lofted along the
  // road each side, standing where the canyon line says the wall is (`WL`, `WR`: 3.6 m from the kerb on the inside of a bend, the
  // width of the gutter on the outside, a niche where a vent is), straight up out of the fire for the first forty metres and then
  // leaning back until, a hundred and fifty metres up, it is buried in the land behind. Everything that is fixed to a wall here
  // asks `_hAt` for the height of whichever is higher, the land or this.
  static SLOT = [
    [0, 0],
    [5, 0.5],
    [9, 1.3],
    [14, 1.5],
    [19, 2.7],
    [25, 2.9],
    [32, 4.5],
    [40, 5.2],
    [50, 8],
    [62, 13],
    [88, 28],
    [118, 52],
    [150, 82],
  ]; // [metres above the road, metres the wall has leant back by then]
  /** How far from the middle of the road the wall of the Coils stands at lap position u, `side` ±1; and how much of a wall it is (0 at the ends). */
  _slotAt(u, side) {
    const L = this.canyonLines && this.canyonLines[0],
      C = this.coil;
    if (!L || u < C.u0 - 16 || u > C.u1 + 16) return null;
    const k = Math.max(0, Math.min(L.WL.length - 1, Math.round((u - L.u0) / 2))),
      e = Math.min(1, (u - C.u0 + 16) / 30, (C.u1 + 16 - u) / 30);
    return { w: side < 0 ? L.WL[k] : L.WR[k], k: smoothstep(Math.max(0, e)), y: this.track.pos[this.track._ix(Math.round(u)) * 3 + 1] };
  }
  /** The height of the solid world at (x, z): the land, or the wall of the Coils if that is higher there. */
  _hAt(x, z) {
    let h = this._hAt0(x, z);
    // (and the rocks that stand in the lake: the Cinderback's, and its nest's)
    if (this.mounds) for (const m of this.mounds) h = Math.max(h, m.h(x, z));
    return h;
  }
  _hAt0(x, z) {
    const h = this.land.heightAt(x, z),
      L = this.canyonLines && this.canyonLines[0];
    if (!L) return h;
    const nr = L.near(x, z);
    if (!nr || nr.d > 110) return h;
    const u = L.u0 + nr.u * 2,
      s = (x - L.P[nr.u * 3]) * L.RX[nr.u] + (z - L.P[nr.u * 3 + 2]) * L.RZ[nr.u],
      W = this._slotAt(u, s < 0 ? -1 : 1);
    if (!W || W.k <= 0 || Math.abs(s) < W.w) return h;
    const d = Math.abs(s) - W.w,
      T = DeepsScenery.SLOT;
    let up = T[T.length - 1][0];
    for (let i = 1; i < T.length; i++)
      if (d <= T[i][1]) {
        up = T[i - 1][0] + ((T[i][0] - T[i - 1][0]) * (d - T[i - 1][1])) / (T[i][1] - T[i - 1][1]);
        break;
      }
    return Math.max(h, W.y + up * W.k);
  }
  *_slotWalls() {
    const C = this.coil,
      UPV = new Vector3(0, 1, 0),
      T = DeepsScenery.SLOT,
      HOT = [0.46, 0.14, 0.05],
      WARM = [0.2, 0.07, 0.07],
      R0 = [0.07, 0.046, 0.1],
      R1 = [0.13, 0.085, 0.17],
      R2 = [0.21, 0.135, 0.25];
    if (spent()) yield;
    for (const side of [-1, 1]) {
      if (spent(SL[63])) yield;
      const st = [];
      for (let u = C.u0 - 16; u <= C.u1 + 16; u += 2) {
        if (spent()) yield;
        const f = this.frame(u),
          W = this._slotAt(u, side);
        if (!W) continue;
        st.push({ p: f.p, a: new Vector3(f.r.x, 0, f.r.z).normalize(), b: UPV, w: W.w, k: W.k, y: f.p.y });
      }
      if (st.length < 4) continue;
      const geo = yield* this._loftSteps(st, (i, s) => {
        // (ledges: no two stations lean back by quite the same amount at any height, and every third course is a shelf)
        // (out of the fire: lit by it for the first few metres, and black glass from there up to the road)
        const pts = [
          [side * s.w, -s.y - 8, ...HOT],
          [side * s.w, -s.y + 2.5, ...HOT],
          [side * (s.w + 0.4), -s.y + 9, ...WARM],
          [side * (s.w + 0.2), -s.y + 16, ...R0],
        ];
        for (let j = 0; j < T.length; j++) {
          const jit = j
              ? 1.1 * Math.sin(i * 1.7 + j * 2.1) + 0.8 * Math.sin(i * 0.31 + j * 1.3) + 0.5 * Math.sin(i * 4.1 + j * 0.7) + (j % 3 === 2 ? 1.2 : 0)
              : 0.3 * Math.sin(i * 0.6),
            a = side * (s.w + Math.max(0, T[j][1] + jit * Math.min(1, j * 0.34)) * Math.max(0.25, s.k)),
            b = T[j][0] * s.k + (j ? Math.sin(i * 0.47 + j) * 1.6 * s.k : 0),
            c = j === 0 ? R0 : j % 3 === 2 ? R2 : j % 2 ? R1 : R0;
          pts.push([a, b, ...c]);
          if (j % 3 === 2 && j < T.length - 1) pts.push([a + side * 1.6 * s.k, b + 0.4, ...R2], [a + side * 1.6 * s.k, b + 0.4, ...R1]);
        }
        // (the face must look at the road: up the right-hand wall, down the left-hand one)
        return side > 0 ? pts : pts.reverse();
      });
      const m = new Mesh(geo, this.terrainMat);
      m.name = 'the walls of the Coils';
      m.userData.land = true; // (it is land: `_hAt` answers for it, and tools/float-audit.mjs asks `_hAt`)
      m.matrixAutoUpdate = false;
      m.receiveShadow = true;
      this.group.add(m);
      yield;
    }
  }

  /** The Narrows' own, but in the Coils the wall is nearer than it ever looks for one: start at the kerb there. */
  _onWall(u, side, lift) {
    if (!this.coil || u < this.coil.u0 - 10 || u > this.coil.u1 + 10) return super._onWall(u, side, lift);
    const f = this.frame(u),
      R = new Vector3(f.r.x, 0, f.r.z);
    if (R.lengthSq() < 0.3) return null;
    R.normalize();
    const Y = f.p.y + lift,
      hit = this._wall(f.p.x, f.p.z, R.x * side, R.z * side, Y, f.hw + 1.5, 150);
    if (!hit) return null;
    return { x: hit.x + R.x * side * 1.5, y: Y, z: hit.z + R.z * side * 1.5, ry: Math.atan2(-R.x * side, -R.z * side), d: hit.d, R, f };
  }
  _wall(x, z, dx, dz, Y, d0 = 10, d1 = 260) {
    const at = (d) => this._hAt(x + dx * d, z + dz * d);
    if (at(d1) < Y) return null;
    let lo = d0,
      hi = d1;
    for (let d = d0; d < d1; d += 12)
      if (at(d) >= Y) {
        hi = d;
        lo = Math.max(d0, d - 12);
        break;
      }
    for (let i = 0; i < 10; i++) {
      const m = (lo + hi) / 2;
      if (at(m) < Y) lo = m;
      else hi = m;
    }
    return { x: x + dx * hi, z: z + dz * hi, d: hi };
  }

  // ── WHERE THE FIRE COMES OUT ─────────────────────────────────────────────
  // Decided before the land is made, because the land is made round it: a vent stands in a pool, and a fall has one at its foot.
  _plan() {
    const t = this.track,
      rng = makeRng(907),
      F = (n) => this.feature(n),
      M = t.marks,
      blow = F('The Blowhole') || { u0: -1e9, u1: -1e9 },
      st = [];
    const zone = (u0, u1, kinds, gap, inside = false) => {
      let k = st.length;
      for (let u = u0 + rng() * 14; u < u1; u += gap + rng() * gap * 0.4, k++) {
        const i = t._ix(Math.round(u)),
          bend = t.kYaw[i];
        // on a bend it is on the outside, where the driver is looking; on a straight, first one side and then the other
        if (u > blow.u0 - 70 && u < blow.u1 + 55) continue; // (the Blowhole has its own)
        // (`inside`: on a road banked nearly on its side the OUTSIDE of a bend is under the car, out of sight; what is to be seen there
        //  stands on the inside, which is what a driver leant into the bend is looking at)
        st.push({ u: Math.round(u), side: Math.abs(bend) > 0.0025 ? (bend > 0 ? -1 : 1) * (inside ? -1 : 1) : k % 2 ? 1 : -1, kind: kinds[k % kinds.length] });
      }
    };
    // (in the Coils they stand close: a vent or a fall every fifty metres or so, the vents in twos and threes)
    zone(F("Kings' Gate").u1 + 30, M.coilEnd - 8, ['spout', 'spout', 'fall', 'spout', 'fall', 'spout', 'spout', 'fall'], 21, true);
    zone(M.coilEnd + 10, F('The Weave').u0 - 20, ['fall', 'spout'], 44);
    zone(F('The Weave').u0, M.triA - 50, ['fall', 'spout'], 52);
    zone(M.triA + 110, F('The Cauldron').u0 - 140, ['fall', 'spout', 'fall'], 60);
    zone(M.triB + 20, F('The Firefall').u0 - 10, ['fall'], 60);
    zone(F('The Firefall').u1 + 40, F('The Bazaar').u0 - 90, ['spout', 'fall'], 56);
    zone(F('The Bazaar').u0 + 40, F('The Bazaar').u1 - 20, ['fall'], 72);
    zone(F("Smelter's Elbow").u1 + 20, F('The Great Wheel').u0 - 150, ['fall', 'spout', 'fall'], 56);
    zone(F('The Sidewinder').u0 + 20, M.deckB - 120, ['fall', 'spout', 'fall', 'fall', 'spout'], 58);
    zone(M.deckB + 10, F('The Updraft').u0 - 90, ['fall'], 50);
    this.stations = st;
  }

  // ── mesa and canyon ───────────────────────────────────────────────────
  *_land() {
    const t = this.track,
      b = t.bounds,
      n = t.count,
      fol = this.occ.follow(9, 3),
      F = (name) => this.feature(name),
      M = t.marks,
      drop = F('The Drop'),
      up = F('The Updraft'),
      cau = F('The Cauldron'),
      fire = F('The Firefall'),
      baz = F('The Bazaar'),
      gate = F("Kings' Gate"),
      span = F('The Great Wheel'),
      reach = t.features.find((f) => f.name === 'The Cinderback'),
      coil = (this.coil = { u0: gate.u1 + 22, u1: M.coilEnd - 4 });
    if (spent()) yield;
    this.mesaY = this.frame(8).p.y - 3;
    if (spent()) yield;
    this._plan();
    if (spent()) yield;
    yield;
    // THE LINES THE CANYON FOLLOWS. One for the circuit from the Drop to the Updraft, one for each road that leaves it, and a few that
    // no road follows at all (the blind side canyons). Each is a row of points four metres apart, and each point knows: the floor
    // there (the height of the rock the road stands on, or −8 where it stands on nothing and the fire is under it), how far the floor
    // goes either side, how far to each wall, and how high anything may stand there at all (the underside of the road).
    const win = (u, a, b, e = 30) => smoothstep((u - a + e) / e) * smoothstep((b + e - u) / e);
    if (spent()) yield;
    const line = (path, u0, u1, how, steep = 0.6) => {
      const L = { P: [], RX: [], RZ: [], WL: [], WR: [], FL: [], TOP: [], HW: [], RUN: [], NEED: [], path: [] };
      for (let u = u0, k = 0; u <= u1; u += 2, k++) {
        const f = frameOn(path, u),
          on = (f.flags & 1) !== 0 && Math.abs(f.r.y) < steep, // (`steep`: how far over a road may be banked and still have rock under it)
          o = how(u, f, on),
          rl = Math.hypot(f.r.x, f.r.z) || 1;
        L.P.push(f.p.x, o.floor, f.p.z);
        L.RX.push(f.r.x / rl);
        L.RZ.push(f.r.z / rl);
        L.WL.push(o.wl);
        L.WR.push(o.wr);
        L.FL.push(o.fl);
        L.RUN.push(o.run ?? 30); // (how far back the wall leans on its way up: metres to the top of it)
        L.NEED.push(o.need ?? 0); // (1: there MUST be a wall here. The canyon is cut out of the mesa, and where the mesa happens not to be there is nothing to cut: see `height`)
        L.HW.push(f.hw);
        L.TOP.push(on ? f.p.y - 3.4 - Math.abs(f.r.y) * f.hw : 1e9);
        L.path.push({ p: new Vector3(f.p.x, o.floor, f.p.z), u: k });
      }
      // (widths ease from one to the next over forty metres or so: a wall does not step)
      for (const key of ['WL', 'WR', 'FL', 'RUN', 'NEED']) {
        const A = L[key],
          B = A.slice();
        for (let i = 0; i < A.length; i++) {
          let s = 0,
            c = 0;
          for (let j = Math.max(0, i - 8); j <= Math.min(A.length - 1, i + 8); j++) {
            s += B[j];
            c++;
          }
          A[i] = s / c;
        }
      }
      L.near = this._nearPath(L.path, 240);
      L.u0 = u0;
      return L;
    };
    if (spent()) yield;
    const ST = this.stations,
      CW = this.canyonHalf;
    const lines = [];
    // the circuit
    lines.push(
      line(
        t,
        drop.u0 - 20,
        up.u1 - 6,
        (u, f, on) => {
          const inUp = u >= up.u0 - 2,
            hw = f.hw;
          let wl = Math.max(hw + 15, CW),
            wr = wl,
            fl = Math.max(22, hw + 7),
            floor = inUp ? f.p.y - 16 : on ? f.p.y - (hw > 25 ? 0.5 : 3.4) - Math.abs(f.r.y) * hw * 0.9 : -8; // (where the road is the whole floor of the canyon, the market, the ground beside it is level with it)
          // the Coils: a slot. The walls come in to within a few metres of the kerb, and the rock the road stands on is hardly wider than
          // the road; what is left either side is a gutter with the fire in it
          // On the inside of every bend the wall IS the kerb, near enough; on the outside it stands back the width of the gutter. And it
          // goes straight up: eleven metres back in two hundred up, where the rest of the canyon takes thirty.
          const co = win(u, coil.u0, coil.u1, 26),
            ky = t.kYaw[t._ix(Math.round(u))],
            out = Math.abs(ky) > 0.0015 ? (ky > 0 ? -1 : 1) : 0;
          wl = lerp(wl, hw + (out > 0 ? 8.5 : out < 0 ? 4.5 : 6), co); // (the gutter, and the vents in it, are on the INSIDE: see `inside` in _plan)
          wr = lerp(wr, hw + (out < 0 ? 8.5 : out > 0 ? 4.5 : 6), co);
          fl = lerp(fl, hw + 2.6, co);
          const run = lerp(30, 11, co);
          // between the Kings the canyon stands back from the road, and they stand in what it leaves
          const g = win(u, gate.u0 - 10, gate.u1 + 6, 24);
          wl += g * 52;
          wr += g * 52;
          // the Cauldron: a lake
          const c = win(u, cau.u0 - 60, cau.u1 + 50, 50);
          wl += c * 110;
          wr += c * 110;
          // the Firefall: the wall the road is under comes right down to its kerb on the left, and the fall has room on the right
          const ff = win(u, fire.u0 + 10, fire.u1 - 10, 26);
          wl = lerp(wl, hw + 4.5, ff);
          wr += ff * 26;
          // The Great Wheel: nothing under the old bridge but the fire, and a long way across
          const sp = win(u, span.u0 - 30, M.deckL + 120, 30);
          wl += sp * 62; // (room for a wheel 150 m across, and its towers)
          wr += sp * 62;
          if (u > span.u0 - 60 && u < M.deckL + 70) floor = -8;
          // the Cinderback's reach: open lake a long way out on both sides (it stands in it)
          if (reach) {
            const wr2 = win(u, reach.u0 - 20, reach.u1 + 20, 30);
            wl += wr2 * 110; // (the owner: "ensure you give enough space for the turtle to fit, you could move the walls back")
            wr += wr2 * 110;
            if (u > reach.u0 - 30 && u < reach.u1 + 30) floor = -8;
          }
          // the fire's own pools
          for (const s of ST) {
            const k = win(u, s.u - 9, s.u + 9, 9);
            if (k <= 0) continue;
            // (in the Coils a niche in the wall, no more: the vent stands in it at the driver's elbow)
            const mine = lerp(s.kind === 'spout' ? 34 : 22, s.kind === 'spout' ? 13 : 6, co),
              other = lerp(s.kind === 'spout' ? 12 : 0, 0, co);
            if (s.side < 0) {
              wl += k * mine;
              wr += k * other;
            } else {
              wr += k * mine;
              wl += k * other;
            }
          }
          return { floor, wl, wr, fl, run, need: Math.max(co, ff) };
        },
        0.96,
      ),
    );
    // the roads that leave it, where they are away from it
    if (spent()) yield;
    const base = (r, j) => t.pos[t._ix(Math.round(r.toMain(j))) * 3 + 1]; // (the circuit's own height abeam)
    if (spent()) yield;
    for (const r of t.routes) {
      if (spent(SL[0])) yield;
      if (r.fall) continue;
      const cut = r.name === 'The Cut',
        low = r.name === 'The Undertow';
      const j0 = r.jIn < 0 ? 0 : Math.round(r.jIn) + 4,
        j1 = Math.round(r.jOut) - 4;
      lines.push(
        line(r, j0, j1, (j, f, on) => {
          const high = f.p.y - base(r, j) > 9 && !low; // up on its piers: nothing under it but the fire
          const lake = cut && f.p.y < 12;
          return {
            floor: !on || high ? -8 : f.p.y - 3.4,
            wl: lake ? 70 : cut ? 24 : 27,
            wr: lake ? 70 : cut ? 24 : 27,
            fl: lake || low ? f.hw + 3.5 : Math.max(15, f.hw + 6),
          };
        }),
      );
    }
    // the blind ones: off the outside of a bend here and there, a couple of hundred metres into the rock and narrowing all the way
    if (spent()) yield;
    {
      const rng = makeRng(331),
        open = [];
      for (let u = gate.u1 + 60; u < up.u0 - 200; u += 150 + rng() * 170) {
        if (spent(SL[2])) yield;
        const i = t._ix(Math.round(u));
        if (u > M.triA - 40 && u < M.triB + 40) continue;
        if (u > baz.u0 - 80 && u < baz.u1 + 80) continue;
        if (u > span.u0 - 120 && u < M.deckB + 40) continue;
        if (u > fire.u0 - 40 && u < fire.u1 + 40) continue;
        const f = this.frame(i),
          side = t.kYaw[i] > 0 ? -1 : 1,
          a = (0.6 + rng() * 0.7) * side,
          c = Math.cos(a),
          s = Math.sin(a),
          dx = f.t.x * c + f.r.x * s,
          dz = f.t.z * c + f.r.z * s,
          len = 150 + rng() * 190,
          bend = (rng() - 0.5) * 0.004,
          L = { P: [], RX: [], RZ: [], WL: [], WR: [], FL: [], TOP: [], HW: [], path: [] };
        let x = f.p.x,
          z = f.p.z,
          hx = dx,
          hz = dz,
          clear = true;
        for (let d = 0, k = 0; d <= len; d += 4, k++) {
          if (spent(SL[1])) yield;
          const w = 20 * (1 - d / len) ** 0.7 + 4;
          if (d > 60 && this.roadNear(x, -20, 300, z, w + 26)) {
            clear = false;
            break;
          }
          L.P.push(x, -8, z);
          L.RX.push(-hz);
          L.RZ.push(hx);
          L.WL.push(w);
          L.WR.push(w);
          L.FL.push(0);
          L.HW.push(0);
          L.TOP.push(1e9);
          L.path.push({ p: new Vector3(x, -8, z), u: k });
          const ca = Math.cos(bend * 4),
            sa = Math.sin(bend * 4),
            nx = hx * ca - hz * sa;
          hz = hx * sa + hz * ca;
          hx = nx;
          x += hx * 4;
          z += hz * 4;
        }
        if (!clear || L.path.length < 20) continue;
        L.near = this._nearPath(L.path, 200);
        lines.push(L);
        open.push({ x, z, hx, hz }); // (its far end: a fall comes down the head wall of it)
      }
      this.blind = open;
    }
    if (spent()) yield;
    this.canyonLines = lines;
    this.canyon = lines[0].path;
    yield;
    // the stacks: rock the fire went round. One stands in the middle of the Whorl, and the road winds up it.
    const stacks = [];
    {
      const w = t.routes.find((r) => r.name === 'The Whorl');
      if (w) {
        let sx = 0,
          sz = 0,
          c = 0,
          top = -1e9;
        for (let j = Math.round(w.jIn) + 90; j < Math.round(w.jIn) + 90 + (2 * Math.PI * 125) / w.ds; j += 4, c++) {
          if (spent(SL[3])) yield;
          sx += w.pos[j * 3];
          sz += w.pos[j * 3 + 2];
          top = Math.max(top, w.pos[j * 3 + 1]);
        }
        stacks.push({ x: sx / c, z: sz / c, r: 88, top: top + 16 });
      }
    }
    if (spent()) yield;
    this.stacks = stacks;
    const mesaY = this.mesaY;
    const height = (x, z) => {
      const nz = fbm3(x * 0.004, 7.7, z * 0.004, 4),
        rid = ridged3(x * 0.0015, 3.1, z * 0.0015, 4),
        wk = smoothstep(fol.W(x, z) / 0.4);
      // the mesa: one great table near the road, breaking into buttes over the fire further out
      const table = smoothstep((fbm3(x * 0.0008, 5, z * 0.0008, 3) - 0.36 + wk * 0.3) / 0.07);
      let h = table > 0.02 ? lerp(-8, mesaY + (nz - 0.5) * 12 + Math.floor(rid * 3.2) * 16 * (1 - wk), smoothstep(table * 3)) : -8;
      h = lerp(h, Math.max(h, Math.min(fol.H(x, z) - 3, mesaY + 40)), wk * smoothstep((fol.H(x, z) - mesaY + 60) / 60));
      let wall = 1e9,
        floor = -1e9,
        cap = 1e9,
        base = h,
        inside = false;
      const rag = (nz - 0.5) * 16,
        wob = 1 + (fbm3(x * 0.011, 2.2, z * 0.011, 2) - 0.5) * 0.5; // (no two stretches of wall the same distance off)
      for (let li = 0; li < lines.length; li++) {
        const L = lines[li],
          nr = L.near(x, z);
        if (!nr) continue;
        const k = nr.u,
          s = (x - L.P[k * 3]) * L.RX[k] + (z - L.P[k * 3 + 2]) * L.RZ[k],
          d = nr.d,
          hw = L.HW[k],
          w = Math.max(hw + 4, (s < 0 ? L.WL[k] : L.WR[k]) * (hw + 8 > (s < 0 ? L.WL[k] : L.WR[k]) ? 1 : wob)),
          fl = Math.min(L.FL[k], w - 0.5),
          e = d - w - rag * 0.4;
        // (where a line says there must be a wall, the mesa is THERE, whatever the noise that lays the mesa out says: the Firefall's
        //  overhang hung in the air for want of a cliff to hang from, and tools/float-audit.mjs found it)
        const nd = L.NEED ? L.NEED[k] : 0,
          hL = nd > 0.01 ? lerp(h, Math.max(h, mesaY + (nz - 0.5) * 12), nd * smoothstep((225 - d) / 70)) : h;
        if (hL > base) base = hL;
        // the walls, in ledges
        const wv = e <= 0 ? -8 : lerp(-8, hL, smoothstep(e / (L.RUN ? L.RUN[k] : 30))) + Math.max(0, 1 - (d - w) / 30) * Math.floor(nz * 5) * 3;
        if (wv < wall) wall = wv;
        // the floor the road is on
        const y = L.P[k * 3 + 1];
        if (y > -7 && d < fl + 6) {
          const fv = d < fl ? y : lerp(y, -8, (d - fl) / 6);
          if (fv > floor) floor = fv;
        }
        // …and nothing stands higher than the underside of a road that is passing
        if (d < hw + 10 && L.TOP[k] < cap) cap = L.TOP[k];
        inside = true;
      }
      if (inside) {
        let c = Math.max(wall, floor);
        if (wall < 0)
          for (const s of stacks) {
            const d = Math.hypot(x - s.x, z - s.z) + rag * 0.5;
            if (d < s.r) c = Math.max(c, lerp(-8, s.top + (nz - 0.5) * 10, smoothstep((s.r - d) / 14)));
          }
        h = Math.min(base, c, cap);
      }
      return h;
    };
    if (spent()) yield;
    this.land = yield* this._tilesSteps({
      x0: b.minX - 950,
      x1: b.maxX + 950,
      z0: b.minZ - 950,
      z1: b.maxZ + 950,
      size: 640,
      cell: 10.5,
      biome: 'slate',
      height,
      clearance: 2.4,
      maxH: 300,
      steep: true,
    });
    if (spent()) yield;
    yield;
    yield* this._pylonsSteps('viapier', { step: 24, minGap: 9, floor: 0, head: 'viahead', width: (f) => Math.max(0.6, Math.min(1.3, f.hw / 11)) });
    if (spent()) yield;
    yield;
    void n;
  }

  // ── FALLS ─────────────────────────────────────────────────────────────────
  // Every fall of fire in the canyon is one sheet in one mesh (one draw for the lot): it leaves a lip, bellies out as far as it was
  // thrown, tears into ropes on the way down (render/Lava.js, lavaFallMaterial) and goes into the fire at the bottom.
  /** A fall: from the middle of its lip `top`, thrown `out` (a level unit vector) off it, `width` wide, down to height `bot`. Returns its foot. */
  _fall(top, out, width, bot = 0.3, { reach = 7, seed = 0, into = null, cols = 8, back = 0, roll = 0, body = 0 } = {}) {
    // (It was a flat sheet: edge on, nothing. Lava is thick: it comes over the lip HEAPED, higher in its middle, and falls as a
    //  body with a rounded front that stands out from its edges by a quarter of its width.)
    // `back`: metres of it that LIE before the lip, in whatever leads it there (a chute), drawn as the same sheet with the same
    // material so that what lies and what falls are one flow (the owner: "the lava on the chute does not match the lava pouring
    // down .. we did better on the lava waterfall where it is more continuous"). `roll`: the metres of flow that stretch stands
    // for (the material's `roll`, one number for every fall in a mesh).
    const F = into || this._falls || (this._falls = { pos: [], nrm: [], uv: [], fq: [], idx: [] }),
      H = top.y - bot,
      rows = Math.max(8, Math.min(24, Math.round(H / 5))),
      lying = back > 0 ? 3 : 0,
      base = F.pos.length / 3,
      tx = -out.z,
      tz = out.x,
      thick = Math.max(1.4, Math.min(4.2, width * 0.24)),
      heap = Math.max(0.8, Math.min(1.9, width * 0.1)),
      // (round 15, the Great Wheel's pours, `body`: seen front-on a pour was one even sheet. A thick fall is not: its ropes run
      //  down it side by side (`ux`: the material's ropes and plates come closer across it, more than one rope to its width),
      //  it is crusted dark for a band in from each edge (`edge`: the column next to each edge half way to an edge), and where
      //  it lands it spreads (`spread`: its last tenth a third wider, as it heaps on what it hits).)
      ux = body > 0 ? 2.2 : 1,
      edge = (j) => (j === 0 || j === cols ? 0 : body > 0 && (j === 1 || j === cols - 1) ? 0.45 : 1),
      spread = (d) => (body > 0 ? 1 + 0.35 * smoothstep((d / Math.max(1, H) - 0.88) / 0.12) : 1);
    for (let i = -lying; i <= rows; i++) {
      const d = i < 0 ? 0 : H * Math.pow(i / rows, 1.7), // (short rows at the lip, where it bends over; long ones below)
        behind = i < 0 ? (back * -i) / lying : 0,
        k = reach * Math.sqrt(d / Math.max(1, H)) - behind,
        w = (width / 2) * (1 + 0.16 * (d / Math.max(1, H))) * spread(d),
        over = smoothstep(d / 5); // (0 on the lip, 1 once it is falling)
      for (let j = 0; j <= cols; j++) {
        const a = (j / cols) * 2 - 1,
          round = Math.max(0, Math.cos((a * Math.PI) / 2)),
          o = k + thick * Math.pow(round, 0.85) * over;
        F.pos.push(top.x + out.x * o + tx * a * w, top.y - d + heap * round * (1 - over), top.z + out.z * o + tz * a * w);
        // (it faces up where it lies; where it falls, out in its middle and to its sides at its edges)
        const nx = out.x * round + tx * a * 0.9,
          nz = out.z * round + tz * a * 0.9,
          nl = Math.hypot(nx, nz) || 1;
        F.nrm.push((nx / nl) * over, 1 - over, (nz / nl) * over);
        F.uv.push(a * w * ux, i < 0 ? roll * (1 - behind / back) : roll + d);
        F.fq.push(edge(j), seed);
      }
      if (i > -lying)
        for (let j = 0; j < cols; j++) {
          const A = base + (i + lying - 1) * (cols + 1) + j,
            B = A + 1,
            C = A + cols + 1,
            D = C + 1;
          F.idx.push(A, C, B, B, C, D);
        }
    }
    // `body` (round 14, the Great Wheel's two pours, "thin flat ribbon": a fall through the AIR is seen from its side and from
    //  behind, and the sheet above is a skin bowed out with nothing behind it). Its back: a second skin from the lip down, bowed
    //  the other way by `body` of the front's depth and drawn in as the fall necks (a pour from a lip gathers into a rope as it
    //  falls: from its full width at the lip to `1 - body / 2` of it at the foot, both skins together), so that from any side it
    //  is a body as thick as it is lens-shaped, its two edges meeting in a rounded seam. The same material, its edges (fq.x = 0)
    //  where the skins meet.
    if (body > 0) {
      const b0 = F.pos.length / 3,
        neck = (d) => 1 - (body / 2) * (d / Math.max(1, H));
      // (the front skin necks in too: its rows are pulled to the same width as the back's)
      for (let i = 0; i <= rows; i++) {
        const d = H * Math.pow(i / rows, 1.7),
          k = reach * Math.sqrt(d / Math.max(1, H));
        for (let j = 0; j <= cols; j++) {
          const v = base + (i + lying) * (cols + 1) + j,
            cx = top.x + out.x * k,
            cz = top.z + out.z * k,
            px = F.pos[v * 3] - cx,
            pz = F.pos[v * 3 + 2] - cz,
            along = px * tx + pz * tz; // (across the fall)
          F.pos[v * 3] -= tx * along * (1 - neck(d));
          F.pos[v * 3 + 2] -= tz * along * (1 - neck(d));
        }
      }
      for (let i = 0; i <= rows; i++) {
        const d = H * Math.pow(i / rows, 1.7),
          k = reach * Math.sqrt(d / Math.max(1, H)),
          w = (width / 2) * (1 + 0.16 * (d / Math.max(1, H))) * neck(d) * spread(d),
          over = smoothstep(d / 5);
        for (let j = 0; j <= cols; j++) {
          const a = (j / cols) * 2 - 1,
            round = Math.max(0, Math.cos((a * Math.PI) / 2)),
            o = k - thick * body * Math.pow(round, 0.85) * over;
          F.pos.push(top.x + out.x * o + tx * a * w, top.y - d, top.z + out.z * o + tz * a * w);
          const nx = -out.x * round + tx * a * 0.9,
            nz = -out.z * round + tz * a * 0.9,
            nl = Math.hypot(nx, nz) || 1;
          F.nrm.push((nx / nl) * over, 1 - over, (nz / nl) * over);
          F.uv.push(-a * w * ux, roll + d);
          F.fq.push(edge(j), seed + 0.5);
        }
        if (i > 0)
          for (let j = 0; j < cols; j++) {
            const A = b0 + (i - 1) * (cols + 1) + j,
              B = A + 1,
              C = A + cols + 1,
              D = C + 1;
            F.idx.push(A, B, C, B, D, C);
          }
      }
    }
    const foot = { x: top.x + out.x * reach, y: bot, z: top.z + out.z * reach, w: width, h: H };
    if (!into) (this.fallFeet = this.fallFeet || []).push(foot);
    return foot;
  }
  _fallMesh(F, mat) {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(F.pos), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(F.nrm), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(F.uv), 2));
    g.setAttribute('fq', new BufferAttribute(new Float32Array(F.fq), 2));
    g.setIndex(F.idx);
    g.computeBoundingSphere();
    g.computeBoundingBox();
    const m = new Mesh(g, mat);
    m.name = 'falling fire';
    m.userData.liquid = true; // (not a solid thing: tools/float-audit.mjs does not ask what it stands on)
    m.matrixAutoUpdate = false;
    m.renderOrder = 5;
    this.group.add(m);
    return m;
  }
  _fallMat(o = {}) {
    const uT = this._fallTime || (this._fallTime = { value: 0 });
    if (!this.timeUniforms.includes(uT)) this.timeUniforms.push(uT);
    const m = lavaFallMaterial(o, uT);
    m.fog = false;
    return m;
  }
  /**
   * A fall out of the canyon wall. From (x, z) the wall is looked for along (dx, dz); the tube breaks out of it `Y` up, and since the
   * wall below that comes forward in ledges, the fire is led out to clear the lowest of them along a chute of its own slag.
   */
  _wallFall(x, z, dx, dz, Y, width, rng, d0 = 10) {
    // DOWN THE FACE OF THE ROCK, AS CINDER'S FALLS ARE (GPU review 2, DEEPS-H9: "lava pouring from the wall mouths is an
    // even-brightness flat ribbon / neon-tube shape with no thickness, break-up or splash; the chute prop itself is a slab with
    // two ears"). It was a chute of slag led out from the mouth to a lip and a sheet thrown off the lip through the air. Now,
    // as the falls of the Cinder circuit are built (scenery/Cinder.js `_fireFall`): it wells out of the tube's mouth (its head
    // sunk in the rock for its first rows, a rounded tongue widening and rising out of it, no square top), runs DOWN THE WALL'S
    // OWN FACE, ledge by ledge, as one body that is drawn out and torn into ropes as it gathers speed (LavaRun.js
    // `lavaCascade`, render/Lava.js `lavaFallMaterial`), lights the rock round it red (`fall light`), and where it meets the
    // lake it beats it white hot (`fall boil`) and throws up sparks. Drawn by `_wallFallsDraw`.
    // out from where the road's own floor ends: first the fire, then the wall
    let fire = -1;
    for (let d = d0; d < 240; d += 3)
      if (this.land.heightAt(x + dx * d, z + dz * d) < 0.5) {
        fire = d;
        break;
      }
    if (fire < 0) return null;
    const hit = this._wall(x, z, dx, dz, Y, fire + 2, fire + 220);
    if (!hit) return null;
    const top = new Vector3(hit.x, Y - 1.2, hit.z);
    if (this.roadNear(top.x, -5, Y + 6, top.z, width / 2 + 6)) return null;
    // the line it runs down: the wall's face at every height under the mouth (short rows at its head, where it comes out of the
    // rock, longer below); where the wall goes back under it, it falls clear (it keeps the line it had)
    const ys = [0, 1.2, 2.4, 3.6, 4.8].map((k) => Y - 1.2 - k);
    for (let y = Y - 9; y > 2; y -= 3.5) ys.push(y);
    const pts = [],
      W = width * 0.72; // (half its width: the torn edges eat a third of it, and it must read as a body, five metres and more across)
    let dPrev = hit.d;
    for (const y of ys) {
      const q = this._wall(x, z, dx, dz, y, Math.max(2, fire - 30), dPrev + 2);
      const d = Math.min(q ? q.d : dPrev, dPrev);
      dPrev = d;
      const t = (Y - y) / Y,
        px = x + dx * (d - 0.35),
        pz = z + dz * (d - 0.35);
      if (this.roadNear(px, y - 5, y + 8, pz, W + 4)) return null;
      pts.push({ x: px, y, z: pz, w: W * (1 + 0.22 * t) });
    }
    if (pts.length < 8) return null;
    // at its foot it runs out from the wall into the lake
    const last = pts[pts.length - 1],
      lw = last.w * 1.25;
    for (const [o, y] of [
      [2.4, 1.2],
      [5.2, 0.5],
    ])
      pts.push({ x: last.x - dx * o, y, z: last.z - dz * o, w: lw });
    // its head: for its first five rows narrow and sunk in the rock (the way into the rock: dx, dz), widening and rising out of it
    const run = pts.map((p, i) => {
      const hd = Math.min(1, i / 5),
        k = 4.2 * (1 - hd * hd * (3 - 2 * hd));
      return { x: p.x + dx * k, y: p.y, z: p.z + dz * k, w: p.w * (1 - k / 6) };
    });
    // the rock behind it, lit: a wider band on the face from its third row down
    const halo = pts.slice(3, pts.length - 2).map((p) => ({ x: p.x + dx * 0.3, y: p.y, z: p.z + dz * 0.3, w: p.w * 2.1 + 4 }));
    const WF = this._wf || (this._wf = { runs: [], halos: [], boils: [], feet: [] }),
      n = WF.runs.length;
    WF.runs.push(lavaCascade(run, { cols: width > 12 ? 12 : 10, stand: 0.6, seed: (n * 0.37 + 0.11) % 1 }));
    if (halo.length > 2) WF.halos.push(lavaCascade(halo, { cols: 2, stand: 0.3, seed: 0 }));
    const fp = pts[pts.length - 1];
    WF.boils.push({ x: fp.x - dx * 1.5, y: 0.3, z: fp.z - dz * 1.5, w: W });
    WF.feet.push(new Vector3(fp.x, 0.9, fp.z));
    this.sc.add('lavamouth', hit.x - dx * 0.5, Y, hit.z - dz * 0.5, Math.atan2(-dx, -dz), width / 3.2);
    // (where it is, for `_settle` and the lines of cloth: nobody builds a house in a fall of fire, nor strings a line through one)
    for (let i = 0; i + 3 < pts.length; i += 3)
      (this.chutes = this.chutes || []).push({ x0: pts[i].x, z0: pts[i].z, x1: pts[i + 3].x, z1: pts[i + 3].z, y: pts[i].y, w: width + 2 });
    const foot = { x: fp.x, y: 0.3, z: fp.z, w: width, h: Y };
    (this.fallFeet = this.fallFeet || []).push(foot);
    return foot;
  }
  /** Every fall down a wall (`_wallFall`) as one mesh, the light on the rock behind them as one, their boils as one, and the sparks. */
  _wallFallsDraw() {
    const S = this._wf;
    if (!S || !S.runs.length) return;
    const uT = this._fallTime || (this._fallTime = { value: 0 });
    if (!this.timeUniforms.includes(uT)) this.timeUniforms.push(uT);
    // (Cinder's 'stream' numbers, its ropes torn a little sooner: these come down sixty metres and more of rock)
    const mat = lavaFallMaterial({ speed: 1, tear: 120, lip: 16, wobble: 0.4, roll: 5, adv: 1, open: 0.46 }, uT);
    mat.fog = false;
    const m = new Mesh(joinRuns(S.runs), mat);
    m.matrixAutoUpdate = false;
    m.name = 'falling fire';
    m.userData.liquid = true;
    m.renderOrder = 5;
    this.group.add(m);
    this.wallFallsMesh = m;
    if (S.halos.length) {
      const hm = new Mesh(
        joinRuns(S.halos),
        new ShaderMaterial({
          uniforms: { uTime: uT },
          transparent: true,
          depthWrite: false,
          blending: AdditiveBlending,
          vertexShader: `attribute vec2 fq; varying float vA; varying vec2 vU; void main(){ vA = fq.x; vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
          fragmentShader: `precision highp float; uniform float uTime; varying float vA; varying vec2 vU;
            void main(){ float a = vA * vA * smoothstep(0.0, 8.0, vU.y) * (0.85 + 0.15 * sin(uTime * 2.3 + vU.y * 0.07)); gl_FragColor = vec4(vec3(0.95, 0.13, 0.02) * a, 1.0); }`,
        }),
      );
      hm.matrixAutoUpdate = false;
      hm.renderOrder = 4;
      hm.name = 'fall light';
      hm.userData.liquid = true;
      this.group.add(hm);
    }
    {
      // where each goes into the lake: the lava beaten white hot round it, a pool of light with no edge
      const pos = [],
        uv = [],
        idx = [];
      S.boils.forEach((q, k) => {
        const r = 6 + q.w * 2.2;
        for (const [u, v] of [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ]) {
          pos.push(q.x + u * r, q.y + 0.14, q.z + v * r);
          uv.push(u, v);
        }
        idx.push(k * 4, k * 4 + 2, k * 4 + 1, k * 4 + 1, k * 4 + 2, k * 4 + 3);
      });
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
      g.setIndex(idx);
      g.computeBoundingSphere();
      const boil = new Mesh(
        g,
        new ShaderMaterial({
          uniforms: { uTime: uT },
          transparent: true,
          depthWrite: false,
          blending: AdditiveBlending,
          vertexShader: `varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
          fragmentShader: `precision highp float; uniform float uTime; varying vec2 vU; varying vec3 vW;
            void main(){ float r = length(vU); if (r > 1.0) discard;
              float ring = 0.5 + 0.5 * sin(r * 9.0 - uTime * 3.1 + vW.x * 0.3), k = (1.0 - r) * (1.0 - r);
              vec3 c = mix(vec3(2.4, 0.42, 0.04), vec3(4.6, 2.4, 0.7), k) * k * (0.7 + 0.3 * ring);
              gl_FragColor = vec4(c, 1.0); }`,
        }),
      );
      boil.matrixAutoUpdate = false;
      boil.renderOrder = 4;
      boil.name = 'fall boil';
      boil.userData.liquid = true;
      this.group.add(boil);
    }
    // sparks thrown up where each lands
    this._smoke(S.feet, {
      per: 6,
      color: [4.2, 1.5, 0.25],
      rise: 14,
      spread: 3.5,
      size: 0.28,
      life: 1.8,
      wind: [0.8, 0.5],
      additive: true,
      alpha: 0.95,
      grow: 0.2,
      range: 500,
      seed: 91 + S.feet.length,
    });
    delete this._wf;
  }
  /** A fire burning here, this big: the show (shows/deeps.js, "FIRE THAT IS FIRE") makes its flames. */
  _fireAt(x, y, z, size) {
    (this.fireList = this.fireList || []).push(x, y, z, size);
  }
  /** A fall dead ahead of the road at u: down the first wall its own line meets. */
  _vistaFall(u, width, rng, lift = 70) {
    const f = this.frame(u),
      T = new Vector3(f.t.x, 0, f.t.z).normalize();
    return this._wallFall(f.p.x, f.p.z, T.x, T.z, f.p.y + lift, width, rng, 40);
  }

  // ── 1 · the rim ───────────────────────────────────────────────────────
  *_rim() {
    const sc = this.sc.group('rimrock'),
      rng = makeRng(14),
      drop = this.feature('The Drop'),
      home = this.feature('Homeward Bend');
    if (spent()) yield;
    // (where there is a fire burning: x, y, z and how big, four numbers each. The show makes the flames)
    const fire = (x, y, z, size) => this._fireAt(x, y, z, size),
      // a stand, and the four bowls of fire along its front
      stand = (x, z, ry) => {
        const y = this.groundAt(x, z);
        this._stand('forgestand', x, y, z, ry);
        for (const lx of [-21.6, -7.2, 7.2, 21.6]) fire(x + Math.cos(ry) * lx + Math.sin(ry) * 2.6, y + 9.85, z - Math.sin(ry) * lx + Math.cos(ry) * 2.6, 0.55);
      };
    // THE START (the owner: "the starting line looks boring redo the gate, stands everything .. make it much more awesome and
    // in theme"): the Forge Gate over the line; stands cut from basalt under shards of obsidian; posts of fire and of crystal
    // down both sides of the grid; and a channel of lava each side between the road and the stands, running the way the cars go.
    {
      const f = this.frame(START_U),
        k = Math.max(1, f.hw / 9) * 1.15;
      this.sc.addBasis('gantry', f.p.x, f.p.y, f.p.z, f.r, f.n, f.t, k, k, k);
      this.startFrame = f;
      for (const sd of [-1, 1]) {
        if (spent(SL[113])) yield;
        for (const [dx, dz, h] of [
          [0, 0, 31],
          [0.4, -2.6, 28],
        ]) {
          if (spent(SL[112])) yield;
          const lx = sd * (15.6 + dx) * k,
            ly = (h + 1.5) * k;
          fire(
            f.p.x + f.r.x * lx + f.n.x * ly + f.t.x * dz * k,
            f.p.y + f.r.y * lx + f.n.y * ly + f.t.y * dz * k,
            f.p.z + f.r.z * lx + f.n.z * ly + f.t.z * dz * k,
            k * 1.7,
          );
        }
      }
    }
    if (spent()) yield;
    // (There were six spatter cones behind the stands here, which the show set off. The owner: "why are there vents behind the
    //  stands when I said I wanted lava erupting from.. the lava, the stands are on ground". Gone: lava erupts out of lava.)
    // (the line is 180 m from the edge now: the stands and the posts are either side of it, most of them on the way to it)
    for (let u = -96; u < 70; u += 26) {
      if (spent(SL[107])) yield;
      if (Math.abs(this.track._ix(u) - START_U) < 18) continue; // (the gate stands there. A stand put there went to the foot of the cliff, 250 m down inside the rock: tools/bury-audit.mjs)
      for (const side of [1, -1]) {
        if (spent(SL[106])) yield;
        const f = this.frame(this.track._ix(u)),
          x = f.p.x + f.r.x * side * (f.hw + 10),
          z = f.p.z + f.r.z * side * (f.hw + 10);
        stand(x, z, Math.atan2(-f.r.x * side, -f.r.z * side));
      }
    }
    if (spent()) yield;
    yield;
    for (let u = -74, n = 0; u < 82; u += 13, n++) {
      if (spent(SL[109])) yield;
      for (const side of [1, -1]) {
        if (spent(SL[108])) yield;
        const f = this.frame(this.track._ix(u)),
          d = f.hw + 2.8,
          px = f.p.x + f.r.x * side * d,
          pz = f.p.z + f.r.z * side * d;
        if (Math.abs(this.track._ix(u) - START_U) < 5) continue; // (the gate stands there)
        // (a post lines the road on the ground beside it: where the road runs out over the drop there is no ground beside it, and
        //  two posts and their fire stood 250 m down on the canyon floor under it, and two more halfway down the cliff)
        // (round 14, DEEPS-G23 "s 120: a flat stretch with nothing near the road": NOT ONE of these posts was standing. The road
        //  runs on a bank three to five metres over the ground beside it, and the test meant for the drop (ground more than 1.5 m
        //  under the road: none) threw out every one. Now a post stands on the ground wherever that is less than nine metres
        //  down, made as much bigger as it takes for its head, and its fire, to stand as high over the road as they were meant to.)
        const gy = this.groundAt(px, pz),
          dn = f.p.y - gy;
        if (dn > 9) continue;
        const py = Math.min(f.p.y, gy) - 0.2,
          k = 1 + Math.max(0, dn) / 7.45;
        sc.add(n % 2 ? 'crystalpost' : 'cinderpost', px, py, pz, n * 1.3 + side, k);
        if (!(n % 2)) fire(px, py + 7.25 * k, pz, 0.5 * k);
      }
    }
    if (spent()) yield;
    {
      // the channels
      const P = [],
        UV = [],
        FQ = [],
        I = [],
        u0 = -104,
        u1 = drop.u0 - 14;
      for (const side of [1, -1]) {
        if (spent(SL[111])) yield;
        const b = P.length / 3;
        let run = 0;
        for (let u = u0, r = 0; u <= u1; u++, r++) {
          if (spent(SL[110])) yield;
          const f = this.frame(this.track._ix(u)),
            w = 1.5 * Math.min(1, (u - u0 + 0.5) / 5, (u1 - u + 0.5) / 5);
          for (const e of [-1, 0, 1]) {
            const d = side * (f.hw + 6.1 + e * w),
              x = f.p.x + f.r.x * d,
              z = f.p.z + f.r.z * d;
            P.push(x, Math.max(this.groundAt(x, z), f.p.y - 0.5) + (e ? 0.1 : 0.2), z);
            UV.push((e + 1) * w, run);
            FQ.push(e ? 0 : 1, side + 2.3);
          }
          run += 2;
          if (r) {
            const q = b + (r - 1) * 3;
            I.push(q, q + 3, q + 1, q + 1, q + 3, q + 4, q + 1, q + 4, q + 2, q + 2, q + 4, q + 5);
          }
        }
      }
      const g = new BufferGeometry(),
        uT = this._fallTime || (this._fallTime = { value: 0 });
      if (!this.timeUniforms.includes(uT)) this.timeUniforms.push(uT);
      g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
      g.setAttribute('uv', new BufferAttribute(new Float32Array(UV), 2));
      g.setAttribute('fq', new BufferAttribute(new Float32Array(FQ), 2));
      g.setIndex(I);
      // (the flow material shows more of the melt the steeper its surface: these are told they are steeper than they are)
      g.setAttribute(
        'normal',
        new BufferAttribute(
          new Float32Array(P.length).map((_, i) => (i % 3 === 1 ? 0.55 : i % 3 === 2 ? 0.835 : 0)),
          3,
        ),
      );
      const m = new Mesh(g, lavaFlowMaterial({ speed: 0.5 }, uT));
      m.name = 'the channels of lava down both sides of the grid';
      m.matrixAutoUpdate = false;
      m.userData.liquid = true;
      this.group.add(m);
    }
    if (spent()) yield;
    // (no urns down the grid: the posts are there)
    if (spent()) yield;
    this._line('lampstick', this.track.count - 330, this.track.count - 76, 14, 3, { ground: false, lift: -1.2 });
    if (spent()) yield;
    const f0 = this.frame(60),
      town = this._around(this.land, f0.p.x, f0.p.z, 360, 360),
      top = this.mesaY - 10;
    if (spent()) yield;
    yield* this._strewSteps(town, rng, 90, 'adobe', { min: top, r: 8, height: 14, slopeMax: 6, tints: BASALT, sc: [0.8, 1.5], flat: 3 });
    if (spent()) yield;
    yield;
    // (STALLS IN HUDDLES, not one here and one there: the owner, "market stalls placed at random on surface feels odd, you could
    //  arrange a few together in clusters but otherwise focus on houses, plants, rocks". Seven places; at each, three or
    //  four stalls in a ring facing in, round a lamp.)
    {
      const sb = this.sc._batch('stall'),
        n0 = sb.mats.length;
      yield* this._strewSteps(town, rng, 7, 'stall', { min: top, r: 13, slopeMax: 4, tints: BRIGHT });
      for (let i = n0, n1 = sb.mats.length; i < n1; i += 16) {
        if (spent(SL[143])) yield;
        const cx = sb.mats[i + 12],
          cy = sb.mats[i + 13],
          cz = sb.mats[i + 14],
          a0 = rng() * 6.283;
        this.sc.add('lampstick', cx + Math.cos(a0) * 4.4, cy, cz + Math.sin(a0) * 4.4, 0, 1);
        for (let k = 1; k <= 3; k++) {
          if (spent(SL[142])) yield;
          const a = a0 + k * 1.571 + (rng() - 0.5) * 0.3,
            x = cx + Math.cos(a0) * 4.4 + Math.cos(a) * 6.4,
            z = cz + Math.sin(a0) * 4.4 + Math.sin(a) * 6.4,
            y = this.groundAt(x, z);
          if (Math.abs(y - cy) < 1 && !this.roadNear(x, y - 4, y + 20, z, 6))
            this.sc.add('stall', x, y, z, Math.atan2(-Math.cos(a), -Math.sin(a)), 1, rng.pick(BRIGHT));
        }
      }
    }
    if (spent()) yield;
    yield* this._strewSteps(town, rng, 40, 'whirligig', { min: top, r: 2, slopeMax: 6, tints: CLOTHS, sc: [1, 2.2] });
    if (spent()) yield;
    yield* this._strewSteps(town, rng, 24, 'lampstick', { min: top, r: 1, slopeMax: 6 });
    if (spent()) yield;
    yield;
    // the lip of the Drop: two towers and a sock for the wind that comes up out of it
    for (const side of [1, -1]) {
      if (spent(SL[8])) yield;
      const fr = this.frame(drop.u0 - 14),
        x = fr.p.x + fr.r.x * side * 17,
        z = fr.p.z + fr.r.z * side * 17;
      sc.add('spantower', x, this.groundAt(x, z) - 2, z, 0, 1);
      fire(x, this.groundAt(x, z) + 30.5, z, 1);
      sc.add('windsock', x + fr.t.x * 9, this.groundAt(x, z), z + fr.t.z * 9, this.wind, 1.4, rng.pick(CLOTHS));
    }
    if (spent()) yield;
    for (let k = 0; k < 3; k++) {
      if (spent(SL[9])) yield;
      this._across('shadesail', drop.u0 + 34 + k * 24, 40 - k * 6);
    }
    // home: stands where the Updraft sets you down, and round the last bend
    if (spent()) yield;
    const land = this.frame(this.feature('The Updraft').u1 + 70);
    if (spent()) yield;
    for (const side of [1, -1]) {
      if (spent(SL[10])) yield;
      const x = land.p.x + land.r.x * side * 54,
        z = land.p.z + land.r.z * side * 54;
      if (this.occ.free(x, z, 24, land.p.y - 4, land.p.y + 22)) stand(x, z, Math.atan2(-land.r.x * side, -land.r.z * side));
    }
    if (spent()) yield;
    this._hover(home.u0 + 30, -1, 30, 9);
    if (spent()) yield;
    this._hover(home.u1 - 20, -1, 30, 9);
    if (spent()) yield;
    for (let u = home.u0; u < home.u1; u += 9) {
      if (spent(SL[11])) yield;
      const f = this.frame(u),
        d = f.hw + 12 + rng() * 22,
        x = f.p.x - f.r.x * d,
        z = f.p.z - f.r.z * d,
        y = this.groundAt(x, z);
      if (Math.abs(y - f.p.y) < 30 && this.occ.free(x, z, 3, y, y + 22)) sc.add('whirligig', x, y, z, 0, rng.range(1.2, 2.8), rng.pick(CLOTHS));
    }
    if (spent()) yield;
    // THE DECK OVER THE DROP (round 14, DEEPS JOB 2, s 120: "it flies out from the rim with nothing under it"). From the rim to
    // where it goes down at sixty degrees the deck is carried as the viaducts are (the same piers of black glass and the same
    // corbelled heads, `viapier` / `viahead`), raked: each pier stands on the shaft's wall below and leans half way from
    // upright to square under the deck, its head bedded under the deck's own underside, turned with it. Every nine samples
    // from the first that has room under it (17 m) to the last of the Drop (45 m). (Nothing here is in reach of a car: it is
    // all under the deck.)
    {
      const ups = new Vector3(0, 1, 0),
        Yb = new Vector3(),
        Zb = new Vector3(),
        Zh = new Vector3(),
        H = new Vector3(),
        q = new Vector3();
      for (let u = Math.round(drop.u0) + 6; u <= drop.u1 + 1; u += 9) {
        if (spent(SL[11])) yield;
        const f = this.frame(u),
          w = Math.max(0.6, Math.min(1.3, f.hw / 11));
        // the head: under the deck, square to it (its top 1.25 under the road: as `_pylonsSteps` sets a head)
        H.copy(f.p).addScaledVector(f.n, -1.25);
        // the pier: from the wall up into the head's corbels, leaning half way between upright and the deck's normal
        Yb.copy(f.n).add(ups).normalize();
        const top = q
          .copy(H)
          .addScaledVector(f.n, -3.4 * w)
          .clone();
        let L = 0;
        for (let s = 2; s < 160; s += 0.5) {
          q.copy(top).addScaledVector(Yb, -s);
          if (this.land.heightAt(q.x, q.z) >= q.y) {
            L = s;
            break;
          }
        }
        if (L < 8) continue;
        Zb.crossVectors(f.r, Yb).normalize();
        Zh.crossVectors(f.r, f.n).normalize();
        q.copy(top).addScaledVector(Yb, -L);
        sc.addBasis('viapier', q.x, q.y, q.z, f.r, Yb, Zb, w, L, w);
        sc.addBasis('viahead', H.x, H.y, H.z, f.r, f.n, Zh, w, w, w);
      }
    }
    if (spent()) yield;
    yield;
  }

  // ── 2 · Kings' Gate ───────────────────────────────────────────────────
  *_gate() {
    const sc = this.sc.group('gate'),
      rng = makeRng(24),
      g = this.feature("Kings' Gate"),
      f = this.frame((g.u0 + g.u1) / 2 + 6),
      T = new Vector3(f.t.x, 0, f.t.z).normalize(),
      R = new Vector3(f.r.x, 0, f.r.z).normalize();
    if (spent()) yield;
    this.kings = [];
    for (const side of [-1, 1]) {
      if (spent(SL[13])) yield;
      const d = f.hw + 50,
        x = f.p.x + R.x * side * d,
        z = f.p.z + R.z * side * d,
        // each looks across the road and up it, at whoever is coming down the Drop
        dir = new Vector3()
          .addScaledVector(R, -side * 0.8)
          .addScaledVector(T, -0.6)
          .normalize(),
        ry = Math.atan2(dir.x, dir.z),
        S = 1.35,
        at = (lx, ly, lz) => new Vector3(x + dir.x * lz * S + dir.z * lx * S, 2 + ly * S, z + dir.z * lz * S - dir.x * lx * S);
      if (this.land.heightAt(x, z) > 6) continue;
      sc.add('king', x, 2, z, ry, S);
      // what comes out of the mouth is the show's to let go (shows/deeps.js); so are the eyes
      const fall = { pos: [], nrm: [], uv: [], fq: [], idx: [] },
        lip = at(0, 14.3, 9.4),
        foot = this._fall(lip, dir, 9.6 * S, 0.3, { reach: 7, seed: side + 3, into: fall }),
        mesh = this._fallMesh(fall, this._fallMat({ tear: 22, lip: 4 }));
      this.kings.push({ p: new Vector3(x, 2, z), dir, mesh, lip, foot, eyes: [at(-5.9, 31, 7.2), at(5.9, 31, 7.2)], u: f.u, side });
      // a bowl of fire either side of each plinth, each on a column of the rock out of the fire. (They stood on the King's own
      //  shoulders at ±13.4, half sunk in the block of them: tools/clash-audit.mjs, "brazier in king", 6.5 m in.)
      for (const k of [-1, 1]) {
        if (spent(SL[12])) yield;
        const b = at(k * 21.5, 4.2, 6);
        sc.add('basaltpier', b.x, -8, b.z, ry, 1, null, b.y + 8);
        sc.add('brazier', b.x, b.y, b.z, 0, 2.0);
        (this._hoopFlames = this._hoopFlames || []).push({ p: new Vector3(b.x, b.y + 5.6, b.z), s: 2.15 });
      }
    }
    if (spent()) yield;
    yield;
    for (let k = 0; k < 2; k++) {
      if (spent(SL[14])) yield;
      this._across('shadesail', g.u0 - 26 + k * 20, 30 + k * 8);
    }
    if (spent()) yield;
    yield* this._terraces(g.u0 - 70, g.u0 - 10, rng, { lifts: [20, 44, 70, 100], chance: 0.6 });
    if (spent()) yield;
    yield;
  }

  // ── 3a · the Coils: a slot. Crystal at the kerb and out of the walls, rock bridges overhead, the ribs of something, gas alight ──
  *_coils() {
    const sc = this.sc.group('coils'),
      rng = makeRng(771),
      M = this.track.marks,
      C = this.coil,
      UPV = new Vector3(0, 1, 0),
      at = (u, side, d) => {
        const f = this.frame(Math.round(u)),
          R = new Vector3(f.r.x, 0, f.r.z).normalize();
        return { f, R, x: f.p.x + R.x * side * d, z: f.p.z + R.z * side * d };
      };
    if (spent()) yield;
    {
      const bf = this.feature('The Blowhole');
      this.blowU = bf ? [bf.u0, bf.u1] : [-1e9, -1e9]; // (nothing at the kerb where the road is a ramp and a landing, and wider)
    }
    // crystal: clumps of it on the rock the road stands on, a stride from the kerb…
    if (spent()) yield;
    for (let u = C.u0 + 6, k = 0; u < C.u1; u += 7 + rng() * 9, k++) {
      if (spent()) yield;
      const side = k % 2 ? 1 : -1,
        q = at(u, side, 0),
        ry = rng() * 6.283,
        scl = 1 + rng() * 1.1,
        d = q.f.hw + 1.9 + rng() * 0.9 + (scl - 1) * 1.2, // (the bigger the clump, the further from the kerb: its spars lean)
        x = q.f.p.x + q.R.x * side * d,
        z = q.f.p.z + q.R.z * side * d,
        y = this.land.heightAt(x, z);
      if (y < q.f.p.y - 14 || y > q.f.p.y + 0.5 || (u > this.blowU[0] - 70 && u < this.blowU[1] + 70)) continue; // (nothing to stand on there, or the wall is)
      sc.add('crystal_' + (k % 3 === 0 ? 1 : 0), x, y, z, ry, scl);
    }
    if (spent()) yield;
    yield;
    // …and bigger, out of the walls overhead, leaning over the road
    for (let u = C.u0 + 12, k = 0; u < C.u1; u += 11 + rng() * 12, k++) {
      if (spent()) yield;
      const side = k % 2 ? -1 : 1,
        q = at(u, side, 0),
        Y = q.f.p.y + 15 + rng() * 22, // (clear of the high side of a road banked seventy degrees)
        hit = this._wall(q.f.p.x, q.f.p.z, q.R.x * side, q.R.z * side, Y, q.f.hw + 2, 70);
      if (!hit) continue;
      // (laid over towards the road: its foot is a metre and a half inside the rock)
      sc.add(
        'crystal_' + (k % 4 === 1 ? 1 : 0),
        hit.x + q.R.x * side * 1.5,
        Y,
        hit.z + q.R.z * side * 1.5,
        Math.atan2(-q.R.x * side, -q.R.z * side),
        1.5 + rng() * 1.6,
        null,
        undefined,
        1.05 + rng() * 0.3,
        0,
      );
    }
    if (spent()) yield;
    yield;
    // the ribs: round the tightest of the bends, a pair every sixteen metres, the spine along over the middle of the road
    const ribs = [M.ribA + 10, M.ribB - 8];
    for (let u = ribs[0]; u <= ribs[1]; u += 8) {
      if (spent()) yield;
      const q = at(u, 1, 0),
        T = new Vector3(q.f.t.x, 0, q.f.t.z).normalize(),
        k = 0.92 + 0.16 * Math.sin(((u - ribs[0]) / (ribs[1] - ribs[0])) * Math.PI); // (deepest in the chest, in the middle)
      sc.addBasis('ribpair', q.f.p.x, q.f.p.y - 2.6, q.f.p.z, q.R, UPV, T.clone().negate(), k, k, 1, null);
    }
    if (spent()) yield;
    yield;
    // the bridges of rock: five of them, none where the ribs are
    for (const fr of [0.05, 0.15, 0.24, 0.5, 0.58, 0.67, 0.76, 0.86, 0.95]) {
      if (spent()) yield;
      const u = C.u0 + (C.u1 - C.u0) * fr;
      if (u > ribs[0] - 30 && u < ribs[1] + 30) continue;
      // (it spans from wall to wall, wherever the walls are there: its feet are IN them, and it stands over the middle of the gap)
      const q = at(u, 1, 0),
        T = new Vector3(q.f.t.x, 0, q.f.t.z).normalize(),
        Y = q.f.p.y - 2 + rng() * 3,
        wr = this._wall(q.f.p.x, q.f.p.z, q.R.x, q.R.z, Y + 4, q.f.hw + 1, 90),
        wl = this._wall(q.f.p.x, q.f.p.z, -q.R.x, -q.R.z, Y + 4, q.f.hw + 1, 90);
      if (!wr || !wl) continue;
      const mid = (wr.d - wl.d) / 2,
        k = Math.max(0.85, ((wr.d + wl.d) / 2 + 3.5) / 22);
      if (k > 2.1) continue; // (too far across for a bridge of rock)
      sc.addBasis(
        'rockarch',
        q.f.p.x + q.R.x * mid,
        Y,
        q.f.p.z + q.R.z * mid,
        q.R,
        UPV,
        T.clone().negate(),
        k,
        Math.max(0.9, k * (0.8 + rng() * 0.25)),
        1 + rng() * 0.5,
        null,
      );
    }
    if (spent()) yield;
    yield;
    // and what the terrain cannot do: rock that hangs OVER the road, out of the wall on the inside of a bend, fifteen metres up
    for (let u = C.u0 + 20, k = 0; u < C.u1 - 10; u += 26 + rng() * 22, k++) {
      if (spent()) yield;
      if (u > ribs[0] - 10 && u < ribs[1] + 10) continue;
      // (not over the Blowhole: its vents throw fire straight up, and one stood with its cone in the rock: review part 6)
      const bh =
        this.blowSpan ||
        (this.blowSpan = (() => {
          try {
            return this.feature('The Blowhole');
          } catch {
            return { u0: -1e9, u1: -1e9 };
          }
        })());
      if (bh && u > bh.u0 - 30 && u < bh.u1 + 30) continue;
      const ky = this.track.kYaw[this.track._ix(Math.round(u))],
        side = Math.abs(ky) > 0.0015 ? (ky > 0 ? 1 : -1) : k % 2 ? 1 : -1, // (the inside)
        q = at(u, side, 0),
        Y = q.f.p.y + 13 + rng() * 9,
        hit = this._wall(q.f.p.x, q.f.p.z, q.R.x * side, q.R.z * side, Y, q.f.hw + 1, 60);
      if (!hit || hit.d > q.f.hw + 16) continue;
      sc.add('overhang', hit.x + q.R.x * side * 3, Y, hit.z + q.R.z * side * 3, Math.atan2(-q.R.x * side, -q.R.z * side), 0.8 + rng() * 0.5);
    }
    if (spent()) yield;
    yield;
    // THE BLOWHOLE: under the jump at the end, where the river comes up through the floor. (It was three throats in a row across
    // the slot, half way over a jump of 120 m. The jump is 200 m now, and the owner: "lots of fire, you likely need to add more
    // eruptions and fire to fill the bigger space, and you can get creative on how to make it more impressive".) It is a
    // GAUNTLET: three rows of three down the flight, at a fifth, a half and four fifths of it, all of them low in the lava on
    // the floor of the slot. What comes out of the middle one of each comes up UNDER whoever is in the air; what comes out of
    // the two either side goes up past them, and the two of them throw an ARCH of lava over the flight that the cars go under (shows/deeps.js sets all of it off, a row at a time, as the car comes).
    {
      const bf = this.feature('The Blowhole');
      if (bf) {
        const y = this.frame(bf.u0).p.y;
        this.blow = { u0: bf.u0, u1: bf.u1, y, vents: [], rows: [] };
        for (const [q, km] of [
          [0.2, 1.7],
          [0.5, 1.9],
          [0.8, 1.6],
        ]) {
          if (spent()) yield;
          const f = this.frame(bf.u0 + (bf.u1 - bf.u0) * q),
            R = new Vector3(f.r.x, 0, f.r.z).normalize(),
            row = { q, y: f.p.y, R, vents: [] };
          // (LOW, IN THE LAVA. They were chimneys as tall as the flight: the owner, "this was supposed to be explosions and fire
          //  launching out of the lava but you raised the rock up to track height which makes it not look like a big gap we are
          //  jumping over, kinda defeats the purpose". Each is a squat cone a few metres high on the floor of the slot, forty
          //  metres under the cars: what is seen from the ramp is the drop, and what comes UP out of it.)
          for (const [lat, k, h] of [
            [0, km * 1.25, 3.2],
            [-17, 1.6, 4.6],
            [17, 1.6, 4.2],
          ]) {
            if (spent(SL[64])) yield;
            const x = f.p.x + R.x * lat,
              z = f.p.z + R.z * lat,
              g0 = Math.max(this._hAt(x, z), 0.4),
              top = g0 + h;
            sc.add('hornito', x, g0 - 0.6, z, rng() * 6.283, k, null, (h + 0.6) / 8.2);
            row.vents.push({ p: new Vector3(x, top, z), k, lat });
          }
          this.blow.rows.push(row);
        }
        this.blow.vents = this.blow.rows[0].vents; // (the first row is the one that goes as the car leaves the lip)
      }
    }
    if (spent()) yield;
    yield;
    // the cracks the gas comes out of: nine or ten metres over the road, first one wall and then the other, never beside a vent
    this.jets = [];
    for (let u = C.u0 + 30, k = 0; u < C.u1 - 20; u += 40 + rng() * 34, k++) {
      if (spent()) yield;
      if (this.stations.some((s) => Math.abs(s.u - u) < 9) || (u > ribs[0] - 6 && u < ribs[1] + 6)) continue;
      const side = k % 2 ? 1 : -1,
        q = at(u, side, 0),
        Y = q.f.p.y + 8.5 + rng() * 3,
        hit = this._wall(q.f.p.x, q.f.p.z, q.R.x * side, q.R.z * side, Y, q.f.hw + 2, 60);
      if (!hit) continue;
      sc.add('fissure', hit.x, Y, hit.z, Math.atan2(-q.R.x * side, -q.R.z * side), 1);
      this.jets.push({
        p: new Vector3(hit.x - q.R.x * side * 0.8, Y, hit.z - q.R.z * side * 0.8),
        dir: new Vector3(-q.R.x * side, 0.1, -q.R.z * side).normalize(),
        u: Math.round(u),
        len: Math.min(34, hit.d + q.f.hw),
      });
    }
  }

  // ── 3 · the canyon itself: what is on its walls, and what comes out of them ──
  *_canyon() {
    const sc = this.sc.group('canyon'),
      rng = makeRng(34),
      t = this.track,
      M = t.marks,
      F = (n) => this.feature(n);
    if (spent()) yield;
    this.spouts = [];
    for (const s of this.stations) {
      if (spent(SL[15])) yield;
      const f = this.frame(s.u),
        R = new Vector3(f.r.x, 0, f.r.z).normalize(),
        fl = Math.max(22, f.hw + 7);
      const slot = s.u > this.coil.u0 && s.u < this.coil.u1;
      if (s.kind === 'spout') {
        // (in the Coils it is a spire, not a cone: built up out of the gutter until its throat is level with the road, ten metres off)
        const d = slot ? f.hw + 11.5 + rng() * 3 : fl + 17,
          x = f.p.x + R.x * s.side * d,
          z = f.p.z + R.z * s.side * d;
        if (this.land.heightAt(x, z) > 0.5 || this.roadNear(x, -5, 60, z, slot ? 9.5 : 13)) continue;
        // NOT a cone with a fountain coming out of the top of it (the owner: "like a amusement park fountain which is not the mood"):
        // a place in the river where it blows. Nothing stands there. What is seen is the explosion (shows/deeps.js): the skin of
        // the fire lifting, then all of it going up at once, with rock and crust in it, and the thump.
        const k = 1.15 + rng() * 0.5;
        this.spouts.push({
          p: new Vector3(x, 0.6, z),
          u: s.u,
          over: new Vector3(-R.x * s.side, 0, -R.z * s.side),
          far: d + fl + 7,
          y: f.p.y,
          k,
          slot,
          lava: true,
        });
      } else
        this._wallFall(
          f.p.x,
          f.p.z,
          R.x * s.side,
          R.z * s.side,
          f.p.y + 44 + rng() * 44,
          slot ? 5 + rng() * 5 : 7 + rng() * 8,
          rng,
          slot ? f.hw + 3.4 : f.hw + 9,
        );
      yield;
    }
    // the blind canyons: each has a fall down its head wall
    if (spent()) yield;
    for (const b of this.blind || []) {
      if (spent(SL[16])) yield;
      this._wallFall(b.x - b.hx * 34, b.z - b.hz * 34, b.hx, b.hz, 46 + rng() * 60, 9 + rng() * 7, rng, 4);
    }
    if (spent()) yield;
    yield;
    // and where the road runs straight at a wall before it turns, a big one, dead ahead
    for (const u of [F("Kings' Gate").u1 - 4, M.triB + 12, M.deckB + 16]) {
      if (spent(SL[17])) yield;
      this._vistaFall(u, 15 + rng() * 6, rng, 86);
    }
    if (spent()) yield;
    yield;
    // the town: houses up both walls wherever the canyon is a canyon, shade strung across it, a bridge here and there
    // (the furnace house goes up later, in `_smelter`, on the wall over the Elbow: its room is kept now, so that no house is
    //  seated where it will stand. A tower and a hall stood in its tapping floor and its end wall: tools/clash-audit.mjs.)
    {
      const fs = this._foundrySite();
      if (fs)
        (this._seated = this._seated || []).push({
          x: fs.x - Math.sin(fs.ry) * 4,
          y: fs.y - 15,
          z: fs.z - Math.cos(fs.ry) * 4,
          r: 25,
          h: 75,
        });
    }
    const zones = [
      [F("Kings' Gate").u1 + 10, M.triA - 30, 0.46],
      [M.triB + 10, F('The Firefall').u0 - 20, 0.46],
      [F('The Firefall').u1 + 30, F('The Bazaar').u0 - 70, 0.5],
      [F("Smelter's Elbow").u0 - 30, F('The Great Wheel').u0 - 110, 0.46],
      [F('The Sidewinder').u0 + 10, M.deckB - 60, 0.3],
      [M.deckB - 40, F('The Updraft').u0 - 20, 0.46],
    ];
    if (spent()) yield;
    for (const [u0, u1, chance] of zones) {
      if (spent(SL[20])) yield;
      yield* this._terraces(u0, u1, rng, { step: 17, lifts: [8, 28, 52, 80], chance });
      for (let u = u0 + 20, k = 0; u < u1 - 10; u += 74 + rng() * 40, k++) {
        if (spent(SL[18])) yield;
        this._across('shadesail', u, 28 + (k % 3) * 11);
        if (k % 3 === 2) {
          const br = this._across('ropebridge', u + 30, 22 + (k % 2) * 26);
          if (br) for (let d = 4; d < br.span - 4; d += 1.1) if (rng() < 0.3) this.crowd.push(br.a.x + br.X.x * d, br.y + 0.2, br.a.z + br.X.z * d);
        }
        if (k % 4 === 1 && !(u > this.coil.u0 - 20 && u < this.coil.u1 + 20)) this._hover(u + 14, k % 8 === 1 ? 1 : -1, 24, 12); // (no room for one in the slot)
        yield;
      }
      this._line('lampstick', u0, u1, 17, 2.6, { ground: false, lift: -1.2 });
      for (let u = u0 + 9; u < u1; u += 36) {
        if (spent(SL[19])) yield;
        for (const side of [1, -1]) {
          const p = this._onWall(u, side, 26); // (the wall AT the height the hoist is bolted to it)
          if (p && rng() < 0.4) sc.add('hoist', p.x, p.y, p.z, p.ry, 1);
        }
      }
      yield;
    }
  }

  // ── 4 · the Trident and the Cauldron ──────────────────────────────────
  *_trident() {
    const sc = this.sc.group('trident'),
      rng = makeRng(44),
      t = this.track,
      cau = this.feature('The Cauldron'),
      c = this.frame((cau.u0 + cau.u1) / 2),
      T = new Vector3(c.t.x, 0, c.t.z).normalize();
    // the lake: falls all round its walls, wherever no road is in the way
    if (spent()) yield;
    for (let i = 0; i < 9; i++) {
      if (spent(SL[21])) yield;
      const a = (i / 9) * 6.283 + rng() * 0.3;
      this._wallFall(c.p.x, c.p.z, Math.cos(a), Math.sin(a), 52 + rng() * 54, 12 + rng() * 9, rng, 50);
      yield;
    }
    // vents standing in it, throwing along the lake, not across anybody
    if (spent()) yield;
    for (let i = 0, n = 0; i < 40 && n < 4; i++) {
      if (spent(SL[22])) yield;
      const a = rng() * 6.283,
        d = 40 + rng() * 70,
        x = c.p.x + Math.cos(a) * d,
        z = c.p.z + Math.sin(a) * d;
      if (this.land.heightAt(x, z) > 0 || this.roadNear(x, -5, 90, z, 26)) continue;
      if (this.spouts.some((s) => Math.hypot(s.p.x - x, s.p.z - z) < 44)) continue;
      const k = 1.4 + rng() * 0.6,
        sg = n % 2 ? 1 : -1;
      sc.add('hornito', x, 0, z, rng() * 6.283, k);
      this.spouts.push({
        p: new Vector3(x, 8.2 * k, z),
        u: Math.round((cau.u0 + cau.u1) / 2) - 40,
        over: T.clone().multiplyScalar(sg),
        far: 60,
        y: 6,
        k,
        lake: true,
      });
      n++;
    }
    if (spent()) yield;
    yield;
    // the Cut's causeway: a bowl of fire every forty metres along each edge of it, and that is all there is along its edges
    const cut = t.routes.find((r) => r.name === 'The Cut');
    if (spent()) yield;
    if (cut) {
      const cw = cut.features.find((f) => f.name === 'The Causeway');
      if (cw)
        for (let j = cw.u0 + 4, k = 0; j < cw.u1 - 4; j += 20, k++) {
          if (spent(SL[23])) yield;
          const f = frameOn(cut, j),
            side = k % 2 ? 1 : -1,
            x = f.p.x + f.r.x * side * (f.hw + 1.7),
            z = f.p.z + f.r.z * side * (f.hw + 1.7);
          const y = this.groundAt(x, z);
          if (y < f.p.y - 6) continue;
          sc.add('brazier', x, y, z, 0, 1.3);
          (this._hoopFlames = this._hoopFlames || []).push({ p: new Vector3(x, y + 3.7, z), s: 1.3 });
        }
    }
    if (spent()) yield;
    this._hover(t.marks.triA + 40, 1, 26, 12);
    if (spent()) yield;
    this._hover(cau.u1 + 60, -1, 30, 14);
    if (spent()) yield;
    yield;
  }

  // ── 5 · the Firefall ──────────────────────────────────────────────────
  // The wall leans out over the road for the whole of the bend, and the fire that runs along the top of it comes off its lip in one
  // unbroken sheet outside the road: rock on the left, rock overhead, and the canyon seen through the fall on the right.
  *_firefall() {
    this.sc.group('firefall');
    if (spent()) yield;
    const f = this.feature('The Firefall'),
      UPV = new Vector3(0, 1, 0),
      st = [],
      ROCK = [0.075, 0.05, 0.1],
      ROCK2 = [0.13, 0.085, 0.16],
      HOTR = [0.42, 0.13, 0.05];
    if (spent()) yield;
    for (let u = f.u0 + 12; u <= f.u1 - 12; u += 3) {
      if (spent(SL[24])) yield;
      const fr = this.frame(u),
        R = new Vector3(fr.r.x, 0, fr.r.z).normalize(),
        e = Math.min(1, (u - f.u0 - 12) / 18, (f.u1 - 12 - u) / 18); // (it rises out of the wall at each end)
      st.push({ p: fr.p, a: R, b: UPV, hw: fr.hw, U: Math.abs(fr.r.y) * fr.hw + 9.5 + (1 - smoothstep(e)) * 3, e: smoothstep(e), u });
    }
    // NOTHING ABOUT IT IS RULED (the owner, of a brow that was three points across underneath and a lip that followed the kerb
    // exactly: "the roof above the cars .. looks too artificial, can it look more like it is natural rock?"; "the edge the lava
    // flows down [should] be a bit less perfectly straight/curved too"). The lip wanders in and out and up and down from one
    // station to the next, with teeth of rock hanging under it; the underside is broken ground, eight points across, every one
    // pushed about; and rock hangs from it. (Never lower than eight metres over the road, nor nearer the kerb than it was.)
    if (spent()) yield;
    const hsh = (a, b) => {
      const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
    if (spent()) yield;
    st.forEach((s, i) => {
      s.dw = s.e * Math.max(-1.2, Math.min(2.6, 1.1 * Math.sin(i * 0.37 + 1.3) + 0.7 * Math.sin(i * 0.93 + 0.4) + (hsh(i, 1) - 0.5) * 1.6));
      s.dl = s.e * (0.5 * Math.sin(i * 0.51 + 2) + (hsh(i, 2) - 0.5) * 1.0);
      s.dj = s.e * hsh(i, 3) * hsh(i, 4) * 2.4;
    });
    if (spent()) yield;
    const crag = (i, k) => (hsh(i, k + 10) - 0.3) * 2.0 + 0.6 * Math.sin(i * 0.8 + k * 1.9), // −1.2 … +2
      jit = (i, k) => (hsh(i + 17, k + 5) - 0.5) * 1.6,
      // the underside at station i, from just inside the lip to the wall: [across, up]
      under = (i, s) => {
        const hw = s.hw,
          U = s.U;
        return [
          [out(s) - 1.7 + jit(i, 1) * 0.4, U - 0.4 + s.dl * 0.5 + crag(i, 1) * 0.5],
          [hw * 0.8 + jit(i, 2), U + crag(i, 2)],
          [hw * 0.45 + jit(i, 3), U + 0.2 + crag(i, 3)],
          [hw * 0.1 + jit(i, 4), U + 0.6 + crag(i, 4)],
          [-hw * 0.3 + jit(i, 5), U + 1.0 + crag(i, 5)],
          [-hw * 0.65 + jit(i, 6), U + 1.4 + crag(i, 6)],
        ];
      };
    if (spent()) yield;
    if (st.length < 6) return;
    if (spent()) yield;
    const out = (s) => s.hw + 2.4 + 4.2 * s.e + (s.dw || 0); // how far past the kerb the lip stands
    if (spent()) yield;
    // THE CLIFF IS THE CANYON'S OWN WALL, COME FORWARD (the owner, of a cliff that stood thirty metres in front of the land as a
    // slab of four flat panels, a different colour, its top edge seventy metres clear of the ground behind and its two ends cut off
    // square: "there is still a open gap between the lava and the rock, you need to fill this in with more rock .. also what is
    // with this hard line on the wall, this terrain is not cohesive with the map"):
    //   · it leans back at 45° from the back of the brow until it is IN the land (found, at every station), so it has no top edge;
    //   · its face is in seven pieces, each pushed about (not under a river: the lava is laid on the same points);
    //   · it is coloured by the land's own rule (Terrain.js, landColour): the same strata, the same red low down;
    //   · at each end, nine more stations take every point of it, roof and all, back into the canyon wall: it grows out of the
    //     wall as a spur and the roof comes out over the road from it. Nothing of it ends in the open.
    const fanC = [0.09, 0.28, 0.5, 0.7, 0.91].map((fr) => (st.length - 1) * fr),
      nearRiver = (i) => fanC.reduce((m, c) => Math.max(m, Math.max(0, Math.min(1, 1.9 - Math.abs(i - c) / 1.1))), 0),
      landRel = (s, a) => this.land.heightAt(s.p.x + s.a.x * a, s.p.z + s.a.z * a) - s.p.y,
      kOf = (i) => 0.6 + 0.4 * Math.sin(i * 1.7) * Math.sin(i * 0.61),
      NC = 7,
      // the top of the rock at a station, from where the cliff goes into the land down to the lip: [across, up]
      topPts = (i, s) => {
        const hw = s.hw,
          U = s.U,
          k = kOf(i),
          a0 = -hw - 16,
          b0 = U + 15 + k * 3,
          rough = 1 - nearRiver(i);
        let t = 30;
        while (t < 126 && landRel(s, a0 - t) < b0 + t - 1) t += 3;
        const P = [];
        for (let j = NC; j >= 1; j--) {
          const tt = j === NC ? t + 6 : (t * j) / NC,
            d = j === NC ? 0 : (hsh(i + 50, j) - 0.5) * 5.5 * rough;
          P.push([a0 - tt + d * 0.7, b0 + tt + d * 0.7]);
        }
        P.push([a0, b0], [-hw * 0.4, U + 9.5 + k * 2], [hw * 0.6, U + 6.5 + k], [out(s) - 1.2, U + 3.2 + s.dl], [out(s), U + 2.6 + s.dl]);
        return P;
      },
      NT = NC + 4,
      // the whole way round it at a station: [across, up, hot?]
      prof = (i, s) => {
        const hw = s.hw,
          U = s.U,
          L = out(s),
          k = kOf(i),
          // (under the brow, a face of rock down past the kerb into the shelf)
          back = hw + 4.5 + (1 - s.e) * 26;
        return [
          ...(s.top = topPts(i, s)),
          [L, U + 2.6 + s.dl],
          [L + 0.2, U - 0.9 + s.dl - s.dj, 1],
          [L + 0.2, U - 0.9 + s.dl - s.dj, 1],
          ...under(i, s).map((q, j) => (j ? q : [q[0], q[1], 1])),
          [-back + 0.4, U + 2.6 + k],
          [-back - 0.4 - hsh(i, 21) * 1.8, U - 1.5],
          [-back - 0.6 - hsh(i, 22) * 1.8, U - 4.5],
          [-back - hsh(i, 23) * 1.4, Math.max(2.4, U - 7.5)],
          [-back + 0.3 * k, 1.5],
          [-back, -9],
          [-back, -16],
        ];
      },
      // …and the land's colour on each point of it
      dress = (s, P) =>
        P.map((q, j) => {
          if (q[2] && s.e > 0.5) return [q[0], q[1], ...HOTR]; // (hot where the lava goes over it, and only there)
          const A = P[Math.max(0, j - 1)],
            B = P[Math.min(P.length - 1, j + 1)],
            slope = j > NT ? 2 : Math.abs(B[1] - A[1]) / Math.max(0.3, Math.abs(B[0] - A[0]));
          return [q[0], q[1], ...landColour('slate', s.p.x + s.a.x * q[0], s.p.y + q[1], s.p.z + s.a.z * q[0], slope, 300)];
        }),
      NE = 9,
      // a station beyond an end: `tau` 1 is the end itself, 0 is all of it gone into the wall
      beyond = (u, tau, idx) => {
        const fr = this.frame(u),
          s = {
            p: fr.p,
            a: new Vector3(fr.r.x, 0, fr.r.z).normalize(),
            b: UPV,
            hw: fr.hw,
            U: Math.abs(fr.r.y) * fr.hw + 12.5,
            e: 0,
            u,
            dw: (hsh(idx, 1) - 0.5) * 5,
            dl: (hsh(idx, 2) - 0.5) * 2.4,
            dj: hsh(idx, 3) * 3,
            tau,
          };
        s.P = dress(
          s,
          prof(idx, s).map((q, j) => {
            // (straight back from where it is until the land is over it; and each point goes at its own pace)
            let a = q[0];
            while (a > -260 && landRel(s, a) < q[1] + 2) a -= 3;
            const al = a - 2,
              bl = a > -260 ? q[1] : Math.min(q[1], landRel(s, a) - 2),
              // (the cliff takes the whole length to come out of the wall; the roof comes out of the cliff in the last thirty metres,
              //  as a prow of rock, not a long thin shelf)
              x = j < NC ? Math.pow(tau, 0.75 + 0.6 * hsh(j, 77)) : Math.max(0, Math.min(1, (tau - 0.42 - 0.12 * hsh(j, 78)) / 0.46)),
              w = x * x * (3 - 2 * x);
            return [al + (q[0] - al) * w, bl + (q[1] - bl) * w, q[2]];
          }),
        );
        return s;
      };
    if (spent()) yield;
    for (let i = 0; i < st.length; i++) {
      if (spent()) yield;
      st[i].P = dress(st[i], prof(i, st[i]));
    }
    if (spent()) yield;
    const ALL = [];
    for (let k = NE; k >= 1; k--) {
      if (spent()) yield;
      ALL.push(beyond(st[0].u - 3 * k, 1 - k / NE, -k));
    }
    if (spent()) yield;
    ALL.push(...st);
    if (spent()) yield;
    for (let k = 1; k <= NE; k++) {
      if (spent()) yield;
      ALL.push(beyond(st[st.length - 1].u + 3 * k, 1 - k / NE, st.length - 1 + k));
    }
    if (spent()) yield;
    const geo = yield* this._loftSteps(ALL, (i, s) => s.P);
    if (spent()) yield;
    // rock hanging from it: over the road, lumps of the roof itself; along the lip, teeth of it that the fall goes down behind
    // and between, red hot
    if (spent()) yield;
    for (let i = 3; i < st.length - 3; i++) {
      if (spent(SL[82])) yield;
      const s = st[i],
        P = under(i, s);
      if (hsh(i, 40) < 0.5) {
        const j = 1 + Math.floor(hsh(i, 41) * 5),
          sc = 0.6 + hsh(i, 42) * 0.6;
        this.sc.add('hangrock', s.p.x + s.a.x * P[j][0], s.p.y + P[j][1] + 0.5 * sc, s.p.z + s.a.z * P[j][0], hsh(i, 43) * 6.283, sc);
      }
      if (hsh(i, 44) < 0.62) {
        const sc = 0.7 + hsh(i, 45) * 0.7,
          a = out(s) - 0.9;
        this.sc.add(
          'hangember',
          s.p.x + s.a.x * a,
          s.p.y + s.U - 0.2 + s.dl + 0.4 * sc,
          s.p.z + s.a.z * a,
          hsh(i, 46) * 6.283,
          sc,
          null,
          sc * (1 + hsh(i, 47) * 0.6),
        );
      }
    }
    if (spent()) yield;
    // (its own copy of the land's material: this rock has a `heat` of its own a vertex, see below)
    const roofMat = this.gfx.register(this.terrainMat.clone());
    if (spent()) yield;
    {
      // (the fire is out past the lip and below: that is where the underside is lit from)
      const m = st[st.length >> 1];
      this._lifeInstalls.push(heatGlow(roofMat, { reach: 4.2, far: 180, attr: true, lit: new Vector3(m.a.x * 0.62, -0.78, m.a.z * 0.62), grain: true }));
    }
    if (spent()) yield;
    const roof = new Mesh(geo, roofMat);
    if (spent()) yield;
    roof.name = 'the rock over the Firefall';
    if (spent()) yield;
    roof.matrixAutoUpdate = false;
    roof.receiveShadow = true;
    this.group.add(roof);
    if (spent()) yield;
    yield;
    // THE LAVA HERE IS ONE BODY: five flows down the cliff, one sheet of it over the lip, one fall. (The owner, of a curtain of thin
    // bright fire that began under the lip and had nothing to do with what was running above it: "why is the lava coming down as
    // falls different still?"; and, 14 December, of what was built in answer, a fall whose own sheet began under the flow two metres
    // back from the lip and swelled up through it: "anything we can do to not have this visible seam where the lava transitions into
    // the waterfall ? .. like somehow align the textures better". Measured on his card, what met in that line: the flow drew its
    // plates in metres from each fan's own middle and from the cliff top, with a number of its own, and the fall in metres along
    // the lip and from its own first row, with another: not one plate went over the edge; the sheet came up through the flow at
    // sixty degrees, a ridge the length of the lip; and the fall's ropes stood still while its plates ran down them.)
    // So that there is no line:
    //   · ONE PATTERN. Every flow and the fall give the lava's plates the same place: metres along the lip (`across`), metres
    //     still to go to the lip along the rock (`toLip`), one number (`SEED`). A plate that reaches the lip is the plate that
    //     goes over it, at the speed it came (both creep at render/Lava.js V0), and is drawn out below as it gathers speed.
    //   · ONE SURFACE. Near the lip every fan has a point of its mesh AT every station of the rock (`colsOf`), so two fans that
    //     have run together, and the fall, are the same surface between the same points, not three that cut each other's corners.
    //     The fall's first row IS the last row of whichever fan is uppermost there (`topAt`), point for point; and every fan has
    //     one row more, turned down under the lip into the rock's corner, so that nothing can be seen between the two meshes from
    //     above, and from below the body is closed where it leaves the rock.
    //   · A ROUNDED LIP. From that row the body turns over the edge on an arc about a line just inside the rock's corner, as thick
    //     as the flow that reached it (a metre; where two fans have met a little less; at the two ends of the lip nothing), until
    //     it is going down 22° out of plumb, and falls from there on the curve a thing thrown at that slope would take.
    //   · NO LINE IN ITS LIGHT. The skin is as closed at the last row of the flow as at the first of the fall (`open` 0.1 both), and
    //     at the two ends of the lip the fall has a flow's dark margins (`rind`).
    const TOP = (i) => st[i].top, // the top of the rock at station i (whole), as the rock's own profile has it
      // a point of the rock: station `fi` (may be a fraction), `t` of the way from the cliff top (0) to the lip (1); and the way out of it
      rock = (fi, t) => {
        const i = Math.max(0, Math.min(st.length - 2, Math.floor(fi))),
          w = Math.max(0, Math.min(1, fi - i)),
          f = Math.max(0, Math.min(NT - 1e-4, t * NT)),
          j = Math.floor(f),
          u = f - j,
          pt = (ii) => {
            const P = TOP(ii),
              q = st[ii],
              a = P[j][0] + (P[j + 1][0] - P[j][0]) * u,
              b = P[j][1] + (P[j + 1][1] - P[j][1]) * u,
              da = P[j + 1][0] - P[j][0],
              db = P[j + 1][1] - P[j][1],
              l = Math.hypot(da, db) || 1;
            return { p: new Vector3(q.p.x + q.a.x * a, q.p.y + b, q.p.z + q.a.z * a), n: new Vector3((q.a.x * -db) / l, da / l, (q.a.z * -db) / l) };
          },
          A = pt(i),
          B = pt(i + 1);
        return { p: A.p.lerp(B.p, w), n: A.n.lerp(B.n, w).normalize() };
      },
      // how far along its top each station's rock has come at each point of its profile, from the cliff top…
      topRun = st.map((s) => {
        const L = [0];
        for (let j = 1; j < s.top.length; j++) L.push(L[j - 1] + Math.hypot(s.top[j][0] - s.top[j - 1][0], s.top[j][1] - s.top[j - 1][1]));
        return L;
      }),
      // …and so how many metres of rock the lava at (`fi`, `t`) still has to cross before the lip
      toLip = (fi, t) => {
        const i = Math.max(0, Math.min(st.length - 2, Math.floor(fi))),
          w = Math.max(0, Math.min(1, fi - i)),
          f = Math.max(0, Math.min(NT - 1e-4, t * NT)),
          j = Math.floor(f),
          u = f - j,
          at = (ii) => topRun[ii][NT] - topRun[ii][j] - (topRun[ii][j + 1] - topRun[ii][j]) * u;
        return at(i) + (at(i + 1) - at(i)) * w;
      },
      // metres along the lip, station by station (it wanders: the distance is the lip's own)
      lipS = (() => {
        const L = [0];
        for (let i = 1; i < st.length; i++) {
          const A = rock(i - 1, 1).p,
            B = rock(i, 1).p;
          L.push(L[i - 1] + Math.hypot(B.x - A.x, B.z - A.z));
        }
        return L;
      })(),
      lipAt = (fi) => {
        const i = Math.max(0, Math.min(st.length - 2, Math.floor(fi)));
        return lipS[i] + (lipS[i + 1] - lipS[i]) * (fi - i);
      },
      fans = [0.09, 0.28, 0.5, 0.7, 0.91].map((fr, k) => ({ c: (st.length - 1) * fr, k })),
      // WHERE ACROSS THE PATTERN a station is: metres along the lip, but the pattern drawn a little wide or narrow between one
      // fan's middle and the next (fourteen parts in a hundred at most, here), so that each river is a fifth of the pattern's
      // width on from its neighbour. (One pattern for all five flows has this against it: the plates come round again every
      // 29.4 m across, and the rivers stand 54 to 62 m apart along the lip, two turns of it to within three metres. Left as
      // metres, every river on the cliff showed the plates its neighbours showed at the same height.)
      nudge = (() => {
        const N = [0];
        for (let k = 1; k < fans.length; k++) {
          const want = lipAt(fans[0].c) - (k * LAVA_PLATES) / 5 - lipAt(fans[k].c) - N[k - 1],
            turn = want - Math.round(want / LAVA_PLATES) * LAVA_PLATES; // (the least that brings it there: less than half the pattern either way)
          N.push(N[k - 1] + turn);
        }
        return N;
      })(),
      across = (fi) => {
        let k = 0;
        while (k + 2 < fans.length && fi > fans[k + 1].c) k++;
        const w = Math.max(0, Math.min(1, (fi - fans[k].c) / (fans[k + 1].c - fans[k].c)));
        return lipAt(fi) + nudge[k] + (nudge[k + 1] - nudge[k]) * w;
      },
      SEED = 1.7, // (the one number all of it has: see render/Lava.js `lavaBody`. The fall adds 37 times it to its own uv.x; so do the flows, below)
      S0 = 1, // (the fall's uv.y at the lip of the rock)
      F2 = { pos: [], run: [], uv: [], fq: [], idx: [] },
      TB = NC / NT, // (where the cliff ends and the brow begins)
      NTS = 40,
      NX = 18,
      FANW = 0.15, // (half the width a fan has spread to at the lip, as a part of the brow's length: they run into each other there)
      halfW = (t) => 0.85 + (t < TB ? 0 : Math.pow((t - TB) / (1 - TB), 0.75)) * st.length * FANW,
      // row `a` of a fan is this far from the cliff top to the lip (more of its length is spent on the brow, where it is looked at)
      tOf = (a) => (a < 12 ? (TB * a) / 12 : TB + ((1 - TB) * (a - 12)) / (NTS - 12)),
      // a fan at `t`: half its width each side, in stations (six metres each: a river on the cliff, a fan on the brow, and each
      // margin wanders on its own), how thick it is in the middle, and how flat-topped
      rowOf = (fan, t) => {
        const k = fan.k,
          spread = t < TB ? 0 : Math.pow((t - TB) / (1 - TB), 0.75),
          w0 = 0.85 + 0.2 * Math.sin(k * 2.3 + t * 9) + spread * st.length * FANW;
        return {
          wl: w0 * (1 + 0.2 * Math.sin(t * 19 + k * 3.1) + 0.1 * Math.sin(t * 47 + k)),
          wr: w0 * (1 + 0.2 * Math.sin(t * 23 + k * 1.7 + 2) + 0.1 * Math.sin(t * 53 + k * 5)),
          thick: t < TB ? 0.75 : 0.9 + 0.5 * Math.sin(Math.PI * Math.min(1, spread * 1.15)),
          pw: 0.6 - 0.34 * smoothstep((t - 0.8) / 0.2),
        };
      },
      // The points across a fan's row: [{ fi: the station it is at (may be a fraction), h: how far it stands off the rock, q: 0 at a
      // margin … 1 }]. On the cliff and the upper brow they are spread evenly from margin to margin. Down the last slope of the
      // brow (its last ten metres, `t` over 9/11, where the rock's lip wanders by a metre from one station to the next) they are
      // AT the stations of the rock, one each for eight either side of the fan's middle, and its two margins never more than a
      // station outside those (what that cuts off a wide fan is under its neighbour); above that slope they slide from the one
      // to the other. A fan whose points lay between stations cut the rock's corners, each fan different ones: where two fans
      // crossed, or a fan and the fall, the same plate was half a metre apart on the two, and one came through the other in
      // slivers.
      colsOf = (fan, t) => {
        const R = rowOf(fan, t),
          lo = fan.c - R.wl,
          hi = fan.c + R.wr,
          mid = Math.round(fan.c),
          // (…and wherever a margin has come within a station of an end of the brow, so that the lava's edge there, which goes
          //  into the rock between the last two stations, is the same line from one row to the next and not a row of teeth)
          m = Math.max(smoothstep((t - 0.76) / (9 / 11 - 0.76)), smoothstep(1.5 - lo), smoothstep(hi - (st.length - 2.5))),
          C = [];
        for (let b = 0; b <= NX; b++) {
          const x0 = (b / NX) * 2 - 1,
            even = fan.c + x0 * (x0 < 0 ? R.wl : R.wr),
            onSt = Math.max(lo, Math.min(hi, mid - NX / 2 + b)),
            fi = Math.max(0.5, Math.min(st.length - 1.5, m >= 1 ? onSt : even + (onSt - even) * m)),
            x = Math.max(-1, Math.min(1, (fi - fan.c) / (fi < fan.c ? R.wl : R.wr))),
            // (the two ends of the brow are margins too. The outermost fans were cut off square there, a wall of lava a metre
            //  high along the last station: now they go down into the rock over their last nine metres, as every margin does)
            end = Math.min(fi - 0.5, st.length - 1.5 - fi),
            sunk = Math.abs(x) > 0.99 || end < 1e-6;
          // a mound: thickest in the middle, down INTO the rock at its margins (nothing of it floats)
          C.push({
            fi,
            h: R.thick * Math.pow(Math.max(0, 1 - x * x), R.pw) * Math.pow(smoothstep(end / 1.5), 0.6) - (sunk ? 0.35 : 0),
            q: Math.min(1 - Math.abs(x), end / 2.5),
          });
        }
        return C;
      },
      // the uppermost fan at a station (or a fraction of one) at `t`: how far its top stands off the rock there, and its `q`
      topAt = (fi, t) => {
        const o = { h: -0.35, q: 0 };
        for (const fan of fans) {
          const C = colsOf(fan, t);
          for (let b = 0; b < NX; b++) {
            const A = C[b],
              B = C[b + 1];
            if (fi < A.fi || fi > B.fi) continue;
            // (at a point of the fan's own, the very number the fan's mesh has: the fall's first row is laid on those points)
            const w = B.fi > A.fi ? (fi - A.fi) / (B.fi - A.fi) : 0,
              h = fi === A.fi ? A.h : fi === B.fi ? B.h : A.h + (B.h - A.h) * w;
            if (h > o.h) {
              o.h = h;
              o.q = fi === A.fi ? A.q : fi === B.fi ? B.q : A.q + (B.q - A.q) * w;
            }
          }
        }
        return o;
      };
    if (spent()) yield;
    // THE FALL: the lip and what goes over it, one sheet, a column of it at every station the flows reach (the brow's first and last
    // stations have no lava: its two end columns are half a station in from them, where the outermost fans go into the rock).
    const S = { pos: [], nrm: [], uv: [], fq: [], idx: [] },
      NA = 4, // (pieces in the arc of the lip: ten degrees each)
      NR = 14, // (rows of the fall below it)
      NV = 1 + NA + NR,
      TURN = (22 * Math.PI) / 180, // (where the arc ends, as the angle of the way out of the body there: it leaves going down and out, 22° out of plumb)
      ROLL = S0 + 1.15 * (Math.atan2(2, 1) - TURN), // (the fall's uv.y where the arc ends: the arc of a body 0.9 m thick is that long)
      tLip = tOf(NTS);
    this.firefall = { feet: [], u0: f.u0, u1: f.u1 };
    const column = (fi) => {
      const K = rock(fi, tLip), // the rock's corner, and the way out of the rock there
        nh = Math.hypot(K.n.x, K.n.z) || 1,
        ax = K.n.x / nh, // (level, out over the lip)
        az = K.n.z / nh,
        top = topAt(fi, tLip),
        u = across(fi),
        put = (x, y, z, nx, ny, nz, v) => {
          S.pos.push(x, y, z);
          S.nrm.push(nx, ny, nz);
          S.uv.push(u, v);
          S.fq.push(top.q, SEED);
        };
      // the last row of the flow: the same point
      put(K.p.x + K.n.x * top.h, K.p.y + K.n.y * top.h, K.p.z + K.n.z * top.h, K.n.x, K.n.y, K.n.z, S0 - toLip(fi, tLip));
      // over the edge: an arc about a line a quarter of a metre inside the rock's corner
      const R = Math.max(0.12, top.h + 0.25),
        cx = K.p.x + K.n.x * (top.h - R),
        cy = K.p.y + K.n.y * (top.h - R),
        cz = K.p.z + K.n.z * (top.h - R),
        a0 = Math.atan2(K.n.y, nh);
      let ea = 0,
        ey = 0;
      for (let j = 1; j <= NA; j++) {
        const an = a0 + ((TURN - a0) * j) / NA,
          c = Math.cos(an),
          s = Math.sin(an);
        put(cx + ax * R * c, cy + R * s, cz + az * R * c, ax * c, s, az * c, S0 + ((ROLL - S0) * j) / NA);
        ea = (cx - K.p.x) * ax + (cz - K.p.z) * az + R * c; // (how far out from the rock's corner the arc ends, and how high)
        ey = cy + R * s;
      }
      // and down: the curve of a thing thrown from there at that slope (a parabola), to where the fall has always come down, 4.6 m
      // out from the lip (the show's fire at its foot is there)
      const H = Math.max(1, ey - 0.3),
        slope = Math.tan(TURN),
        want = Math.max(0.2, 4.6 - ea) / (2 * slope * H);
      let r0 = 0,
        r1 = 4;
      for (let k = 0; k < 40; k++) {
        const r = (r0 + r1) / 2;
        if (r * (Math.sqrt(1 + r * r) - r) < want) r0 = r;
        else r1 = r;
      }
      let path = 0,
        pa = ea,
        py = ey;
      for (let r = 1; r <= NR; r++) {
        const d = H * Math.pow(r / NR, 1.3),
          a = ea + 2 * slope * H * r0 * (Math.sqrt(d / H + r0 * r0) - r0),
          y = ey - d;
        path += Math.hypot(a - pa, y - py);
        pa = a;
        py = y;
        put(K.p.x + ax * a, y, K.p.z + az * a, ax, 0, az, ROLL + path);
      }
      return { x: K.p.x + ax * 4.6, y: 0.3, z: K.p.z + az * 4.6, w: 12, h: K.p.y - 0.4 };
    };
    st.forEach((s, i) => {
      const foot = column(i === 0 ? 0.5 : i === st.length - 1 ? st.length - 1.5 : i);
      if (i)
        for (let r = 0; r < NV - 1; r++) {
          const A = (i - 1) * NV + r,
            B = A + NV;
          S.idx.push(A, A + 1, B, A + 1, B + 1, B);
        }
      if (i % 4 === 2) this.firefall.feet.push(foot);
    });
    if (spent()) yield;
    // (its ropes and the gaps between them go down WITH it, `adv`: the owner, of the canyon's falls when theirs stood still: "it is
    //  not flowing down .. the lava parts phase in and out of existence". This one's stood still until now, with holes running
    //  down them. `part` 0.4 keeps it as full a sheet as it was then, and `skew` keeps it from thickening and thinning along its
    //  whole length at once: render/Lava.js says what each is and how its number was come by.)
    this.firefall.mesh = this._fallMesh(S, this._fallMat({ tear: 15, lip: 3, wobble: 0.2, roll: ROLL, adv: 1, open: 0.1, rind: true, skew: 0.08, part: 0.4 }));
    if (spent()) yield;
    // WHERE IT COMES FROM. (The owner, of the curtain alone: "I cannot see where it is coming from, should it not be pouring down the
    // top too, it kinda appears from nowhere"; and of the first answer, a flat sheet laid half a metre over the rock with five flat
    // ribbons ending square on it: "it is floating over the rock .. it has no thickness, lava is gloopy .. this is paper thin ..
    // a perfectly flat edge where the smaller lava falls come down .. needs some glowing rocks at the edges .. the flowing lava down
    // the different levels needs to be more continuous visually and have better texturing .. it looks all disconnected".)
    // So: FIVE FLOWS, each ONE body from the top of the cliff to the lip. It comes down the cliff as a river ten metres wide, and
    // where it reaches the brow it spreads into a fan that runs into its neighbours before the lip, so that the lip is fed along
    // its whole length and there is bare rock between the fans at the back. Each is a mound, not a sheet (over a metre thick in
    // the middle on the brow, its margins sunk into the rock), with lobed margins, and its pattern runs unbroken from top to lip
    // and over it (`lavaFlowMaterial`: plates of crust riding down on it, fire in the cracks, a black rind at its edges). Rocks
    // stand in its margins with the fire showing between them.
    if (spent()) yield;
    for (const fan of fans) {
      if (spent(SL[84])) yield;
      {
        // (it comes out of a mouth in the canyon wall, where the cliff goes into the land)
        const q = rock(fan.c, 0.05),
          s0 = st[Math.round(fan.c)];
        this.sc.add('lavamouth', q.p.x, q.p.y - 0.8, q.p.z, Math.atan2(s0.a.x, s0.a.z), 3.3);
      }
      if (spent()) yield;
      const base = F2.pos.length / 3,
        k = fan.k;
      for (let a = 0; a <= NTS + 1; a++) {
        if (spent(SL[71])) yield;
        const t = tOf(Math.min(a, NTS)),
          { wl, wr } = rowOf(fan, t);
        for (const c of colsOf(fan, t)) {
          const q = rock(c.fi, t),
            run = toLip(c.fi, t),
            u = across(c.fi);
          if (a <= NTS) {
            F2.pos.push(q.p.x + q.n.x * c.h, q.p.y + q.n.y * c.h, q.p.z + q.n.z * c.h);
            F2.uv.push(u + 37 * SEED, S0 - run);
          } else {
            // (the row after its last: from the lip down and back into the rock's corner, inside the body that goes over)
            const nh = Math.hypot(q.n.x, q.n.z) || 1,
              x = q.p.x - (q.n.x / nh) * 0.15,
              y = q.p.y - 0.2,
              z = q.p.z - (q.n.z / nh) * 0.15;
            F2.pos.push(x, y, z);
            F2.uv.push(u + 37 * SEED, S0 - run + Math.hypot(x - q.p.x - q.n.x * c.h, y - q.p.y - q.n.y * c.h, z - q.p.z - q.n.z * c.h));
          }
          F2.run.push(run);
          F2.fq.push(c.q, SEED);
        }
        if (a)
          for (let b = 0; b < NX; b++) {
            const A = base + (a - 1) * (NX + 1) + b,
              B = A + NX + 1;
            F2.idx.push(A, A + 1, B, A + 1, B + 1, B);
          }
        if (a > NTS) continue;
        // rocks in its margins, on the brow: every few metres, each side, some of them alight inside
        if (t > TB + 0.02 && a % 2 === 0)
          for (const sg of [-1, 1]) {
            const fi = fan.c + sg * (sg < 0 ? wl : wr) * 1.02;
            if (fi < 1 || fi > st.length - 2) continue;
            if (fans.some((o) => o !== fan && Math.abs(fi - o.c) < halfW(t) * 0.92)) continue; // (not where its neighbour has run over the place)
            const q = rock(fi, t);
            this.sc.add('emberrock', q.p.x, q.p.y - 0.2, q.p.z, (a * 2.4 + k + sg) % 6.283, 0.8 + ((a * 7 + k * 3) % 5) * 0.4);
          }
        // BOULDERS: on the cliff, half in it, beside each river; a big cluster each side where the river comes down on to the
        // brow; and along the fan's margins, every ten metres or so, standing in the edge of it
        {
          const hsh = (q) => {
              const v = Math.sin(q * 127.1 + k * 311.7 + a * 74.7) * 43758.5453;
              return v - Math.floor(v);
            },
            put = (fi, sc, sink) => {
              if (fi < 1 || fi > st.length - 2) return;
              if (fans.some((o) => o !== fan && Math.abs(fi - o.c) < halfW(t) * 0.92)) return;
              const q = rock(fi, t);
              this.sc.add('emberboulder', q.p.x, q.p.y - sink * sc, q.p.z, hsh(fi) * 6.283, sc, null, sc * (0.8 + hsh(fi + 3) * 0.5));
            };
          if (a === 3 || a === 7 || a === 10) put(fan.c + (a % 2 ? -1 : 1) * ((a % 2 ? wl : wr) + 0.25), 1.0 + hsh(1) * 0.7, 1.1);
          if (a === 12 || a === 13) for (const sg of [-1, 1]) put(fan.c + sg * ((sg < 0 ? wl : wr) + 0.35 + (a - 12) * 0.5), 1.5 + hsh(sg) * 0.9, 0.55);
          if (t > TB + 0.05 && a % 4 === 1)
            for (const sg of [-1, 1]) put(fan.c + sg * (sg < 0 ? wl : wr) * (1.04 + hsh(sg + 5) * 0.1), 0.8 + hsh(sg + 9) * 0.9, 0.5);
        }
      }
    }
    if (spent()) yield;
    // …and in the bare rock between one fan and the next at the back of the brow, where nothing runs: the biggest of them
    for (let k = 0; k + 1 < fans.length; k++) {
      if (spent(SL[78])) yield;
      const mid = (fans[k].c + fans[k + 1].c) / 2;
      for (const [df, t, sc] of [
        [0, TB + 0.05, 2.3],
        [-1.6, TB + 0.1, 1.6],
        [1.4, TB + 0.13, 1.9],
        [0.3, TB + 0.2, 1.4],
      ]) {
        if (spent(SL[77])) yield;
        const fi = mid + df;
        if (fans.some((o) => Math.abs(fi - o.c) < halfW(t) * 1.04)) continue;
        const q = rock(fi, t);
        this.sc.add('emberboulder', q.p.x, q.p.y - 0.5 * sc, q.p.z, (k * 2.1 + df) % 6.283, sc, null, sc * (0.85 + ((k + 2) % 3) * 0.2));
      }
    }
    // …and standing in the lake where the fall comes down, the fire going round them
    if (spent()) yield;
    for (let i = 0; i < this.firefall.feet.length; i++) {
      if (spent(SL[79])) yield;
      const ft = this.firefall.feet[i],
        s = st[Math.min(st.length - 1, i * 4 + 2)],
        sc = 1.3 + ((i * 7) % 5) * 0.3,
        d = i % 2 ? 7 + (i % 3) * 3 : -5.5,
        x = ft.x + s.a.x * d,
        z = ft.z + s.a.z * d;
      if (i % 3 === 2 || this.land.heightAt(x, z) > 0.4 || this.roadNear(x, -6, 12, z, 9)) continue;
      this.sc.add('emberboulder', x, -0.9 * sc, z, i * 1.9, sc, null, sc * (0.9 + (i % 4) * 0.15));
    }
    if (spent()) yield;
    {
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(F2.pos), 3));
      g.setAttribute('uv', new BufferAttribute(new Float32Array(F2.uv), 2));
      g.setAttribute('fq', new BufferAttribute(new Float32Array(F2.fq), 2));
      g.setIndex(F2.idx);
      g.computeVertexNormals();
      // (The flow's material reads only one thing from these: how steep it lies, which is how far its skin is torn. Over its last
      //  two and a half metres it is told it lies level, so that its skin is as closed where it reaches the lip as the fall's is
      //  where it leaves it (`open` 0.1 both: no line in its brightness there). And a point that is in no triangle with any
      //  area, as the points gathered at a margin can be, is given a way up: a normal of no length is not a number on the card.)
      ((N) => {
        for (let v = 0; v < N.count; v++) {
          const l = Math.hypot(N.getX(v), N.getY(v), N.getZ(v)),
            lvl = 1 - smoothstep(F2.run[v] / 2.5),
            x = l > 1e-6 ? (N.getX(v) / l) * (1 - lvl) : 0,
            y = l > 1e-6 ? Math.abs(N.getY(v) / l) * (1 - lvl) + lvl : 1,
            z = l > 1e-6 ? (N.getZ(v) / l) * (1 - lvl) : 0,
            n = Math.hypot(x, y, z) || 1;
          N.setXYZ(v, x / n, y / n, z / n);
        }
      })(g.attributes.normal);
      g.computeBoundingSphere();
      const uT = this._fallTime || (this._fallTime = { value: 0 });
      if (!this.timeUniforms.includes(uT)) this.timeUniforms.push(uT);
      const m = new Mesh(g, lavaFlowMaterial({ speed: 1 }, uT));
      // and the rock it runs over and beside is red hot: full under a flow, gone seven metres from its margin
      const K = geo.attributes.position.count / ALL.length,
        heat = new Float32Array(ALL.length * K),
        H0 = NE * K; // (the stations beyond the near end come first in it)
      for (let i = 0; i < st.length; i++) {
        if (spent(SL[76])) yield;
        for (let j = 0; j <= NT + 3; j++) {
          if (spent(SL[75])) yield;
          const t = Math.min(1, j / NT);
          let h = 0;
          for (const fan of fans) h = Math.max(h, Math.min(1, 1 - ((Math.abs(i - fan.c) - halfW(t)) * 6) / 10));
          heat[H0 + i * K + j] = Math.max(0, h) * (j > NT + 1 ? 0.25 + 0.5 * hsh(i, 60) : 1); // (the lip's own face: hot, but not evenly)
        }
        // (and the underside just inside the lip is lit by what goes down past it)
        for (let i = 0; i < st.length; i++) {
          if (spent(SL[83])) yield;
          // (a negative heat: not hot, but LIT by the lava, each facet by how it faces it. See heatGlow)
          const LIT = [0.9, 0.75, 0.58, 0.44, 0.33, 0.24, 0.12];
          for (let j = 0; j < LIT.length; j++) heat[H0 + i * K + NT + 4 + j] = -LIT[j] * (0.35 + 0.65 * st[i].e);
        }
      }
      geo.setAttribute('heat', new BufferAttribute(heat, 1));
      m.name = 'lava running over the Firefall';
      m.userData.liquid = true;
      m.matrixAutoUpdate = false;
      this.group.add(m);
    }
    if (spent()) yield;
    // THE WAY FROM THE CAULDRON TO THE FIREFALL (round 12, the owner's GPU review, DEEPS-G11: "a long canyon with nothing near the
    // road: plain smooth dark walls and no props for about 600 m"). What is here, and why: the lake the road has just crossed
    // reaches up this canyon either side of it, and what stands in a lake of fire is what it has not melted yet: boulders of the
    // wall that fell in, alight inside where the fire has got into their cracks, along both shores at a few metres to twenty from
    // the kerb; and the people who live off the fire work its walls here as everywhere, with a hoist on the wall every so often.
    {
      const cau = this.feature('The Cauldron'),
        r2 = makeRng(4242),
        ds = this.track.ds;
      if (cau)
        for (let u = cau.u1 + 30 / ds, k = 0; u < f.u0 - 40 / ds; u += (16 + r2() * 14) / ds, k++) {
          if (spent(SL[79])) yield;
          const fr = this.frame(Math.round(u)),
            R = new Vector3(fr.r.x, 0, fr.r.z).normalize();
          for (const side of [-1, 1]) {
            if (r2() < 0.4) continue;
            const d = fr.hw + 5 + r2() * 16,
              x = fr.p.x + R.x * side * d,
              z = fr.p.z + R.z * side * d,
              gy = this.land.heightAt(x, z),
              s0 = 0.8 + r2() * 1.3;
            if (gy > fr.p.y + 3 || this.roadNear(x, fr.p.y - 8, fr.p.y + 14, z, 3 + s0 * 2)) continue;
            this.sc.add('emberboulder', x, gy < 0.5 ? -0.9 * s0 : gy - 0.5 * s0, z, r2() * 6.283, s0, null, s0 * (0.8 + r2() * 0.4));
          }
          if (k % 3 === 1) {
            const p = this._onWall(Math.round(u), k % 6 === 1 ? 1 : -1, 26);
            if (p) this.sc.add('hoist', p.x, p.y, p.z, p.ry, 1);
          }
        }
    }
    if (spent()) yield;
    yield;
  }

  // ── 6 · THE BAZAAR ────────────────────────────────────────────────────
  // Four terraces of shops stand in the road (the layout's BAZAAR table says where: the same numbers a car is stopped by), and each
  // is one wall lofted along the road's own curve, a different house every ten metres. What makes them shops is hung on that wall.
  *_bazaar() {
    const sc = this.sc.group('bazaar'),
      rng = makeRng(77),
      t = this.track,
      Z = BAZAAR,
      baz = this.feature('The Bazaar'),
      ds = t.ds,
      UPV = new Vector3(0, 1, 0);
    if (spent()) yield;
    const at = (s, lat, up = 0) => {
      const f = this.frame(baz.u0 + s / ds),
        R = new Vector3(f.r.x, 0, f.r.z).normalize(),
        T = new Vector3(f.t.x, 0, f.t.z).normalize();
      return { f, R, T, p: new Vector3(f.p.x + R.x * lat, f.p.y + up, f.p.z + R.z * lat) };
    };
    if (spent()) yield;
    const NEG = (v) => v.clone().negate();
    if (spent()) yield;
    let shop = 0;
    // (a terrace does not stop at a flat wall: it comes round in a drum, which is the shape a car is turned by at the end of a wall)
    const DRUM = [
      [0.985, 0.17],
      [0.9, 0.44],
      [0.71, 0.71],
      [0.44, 0.9],
      [0.17, 0.985],
    ];
    // EVERY BUILDING IS A CHAIN from the layout (BAZAAR.chains): where its middle is across the road and half how thick it is, all the
    // way along it. It bends with its street and swells and thins as the streets either side of it come and go; the wall is lofted
    // along it, and what hangs on a wall lies along THAT wall (`face`), not along the road.
    for (const c of Z.chains) {
      if (spent(SL[31])) yield;
      const roof = c.kind === 'roof',
        s0 = c.s0,
        s1 = c.s1,
        cen = (q) => c.cen(q),
        wid = (q) => Math.max(0.4, c.half(q) - SHELF),
        n = Math.max(1, Math.round((s1 - s0) / 10)),
        len = (s1 - s0) / n,
        st = [],
        H = [],
        C = [],
        WI = []; // (which wash each house is: the render that comes away from it is that colour)
      // which way a face runs at s (`sg`: which face), and the way out of it
      const face = (q, sg) => {
        const a = at(q - 1.5, cen(q - 1.5) + sg * wid(q - 1.5)).p,
          b = at(q + 1.5, cen(q + 1.5) + sg * wid(q + 1.5)).p,
          X = b.sub(a).setY(0).normalize();
        if (sg < 0) X.negate();
        return { X, Zv: new Vector3().crossVectors(X, UPV) };
      };
      // is that face on a street (or is there another house against it, or the canyon wall)?
      // (THE STRAIGHT TERRACE'S OWN RULE: a strip of ground beside it too thin to build on (under seven metres: layouts/deeps.js)
      //  is not street and has no house on it, so the terrace's wall there was taken for a party wall and left with nothing on
      //  it, fifty metres of it in plain sight of the road. The owner: "this weirdly bare section of wall". Its face is shut
      //  only where another building really stands against it, or the canyon does.)
      const against = (q, lat) =>
        Math.abs(lat) > Z.hw ||
        Z.chains.some(
          (d) =>
            d !== c &&
            q >= d.s0 - 2 &&
            q <= d.s1 + 2 &&
            Math.abs(d.cen(Math.max(d.s0, Math.min(d.s1, q))) - lat) < d.half(Math.max(d.s0, Math.min(d.s1, q))) + 0.5,
        );
      const open = (q, sg) => Z.free(q, cen(q) + sg * (c.half(q) + 2)) || (roof && !against(q, cen(q) + sg * (c.half(q) + 2)));
      for (let i = 0; i < n; i++) {
        if (spent(SL[28])) yield;
        // (the straight terrace is one height, a metre under its roof; what stands against it stands over it; the rest as they please)
        H.push(roof ? Z.deck - 1.15 : c.kind === 'side' ? Z.deck + 1.7 + (((shop + i) * 7) % 4) * 0.8 : 6.4 + (((shop + i) * 7) % 5) * 1.15);
        WI.push(((shop + i) * 5 + (cen(s0) > 0 ? 2 : 0)) % WASH.length);
        C.push(lin(WASH[WI[i]]));
      }
      const push = (q, i, cap, w = 1) => {
        const qq = Math.max(s0, Math.min(s1, q)),
          o = at(q, cen(qq));
        st.push({
          p: o.p,
          a: o.R,
          b: UPV,
          h: H[i],
          c: C[i],
          acc: lin(BRIGHT[(shop + i * 3 + (cen(s0) > 0 ? 1 : 4)) % BRIGHT.length]),
          cap,
          W: wid(qq) * w,
          j: 0.62 + 0.75 * fbm3(o.p.x * 0.21, o.p.z * 0.21, 3.3, 2), // (the render is not one even wash: weathered lighter and darker along it)
        });
      };
      const W0 = wid(s0),
        W1 = wid(s1);
      push(s0 - W0, 0, true, 0.03);
      for (const [d, w] of DRUM) {
        if (spent(SL[58])) yield;
        push(s0 - W0 * d, 0, false, w);
      }
      for (let i = 0; i < n; i++) {
        if (spent(SL[29])) yield;
        for (let k = 0; k <= 2; k++) push(s0 + (i + k / 2) * len, i, false); // (five metres apart: enough to follow a street that bends at a radius of 130)
      }
      for (const [d, w] of [...DRUM].reverse()) {
        if (spent(SL[59])) yield;
        push(s1 + W1 * d, n - 1, false, w);
      }
      push(s1 + W1, n - 1, true, 0.03);
      // (the wall is not a blank: a plinth standing proud of it, the wash of the ground floor, a band of the house's own colour, a paler
      //  upper storey, and a parapet that oversails. All of it is the same one skin, so none of it is another thing to draw.)
      // (round 12, DEEPS-G1, the owner's GPU review: from the seat the wall at arm's length was "a flat orange plank wall", flat colour
      //  with no relief. The skin now says what it is made of (`aSurf`, render/SurfaceTex.js: it had none, and was drawn as smooth
      //  paint): a plinth of coursed stone, its head weathered off; the render above it trowelled and cracked, dirtied up from the
      //  street and streaked down from the parapet, and lighter and darker along the wall where it has weathered (`j`); a string
      //  course of the house's colour standing out 12 cm with a drip under it and its top sloped to shed the water.)
      const SA = [],
        PL = 9, // (plaster)
        MA = 5; // (masonry)
      const geo = yield* this._loftSteps(st, (i, q) => {
        const cc = q.c,
          j = q.j,
          Wd = q.W,
          h = q.cap ? 0 : q.h,
          sc = (c, k) => [c[0] * k * j, c[1] * k * j, c[2] * k * j],
          foot = [0.2 * j, 0.17 * j, 0.16 * j],
          head = [0.27 * j, 0.23 * j, 0.21 * j],
          up = [Math.min(1, cc[0] * 1.12 + 0.04), Math.min(1, cc[1] * 1.1 + 0.04), Math.min(1, cc[2] * 1.1 + 0.04)],
          trim = [cc[0] * 0.44, cc[1] * 0.4, cc[2] * 0.46],
          r = [cc[0] * 0.5, cc[1] * 0.46, cc[2] * 0.5],
          a = q.acc,
          a2 = [a[0] * 0.8, a[1] * 0.8, a[2] * 0.8],
          y = (v) => Math.min(h, v),
          side = (k) => [
            [k * (Wd + 0.04), 0, ...foot, MA],
            [k * (Wd + 0.04), y(0.56), ...foot, MA],
            [k * (Wd + 0.04), y(0.56), ...head, MA],
            [k * Wd, y(0.64), ...head, MA],
            [k * Wd, y(0.64), ...sc(cc, 0.72), PL],
            [k * Wd, y(2.0), ...sc(cc, 0.94), PL],
            [k * Wd, y(3.8), ...sc(cc, 1.0), PL],
            [k * (Wd + 0.12), y(3.84), ...a2, PL],
            [k * (Wd + 0.12), y(4.06), ...a, PL],
            [k * Wd, y(4.16), ...a2, PL],
            [k * Wd, y(4.16), ...sc(up, 0.9), PL],
            [k * Wd, y(Math.max(4.2, h - 1.6)), ...sc(up, 1.0), PL],
            [k * Wd, y(h - 0.34), ...sc(up, 0.8), PL],
            [k * (Wd + 0.2), y(h - 0.3), ...trim, PL],
            [k * (Wd + 0.2), h, ...trim, PL],
          ];
        const rows = [...side(-1), [-(Wd + 0.2), h, ...r, PL], [Wd + 0.2, h, ...r, PL], ...side(1).reverse()];
        for (const w of rows) SA.push(w[5]);
        return rows;
      });
      geo.setAttribute('aSurf', new BufferAttribute(new Uint8Array(SA), 1));
      const mesh = new Mesh(geo, this.propMat);
      mesh.matrixAutoUpdate = false;
      mesh.receiveShadow = true;
      mesh.name = 'terrace';
      this.group.add(mesh);
      // the fronts: two bays to a house on each face of it that is on a street, and over some of them a shade, a sign, both or neither
      for (let i = 0; i < n; i++) {
        if (spent(SL[30])) yield;
        const sm = s0 + (i + 0.5) * len;
        for (const sg of [-1, 1]) {
          if (!open(sm, sg) || wid(sm) < 1.6) continue;
          const hung = []; // (what each bay hangs over its front: a shade, a sign or nothing. The window over it keeps clear of it)
          for (const k of [0.27, 0.74]) {
            const sq = s0 + (i + k) * len,
              q = at(sq, cen(sq) + sg * (wid(sq) + 0.02)),
              { X, Zv } = face(sq, sg),
              pick = rng();
            // (the tint is the house's paint: the market's colours washed pale, so stone stays stone and a door stays a door under it)
            sc.addBasis(
              pick < 0.4 ? 'front_arch' : pick < 0.75 ? 'front_shutter' : 'front_round',
              q.p.x,
              q.p.y,
              q.p.z,
              X,
              UPV,
              Zv,
              1,
              1,
              1,
              pale(rng.pick(BRIGHT)),
            );
            let hang = null;
            if (rng() < 0.5) {
              sc.addBasis('shade', q.p.x, q.p.y, q.p.z, X, UPV, Zv, 1, 1, 1, rng.pick(BRIGHT));
              hang = 'shade';
            } else if (rng() < 0.62) {
              const sk = roof ? ((rng() * 2) | 0) * 2 : (rng() * 4) | 0;
              // (not over a shutter: it is propped open out to two metres at the height a sign hangs, and the board went through
              //  it. tools/clash-audit.mjs, "front_shutter in sign_", forty of them)
              if (!(pick >= 0.4 && pick < 0.75)) {
                sc.addBasis('sign_' + sk, q.p.x, q.p.y + (roof ? 4.25 : H[i] - 2.2), q.p.z, X, UPV, Zv, 1, 1, 1);
                hang = 'sign';
              }
            }
            hung.push(hang);
          }
          for (const [kb, k] of [0, 0.5].entries()) {
            const sq = s0 + (i + k) * len,
              q = at(sq, cen(sq) + sg * (wid(sq) + 0.02)),
              { X, Zv } = face(sq, sg);
            sc.addBasis('pilaster', q.p.x, q.p.y, q.p.z, X, UPV, Zv, 1, H[i] - 0.3, 1, k ? null : rng.pick(BRIGHT));
            const sm2 = s0 + (i + k + 0.25) * len,
              m = at(sm2, cen(sm2) + sg * (wid(sm2) + 0.02), H[i]),
              f2 = face(sm2, sg);
            sc.addBasis('cornice', m.p.x, m.p.y, m.p.z, f2.X, UPV, f2.Zv, len / 10, 1, 1);
            // THE UPPER STOREY (round 12, DEEPS-G1): a window, or a balcony, over a front, never in what hangs on it: over a shade
            // the window stands clear of its batten and eyes (5.66 to 6.9 m), a sign's plate and arm are where a window would be
            // and it has none; and it is always clear of the cornice. Where the render has come away, the stone shows.
            const top = H[i] - 0.82,
              y0 = hung[kb] === 'shade' ? 6.0 : 5.5,
              lo = hung[kb] === 'shade' ? 6.0 : 4.4;
            let win = false;
            if (!roof && hung[kb] !== 'sign' && rng() < 0.85) {
              if (hung[kb] !== 'shade' && H[i] > 9 && rng() < 0.35) {
                sc.addBasis('balcony', m.p.x, m.p.y - H[i] + 5.5, m.p.z, f2.X, UPV, f2.Zv, 1, 1, 1, pale(rng.pick(BRIGHT)));
                win = true;
              } else {
                const yw = Math.min(y0, top - 2.36);
                if (yw >= lo) {
                  sc.addBasis('upwin', m.p.x, m.p.y - H[i] + yw, m.p.z, f2.X, UPV, f2.Zv, 1, 1, 1, pale(rng.pick(BRIGHT)));
                  win = true;
                }
              }
            }
            if (H[i] > 5.6 && rng() < (win ? 0.4 : 0.6)) {
              const off = win ? (rng() < 0.5 ? -1.75 : 1.75) : (rng() - 0.5) * 2.4,
                sw = sm2 + off,
                ww = at(sw, cen(sw) + sg * (wid(sw) + 0.0), 4.72 + rng() * 0.12),
                f3 = face(sw, sg),
                ks = 0.6 + rng() * 0.35;
              sc.addBasis('wallwear_' + ((rng() * 2) | 0), ww.p.x, ww.p.y, ww.p.z, f3.X, UPV, f3.Zv, ks, ks, 1, WASH[WI[i]]);
            }
          }
          // what lives on it: the creeper down the wall here and there, a lamp bracket at some of the pilasters
          if (rng() < 0.34) {
            const sq = s0 + (i + 0.2 + rng() * 0.6) * len - 2.1 * sg, // (the vine is built 2.1 m along from its origin: see it)
              q = at(sq, cen(sq) + sg * (wid(sq) + 0.03), H[i]),
              f2 = face(sq, sg);
            sc.addBasis('vine', q.p.x, q.p.y, q.p.z, f2.X, UPV, f2.Zv, 0.8 + rng() * 0.5, 0.8 + rng() * 0.7, 1);
          }
          if (rng() < 0.4) {
            const sq = s0 + (i + (rng() < 0.5 ? 0 : 0.5)) * len + 0.5,
              q = at(sq, cen(sq) + sg * (wid(sq) + 0.03), 4.5),
              f2 = face(sq, sg);
            sc.addBasis('lantern', q.p.x, q.p.y, q.p.z, f2.X, UPV, f2.Zv, 1, 1, 1);
          }
          if (!roof && rng() < 0.3) {
            const sq = s0 + (i + 0.2 + rng() * 0.6) * len,
              q = at(sq, cen(sq) + sg * (wid(sq) - 0.2), H[i]),
              f2 = face(sq, sg);
            sc.addBasis('planter', q.p.x, q.p.y, q.p.z, f2.X, UPV, f2.Zv, 1, 1, 1);
          }
        }
        // on the roofs nobody drives over: domes, wind towers, tanks, dishes, chimneys, the masts that make the water. A wide block
        // has a row of them across it, not one
        if (!roof) {
          const w = wid(sm);
          // (and no two of them in each other: a dish stood in a dome, a dome in a dome, a chimney in a dome, a condenser's stays in
          //  a dish. tools/clash-audit.mjs. Each takes its room on the roof, `onRoof`, and what would be in another's is left out.)
          const onRoof = (x, y, z, r) => {
            const T = this._roofTaken || (this._roofTaken = []);
            if (T.some((o) => Math.abs(o.y - y) < 6 && Math.hypot(o.x - x, o.z - z) < o.r + r)) return false;
            T.push({ x, y, z, r });
            return true;
          };
          for (let a = -Math.max(0, w - 3.4); a <= Math.max(0, w - 3.4) + 0.01; a += 8.5) {
            const q = at(sm + (rng() - 0.5) * len * 0.5, cen(sm) + a + (w > 5 ? (rng() - 0.5) * 3 : 0), H[i]),
              pick = rng(),
              ry = Math.atan2(q.T.x, q.T.z) + ((rng() * 4) | 0) * 1.5708;
            // (beside the roof walk: a chimney at most, and that well back from the edge. Nothing may lean over the roofs.)
            const near = c.kind === 'side' && Math.abs(cen(sm) + a - Z.roofLat) < Z.roofHw + 6.5;
            if (w < 2.4 || near) {
              if (pick < 0.4 && (!near || Math.abs(cen(sm) + a - Z.roofLat) > Z.roofHw + 2.2)) {
                const cy = rng() * 6.283,
                  cs = 0.9 + rng() * 0.4;
                if (onRoof(q.p.x, q.p.y, q.p.z, 0.7 * cs)) sc.add('chimney', q.p.x, q.p.y, q.p.z, cy, cs);
              }
              continue;
            }
            if (pick < 0.17) {
              const gs = 0.8 + rng() * 0.7,
                gc = rng.pick(GEODE);
              if (onRoof(q.p.x, q.p.y, q.p.z, 2.4 * gs)) sc.add('geodecrown', q.p.x, q.p.y - 0.3, q.p.z, ry, gs, gc);
            } else if (pick < 0.3) {
              const ds = Math.min(1.5, w / 3.6),
                dc = rng.pick(BRIGHT);
              if (onRoof(q.p.x, q.p.y, q.p.z, 3.5 * ds)) sc.add('roofdome', q.p.x, q.p.y, q.p.z, ry, ds, dc);
            } else if (pick < 0.5) {
              const cc = rng.pick(WASH);
              if (onRoof(q.p.x, q.p.y, q.p.z, 1.9)) sc.add('catcher', q.p.x, q.p.y, q.p.z, ry, 0.9, cc);
            } else if (pick < 0.68) {
              const tc = rng.pick(BRIGHT);
              if (onRoof(q.p.x, q.p.y, q.p.z, 3.0)) sc.add('rooftank', q.p.x, q.p.y, q.p.z, ry, 1, tc);
            } else if (pick < 0.8) {
              if (onRoof(q.p.x, q.p.y, q.p.z, 3.4)) sc.add('condenser', q.p.x, q.p.y, q.p.z, ry, 0.9);
            } else if (pick < 0.92) {
              const cy = rng() * 6.283,
                cs = 0.9 + rng() * 0.4;
              if (onRoof(q.p.x, q.p.y, q.p.z, 0.7 * cs)) sc.add('chimney', q.p.x, q.p.y, q.p.z, cy, cs);
            }
            if (pick > 0.6 && w > 4) {
              const dy = rng() * 6.283;
              if (onRoof(q.p.x - q.T.x * 2.6, q.p.y, q.p.z - q.T.z * 2.6, 2.1)) sc.add('dish', q.p.x - q.T.x * 2.6, q.p.y, q.p.z - q.T.z * 2.6, dy, 1);
            }
          }
        }
      }
      // the ends: a door at the nose of each drum, slits of light round it and, where nobody drives over it, a dome on top
      for (const [se, i, dir] of [
        [s0, 0, -1],
        [s1, n - 1, 1],
      ]) {
        if (spent(SL[60])) yield;
        const w = wid(se);
        if (w < 2.6 || (roof && (se <= Z.ramp[1] + 1 || se >= Z.roofEnd - 1))) continue; // (a point, not a drum; or a ramp comes up to this end)
        // (a big drum has the same door, on its nose: the door does not grow with the house)
        const k = Math.min(w, 6) / 3.85,
          q = at(se + dir * (w - Math.min(w, 6)), cen(se)),
          X = dir < 0 ? q.R : NEG(q.R),
          Zv = dir < 0 ? NEG(q.T) : q.T;
        sc.addBasis('apse', q.p.x, q.p.y, q.p.z, X, UPV, Zv, k, 1, k, pale(rng.pick(BRIGHT)));
        if (!roof && c.kind !== 'side') {
          const o = at(se, cen(se), H[i]),
            oy = rng() * 6.283,
            os = Math.min(2.4, w / 4.2), // (its drum's foot well inside the walls: at w / 3.6 it stood out over the fronts' pilasters, cornices and signs)
            oc = rng.pick(BRIGHT),
            T = this._roofTaken || (this._roofTaken = []);
          // (the big dome on the end of a drum has the end to itself: what stood in its way on the roof is taken off)
          const R = 3.5 * os + 3.4;
          for (let j = T.length - 1; j >= 0; j--) if (Math.abs(T[j].y - o.p.y) < 6 && Math.hypot(T[j].x - o.p.x, T[j].z - o.p.z) < R) T.splice(j, 1);
          T.push({ x: o.p.x, y: o.p.y, z: o.p.z, r: 3.5 * os });
          this._removeNear3(/^(chimney|geodecrown|catcher|rooftank|condenser|dish|roofdome)$/, o.p.x, o.p.y, o.p.z, R, 4);
          // (nor a shop's sign hung on the front just under it, whose board stood up into the drum: tools/clash-audit.mjs, 'roofdome in
          //  sign_', six. The sign goes, not the dome: the end of a drum is the dome's)
          this._removeNear3(/^sign_\d$/, o.p.x, o.p.y - 2.2, o.p.z, 3.5 * os + 2.5, 3.5);
          sc.add('roofdome', o.p.x, o.p.y, o.p.z, oy, os, oc);
        }
      }
      shop += n;
      yield;
    }
    // NOTHING HUNG ON A FRONT STANDS UP INTO A DOME OVER IT (tools/clash-audit.mjs: 'roofdome in sign_', 'roofdome in shade'): a dome
    // on a roof is the roof's; a sign or a shade on the front under its drum is taken off.
    {
      const domes = [];
      for (const b of this.sc.batches.values())
        if (b.prop === 'roofdome')
          for (let i = 0; i < b.mats.length; i += 16)
            domes.push([b.mats[i + 12], b.mats[i + 13], b.mats[i + 14], 3.5 * Math.hypot(b.mats[i], b.mats[i + 1], b.mats[i + 2])]);
      for (const [key, b] of this.sc.batches) {
        if (!/^(sign_\d|shade)$/.test(b.prop)) continue;
        const top = b.prop === 'shade' ? 7.0 : 4.5,
          mats = [],
          cols = [];
        for (let i = 0; i < b.mats.length; i += 16) {
          const x = b.mats[i + 12],
            y = b.mats[i + 13],
            z = b.mats[i + 14];
          if (domes.some((d) => d[1] > y - 1 && d[1] < y + top && Math.hypot(d[0] - x, d[2] - z) < d[3] + 3.2)) {
            this.sc.count--;
            continue;
          }
          for (let k = 0; k < 16; k++) mats.push(b.mats[i + k]);
          const c0 = (i / 16) * 3;
          cols.push(b.cols[c0], b.cols[c0 + 1], b.cols[c0 + 2]);
        }
        b.mats = mats;
        b.cols = cols;
        if (!mats.length) this.sc.batches.delete(key);
      }
    }
    if (spent()) yield;
    // the air over the market is a road too: where the freight sleds cross it (the show flies them: shows/deeps.js). Each lane is from
    // over one wall to over the other, well clear of every dome and wind tower, and dips towards the middle
    if (spent()) yield;
    this.lanes = [];
    for (const [k, sL] of [110, 240, 370, 500, 630].entries()) {
      if (spent(SL[61])) yield;
      const dir = k % 2 ? 1 : -1,
        a = at(sL - 50, -dir * (Z.hw + 26), 46),
        m = at(sL, 0, 26 + (k % 3) * 2),
        b = at(sL + 50, dir * (Z.hw + 26), 46);
      this.lanes.push({ a: a.p, m: m.p, b: b.p, u: baz.u0 + sL / ds });
    }
    // THE ROOFS. The Rooftops is not drawn as a road (`hidden`): it is the roof of the straight terrace, and this is that roof. A slab
    // along the whole of it, up the lean-to at one end and down the one at the other, TILED: a course of tiles every metre, each
    // course lapped over the one below it, a different clay for every house it covers. No line down the middle of a roof.
    if (spent()) yield;
    const rf = t.routes.find((r) => r.fall);
    if (spent()) yield;
    if (rf) {
      const ROOFS = [0xb4553e, 0xc8704a, 0x9c4a48, 0x7d5a8c, 0xb96a3c, 0x3d8088, 0xc09050, 0xa85a50].map(lin),
        hwR = Z.roofHw,
        st = [];
      for (let j = 0; j < rf.count - 1; j += 0.5) {
        if (spent()) yield;
        const f0 = frameOn(rf, j),
          f1 = frameOn(rf, j + 0.5),
          sA = (rf.toMain(j) - baz.u0) * ds,
          lift = f0.p.y - this.frame(rf.toMain(j)).p.y;
        if (lift < 0.02) continue;
        const k = Math.round(j * 2),
          base = ROOFS[Math.floor(sA / 10) % ROOFS.length],
          sh = k % 2 ? 0.8 : 1,
          col = [base[0] * sh, base[1] * sh, base[2] * sh],
          a = new Vector3(f0.r.x, 0, f0.r.z).normalize();
        // (each course: its head a hand's breadth proud, its tail down on the next)
        st.push({ p: f0.p, a, b: UPV, up: 0.09, col, lift });
        st.push({ p: f1.p, a, b: UPV, up: 0.01, col, lift });
      }
      if (st.length > 4) {
        const TIMBER = lin(0x3a2620),
          UNDER = lin(0x241a1e);
        const g = yield* this._loftSteps(st, (i, q) => {
          const y = q.up,
            c = q.col,
            pale = [Math.min(1, c[0] * 1.25), Math.min(1, c[1] * 1.2), Math.min(1, c[2] * 1.2)],
            dn = -Math.min(1.15, q.lift);
          return [
            [-(hwR + 0.3), dn, ...TIMBER],
            [-(hwR + 0.3), y - 0.16, ...TIMBER],
            [-(hwR + 0.3), y - 0.16, ...pale],
            [-(hwR - 0.3), y + 0.05, ...pale],
            [-(hwR - 0.3), y, ...c],
            [hwR - 0.3, y, ...c],
            [hwR - 0.3, y + 0.05, ...pale],
            [hwR + 0.3, y - 0.16, ...pale],
            [hwR + 0.3, y - 0.16, ...TIMBER],
            [hwR + 0.3, dn, ...TIMBER],
            [hwR + 0.3, dn, ...UNDER],
            [-(hwR + 0.3), dn, ...UNDER],
          ];
        });
        const m = new Mesh(g, this.propMat);
        m.matrixAutoUpdate = false;
        m.receiveShadow = true;
        m.name = 'roof';
        this.group.add(m);
      }
      yield;
      // (NO GRILLES ON THE ROOF'S BOOST PADS. There was a row of the town's lifter grilles let into the tiles along every strip,
      //  dark iron with a little blue in it, over the pad's own light. The owner: "the boost pads on the roofs don't look like
      //  boost pads? ... boost pads are a gamy thing and should be neon holograms not mechanical or inconsistent". A pad is the
      //  same light on every road of every circuit, and nothing is built on one.)
      yield;
      // THE TWO ENDS ARE BUILDINGS. (The owner: "the ramp should appear to be a intentional part of the buildings", "it should look
      // like a roof, also be a more extreme angle".) Each is the last house of the terrace: a lean-to, its walls the terrace's own
      // (the same foot, wash and band, a pilaster at each corner, a shut door where the wall is tall enough), its roof the tiles
      // above, coming down to the street at the pitch of a roof.
      const W = Z.roofHw - SHELF;
      for (const [sa, sb] of [
        [Z.ramp[0], Z.ramp[1]],
        [Z.roofEnd, Z.roofEnd + Z.down],
      ]) {
        if (spent(SL[34])) yield;
        const st2 = [];
        for (let j = 0; j < rf.count; j += 0.5) {
          if (spent(SL[33])) yield;
          const sq = (rf.toMain(j) - baz.u0) * ds;
          if (sq < sa - 0.3 || sq > sb + 0.3) continue;
          const f = frameOn(rf, j),
            lift = f.p.y - this.frame(rf.toMain(j)).p.y;
          if (lift < 0.5) continue;
          st2.push({ p: f.p, a: new Vector3(f.r.x, 0, f.r.z).normalize(), b: UPV, lift, s: sq });
        }
        if (st2.length < 3) continue;
        const c = lin(WASH[1]),
          d = [c[0] * 0.3, c[1] * 0.26, c[2] * 0.3],
          acc = lin(BRIGHT[2]);
        const g = yield* this._loftSteps(st2, (i, q) => {
          const top = -Math.min(q.lift, 1.1),
            y0 = -q.lift,
            y1 = Math.min(top, y0 + 0.55),
            y2 = Math.max(y1, top - 0.45),
            side = (k) => [
              [k * (W + 0.12), y0, ...d],
              [k * (W + 0.12), y1, ...d],
              [k * W, y1, ...c],
              [k * W, y2, ...c],
              [k * W, y2, ...acc],
              [k * W, top, ...acc],
            ];
          return [...side(-1), ...side(1).reverse()];
        });
        const m = new Mesh(g, this.propMat);
        m.matrixAutoUpdate = false;
        m.name = 'ramp';
        this.group.add(m);
        for (const q of [st2[Math.floor(st2.length * 0.5)], st2[Math.floor(st2.length * 0.82)]]) {
          if (spent(SL[66])) yield;
          const wall = q.lift - 1.1;
          for (const k of [-1, 1]) {
            const p0 = at(q.s, Z.roofLat + k * (W + 0.02)),
              X = k > 0 ? p0.T : NEG(p0.T),
              Zv = k > 0 ? p0.R : NEG(p0.R);
            if (wall > 1.2) sc.addBasis('pilaster', p0.p.x, p0.p.y, p0.p.z, X, UPV, Zv, 1, wall - 0.3, 1, BRIGHT[2]);
          }
        }
        {
          // (one shut door, in the tall end of each flank)
          const q = st2[Math.floor(st2.length * (sa === Z.ramp[0] ? 0.92 : 0.08))],
            f = Math.min(1, (q.lift - 1.6) / 3.9);
          if (f > 0.5)
            for (const k of [-1, 1]) {
              if (spent(SL[67])) yield;
              const p0 = at(q.s, Z.roofLat + k * (W + 0.02));
              sc.addBasis('blindarch', p0.p.x, p0.p.y, p0.p.z, k > 0 ? p0.T : NEG(p0.T), UPV, k > 0 ? p0.R : NEG(p0.R), f, f, 1, BRIGHT[5]);
            }
        }
      }
      // WHERE A STREET GOES UNDER: the terrace stops either side of it (cut on the skew, as the street cuts it) and the roof goes
      // over on a beam: a rib under each edge of the roof from one stump of terrace to the other
      const roofs = Z.chains.filter((c) => c.kind === 'roof').sort((a, b) => a.s0 - b.s0);
      for (let i = 1; i < roofs.length; i++) {
        if (spent()) yield;
        const g0 = roofs[i - 1].s1 - 2,
          g1 = roofs[i].s0 + 2,
          st3 = [],
          STONE = lin(0xd8b8a8),
          STONE2 = lin(0x8a6a70);
        for (let q = g0; q <= g1 + 0.01; q += (g1 - g0) / 18) {
          if (spent(SL[68])) yield;
          const o = at(q, Z.roofLat),
            x = ((q - g0) / (g1 - g0)) * 2 - 1;
          // (A BEAM, with a haunch against each stump: the underside is at its full height for all but the last three metres at
          //  each end. It was an arch sprung from the street at both ends, and a street goes under on the skew: it passes
          //  each edge of the roof AT one end of the gap, which is where an arch is lowest, so the way through was a wall with
          //  a crack under it. The owner: "if you take left path through market (not roof) there is geometry blocking the
          //  exit at end".)
          // (AND NOW NO HAUNCH EITHER. The owner, with stills of a lone curved fin of stone standing in the street: "there is
          //  invisible arches in the market ... this arch is just in the way of driving and should not be here". The beam is
          //  0.9 m deep and hidden behind the roof's fascia from most of the street, so all that was seen of it was its two
          //  haunches, which came down to the road as slivers, in the way through. A plain girder from stump to stump.)
          void x;
          st3.push({ p: o.p, a: o.R, b: UPV, soffit: Z.deck - 2.0 });
        }
        const g = yield* this._loftSteps(st3, (j, q) => [
          [-(W + 0.1), q.soffit, ...STONE2],
          [-(W + 0.1), Z.deck - 1.1, ...STONE],
          [W + 0.1, Z.deck - 1.1, ...STONE],
          [W + 0.1, q.soffit, ...STONE2],
          [W + 0.1, q.soffit, ...STONE2],
          [-(W + 0.1), q.soffit, ...STONE2],
        ]);
        const m = new Mesh(g, this.propMat);
        m.matrixAutoUpdate = false;
        m.name = 'roofbridge';
        this.group.add(m);
      }
    }
    if (spent()) yield;
    yield;
    // along both edges of the floor, outside the road: a pavement a step down from it, and on that stalls with their backs to the wall,
    // masts, a sled or two drawn up, lamps
    const EDGE = ['stall_0', 'banner', 'stall_1', 'lampmast', 'jars', 'stall_2', 'banner', 'skiff', 'stall_1', 'lampmast', 'condenser', 'stall_0', 'jars'],
      PAVE = lin(0x6a5a70),
      PAVE2 = lin(0x3a2c48);
    if (spent()) yield;
    for (const side of [-1, 1]) {
      if (spent(SL[55])) yield;
      const st = [];
      for (let s = -Z.taper + 30; s <= Z.len + Z.taper - 30; s += 6) {
        if (spent(SL[54])) yield;
        const f = this.frame(baz.u0 + s / ds),
          R = new Vector3(f.r.x, 0, f.r.z).normalize();
        st.push({ p: f.p, a: R.multiplyScalar(side), b: UPV, hw: f.hw });
      }
      // (outwards from the kerb: the top of it, its outer edge, and the face of it down to the rock; wound so the top faces up on either side)
      const g = yield* this._loftSteps(st, (i, q) => {
        const P = [
          [q.hw + 0.7, -0.35, ...PAVE],
          [q.hw + 7.4, -0.35, ...PAVE],
          [q.hw + 7.4, -0.35, ...PAVE2],
          [q.hw + 8.2, -5, ...PAVE2],
        ];
        return side > 0 ? P : P.reverse();
      });
      const m = new Mesh(g, this.propMat);
      m.matrixAutoUpdate = false;
      m.receiveShadow = true;
      m.name = 'pavement';
      this.group.add(m);
    }
    if (spent()) yield;
    for (let s = -Z.taper + 40, k = 0; s < Z.len + Z.taper - 40; s += 8.5, k++) {
      if (spent(SL[57])) yield;
      for (const side of [-1, 1]) {
        if (spent(SL[56])) yield;
        if (s > 0 && s < Z.len && !Z.free(s, side * (Z.hw - 3))) continue; // (a block stands against the wall here: nobody would see a stall behind it)
        const f = this.frame(baz.u0 + s / ds),
          prop = EDGE[(k * 3 + (side > 0 ? 5 : 0)) % EDGE.length],
          q = at(s, side * (f.hw + (prop === 'skiff' ? 4.6 : 4)), -0.35),
          ry = Math.atan2(-q.R.x * side, -q.R.z * side);
        sc.add(
          prop,
          q.p.x,
          q.p.y,
          q.p.z,
          prop === 'skiff' ? ry + 1.5708 : ry,
          1,
          prop === 'condenser' ? null : rng.pick(prop === 'lampmast' ? [0xffffff, 0x9affea, 0xff9ad0] : BRIGHT),
        );
      }
    }
    if (spent()) yield;
    yield;
    // NO SHADE LINES OVER THE STREETS, AND NO MASTS IN THEM (the owner, 14 December, from 3394,29,-2082: "just random poles in the
    // middle of the road here wtf"; and before, of a sign: "I do not like this having poles in the middle of the road"). There
    // used to be lines of cloth across two of the streets here, nine to eleven metres up, "each end on a mast at the street's
    // edge, hard against the houses". Three things were wrong with that, all measured:
    //   - the masts were put down BEFORE the line was strung, and the line never was: `_stringLine` strings nothing that is less
    //     than twenty metres over a road (his rule for flags: "preferred we just hang flags generally high up"), and the whole
    //     floor of the market is road. All sixteen lines were refused; all thirty-two masts stood there holding nothing.
    //   - "hard against the houses" was a quarter of a metre INTO the street from its edge, on a stone foot a metre across: every
    //     one of them stood where a car hard against the wall drives (the shelf in front of a wall is 0.45 m: `SHELF`).
    //   - nothing asked whether there was a house at the street's edge at all. Where street D runs into street B (343 m and
    //     350 m along) there is none: two of the masts stood in the open street, ten and thirteen metres from any wall.
    // So they are gone, with the calls that strung nothing (no number was drawn for them: the rest of the market is as it was).
    // Nothing of the kind may stand in a road anywhere on this circuit: `_onRoad`, asked for every post in `_settle`;
    // tools/pole-audit.mjs is the measure.
    // a bowl of fire at each corner of the way in and the way out
    if (spent()) yield;
    for (const s of [-30, Z.len + 30]) {
      if (spent(SL[39])) yield;
      for (const lat of [-22, 22]) {
        if (spent(SL[38])) yield;
        const q = at(s, lat * (s < 0 ? 0.8 : 0.8));
        void q;
      }
    }
    // the town on the walls above it all
    if (spent()) yield;
    yield* this._terraces(baz.u0 - 70, baz.u1 + 70, rng, { step: 16, lifts: [12, 34, 60], chance: 0.34 }); // (thinner than elsewhere: the market is the town here)
    if (spent()) yield;
    yield;
  }

  /** Take out every placement of the props matching `re` whose origin is within r of (x, z) and dy of y (Scatter.removeNear, in 3D). */
  _removeNear3(re, x, y, z, r, dy) {
    for (const [key, b] of this.sc.batches) {
      if (!re.test(b.prop)) continue;
      const mats = [],
        cols = [];
      for (let i = 0; i < b.mats.length; i += 16) {
        if (Math.hypot(b.mats[i + 12] - x, b.mats[i + 14] - z) < r && Math.abs(b.mats[i + 13] - y) < dy) {
          this.sc.count--;
          continue;
        }
        for (let k = 0; k < 16; k++) mats.push(b.mats[i + k]);
        const c0 = (i / 16) * 3;
        cols.push(b.cols[c0], b.cols[c0 + 1], b.cols[c0 + 2]);
      }
      b.mats = mats;
      b.cols = cols;
      if (!mats.length) this.sc.batches.delete(key);
    }
  }
  /** Where the furnace house stands: on the wall dead ahead of the way in to the Elbow, 48 m over the road (null: no room). */
  _foundrySite() {
    const e = this.feature("Smelter's Elbow");
    if (!e) return null;
    const fr = this.frame(e.u0),
      T = new Vector3(fr.t.x, 0, fr.t.z).normalize(),
      Y = fr.p.y + 48,
      hit = this._wall(fr.p.x, fr.p.z, T.x, T.z, Y, 60, 300);
    if (!hit || this.roadNear(hit.x, fr.p.y - 6, Y + 40, hit.z, 26)) return null;
    return { x: hit.x + T.x * 2, y: Y, z: hit.z + T.z * 2, ry: Math.atan2(-T.x, -T.z), hit, T, Y, fr };
  }
  // ── 7 · the smelter and the kilns ─────────────────────────────────────
  *_smelter() {
    const sc = this.sc.group('kilns'),
      rng = makeRng(54),
      e = this.feature("Smelter's Elbow"),
      k = this.feature('Kiln Rollers');
    // the furnace house: on the wall dead ahead of the way in to the Elbow, with its tapping floor out over the canyon
    if (spent()) yield;
    {
      const fs = this._foundrySite();
      if (fs) {
        const { hit, T, Y, fr } = fs;
        sc.add('foundry', fs.x, Y, fs.z, fs.ry, 1);
        // (what the show needs to know: where the crucible hangs, and which way is out)
        // (twelve metres out from the wall, not nine: tipped, the back of its belly swung into the rock. tools/motion-audit.mjs)
        this.pour = { at: new Vector3(hit.x - T.x * 12, fr.p.y, hit.z - T.z * 12), top: Y - 1, out: T.clone().negate(), u: e.u0 + 24 };
      }
    }
    if (spent()) yield;
    for (let u = k.u0 - 30; u < k.u1 + 90; u += 9) {
      if (spent(SL[41])) yield;
      for (const side of [1, -1]) {
        if (spent(SL[40])) yield;
        if (rng() < 0.35) continue;
        const fr = this.frame(u),
          d0 = fr.hw + 5.5 + rng() * 6,
          ks = rng.range(0.6, 0.95);
        // (only where the ground is level enough under all of it: on the edge of the lava channel they stood on a bank that falls
        //  eleven metres in two, the uphill side of them sunk in it, 60 % of each in the rock, tools/bury-audit.mjs. So it walks
        //  out from the road until it finds ground level under its whole footing, and stands at the middle height of that; its
        //  footing of rough stone goes down a metre and a half under that for the low side. Never in the lava: lo > 1.2.)
        for (let d = d0; d < d0 + 40; d += 3) {
          const x = fr.p.x + fr.r.x * side * d,
            z = fr.p.z + fr.r.z * side * d,
            y = this.groundAt(x, z);
          let lo = y,
            hi = y;
          for (let i = 0; i < 8; i++) {
            const h = this.groundAt(x + Math.cos(i * 0.785) * 6 * ks, z + Math.sin(i * 0.785) * 6 * ks);
            lo = Math.min(lo, h);
            hi = Math.max(hi, h);
          }
          if (hi - lo > 2.6 || lo < 1.2 || Math.abs(y - fr.p.y) > 12 || this.roadNear(x, y - 2, y + 14, z, 7 * ks) || this.airborne(u, 20, 60)) continue;
          sc.add('kiln', x, (lo + hi) / 2 - 0.5, z, Math.atan2(-fr.r.x * side, -fr.r.z * side), ks);
          break;
        }
      }
    }
    if (spent()) yield;
    yield;
  }

  // ── 8 · The Great Wheel ───────────────────────────────────────────────────
  // THE GREAT WHEEL. The jump with three landings is THROUGH it. (There was a ruined bridge here whose last lengths fell as you
  // came; the owner: "we never see it .. a crumbling bridge is not a good enough wow moment .. as this map could do repeating laps
  // it makes no sense for it to crumble on every lap. be super creative, make something better, and ideally something that uses
  // vertical space well so I can see it from first person view while driving".) So: the wheel that lifts the river to the
  // smelter. A hundred and fifty metres across, standing in the fire square across the flight with no hub (it runs in rollers on
  // the towers either side), eighteen buckets on its rim. It never stops: every bucket comes up full on one side, goes over the
  // top 130 m above the river, and empties down the other, so that one whole side of the hole you fly through is falling fire.
  // It is there from the far end of the Kiln Rollers, and it is the same every lap because it is a machine. The show turns it.
  *_span() {
    const sc = this.sc.group('span'),
      t = this.track,
      s = this.feature('The Great Wheel'),
      uL = t.marks.deckL,
      a = this.frame(s.u0),
      b = this.frame(uL),
      T = new Vector3(b.p.x - a.p.x, 0, b.p.z - a.p.z),
      len = T.length();
    if (spent()) yield;
    T.normalize();
    if (spent()) yield;
    const UPV = new Vector3(0, 1, 0),
      // (the prop's X is across the canyon, and its Z, the axle it has not got, is X × up: along the flight, one way or the other)
      X = new Vector3().crossVectors(UPV, T).normalize(),
      Zv = new Vector3().crossVectors(X, UPV),
      Rw = 70,
      // (its rim has to dip in the lake: the flight is higher than it was, and goes through the top half of the wheel now)
      c = new Vector3(a.p.x + T.x * len * 0.45, Math.min(60, Math.max(a.p.y, b.p.y) + 9), a.p.z + T.z * len * 0.45),
      ry = Math.atan2(Zv.x, Zv.z);
    if (spent()) yield;
    this.wheel = { c, X, Z: Zv, R: Rw, Rb: Rw + 5, n: 18, w: 0.31, u: s.u0 };
    if (spent()) yield;
    // what it runs in: a tower either side with a roller against the rim at the height of its middle, and one over the top of
    // each of those on a taller tower behind (the old bridge's towers, kept)
    for (const side of [-1, 1]) {
      if (spent()) yield;
      for (const [out, back, top] of [
        [Rw + 16, 0, c.y + 6], // (sixteen metres out from the rim: its buckets reach eight and a half beyond it, and went through the tower at nine)
        [Rw + 13, -26, c.y + 44],
        [Rw + 13, 26, c.y + 44],
      ]) {
        if (spent(SL[72])) yield;
        const x = c.x + X.x * side * out + Zv.x * back,
          z = c.z + X.z * side * out + Zv.z * back;
        if (this.roadNear(x, -8, 140, z, 11)) continue;
        // (basalt, as the start is, with a bowl of real fire on each. The middle one on a side with an aqueduct (below) carries
        //  that too: it goes on up to under the aqueduct, with no fire on it. The aqueduct had a pier of its own three metres
        //  from this one, the two through each other: tools/clash-audit.mjs, "basaltpier in basaltpier".)
        if (!back && this._wall(c.x, c.z, X.x * side, X.z * side, c.y + 68, 82, 260)) {
          sc.add('basaltpier', x, -8, z, ry + out * 0.1, 1.2, null, c.y + 68 - 5.5 + 8);
          continue;
        }
        sc.add('basaltpier', x, -8, z, ry + out * 0.1, 1.2, null, top + 8);
        sc.add('firebowl', x, top - 0.4, z, 0, 2.1);
        this._fireAt(x, top + 2.8, z, 2.1);
      }
      sc.addBasis(
        'wheelguide',
        c.x + X.x * side * (Rw + 16),
        c.y,
        c.z + X.z * side * (Rw + 16),
        side > 0 ? X.clone().negate() : X.clone(),
        UPV,
        side > 0 ? Zv.clone().negate() : Zv.clone(),
        1,
        1,
        1,
      );
    }
    if (spent()) yield;
    // LAVA DOWN THE WALLS HERE (the owner: "this wheel is kinda boring .. if it is moving lava then I need to see lava pouring into it
    // and down the walls, and just more going on, the spot is not busy enough too plain"): four falls, two out of each wall, either
    // side of the wheel, into the lake it turns in. (The show sets the lake off round its feet.)
    {
      const rng = makeRng(5151);
      for (const side of [-1, 1]) {
        if (spent(SL[115])) yield;
        for (const back of [-40, 42]) {
          if (spent(SL[114])) yield;
          this._wallFall(c.x + Zv.x * back, c.z + Zv.z * back, X.x * side, X.z * side, c.y + 28 + rng() * 44, 18 + rng() * 6, rng, 56);
        }
      }
    }
    // LAVA POURED ON TO THE WHEEL ITSELF (the owner, of falls that only came down the walls beside it: "lava wheel should have lava
    // pouring onto it but it does not still"). An aqueduct out of each wall in the wheel's own plane, forty metres long on a
    // pier of its own, its lip over the upper quarter of the rim: the lava goes off the end of it on to the buckets passing
    // under, twenty metres below. (Out to the side of the flight, which goes through the middle.) The show throws the spatter.
    this.wheelPours = [];
    for (const side of [-1, 1]) {
      if (spent(SL[120])) yield;
      const Y = c.y + 68,
        hit = this._wall(c.x, c.z, X.x * side, X.z * side, Y, 82, 260);
      if (!hit) continue;
      const lipD = 61,
        width = 11,
        run = hit.d - lipD + 2,
        top = new Vector3(c.x + X.x * side * lipD, Y - 1.2, c.z + X.z * side * lipD),
        out = new Vector3(-X.x * side, 0, -X.z * side),
        yaw = Math.atan2(out.x, out.z);
      sc.add('lavamouth', hit.x - X.x * side * 0.5, Y, hit.z - X.z * side * 0.5, yaw, width / 3.2);
      sc.add('chute', top.x, Y - 1.3, top.z, yaw, width * 0.57 + 0.4, null, 1.6, 0, 0, run);
      this._fall(top, out, width, c.y + 46, { reach: 3, seed: side + 7, back: run - 1, roll: FALL_ROLL, body: 0.8 });
      // (its pier is the middle tower of the wheel's rollers on this side, carried on up: see above)
      (this.chutes = this.chutes || []).push({ x0: hit.x, z0: hit.z, x1: top.x, z1: top.z, y: Y, w: width });
      this.wheelPours.push({ x: top.x + out.x * 3, y: c.y + 46, z: top.z + out.z * 3 });
    }
    this._hover(s.u0 - 60, 1, 34, 14);
    if (spent()) yield;
    this._hover(s.u0 - 60, -1, 34, 14);
    if (spent()) yield;
    yield;
  }

  // ── 9 · the Braids ────────────────────────────────────────────────────
  *_braids() {
    const sc = this.sc.group('braids'),
      rng = makeRng(64),
      t = this.track;
    // the stack the Whorl goes round: somebody lives on top of it
    if (spent()) yield;
    for (const s of this.stacks || []) {
      if (spent(SL[45])) yield;
      const isl = this._around(this.land, s.x, s.z, s.r * 0.7);
      yield* this._strewSteps(isl, rng, 12, 'adobe', { min: s.top - 16, r: 8, height: 14, slopeMax: 7, tints: BASALT, sc: [0.8, 1.3], flat: 4 });
      yield* this._strewSteps(isl, rng, 8, 'whirligig', { min: s.top - 16, r: 2, slopeMax: 7, tints: CLOTHS, sc: [1.4, 2.6] });
      yield* this._strewSteps(isl, rng, 5, 'catcher', { min: s.top - 16, r: 3, slopeMax: 7, tints: WASH, sc: [1, 1.4] });
      yield* this._strewSteps(isl, rng, 10, 'lampstick', { min: s.top - 16, r: 1, slopeMax: 7 });
    }
    // lamps along the two roads that leave, where they are on their own ground
    if (spent()) yield;
    for (const r of t.routes) {
      if (spent(SL[47])) yield;
      if (r.name !== 'The Undertow' && r.name !== 'The Cut') continue;
      for (let j = Math.round(r.jIn < 0 ? 0 : r.jIn) + 60, k = 0; j < r.jOut - 30; j += 22, k++) {
        if (spent(SL[46])) yield;
        const f = frameOn(r, j),
          side = k % 2 ? 1 : -1,
          x = f.p.x + f.r.x * side * (f.hw + 2.2),
          z = f.p.z + f.r.z * side * (f.hw + 2.2),
          y = this.groundAt(x, z);
        if (!(f.flags & 1) || Math.abs(y - (f.p.y - 3.4)) > 2.5 || f.n.y < 0.9) continue;
        sc.add('lampstick', x, y, z, 0, 1);
      }
      yield;
    }
  }

  // ── 10 · the Updraft ──────────────────────────────────────────────────
  *_out() {
    const sc = this.sc.group('updraft'),
      rng = makeRng(94),
      f = this.feature('The Updraft');
    if (spent()) yield;
    this.thermal = [];
    for (let k = 0; k < 14; k++) {
      if (spent(SL[48])) yield;
      const fr = this.frame(f.u0 - 110 + k * 9),
        s = k % 2 ? 1 : -1;
      this.thermal.push(new Vector3(fr.p.x + fr.r.x * s * (14 + rng() * 20), fr.p.y - 2, fr.p.z + fr.r.z * s * (14 + rng() * 20)));
    }
    if (spent()) yield;
    for (let u = f.u0 - 120; u < f.u0 - 10; u += 12) {
      if (spent(SL[50])) yield;
      for (const side of [1, -1]) {
        if (spent(SL[49])) yield;
        // (ITS GUYS CLEAR OF THE ROAD: a windsock is held by three guys to plates 4.6 m from its mast, and at 3.4 m from the kerb
        //  one plate of each was a metre inside the road with its guy through the kerb: tools/pole-audit.mjs, seven of them. It
        //  stands 5.6 m off now, and on the ground that is there (3.4 m under the road), not 1.2 m under the road's level on
        //  nothing; where the ground has fallen more than five metres away there is none.)
        const fr = this.frame(u),
          d = fr.hw + 5.6,
          wx = fr.p.x + fr.r.x * side * d,
          wz = fr.p.z + fr.r.z * side * d,
          wy = this._hAt(wx, wz);
        if (fr.n.y > 0.8) {
          const tint = rng.pick(CLOTHS); // (drawn whether or not it is stood: the colours of the rest are as they were)
          if (wy > fr.p.y - 5) sc.add('windsock', wx, wy, wz, this.wind, 1, tint);
        }
      }
    }
    if (spent()) yield;
    yield;
  }

  // ── the mesa tops ─────────────────────────────────────────────────────
  // Planted only where a road runs on them (the rim at the start, the run to the Drop, where the Updraft sets you down): from the
  // bottom of a canyon two hundred metres deep nobody sees what grows on top, and it was being drawn all the same.
  *_mesa() {
    this.sc.group('mesa');
    if (spent()) yield;
    const rng = makeRng(104),
      t = this.track,
      top = this.mesaY - 14,
      drop = this.feature('The Drop'),
      up = this.feature('The Updraft'),
      at = [];
    if (spent()) yield;
    for (let u = up.u1 + 40; u < t.count + drop.u0 - 20; u += 150) {
      if (spent(SL[52])) yield;
      at.push(this.frame(t._ix(Math.round(u))).p);
    }
    if (spent()) yield;
    for (const p of at) {
      if (spent(SL[53])) yield;
      const isl = this._around(this.land, p.x, p.z, 330);
      yield* this._strewSteps(isl, rng, 120, 'spikeplant', { min: top, r: 2, slopeMax: 9, sc: [0.8, 2.6] });
      yield* this._strewSteps(isl, rng, 44, 'slab', { min: top, r: 4, slopeMax: 16, sc: [0.7, 3] });
      yield* this._strewSteps(isl, rng, 9, 'adobe', { min: top, r: 8, height: 14, slopeMax: 5, tints: BASALT, sc: [0.8, 1.4], flat: 3 });
      yield* this._strewSteps(isl, rng, 10, 'whirligig', { min: top, r: 2, slopeMax: 6, tints: CLOTHS, sc: [1, 2.6] });
      yield* this._strewSteps(isl, rng, 2, 'butte', { min: top, r: 34, height: 90, slopeMax: 8, sc: [0.5, 1.2], sink: 3 });
      yield;
    }
    // BESIDE THE ROAD (a survey from the driver's seat: the top was a bare plain with everything on it far off; and then the
    // owner, of what was first put here: "make the surface way cooler, lots more stuff"). It is a quarry field and a graveyard:
    //   · stacks of rock near enough to go by; geodes the size of houses split open, in the five colours; standing stones with
    //     crystal let into them, alone and in rings round a geode; the Coils' crystal in clumps as big as a house; spatter cones
    //     with fire in their throats;
    //   · THE OLD ONE: where the road comes down from the Updraft it runs through the ribs of something a great deal bigger than
    //     the Wyrm, eleven pairs of them over the road;
    //   · cracks of fire in the ground, all along.
    {
      const r2 = makeRng(1077),
        gone = (x, y, z, r) => y < top || this.roadNear(x, y - 4, y + 40, z, r);
      for (let u = up.u1 + 30; u < t.count + drop.u0 - 30; u += 5 + Math.floor(r2() * 7)) {
        if (spent()) yield;
        const f = this.frame(t._ix(Math.round(u))),
          side = r2() < 0.5 ? -1 : 1,
          kind = r2(),
          line = u > t.count - 120 && u < t.count + 80, // (the grid and its stands)
          d = f.hw + (kind < 0.5 ? 22 + r2() * 60 : 12 + r2() * 46) + (line ? 26 : 0),
          x = f.p.x + f.r.x * side * d,
          z = f.p.z + f.r.z * side * d,
          y = this.groundAt(x, z);
        if (Math.abs(y - f.p.y) > 12 || gone(x, y, z, kind < 0.5 ? 18 : 9)) continue;
        if (kind < 0.24) this.sc.add('hoodoo', x, y - 1.2, z, r2() * 6.283, 1.0 + r2() * 1.3);
        else if (kind < 0.5)
          this.sc.add(
            'geodegiant',
            x,
            y - 1.6,
            z,
            Math.atan2(-f.r.x * side, -f.r.z * side) + (r2() - 0.5) * 1.2,
            0.7 + r2() * 0.9,
            GEODE[Math.floor(r2() * 5)],
          );
        else if (kind < 0.72) this.sc.add('monolith', x, y - 0.6, z, r2() * 6.283, 0.8 + r2() * 0.9, GEODE[Math.floor(r2() * 5)]);
        else if (kind < 0.9) this.sc.add('crystal_' + (r2() < 0.5 ? 0 : 1), x, y - 0.3, z, r2() * 6.283, 2.2 + r2() * 2.4);
        else this.sc.add('hornito', x, y - 0.4, z, r2() * 6.283, 1.2 + r2() * 1.2);
      }
      // rings of standing stones round a geode
      for (let u = up.u1 + 90; u < t.count + drop.u0 - 60; u += 150 + Math.floor(r2() * 90)) {
        if (spent()) yield;
        const f = this.frame(t._ix(Math.round(u))),
          side = r2() < 0.5 ? -1 : 1,
          d = f.hw + 46 + r2() * 30,
          cx = f.p.x + f.r.x * side * d,
          cz = f.p.z + f.r.z * side * d,
          cy = this.groundAt(cx, cz),
          tint = GEODE[Math.floor(r2() * 5)];
        if (Math.abs(cy - f.p.y) > 10 || gone(cx, cy, cz, 34)) continue;
        this.sc.add('geodegiant', cx, cy - 1.6, cz, r2() * 6.283, 1.3, tint);
        for (let k = 0; k < 8; k++) {
          if (spent(SL[90])) yield;
          const a = (k / 8) * 6.283,
            x = cx + Math.cos(a) * 19,
            z = cz + Math.sin(a) * 19,
            y = this.groundAt(x, z);
          if (y >= top) this.sc.add('monolith', x, y - 0.6, z, Math.atan2(Math.cos(a), Math.sin(a)), 1.1 + (k % 2) * 0.35, tint);
        }
      }
      // the Old One
      {
        const u0 = up.u1 + 70;
        for (let i = 0; i < 11; i++) {
          if (spent()) yield;
          const f = this.frame(t._ix(u0 + i * 9)),
            R = new Vector3(f.r.x, 0, f.r.z).normalize(),
            T = new Vector3(f.t.x, 0, f.t.z).normalize(),
            k = 1.2 + 0.32 * Math.sin((i / 10) * Math.PI);
          this.sc.addBasis('ribpair', f.p.x, f.p.y - 3, f.p.z, R, new Vector3(0, 1, 0), T.clone().negate(), k, k, 1.1, null);
        }
        // (a skull lay beside the road at the end of them. The owner: "this weird head on the side of the road we cannot even
        //  clearly see while driving, get rid of it". The ribs are what is seen from the seat; they stay.)
      }
      // NOTHING GROWS INSIDE A STONE, AND NO STONE STANDS IN ANOTHER (tools/clash-audit.mjs: spike plants twelve metres into spatter
      // cones and hoodoos, a geode inside a geode, a standing stone in a geode). Of two stones in each other the smaller goes; a
      // plant whose root is inside a stone goes. (Radii a little inside each stone's foot: touching, and leaning on each other, is
      // how stones lie.)
      if (spent()) yield;
      {
        const FOOT = { hoodoo: 4.2, geodegiant: 6.5, monolith: 1.4, hornito: 6, crystal_0: 1.2, crystal_1: 1.2 },
          st = [];
        for (const b of this.sc.batches.values()) {
          const r0 = FOOT[b.prop];
          if (!r0) continue;
          for (let i = 0; i < b.mats.length; i += 16)
            if (b.mats[i + 13] > top - 6)
              st.push({ x: b.mats[i + 12], y: b.mats[i + 13], z: b.mats[i + 14], r: r0 * Math.hypot(b.mats[i], b.mats[i + 1], b.mats[i + 2]), p: b.prop });
        }
        st.sort((a, b) => b.r - a.r);
        const keep = [];
        for (const o of st) {
          if (spent(SL[91])) yield;
          if (keep.some((k) => Math.hypot(k.x - o.x, k.z - o.z) < (k.r + o.r) * 0.9 && Math.abs(k.y - o.y) < 12))
            this._removeNear3(new RegExp('^' + o.p + '$'), o.x, o.y, o.z, 0.05, 0.05);
          else keep.push(o);
        }
        for (const k of keep) {
          if (spent(SL[91])) yield;
          this._removeNear3(/^spikeplant$/, k.x, k.y, k.z, k.r + 1.2, 12);
        }
      }
      // cracks of fire in the ground
      {
        const pos = [],
          col = [],
          idx = [],
          C = LAVA.bright;
        for (let u = up.u1 + 40; u < t.count + drop.u0 - 30; u += 9 + Math.floor(r2() * 10)) {
          if (spent()) yield;
          const f = this.frame(t._ix(Math.round(u))),
            side = r2() < 0.5 ? -1 : 1;
          let x = f.p.x + f.r.x * side * (f.hw + 5 + r2() * 50),
            z = f.p.z + f.r.z * side * (f.hw + 5 + r2() * 50),
            a = r2() * 6.283;
          const n = 4 + Math.floor(r2() * 6),
            b = pos.length / 3;
          let rows = 0;
          for (let k = 0; k < n; k++) {
            if (spent(SL[91])) yield;
            const y = this.groundAt(x, z);
            if (gone(x, y, z, 4)) break;
            const w = 1.5 * (1 - Math.abs(k / (n - 1) - 0.5) * 1.6),
              gk = 0.9 * (k && k < n - 1 ? 1 : 0.2);
            for (const e of [-1, 0, 1]) {
              pos.push(x - Math.sin(a) * w * e, y + 0.25, z + Math.cos(a) * w * e);
              col.push(e ? 0 : C[0] * gk, e ? 0 : C[1] * gk, e ? 0 : C[2] * gk);
            }
            if (rows) {
              const q = b + (rows - 1) * 3;
              idx.push(q, q + 1, q + 3, q + 1, q + 4, q + 3, q + 1, q + 2, q + 4, q + 2, q + 5, q + 4);
            }
            rows++;
            a += (r2() - 0.5) * 1.3;
            x += Math.cos(a) * 7;
            z += Math.sin(a) * 7;
          }
        }
        if (idx.length) {
          const g = new BufferGeometry();
          g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
          g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
          g.setIndex(idx);
          const m = new Mesh(g, this.beamMat);
          m.name = 'cracks of fire in the mesa';
          m.matrixAutoUpdate = false;
          m.renderOrder = 3;
          this.group.add(m);
        }
      }
    }
  }

  // ── what the Deeps builds on to the Narrows' town ─────────────────────────
  // Every house on the cliffs has a geode split open on its roof, and the houses and halls a cut one set in the front wall, in
  // one of Cinder Crown's five crystal colours; and the walls are basalt (`this.wash`).
  /**
   * Where a house on the cliff goes, given where the wall is. (The owner: "audit for poorly placed props like buildings almost
   * entirely inside rock and barely visible, reposition them". tools/bury-audit.mjs found 280 houses, 71 halls and 8 towers
   * more than half inside the rock, many of them wholly: the Narrows sets a house a metre and a half INTO its wall, with its
   * front wall as far again behind that, which shows on a slope and is buried by a wall as steep as these.) Here its FRONT WALL
   * stands half a metre proud of the rock at its foot, and the rest of it is dug in behind.
   */
  _seatHouse(w, prop, s) {
    const side = (w.x - w.f.p.x) * w.R.x + (w.z - w.f.p.z) * w.R.z > 0 ? 1 : -1,
      back = 1.5 + 0.5 + (prop === 'clifftower' ? 0.9 : 1.5) * s; // (what it was set in, and how far behind its origin its front wall is)
    w.x -= w.R.x * side * back;
    w.z -= w.R.z * side * back;
    // AND THEN IT IS LOOKED AT (the owner, again: "still seeing buildings here and there stuck in walls too far, we need a full
    // review for if props are positioned reasonably .. in a bit can be fine but this is too much"). A wall here is not a
    // plane: it bulges, it has ribs, it leans back less in one place than the next, and a house whose front is proud of the
    // rock AT ITS FOOT can still have its roof and one whole side inside a bulge above or beside it. So every house is
    // tested where it is going to stand: the four corners and the middle of its front wall, at its eaves and at half its
    // height, and its two side walls half way back. All of the front and at least the top of both sides must be in the
    // open. If they are not it is moved out, a metre at a time; and if after nine metres they still are not, or if by then
    // its BACK no longer reaches the rock (it would hang in the air), there is no house there at all (false).
    const ox = -w.R.x * side,
      oz = -w.R.z * side, // (out of the wall)
      tx = -oz,
      tz = ox, // (along it)
      [hw, hh, dep, fz] = prop === 'cliffhouse' ? [5.5, 7, 9, 1.5] : prop === 'cliffhall' ? [12, 7, 9, 1.5] : [3.5, 22, 7, 0.9],
      inRock = (lx, ly, lz) => this._hAt(w.x + (tx * lx + ox * lz) * s, w.z + (tz * lx + oz * lz) * s) > w.y + ly * s + 0.4,
      open = () => {
        for (const lx of [-hw, 0, hw]) for (const ly of [hh * 0.5, hh * 0.96]) if (inRock(lx, ly, -fz + 0.3)) return false;
        for (const lx of [-hw, hw]) if (inRock(lx, hh * 0.9, -fz - dep * 0.5)) return false;
        return true;
      };
    for (let k = 0; !open(); k++) {
      if (k >= 9) return false;
      w.x += ox;
      w.z += oz;
    }
    // (its back wall, low down, is in the rock, or at least its floor is on it)
    if (!inRock(0, 0.6, -fz - dep) && !inRock(0, -0.5, -fz - dep * 0.6)) return false;
    // AND NOT IN ANOTHER HOUSE (the owner: "overlapping structures here clipped into each other": a hall with a house standing
    // in one end of it): every house seated is remembered, as wide as it is and as tall, and the next must clear them all.
    const mine = { x: w.x, y: w.y, z: w.z, r: (hw + 2.2) * s, h: (hh + 6) * s },
      all = this._seated || (this._seated = []);
    if (all.some((o) => Math.hypot(o.x - mine.x, o.z - mine.z) < o.r + mine.r && mine.y < o.y + o.h && o.y < mine.y + mine.h)) return false;
    all.push(mine);
    return true;
  }
  _houseExtra(prop, w, s, rng, turned = false) {
    const sn = Math.sin(w.ry),
      cs = Math.cos(w.ry),
      at = (x, y, z) => [w.x + (x * cs + z * sn) * s, w.y + y * s, w.z + (-x * sn + z * cs) * s],
      [x, y, z] = at(...(prop === 'cliffhouse' ? [-1, 12.4, -6.4] : prop === 'cliffhall' ? [(rng() - 0.5) * 16, 8.8, -6] : [0, 21.6, -4.4]));
    this.sc.add('geodecrown', x, y, z, rng() * 6.283, (prop === 'clifftower' ? 1.5 : 1) * s * (0.8 + rng() * 0.5), rng.pick(GEODE));
    if (prop !== 'clifftower') {
      // (a hall's is its sign: in the bay of bare wall at one end of it, between the ledge and the hood built for it there
      //  (Narrows.js `hallBuild`); `turned`: the hall built the other way round has that bay at its other end. It was at 11,
      //  half behind the arcade's last column and 0.6 m out past the end of the wall.)
      const [ex, ey, ez] = at(prop === 'cliffhouse' ? 3.3 : turned ? -10 : 10, prop === 'cliffhouse' ? 4.6 : 4.4, -1.3);
      this.sc.add('geodeeye', ex, ey, ez, w.ry, s * 0.9, rng.pick(GEODE));
    }
  }

  // ── flags across the whole height of the canyon ──────────────────────────
  // (The owner: "I'd also like more flag lines criss crossing using the verticality of the map, they are only near the track
  // right now? We have a tall valley we can be populating with props".) Lines from wall to wall, thirty to a hundred and twenty
  // metres over the road, one to three at a place and never square across: each goes from this wall here to the other wall some
  // way up or down the canyon, at its own height, so that from below they cross.
  *_highlines() {
    const t = this.track,
      rng = makeRng(913),
      drop = this.feature('The Drop'),
      up = this.feature('The Updraft'),
      beast = this.feature('The Cinderback');
    for (let u = drop.u1 + 80; u < up.u0 - 60; u += 80 + Math.floor(rng() * 70)) {
      if (spent()) yield;
      const f = this.frame(u),
        n = 1 + Math.floor(rng() * 2);
      if (beast && u > beast.u0 - 130 && u < beast.u1 + 130) continue; // (nobody strings flags where the Cinderback stands up)
      for (let k = 0; k < n; k++) {
        if (spent(SL[89])) yield;
        const g = this.frame(t._ix(u + Math.round((rng() - 0.5) * 80))),
          sd = rng() < 0.5 ? -1 : 1,
          Y = f.p.y + 30 + rng() * 90,
          Y2 = Y + (rng() - 0.5) * 30,
          l1 = Math.hypot(f.r.x, f.r.z) || 1,
          l2 = Math.hypot(g.r.x, g.r.z) || 1,
          A = this._wall(f.p.x, f.p.z, (-sd * f.r.x) / l1, (-sd * f.r.z) / l1, Y, f.hw + 4, 230),
          B = this._wall(g.p.x, g.p.z, (sd * g.r.x) / l2, (sd * g.r.z) / l2, Y2, g.hw + 4, 230);
        if (!A || !B) continue;
        const a = new Vector3(A.x, Y, A.z),
          b = new Vector3(B.x, Y2, B.z),
          span = a.distanceTo(b);
        if (span < 60 || span > 360) continue;
        this._stringLine(a, b, span * (0.04 + rng() * 0.04), new Vector3(f.t.x, 0, f.t.z).normalize(), rng, 0.45);
      }
    }
  }

  // ── THE WORKS ON THE WALLS ───────────────────────────────────────────────
  // (GPU review 2, DEEPS-H5 / H11, and DEE-R2: "nothing within about a hundred metres of the road for two to six hundred metres:
  // bare dark ground both sides, houses far up the walls". The ground beside the road is the trench of fire: there is no room on
  // it. So these use the walls and the air, each for the town's own reason: the HEAT MAINS it draws up out of the hot rock, the
  // CABLEWAY that crosses the canyon over the fire, the LAMP LINES the organisers string over the course at night, and the
  // hoists on the walls. world/props/wallworks.js.)
  *_works() {
    const t = this.track,
      ds = t.ds,
      rng = makeRng(7713),
      sc = this.sc.group('works'),
      seated = this._seated || (this._seated = []),
      inHouse = (x, y, z, pad) => seated.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + pad && y > o.y - pad && y < o.y + o.h + pad),
      F = (n) => this.feature(n),
      stretches = [
        [3480, 4060],
        [5000, 5660], // (DEE-R2: between the Cauldron and the Firefall)
        [6120, 6300],
        [7140, 7380],
        [10380, 10740],
      ].map(([a, b]) => [a / ds, b / ds]);
    void F;
    // (the hoists are chosen here, as they always were, but put up after the mains are laid, and only where the mains are not)
    const hoists = [];
    for (const [u0, u1] of stretches) {
      if (spent()) yield;
      // ── THE CABLEWAY: one across the canyon over the middle of a stretch (two over a long one)
      const n = u1 - u0 > 200 ? 2 : 1;
      for (let k = 0; k < n; k++) {
        if (spent(SL[89])) yield;
        // (the walls are full of houses at their usual heights: a few places and heights are tried until the stations and the ropes clear them)
        const um = u0 + ((k + 0.5) / n) * (u1 - u0);
        for (let tr = 0; tr < 10; tr++)
          if (this._cableway(um + ((tr % 5) - 2) * (12 / ds), [40, 46, 64, 36, 72][(tr + k) % 5] + rng() * 4, rng, inHouse)) break;
      }
      // (THE HEAT MAINS used to be put up here, a pair of small pipes straight up the rock every forty to sixty metres. They are
      //  the STEAM MAINS now and are laid when everything else in every stretch stands: `_mains`, below. The numbers they drew
      //  are still drawn, one for one, so that the lamp lines and the hoists that follow stand exactly where they stood.)
      {
        let was = rng() < 0.5;
        for (let u = u0 + 6; u < u1 - 6; u += (40 + rng() * 22) / ds) {
          const f = this.frame(t._ix(Math.round(u)));
          if (f.r.x * f.r.x + f.r.z * f.r.z >= 0.3) was = rng() < 2;
        }
        void was;
      }
      // ── THE LAMP LINES over the road, every sixty to ninety metres, across from wall to wall and skewed
      for (let u = u0 + 15; u < u1 - 10; u += (60 + rng() * 30) / ds) {
        if (spent(SL[89])) yield;
        if (this.airborne(u, 30, 70)) continue;
        const lift = 22 + rng() * 10,
          skew = ((rng() - 0.5) * 30) / ds,
          a = this._onWall(t._ix(Math.round(u - skew)), -1, lift),
          b = this._onWall(t._ix(Math.round(u + skew)), 1, lift + (rng() - 0.5) * 6);
        if (!a || !b) continue;
        const span = Math.hypot(b.x - a.x, b.z - a.z);
        if (span < 30 || span > 260) continue;
        const f = this.frame(t._ix(Math.round(u)));
        this._stringLine(new Vector3(a.x, a.y, a.z), new Vector3(b.x, b.y, b.z), span * 0.035, new Vector3(f.t.x, 0, f.t.z).normalize(), rng, 1, true);
      }
      // ── and the hoists on the walls, where there is a wall at their height near enough to be seen
      for (let u = u0 + 9; u < u1; u += 34 / ds) {
        if (spent(SL[89])) yield;
        for (const sd of [1, -1]) {
          const p = this._onWall(t._ix(Math.round(u)), sd, 18 + rng() * 14);
          if (p && p.d < p.f.hw + 90 && rng() < 0.45 && !inHouse(p.x, p.y, p.z, 6)) hoists.push(p);
        }
      }
      yield;
    }
    yield* this._mains(stretches);
    const MB = this._mainsBoxes || [];
    for (const p of hoists)
      if (!MB.some((b) => [0, 1, 2].every((k) => Math.abs((p.x - b.c.x) * b.u[k].x + (p.y - b.c.y) * b.u[k].y + (p.z - b.c.z) * b.u[k].z) < b.e[k] + 4)))
        sc.add('hoist', p.x, p.y, p.z, p.ry, 1);
  }
  // ── THE STEAM MAINS ──────────────────────────────────────────────────────
  /**
   * The trunk mains of every stretch (world/props/wallworks.js says what they are and why each part is as it is). The owner, of
   * the pipes this replaces: "much too small .. they could be way larger and more important looking, given real space .. also
   * they are clipping into the rock and poorly placed". So nothing here is put by arithmetic from the road: every place is
   * MEASURED, and a run is only laid where the measurements allow all of it.
   *   WHERE: both walls of a stretch (and 48 m past its ends) are sounded at five heights (`LIFTS`); the wall and height with
   *     the longest run is laid, the next if that cannot be, and the other wall too if it has six spans or more of its own. The
   *     line stands as near the rock as the rock allows: the rock is looked for at the height of the return's underside, of
   *     the live main's middle, over its top and at the foot of the bents' posts (the walls lean back at 50 to 60 degrees, so
   *     the rock is nearest there), every four metres, and the line is kept `GAP` clear of the nearest.
   *   STRAIGHT: the line is drawn in spans of twenty-four metres, each dead straight, every point of it tried against the rock
   *     again (a wall bulges between two soundings) and moved out until it is clear.
   *   CLEAR OF EVERYTHING ELSE: a span is refused if any of it comes near a house or a cable station (`_seated`), a chute or
   *     the fall of lava off its end, a road or a route, a strung line of flags or lamps (`_lines`), or the box of anything
   *     already placed (a hoist, a crystal, a boulder, a sign). A run is a row of good spans, `ROW` at the least.
   *   CARRIED: a bent every twelve metres. Each of its two tie beams runs back level to where the rock really is, and its strut
   *     rakes down to where the rock really is, and at each of the three a block of basalt is let in: only if there is rock
   *     behind the block as well as at its face. A span whose bents cannot be seated is refused.
   *   BEGUN AND ENDED: a boiler house at the run's first flange, seated as the cliff houses are (its front and walkway in the
   *     open, its back, its footing and its battered plinth in the rock, its stack clear); where none can be seated the run comes
   *     out of the rock as it goes into it at its far end: both mains turn through quarter bends, each through its own collar.
   *     Laid at MAINS.K times the parts' built size (wallworks.js). The hoists of `_works` go up after, clear of `_mainsBoxes`.
   *   AND ON IT: a valve station inside each end, an expansion loop in the middle of a run (two on a long one), and branches up
   *     the rock to the houses that stand over it.
   *   DRAWN: each run baked into one prop (`_bakeMains`): one draw a run, near or far; its lights join the world's baked lights.
   * What is laid is kept (`this.mains`) for tools/pipe-audit.mjs, which measures the built thing against every triangle near it;
   * every part and where it stands, `this._mainsParts`.
   */
  *_mains(stretches) {
    const t = this.track,
      ds = t.ds,
      sc = this.sc.group('works'),
      P = this.sc.props,
      // (every part is built at one size and laid at MAINS.K times it: every measure the laying uses is scaled here)
      K = MAINS.K,
      sk = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v * K])),
      RL = MAINS.R * K,
      RR = MAINS.r * K,
      DZ = MAINS.DZ * K,
      PIECE = MAINS.PIECE * K,
      ARM = MAINS.ARM.map((v) => v * K),
      OUT = MAINS.OUT * K,
      STRUT = MAINS.STRUT.map((v) => v * K),
      LOOP = sk(MAINS.LOOP),
      END = sk(MAINS.END),
      HOUSE = sk(MAINS.HOUSE),
      BR = MAINS.BR * K,
      POST = (MAINS.R + 0.6) * K, // how far behind the mains' axis the back of a bent's posts is
      LIFTS = [15, 11, 19, 8, 24], // the heights over the road the live main's axis is tried at, on each wall (the first that gives the longest run)
      GAP = 1.0, // rock no nearer a pipe's skin than this
      STEP = 2, // a sounding every two samples of the road (four metres)
      SPAN = 6, // soundings to a span (twenty-four metres)
      ROW = 3, // the fewest spans a run is laid in (with its boiler house and its end, some ninety metres of works)
      EXT = 48, // a run may go on this far past either end of its stretch (the stretches are where the road had nothing near it; the mains need not stop at their edge)
      UP = new Vector3(0, 1, 0),
      seated = this._seated || (this._seated = []),
      lines = this._lines || [],
      runs = [],
      // EVERY PART OF A RUN IS RECORDED, NOT PLACED (`put`, the same arguments as Scatter's `addBasis`), and when the run is laid
      // its parts are BAKED into one shape a stretch of it (`bake`, below): on his card the frame is bound by draws, and eleven
      // kinds of part, each its near, far and lit shape in every square, were sixteen to thirty-five draws a frame from the
      // driver's seat. What each part is, and where, is kept (`_mainsParts`) for what asks about it later (the awnings).
      parts = (this._mainsParts = []),
      put = (prop, px, py, pz, X, Y, Z, sx = 1, sy = 1, sz = 1) => {
        const det = X.x * (Y.y * Z.z - Y.z * Z.y) - X.y * (Y.x * Z.z - Y.z * Z.x) + X.z * (Y.x * Z.y - Y.y * Z.x);
        if (det < 0) sz = -sz;
        const e = [X.x * sx, X.y * sx, X.z * sx, 0, Y.x * sy, Y.y * sy, Y.z * sy, 0, Z.x * sz, Z.y * sz, Z.z * sz, 0, px, py, pz, 1];
        parts.push({ prop, e });
        runParts.push({ prop, e });
      },
      // (the room each laid run takes, kept for what is put on the walls after it: the hoists. A box: middle `c`, axes `u`, half sizes `e`)
      kept = (this._mainsBoxes = []),
      keep = (o, X, Y, Z, x0, x1, y0, y1, z0, z1) =>
        kept.push({
          c: o
            .clone()
            .addScaledVector(X, (x0 + x1) / 2)
            .addScaledVector(Y, (y0 + y1) / 2)
            .addScaledVector(Z, (z0 + z1) / 2),
          u: [X, Y, Z],
          e: [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2],
        }),
      refused = {}, // (why spans were refused, counted: for whoever asks why a wall has no main on it)
      byPlace = {}, // (the same, by stretch, wall and height)
      no = (k) => {
        refused[k] = (refused[k] || 0) + 1;
        const w = (byPlace[at0] = byPlace[at0] || {});
        w[k] = (w[k] || 0) + 1;
      },
      inHouse = (x, y, z, pad) => seated.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + pad && y > o.y - pad && y < o.y + o.h + pad),
      // a chute, or the fall of lava off its end (which goes all the way down): anything under the chute's level near its line
      inFall = (x, y, z, pad) => {
        for (const c of this.chutes || []) {
          const dx = c.x1 - c.x0,
            dz = c.z1 - c.z0,
            k = Math.max(-0.15, Math.min(1.25, ((x - c.x0) * dx + (z - c.z0) * dz) / (dx * dx + dz * dz || 1)));
          if (Math.hypot(x - c.x0 - dx * k, z - c.z0 - dz * k) < c.w / 2 + pad && y < c.y + 6 + pad) return true;
        }
        return false;
      },
      nearLine = (x, y, z, pad) => {
        for (const L of lines) {
          const dx = L.B.x - L.A.x,
            dy = L.B.y - L.A.y,
            dz = L.B.z - L.A.z,
            k = Math.max(0, Math.min(1, ((x - L.A.x) * dx + (y - L.A.y) * dy + (z - L.A.z) * dz) / (dx * dx + dy * dy + dz * dz || 1)));
          if (Math.hypot(x - L.A.x - dx * k, y - (L.A.y + dy * k - L.sag * 4 * k * (1 - k)) + 0, z - L.A.z - dz * k) < pad + 3.6) return true; // (3.6: a pennant hangs that far under its line)
        }
        return false;
      };
    if (spent()) yield;
    // the box of everything placed so far, to keep clear of (Scatter's batches: every prop of every step before this one)
    const CB = 24,
      grid = new Map();
    for (const b of this.sc.batches.values()) {
      if (spent()) yield;
      const g = P[b.prop] && (P[b.prop].solid || P[b.prop].glow);
      if (!g) continue;
      if (!g.boundingBox) g.computeBoundingBox();
      const bb = g.boundingBox,
        mid = [(bb.min.x + bb.max.x) / 2, (bb.min.y + bb.max.y) / 2, (bb.min.z + bb.max.z) / 2],
        half = [(bb.max.x - bb.min.x) / 2, (bb.max.y - bb.min.y) / 2, (bb.max.z - bb.min.z) / 2],
        m = b.mats;
      for (let i = 0; i < m.length; i += 16) {
        const l = [Math.hypot(m[i], m[i + 1], m[i + 2]), Math.hypot(m[i + 4], m[i + 5], m[i + 6]), Math.hypot(m[i + 8], m[i + 9], m[i + 10])];
        if (l[0] < 1e-6 || l[1] < 1e-6 || l[2] < 1e-6) continue;
        const q = this._box(m, i, l, mid, half),
          rr = Math.hypot(q.e[0], q.e[1], q.e[2]);
        q.prop = b.prop;
        for (let gx = Math.floor((q.c[0] - rr) / CB); gx <= Math.floor((q.c[0] + rr) / CB); gx++)
          for (let gz = Math.floor((q.c[2] - rr) / CB); gz <= Math.floor((q.c[2] + rr) / CB); gz++) {
            const k = gx + ',' + gz;
            (grid.get(k) || grid.set(k, []).get(k)).push(q);
          }
      }
    }
    // does the box (middle `c`, on axes X, Y, Z, half sizes `e`) meet anything placed?
    const meets = (c, X, Y, Z, e) => {
      const A = { c: [c.x, c.y, c.z], u: [X.toArray(), Y.toArray(), Z.toArray()], e },
        rr = Math.hypot(e[0], e[1], e[2]);
      for (let gx = Math.floor((c.x - rr) / CB); gx <= Math.floor((c.x + rr) / CB); gx++)
        for (let gz = Math.floor((c.z - rr) / CB); gz <= Math.floor((c.z + rr) / CB); gz++)
          for (const q of grid.get(gx + ',' + gz) || []) if (this._boxesMeet(A, q)) return q.prop;
      return null;
    };
    // the rock, along a level line from (x, y, z) towards `dir` (unit, level): how far to its face, between d0 and d1 (null: none)
    const rockAt = (x, y, z, dir, d0, d1) => {
      if (this._hAt(x + dir.x * d0, z + dir.z * d0) >= y) return d0;
      let lo = d0,
        hi = -1;
      for (let d = d0 + 0.75; d <= d1 + 1e-6; d += 0.75)
        if (this._hAt(x + dir.x * d, z + dir.z * d) >= y) {
          hi = d;
          break;
        } else lo = d;
      if (hi < 0) return null;
      for (let i = 0; i < 7; i++) {
        const m = (lo + hi) / 2;
        if (this._hAt(x + dir.x * m, z + dir.z * m) < y) lo = m;
        else hi = m;
      }
      return hi;
    };
    // is a point of the pair's axis line clear of the rock? (the return's underside and its rock side, the live main's rock side and top)
    const clearOfRock = (p, Y) =>
      this._hAt(p.x, p.z) < p.y - DZ - RR - GAP &&
      this._hAt(p.x - Y.x * (POST + 0.3), p.z - Y.z * (POST + 0.3)) < p.y - 4.4 * K &&
      this._hAt(p.x - Y.x * (RR + GAP), p.z - Y.z * (RR + GAP)) < p.y - DZ - RR - 0.25 &&
      this._hAt(p.x - Y.x * (RL + GAP), p.z - Y.z * (RL + GAP)) < p.y - RL - 0.25 &&
      this._hAt(p.x - Y.x * (RL + GAP * 0.5), p.z - Y.z * (RL + GAP * 0.5)) < p.y + RL * 0.5;
    // A BLOCK LET INTO THE ROCK at `h` (on the rock's face), looking out along Y: is the rock really there (behind the block and over it)?
    const letIn = (h, Y, s = 1) =>
      this._hAt(h.x - Y.x * 1.3 * s, h.z - Y.z * 1.3 * s) > h.y + 0.5 * s && this._hAt(h.x + Y.x * 0.6 * s, h.z + Y.z * 0.6 * s) < h.y + 0.4 * s;
    // A BENT at `q` on the line (X along, Y out, Z up): where its beams and its strut meet the rock, or null if it cannot be seated
    const bentAt = (q, X, Y, Z) => {
      const back = new Vector3(-Y.x, 0, -Y.z).normalize(),
        out = { q: q.clone(), arms: [], strut: null };
      for (const hz of ARM) {
        const a = q.clone().addScaledVector(Z, hz - 0.2 * K),
          d = rockAt(a.x, a.y, a.z, back, 0.3, 11);
        // (the bent's posts stand behind the pipes, (R + 0.6) K back from their axis: the rock must be behind them, at their foot too)
        if (d === null || d < POST) return null;
        const h = a.clone().addScaledVector(back, d);
        if (!letIn(h, Y, K)) return null;
        out.arms.push({ h: h.addScaledVector(Z, 0.2 * K), d });
      }
      // the strut: from under the outer end of the lower beam, raking down and back at about fifty degrees, to the first rock it meets
      const gp = q
          .clone()
          .addScaledVector(Y, STRUT[0])
          .addScaledVector(Z, STRUT[1] - 0.3 * K),
        dir = back.clone().multiplyScalar(0.64).addScaledVector(UP, -0.77).normalize();
      let f = null;
      for (let d = 0.6; d <= 11; d += 0.3) {
        const p = gp.clone().addScaledVector(dir, d);
        if (this._hAt(p.x, p.z) >= p.y) {
          f = p;
          break;
        }
      }
      if (!f || f.distanceTo(gp) < 1.2 * K || !letIn(f, Y, K)) return null;
      {
        const foot = q
          .clone()
          .addScaledVector(back, POST)
          .addScaledVector(Z, -4.4 * K);
        if (this._hAt(foot.x, foot.z) > foot.y) return null;
      }
      out.strut = { g: gp, f };
      // (and nothing placed stands where its beams run)
      const mid = q
        .clone()
        .addScaledVector(Z, (ARM[0] + ARM[1]) / 2 - 0.2 * K)
        .addScaledVector(back, out.arms[0].d / 2);
      if (meets(mid, X, Y, Z, [0.4, out.arms[0].d / 2, (ARM[0] - ARM[1]) / 2 + 0.4])) return null;
      return out;
    };
    const frameOf = (a, b) => {
      const X = b.clone().sub(a).normalize(),
        Y = new Vector3().crossVectors(UP, X).normalize(),
        Z = new Vector3().crossVectors(X, Y);
      return { X, Y, Z, len: a.distanceTo(b) };
    };
    let runParts = [];
    if (spent()) yield;
    let flip = 1,
      at0 = '';
    for (const [u0, u1] of stretches) {
      if (spent()) yield;
      // ── both walls are sounded, and the one with the longer run is piped
      const found = [];
      for (const side of [flip, -flip])
        for (const LIFT of LIFTS) {
          if (spent()) yield;
          at0 = Math.round(u0 * ds) + (side > 0 ? ' R ' : ' L ') + LIFT;
          // the line, sounding by sounding, in the order the mains run (+X): with the lap on the right-hand wall, against it on the left
          const st = [];
          for (let u = u0 - EXT / ds; u <= u1 + EXT / ds; u += STEP) {
            const f = this.frame(t._ix(Math.round(u))),
              R = new Vector3(f.r.x, 0, f.r.z);
            if (R.lengthSq() < 0.3) {
              st.push(null);
              continue;
            }
            R.normalize().multiplyScalar(side);
            const y = f.p.y + LIFT;
            let o = Infinity;
            for (const [h, need] of [
              [-DZ - RR - 0.4, RR + GAP],
              [-DZ, RR + GAP],
              [0, RL + GAP],
              [RL + 0.4, RL + GAP * 0.5],
              [-4.4 * K, POST + 0.3], // (the foot of the bent's posts, behind the pipes: the walls lean back, so the rock is nearest here)
            ]) {
              const w = this._wall(f.p.x, f.p.z, R.x, R.z, y + h, f.hw + 6, 190);
              o = w ? Math.min(o, w.d - need) : -1;
            }
            st.push(o > f.hw + 8 ? { f, R, y, o } : null);
          }
          if (side < 0) st.reverse();
          // spans: every SPAN soundings a corner of the line; its distance out is the least its neighbours allow, so the chord is outside them all
          const V = [];
          for (let i = 0; i + SPAN < st.length; i += SPAN) {
            let o = Infinity,
              ok = !!st[i];
            for (let k = Math.max(0, i - 2); k < Math.min(st.length, i + 3); k++) {
              if (!st[k]) ok = ok && Math.abs(k - i) > 1;
              else o = Math.min(o, st[k].o);
            }
            V.push(ok && o < Infinity ? { s: st[i], o } : null);
          }
          const at = (v) => new Vector3(v.s.f.p.x + v.s.R.x * v.o, v.s.y, v.s.f.p.z + v.s.R.z * v.o);
          // each span tried: straight between its two corners, clear of the rock all along (moved out if not), clear of everything else, its bents seated
          const good = [];
          for (let i = 0; i + 1 < V.length; i++) {
            if (spent()) yield;
            good.push(null);
            if (!V[i] || !V[i + 1]) {
              no('no wall at its height');
              continue;
            }
            let fr = null,
              a = null,
              b = null;
            for (let tries = 0; tries < 24 && !fr; tries++) {
              a = at(V[i]);
              b = at(V[i + 1]);
              const g = frameOf(a, b);
              let bad = false;
              for (let d = 0; d <= g.len + 0.01 && !bad; d += 2) if (!clearOfRock(a.clone().addScaledVector(g.X, d), g.Y)) bad = true;
              if (bad) {
                // (out from the rock by half a metre, both corners: the spans either side are tried again as they then stand, below)
                V[i].o -= 0.5;
                V[i + 1].o -= 0.5;
              } else fr = g;
            }
            if (!fr || V[i].o < V[i].s.f.hw + 8 || V[i + 1].o < V[i + 1].s.f.hw + 8) {
              no('the rock in its way');
              continue;
            }
            let why = null;
            for (let d = 0; d <= fr.len + 0.01 && !why; d += 3) {
              const p = a.clone().addScaledVector(fr.X, d);
              if (inHouse(p.x, p.y - DZ / 2, p.z, 5.5)) why = 'a house';
              else if (inFall(p.x, p.y, p.z, 7)) why = 'a fall';
              else if (this.roadNear(p.x, p.y - 12, p.y + 12, p.z, 7)) why = 'a road';
              else if (nearLine(p.x, p.y - DZ / 2, p.z, 3)) why = 'a line';
            }
            if (!why)
              why = meets(
                a
                  .clone()
                  .addScaledVector(fr.X, fr.len / 2)
                  .addScaledVector(fr.Z, (RL - DZ - RR) / 2),
                fr.X,
                fr.Y,
                fr.Z,
                [fr.len / 2, RL + 0.7, (RL + DZ + RR) / 2 + 0.7],
              );
            if (why) {
              no(why);
              continue;
            }
            good[i] = { a, b, ...fr, i };
          }
          // (a span moved out after its neighbour was passed is tried once more as it now stands)
          for (let i = 0; i + 1 < V.length; i++)
            if (good[i]) {
              const a = at(V[i]),
                b = at(V[i + 1]),
                g = frameOf(a, b);
              let bad = false;
              for (let d = 0; d <= g.len + 0.01 && !bad; d += 2) if (!clearOfRock(a.clone().addScaledVector(g.X, d), g.Y)) bad = true;
              good[i] = bad ? null : { a, b, ...g, i };
              if (bad) no('the rock in its way');
            }
          // the bents of each good span (3 m and 15 m along it; either may be moved a metre and a half to find its rock)
          for (const g of good) {
            if (spent()) yield;
            if (!g) continue;
            g.bents = [];
            for (const d0 of [3, 15]) {
              let bt = null;
              for (const dd of [0, 1.5, -1.5, 2.6]) {
                bt = bentAt(g.a.clone().addScaledVector(g.X, d0 + dd), g.X, g.Y, g.Z);
                if (bt) {
                  bt.d = d0 + dd;
                  break;
                }
              }
              if (bt) g.bents.push(bt);
            }
            if (g.bents.length < 2) {
              good[g.i] = null;
              no('no rock for a bent');
            }
          }
          // rows of good spans
          let row = [];
          const rows = [];
          for (let i = 0; i <= good.length; i++) {
            if (good[i]) row.push(good[i]);
            else {
              if (row.length >= ROW) rows.push(row);
              else if (row.length) no('too short a row', row.length);
              row = [];
            }
          }
          found.push({ side, lift: LIFT, rows, len: rows.reduce((n, r) => n + r.length, 0) });
          (byPlace[at0] = byPlace[at0] || {}).spans = good.map((g) => (g ? '#' : '.')).join('');
        }
      // the wall and height with the longest run first; if nothing can be laid there (no seat for its house, no rock for its end),
      // the next. And a run on the other wall too, if it has one of its own of six spans or more
      found.sort((a, b) => b.len - a.len);
      const laidOn = new Set();
      for (const pick of found) {
        if (!pick.len || laidOn.has(pick.side) || (laidOn.size && pick.len < 6)) continue;
        const before = runs.length;
        for (const row0 of pick.rows) {
          if (spent()) yield;
          // ── WHERE A RUN TURNS INTO THE ROCK, at the end of span `g` (s = 1) or at its start (s = -1): each main through a quarter
          // bend towards the rock, its stub on into it, its collar where the rock is; or null if the rock is not there for it
          const rockEnd = (g, s) => {
            const P = s > 0 ? g.b : g.a,
              back = new Vector3(-g.Y.x, 0, -g.Y.z).normalize(),
              e1 = P.clone()
                .addScaledVector(g.X, s * END.Rb)
                .addScaledVector(back, END.Rb),
              e2 = P.clone()
                .addScaledVector(g.X, s * END.rb)
                .addScaledVector(back, END.rb)
                .addScaledVector(g.Z, -DZ),
              d1 = rockAt(e1.x, e1.y, e1.z, back, 0.2, 12),
              d2 = rockAt(e2.x, e2.y, e2.z, back, 0.2, 12),
              h1 = d1 === null ? null : e1.clone().addScaledVector(back, d1),
              h2 = d2 === null ? null : e2.clone().addScaledVector(back, d2),
              tip = P.clone().addScaledVector(g.X, (s * END.Rb) / 2);
            return h1 &&
              h2 &&
              letIn(h1, g.Y, 2.6 * K) &&
              letIn(h2, g.Y, 1.3 * K) &&
              clearOfRock(tip, g.Y) &&
              !inHouse(tip.x, tip.y, tip.z, 6) &&
              !inFall(tip.x, tip.y, tip.z, 8) &&
              !meets(
                P.clone()
                  .addScaledVector(g.X, s * (END.Rb / 2 + 0.6))
                  .addScaledVector(back, 2)
                  .addScaledVector(g.Z, (RL - DZ - RR) / 2),
                g.X,
                g.Y,
                g.Z,
                [END.Rb / 2 + 1.8, 3.4, (RL + DZ + RR) / 2 + 0.6],
              )
              ? { g, s, P, e1, e2, d1, d2, h1, h2, back }
              : null;
          };
          // ── THE BOILER HOUSE, behind the first flange of the run (or of the next span, if the first will not seat it). Where
          // neither will, the run comes OUT of the rock as it goes into it at its far end: from the works it feeds, through a collar
          let row = row0,
            house = null,
            start = null;
          for (let tr = 0; tr < 2 && row.length >= ROW && !house; tr++) {
            const g = row[0],
              o = g.a,
              pt = (x, y, z) => o.clone().addScaledVector(g.X, x).addScaledVector(g.Y, y).addScaledVector(g.Z, z),
              mid = pt(-(HOUSE.L + 0.7) / 2, (HOUSE.front - HOUSE.back) / 2, (HOUSE.roof + HOUSE.floor) / 2);
            let ok = true;
            for (const x of [-HOUSE.L + 0.4, -HOUSE.L / 2, -1]) {
              const f = pt(x, HOUSE.front - 0.3, 0),
                bk = pt(x, -HOUSE.back + 0.5, 0),
                ft = pt(x, HOUSE.front - 4.1 * K, 0);
              // its front at the eaves in the open; its back wall's foot in the rock; the lowest course of its footing on rock; the drum and what leaves it clear
              if (this._hAt(f.x, f.z) > o.y + HOUSE.roof - 1.2) ok = false;
              if (this._hAt(bk.x, bk.z) < o.y + HOUSE.floor + 1) ok = false;
              if (this._hAt(ft.x, ft.z) < o.y + HOUSE.floor - 2.4) ok = false;
              if (!clearOfRock(pt(x, 0, 0.45 * K), g.Y)) ok = false;
              // and the foot of its plinth (wallworks.js: ten units down, battered back) in the rock, front edge and all
              const pf = pt(x, HOUSE.front - 6.8 * K, HOUSE.floor - 10 * K);
              if (this._hAt(pf.x, pf.z) < pf.y + 0.5) ok = false;
              // the walkway along its front, at its floor, in the open (a house in a hollow had it buried)
              const wk = pt(x, HOUSE.front + 1.3 * K, HOUSE.floor);
              if (this._hAt(wk.x, wk.z) > wk.y - 0.2) ok = false;
            }
            // and its stack, from the roof up, clear of the rock that leans back over the house
            for (const z of [0, 3, 6, 8.5]) {
              const sp = pt(-HOUSE.L + 1.5 * K, ((MAINS.HOUSE.front - MAINS.HOUSE.back) / 2) * K - 1.7 * K, HOUSE.roof + z * K);
              if (this._hAt(sp.x, sp.z) > sp.y - 0.3) ok = false;
            }
            if (
              ok &&
              (inHouse(mid.x, mid.y, mid.z, 7) ||
                inFall(mid.x, mid.y, mid.z, 10) ||
                this.roadNear(mid.x, mid.y - 14, mid.y + 16, mid.z, 9) ||
                nearLine(mid.x, mid.y + 3, mid.z, 6))
            )
              ok = false;
            if (
              ok &&
              meets(pt(-(HOUSE.L + 0.7) / 2, (HOUSE.front - HOUSE.back) / 2 + 0.6, 0.6), g.X, g.Y, g.Z, [
                HOUSE.L / 2,
                (HOUSE.front + HOUSE.back) / 2 + 0.8,
                9.2,
              ])
            )
              ok = false;
            if (ok) house = { g, mid };
            else row = row.slice(1);
          }
          if (!house) {
            row = row0;
            while (row.length >= ROW && !(start = rockEnd(row[0], -1))) row = row.slice(1);
          }
          if (!house && !start) {
            no('no seat for the boiler house, no rock for a start');
            continue;
          }
          // ── and its far end, at the last span that will take it
          let end = null;
          while (row.length >= ROW && !(end = rockEnd(row[row.length - 1], 1))) row = row.slice(0, -1);
          if (!end) {
            no('no rock for the end');
            continue;
          }
          // ── LAID. The house.
          runParts = [];
          const run = {
              side: pick.side,
              spans: row.map((g) => [g.a.toArray(), g.b.toArray()]),
              loops: [],
              valves: [],
              bents: [],
              risers: [],
              house: null,
              start: null,
              end: null,
            },
            h0 = row[0];
          run.frame = { X: h0.X.toArray(), Y: h0.Y.toArray(), Z: h0.Z.toArray() };
          if (house) {
            put('pipehouse', h0.a.x, h0.a.y, h0.a.z, h0.X, h0.Y, h0.Z, K, K, K);
            keep(h0.a, h0.X, h0.Y, h0.Z, -HOUSE.L - 1, 0, -HOUSE.back - 1, HOUSE.front + 2, HOUSE.floor - 6, HOUSE.roof + 11);
            seated.push({ x: house.mid.x, y: h0.a.y + HOUSE.floor - 4, z: house.mid.z, r: 8.5, h: 22 });
            run.house = { o: h0.a.toArray(), X: h0.X.toArray(), Y: h0.Y.toArray(), Z: h0.Z.toArray() };
          }
          // which spans carry a loop (the middle of the run; a third and two thirds of a long one), and which a valve station (inside each end)
          const n = row.length,
            loopAt = new Set(n >= 12 ? [Math.round(n / 3), Math.round((2 * n) / 3)] : n >= 4 ? [Math.round(n / 2)] : []),
            valveAt = new Set(n >= 5 ? [1, n - 2] : [1]);
          for (const k of [...loopAt]) {
            // (a loop stands LOOP.H over the line: that too must be clear, of the rock and of what is placed)
            const g = row[k],
              c = g.a.clone().addScaledVector(g.X, g.len / 2);
            let ok = g.len >= LOOP.W + 9;
            for (const x of [-LOOP.W / 2 + LOOP.Rb, 0, LOOP.W / 2 - LOOP.Rb])
              for (const z of [LOOP.H * 0.5, LOOP.H]) {
                const p = c.clone().addScaledVector(g.X, x).addScaledVector(g.Z, z);
                if (this._hAt(p.x - g.Y.x * (RL + GAP), p.z - g.Y.z * (RL + GAP)) > p.y - RL - 0.25 || inHouse(p.x, p.y, p.z, 5) || nearLine(p.x, p.y, p.z, 3))
                  ok = false;
              }
            if (ok && meets(c.clone().addScaledVector(g.Z, (LOOP.H + RL) / 2), g.X, g.Y, g.Z, [LOOP.W / 2 + 0.6, RL + 0.7, (LOOP.H + RL) / 2 + 0.7]))
              ok = false;
            if (!ok) loopAt.delete(k);
          }
          for (let k = 0; k < n; k++) {
            if (spent()) yield;
            const g = row[k],
              pt = (d, y = 0, z = 0) => g.a.clone().addScaledVector(g.X, d).addScaledVector(g.Y, y).addScaledVector(g.Z, z),
              l0 = (g.len - LOOP.W) / 2,
              parts = loopAt.has(k)
                ? [
                    [0, l0],
                    [l0 + LOOP.W, g.len],
                  ]
                : [[0, g.len]];
            keep(g.a, g.X, g.Y, g.Z, -1, g.len + (k === n - 1 ? END.Rb + 2 : 1), -12, RL + 1.6, -12, LOOP.H + RL + 1);
            // the lengths of main, six metres or near it, each a hand's breadth into the next (so that where the line turns a degree or two there is no gap)
            for (const [p0, p1] of parts) {
              const m = Math.max(1, Math.round((p1 - p0) / PIECE)),
                pl = (p1 - p0) / m;
              for (let j = 0; j < m; j++) {
                const p = pt(p0 + j * pl);
                put('wallpipe', p.x, p.y, p.z, g.X, g.Y, g.Z, pl + 0.06, K, K);
              }
            }
            if (loopAt.has(k)) {
              const p = pt(l0);
              put('pipeloop', p.x, p.y, p.z, g.X, g.Y, g.Z, K, K, K);
              run.loops.push({ o: p.toArray(), X: g.X.toArray(), Y: g.Y.toArray(), Z: g.Z.toArray() });
              // a stay from the rock to each leg of the live main's loop, half way up it
              const back = new Vector3(-g.Y.x, 0, -g.Y.z).normalize();
              for (const x of [LOOP.Rb, LOOP.W - LOOP.Rb]) {
                const a = pt(l0 + x, 0, LOOP.H / 2),
                  d = rockAt(a.x, a.y, a.z, back, 0.3, 12);
                if (d === null) continue;
                const h = a.clone().addScaledVector(back, d);
                if (!letIn(h, g.Y, K)) continue;
                put('pipearm', h.x, h.y + 0.2 * K, h.z, g.X, g.Y, g.Z, K, d - RL + 0.2, K);
                put('pipecorbel', h.x, h.y + 0.2 * K, h.z, g.X, g.Y, g.Z, K, K, K);
              }
            }
            // the bents (in a span with a loop the second stands beyond it)
            for (const bt of g.bents) {
              let b = bt;
              if (loopAt.has(k) && bt.d > l0 - 1.2 && bt.d < l0 + LOOP.W + 1.2) {
                b = null;
                for (const d of [l0 + LOOP.W + 2.2, l0 + LOOP.W + 3.6, l0 - 2.2])
                  if (!b && d < g.len - 0.5 && Math.abs(d - g.bents[0].d) > 2) {
                    b = bentAt(pt(d), g.X, g.Y, g.Z);
                    if (b) b.d = d;
                  }
                if (!b) continue;
              }
              put('pipeclamp', b.q.x, b.q.y, b.q.z, g.X, g.Y, g.Z, K, K, K);
              for (const a of b.arms) {
                put('pipearm', a.h.x, a.h.y, a.h.z, g.X, g.Y, g.Z, K, a.d + OUT, K);
                put('pipecorbel', a.h.x, a.h.y, a.h.z, g.X, g.Y, g.Z, K, K, K);
              }
              const sy = b.strut.g.clone().sub(b.strut.f),
                sl = sy.length();
              sy.normalize();
              put('pipearm', b.strut.f.x, b.strut.f.y, b.strut.f.z, g.X, sy, new Vector3().crossVectors(g.X, sy), K, sl + 0.3 * K, K);
              put('pipecorbel', b.strut.f.x, b.strut.f.y + 0.2 * K, b.strut.f.z, g.X, g.Y, g.Z, K, K, K);
              run.bents.push({ q: b.q.toArray(), arms: b.arms.map((a) => [a.h.toArray(), a.d]), strut: [b.strut.g.toArray(), b.strut.f.toArray()] });
            }
            // a valve station: on the second length of the span, if nothing stands over it
            if (valveAt.has(k) && !loopAt.has(k)) {
              const p = pt(1.5 * PIECE);
              if (
                !inHouse(p.x, p.y + 3 * K, p.z, 4) &&
                !nearLine(p.x, p.y + 3 * K, p.z, 3) &&
                !meets(pt(1.5 * PIECE, 0.6 * K, 2.4 * K), g.X, g.Y, g.Z, [2.6 * K, RL + 1.4 * K, 3.4 * K])
              ) {
                put('pipevalve', p.x, p.y, p.z, g.X, g.Y, g.Z, K, K, K);
                run.valves.push(p.toArray());
              }
            }
            // (what is built on the walls after this keeps clear of the run as it does of a house)
            for (let d = 3; d < g.len; d += 6) {
              const p = pt(d);
              (this._pipes = this._pipes || []).push({ x: p.x, y: p.y - DZ / 2, z: p.z, r: 3 });
            }
          }
          // ── the far end (and the start, if it has no boiler house): the two bends, each main's stub on into the rock, each stub's collar
          for (const en of [end, start]) {
            if (!en) continue;
            const g = en.g,
              nb = en.back; // (a stub runs along -Y: its own frame is X = -Y, Y = X, Z = Z)
            put(en.s > 0 ? 'pipeend' : 'pipestart', en.P.x, en.P.y, en.P.z, g.X, g.Y, g.Z, K, K, K);
            for (const [e, d, h, rr, ks] of [
              [en.e1, en.d1, en.h1, RL, 2.6 * K],
              [en.e2, en.d2, en.h2, RR, 1.3 * K],
            ]) {
              put('pipeone', e.x, e.y, e.z, nb, g.X, g.Z, d + 1.4 * ks, rr, rr);
              put('pipecorbel', h.x, h.y + 0.2 * ks, h.z, g.X, g.Y, g.Z, ks, ks, ks);
            }
            keep(en.P, g.X, g.Y, g.Z, -END.Rb - 2, END.Rb + 2, -14, RL + 1.6, -DZ - RR - 2, RL + 2);
            run[en.s > 0 ? 'end' : 'start'] = {
              o: en.P.toArray(),
              X: g.X.toArray(),
              Y: g.Y.toArray(),
              Z: g.Z.toArray(),
              stubs: [
                [en.e1.toArray(), en.h1.toArray(), RL],
                [en.e2.toArray(), en.h2.toArray(), RR],
              ],
            };
          }
          // ── BRANCHES: where a house stands over the run, a line leaves the top of the live main through a valve and climbs the rock to it
          {
            let last = -99;
            for (let k = 1; k < n - 1; k++) {
              if (spent()) yield;
              const g = row[k];
              if (loopAt.has(k) || valveAt.has(k) || k - last < 2) continue;
              const q = g.a.clone().addScaledVector(g.X, 9),
                back = new Vector3(-g.Y.x, 0, -g.Y.z).normalize();
              // the house it serves: the lowest one standing over this place, eleven to forty-five metres up the rock from the main
              let hs = null;
              for (const o of seated) {
                const along = (o.x - q.x) * g.X.x + (o.z - q.z) * g.X.z,
                  off = (o.x - q.x) * back.x + (o.z - q.z) * back.z;
                if (Math.abs(along) < o.r + 3 && off > 2 && off < 34 && o.y > q.y + 11 && o.y < q.y + 45 && o.h < 30 && (!hs || o.y < hs.y)) hs = o;
              }
              if (!hs) continue;
              // up the rock, 1.1 m off it, a corner every three metres of height, to four metres under the house
              const top = hs.y - 4,
                pts = [q.clone().addScaledVector(g.Z, RL + 1.6 * K)];
              let ok = true;
              for (let y = pts[0].y + 2.6; y < top && ok; y += 3) {
                const d = rockAt(q.x, y, q.z, back, 0.2, 30);
                if (d === null || d < 0.8) {
                  ok = false;
                  break;
                }
                let off = 1.1,
                  p = null;
                for (let tr = 0; tr < 6 && !p; tr++, off += 0.4) {
                  const c = new Vector3(q.x + back.x * (d - off), y, q.z + back.z * (d - off));
                  if (this._hAt(c.x, c.z) < y - BR - 0.45) p = c;
                }
                if (!p) ok = false;
                else pts.push(p);
              }
              if (!ok || pts.length < 4) continue;
              // every length of it clear of the rock, of houses, of lines and of what is placed
              const segs = [];
              for (let i = 0; i + 1 < pts.length && ok; i++) {
                const a = pts[i],
                  b = pts[i + 1],
                  X = b.clone().sub(a),
                  len = X.length();
                X.normalize();
                const Y = g.Y.clone().addScaledVector(X, -g.Y.dot(X)).normalize(),
                  Z = new Vector3().crossVectors(X, Y);
                for (const f of [0.25, 0.5, 0.75]) {
                  const p = a.clone().lerp(b, f);
                  if (
                    this._hAt(p.x, p.z) > p.y - BR - 0.3 ||
                    (i > 0 && inHouse(p.x, p.y, p.z, 2.2)) ||
                    nearLine(p.x, p.y, p.z, 1.2) ||
                    inFall(p.x, p.y, p.z, 4)
                  )
                    ok = false;
                }
                if (ok && i > 0 && meets(a.clone().lerp(b, 0.5), X, Y, Z, [len / 2, BR + 0.3, BR + 0.3])) ok = false;
                segs.push({ a, X, Y, Z, len });
              }
              // and its end: level into the rock, through a collar
              const e = pts[pts.length - 1],
                de = ok ? rockAt(e.x, e.y, e.z, back, 0.1, 6) : null,
                he = de === null ? null : e.clone().addScaledVector(back, de);
              if (!ok || !he || !letIn(he, g.Y, 0.7 * K)) continue;
              put('branchtee', q.x, q.y, q.z, g.X, g.Y, g.Z, K, K, K);
              for (const sg of segs) {
                put('pipeone', sg.a.x, sg.a.y, sg.a.z, sg.X, sg.Y, sg.Z, sg.len + 0.05, BR, BR);
                keep(sg.a, sg.X, sg.Y, sg.Z, 0, sg.len, -1.5, 1.5, -1.5, 1.5);
              }
              put('pipeone', e.x, e.y, e.z, back, g.X, g.Z, de + 0.9, BR, BR);
              put('pipecorbel', he.x, he.y + 0.14 * K, he.z, g.X, g.Y, g.Z, 0.7 * K, 0.7 * K, 0.7 * K);
              // a stay to the rock at every second corner: a short beam and its block, small
              for (let i = 2; i < pts.length - 1; i += 2) {
                const a = pts[i],
                  d = rockAt(a.x, a.y - 0.1, a.z, back, 0.1, 5);
                if (d === null) continue;
                const h = a.clone().addScaledVector(back, d);
                h.y -= 0.1;
                if (!letIn(h, g.Y, 0.5 * K)) continue;
                put('pipearm', h.x, h.y + 0.1 * K, h.z, g.X, g.Y, g.Z, 0.5 * K, d + 0.1, 0.5 * K);
                put('pipecorbel', h.x, h.y + 0.1 * K, h.z, g.X, g.Y, g.Z, 0.5 * K, 0.5 * K, 0.5 * K);
              }
              run.risers.push({ pts: pts.map((p) => p.toArray()), end: he.toArray() });
              last = k;
            }
          }
          run.lift = pick.lift;
          run.baked = yield* this._bakeMains(runParts, h0.a, h0.X, h0.Y, h0.Z, runs.length);
          runs.push(run);
        }
        if (runs.length > before) {
          laidOn.add(pick.side);
          flip = -pick.side; // (the next stretch looks at the other wall first)
        }
      }
    }
    this.mains = { runs, refused, byPlace, R: RL, r: RR, DZ, BR };
    this.stats.mains =
      runs.length +
      ' runs, ' +
      Math.round(runs.reduce((n, r) => n + r.spans.reduce((m, [a, b]) => m + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), 0), 0)) +
      ' m; ' +
      runs.reduce((n, r) => n + r.bents.length, 0) +
      ' bents, ' +
      runs.reduce((n, r) => n + r.loops.length, 0) +
      ' loops, ' +
      runs.reduce((n, r) => n + r.valves.length, 0) +
      ' valve stations, ' +
      runs.reduce((n, r) => n + r.risers.length, 0) +
      ' branches';
  }
  /**
   * ONE RUN OF THE STEAM MAINS, BAKED: every part `_mains` recorded for it (its near shape, its far shape and its lights, each
   * moved to where it stands) put together into ONE prop of its own, `mainsline_<run>_<k>`, placed once, in the run's own frame
   * (X along it from its first flange, Y out of the rock, Z up). A run longer than LEN is cut into pieces of about equal length.
   * So a piece of run is one draw, near or far, wherever it is seen from; its lamps and lit windows, which neither flicker nor
   * have a far shape of their own, join the lights the world bakes together (Scatter `bakeGlow`) and cost no draw of their own.
   * (The name has `line` in it: Declash.js leaves lines alone, as it left the parts, none of which had anything in it.)
   * Returns how many pieces.
   */
  *_bakeMains(list, O, X, Y, Z, runIx) {
    const P = this.sc.props,
      LEN = 330,
      F = new Matrix4().makeBasis(X, Y, Z),
      along = (e) => (e[12] - O.x) * X.x + (e[13] - O.y) * X.y + (e[14] - O.z) * X.z;
    let len = 0;
    for (const r of list) len = Math.max(len, along(r.e));
    const n = Math.max(1, Math.round(len / LEN)),
      L = len / n,
      bins = Array.from({ length: n }, () => []);
    for (const r of list) bins[Math.max(0, Math.min(n - 1, Math.floor(along(r.e) / L)))].push(r);
    for (let k = 0; k < n; k++) {
      if (spent()) yield;
      if (!bins[k].length) continue;
      const Oc = O.clone().addScaledVector(X, (k + 0.5) * L),
        Fi = F.clone().setPosition(Oc).invert(),
        { solid, lod, glow } = this._mainsPiece(bins[k], Fi),
        name = 'mainsline_' + runIx + '_' + k;
      P[name] = {
        solid,
        glow,
        lod,
        lodGlow: null,
        made: true,
        farMade: true,
        cast: false,
        ownFar: true,
        air: null,
        reach: 1400,
        lights: false,
        cell: 0,
        tintGlow: false,
        anim: null,
        glowAnim: null,
        mat: null,
      };
      this._mainsRelease(name, bins[k], Fi);
      this.sc.group('works').addBasis(name, Oc.x, Oc.y, Oc.z, X, Y, Z, 1, 1, 1);
    }
    return n;
  }
  /**
   * One piece of a run of the mains, built: its parts' near shapes, far shapes and lights moved into the piece's frame (`Fi`:
   * world to piece) and put together. The near and far shapes are kept SMALL (they were 41 MB for the canyon as plain floats):
   * normals as 16-bit fractions, colours as 16-bit fractions (8 bits banded the dark steels), the surface as a byte, the decal
   * numbers as half floats (a decal's u and v run to about 4.3, the cell to 30: a half holds them to a few thousandths).
   * The lights stay plain floats: the world's light bake reads them (Scatter `bakeGlow`), and they are a few hundred kB.
   */
  _mainsPiece(bin, Fi) {
    const P = this.sc.props,
      M = new Matrix4(),
      E = new Matrix4(),
      NM = new Matrix3(),
      V = new Vector3(),
      // (written straight into the piece's own arrays, part by part: nothing is copied on the way, so loading leaves no
      //  heap of clones behind it for the collector)
      build = (key, compact) => {
        const shapes = [];
        let nv = 0,
          ni = 0,
          byteSurf = true;
        for (const r of bin) {
          const d = P[r.prop],
            g = key === 'lod' ? d.lod || d.solid : d[key];
          if (!g) continue;
          shapes.push([g, r.e]);
          nv += g.attributes.position.count;
          ni += g.index.count;
          if (compact) for (const v of g.attributes.aSurf.array) if (!(v >= 0 && v <= 255 && v === Math.round(v))) byteSurf = false;
        }
        if (!shapes.length) return null;
        const Pa = new Float32Array(nv * 3),
          Na = compact ? new Int16Array(nv * 3) : new Float32Array(nv * 3),
          Ca = compact ? new Uint16Array(nv * 3) : new Float32Array(nv * 3),
          Sa = compact && byteSurf ? new Uint8Array(nv) : new Float32Array(nv),
          Da = compact ? new Uint16Array(nv * 4) : new Float32Array(nv * 4),
          Ia = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni),
          h1 = compact ? DataUtils.toHalfFloat(1) : 1;
        let v = 0,
          o = 0;
        for (const [g, e] of shapes) {
          M.multiplyMatrices(Fi, E.fromArray(e));
          NM.getNormalMatrix(M);
          const a = g.attributes,
            gp = a.position,
            gn = a.normal,
            gc = a.color.array,
            gs = a.aSurf.array,
            gd = a.aDecal ? a.aDecal.array : null,
            gi = g.index.array,
            v0 = v;
          for (let i = 0; i < gp.count; i++, v++) {
            V.fromBufferAttribute(gp, i).applyMatrix4(M);
            Pa[v * 3] = V.x;
            Pa[v * 3 + 1] = V.y;
            Pa[v * 3 + 2] = V.z;
            V.fromBufferAttribute(gn, i).applyMatrix3(NM).normalize();
            for (let j = 0; j < 3; j++) {
              const n = j ? (j > 1 ? V.z : V.y) : V.x,
                c = gc[i * 3 + j];
              Na[v * 3 + j] = compact ? Math.round(Math.max(-1, Math.min(1, n)) * 32767) : n;
              Ca[v * 3 + j] = compact ? Math.round(Math.max(0, Math.min(1, c)) * 65535) : c;
            }
            Sa[v] = gs[i];
            for (let j = 0; j < 4; j++) Da[v * 4 + j] = gd ? (compact ? DataUtils.toHalfFloat(gd[i * 4 + j]) : gd[i * 4 + j]) : j === 3 ? h1 : 0;
          }
          for (let i = 0; i < gi.length; i++) Ia[o++] = gi[i] + v0;
        }
        const out = new BufferGeometry();
        out.setAttribute('position', new BufferAttribute(Pa, 3));
        out.setAttribute('normal', new BufferAttribute(Na, 3, compact));
        out.setAttribute('color', new BufferAttribute(Ca, 3, compact));
        out.setAttribute('aSurf', new BufferAttribute(Sa, 1, false));
        out.setAttribute('aDecal', compact ? new Float16BufferAttribute(Da, 4) : new BufferAttribute(Da, 4));
        out.setIndex(new BufferAttribute(Ia, 1));
        out.computeBoundingSphere();
        out.computeBoundingBox();
        return out;
      };
    return { solid: build('solid', true), lod: build('lod', true), glow: build('glow', false) };
  }
  /**
   * A baked piece's near and far shapes LET GO on the page once the card has them (each attribute's `onUpload`): 41 MB of the
   * canyon's memory otherwise held twice. Kept when the address has `#keepgeo` (the audits that read shapes set it: tools/
   * pole-, float-, bury-, awning-audit and the rest that read a prop's points). If the card drops the game and gives it back
   * (Game.js: three.js uploads everything again as it is next drawn), the piece is BUILT AGAIN from its parts first, by a
   * listener that runs before the game's own (capture), and let go again once uploaded.
   */
  _mainsRelease(name, bin, Fi) {
    if (typeof location === 'undefined' || /[#&]keepgeo\b/.test(location.hash || '')) return;
    const P = this.sc.props,
      free = function () {
        this.array = null;
      },
      arm = (g) => {
        for (const a of Object.values(g.attributes)) a.onUpload(free);
        g.index.onUpload(free);
      };
    arm(P[name].solid);
    arm(P[name].lod);
    (this._mainsAgain = this._mainsAgain || []).push({ name, bin, Fi });
    if (this._mainsBack || typeof window === 'undefined') return;
    this._mainsBack = () => {
      if (!this.group || !this.group.parent) {
        window.removeEventListener('webglcontextrestored', this._mainsBack, true);
        return;
      }
      for (const o of this._mainsAgain) {
        const d = P[o.name],
          fresh = this._mainsPiece(o.bin, o.Fi);
        for (const key of ['solid', 'lod']) {
          const g = d[key],
            f = fresh[key];
          for (const [k, a] of Object.entries(g.attributes)) {
            a.array = f.attributes[k].array;
            a.needsUpdate = true;
          }
          g.index.array = f.index.array;
          g.index.needsUpdate = true;
        }
        if (fresh.glow) fresh.glow.dispose();
      }
    };
    window.addEventListener('webglcontextrestored', this._mainsBack, true);
  }
  /** A cableway across the canyon at lap position u, `lift` over the road: a station on each wall, two ropes, cabins on them. */
  _cableway(u, lift, rng, inHouse) {
    const t = this.track,
      ds = t.ds,
      f = this.frame(t._ix(Math.round(u))),
      R = new Vector3(f.r.x, 0, f.r.z);
    if (R.lengthSq() < 0.3) return false;
    R.normalize();
    const skew = ((rng() - 0.5) * 24) / ds,
      ends = [];
    for (const side of [-1, 1]) {
      const g = this.frame(t._ix(Math.round(u + side * skew))),
        Rg = new Vector3(g.r.x, 0, g.r.z).normalize().multiplyScalar(side),
        Y = f.p.y + lift,
        hit = this._wall(g.p.x, g.p.z, Rg.x, Rg.z, Y, g.hw + 6, 230);
      if (!hit) return false;
      // (the deck reaches seven metres out and its trusses go eight down to the rock: the wall must not come far out under it, nor
      //  lean far back over its winding house)
      const lo = this._wall(g.p.x, g.p.z, Rg.x, Rg.z, Y - 8, g.hw + 2, 230),
        hi = this._wall(g.p.x, g.p.z, Rg.x, Rg.z, Y + 4, g.hw + 2, 240);
      if (!lo || lo.d < hit.d - 5 || (hi && hi.d > hit.d + 2)) return false;
      ends.push(new Vector3(hit.x + Rg.x * 0.3, Y, hit.z + Rg.z * 0.3));
    }
    const [A, B] = ends,
      span = Math.hypot(B.x - A.x, B.z - A.z);
    if (span < 50 || span > 300) return false;
    const ryA = Math.atan2(B.x - A.x, B.z - A.z),
      ryB = Math.atan2(A.x - B.x, A.z - B.z),
      at = (O, ry, x, y, z) => new Vector3(O.x + x * Math.cos(ry) + z * Math.sin(ry), O.y + y, O.z - x * Math.sin(ry) + z * Math.cos(ry)),
      sag = span * 0.03,
      ropes = [-1, 1].map((k) => [at(A, ryA, k * 2.2, 0, 6.4), at(B, ryB, -k * 2.2, 0, 6.4)]),
      on = (P, Q, q) => new Vector3().lerpVectors(P, Q, q).setY(P.y + (Q.y - P.y) * q - sag * 4 * q * (1 - q));
    // nothing in the way: no road near it or under its cabins, no rock between the walls, no house
    for (const [P, Q] of ropes)
      for (let i = 2; i <= 38; i++) {
        const p = on(P, Q, i / 40);
        if (this.roadNear(p.x, p.y - 30, p.y + 12, p.z, 10)) return false;
        if (this._hAt(p.x, p.z) > p.y - 9) return false;
        if (inHouse(p.x, p.y - 3, p.z, 2)) return false;
      }
    if (inHouse(A.x, A.y, A.z, 8) || inHouse(B.x, B.y, B.z, 8)) return false;
    const sc = this.sc;
    sc.add('cablestation', A.x, A.y, A.z, ryA, 1);
    sc.add('cablestation', B.x, B.y, B.z, ryB, 1);
    (this._seated = this._seated || []).push({ x: A.x, y: A.y - 9, z: A.z, r: 7, h: 14 }, { x: B.x, y: B.y - 9, z: B.z, r: 7, h: 14 });
    const UP = new Vector3(0, 1, 0);
    ropes.forEach(([P, Q], r) => {
      const n = Math.max(8, Math.round(P.distanceTo(Q) / 5));
      for (let i = 0; i < n; i++) {
        const p = on(P, Q, i / n),
          q = on(P, Q, (i + 1) / n),
          d = q.clone().sub(p),
          len = d.length();
        d.normalize();
        const side = new Vector3().crossVectors(d, UP).normalize(),
          up = new Vector3().crossVectors(side, d);
        sc.addBasis('cord', (p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2, d, up, new Vector3().crossVectors(d, up), len + 0.05, 1.4, 1.4);
      }
      // a cabin on each rope, out over the fire (one going, one coming)
      for (const q of r ? [0.36] : [0.62]) {
        const p = on(P, Q, q),
          X = new Vector3(Q.x - P.x, 0, Q.z - P.z).normalize(),
          Z = new Vector3().crossVectors(X, UP);
        sc.addBasis('gondola', p.x, p.y + 0.02, p.z, X, UP, Z, 1, 1, 1);
      }
    });
    return true;
  }

  // ── the market's floor, and the sign over the way in ─────────────────────
  // (The owner: "can the market road get rugs, carpets, and other colourful things to fill it out more, nothing we would drive
  // through, just stuff in the ground".) RUGS laid at the shops' doors: long ones with a border, a field and medallions down the
  // middle, runners along the walls, round ones. They were flat colour drawn unlit, in layers a centimetre apart ("the rugs are
  // weirdly neon and untextured next to the builds and other things now"); they are woven cloth now, patterned, worn and
  // dusty, lit by the street's light (world/props/rugs.js has all of that). Here: where each one lies, how big, which design
  // in which wools. One mesh in ONE layer five centimetres over the road: nothing a wheel can feel, nothing to drive through,
  // and nothing of it that can fight another part of it.
  *_marketFloor() {
    const baz = this.feature('The Bazaar');
    if (!baz) return;
    const rng = makeRng(8086),
      look = makeRng(4477), // (which design, which wools, how old: its own numbers, so that WHERE the rugs lie is as it was)
      ds = this.track.ds,
      Z = BAZAAR,
      A = rugAtlas(),
      P = [],
      Nn = [],
      UV = [],
      RG = [],
      SH = [],
      DY = [[], [], [], [], []], // (the four wools and the colour from far off)
      I = [],
      col = (hex, k = 0.62) => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255].map((v) => v * v * k), // (to light, and not glaring)
      PAL = BRIGHT.concat(
        CLOTHS,
        GEODE.map((h) => h),
      ),
      pick = () => col(PAL[Math.floor(rng() * PAL.length)]);
    let f = null,
      rug = null;
    // a corner of the rug being laid, (s along, a across) metres from its middle, at (u, v) of the picture
    const pt = (s, a, u, v) => {
      P.push(f.p.x + f.t.x * s + f.r.x * a, f.p.y + f.t.y * s + f.r.y * a + 0.05, f.p.z + f.t.z * s + f.r.z * a);
      Nn.push(f.n.x, f.n.y, f.n.z);
      UV.push(u, v);
      RG.push(s, a, rug.seed[0], rug.seed[1]);
      SH.push(rug.body, rug.round, rug.age, rug.wall);
      for (let k = 0; k < 5; k++) DY[k].push(rug.dye[k][0], rug.dye[k][1], rug.dye[k][2]);
      return P.length / 3 - 1;
    };
    // a strip across the rug from s0 to s1 (the picture's v0 to v1): its edge, its middle, its other edge, the picture mirrored
    const strip = (s0, s1, v0, v1, hw, u0, u1) => {
      const b = P.length / 3;
      for (const [s, v] of [
        [s0, v0],
        [s1, v1],
      ])
        for (const [a, u] of [
          [-hw, u0],
          [0, u1],
          [hw, u0],
        ])
          pt(s, a, u, v);
      for (let c = 0; c < 2; c++) {
        const q = [b + c, b + 3 + c + 1, b + 3 + c, b + c, b + c + 1, b + 3 + c + 1];
        if (f.flip) q.reverse();
        I.push(...q);
      }
    };
    // EVERY RUG LIES AT A SHOP'S DOOR. (They were laid along the edges of the streets as the plan has them, and where the
    // streets have not yet parted, or run two abreast, the "edge" of one is the middle of the road. The owner, twice: "the
    // rugs you added should be more up against shop store fronts"; "I see many rugs in the middle of the road still and
    // some are overlapping".) Now each is laid in front of a shop FRONT that was actually built (the `front_…` props: where
    // one stands, which way it faces), a metre out from its wall and along it; never two that overlap; and the bands of
    // tile that crossed the streets are gone.
    const fronts = [];
    for (const b of this.sc.batches.values()) {
      if (spent(SL[133])) yield;
      if (/^front_/.test(b.prop))
        for (let i = 0; i < b.mats.length; i += 16) {
          if (spent(SL[132])) yield;
          const m = b.mats,
            X = new Vector3(m[i], m[i + 1], m[i + 2]).normalize(),
            Zv = new Vector3(m[i + 8], m[i + 9], m[i + 10]).normalize();
          fronts.push({ p: new Vector3(m[i + 12], m[i + 13], m[i + 14]), X, Zv });
        }
    }
    fronts.sort((a, b) => a.p.x - b.p.x || a.p.z - b.p.z);
    this.shopFronts = fronts;
    const laid = [];
    for (const fr of fronts) {
      if (spent()) yield;
      if (Math.abs(fr.Zv.y) > 0.2 || rng() > 0.5) continue;
      const kind = rng() < 0.3 ? 1 : rng() < 0.3 ? 2 : 0,
        L = kind === 1 ? 4.5 + rng() * 2.5 : kind === 2 ? 1.6 + rng() * 0.9 : 2.2 + rng() * 1.6,
        Wd = kind === 1 ? 1.3 : kind === 2 ? L : 1.3 + rng() * 0.8,
        c = fr.p.clone().addScaledVector(fr.Zv, Wd + 0.9);
      // (four numbers the flat rugs drew their colours with: drawn still, so that every rug after this one lies where it lay)
      pick();
      pick();
      pick();
      pick();
      // (on the street itself, at its own height: not at a front on a roof, nor one whose doorstep is a ramp)
      if (!this.roadNear(c.x, c.y - 0.5, c.y + 0.5, c.z, 0.5)) continue;
      // (…nor where a ramp or a roof comes down over it: the owner, "exit ramp and a rug are clipping")
      {
        // (where it is in the market's own measure: metres along, metres across. The ramps are the terrace's strip from the
        //  foot of the way up to its top, and from the last roof down to the street.)
        let bu = Math.round(baz.u0),
          bd = 1e9;
        for (let u = Math.round(baz.u0) - 20; u <= Math.round(baz.u1) + 20; u += 3) {
          if (spent(SL[147])) yield;
          const q = this.frame(u),
            d = Math.abs((c.x - q.p.x) * q.t.x + (c.z - q.p.z) * q.t.z);
          if (d < bd) ((bd = d), (bu = u));
        }
        const q = this.frame(bu),
          sm = (bu - baz.u0) * ds,
          lat = (c.x - q.p.x) * q.r.x + (c.z - q.p.z) * q.r.z,
          inBand = Math.abs(lat - Z.roofLat) < Z.roofHw + Wd + 1.2;
        if (inBand && ((sm > Z.ramp[0] - L - 3 && sm < Z.ramp[1] + L + 3) || (sm > Z.roofEnd - L - 3 && sm < Z.roofEnd + Z.down + L + 6))) continue;
      }
      if (laid.some((o) => Math.hypot(o.x - c.x, o.z - c.z) < o.r + L + 0.8)) continue;
      laid.push({ x: c.x, z: c.z, r: L });
      // ITS WOOLS: one of the colourways, ground and border sometimes changed about; an old rug is faded (every dye a little
      // toward grey) and more worn. And what it comes to from far off: each wool by its share of the design.
      const way = RUG_DYES[Math.floor(look() * RUG_DYES.length)],
        swap = look() < 0.35,
        age = look(),
        fade = (c3) => {
          const g = (c3[0] + c3[1] + c3[2]) / 3;
          return c3.map((v) => v + (g * 1.15 - v) * 0.3 * age);
        },
        dye = [fade(way[swap ? 1 : 0]), fade(way[swap ? 0 : 1]), fade(way[2]), way[3]],
        seed = [look(), look()],
        which = look();
      // (the face it lies on: the street's, by the way the shop's wall runs and the way it looks)
      const n = new Vector3().crossVectors(fr.Zv, fr.X).normalize(),
        flip = n.y < 0;
      if (flip) n.negate();
      const far = (mean) => [0, 1, 2].map((k) => mean[0] * dye[3][k] + mean[1] * dye[0][k] + mean[2] * dye[1][k] + mean[3] * dye[2][k]);
      if (kind === 2) {
        // a round one: a quarter of the picture, mirrored both ways
        const D = A.round[Math.floor(which * A.round.length)];
        f = { p: c, t: fr.X, r: fr.Zv, n, flip };
        rug = { seed, age, round: 1, body: L * (1 - A.rfringe), wall: L + 0.9, dye: [...dye, far(D.mean)] };
        const b = P.length / 3;
        for (const [s, u] of [
          [-L, D.u0],
          [0, D.u1],
          [L, D.u0],
        ])
          for (const [a, v] of [
            [-L, D.v0],
            [0, D.v1],
            [L, D.v0],
          ])
            pt(s, a, u, v);
        for (let i = 0; i < 2; i++)
          for (let j = 0; j < 2; j++) {
            const q = [b + i * 3 + j, b + (i + 1) * 3 + j, b + (i + 1) * 3 + j + 1, b + i * 3 + j, b + (i + 1) * 3 + j + 1, b + i * 3 + j + 1];
            if (!flip) q.reverse();
            I.push(...q);
          }
      } else {
        // a long one (a runner is the same, narrow): an end with its fringe, its medallion as many times as its length
        // wants, the other end. Never wider than four fifths of its half length, so a short rug's medallion is not squashed
        // flat; it keeps the side it has against the shop.
        const tip = kind === 1 ? L : L + 0.4, // (how far its fringe reaches, as before)
          hw = Math.min(Wd, 0.8 * L),
          D = A.long[Math.floor(which * A.long.length)],
          cap = A.cap * hw,
          n1 = Math.max(1, Math.round((2 * (tip - cap)) / (A.unit * hw))),
          step = (2 * (tip - cap)) / n1;
        f = { p: c.clone().addScaledVector(fr.Zv, hw - Wd), t: fr.X, r: fr.Zv, n, flip };
        rug = { seed, age, round: 0, body: tip - A.fringe * hw, wall: hw + 0.9, dye: [...dye, far(D.mean)] };
        strip(-tip, -tip + cap, D.cap[0], D.cap[1], hw, D.u0, D.u1);
        for (let i = 0; i < n1; i++) {
          if (spent(SL[134])) yield;
          strip(-tip + cap + i * step, -tip + cap + (i + 1) * step, D.unit[0], D.unit[1], hw, D.u0, D.u1);
        }
        strip(tip - cap, tip, D.cap[1], D.cap[0], hw, D.u0, D.u1);
      }
    }
    this.stats.rugs = laid.length;
    if (I.length) {
      const g = new BufferGeometry(),
        put = (name, arr, size) => g.setAttribute(name, new BufferAttribute(new Float32Array(arr), size));
      put('position', P, 3);
      put('normal', Nn, 3);
      put('aRugUv', UV, 2);
      put('aRug', RG, 4);
      put('aShape', SH, 4);
      put('aDyeA', DY[0], 3);
      put('aDyeB', DY[1], 3);
      put('aDyeC', DY[2], 3);
      put('aDyeD', DY[3], 3);
      put('aFar', DY[4], 3);
      g.setIndex(I);
      const m = new Mesh(g, rugMaterial(this.gfx, (this._lifeInstalls = this._lifeInstalls || [])));
      m.name = 'rugs and tile laid in the streets of the market';
      m.matrixAutoUpdate = false;
      m.renderOrder = 2;
      m.receiveShadow = true; // (a shop's shadow falls on its rug as it does on the street)
      m.userData.liquid = true; // (laid on the road: not a thing that could float)
      m.userData.light = true; // (…nor one that is in the road: tools/full-audit.mjs)
      this.group.add(m);
    }
    if (spent()) yield;
    // THE SIGN: over the road ON THE WAY to the market, 230 m before it, where the road comes out of the bend after the Firefall
    // (the owner, of one hung sixty metres before the market, which is over the wide part of it: "the sign should be over the
    // road approaching the market, not over the market"). Its foot thirty-five metres up, facing whoever is coming.
    {
      const q = this.frame(Math.round(baz.u0 - 230 / ds)),
        y0 = q.p.y + 48,
        yaw = Math.atan2(-q.t.x, -q.t.z),
        sign = this._mover('neonsign', (o, t) => {
          o.position.y = y0 + Math.sin(t * 0.7) * 0.9;
          o.rotation.set(Math.sin(t * 0.43) * 0.02, yaw, Math.sin(t * 0.55) * 0.025);
        });
      sign.position.set(q.p.x, y0, q.p.z);
      sign.rotation.y = yaw;
    }
    if (spent()) yield;
    // THE SHOPS' SIGNS: twenty-four of them at most, each a different one, never two within fifty-two metres, each facing whoever is coming down
    // the street (turned a little in towards it), its foot fourteen to nineteen metres over the street; and where the roof
    // under it is one that is driven on, twenty-seven: twenty clear of the cars up there. (The owner: "if it is the roof part
    // we drive on ensure it is high enough so we don't hit it".)
    {
      const up = [],
        n0 = Math.round(baz.u0),
        n1 = Math.round(baz.u1);
      let k = 0;
      for (const fr of this.shopFronts) {
        if (spent()) yield;
        if (up.length >= 24 || rng() > 0.12 || up.some((o) => Math.hypot(o.x - fr.p.x, o.z - fr.p.z) < 52)) continue;
        // which way the road runs here
        let bu = n0,
          bd = 1e9;
        for (let u = n0; u <= n1; u += 3) {
          if (spent(SL[137])) yield;
          const q = this.frame(u),
            d = Math.abs((fr.p.x - q.p.x) * q.t.x + (fr.p.z - q.p.z) * q.t.z);
          if (d < bd) ((bd = d), (bu = u));
        }
        const q = this.frame(bu),
          x = fr.p.x - fr.Zv.x * 2.5,
          z = fr.p.z - fr.Zv.z * 2.5,
          roof = this.roadNear(x, fr.p.y + 3, fr.p.y + 16, z, 9),
          y = fr.p.y + (roof ? 27 : 14 + rng() * 5) + 5.4,
          inward = Math.sign(fr.Zv.x * q.r.x + fr.Zv.z * q.r.z) || 1;
        up.push({ x: fr.p.x, z: fr.p.z });
        this.sc.add('shopsign' + ((k++ * 7) % 24), x, y, z, Math.atan2(-q.t.x, -q.t.z) - inward * 0.3, 0.9 + rng() * 0.25);
      }
      this.stats.shopSigns = up.length;
    }
    if (spent()) yield;
    // WHAT IS PARKED AT THE DOOR (track/layouts/deeps.js `BAZAAR.lots`: the two strips against the kerbs before the first
    // buildings, which a car cannot drive through). Haulers and tankers nose in to the road, two deep, with trikes and
    // freight sleds in what room is left; none of them quite square.
    {
      const KINDS = ['hauler', 'tanker', 'hauler', 'trike', 'tanker', 'hauler', 'skiff', 'tanker'];
      let k = 0;
      for (const lot of Z.lots || []) {
        if (spent(SL[138])) yield;
        const sd = Math.sign(lot.a);
        for (let sm = lot.s0 + 5; sm < lot.s1 - 3;) {
          if (spent()) yield;
          const prop = KINDS[k++ % KINDS.length],
            long = prop === 'hauler' || prop === 'tanker',
            wide = long ? 6.6 : 5.2,
            q = this.frame(Math.round(baz.u0 + (sm + wide / 2) / ds)),
            lat = lot.a + sd * (long ? 0.6 : 4.2) + (rng() - 0.5) * 1.2,
            // (its nose towards the middle of the road)
            ry = Math.atan2(-q.r.x * sd, -q.r.z * sd) + (rng() - 0.5) * 0.24;
          this.sc.add(
            prop,
            q.p.x + q.r.x * lat,
            q.p.y,
            q.p.z + q.r.z * lat,
            prop === 'skiff' ? ry + 1.5708 : ry,
            long ? 1 + rng() * 0.12 : 1,
            rng.pick(BRIGHT),
          );
          sm += wide + 0.8 + rng() * 1.5;
        }
      }
    }
  }

  // ── a buttress on the blank wall over the High Road ───────────────────────
  // (The owner, of the stepped rock by the Firefall and then of the wall over the High Road along the Cauldron's lake, two
  // hundred metres of it with nothing on it: "it is weird this is the only rock outcropping .. maybe add 1 here too .. does not need
  // all the lava but needs to be a nice rock formation similarly without as much glow".) A BUTTRESS of the canyon's own rock
  // standing out of that wall: six courses of it, each sixteen metres deep, the lowest a hundred and sixty metres long and
  // forty-four proud of the wall and beginning seven metres over the road (low enough to be lit by the lake), each above it shorter
  // and less proud, so that it goes up in ledges; every course ragged along its edge, and its face following the wall it
  // grows from. The land's colours, the land's material; no fire in it but a dull red under its lowest ledges.
  *_outcrop() {
    const cf = this.feature('The Cauldron');
    if (!cf) return;
    if (spent()) yield;
    // WHERE. The wall he circled is the one over the HIGH ROAD where it runs along the north shore of the Cauldron's lake (the
    // first one of these was put over the circuit's own road beyond the jump, which is another wall: "you never added the
    // rock outcropping here I asked for"). It is found from the Cauldron itself, so that it stays with the lake if the lap
    // is ever moved: 136 m on from the middle of the jump and 174 m to its right, and then whichever route's road is
    // nearest to that.
    const t = this.track,
      fm = this.frame(Math.round((cf.u0 + cf.u1) / 2)),
      tx = fm.p.x + fm.t.x * 136 + fm.r.x * 174,
      tz = fm.p.z + fm.t.z * 136 + fm.r.z * 174;
    let road = null,
      at = 0,
      bd = 150;
    for (const R of t.routes || []) {
      if (spent(SL[140])) yield;
      for (let i = 0; i < R.count; i++) {
        if (spent(SL[139])) yield;
        const d = Math.hypot(R.pos[i * 3] - tx, R.pos[i * 3 + 2] - tz);
        if (d < bd) ((bd = d), (road = R), (at = i));
      }
    }
    if (!road) return;
    if (spent()) yield;
    // a place on that road: where it is, and which way is across it
    const ds = road.ds || t.ds,
      frameAt = (i) => {
        const a = Math.max(0, Math.min(road.count - 2, Math.round(i))),
          dx = road.pos[a * 3 + 3] - road.pos[a * 3],
          dz = road.pos[a * 3 + 5] - road.pos[a * 3 + 2],
          l = Math.hypot(dx, dz) || 1;
        return { p: { x: road.pos[a * 3], y: road.pos[a * 3 + 1], z: road.pos[a * 3 + 2] }, r: { x: dz / l, z: -dx / l }, hw: 10 };
      },
      u0 = at,
      f0 = frameAt(u0),
      R0 = f0.r,
      // (on the side that is wall, not lake: whichever is higher a hundred and forty metres out)
      side = this._hAt(f0.p.x + R0.x * 140, f0.p.z + R0.z * 140) > this._hAt(f0.p.x - R0.x * 140, f0.p.z - R0.z * 140) ? 1 : -1,
      hsh = (a, b) => {
        const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
        return v - Math.floor(v);
      },
      pos = [],
      col = [],
      heat = [],
      idx = [],
      STEP = 7,
      put = (x, y, z, sl, hot = 0) => {
        pos.push(x, y, z);
        col.push(...landColour('slate', x, y, z, sl, 300));
        heat.push(hot);
        return pos.length / 3 - 1;
      };
    let made = 0;
    for (let c = 0; c < 6; c++) {
      if (spent()) yield;
      const y0 = f0.p.y + 7 + c * 16,
        y1 = y0 + 16,
        L = 82 - c * 10.5,
        P = 44 - c * 6,
        n = Math.round((2 * L) / STEP),
        mid = (hsh(c, 9) - 0.5) * 14; // (no course is centred on the one under it)
      let prev = null;
      for (let i = 0; i <= n; i++) {
        if (spent()) yield;
        const sm = mid - L + (i / n) * 2 * L,
          f = frameAt(u0 + sm / ds),
          R = f.r,
          hit = this._wall(f.p.x, f.p.z, R.x * side, R.z * side, y0 + 8, f.hw + 1.5, 240);
        if (!hit) {
          prev = null;
          continue;
        }
        const k = (sm - mid) / L,
          d = P * Math.pow(Math.max(0, 1 - k * k), 0.55) * (0.72 + 0.56 * hsh(i * 3 + c * 17, c)) + 1.5,
          ox = -R.x * side,
          oz = -R.z * side,
          bump = (hsh(i, c + 40) - 0.5) * 3,
          row = [
            put(hit.x + ox * d * 0.86, y0, hit.z + oz * d * 0.86, 1.4, c < 3 ? 0.34 - c * 0.1 : 0), // foot of its face (a dull red under the lowest three ledges, no more)
            put(hit.x + ox * d, y0 + 9, hit.z + oz * d, 1.4), // its brow
            put(hit.x + ox * d * 0.94, y1 + bump, hit.z + oz * d * 0.94, 1.4), // the edge of its top
            put(hit.x - ox * 5, y1 + bump + 0.6, hit.z - oz * 5, 0.2), // …which runs back into the wall
            put(hit.x - ox * 5, y0 - 1, hit.z - oz * 5, 1.4), // (and its underside, which is seen from the road)
          ];
        if (prev)
          for (const [a, b] of [
            [0, 1],
            [1, 2],
            [2, 3],
            [4, 0],
          ])
            side > 0 ? idx.push(prev[a], prev[b], row[a], prev[b], row[b], row[a]) : idx.push(prev[a], row[a], prev[b], prev[b], row[a], row[b]);
        prev = row;
        made++;
      }
    }
    if (!idx.length) return;
    let g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
    g.setAttribute('heat', new BufferAttribute(new Float32Array(heat), 1));
    g.setIndex(idx);
    if (g.index) g = g.toNonIndexed();
    g.computeVertexNormals();
    const m = new Mesh(g, this.rockMat || this.terrainMat);
    m.name = "the buttress of rock on the wall over the High Road, by the Cauldron's lake";
    m.matrixAutoUpdate = false;
    m.receiveShadow = true;
    this.group.add(m);
    this.stats.outcrop = `${made} over ${road.name} at ${u0}, side ${side}`;
  }

  // ── the island in the Trident: a volcano ──
  // (The owner, looking down on the rock the three roads part round: "could this large rock in the middle that the track go
  // around have a lava-y volcanic crater on the top and be oozing lava down all sides".) The rock is the land's own, a peak
  // a hundred and fifty metres over the lake. This finds it (the highest ground in the Trident that stands ALONE: lower all
  // round, 130 m out, by fifty metres), sets a CRATER on its summit (a rim of crags round a pool of lava, of the land's rock
  // and colours, with a notch in the rim for every flow), and lets TEN FLOWS out of the notches: each goes outward and
  // DOWNHILL over the land as it finds it (the steepest way, with a wander), widening, to the lake, or to within a few
  // metres of a road, where it thins away into the rock. The same lava as every flow here (render/Lava.js). The show keeps
  // the crater spitting (shows/deeps.js, `st.volc`).
  // IT IS SOLID FROM OUTSIDE, AND THAT IS MEASURED. (The owner, 14 December, from the road below it: "this volcano I have
  // xray vision up through it". A ray from his eye through the pool he saw met the crater's rock 29 m in front of the pool
  // and was not stopped by it: the crater's triangles were wound facing DOWN and the rock is drawn from its front only, so
  // from outside the near half of the crater was never drawn, and what looked like a crater from above was the inside of
  // its far half.) The land's peak is a spike and the crater a drum 21 m in radius set over it, so under the crater's
  // skin there is a hollow, more than fifty metres deep in places. Three things close it: the skin faces OUT; its lowest
  // ring is sunk under the land AS IT IS DRAWN all the way along its edge (it was sunk under `_hAt`, the land smoothed: on
  // a cliff the two are metres apart, and at two bearings of the forty the edge hung four and seven metres clear of the
  // rock); and the pool has a brim that goes down into the rock (its flat edge stood up to 0.6 m over the floor of every
  // notch: a slit into the hollow). `node tools/see-through-audit.mjs deeps ring <x,y,z of the pool>` (and `roads`) casts
  // rays from 270 cameras round it and names every one that sees into something: run it after changing anything here.
  *_volcano() {
    this.volcano = null;
    const w0 = this.feature('The Weave'),
      c0 = this.feature('The Cauldron');
    if (!w0 || !c0) return;
    if (spent()) yield;
    let x0 = 1e9,
      x1 = -1e9,
      z0 = 1e9,
      z1 = -1e9;
    for (let u = w0.u0; u <= c0.u1; u += 8) {
      if (spent(SL[124])) yield;
      const f = this.frame(u);
      x0 = Math.min(x0, f.p.x);
      x1 = Math.max(x1, f.p.x);
      z0 = Math.min(z0, f.p.z);
      z1 = Math.max(z1, f.p.z);
    }
    const H = (x, z) => this._hAt(x, z);
    let best = null;
    for (let z = z0 - 260; z <= z1 + 260; z += 25) {
      if (spent()) yield;
      for (let x = x0 - 260; x <= x1 + 260; x += 25) {
        if (spent(SL[125])) yield;
        const h = H(x, z);
        if (h < 70 || h > 215 || (best && h <= best.h)) continue;
        let alone = true;
        for (let k = 0; k < 8 && alone; k++) if (H(x + Math.cos(k * 0.7854) * 130, z + Math.sin(k * 0.7854) * 130) > h - 50) alone = false;
        if (alone) best = { x, z, h };
      }
    }
    if (!best) return;
    for (let dz = -24; dz <= 24; dz += 3) {
      if (spent(SL[127])) yield;
      for (let dx = -24; dx <= 24; dx += 3) {
        if (spent(SL[126])) yield;
        const h = H(best.x + dx - (best.dx || 0), best.z + dz - (best.dz || 0));
        if (h > best.h) Object.assign(best, { h, x: best.x + dx - (best.dx || 0), z: best.z + dz - (best.dz || 0), dx, dz });
      }
    }
    if (spent()) yield;
    const cx = best.x,
      cz = best.z,
      RP = 12, // (the pool's radius)
      yp = best.h + 2.5, // (and its surface)
      NA = 40,
      NF = 10,
      rng = makeRng(8817),
      flows = [];
    for (let f = 0; f < NF; f++) {
      if (spent(SL[128])) yield;
      flows.push({ a: ((f + 0.15 + rng() * 0.55) / NF) * 6.2832, ph: rng() * 6.28, w: 0.85 + rng() * 0.4 });
    }
    // how much of a notch the rim has at an angle (1 in the middle of one), and how craggy it is there
    const notch = (a) => {
        let n = 0;
        for (const fl of flows) {
          let d = (a - fl.a) % 6.2832;
          if (d > 3.1416) d -= 6.2832;
          if (d < -3.1416) d += 6.2832;
          n = Math.max(n, 1 - (Math.abs(d) * (RP + 4)) / (3.4 * fl.w));
        }
        return smoothstep(Math.max(0, n));
      },
      crag = (a, k) => 0.5 + 0.3 * Math.sin(a * 5 + k) + 0.2 * Math.sin(a * 11 + k * 2.3),
      RING = [RP - 1, RP + 1.2, RP + 4, RP + 9, RP + 16, RP + 25];
    // THE ROCK AS IT IS DRAWN. (`_hAt` is the land's heights smoothed between its corners: the land as drawn is flat facets
    // ten metres and more across, and on a slope as steep as this the two are metres apart. The owner: "lava flows are
    // clipping into the rock".) Every triangle of the land within reach of the island is taken, sorted into squares of
    // eight metres, and the height under a place is the highest of the triangles it is over: the surface itself, exactly.
    // The crater is set on it, and then the crater's own triangles are taken too, for the flows to lie on.
    const REACH = 420,
      CELL = 8,
      T = [],
      grid = new Map(),
      va = new Vector3(),
      vb = new Vector3(),
      vc = new Vector3();
    const take = (o) => {
      const P = o.geometry.attributes.position,
        ix = o.geometry.index,
        n = ix ? ix.count : P.count;
      for (let t = 0; t < n; t += 3) {
        va.fromBufferAttribute(P, ix ? ix.getX(t) : t);
        if (Math.abs(va.x - cx) > REACH + 60 || Math.abs(va.z - cz) > REACH + 60) continue; // (in the mesh's own space: the land's meshes are not moved)
        vb.fromBufferAttribute(P, ix ? ix.getX(t + 1) : t + 1);
        vc.fromBufferAttribute(P, ix ? ix.getX(t + 2) : t + 2);
        va.applyMatrix4(o.matrixWorld);
        vb.applyMatrix4(o.matrixWorld);
        vc.applyMatrix4(o.matrixWorld);
        const k = T.length;
        T.push(va.x, va.y, va.z, vb.x, vb.y, vb.z, vc.x, vc.y, vc.z);
        for (let gz = Math.floor(Math.min(va.z, vb.z, vc.z) / CELL); gz <= Math.floor(Math.max(va.z, vb.z, vc.z) / CELL); gz++)
          for (let gx = Math.floor(Math.min(va.x, vb.x, vc.x) / CELL); gx <= Math.floor(Math.max(va.x, vb.x, vc.x) / CELL); gx++) {
            const key = gx * 100003 + gz;
            let L = grid.get(key);
            if (!L) grid.set(key, (L = []));
            L.push(k);
          }
      }
    };
    this.group.updateWorldMatrix(true, true);
    this.group.traverse((o) => {
      if (o.isMesh && (o.material === this.terrainMat || o.material === this.rockMat)) take(o);
    });
    if (spent()) yield;
    const G = (x, z) => {
      const L = grid.get(Math.floor(x / CELL) * 100003 + Math.floor(z / CELL));
      let best = -1e9;
      if (L)
        for (const k of L) {
          const ax = T[k],
            az = T[k + 2],
            bx = T[k + 3],
            bz = T[k + 5],
            c1 = T[k + 6],
            c3 = T[k + 8],
            d = (bz - c3) * (ax - c1) + (c1 - bx) * (az - c3);
          if (Math.abs(d) < 1e-9) continue;
          const u = ((bz - c3) * (x - c1) + (c1 - bx) * (z - c3)) / d,
            v = ((c3 - az) * (x - c1) + (ax - c1) * (z - c3)) / d,
            w = 1 - u - v;
          if (u < -0.001 || v < -0.001 || w < -0.001) continue;
          const y = u * T[k + 1] + v * T[k + 4] + w * T[k + 7];
          if (y > best) best = y;
        }
      return best > -1e8 ? best : H(x, z);
    };
    // THE CRATER'S FOOT IS UNDER THE ROCK, ALL THE WAY ROUND. Its lowest ring is a polygon of forty straight edges, and an
    // edge that is under the land at both its ends can still stand clear of it between them. So each corner goes SINK
    // metres under the LOWEST land there is under the two edges that meet at it (looked at every quarter of a metre). Then
    // no point of the edge is over the land, nothing can be seen under the crater's skirt, and no part of it floats.
    // (Measured on the finished mesh, 15 December, every three centimetres of the edge: nowhere less than 2.49 m under.)
    const SINK = 2.5,
      foot = [];
    for (let i = 0; i < NA; i++) {
      if (spent()) yield;
      const a = (i / NA) * 6.2832,
        x = cx + Math.cos(a) * RING[5],
        z = cz + Math.sin(a) * RING[5];
      let lo = G(x, z);
      for (const sd of [-1, 1]) {
        const b = ((i + sd) / NA) * 6.2832,
          ex = cx + Math.cos(b) * RING[5] - x,
          ez = cz + Math.sin(b) * RING[5] - z,
          n = Math.ceil(Math.hypot(ex, ez) / 0.25);
        for (let k = 1; k <= n; k++) lo = Math.min(lo, G(x + (ex * k) / n, z + (ez * k) / n));
      }
      foot.push(lo - SINK);
    }
    // (how steep the land is at a place, as the land itself reckons it when it chooses its colour: world/Terrain.js, over
    //  one of its own squares either way, 10.5 m here: `_land`)
    const LC = 10.5,
      steep = (x, z) => Math.hypot(H(x + LC, z) - H(x - LC, z), H(x, z + LC) - H(x, z - LC)) / (2 * LC);
    // the crater's rock, ring j at corner i (angle a): how high. (The three outer rings are set on the land as drawn, `G`.)
    const ringY = (j, i, a) => {
      const n = notch(a),
        crest = lerp(yp + 5.5 + 3.5 * crag(a, 1), yp + 0.15, n);
      if (j === 0) return yp - 1.8;
      if (j === 1) return lerp(yp + 1.3, yp - 0.4, n);
      if (j === 2) return crest;
      if (j === 5) return foot[i];
      const land = G(cx + Math.cos(a) * RING[j], cz + Math.sin(a) * RING[j]);
      return j === 3 ? Math.max(land + 1.6, crest - 7 - 2 * crag(a, 4)) : land + 0.7 + 0.8 * crag(a, 7);
    };
    // the crater
    {
      const pos = [],
        col = [],
        heat = [],
        idx = [];
      for (let j = 0; j < RING.length; j++) {
        if (spent()) yield;
        for (let i = 0; i < NA; i++) {
          if (spent(SL[129])) yield;
          const a = (i / NA) * 6.2832,
            x = cx + Math.cos(a) * RING[j],
            z = cz + Math.sin(a) * RING[j],
            y = ringY(j, i, a),
            n = notch(a);
          pos.push(x, y, z);
          // (the land's colours, by the land's own sums: the throat and the wall under the crest are cliff, the crest a
          //  crest; and the two rings that lie on the land are as steep as THE LAND is there, so the skirt is the colour
          //  of the rock it goes into. Given a gentle slope, as they were, they are the pale colour of level ground, and
          //  on this peak, which is cliff all round, the crater's foot showed as a pale band with a hard edge.)
          col.push(...landColour('slate', x, y, z, j < 2 || j === 3 ? 1.4 : j === 2 ? 0.4 : steep(x, z), 300));
          heat.push(j < 2 ? 1 : j === 2 ? 0.3 + 0.6 * n : j === 3 ? 0.75 * n : j === 4 ? 0.4 * n : 0);
          if (j) {
            // (WOUND TO FACE UP AND OUT. The rock is drawn from its front only, like all the land: wound the other way
            //  round, as these were, the crater is drawn from underneath and from inside, and seen through from outside.)
            const A = (j - 1) * NA + i,
              B = (j - 1) * NA + ((i + 1) % NA);
            idx.push(A, B, A + NA, B, B + NA, A + NA);
          }
        }
      }
      let g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
      g.setAttribute('heat', new BufferAttribute(new Float32Array(heat), 1));
      g.setIndex(idx);
      if (g.index) g = g.toNonIndexed();
      g.computeVertexNormals();
      const m = new Mesh(g, this.rockMat || this.terrainMat);
      m.name = "the crater on the Trident's island";
      m.matrixAutoUpdate = false;
      m.receiveShadow = true;
      this.group.add(m);
      m.updateWorldMatrix(true, false);
      take(m); // (the flows lie on the crater where it is the higher)
    }
    if (spent()) yield;
    // the pool, and the flows out of it
    const FL = { pos: [], uv: [], fq: [], idx: [] },
      feet = [],
      STEP = 1.4;
    {
      const b = 0;
      FL.pos.push(cx, yp + 0.25, cz);
      FL.uv.push(RP, RP);
      FL.fq.push(1, 3.3);
      for (let i = 0; i < NA; i++) {
        if (spent(SL[141])) yield;
        const a = (i / NA) * 6.2832;
        FL.pos.push(cx + Math.cos(a) * (RP + 0.9), yp, cz + Math.sin(a) * (RP + 0.9));
        FL.uv.push(RP + Math.cos(a) * RP, RP + Math.sin(a) * RP);
        FL.fq.push(0.35, 3.3);
        FL.idx.push(b, b + 1 + ((i + 1) % NA), b + 1 + i);
      }
      // ITS BRIM. (The pool was a flat sheet that stopped at its edge. Round most of the crater that edge is inside the
      //  rock; in the floor of a notch, which is 0.4 m under the pool for the lava to run out over, it stood up to 0.6 m
      //  clear of the rock on either side of the flow: a sheet with nothing under it, and a slit into the hollow of the
      //  mountain for an eye looking in along the notch.) The lava's edge turns down: a metre lower, 0.7 m further out,
      //  which is 0.7 m or more under the rock all the way round. In a notch it is the rounded lip of a thick body lying
      //  on the rock, cooled to its dark rind with the seam of fire where it touches (`fq` 0: render/Lava.js); everywhere
      //  else it is inside the rock, unseen.
      for (let i = 0; i < NA; i++) {
        const a = (i / NA) * 6.2832,
          k = (RP + 1.6) / (RP + 0.9);
        FL.pos.push(cx + Math.cos(a) * (RP + 1.6), yp - 1, cz + Math.sin(a) * (RP + 1.6));
        FL.uv.push(RP + Math.cos(a) * RP * k, RP + Math.sin(a) * RP * k);
        FL.fq.push(0, 3.3);
        FL.idx.push(b + 1 + i, b + 1 + ((i + 1) % NA), b + 1 + NA + i, b + 1 + ((i + 1) % NA), b + 1 + NA + ((i + 1) % NA), b + 1 + NA + i);
      }
    }
    for (const [f, fl] of flows.entries()) {
      if (spent()) yield;
      let x = cx + Math.cos(fl.a) * (RP - 0.5),
        z = cz + Math.sin(fl.a) * (RP - 0.5),
        dx = Math.cos(fl.a),
        dz = Math.sin(fl.a),
        end = 0; // (1: the lake, 2: a road in the way)
      const path = [];
      for (let k = 0; k < 700 && !end; k++) {
        if (spent()) yield;
        const r = Math.hypot(x - cx, z - cz),
          y = G(x, z);
        path.push({ x, y, z, dx, dz, r });
        if (r > RING[5] && y < 0.6) end = 1;
        else if (r > RING[5] + 6 && this.roadNear(x, y - 14, y + 14, z, 9)) end = 2;
        else if (r > REACH) end = 2;
        // the way down from here, and a wander on it; out of the crater it goes straight out
        const gx = G(x + 3, z) - G(x - 3, z),
          gz = G(x, z + 3) - G(x, z - 3),
          gl = Math.hypot(gx, gz),
          keep = r < RING[3] ? 1 : 0.42,
          m = r < RING[3] ? 0 : Math.sin(k * 0.12 + fl.ph) * 0.24;
        let nx = dx * keep - (gl > 0.05 ? (gx / gl) * (1 - keep) : 0) - dz * m,
          nz = dz * keep - (gl > 0.05 ? (gz / gl) * (1 - keep) : 0) + dx * m;
        const nl = Math.hypot(nx, nz) || 1;
        dx = nx / nl;
        dz = nz / nl;
        x += dx * STEP;
        z += dz * STEP;
      }
      if (path.length < 12) continue;
      const b = FL.pos.length / 3,
        N = path.length,
        ACROSS = [-1, -0.5, 0, 0.5, 1];
      let run = 0;
      path.forEach((p, k) => {
        // (it springs from the pool; it is widest low down; where a road stops it, it thins to nothing over its last 25 m)
        const w = fl.w * (1.5 + 2.7 * smoothstep(k / 70)) * Math.min(1, 0.45 + k / 9) * (end === 2 ? Math.min(1, (N - 1 - k) / 18 + 0.05) : 1);
        if (k) run += Math.hypot(p.x - path[k - 1].x, p.z - path[k - 1].z, (p.y - path[k - 1].y) * 0.5);
        for (const e of ACROSS) {
          const ex = p.x - p.dz * e * w,
            ez = p.z + p.dx * e * w,
            // (on the rock here, and on the rock half a step up and down the flow from here, whichever is highest: a flow
            //  laid in straight pieces over a ridge would otherwise cut the corner of it)
            top = Math.max(G(ex, ez), G(ex + p.dx * STEP * 0.5, ez + p.dz * STEP * 0.5), G(ex - p.dx * STEP * 0.5, ez - p.dz * STEP * 0.5)),
            lift = 0.4 + 0.55 * (1 - e * e);
          // (and through its notch in the rim it runs at the height of the pool)
          FL.pos.push(ex, Math.max(top + lift, p.r < RP + 4.4 ? yp + 0.2 + 0.2 * (1 - e * e) : -1e9), ez);
          FL.uv.push((e + 1) * w, run);
          FL.fq.push(1 - e * e, f * 1.37 + 5);
        }
        if (k) {
          const q = b + (k - 1) * 5;
          for (let i = 0; i < 4; i++) FL.idx.push(q + i, q + 5 + i, q + i + 1, q + i + 1, q + 5 + i, q + 6 + i);
        }
      });
      if (end === 1) feet.push({ x: path[N - 1].x, y: 0.5, z: path[N - 1].z, w: 7 });
    }
    {
      const g = new BufferGeometry(),
        uT = this._fallTime || (this._fallTime = { value: 0 });
      if (!this.timeUniforms.includes(uT)) this.timeUniforms.push(uT);
      g.setAttribute('position', new BufferAttribute(new Float32Array(FL.pos), 3));
      g.setAttribute('uv', new BufferAttribute(new Float32Array(FL.uv), 2));
      g.setAttribute('fq', new BufferAttribute(new Float32Array(FL.fq), 2));
      g.setIndex(FL.idx);
      g.computeVertexNormals();
      const m = new Mesh(g, lavaFlowMaterial({ speed: 0.5 }, uT));
      m.name = "the Trident volcano's pool and the lava running down it";
      m.matrixAutoUpdate = false;
      m.userData.liquid = true;
      this.group.add(m);
    }
    for (const ft of feet) {
      if (spent(SL[131])) yield;
      (this.fallFeet = this.fallFeet || []).push(ft);
    }
    this.volcano = { x: cx, y: yp, z: cz, r: RP, flows: flows.length, feet: feet.length };
    this.stats.volcano = `${Math.round(cx)},${Math.round(yp)},${Math.round(cz)}: ${flows.length} flows, ${feet.length} to the lake`;
  }

  // ── …and over the market, where the canyon is too wide for those: lines from wall to wall high above it ──
  // (The owner: "market needs another ribbon or 2 in the upper air, it is open".) Five, sixty to a hundred and twenty metres
  // over the streets, each from one wall to a point on the other a little up or down the canyon, sagging deep.
  *_marketLines() {
    const baz = this.feature('The Bazaar'),
      rng = makeRng(2718);
    if (!baz) return;
    for (let k = 0; k < 5; k++) {
      const u = Math.round(baz.u0 + (baz.u1 - baz.u0) * (0.1 + 0.2 * k)),
        f = this.frame(u),
        g = this.frame(Math.round(u + (rng() - 0.5) * 110)),
        sd = k % 2 ? -1 : 1,
        Y = f.p.y + 62 + rng() * 58,
        Y2 = Y + (rng() - 0.5) * 36,
        l1 = Math.hypot(f.r.x, f.r.z) || 1,
        l2 = Math.hypot(g.r.x, g.r.z) || 1,
        A = this._wall(f.p.x, f.p.z, (-sd * f.r.x) / l1, (-sd * f.r.z) / l1, Y, 60, 520),
        B = this._wall(g.p.x, g.p.z, (sd * g.r.x) / l2, (sd * g.r.z) / l2, Y2, 60, 520);
      if (!A || !B) continue;
      const a = new Vector3(A.x, Y, A.z),
        b = new Vector3(B.x, Y2, B.z),
        span = a.distanceTo(b);
      if (span < 120 || span > 700) continue;
      this._stringLine(a, b, span * (0.05 + rng() * 0.04), new Vector3(f.t.x, 0, f.t.z).normalize(), rng, 0.75);
    }
  }

  // ── seams of fire in the canyon walls ─────────────────────────────────────
  // (A survey from the driver's seat: between one set piece and the next there was no lava to be seen in the walls at all.) A seam
  // is a crack the fire shows in: it starts at the lake and climbs the wall, wandering, thirty to a hundred metres, and throws off
  // a branch or two. All of them are one mesh of light (a wide soft glow with a bright line down the middle of it), laid on the
  // wall wherever the wall is, lofted walls included (`_wall`).
  *_seams() {
    const t = this.track,
      rng = makeRng(771),
      drop = this.feature('The Drop'),
      up = this.feature('The Updraft'),
      skip = ['The Bazaar', 'The Firefall'].map((n) => this.feature(n)).filter(Boolean),
      pos = [],
      col = [],
      idx = [],
      C = LAVA.bright;
    const ribbon = (pts, w0, gain) => {
      const b = pos.length / 3;
      pts.forEach((p, k) => {
        const f = k / (pts.length - 1),
          w = w0 * (1 - 0.7 * f),
          g = gain * (1 - 0.65 * f) * (k ? 1 : 0.4);
        for (const e of [-1, 0, 1]) {
          pos.push(p.x + p.tx * w * e, p.y, p.z + p.tz * w * e);
          col.push(e ? 0 : C[0] * g, e ? 0 : C[1] * g, e ? 0 : C[2] * g);
        }
        if (k) {
          const a = b + (k - 1) * 3;
          idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4);
        }
      });
    };
    if (spent()) yield;
    for (let u = drop.u1 + 60; u < up.u0 - 40; u += 26 + Math.floor(rng() * 30)) {
      if (spent()) yield;
      if (skip.some((f) => u > f.u0 - 40 && u < f.u1 + 40)) continue;
      const f = this.frame(u),
        l = Math.hypot(f.r.x, f.r.z) || 1;
      for (const side of [-1, 1]) {
        if (spent(SL[85])) yield;
        if (rng() < 0.3) continue;
        const dx = (f.r.x / l) * side,
          dz = (f.r.z / l) * side,
          tx = -dz,
          tz = dx,
          H = 30 + rng() * 75,
          // (round 12, DEEPS-G15, the owner's GPU review: "yellow lightning zigzags hang in the air over the lava canyon, with nothing
          //  that makes them". Each step of a seam jumped up to 3.5 m sideways every 6 m up, which drew lightning, not a crack; and
          //  where the wall stepped back between one height and the next the ribbon ran straight through the air across the ledge.
          //  Now a seam wanders as a crack does, its heading turning a little at each 4 m (it keeps its way: `vel`), it lies 0.3 m
          //  off the wall, and it STOPS where the wall steps back or forward more than 3 m between one point and the next.)
          climb = (y0, y1, off, drift) => {
            const pts = [];
            let vel = drift,
              last = null;
            for (let y = y0; y < y1; y += 4) {
              vel = vel * 0.75 + (rng() - 0.5) * 2.2 + drift * 0.25;
              off += vel;
              const hit = this._wall(f.p.x + tx * off, f.p.z + tz * off, dx, dz, y, f.hw + 1.5, 240);
              if (!hit) break;
              if (last !== null && Math.abs(hit.d - last) > 3) break;
              last = hit.d;
              if (this.roadNear(hit.x, y - 2, y + 2, hit.z, 9)) return []; // (no seam where any road, a route's included, is within nine metres of it)
              pts.push({ x: hit.x - dx * 0.3, y, z: hit.z - dz * 0.3, tx, tz, off });
            }
            return pts;
          },
          main = climb(2, H, (rng() - 0.5) * 20, 0);
        if (main.length < 5) continue;
        ribbon(main, 1.4 + rng() * 1.0, 0.4);
        ribbon(main, 0.35, 1.05);
        for (let b = 0; b < 2; b++) {
          const k = 1 + Math.floor(rng() * (main.length - 2)),
            br = climb(main[k].y, main[k].y + 12 + rng() * 22, main[k].off, (rng() < 0.5 ? -1 : 1) * (3 + rng() * 3));
          if (br.length < 3 || Math.abs(br[0].off - main[k].off) > 4) continue;
          br[0] = main[k];
          ribbon(br, 0.9, 0.32);
          ribbon(br, 0.24, 0.85);
        }
      }
    }
    if (!idx.length) return;
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
    g.setIndex(idx);
    const m = new Mesh(g, this.beamMat);
    m.name = 'seams of fire in the canyon walls';
    m.matrixAutoUpdate = false;
    m.renderOrder = 3;
    this.group.add(m);
  }

  // ── the Cinderback's place ────────────────────────────────────────────────
  // (A survey of the lap found two kilometres of dark canyon here with nothing in it; a Wyrm was put in it; the owner: "we have
  // wyrms on like 2 or 3 other maps already maybe you should be much more creative here? what about a demonic lava turtle".)
  // Something the size of a hill lives on a rock in the lake beside this road. The scenery finds where (on whichever side the
  // lake is open, most of the way along its reach), raises its rock and its nest's, lays its eggs, and cracks the road; the
  // show (shows/deeps.js, `st.ti`) is the animal, made of the `tort…` props.
  *_titan() {
    const hsh2 = (a, b) => {
      const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
    this.titan = null;
    const rf = this.feature('The Cinderback');
    if (!rf) return;
    if (spent()) yield;
    const u = Math.round(rf.u0 + (rf.u1 - rf.u0) * 0.58),
      f = this.frame(u),
      R = new Vector3(f.r.x, 0, f.r.z).normalize(),
      T = new Vector3(f.t.x, 0, f.t.z).normalize(),
      open = (sd) => [40, 64, 90].every((d) => this.land.heightAt(f.p.x + R.x * sd * (f.hw + d), f.p.z + R.z * sd * (f.hw + d)) < 0.4),
      side = open(1) ? 1 : open(-1) ? -1 : 1,
      SZ = 1.35, // (how big it is: its shell is 95 m by 120 at this. Everything of it, and its rock, goes by this)
      c = new Vector3(f.p.x + R.x * side * (f.hw + 66), 0, f.p.z + R.z * side * (f.hw + 66)),
      // it faces the cars that are coming, turned half towards the road: a turtle's neck is short, and its head has to be at the
      // road's edge by its own length
      F = T.clone()
        .multiplyScalar(-0.62)
        .addScaledVector(R, -side * 0.78)
        .normalize(),
      X = new Vector3(F.z, 0, -F.x),
      yI = f.p.y - 3;
    // ITS ROCK (the owner: "you could add lava rocks for it to stand on"; "this needs to look like it is part of the level and other
    // terrain"; and of the first, which was a smooth low dome: "the rock the turtle is on needs more cracks and lava and more
    // craggy .. lava is pouring out in all directions along the surface of the rock, but in natural flowing lines so you can
    // see the rock still"). An island of the canyon's own rock: flat enough on top to stand on, a little under the height of
    // the road; a ragged outline; flanks that come down to the lake in crags and ledges. The land's colours and the land's
    // material. And LAVA RUNS OFF IT ALL ROUND: rivulets that rise on the top (from under the thing that lies there), wander,
    // widen, and go down the flanks into the lake: the same lava as every flow here (render/Lava.js), laid on the rock's own
    // facets; the rock beside each is red hot (`heat`), and cracks of fire run off them. Between them the rock is rock.
    this.mounds = [];
    const rockMat = (this.rockMat = this.gfx.register(this.terrainMat.clone())),
      FL = { pos: [], uv: [], fq: [], idx: [] }, // (every rivulet on every rock: one mesh)
      CK = { pos: [], col: [], idx: [] }; // (and every crack)
    this._lifeInstalls.push(heatGlow(rockMat, { reach: 4.2, far: LIGHT.lakeFar, farGain: LIGHT.lakeGain, attr: true, grain: true }));
    const mound = (cx, cz, rx, rz, top, name, nflow, seed) => {
      const NA = 72,
        RR = [0, 0.25, 0.48, 0.66, 0.78, 0.86, 0.93, 1, 1.07, 1.15, 1.24, 1.34, 1.46, 1.6, 1.75],
        NR = RR.length,
        rng = makeRng(seed),
        P = new Float32Array(NA * NR * 3),
        tmp = [0, 0, 0],
        // how far out its edge is, that way: the outline is not an ellipse
        edge = (a) => (fbm3(Math.cos(a) * 1.6 + seed, Math.sin(a) * 1.6, 2.7, 3) - 0.5) * 0.5 + 0.1 * Math.sin(a * 5 + seed),
        flank = (rr) => smoothstep((rr - 0.8) / 0.5); // (0 on its top, 1 on its sides)
      for (let j = 0; j < NR; j++)
        for (let i = 0; i < NA; i++) {
          const a = (i / NA) * 6.2832,
            rr = RR[j],
            out = flank(rr),
            k = 1 + edge(a) * out,
            lx = Math.cos(a) * rx * rr * k,
            lz = Math.sin(a) * rz * rr * k,
            // (and no two of its facets alike: every corner is a few metres off where a plan would put it)
            x = cx + X.x * lx + F.x * lz + (hsh2(i + seed, j) - 0.5) * 5 * out,
            z = cz + X.z * lx + F.z * lz + (hsh2(i, j + seed) - 0.5) * 5 * out,
            drop = rr < 0.8 ? 0 : rr < 1 ? 3 * ((rr - 0.8) / 0.2) ** 2 : 3 + (top + 5) * Math.min(1, (rr - 1) / 0.6) ** 0.8,
            crag = Math.min(rr < 1.1 ? 1 : 99, out * (ridged3(x * 0.045, seed, z * 0.045, 3) - 0.38) * 15),
            yy = top - drop + crag + (fbm3(x * 0.05, 7.3 + seed, z * 0.05, 3) - 0.5) * (rr < 0.8 ? 1.2 : 4),
            y = rr < 0.86 ? yy : yy + (Math.round(yy / 5) * 5 - yy) * 0.8 * out; // (ledges: on its sides most of the fall is in steps)
          P.set([x, j === NR - 1 ? -6 : y, z], (j * NA + i) * 3);
        }
      // a place ON it, by direction and by how far out (the very facet the mesh has there, so that what is laid on it lies on it)
      const on = (a, rr, o) => {
          const fa = ((((a / 6.2832) % 1) + 1) % 1) * NA,
            i0 = Math.floor(fa) % NA,
            i1 = (i0 + 1) % NA,
            u = fa - Math.floor(fa);
          let j = 0;
          while (j < NR - 2 && RR[j + 1] <= rr) j++;
          const v = Math.min(1, Math.max(0, (rr - RR[j]) / (RR[j + 1] - RR[j]))),
            A = (j * NA + i0) * 3,
            B = (j * NA + i1) * 3,
            C = ((j + 1) * NA + i0) * 3,
            D = ((j + 1) * NA + i1) * 3;
          for (let c = 0; c < 3; c++)
            o[c] =
              u + v <= 1
                ? P[A + c] + u * (P[B + c] - P[A + c]) + v * (P[C + c] - P[A + c])
                : P[D + c] + (1 - u) * (P[C + c] - P[D + c]) + (1 - v) * (P[B + c] - P[D + c]);
          return o;
        },
        // metres round it for a radian, that far out and that way
        arcm = (a, rr) => Math.max(1, rr * Math.hypot(rx * Math.sin(a), rz * Math.cos(a))),
        // the rivulets
        flows = [];
      for (let f = 0; f < nflow; f++)
        flows.push({
          a0: ((f + rng() * 0.7) / nflow) * 6.2832,
          r0: 0.14 + rng() * 0.42,
          p1: rng() * 6.28,
          p2: rng() * 6.28,
          w: 0.8 + rng() * 0.9,
          m: 0.14 + rng() * 0.16,
        });
      const ang = (fl, rr) => fl.a0 + fl.m * Math.sin(rr * 6.5 + fl.p1) * Math.min(1, (rr - fl.r0) * 4 + 0.2) + 0.07 * Math.sin(rr * 19 + fl.p2),
        wide = (fl, rr) => fl.w * (0.45 + smoothstep((rr - fl.r0) / 0.5)) * Math.min(1, (rr - fl.r0) / 0.05 + 0.15); // (metres, half of it: it springs from nothing)
      flows.forEach((fl, f) => {
        const b = FL.pos.length / 3;
        let rows = 0,
          run = 0,
          px = 0,
          pz = 0;
        for (let rr = fl.r0; rr <= 1.72; rr += 0.02, rows++) {
          const a = ang(fl, rr),
            w = wide(fl, rr),
            da = w / arcm(a, rr);
          for (const e of [-1, 0, 1]) {
            on(a + e * da, rr, tmp);
            FL.pos.push(tmp[0], tmp[1] + (e ? 0.12 : 0.34), tmp[2]);
            if (!e) {
              if (rows) run += Math.hypot(tmp[0] - px, tmp[2] - pz);
              px = tmp[0];
              pz = tmp[2];
            }
            FL.uv.push((e + 1) * w, run);
            FL.fq.push(e ? 0 : 1, f + seed * 0.37);
          }
          if (rows) {
            const q = b + (rows - 1) * 3;
            FL.idx.push(q, q + 3, q + 1, q + 1, q + 3, q + 4, q + 1, q + 4, q + 2, q + 2, q + 4, q + 5);
          }
          // a crack of fire off it, now and then: away from it and on down
          if (rr > fl.r0 + 0.08 && rr < 1.25 && rng() < 0.13) {
            const sd = rng() < 0.5 ? -1 : 1,
              cb = CK.pos.length / 3,
              turn = 0.12 + rng() * 0.3,
              n = 5 + Math.floor(rng() * 6);
            let ca = a + sd * da,
              cr = rr;
            for (let t = 0; t <= n; t++) {
              const hw = (0.32 * (1 - t / n) + 0.06) / arcm(ca, cr),
                hot = t === 0 || t === n ? 0 : 1 - (t / n) * 0.6;
              for (const e of [-1, 0, 1]) {
                on(ca + e * hw, cr, tmp);
                CK.pos.push(tmp[0], tmp[1] + 0.2, tmp[2]);
                CK.col.push(e ? 0 : LAVA.mid[0] * hot, e ? 0 : LAVA.mid[1] * hot, e ? 0 : LAVA.mid[2] * hot);
              }
              if (t) {
                const q = cb + (t - 1) * 3;
                CK.idx.push(q, q + 3, q + 1, q + 1, q + 3, q + 4, q + 1, q + 4, q + 2, q + 2, q + 4, q + 5);
              }
              ca += sd * (turn / n) * (0.5 + rng()) * (1.6 / Math.max(0.3, cr));
              cr += 0.012 + rng() * 0.018;
            }
          }
        }
      });
      // the rock itself: every facet flat; its colours the land's; hot beside every rivulet
      const pos = [],
        col = [],
        heat = [],
        idx = [];
      for (let j = 0; j < NR; j++)
        for (let i = 0; i < NA; i++) {
          const q = (j * NA + i) * 3,
            a = (i / NA) * 6.2832,
            rr = RR[j];
          let h = 0;
          for (const fl of flows)
            if (rr > fl.r0 - 0.04) {
              let d = (a - ang(fl, rr)) % 6.2832;
              if (d > 3.1416) d -= 6.2832;
              if (d < -3.1416) d += 6.2832;
              h = Math.max(h, 1 - Math.max(0, Math.abs(d) * arcm(a, rr) - wide(fl, rr)) / 6);
            }
          pos.push(P[q], P[q + 1], P[q + 2]);
          col.push(...landColour('slate', P[q], P[q + 1], P[q + 2], rr < 0.8 ? 0.2 : 1.4, 300));
          heat.push(Math.max(0, h) * 0.85);
          if (j) {
            const A = (j - 1) * NA + i,
              B = (j - 1) * NA + ((i + 1) % NA);
            idx.push(A, B, A + NA, B, B + NA, A + NA);
          }
        }
      let g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
      g.setAttribute('heat', new BufferAttribute(new Float32Array(heat), 1));
      g.setIndex(idx);
      if (g.index) g = g.toNonIndexed();
      g.computeVertexNormals();
      const m = new Mesh(g, rockMat);
      m.name = name;
      m.matrixAutoUpdate = false;
      m.receiveShadow = true;
      m.userData.land = true; // (it is ground: `_hAt` answers for it)
      this.group.add(m);
      const R1 = RR[NR - 1],
        rock = {
          on: (a, rr) => on(a, rr, [0, 0, 0]),
          // how high it is at a place (nothing, if it is not there)
          h: (x, z) => {
            const dx = x - cx,
              dz = z - cz,
              lx = dx * X.x + dz * X.z,
              lz = dx * F.x + dz * F.z,
              a = Math.atan2(lz / rz, lx / rx),
              re = Math.hypot(lx / rx, lz / rz);
            if (re > R1 * 1.5) return -1e9;
            let rr = re;
            for (let n = 0; n < 5; n++) rr = re / (1 + edge(a) * flank(rr));
            return rr >= R1 ? -1e9 : on(a, rr, tmp)[1];
          },
        };
      this.mounds.push(rock);
      return rock;
    };
    const rock = mound(c.x, c.z, 50 * SZ, 60 * SZ, yI, "the Cinderback's rock", 17, 31);
    // stones on it, round the edge of its top and down its sides
    for (let i = 0; i < 34; i++) {
      if (spent(SL[103])) yield;
      const a = i * 0.449 + 0.1,
        rr = i < 14 ? 0.62 + hsh2(i, 3) * 0.14 : 0.95 + hsh2(i, 4) * 0.4,
        p = rock.on(a, rr),
        big = i % 3 === 0;
      if (p[1] > 1 && !this.roadNear(p[0], p[1] - 8, p[1] + 16, p[2], 9))
        this.sc.add(
          big ? 'emberboulder' : 'emberrock',
          p[0],
          p[1] - (big ? 1.2 : 0.8),
          p[2],
          i * 1.9,
          big ? (i < 14 ? 0.9 : 1.5) + (i % 4) * 0.3 : 1.5 + (i % 4) * 0.4,
        );
    }
    for (let i = 0; i < 12; i++) {
      if (spent(SL[94])) yield;
      const a = i * 0.53 + 0.2,
        x = c.x + (X.x * Math.cos(a) * 68 + F.x * Math.sin(a) * 80) * SZ,
        z = c.z + (X.z * Math.cos(a) * 68 + F.z * Math.sin(a) * 80) * SZ;
      if (this.land.heightAt(x, z) < 0.4 && !this.roadNear(x, -6, 14, z, 10)) this.sc.add('emberboulder', x, -1.2, z, i * 1.7, 1.3 + (i % 3) * 0.5);
    }
    // ITS NEST: on a rock of their own beside the road, a hundred metres on from where its head is, so that every car goes
    // right past them: seven eggs, the smallest nine metres tall and the biggest fifteen, in a ring of hot stone
    const nf = this.frame(u + 55),
      nR = new Vector3(nf.r.x, 0, nf.r.z).normalize(),
      nest = new Vector3(nf.p.x + nR.x * side * (nf.hw + 27), nf.p.y - 2.5, nf.p.z + nR.z * side * (nf.hw + 27));
    mound(nest.x, nest.z, 19, 19, nest.y, "the rock the Cinderback's nest is on", 6, 47);
    for (let i = 0; i < 7; i++) {
      if (spent(SL[95])) yield;
      // (round the biggest, evenly, far enough out that no two meet: they stood up to six metres into each other, review part 6)
      const a = i * 1.0472 + 0.3,
        r = i ? 10.2 + (i % 2) * 1.8 : 0,
        sc = i ? 1 + hsh2(i, 5) * 0.45 : 1.65;
      this.sc.add('titanegg', nest.x + Math.cos(a) * r, nest.y - 0.5, nest.z + Math.sin(a) * r, i * 2.1, sc, null, sc * (0.95 + hsh2(i, 7) * 0.2));
    }
    for (let i = 0; i < 9; i++) {
      if (spent(SL[96])) yield;
      this.sc.add('emberrock', nest.x + Math.cos(i * 0.7) * 17.5, nest.y - 0.3, nest.z + Math.sin(i * 0.7) * 17.5, i * 1.3, 1.6 + (i % 3) * 0.5);
    }
    {
      const g = new BufferGeometry(),
        uT = this._fallTime || (this._fallTime = { value: 0 });
      if (!this.timeUniforms.includes(uT)) this.timeUniforms.push(uT);
      g.setAttribute('position', new BufferAttribute(new Float32Array(FL.pos), 3));
      g.setAttribute('uv', new BufferAttribute(new Float32Array(FL.uv), 2));
      g.setAttribute('fq', new BufferAttribute(new Float32Array(FL.fq), 2));
      g.setIndex(FL.idx);
      g.computeVertexNormals();
      const m = new Mesh(g, lavaFlowMaterial({ speed: 0.55 }, uT));
      m.name = "lava running off the Cinderback's rock and its nest's";
      m.matrixAutoUpdate = false;
      m.userData.liquid = true;
      this.group.add(m);
      const g2 = new BufferGeometry();
      g2.setAttribute('position', new BufferAttribute(new Float32Array(CK.pos), 3));
      g2.setAttribute('color', new BufferAttribute(new Float32Array(CK.col), 3));
      g2.setIndex(CK.idx);
      const m2 = new Mesh(g2, this.beamMat);
      m2.name = "cracks of fire in the Cinderback's rock";
      m2.matrixAutoUpdate = false;
      m2.renderOrder = 3;
      m2.userData.liquid = true;
      this.group.add(m2);
    }
    // IT HAS BROKEN THE ROAD BEFORE (the owner: "want it to feel like it is making the ground there unstable .. maybe have the
    // track near his area more cracked looking as if he previously broke it a little"). Cracks in the road with the fire showing
    // in them: a burst of them where its head comes over, and more the whole length of its reach. Light laid on the surface,
    // nothing a wheel can feel; the show turns them up when the ground shakes.
    let cracks = null;
    const vents = [],
      kerbs = [];
    {
      // (The owner, with pictures of roads an earthquake has been at: "careful the cracks in the road don't look too deep and like
      //  something the car could actually crash into, the surface needs to break up but stay drivable .. but also lava and smoke
      //  coming up the cracks". So they are HAIRLINES, jagged as a crack in a road is: a dark line a hand to half a metre wide
      //  where the surface has parted, kinked every metre, forking; along one side of each a pale lip, the edge of the slab that
      //  side standing a finger proud and catching the light (which is what makes it read as broken, not painted); and the fire
      //  down in it showing as a thread, here bright, there not at all. Two sheets laid on the surface, the dark one and the
      //  light one; nothing a wheel can feel, and the slabs between lie flat and whole. The show sends wisps of smoke and
      //  small spits of lava up out of the bright places (`vents`), taller smoke up from where a crack runs out under the
      //  kerb (`kerbs`), and turns the light up when the ground shakes.)
      const rng = makeRng(2231),
        pos = [],
        col = [],
        idx = [],
        dpos = [],
        dcol = [],
        didx = [],
        C = LAVA.mid,
        STEP = 1.3,
        crack = (u, lat, a, len, w0, fire) => {
          const b = pos.length / 3,
            db = dpos.length / 3,
            lip = rng() < 0.5 ? -1 : 1,
            ph = rng() * 6.283;
          let rows = 0;
          for (let d = 0; d <= len; d += STEP) {
            const f = this.frame(Math.floor(u)),
              along = (u - Math.floor(u)) * 2, // (samples are two metres: how far past this one it is)
              w = w0 * (1 - 0.75 * (d / len)) * (0.55 + 0.9 * rng()),
              end = d && d + STEP <= len ? 1 : 0.1,
              heat = end * Math.max(0, 0.45 + 0.75 * Math.sin(d * 0.23 + ph)),
              ca = Math.cos(a),
              sa = Math.sin(a),
              // (across it: a metre to its right is this far along the road's right and its forward)
              ax = f.r.x * ca - f.t.x * sa,
              ay = f.r.y * ca,
              az = f.r.z * ca - f.t.z * sa,
              l = lat + (rng() - 0.5) * 0.3,
              x = f.p.x + f.r.x * l + f.t.x * along,
              y = f.p.y + f.r.y * l + f.t.y * along,
              z = f.p.z + f.r.z * l + f.t.z * along;
            if (Math.abs(lat) > f.hw - 0.4) {
              // (it runs out under the kerb)
              if (fire) kerbs.push(f.p.x + f.r.x * Math.sign(lat) * (f.hw + 0.7), f.p.y + f.r.y * lat + 0.2, f.p.z + f.r.z * Math.sign(lat) * (f.hw + 0.7));
              break;
            }
            for (const [e, r, g2, bl, al] of [
              [-lip * (w + 0.09), 0.34, 0.3, 0.38, 0],
              [-lip * w, 0.34, 0.3, 0.38, 0.4 * end],
              [-lip * w * 0.82, 0.012, 0.008, 0.01, 0.92 * end],
              [0, 0.012, 0.008, 0.01, 0.95 * end],
              [lip * w, 0.012, 0.008, 0.01, 0],
            ]) {
              dpos.push(x + ax * e, y + ay * e + 0.05, z + az * e);
              dcol.push(r, g2, bl, al);
            }
            if (fire)
              for (const e of [-1, 0, 1]) {
                pos.push(x + ax * e * w * 0.38, y + ay * e * w * 0.38 + 0.09, z + az * e * w * 0.38);
                col.push(e ? 0 : C[0] * heat, e ? 0 : C[1] * heat, e ? 0 : C[2] * heat);
              }
            if (rows) {
              const q = db + (rows - 1) * 5;
              for (let k = 0; k < 4; k++) didx.push(q + k, q + k + 1, q + k + 5, q + k + 1, q + k + 6, q + k + 5);
              if (fire) {
                const q2 = b + (rows - 1) * 3;
                idx.push(q2, q2 + 1, q2 + 3, q2 + 1, q2 + 4, q2 + 3, q2 + 1, q2 + 2, q2 + 4, q2 + 2, q2 + 5, q2 + 4);
              }
            }
            if (fire && heat > 0.85 && rows % 2) vents.push(x, y + 0.12, z);
            rows++;
            a += (rng() - 0.5) * 0.5 + (rng() < 0.22 ? (rng() < 0.5 ? 1 : -1) * (0.5 + rng() * 0.6) : 0);
            u += (Math.cos(a) * STEP) / 2; // (samples are two metres)
            lat += Math.sin(a) * STEP;
            // (they fork, and the forks are finer; the finest have no fire in them)
            if (rows > 1 && len > 5 && rng() < 0.15)
              crack(u, lat, a + (rng() < 0.5 ? 1 : -1) * (0.6 + rng() * 0.8), len * 0.45, w0 * 0.7, fire && w0 > 0.12 && rng() < 0.6);
          }
        };
      for (const v of [u, u - 24]) {
        if (spent(SL[101])) yield;
        for (let k = 0; k < 10; k++) {
          if (spent(SL[100])) yield;
          crack(v + (rng() - 0.5) * 18, (rng() - 0.5) * 13, rng() * 6.283, 14 + rng() * 30, 0.16 + rng() * 0.14, true);
        }
      }
      for (let v = rf.u0 + 6; v < rf.u1 - 6; v += 4 + rng() * 6) {
        if (spent(SL[102])) yield;
        crack(v, (rng() - 0.5) * 14, rng() * 6.283, 8 + rng() * 18, 0.09 + rng() * 0.1, rng() < 0.55);
      }
      const sheet = (P, Cc, I, n, mat, name, order) => {
        const g = new BufferGeometry();
        g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
        g.setAttribute('color', new BufferAttribute(new Float32Array(Cc), n));
        g.setIndex(I);
        const m = new Mesh(g, mat);
        m.name = name;
        m.matrixAutoUpdate = false;
        m.renderOrder = order;
        m.userData.liquid = true; // (laid on the road's surface)
        this.group.add(m);
        return m;
      };
      if (didx.length)
        sheet(
          dpos,
          dcol,
          didx,
          4,
          new MeshBasicMaterial({
            vertexColors: true,
            transparent: true,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2,
          }),
          'where the road has parted by the Cinderback',
          2,
        );
      if (idx.length) cracks = sheet(pos, col, idx, 3, this.beamMat.clone(), 'the fire in the cracks in the road by the Cinderback', 3);
    }
    this.titan = { c, F, X, yI, SZ, u, cracks, vents: new Float32Array(vents), kerbs: new Float32Array(kerbs), u0: rf.u0, u1: rf.u1 };
  }

  // ── boxes: what a placed thing takes up, for the questions asked once everything stands ──
  /** The box (centre `c`, half sizes `e`, on the unit axes `u`) of a shape's own box (middle `mid`, half sizes `half`) under the placement at `i` of `m`, whose columns are `l` long. */
  _box(m, i, l, mid, half) {
    return {
      c: [
        m[i + 12] + m[i] * mid[0] + m[i + 4] * mid[1] + m[i + 8] * mid[2],
        m[i + 13] + m[i + 1] * mid[0] + m[i + 5] * mid[1] + m[i + 9] * mid[2],
        m[i + 14] + m[i + 2] * mid[0] + m[i + 6] * mid[1] + m[i + 10] * mid[2],
      ],
      u: [
        [m[i] / l[0], m[i + 1] / l[0], m[i + 2] / l[0]],
        [m[i + 4] / l[1], m[i + 5] / l[1], m[i + 6] / l[1]],
        [m[i + 8] / l[2], m[i + 9] / l[2], m[i + 10] / l[2]],
      ],
      e: [half[0] * l[0], half[1] * l[1], half[2] * l[2]],
    };
  }
  /** Do two such boxes meet? (The separating axis test: if no one of fifteen directions parts them, they meet.) */
  _boxesMeet(A, B) {
    const t0 = [B.c[0] - A.c[0], B.c[1] - A.c[1], B.c[2] - A.c[2]],
      dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2],
      R = [],
      Q = [],
      t = [dot(t0, A.u[0]), dot(t0, A.u[1]), dot(t0, A.u[2])];
    for (let a = 0; a < 3; a++) {
      R.push([dot(A.u[a], B.u[0]), dot(A.u[a], B.u[1]), dot(A.u[a], B.u[2])]);
      Q.push(R[a].map((v) => Math.abs(v) + 1e-6));
    }
    for (let a = 0; a < 3; a++) if (Math.abs(t[a]) > A.e[a] + B.e[0] * Q[a][0] + B.e[1] * Q[a][1] + B.e[2] * Q[a][2]) return false;
    for (let b = 0; b < 3; b++)
      if (Math.abs(t[0] * R[0][b] + t[1] * R[1][b] + t[2] * R[2][b]) > B.e[b] + A.e[0] * Q[0][b] + A.e[1] * Q[1][b] + A.e[2] * Q[2][b]) return false;
    for (let a = 0; a < 3; a++)
      for (let b = 0; b < 3; b++) {
        const a1 = (a + 1) % 3,
          a2 = (a + 2) % 3,
          b1 = (b + 1) % 3,
          b2 = (b + 2) % 3;
        if (Math.abs(t[a2] * R[a1][b] - t[a1] * R[a2][b]) > A.e[a1] * Q[a2][b] + A.e[a2] * Q[a1][b] + B.e[b1] * Q[a][b2] + B.e[b2] * Q[a][b1]) return false;
      }
    return true;
  }

  // ── nothing stands in a road ─────────────────────────────────────────────
  /**
   * IS THIS SPOT ON A ROAD? A foot `r` across at (x, y, z): true if any of it is on the surface of the circuit or of one of its
   * routes (kerb to kerb, the foot within a metre and a half of the surface: a lamp on a ledge five metres over a road is not on
   * it), unless it is inside a wall the layout stands in that road (the market's terraces, the lorry parks: `track.obstacles`,
   * the same numbers a car is stopped by) or on the shelf in front of one (`SHELF`). The roofs that are driven on are a route,
   * so they are road; the market's whole floor is the circuit, so it is road wherever there is no building.
   * (The owner: "just random poles in the middle of the road here wtf". Nothing asked this before: a thing was put "at the
   * street's edge" or "off the kerb" by its own arithmetic. tools/pole-audit.mjs asks the same question of the built world.)
   */
  _onRoad(x, y, z, r = 0) {
    const C = 32;
    let G = this._roadGrid;
    if (!G) {
      G = this._roadGrid = { roads: [this.track, ...(this.track.routes || [])], map: new Map(), hw: 0 };
      G.roads.forEach((t, ti) => {
        for (let k = 0; k < t.count; k++) {
          if (!(t.flags[k] & 1) && !(t.flags[k] & 16)) continue; // (no road here: the air over a jump)
          if (t.halfWidth[k] > G.hw) G.hw = t.halfWidth[k];
          const key = (Math.floor(t.pos[k * 3] / C) + 32768) * 65536 + Math.floor(t.pos[k * 3 + 2] / C) + 32768;
          let L = G.map.get(key);
          if (!L) G.map.set(key, (L = []));
          L.push(ti, k);
        }
      });
    }
    const R = G.hw + r + 2;
    for (let cz = Math.floor((z - R) / C); cz <= Math.floor((z + R) / C); cz++)
      for (let cx = Math.floor((x - R) / C); cx <= Math.floor((x + R) / C); cx++) {
        const L = G.map.get((cx + 32768) * 65536 + cz + 32768);
        if (!L) continue;
        for (let e = 0; e < L.length; e += 2) {
          const t = G.roads[L[e]],
            k = L[e + 1],
            i = k * 3,
            dx = x - t.pos[i],
            dy = y - t.pos[i + 1],
            dz = z - t.pos[i + 2];
          if (Math.abs(dx * t.tan[i] + dy * t.tan[i + 1] + dz * t.tan[i + 2]) > 0.6 * t.ds) continue;
          const d = dx * t.rgt[i] + dy * t.rgt[i + 1] + dz * t.rgt[i + 2];
          if (Math.abs(d) > t.halfWidth[k] + r || Math.abs(dx * t.nrm[i] + dy * t.nrm[i + 1] + dz * t.nrm[i + 2]) > 1.5) continue;
          // on this road's surface. Inside one of its walls, or on the shelf in front of it?
          let walled = false;
          for (const o of t.obstacles || []) {
            if (o.wall !== true) continue;
            let du = k - o.u;
            if (!t.open) {
              du = ((du % t.count) + t.count) % t.count;
              if (du > t.count / 2) du -= t.count;
            }
            const along = du * t.ds,
              len = (o.u1 - o.u) * t.ds;
            if (along > len + o.rm + 3 || along < -o.rm - 3) continue;
            let wa = o.a,
              wr = o.r;
            if (o.sa) {
              const f = Math.max(0, Math.min(1, along / len)) * (o.sa.length - 1),
                j = Math.min(o.sa.length - 2, Math.floor(f));
              wa = o.sa[j] + (o.sa[j + 1] - o.sa[j]) * (f - j);
              wr = o.sr[j] + (o.sr[j + 1] - o.sr[j]) * (f - j);
            }
            // (past either end a wall is the round thing its end is)
            if (Math.hypot(d - wa, along < 0 ? -along : along > len ? along - len : 0) + r < wr + SHELF) {
              walled = true;
              break;
            }
          }
          if (!walled) return true;
        }
      }
    return false;
  }

  // ── what was put inside the rock is taken out ────────────────────────────
  // (The owner: "audit for poorly placed props like buildings almost entirely inside rock and barely visible". The houses on the
  // walls are set where they show: `_seatHouse`. This is for what is scattered on the flat: a house, a stall, a lamp, that has
  // ended up most of the way inside one of the big rocks strewn after it, or under the ground. tools/bury-audit.mjs lists them.)
  *_settle() {
    const P = this.sc.props,
      ROCK = /^(slab|hornito|hoodoo|geodegiant|monolith|emberboulder|butte)$/,
      OUT = /^(adobe|stall|whirligig|lampstick|catcher|crystalpost|cinderpost)$/,
      CELL = 40,
      grid = new Map();
    for (const b of this.sc.batches.values()) {
      if (spent(SL[117])) yield;
      if (!ROCK.test(b.prop) || !P[b.prop] || !P[b.prop].solid) continue;
      const g = P[b.prop].solid;
      if (!g.boundingBox) g.computeBoundingBox();
      const bb = g.boundingBox,
        c = [(bb.min.x + bb.max.x) / 2, (bb.min.y + bb.max.y) / 2, (bb.min.z + bb.max.z) / 2],
        h = [(bb.max.x - bb.min.x) / 2, (bb.max.y - bb.min.y) / 2, (bb.max.z - bb.min.z) / 2],
        m = b.mats;
      for (let i = 0; i < m.length; i += 16) {
        if (spent(SL[116])) yield;
        const sx = Math.hypot(m[i], m[i + 1], m[i + 2]),
          sy = Math.hypot(m[i + 4], m[i + 5], m[i + 6]),
          sz = Math.hypot(m[i + 8], m[i + 9], m[i + 10]),
          r = {
            o: [
              m[i + 12] + m[i] * c[0] + m[i + 4] * c[1] + m[i + 8] * c[2],
              m[i + 13] + m[i + 1] * c[0] + m[i + 5] * c[1] + m[i + 9] * c[2],
              m[i + 14] + m[i + 2] * c[0] + m[i + 6] * c[1] + m[i + 10] * c[2],
            ],
            m,
            i,
            s: [sx, sy, sz],
            r: [h[0] * sx * 0.8, h[1] * sy * 0.8, h[2] * sz * 0.8],
          };
        if (Math.min(r.r[0], r.r[1], r.r[2]) < 2.5) continue;
        const R = Math.max(r.r[0], r.r[2]);
        for (let gx = Math.floor((r.o[0] - R) / CELL); gx <= Math.floor((r.o[0] + R) / CELL); gx++)
          for (let gz = Math.floor((r.o[2] - R) / CELL); gz <= Math.floor((r.o[2] + R) / CELL); gz++) {
            const k = gx + ',' + gz;
            (grid.get(k) || grid.set(k, []).get(k)).push(r);
          }
      }
    }
    if (spent()) yield;
    const inRock = (x, y, z) => {
      for (const r of grid.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) || []) {
        const dx = x - r.o[0],
          dy = y - r.o[1],
          dz = z - r.o[2],
          m = r.m,
          i = r.i,
          a = (dx * m[i] + dy * m[i + 1] + dz * m[i + 2]) / r.s[0] / r.r[0],
          b = (dx * m[i + 4] + dy * m[i + 5] + dz * m[i + 6]) / r.s[1] / r.r[1],
          c = (dx * m[i + 8] + dy * m[i + 9] + dz * m[i + 10]) / r.s[2] / r.r[2];
        if (a * a + b * b + c * c < 1) return true;
      }
      return false;
    };
    let gone = 0;
    // …and whatever of the town on the walls has been built where a chute of lava comes out (the owner, with a picture of a
    // tower standing in one: "building inside this chute"): the houses went up before the falls were led out past them
    const TOWN = /^(cliffhouse|cliffhall(_b)?|clifftower(_b)?|awning|geodecrown|geodeeye|hoist|floodrig|floodhead)$/,
      inChute = (x, y, z, up) => {
        for (const c of this.chutes || []) {
          const dx = c.x1 - c.x0,
            dz = c.z1 - c.z0,
            k = Math.max(0, Math.min(1, ((x - c.x0) * dx + (z - c.z0) * dz) / (dx * dx + dz * dz || 1)));
          if (Math.hypot(x - c.x0 - dx * k, z - c.z0 - dz * k) < c.w / 2 + (up > 9 ? 22 : 10) && y < c.y + up && y > c.y - 32) return true;
        }
        return false;
      };
    for (const b of this.sc.batches.values()) {
      if (spent(SL[122])) yield;
      if (!TOWN.test(b.prop)) continue;
      const m = b.mats,
        up = b.prop === 'geodecrown' ? 40 : b.prop === 'geodeeye' || b.prop === 'awning' ? 20 : 9; // (what stands on a house's roof is that far above its foot)
      for (let i = m.length - 16; i >= 0; i -= 16) {
        if (spent(SL[121])) yield;
        if (inChute(m[i + 12], m[i + 13], m[i + 14], up)) {
          m.splice(i, 16);
          b.cols.splice((i / 16) * 3, 3);
          this.sc.count--;
          gone++;
        }
      }
    }
    if (spent()) yield;
    // AN AWNING ONLY WHERE ITS WHOLE SWEEP IS CLEAR (the owner: "placed like shit, clipped into columns here and curtains here").
    // An awning is put on its house where the house says one belongs (Narrows.js `AWNING_BAYS`), and that place is clear of the
    // house itself by its design. What it cannot know when it is hung is what gets built round the house AFTER it: the geode
    // set in the wall, the crystal on the roof, a neighbour, a hoist, a line of flags, a pipe, a lamp, an outcrop of the
    // wall. So when everything stands, each awning is asked: the box its pole and its cloth sweep, from the wall face out
    // to the cloth's hem at full blow (`LIFE.awn`: 0.13 m out for every metre of the model's drop), against the box of every
    // other thing placed near it but the house it hangs on, and against the rock. One that is not clear is taken down; so
    // is one whose house has gone (a house built in a chute of lava is taken out above: its awning went with it only if it
    // too was in the chute). Boxes, not triangles: it errs toward taking one down. tools/awning-audit.mjs measures the
    // result triangle by triangle.
    {
      const HOUSE = /^cliff(house|hall|tower)(_b)?$/, // (a `_b` is its kind built the other way round: its own bays)
        CB = 24,
        grid2 = new Map(),
        awn = [],
        boxOf = (b, i) => {
          const g = P[b.prop] && (P[b.prop].solid || P[b.prop].glow);
          if (!g) return null;
          if (!g.boundingBox) g.computeBoundingBox();
          const bb = g.boundingBox,
            m = b.mats,
            l = [Math.hypot(m[i], m[i + 1], m[i + 2]), Math.hypot(m[i + 4], m[i + 5], m[i + 6]), Math.hypot(m[i + 8], m[i + 9], m[i + 10])];
          if (l[0] < 1e-6 || l[1] < 1e-6 || l[2] < 1e-6) return null;
          return this._box(
            m,
            i,
            l,
            [(bb.min.x + bb.max.x) / 2, (bb.min.y + bb.max.y) / 2, (bb.min.z + bb.max.z) / 2],
            [(bb.max.x - bb.min.x) / 2, (bb.max.y - bb.min.y) / 2, (bb.max.z - bb.min.z) / 2],
          );
        };
      // (the steam mains are baked into one shape a stretch of run, `_bakeMains`: they are asked about part by part, as they were laid)
      const mainsBy = new Map();
      for (const r of this._mainsParts || []) {
        if (!mainsBy.has(r.prop)) mainsBy.set(r.prop, { prop: r.prop, mats: [] });
        mainsBy.get(r.prop).mats.push(...r.e);
      }
      for (const b of [...[...this.sc.batches.values()].filter((b) => !/^mainsline_/.test(b.prop)), ...mainsBy.values()]) {
        if (spent()) yield;
        for (let i = 0; i < b.mats.length; i += 16) {
          if (b.prop === 'awning') {
            awn.push({ b, i });
            continue;
          }
          const q = boxOf(b, i);
          if (!q) continue;
          q.b = b;
          q.i = i;
          const R = Math.hypot(q.e[0], q.e[1], q.e[2]);
          for (let gx = Math.floor((q.c[0] - R) / CB); gx <= Math.floor((q.c[0] + R) / CB); gx++)
            for (let gz = Math.floor((q.c[2] - R) / CB); gz <= Math.floor((q.c[2] + R) / CB); gz++) {
              const k = gx + ',' + gz;
              (grid2.get(k) || grid2.set(k, []).get(k)).push(q);
            }
        }
      }
      const [[SX0, SY0, SZ0], [SX1, SY1, SZ1]] = AWNING_SWEEP, // (all of it, from the wall's face out, its valance blown full out)
        why = {},
        down = [];
      for (const a of awn) {
        if (spent()) yield;
        const m = a.b.mats,
          i = a.i,
          l = [Math.hypot(m[i], m[i + 1], m[i + 2]), Math.hypot(m[i + 4], m[i + 5], m[i + 6]), Math.hypot(m[i + 8], m[i + 9], m[i + 10])],
          sweep = this._box(m, i, l, [(SX0 + SX1) / 2, (SY0 + SY1) / 2, (SZ0 + SZ1) / 2], [(SX1 - SX0) / 2, (SY1 - SY0) / 2, (SZ1 - SZ0) / 2]),
          near = grid2.get(Math.floor(m[i + 12] / CB) + ',' + Math.floor(m[i + 14] / CB)) || [];
        // the house it hangs on: the one that has a bay where this awning is
        let host = null;
        for (const q of near) {
          if (!HOUSE.test(q.b.prop)) continue;
          const h = q.b.mats,
            j = q.i,
            dx = m[i + 12] - h[j + 12],
            dy = m[i + 13] - h[j + 13],
            dz = m[i + 14] - h[j + 14],
            s2 = h[j] * h[j] + h[j + 1] * h[j + 1] + h[j + 2] * h[j + 2],
            lx = (dx * h[j] + dy * h[j + 1] + dz * h[j + 2]) / s2,
            ly = (dx * h[j + 4] + dy * h[j + 5] + dz * h[j + 6]) / s2,
            lz = (dx * h[j + 8] + dy * h[j + 9] + dz * h[j + 10]) / s2;
          if (AWNING_BAYS[q.b.prop].some(([bx, by, bz]) => Math.abs(lx - bx) < 0.06 && Math.abs(ly - by) < 0.06 && Math.abs(lz - bz) < 0.06)) host = q;
        }
        let bad = host ? null : 'no house';
        if (!bad)
          for (const q of near)
            if (q !== host && this._boxesMeet(sweep, q)) {
              bad = q.b.prop;
              break;
            }
        if (!bad)
          // (the rock: along the canvas from the rail to the valance's hem, at its ends and its middle)
          for (const lx of [SX0, 0, SX1])
            for (const [ly, lz] of [
              [0, 0.05],
              [SY0 / 2, SZ1 / 2],
              [SY0, SZ1],
            ]) {
              const x = m[i + 12] + m[i] * lx + m[i + 4] * ly + m[i + 8] * lz,
                y = m[i + 13] + m[i + 1] * lx + m[i + 5] * ly + m[i + 9] * lz,
                z = m[i + 14] + m[i + 2] * lx + m[i + 6] * ly + m[i + 10] * lz;
              if (this._hAt(x, z) > y + 0.05) bad = 'the rock';
            }
        if (bad) {
          why[bad] = (why[bad] || 0) + 1;
          down.push(a);
        }
      }
      // (taken out from the last to the first of each batch, so that the places of the ones before them hold)
      down.sort((p, q) => q.i - p.i);
      for (const a of down) {
        a.b.mats.splice(a.i, 16);
        a.b.cols.splice((a.i / 16) * 3, 3);
        this.sc.count--;
      }
      this.stats.awnings =
        `${awn.length - down.length} hung, ${down.length} taken down` +
        (down.length
          ? ' (' +
            Object.entries(why)
              .map(([k, n]) => `${k} ${n}`)
              .join(', ') +
            ')'
          : '');
    }
    if (spent()) yield;
    for (const b of this.sc.batches.values()) {
      if (spent(SL[119])) yield;
      if (!OUT.test(b.prop) || !P[b.prop] || !P[b.prop].solid) continue;
      const A = P[b.prop].solid.attributes.position,
        step = Math.max(1, Math.floor(A.count / 60)),
        m = b.mats;
      for (let i = m.length - 16; i >= 0; i -= 16) {
        if (spent(SL[118])) yield;
        let n = 0,
          bad = 0;
        for (let v = 0; v < A.count; v += step) {
          const px = A.getX(v),
            py = A.getY(v),
            pz = A.getZ(v),
            x = m[i] * px + m[i + 4] * py + m[i + 8] * pz + m[i + 12],
            y = m[i + 1] * px + m[i + 5] * py + m[i + 9] * pz + m[i + 13],
            z = m[i + 2] * px + m[i + 6] * py + m[i + 10] * pz + m[i + 14];
          n++;
          if (y < this._hAt(x, z) - 0.4 || inRock(x, y, z)) bad++;
        }
        if (bad / n >= 0.45) {
          m.splice(i, 16);
          b.cols.splice((i / 16) * 3, 3);
          this.sc.count--;
          gone++;
        }
      }
      if (spent()) yield;
    }
    // A CRYSTAL ON EVERY HOUSE ON THE SURFACE (the owner: "the houses on the surface feel like they are not matching our current
    // aesthetic I see no crystal / geode details"): on the open part of the roof of each `adobe`, a split geode with its
    // crystal standing out of it, in one of the five colours, as every house on the cliffs has. (Last in this step: only the houses still standing get one.)
    {
      const r3 = makeRng(5521),
        todo = [];
      for (const b of this.sc.batches.values()) {
        if (spent(SL[145])) yield;
        if (b.prop === 'adobe')
          for (let i = 0; i < b.mats.length; i += 16) {
            if (spent(SL[144])) yield;
            todo.push(b.mats.slice(i, i + 16));
          }
      }
      for (const m of todo) {
        if (spent(SL[146])) yield;
        const sc = Math.hypot(m[0], m[1], m[2]),
          lx = -3.1,
          ly = 6,
          lz = 1.2;
        this.sc.add(
          'geodecrown',
          m[12] + m[0] * lx + m[4] * ly + m[8] * lz,
          m[13] + m[1] * lx + m[5] * ly + m[9] * lz - 0.25,
          m[14] + m[2] * lx + m[6] * ly + m[10] * lz,
          r3() * 6.283,
          sc * (0.75 + r3() * 0.35),
          GEODE[Math.floor(r3() * 5)],
        );
      }
    }
    this.stats.unburied = gone;
    // NO POST STANDS IN A ROAD (`_onRoad`). The things of this circuit that stand on a foot of their own beside a road or a street,
    // by name because it is this circuit's list: a lamp standard, a banner's pole, a windsock with its three guys, a whirligig, a
    // post with a crystal or a cinder on it. Each is asked where its foot is (the lowest 0.4 m of its own shape, measured), and
    // one whose foot is on a drivable surface is taken out. None is today (tools/pole-audit.mjs deeps): this is so that a change
    // to the layout, or a new place one of them is put, cannot stand one in a street again unseen.
    {
      const POST = /^(lampmast|lampstick|banner|windsock|whirligig|crystalpost|cinderpost)$/;
      let off = 0;
      for (const b of this.sc.batches.values()) {
        if (spent()) yield;
        if (!POST.test(b.prop) || !P[b.prop] || !P[b.prop].solid) continue;
        const A = P[b.prop].solid.attributes.position;
        let y0 = 1e9,
          rf = 0;
        for (let v = 0; v < A.count; v++) if (A.getY(v) < y0) y0 = A.getY(v);
        for (let v = 0; v < A.count; v++) if (A.getY(v) < y0 + 0.4) rf = Math.max(rf, Math.hypot(A.getX(v), A.getZ(v)));
        const m = b.mats;
        for (let i = m.length - 16; i >= 0; i -= 16) {
          const sx = Math.hypot(m[i], m[i + 1], m[i + 2]),
            sy = Math.hypot(m[i + 4], m[i + 5], m[i + 6]);
          if (!this._onRoad(m[i + 12], m[i + 13] + y0 * sy, m[i + 14], rf * sx)) continue;
          m.splice(i, 16);
          b.cols.splice((i / 16) * 3, 3);
          this.sc.count--;
          off++;
        }
      }
      this.stats.offRoad = off;
    }
  }

  // ── every crystal on a roof is a lamp ─────────────────────────────────────
  // (The owner: "if they have a crystal on the roof it should be emitting some light".) Each `geodecrown` there is, wherever a
  // step has set one, lights what is under and round it in its own colour: the roof it stands on, the wall under that, the
  // street. They are lamps of the same kind as the organisers' (`this.spots`), with no cone (cosine -1: everything below
  // them); the show gives the land's and the props' shaders the nearest of them, faded so that none is seen to come on.
  _crystalLights() {
    const lamps = [];
    for (const b of this.sc.batches.values()) {
      if (b.prop !== 'geodecrown') continue;
      for (let i = 0; i < b.mats.length; i += 16) {
        const m = b.mats,
          sc = Math.hypot(m[i], m[i + 1], m[i + 2]),
          c = b.cols ? [b.cols[(i / 16) * 3], b.cols[(i / 16) * 3 + 1], b.cols[(i / 16) * 3 + 2]] : [1, 1, 1],
          mx = Math.max(c[0], c[1], c[2], 0.01);
        lamps.push({
          px: m[i + 12],
          py: m[i + 13] + 3.5 * sc,
          pz: m[i + 14],
          range: 26 + 12 * sc,
          r: (c[0] / mx) * LIGHT.crystal,
          g: (c[1] / mx) * LIGHT.crystal,
          b: (c[2] / mx) * LIGHT.crystal,
          d2: 0,
        });
      }
    }
    this.lamps = lamps;
    this.stats.lamps = lamps.length;
  }

  // ── the organisers' lights ───────────────────────────────────────────────
  // Every three or four hundred metres of canyon (not where there is light enough: the market, the Firefall, the wheel, the
  // Cinderback), a rig on one wall and then the other, each with two lamps: one thrown down the canyon on to the road seventy
  // metres on, one across it on to the far wall. Warm and cold by turns. Three things make a beam: the BEAM in the air (one mesh
  // for all of them: a cone that is brightest looked through and nothing at its edge, so it is soft; brighter at the lamp); what
  // it LIGHTS (the land and every prop in it are lit by the six nearest: render/Lava.js `heatGlow`, `spots`; the show says
  // which six); and on the road, which is too dark to take light, a pool of it laid on the surface.
  *_floods() {
    const t = this.track,
      rng = makeRng(4477),
      drop = this.feature('The Drop'),
      up = this.feature('The Updraft'),
      skip = ['Spitfire Coils', 'The Bazaar', 'The Firefall', 'The Cinderback', 'The Great Wheel'].map((n) => this.feature(n)).filter(Boolean),
      spots = [],
      B = { pos: [], nrm: [], al: [], tint: [], ax: [], idx: [] },
      PL = { pos: [], col: [], idx: [] },
      UPV = new Vector3(0, 1, 0),
      X = new Vector3(),
      Yv = new Vector3(),
      D = new Vector3(),
      cast = (L, T, r1, tint, road) => {
        D.copy(T).sub(L);
        const dist = D.length();
        D.multiplyScalar(1 / dist);
        X.crossVectors(UPV, D).normalize();
        Yv.crossVectors(D, X).normalize();
        this.sc.addBasis('floodhead', L.x, L.y, L.z, X, Yv, D, 1, 1, 1);
        // (and the fork it tilts in, upright, turned only to the way it looks: on the pan bearing of the rig's mast)
        this.sc.addBasis('floodyoke', L.x, L.y, L.z, X, UPV, new Vector3().crossVectors(X, UPV), 1, 1, 1);
        spots.push({
          px: L.x,
          py: L.y,
          pz: L.z,
          dx: D.x,
          dy: D.y,
          dz: D.z,
          cos: Math.cos(Math.atan(r1 / dist)),
          range: dist * 1.3 + 20,
          r: tint[0] * 2.1,
          g: tint[1] * 2.1,
          b: tint[2] * 2.1,
          tx: T.x,
          tz: T.z,
          d2: 0,
        });
        // the beam
        const b0 = B.pos.length / 3,
          NS = 18,
          RINGS = [0.02, 0.2, 0.45, 0.72, 1.0];
        RINGS.forEach((k, j) => {
          const r = 1 + (r1 - 1) * k;
          for (let i = 0; i < NS; i++) {
            const a = (i / NS) * 6.2832,
              nx = X.x * Math.cos(a) + Yv.x * Math.sin(a),
              ny = X.y * Math.cos(a) + Yv.y * Math.sin(a),
              nz = X.z * Math.cos(a) + Yv.z * Math.sin(a);
            B.pos.push(L.x + D.x * dist * k + nx * r, L.y + D.y * dist * k + ny * r, L.z + D.z * dist * k + nz * r);
            B.nrm.push(nx, ny, nz);
            B.al.push(k);
            B.tint.push(tint[0], tint[1], tint[2]);
            B.ax.push(L.x, L.y, L.z, D.x, D.y, D.z, dist, r1); // (the beam's own axis, for the shaft drawn in the shader)
            if (j) {
              const A = b0 + (j - 1) * NS + i,
                C = b0 + (j - 1) * NS + ((i + 1) % NS);
              B.idx.push(A, C, A + NS, C, C + NS, A + NS);
            }
          }
        });
        // THE POOL OF IT ON THE ROAD. (It was a flat fan of triangles laid in the plane of the road at its middle: where the road
        // bends or banks away from that plane, part of the fan was under the surface. The owner: "this spotlight has a good angle
        // but it is cutting off on the track for some reason and not round as expected".) It is laid on the road sample by
        // sample now, so it bends and banks with it: an ellipse, as wide as the beam (or the road) and as long as a cone that
        // comes down at that slant makes it, brightest in the middle and gone at its edge.
        if (road) {
          const ra = Math.min(road.hw - 0.4, r1),
            rl = Math.min(48, r1 / Math.max(0.45, -D.y)),
            ds = this.track.ds,
            half = Math.ceil(rl / ds),
            NA = 6;
          for (let j = -half; j <= half; j++) {
            const q = this.frame(this.track._ix(road.u + j)),
              p0 = PL.pos.length / 3;
            for (let i = 0; i <= NA; i++) {
              const a = (i / NA) * 2 - 1,
                e = Math.hypot(a, (j * ds) / rl),
                k = e >= 1 ? 0 : (1 - e * e) * (1 - e * e) * 0.17;
              PL.pos.push(q.p.x + q.r.x * a * ra + q.n.x * 0.14, q.p.y + q.r.y * a * ra + q.n.y * 0.14, q.p.z + q.r.z * a * ra + q.n.z * 0.14);
              PL.col.push(tint[0] * k, tint[1] * k, tint[2] * k);
              if (j > -half && i < NA) PL.idx.push(p0 - NA - 1 + i, p0 + i, p0 - NA + i, p0 - NA + i, p0 + i, p0 + i + 1);
            }
          }
        }
      };
    // (The owner: "be careful those spotlights are positioned to not go through lava .. they are best in the larger more open
    //  parts of the map .. also they should be a bit more warm toned .. more in line with the coloring of the level". So: only
    //  where the canyon is a hundred and twenty metres wall to wall or more; no beam that passes within reach of a fall; and
    //  the two colours are a lamp's amber and the redder amber of the fire, no blue.)
    const feet = this.fallFeet || [],
      clear = (L, T, r1) => {
        const dx = T.x - L.x,
          dz = T.z - L.z,
          l2 = dx * dx + dz * dz;
        for (const f of feet) {
          const k = Math.max(0, Math.min(1, ((f.x - L.x) * dx + (f.z - L.z) * dz) / l2));
          if (Math.hypot(f.x - L.x - dx * k, f.z - L.z - dz * k) < f.w / 2 + r1 * k + 7 && L.y + (T.y - L.y) * k < f.y + f.h + 8) return false;
        }
        return true;
      },
      AMBER = [1, 0.8, 0.5],
      EMBERLIGHT = [1, 0.64, 0.42];
    let side = 1,
      n = 0;
    for (let u = drop.u1 + 110; u < up.u0 - 90; u += 110 + Math.floor(rng() * 50)) {
      if (skip.some((s) => u > s.u0 - 60 && u < s.u1 + 40)) continue;
      side = -side;
      const lift = 30 + rng() * 22,
        w = this._onWall(t._ix(u), side, lift),
        far = this._onWall(t._ix(u), -side, lift);
      if (!w || !far || w.d - w.f.hw < 13 || w.d + far.d < 120) continue;
      const ox = -w.R.x * side,
        oz = -w.R.z * side,
        fx = w.x + ox * 1.5,
        fz = w.z + oz * 1.5;
      if (this.roadNear(fx + ox * 5, w.y - 12, w.y + 14, fz + oz * 5, 9)) continue;
      // ONE lamp a rig, and a WIDE beam (the owner, of two lamps side by side on each: "I see spotlights right on top of each other
      // and clipping into each other .. I imagined it would open to a wider cone, and just be 1 per spot"): thrown down the
      // canyon at the road fifty to eighty metres on, twenty-six metres across where it lands, so that it takes in the road,
      // the ground either side of it and the foot of the far wall.
      // AT THE MIDDLE OF THE ROAD, and steeply (the owner: "some spotlights like this one here are at a poor angle to the track so
      // it is not clearly all hitting the track"): the beam is aimed at the road's own centre line thirty to forty-five metres
      // on (it was fifty to eighty, and six metres to one side), and a rig that would look down at less than twenty-eight
      // degrees from where it stands is not built.
      const L = new Vector3(fx + ox * 7.6, w.y + 5.2, fz + oz * 7.6),
        tu = t._ix(u + 15 + Math.floor(rng() * 8)),
        tf = this.frame(tu),
        road = { p: tf.p.clone(), r: tf.r.clone(), t: tf.t.clone(), n: tf.n.clone(), hw: tf.hw, u: tu },
        T = road.p.clone();
      if ((L.y - T.y) / L.distanceTo(T) < 0.47) continue;
      if (!clear(L, T, 26)) continue;
      this.sc.add('floodrig', fx, w.y, fz, w.ry, 1);
      cast(L, T, 26, n % 2 ? EMBERLIGHT : AMBER, road);
      n++;
    }
    // THE MARKET'S DOOR (the owner: "market entrance could benefit from a spotlight or 2"): a rig high on each wall, thrown down on to
    // the road BETWEEN THE SIGN AND THE FIRST BUILDINGS ("much closer to the entry sign .. in the gap between it and the
    // buildings"): 140 and 120 m before the market.
    {
      const baz = this.feature('The Bazaar');
      if (baz)
        for (const sd of [-1, 1]) {
          const u = t._ix(Math.round(baz.u0 - 96 + sd * 9)),
            w = this._onWall(u, sd, 58);
          if (!w) continue;
          const ox = -w.R.x * sd,
            oz = -w.R.z * sd,
            fx = w.x + ox * 1.5,
            fz = w.z + oz * 1.5,
            L = new Vector3(fx + ox * 7.6, w.y + 5.2, fz + oz * 7.6),
            tu = t._ix(Math.round(baz.u0 - 70 + sd * 9)),
            tf = this.frame(tu),
            road = { p: tf.p.clone(), r: tf.r.clone(), t: tf.t.clone(), n: tf.n.clone(), hw: 34, u: tu },
            T = road.p.clone().addScaledVector(tf.r, sd * 9);
          road.p.copy(T);
          this.sc.add('floodrig', fx, w.y, fz, w.ry, 1);
          cast(L, T, 30, sd > 0 ? EMBERLIGHT : AMBER, null);
          // (its pool: round the place it is aimed at, not the middle of a road a hundred and fifty metres wide)
          const p0 = PL.pos.length / 3;
          PL.pos.push(T.x, T.y + 0.14, T.z);
          PL.col.push(0.12, 0.12 * (sd > 0 ? 0.62 : 0.78), 0.12 * (sd > 0 ? 0.38 : 0.46)); // (round 12, DEEPS-G20: a white blob on the road ahead at 8100: the pool, a third less bright and warmer)
          for (let i = 0; i < 24; i++) {
            const a = (i / 24) * 6.2832;
            PL.pos.push(
              T.x + (tf.r.x * Math.cos(a) + tf.t.x * Math.sin(a) * 1.4) * 30,
              T.y + 0.14,
              T.z + (tf.r.z * Math.cos(a) + tf.t.z * Math.sin(a) * 1.4) * 30,
            );
            PL.col.push(0, 0, 0);
            PL.idx.push(p0, p0 + 1 + i, p0 + 1 + ((i + 1) % 24));
          }
        }
    }
    this.spots = spots;
    if (!B.idx.length) return;
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(B.pos), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(B.nrm), 3));
    g.setAttribute('al', new BufferAttribute(new Float32Array(B.al), 1));
    g.setAttribute('tint', new BufferAttribute(new Float32Array(B.tint), 3));
    {
      const ax = new Float32Array(B.ax),
        n = ax.length / 8,
        aL = new Float32Array(n * 3),
        aD = new Float32Array(n * 4),
        aR = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        aL.set(ax.subarray(i * 8, i * 8 + 3), i * 3);
        aD.set(ax.subarray(i * 8 + 3, i * 8 + 7), i * 4);
        aR[i] = ax[i * 8 + 7];
      }
      g.setAttribute('aL', new BufferAttribute(aL, 3));
      g.setAttribute('aD', new BufferAttribute(aD, 4));
      g.setAttribute('aR', new BufferAttribute(aR, 1));
    }
    g.setIndex(B.idx);
    // A SHAFT OF LIGHT, NOT A CONE WITH AN EDGE (GPU review 2, DEEPS-H8: "hard-edged pale grey translucent wedges across the sky
    // and walls"). The cone is only where the shader is run: its far side (each pixel once, from outside it or from inside it).
    // For each pixel the line of sight is met with the beam's own axis: how near it passes to it (against the beam's radius
    // there) gives a soft round fall-off with no edge and no facets, and how far it runs through the light (the chord) makes
    // the middle of the shaft fuller than its rim. Along its length it is brightest at the lamp and gone well before the ground
    // (from 55 to 92 per cent of the way), so where the cone goes into the road or a wall nothing is left to cut off.
    const m = new Mesh(
      g,
      new ShaderMaterial({
        blending: AdditiveBlending,
        transparent: true,
        depthWrite: false,
        side: BackSide,
        vertexShader: `attribute vec3 tint; attribute vec3 aL; attribute vec4 aD; attribute float aR;
          varying vec3 vT, vW, vL; varying vec4 vD; varying float vR;
          void main(){ vT = tint; vL = aL; vD = aD; vR = aR; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: `precision highp float; varying vec3 vT, vW, vL; varying vec4 vD; varying float vR;
          void main(){
            vec3 rd = normalize(vW - cameraPosition), ad = vD.xyz, w0 = cameraPosition - vL;
            float b = dot(rd, ad), d = dot(rd, w0), e = dot(ad, w0), den = max(1.0 - b * b, 1e-4);
            float t = max((e * b - d) / den, 0.0);
            float sAx = clamp(e + b * t, 0.0, vD.w);
            vec3 pr = cameraPosition + rd * t, pa = vL + ad * sAx;
            // (k is held to 0..1 and nothing negative is raised to a power: sAx / vD.w at the beam's far end came out a hair over
            //  1 on the owner's card, pow(1 - k, 1.4) of a negative is not a number, and not-a-number times the zero the beam has
            //  there is still not a number: black pixels in a slab where the beam meets the road, with the glow's halo round
            //  them. The owner: "big glitched thing in the road here ... seems to be from the spotlights".)
            float k = clamp(sAx / vD.w, 0.0, 1.0), r = mix(1.0, vR, k), q = clamp(length(pr - pa) / r, 0.0, 1.0);
            float chord = sqrt(max(1.0 - q * q, 0.0)), soft = exp(-3.2 * q * q);
            float along = (0.03 + 0.2 * pow(max(1.0 - k, 0.0), 1.4)) * (1.0 - smoothstep(0.55, 0.92, k)) * smoothstep(0.0, 0.03, k);
            float a = soft * chord * along * 0.95;
            gl_FragColor = vec4(vT * a, 1.0); }`,
      }),
    );
    m.name = "the beams of the organisers' lights";
    m.matrixAutoUpdate = false;
    m.renderOrder = 6;
    m.userData.liquid = true; // (light in the air)
    m.userData.light = true; // (…and tools/full-audit.mjs does not count it as something in the road)
    this.group.add(m);
    if (PL.idx.length) {
      const g2 = new BufferGeometry();
      g2.setAttribute('position', new BufferAttribute(new Float32Array(PL.pos), 3));
      g2.setAttribute('color', new BufferAttribute(new Float32Array(PL.col), 3));
      g2.setIndex(PL.idx);
      const m2 = new Mesh(g2, this.beamMat);
      m2.name = "pools of the organisers' light on the road";
      m2.userData.light = true;
      m2.matrixAutoUpdate = false;
      m2.renderOrder = 3;
      m2.userData.liquid = true;
      this.group.add(m2);
    }
  }

  // ── the fire: every fall as one mesh, and the mountains it all comes from ──
  *_fire() {
    this._crystalLights(); // (after `_settle`: the crystals that are still there)
    this.fires = new Float32Array(this.fireList || []); // (every bowl of fire the steps before this put down: the show burns them)
    // smoke lying on the lake: three sheets of it, 1.6, 4 and 7.5 m up (render/Lava.js, mistMaterial; no road is that low)
    {
      const uT = this._fallTime || (this._fallTime = { value: 0 });
      if (!this.timeUniforms.includes(uT)) this.timeUniforms.push(uT);
      const g = new PlaneGeometry(1800, 1800);
      g.rotateX(-Math.PI / 2);
      [1.6, 3.4, 5.4, 7.5].forEach((y, i) => {
        const m = new Mesh(g, mistMaterial({ y, k: i / 3 }, uT));
        m.name = 'smoke on the lake';
        m.frustumCulled = false;
        m.matrixAutoUpdate = false;
        m.renderOrder = 2;
        m.userData.liquid = true; // (it lies on the lake and is drawn round the camera: not a thing that could float)
        this.group.add(m);
      });
    }
    this.sc.group('pyre');
    if (spent()) yield;
    if (this._falls && this._falls.idx.length)
      this.fallsMesh = this._fallMesh(this._falls, this._fallMat({ tear: 46, lip: 8, wobble: 0.3, roll: FALL_ROLL, adv: 1 }));
    this._wallFallsDraw();
    // boulders in the lake at the foot of every fall of fire in the canyon, red hot where they stand in it
    if (spent()) yield;
    {
      const r2 = makeRng(4417);
      for (const ft of this.fallFeet || []) {
        if (spent(SL[81])) yield;
        for (let j = 0; j < 3; j++) {
          if (spent(SL[80])) yield;
          const a = r2() * 6.283,
            d = ft.w / 2 + 3 + r2() * 7,
            x = ft.x + Math.cos(a) * d,
            z = ft.z + Math.sin(a) * d,
            sc = 1.1 + r2() * 1.3;
          if (this.land.heightAt(x, z) > 0.4 || this.roadNear(x, -6, 14, z, 10)) continue;
          this.sc.add('emberboulder', x, -0.9 * sc, z, r2() * 6.283, sc, null, sc * (0.85 + r2() * 0.4));
        }
      }
    }
    if (spent()) yield;
    yield;
    const rng = makeRng(511),
      b = this.track.bounds,
      cx = (b.minX + b.maxX) / 2,
      cz = (b.minZ + b.maxZ) / 2;
    if (spent()) yield;
    this.craters = [];
    for (let i = 0; i < 7; i++) {
      if (spent(SL[51])) yield;
      const a = (i / 7) * 6.283 + rng() * 0.5,
        r = 3600 + rng() * 3200,
        x = cx + Math.cos(a) * r,
        z = cz + Math.sin(a) * r,
        sc = 2.2 + rng() * 2.6;
      if (this.groundAt(x, z, -9) > 0) continue;
      this.sc.add('volcano', x, -6, z, rng() * 6.283, sc);
      this.craters.push(new Vector3(x, -6 + 198 * sc, z));
    }
    if (spent()) yield;
    yield;
  }
  begin(reg) {
    super.begin(reg);
    // what stands in the lake of fire, or at its edge, is red hot for the first few metres up (render/Lava.js, heatGlow): the land,
    // the walls, and every prop
    this._lifeInstalls = this._lifeInstalls || [];
    this.wash = BASALT; // (the cliff town is built of the canyon's own stone, not whitewashed: see `_houseExtra`)
    // (the organisers' lights: the six nearest, set each frame by the show. See `_floods`)
    this.spotU = {
      uSpotP: { value: Array.from({ length: 10 }, () => new Vector4(0, 0, 0, 1)) },
      uSpotD: { value: Array.from({ length: 10 }, () => new Vector4(0, -1, 0, 0.99)) },
      uSpotC: { value: Array.from({ length: 10 }, () => new Vector3()) },
      uSpotN: { value: 0 },
    };
    this._lifeInstalls.push(
      heatGlow(this.terrainMat, { reach: 4.2, far: LIGHT.lakeFar, farGain: LIGHT.lakeGain, spots: this.spotU, grain: true }),
      heatGlow(this.propMat, { reach: 3.2, gain: 0.85, spots: this.spotU }),
    );
    // (nothing flies by hot air on a world where the air is already hot: what the Narrows floated over its mesa is left out)
    const sc = this.sc,
      add = sc.add.bind(sc);
    sc.add = (prop, ...a) => (prop === 'balloon' ? undefined : add(prop, ...a));
  }
  *skyLife() {
    yield* super.skyLife();
    if (spent()) yield;
    if (this.craters?.length) {
      // every one of them is in eruption: a column of ash a kilometre and a half tall leaning down the wind, lit from below; a fountain of fire out of the crater; and the glow of what is in it
      this._smoke(this.craters, {
        per: 26,
        color: [0.3, 0.2, 0.3],
        rise: 1500,
        spread: 110,
        size: 330,
        life: 44,
        wind: [34, 14],
        alpha: 0.72,
        grow: 3.4,
        range: 14000,
        seed: 12,
      });
      this._smoke(this.craters, {
        per: 10,
        color: [0.9, 0.36, 0.2],
        rise: 420,
        spread: 80,
        size: 230,
        life: 14,
        wind: [10, 4],
        alpha: 0.5,
        grow: 2.2,
        range: 14000,
        seed: 15,
      });
      this._smoke(this.craters, {
        per: 22,
        color: [3.5, 0.72, 0.07],
        rise: 520,
        spread: 70,
        size: 30,
        life: 7,
        wind: [4, 2],
        additive: true,
        alpha: 0.95,
        grow: 0.5,
        range: 14000,
        seed: 13,
      });
      this._smoke(this.craters, {
        per: 4,
        color: [3.5, 0.72, 0.07],
        rise: 30,
        spread: 40,
        size: 300,
        life: 3.2,
        wind: [0, 0],
        additive: true,
        alpha: 0.5,
        grow: 1.4,
        range: 14000,
        seed: 16,
      });
    }
    if (spent()) yield;
    yield;
    // every chimney in the market is drawing
    const stacks = this._emitters('chimney', [0, 2.1, 0]);
    if (spent()) yield;
    if (stacks.length)
      this._smoke(stacks, {
        per: 4,
        color: [0.62, 0.5, 0.66],
        rise: 16,
        spread: 1.8,
        size: 2.2,
        life: 5.5,
        wind: [1.6, 0.8],
        alpha: 0.42,
        grow: 2.2,
        range: 520,
        seed: 37,
      });
    // what cooks in the market goes up as steam
    if (spent()) yield;
    const pots = this._emitters('stall_0', [0, 4.6, 0]);
    if (spent()) yield;
    if (pots.length)
      this._smoke(pots, {
        per: 3,
        color: [0.86, 0.84, 0.9],
        rise: 9,
        spread: 1.6,
        size: 2.4,
        life: 4,
        wind: [1.2, 0.6],
        alpha: 0.3,
        grow: 1.8,
        range: 420,
        seed: 31,
      });
  }
}

/** This world, as the game knows it: what it starts from, and what it changes. (A file in this folder that exports WORLD is a world.) */
export const WORLD = {
  ...NARROWS,
  look: { ...NARROWS.look, roadSpill: LIGHT.roadSpill, fill: 0.08 }, // (fill: the scene's general fill, 0.25 by default: Graphics) // (the road's own light, this world's: see LIGHT at the top)
  Scenery: DeepsScenery,
  districts: [
    { id: 'rimrock', name: 'Rimrock', blurb: 'The last of the daylight. Everything from here is down.', anchor: null, lead: 0 },
    { id: 'gate', name: "Kings' Gate", blurb: 'Over the edge, sixty degrees, and in between the Kings.', anchor: 'The Drop', lead: 130 },
    { id: 'coils', name: 'Spitfire Coils', blurb: 'A slot: the walls at your elbows, fifteen bends, and the river spits.', anchor: 'Spitfire Coils', lead: 80 },
    { id: 'trident', name: 'The Trident', blurb: 'Three ways on. The straight one is not the middle one.', anchor: 'The Gorge', lead: 260 },
    { id: 'firefall', name: 'The Firefall', blurb: 'Rock on your left, rock overhead, and the fall on your right.', anchor: 'The Firefall', lead: 110 },
    { id: 'bazaar', name: 'The Bazaar', blurb: 'Five streets, and the roofs. Nobody has cleared any of them.', anchor: 'The Bazaar', lead: 190 },
    { id: 'kilns', name: 'Kiln Row', blurb: 'The furnace is tapped at the Elbow. Mind what comes down.', anchor: "Smelter's Elbow", lead: 110 },
    { id: 'span', name: 'The Great Wheel', blurb: 'Three landings. Where you leave the ramp is where you come down.', anchor: 'The Great Wheel', lead: 200 },
    { id: 'braids', name: 'The Braids', blurb: 'Over it, under it, or the long way round it.', anchor: 'The Sidewinder', lead: 60 },
    { id: 'updraft', name: 'The Updraft', blurb: 'The canyon breathes out, and out you go.', anchor: 'The Updraft', lead: 330 },
  ],
  labels: [
    'Surveying the mesa',
    'Splitting the mesa',
    'Braiding the canyon',
    'Waking the Kings',
    'Tapping the walls',
    'Filling the Cauldron',
    'Hanging the Firefall',
    'Opening the Bazaar',
    'Lighting the furnace',
    'Breaking the span',
    'Winding the Whorl',
    'Raising the updraft',
    'Planting the mesa',
    'Filling the stands',
  ],
};
