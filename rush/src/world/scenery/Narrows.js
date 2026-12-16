// PYRE — Obsidian Narrows. The high mesas upwind of the volcano, at dusk: Rimrock market on the mesa top, the Drop,
// Hollowtown (a town of lit windows built into both walls of a canyon with a river of fire in the bottom), the Lamplight
// Wall and the Overhang, the kilns, the Slot, the old aqueduct, and the Updraft that takes you back out.
// Violet slate, rose plaster, copper gone green, amber light.
import { gliderset } from '../props/glider.js';
import { registerPalette } from '../Surface.js';
import { featureOf, isFeature } from '../../track/Track.js';
import { spent, slots } from '../../core/Slice.js';
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Object3D,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { decalMesh } from '../../render/DecalTex.js';
import { prism, ringsGeo } from '../props/fronts.js';
import { SceneryBase, propKit } from '../SceneryBase.js';
import { Geo, withLod } from '../Geo.js';
import { makeRng, fbm3, ridged3, smoothstep, lerp } from '../../core/math.js';

const SL = slots(30); // (one count for each loop below that asks whether its time is up: core/Slice.js)

const P = {
  slate: 0x5a4478,
  dslate: 0x3a2a56,
  mauve: 0x8a6aa0,
  rose: 0xc88aa0,
  plaster: 0xe8d2c8,
  dplaster: 0xb89a94,
  teal: 0x2aa6a0,
  copper: 0x3fbfa8,
  wood: 0x6a3e36,
  dwood: 0x3e2424,
  amber: 0xffb347,
  crimson: 0xc8324a,
  iron: 0x3a3440,
  gold: 0xd9a23a,
  white: 0xf4ece4,
  sage: 0x4a8a7a,
};
registerPalette(P, { slate: 'rock', dslate: 'rock', white: 'plaster', crimson: 'cloth' });
const G = { win: [3.2, 1.9, 0.7], lamp: [3.6, 1.6, 0.4], teal: [0.3, 2.8, 2.4], fire: [3.6, 0.9, 0.12], hot: [3.8, 2.4, 0.5], violet: [1.8, 0.6, 3.2] };
const CLOTH = [0xffb347, 0xc8324a, 0x2aa6a0, 0xf4ece4, 0x8a5cff];
// (lime wash, brighter than any wash of the walls it is laid on: a multiplier, so it is the wall's own colour made paler; and two
//  tones of the pale dressed stone a house's foot is coursed in)
const LIME = [1.34, 1.31, 1.27],
  STONE = [0xe6d8c8, 0xd4c2b0],
  // (the cliff town's walls are the canyon's own basalt (the Deeps: "not whitewash"), laid into the colours of the walls; each
  //  house is given a tint near white for a little difference between them: `cliffWash`, and the Deeps' own)
  WALL = [0.114, 0.08, 0.127];
const WASH = [0xe8d2c8, 0xd8a8b0, 0xf0e0c0, 0xc8b0d8, 0xb8d8d0];
const CLIFFWASH = [0xffffff, 0xf2eef6, 0xf8f0ea, 0xece8f2, 0xf6f2ee];
const CANVAS = [0.86, 0.8, 0.74]; // (the awnings' canvas under the house's colour: heavy, and dulled by the ash)
const FILLERS = new Set(['spikeplant', 'slab', 'stall', 'whirligig', 'urn', 'lampstick']);

// WHERE AN AWNING HANGS ON EACH HOUSE OF THE CLIFF TOWN (the owner, 14 December: "the houses with giving awings which si fine but
// they are placed like shit, clipped into columns here and curtains here"). The awning is a blind: a pole 0.45 m off a wall on
// two brackets, a cloth hung from it that the wind blows OUTWARD only (`awning`, `LIFE.awn`). It used to be put at one place
// on every house by arithmetic from the days the houses were boxes (1.2 m to one side of the middle, the side depending on
// which wall of the canyon the house was on, six metres wide and 3.4 m long whatever was there): on a `cliffhouse` it hung
// through the house's own red shade over its left window, across the door and up against a buttress; on a `cliffhall` across
// two columns of the arcade, its brackets in the air under the architrave; on a `clifftower` out past one end of the balcony
// it hung under, its brackets in the air too. Measured (tools/awning-audit.mjs): 189 awnings, 116 through something, 126
// hung from nothing, not one of them right.
// Then (16 December) the blind itself was rebuilt: it was a pole on two brackets with a sheet hung straight down from it,
// stretched to each bay (its timber 6 cm wide on a hall), and on the owner's card it read as a flag or a bedsheet in front
// of the window. Now it is a CANVAS AWNING (`awning`, `AWNING`): an iron rail let into the wall, the canvas laid from it out
// and down at about 32 degrees to an iron front bar on three arms, held up by two tie rods from plates let into the wall
// above, a scalloped valance hung from the bar. It is built at its true size, one size, and placed at the house's own scale
// (never stretched): 2.4 m wide, the bar 1.15 m out and 0.72 m down, the valance's hem 0.96 m under the rail, the plates
// 0.38 m over it. So it shades ONE opening, and a house with two windows has two.
// Each house says where its awnings go, in its own metres; that is the only place one goes. A row is for one BUILD (the
// name the house is added under: a `_b` is its kind built the other way round, mirrored in X, so its bays are the mirror):
//   [x, y, z]: the middle of the rail, its height, and the face of the wall (or the beam) it is let into there.
//   cliffhouse  TWO, one over each window of the upper storey (x -3.0 and 1.0, panes y 8.5 to 10.0, shutters standing 0.4 m
//               off the wall to 1.02 m either side of each): the rail at 11.2, the plates at 11.58 under the lime band
//               (11.9), where the storey's face is at z -2.469 (it leans back); the right one moved in to 0.85 to stay clear
//               of the stair lamp at x 2.15 to 2.45. The canvas passes 0.7 m over the lintels and the shutters' tops and the
//               hem stops at 10.24, 0.24 m over the panes' head: from the front or below it never covers a pane (at 11.0 it
//               did, seen from above, on the owner's card).
//   cliffhall   TWO, on the face of the colonnade's beam (`hallBuild`: the beam is z -1.56 to 0, y 5.7 to 7) in each of the
//               two bays that have no lantern hung in them and no door: the bays of the windows at x = -5.4 and 2.6,
//               between the columns at -7.4 / -3.4 and 0.6 / 4.6 (`_b`: 5.4 and -2.6). The rail at the foot of the beam's
//               face (5.85), the plates on it at 6.23; the awning is inside the capitals (their faces are 1.35 m either
//               side of the bay's middle; the awning's ends 1.22) and wholly in front of the columns' line, out over the
//               gallery, its hem at 4.9: the colonnade's walk is shaded and stays five metres high.
//   clifftower  ONE, over the door of the first landing (`towerBuild`: the door is x -0.75 to 0.75, y 0 to 2.6, its lintel
//               to 3.02 and 0.19 m proud): the rail at 3.22, where the face is at z -0.944, between the lintel and the sill
//               of the stair's first light (x 1.12 to 2.48 from 3.44; its shutter's leaf from x 1.08), the plates at
//               x 0.85, y 3.6, clear of both; the lantern by the door (x -1.55, out 0.3 to 0.8) is clear of its end. The
//               hem is 2.26 m over the landing. The same either way round: `_b` alike.
// Change a house's front and these change with it: tools/awning-audit.mjs deeps measures every one, every triangle of it
// and the valance across its whole swing, against every triangle near it, and whether the rail and each plate is IN the wall.
export const AWNING_BAYS = {
  cliffhouse: [
    [-3.0, 11.2, -2.469],
    [0.85, 11.2, -2.469],
  ],
  cliffhall: [
    [-5.4, 5.85, 0],
    [2.6, 5.85, 0],
  ],
  cliffhall_b: [
    [5.4, 5.85, 0],
    [-2.6, 5.85, 0],
  ],
  clifftower: [[0, 3.22, -0.944]],
  clifftower_b: [[0, 3.22, -0.944]],
};
/** The awning as it is built (`awning`): W wide; the bar P out and D down from the rail; the valance V deep and its scallops
 * HEM more at their middles; the tie rods' plates A over the rail, SC either side of the middle; the canvas sags SAG. */
export const AWNING = { W: 2.4, P: 1.15, D: 0.72, A: 0.38, V: 0.16, HEM: 0.08, SC: 0.85, SAG: 0.09 };
/** The box everything of an awning is in, the valance blown full out (min, max, in its own metres): for a circuit's `_settle`. */
export const AWNING_SWEEP = [
  [-1.3, -0.98, 0.0],
  [1.3, 0.46, 1.22],
];
/** (Kept for scenery/Deeps.js until it reads `AWNING_SWEEP`: the width and the depth of the old box it builds from these.) */
export const AWNING_CLOTH = [2.4, 1.0];

/**
 * WHAT THE DEEPS IS MADE OF, where a colour does not say (the walls of this town are washes of colour laid on where a house is
 * put, not colours with names). Thought through thing by thing (the materials audit of 12 December: "reason and give a lot more
 * thought to the texture you are applying and if they make sense narratively"), and used by both this kit and the Deeps':
 * - CLOTH: what is hung up and blows, and rope.
 * - FOLIAGE: what grows (the spike plants, the creeper on the walls).
 * - PAINT (plain, without seams): the crystal spars of the Coils, smooth faces of a grown thing.
 * - WOOD: the market's stalls and the signs hung out over the street (planked boards; their posts and brackets say otherwise by
 *   their colours).
 * - METAL (painted plate): what the race organisers and the traders brought down here from a works: machines, vehicles, lamps,
 *   tanks, signs on lifters.
 * - IRON (bare, rusting): what the town's own smiths forged: a mast a line is tied to, the Great Wheel.
 * - ROCK: what is the canyon's own stone, and what was cut from it whole: basalt columns and posts, bowls of fire, urns of black
 *   glass, boulders, the mesa's stacks.
 * - MASONRY: what was built of dressed stone in coursed blocks: the old bridge and the viaducts' piers, the Kings (faced
 *   stone), the foundry and its stacks (fired brick).
 * - PLASTER (also bone, and fired clay, the nearest of the surfaces to a jar's crazed, matte, mottled skin): everything else
 *   people built here is plastered mud brick.
 */
export const deepsSurf = (name) =>
  /pennant|pennon|ribbon|shade|awning|banner|windsock|balloon|glider|lanternline|cord/.test(name)
    ? 'cloth'
    : /vine|spikeplant/.test(name)
      ? 'foliage'
      : /^crystal_/.test(name)
        ? 'paint' // (crystal spars: smooth faces, no seams, no grain. Under plaster they had trowel marks)
        : /stall|sign_/.test(name)
          ? 'wood'
          : /mast|greatwheel/.test(name)
            ? 'iron'
            : /tank|condenser|flood|hauler|tanker|trike|skiff|sled|dish|wheelguide|shopsign|neonsign|lamp|lantern|roofgrille|brazier|x_/.test(name)
              ? 'metal'
              : /whirligig|firebowl|cinderpost|crystalpost|^urn|monolith|chute|hoodoo|butte|overhang|rockarch|boulder|slab|hangrock|geode|emberrock|lavamouth|hornito|volcano|basaltpier|titanegg|fissure|spantower|gantry|forgestand/.test(
                    name,
                  )
                ? 'rock'
                : /king|bridgepier|bridgespan|viapier|viahead|roofarch|foundry|^arch|^pier/.test(name)
                  ? 'masonry'
                  : 'plaster';
/**
 * THE FAR VERSIONS ARE THE SAME SHAPES AS THE NEAR ONES (the owner, of a floating island on Solstice: "they need to keep similar
 * shapes so the swapping of models is not super obvious"). Two tools, used by this kit and the Deeps':
 * - `farFrom(builder)`: a prop's far version is its own near builder run again, every part left out that is too small or too
 *   thin to be seen from where the far version is drawn (about six times the prop's size away, between 120 and 350 m):
 *   shorter there than `min` pixels, or thinner than `thin` (half that, if it is long: a mast, a strut). Nothing is drawn
 *   again by hand, so nothing can drift: every storey, ledge, balcony and band stays where it is, in its colour. Its light is
 *   the near version's own at every distance (world/Scatter.js). A builder may ask `s.far` to choose.
 * - `keepShape(builder)`: for a prop given no far version by hand, the one the kit makes by itself (world/PropDef.js: the same
 *   builder with small parts left out) is made WITHOUT halving the sides of its round parts or coarsening its rocks (Geo
 *   `withLod`: 8 sides went to 4, a boulder of 80 faces to 20, and the outline jumped when it swapped). If what is left is not
 *   much lighter, the kit keeps no far version at all (PropDef: 70 %), which is the honest answer for such a prop.
 */
export const farFrom =
  (fn, { min = 3, thin = 0.8, long = 0.15 } = {}) =>
  (s) => {
    const t0 = new Geo();
    fn(t0, new Geo());
    let x0 = Infinity,
      y0 = Infinity,
      z0 = Infinity,
      x1 = -Infinity,
      y1 = -Infinity,
      z1 = -Infinity;
    for (let i = 0; i < t0.p.length; i += 3) {
      x0 = Math.min(x0, t0.p[i]);
      x1 = Math.max(x1, t0.p[i]);
      y0 = Math.min(y0, t0.p[i + 1]);
      y1 = Math.max(y1, t0.p[i + 1]);
      z0 = Math.min(z0, t0.p[i + 2]);
      z1 = Math.max(z1, t0.p[i + 2]);
    }
    const R = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2,
      // (where the engine swaps it: six times its radius and the distance of its middle from its origin: world/Scatter.js)
      at = Math.min(350, Math.max(120, 6 * (R + Math.hypot(x0 + x1, y0 + y1, z0 + z1) / 2))),
      px = 0.00139 * at, // (a pixel there, 1080 high, the camera's 74 degrees)
      add = Geo.prototype.add;
    s.far = true;
    s.add = function (geo, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, col2 = null) {
      // (how big the part is in its own frame, scaled: a thin stick turned on a slant is still thin; a ring is as thick as its tube)
      geo.computeBoundingBox();
      const b = geo.boundingBox,
        d = [(b.max.x - b.min.x) * Math.abs(sx), (b.max.y - b.min.y) * Math.abs(sy), (b.max.z - b.min.z) * Math.abs(sz)].sort((a, c) => c - a);
      if (geo.type === 'TorusGeometry') d[1] = Math.min(d[1], 2 * geo.parameters.tube * Math.max(Math.abs(sx), Math.abs(sy), Math.abs(sz)));
      // (r16: a part the builder holds, `s.held(fn)`, is what something hangs from or stands on: kept however thin, as in the kit's own far)
      if (!this.hold && (d[0] < min * px || d[1] < thin * px * 0.5 || (d[1] < thin * px && d[0] < long * R))) {
        geo.dispose();
        return this;
      }
      return add.call(this, geo, col, x, y, z, rx, ry, rz, sx, sy, sz, col2);
    };
    fn(s, new Geo());
  };
export const keepShape = (fn) => (s, g) => (s.lod && !s.far ? withLod(null, () => fn(s, g)) : fn(s, g));
function narrowsProps() {
  const [K, def0] = propKit({ surf: deepsSurf });
  const def = (name, fn, opts) => def0(name, keepShape(fn), opts); // (`keepShape`, above)
  // a square rod from one point to another: braces, stays, ropes
  const rod = (s, col, a, b, th = 0.2) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      L = Math.hypot(dx, dy, dz);
    s.add(new BoxGeometry(th, L, th), col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(dz, dy), 0, -Math.asin(dx / L));
  };
  const lean =
    (geo, col, x, y, z, rx, rz, ry = 0, sx = 1, sy = 1, sz = 1) =>
    (s) =>
      s.add(geo, col, x, y, z, rx, ry, rz, sx, sy, sz);
  // ── the mesa ──
  // (REBUILT, 12 December: it was four drums stacked on each other, "three stacked drums". A butte is what is left of a mesa
  //  when the rest has gone: a body of layered rock with sheer, fluted sides, each harder bed standing out as a ledge over the
  //  softer one below it, a cap of the hardest rock on top that is why it is still standing, and a skirt of fallen blocks round
  //  its foot. The same envelope as before, 34 m across the foot and 92 tall; its beds in the canyon's three stones.)
  const butteGeo = (RAD, ROWS) => {
    const geo = new CylinderGeometry(1, 1, 1, RAD, ROWS),
      A = geo.attributes.position,
      cols = [],
      BED = [P.slate, P.mauve, P.dslate, 0x6a5578, P.slate, P.dslate, P.mauve, 0x4c4258],
      // each bed is its own hardness: a hard one stands out over the soft one under it (`bedR`), and each its own stone
      bedOf = (t) => Math.min(13, Math.floor(t * 14)),
      bedR = [1.06, 1.0, 0.95, 1.03, 0.97, 0.93, 1.02, 0.98, 0.94, 1.01, 0.96, 0.92, 1.0, 1.04],
      bedC = [0, 0, 1, 2, 3, 3, 4, 1, 5, 6, 2, 7, 4, 1],
      // gullies where water once ran down it
      GUL = [0.6, 2.3, 4.1, 5.3],
      prof = (t) => (t < 0.07 ? 1.18 - t * 2.6 : 1.0 - t * 0.16) + (t > 0.9 ? 0.06 : 0);
    for (let i = 0; i < A.count; i++) {
      const x = A.getX(i),
        z = A.getZ(i),
        t = A.getY(i) + 0.5,
        th = Math.atan2(z, x),
        rr = Math.hypot(x, z),
        n = fbm3(Math.cos(th) * 1.9, t * 3.4, Math.sin(th) * 1.9),
        // (a vertex on the line between two beds takes the harder of the two: the ledge is the hard bed's lip)
        b = bedOf(Math.min(0.999, t)),
        hard = Math.max(bedR[b], t * 14 - b < 0.02 && b > 0 ? bedR[b - 1] : 0),
        gul = GUL.reduce((m, g) => m * (1 - 0.16 * Math.exp(-(((((th - g + 9.42) % 6.283) - 3.14) / 0.16) ** 2))), 1),
        lobe = 1 + 0.16 * Math.cos(th * 2 + 0.7) + 0.09 * Math.cos(th * 3 + 2.1 + t), // (not round in plan: what is left of a mesa never is)
        k = rr < 1e-4 ? 0 : prof(t) * hard * gul * lobe * (0.82 + 0.36 * n + 0.05 * Math.cos(th * 11 + t * 6));
      A.setXYZ(i, Math.cos(th) * k * 32, t * 88 + (rr < 1e-4 && t > 0.5 ? 2.5 : 0) + (t > 0.99 ? n * 3 : 0), Math.sin(th) * k * 32);
    }
    const f = geo.index ? geo.toNonIndexed() : geo,
      F = f.attributes.position,
      c = new Color();
    for (let i = 0; i < F.count; i += 3) {
      const y = Math.min(F.getY(i), F.getY(i + 1), F.getY(i + 2));
      c.set(BED[bedC[bedOf(Math.min(0.999, (y + 0.3) / 88))]]);
      // (the face of each bed darker low down where it is in its own shadow and its stains, lighter at its lip)
      const sh = 0.86 + 0.14 * (((y / 88) * 14) % 1);
      for (let j = 0; j < 3; j++) cols.push(c.r * sh, c.g * sh, c.b * sh);
    }
    f.setAttribute('color', new BufferAttribute(new Float32Array(cols), 3));
    f.computeVertexNormals();
    geo.dispose();
    return f;
  };
  const butte = (s, far) => {
    // (far: the same body from the same numbers, every bed and ledge; the fallen blocks round its foot where they are, each a
    //  little coarser)
    s.surf('rock');
    s.add(butteGeo(18, 14), [1, 1, 1]);
    for (let i = 0; i < 9; i++) {
      const a = i * 0.71 + 0.3,
        d = 34 + (i % 3) * 4;
      s.rock(
        4 + (i % 3) * 2.6,
        Math.cos(a) * d * (1 + 0.16 * Math.cos(a * 2 + 0.7)),
        1.5,
        Math.sin(a) * d * (1 + 0.16 * Math.cos(a * 2 + 0.7)),
        i % 2 ? P.dslate : P.slate,
        1.2,
        0.7,
        1,
        90 + i,
        far ? 0 : 1,
        0.35,
        P.mauve,
      );
    }
    s.surf(null);
  };
  def('butte', (s) => butte(s, false), { cast: true, far: (s) => butte(s, true) });
  def(
    'slab',
    (s) => {
      // a SLAB of the canyon's bedded rock come down off the wall: (it was one blob) the main block lying on its bed, a thinner
      // plate of the next stratum slid half off it, a third cracked away at its foot, the scree that broke from them round about
      s.rock(4.6, 0, 1.3, 0, P.dslate, 1.3, 0.55, 1, 17, 1, 0.34, P.mauve);
      s.rock(3.4, 1.1, 3.4, -0.6, P.mauve, 1.25, 0.32, 1.05, 18, 1, 0.3, P.dslate);
      s.rock(2.2, -4.6, 0.7, 2.4, P.dslate, 1.2, 0.45, 0.9, 19, 1, 0.38);
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + 0.3,
          r = 5.6 + (i % 3) * 0.9;
        s.rock(0.35 + (i % 3) * 0.2, Math.cos(a) * r, 0.1, Math.sin(a) * r * 0.85, i % 2 ? P.dslate : P.mauve, 1.2, 0.7, 1, 30 + i, 0, 0.3);
      }
    },
    {
      cast: true,
      far: (s) => {
        s.rock(4.6, 0, 1.3, 0, P.dslate, 1.3, 0.55, 1, 17, 0, 0.34, P.mauve);
        s.rock(3.4, 1.1, 3.4, -0.6, P.mauve, 1.25, 0.32, 1.05, 18, 0, 0.3, P.dslate);
        s.rock(2.2, -4.6, 0.7, 2.4, P.dslate, 1.2, 0.45, 0.9, 19, 0, 0.38);
      },
    },
  );
  def(
    'spikeplant',
    (s, g) => {
      // what passes for a tree up here: a fan of blades, lit at the tips
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9,
          l = 5 + (i % 3) * 2;
        lean(new ConeGeometry(0.5, l, 4), i % 2 ? P.sage : P.teal, Math.cos(a) * 1.1, l * 0.42, Math.sin(a) * 1.1, Math.sin(a) * 0.5, -Math.cos(a) * 0.5)(s);
        if (i % 2) g.ball(0.22, Math.cos(a) * 3.2, l * 0.86, Math.sin(a) * 3.2, G.teal, 1, 1, 1, 4);
      }
    },
    { anim: 'sway', glowAnim: 'throb' },
  );
  def(
    'whirligig',
    (s, g) => {
      // tinted: the vanes. The whole head spins
      s.cyl(0.3, 0.4, 0.4, 0, 0, 0, P.iron, 6);
      for (let i = 0; i < 4; i++) {
        const a = i * 1.571;
        lean(new BoxGeometry(0.16, 9, 2.8), [1, 1, 1], Math.cos(a) * 1.5, 5, Math.sin(a) * 1.5, 0, 0, -a + 0.5)(s);
      }
      s.cyl(0.14, 0.14, 10.4, 0, 0, 0, P.iron, 5);
      g.ball(0.4, 0, 10.6, 0, G.lamp, 1, 1, 1, 5);
    },
    { anim: 'yaw:1.7' },
  );
  // ── WHAT THE HOUSES ARE PUT TOGETHER WITH (the quality pass of 12 December: they were boxes with lit rectangles on them) ──
  // a round bar from a to b
  const pipe = (s, col, a, b, r, seg = 5) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      L = Math.hypot(dx, dy, dz);
    s.add(new CylinderGeometry(r, r, L, seg), col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(dz, dy), 0, -Math.asin(dx / L));
  };
  // A WINDOW in a wall whose face looks along `ry` (0: +Z) at (x, y, z) on that face, w by h, its foot at y: a reveal sunk into
  // the wall, the lit pane at the back of it, a timber lintel over it, a sill under it, and two shutters standing open.
  // (The pane is added to the glow by itself, so that it is still a window to the shader that varies them: Geo `windowOf`.)
  const opening = (s, g, x, y, z, w, h, ry = 0, lit = G.win, shutter = P.sage) => {
    const c = Math.cos(ry),
      sn = Math.sin(ry),
      at = (lx, lz) => [x + lx * c + lz * sn, z - lx * sn + lz * c];
    // (far, `s.far`: the lit pane and its shutters; the reveal round the pane, the lintel and the sill are a pixel or less there)
    // (round 14, decals: the dark reveal box and the glowing pane box (24 triangles, the pane standing 8 cm proud) are now the
    //  `window` decal, its frame, mullion and transom in the house's dark timber, and the lit panes over it: 4 triangles, and
    //  every far version keeps the frame)
    const n = [Math.sin(ry), 0, Math.cos(ry)];
    s.decal('window', w + 0.16, h + 0.16, x, y + h / 2, z, { n, col: P.dwood });
    g.decal('windowlit', w + 0.16, h + 0.16, x, y + h / 2, z, { n, col: lit, lift: 0.03 });
    let q;
    s.surf('wood');
    q = at(0, 0.06);
    if (!s.far) s.add(new BoxGeometry(w + 0.7, 0.24, 0.34), P.dwood, q[0], y + h + 0.2, q[1], 0, ry, 0);
    q = at(0, 0.1);
    if (!s.far) s.add(new BoxGeometry(w + 0.36, 0.1, 0.36), P.dwood, q[0], y - 0.05, q[1], 0, ry, 0);
    if (shutter)
      for (const k of [-1, 1]) {
        q = at(k * (w / 2 + w * 0.2), 0.16);
        s.add(new BoxGeometry(w * 0.48, h * 0.96, 0.06), shutter, q[0], y + h / 2, q[1], 0, ry + k * 0.9, 0);
      }
    s.surf(null);
  };
  // a door: a sunk frame, its leaves of plank with their ledges, a step and a timber lintel
  const doorway = (s, g, x, y, z, w, h, ry = 0) => {
    const c = Math.cos(ry),
      sn = Math.sin(ry),
      at = (lx, lz) => [x + lx * c + lz * sn, z - lx * sn + lz * c];
    // (far: the leaves and the lintel; the frame round them and the step are under a pixel there)
    let q = at(0, -0.1);
    if (!s.far) s.add(new BoxGeometry(w + 0.2, h + 0.1, 0.24), 0x1a1218, q[0], y + h / 2, q[1], 0, ry, 0);
    s.surf('wood');
    q = at(0, 0.0);
    s.add(new BoxGeometry(w, h, 0.08), P.wood, q[0], y + h / 2, q[1], 0, ry, 0);
    for (const t of [0.2, 0.75]) {
      q = at(0, 0.05);
      s.add(new BoxGeometry(w * 0.9, 0.1, 0.05), P.dwood, q[0], y + h * t, q[1], 0, ry, 0);
    }
    q = at(0, 0.06);
    s.add(new BoxGeometry(w + 0.8, 0.26, 0.34), P.dwood, q[0], y + h + 0.16, q[1], 0, ry, 0);
    s.surf('rock');
    q = at(0, 0.28);
    if (!s.far) s.add(new BoxGeometry(w + 0.5, 0.18, 0.6), P.dslate, q[0], y + 0.09, q[1], 0, ry, 0);
    s.surf(null);
    q = at(0, 0.3);
    g.add(new BoxGeometry(0.22, 0.28, 0.2), G.lamp, q[0] + 0, y + h + 0.6, q[1], 0, ry, 0);
  };
  // the round ends of the timbers a flat roof is laid on, standing out of the wall under its parapet: n of them along a face
  const vigas = (s, x0, x1, y, z, n, ry = 0, len = 0.7) => {
    if (s.far) return; // (far: two pixels each, in the shade of the parapet)
    const c = Math.cos(ry),
      sn = Math.sin(ry);
    s.surf('wood');
    for (let i = 0; i < n; i++) {
      const lx = x0 + ((x1 - x0) * (i + 0.5)) / n,
        X = lx * c + (z + len / 2 - 0.2) * sn,
        Z = -lx * sn + (z + len / 2 - 0.2) * c;
      // (laid along the way the face looks: turned up out of Y first, then round to the face; the end in the wall is not made)
      const v = new CylinderGeometry(0.16, 0.17, len, 5, 1, true).rotateX(Math.PI / 2),
        e = new CircleGeometry(0.16, 5).translate(0, 0, len / 2);
      s.add(v, P.dwood, X, y, Z, 0, ry, 0);
      s.add(e, 0x2a1c18, X, y, Z, 0, ry, 0);
    }
    s.surf(null);
  };
  // a wall that leans back a little as it rises, the way mud brick is laid (its top `bat` in from its foot on every side)
  // (`nx`, `ny`: cut into so many panels across and up, so that light baked into its colours (`bakeLamps`) has corners to sit on:
  //  a wall of one face can only be one colour at each of its four corners, and a lamp's pool on it smeared across all of it)
  const battered = (w, h, d, bat, nx = 1, ny = 1) => {
    const b = new BoxGeometry(w, h, d, nx, ny, 1),
      A = b.attributes.position;
    for (let i = 0; i < A.count; i++) {
      const f = A.getY(i) / h + 0.5;
      A.setXYZ(i, A.getX(i) * (1 - ((2 * bat) / w) * f), A.getY(i), A.getZ(i) * (1 - ((2 * bat) / d) * f));
    }
    b.translate(0, h / 2, 0);
    return b;
  };
  // LIGHT FROM THE TOWN'S OWN LAMPS, BAKED INTO THE WALLS (the owner, of Hollowtown from across the canyon: dark blocks with lit
  // windows). Every vertex of the solid near one of `lamps` ([x, y, z, reach, strength] in the prop's own space) and facing it is
  // made lighter and warmer, most where the lamp is nearest, nothing past its reach: a pool of lamplight on the plaster round a door,
  // up a stair, under a terrace shade. With the Deeps' `lamplit` material (scenery/Deeps.js), which gives back as light a part of
  // a colour the lighter it is, the pools glow at dusk from across the canyon. Call it last: it is laid on what is there.
  const bakeLamps = (s, lamps) => {
    const P3 = s.p,
      N3 = s.n,
      C3 = s.c;
    for (let i = 0; i < P3.length; i += 3) {
      let k = 0;
      for (const [x, y, z, r, st = 1] of lamps) {
        const dx = x - P3[i],
          dy = y - P3[i + 1],
          dz = z - P3[i + 2],
          d = Math.hypot(dx, dy, dz);
        if (d >= r) continue;
        const face = d > 1e-3 ? (N3[i] * dx + N3[i + 1] * dy + N3[i + 2] * dz) / d : 1;
        if (face < -0.2) continue;
        k += st * (1 - d / r) ** 2 * (0.35 + 0.65 * Math.max(0, face));
      }
      if (k <= 0) continue;
      k = Math.min(k, 1.6);
      C3[i] = C3[i] * (1 + 1.25 * k) + 0.3 * k;
      C3[i + 1] = C3[i + 1] * (1 + 0.85 * k) + 0.16 * k;
      C3[i + 2] = C3[i + 2] * (1 + 0.35 * k) + 0.05 * k;
    }
  };
  // WEATHER BAKED INTO THE WALLS (r18; the owner, of the cliff town's houses: "Rebuild to the bar"; the review: "pale cubes …
  // read as toy blocks": one clean tone from foot to parapet is what made them read so, and from across the canyon only tone
  // carries). For each storey [y0, y1] every wall vertex in it is darkened and warmed toward its foot (dust, splash and rising
  // damp over the lowest third) and a little under its head (soot under the parapet), unevenly from place to place. No triangle
  // is added. Call it BEFORE `bakeLamps`, which lays the lamplight on what is there.
  const weatherBake = (s, storeys) => {
    const P3 = s.p,
      N3 = s.n,
      C3 = s.c;
    for (let i = 0; i < P3.length; i += 3) {
      if (Math.abs(N3[i + 1]) > 0.6) continue; // (walls, not roofs or floors)
      const y = P3[i + 1];
      for (const [y0, y1] of storeys) {
        if (y < y0 - 0.05 || y > y1 + 0.05) continue;
        const t = (y - y0) / (y1 - y0),
          h = Math.sin(P3[i] * 12.9898 + P3[i + 2] * 78.233 + y * 37.719) * 43758.5453,
          rnd = h - Math.floor(h),
          k = (1 - Math.min(1, t / 0.34)) ** 1.5 * (0.2 + 0.2 * rnd) + Math.max(0, (t - 0.82) / 0.18) * (0.05 + 0.09 * rnd) + 0.05 * rnd;
        C3[i] *= 1 - k * 0.85;
        C3[i + 1] *= 1 - k * 1.0;
        C3[i + 2] *= 1 - k * 1.1;
        break;
      }
    }
  };
  // RAIN RUNS AND FALLEN PLASTER on the front of a battered wall (its face at z0 at its foot, leaning back `bat` over `h`; decals
  // `stain`, `brickpatch`, render/DecalTex.js). `runs`: [x, yTop, wide, tall] hanging from yTop; `holes`: [x, y, wide, tall].
  // (y in the wall's own height from its foot `yb`.) Keep them clear of the sunk windows: a decal lies on the face.
  const wallwear = (s, z0, bat, h, yb, runs, holes) => {
    const n = [0, bat / h, 1];
    for (const [x, yT, w, t] of runs) s.decal('stain', w, t, x, yb + yT - t / 2, z0 - (bat * (yT - t / 2)) / h, { n, col: 0x4a3a38 });
    for (const [x, y, w, t] of holes) s.decal('brickpatch', w, t, x, yb + y, z0 - (bat * y) / h, { n, col: 0x9a5a48 });
  };
  // THREE COURSES OF PALE DRESSED STONE along the foot of a battered wall (its face at z0 at its foot, leaning back `bat` over `h`),
  // `w` wide about x, a course every `step`, `tall` high, each `shrink` narrower than the one under it. (Round 14, decals: each
  // course was a plain plate 4 cm proud, 12 triangles, that fought the wall far off; now an `ashlar` decal of dressed blocks with
  // sunk joints lying on the face itself, every other course laid from the far end so that the joints break.)
  const ashlar = (s, x, w, z0, bat, h, step, tall, shrink) => {
    for (let i = 0; i < 3; i++) {
      const yc = i * step + tall / 2,
        wd = w - i * shrink;
      s.decal('ashlar', wd, tall, x, yc, z0 - (bat * yc) / h, { n: [0, bat / h, 1], rep: [wd / 1.2, 1], rot: i % 2 ? Math.PI : 0, col: STONE[i % 2] });
    }
  };
  // A BAND OF LIME WASH or a course of light stone across the face of a battered wall (its foot at z0, leaning back `bat` over
  // height `h`): a thin plate 4 cm proud of the face at height y, `tall` high, following the lean.
  const band = (s, col, x, y, tall, w, z0, bat, h) => {
    const zf = z0 - (bat * (y + tall / 2)) / h + 0.045;
    s.add(new BoxGeometry(w, tall, 0.06), col, x, y + tall / 2, zf, -Math.atan2(bat, h), 0, 0);
  };
  // a parapet round a flat roof: four low walls on the wall heads, rounded off along the top
  const parapet = (s, col, x, y, z, w, d, h = 0.55, t = 0.32) => {
    for (const k of [-1, 1]) {
      s.box(w, h, t, x, y, z + k * (d / 2 - t / 2), col);
      s.box(t, h, d - 2 * t, x + k * (w / 2 - t / 2), y, z, col);
      if (s.far) continue; // (far: the walls; their rounded tops are the same outline there)
      s.add(new CylinderGeometry(t / 2, t / 2, w, 5), col, x, y + h, z + k * (d / 2 - t / 2), 0, 0, Math.PI / 2);
      s.add(new CylinderGeometry(t / 2, t / 2, d - 2 * t, 5), col, x + k * (w / 2 - t / 2), y + h, z, Math.PI / 2, 0, 0);
    }
  };
  // a ribbed copper dome with its drum and finial
  const ribbedDome = (s, r, x, y, z, sy = 1, n = 6) => {
    // (far: the drum and the dome eight-sided, the dome in four rings; the ribs are under a pixel there)
    s.cyl(r * 1.04, r * 1.08, r * 0.18, x, y, z, P.dplaster, s.far ? 8 : 10);
    if (s.far) s.add(new SphereGeometry(r, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), P.copper, x, y + r * 0.18, z, 0, 0, 0, 1, sy, 1);
    else s.dome(r, x, y + r * 0.18, z, P.copper, sy, 10);
    for (let i = 0; i < (s.far ? 0 : n); i++)
      s.add(new TorusGeometry(r * 1.01, r * 0.025, 3, 6, Math.PI / 2), 0x2a8a78, x, y + r * 0.18, z, 0, (i / n) * 6.2832, Math.PI / 2, sy, 1, 1);
    s.cyl(r * 0.06, r * 0.1, r * 0.3, x, y + r * 0.18 + r * sy * 0.97, z, P.gold, 6);
    s.ball(r * 0.08, x, y + r * 0.18 + r * sy + r * 0.34, z, P.gold, 1, 1, 1, 6);
  };
  const adobeNear = (s, g) => {
    // A HOUSE ON THE SURFACE (tinted: the wash). (REBUILT, 12 December: two boxes, a dome, five sticks and a door. Now a mud
    // brick house the way one is built: on a footing of stone, its walls leaning back as they rise, the ends of its roof
    // timbers out through the wall under a parapet with its rain spouts; an upper storey set back on it with the same, and a
    // ladder up to it; deep windows with lintels, sills and shutters; a planked door under its lintel with a lamp; a chimney
    // of clay pots over the kitchen (the smoke comes from there: `_smoke`, -4, 7, -3); a ribbed dome. The open roof at
    // -3.1, 6, 1.2 is kept clear: the geode the scenery sets on every one of these goes there.)
    s.surf('rock');
    s.box(10.4, 0.5, 9.4, 0, -0.3, 0, P.dslate);
    s.surf('plaster');
    s.add(battered(10, 6, 9, 0.12, 5, 4), [1, 1, 1], 0, 0, 0);
    parapet(s, [0.94, 0.92, 0.94], 0, 6, 0, 9.76, 8.76);
    s.add(battered(6, 4.4, 6, 0.1, 3, 3), [0.92, 0.9, 0.9], 1.6, 6, -1);
    parapet(s, [0.88, 0.86, 0.88], 1.6, 10.4, -1, 5.8, 5.8, 0.45, 0.28);
    // (r18: the parapets stepped up at their corners, a band of lime wash under each on the front, as the houses in the wall have)
    for (const [x, z] of [
      [-4.6, 4.1],
      [4.6, 4.1],
      [-4.6, -4.1],
      [4.6, -4.1],
    ])
      s.box(0.7, 0.5, 0.7, x, 6.55, z, [0.94, 0.92, 0.94]);
    for (const x of [-0.95, 4.15]) s.box(0.56, 0.42, 0.56, x, 10.85, 1.62, [0.88, 0.86, 0.88]);
    band(s, [1.06, 1.04, 1.04], 0, 5.25, 0.6, 9.5, 4.5, 0.12, 6);
    band(s, [1.0, 0.98, 0.98], 1.6, 6 + 3.72, 0.5, 5.6, 2.0, 0.1, 4.4);
    vigas(s, -4.4, 4.4, 5.35, 4.38, 6);
    vigas(s, -4.0, 4.0, 5.35, 4.88, 5, Math.PI / 2);
    vigas(s, -1.0, 4.2, 9.8, 1.9, 3);
    // the rain spouts: troughs of timber out through the parapet (far: a pixel each)
    s.surf('wood');
    for (const [x, z, ry] of s.far
      ? []
      : [
          [-3.2, 4.7, 0],
          [3.8, 4.7, 0],
          [5.2, -2.6, Math.PI / 2],
        ])
      s.add(new BoxGeometry(0.28, 0.2, 1.1), P.dwood, x + Math.sin(ry) * 0.1, 6.15, z, 0.08, ry, 0);
    s.surf(null);
    // the windows and the door
    opening(s, g, -2.6, 1.5, 4.5, 1.3, 1.6);
    opening(s, g, 4.98, 1.7, -1.6, 1.1, 1.3, Math.PI / 2);
    opening(s, g, -4.98, 1.7, 1.0, 1.0, 1.2, -Math.PI / 2, G.win, null);
    opening(s, g, 2.2, 7.4, 2.0, 1.1, 1.2);
    opening(s, g, 4.6, 7.5, -2.2, 0.9, 1.0, Math.PI / 2, G.win, null);
    doorway(s, g, 1.6, 0, 4.5, 1.5, 2.9);
    // the ladder up to the upper roof, against the upper storey's side
    s.surf('wood');
    for (const dz of [-0.3, 0.3]) pipe(s, P.dwood, [-1.62, 6.0, -2.6 + dz], [-1.62, 11.4, -2.4 + dz], 0.06, 5);
    for (let y = 6.5; y < 11; y += 0.55) s.box(0.06, 0.06, 0.66, -1.62, y, -2.5 + (y - 6) * 0.04, P.dwood);
    s.surf(null);
    // the chimney of clay pots over the kitchen
    s.surf('plaster');
    s.cyl(0.42, 0.5, 0.6, -4, 6.0, -3, 0xb9735a, 7);
    s.cyl(0.34, 0.42, 0.34, -4, 6.6, -3, 0x8a4f40, 7);
    s.cyl(0.4, 0.3, 0.12, -4, 6.94, -3, 0xb9735a, 7);
    s.surf(null);
    ribbedDome(s, 2.3, 1.6, 10.4, -1, 1);
    // (r18: weather: rain runs under the spouts and the upper parapet, plaster fallen from the brick by the door; dust at the feet)
    wallwear(
      s,
      4.5,
      0.12,
      6,
      0,
      [
        [-0.4, 5.2, 1.5, 3.0],
        [3.7, 5.2, 1.3, 2.4],
      ],
      [[-4.1, 1.5, 1.3, 1.0]],
    );
    wallwear(s, 2.0, 0.1, 4.4, 6, [[0.4, 3.7, 1.2, 2.2]], []);
    weatherBake(s, [
      [0, 6],
      [6, 10.4],
    ]);
  };
  def('adobe', adobeNear, {
    cast: true,
    // (far: the same builder, what cannot be seen from there left out: `farFrom`)
    far: farFrom(adobeNear),
  });
  def(
    'stall',
    (s) => {
      // (REBUILT, 12 December: four sticks, a box, four balls and a sheet. Now a fruit stall: posts on stone pads with braces to
      //  the rails, a planked counter with a top board, the fruit in two baskets and loose on a cloth, a cloth roof sagging over
      //  its bows with a valance along the front)
      for (const [x, z] of [
        [-2.4, -1.6],
        [2.4, -1.6],
        [-2.4, 1.6],
        [2.4, 1.6],
      ]) {
        s.surf('rock');
        s.box(0.34, 0.12, 0.34, x, 0, z, P.dslate);
        // (the posts as tall as the roof is over them: it is pitched to the front)
        const top = z < 0 ? 4.0 : 3.42;
        s.surf('wood');
        s.cyl(0.11, 0.13, top - 0.1, x, 0.1, z, P.dwood, 6);
        rod(s, P.dwood, [x, top - 0.6, z], [x - Math.sign(x) * 0.6, top - 0.03, z], 0.07);
      }
      for (const z of [-1.6, 1.6]) s.box(5.0, 0.12, 0.12, 0, (z < 0 ? 4.0 : 3.42) - 0.06, z, P.dwood);
      s.box(4.6, 0.1, 2.6, 0, 0.1, 0, P.dwood);
      // (the front's planks end inside the side boards, and the side boards' front ends are sunk in the planks: they were
      //  flush, the planks' faces level with the boards' ends, fighting: zfight r12)
      for (let i = 0; i < 5; i++) s.box(4.56, 0.16, 0.05, 0, 0.2 + i * 0.16, 1.3, i % 2 ? P.wood : P.dwood);
      for (const x of [-2.28, 2.28]) s.box(0.05, 0.8, 2.62, x, 0.2, -0.02, P.wood);
      s.box(4.8, 0.08, 2.75, 0, 1.0, 0, P.dwood);
      s.surf('cloth');
      s.box(2.4, 0.02, 1.4, 0.6, 1.08, 0.3, P.crimson);
      s.surf('wood');
      for (const x of [-1.5, -0.4]) {
        s.cyl(0.42, 0.3, 0.32, x, 1.08, 0.2, 0x8a6a40, 8);
        s.add(new BoxGeometry(0.06, 0.06, 0.8), 0x6a4a30, x, 1.62, 0.2, 0, 0, 0);
      }
      s.surf('foliage');
      for (let i = 0; i < 9; i++) {
        const bx = i < 4 ? -1.5 : i < 7 ? -0.4 : 0.6 + (i - 7) * 0.5,
          a = i * 2.4;
        // (in the baskets, heaped; the last two loose on the cloth, lying on it)
        if (i < 7) s.ball(0.17, bx + Math.cos(a) * 0.16, 1.45 + (i % 2) * 0.08, 0.2 + Math.sin(a) * 0.16, i % 3 ? P.amber : P.crimson, 1, 0.92, 1, 6);
        else s.ball(0.17, bx, 1.25, 0.4, i % 3 ? P.amber : P.crimson, 1, 0.92, 1, 6);
      }
      s.surf('cloth');
      const roof = new BoxGeometry(5.6, 0.07, 4, 6, 1, 3),
        R = roof.attributes.position;
      for (let i = 0; i < R.count; i++) R.setY(i, R.getY(i) - 0.08 * (0.5 - 0.5 * Math.cos((R.getX(i) / 2.8) * Math.PI * 2)));
      roof.computeVertexNormals();
      s.add(roof, [1, 1, 1], 0, 3.8, 0.2, 0.18, 0, 0);
      for (let i = 0; i < 7; i++) s.add(new BoxGeometry(0.44, 0.44, 0.04), [0.6, 0.55, 0.5], -2.4 + i * 0.8, 3.18, 2.17, 0.18, 0, Math.PI / 4);
      s.surf(null);
    },
    { anim: 'sway' },
  );
  def(
    'urn',
    (s, g) => {
      s.cyl(0.9, 0.5, 1.8, 0, 0, 0, P.rose, 8);
      s.cyl(0.6, 0.9, 0.5, 0, 1.8, 0, P.dplaster, 8);
      g.cone(0.5, 1.6, 0, 2.2, 0, G.fire, 5);
    },
    { glowAnim: 'flicker' },
  );
  def(
    'lampstick',
    (s, g) => {
      // A STREET LANTERN: a stepped foot, an iron post with a collar and a ladder bar, four scrolled brackets under the
      // lantern; the lantern a light in a framed cage of four corner bars between a base plate and a top plate, under a
      // copper hip cap set square on it, with a knob.
      s.cyl(0.26, 0.34, 0.2, 0, 0, 0, P.iron, 6);
      s.cyl(0.18, 0.24, 0.24, 0, 0.2, 0, P.iron, 6);
      s.cyl(0.09, 0.14, 4.5, 0, 0.44, 0, P.iron, 6);
      s.cyl(0.16, 0.16, 0.14, 0, 3.4, 0, P.copper, 6);
      s.box(1.3, 0.07, 0.07, 0, 4.3, 0, P.iron);
      for (const k of [-1, 1]) s.box(0.07, 0.16, 0.07, k * 0.62, 4.3, 0, P.iron);
      for (const [x, z] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ])
        rod(s, P.iron, [x * 0.08, 4.45, z * 0.08], [x * 0.36, 4.92, z * 0.36], 0.05);
      s.cyl(0.12, 0.18, 0.2, 0, 4.74, 0, P.iron, 6);
      s.box(0.9, 0.12, 0.9, 0, 4.9, 0, P.iron);
      g.box(0.62, 0.95, 0.62, 0, 5.02, 0, G.lamp);
      for (const [x, z] of [
        [-0.36, -0.36],
        [0.36, -0.36],
        [-0.36, 0.36],
        [0.36, 0.36],
      ])
        s.box(0.08, 1, 0.08, x, 5, z, P.iron);
      s.box(0.86, 0.08, 0.86, 0, 5.98, 0, P.iron);
      s.add(new ConeGeometry(0.7, 0.5, 4), P.copper, 0, 6.31, 0, 0, Math.PI / 4, 0);
      s.ball(0.1, 0, 6.6, 0, P.copper, 1, 1, 1, 5);
    },
    { glowAnim: 'flicker' },
  );
  // ── Hollowtown: everything here is bolted to, or dug out of, a cliff. Front faces +Z; the rock is behind ──
  const cliffhouseNear = (s, g) => {
    // A HOUSE BUILT INTO THE WALL (tinted: the wash; its front wall at z = -1.5, the rest dug into the rock behind). (REBUILT,
    // part 6 of the review: it was two plain boxes with lit rectangles, and from across the canyon it read as a box.) Now made so
    // that its shapes carry at a distance: a stone footing; the lower storey of plastered brick leaning back as it rises, held by
    // two stepped buttresses on its front; the ends of its roof timbers out through the wall under a parapet stepped up at its
    // corners, with rain spouts; the upper storey set back on it, the same, and on the open end of the lower roof a terrace
    // under a cloth shade on poles, with a water jar and a ladder up to the upper roof, where the chimney pots are. Windows sunk
    // deep in the wall with their lit panes at the back, lintels, sills and shutters; a planked door under a lamp; the gallery
    // out over the drop, planked, on struts, with its rail; a ladder down from it. Kept where the scenery needs them: the upper
    // roof at (-1, 12.4..13, -6.4) for the geode crown, the front wall plain about (3.3, 4.6) for the geode eye, and the face of
    // the upper storey over its two windows, under the lime band, for the awning (`AWNING_BAYS`).
    const top = LIME,
      up = [WALL[0] * 1.1, WALL[1] * 1.1, WALL[2] * 1.1];
    s.surf('rock');
    s.box(11.8, 0.8, 9.8, 0, -0.7, -6, P.dslate);
    s.surf('plaster');
    s.add(battered(11, 7, 9, 0.14, 6, 4), WALL, 0, 0, -6);
    // (what carries from across the canyon: three courses of pale dressed stone along its foot, either side of the door, and a band
    //  of lime wash under each parapet, brighter than the wash of the walls)
    s.surf('masonry');
    for (const [x, w] of [
      [-3.08, 4.84],
      [3.28, 4.44],
    ])
      ashlar(s, x, w, -1.5, 0.14, 7, 0.42, 0.4, 0.06);
    s.surf('plaster');
    band(s, LIME, 0, 6.12, 0.72, 10.5, -1.5, 0.14, 7);
    // the buttresses: a broad foot and a narrower shaft on it, each with a sloped top (far: the same shapes)
    for (const x of [-5.15, 5.15]) {
      s.box(1.4, 3.2, 1.3, x, 0, -1.1, STONE[1]);
      s.add(new BoxGeometry(1.4, 0.5, 1.3), STONE[1], x, 3.3, -1.25, -0.42, 0, 0);
      s.box(1.0, 3.0, 0.8, x, 3.3, -1.35, STONE[0]);
      s.add(new BoxGeometry(1.0, 0.4, 0.9), STONE[0], x, 6.35, -1.45, -0.5, 0, 0);
    }
    // the lower roof: its slab, the parapet with its corners stepped up, the vigas under it, the spouts through it
    s.box(11.2, 0.35, 9.2, 0, 7, -6, top);
    parapet(s, top, 0, 7.35, -6, 11.0, 9.0, 0.55, 0.3);
    for (const [x, z] of [
      [-5.3, -1.75],
      [5.3, -1.75],
      [5.3, -10.25],
    ])
      s.box(0.7, 0.55, 0.7, x, 7.9, z, top);
    vigas(s, -4.6, 4.6, 6.45, -1.64, 6);
    if (!s.far) {
      s.surf('wood');
      for (const x of [-2.2, 4.2]) s.box(0.26, 0.18, 1.0, x, 7.55, -1.4, P.dwood);
      s.surf('plaster');
    }
    // the upper storey
    s.add(battered(8, 5.6, 8, 0.1, 4, 3), up, -1, 7.35, -6.4);
    band(s, LIME, -1, 7.35 + 4.55, 0.62, 7.6, -2.4, 0.1, 5.6);
    band(s, LIME, -1, 7.35, 0.34, 7.9, -2.4, 0.1, 5.6);
    s.box(8.2, 0.32, 8.2, -1, 12.7, -6.4, top);
    parapet(s, top, -1, 13.02, -6.4, 8.0, 8.0, 0.5, 0.28);
    for (const [x, z] of [
      [-4.75, -2.65],
      [2.75, -2.65],
    ])
      s.box(0.6, 0.5, 0.6, x - 0, 13.5, z, top);
    vigas(s, -4.4, 2.4, 12.15, -2.5, 4);
    vigas(s, 4.8, 9.6, 12.15, 2.92, 3, Math.PI / 2);
    s.surf(null);
    // the windows (sunk, lit at the back) and the door
    opening(s, g, -3.4, 2.0, -1.5, 1.4, 1.9);
    opening(s, g, 3.7, 1.9, -1.5, 1.2, 1.7, 0, G.win, P.rose);
    opening(s, g, -3.0, 8.5, -2.4, 1.2, 1.5);
    opening(s, g, 1.0, 8.5, -2.4, 1.2, 1.5, 0, G.win, P.rose);
    opening(s, g, 2.9, 8.6, -5.4, 1.0, 1.3, Math.PI / 2, G.win, null);
    opening(s, g, 5.42, 2.2, -4.0, 1.0, 1.4, Math.PI / 2, G.win, null);
    doorway(s, g, 0.2, 0, -1.5, 1.5, 2.9);
    // the terrace on the open end of the lower roof: a cloth shade on four poles, a water jar, the ladder up to the upper roof
    s.surf('wood');
    for (const [x, z] of [
      [3.3, -2.3],
      [5.0, -2.3],
      [3.3, -8.6],
      [5.0, -8.6],
    ])
      s.cyl(0.07, 0.08, z > -3 ? 2.6 : 2.2, x, 7.35, z, P.dwood, 5);
    for (const z of [-2.3, -8.6]) s.box(1.9, 0.1, 0.1, 4.15, z > -3 ? 9.9 : 9.5, z, P.dwood);
    s.surf('cloth');
    // (the shade in stripes of colour, crimson and saffron: what reads from across the canyon as somebody's terrace)
    for (let i = 0; i < 4; i++)
      s.add(new BoxGeometry(2.2, 0.05, 1.7), i % 2 ? P.amber : P.crimson, 4.15, 9.75 + (i - 1.5) * 1.7 * 0.063, -5.45 + (i - 1.5) * 1.7, -0.063, 0, 0);
    s.surf('plaster');
    s.cyl(0.5, 0.36, 1.0, 4.4, 7.35, -7.6, P.rose, 7);
    s.cyl(0.3, 0.42, 0.24, 4.4, 8.35, -7.6, 0x8a4f40, 7);
    s.surf('wood');
    for (const dz of [-0.28, 0.28]) pipe(s, P.dwood, [3.15, 7.35, -4.2 + dz], [3.15, 13.4, -4.0 + dz], 0.05, 5);
    if (!s.far) for (let y = 7.8; y < 13.2; y += 0.55) s.box(0.06, 0.06, 0.6, 3.15, y, -4.1 + (y - 7.35) * 0.033, P.dwood);
    // the chimney pots on the upper roof, at the back
    s.surf('plaster');
    s.cyl(0.42, 0.5, 0.6, 1.6, 13.02, -9.3, 0xb9735a, 7);
    s.cyl(0.34, 0.42, 0.34, 1.6, 13.62, -9.3, 0x8a4f40, 7);
    // the gallery: a planked deck on its bearers, struts to the rock below, a rail along its edge, a ladder down
    s.surf('wood');
    s.box(12.4, 0.3, 3.4, 0, -0.45, -0.1, P.wood);
    if (!s.far) for (let i = 0; i < 9; i++) s.box(0.04, 0.04, 3.4, -5.6 + i * 1.4, -0.15, -0.1, P.dwood);
    for (const x of [-5.6, 0, 5.6]) {
      s.box(0.3, 0.32, 3.6, x, -0.77, -0.2, P.dwood);
      pipe(s, P.dwood, [x, -4.6, -1.5], [x, -0.7, 1.3], 0.15, 5);
    }
    for (const x of [-6.0, -3, 0, 3, 6.0]) s.box(0.12, 1.15, 0.12, x, -0.15, 1.5, P.dwood);
    for (const x of [-6.0, 6.0]) s.box(0.12, 1.15, 0.12, x, -0.15, -1.4, P.dwood);
    s.box(12.1, 0.12, 0.16, 0, 1.0, 1.5, P.dwood);
    if (!s.far) s.box(12.1, 0.06, 0.06, 0, 0.5, 1.5, P.dwood);
    for (const x of [-6.0, 6.0]) s.box(0.12, 0.12, 2.9, x, 1.0, 0.05, P.dwood);
    for (const dx of [-0.38, 0.38]) pipe(s, P.dwood, [4.4 + dx, -6.4, 2.25], [4.4 + dx, -0.3, 1.66], 0.05, 4);
    if (!s.far) for (let y = -5.9; y < -0.6; y += 0.55) s.box(0.82, 0.06, 0.06, 4.4, y, 2.25 - ((y + 6.4) / 6.1) * 0.59, P.dwood);
    // (lamps worked into it, so that across the dark canyon it reads by its own light as a house and not a lit box: a lantern on
    // each end post of the gallery's rail, and one hung under the terrace shade)
    for (const x of [-6.0, 6.0]) {
      s.box(0.3, 0.06, 0.3, x, 1.12, 1.5, P.iron);
      g.box(0.22, 0.32, 0.22, x, 1.18, 1.5, G.lamp);
      s.box(0.3, 0.06, 0.3, x, 1.5, 1.5, P.iron);
    }
    s.cyl(0.015, 0.015, 0.66, 4.15, 9.1, -5.4, P.iron, 3);
    g.box(0.26, 0.34, 0.26, 4.15, 8.76, -5.4, G.lamp);
    // the stair lamp: a lantern on an iron bracket on the upper storey, by the ladder to its roof
    s.box(0.1, 0.1, 0.5, 2.3, 10.95, -2.31, P.iron);
    s.box(0.3, 0.06, 0.3, 2.3, 10.5, -2.0, P.iron);
    g.box(0.22, 0.34, 0.22, 2.3, 10.56, -2.0, G.lamp);
    s.box(0.3, 0.06, 0.3, 2.3, 10.9, -2.0, P.iron);
    // the awning over the left window, on two iron stays
    s.surf('cloth');
    s.add(new BoxGeometry(3.6, 0.06, 1.6, 3, 1, 1), P.crimson, -3.4, 4.72, -0.72, 0.42, 0, 0);
    s.surf(null);
    for (const x of [-5.0, -1.8]) rod(s, P.iron, [x, 4.25, -1.6], [x, 4.4, 0.05], 0.05);
    // (r18: weather: rain runs from under the lime bands, between the openings; plaster fallen from the brick; dust at the feet)
    wallwear(
      s,
      -1.5,
      0.14,
      7,
      0,
      [
        [-1.2, 6.1, 1.3, 2.6],
        [2.0, 6.1, 1.5, 3.2],
      ],
      [[2.0, 2.3, 1.3, 1.0]],
    );
    wallwear(s, -2.4, 0.1, 5.6, 7.35, [[-1.0, 4.5, 1.4, 2.4]], [[-4.45, 2.3, 0.9, 0.8]]);
    weatherBake(s, [
      [0, 7],
      [7.35, 12.95],
    ]);
    // the light of its lamps on its own walls: the door lamp, the terrace lamp, the stair lamp, the gallery's two
    bakeLamps(s, [
      [0.2, 3.5, -1.0, 4.4, 1.0],
      [4.15, 8.76, -5.4, 5.0, 1.0],
      [2.3, 10.56, -1.9, 4.2, 0.9],
      [-6.0, 1.3, 1.5, 3.6, 0.7],
      [6.0, 1.3, 1.5, 3.6, 0.7],
    ]);
  };
  def('cliffhouse', cliffhouseNear, {
    cast: true,
    mat: 'lamplit', // (scenery/Deeps.js: its paler colours and its baked lamplight glow a little at dusk)
    // (far: the same builder, what cannot be seen from there left out: `farFrom`)
    far: farFrom(cliffhouseNear),
  });
  // ── THE BASALT KIT: what the town's halls and towers are built with (15 December; the owner, of the cliff town's houses:
  //    "Rebuild to the bar", and of this town: "all of the buildings .. look more like something from a maritime village than a
  //    volcano planet .. I want us to have these people using geodes as a construction material"). The hall and the tower were
  //    plaster arcades, pink pilasters and a copper dome. They are now built of the canyon's own stone, coursed and jointed
  //    (`masonry`: the mortar is in the surface, no triangle is spent on it), with the town's pale dressed stone only where a
  //    mason dresses stone: lintels, sills, copings, capitals, quoins. ──
  const BASD = [0.07, 0.052, 0.084], // (the darker basalt of a column, a corbel, a plinth)
    BASM = [0.094, 0.068, 0.106], // (between that and the walls: a cornice, a slab)
    BRONZE = [0.2, 0.12, 0.05],
    ROOMLIT = [1.5, 0.86, 0.34]; // (a lit room seen through an open arch: dimmer than a pane)
  // a round shape with FLAT sides, each face lit by itself: a column of basalt is six-sided, as it cools
  const flat = (geo) => {
    const f = geo.index ? geo.toNonIndexed() : geo;
    f.computeVertexNormals();
    if (f !== geo) geo.dispose();
    return f;
  };
  /**
   * A WALL WITH ITS OPENINGS CUT IN IT (the bar: "depth at every opening"; a window laid on the face of a wall is a picture of
   * a window). `at(u, v, d)` gives the point of the wall u across and v up, d metres IN from its face (so one maker serves a
   * front, a side that looks along X, and a wall that leans). The face is a grid on the lines `us` by `vs` (every opening's
   * edges must be among them: no corner of one panel lies on the edge of another, so no crack can show between them); a cell
   * inside one of `holes` ([u0, v0, u1, v1]) is left out, and that opening is given its four reveals, `depth` deep, each shaded
   * as the light reaches it (the head darkest, the sill lightest), and a dark back. `depth` 0: the plain grid, no openings (a
   * wall that has none). THE FAR VERSION KEEPS ITS OPENINGS: a prop's lights are its near ones at every distance (the engine
   * bakes the far ones of a whole district into one draw; a far version with lights of its own is a draw more a square: tried,
   * and it took the towers from 11 draws to 28 in one view), and a lit pane at the back of a reveal would be behind a wall
   * that had none. So the wall is the same near and far, and nothing in it moves at the swap. → the depth used.
   */
  const punched = (s, col, at, us, vs, holes, depth) => {
    const P = [],
      C = [],
      quad = (a, b, c, d, k) => {
        P.push(...a, ...b, ...c, ...a, ...c, ...d);
        for (let i = 0; i < 6; i++) C.push(k, k, k);
      },
      inHole = (u, v) => holes.some(([u0, v0, u1, v1]) => u > u0 && u < u1 && v > v0 && v < v1);
    for (let i = 0; i + 1 < us.length; i++)
      for (let j = 0; j + 1 < vs.length; j++) {
        if (depth && inHole((us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2)) continue;
        quad(at(us[i], vs[j], 0), at(us[i + 1], vs[j], 0), at(us[i + 1], vs[j + 1], 0), at(us[i], vs[j + 1], 0), 1);
      }
    if (depth)
      for (const [u0, v0, u1, v1, own] of holes) {
        const dd = own || depth; // (an opening may say its own depth: a room open to the air is deeper than a window)
        quad(at(u0, v0, 0), at(u0, v0, dd), at(u0, v1, dd), at(u0, v1, 0), 0.62);
        quad(at(u1, v0, dd), at(u1, v0, 0), at(u1, v1, 0), at(u1, v1, dd), 0.62);
        quad(at(u0, v1, dd), at(u1, v1, dd), at(u1, v1, 0), at(u0, v1, 0), 0.42);
        quad(at(u0, v0, 0), at(u1, v0, 0), at(u1, v0, dd), at(u0, v0, dd), 0.8);
        quad(at(u0, v0, dd), at(u1, v0, dd), at(u1, v1, dd), at(u0, v1, dd), 0.16);
      }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
    geo.setAttribute('color', new BufferAttribute(new Float32Array(C), 3));
    geo.computeVertexNormals();
    s.surf('masonry');
    s.add(geo, col);
    s.surf(null);
    return depth;
  };
  // A LIT WINDOW at the back of its reveal (`c`: the middle of the opening there, `n`: the way the wall looks): the `window`
  // decal, its frame in the town's dark timber, and its panes as light over it (each its own brightness: Geo `windowOf`)
  const pane = (s, g, c, n, w, h, lit = G.win) => {
    s.decal('window', w, h, c[0], c[1], c[2], { n, col: P.dwood });
    g.decal('windowlit', w, h, c[0], c[1], c[2], { n, col: lit, lift: 0.03 });
  };
  // A DOOR OF PLANK in a reveal (`c`: the middle of the opening on the wall's face, `n` the way the wall looks, `d` how deep the
  // reveal is): a leaf of boards 10 cm short of the back of the reveal, hung on two iron straps (`d` 0: the boards laid on
  // the face of a wall that has no opening). `ry`: the wall's turn about Y.
  const leaf = (s, c, n, w, h, d, ry = 0) => {
    const back = d ? d - 0.1 : 0,
      q = [c[0] - n[0] * back, c[1], c[2] - n[2] * back];
    s.surf('wood');
    if (d) s.add(new BoxGeometry(w, h, 0.08), P.wood, q[0] - n[0] * 0.04, q[1], q[2] - n[2] * 0.04, 0, ry, 0);
    // (the boards stand upright: the cell, whose boards run across, is laid turned a quarter, so its `across` is the door's height)
    s.decal('planks', h, w, q[0], q[1], q[2], { n: [n[0], 0, n[2]], rot: Math.PI / 2, rep: [h / 0.9, w / 0.75], col: P.wood, lift: d ? 0.012 : 0.02 });
    s.surf('iron');
    if (d)
      for (const t of [0.22, 0.78])
        s.add(new BoxGeometry(w * 0.86, 0.09, 0.03), P.iron, q[0] + n[0] * 0.02, c[1] + (t - 0.5) * h, q[2] + n[2] * 0.02, 0, ry, 0);
    s.surf(null);
  };
  // A WALL LANTERN on an iron arm (the wall at `c` looking along `n`): the rose on the wall, the arm, the lantern hung from
  // its end with a cap over the glass and a plate under it. Far: the glass alone (the near one's: `farFrom`).
  const lantern = (s, g, c, n, out = 0.55) => {
    const x = c[0] + n[0] * out,
      z = c[2] + n[2] * out,
      ry = Math.atan2(n[0], n[2]);
    s.surf('iron');
    if (!s.far) {
      s.add(new BoxGeometry(0.07, 0.07, out + 0.1), P.iron, c[0] + (n[0] * out) / 2, c[1] + 0.42, c[2] + (n[2] * out) / 2, 0, ry, 0);
      s.add(new BoxGeometry(0.07, 0.3, 0.07), P.iron, c[0] + n[0] * 0.02, c[1] + 0.3, c[2] + n[2] * 0.02, 0, ry, 0);
      s.add(new ConeGeometry(0.26, 0.2, 4), P.iron, x, c[1] + 0.3, z, 0, ry + Math.PI / 4, 0);
      s.box(0.26, 0.05, 0.26, x, c[1] - 0.24, z, P.iron, ry);
    }
    s.surf(null);
    g.box(0.24, 0.4, 0.24, x, c[1] - 0.2, z, G.lamp, ry);
  };
  // A LANTERN HUNG ON A CHAIN from (x, y, z) down `drop`
  const hung = (s, g, x, y, z, drop) => {
    s.surf('iron');
    if (!s.far) {
      s.cyl(0.018, 0.018, drop, x, y - drop, z, P.iron, 3);
      s.add(new ConeGeometry(0.24, 0.18, 4), P.iron, x, y - drop - 0.02, z, 0, Math.PI / 4, 0);
      s.box(0.26, 0.05, 0.26, x, y - drop - 0.52, z, P.iron);
    }
    s.surf(null);
    g.box(0.24, 0.38, 0.24, x, y - drop - 0.48, z, G.lamp);
  };
  // THE FIRE BELOW, AND WHAT IT LEAVES (the bar: "weathering and soot and heat staining that follow gravity and the lava's
  // light"). This town hangs over a river of fire: what looks DOWN at it is lit by it and sooted by it. Every vertex of a face
  // that looks down is warmed toward the fire's red (with `lamplit`, which gives back the paler colours as light, the
  // underside of a gallery or a corbel reads as lit from below, not as a black slab) and every face darkened a little the
  // more it is turned from the sky. No triangle is added. Call it before `bakeLamps`.
  const fireBake = (s, st = 1) => {
    const N3 = s.n,
      C3 = s.c;
    for (let i = 0; i < N3.length; i += 3) {
      const d = -N3[i + 1];
      if (d < 0.35) continue;
      const k = st * Math.min(1, (d - 0.35) / 0.5);
      C3[i] = C3[i] * (1 + 0.3 * k) + 0.045 * k;
      C3[i + 1] = C3[i + 1] * (1 - 0.1 * k) + 0.012 * k;
      C3[i + 2] = C3[i + 2] * (1 - 0.3 * k) + 0.003 * k;
    }
  };
  /**
   * A STAIR TOWER (tinted: the wash; its front is at z = -0.9 at its foot, 7 m square and 22 tall, the rest of it in the rock).
   * WHAT IT IS, in this town's story: Hollowtown has no streets. Its houses stand one above another up two hundred metres of
   * canyon wall, and the way between them is up: a tower is the town's STAIR, with a door on to a landing at each level where
   * the galleries meet it, the stair's lights climbing its front from one side to the other as the flights turn inside; and
   * its head is the town's BEACON: a watch room open on three sides where a lamp burns and the bell hangs, and over it, on
   * a walk carried out on corbels, the great geode the scenery sets on every tower (0, 21.6, -4.4), which is what lights
   * the wall round it ("if they have a crystal on the roof it should be emitting some light"): the way up is found by it.
   * (REBUILT, 15 December, "Rebuild to the bar". It was a shaft of plaster with pink pilasters, four timber balconies (the
   * lowest across its own door) and a copper dome the geode stood through.) Now coursed basalt leaning in as it rises from
   * a battered foot, quoins of dressed stone up its front corners, every opening CUT in the wall (`punched`), landings of
   * stone on corbels with the town's timber rails, a lantern by each door and its light and soot on the wall. `m`: -1 is
   * the same tower built the other way round; `alt`: its head has merlons, not corner piers, and its watch room no bell.
   * Kept where the scenery needs them: the wall over the first door, between its lintel (to 3.02) and the first light's sill (from 3.44), and up to 3.7 within
   * 0.9 of the middle (an awning is let into it: `AWNING_BAYS`).
   */
  const towerBuild = (m, alt) => (s, g) => {
    const far = !!s.far, // (far: the same walls and openings; trims, rails and shutters left out, the corbel tables one stone each)
      BAT = 0.3,
      ZF = -0.9,
      ZC = -4.4,
      TOP = 21.3,
      k = (v) => 1 - (BAT * v) / 77,
      zf = (v) => ZF - (BAT * v) / 22,
      F = (u, v, d = 0) => [u * k(v), v, zf(v) - d],
      R = (u, v, d = 0) => [3.5 * k(v) - d, v, ZC - u * k(v)],
      L = (u, v, d = 0) => [-3.5 * k(v) + d, v, ZC + u * k(v)],
      B = (u, v, d = 0) => [-u * k(v), v, ZC - 3.5 * k(v) + d],
      NF = [0, BAT / 22, 1],
      NR = [1, BAT / 22, 0],
      NL = [-1, BAT / 22, 0],
      span = (a, b) => (m > 0 ? [a, b] : [-b, -a]),
      D = 0.45,
      DOORS = [0, 6.9, 11.6], // (the landings: each has a door, 1.5 by 2.6, in the middle of the front)
      SLITS = [
        [...span(1.3, 2.3), 3.6, 5.6],
        [...span(-2.3, -1.3), 8.2, 10.2],
        [...span(1.3, 2.3), 13.0, 15.0],
      ], // (the stair's lights, climbing from one side to the other)
      WATCH = [-1.3, 16.2, 1.3, 19.2, 0.9]; // (the watch room is cut deeper than a window)
    // the foot: a battered block of the darker stone, two metres down the wall below the door
    s.surf('masonry');
    const ring = (y, hw, z1) => [
      [-hw, y, ZC - 3.9],
      [hw, y, ZC - 3.9],
      [hw, y, z1],
      [-hw, y, z1],
    ];
    s.add(ringsGeo([ring(-2.0, 4.0, ZF + 0.5), ring(-0.2, 3.62, ZF + 0.12)]), BASD);
    // THE SHAFT, its openings cut in it
    const vsF = [-0.3, 0, 2.6, 3.6, 5.6, 6.9, 8.2, 9.5, 10.2, 11.6, 13.0, 14.2, 15.0, 16.2, 19.2, TOP],
      vsS = [-0.3, 3.6, 5.6, 8.2, 10.2, 13.0, 15.0, 16.2, 19.2, TOP],
      holesF = [...DOORS.map((v) => [-0.75, v, 0.75, v + 2.6]), ...SLITS.map(([a, b, v0, v1]) => [a, v0, b, v1]), WATCH],
      // (the side lights are toward the front, where the tower stands out of the rock; `R` runs back as u grows, `L` forward)
      sideHoles = (sg) => {
        const [a, b] = sg > 0 ? [-2.3, -1.3] : [1.3, 2.3];
        return [[a, 3.6, b, 5.6], [a, 8.2, b, 10.2], [a, 13.0, b, 15.0], WATCH];
      },
      usS = [-3.5, -2.3, -1.3, 1.3, 2.3, 3.5];
    punched(s, WALL, F, [-3.5, -2.3, -1.3, -0.75, 0.75, 1.3, 2.3, 3.5], vsF, holesF, D);
    punched(s, WALL, R, usS, vsS, sideHoles(1), D);
    punched(s, WALL, L, usS, vsS, sideHoles(-1), D);
    punched(s, WALL, B, [-3.5, 3.5], vsS, [], 0);
    // quoins up the two front corners, following the lean: of the darker basalt, not of pale stone (pale, they were the old
    // tower's pink pilasters again, the first thing seen). They also close the corner, where the front's courses of panels
    // and the sides' do not meet line for line
    s.surf('masonry');
    for (const sg of [-1, 1]) {
      const q = (v, a) => {
        const x = sg * 3.5 * k(v),
          z = zf(v);
        return [
          [x - a, v, z - a],
          [x + a, v, z - a],
          [x + a, v, z + a],
          [x - a, v, z + a],
        ];
      };
      s.add(ringsGeo([q(-0.25, 0.36), q(20.4, 0.3)]), BASM);
    }
    s.surf(null);
    // what is in the openings: doors on the landings, the stair's lights with a lintel, a sill and one shutter standing open,
    // the side lights, the watch room
    for (const v of DOORS) {
      leaf(s, F(0, v + 1.3, 0), [0, 0, 1], 1.5, 2.6, D);
      if (!far) {
        s.surf('masonry');
        s.add(new BoxGeometry(2.3, 0.42, 0.34), STONE[0], 0, v + 2.81, zf(v + 2.8) + 0.02);
        s.surf(null);
      }
    }
    for (const [a, b, v0, v1] of SLITS) {
      const u = (a + b) / 2,
        c = F(u, (v0 + v1) / 2, D);
      pane(s, g, c, NF, 1.0, v1 - v0);
      if (far) continue;
      s.surf('masonry');
      s.add(new BoxGeometry(1.5, 0.3, 0.3), STONE[0], c[0], v1 + 0.15, zf(v1) + 0.02);
      s.add(new BoxGeometry(1.36, 0.16, 0.44), STONE[1], c[0], v0 - 0.08, zf(v0) + 0.06);
      // (two leaves of board hung on the jambs, standing open: turned sixty degrees out from the wall)
      s.surf('wood');
      for (const sd of [-1, 1])
        s.add(new BoxGeometry(0.5, v1 - v0, 0.05), u * m > 0 ? P.sage : P.rose, c[0] + sd * 0.61, (v0 + v1) / 2, zf(v0) + 0.25, 0, -sd * 1.1, 0);
      s.surf(null);
    }
    for (const [at, n, sg] of [
      [R, NR, 1],
      [L, NL, -1],
    ])
      for (const [a, v0, b, v1] of sideHoles(sg).slice(0, 3)) {
        const c = at((a + b) / 2, (v0 + v1) / 2, D);
        pane(s, g, c, n, 1.0, v1 - v0);
        if (far) continue;
        s.surf('masonry');
        const q = at((a + b) / 2, v0, -0.05);
        s.add(new BoxGeometry(0.44, 0.16, 1.36), STONE[1], q[0], v0 - 0.08, q[2]);
        s.surf(null);
      }
    // THE WATCH ROOM: open on three sides between colonnettes of basalt, a lamp burning in it; the bell hangs in the front
    for (const [at, ry, front] of [
      [F, 0, true],
      [R, Math.PI / 2, false],
      [L, -Math.PI / 2, false],
    ]) {
      const c = at(0, 17.7, 0.87);
      g.add(new PlaneGeometry(2.56, 2.96), ROOMLIT, c[0], c[1], c[2], 0, ry, 0);
      if (far) continue;
      s.surf('masonry');
      const q = at(0, 16.2, -0.1);
      s.add(new BoxGeometry(3.1, 0.22, 0.6), STONE[1], q[0], 16.1, q[2], 0, ry, 0);
      s.surf('rock');
      for (const u of [-0.48, 0.48]) {
        const p = at(u, 17.7, 0.14);
        s.add(flat(new CylinderGeometry(0.14, 0.16, 3.0, 6, 1, true)), BASD, p[0], 17.7, p[2]);
      }
      if (front && !alt) {
        const b = at(0, 18.2, 0.5);
        s.surf('metal');
        s.add(new CylinderGeometry(0.14, 0.42, 0.72, 8), BRONZE, b[0], 18.1, b[2]);
        s.box(0.06, 0.76, 0.06, b[0], 18.44, b[2], P.iron);
      }
      s.surf(null);
    }
    // THE LANDINGS: a slab of stone on corbels, the town's timber rail round it. The first two are as wide as the tower
    // the third is half of it, to the side the stair has turned to.
    const corbel = (x, y, z, len, deep) =>
      s.add(
        prism(
          [
            [-0.3, -deep],
            [0.1, -deep],
            [len, -0.16],
            [len, 0],
            [-0.3, 0],
          ],
          -0.24,
          0.24,
        ),
        BASD,
        x,
        y,
        z,
        0,
        -Math.PI / 2,
        0,
      );
    for (const [y, x0, x1] of [
      [0, -4.2, 4.2],
      [6.9, -4.2, 4.2],
      [11.6, ...span(-4.2, 1.1)],
    ]) {
      const zw = zf(y),
        xm = (x0 + x1) / 2,
        w = x1 - x0;
      s.surf('masonry');
      s.box(w, 0.3, 1.55 - zw + 0.05, xm, y - 0.3, (1.55 + zw - 0.05) / 2, BASM);
      s.surf('rock');
      for (const x of w > 6 ? (far ? [-3.2, 3.2] : [-3.2, 0, 3.2]) : [x0 + 0.9, x1 - 0.9]) corbel(x, y - 0.3, zw, 2.2, 1.5);
      s.decal('ashlar', w, 0.3, xm, y - 0.15, 1.55, { rep: [w / 1.0, 1], col: STONE[1], lift: 0.012 });
      if (far) continue;
      s.surf('wood');
      const n = w > 6 ? 5 : 4;
      for (let i = 0; i < n; i++) s.box(0.1, 1.05, 0.1, x0 + 0.1 + ((w - 0.2) * i) / (n - 1), y, 1.45, P.dwood);
      s.box(w, 0.08, 0.14, xm, y + 1.05, 1.45, P.dwood);
      s.box(w - 0.1, 0.05, 0.05, xm, y + 0.52, 1.45, P.dwood);
      for (const x of [x0 + 0.1, x1 - 0.1]) {
        // (a rail back to the wall at each end)
        s.box(0.1, 0.08, 1.45 - zw, x, y + 1.05, (1.45 + zw) / 2, P.dwood);
        s.box(0.05, 0.05, 1.45 - zw, x, y + 0.52, (1.45 + zw) / 2, P.dwood);
      }
      s.surf(null);
    }
    // THE HEAD: a table of corbels on the three faces that show, the walk they carry, its parapet with a coping of dressed
    // stone, and at its corners piers with pointed caps (or, `alt`, merlons along it). The geode stands in the middle of the walk.
    const yc = 21.3,
      xw = 3.5 * k(20.8),
      zw = zf(20.8);
    s.surf('rock');
    // (far: a corbel is a pixel and a half there: one stone the length of each table, as deep as its corbels are at their middle)
    if (far) {
      s.box(6.0, 0.6, 0.5, 0, yc - 0.6, zw + 0.2, BASD);
      for (const sg of [-1, 1]) s.box(0.5, 0.6, 5.6, sg * (xw + 0.2), yc - 0.6, -4.3, BASD);
    }
    for (const x of far ? [] : [-2.7, -1.35, 0, 1.35, 2.7]) corbel(x, yc, zw, 0.8, 1.0);
    for (const sg of far ? [] : [-1, 1])
      for (const z of [-1.9, -3.5, -5.1, -6.7])
        s.add(
          prism(
            [
              [-0.3, -1.0],
              [0.1, -1.0],
              [0.8, -0.16],
              [0.8, 0],
              [-0.3, 0],
            ],
            -0.24,
            0.24,
          ),
          BASD,
          sg * xw,
          yc,
          z,
          0,
          sg > 0 ? 0 : Math.PI,
          0,
        );
    s.surf('masonry');
    s.box(8.3, 0.4, 8.3, 0, yc, ZC, BASM);
    s.decal('ashlar', 8.3, 0.4, 0, yc + 0.2, ZC + 4.15, { rep: [8, 1], col: STONE[1], lift: 0.012 });
    for (const sg of [-1, 1]) s.decal('ashlar', 8.3, 0.4, sg * 4.15, yc + 0.2, ZC, { n: [sg, 0, 0], rep: [8, 1], col: STONE[1], lift: 0.012 });
    const py = yc + 0.4;
    for (const sg of [-1, 1]) {
      s.box(8.3, 1.0, 0.4, 0, py, ZC + sg * 3.95, WALL);
      s.box(0.4, 1.0, 7.5, sg * 3.95, py, ZC, WALL);
      s.box(8.46, 0.14, 0.56, 0, py + 1.0, ZC + sg * 3.95, STONE[0]);
      s.box(0.56, 0.14, 7.34, sg * 3.95, py + 1.0, ZC, STONE[0]);
    }
    if (alt) {
      for (const x of [-3.0, -1.0, 1.0, 3.0]) s.box(1.1, 0.7, 0.44, x, py + 1.12, ZC + 3.95, WALL);
      for (const sg of [-1, 1]) for (const z of [-2.2, 0, 2.2]) s.box(0.44, 0.7, 1.1, sg * 3.95, py + 1.12, ZC + z, WALL);
    } else
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          s.box(0.84, 1.5, 0.84, sx * 3.83, py, ZC + sz * 3.83, STONE[1]);
          s.add(new ConeGeometry(0.66, 0.5, 4), STONE[0], sx * 3.83, py + 1.75, ZC + sz * 3.83, 0, Math.PI / 4, 0);
        }
    s.surf(null);
    // lanterns by the doors, each on the side the stair's light is not
    const lit = [];
    for (const [u, v] of [
      [m * -1.55, 2.2],
      [m * 1.55, 9.1],
      [m * -1.55, 13.8],
    ]) {
      const c = F(u, v, 0);
      lantern(s, g, c, [0, 0, 1]);
      lit.push([c[0], c[1], c[2] + 0.55, 4.6, 1.0]);
    }
    lit.push([0, 17.7, zf(17.7) + 0.6, 3.4, 0.5]);
    // WEATHER: rain runs down the front from under the landings and the watch room's sill, where no opening is; dust and
    // splash above every landing and soot under the head (`weatherBake`); the fire's light and soot on what looks down
    // (the `stain` cell is cut out, not soft: it reads as runs only at the size it was drawn for and in a colour near the wall's)
    for (const [u, vT, w, t] of [
      [m * -2.6, 6.5, 1.5, 3.0],
      [m * 2.3, 11.2, 1.4, 2.8],
      [m * -2.5, 16.0, 1.5, 2.6],
    ])
      s.decal('stain', w, t, u * k(vT), vT - t / 2, zf(vT - t / 2), { n: NF, col: 0x4a3a38 });
    for (const [at, n, u] of [
      [R, NR, 0.3],
      [L, NL, -0.3],
    ]) {
      const c = at(u, 14.6, 0);
      s.decal('stain', 1.5, 3.0, c[0], c[1], c[2], { n, col: 0x4a3a38 });
    }
    weatherBake(s, [
      [-2, 0],
      [0, 6.6],
      [6.9, 11.3],
      [11.6, 16.0],
      [16.2, 21.3],
      [21.7, 22.7],
    ]);
    fireBake(s);
    bakeLamps(s, lit);
  };
  for (const [name, m, alt] of [
    ['clifftower', 1, false],
    ['clifftower_b', -1, true],
  ]) {
    const fn = towerBuild(m, alt);
    def(name, fn, {
      cast: true,
      mat: 'lamplit', // (scenery/Deeps.js: its paler colours and its baked lamplight glow a little at dusk)
      // (far: the same builder, what cannot be seen from there left out: `farFrom`)
      far: farFrom(fn),
    });
  }
  /**
   * THE CUTTERS' HALL (tinted: the wash; its front wall at z = -1.5, 24 m long, 8 tall, the rest of it dug into the rock; a
   * gallery of plank out over the drop in front of it).
   * WHAT IT IS, in this town's story: these people build with geode ("I want us to have these people using geodes as a
   * construction material"), so somebody cuts it. A hall is where the stone the canyon gives up is split, cut and sold: one
   * long room behind a colonnade that gives the benches their light, a gallery where the stone is landed, a jib out over
   * the gallery with its windlass on the roof to lift it there, and at one end a bay of bare wall kept for the hall's own
   * sign, the cut geode the scenery sets in it (10, 4.4, -1.3), on a ledge of dressed stone under a hood. A stair of stone
   * climbs the other end from the gallery to the roof, where the uncut geode the scenery sets on every roof stands on its
   * bench (anywhere along z = -6).
   * (REBUILT, 15 December, "Rebuild to the bar". It was a plaster arcade of round columns and four-sided arches with windows
   * laid flat on the wall behind: the "maritime village" the owner did not want.) Now: columns of basalt, six-sided as it
   * cools, on a step of stone, capitals of dressed stone, a beam of coursed basalt over them; every opening CUT in the wall
   * (`punched`), with a lintel, a sill, shutters folded back, and the door's two leaves, one ajar on the light of the room;
   * a cornice with its dentils, a parapet with a coping, chimneys (or, `alt`, the loft's lit windows along the back).
   * `m`: -1 is the same hall built the other way round, so a row of them is not one stamp.
   * Kept where the scenery needs them: the beam's face at z = 0, y 5.7..7 (an awning hangs on it in the bays at x = -5.4 and 2.6: `AWNING_BAYS`); the roof at 8.8.
   */
  const hallBuild = (m, alt) => (s, g) => {
    const far = !!s.far, // (far: the same walls and openings; lintels, sills, shutters, rails and the hoist's tackle left out)
      D = 0.4,
      ZW = -1.5,
      X = (x) => m * x,
      FW = (u, v, d = 0) => [u, v, ZW - d],
      RW = (u, v, d = 0) => [12 - d, v, -6 - u],
      LW = (u, v, d = 0) => [-12 + d, v, -6 + u],
      BW = (u, v, d = 0) => [-u, v, -10.5 + d],
      WINS = [-9.4, -5.4, 2.6, 6.3].map(X),
      DX = X(-1.4),
      COLS = [-11.4, -7.4, -3.4, 0.6, 4.6].map(X),
      DIRT = 0x4a3a38, // (the rain runs' dirt, as the houses have it: `wallwear`)
      // a corbel of stone under a slab: out from a face at z, `len` long, `deep` at its root
      corbel = (x, y, z, len, deep) =>
        s.add(
          prism(
            [
              [-0.3, -deep],
              [0.1, -deep],
              [len, -0.16],
              [len, 0],
              [-0.3, 0],
            ],
            -0.26,
            0.26,
          ),
          BASD,
          x,
          y,
          z,
          0,
          -Math.PI / 2,
          0,
        );
    // WHAT IT STANDS ON (round 13: seen from the road below, its underside was "a dead-flat dark rectangle tens of metres
    // across with no beams or detail"): the step the columns stand on, of the canyon's rock; under it courses of basalt
    // stepped back to the cliff as a corbel is built, and a corbel of stone under every column
    s.surf('rock');
    s.box(24.6, 0.6, 11.0, 0, -0.5, -5.3, P.dslate);
    s.surf('masonry');
    for (let i = 0; i < 4; i++) s.box(24.2 - i * 1.3, 0.92, 8.8 - i * 1.6, 0, -1.38 - i * 0.92, -6.4 - i * 0.8, i % 2 ? BASD : BASM);
    s.surf('rock');
    for (const x of [...COLS, X(8.0)]) corbel(x, -0.5, -2.0, 2.1, 1.7);
    // THE WALLS, their openings cut in them: four windows and the door behind the colonnade
    const holes = [...WINS.map((x) => [x - 0.8, 1.3, x + 0.8, 4.1]), [DX - 0.9, 0.1, DX + 0.9, 3.4]],
      us = [...new Set([-12, 12, X(8.6), X(10.3), ...holes.flatMap((h) => [h[0], h[2]])])].sort((a, b) => a - b),
      vs = [0.1, 1.3, 3.4, 4.1, 6.0, 8.0];
    punched(s, WALL, FW, us, vs, holes, D);
    punched(s, WALL, RW, [-4.5, 0, 4.5], vs, [], 0);
    punched(s, WALL, LW, [-4.5, 0, 4.5], vs, [], 0);
    punched(s, WALL, BW, [-12, 12], vs, [], 0);
    // (three courses of the town's pale dressed stone along its foot, either side of the door, as the houses have; and a
    //  course of it under the cornice, over the colonnade's roof)
    s.surf('masonry');
    for (const [x0, x1] of [
      [-12, DX - 0.9],
      [DX + 0.9, 12],
    ])
      for (let i = 0; i < 3; i++)
        s.decal('ashlar', x1 - x0, 0.4, (x0 + x1) / 2, 0.3 + i * 0.4, ZW, { rep: [(x1 - x0) / 1.2, 1], rot: i % 2 ? Math.PI : 0, col: STONE[i % 2] });
    s.decal('ashlar', 24, 0.42, 0, 7.62, ZW, { rep: [20, 1], col: STONE[1] });
    s.surf(null);
    for (const [i, x] of WINS.entries()) {
      pane(s, g, FW(x, 2.7, D), [0, 0, 1], 1.6, 2.8);
      if (far) continue;
      s.surf('masonry');
      s.add(new BoxGeometry(2.3, 0.42, 0.32), STONE[0], x, 4.31, ZW + 0.03);
      s.add(new BoxGeometry(2.0, 0.18, 0.44), STONE[1], x, 1.21, ZW + 0.08);
      // the shutters: two leaves of slats each side, folded back flat a hand off the wall
      s.surf('wood');
      for (const k of [-1, 1]) {
        s.add(new BoxGeometry(0.78, 2.8, 0.05), i % 2 ? P.sage : P.rose, x + k * 1.22, 2.7, ZW + 0.075);
        s.decal('louvre', 0.78, 2.8, x + k * 1.22, 2.7, ZW + 0.1, { rep: [1, 3], col: i % 2 ? P.sage : P.rose, lift: 0.012 });
      }
      s.surf(null);
    }
    // the door: a lintel of one great stone, two leaves of plank on iron straps, the one on the hinge side of the hall ajar
    // (it opens outward, as a door on a ledge must) and the light of the room in the gap
    {
      const PHI = 0.5,
        hx = DX + m * 0.9,
        cx = hx - m * 0.44 * Math.cos(PHI),
        cz = ZW - (D - 0.1) + 0.44 * Math.sin(PHI);
      leaf(s, [DX - m * 0.45, 1.75, ZW], [0, 0, 1], 0.88, 3.3, D);
      s.surf('wood');
      s.add(new BoxGeometry(0.88, 3.3, 0.08), P.wood, cx, 1.75, cz, 0, m * PHI, 0);
      const n = [m * Math.sin(PHI), 0, Math.cos(PHI)];
      s.decal('planks', 3.3, 0.88, cx + n[0] * 0.04, 1.75, cz + n[2] * 0.04, { n, rot: Math.PI / 2, rep: [3.3 / 0.9, 0.88 / 0.75], col: P.wood, lift: 0.012 });
      s.surf('masonry');
      if (!far) s.add(new BoxGeometry(2.7, 0.52, 0.36), STONE[0], DX, 3.66, ZW + 0.04);
      s.surf(null);
      g.add(new PlaneGeometry(1.76, 3.26), ROOMLIT, DX, 1.75, ZW - D + 0.03);
    }
    // THE COLONNADE: columns of basalt, six-sided, each on its block with a capital of dressed stone; at the sign's end a
    // pier of the wall's own masonry; the beam over them, a course of dressed stone along its face, its roof of stone slabs
    for (const x of COLS) {
      s.surf('masonry');
      s.box(1.3, 0.35, 1.3, x, 0.1, -0.75, BASM);
      s.box(1.3, 0.42, 1.3, x, 5.3, -0.75, STONE[0]);
      s.surf('rock');
      s.add(flat(new CylinderGeometry(0.5, 0.55, 4.87, 6, far ? 1 : 2, true)), BASM, x, 2.88, -0.75, 0, 0.5236, 0);
    }
    s.surf('masonry');
    s.box(1.2, 5.6, 1.6, X(8.0), 0.1, -0.8, WALL);
    s.box(21, 1.3, 1.56, X(-1.9), 5.7, -0.78, WALL);
    s.box(21.3, 0.2, 1.76, X(-1.9), 7.0, -0.72, STONE[0]);
    s.surf(null);
    const lit = [];
    for (const x of [X(-9.4), DX, X(6.3)]) {
      hung(s, g, x, 5.7, -0.5, 0.6);
      lit.push([x, 4.75, -0.5, 5.4, 1.0]);
    }
    // THE ROOF: the cornice (a bed of basalt with its dentils, a corona of dressed stone), the parapet with its coping and its
    // corners stepped up as the houses' are, the bench the geode stands on
    s.surf('masonry');
    s.box(24.4, 0.4, 9.4, 0, 8.0, -6, BASM);
    s.decal('ribs', 24.4, 0.4, 0, 8.2, -1.3, { rep: [22, 1], col: BASM });
    for (const k of [-1, 1]) s.decal('ribs', 9.4, 0.4, k * 12.2, 8.2, -6, { n: [k, 0, 0], rep: [8.5, 1], col: BASM });
    s.box(25.0, 0.4, 10.0, 0, 8.4, -6, STONE[1]);
    s.box(24.5, 0.5, 0.36, 0, 8.8, -1.43, WALL);
    s.box(24.6, 0.12, 0.5, 0, 9.3, -1.43, BASM);
    s.box(24.5, 0.5, 0.36, 0, 8.8, -10.57, WALL);
    for (const k of [-1, 1]) {
      // (the side by the stair stops short of the back: that is where the stair comes on to the roof)
      const short = k === -m,
        len = short ? 7.3 : 8.78,
        zc = short ? -5.26 : -6;
      s.box(0.36, 0.5, len, k * 12.07, 8.8, zc, WALL);
      s.box(0.5, 0.12, len, k * 12.07, 9.3, zc, BASM);
      s.box(0.8, 0.95, 0.8, k * 12.0, 8.8, -1.5, STONE[1]);
      if (!short) s.box(0.8, 0.95, 0.8, k * 12.0, 8.8, -10.5, STONE[1]);
    }
    s.box(19.5, 0.22, 3.2, 0, 8.8, -6, BASM); // (of the cornice's stone, not darker: seen from above a dark bench was a pit in the roof)
    // rain spouts of stone through the parapet, and what has run down the stone under each
    s.surf('masonry');
    for (const x of [X(-7.4), X(0.6), X(10.9)]) if (!far) s.box(0.3, 0.2, 1.0, x, 8.86, -1.05, STONE[1]);
    // (the `stain` cell is cut out, not soft: it reads as runs only at the size it was drawn for, 1.6 m by 2.5 to 3.5, and
    //  in a colour near the wall's. So it is laid only on bare basalt that tall: down the sign's bay beside the geode.)
    s.decal('stain', 1.5, 2.9, X(11.2), 5.93, ZW, { col: DIRT, lift: 0.03 }); // (its head under the course of dressed stone, not across it)
    // chimneys of basalt at the back, their pots of fired clay; or (`alt`) one, and the cutting loft along the back, its
    // windows lit over the parapet
    const chimney = (x) => {
      s.surf('masonry');
      s.box(1.1, 1.5, 1.1, x, 8.8, -9.7, WALL);
      s.box(1.36, 0.16, 1.36, x, 10.3, -9.7, STONE[1]);
      if (far) return;
      s.surf('plaster');
      for (const k of [-1, 1]) s.cyl(0.19, 0.25, 0.5, x + k * 0.27, 10.46, -9.7, k > 0 ? 0xb9735a : 0x8a4f40, 7);
    };
    chimney(X(-9.3));
    if (alt) {
      s.surf('masonry');
      s.box(11, 1.4, 1.5, X(2.5), 8.8, -9.66, WALL);
      s.box(11.3, 0.14, 1.8, X(2.5), 10.2, -9.6, STONE[1]);
      s.surf(null);
      for (let i = 0; i < 5; i++) pane(s, g, [X(2.5) + (i - 2) * 2.1, 9.55, -8.91], [0, 0, 1], 1.3, 0.8);
    } else chimney(X(3.5));
    s.surf(null);
    // THE SIGN'S BAY: the ledge the cut geode stands over, on two corbels, and the hood over it
    s.surf('masonry');
    s.box(3.7, 0.22, 0.5, X(10), 2.3, -1.3, STONE[1]);
    s.box(3.9, 0.26, 0.56, X(10), 6.22, -1.27, STONE[0]);
    if (!far) for (const k of [-1, 1]) s.box(0.3, 0.32, 0.36, X(10) + k * 1.3, 1.99, -1.36, STONE[1]);
    s.surf(null);
    // THE HOIST that lands the stone on the gallery: a jib of timber out over it from the roof, braced from the wall, a
    // sheave hung at its end; the fall goes down to the hook (a stone in it) and back under the jib to the windlass
    {
      const hx = X(11.9);
      s.surf('wood');
      s.box(0.22, 0.24, 4.5, hx, 9.9, -0.85, P.dwood);
      s.box(0.4, 0.48, 0.5, hx, 9.42, -1.43, P.dwood);
      for (const k of [-1, 1]) s.box(0.14, 1.1, 0.3, hx + k * 0.45, 8.8, -2.3, P.dwood);
      s.box(1.04, 0.16, 0.3, hx, 9.74, -2.3, P.dwood);
      rod(s, P.dwood, [hx, 6.9, -1.45], [hx, 9.95, 0.6], 0.16);
      if (!far) {
        s.add(new CylinderGeometry(0.2, 0.2, 0.76, 6), P.wood, hx, 9.42, -2.3, 0, 0, Math.PI / 2);
        s.surf('iron');
        s.box(0.05, 0.5, 0.05, hx + m * 0.56, 9.2, -2.3, P.iron);
        s.box(0.3, 0.05, 0.05, hx + m * 0.68, 9.68, -2.3, P.iron);
        s.add(new CylinderGeometry(0.26, 0.26, 0.1, 8), P.iron, hx, 9.6, 1.15, 0, 0, Math.PI / 2);
        s.box(0.16, 0.36, 0.05, hx, 9.56, 1.15, P.iron);
        s.box(0.16, 0.34, 0.12, hx, 1.5, 1.41, P.iron);
        s.surf('cloth');
        s.held(() => {
          s.box(0.036, 7.76, 0.036, hx, 1.84, 1.41, 0x8a7a5a);
          s.box(0.036, 0.036, 3.2, hx, 9.62, -0.7, 0x8a7a5a);
        });
        s.rock(0.46, hx, 1.08, 1.41, BASD, 1, 0.85, 1, 7, 1, 0.3);
      }
      s.surf(null);
    }
    // and on the gallery under it, the next stone to be cut and the bench it is cut on
    if (!far) {
      s.rock(0.4, X(10.7), 0.1, 1.2, BASD, 1.1, 0.8, 1, 11, 1, 0.3);
      s.surf('wood');
      s.box(1.9, 0.1, 0.7, X(9.2), 0.62, 1.0, P.wood);
      for (const k of [-1, 1]) s.box(0.1, 0.82, 0.6, X(9.2) + k * 0.75, -0.2, 1.0, P.dwood);
      s.surf(null);
    }
    // THE STAIR up the other end, from the gallery to the roof: eighteen steps of stone on their own mass of masonry
    {
      const N = 18,
        x0 = X(-12),
        x1 = X(-13),
        z0 = -1.6,
        tr = 8 / N,
        rise = 8.7 / N,
        YB = -0.5,
        Pp = [],
        Cc = [],
        q4 = (a, b, c, d, n, k) => {
          const ux = b[0] - a[0],
            uy = b[1] - a[1],
            uz = b[2] - a[2],
            vx = c[0] - a[0],
            vy = c[1] - a[1],
            vz = c[2] - a[2],
            dot = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2];
          if (dot < 0) Pp.push(...a, ...d, ...c, ...a, ...c, ...b);
          else Pp.push(...a, ...b, ...c, ...a, ...c, ...d);
          for (let i = 0; i < 6; i++) Cc.push(k, k, k);
        };
      for (let i = 0; i < N; i++) {
        const za = z0 - i * tr,
          zb = za - tr,
          ya = 0.1 + i * rise,
          yb = ya + rise;
        q4([x0, ya, za], [x1, ya, za], [x1, yb, za], [x0, yb, za], [0, 0, 1], 0.8);
        q4([x0, yb, za], [x1, yb, za], [x1, yb, zb], [x0, yb, zb], [0, 1, 0], 1.25);
        q4([x1, YB, za], [x1, YB, zb], [x1, yb, zb], [x1, yb, za], [-m, 0, 0], 1);
      }
      q4([x0, YB, z0], [x1, YB, z0], [x1, 0.1, z0], [x0, 0.1, z0], [0, 0, 1], 0.8);
      q4([x0, YB, z0 - 8], [x1, YB, z0 - 8], [x1, 8.8, z0 - 8], [x0, 8.8, z0 - 8], [0, 0, -1], 1);
      q4([x0, YB, z0], [x1, YB, z0], [x1, YB, z0 - 8], [x0, YB, z0 - 8], [0, -1, 0], 1);
      const geo = new BufferGeometry();
      geo.setAttribute('position', new BufferAttribute(new Float32Array(Pp), 3));
      geo.setAttribute('color', new BufferAttribute(new Float32Array(Cc), 3));
      geo.computeVertexNormals();
      s.surf('masonry');
      s.add(geo, BASM);
      s.surf(null);
    }
    // THE GALLERY: planks on bearers out from the step, a strut to the masonry under each, a runner along their ends; its
    // boards and the joists under them are in the surface (`planks`, `batten`); the town's timber rail along its edge
    s.surf('wood');
    s.box(26, 0.28, 2.05, 0, -0.48, 1.175, P.wood);
    s.decal('planks', 26, 2.05, 0, -0.2, 1.175, { n: [0, 1, 0], rep: [26, 2], col: P.wood });
    s.decal('batten', 26, 2.0, 0, -0.48, 1.2, { n: [0, -1, 0], rep: [40, 3], col: P.dwood });
    for (const x of [-11, -5.5, 0, 5.5, 11]) {
      s.box(0.26, 0.3, 2.3, x, -0.78, 1.05, P.dwood);
      rod(s, P.dwood, [x, -3.7, -2.1], [x, -0.8, 1.9], 0.24);
    }
    s.box(25.6, 0.22, 0.2, 0, -0.98, 1.9, P.dwood);
    if (!far) {
      for (let i = 0; i < 9; i++) s.box(0.1, 1.05, 0.1, -12.9 + i * 3.225, -0.2, 2.1, P.dwood);
      s.box(25.9, 0.1, 0.14, 0, 0.85, 2.1, P.dwood);
      s.box(25.8, 0.05, 0.05, 0, 0.33, 2.1, P.dwood);
      for (const k of [-1, 1]) {
        s.box(0.12, 0.1, 1.9, k * 12.9, 0.85, 1.15, P.dwood);
        s.box(0.05, 0.05, 1.9, k * 12.9, 0.33, 1.15, P.dwood);
      }
    }
    s.surf(null);
    // lanterns hung under the gallery from its runner: what lights its underside for the road below
    for (const x of [-7, 0, 7]) {
      hung(s, g, x, -0.98, 1.9, 0.45);
      lit.push([x, -1.7, 1.7, 6.0, 1.1]);
    }
    // WEATHER: dust and splash up the foot of the walls and the columns, soot under the cornice (`weatherBake`); the fire's
    // light and soot on what looks down; then the lamplight
    weatherBake(s, [
      [-5.1, -0.5],
      [0.1, 5.7],
      [5.7, 8.0],
      [8.8, 10.3],
    ]);
    fireBake(s);
    bakeLamps(s, lit);
  };
  for (const [name, m, alt] of [
    ['cliffhall', 1, false],
    ['cliffhall_b', -1, true],
  ]) {
    const fn = hallBuild(m, alt);
    def(name, fn, {
      cast: true,
      mat: 'lamplit', // (scenery/Deeps.js: its paler colours and its baked lamplight glow a little at dusk)
      // (far: the same builder, what cannot be seen from there left out: `farFrom`)
      far: farFrom(fn),
    });
  }
  /**
   * A CANVAS AWNING over a window or a door (`AWNING`, `AWNING_BAYS`; 16 December: it was a pole on two brackets with a sheet
   * hung straight down from it, stretched to each bay, and on the owner's card it read as a flag or a bedsheet in front of
   * the window, its timber stretched to 6 cm). Built at its true size, never stretched: an iron rail let into the wall at
   * its origin (y 0, its face z 0), the canvas laid from the rail OUT and DOWN at about 32 degrees to an iron front bar,
   * carried on an iron arm along each edge and one down its middle and held up by two tie rods from plates let into the
   * wall above; the canvas sags a little in each of its two panels, wraps over the bar and hangs in front of it as a scalloped valance. Heavy canvas of the town, dulled
   * by the ash and darkened by soot nearest the wall; its colour is the house's (the tint), its top lit and its underside in
   * its own shade, warmed by the fire below (`fireBake`). The frame and the canvas stand still; only the valance under the bar
   * is blown, outward (`awn`, whose `top` is the bar's foot). Far: the rail, the bar, the canvas and the valance, plain.
   */
  const awningBuild = (far) => (s) => {
    const { W, P: PJ, D, A, V, HEM, SC, SAG } = AWNING,
      half = W / 2,
      ns = far ? 1 : 6, // (the canvas is sewn from six widths, a pale and a dark in turn, each ending in a scallop of the valance)
      sub = 2, // (each width two columns across, so that the canvas sags in it)
      nt = far ? 1 : 3,
      sw = W / ns,
      tone = (i) => (far || i % 2 ? 1.12 : 0.66), // (the pale widths are the sun-faded ones)
      sheet = (pts, cols, nx, ny) => {
        // a grid (nx + 1 by ny + 1 points, row by row) as one smooth surface, its own colour at each point
        const ix = [];
        for (let j = 0; j < ny; j++)
          for (let i = 0; i < nx; i++) {
            const a = j * (nx + 1) + i,
              b = a + 1,
              c = a + nx + 1,
              d = c + 1;
            ix.push(a, c, b, b, c, d);
          }
        const geo = new BufferGeometry();
        geo.setAttribute('position', new BufferAttribute(new Float32Array(pts), 3));
        geo.setAttribute('color', new BufferAttribute(new Float32Array(cols), 3));
        geo.setIndex(ix);
        geo.computeVertexNormals();
        s.add(geo, CANVAS);
      },
      // a round bar from a to b, open at its ends (they are in the rail, a plate or the bar)
      bar = (a, b, r) => {
        const dx = b[0] - a[0],
          dy = b[1] - a[1],
          dz = b[2] - a[2],
          L = Math.hypot(dx, dy, dz);
        s.add(
          new CylinderGeometry(r, r, L, 4, 1, true),
          P.iron,
          (a[0] + b[0]) / 2,
          (a[1] + b[1]) / 2,
          (a[2] + b[2]) / 2,
          Math.atan2(dz, dy),
          0,
          -Math.asin(dx / L),
        );
      };
    // the rail, half its depth in the wall; the front bar
    s.surf('iron');
    s.beam(W + 0.04, 0.07, 0.08, 0, 0, 0.01, P.iron);
    s.beam(W + 0.04, 0.05, 0.05, 0, -D, PJ, P.iron);
    if (!far) {
      // an arm along each edge and one down the middle, from the rail to the bar, under the canvas; the tie rods from their
      // plates to the bar (each through an eyelet in the canvas to the bar under it)
      for (const x of [-half + 0.03, 0, half - 0.03]) bar([x, -0.02, 0.04], [x, -D - 0.01, PJ - 0.02], 0.02);
      for (const k of [-1, 1]) {
        s.beam(0.09, 0.14, 0.07, k * SC, A, 0.01, P.iron);
        bar([k * SC, A, 0.035], [k * SC, -D, PJ], 0.013);
      }
    }
    // the canvas: from the top of the rail to the top of the bar, sagging in its two panels between the arms; its top and its
    // underside 1.5 cm under it, width by width (sewn: each its own strip, so the stripes are sharp). Rows run from the wall
    // out: t 0 at the rail.
    s.surf('cloth');
    const at = (u, t, under) => {
      const sag = far ? 0 : SAG * Math.sin(Math.PI * ((u * 2) % 1)) * Math.sin(Math.PI * t);
      return [-half + W * u, 0.036 + (-D + 0.026 - 0.036) * t - sag - (under ? 0.015 : 0), 0.045 + (PJ + 0.025 - 0.045) * t];
    };
    const cw = far ? 1 : sub;
    for (let w = 0; w < ns; w++) {
      const top = [],
        topC = [],
        und = [],
        undC = [];
      for (let j = 0; j <= nt; j++)
        for (let i = 0; i <= cw; i++) {
          const u = (w + i / cw) / ns,
            t = j / nt,
            k = tone(w) * (0.78 + 0.3 * t); // (soot nearest the wall, where the smoke of the house comes up under it)
          top.push(...at(u, t, false));
          topC.push(k, k, k);
          // (the underside: its points in the other order, so that it looks down; the light through it shows the stripes)
          und.push(...at((w + 1 - i / cw) / ns, t, true));
          const ku = tone(w) * 0.42;
          undC.push(ku, ku, ku);
        }
      sheet(top, topC, cw, nt);
      sheet(und, undC, cw, nt);
    }
    // the valance: from the top of the bar down in front of it, a scallop to each width (three segments); its face and back
    const m = far ? 1 : 3;
    for (let w = 0; w < ns; w++) {
      const fr = [],
        frC = [],
        bk = [],
        bkC = [];
      for (let j = 0; j <= 1; j++)
        for (let i = 0; i <= m; i++) {
          const f = i / m,
            x0 = -half + sw * w,
            y = j ? -D - V - (far ? 0.6 : Math.sin(Math.PI * f)) * HEM : -D + 0.026,
            kf = tone(w) * (j ? 0.78 : 0.95); // (the hem darker: worn and sooted)
          fr.push(x0 + sw * f, y, PJ + 0.03);
          frC.push(kf, kf, kf);
          bk.push(x0 + sw * (1 - f), y, PJ + 0.018);
          const kb = tone(w) * 0.42;
          bkC.push(kb, kb, kb);
        }
      sheet(fr, frC, m, 1);
      sheet(bk, bkC, m, 1);
    }
    s.surf(null);
    fireBake(s, 0.8);
  };
  def('awning', awningBuild(false), { anim: 'awn:' + (-AWNING.D - 0.025).toFixed(3), far: awningBuild(true) });
  def(
    'lanternline',
    (s, g) => {
      // one unit long, strung wall to wall a hundred metres and more: scale X to the span
      s.add(new BoxGeometry(1, 0.1, 0.1), P.dwood, 0, 0, 0);
      for (let i = 0; i < 17; i++) {
        const x = -0.47 + i * 0.0588;
        s.add(new BoxGeometry(0.0012, 1.2, 0.12), P.dwood, x, -0.6, 0);
        g.add(new BoxGeometry(0.0062, 1.0, 0.8), i % 3 === 1 ? G.teal : G.lamp, x, -1.6, 0);
      }
    },
    { glowAnim: 'lights:0', anim: 'string:0' },
  );
  def(
    'ropebridge',
    (s) => {
      // one unit long: scale X to the span (the scenery strings it 40 to 280 m from wall to wall; people stand on it at 0.2).
      // (REBUILT, 12 December: a solid slab with a fence of 21 boards each side, which at a span of a hundred metres were five
      //  metres wide each: it read as a trough of brick. Now a bridge of rope and plank: slats laid across two foot ropes with a
      //  gap between each, a hand rope each side at waist height and a knee rope under it, a hanger of cord from the hand rope to
      //  the foot rope every few metres, and at each end the timber posts it is made off to, on an iron plate in the rock.
      //  Anything thin across the span is made thin in X by the span's own scale: 0.0004 of a 100 m span is 4 cm.)
      s.surf('wood');
      for (let i = 0; i < 120; i++)
        s.add(new BoxGeometry(0.0055, 0.1, 2.9), i % 3 ? P.wood : P.dwood, -0.4975 + (i + 0.5) * (0.995 / 120), 0.1, ((i * 7) % 5) * 0.03 - 0.06);
      s.surf('cloth'); // (rope)
      for (const k of [-1, 1]) {
        s.add(new CylinderGeometry(0.07, 0.07, 1, 6, 1, true), 0x6a5040, 0, 0.0, k * 1.35, 0, 0, Math.PI / 2); // the foot rope under the slats' ends
        s.add(new CylinderGeometry(0.055, 0.055, 1, 6, 1, true), 0x6a5040, 0, 1.15, k * 1.55, 0, 0, Math.PI / 2); // the hand rope
        s.add(new CylinderGeometry(0.035, 0.035, 1, 5, 1, true), 0x5a4436, 0, 0.6, k * 1.5, 0, 0, Math.PI / 2); // the knee rope
        for (let i = 1; i < 40; i++) {
          const x = -0.5 + i / 40;
          // a hanger from the hand rope down to the foot rope, leaning in with it
          s.add(new BoxGeometry(0.0004, 1.2, 0.035), 0x5a4436, x, 0.58, k * 1.45, k * 0.17, 0, 0);
        }
      }
      // the ends: two posts each side, made fast to an iron plate let into the rock, a lashing round each
      for (const e of [-1, 1]) {
        s.surf('iron');
        s.add(new BoxGeometry(0.004, 0.24, 4.0), 0x2a2430, e * 0.498, -0.2, 0);
        s.surf('wood');
        for (const k of [-1, 1]) {
          s.add(new BoxGeometry(0.005, 1.8, 0.24), P.dwood, e * 0.495, 0.4, k * 1.6);
          s.surf('cloth');
          for (const y of [0.0, 1.15]) s.add(new BoxGeometry(0.0062, 0.14, 0.3), 0x6a5040, e * 0.495, y, k * 1.6);
          s.surf('wood');
        }
        s.add(new BoxGeometry(0.004, 0.2, 3.5), P.dwood, e * 0.495, 1.3, 0);
      }
      s.surf(null);
    },
    { cast: true },
  );
  // (THE REVIEW OF 11 DECEMBER: the hoist, the street lamp and the house on the wall were each a handful of boxes.)
  def(
    'hoist',
    (s, g) => {
      // A HOIST on the lip of the wall, its load out over the drop at +Z. (Its jib was a beam leaning on nothing, braced to the
      // air, with no rope from the winch to it.) A footing bolted down with iron straps; a mast with a boom across its head,
      // the boom braced up from the mast and the mast tied back to the footing behind it; the winch on the footing, a drum
      // between two cheeks with a gear on it and a crank; the rope from the drum up to a sheave at the heel of the boom, along
      // under the boom and over the block at its head; two falls down from the block to a bridle and a stage hung by its four
      // corners, and on the stage a crate, two sacks and a lantern on a post. The stage and its falls swing (`dangle`, from
      // under the block); the block and the boom do not.
      s.box(2, 1, 6, 0, 0, -2, P.dwood);
      s.surf('iron');
      for (const z of [-4.4, 0.4]) {
        s.box(2.1, 0.08, 0.3, 0, 1.0, z, P.iron);
        for (const k of [-1, 1]) s.box(0.12, 0.6, 0.3, k * 1.03, 0.45, z, P.iron);
      }
      s.surf(null);
      // the mast, the boom across its head, the brace up to the boom and the tie back to the footing
      s.box(0.55, 7.0, 0.55, 0, 1, -1.0, P.wood);
      s.box(0.5, 0.55, 12.9, 0, 7.4, 4.65, P.wood);
      s.box(0.7, 0.2, 0.7, 0, 7.95, -1.0, P.dwood);
      rod(s, P.wood, [0, 4.1, -0.75], [0, 7.42, 3.6], 0.3);
      rod(s, P.wood, [0, 7.6, -1.28], [0, 1.0, -4.7], 0.22);
      s.surf('iron');
      for (const y of [4.1, 7.65]) s.box(0.62, 0.36, 0.62, 0, y - 0.18, -1.0, P.iron);
      // the winch: cheeks, drum, gear, crank
      for (const k of [-1, 1]) s.box(0.16, 1.5, 1.1, k * 0.78, 1, -3.3, P.iron);
      s.add(new CylinderGeometry(0.42, 0.42, 1.4, 8), P.dwood, 0, 1.95, -3.3, 0, 0, Math.PI / 2);
      s.add(new CylinderGeometry(0.62, 0.62, 0.1, 10), P.iron, 0.6, 1.95, -3.3, 0, 0, Math.PI / 2);
      s.add(new CylinderGeometry(0.08, 0.08, 2.0, 5), P.iron, 0, 1.95, -3.3, 0, 0, Math.PI / 2);
      rod(s, P.iron, [1.0, 1.95, -3.3], [1.0, 2.65, -3.0], 0.09);
      rod(s, P.iron, [1.0, 2.65, -3.0], [1.35, 2.65, -3.0], 0.08);
      // the sheave at the heel of the boom and the block at its head
      s.add(new CylinderGeometry(0.34, 0.34, 0.16, 8), P.iron, 0, 7.65, -1.6, 0, 0, Math.PI / 2);
      for (const k of [-1, 1]) s.box(0.06, 0.8, 0.4, k * 0.14, 7.0, 10.4, P.iron);
      s.add(new CylinderGeometry(0.4, 0.4, 0.18, 8), P.iron, 0, 6.85, 10.4, 0, 0, Math.PI / 2);
      s.surf(null);
      // the rope: drum to heel sheave, along under the boom, and the falls from the block
      rod(s, P.gold, [0, 2.36, -3.2], [0, 7.3, -1.7], 0.07);
      rod(s, P.gold, [0, 7.3, -1.5], [0, 7.3, 10.0], 0.07);
      for (const k of [-1, 1]) s.box(0.07, 14.95, 0.07, k * 0.16, -8.6, 10.4, P.gold);
      s.box(0.5, 0.3, 0.3, 0, -8.75, 10.4, P.iron);
      for (const [x, z] of [
        [-1.9, 8.5],
        [1.9, 8.5],
        [-1.9, 12.3],
        [1.9, 12.3],
      ]) {
        rod(s, P.gold, [0, -8.7, 10.4], [x, -9.0, z], 0.07);
        s.box(0.14, 1, 0.14, x, -10, z, P.dwood);
      }
      s.box(4, 0.4, 4, 0, -10.4, 10.4, P.wood);
      // (round 14: the four joint strips on the stage, 48 triangles, are a `planks` decal on its deck: 2)
      s.decal('planks', 4, 4, 0, -9.99, 10.4, { n: [0, 1, 0], rep: [5, 5], col: P.wood });
      for (const z of [8.5, 12.3]) s.box(3.9, 0.1, 0.1, 0, -9.1, z, P.dwood);
      for (const x of [-1.9, 1.9]) s.box(0.1, 0.1, 3.9, x, -9.1, 10.4, P.dwood);
      s.box(1.6, 1.6, 1.6, 0.4, -10, 10.4, P.amber);
      for (const k of [-1, 1]) s.box(0.14, 1.62, 1.64, 0.4 + k * 0.72, -10, 10.4, P.dwood);
      s.box(1.7, 0.16, 1.7, 0.4, -9.3, 10.4, P.dwood);
      s.ball(0.6, -1.1, -9.7, 9.5, P.plaster, 1.2, 0.7, 0.9, 6, P.dplaster);
      s.ball(0.55, -1.2, -9.72, 10.6, P.dplaster, 0.9, 0.7, 1.2, 6);
      // the lantern on its post at the corner of the stage
      s.box(0.1, 1.1, 0.1, -1.4, -10, 11.8, P.dwood);
      s.box(0.42, 0.08, 0.42, -1.4, -8.9, 11.8, P.iron);
      g.box(0.34, 0.46, 0.34, -1.4, -8.82, 11.8, G.lamp);
      s.add(new ConeGeometry(0.34, 0.26, 4), P.iron, -1.4, -8.23, 11.8, 0, Math.PI / 4, 0);
    },
    { cast: true, anim: 'dangle:5.9_0_10.4', glowAnim: 'flicker' },
  );
  def(
    'wallslab',
    (s, g) => {
      // the rock a wall-ride is bolted to. Local: X along the road, −Y into the rock, Z up the face
      const r = makeRng(24);
      s.beam(22, 16, 150, 10, -11.6, 10, P.dslate);
      for (let i = 0; i < 8; i++)
        s.rock(r.range(5, 10), r.range(0, 20), -6 - r() * 3, r.range(-60, 70), i % 2 ? P.slate : P.mauve, 1, 0.45, 1.7, i * 5, 1, 0.3, P.dslate);
      for (let i = 0; i < 7; i++) {
        const x = r.range(1, 19),
          z = r.range(-40, 60) | 0;
        s.beam(3.4, 1.2, 4.4, x, -3.2, z, i % 2 ? P.plaster : P.rose);
        g.beam(1.2, 0.2, 1.8, x, -2.56, z, G.win);
      }
    },
    { cast: true },
  );
  def(
    'roofslab',
    (s, g) => {
      // the same, for a ceiling: X along the road, +Y is the rock above the (inverted) road
      const r = makeRng(27);
      s.beam(22, 18, 46, 10, -12.6, 0, P.dslate);
      for (let i = 0; i < 6; i++)
        s.rock(r.range(5, 9), r.range(0, 20), -5 - r() * 3, r.range(-20, 20), i % 2 ? P.slate : P.mauve, 1, 0.4, 1.3, i * 7, 1, 0.3, P.dslate);
      for (let i = 0; i < 5; i++) {
        const x = r.range(1, 19),
          z = (i % 2 ? 1 : -1) * r.range(12, 19);
        s.cone(1, r.range(4, 9), x, -3.4, z, P.mauve, 5);
        g.ball(0.5, x, -4, -z, G.lamp, 1, 1.4, 1, 5);
      }
    },
    { cast: true },
  );
  // ── the kilns, the aqueduct ──
  def(
    'kiln',
    (s, g) => {
      // A KILN (its mouth at +Z, its smoke from the top of its stack: `_smoke`, 0, 10.4, 0). (REBUILT, 12 December: a dome, a
      // drum and a box. Now a beehive kiln of fired brick: the dome in courses on a plinth, four buttresses against its thrust,
      // the stoking mouth under a brick arch with an iron door hung open on its pins and the fire in the firebox behind it, two
      // spy holes glowing; the stack in brick with iron bands and a cap; and what it is for, pots stacked to cool and the wood
      // that fires it.)
      s.surf('masonry');
      s.cyl(5.9, 6.1, 0.6, 0, -0.2, 0, P.dplaster, 12);
      s.surf('rock');
      s.cyl(6.1, 6.5, 1.5, 0, -1.7, 0, P.dslate, 12); // (its footing of rough stone, for a bank that is not level: the scenery sets it on the mean)
      s.surf('masonry');
      s.dome(5.4, 0, 0.4, 0, P.rose, 1.2, 12);
      for (let i = 0; i < 4; i++) {
        const a = i * 1.5708 + 0.785,
          c = Math.cos(a),
          sn = Math.sin(a),
          b = new BoxGeometry(1.2, 4.2, 2.4),
          A = b.attributes.position;
        for (let k = 0; k < A.count; k++) if (A.getY(k) > 0 && A.getZ(k) > 0) A.setZ(k, A.getZ(k) - 2.0);
        s.add(b, P.dplaster, c * 5.2, 2.3, sn * 5.2, 0, -a + Math.PI / 2, 0);
      }
      s.cyl(1.25, 1.55, 4.2, 0, 6.2, 0, P.dplaster, 8);
      s.cyl(1.45, 1.45, 0.3, 0, 10.2, 0, P.rose, 8);
      s.surf('iron');
      for (const y of [7.4, 9.0]) s.add(new TorusGeometry(1.42 - (y - 6.2) * 0.07, 0.05, 3, 10), P.iron, 0, y, 0, Math.PI / 2, 0, 0);
      s.surf('masonry');
      // the mouth: its arch of brick on end, a sill, the iron door open on its pins
      s.box(3.0, 2.6, 1.4, 0, 0, 5.0, P.dplaster);
      s.add(new TorusGeometry(1.25, 0.32, 4, 8, Math.PI), P.rose, 0, 1.6, 5.75, 0, 0, 0, 1, 1, 1.6);
      s.box(1.9, 1.7, 0.4, 0, 0.05, 5.6, 0x1a1218);
      g.box(1.6, 1.4, 0.3, 0, 0.2, 5.5, G.fire);
      g.box(0.9, 0.7, 0.3, 0, 0.35, 5.62, G.hot);
      s.surf('iron');
      s.add(new BoxGeometry(1.0, 1.5, 0.08), P.iron, 1.5, 0.95, 6.35, 0, -1.1, 0);
      for (const y of [0.4, 1.5]) s.cyl(0.05, 0.05, 0.25, 1.0, y, 5.82, P.iron, 5);
      s.surf(null);
      for (const a of [0.9, 2.3]) {
        const c = Math.cos(a),
          sn = Math.sin(a);
        g.add(new BoxGeometry(0.3, 0.3, 0.3), G.fire, c * 4.6, 3.4, sn * 4.6);
      }
      // pots stacked to cool, the wood that fires it
      s.surf('plaster');
      for (let i = 0; i < 5; i++)
        s.cyl(0.5, 0.36, 1.0, 6.4 + (i % 2) * 1.1, (i >> 2) * 1.0, -1.4 + (i % 4) * 1.0, [0xb9735a, 0x8a4f40, P.amber, P.teal][i % 4], 8);
      s.surf('wood');
      for (let r = 0; r < 3; r++)
        for (let i = 0; i < 4 - r; i++)
          s.add(new CylinderGeometry(0.22, 0.22, 2.4, 6), i % 2 ? P.wood : P.dwood, -6.6 + i * 0.44 + r * 0.22, 0.22 + r * 0.38, 2.2, Math.PI / 2, 0, 0);
      s.surf(null);
    },
    { cast: true, glowAnim: 'flicker' },
  );
  def(
    'pier',
    (s) => {
      s.cyl(2.2, 2.8, 1, 0, 0, 0, P.mauve, 6, 0, 0, P.dslate);
      s.box(13, 0.02, 2.2, 0, 0.975, 0, P.dplaster);
    },
    { cast: true },
  );
  def(
    'arch',
    (s) => {
      for (const k of [-1, 1]) s.box(3, 1, 4, k * 10, 0, 0, P.dplaster);
      s.box(23, 0.05, 4, 0, 0.95, 0, P.plaster);
    },
    { cast: true },
  );
  def(
    'spantower',
    (s, g) => {
      s.box(7, 30, 7, 0, 0, 0, P.dplaster);
      s.box(8.6, 2, 8.6, 0, 30, 0, P.plaster);
      for (const [x, z] of [
        [-3.4, -3.4],
        [3.4, -3.4],
        [-3.4, 3.4],
        [3.4, 3.4],
      ])
        s.box(1.4, 2.4, 1.4, x, 32, z, P.plaster);
      g.cone(1.8, 5, 0, 32.4, 0, G.fire, 6);
      g.cone(1, 6.4, 0, 32.4, 0, G.hot, 5);
      g.box(1.4, 4, 0.2, 0, 16, 3.56, G.win);
    },
    { cast: true, glowAnim: 'flicker' },
  );
  def(
    'windsock',
    (s, g) => {
      // A WINDSOCK ON ITS MAST, for whoever flies down the canyon. (It was a pole and a board.) A mast on a footing with a
      // collar, three guys to plates on the rock; at its head the swivel, a ring on two arms holding the mouth of the sock; the
      // sock a tapered tube of cloth in bands (tinted, and pale), open at both ends, with its inside drawn so it is not seen
      // through; a lamp on the cap. The sock flies along +x and flutters (`flutter`: the mast, x = 0, stays still).
      s.surf('concrete').cyl(0.55, 0.65, 0.4, 0, 0, 0, P.dplaster, 7);
      s.surf('metal');
      s.cyl(0.11, 0.17, 12.3, 0, 0.4, 0, P.iron, 6);
      s.cyl(0.24, 0.24, 0.5, 0, 0.4, 0, P.iron, 6);
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094 + 0.5,
          c = Math.cos(a),
          sn = Math.sin(a);
        pipe(s, P.iron, [c * 0.14, 8.0, sn * 0.14], [c * 4.6, 0.05, sn * 4.6], 0.025, 3);
        s.box(0.5, 0.1, 0.5, c * 4.6, -0.04, sn * 4.6, P.iron);
      }
      s.cyl(0.2, 0.2, 0.36, 0, 12.0, 0, P.iron, 6);
      // the arms and the ring at the sock's mouth (in the plane x = 0.45)
      for (const y of [11.6, 12.7]) pipe(s, P.iron, [0, y, 0], [0.45, y < 12 ? 11.42 : 12.88, 0], 0.035, 3);
      s.add(new TorusGeometry(0.75, 0.04, 4, 12), P.iron, 0.45, 12.15, 0, 0, Math.PI / 2, 0);
      // the sock: bands, each a tapered tube with its inside (the same tube, its faces turned in)
      s.surf('cloth');
      const inner = (geo) => {
        const ix = geo.index;
        for (let k = 0; k < ix.count; k += 3) {
          const t = ix.getX(k + 1);
          ix.setX(k + 1, ix.getX(k + 2));
          ix.setX(k + 2, t);
        }
        const n = geo.attributes.normal;
        for (let k = 0; k < n.count; k++) n.setXYZ(k, -n.getX(k), -n.getY(k), -n.getZ(k));
        return geo;
      };
      const NB = 5,
        L = 4.6;
      for (let i = 0; i < NB; i++) {
        const x0 = 0.45 + (i * L) / NB,
          x1 = x0 + L / NB,
          r0 = 0.74 - (i * 0.42) / NB,
          r1 = 0.74 - ((i + 1) * 0.42) / NB,
          col = i % 2 ? P.white : [1, 1, 1],
          droop = (x) => -0.06 * (x - 0.45) ** 1.3;
        const tube = new CylinderGeometry(r1, r0, L / NB + 0.01, 10, 1, true);
        s.add(tube, col, (x0 + x1) / 2, 12.15 + droop((x0 + x1) / 2), 0, 0, 0, -Math.PI / 2 - 0.03 * (i + 1));
        s.add(
          inner(new CylinderGeometry(r1 - 0.025, r0 - 0.025, L / NB + 0.01, 10, 1, true)),
          col,
          (x0 + x1) / 2,
          12.15 + droop((x0 + x1) / 2),
          0,
          0,
          0,
          -Math.PI / 2 - 0.03 * (i + 1),
        );
      }
      s.surf(null);
      g.ball(0.18, 0, 12.55, 0, G.lamp, 1, 1, 1, 5);
    },
    { anim: 'flutter' },
  );
  // ── race day ──
  def(
    'ledgestand',
    (s, g) => {
      for (let i = 0; i < 8; i++) s.box(44, 1.2, 2.2, 0, i * 1.2, -i * 2.2, i % 2 ? P.dplaster : P.plaster);
      s.box(44, 12, 1.4, 0, 0, -18.4, P.mauve);
      for (const x of [-21.5, -7, 7, 21.5]) {
        s.cyl(0.5, 0.6, 19, x, 0, -18, P.plaster, 6);
        s.cyl(0.4, 0.5, 15, x, 0, 1, P.plaster, 6);
        g.box(0.9, 1.2, 0.9, x, 12.6, 1, G.lamp);
      }
      for (let x = -18; x <= 18; x += 12) s.add(new BoxGeometry(11.6, 0.12, 21, 2, 1, 6), CLOTH[((x + 18) / 12) % 4], x, 17, -8.6, -0.22, 0, 0);
    },
    { cast: true },
  );
  def(
    'balloonstand',
    (s, g) => {
      // a gondola, a burner, and a great deal of patched silk
      s.box(30, 1.2, 12, 0, -1.2, 0, P.wood);
      for (let i = 0; i < 4; i++) s.box(28, 1.1, 2, 0, i * 1.1, -1 - i * 2, i % 2 ? P.dwood : P.wood);
      for (const k of [-1, 1]) {
        s.ball(8, k * 9, 21, -2, k > 0 ? P.amber : P.teal, 1, 1.2, 1, 10, P.crimson);
        for (const z of [3, -7]) s.beam(0.1, 12, 0.1, k * 12, 8, z, P.dwood, 0, 0, k * 0.24);
        g.cone(1.1, 3, k * 9, 8.4, -2, G.fire, 5);
      }
    },
    { cast: true },
  );
  def(
    'gantry',
    (s, g) => {
      for (const k of [-1, 1]) {
        s.box(4, 16, 4, k * 12.8, 0, 0, P.plaster);
        s.dome(2.6, k * 12.8, 16, 0, P.copper, 1.3, 9);
        g.box(1.2, 2.4, 0.2, k * 12.8, 9, 2.06, G.win);
        g.cone(0.8, 2.4, k * 12.8, 19.6, 0, G.fire, 5);
      }
      s.box(25, 3.4, 1.4, 0, 11, 0, P.dplaster);
      s.box(27, 0.7, 2.2, 0, 14.4, 0, P.copper);
      for (let i = 0; i < 12; i++)
        for (let j = 0; j < 2; j++) if ((i + j) % 2) for (const z of [0.76, -0.76]) g.box(2.1, 1.5, 0.1, -11.5 + i * 2.09, 11.2 + j * 1.55, z, [2.6, 2.0, 1.4]);
    },
    { cast: true },
  );
  def(
    'pennon',
    (s) => {
      s.cyl(0.14, 0.18, 13, 0, 0, 0, P.dwood, 5);
      s.add(new BoxGeometry(1.8, 8, 0.06, 2, 8, 1), [1, 1, 1], 1.1, 8.6, 0);
    },
    { anim: 'flutter' },
  );
  // ── what flies ──
  def(
    'balloon',
    (s, g) => {
      s.ball(9, 0, 22, 0, [1, 1, 1], 1, 1.25, 1, 10, P.white);
      s.cone(7.4, 9, 0, 6.4, 0, [0.8, 0.8, 0.8], 10);
      s.box(3, 2.4, 3, 0, 0, 0, P.wood);
      for (const [x, z] of [
        [-1.4, -1.4],
        [1.4, -1.4],
        [-1.4, 1.4],
        [1.4, 1.4],
      ])
        s.beam(0.06, 6, 0.06, x * 1.6, 5, z * 1.6, P.dwood);
      g.cone(0.9, 2.6, 0, 3.4, 0, G.fire, 5);
    },
    { anim: 'bob', glowAnim: 'flicker' },
  );
  // THE GLIDERS (deeps G21: "orange squares in the air after the big ramp" were a box body and two flat orange boards): now
  // sailplanes, world/props/glider.js, which says what they are.
  def('gliderset', gliderset, { lod: false }); // (round 15: body and both wings in one, all nine one batch: `skyLife`)
  return K;
}

export class NarrowsScenery extends SceneryBase {
  constructor(gfx, track, sunDir, ctx) {
    super(gfx, track, sunDir, ctx);
    this.margin = 900;
    this.strictOcc = true;
    this.followArgs = [9, 3];
    {
      const h = featureOf(track, 'Slot Twist');
      if (h) this.clearRows = (i) => i > h.u0 - 40 && i < h.u1 + 40;
    }
    this.fillers = FILLERS;
    this.seats = { ledgestand: [8, 44, 1.2, 1.2, 0, -2.2], balloonstand: [4, 28, 1.1, 1.1, -1, -2] };
    this.hoverProp = 'balloonstand';
    this.crowdColors = [0xffb347, 0xc8324a, 0x2aa6a0, 0xf4ece4, 0x8a5cff, 0xd8a8b0, 0x3fbfa8];
    this.crowdGain = 1.0;
    this.propLook = { roughness: 0.8, metalness: 0.06 };
  }
  /**
   * SPIKE PLANTS IN EACH OTHER (review part 6, the clash audit: 23 of them 8 m into another, and others growing through a giant
   * geode, a monolith, hoodoos, crystal and a lamp). They are strewn by the thousand with a clearance of two metres, but a fan of
   * blades is three times its scale across. Before anything is made, one that stands in another's fan, or in one of those, is
   * taken out (the first strewn stays).
   */
  _unclump() {
    const R = { spikeplant: 2.6, geodegiant: 6, monolith: 3.5, hoodoo: 4, geodecrown: 2, lampstick: 1 },
      cell = 24,
      grid = new Map(),
      plants = [];
    for (const b of this.sc.batches.values()) {
      const r0 = R[b.prop] || (/^crystal_/.test(b.prop) ? 3 : 0);
      if (!r0) continue;
      const M = b.mats;
      for (let i = 0; i < M.length; i += 16) {
        const o = { b, i, x: M[i + 12], y: M[i + 13], z: M[i + 14], r: r0 * Math.hypot(M[i], M[i + 1], M[i + 2]), dead: false };
        if (b.prop === 'spikeplant') plants.push(o);
        else {
          const k = Math.floor(o.x / cell) + ',' + Math.floor(o.z / cell);
          (grid.get(k) || grid.set(k, []).get(k)).push(o);
        }
      }
    }
    const near = (o) => {
      const i0 = Math.floor(o.x / cell),
        j0 = Math.floor(o.z / cell);
      for (let i = i0 - 1; i <= i0 + 1; i++)
        for (let j = j0 - 1; j <= j0 + 1; j++)
          for (const q of grid.get(i + ',' + j) || []) if (Math.abs(q.y - o.y) < 12 && Math.hypot(q.x - o.x, q.z - o.z) < (q.r + o.r) * 0.8) return true;
      return false;
    };
    const dead = new Map();
    for (const o of plants) {
      if (near(o)) {
        (dead.get(o.b) || dead.set(o.b, []).get(o.b)).push(o.i);
        continue;
      }
      const k = Math.floor(o.x / cell) + ',' + Math.floor(o.z / cell);
      (grid.get(k) || grid.set(k, []).get(k)).push(o);
    }
    let n = 0;
    for (const [b, list] of dead) {
      list.sort((a, c) => c - a);
      for (const i of list) {
        b.mats.splice(i, 16);
        b.cols.splice((i / 16) * 3, 3);
        this.sc.count--;
        n++;
      }
    }
    this.stats.unclumped = n;
  }
  *_propsAhead(list = null) {
    if (!list && !this._unclumpDone) {
      this._unclumpDone = true;
      this._unclump();
    }
    yield* super._propsAhead(list);
  }
  makeProps() {
    this.cloth = { pennon: [0.2, 2, 4.6, 12.6], windsock: [0.1, 5.1, 10.2, 11.8] };
    return narrowsProps();
  }
  steps() {
    return [
      this._land,
      this._rimrock,
      this._drop,
      this._hollowtown,
      this._lamplight,
      this._kilns,
      this._chain,
      this._slot,
      this._span,
      this._updraft,
      this._mesa,
      this._horizon,
    ];
  }

  /** A spot on the canyon wall beside lap position u, `lift` metres above the road there: { x, y, z, ry, d } facing the road, or null. */
  _onWall(u, side, lift) {
    const f = this.frame(u),
      R = new Vector3(f.r.x, 0, f.r.z);
    if (R.lengthSq() < 0.3) return null;
    R.normalize();
    const Y = f.p.y + lift,
      at = (d) => this.land.heightAt(f.p.x + R.x * side * d, f.p.z + R.z * side * d);
    let lo = 24,
      hi = 150;
    if (at(hi) < Y + 6) return null;
    for (let i = 0; i < 12; i++) {
      const m = (lo + hi) / 2;
      if (at(m) < Y) lo = m;
      else hi = m;
    }
    return { x: f.p.x + R.x * side * (hi + 1.5), y: Y, z: f.p.z + R.z * side * (hi + 1.5), ry: Math.atan2(-R.x * side, -R.z * side), d: hi, R, f };
  }
  /** Something strung from wall to wall over the road at u. */
  _across(prop, u, lift, sy = 1) {
    const a = this._onWall(u, -1, lift),
      b = this._onWall(u, 1, lift);
    if (!a || !b) return null;
    const X = new Vector3(b.x - a.x, 0, b.z - a.z),
      span = X.length();
    if (span < 40 || span > 280) return null;
    X.normalize();
    const mx = (a.x + b.x) / 2,
      mz = (a.z + b.z) / 2;
    if (!this.occ.free(mx, mz, 6, a.y - 6, a.y + 4)) return null;
    this.sc.addBasis(prop, mx, a.y, mz, X, new Vector3(0, 1, 0), new Vector3(-X.z, 0, X.x), span, sy, 1);
    return { a, b, X, span, y: a.y };
  }
  /** Houses up both walls between two points of the lap. */
  *_terraces(u0, u1, rng, { step = 13, lifts = [8, 26, 46, 70, 96], chance = 0.7 } = {}) {
    if (spent()) yield;
    for (let u = u0; u < u1; u += step) {
      if (spent(SL[0])) yield;
      yield;
      for (const side of [1, -1]) {
        if (spent(SL[21])) yield;
        for (const lift of lifts) {
          if (rng() > chance) continue;
          const w = this._onWall(u + rng() * step, side, lift + rng() * 8);
          if (!w) continue;
          const k = rng(),
            prop = k < 0.6 ? 'cliffhouse' : k < 0.82 ? 'clifftower' : 'cliffhall',
            s = rng.range(0.9, 1.4);
          if (this._seatHouse && this._seatHouse(w, prop, s) === false) continue; // (a circuit whose walls are steeper than these sets its houses further out, or says there is no room for one)
          if (!this.occ.free(w.x, w.z, 9, w.y - 4, w.y + 20)) continue;
          // (a hall or a tower is one of two builds, the second the first built the other way round with another roofline, so
          //  that a row of them is not one stamp. WHICH is decided by where it stands, not by `rng`: nothing else in the town
          //  moves for it. `prop` stays the kind for everything that asks what kind a house is.)
          const kind = prop !== 'cliffhouse' && Math.abs(Math.round(w.x * 0.37 + w.y * 0.83 + w.z * 0.61)) % 2 ? prop + '_b' : prop;
          this.sc.add(kind, w.x, w.y, w.z, w.ry, s, rng.pick(this.cliffWash || CLIFFWASH));
          if (this._houseExtra) this._houseExtra(prop, w, s, rng, kind !== prop); // (what a circuit that borrows this town builds on to it)
          if (rng() < 0.5) {
            // the awnings hang ON their house, where the house says they belong (`AWNING_BAYS`): over each upper window of a
            // house, on the beam of a hall's colonnade in its two plain bays, over a tower's first door. One colour for the house.
            // The bays are the BUILD's (`kind`: a `_b` is mirrored). (Whether it is CLEAR there, of what is built round the
            // house afterwards, is asked when everything stands: a circuit's `_settle`.)
            const tint = rng.pick(CLOTH),
              c = Math.cos(w.ry),
              sn = Math.sin(w.ry);
            // (one size, at the house's own scale: an awning is built at its true size and never stretched: `awning`)
            for (const [bx, by, bz] of AWNING_BAYS[kind])
              this.sc.add('awning', w.x + (bx * c + bz * sn) * s, w.y + by * s, w.z + (-bx * sn + bz * c) * s, w.ry, s, tint);
          }
        }
      }
    }
  }

  // ── mesa and canyon ───────────────────────────────────────────────────
  *_land() {
    // (it lets the frame go every few milliseconds inside its loops: see tools/add-yields.py)
    if (spent()) yield;
    const t = this.track,
      b = t.bounds,
      fol = this.occ.follow(9, 3);
    if (spent()) yield;
    const drop = this.feature('The Drop'),
      up = this.feature('The Updraft'),
      wall = this.feature('Lamplight Wall'),
      roof = this.feature('The Overhang'),
      slot = this.feature('Slot Twist');
    if (spent()) yield;
    this.mesaY = this.frame(8).p.y - 3;
    // the line the canyon follows, with the height of its floor at each point: under the road, or the river where the road has left the ground
    if (spent()) yield;
    const line = [];
    for (let u = drop.u0 - 20; u <= up.u1 - 6; u += 4) {
      if (spent(SL[1])) yield;
      const f = this.frame(u),
        ft = t.featureAt(f.u),
        off = !(f.flags & 1) || Math.abs(f.r.y) > 0.45 || f.n.y < -0.2 || (u > wall.u0 - 50 && u < roof.u1 + 80);
      const fly = isFeature(t, ft, 'The Updraft');
      line.push({ p: new Vector3(f.p.x, fly ? f.p.y - 16 : off ? -8 : f.p.y - 3.4, f.p.z), u });
    }
    if (spent()) yield;
    this.canyon = line;
    const near = this._nearPath(line, 220),
      CW = this.canyonHalf ?? 62,
      hwAt = (u) => t.halfWidth[((Math.round(u) % t.count) + t.count) % t.count],
      wAt = (u) =>
        Math.max(
          hwAt(u) + (this.canyonHalf ? 15 : 0),
          u > slot.u0 - 60 && u < slot.u1 + 60
            ? CW - 26 + 26 * Math.min(1, Math.max(0, Math.abs(u - (slot.u0 + slot.u1) / 2) - (slot.u1 - slot.u0) / 2) / 60)
            : CW,
        );
    if (spent()) yield;
    yield;
    const mesaY = this.mesaY;
    const height = (x, z) => {
      const n = fbm3(x * 0.004, 7.7, z * 0.004, 4),
        rid = ridged3(x * 0.0015, 3.1, z * 0.0015, 4),
        wk = smoothstep(fol.W(x, z) / 0.4);
      // the mesa: one great table near the road, breaking into buttes over the fire further out
      const table = smoothstep((fbm3(x * 0.0008, 5, z * 0.0008, 3) - 0.36 + wk * 0.3) / 0.07);
      let h = table > 0.02 ? lerp(-8, mesaY + (n - 0.5) * 12 + Math.floor(rid * 3.2) * 16 * (1 - wk), smoothstep(table * 3)) : -8;
      h = lerp(h, Math.max(h, Math.min(fol.H(x, z) - 3, mesaY + 40)), wk * smoothstep((fol.H(x, z) - mesaY + 60) / 60));
      const nr = near(x, z);
      if (nr) {
        const w = wAt(nr.u),
          rag = (n - 0.5) * 16;
        const fl = this.canyonHalf ? Math.max(22, hwAt(nr.u) + 7) : 27; // (a narrow canyon keeps a narrower floor, and both follow a wide road out)
        if (nr.d < fl)
          h = Math.min(h, nr.y); // the floor the road is on
        else if (nr.d < w + rag * 0.4)
          h = Math.min(h, nr.d < fl + 6 ? lerp(nr.y, -8, (nr.d - fl) / 6) : -8); // the river of fire either side of it
        else h = Math.min(h, lerp(-8, h, smoothstep((nr.d - w - rag * 0.4) / 30)) + Math.max(0, 1 - (nr.d - w) / 30) * Math.floor(n * 5) * 3); // the walls, in ledges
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
    yield* this._pylonsSteps('pier', { step: 24, minGap: 9, floor: 0 });
    if (spent()) yield;
    yield;
  }

  // ── 1 · Rimrock ───────────────────────────────────────────────────────
  *_rimrock() {
    if (spent()) yield;

    const sc = this.sc.group('rimrock'),
      rng = makeRng(14);
    if (spent()) yield;
    this._gantry();
    if (spent()) yield;
    for (let u = 8; u < 150; u += 26) {
      if (spent(SL[22])) yield;
      for (const side of [1, -1]) {
        if (spent()) yield;
        if (side < 0 && u > 34 && u < 90) continue;
        const f = this.frame(u),
          x = f.p.x + f.r.x * side * (f.hw + 10),
          z = f.p.z + f.r.z * side * (f.hw + 10);
        this._stand('ledgestand', x, this.groundAt(x, z), z, Math.atan2(-f.r.x * side, -f.r.z * side));
      }
    }
    if (spent()) yield;
    yield;
    for (let u = 4; u < 170; u += 13) {
      if (spent(SL[23])) yield;
      for (const side of [1, -1]) {
        if (spent()) yield;
        const f = this.frame(u),
          d = f.hw + 2.8;
        sc.add('pennon', f.p.x + f.r.x * side * d, f.p.y - 1.2, f.p.z + f.r.z * side * d, this.wind, 1, CLOTH[((u / 13) | 0) % 5]);
      }
    }
    if (spent()) yield;
    this._line('urn', 0, 170, 9, 3.4, {});
    if (spent()) yield;
    const town = this._around(this.land, 0, -100, 340, 340),
      top = this.mesaY - 10;
    if (spent()) yield;
    yield* this._strewSteps(town, rng, 90, 'adobe', { min: top, r: 8, height: 14, slopeMax: 6, tints: this.wash || WASH, sc: [0.8, 1.5] });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(town, rng, 90, 'stall', { min: top, r: 3.4, slopeMax: 5, tints: CLOTH });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(town, rng, 40, 'whirligig', { min: top, r: 2, slopeMax: 6, tints: CLOTH, sc: [1, 2.2] });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(town, rng, 70, 'lampstick', { min: top, r: 1, slopeMax: 6 });
    if (spent()) yield;
    yield;
    // the hairpin on the edge of the mesa, with every wind toy in town round the outside of it
    const h = this.feature('Whirligig Hairpin');
    if (spent()) yield;
    for (let u = h.u0; u < h.u1; u += 7) {
      if (spent(SL[2])) yield;
      const f = this.frame(u),
        d = f.hw + 12 + rng() * 22,
        x = f.p.x + f.r.x * d,
        z = f.p.z + f.r.z * d,
        y = this.groundAt(x, z);
      if (Math.abs(y - f.p.y) < 30 && this.occ.free(x, z, 3, y, y + 22)) sc.add('whirligig', x, y, z, 0, rng.range(1.2, 2.8), rng.pick(CLOTH));
    }
    if (spent()) yield;
    this._hover(h.u0 + 30, -1, 30, 9);
    if (spent()) yield;
    this._hover(h.u1 - 20, -1, 30, 9);
    if (spent()) yield;
    yield;
  }
  // ── 2 · the Drop ──────────────────────────────────────────────────────
  *_drop() {
    if (spent()) yield;
    const sc = this.sc.group('drop'),
      f = this.feature('The Drop'),
      rng = makeRng(24);
    if (spent()) yield;
    for (const side of [1, -1]) {
      if (spent(SL[3])) yield;
      const fr = this.frame(f.u0 - 14),
        x = fr.p.x + fr.r.x * side * 17,
        z = fr.p.z + fr.r.z * side * 17;
      sc.add('spantower', x, this.groundAt(x, z) - 2, z, 0, 1);
      sc.add('windsock', x + fr.t.x * 9, this.groundAt(x, z), z + fr.t.z * 9, this.wind, 1.4, rng.pick(CLOTH));
    }
    if (spent()) yield;
    for (let k = 0; k < 4; k++) {
      if (spent(SL[4])) yield;
      this._across('lanternline', f.u0 + 30 + k * 22, 40 - k * 6);
      yield;
    }
    if (spent()) yield;
    yield;
  }
  // ── 3 · Hollowtown ────────────────────────────────────────────────────
  *_hollowtown() {
    if (spent()) yield;

    const sc = this.sc.group('hollowtown'),
      rng = makeRng(34),
      f = this.feature('Hollowtown'),
      w = this.feature('Lamplight Wall');
    if (spent()) yield;
    yield* this._terraces(f.u0 - 60, w.u0 - 60, rng);
    if (spent()) yield;
    yield;
    for (let u = f.u0 - 40, k = 0; u < w.u0 - 50; u += 17, k++) {
      if (spent(SL[5])) yield;
      this._across('lanternline', u, 34 + (k % 3) * 16);
      yield;
    }
    if (spent()) yield;
    yield;
    // bridges overhead, and the town on them watching
    for (let u = f.u0 + 10, k = 0; u < w.u0 - 60; u += 62, k++) {
      if (spent(SL[6])) yield;
      const br = this._across('ropebridge', u, 22 + (k % 2) * 30);
      if (!br) continue;
      for (let d = -br.span / 2 + 4; d < br.span / 2 - 4; d += 1.1) {
        if (spent(SL[24])) yield;
        if (rng() < (this.bridgeCrowd ?? 0.75)) this.crowd.push(br.a.x + br.X.x * (d + br.span / 2), br.y + 0.2, br.a.z + br.X.z * (d + br.span / 2));
      }
    }
    if (spent()) yield;
    yield;
    for (let u = f.u0; u < f.u1; u += 40) {
      if (spent(SL[25])) yield;
      for (const side of [1, -1]) {
        if (spent()) yield;
        const p = this._onWall(u, side, 26); // (the wall AT the height the hoist is bolted to it, not twelve metres under)
        if (p && rng() < 0.6) sc.add('hoist', p.x, p.y, p.z, p.ry, 1);
      }
    }
    if (spent()) yield;
    this._line('lampstick', f.u0 - 30, f.u1 + 20, 10, 2.6, { ground: false, lift: -1.2 });
    if (spent()) yield;
    this._hover(f.u0 + 40, 1, 24, 12);
    if (spent()) yield;
    this._hover(f.u1 - 40, -1, 24, 12);
    if (spent()) yield;
    yield;
  }
  // ── 4 · the Lamplight Wall and the Overhang ───────────────────────────
  *_lamplight() {
    if (spent()) yield;
    const sc = this.sc.group('lamplight'),
      w = this.feature('Lamplight Wall'),
      r = this.feature('The Overhang'),
      Yv = new Vector3(0, 1, 0);
    // one wall of the canyon comes right up behind the road, and then leans over it
    if (spent()) yield;
    for (let u = w.u0 - 44; u < r.u1 + 70; u += 11) {
      if (spent(SL[7])) yield;
      const fr = this.frame(u),
        ref = this.frame(Math.min(Math.max(u, w.u0), w.u1)),
        T = new Vector3(ref.t.x, 0, ref.t.z).normalize(),
        Nw = new Vector3(ref.n.x, 0, ref.n.z).normalize();
      const roll = Math.atan2(-fr.n.y, fr.n.dot(Nw)); // 0 on the wall, towards 90° under the overhang
      if (fr.n.y > 0.5) continue;
      // (both slabs were cut for a road 18 m wide: half-width 9. A wider road swings its edge further, and needs the roof's hanging
      // rock, which stands either side of the road, that much further apart)
      const reach = fr.hw + 0.6 + Math.max(0, fr.hw - 9) * 0.5,
        back = 3.6 + Math.max(0, fr.hw - 9) * 0.75 + reach * Math.max(0, Math.sin(roll)); // as the road rolls on to the ceiling its edge swings back towards the wall
      sc.addBasis('wallslab', fr.p.x - Nw.x * back, fr.p.y, fr.p.z - Nw.z * back, T, Nw, Yv, 1, 1, 1);
      if (roll > (fr.hw > 9.5 ? 1.2 : 0.5) && (fr.hw <= 9.5 || u < r.u1 - 9))
        sc.addBasis(
          'roofslab',
          fr.p.x,
          fr.p.y - 2 + reach * Math.max(0, Math.cos(roll)),
          fr.p.z,
          T,
          Yv.clone().negate(),
          Nw.clone().negate(),
          1,
          1,
          Math.max(1, fr.hw / 9) * 1.12,
        );
    }
    if (spent()) yield;
    yield;
    const rng = makeRng(44);
    if (spent()) yield;
    for (let u = w.u0 - 30, k = 0; u < r.u1 + 60; u += 19, k++) {
      if (spent(SL[8])) yield;
      this._across('lanternline', u, 40 + (k % 3) * 14);
      yield;
    }
    if (spent()) yield;
    yield* this._terraces(w.u0 - 50, r.u1 + 70, rng, { lifts: [30, 52, 76, 100], chance: 0.55 });
    if (spent()) yield;
    this._hover(w.u0 - 70, 1, 26, 12);
    if (spent()) yield;
    yield;
  }
  // ── 5 · the kilns ─────────────────────────────────────────────────────
  *_kilns() {
    if (spent()) yield;

    const sc = this.sc.group('kilns'),
      rng = makeRng(54),
      f = this.feature('Kiln Rollers');
    if (spent()) yield;
    for (let u = f.u0 - 30; u < f.u1 + 90; u += 9) {
      if (spent(SL[26])) yield;
      for (const side of [1, -1]) {
        if (spent()) yield;
        if (rng() < 0.35) continue;
        const fr = this.frame(u),
          d = fr.hw + 5.5 + rng() * 6,
          x = fr.p.x + fr.r.x * side * d,
          z = fr.p.z + fr.r.z * side * d,
          y = this.groundAt(x, z);
        if (Math.abs(y - fr.p.y) < 9 && this.occ.free(x, z, 5.4, y + 1, y + 12))
          sc.add('kiln', x, y - 0.6, z, Math.atan2(-fr.r.x * side, -fr.r.z * side), rng.range(0.6, 0.95));
      }
    }
    if (spent()) yield;
    yield;
    yield* this._terraces(f.u0 - 40, f.u1 + 110, rng, { lifts: [14, 36, 60, 90], chance: 0.6 });
    if (spent()) yield;
    for (let u = f.u0 - 20, k = 0; u < f.u1 + 100; u += 21, k++) {
      if (spent(SL[9])) yield;
      this._across('lanternline', u, 36 + (k % 3) * 15);
      yield;
    }
    if (spent()) yield;
    this._hover(f.u0 + 40, 1, 24, 13);
    if (spent()) yield;
    this._hover(f.u1 + 40, -1, 24, 13);
    if (spent()) yield;
    yield;
  }
  // ── 6 · Chain Loop ────────────────────────────────────────────────────
  *_chain() {
    if (spent()) yield;
    this.sc.group('chain');
    if (spent()) yield;
    const rng = makeRng(64),
      l = this.feature('Chain Loop'),
      e = this.feature("Smelter's Elbow");
    if (spent()) yield;
    yield* this._terraces(l.u0 - 60, e.u1 + 20, rng, { lifts: [10, 30, 54, 80, 110], chance: 0.6 });
    if (spent()) yield;
    for (const [u, lift] of [
      [l.u0 - 30, 26],
      [l.u1 + 26, 30],
      [e.u0 + 40, 44],
      [e.u1 - 30, 24],
    ]) {
      if (spent(SL[10])) yield;
      const br = this._across('ropebridge', u, lift);
      if (!br) continue;
      for (let d = 4; d < br.span - 4; d += 1.1) {
        if (spent(SL[27])) yield;
        if (rng() < (this.bridgeCrowd ?? 0.75)) this.crowd.push(br.a.x + br.X.x * d, br.y + 0.2, br.a.z + br.X.z * d);
      }
    }
    if (spent()) yield;
    for (let u = e.u0, k = 0; u < e.u1; u += 18, k++) {
      if (spent(SL[11])) yield;
      this._across('lanternline', u, 40 + (k % 3) * 14);
      yield;
    }
    if (spent()) yield;
    this._hover(l.u0 + 20, -1, 26, 12);
    if (spent()) yield;
    this._hover(e.u0 + 60, 1, 26, 12);
    if (spent()) yield;
    yield;
  }
  // ── 7 · the Slot ──────────────────────────────────────────────────────
  *_slot() {
    if (spent()) yield;
    this.sc.group('slot');
    if (spent()) yield;
    const f = this.feature('Slot Twist'),
      rng = makeRng(74);
    if (spent()) yield;
    for (let u = f.u0 - 30, k = 0; u < f.u1 + 30; u += 13, k++) {
      if (spent(SL[12])) yield;
      this._across('lanternline', u, 26 + (k % 4) * 12);
      if (k % 3 === 0) this._across('lanternline', u + 5, -6);
    }
    if (spent()) yield;
    yield* this._terraces(f.u0 - 30, f.u1 + 30, rng, { lifts: [30, 60, 90], chance: 0.5 });
    if (spent()) yield;
    yield;
  }
  // ── 8 · the aqueduct and Broken Span ──────────────────────────────────
  *_span() {
    if (spent()) yield;

    const sc = this.sc.group('span'),
      rng = makeRng(84),
      a = this.feature('The Aqueduct'),
      s = this.feature('Broken Span');
    if (spent()) yield;
    for (let u = a.u0 - 60; u < a.u1 + 60; u += 11) {
      if (spent(SL[13])) yield;
      const fr = this.frame(u),
        g = this.groundAt(fr.p.x, fr.p.z),
        gap = fr.p.y - 15.4 - g;
      if (gap > 1 && gap < 120) sc.add('arch', fr.p.x, g, fr.p.z, Math.atan2(fr.t.x, fr.t.z), 1, null, gap);
    }
    if (spent()) yield;
    for (const [u, k] of [
      [s.u0 - 8, 1],
      [s.u1 + 10, -1],
    ]) {
      if (spent(SL[28])) yield;
      for (const side of [1, -1]) {
        if (spent()) yield;
        const fr = this.frame(u),
          off = Math.max(15, fr.hw + 6),
          x = fr.p.x + fr.r.x * side * off,
          z = fr.p.z + fr.r.z * side * off;
        sc.add('spantower', x, fr.p.y - 26, z, Math.atan2(fr.t.x * k, fr.t.z * k), 1);
      }
    } // (six metres outside the kerb, however wide the road is there)
    if (spent()) yield;
    yield;
    yield* this._terraces(a.u0 - 60, s.u1 + 90, rng, { lifts: [12, 34, 58, 86], chance: 0.6 });
    if (spent()) yield;
    for (let u = a.u0 - 40, k = 0; u < s.u1 + 80; u += 20, k++) {
      if (spent(SL[14])) yield;
      this._across('lanternline', u, 38 + (k % 3) * 14);
      yield;
    }
    if (spent()) yield;
    this._hover(s.u0 - 40, 1, 26, 12);
    if (spent()) yield;
    this._hover(s.u1 + 50, -1, 26, 12);
    if (spent()) yield;
    yield;
  }
  // ── 9 · the Updraft ───────────────────────────────────────────────────
  *_updraft() {
    if (spent()) yield;

    const sc = this.sc.group('updraft'),
      rng = makeRng(94),
      f = this.feature('The Updraft'),
      base = this.frame(f.u0 - 80);
    if (spent()) yield;
    this.thermal = [];
    for (let k = 0; k < 14; k++) {
      if (spent(SL[15])) yield;
      const fr = this.frame(f.u0 - 110 + k * 9),
        s = k % 2 ? 1 : -1;
      this.thermal.push(new Vector3(fr.p.x + fr.r.x * s * (14 + rng() * 20), fr.p.y - 2, fr.p.z + fr.r.z * s * (14 + rng() * 20)));
    }
    if (spent()) yield;
    for (let i = 0; i < 16; i++) {
      if (spent(SL[16])) yield;
      const a = rng() * 6.283,
        d = rng.range(20, 120);
      sc.add(
        'balloon',
        base.p.x + Math.cos(a) * d + base.t.x * 80,
        base.p.y + rng.range(90, 330),
        base.p.z + Math.sin(a) * d + base.t.z * 80,
        a,
        rng.range(0.8, 1.6),
        rng.pick(CLOTH),
      );
    }
    if (spent()) yield;
    for (let u = f.u0 - 120; u < f.u0 - 10; u += 12) {
      if (spent(SL[29])) yield;
      for (const side of [1, -1]) {
        if (spent()) yield;
        const fr = this.frame(u),
          d = fr.hw + 3.4;
        if (fr.n.y > 0.8) sc.add('windsock', fr.p.x + fr.r.x * side * d, fr.p.y - 1.2, fr.p.z + fr.r.z * side * d, this.wind, 1, rng.pick(CLOTH));
      }
    }
    if (spent()) yield;
    yield;
    const land = this.frame(f.u1 + 70);
    if (spent()) yield;
    for (const side of [1, -1]) {
      if (spent(SL[17])) yield;
      const x = land.p.x + land.r.x * side * 54,
        z = land.p.z + land.r.z * side * 54;
      if (this.occ.free(x, z, 24, land.p.y - 4, land.p.y + 22))
        this._stand('ledgestand', x, this.groundAt(x, z), z, Math.atan2(-land.r.x * side, -land.r.z * side));
    }
    if (spent()) yield;
    yield;
  }
  // ── the mesa tops ─────────────────────────────────────────────────────
  *_mesa() {
    if (spent()) yield;
    this.sc.group('mesa');
    if (spent()) yield;
    const rng = makeRng(104),
      L = this.land,
      top = this.mesaY - 14;
    if (spent()) yield;
    yield* this._strewSteps(L, rng, 1500, 'spikeplant', { min: top, r: 2, slopeMax: 9, sc: [0.8, 2.6] });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(L, rng, 600, 'slab', { min: top, r: 4, slopeMax: 16, sc: [0.7, 3] });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(L, rng, 150, 'adobe', { min: top, r: 8, height: 14, slopeMax: 5, tints: this.wash || WASH, sc: [0.8, 1.4] });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(L, rng, 160, 'whirligig', { min: top, r: 2, slopeMax: 6, tints: CLOTH, sc: [1, 2.6] });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(L, rng, 34, 'butte', { min: top, r: 34, height: 90, slopeMax: 8, sc: [0.5, 1.2], sink: 3 });
    if (spent()) yield;
    yield;
    // balloons over the whole canyon, riding what comes up out of it
    for (let i = 0; i < 26 * this.density; i++) {
      if (spent(SL[18])) yield;
      const q = this.canyon[(rng() * this.canyon.length) | 0];
      this.sc.add(
        'balloon',
        q.p.x + rng.range(-90, 90),
        this.mesaY + rng.range(40, 260),
        q.p.z + rng.range(-90, 90),
        rng() * 6.283,
        rng.range(0.8, 1.8),
        rng.pick(CLOTH),
      );
    }
    if (spent()) yield;
    yield;
  }
  *_horizon() {
    if (spent()) yield;
    const sc = this.sc.group('horizon'),
      rng = makeRng(114),
      b = this.track.bounds,
      cx = (b.minX + b.maxX) / 2,
      cz = (b.minZ + b.maxZ) / 2;
    if (spent()) yield;
    for (let i = 0; i < 60; i++) {
      if (spent(SL[19])) yield;
      const a = rng() * 6.283,
        r = rng.range(2400, 7000),
        x = cx + Math.cos(a) * r,
        z = cz + Math.sin(a) * r;
      if (this.groundAt(x, z, -9) < 0) sc.add('butte', x, -6, z, a, rng.range(2, 6), null, rng.range(1.6, 4.4));
    }
    if (spent()) yield;
    yield;
  }

  *skyLife() {
    // sparks carried up out of the canyon, dust across the top
    if (spent()) yield;
    this._weather({ count: 1200, box: 170, color: [3.4, 1.4, 0.3], size: 0.22, vel: [0.6, 11, 0.4], sway: 3, additive: true, twinkle: 0.7, seed: 4 });
    if (spent()) yield;
    this._weather({ count: 700, box: 380, color: [0.6, 0.44, 0.6], size: 0.9, vel: [5, -0.6, 2], sway: 6, alpha: 0.35, seed: 8 });
    if (spent()) yield;
    this._smoke(this._emitters('kiln', [0, 10.4, 0]), {
      per: 4,
      color: [0.5, 0.4, 0.5],
      rise: 34,
      spread: 4,
      size: 8,
      life: 7,
      wind: [2, 1],
      alpha: 0.4,
      grow: 2,
      seed: 3,
    });
    if (spent()) yield;
    this._smoke([...this._emitters('urn', [0, 3.6, 0]), ...this._emitters('spantower', [0, 37, 0])], {
      per: 4,
      color: [3.8, 1.3, 0.2],
      rise: 8,
      spread: 1.4,
      size: 0.5,
      life: 1.8,
      wind: [0.5, 0.3],
      additive: true,
      alpha: 0.95,
      grow: 0.2,
      range: 600,
      seed: 7,
    });
    if (spent()) yield;
    this._smoke(this._emitters('adobe', [-4, 7, -3]), {
      per: 2,
      color: [0.6, 0.5, 0.6],
      rise: 14,
      spread: 2,
      size: 3.4,
      life: 6,
      wind: [3, 1],
      alpha: 0.32,
      seed: 5,
    });
    if (spent()) yield;
    if (this.thermal)
      this._smoke(this.thermal, {
        per: 10,
        color: [3.6, 1.2, 0.2],
        rise: 260,
        spread: 16,
        size: 1.2,
        life: 5,
        wind: [0.5, 0.5],
        additive: true,
        alpha: 0.8,
        grow: 0.4,
        range: 1400,
        seed: 9,
      });
    // gliders circling in the lift
    if (spent()) yield;
    const f = this.feature('The Updraft'),
      c = this.frame(f.u0).p;
    if (spent()) yield;
    // (round 15: the nine were each a body and two wings with their lights, six draws a glider, 54 a frame wherever the Updraft
    //  is in view. Now one instanced batch of `gliderset` (props/glider.js) and its lights: two draws for the nine, each copy's
    //  place written every frame by one mover. The same circles, heights, bank and size as before.)
    {
      const P = this.props.gliderset,
        N = 9,
        fleet = new Group(),
        body = decalMesh(new InstancedMesh(P.solid, this.propMat, N)),
        lamps = P.glow ? decalMesh(new InstancedMesh(P.glow, this.glowMat, N)) : null,
        o = new Object3D();
      body.name = 'gliderset';
      for (const m of [body, lamps]) {
        if (!m) continue;
        m.frustumCulled = false; // (they circle a kilometre round: their bounds change every frame)
        m.castShadow = false;
        m.matrixAutoUpdate = false;
        m.instanceMatrix.setUsage(DynamicDrawUsage);
        fleet.add(m);
      }
      this.group.add(fleet);
      const fly = [];
      for (let i = 0; i < N; i++) fly.push({ R: 70 + i * 26, sp: 0.26 - i * 0.016, ph: i * 2.1, y0: c.y + 150 + i * 26 });
      o.scale.setScalar(1.3);
      this.movers.push({
        grp: fleet,
        fn: (g, t) => {
          for (let i = 0; i < N; i++) {
            const { R, sp, ph, y0 } = fly[i],
              a = t * sp + ph;
            o.position.set(c.x + Math.cos(a) * R, y0 + Math.sin(t * 0.3 + ph) * 26, c.z + Math.sin(a) * R);
            o.rotation.set(0, -a, -0.45);
            o.updateMatrix();
            body.setMatrixAt(i, o.matrix);
            if (lamps) lamps.setMatrixAt(i, o.matrix);
          }
          body.instanceMatrix.needsUpdate = true;
          if (lamps) lamps.instanceMatrix.needsUpdate = true;
        },
      });
    }
  }
}

/**
 * What a world grown from this one starts from (sky, ground, road paint, districts). This file is NOT a world itself: the circuit it was
 * written for is gone, and it lives on as the base of the world that imports it.
 */
// Kessra, the highlands — dusk, upwind of the ash. Violet slate, rose plaster, copper gone green, amber windows.
export const NARROWS = {
  sky: 'emberdusk',
  ground: 'lava',
  floor: 2,
  look: {
    asphalt: '#3d3548',
    wear: '18,10,26',
    kerb: ['#ffd9a0', '#5a3a8a'],
    edge: '#ffd9a0',
    dash: '#ffb347',
    centre: '#2fe0c8',
    shell: 0x7a688c,
    shellRough: 0.6,
    shellMetal: 0.15,
    cream: [0.8, 0.66, 0.68],
    dark: [0.1, 0.07, 0.15],
    accent: [0.16, 0.8, 0.72],
    belly: [0.26, 0.18, 0.34],
    glass: 0xffc9a0,
    gate: 0x2a2036,
    ice: 0xffffff,
    glow: { base: [0.3, 2.6, 2.3], magnet: [3.3, 2.0, 0.5], launch: [2.2, 0.7, 3.4], pad: [3.3, 2.0, 0.5], white: [2.8, 2.2, 1.6] },
  },
  Scenery: NarrowsScenery,
  districts: [
    { id: 'rimrock', name: 'Rimrock', blurb: 'Market day on the mesa. Mind the whirligigs.', anchor: null, lead: 0 },
    { id: 'drop', name: 'The Drop', blurb: 'Over the edge, sixty degrees, all the way to the river.', anchor: 'The Drop', lead: 130 },
    { id: 'hollowtown', name: 'Hollowtown', blurb: 'Nobody here has a front garden. Everybody has a view.', anchor: 'Hollowtown', lead: 60 },
    {
      id: 'lamplight',
      name: 'Lamplight Wall',
      blurb: 'Up the wall, past the bedroom windows, and over on to the ceiling.',
      anchor: 'Lamplight Wall',
      lead: 170,
    },
    { id: 'kilns', name: 'Kiln Row', blurb: 'Every pot on Kessra is fired here. Catch air. Break nothing.', anchor: 'Kiln Rollers', lead: 110 },
    { id: 'chain', name: 'The Bridges', blurb: 'The bridges were here first. The loop goes between them.', anchor: 'Chain Loop', lead: 90 },
    { id: 'slot', name: 'The Slot', blurb: 'The canyon pinches shut. Twice round, lights above and below.', anchor: 'Slot Twist', lead: 110 },
    { id: 'span', name: 'Broken Span', blurb: 'The old aqueduct, then a bridge that stops halfway.', anchor: 'The Aqueduct', lead: 110 },
    { id: 'updraft', name: 'The Updraft', blurb: 'The canyon breathes out, and out you go.', anchor: 'The Updraft', lead: 330 },
  ],
  labels: [
    'Surveying the mesa',
    'Splitting the mesa',
    'Opening Rimrock market',
    'Sharpening the edge',
    'Lighting Hollowtown',
    'Hanging the Lamplight Wall',
    'Firing the kilns',
    'Stringing bridges',
    'Pinching the Slot',
    'Breaking the span',
    'Raising the updraft',
    'Planting the mesa',
    'Filling the stands',
    'Launching balloons',
  ],
  ui: ['#b26bff', '#ffb347'],
  music: { root: -7, tempo: 1.05 },
};
