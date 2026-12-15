// A kit: the props a circuit's routes, gaps and open stretches are dressed with, named in its `meta.theme.extras.kit`. One file, found by the
// build (tools/registry.mjs); delete the file and the kit is gone, and a circuit that still asks for it gets the bare minimum.
// Kessra, the canyon town: obsidian, rose plaster, old iron, clay, cloth in amber and teal; light from embers and lava glass
import { BufferGeometry, BufferAttribute, TorusGeometry, BoxGeometry, ConeGeometry, CylinderGeometry, Matrix4, Mesh, Quaternion, Vector3 } from 'three';
import { tubeGeo } from '../ShowTools.js';
import { crabsSetup } from '../Crabs.js';
import { CREATURE, creaturesSetup } from '../Creatures.js';
import { propKit } from '../SceneryBase.js';
import { Geo, withLod } from '../Geo.js';
import { Sparks } from '../../render/Particles.js';
import { TrackFrame } from '../../track/Track.js';
import { TF, UP, lean } from '../KitTools.js';

/** How this kit's pieces behave: `pier` the two colours of what a route stands on, `hoop` how its hoops turn and burst ('ember', 'frost', 'fire', 'warp' or plain),
 * `spout` the colour of what its vents throw up and whether that is `hot`, `coilDrop` how far its coils hang below the road. */
export const traits = { pier: [0x4a3a52, 0xd9b8a8] };

export function props(def0) {
  // (a far version this kit makes by itself keeps its shape: the same builder with only the small parts left out, its round
  //  parts not halved nor its rocks coarsened: see `keepShape` in scenery/Narrows.js)
  const def = (name, fn, opts) => def0(name, (s, g) => (s.lod && !s.far ? withLod(null, () => fn(s, g)) : fn(s, g)), opts);
  const CLAY = 0xb9735a,
    DCLAY = 0x8a4f40,
    PLASTER = 0xd9b8a8,
    IRON = 0x3a3040,
    OBS = 0x241c2c,
    HIDE = 0x6a5578,
    DHIDE = 0x4a3a58,
    AMBER = 0xffb347,
    TEAL = 0x2aa6a0,
    EMB = [3.5, 0.72, 0.07],
    HOT = [3.6, 2.6, 0.9];
  const ring = (g) => {
    g.torus(1.0, 0.014, 0, 0.03, 0, EMB, Math.PI / 2, 0, 6.2832, 36);
  };
  const urn = (s, r, h, x, y, z) => {
    s.cyl(r * 0.62, r * 0.42, h * 0.3, x, y, z, DCLAY, 9);
    s.cyl(r, r * 0.62, h * 0.4, x, y + h * 0.3, z, CLAY, 9);
    s.cyl(r * 0.5, r, h * 0.22, x, y + h * 0.7, z, CLAY, 9);
    s.cyl(r * 0.6, r * 0.5, h * 0.08, x, y + h * 0.92, z, DCLAY, 9);
  };
  def(
    'x_cistern',
    (s, g) => {
      // where the square comes for water: three great urns on a plinth under a shade, a lamp of lava glass. Radius 1
      // (what each part is made of, said outright: a plastered plinth with a coping of black glass, fired-clay urns (plaster: the
      //  nearest surface to a jar's skin), iron posts, a cloth shade. The kit's default for this world is rock.)
      s.surf('plaster');
      s.cyl(1.0, 1.06, 0.14, 0, 0, 0, PLASTER, 10);
      s.surf(null);
      s.cyl(0.92, 1.0, 0.06, 0, 0.14, 0, OBS, 10);
      urn(s, 0.36, 1.1, -0.36, 0.2, 0.16);
      urn(s, 0.3, 0.9, 0.36, 0.2, 0.26);
      urn(s, 0.42, 1.3, 0.06, 0.2, -0.42);
      for (const [x, z] of [
        [-0.8, -0.72],
        [0.8, -0.72],
        [-0.8, 0.72],
        [0.8, 0.72],
      ])
        s.cyl(0.035, 0.045, 2.0, x, 0.14, z, IRON, 5);
      s.surf('cloth');
      s.add(new BoxGeometry(1.86, 0.03, 1.7, 2, 1, 2), AMBER, 0, 2.2, 0, 0.1, 0, 0.07);
      s.add(new BoxGeometry(1.2, 0.03, 0.8), TEAL, 0.5, 2.36, -0.6, -0.12, 0.3, 0);
      s.surf(null);
      s.cyl(0.012, 0.012, 0.5, 0.74, 1.66, 0.66, IRON, 4);
      g.box(0.16, 0.22, 0.16, 0.74, 1.46, 0.66, HOT);
      ring(g);
    },
    { cast: true, glowAnim: 'flicker' },
  );
  def(
    'x_drake',
    (s, g) => {
      // a water drake: low, six-legged, patient, with the town's water slung either side of it. Radius 1, head at +X
      // (its hide is smooth, 'paint' the nearest surface to a skin; the saddle cloth is cloth)
      s.surf('paint');
      s.add(new Geo().ball(1, 0, 0, 0, HIDE, 0.92, 0.3, 0.42, 9, DHIDE).build(), [1, 1, 1], 0, 0.42, 0);
      s.add(new Geo().ball(1, 0, 0, 0, HIDE, 0.3, 0.17, 0.2, 7, DHIDE).build(), [1, 1, 1], 1.06, 0.5, 0);
      s.add(new ConeGeometry(0.16, 0.9, 6), DHIDE, -1.2, 0.36, 0, 0, 0, 1.45);
      s.surf(null);
      for (let i = 0; i < 5; i++) s.add(new ConeGeometry(0.07, 0.2, 4), OBS, -0.5 + i * 0.3, 0.76, 0);
      for (const k of [-1, 1]) {
        for (const x of [-0.56, 0, 0.56]) {
          s.surf('paint');
          s.add(new BoxGeometry(0.12, 0.34, 0.12), DHIDE, x, 0.2, k * 0.44, k * 0.5, 0, 0);
          s.box(0.2, 0.06, 0.16, x + 0.04, 0, k * 0.56, DHIDE);
          s.surf(null);
        }
        g.ball(0.035, 1.26, 0.56, k * 0.1, EMB, 1, 1, 1, 4);
        urn(s, 0.2, 0.56, -0.1, 0.3, k * 0.56);
        urn(s, 0.17, 0.48, 0.34, 0.32, k * 0.54);
      }
      s.surf('cloth');
      s.add(new BoxGeometry(0.9, 0.05, 0.9, 1, 1, 2), AMBER, 0.1, 0.74, 0);
      s.surf(null);
      s.cyl(0.012, 0.012, 0.6, -0.4, 0.74, 0, IRON, 4);
      g.box(0.12, 0.16, 0.12, -0.4, 1.4, 0, HOT);
      ring(g);
    },
    { cast: true, anim: 'bob', glowAnim: 'flicker' },
  );
  def(
    'x_spout',
    (s, g) => {
      g.cyl(0.06, 0.12, 1, 0, 0, 0, HOT, 5);
      g.cyl(0.36, 0.36, 0.03, 0, 0.02, 0, EMB, 8);
    },
    { glowAnim: 'rise' },
  );
  def(
    'x_hoop',
    (s, g) => {
      // a forge ring: black iron, riveted, the seam of it still glowing. Radius 1
      s.surf('iron');
      s.torus(1, 0.075, 0, 0, 0, IRON, 0, 0, 6.2832, 36);
      g.torus(1, 0.022, 0, 0, 0.07, EMB, 0, 0, 6.2832, 36);
      g.torus(1, 0.022, 0, 0, -0.07, EMB, 0, 0, 6.2832, 36);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 6.2832;
        s.add(new BoxGeometry(0.06, 0.06, 0.2), OBS, Math.cos(a) * 1.08, Math.sin(a) * 1.08, 0, 0, 0, a);
      }
      s.surf(null);
    },
    { cast: false },
  );
  def(
    'x_head',
    (s, g) => {
      // a mask cut from obsidian: whoever the canyon belonged to first. The eyes are lava glass
      s.rock(1, 0, 0, 0, OBS, 0.8, 1.2, 0.5, 21, 1, 0.22, 0x3a2c48);
      for (const k of [-1, 1]) {
        g.box(0.2, 0.09, 0.06, k * 0.3, 0.3, 0.44, HOT);
        s.add(new BoxGeometry(0.1, 0.9, 0.2), 0x3a2c48, k * 0.74, 0.1, 0.1, 0, 0, k * 0.2);
      }
      g.box(0.34, 0.05, 0.06, 0, -0.42, 0.42, EMB);
    },
    { glowAnim: 'flicker' },
  );
}
