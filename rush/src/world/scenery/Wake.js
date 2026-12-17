// LEVIATHAN'S WAKE — the Frontier Cup's Boreas. The same Sound as Leviathan Sound, in the week the ice goes out: the pack
// is in pieces with black water between, and the leviathans are up it, rolling in the leads and breathing through the floe.
// Nobody has built a harbour here (no port, no kites, no lighthouse). What stands on the ice was here before anybody: the
// grid is under the ribs of a leviathan dead ten thousand years, and the loop on the Table stands inside the whole of another.
import { registerPalette } from '../Surface.js';
import { featureOf, roleOf } from '../../track/Track.js';
import { spent, slots } from '../../core/Slice.js';
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { LeviathanScenery, LEVIATHAN } from './Leviathan.js';
import { airPlan, easeRing, ringAt, sweepGeo, tipGeo, lumpGeo, rockFar, rockFarGeo, ringsGeo, rgb3, mix3, farShade } from './Monsoon.js';
import { propKit } from '../SceneryBase.js';
import { Geo } from '../Geo.js';
import { Sparks } from '../../render/Particles.js';
import { decalMesh } from '../../render/DecalTex.js';
import { buildStalwart, buildStalwartSteps, HB, STERN, STEM } from '../Stalwart.js';
import { buildColossus } from '../Colossus.js';
import { leviathan, LEVI } from '../Beasts.js';
import { LEV, LEV_SPAN, levState, levPoint, levLife } from './WakeLife.js';
import { buildTerns } from './WakeTerns.js';
import { MIST, DROP, FOAM, PUFF, STREAK } from '../ShowTools.js';
import { makeRng, fbm3, smoothstep, lerp, clamp } from '../../core/math.js';
import { pressRidge } from '../props/pressridge.js';
import { bergStand, bergIce } from '../props/bergstand.js';
import { whaleCamp, campFlag, lookout, hulk, quayGear, iceMark } from '../props/floemarks.js';
import { softFlames } from '../props/softflame.js';

const SL = slots(29); // (one count for each loop below that asks whether its time is up: core/Slice.js)

const BONE = 0xe9e0cc,
  DBONE = 0xb8aa92,
  ICE = 0xd8f0f6,
  DICE = 0x8fd0e4,
  DEEP = 0x4aa6c8,
  SNOW = 0xfff4f6,
  HIDE = 0x7a4a3a,
  TAR = 0x2c2a32,
  RED = 0xd8392c;
const LAMP = [3.4, 1.9, 0.7],
  UP = new Vector3(0, 1, 0);

function wakeProps() {
  registerPalette({ bone: BONE, dbone: DBONE, tar: TAR });
  const [K, def] = propKit();
  // A LIMB OF BONE from point to point (a spine, a wing of a vertebra, a rib): a section of six corners, `w` wide along `side`
  // and `th` thick across it, each a function of how far along (or a number); the path may bend (give more points).
  const limb = (s, col, path, w, th, side = [0, 0, 1], n = 6, col2 = null, caps = true) => {
    const W = typeof w === 'function' ? w : () => w,
      H = typeof th === 'function' ? th : () => th;
    s.add(
      sweepGeo(path, (t, j, m) => [Math.cos((j / m) * 6.2832) * H(t) * 0.5, Math.sin((j / m) * 6.2832) * W(t) * 0.5], n, { up: side, caps }),
      col,
      0,
      0,
      0,
      0,
      0,
      0,
      1,
      1,
      1,
      col2,
    );
  };
  // ONE VERTEBRA of a leviathan, spine along Z, 5.8 long, as it was (the runs of spine put them one against the next by that).
  // (THE REVIEW: a box with a cone on it and two more for wings.) The centrum, a drum waisted between the swollen rims of its
  // end plates and hollowed a little in the faces; the neural arch on it, two pedicles and the roof between, with the canal dark
  // through it; the neural spine raked back, broad fore and aft and thin side to side; the transverse processes, flat wings
  // out to either side, drooping and narrowing to their ends; and the two small processes forward of the spine that the
  // next bone's joints hook over. Bone, weathered darker underneath. `lite`: the same bone without its small processes and
  // with a coarser drum, for the heaps of them lying about the ice.
  // (`mode`: 0 the bone as it is; 1 `lite`, the same bone without its small processes and with a coarser drum, for the heaps
  //  of them lying about the ice; 2 FAR, the bone from 120 m: the same drum on the lite profile, the same arch with its dark
  //  canal, the same raked spine and crest and the same drooping wings, each four-sided on the same widths (a flat limb's
  //  outline is its four extremes); 3 FAR for the heaps: the drum on five rings, the arch one block, the spine and wings
  //  blades closing to a point at their ends, the same lengths and rake.)
  const vertGeo = (mode = 0) => {
    const lite = mode === 1 || mode === 3,
      far = mode >= 2,
      n = far ? 4 : 6,
      archN = far ? 4 : 8,
      v = new Geo(),
      prof = [
        [0.001, -2.72],
        [1.2, -2.86],
        [2.05, -2.9],
        [2.3, -2.62],
        [2.12, -2.0],
        [1.9, 0],
        [2.12, 2.0],
        [2.3, 2.62],
        [2.05, 2.9],
        [1.2, 2.86],
        [0.001, 2.72],
      ].map(([r, h]) => new Vector2(r, h)),
      drum = new LatheGeometry(
        mode === 3 ? prof.filter((_, i) => [0, 3, 7, 10].includes(i)) : lite || far ? prof.filter((_, i) => i % 2 === 0 || i === 5) : prof,
        lite || far ? 6 : 9,
      );
    drum.rotateX(Math.PI / 2);
    v.add(drum, 0xcfc2a8, 0, 0, 0, 0, 0, 0, 1, 0.88, 1, BONE);
    // the arch: pedicles up from the drum, the roof across, the canal through it
    if (mode === 3) v.box(2.6, 2.2, 2.5, 0, 1.3, 0.15, BONE);
    else {
      for (const k of [-1, 1])
        limb(
          v,
          BONE,
          [
            [k * 0.95, 1.3, 0.25],
            [k * 0.86, 3.05, 0.15],
          ],
          (t) => 2.7 - t * 0.4,
          0.78,
          [0, 0, 1],
          archN,
        );
      limb(
        v,
        BONE,
        [
          [-1.25, 3.05, 0.1],
          [1.25, 3.05, 0.1],
        ],
        2.4,
        0.85,
        [0, 0, 1],
        archN,
      );
      // (round 15: the canal was a dark BOX, its square black end the first thing seen of every bone in the heaps; it is round, as
      //  the canal is, and the arch round it is eight-sided in the heaps' bone too, where it was six: it read as blocks)
      v.add(new CylinderGeometry(0.56, 0.56, 2.04, 8), 0x3a3229, 0, 1.66, 0.15, Math.PI / 2, 0, 0, 1, 1, 0.92);
    }
    // the neural spine, raked back, and its rounded crest
    const spine = [
        [0, 3.2, 0.2],
        [0, 6.4, -0.55],
        [0, 9.6, -1.85],
      ],
      wing = (k) => [
        [k * 1.6, 0.15, 0.2],
        [k * 3.4, -0.1, 0.3],
        [k * 5.0, -0.55, 0.5],
      ],
      // (a blade on the path, four corners at the root and the middle, closing to a point at the end)
      blade = (path, W, H, col, col2) =>
        v.add(
          tipGeo(
            path,
            (t, i) =>
              i === 2
                ? null
                : [
                    [H(t) * 0.5, 0],
                    [0, W(t) * 0.5],
                    [-H(t) * 0.5, 0],
                    [0, -W(t) * 0.5],
                  ],
            [0, 0, 1],
          ),
          col,
          0,
          0,
          0,
          0,
          0,
          0,
          1,
          1,
          1,
          col2,
        );
    if (mode === 3)
      blade(
        spine,
        (t) => 2.5 - t * 1.3,
        (t) => 0.78 - t * 0.3,
        BONE,
        DBONE,
      );
    else {
      limb(
        v,
        BONE,
        spine,
        (t) => 2.5 - t * 1.3,
        (t) => 0.78 - t * 0.3,
        [0, 0, 1],
        n,
        DBONE,
      );
      if (far) v.add(new SphereGeometry(0.55, 5, 3), BONE, 0, 9.62, -1.9, 0, 0, 0, 0.45, 0.55, 1.05);
      else v.ball(0.55, 0, 9.62, -1.9, BONE, 0.45, 0.55, 1.05, lite ? 5 : 7);
    }
    // the transverse processes
    for (const k of [-1, 1])
      if (mode === 3)
        blade(
          wing(k),
          (t) => 2.8 - t * 1.5,
          (t) => 0.6 - t * 0.25,
          BONE,
          DBONE,
        );
      else
        limb(
          v,
          BONE,
          wing(k),
          (t) => 2.8 - t * 1.5,
          (t) => 0.6 - t * 0.25,
          [0, 0, 1],
          n,
          DBONE,
        );
    if (mode === 0)
      for (const k of [-1, 1])
        limb(
          v,
          DBONE,
          [
            [k * 0.85, 2.9, 1.0],
            [k * 1.0, 4.1, 2.15],
          ],
          (t) => 0.62 - t * 0.3,
          0.36,
        );
    return v.build();
  };
  const VERT = vertGeo(0),
    VLITE = vertGeo(1),
    VFAR = vertGeo(2),
    VFARLITE = vertGeo(3);
  // THE HEAPS' VERTEBRA (round 16; the review: the bonepiles' vertebrae "still read somewhat blocky": a six-sided drum, a canal
  // that was a cylinder poking out of it, and spine and wings as four-sided blades with every facet lit flat). One bone of about
  // 200 triangles, shaded smooth: the centrum a spool on eight sides, its end plates dished and their rims rounded over and
  // swollen, waisted between; the neural arch a hoop springing from the top of the drum with the canal open THROUGH it (you
  // see the snow through the hole, not a dark plug); the spine rising out of the hoop's crown, raked back, broad fore and aft and
  // thin across, closing to a rounded end; the two transverse processes flat wings out of the drum's flanks, drooping and
  // narrowing. Darker underneath, the `plaster` grain on it (pitted, stained). Spine along Z, 4.6 long (the old
  // bone's 5.8 against its 4.1 across read as a barrel).
  // `far` (beyond 150 m): the same outline on five sides and three corners a limb, about 80 triangles.
  const heapVert = (far) => {
    const v = new Geo(),
      L = 2.3,
      R = 2.05,
      sides = far ? 5 : 12, // (round 17, the review WA4: "a flat eight-sided disc": twelve near)
      prof = (
        far
          ? [
              [0.001, -L + 0.12],
              [R * 1.06, -L + 0.3],
              [R * 1.06, L - 0.3],
              [0.001, L - 0.12],
            ]
          : [
              [0.001, -L + 0.3],
              [R * 0.78, -L + 0.12],
              [R * 1.07, -L + 0.5],
              [R * 0.88, 0],
              [R * 1.07, L - 0.5],
              [R * 0.78, L - 0.12],
              [0.001, L - 0.3],
            ]
      ).map(([r, h]) => new Vector2(r, h)),
      drum = new LatheGeometry(prof, sides);
    drum.rotateX(Math.PI / 2);
    v.surf('plaster');
    v.add(drum, DBONE, 0, 0, 0, 0, 0, 0, 1, 1, 1, BONE);
    // the neural arch: a hoop over the canal, its feet in the top of the drum
    const C = [0, R * 0.92 + 0.95],
      hoop = [];
    for (let i = 0; i <= (far ? 2 : 4); i++) {
      const a = (i / (far ? 2 : 4)) * Math.PI;
      const end = i === 0 || i === (far ? 2 : 4);
      // (its feet carried down into the drum, so no open end shows at the drum's waist)
      hoop.push([Math.cos(a) * (end ? 1.15 : 1.3), C[1] - 0.95 + 0.1 + Math.sin(a) * 1.3 - (end ? 1.05 : 0), 0.15]);
    }
    v.add(
      sweepGeo(
        hoop,
        (t, j, m) => {
          const a = (j / m) * 6.2832;
          return [Math.cos(a) * 0.5, Math.sin(a) * 1.0];
        },
        far ? 3 : 4,
        { up: [0, 0, 1], caps: false },
      ),
      DBONE,
      0,
      0,
      0,
      0,
      0,
      0,
      1,
      1,
      1,
      BONE,
    );
    // a blade along `path`, `W` wide along Z and `H` thick, both closing toward the end (to `end` of themselves)
    const blade = (path, W, H, end, n) =>
      v.add(
        sweepGeo(
          path,
          (t, j, m) => {
            // (a lens: sharp fore and aft, round through the thickness, as these processes are)
            const a = (j / m) * 6.2832,
              k = 1 - (1 - end) * t ** 1.3;
            return [Math.cos(a) * H * 0.5 * k, Math.sin(a) * W * 0.5 * k];
          },
          n,
          { up: [0, 0, 1], caps: true },
        ),
        DBONE,
        0,
        0,
        0,
        0,
        0,
        0,
        1,
        1,
        1,
        BONE,
      );
    const top = C[1] - 0.95 + 0.1 + 1.3;
    // the spine, out of the hoop's crown, raked back
    blade(
      far
        ? [
            [0, top - 0.2, 0.15],
            [0, top + 6.2, -1.8],
          ]
        : [
            [0, top - 0.2, 0.15],
            [0, top + 3.1, -0.5],
            [0, top + 6.2, -1.8],
            [0, top + 7.1, -2.3],
          ],
      2.0,
      0.8,
      far ? 0.42 : 0.12, // (round 17, WA4: "square-cut processes": near, each runs on to a blunt point, six sides round)
      far ? 3 : 6,
    );
    // the transverse processes, out of the drum's flanks, drooping
    for (const k of [-1, 1])
      blade(
        far
          ? [
              [k * R * 0.7, 0.1, 0.2],
              [k * 5.4, -0.7, 0.5],
            ]
          : [
              [k * R * 0.7, 0.1, 0.2],
              [k * 3.6, 0.0, 0.3],
              [k * 5.4, -0.7, 0.5],
              [k * 6.2, -1.1, 0.55],
            ],
        3.2,
        0.75,
        far ? 0.4 : 0.12,
        far ? 3 : 6,
      );
    v.surf(null);
    return v.build();
  };
  const VHEAP = heapVert(false),
    VHEAPFAR = heapVert(true);
  // (`lite`: 1 or true the heaps' bone; 3 the heaps' bone from far off)
  const vert = (s, x, y, z, k = 1, ry = 0, lite = false) => s.add((lite === 3 ? VFARLITE : lite ? VLITE : VERT).clone(), [1, 1, 1], x, y, z, 0, ry, 0, k, k, k);
  // the same from far off (vertGeo, mode 2: made by the same hand)
  const vertFar = (s) => s.add(VFAR.clone(), [1, 1, 1]);
  // A RIB from the head where it meets the spine (at the top of a circle of radius 1 in the XY plane) down one side to `a1`
  // (radians round from the top): broad fore and aft and thin through, thickest at its head and thinning to the end, with a
  // slight twist of its own; `broken`: the end snapped, not tapered.
  const ribPath = (k, a1, steps, wob = 0.012) => {
    const P = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        a = Math.PI / 2 + k * a1 * t,
        r = 1 + Math.sin(t * 9.4 + k) * wob * t;
      P.push([Math.cos(a) * r, Math.sin(a) * r, Math.sin(t * 3.1) * 0.01 * k]);
    }
    return P;
  };
  const ribSide = (s, k, a1, steps, w0, w1, col2 = null) =>
    limb(
      s,
      BONE,
      ribPath(k, a1, steps),
      (t) => w0 * (1 - t) + w1 * t,
      (t) => (w0 * (1 - t) + w1 * t) * 0.62,
      [0, 0, 1],
      6,
      col2,
    );
  // One rib, as a ring of radius 1 standing in the XY plane with the bottom fifth of it missing: scale it to the animal. (A torus
  // of one thickness all round: it read as a hoop of pipe.) The two ribs of a pair, each from its head at the spine, where it
  // is knuckled, down and round to its free end. (FAR: the same curve and the same wobble in twelve lengths, five-sided, in the
  // same colours, and the knuckles. It was eight straight lengths, white all along: the curve went to a polygon.)
  const rib = (s, far) => {
    for (const k of [-1, 1]) {
      if (far)
        limb(
          s,
          BONE,
          ribPath(k, Math.PI * 0.82, 12),
          (t) => 0.062 * (1 - t) + 0.03 * t,
          (t) => (0.062 * (1 - t) + 0.03 * t) * 0.62,
          [0, 0, 1],
          5,
          DBONE,
        );
      else ribSide(s, k, Math.PI * 0.82, 22, 0.062, 0.03, DBONE);
      if (far) s.add(new SphereGeometry(0.04, 6, 4), DBONE, k * 0.03, 0.985, 0, 0, 0, 0, 1.3, 0.85, 1.35);
      else s.ball(0.04, k * 0.03, 0.985, 0, DBONE, 1.3, 0.85, 1.35, 7); // (the head, where it bore on the spine)
    }
  };
  def('rib', (s) => rib(s, false), { cast: true, far: (s) => rib(s, true) });
  // The grid's ribs: an arch of radius 1 with its feet in the ice (scale it), and lamps hung from it on chains by whoever first
  // raced here. (THE REVIEW: a torus with a ball at each foot and a glowing dot on a stick.) Two ribs meeting at the top, where
  // the spine is laid on them, thickest there and thinning to the ice; each foot frozen into a collar of drifted snow; the
  // lamps, storm lanterns with a cap, a cage and a foot, each on a chain of links from an iron ring round the bone.
  // (FAR, from 350 m: the same two ribs on the same curve in ten lengths, five-sided, in the same colours; the knuckle at the
  //  top; both feet in their collars of snow, as big as the near ones; the iron rings, each chain as one bar, the lanterns'
  //  caps and feet round the lights (the lights are drawn at any distance). It was the two ribs alone, standing on nothing.)
  const ribarch = (s, g, far) => {
    for (const k of [-1, 1]) {
      limb(
        s,
        BONE,
        ribPath(k, Math.PI / 2 + 0.04, far ? 10 : 18, 0.008),
        (t) => 0.05 - t * 0.016,
        (t) => 0.034 - t * 0.01,
        [0, 0, 1],
        far ? 5 : 6,
        DBONE,
      );
      if (far) s.add(new SphereGeometry(0.04, 6, 4), DBONE, k * 0.03, 1.0, 0, 0, 0, 0, 1.3, 0.9, 1.25);
      else s.ball(0.04, k * 0.03, 1.0, 0, DBONE, 1.3, 0.9, 1.25, 7);
      // (the two collars one drift mirrored, sunk the same: from two seeds one stood a hand higher than the other (the GPU review
      //  after round 12, of `campgate`: "one foot plate sits visibly higher than the other"))
      s.surf('snow');
      if (far) s.add(rockFarGeo(0.075, SNOW, 1.25, 0.7, 1.35, 8, 1, 0.32, ICE), [1, 1, 1], k * 1.0, -0.016, 0, 0, 0, 0, k, 1, 1);
      else s.rock(0.075, k * 1.0, -0.016, 0, SNOW, k * 1.25, 0.7, 1.35, 8, 1, 0.32, ICE);
      s.rock(0.04, k * 1.07, -0.004, 0.05, SNOW, k * 1.2, 0.6, 1, 9, 0, 0.3, ICE);
      s.surf(null);
      // (hung over the kerbs, not over the stands: at 0.85 rad out along the rib a lantern hung thirty-odd metres out, over the
      //  quay stands, and down through their striped awnings into the seats; at 1.2 it hangs eighteen metres out, between the
      //  road's edge and the front of the stands, clear of both)
      const a = k > 0 ? 1.2 : Math.PI - 1.2,
        x = Math.cos(a) * 0.968,
        y = Math.sin(a) * 0.968;
      s.surf('iron');
      if (far) {
        // (round 16, the review: the far arch's lanterns hung without their hangers: ring, chain and lantern were all under the
        //  far version's smallest size and left out. Held in now)
        s.held(() => {
          s.add(new TorusGeometry(0.026, 0.0035, 3, 8), TAR, x, y + 0.006, 0, 0, a, 0);
          // (the chain, as one bar: as wide as the near one's links (0.0095) less their gaps; at 0.0032 it was a third of that,
          //  under a pixel from the far version's 350 m, and the lantern hung on nothing)
          s.box(0.007, 0.1485, 0.007, x, y - 0.167, 0, TAR);
        });
      } else {
        s.torus(0.026, 0.0035, x, y + 0.006, 0, TAR, 0, a, 6.2832, 10);
        // (thirteen links, down to the lantern's cap: six stopped short of it, and the lantern hung in the air five metres under the
        //  last link, the arch being sixty-odd metres across)
        // (round 14, JOB 1: the thirteen links were tori of 48 triangles, 624 a chain; now the `chain` decal (DECALS v2), two
        //  cut-out quads crossed, each drawn both ways, six links down the same line to the lantern's cap, as wide as the tori were: 8 triangles)
        for (const n of [
          [1, 0, 0],
          [-1, 0, 0],
          [0, 0, 1],
          [0, 0, -1],
        ])
          s.decal('chain', 0.0095, 0.1495, x, y - 0.0935, 0, { n, rep: [1, 3], col: TAR, lift: 0.0002 });
      }
      // the lantern: a cap, a cage of four wires round the light, a foot
      const ly = y - 0.21;
      s.held(() => {
        s.add(new ConeGeometry(0.03, 0.022, far ? 4 : 6), TAR, x, ly + 0.034, 0);
        s.cyl(0.024, 0.024, 0.006, x, ly + 0.02, 0, TAR, far ? 4 : 6);
        if (!far)
          for (let i = 0; i < 4; i++) s.box(0.0028, 0.04, 0.0028, x + Math.cos(i * 1.571 + 0.78) * 0.02, ly - 0.02, Math.sin(i * 1.571 + 0.78) * 0.02, TAR);
        s.cyl(0.022, 0.018, 0.008, x, ly - 0.028, 0, TAR, far ? 4 : 6);
      });
      s.surf(null);
      if (!far) g.ball(0.016, x, ly, 0, LAMP, 1, 1.3, 1, 6);
    }
  };
  def('ribarch', (s, g) => ribarch(s, g, false), { cast: true, glowAnim: 'flicker', far: (s) => ribarch(s, null, true) });
  // (the same arch over a whalers' camp out on the floe, 20 m across (round 12, `_verge`): drawn only within 900 m, as the camp is)
  def('campgate', (s, g) => ribarch(s, g, false), { cast: true, glowAnim: 'flicker', reach: 900, far: (s) => ribarch(s, null, true) });
  def('vertebra', (s) => vert(s, 0, 0, 0), { cast: true, far: vertFar });
  // (The Colossus's own props stood here, `coleye`, `colspot`, `colknob` and `colfluke`: an eye, a flank light, a knuckle of
  //  spine and the flukes, from when the animal was put together out of placed props. It is one model built by
  //  world/Colossus.js now; nothing placed any of the four, and they were taken out on 15 December (shelved in
  //  attic/2026-12-15-dead-code.js).)
  // The head: nose to +Z, seventy metres of it, lying where it fell. (THE REVIEW: a lump, a box and a cone, with two more for
  // tusks.) The braincase, a broad low vault, rounded at the back over the two knuckles the spine hung from; the wings of bone
  // swept out over the eyes, and the sockets dark under them; the paired nostrils on the crown, where it breathed; the long
  // upper jaw, broad at the root and tapering to the snout, a groove down its middle, the teeth along both its edges; both
  // tusks, spiralled, out of the snout; the two halves of the lower jaw, bowed, fallen open on the ice either side with their
  // own rows of teeth; and the snow the wind has drifted against it.
  // (a section that is round at its corners and flat on its sides: `p` how square, `flat` how much of its underside is cut off)
  const squarish =
    (ru, rv, p = 3, flat = 0.4) =>
    (t, j, n) => {
      const a = (j / n) * 6.2832,
        c = Math.cos(a),
        sn = Math.sin(a),
        u = Math.sign(c) * Math.abs(c) ** (2 / p),
        v = Math.sign(sn) * Math.abs(sn) ** (2 / p);
      return [u * ru(t), Math.max(-flat, v) * rv(t)];
    };
  const tuskGeo = (L, r0, turns, n = 10) => {
    const P = [];
    for (let i = 0; i <= 24; i++) P.push([0, 0, (i / 24) * L]);
    return sweepGeo(
      P,
      (t, j, m) => {
        const a = (j / m) * 6.2832 + t * turns * 6.2832,
          r = r0 * (1 - t * 0.94) * (j % 2 ? 0.82 : 1);
        return [Math.cos(a) * r, Math.sin(a) * r];
      },
      n,
      { up: [0, 1, 0] },
    );
  };
  def(
    'skull',
    (s) => {
      s.surf('plaster');
      // the braincase and the root of the jaw, in one, from the back of the head to where the snout narrows
      const vault = [];
      for (let i = 0; i <= 10; i++) {
        const z = -13 + i * 3.4;
        vault.push([0, 7.2 + Math.sin((i / 10) * Math.PI) * 1.6 - i * 0.18, z]);
      }
      s.add(
        sweepGeo(
          vault,
          squarish(
            (t) => 15.5 - 6.5 * t * t - (t < 0.12 ? (0.12 - t) * 30 : 0),
            (t) => 8.8 - 4.2 * t - (t < 0.1 ? (0.1 - t) * 18 : 0),
            2.6,
            0.62,
          ),
          14,
        ),
        DBONE,
        0,
        0,
        0,
        0,
        0,
        0,
        1,
        1,
        1,
        BONE,
      );
      // the knuckles at the back that the neck bore on
      for (const k of [-1, 1]) s.ball(2.4, k * 3.6, 4.2, -13.4, BONE, 1, 1.15, 0.9, 9, DBONE);
      // the wings of bone out over the eyes, and the sockets under them
      for (const k of [-1, 1]) {
        limb(
          s,
          BONE,
          [
            [k * 11, 11.6, 9],
            [k * 16, 11.0, 10.5],
            [k * 19.5, 9.2, 11],
          ],
          (t) => 11 - t * 5,
          (t) => 2.4 - t * 1.0,
          [0, 0, 1],
          8,
          DBONE,
        );
        s.ball(3.6, k * 15.2, 7.6, 10.4, 0x2a2420, 0.7, 0.85, 1.1, 9);
        s.ball(1.6, k * 18.6, 8.6, 11.2, BONE, 1, 1.4, 1.6, 7, DBONE); // (the cheek, below the socket)
      }
      // the nostrils on the crown, and the groove forward from them
      for (const k of [-1, 1]) s.ball(1.1, k * 1.5, 11.0, 6.5, 0x2a2420, 1, 0.5, 1.9, 7);
      // the upper jaw, from the root out to the snout, with its groove
      const jaw = [];
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        jaw.push([0, 5.6 - t * 1.8 + Math.sin(t * Math.PI) * 0.9, 19 + t * 49]);
      }
      s.add(
        sweepGeo(
          jaw,
          squarish(
            (t) => 9.4 * (1 - t) + 1.6 * t,
            (t) => 3.6 * (1 - t) + 1.3 * t,
            2.4,
            0.7,
          ),
          12,
        ),
        DBONE,
        0,
        0,
        0,
        0,
        0,
        0,
        1,
        1,
        1,
        BONE,
      );
      limb(
        s,
        0x8e8270,
        jaw.map(([x, y, z], i) => [0, y + (3.6 * (1 - i / 12) + 1.3 * (i / 12)) * 0.93, z]),
        (t) => 2.0 - t * 1.4,
        0.5,
        [1, 0, 0],
        5,
        null,
      );
      // the teeth along both edges of the upper jaw, hanging, longest in the middle of the row
      for (const k of [-1, 1])
        for (let i = 0; i < 11; i++) {
          const t = 0.08 + i * 0.075,
            w = 9.4 * (1 - t) + 1.6 * t,
            y = 5.6 - t * 1.8 + Math.sin(t * Math.PI) * 0.9 - (3.6 * (1 - t) + 1.3 * t) * 0.62,
            L = 3.4 + Math.sin(t * Math.PI) * 1.8;
          s.add(new ConeGeometry(0.62, L, 6), BONE, k * (w - 0.9), y - L / 2 + 0.3, 19 + t * 49, Math.PI, 0, k * 0.12);
        }
      // the tusks, out of the snout either side, spiralled
      for (const k of [-1, 1]) s.add(tuskGeo(46, 1.55, 3.2, 10), LEVI.tusk, k * 2.6, 3.5, 60, -0.05, k * 0.09, 0);
      // the lower jaw, its two halves bowed and lying open on the ice, their teeth upward
      for (const k of [-1, 1]) {
        const md = [];
        for (let i = 0; i <= 12; i++) {
          const t = i / 12;
          md.push([k * (14 + Math.sin(t * Math.PI) * 6.5 - t * 4), 2.2 - t * 0.6, 4 + t * 60]);
        }
        s.add(
          sweepGeo(
            md,
            squarish(
              (t) => 1.9 - t * 0.8,
              (t) => 3.0 - t * 1.6,
              2.4,
              1,
            ),
            10,
          ),
          DBONE,
          0,
          0,
          0,
          0,
          0,
          0,
          1,
          1,
          1,
          BONE,
        );
        s.ball(2.6, md[0][0], 2.4, 3.2, BONE, 1, 1.25, 1.1, 8, DBONE); // (the knuckle it hinged on)
        for (let i = 1; i < 10; i++) {
          const q = md[i + 1],
            L = 2.6 + Math.sin((i / 10) * Math.PI) * 1.2;
          s.add(new ConeGeometry(0.55, L, 6), BONE, q[0] - k * 0.3, q[1] + (3.0 - (i / 12) * 1.6) * 0.95 + L / 2 - 0.2, q[2], 0, 0, k * 0.15);
        }
      }
      // the snow drifted against its windward side and into the angle of the jaw
      s.surf('snow');
      s.rock(9, -10, 0.4, -4, SNOW, 1.4, 0.32, 1.9, 51, 1, 0.3, ICE);
      s.rock(6, 8, 0.2, 22, SNOW, 1.1, 0.28, 2.2, 52, 1, 0.3, ICE);
      s.rock(5, -15, 0.2, 40, SNOW, 1, 0.26, 2.4, 53, 1, 0.3, ICE);
      s.surf(null);
    },
    { cast: true },
  );
  // Start and finish: the two halves of a jaw stood on end and leaned together, the way whalers have always made a gate, with
  // the starting lamps on a chain between them. (Scaled across to the width of the road.) (THE REVIEW: two straight cylinders
  // with cones for teeth.) Each half bowed as a jaw is, deep where it hinged and slimmer to its tip, its teeth along its inner
  // edge; each foot let into a cairn of ice blocks and banked with snow; the tips crossed at the top and lashed with rope,
  // where two lanterns hang; and the starting lights, each in an iron hood, hung under a chain that sags between them.
  def(
    'gantry',
    (s, g) => {
      for (const k of [-1, 1]) {
        const P = [];
        for (let i = 0; i <= 14; i++) {
          const t = i / 14,
            a = t * 1.0;
          P.push([k * (13.4 - t * 13.0 + Math.sin(t * Math.PI) * 1.6), -1.2 + t * 23.2, Math.sin(t * Math.PI) * 0.4]);
          void a;
        }
        limb(
          s,
          BONE,
          P,
          (t) => 3.4 - t * 2.0,
          (t) => 1.7 - t * 0.7,
          [k, 0.45, 0],
          10,
          DBONE,
        );
        // teeth along the inner edge, pointing in
        for (let i = 2; i < 12; i++) {
          const t = i / 14,
            q = P[i],
            L = 1.4 + Math.sin(t * Math.PI) * 0.5;
          s.add(new ConeGeometry(0.28, L, 6), BONE, q[0] - k * (1.5 - t * 0.8), q[1] - 0.5, q[2], 0, 0, k * (Math.PI / 2 + 0.5 - t * 0.6));
        }
        // the cairn at the foot: ice blocks round it, banked with snow
        for (let i = 0; i < 5; i++) {
          const a = i * 1.3 + k;
          s.surf('paint').rock(1.2 + (i % 2) * 0.5, k * 13.2 + Math.cos(a) * 2.0, 0.4, Math.sin(a) * 2.0, DICE, 1.2, 0.8, 1, 60 + i + k * 7, 0, 0.25, ICE);
        }
        s.surf('snow').rock(3.0, k * 13.2, 0, 0, SNOW, 1.3, 0.38, 1.2, 70 + k, 1, 0.3, ICE);
        s.surf(null);
      }
      // the lashing where the tips cross, and the two lanterns under it
      s.surf('cloth');
      for (let i = 0; i < 5; i++) s.torus(1.35 - Math.abs(i - 2) * 0.12, 0.13, 0, 20.4 + i * 0.32, 0, 0x9a8a6a, Math.PI / 2, i * 0.4, 6.2832, 10);
      s.surf(null);
      for (const z of [0.9, -0.9]) {
        s.surf('iron');
        s.box(0.05, 0.5, 0.05, 0, 21.1, z, TAR);
        s.add(new ConeGeometry(0.62, 0.4, 6), TAR, 0, 21.5, z);
        for (let i = 0; i < 4; i++) s.box(0.06, 0.9, 0.06, Math.cos(i * 1.571 + 0.78) * 0.45, 20.5, z + Math.sin(i * 1.571 + 0.78) * 0.45, TAR);
        s.cyl(0.5, 0.42, 0.14, 0, 19.98, z, TAR, 6);
        s.surf(null);
        g.ball(0.42, 0, 20.6, z, LEVI.glow, 1, 1.2, 1, 7);
      }
      // the chain, sagging from jaw to jaw, and the starting lights in their hoods along it
      s.surf('iron');
      for (let i = 0; i < 9; i++) {
        const x = -8 + i * 2,
          y = 13.6 - (1 - (x / 8) ** 2) * 2.2;
        for (let j = 0; j < 4; j++) {
          const xx = x - 1 + j * 0.5 + 0.25,
            yy = 13.6 - (1 - (xx / 8) ** 2) * 2.2 + 0.9;
          s.add(new TorusGeometry(0.2, 0.05, 4, 8), TAR, xx, yy, 0, (j % 2) * 1.571, 0, (xx / 8) * 0.5);
        }
        s.box(0.08, 0.5, 0.08, x, y + 0.45, 0, TAR);
        s.box(1.1, 0.16, 1.5, x, y + 0.36, 0, TAR); // (the hood)
        s.box(1.0, 1.3, 0.12, x, y - 1.15, 0, TAR); // (the plate the lights are on, between them)
        for (const z of [0.5, -0.5]) {
          s.box(1.06, 0.14, 0.3, x, y + 0.08, z * 1.12, TAR); // (and the visor over each)
          g.box(0.9, 1.1, 0.14, x, y - 0.6, z, [2.6, 2.4, 2.2]);
        }
      }
      s.surf(null);
    },
    { cast: true },
  );
  // THE STAND ON THE BERG (round 13, WAKE-H7: "a tall smooth pale-blue tiered blob in one flat colour .. like plastic from the
  // road"): src/world/props/bergstand.js, the models and why. Two props: the timber stand (plain material) and the berg it stands
  // on, cut into terraces (the ice material); `_stand` below puts the berg wherever it puts the stand.
  def('icestand', (s, g) => bergStand(s, g, false), { cast: true, glowAnim: 'flicker', far: (s) => bergStand(s, null, true) });
  def('bergslab', (s) => bergIce(s, false), { cast: true, mat: 'ice', far: (s) => bergIce(s, true) });
  // Where one of them breathes: a hole kept open in the floe, and the top of a head in the black water. (THE REVIEW: boxes round
  // a disc.) The water, black, and a ring of slush on it where the ice is forming again; the boss of the head breaking it,
  // the paired blowholes in their raised guard, barnacles on the crown, and the lights along the flanks under the surface.
  // The slabs it shouldered aside round the rim are ice, and drawn as ice: `blowrim`, put with every one of these.
  const headGeo = (seg) =>
    new LatheGeometry(
      [
        [0.001, -1.2],
        [2.6, -1.0],
        [3.3, -0.3],
        [3.2, 0.35],
        [2.5, 0.85],
        [1.2, 1.12],
        [0.001, 1.18],
      ].map(([r, h]) => new Vector2(r, h)),
      seg,
    );
  // (FAR, from 120 m: the same water, the same ring of slush on it (it was left out, and the hole lost its white lip), the
  //  same head on the same profile in eight sides, its guard; the slits and the barnacles left out.)
  // (THE WATER, round 13: THE GPU REVIEW after round 12, WAKE-H14: "a dark flat disc with a lump and a few bright dots in a plain
  //  rim. One colour, no water". It was a cylinder of one dark colour. Now a disc of rings coloured as water is: black-green
  //  and deep in the middle, rings of swell pushed out from the head in bands of lighter and darker, grey where the slush
  //  thickens toward the edge and white at the rim; brash ice afloat in it; the wash white round the head where it breaks
  //  the surface; its lights under the skin of the water, flattened, not standing out of it as beads.)
  // (the colours lighter than deep water is seen from above: from the road it is seen at a low angle, giving back the sky)
  // (round 14, docs/archive 4bg 'NOT DONE': "blowhole dark". Seen on the card from 16 m off: a black pit with a pale lip, the head lost
  //  in it, the swell rings and the slush gone: these are vertex colours given in sRGB and drawn in linear light, where
  //  0x1a3a46 is all but black; and the slush rings lay past r 4.4, under the slabs and the snow round the hole. Now the water
  //  gives back the lilac sky as open water does at the angles it is seen at, slate-teal, darker to the middle, the bands of
  //  swell and slush brought inside the slabs where they show, white only at the very lip. (Flat and matte, under a sun this
  //  low, a colour reads at about a third of itself: hence colours that look pale here.))
  // (round 15, "still on the dark side": the water is in its own WET material now (glossy, the sky in it at a low angle:
  //  Leviathan.js `wet`), so its body is DARK again, as open water is from above, deep blue-black in the middle with the swell
  //  in bands; grey slush thickening outward; then the WET RIM, darker and glossy where the slush meets the ice, catching the
  //  sun; and white only at the lip.)
  const WR = [
    [0, 0x203a48],
    [1.6, 0x26424f],
    [2.5, 0x2e4c5a],
    [3.0, 0x40626f],
    [3.35, 0x32525f],
    [3.7, 0x58788a],
    [4.0, 0x48687a],
    [4.3, 0xa4bcc6],
    [4.75, 0xbccfd6],
    [5.15, 0x96aeb8],
    [5.55, 0x506c7a],
    [6.0, 0x62808c],
    [6.65, 0xdce8ec],
  ];
  const waterGeo = (far) => {
    const N = far ? 12 : 28,
      R = far ? WR.filter((_, i) => i % 2 === 0 || i === WR.length - 1) : WR,
      pos = [],
      col = [],
      c = (h, j) => {
        const v = rgb3(h),
          n = far ? 1 : 0.85 + 0.3 * fbm3(Math.cos((j / N) * 6.2832) * 2, Math.sin((j / N) * 6.2832) * 2, h * 1e-6, 2);
        return [v[0] * n, v[1] * n, v[2] * n];
      };
    for (let i = 0; i + 1 < R.length; i++)
      for (let j = 0; j < N; j++) {
        const a0 = (j / N) * 6.2832,
          a1 = ((j + 1) / N) * 6.2832,
          [r0, h0] = R[i],
          [r1, h1] = R[i + 1],
          p = (r, a) => [Math.cos(a) * r, 0, Math.sin(a) * r];
        // (counter-clockwise seen from above: faces up)
        const A = p(r0, a0),
          B = p(r0, a1),
          C = p(r1, a0),
          D = p(r1, a1),
          cA = c(h0, j),
          cB = c(h0, j + 1),
          cC = c(h1, j),
          cD = c(h1, j + 1);
        if (r0 > 0) (pos.push(...A, ...B, ...D), col.push(...cA, ...cB, ...cD));
        (pos.push(...A, ...D, ...C), col.push(...cA, ...cD, ...cC));
      }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    geo.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
    geo.computeVertexNormals();
    return geo;
  };
  const blowhole = (s, g, far) => {
    // (the water's surface just over the ice it is cut in, its edge under the rim of slabs, `blowrim`)
    s.surf('paint');
    s.add(waterGeo(far), [1, 1, 1], 0, 0.04, 0);
    s.surf('snow'); // (the wash round the head, and the brash ice afloat)
    // (round 15: the head was a dome 6.6 by 8.9 m at the waterline in a hole 13 m across: from anywhere but overhead the pool was
    //  ALL head, dark hide in a white lip, and the water, the swell and the slush were under the slabs. Now it is four fifths the
    //  size and lies lower, the crown and the guard breaking the surface: open water shows all round it. Everything on it
    //  follows: the wash at its waterline, the guard, the slits, the barnacles, the lights along its flanks.)
    s.add(new TorusGeometry(3.28, 0.13, 3, far ? 10 : 22), 0xdcebef, 0.6, 0.04, 0.2, Math.PI / 2, 0, 0, 0.62, 0.84, 0.6);
    if (!far)
      for (let i = 0; i < 14; i++) {
        const a = i * 2.39 + 0.4,
          r = 4.5 + (i % 4) * 0.45;
        s.rock(0.28 + (i % 3) * 0.14, Math.cos(a) * r, 0.03, Math.sin(a) * r, i % 2 ? ICE : SNOW, 1.3, 0.22, 1, 120 + i, 0, 0.3, DICE);
      }
    s.surf('paint');
    s.add(headGeo(far ? 8 : 12), LEVI.hide, 0.6, -0.6, 0.2, 0, 0, 0, 0.8, 0.8, 1.08, LEVI.dark);
    // the guard round the blowholes, and the two slits in it
    s.add(new CylinderGeometry(0.75, 1.05, 0.42, far ? 7 : 10), LEVI.dark, 0.6, 0.4, -0.6, 0, 0, 0, 0.9, 1, 1.12);
    if (!far) for (const k of [-1, 1]) s.add(new CylinderGeometry(0.16, 0.16, 0.06, 6), 0x06090f, 0.6 + k * 0.25, 0.62, -0.6, 0, k * 0.35, 0, 1, 1, 2.9);
    s.surf(null);
    if (far) return;
    for (let i = 0; i < 5; i++) {
      const a = i * 2.2,
        r = 1.1 + (i % 3) * 0.3;
      s.rock(0.2 + (i % 2) * 0.08, 0.6 + Math.cos(a) * r, 0.3 - r * 0.12, 0.2 + Math.sin(a) * r * 1.1, LEVI.belly, 1, 0.5, 1, 80 + i, 0, 0.4, 0xffffff);
    }
    for (const k of [-1, 1]) for (let i = 0; i < 3; i++) g.ball(0.18, 0.6 + k * 2.3, 0.06, 1.4 - i * 1.25, i % 2 ? LEVI.glow2 : LEVI.glow, 1.3, 0.3, 1.3, 6);
  };
  def('blowhole', (s, g) => blowhole(s, g, false), {
    mat: 'wet', // (round 15: Leviathan.js: glossy, the sky in it; the water, the wet head and the slush are all wet)
    far: (s) => blowhole(s, null, true),
    reach: 1500,
    cell: 1000, // (big squares: each is a draw)
  });
  // The slabs round a blowhole, shouldered up and frozen where they stopped: broken floe, each a thick plate with its broken edges,
  // tipped up out of the hole, smaller pieces between them, and the snow lip the spray builds on the rim.
  // (FAR: the same eleven slabs where they are, each a slab of twelve faces in the near one's box, and the same nine drifts
  //  of the lip; the small pieces between them left out. It was six slabs, evenly spaced, and no lip.)
  const blowrim = (s, far) => {
    const r = makeRng(23);
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * 6.283 + (i % 3) * 0.13,
        d = 7.0 + (i % 4) * 0.5,
        w = 1.5 + (i % 3) * 0.45;
      const sl = [w, i % 2 ? ICE : DICE, 1.15, 0.3, 0.85, 90 + i, 0, 0.22, i % 3 ? SNOW : ICE];
      s.add(
        far ? rockFarGeo(...sl, 'slab') : new Geo().rock(sl[0], 0, 0, 0, ...sl.slice(1)).build(),
        [1, 1, 1],
        Math.cos(a) * d,
        0.75 + (i % 3) * 0.3,
        Math.sin(a) * d,
        0,
        -a + Math.PI / 2,
        0.45 + (i % 3) * 0.14,
      );
    }
    if (!far)
      for (let i = 0; i < 9; i++) {
        const a = r() * 6.283,
          d = r.range(8.5, 10.5);
        s.rock(r.range(0.4, 0.8), Math.cos(a) * d, 0.2, Math.sin(a) * d, i % 2 ? ICE : DEEP, 1, 0.6, 1, 100 + i, 0, 0.3, SNOW);
      }
    // the lip of frozen spray along the rim, in drifts, not a ring (far: each drift a low mound of ten triangles, on the same
    // spot, as long, as wide, as high and turned the same way)
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.283 + 0.3,
        R = 1.5 + (i % 3) * 0.3;
      if (far)
        s.add(
          lumpGeo(
            [
              [0, -0.25 * R],
              [R, 0],
              [0, 0.3 * R],
            ],
            5,
          ),
          SNOW,
          Math.cos(a) * 6.5,
          0.05,
          Math.sin(a) * 6.5,
          0,
          110 + i,
          0,
          1.4,
          1,
          0.8,
          ICE,
        );
      else s.rock(R, Math.cos(a) * 6.5, 0.05, Math.sin(a) * 6.5, SNOW, 1.4, 0.32, 0.8, 110 + i, 0, 0.3, ICE);
    }
  };
  def('blowrim', (s) => blowrim(s, false), {
    cast: true,
    mat: 'ice',
    far: (s) => blowrim(s, true),
    reach: 1500,
    cell: 1000, // (big squares: each is a draw)
  });
  // WHAT THE ICE GIVES BACK: the bones of one that died out on the floe, come up through the snow as the ice wears. (THE GPU
  // REVIEW after round 12, WAKE-H14: "a few blocky bone shapes on a wedge; from behind one bone lies apart from the pile". The
  // vertebrae stood upright on the snow as if put there, the ribs lay flat as bars, one of them out on the bare ice.) Now one
  // long drift, low and wind-shaped, and in it, all touching it: a run of four vertebrae still nearly in their order, the
  // first upright, the next fallen on its side, the next tipped over on its back and half under, the last only its spine and
  // a wing out of the snow; six ribs, each a long flat bow, some arching up out of the drift and going back into it (the
  // snow under the middle of the arch), some lying with their broken ends up; and a length of jaw, tapering, lying across
  // two of them. Snow piled in the lee of each bone. Bone as the spine is: pale, darker toward the snow.
  // (FAR, from 150 m: the same drift, the same four vertebrae lying the same ways (vertGeo mode 3), the same six ribs on their
  //  curves in a third of the lengths, four-sided; the jaw; the small drifts left out.)
  const bonepile = (s, far) => {
    // the drift: three long low mounds along X, one behind the other
    s.surf('snow');
    for (const [r, x, z, sx, sy, sz, sd] of [
      [4.4, -1, 0, 1.9, 0.17, 0.9, 5],
      [3.2, 4.5, 1.6, 1.5, 0.2, 0.95, 6],
      [2.8, -6.5, -1.5, 1.4, 0.16, 1.05, 7],
    ])
      if (far) rockFar(s, r, x, -0.35, z, SNOW, sx, sy, sz, sd, 1, 0.14, ICE, 'slab');
      else s.rock(r, x, -0.35, z, SNOW, sx, sy, sz, sd, 2, 0.14, ICE); // (round 17, WA4: "a pale low-poly lump (a dozen facets)": detail 2 near; the far one is unchanged)
    s.surf(null);
    // the vertebrae: [x, y, z, size, rx, ry, rz] (spine along Z in the bone: laid along X here, as the animal lay)
    // (round 16: the heaps' own vertebra, `heapVert`; and a fifth, come loose and lying tipped at the drift's end)
    const V = far ? VHEAPFAR : VHEAP;
    for (const [x, y, z, k, rx, ry, rz] of [
      [-6.2, 0.1, -0.6, 0.42, 0.12, 1.5, 0.06], // (upright, a little sunk)
      [-3.0, 0.55, 0.1, 0.4, 0.0, 1.62, 1.35], // (fallen on its side: the wing up, the spine out sideways)
      [0.3, 0.7, -0.2, 0.38, 0.0, 1.45, 2.75], // (on its back, half under)
      [3.4, -1.0, 0.4, 0.4, 0.25, 1.7, -0.35], // (deep: its spine and a wing out of the snow)
      [6.6, 0.15, -1.9, 0.34, 0.5, 0.6, -1.2], // (loose, tipped forward on its wing, the spine out over the snow)
    ])
      s.add(V.clone(), [1, 1, 1], x, y, z, rx, ry, rz, k, k, k);
    s.surf('plaster'); // (round 17, WA4: the vertebrae's bone grain on the ribs and the jaw too: pitted and stained)
    // the ribs: each a long flat bow, both its ends in the snow; [x, z, length, turn, lean, sunk]: `lean` from standing on
    // edge (0, an arch over the drift) to lying flat (1.57), `sunk` how deep its ends go
    for (const [x, z, r, ry, tip, sunk] of [
      [-4.5, 0.6, 5.5, 0.35, 0.45, 0.5],
      [-1.8, 0.9, 6.2, 0.15, 0.7, 0.6],
      [1.0, 0.8, 5.8, -0.05, 0.3, 0.45],
      [-2.4, -0.7, 5.0, 3.0, 1.3, 0.3],
      [2.2, -0.9, 6.6, 3.35, 1.42, 0.35],
      [5.6, 2.4, 4.2, 2.2, 1.48, 0.2],
    ]) {
      const P = [],
        n = far ? 4 : 10;
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        P.push([t * r * 1.25, Math.sin(t * Math.PI) * r * 0.36, 0]);
      }
      s.add(
        sweepGeo(
          P,
          (t, j, m) => {
            // (round 16: "ribs that taper": from a swollen head where it met the spine down to a quarter of that at its end)
            // (round 17, WA4: "the rib ends are cut square": near, each end rounded off to a blunt tip)
            const head = Math.max(0, 1 - t * 7) * 0.018,
              rd = far ? 1 : Math.sqrt(Math.max(0.04, 1 - Math.abs(2 * t - 1) ** 8)),
              w = r * (0.075 - t * 0.055 + head) * rd,
              h = r * (0.036 - t * 0.026 + head * 0.6) * rd,
              a = (j / m) * 6.2832;
            return [Math.cos(a) * h, Math.sin(a) * w];
          },
          far ? 4 : 6,
          { up: [0, 0, 1] },
        ),
        BONE,
        x,
        -sunk,
        z,
        tip,
        ry,
        0,
        1,
        1,
        1,
        DBONE,
      );
    }
    // the jaw: long, tapering, a little bowed, lying across the ribs with its hinge end raised on them
    {
      const P = [];
      for (let i = 0; i <= (far ? 3 : 8); i++) {
        const t = i / (far ? 3 : 8);
        P.push([-1.5 + t * 9.5, 0.75 - t * 0.9 + Math.sin(t * Math.PI) * 0.25, -2.2 + Math.sin(t * 2.6) * 0.9]);
      }
      s.add(
        // (round 16: a jaw is a tall flat bow, not a rod: narrow across, deep up and down, rounded off at the hinge (it was cut off
        //  square there, and read as a great carrot))
        sweepGeo(
          P,
          (t, j, m) => {
            const a = (j / m) * 6.2832,
              e = t < 0.14 ? 0.55 + 0.45 * Math.sin((t / 0.14) * 1.5708) : 1;
            return [Math.cos(a) * (0.3 - t * 0.17) * e, Math.sin(a) * (0.72 - t * 0.46) * e];
          },
          far ? 4 : 7,
          { up: [0, 0, 1] },
        ),
        DBONE,
        0,
        0,
        0,
        0,
        0,
        0,
        1,
        1,
        1,
        BONE,
      );
    }
    s.surf(null);
    // snow piled in the lee of the bones
    if (!far) {
      s.surf('snow');
      for (const [r, x, z, sd] of [
        [1.3, -2.6, -1.2, 12],
        [1.2, 3.6, -0.8, 14],
      ])
        s.rock(r, x, -0.15, z, SNOW, 1.6, 0.4, 0.9, sd, 1, 0.25, ICE);
      s.surf(null);
    }
  };
  def('bonepile', (s) => bonepile(s, false), {
    cast: true,
    far: (s) => bonepile(s, true),
    reach: 1200,
    cell: 1000, // (big squares: each is a draw)
  });
  def('leviathan', (s, g) => leviathan(s, g));
  // THE LEVIATHANS IN THE LEADS SWIM (`LIFE.levswim`, scenery/WakeLife.js): the same animal, its body bent in the vertex shader, each
  // copy at a time of its own: a breath (the blow, the back rolling over the surface), a sounding further on with the flukes up, and
  // back the other way. (cell: all of them one square, so one draw for the bodies and one for their lights, as the movers were.)
  def('levswim', (s, g) => leviathan(s, g), { anim: 'levswim', cell: 20000 });
  // THE FLOE BESIDE THE ROAD (round 12, WAK-3..10): pressure ridges, and the whalers' camps (src/world/props/: the models and
  // why they are there). Two ridges from two seeds, so that a wall of them laid end to end is not one slab pattern repeated.
  for (const [n, seed] of [
    ['pressridge', 7],
    ['pressridge2', 19],
  ])
    def(n, (s, g) => pressRidge(s, g, false, seed), { cast: true, mat: 'ice', far: (s) => pressRidge(s, null, true, seed), reach: 700, cell: 400 }); // (reach: past 700 m a ridge is a line of a pixel or two; cell: squares of 400 m, so that a square's reach is measured from near
  //  where its ridges are: in squares of a kilometre, those at s 2100 were drawn from the start line)
  // THE WHALERS ON THE FLOE (round 12; src/world/props/floemarks.js: the models and why they are there). Each camp is ONE prop
  // (tent, try-works, sledges, rack, its mast and dressing lines, its lamps): the first pass drew each piece as its own prop, eight
  // draws a camp. The mast's flag is its own prop (it flutters, and `flutter` moves all that is off its staff's line).
  // (reach: each camp is its own batch, drawn only within its reach of the camera: past 900 m the mast is a hair and its flag a dot)
  def('whalecamp', (s, g) => whaleCamp(s, g, false), { cast: true, glowAnim: 'flicker', reach: 900, far: (s) => whaleCamp(s, null, true) });
  def('campflag', (s) => campFlag(s), { anim: 'flutter', reach: 800, lod: false });
  def('lookout', (s, g) => lookout(s, g, false), { cast: true, glowAnim: 'flicker', reach: 1100, cell: 700, far: (s) => lookout(s, null, true) });
  def('icemark', (s) => iceMark(s, false), { anim: 'flutter', reach: 700, cell: 500, far: (s) => iceMark(s, true) });
  def('hulk', (s) => hulk(s, null, false), { cast: true, reach: 1000, far: (s) => hulk(s, null, true) });
  // (the quay gear by the grid, one prop: its pieces where the first pass stood them, 28 m apart along the road)
  {
    const Q = [-28, 1, 28, 2.5]; // (the sledge 28 m behind the try-works and a metre nearer the road, the rack 28 m ahead and 2.5 m nearer)
    // (cast: false. In view from the grid, 120 m off, and into three shadow cascades it cost the start line fifteen thousand triangles,
    //  measured on the card: its pieces sit on the snow on their own baked shade)
    def('quaygear', (s, g) => quayGear(s, g, false, ...Q), { cast: false, glowAnim: 'flicker', reach: 320, far: (s) => quayGear(s, null, true, ...Q) });
  }
  return K;
}

// The Blue Room's light at full depth: [the sun's share, the sky's share] (see `_blueDark`). Put back: [1, 1].
const BLUE_DARK = [0.1, 0.3];

export class WakeScenery extends LeviathanScenery {
  /** Far versions cast shadows only near (Monsoon.js `farShade`): bergs and floes 400 m, the rest 250 m. */
  afterScatter(reg) {
    super.afterScatter(reg);
    this._fires = softFlames(this); // (r16: the try-works' fires, soft fire, one draw: props/softflame.js)
    farShade(this, { floeberg: 400, farberg: 400, icestand: 600, bergslab: 600, quaystand: 600, pressridge: 150, pressridge2: 150 });
  }
  /** The Sound is under pack ice: no swell crosses it. */
  liquids() {
    return super.liquids().map((L) => ({ ...L, waves: false, contact: false }));
  } // (nor is anything standing in open water: it stands on the ice)
  constructor(gfx, track, sunDir, ctx) {
    super(gfx, track, sunDir, ctx);
    this.tubeTail = 14; // (the ice tube stops where the pipe starts to open out: a road this wide unrolls through the wall of it)
    this.leadW = 0.04;
    this.openAt = 0.46; // the pack in pieces: leads three times as wide, and more of the Sound open
    this.seats = { ...this.seats, icestand: [4, 28, 1.1, 1.1, -1, -2] };
    this.hoverProp = 'icestand';
    this.crowdColors = [0xd8392c, 0xf4b62a, 0xf6f4f0, 0x2a9a9a, 0xff9ec4, 0x7a4a3a];
  }
  makeProps() {
    levLife(); // (the leviathans' swim, `levswim`: scenery/WakeLife.js)
    return Object.assign(super.makeProps(), wakeProps());
  }
  /** A stand on a berg brings its berg (one material a prop: the berg is ice, the stand timber). */
  _stand(prop, x, y, z, ry) {
    super._stand(prop, x, y, z, ry);
    if (prop === 'icestand') this.sc.add('bergslab', x, y, z, ry, 1);
  }
  steps() {
    return [
      this._land,
      this._stalwart,
      this._colossus,
      this._boneyard,
      this._thin,
      this._blowholes,
      this._table,
      this._blue,
      this._packice,
      this._breach,
      this._verge,
      this._wave,
      this._tusk,
      this._sea,
      this._horizon,
    ];
  }
  // The Great Wave, for a road that is a quarter of a pipe: the wave stands on the road's raised edge and is the same curve carried
  // on, up to the vertical and over the road in a lip, with the back of it falling away outside. Built from the edge of the road
  // as it really is at each station (d: up the face from the edge; e: out over the road), so no part of it can stand in the road.
  *_wave() {
    if (spent()) yield;
    this.sc.group('wave');
    if (spent()) yield;
    const f = this.feature('The Great Wave'),
      st = [];
    // (which edge is the raised one is settled once, in the middle of the bend: where the road is still flat neither is, and a wave
    // that changed sides from one station to the next would be built across the road)
    if (spent()) yield;
    const side = (() => {
      const fr = this.frame((f.u0 + f.u1) / 2);
      return fr.r.y > 0 ? 1 : -1;
    })();
    if (spent()) yield;
    for (let u = f.u0 - 40; u <= f.u1 + 40; u += 3) {
      if (spent(SL[0])) yield;
      const fr = this.frame(u),
        kc = fr.kc || 0,
        edge = (sg) => {
          const a = sg * fr.hw;
          if (kc < 1e-5) return fr.p.clone().addScaledVector(fr.r, a);
          const rc = 1 / kc,
            ph = a * kc;
          return fr.p
            .clone()
            .addScaledVector(fr.r, rc * Math.sin(ph))
            .addScaledVector(fr.n, rc * (1 - Math.cos(ph)));
        };
      const eL = edge(-1),
        eR = edge(1),
        sg = side,
        ph = sg * fr.hw * kc,
        T = fr.r.clone().multiplyScalar(Math.cos(ph)).addScaledVector(fr.n, Math.sin(ph)).multiplyScalar(sg),
        Nn = fr.n.clone().multiplyScalar(Math.cos(ph)).addScaledVector(fr.r, -Math.sin(ph));
      const slope = Math.asin(Math.max(-1, Math.min(1, T.y))) * 57.3;
      if (slope < 14) continue; // (no wave yet: the road has not begun to stand up)
      st.push({ p: sg < 0 ? eL : eR, a: T, b: Nn, k: Math.max(0.02, smoothstep((slope - 14) / 48)), u });
    }
    if (spent()) yield;
    yield;
    const PROFILE = [
      [-30, -3],
      [-8, -2.5],
      [1.2, -1.0],
      [1.5, 0.4],
      [8, 1.2],
      [15, 4],
      [20.5, 9],
      [23.5, 15.5],
      [22, 21.5],
      [26, 13.5],
      [28.5, 3],
      [27.5, -14],
      [19, -32],
      [2, -44],
      [-30, -50],
    ];
    const g = yield* this._loftSteps(st, (i, s) =>
      PROFILE.map(([d, e], j) => {
        const n = fbm3(j * 0.7, s.u * 0.06, 2.1, 3),
          lip = j >= 7 && j <= 9,
          w = lip ? 1 : 0.55 + n * 0.3,
          kk = s.k,
          far = d > 1.5;
        const dd = far ? 1.5 + (d - 1.5) * kk : d < 0 ? d * Math.max(kk, 0.3) : d,
          ee = far ? e * kk + (j > 5 ? (n - 0.5) * 3 * kk : 0) + (lip ? Math.sin(s.u * 0.4 + j) * 1.2 * kk : 0) : e;
        return [dd, ee, w * 0.62 + (lip ? 0.36 : 0), w * 0.9 + (lip ? 0.1 : 0), w * 1.0];
      }),
    );
    if (spent()) yield;
    const m = new Mesh(g, this.iceMat);
    if (spent()) yield;
    m.castShadow = true;
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    this.group.add(m);
    if (spent()) yield;
    yield;
    for (const t of [0.2, 0.5, 0.8]) {
      if (spent(SL[1])) yield;
      const fr = this.frame(f.u0 + (f.u1 - f.u0) * t),
        s = st[Math.round(st.length * t)],
        inw = new Vector3(s.b.x, 0, s.b.z).normalize(),
        x = fr.p.x + inw.x * (fr.hw + 46),
        z = fr.p.z + inw.z * (fr.hw + 46);
      if (this.occ.free(x, z, 20, 0, 30)) this._stand('floestand', x, Math.max(this.groundAt(x, z), 0) + 1.2, z, Math.atan2(-inw.x, -inw.z));
    }
    if (spent()) yield;
    yield;
  }
  // INSIDE THE BERG THE SKY'S LIGHT IS SHUT OUT (16 December). The Blue Room runs down through the berg under a rind of ice that
  // already shades it from the sun; but the sky's own light (the environment's, which no shadow stops) lit the tube's road and
  // everything in it as brightly as the open floe: a pale, even blue-grey from end to end. The owner: "general ambient lighting
  // was jacked up without be asking for it", "lighting should feel like it has sources". So while the eye is in the tube the
  // scene's own light is turned down (`Graphics.setShade`, as the avalanche's roof does on Frostbite), coming in over the first
  // and last 48 m: what lights the tube is then its own light, the clear ice's glow (unlit, untouched), the rings, the pads
  // and the car's lamps, which switch on by the brightness the eye sees (Game.js `_dayLamp`), not by where the car is.
  // `BLUE_DARK`: [the sun's share, the sky's share] at full depth. Put back: [1, 1].
  _blueDark(camera) {
    let st = this._blueSt;
    if (st === undefined) {
      st = this._blueSt = null;
      const f = featureOf(this.track, 'The Blue Room');
      if (f) {
        st = this._blueSt = [];
        for (let u = f.u0; u <= f.u1; u += 4) {
          const fr = this.frame(u);
          st.push(fr.p.addScaledVector(fr.n, 13)); // (the tube's middle, as `_blue` builds it)
        }
      }
    }
    if (!st || !this.gfx || !this.gfx.setShade || !camera) return;
    const c = camera.position;
    let best = Infinity,
      bi = 0;
    for (let i = 0; i < st.length; i++) {
      const d = st[i].distanceToSquared(c);
      if (d < best) ((best = d), (bi = i));
    }
    // (in the tube: within its radius of its middle (13 m to the road, the ice a little further out), and how far in from a mouth)
    const inside = 1 - smoothstep(clamp((Math.sqrt(best) - 15) / 7, 0, 1)),
      deep = clamp(Math.min(bi, st.length - 1 - bi) / 6, 0, 1),
      k = inside * deep * deep * (3 - 2 * deep);
    if (Math.abs(k - (this._blueK || 0)) < 0.004 && !(k === 0 && this._blueK > 0)) return;
    this._blueK = k;
    this.gfx.setShade(1 - (1 - BLUE_DARK[0]) * k, 1 - (1 - BLUE_DARK[1]) * k);
  }
  *disposeSteps() {
    if (this._blueK > 0 && this.gfx && this.gfx.setShade) this.gfx.setShade(1, 1); // (never leave the next circuit in the berg's shade)
    this._blueK = 0;
    yield* super.disposeSteps();
  }
  // She knows you are coming. As you come in under her bow door she sounds her horn (one long, one short) and sends up everything
  // in the signal locker: nine seconds of it, over her whole length. Once a visit: she is quiet again until you have been away.
  /**
   * The leviathans in the leads (`levswim`): their breath and the water they break, from the same table as the shader's (`levState`,
   * `levPoint` in scenery/WakeLife.js), within 1600 m of the camera, with the circuit's own particles (the show's `fx`): the blow as
   * the blowholes clear, foam where the back cuts the surface, water pouring off the flukes as they stand. Also, once: each batch of
   * them is told how far its copies swim from where they were placed, so that it is not culled too soon.
   */
  /** A calf's blow (world/Creatures.js `fin`, as the blowhole clears the water in its hole): a short column of breath and spray at p,
   *  for an animal of radius r (its own units), the whale's blow (`_levTick`) at the calf's size. */
  _calfBlow(p, r) {
    const fx = this._show && this._show.fx;
    if (!fx) return;
    const R = (a, b) => a + Math.random() * (b - a),
      k = r / 4.2;
    for (let i = 0; i < 14; i++) {
      const h = R(0.1, 1);
      fx.emit(
        FOAM,
        PUFF,
        p.x + R(-0.3, 0.3) * k,
        p.y + R(0, 0.4) * k,
        p.z + R(-0.3, 0.3) * k,
        R(-0.5, 0.5),
        (3 + 7 * h) * k,
        R(-0.5, 0.5),
        R(1.0, 1.6),
        R(0.6, 1.0) * k,
        (1.4 + 1.8 * h) * k,
        0,
        2.6,
        0,
        i * 0.01,
      );
    }
    for (let i = 0; i < 16; i++) {
      const h = R(0.1, 1);
      fx.emit(
        MIST,
        PUFF,
        p.x + R(-0.5, 0.5) * k,
        p.y + R(0, 0.8) * k,
        p.z + R(-0.5, 0.5) * k,
        R(-0.8, 0.8) + h,
        (2.5 + 7 * h) * k,
        R(-0.8, 0.8),
        R(1.8, 3),
        R(0.9, 1.4) * k,
        (2.2 + 2.6 * h) * k,
        0,
        2.2,
        0,
        0.04 + i * 0.008,
      );
    }
    for (let i = 0; i < 18; i++)
      fx.emit(DROP, STREAK, p.x, p.y, p.z, R(-2.5, 2.5), R(5, 10) * k, R(-2.5, 2.5), R(0.9, 1.5), 0.14, 0.06, 9.8, 0.4, 0.04, i * 0.01);
  }
  _levTick(dt, time, camera) {
    if (!this._levs) {
      this._levs = [];
      const m = new Matrix4(),
        far = Math.max(-LEV_SPAN[0], LEV_SPAN[1], LEV.ZH - LEV.ZT) + 20;
      // (every copy from the placing's own list: a batch's lists change as copies go over to the far shape and back)
      let big = 0;
      for (const b of (this.sc && this.sc.batches && this.sc.batches.values()) || [])
        if (b.prop === 'levswim')
          for (let i = 0; i < b.mats.length; i += 16) {
            const A = b.mats,
              k = Math.hypot(A[i], A[i + 1], A[i + 2]);
            big = Math.max(big, k);
            this._levs.push({ M: m.clone().fromArray(A, i), k, lp: A[i + 12] * 0.37 + A[i + 14] * 0.71 + A[i + 13] * 0.13, e: -1, blew: false, f: 0, g: 0 });
          }
      for (const b of (this.sc && this.sc.built) || [])
        if (b.prop === 'levswim') {
          for (const im of [b.solid, b.glow, b.lo, b.lg]) if (im && im.boundingSphere) im.boundingSphere.radius += far * big;
          b.r += far * big;
        }
      // (the moment in each kind of round the blowholes come clear of the water, found once from the table)
      this._levBlow = LEV.kinds.map((K, kind) => {
        const ev = LEV.ev.find((e) => e[1] === kind);
        for (let tau = 0; tau < K.show; tau += 0.02) if (levPoint(levState(0, ev[0] + tau), ...LEV.blowhole)[1] > 0.3) return tau;
        return 1;
      });
    }
    const fx = this._show && this._show.fx;
    if (!fx || !(dt > 0) || !this._levs.length) return;
    const c = camera.position,
      p = [0, 0, 0],
      q = new Vector3(),
      r = (a, b) => a + Math.random() * (b - a),
      H = LEV.body;
    for (const w of this._levs) {
      const e = w.M.elements,
        d = Math.hypot(e[12] - c.x, e[14] - c.z);
      if (d > 1600) continue;
      const st = levState(w.lp, time),
        k = w.k;
      if (st.e !== w.e) {
        w.e = st.e;
        w.blew = false;
      }
      if (!st.vis) continue;
      // THE BLOW: a column of breath straight up from the blowholes as they clear, full height at once (the whale's, e2, from the
      // same reference), as big again as the whale's for an animal three times its length; it drifts down the wind and thins
      if (!w.blew && st.tau >= this._levBlow[st.kind]) {
        w.blew = true;
        if (st.tau < this._levBlow[st.kind] + 0.5) {
          q.fromArray(levPoint(st, ...LEV.blowhole, p)).applyMatrix4(w.M);
          const s = Math.sqrt(k / 0.3),
            y = Math.max(q.y, 0.5);
          for (let i = 0; i < 30; i++) {
            const h = r(0.05, 1);
            fx.emit(
              FOAM,
              PUFF,
              q.x + r(-0.6, 0.6) * k,
              y + r(0, 1) * k,
              q.z + r(-0.6, 0.6) * k,
              r(-0.8, 0.8),
              (5 + 14 * h) * s,
              r(-0.8, 0.8),
              r(1.5, 2.4),
              r(1.6, 2.4) * k,
              (3 + 4 * h) * k,
              0,
              2.6,
              0,
              i * 0.008,
            );
          }
          for (let i = 0; i < 40; i++) {
            const h = r(0.1, 1);
            fx.emit(
              MIST,
              PUFF,
              q.x + r(-1, 1) * k,
              y + r(0, 1.6) * k,
              q.z + r(-1, 1) * k,
              r(-1.4, 1.4) + 2 * h,
              (4 + 15 * h) * s,
              r(-1.4, 1.4) + h,
              r(2.8, 4.4),
              r(2.2, 3.2) * k,
              (5 + 6 * h + r(0, 2)) * k,
              0,
              2.2,
              0,
              0.05 + i * 0.006,
            );
          }
          for (let i = 0; i < 36; i++) fx.emit(DROP, STREAK, q.x, y, q.z, r(-4, 4), r(10, 20) * s, r(-4, 4), r(1.2, 2.0), 0.22, 0.08, 9.8, 0.4, 0.04, i * 0.01);
        }
      }
      if (d > 1000) continue;
      // FOAM where the body cuts the water, and white water thrown off what comes up through it
      w.f += dt * (d < 450 ? 50 : 14);
      while (w.f >= 1) {
        w.f -= 1;
        const i = 1 + ((Math.random() * (H.length - 1)) | 0),
          t = Math.random(),
          z = H[i][0] + (H[i - 1][0] - H[i][0]) * t,
          hw = H[i][1] + (H[i - 1][1] - H[i][1]) * t,
          hu = H[i][2] + (H[i - 1][2] - H[i][2]) * t,
          top = levPoint(st, 0, hu, z, p)[1],
          mid = levPoint(st, 0, 0, z, p)[1];
        if (top < -0.3 || mid > 1.2) continue; // (under, or standing clear of the water)
        q.fromArray(levPoint(st, (Math.random() < 0.5 ? -1 : 1) * hw * r(0.6, 1.05), 0, z, p)).applyMatrix4(w.M);
        fx.emit(FOAM, PUFF, q.x, 0.3 * k, q.z, r(-2, 2), r(0.3, 1.6), r(-2, 2), r(1.6, 3), r(1.6, 2.6) * k, r(4, 7) * k, 1.5, 1.2);
      }
      // THE FLUKES standing up on a sounding: water runs off them and falls from the trailing edge
      if (st.kind === 1) {
        w.g += dt * (d < 450 ? 70 : 24);
        while (w.g >= 1) {
          w.g -= 1;
          const t = r(-1, 1);
          q.fromArray(levPoint(st, t * 17, 0.4, -50.5 - Math.abs(t) * 4.5, p)).applyMatrix4(w.M);
          if (q.y < 1) continue;
          fx.emit(DROP, STREAK, q.x, q.y, q.z, r(-0.8, 0.8), r(-1, 0.5), r(-0.8, 0.8), r(1, 1.8), 0.2 * Math.sqrt(k), 0.07, 9.8, 0.2, 0.05);
        }
      }
    }
  }
  tick(dt, time, camera, focus) {
    super.tick(dt, time, camera, focus);
    this._levTick(dt, time, camera);
    if (this._terns) this._terns.tick(time);
    this._blueDark(camera);
    if (this._fires) this._fires.update(camera, time);
    if (this._col) this._col.tick(dt, time, focus || camera.position);
    const S = this._ship;
    if (!S || !this.fireworks) return;
    // (it starts 520 m out, as you swing round on to her: it is going on ahead of you all the way in)
    const c = focus || camera.position,
      d = Math.hypot(c.x - S.bow.x, c.z - S.bow.z);
    if (S.t < 0) {
      if (d > 900) S.armed = true;
      else if (S.armed && focus && d < 520) {
        S.t = 0;
        S.n = 0;
        S.armed = false;
        this.booms.push({ x: S.mid.x, y: S.mid.y + 30, z: S.mid.z, size: 1, horn: 1 });
      }
    } else {
      S.t += dt;
      while (S.n < 30 && S.t > 0.5 + S.n * 0.27) {
        const k = S.n++,
          al = (((k * 0.618) % 1) - 0.5) * 300,
          ac = (((k * 0.382) % 1) - 0.5) * 150,
          y = S.mid.y + 62 + ((k * 0.27) % 1) * 70,
          x = S.mid.x + S.T.x * al + S.T.z * ac,
          z = S.mid.z + S.T.z * al - S.T.x * ac;
        const col = [
          [3.4, 0.6, 1.8],
          [0.4, 2.6, 3.2],
          [3.4, 2.2, 0.5],
          [3.2, 3.0, 2.6],
          [1.0, 3.2, 1.2],
        ][k % 5];
        this.fireworks.burst(90, x, y, z, 0, 6, 0, 78, col[0], col[1], col[2], 2.0, 14, 9, 1.2);
        this.fireworks.burst(26, x, y, z, 0, 4, 0, 30, 3.2, 3.0, 2.6, 1.1, 9, 6, 1.4);
        if (k % 2 === 0) this.booms.push({ x, y, z, size: 0.6 });
      }
      if (S.t > 11) S.t = -1;
    }
    this.fireworks.update(dt);
  }
  // The Stalwart (world/Stalwart.js): 270 m of icebreaker, built to the road that goes through her, and frozen in where she stopped.
  *_stalwart() {
    if (spent()) yield;

    // (it lets the frame go every few milliseconds inside its loops: see tools/auto-yield.mjs, which put the checks in, and core/Slice.js)
    if (spent()) yield;
    this.sc.group('stalwart');
    if (spent()) yield;
    const f = this.feature('The Icebreaker'),
      um = (f.u0 + f.u1) / 2,
      m = this.frame(um),
      T = new Vector3(-m.t.x, 0, -m.t.z).normalize(),
      R = new Vector3(T.z, 0, -T.x),
      ds = this.track.ds,
      deckY = m.p.y - 1.0; // (she faces the traffic: in at her open bow, out down the slipway in her stern)
    // (the underside of the road over the deck: the lowest of it within a couple of metres, so the floor of her slot never stands through it)
    if (spent()) yield;
    const floor = (z) => {
      let lo = 1e9;
      for (const dz of [-2, 0, 2]) lo = Math.min(lo, this.frame(um - (z + dz) / ds).p.y);
      return Math.min(0, lo - 1.0 - deckY);
    };
    if (spent()) yield;
    const S = yield* buildStalwartSteps(floor, -deckY),
      M = new Matrix4().makeBasis(R, new Vector3(0, 1, 0), T).setPosition(m.p.x, deckY, m.p.z);
    if (spent()) yield;
    for (const [geo, mat, solid, cast] of [
      [S.solid, this.propMat, true, true],
      [S.glow, this.glowMat, false, false],
      [S.detail, this.propMat, true, false], // (her working inside, WAKE-G2: lit and shaded, casting no shadow)
    ]) {
      if (spent(SL[2])) yield;
      geo.applyMatrix4(M);
      geo.computeBoundingSphere();
      geo.computeBoundingBox();
      const me = decalMesh(new Mesh(geo, mat)); // (her containers carry decals: the sheet made, no shadow from them)
      me.castShadow = cast;
      me.receiveShadow = solid;
      me.matrixAutoUpdate = false;
      this.group.add(me);
    }
    if (spent()) yield;
    this.funnels = S.funnels.map((q) => new Vector3(...q).applyMatrix4(M));
    if (spent()) yield;
    this.fireworks = new Sparks(1400);
    if (spent()) yield;
    this.group.add(this.fireworks.points);
    if (spent()) yield;
    this._ship = { bow: new Vector3(0, 0, STEM).applyMatrix4(M), mid: new Vector3(0, 0, 0).applyMatrix4(M), T: T.clone(), t: -1, n: 0, armed: true };
    if (spent()) yield;
    for (let z = STERN - 6; z <= STEM + 6; z += 9) {
      if (spent(SL[17])) yield;
      for (let x = -HB - 4; x <= HB + 4; x += 9.25) {
        if (spent()) yield;
        const w = new Vector3(x, 0, z).applyMatrix4(M);
        this.occ._mark(w.x, w.z, 0, false);
        this.occ._mark(w.x, w.z, deckY + 30, false);
      }
    }
    if (spent()) yield;
    yield;
    this._buoys(f.u0 - 150, f.u0 - 62, 10);
    if (spent()) yield;
    this._buoys(f.u1 + 62, f.u1 + 140, 10);
    if (spent()) yield;
    yield;
  }

  // ── the Sound in the break-up ─────────────────────────────────────────
  // Leviathan Sound is one sheet of ice from shore to shore. Here the sheet has gone: what is left is the strip of floe the
  // road is on, floes adrift beyond it, and open water. Where the road has nothing particular to stand on (no esses on
  // the ice, no stands, no ramp) the leads go straight under it and it crosses them on its piers.
  *_land() {
    // (it lets the frame go every few milliseconds inside its loops: see tools/auto-yield.mjs, which put the checks in, and core/Slice.js)
    if (spent()) yield;
    const t = this.track,
      pts = [],
      keep = new Uint8Array(t.count);
    if (spent()) yield;
    const WIDE = { 'Breach I': 170, 'Breach II': 170, 'The Icebreaker': 170, 'Floe Sweep': 90, 'The Great Wave': 60, 'The Colossus': 230, 'The Tusks': 150 };
    for (const f of t.features) {
      if (spent(SL[3])) yield;
      const m = WIDE[f.name] ?? WIDE[roleOf(t, f)] ?? 40;
      for (let u = Math.floor(f.u0 - m); u <= f.u1 + m; u++) {
        if (spent(SL[18])) yield;
        keep[((u % t.count) + t.count) % t.count] = 1;
      }
    }
    if (spent()) yield;
    for (let u = -50; u < 150; u++) {
      if (spent(SL[19])) yield;
      keep[((u % t.count) + t.count) % t.count] = 1;
    }
    if (spent()) yield;
    for (const r of t.routes || []) {
      if (spent(SL[21])) yield;
      for (let u = Math.floor(r.uA) - 40; u <= r.uB + 40; u++) {
        if (spent(SL[20])) yield;
        keep[((u % t.count) + t.count) % t.count] = 1;
      }
    }
    if (spent()) yield;
    for (let u = 0; u < t.count; u += 3) {
      if (spent(SL[4])) yield;
      const f = this.frame(u);
      pts.push({ p: f.p, u });
    }
    if (spent()) yield;
    const near = this._nearPath(pts, 260),
      hwAt = (u) => t.halfWidth[Math.min(t.count - 1, Math.round(u))];
    // the Crevasse: the berg is split right across under the jump on top of it, sixty metres deep and blue all the way down
    if (spent()) yield;
    const cj = featureOf(t, 'The Crevasse'),
      cpts = [];
    if (spent()) yield;
    if (cj)
      for (let u = cj.u0 + 9; u <= cj.u1 - 9; u += 2) {
        if (spent(SL[22])) yield;
        cpts.push({ p: this.frame(u).p, u });
      }
    if (spent()) yield;
    const crev = cpts.length ? this._nearPath(cpts, 130) : null;
    // the Colossus: the road climbs its back, and the floe must not climb with it. Round the animal the ice stays at the level it froze at.
    if (spent()) yield;
    const cs = featureOf(t, 'The Colossus'),
      ct = featureOf(t, 'The Tusks'),
      cq = [];
    if (spent()) yield;
    if (cs && ct)
      for (let u = cs.u0 - 104; u <= ct.u1 + 6; u += 3) {
        if (spent(SL[23])) yield;
        cq.push({ p: this.frame(u).p, u });
      }
    if (spent()) yield;
    const colo = cq.length ? this._nearPath(cq, 240) : null,
      coloY = cq.length ? cq[0].p.y - 2.6 : 0;
    if (spent()) yield;
    this.shape = (x, z, h, H, n, rid) => {
      if (colo) {
        const c = colo(x, z);
        if (c && c.d < 200) h = lerp(Math.min(h, coloY + (n - 0.5) * 1.6), h, smoothstep((c.d - 130) / 70));
      }
      if (crev) {
        const c = crev(x, z);
        if (c && c.d < 120) return h - 64 * (1 - smoothstep((c.d - 96 - n * 20) / 14)) * (c.d < 96 ? 1 : 1);
      }
      if ((H > 22 && !(colo && colo(x, z))) || h < 0) return h; // the Table is a berg, and stays one; and where the old Sound was open it is still open
      const plate = Math.abs(fbm3(x * 0.0042, 3.3, z * 0.0042, 3) - 0.5),
        open = smoothstep((fbm3(x * 0.001, 8, z * 0.001, 3) - 0.47) / 0.07);
      const wet = plate < 0.03 + open * 0.3,
        sea = wet ? -8 : 1.9 + (n - 0.5) * 1.4 + rid * rid * 3 * smoothstep((plate - 0.03) / 0.03);
      const nr = near(x, z);
      if (!nr) return Math.min(sea, h + 3);
      const hw = hwAt(nr.u),
        k = smoothstep((nr.d - hw - 13) / 24);
      if (wet && !keep[Math.min(t.count - 1, Math.round(nr.u))]) return lerp(-8, sea, 0); // a lead, and the road goes over it
      return lerp(h, Math.min(sea, h), k); // (never higher than the old Sound stood: the Great Wave leans out over thin ice, and nothing may come up under it)
    };
    if (spent()) yield;
    yield* super._land();
  }
  // ── the Colossus ──────────────────────────────────────────────────────
  *_colossus() {
    const sp = featureOf(this.track, 'The Colossus'),
      tk = featureOf(this.track, 'The Tusks');
    if (spent()) yield;
    if (!sp || !tk) return;
    if (spent()) yield;
    this.sc.group('colossus');
    if (spent()) yield;
    this._col = yield* buildColossus(this, sp, tk); // (world/Colossus.js: it lies through the piers, mostly beside the road, and it is awake)
    if (spent()) yield;
    yield;
    this._hover(sp.u0 - 40, 1, 60, 14);
    if (spent()) yield;
    this._hover(sp.u1 - 30, -1, 60, 14);
    if (spent()) yield;
    yield;
  }
  // ── 1 · the Boneyard ──────────────────────────────────────────────────
  *_boneyard() {
    if (spent()) yield;

    const sc = this.sc.group('boneyard'),
      rng = makeRng(12);
    if (spent()) yield;
    this._gantry();
    if (spent()) yield;
    for (let u = 10; u < 124; u += 26) {
      if (spent(SL[24])) yield;
      for (const side of [1, -1]) {
        if (spent()) yield;
        if (side < 0 && u > 34 && u < 90) continue;
        const f = this.frame(u),
          x = f.p.x + f.r.x * side * (f.hw + 11),
          z = f.p.z + f.r.z * side * (f.hw + 11);
        this._stand('quaystand', x, this.groundAt(x, z), z, Math.atan2(-f.r.x * side, -f.r.z * side));
      }
    }
    // THE WHALERS' QUAY (round 12, WAK-10: "quay furniture, whalers' gear" below the bar): where the stands leave a gap on the
    // left, the whalers' own gear is drawn up by the road: freight sledges, racks of harpoons and lances, a try-works with its
    // fire in, the tubs of line. (src/world/props/whalers.js.) Square to the road, on the ice as drawn, clear of all else.
    {
      // (one prop now, `quaygear`: the three pieces where the first pass stood them, each spot checked as it was)
      let ok = true,
        y0 = 0;
      for (const [u, d] of [
        [50, 9],
        [64, 10],
        [78, 7.5],
      ]) {
        if (spent()) yield;
        const f = this.frame(u),
          x = f.p.x - f.r.x * (f.hw + d),
          z = f.p.z - f.r.z * (f.hw + d),
          y = this.meshGround(x, z, -1e9);
        const why = y < 0.5 || y > f.p.y ? 'ground' : this.roadNear(x, y - 1, y + 5, z, 3.5) ? 'road' : this.sc.anyNear(x, z, 3.5) ? 'taken' : ''; // (not occ.free: its cells are coarser than the 9 m to the kerb)
        if (why) ok = false;
        if (u === 64) y0 = y;
      }
      if (ok) {
        const f = this.frame(64);
        this.sc.add('quaygear', f.p.x - f.r.x * (f.hw + 10), y0 - 0.05, f.p.z - f.r.z * (f.hw + 10), Math.atan2(f.r.x, f.r.z), 1);
      }
    }
    if (spent()) yield;
    yield;
    // the ribs: over the road and over the stands, feet in the ice either side; and the spine they hang from
    const R = 54,
      at = [];
    let y0 = 1e9;
    for (let u = 4; u <= 126; u += 11) {
      if (spent(SL[5])) yield;
      const f = this.frame(u);
      at.push(f);
      for (const k of [-1, 1]) {
        if (spent(SL[25])) yield;
        y0 = Math.min(y0, this.groundAt(f.p.x + f.r.x * k * R, f.p.z + f.r.z * k * R, -9), f.p.y - 3);
      }
    }
    if (spent()) yield;
    y0 = Math.max(y0, -4) - 1.5;
    if (spent()) yield;
    for (const [i, f] of at.entries()) {
      if (spent(SL[6])) yield;
      const k = 1 - (Math.abs(i - (at.length - 1) / 2) / at.length) * 0.5;
      sc.addBasis('ribarch', f.p.x, y0, f.p.z, f.r, UP, f.t, R, R * k + (1 - k) * R * 0.6, R);
    }
    if (spent()) yield;
    // (a spine is one bone against the next. These were put one every fourteen metres, a row of bones in the air between
    //  the arches; the neck and the tail of the great one below were the same. The review of 11 December: each is as long
    //  as the gap to the next now, so the spine hangs together, and hangs from the ribs.)
    for (let u = 2; u <= 128; u += 5.74 / this.track.ds) {
      if (spent(SL[7])) yield;
      const f = this.frame(u),
        i = (u - 4) / 11,
        k = 1 - (Math.abs(i - (at.length - 1) / 2) / at.length) * 0.5;
      sc.addBasis('vertebra', f.p.x, y0 + R * (k + (1 - k) * 0.6) + 1.6, f.p.z, f.r, UP, f.t, 1, 1, 1);
    }
    if (spent()) yield;
    yield;
    const yard = this._around(this.land, 0, -100, 360, 360);
    if (spent()) yield;
    yield* this._strewSteps(yard, rng, 60, 'bonepile', { min: 2, max: 14, r: 7, slopeMax: 4, sc: [0.8, 2.2] });
    if (spent()) yield;
    yield;
    yield* this._seals(yard, rng, 70, { min: 2, max: 14, r: 2, slopeMax: 3, sc: [0.9, 1.7] });
    if (spent()) yield;
    yield;
  }
  // ── 2 · Thin Ice ──────────────────────────────────────────────────────
  *_thin() {
    this.sc.group('thin');
    if (spent()) yield;
    const f = this.feature('The Slipway');
    if (spent()) yield;
    this._buoys(f.u0 - 30, f.u1 + 20);
    if (spent()) yield;
    this._hover(f.u0 + 30, -1, 30, 8);
    if (spent()) yield;
    this._hover(f.u1 - 30, 1, 30, 8);
    if (spent()) yield;
    yield;
  }
  // Blowholes strewn, each with its rim of shouldered ice (`blowrim`: the ice material, which a prop of water and hide cannot have)
  *_breathers(reg, rng, n, o) {
    const sc = this.sc,
      add = sc.add;
    // (no two holes with their rims in each other: the clash audit found pairs a metre apart, one drawn through the other)
    const holes = this._holes || (this._holes = []);
    sc.add = (p, ...a) => {
      if (p === 'blowhole') {
        const [x, , z, , s = 1] = a;
        if (holes.some((h) => Math.hypot(h[0] - x, h[1] - z) < (h[2] + s) * 10.5)) return undefined;
        // (nor where a seal is already lying: the clash audit found three seals in the rims of slabs. A seal hauls out BESIDE
        //  its hole, on the floe, not in the broken ice round it)
        if (this._sealIn(x, z, s * 10.5 + 5.5)) return undefined;
        holes.push([x, z, s]);
        add.call(sc, 'blowrim', ...a);
      }
      return add.call(sc, p, ...a);
    };
    try {
      // (and the whole of it on the floe AS DRAWN: the land is flat between corners eleven metres apart, and at the edge of the
      //  ice that is a slope down into the sea; one hole stood out over the water there, its rim of slabs on the sea)
      // (and with open sky over it: every hole breathes a plume twenty metres up, and the road may not pass over that
      //  anywhere near, at any height: the sky audit of 12 December)
      const on = (x, z) =>
        !this.occ.roadOver(x, z, 24, this.meshGround(x, z, -1e9) + 2) &&
        [
          [0, 0],
          [10, 0],
          [-10, 0],
          [0, 10],
          [0, -10],
          [7, 7],
          [-7, -7],
          [7, -7],
          [-7, 7],
        ].every(([a, b]) => this.meshGround(x + a, z + b, -1e9) > 0.9);
      return yield* this._strewSteps(reg, rng, n, 'blowhole', { ...o, where: on });
    } finally {
      sc.add = add;
    }
  }
  /** Is a seal lying within r of (x, z)? (`_breathers`) */
  _sealIn(x, z, r) {
    for (const b of this.sc.batches.values())
      if (b.prop === 'seal') for (let i = 0; i < b.mats.length; i += 16) if ((b.mats[i + 12] - x) ** 2 + (b.mats[i + 14] - z) ** 2 < r * r) return true;
    return false;
  }
  /** Seals strewn on the floe, each well clear of the slabs round any hole already opened (a seal lies beside one, not in it). */
  *_seals(reg, rng, n, o) {
    const holes = this._holes || (this._holes = []);
    return yield* this._strewSteps(reg, rng, n, 'seal', { ...o, where: (x, z) => !holes.some((h) => Math.hypot(h[0] - x, h[1] - z) < h[2] * 10.5 + 5.5) });
  }
  // ── 3 · the Blowholes ─────────────────────────────────────────────────
  *_blowholes() {
    this.sc.group('blowholes');
    if (spent()) yield;
    const rng = makeRng(32),
      f = this.feature('Geyser Flats'),
      c = this.feat('Geyser Flats', 0.6),
      reg = this._around(this.land, c.p.x, c.p.z, 320, 300);
    if (spent()) yield;
    yield* this._breathers(reg, rng, 70, { min: 2, max: 16, r: 11, slopeMax: 4, sc: [0.8, 1.6] }); // (r: the rim of slabs reaches 10.5 m out: two holes nearer than that had their rims in each other)
    if (spent()) yield;
    yield;
    yield* this._strewSteps(reg, rng, 40, 'bonepile', { min: 2, max: 16, r: 6, slopeMax: 4, sc: [0.6, 1.4] });
    if (spent()) yield;
    yield;
    this._hover(f.u0 + 20, 1, 30, 9);
    if (spent()) yield;
    this._hover(f.u1 + 20, -1, 30, 9);
    if (spent()) yield;
    yield;
  }
  // ── 4 · the Table, and what it carries ────────────────────────────────
  *_table() {
    if (spent()) yield;

    const sc = this.sc.group('table'),
      rng = makeRng(42),
      l = this.feature('Lighthouse Loop');
    // the loop: where it is, how big, and how much room the road takes up either side of it
    if (spent()) yield;
    const f0 = this.frame(l.u0),
      A = new Vector3(f0.r.x, 0, f0.r.z).normalize(),
      T = new Vector3(f0.t.x, 0, f0.t.z).normalize(),
      C = new Vector3();
    if (spent()) yield;
    let top = -1e9,
      bot = 1e9,
      n = 0;
    for (let u = l.u0; u <= l.u1; u += 2) {
      if (spent(SL[8])) yield;
      const f = this.frame(u);
      C.add(f.p);
      n++;
      top = Math.max(top, f.p.y);
      bot = Math.min(bot, f.p.y);
    }
    if (spent()) yield;
    C.multiplyScalar(1 / n);
    if (spent()) yield;
    C.y = (top + bot) / 2;
    if (spent()) yield;
    let lo = 1e9,
      hi = -1e9;
    for (let u = l.u0 - 70; u <= l.u1 + 70; u += 2) {
      if (spent(SL[9])) yield;
      const f = this.frame(u),
        d = (f.p.x - C.x) * A.x + (f.p.z - C.z) * A.z;
      lo = Math.min(lo, d - f.hw);
      hi = Math.max(hi, d + f.hw);
    }
    if (spent()) yield;
    const R = (top - bot) / 2 + 21,
      sY = C.y + R + 2.4,
      N = 6,
      GAP = 17,
      ends = { lo: lo - 15 - (N - 1) * GAP, hi: hi + 15 + (N - 1) * GAP },
      P = (d, y) => new Vector3(C.x + A.x * d, y, C.z + A.z * d);
    if (spent()) yield;
    for (let i = 0; i < N; i++) {
      if (spent(SL[26])) yield;
      for (const sd of [1, -1]) {
        if (spent()) yield;
        const d = sd > 0 ? hi + 15 + i * GAP : lo - 15 - i * GAP,
          k = 1 - (i / N) ** 2 * 0.16,
          p = P(d, C.y + R * (1 - k));
        sc.addBasis('rib', p.x, p.y, p.z, T, UP, A, R * k, R * k, R * k);
      }
    }
    if (spent()) yield;
    yield;
    // the spine along the top of them; the neck coming down to the head at one end, and the tail to the ice at the other
    // (from end to end in a whole number of bones, each a little less far from the next than it is long, so that the first and
    //  the last are where the neck and the tail take over: they were put every 6.4 m from one end, and the other end fell
    //  anywhere, and the tail's first bone was put on top of the spine's last)
    const nS = Math.ceil((ends.hi - ends.lo + 12) / 6.15),
      stS = (ends.hi - ends.lo + 12) / nS;
    for (let j = 0; j <= nS; j++) {
      if (spent(SL[10])) yield;
      const p = P(ends.lo - 6 + j * stS, sY);
      sc.addBasis('vertebra', p.x, p.y, p.z, T, UP, A, 1.25, 1.25, 1.1);
    }
    if (spent()) yield;
    const gy = (d) => {
      const p = P(d, 0);
      return this.groundAt(p.x, p.z, -9);
    };
    if (spent()) yield;
    // (a run of spine along a curve: bone after bone, each a little less far from the last than the two of them are long, so
    //  that they bear on each other, each turned to lie along the curve where it is. The first is one bone on from the end of
    //  the spine along the top, not on top of its last one; and the curve is walked in steps fine enough that a bone is not
    //  put down a step late, a hand's breadth clear of the one before: the review of 12 December found gaps all down the tail)
    const run = (at, size) => {
      const N2 = 4000,
        q = new Vector3(),
        Zb = new Vector3(),
        Yb = new Vector3();
      let last = at(0),
        need = 3.19 + 2.9 * size(0)[2] - 0.25,
        went = 0;
      for (let i = 1; i <= N2; i++) {
        const s = i / N2,
          p = at(s);
        went += p.distanceTo(last);
        if (went >= need) {
          const k = size(s),
            a = at(Math.max(0, s - 0.004)),
            b = at(Math.min(1, s + 0.004));
          q.copy(b).sub(a);
          const along = q.x * A.x + q.z * A.z,
            sg = along < 0 ? -1 : 1,
            len = Math.hypot(along, q.y) || 1,
            c = Math.abs(along) / len,
            n = (q.y / len) * sg;
          Zb.copy(A).multiplyScalar(c).addScaledVector(UP, n);
          Yb.copy(UP).multiplyScalar(c).addScaledVector(A, -n);
          sc.addBasis('vertebra', p.x, p.y, p.z, T, Yb, Zb, k[0], k[1], k[2]);
          went = 0;
          need = 5.8 * k[2] * 0.96;
        }
        last = p;
      }
    };
    run(
      (s) => {
        const d = ends.hi + 6 + s * 92,
          g = Math.max(gy(d), bot - 6);
        return P(d, sY - (sY - g - 16) * s * s);
      },
      () => [1.2, 1.2, 1.0],
    );
    if (spent()) yield;
    {
      const d = ends.hi + 104,
        p = P(d, Math.max(gy(d), gy(d + 60), bot - 6) - 1.5);
      sc.addBasis('skull', p.x, p.y, p.z, T.clone().negate(), UP, A, 1.15, 1.15, 1.15);
    }
    if (spent()) yield;
    run(
      (s) => {
        // (the tail, down to the ice and lying on it at the end)
        const d = ends.lo - 6 - s * 150,
          g = Math.max(gy(d), bot - 6),
          k = 1.2 - s * 0.8;
        return P(d, sY - (sY - g - 1.5 * k) * s * s * (3 - 2 * s)); // (level where it leaves the spine, level where it lies on the ice)
      },
      (s) => {
        const k = 1.2 - s * 0.8;
        return [k, k, k];
      },
    );
    if (spent()) yield;
    yield;
    const c = this.feat('Crevasse Field', 0.5),
      reg = this._around(this.land, c.p.x, c.p.z, 340, 340);
    if (spent()) yield;
    yield* this._strewSteps(reg, rng, 90, 'hummock', { min: 40, r: 5, slopeMax: 12, sc: [1, 2.6] });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(reg, rng, 30, 'bonepile', { min: 60, r: 7, slopeMax: 6, sc: [1, 2.4] });
    if (spent()) yield;
    yield;
    this._hover(this.featU('Crevasse Field', 0.4), -1, 30, 9);
    if (spent()) yield;
    yield;
  }
  // ── 6 · the Pack ──────────────────────────────────────────────────────
  *_packice() {
    if (spent()) yield;

    this.sc.group('packice');
    if (spent()) yield;
    const rng = makeRng(57),
      f = this.feature('The Pack');
    if (spent()) yield;
    for (let u = f.u0 - 30; u < f.u1 + 30; u += 9) {
      if (spent(SL[27])) yield;
      for (const side of [1, -1]) {
        if (spent()) yield;
        const fr = this.frame(u),
          d = fr.hw + 9 + rng() * 16,
          x = fr.p.x + fr.r.x * side * d,
          z = fr.p.z + fr.r.z * side * d,
          y = this.groundAt(x, z);
        if (y > 0 && rng() < 0.6 && this.occ.free(x, z, 7, y, y + 16)) {
          const pr = rng() < 0.3 ? 'floeberg' : 'hummock',
            a = rng() * 6.283,
            k = rng.range(0.9, 2);
          if (pr !== 'floeberg' || (this._bergFits(x, y - 0.6, z, k) && this.occ.free(x, z, 9.5 * k, y, y + 16))) this.sc.add(pr, x, y - 0.6, z, a, k);
        }
      }
    }
    if (spent()) yield;
    yield;
    this._hover(f.u0 - 10, 1, 34, 9);
    if (spent()) yield;
    this._hover(f.u1 + 10, -1, 34, 9);
    if (spent()) yield;
    this._hover((f.u0 + f.u1) / 2, -1, 36, 10);
    if (spent()) yield;
    yield;
  }
  /** Does a berg of scale `s` stood at x, y, z have the floe under the whole of its foot (none of it out over a drop, none of it buried in a rise)? */
  _bergFits(x, y, z, s) {
    for (let j = 0; j < 10; j++) {
      const a = (j / 10) * 6.2832,
        R = 9.5 * s,
        h = this.meshGround(x + Math.cos(a) * R, z + Math.sin(a) * R, -1e9);
      if (h < y - 1.2 * s || h > y + 3 * s) return false; // (its foot is sunk 1.5 of its own metres, and narrower than its body)
    }
    return true;
  }
  // ── 7 · Breach Bay ────────────────────────────────────────────────────
  *_breach() {
    if (spent()) yield;
    this.sc.group('breach');
    if (spent()) yield;
    for (const [n, k] of [
      ['Breach I', 0],
      ['Breach II', 1],
    ]) {
      if (spent(SL[13])) yield;
      const f = this.feature(n);
      this._buoys(f.u0 - 90, f.u0, 10);
      this._buoys(f.u1, f.u1 + 80, 10);
      this._hover(f.u0 - 30, k ? 1 : -1, 34, 10);
      this._hover(f.u1 + 40, k ? -1 : 1, 34, 10);
      yield;
    }
  }
  // ── the floe beside the road (round 12) ───────────────────────────────
  // The fault list (issues/wake.md) found the floe beside the raised road bare along most of the lap: s 240-480 (WAK-7),
  // 2040-2580 (WAK-8, 5), 3060-3300 (WAK-6), 3720-4260 (WAK-3), 4320-5700 (WAK-4, "the longest empty stretch"), and the banks
  // of the corkscrew and the Berg Ramp (WAK-9). What the ice itself puts there: PRESSURE RIDGES, walls of slabs shoved up where
  // two floes were driven together, wandering across the floe at a slant to the road, two to four lengths end to end, with
  // rafted hummocks at their feet. And now and then a WHALERS' CAMP on a flat of the floe within sight of the road: the tent,
  // the try-works, the sledges, a rack of harpoons, and what is left of the catch. All of it on the floe as drawn (never over
  // a lead, never on the road's embankment), clear of the road, of each other and of what is already there.
  *_verge() {
    if (spent()) yield;
    this.sc.group('verge');
    if (spent()) yield;
    const t = this.track,
      sc = this.sc,
      rng = makeRng(77),
      ds = t.ds,
      // (in samples, u = s / ds: the stretches the list names; the corkscrew and the ramp's banks last)
      RUNS = [
        // (s 240-480, WAK-7, is dressed further down this method, at '5b': in full view from the grid, it has its own budget)
        [2040, 2600],
        [3060, 3320],
        [3720, 4270],
        [4320, 5740],
        [5760, 7140],
      ].map(([a, b]) => [a / ds, b / ds]),
      floe = (x, z) => {
        const h = this.meshGround(x, z, -1e9);
        return h > 0.9 && h < 7 ? h : null;
      },
      // the whole of a thing of half-length `hl` (along its own X) and half-width `hw2` (along its Z), turned `a`, on the floe and
      // level enough
      fits = (x, z, a, hl, hw2, rise = 1.4) => {
        const c = Math.cos(a),
          sn = Math.sin(a);
        let lo = Infinity,
          hi = -Infinity;
        for (const [p, q] of [
          [0, 0],
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
          [0.5, 1],
          [-0.5, -1],
          [0.5, -1],
          [-0.5, 1],
          [1, 1],
          [-1, -1],
          [1, -1],
          [-1, 1],
        ]) {
          const h = floe(x + c * p * hl + sn * q * hw2, z - sn * p * hl + c * q * hw2);
          if (h === null) return null;
          lo = Math.min(lo, h);
          hi = Math.max(hi, h);
        }
        return hi - lo > rise ? null : lo;
      },
      clear = (x, z, r, y, h) => this.occ.free(x, z, r, y, y + h) && !this.roadNear(x, y - 2, y + h + 30, z, r + 6) && !sc.anyNear(x, z, r),
      // (a place `d` out from the road's edge on `side`, at sample u)
      out = (u, side, d) => {
        const f = this.frame(u),
          x = f.p.x + f.r.x * side * (f.hw + d),
          z = f.p.z + f.r.z * side * (f.hw + d);
        return { f, x, z, face: Math.atan2(-f.r.x * side, -f.r.z * side), yaw: Math.atan2(f.t.x, f.t.z) };
      },
      // (the wind over the Sound, for the flags: all of them fly the same way)
      WIND = 2.2;
    let camps = 0,
      bergs = 0,
      ridges = 0,
      towers = 0,
      hulks = 0;
    // THE DRIVER'S EYE. The road stands on its bank some nine metres over the floe, and from the seat (a metre over the road) the
    // bank hides the floe out to a hundred metres or more: the floe is a thin band under the horizon, and only what stands well
    // over the ROAD's own height shows (looked at on the card: ridges of eight metres forty metres out, and poles of nine, did not
    // show at all). So what dresses these stretches is either ON the bank, near (the edge poles), or TALL: the camps' masts
    // (sixteen metres, their flags to twenty) and the bone arch over each camp's way out, lookout towers (sixteen to eighteen),
    // the crushed hulks (frames seven, foremast twelve), the bergs (sixteen to twenty-four); the ridges, hummocks and the camps'
    // gear are what is seen from further off, where the bank no longer hides the floe, and from the jumps and the drone.
    // 1 · camps, about one in every 330 m, on alternate sides, 38-60 m out on a flat, the tent's door and the arch to the road
    let lastCamp = -1e9,
      campSide = 1;
    for (const [u0, u1] of RUNS)
      for (let u = u0 + 60 / ds; u < u1 - 30 / ds; u += 30 / ds) {
        if (spent(SL[13])) yield;
        if (u - lastCamp < 330 / ds) continue;
        for (const side of [campSide, -campSide]) {
          const { x, z, face } = out(u, side, rng.range(38, 60)),
            y = fits(x, z, face, 14, 15, 0.6);
          if (y === null || !clear(x, z, 19, y, 14)) continue;
          const c = Math.cos(face),
            sn = Math.sin(face),
            at = (a, b) => [x + sn * b + c * a, z + c * b - sn * a]; // (a across, b toward the road)
          // (each camp its own batch, so that each is drawn only within its own `reach` of the camera, not all of them wherever
          //  one is in range: they are too few to be cut into squares)
          sc.group('camp' + camps);
          sc.add('whalecamp', x, y - 0.06, z, face, 1);
          const [mx, mz] = at(-2.5, -7.5);
          sc.add('campflag', mx, y - 0.06, mz, WIND, 1);
          const [bx, bz] = at(10.5, -5),
            by = floe(bx, bz);
          if (by !== null) sc.add('bonepile', bx, by - 0.2, bz, face + 1.1, 1);
          // the arch of two ribs over the way out (as the whalers raised the jaw gate over the grid), 20 m across, its feet in
          // collars of snow: only where both feet are on the floe at the camp's level
          const [ax, az] = at(0, 19.5),
            [l1, l2] = at(-10, 19.5),
            [r1, r2] = at(10, 19.5),
            hl = floe(l1, l2),
            hr = floe(r1, r2);
          if (hl !== null && hr !== null && Math.abs(hl - y) < 0.9 && Math.abs(hr - y) < 0.9 && !this.roadNear(ax, y - 2, y + 40, az, 12))
            sc.add('campgate', ax, Math.min(hl, hr) - 0.1, az, face, 10);
          sc.group('verge');
          lastCamp = u;
          campSide = -side;
          camps++;
          break;
        }
      }
    // 2 · lookout towers, about one in every 185 m, on alternate sides, 36-75 m out (nearer is the road's bank): where the whalers
    //     watch the leads
    let towSide = -1;
    for (const [u0, u1] of RUNS)
      for (let u = u0 + rng.range(40, 120) / ds; u < u1; u += rng.range(150, 220) / ds) {
        if (spent(SL[13])) yield;
        for (const side of [towSide, -towSide]) {
          const { x, z, face } = out(u, side, rng.range(36, 75)),
            y = fits(x, z, face, 5.5, 5.5, 0.7);
          if (y === null || !clear(x, z, 7, y, 15)) continue;
          // (each its own batch, drawn only within its reach: four or five of them in one batch were drawn whole from anywhere)
          sc.group('tower' + towers);
          sc.add('lookout', x, y - 0.05, z, face + rng.range(-0.3, 0.3), rng.range(1.15, 1.3)); // (the bigger ones: sixteen to eighteen metres)
          sc.group('verge');
          towers++;
          towSide = -side;
          break;
        }
      }
    // 3 · the hulks: three, one in the Pack's long bare run (WAK-3), one on Thin Ice (WAK-4), one by the Narrows (WAK-5), lying
    //     side-on to the road
    for (const [s0, s1] of [
      [3760, 4250],
      [4900, 5680],
      [2200, 2600],
    ])
      search: for (let u = s0 / ds; u < s1 / ds; u += 25 / ds) {
        if (spent(SL[13])) yield;
        for (const side of [1, -1]) {
          const { x, z, face } = out(u, side, rng.range(50, 95)),
            yaw = face + Math.PI / 2 + rng.range(-0.35, 0.35),
            y = fits(x, z, yaw, 7.5, 17, 0.8);
          if (y === null || !clear(x, z, 18, y, 13)) continue;
          sc.group('hulk' + hulks);
          sc.add('hulk', x, y - 0.1, z, yaw, 1);
          sc.group('verge');
          hulks++;
          break search;
        }
      }
    // 3b · (round 13, WAK-R1: s 3900 and 4450 still read empty from the seat, and the whole run 2040-7140 is sky over a thin white
    //     band) GROUNDED BERGS NEAR THE ROAD: blocks of old ice frozen into the pack, big enough (twenty-five to thirty-five metres
    //     tall) to stand over the road's bank and its wall, as near as their own foot allows (the bank is seven metres, then the
    //     floe), about one in every 120 m, on alternate sides: from the seat these are what the pack is, the masses passing either
    //     side over the crests of the rollers. Cheap (460 triangles, the Sound's own batch `sea`, cut into squares, far versions).
    {
      let side = 1;
      for (const [u0, u1] of RUNS)
        for (let u = u0 + rng.range(20, 70) / ds; u < u1; u += rng.range(95, 145) / ds) {
          if (spent(SL[13])) yield;
          for (const sd of [side, -side]) {
            const f = this.frame(u),
              k0 = rng.range(1.8, 2.5);
            let done = false;
            // (the road keeps a clear corridor in Occupancy some thirty metres past its edge: so the nearest a berg's middle can be is
            //  its own half-width past that; tried twice as near and once further)
            for (const [k, o] of [
              [k0, 26],
              [k0 * 0.8, 24],
              [k0, 40],
            ]) {
              const d = f.hw + 9.5 * k + o + rng.range(0, 10),
                x = f.p.x + f.r.x * sd * d,
                z = f.p.z + f.r.z * sd * d,
                y = floe(x, z);
              if (y === null || !this._bergFits(x, y, z, k) || !clear(x, z, 9.5 * k, y, 14 * k)) continue;
              sc.group('sea');
              sc.add('floeberg', x, y, z, rng() * 6.283, k);
              sc.group('verge');
              bergs++;
              done = true;
              break;
            }
            if (done) {
              side = -sd;
              break;
            }
          }
        }
    }
    // 3c · (round 13, WAKE-H10: "s 1140-1260, 9180-9420, 10080-10200: flat snow and dark road only, nothing near the road", the
    //     bare stretches outside the runs: before the Great Wave, on the run in to the Stalwart, on the causeway past her bow)
    //     Bergs as in 3b where the floe takes them; where the road runs between open leads, bergs ADRIFT in the lead, the same
    //     blocks at the waterline with the whole of their foot over deep water (the pack is in pieces here: it is the week the
    //     ice goes out). About one in every 55 m, alternate sides, as near as the road's corridor lets them.
    const RUNS2 = [
      [1140, 1260],
      [9180, 9420],
      [10080, 10200],
    ].map(([a, b]) => [a / ds, b / ds]);
    {
      const rng = makeRng(131); // (its own: drawing from the verge's would move every ridge and mark placed after it)
      const deep = (x, z, R) => {
        for (let j = 0; j < 12; j++) {
          const a = (j / 12) * 6.2832;
          if (this.meshGround(x + Math.cos(a) * R, z + Math.sin(a) * R, -1e9) > -3) return false;
        }
        return this.meshGround(x, z, -1e9) < -3;
      };
      let side = 1;
      for (const [u0, u1] of RUNS2)
        for (let u = u0 + rng.range(5, 25) / ds; u < u1 + 20 / ds; u += rng.range(45, 65) / ds) {
          if (spent(SL[13])) yield;
          let done = false;
          for (const sd of [side, -side]) {
            const f = this.frame(u),
              k0 = rng.range(2.1, 2.9); // (twenty-five to thirty-five metres: to stand over the road's bank from the seat)
            for (const [k, o] of [
              [k0, 24],
              [k0 * 0.8, 22],
              [k0, 40],
              [k0 * 0.75, 60],
              [k0, 85],
            ]) {
              const d = f.hw + 9.5 * k + o + rng.range(0, 8),
                x = f.p.x + f.r.x * sd * d,
                z = f.p.z + f.r.z * sd * d,
                y = floe(x, z);
              let at = null;
              if (y !== null && this._bergFits(x, y, z, k) && clear(x, z, 9.5 * k, y, 14 * k)) at = y;
              else if (y === null && deep(x, z, 10.5 * k) && clear(x, z, 9.5 * k, 0, 14 * k)) at = 0.1; // (adrift: the waterline)
              if (at === null) continue;
              sc.group('sea');
              sc.add('floeberg', x, at, z, rng() * 6.283, k);
              sc.group('verge');
              bergs++;
              done = true;
              break;
            }
            if (done) {
              side = -sd;
              break;
            }
          }
        }
    }
    // 3d · (round 14, docs/archive 4bg 'NOT DONE': "s 1200-1250 sparse (place what belongs, intentionally)". Measured on the card: from
    //     the landing (s 1150) the road comes down a ramp twenty to thirty metres over an OPEN LEAD, water out to thirty metres
    //     either side, the floe beyond, and reaches the floe at s 1230; the road's corridor in Occupancy keeps any berg seventy
    //     metres off, and the two that 3c placed (97 and 125 m out) stand on the floe twenty-five metres under the deck, below the
    //     seat's eye. What belongs at an open lead in the Sound, and is seen from a ramp looking down on it: a WHALE surfacing in
    //     the lead beside the ramp (the circuit's own creature; it swims and blows: see below), and the
    //     two great bergs aground at the lead's edge, tall enough to stand over the deck.)
    {
      const at3d = (s, side, o) => {
        const f = this.frame(s / ds);
        return { f, x: f.p.x + f.r.x * side * (f.hw + o), z: f.p.z + f.r.z * side * (f.hw + o), yaw: Math.atan2(f.t.x, f.t.z) };
      };
      // two GREAT BERGS framing the ramp's foot, one each side, aground at the lead's edge: from the seat the deck is thirty metres
      // wide and hides everything under its own level, so what dresses this stretch must stand well over the deck, as the Great
      // Wave ahead does: blocks of fifty metres (k 3.4-3.8), as near as the road's corridor lets them (seventy to a hundred
      // metres out), on the floe or adrift in the lead
      // (measured on the card: the seat looks down the ramp toward the Great Wave, which fills the right of the frame; what stands
      //  beside the ramp is out of the frame by the time the car is on it. So the left one stands AHEAD, along the ramp's line
      //  from s 1230, 240-320 m on and a hundred-odd metres left, in the frame the whole way down; the right one beside the foot
      //  of the ramp, seen from the jump and the landing)
      const fr = this.frame(1230 / ds),
        cands = [];
      for (const L of [280, 240, 320])
        for (const D of [110, 140, 80]) cands.push([-1, 3.6, fr.p.x + fr.t.x * L - fr.r.x * (fr.hw + D), fr.p.z + fr.t.z * L - fr.r.z * (fr.hw + D)]);
      for (const o of [30, 38, 46, 54, 62, 70, 78]) {
        const { x, z } = at3d(1262, 1, 9.5 * 3.4 + o);
        cands.push([1, 3.4, x, z]);
      }
      const done3d = { [-1]: false, [1]: false };
      for (const [side, k, x, z] of cands) {
        if (done3d[side]) continue;
        const y = this.meshGround(x, z, -1e9);
        let yb = null;
        if (y > 0.9 && y < 7 && this._bergFits(x, y, z, k)) yb = y;
        else if (y < -3) {
          // (adrift, or aground at the lead's edge: its foot at the waterline, and no floe round it higher than its foot is sunk)
          let ok = true;
          for (let j = 0; ok && j < 10; j++) ok = this.meshGround(x + Math.cos(j * 0.628) * 9.5 * k, z + Math.sin(j * 0.628) * 9.5 * k, -1e9) < 0.1 + 2 * k;
          if (ok) yb = 0.1;
        }
        if (
          yb === null ||
          !this.occ.free(x, z, 9.5 * k, yb, yb + 14 * k) ||
          this.roadNear(x, yb - 2, yb + 14 * k + 30, z, 9.5 * k + 6) ||
          sc.anyNear(x, z, 9.5 * k)
        )
          continue;
        sc.group('sea');
        sc.add('floeberg', x, yb, z, side * 1.3 + x * 0.01, k);
        sc.group('verge');
        bergs++;
        done3d[side] = true;
      }
      // THE WHALE IN THE LEAD (`whaleback`: it swims, `WHALE` in Leviathan.js): it comes up along a line of its own, a breath and
      // then a sounding with its flukes up, turns under water and comes back the other way, some eighty metres of lead at this size.
      // So the line is laid along the lead left of the ramp, and every place on it where any of the whale comes up must be open,
      // deep water: no floe, nothing placed (the bergs above), no road or pier within eight metres of it from the sea to the deck.
      // The nearest such line to where the ramp comes down over the lead (s 1196, which the seat looks down on) is taken.
      {
        const ok = (px, pz) =>
          this.meshGround(px, pz, -1e9) < -5 && this.occ.free(px, pz, 3, -4, 8) && !this.roadNear(px, -40, 60, pz, 8) && !sc.anyNear(px, pz, 6);
        let put = false;
        // (measured: the lead is open on this side from about s 1050 to s 1210, twenty to thirty-five metres off the deck's edge; a line
        //  centred near s 1166 runs from under the landing to where the ramp meets the floe)
        for (const ds3 of [-30, -20, -40, -50, -60, -70, -80, -90, -100])
          for (const o of [21, 25, 17, 29]) {
            if (put) break;
            for (const turn of [0, 0.12, -0.12]) {
              const { x, z, yaw } = at3d(1196 + ds3, -1, o);
              if (!this._whaleFits(x, z, yaw + turn, 0.72, ok)) continue;
              sc.add('whaleback', x, 0, z, yaw + turn, 0.72);
              put = true;
              break;
            }
          }
      }
    }
    // 4 · the ice marks: a pole with a pennant every 70 m or so each side, 38-60 m out from the road's edge (where the bank has
    //     come down to the floe), staggered
    let marks = 0;
    for (const [u0, u1] of RUNS)
      for (const side of [1, -1])
        for (let u = u0 + (side > 0 ? 20 : 55) / ds; u < u1; u += rng.range(60, 80) / ds) {
          if (spent(SL[13])) yield;
          const { x, z } = out(u, side, rng.range(38, 60)),
            y = floe(x, z);
          if (y === null || y > 4.5 || !clear(x, z, 2, y, 10)) continue;
          sc.add('icemark', x, y - 0.1, z, WIND, rng.range(0.9, 1.1));
          marks++;
        }
    // 5 · the bank's edge poles: the same pole, smaller, every 45 m or so each side, on the road's bank 3-7 m out from
    //     its edge, where the bank begins to fall to the floe: the ice road marked as ice roads are, a pole and a rag of pennant
    //     (from the seat these are what is seen near: the floe itself is under the bank's edge)
    let poles = 0;
    for (const [u0, u1] of RUNS)
      for (const side of [1, -1])
        for (let u = u0 + (side > 0 ? 10 : 32) / ds; u < u1; u += rng.range(40, 50) / ds) {
          if (spent(SL[13])) yield;
          const { f, x, z } = out(u, side, rng.range(3, 7)),
            y = this.meshGround(x, z, -1e9);
          if (y < f.p.y - 4.5 || y > f.p.y + 0.2 || y < 1) continue;
          if (this.roadNear(x, y - 1, y + 5, z, 2) || sc.anyNear(x, z, 3)) continue;
          // (long enough that its pennant flies three to four metres over the road, however far the bank has fallen under it: the
          //  bank falls four metres in the first seven, and a pole of four and a half showed only its truck over the edge)
          sc.add('icemark', x, y - 0.05, z, WIND, Math.min(0.95, Math.max(0.45, (f.p.y + rng.range(3, 4) - y) / 9.1)));
          poles++;
        }
    // (and along the bare stretches of 3c, from their own draw, so that nothing placed after this moves)
    {
      const rp = makeRng(133);
      for (const [u0, u1] of RUNS2)
        for (const side of [1, -1])
          for (let u = u0 + (side > 0 ? 10 : 32) / ds; u < u1; u += rp.range(40, 50) / ds) {
            if (spent(SL[13])) yield;
            const { f, x, z } = out(u, side, rp.range(3, 7)),
              y = this.meshGround(x, z, -1e9);
            if (y < f.p.y - 4.5 || y > f.p.y + 0.2 || y < 1) continue;
            if (this.roadNear(x, y - 1, y + 5, z, 2) || sc.anyNear(x, z, 3)) continue;
            // (long enough that its pennant flies three to four metres over the road, however far the bank has fallen under it: the
            //  bank falls four metres in the first seven, and a pole of four and a half showed only its truck over the edge)
            sc.add('icemark', x, y - 0.05, z, WIND, Math.min(0.95, Math.max(0.45, (f.p.y + rp.range(3, 4) - y) / 9.1)));
            poles++;
          }
    }
    // 5b · s 240-480 (WAK-7), in full view from the grid: a few large things rather than many small (the start line's budget, measured
    //      on the card): two or three bergs, in with the Sound's own (`sea`, already drawn from the grid, so no new batch), and the
    //      bank's edge poles on to the first bend
    {
      const W7 = [240 / ds, 480 / ds];
      for (const side of [1, -1])
        for (let u = W7[0] + (side > 0 ? 6 : 28) / ds; u < W7[1]; u += 45 / ds) {
          const { f, x, z } = out(u, side, rng.range(3, 7)),
            y = this.meshGround(x, z, -1e9);
          if (y < f.p.y - 4.5 || y > f.p.y + 0.2 || y < 1) continue;
          if (this.roadNear(x, y - 1, y + 5, z, 2) || sc.anyNear(x, z, 3)) continue;
          sc.add('icemark', x, y - 0.05, z, WIND, Math.min(0.95, Math.max(0.45, (f.p.y + rng.range(3, 4) - y) / 9.1)));
          poles++;
        }
      let n7 = 0;
      for (let u = W7[0]; u < W7[1] && n7 < 3; u += 40 / ds)
        for (const side of [1, -1]) {
          if (n7 >= 3) break;
          const { x, z } = out(u, side, rng.range(60, 120)),
            y = floe(x, z),
            k = rng.range(1.3, 1.9);
          if (y === null || !this._bergFits(x, y, z, k) || !clear(x, z, 11 * k, y, 14 * k)) continue;
          sc.group('sea');
          sc.add('floeberg', x, y, z, rng() * 6.283, k);
          sc.group('verge');
          bergs++;
          n7++;
        }
    }
    // 6 · bergs, ridges and hummocks between
    for (const [u0, u1] of RUNS)
      for (let u = u0; u < u1; u += 70 / ds) {
        if (spent(SL[13])) yield;
        for (const side of [1, -1]) {
          if (spent()) yield;
          const f = this.frame(u + rng.range(-8, 8) / ds),
            yaw = Math.atan2(f.t.x, f.t.z);
          // a berg, 40-130 m out (a block of the floe heaved up and frozen in: eleven to twenty metres)
          if (rng() < 0.55) {
            const d = f.hw + rng.range(35, 120),
              x = f.p.x + f.r.x * side * d + rng.range(-20, 20),
              z = f.p.z + f.r.z * side * d + rng.range(-20, 20),
              y = floe(x, z),
              k0 = rng.range(1.4, 2.2);
            if (y !== null)
              for (const k of [k0, k0 * 0.75, k0 * 0.55])
                if (this._bergFits(x, y, z, k) && clear(x, z, 11 * k, y, 14 * k)) {
                  // (in with the Sound's own bergs, `sea`: two hundred of them, cut into squares with far versions; on their own, a
                  //  score of these were one batch of near ones, drawn from the start line)
                  sc.group('sea');
                  sc.add('floeberg', x, y, z, rng() * 6.283, k);
                  sc.group('verge');
                  bergs++;
                  break;
                }
          }
          // a pressure ridge: two to four lengths end to end, at a slant to the road, starting 30-150 m out; the nearer the bigger
          // (big ridges throw up sails of seven or eight metres: those near the road are the ones that show over its bank)
          if (rng() < 0.55) {
            const n = 2 + Math.floor(rng() * 3),
              d0 = rng.range(30, 150),
              s0 = d0 < 80 ? rng.range(2.3, 3.0) : rng.range(1.6, 2.3),
              a = yaw + rng.range(-0.75, 0.75) + (rng() < 0.5 ? 0 : Math.PI),
              dx = Math.sin(a),
              dz = Math.cos(a),
              d = f.hw + d0;
            let x = f.p.x + f.r.x * side * d,
              z = f.p.z + f.r.z * side * d;
            for (let k = 0; k < n; k++) {
              if (spent()) yield;
              const sk = s0 * rng.range(0.85, 1.15),
                wob = rng.range(-0.18, 0.18),
                // (the ridge's own X runs along its length: Scatter turns it by `ry` about the upright, so X goes to (cos, -sin))
                ry = a - Math.PI / 2 + wob,
                y = fits(x, z, ry, 12.5 * sk, 4.5 * sk, 2.2);
              if (y === null || !clear(x, z, 12 * sk, y, 4 * sk)) break;
              // (the ridges of each stretch a batch of their own: a score of them strung over five kilometres as one batch, too few
              //  to be cut into squares, was drawn whole from the start line)
              sc.group('ridges' + Math.round(u0));
              sc.add(rng() < 0.5 ? 'pressridge' : 'pressridge2', x, y - 0.15, z, ry, sk);
              sc.group('verge');
              ridges++;
              // and rafted hummocks at its foot, now and then
              if (rng() < 0.4) {
                const o = (rng() < 0.5 ? 1 : -1) * rng.range(7, 10) * sk,
                  hx = x + dz * o,
                  hz = z - dx * o,
                  hy = floe(hx, hz);
                if (hy !== null && clear(hx, hz, 5, hy, 3)) sc.add('hummock', hx, hy, hz, rng() * 6.283, rng.range(0.7, 1.2));
              }
              x += dx * 23 * sk;
              z += dz * 23 * sk;
            }
          }
          // (round 13, WAK-R5: the loose hummocks 26-60 m out that stood here, two to four in every other 70 m, were under the road's
          //  bank from the seat and showed only from the drone: cut; the hummocks at the ridges' feet stay)
        }
      }
    this.stats.verge = { ridges, bergs, camps, towers, hulks, marks, poles };
    if (spent()) yield;
    yield;
  }
  // ── everywhere else ───────────────────────────────────────────────────
  *_sea() {
    // (it lets the frame go every few milliseconds inside its loops: see tools/auto-yield.mjs, which put the checks in, and core/Slice.js)
    if (spent()) yield;
    this.sc.group('sea');
    if (spent()) yield;
    const rng = makeRng(92),
      L = this.land;
    if (spent()) yield;
    yield* this._strewSteps(L, rng, 500, 'hummock', { min: 1.5, r: 5, slopeMax: 9, sc: [0.8, 2.4] });
    if (spent()) yield;
    yield;
    // (a berg frozen into the floe stands on the floe: its whole foot, out to its own size, on ice no lower than its base and
    //  not much higher. The bury audit of 12 December found bergs of forty metres across stood on the brink of a floe's edge,
    //  half their body out over the drop and showing through the face below. The same places are drawn from `rng`; only those
    //  that do not fit are let go.)
    {
      const sc = this.sc,
        add = sc.add,
        fit = (pr, x, y, z, ry, s = 1, ...r) => {
          // (a berg too big for its floe is a smaller berg there, down to half the size; then none)
          for (const k of [1, 0.75, 0.55]) if (this._bergFits(x, y, z, s * k)) return add.call(sc, pr, x, y, z, ry, s * k, ...r);
          return undefined;
        },
        g = this._strewSteps(L, rng, 300, 'floeberg', { min: 1.5, r: 10, height: 16, slopeMax: 10, sc: [0.6, 2.8] });
      for (;;) {
        sc.add = fit;
        let r;
        try {
          r = g.next();
        } finally {
          sc.add = add;
        }
        if (r.done) break;
        yield r.value;
      }
    }
    if (spent()) yield;
    yield;
    yield* this._seals(L, rng, 300, { min: 1.5, max: 8, r: 2, slopeMax: 3, sc: [0.9, 1.7] });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(L, rng, 110, 'bonepile', { min: 1.5, max: 14, r: 7, slopeMax: 4, sc: [0.7, 2] });
    if (spent()) yield;
    yield;
    yield* this._breathers(L, rng, 90, { min: 1.5, max: 10, r: 11, slopeMax: 3, sc: [0.8, 1.5] });
    if (spent()) yield;
    yield;
    // the ones in the leads: each has a stretch of open water it rolls along, comes up in, breathes, and goes down again
    this.rollers = [];
    const t = this.track,
      water = (x, z) => L.heightAt(x, z) < -6 && !this.roadNear(x, -30, 60, z, 16);
    if (spent()) yield;
    for (let tries = 0; tries < 900 && this.rollers.length < 16 * this.density; tries++) {
      if (spent(SL[14])) yield;
      const f = this.frame(rng() * t.count),
        side = rng() < 0.5 ? 1 : -1,
        d = f.hw + rng.range(40, 230),
        a = rng() * 6.283,
        x = f.p.x + f.r.x * side * d,
        z = f.p.z + f.r.z * side * d,
        dx = Math.sin(a),
        dz = Math.cos(a),
        sc = rng.range(0.55, 0.9),
        // (THE WHOLE ANIMAL is over open water wherever any of it comes up: the motion audit of 12 December found them coming up
        //  through the floe. Since they swim (`LEV`, scenery/WakeLife.js) that is worked out from the swim itself: `LEV_SPAN` is how
        //  far along its line and to either side any part of it breaks the surface on any of its rounds, flippers and flukes and all.
        //  All of that, scaled, and a margin, has to be water.)
        u0 = LEV_SPAN[0] * sc - 6,
        u1 = LEV_SPAN[1] * sc + 6,
        l0 = LEV_SPAN[2] * sc - 4,
        l1 = LEV_SPAN[3] * sc + 4;
      let ok = true;
      for (let s = u0; s <= u1 + 0.1 && ok; s += (u1 - u0) / Math.ceil((u1 - u0) / 10)) {
        if (spent(SL[28])) yield;
        for (const l of [l0, (l0 + l1) / 2, l1]) if (ok) ok = water(x + dx * s + dz * l, z + dz * s - dx * l);
      }
      if (!ok || this.rollers.some((r) => (r.x - x) ** 2 + (r.z - z) ** 2 < 150 * 150)) continue;
      this.rollers.push({ x, z, dx, dz, a, sc });
      this.sc.add('levswim', x, 0, z, a, sc);
      // (it is not a prop of the sea's chart, so without this the swell heaves through its back as it rolls: the water lies flat
      //  along the whole of its line. SceneryBase._seaChart)
      const calm = this.seaCalm || (this.seaCalm = []),
        lm = (l0 + l1) / 2,
        half = (l1 - l0) / 2;
      for (let s = u0; s <= u1 + 1; s += (u1 - u0) / 8) calm.push([x + dx * s + dz * lm, z + dz * s - dx * lm, half]);
    }
    if (spent()) yield;
    yield;
  }

  // The break-up is weather: snow coming across on the wind (Frostbite Peaks' two layers of it), and haze enough that the far
  // side of the Sound is not as sharp as the near.
  *skyLife() {
    if (spent()) yield;
    this._weather({ count: 2400, box: 150, color: [1.5, 1.6, 1.8], size: 0.55, vel: [5, -9, 2], sway: 2.2, alpha: 0.8, seed: 3, streak: 0.017 });
    if (spent()) yield;
    this._weather({ count: 1300, box: 520, color: [1.2, 1.3, 1.5], size: 1.3, vel: [9, -6, 3], sway: 6, alpha: 0.45, seed: 4, streak: 0.017 });
    // diamond dust in the low sun
    if (spent()) yield;
    this._weather({
      count: 700,
      box: 200,
      color: [3.0, 2.0, 2.2],
      size: 0.2,
      vel: [1.2, -0.8, 0.6],
      sway: 3,
      additive: true,
      twinkle: 0.9,
      seed: 5,
      skyMask: true,
    }); // (skyMask: not over the moon: Sky.js)
    // breath: off every blowhole, off every back in the open water, and the Stalwart's two funnels
    if (spent()) yield;
    this.vents = this._emitters('blowhole', [0.6, 0.9, -0.6]); // (round 15: the head lies lower, its guard's top at 0.65)
    if (spent()) yield;
    this._smoke(this.vents, {
      per: 4,
      color: [1.0, 0.9, 0.94],
      rise: 22,
      spread: 2.6,
      size: 6,
      life: 3.6,
      wind: [2.5, 1.2],
      alpha: 0.5,
      grow: 1.8,
      range: 1600,
      seed: 3,
    });
    // (the whales' blow is no longer a fountain that never stops: it goes up at the moment each one's blowholes clear the water,
    //  from Leviathan.js `_whaleTick`)
    if (spent()) yield;
    if (this.funnels)
      this._smoke(this.funnels, { per: 12, color: [0.2, 0.18, 0.22], rise: 60, spread: 8, size: 15, life: 9, wind: [9, 4], alpha: 0.55, grow: 2.2, seed: 8 });
    if (spent()) yield;
    // (the leviathans in the leads are no longer movers: they swim in the shader, `levswim`, and breathe from `_levTick`)
    // terns, working the wind over the leads. (THE MOTION AUDIT OF 12 DECEMBER: each flew a circle at one height, and the
    // circles crossed the Table, ninety metres of berg, and the spine of the skeleton on it: terns went through the ice and
    // through the bones. Each now keeps a height worked out once round its whole circle from what is under it (Monsoon.js
    // `airPlan`, the macaws' answer to the same thing): it climbs ahead of the berg and comes down after it.)
    if (spent()) yield;
    const air = yield* airPlan(this),
      terns = [];
    for (let i = 0; i < 14; i++) {
      if (spent(SL[16])) yield;
      const R = 90 + i * 24,
        sp = 0.2 - i * 0.008,
        ph = i * 1.7,
        y = 50 + (i % 5) * 14,
        c = this.frame(40 + i * 280).p,
        reach = 10, // (a wing reaching 6.8 out, at 1.4 times: and the bird leans into its turn)
        n = 96,
        H = new Float32Array(n);
      for (let j = 0; j < n; j++) {
        if (j % 32 === 31 && spent()) yield;
        const a = (j / n) * 6.2832;
        H[j] = Math.max(y, air.top(c.x + Math.cos(a) * R, c.z + Math.sin(a) * R, reach) + reach + 8 + 3); // (and room for its rise and fall of 8 m)
      }
      easeRing(H, (6.2832 * R) / n, 0.3);
      terns.push({ c, R, sp, ph, H });
    }
    // (one instanced draw for the fourteen, each with its own beat, glides and hovers: scenery/WakeTerns.js)
    this._terns = buildTerns(this, terns);
  }
}

/** This world, as the game knows it: what it starts from, and what it changes. (A file in this folder that exports WORLD is a world.) */
export const WORLD = {
  ...LEVIATHAN,
  Scenery: WakeScenery,
  // (pipeFill: the Blue Room's road is dark, as the owner asked on 14 December: 0.03 then, 0 since 16 December, when the light
  //  topped up there was the last of a fill under the tube's own lights. See `_blueDark` for the rest of the light in the tube.)
  look: { ...LEVIATHAN.look, packIce: true, pipeFill: 0 },
  districts: [
    { id: 'boneyard', name: 'The Boneyard', blurb: 'The grid is under its ribs. It was here before the ice was.', anchor: null, lead: 0 },
    { id: 'thin', name: 'Thin Ice', blurb: 'A hand of sea ice, and esses. The buoys are a suggestion.', anchor: 'Thin Ice', lead: 60 },
    { id: 'blowholes', name: 'The Blowholes', blurb: 'They breathe through the floe here. Every breath is a roller.', anchor: 'The Blowholes', lead: 70 },
    { id: 'table', name: 'The Table', blurb: 'Up the ramp onto the great berg, and round inside what it carries.', anchor: 'Berg Ramp', lead: 90 },
    { id: 'blue', name: 'The Blue Room', blurb: 'Down through the berg, in a tube of clear ice.', anchor: 'The Blue Room', lead: 130 },
    { id: 'pack', name: 'The Pack', blurb: 'Open floe. The ridges stay where they are. The fins do not.', anchor: 'The Pack', lead: 90 },
    { id: 'breach', name: 'Breach Bay', blurb: 'Two hops over open water. You are not the only thing jumping.', anchor: 'Breach I', lead: 300 },
    { id: 'wave', name: 'The Great Wave', blurb: 'It froze as it broke. Ride the inside of the curl.', anchor: 'The Great Wave', lead: 60 },
    { id: 'tusk', name: 'The Tusks', blurb: 'Round the open lead, then twice round between spires of twisted ice.', anchor: 'Floe Sweep', lead: 90 },
    {
      id: 'stalwart',
      name: 'The Stalwart',
      blurb: 'Frozen in since autumn with her bow door up. In at the bow, out at the stern.',
      anchor: 'The Icebreaker',
      lead: 190,
    },
  ],
  labels: [
    'Sounding the ice',
    'Breaking up the Sound',
    'Putting the Colossus to sleep',
    'Raising the Boneyard',
    'Thinning the ice',
    'Opening the blowholes',
    'Laying out the old one',
    'Polishing the Blue Room',
    'Shoving up the Pack',
    'Clearing Breach Bay',
    'Freezing the Great Wave',
    'Twisting the Tusks',
    'Wedging the Stalwart',
    'Calling the leviathans',
    'Lighting the horizon',
  ],
};
