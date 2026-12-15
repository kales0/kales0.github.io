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
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Object3D,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { decalMesh } from '../../render/DecalTex.js';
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
// Now each house says where a blind belongs on it, in its own metres and scaled with it, and that is the only place one goes:
//   [x, y, z, w, drop]: the middle of the pole across the house, the pole's height, the plane its brackets start from (their
//   inner ends are 0.2 m behind it: let into the wall or the beam there), how wide the cloth is, how far it hangs.
//   cliffhouse  ONE, over the pair of windows of the upper storey: under the lime band and the roof timbers, between the
//               storey's corners, clear of the stair lamp at x = 2.3; the cloth stands 0.1 m in front of the shutters' tips
//               (they stand 0.44 m off the wall) and comes down to the middle of the lintels' shadow, not over the panes.
//   cliffhall   TWO, in the two bays of the arcade that have no lantern (x = -4 and 4): BETWEEN the columns, never across one;
//               on the house wall behind the arcade, over the window, above its lintel and inside the arch (the arch's inside
//               is 1.2 m either side of the bay's middle at that height: the pole is 1.07 m). Its swing stays inside the
//               arcade.
//   clifftower  ONE, under the second balcony, shading the first: its brackets let into the front beam of the balcony
//               (y 6.6 to 6.84, z 1.34 to 1.5), centred on it, the cloth well in front of the rail and the lantern below.
// Change a house's front and these change with it: tools/awning-audit.mjs deeps measures every one against every triangle
// near it, at rest and across its whole swing, and whether each bracket ends in something.
export const AWNING_BAYS = {
  cliffhouse: [[-1, 11.45, -2.34, 5.6, 1.9]],
  cliffhall: [
    [-4, 4.9, -1.42, 2.0, 1.6],
    [4, 4.9, -1.42, 2.0, 1.6],
  ],
  clifftower: [[0, 6.8, 1.62, 6, 2.2]],
};
/** The awning's cloth as it is modelled: six metres wide, 3.4 long (a bay's cloth is this, scaled). */
export const AWNING_CLOTH = [6, 3.4];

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
  const clifftowerNear = (s, g) => {
    // A TOWER BUILT AGAINST THE WALL (tinted: the wash; its front is at z = -0.9). (REBUILT, 12 December: a box, a dome, a cone
    // and four slabs. Now a tower of plastered brick on a stone plinth, leaning back a little as it rises, a band at every
    // floor; at each of four floors a balcony of plank on three brackets with its rail round it (the second is what an awning
    // hangs under: `AWNING_BAYS`); two windows a floor with their lintels, sills and shutters, and slits up the sides; a door at its foot; a
    // corbelled cornice and parapet at the top, and a ribbed dome on a drum, open at its crown where the geode the scenery puts
    // on every tower stands out of it, 21.6 up.)
    s.surf('rock');
    s.box(7.6, 0.7, 7.6, 0, -0.4, -4.4, P.dslate);
    s.surf('plaster');
    s.add(battered(7, 22, 7, 0.2, 3, 8), WALL, 0, 0, -4.4);
    // (the band at every floor is lime wash, paler than the walls: it was a shade darker than them, and from across the canyon
    //  the tower read as one dark shaft. Pale stone courses at its foot, either side of the door.)
    for (let i = 1; i < 5; i++) s.box(7.1 - i * 0.04, 0.34, 7.1 - i * 0.04, 0, i * 4.6 - 0.66, -4.4, LIME);
    s.surf('masonry');
    for (const [x, w] of [
      [-2.0, 2.6],
      [2.25, 2.3],
    ])
      ashlar(s, x, w, -0.9, 0.2, 22, 0.4, 0.38, 0);
    s.surf('plaster');
    s.box(7.3, 0.35, 7.3, 0, 21.3, -4.4, LIME);
    s.box(7.6, 0.35, 7.6, 0, 21.65, -4.4, [1.12, 1.1, 1.08]);
    parapet(s, STONE[1], 0, 22, -4.4, 7.4, 7.4, 0.6, 0.3);
    // (part 6: relief that carries across the canyon) pilasters up the front corners, leaning back with the wall, and the
    // parapet's corners stepped up
    for (const k of [-1, 1]) s.add(new BoxGeometry(0.8, 21.2, 0.6), STONE[0], k * 3.15, 10.6, -1.05, -0.0092, 0, 0);
    for (const [x, z] of [
      [-3.5, -0.9],
      [3.5, -0.9],
      [-3.5, -7.9],
      [3.5, -7.9],
    ])
      s.box(0.8, 0.6, 0.8, x, 22.55, z, STONE[1]);
    s.surf(null);
    ribbedDome(s, 3.0, 0, 22, -4.4, 1.15);
    // the floors: windows, balconies
    for (let i = 0; i < 4; i++) {
      const y = 3 + i * 4.6;
      opening(s, g, -1.4, y, -0.98, 1.2, 2.0);
      opening(s, g, 1.6, y + 1.2, -0.98, 1.2, 2.0, 0, G.win, i % 2 ? P.sage : P.rose);
      for (const k of [-1, 1]) {
        const q = k * 3.42;
        g.add(new BoxGeometry(0.2, 1.4, 0.4), G.win, q, y + 1.4, -4.4, 0, 0, 0);
        if (!s.far) s.box(0.3, 1.6, 0.6, q, y + 0.6, -4.4, 0x1a1218); // (far: the lit slit; its dark reveal is under a pixel)
      }
      // the balcony: its deck of plank, three brackets under it, the rail round it
      const by = y - 1;
      s.surf('wood');
      s.box(8.4, 0.16, 2.6, 0, by + 0.24, 0.2, P.wood);
      s.box(8.4, 0.24, 0.16, 0, by, 1.42, P.dwood);
      for (const x of [-3.6, 0, 3.6]) {
        if (!s.far) s.box(0.18, 0.24, 2.4, x, by, 0.2, P.dwood); // (far: hidden under the deck; the strut stays)
        pipe(s, P.dwood, [x, by - 1.5, -1.0], [x, by + 0.05, 1.1], 0.09, s.far ? 3 : 4);
      }
      for (const x of [-4.1, -2.05, 0, 2.05, 4.1]) s.box(0.1, 1.0, 0.1, x, by + 0.4, 1.42, P.dwood);
      for (const k of [-1, 1]) s.box(0.1, 1.0, 0.1, k * 4.1, by + 0.4, -0.9, P.dwood);
      s.box(8.4, 0.08, 0.12, 0, by + 1.4, 1.42, P.dwood);
      for (const k of s.far ? [] : [-1, 1]) s.box(0.12, 0.08, 2.5, k * 4.1, by + 1.4, 0.2, P.dwood); // (far: the front rail only)
      s.surf(null);
    }
    doorway(s, g, 0.2, 0.1, -0.92, 1.4, 2.5);
    // a lantern on the front corner post of the first and third balconies, and their light on the tower and the balconies
    const lit = [[0.2, 3.2, -0.5, 4.2, 1.0]];
    for (const i of [0, 2]) {
      const by = 3 + i * 4.6 - 1,
        x = i ? -4.1 : 4.1;
      s.box(0.3, 0.06, 0.3, x, by + 1.48, 1.42, P.iron);
      g.box(0.22, 0.32, 0.22, x, by + 1.54, 1.42, G.lamp);
      s.box(0.3, 0.06, 0.3, x, by + 1.86, 1.42, P.iron);
      lit.push([x, by + 1.7, 1.3, 4.6, 0.9]);
    }
    bakeLamps(s, lit);
  };
  def('clifftower', clifftowerNear, {
    cast: true,
    mat: 'lamplit', // (scenery/Deeps.js: its paler colours and its baked lamplight glow a little at dusk)
    // (far: the same builder, what cannot be seen from there left out: `farFrom`)
    far: farFrom(clifftowerNear),
  });
  const cliffhallNear = (s, g) => {
    // A LONG HOUSE WITH AN ARCADE (tinted; its front wall at z = -1.5, its gallery out over the drop on struts). (REBUILT, 12
    // December: a box, a slab, six sticks of columns and lit rectangles. Now: the house of plastered brick, its roof a slab
    // with a cornice and a parapet; in front of it an arcade of six columns, each with its base and capital, round arches
    // springing from them, and the architrave over them (an awning hangs in two of the bays, between the columns:
    // `AWNING_BAYS`); windows behind the arches, a door in the
    // middle; the gallery a deck of planks on six struts and their braces, with a rail of posts along its edge. The front wall
    // by its right-hand end, x = 11, is left plain: the scenery sets a geode in it there.)
    s.surf('rock');
    s.box(24.6, 0.6, 9.6, 0, -0.5, -6, P.dslate);
    // WHAT IT STANDS ON (round 13: seen from the road in the slot canyon, s 2940-3060, its underside was "a dead-flat dark
    // rectangle tens of metres across with no beams or detail" against the sky). A house built out over a drop is carried by
    // its footing: courses of dressed stone stepped back under the floor slab to the cliff behind, each course a hand's
    // breadth in from the one above, as a corbel is built; and under the front edge of the slab, stone brackets every four
    // metres, each three stones stepped out, that take the arcade's columns down into the footing.
    s.surf('masonry');
    for (let i = 0; i < 4; i++) s.box(24.2 - i * 1.3, 0.92, 8.8 - i * 1.6, 0, -1.38 - i * 0.92, -6.4 - i * 0.8, STONE[i % 2]);
    for (let x = -10; x <= 10; x += 4)
      for (let i = 0; i < 3; i++) s.box(1.1 - i * 0.12, 0.7, 1.6 - i * 0.45, x, -1.15 - i * 0.7, -1.95 - i * 0.25, STONE[(i + 1) % 2]);
    s.surf('plaster');
    s.add(battered(24, 8, 9, 0.1, 12, 4), WALL, 0, 0, -6);
    // (pale stone courses along its foot behind the arcade, either side of the door; the lime band under the cornice)
    s.surf('masonry');
    for (const [x, w] of [
      [-6.55, 10.7],
      [6.55, 10.7],
    ])
      ashlar(s, x, w, -1.5, 0.1, 8, 0.42, 0.4, 0);
    s.surf('plaster');
    s.box(25, 0.5, 10, 0, 8, -6, P.dplaster);
    s.box(25.4, 0.3, 10.4, 0, 8.5, -6, P.dplaster);
    parapet(s, LIME, 0, 8.8, -6.1, 24.6, 9.6, 0.5, 0.3);
    // (part 6: relief that carries across the canyon) the parapet stepped up at its corners and over the door; two stepped
    // buttresses against each end wall; the roof timbers' ends out through the end walls; a stair up the right-hand end to the roof
    for (const [x, z, w] of [
      [-12.0, -1.6, 0.9],
      [12.0, -1.6, 0.9],
      [-12.0, -10.6, 0.9],
      [12.0, -10.6, 0.9],
      [0, -1.6, 3.2],
    ])
      s.box(w, 0.5, 0.9, x, 9.25, z, LIME);
    for (const k of [-1, 1])
      for (const z of [-3.6, -8.6]) {
        s.box(1.3, 3.4, 1.4, k * 12.35, 0, z, STONE[0]);
        s.add(new BoxGeometry(1.3, 0.5, 1.4), STONE[0], k * 12.4, 3.45, z, 0, 0, k * 0.45);
        s.box(0.8, 3.6, 1.0, k * 12.25, 3.4, z, STONE[0]);
        s.add(new BoxGeometry(0.9, 0.4, 1.0), STONE[0], k * 12.3, 7.0, z, 0, 0, k * 0.5);
      }
    vigas(s, 2.4, 10, 7.5, 11.88, 4, Math.PI / 2);
    vigas(s, -10, -2.4, 7.5, 11.88, 4, -Math.PI / 2);
    s.surf('rock');
    for (let i = 0; i < 12; i++) s.box(1.2, 0.3 + i * 0.7, 0.66, 13.68, -0.2, -10.0 + i * 0.66, P.dslate); // (each step its own depth, none overlapping the next: their sides would fight)
    s.surf('plaster');
    // the arcade: columns, arches, the architrave
    for (let x = -10; x <= 10; x += 4) {
      s.box(1.4, 0.4, 1.4, x, 0, -0.8, P.dplaster);
      s.cyl(0.5, 0.6, 5.2, x, 0.4, -0.8, P.plaster, s.far ? 6 : 8); // (far: six sides; the flare of the capital left out)
      s.box(1.3, 0.4, 1.3, x, 5.6, -0.8, P.dplaster);
      if (!s.far) s.cyl(0.62, 0.5, 0.3, x, 5.3, -0.8, P.plaster, 8);
      if (x < 10) s.add(new TorusGeometry(1.6, 0.3, s.far ? 3 : 4, s.far ? 6 : 8, Math.PI), P.dplaster, x + 2, 4.4, -0.8, 0, 0, 0, 1, 1, 2.4);
    }
    s.box(25, 1.2, 1.6, 0, 6, -0.8, LIME);
    s.box(25.3, 0.18, 1.8, 0, 7.15, -0.8, P.plaster);
    s.surf(null);
    // windows behind the arches, a door in the middle
    for (const x of [-8, -4, 4, 8]) opening(s, g, x, 1.4, -1.58, 1.6, 2.8, 0, G.win, x % 8 ? P.sage : P.rose);
    doorway(s, g, 0, 0, -1.56, 1.8, 3.2);
    // the gallery: its planks, its struts and braces, its rail
    s.surf('wood');
    s.box(26, 0.3, 4.4, 0, -0.5, 0, P.wood);
    for (let x = -11; x <= 11; x += 5.5) {
      lean(new BoxGeometry(0.3, 6, 0.3), P.dwood, x, -3.2, -0.6, 0.5, 0)(s);
      if (!s.far) s.box(0.24, 0.3, 4.2, x, -0.8, 0, P.dwood); // (far: under the deck)
    }
    // (round 13: the deck's underside is seen from the road below: joists between the bearers, and two runners the length of it)
    if (!s.far) {
      for (let i = 0; i < 16; i++) {
        const x = -12.2 + i * 1.63;
        if (Math.abs(((x + 11) / 5.5) % 1) < 0.08) continue;
        s.box(0.14, 0.2, 4.0, x, -0.86, 0, P.wood);
      }
      for (const z of [-1.6, 1.6]) s.box(25.2, 0.22, 0.2, 0, -1.08, z, P.dwood);
    }

    for (let i = 0; i < 14; i++) s.box(0.1, 1.0, 0.1, -12.6 + i * 1.94, -0.2, 2.1, P.dwood);
    s.box(25.6, 0.1, 0.14, 0, 0.8, 2.1, P.dwood);
    s.box(25.6, 0.05, 0.05, 0, 0.35, 2.1, P.dwood);
    for (const k of [-1, 1]) {
      s.box(0.1, 1.0, 0.1, k * 12.9, -0.2, 0.0, P.dwood);
      s.box(0.12, 0.1, 4.2, k * 12.9, 0.8, 0.0, P.dwood);
    }
    s.surf(null);
    // a lantern hung on its chain under every other arch, and their light on the arcade and the wall behind it
    const lit = [[0, 3.8, -1.1, 4.4, 1.0]];
    // (and under the gallery, hung from its runners, three more: what lights the underside for the road below)
    for (const x of [-7, 0, 7]) {
      s.cyl(0.015, 0.015, 0.5, x, -1.68, 1.6, P.iron, 3);
      s.box(0.3, 0.06, 0.3, x, -1.74, 1.6, P.iron);
      g.box(0.22, 0.34, 0.22, x, -2.1, 1.6, G.lamp);
      s.box(0.3, 0.06, 0.3, x, -2.18, 1.6, P.iron);
      lit.push([x, -2.0, 1.4, 6.0, 1.1]);
    }
    for (const x of [-8, 0, 8]) {
      s.cyl(0.015, 0.015, 1.1, x, 4.7, -0.8, P.iron, 3);
      s.box(0.32, 0.06, 0.32, x, 4.64, -0.8, P.iron);
      g.box(0.24, 0.36, 0.24, x, 4.28, -0.8, G.lamp);
      s.box(0.32, 0.06, 0.32, x, 4.22, -0.8, P.iron);
      lit.push([x, 4.45, -0.8, 5.2, 1.0]);
    }
    bakeLamps(s, lit);
  };
  def('cliffhall', cliffhallNear, {
    cast: true,
    mat: 'lamplit', // (scenery/Deeps.js: its paler colours and its baked lamplight glow a little at dusk)
    // (far: the same builder, what cannot be seen from there left out: `farFrom`)
    far: farFrom(cliffhallNear),
  });
  def(
    'awning',
    (s) => {
      // (the pole stands 0.45 m off the wall on two brackets and the cloth hangs from it, clear of the wall, and is blown
      //  outward only: `awn`. It was a beam against the wall with the cloth 6 cm in front of it, swinging 25 cm both ways.)
      s.beam(6.4, 0.16, 0.16, 0, 0, 0.45, P.dwood);
      for (const x of [-2.9, 2.9]) s.box(0.14, 0.14, 0.7, x, -0.07, 0.15, P.dwood);
      s.add(new BoxGeometry(6, 3.4, 0.06, 4, 4, 1), [1, 1, 1], 0, -1.7, 0.45);
    },
    { anim: 'awn:0' },
  );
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
          this.sc.add(prop, w.x, w.y, w.z, w.ry, s, rng.pick(this.cliffWash || CLIFFWASH));
          if (this._houseExtra) this._houseExtra(prop, w, s, rng); // (what a circuit that borrows this town builds on to it)
          if (rng() < 0.5) {
            // an awning hangs ON its house, where the house says one belongs (`AWNING_BAYS`): over the upper windows of a house,
            // in the two plain bays of a hall's arcade, under a tower's second balcony. One cloth for the house. (Whether it
            // is CLEAR there, of what is built round the house afterwards, is asked when everything stands: a circuit's `_settle`.)
            const tint = rng.pick(CLOTH),
              c = Math.cos(w.ry),
              sn = Math.sin(w.ry);
            for (const [bx, by, bz, bw, drop] of AWNING_BAYS[prop])
              this.sc.add(
                'awning',
                w.x + (bx * c + bz * sn) * s,
                w.y + by * s,
                w.z + (-bx * sn + bz * c) * s,
                w.ry,
                (s * bw) / AWNING_CLOTH[0],
                tint,
                (s * drop) / AWNING_CLOTH[1],
                0,
                0,
                s,
              );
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
// Pyre, the highlands — dusk, upwind of the ash. Violet slate, rose plaster, copper gone green, amber windows.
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
    { id: 'kilns', name: 'Kiln Row', blurb: 'Every pot on Pyre is fired here. Catch air. Break nothing.', anchor: 'Kiln Rollers', lead: 110 },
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
