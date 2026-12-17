// A kit: the props a circuit's routes, gaps and open stretches are dressed with, named in its `meta.theme.extras.kit`. One file, found by the
// build (tools/registry.mjs); delete the file and the kit is gone, and a circuit that still asks for it gets the bare minimum.
// Halcyon: warm stone, brass, lantern light, sea-green water
import { BufferGeometry, BufferAttribute, TorusGeometry, BoxGeometry, ConeGeometry, CylinderGeometry, Matrix4, Mesh, Quaternion, Vector3 } from 'three';
import { tubeGeo } from '../ShowTools.js';
import { crabsSetup } from '../Crabs.js';
import { CREATURE, creaturesSetup } from '../Creatures.js';
import { propKit } from '../SceneryBase.js';
import { Geo, withLod } from '../Geo.js';
import { Sparks } from '../../render/Particles.js';
import { TrackFrame } from '../../track/Track.js';
import { TF, UP, lean } from '../KitTools.js';
import { dragon } from '../props/dragon.js';
import { serpentHead } from '../props/serpenthead.js';
import { lanternCarp } from '../props/lanterncarp.js';

/** How this kit's pieces behave: `pier` the two colours of what a route stands on, `hoop` how its hoops turn and burst ('ember', 'frost', 'fire', 'warp' or plain),
 * `spout` the colour of what its vents throw up and whether that is `hot`, `coilDrop` how far its coils hang below the road. */
export const traits = { pier: [0xe8d6b8, 0xc9a25a], hoop: 'ember', spout: [0.9, 1, 1] };

export function props(def0) {
  // (a far version this kit makes by itself keeps its shape: the same builder with only the small parts left out, its round
  //  parts not halved nor its rocks coarsened: see `keepShape` in scenery/Narrows.js)
  const def = (name, fn, opts) => def0(name, (s, g) => (s.lod && !s.far ? withLod(null, () => fn(s, g)) : fn(s, g)), opts);
  def(
    'x_fountain',
    (s, g) => {
      // radius 1: scale to the obstacle
      // (cut stone, the water in it smooth, the bowl on top brass)
      s.surf('masonry').cyl(1, 1.08, 0.2, 0, 0, 0, 0xe8d6b8, 14, 0, 0, 0xc9a25a);
      s.surf('paint').cyl(0.86, 0.86, 0.08, 0, 0.16, 0, 0x2aa6a0, 14);
      s.surf('masonry').cyl(0.26, 0.36, 0.55, 0, 0.1, 0, 0xe8d6b8, 8);
      s.surf('metal').cyl(0.5, 0.2, 0.1, 0, 0.62, 0, 0xc9a25a, 10);
      s.surf(null);
      g.cyl(0.07, 0.11, 1.5, 0, 0.7, 0, [1.4, 2.6, 2.8], 6);
      g.cyl(0.8, 0.8, 0.02, 0, 0.25, 0, [0.3, 1.2, 1.3], 12);
    },
    { cast: true, glowAnim: 'rise' },
  );
  // the parade's paper dragon, carried on poles: three circles long, head at +Z (r13, SOL-G6: it was nine balls on a string;
  // now one body on cane hoops, fins, fringe, poles, lanterns, a head with open jaws and the pearl it chases: props/dragon.js)
  def('x_dragon', (s, g) => dragon(s, g), { cast: true, glowAnim: 'flicker' });
  // the lantern carp of the parade, on its float, worked on poles so that it swims (r18: it was a ball and two boxes over a
  // box: props/lanterncarp.js; its swim and its light are LIFE.koiswim, given to its movers by Solstice's `_mover`)
  def('x_koi', (s, g) => lanternCarp(s, g), { cast: true });
  const xStall = (s, g) => {
    // A FESTIVAL STALL, SHUT FOR THE RACE. About 1 across (scaled where it is put; front to +Z). (REBUILT, part 6 of the review:
    // it was a box, two sticks and a tilted board.) A counter of boards on a plinth, its front closed by a shutter of slats with
    // a bar across it and a padlock; four posts at the corners on stone pads, the back pair taller; a pitched awning of striped
    // cloth on two rails, its front edge cut in scallops; a name board under the awning; three paper lanterns hung on hooks from
    // the front rail; a crate and a sack beside it.
    s.surf('masonry');
    for (const [x, z] of [
      [-0.72, -0.5],
      [0.72, -0.5],
      [-0.72, 0.5],
      [0.72, 0.5],
    ])
      s.box(0.16, 0.06, 0.16, x, 0, z, 0xd8c8a8);
    s.surf('wood');
    s.box(1.4, 0.08, 0.9, 0, 0.04, 0, 0x6a4a2a);
    s.box(1.36, 0.62, 0.84, 0, 0.12, -0.02, 0x8a5a3a);
    s.box(1.5, 0.05, 1.0, 0, 0.74, 0.02, 0x5a3a22); // (the counter top, over the front)
    // the shutter: slats proud of the front, a bar across on two staples, a padlock
    for (let i = 0; i < 6; i++) s.box(1.3, 0.09, 0.03, 0, 0.16 + i * 0.095, 0.415, i % 2 ? 0x9a6a44 : 0x8a5a3a);
    s.surf('metal');
    s.box(1.34, 0.05, 0.03, 0, 0.42, 0.445, 0x2a2228);
    for (const k of [-0.5, 0.5]) s.box(0.04, 0.09, 0.05, k, 0.4, 0.44, 0x2a2228);
    s.box(0.06, 0.07, 0.03, 0.18, 0.36, 0.47, 0xc9a25a);
    // the posts
    s.surf('wood');
    for (const [x, z] of [
      [-0.72, -0.5],
      [0.72, -0.5],
      [-0.72, 0.5],
      [0.72, 0.5],
    ])
      s.cyl(0.035, 0.04, z < 0 ? 1.98 : 1.6, x, 0.06, z, 0x6a4a2a, 6);
    for (const [z, y] of [
      [-0.5, 2.02],
      [0.5, 1.64],
    ])
      s.box(1.56, 0.06, 0.06, 0, y, z, 0x5a3a22);
    // the awning: stripes laid on the rails, pitched to the front, and its scalloped edge
    s.surf('cloth');
    const pitch = Math.atan2(0.38, 1.0);
    for (let i = 0; i < 6; i++) s.add(new BoxGeometry(0.29, 0.025, 1.16), i % 2 ? 0xfff0d8 : 0xd8382c, -0.725 + i * 0.29, 1.885, 0.0, pitch, 0, 0);
    for (let i = 0; i < 6; i++) {
      const sc = new CylinderGeometry(0.145, 0.145, 0.02, 8, 1, false, Math.PI / 2, Math.PI);
      s.add(sc, i % 2 ? 0xfff0d8 : 0xd8382c, -0.725 + i * 0.29, 1.66, 0.585, -Math.PI / 2, 0, 0);
    }
    // the name board under the front rail, lit by the lanterns
    s.surf('wood');
    s.box(0.9, 0.16, 0.03, 0, 1.44, 0.54, 0xffc247);
    s.box(0.96, 0.2, 0.02, 0, 1.42, 0.52, 0x5a3a22);
    // the lanterns on their hooks
    s.surf('metal');
    for (const k of [-0.5, 0, 0.5]) {
      s.box(0.02, 0.025, 0.2, k, 1.62, 0.58, 0x2a2228); // (an arm out from the front rail, under the awning's edge)
      s.cyl(0.006, 0.006, 0.15, k, 1.48, 0.67, 0x2a2228, 3);
      s.cyl(0.05, 0.06, 0.025, k, 1.47, 0.67, 0x2a2228, 6);
      g.ball(0.085, k, 1.38, 0.67, [3.4, 1.9, 0.5], 1, 1.25, 1, 6);
      s.cyl(0.05, 0.04, 0.02, k, 1.27, 0.67, 0x2a2228, 6);
    }
    // a crate and a sack beside it
    s.surf('wood');
    s.box(0.34, 0.3, 0.34, 0.98, 0, 0.1, 0x9a6a44);
    for (const y of [0.06, 0.24]) s.box(0.36, 0.03, 0.36, 0.98, y, 0.1, 0x6a4a2a);
    s.surf('cloth');
    s.ball(0.17, -0.98, 0.15, 0.2, 0xc8b088, 1, 1.0, 0.85, 6);
    s.surf(null);
  };
  def('x_stall', xStall, { cast: true, glowAnim: 'flicker' });
  def(
    'x_boat',
    (s, g) => {
      // a lantern boat on wheels, more or less. Radius 1
      s.add(new Geo().ball(1, 0, 0, 0, 0xd8482c, 0.62, 0.34, 1, 8, 0x8a2a1c).build(), [1, 1, 1], 0, 0.3, 0);
      s.box(0.9, 0.06, 1.5, 0, 0.5, 0, 0xe8d6b8);
      s.cyl(0.04, 0.04, 1.4, 0, 0.5, 0, 0x6a4a2a, 4);
      lean(s, new BoxGeometry(0.9, 0.9, 0.03), 0xffe9b8, 0, 1.4, 0.03);
      g.ball(0.26, 0, 2.05, 0, [3.4, 1.9, 0.5], 1, 1.3, 1, 6);
      g.ball(0.14, 0, 0.75, 0.86, [3.4, 1.9, 0.5], 1, 1, 1, 5);
    },
    { anim: 'bob', glowAnim: 'flicker' },
  );
  def(
    'x_spout',
    (s, g) => {
      // one unit tall: a waterspout standing up out of the bay
      g.cyl(0.5, 1, 1, 0, 0, 0, [0.5, 1.5, 1.6], 8);
      g.cyl(0.24, 0.5, 1, 0, 0, 0, [1.2, 2.2, 2.3], 6);
      g.cyl(1.3, 0.5, 0.06, 0, 0.97, 0, [1.4, 2.2, 2.3], 9);
    },
    { glowAnim: 'rise' },
  );
  def(
    'x_hoop',
    (s, g) => {
      // the serpent with its tail in its mouth: a whole ring of it, turning. Radius 1, across the line of flight. (r18: a body
      // of 12 sides that the life shader can bend, and a serpent's head (props/serpenthead.js) with the tail in its open jaws
      // in place of a ball: it SWIMS round itself, LIFE.serpring, given to its movers by Solstice's `_mover`)
      const pts = [];
      for (let i = 0; i <= 64; i++) {
        const a = 0.14 + (i / 64) * 5.95;
        pts.push(new Vector3(Math.cos(a), Math.sin(a), 0));
      }
      s.surf('paint');
      s.add(
        tubeGeo(
          pts,
          (a) => 0.045 + 0.085 * Math.pow(1 - a, 0.7),
          12,
          (a, j) =>
            j > 0.3 && j < 0.7
              ? [0.91, 0.94, 0.78]
              : Math.floor(a * 40) % 5 < 2
                ? [0.07, 0.35, 0.32]
                : j > 0.2 && j < 0.8
                  ? [0.22, 0.72, 0.62]
                  : [0.12, 0.54, 0.48],
        ),
        [1, 1, 1],
      );
      // the head at the front of the body (angle 0.14), aimed so that the tail's tip (angle -0.19) lies in its open jaws
      {
        const J = new Vector3(Math.cos(0.14), Math.sin(0.14), 0),
          T = new Vector3(Math.cos(-0.19), Math.sin(-0.19), 0),
          ph = Math.atan2(T.y - J.y, T.x - J.x) + 0.149,
          f = new Vector3(Math.cos(ph), Math.sin(ph), 0),
          u = new Vector3(-f.y, f.x, 0),
          m = new Matrix4()
            .makeBasis(new Vector3().crossVectors(u, f), u, f)
            .scale(new Vector3(0.24, 0.24, 0.24))
            .setPosition(J);
        serpentHead(s, g, { m, gape: 0.42, frill: true });
      }
      s.surf(null);
      for (let i = 2; i < 30; i += 2) {
        const a = 0.14 + (i / 30) * 5.95,
          h = 0.1 + 0.1 * Math.sin(i * 0.4) ** 2;
        lean(
          s,
          new ConeGeometry(0.04, h, 4),
          0xffc247,
          Math.cos(a) * (1.1 + h / 2 - i * 0.002),
          Math.sin(a) * (1.1 + h / 2 - i * 0.002),
          0,
          0,
          a - Math.PI / 2,
        );
      }
    },
    { cast: false },
  );
  def(
    'x_coil',
    (s) => {
      // one coil of something long: an arch, radius 1, standing across the road
      s.torus(1, 0.13, 0, 0, 0, 0x1f8a7a, 0, 0, Math.PI, 26);
      for (let i = 1; i < 12; i++) {
        const a = (i / 12) * Math.PI;
        lean(s, new ConeGeometry(0.07, 0.22, 4), 0xffc247, Math.cos(a) * 1.13, Math.sin(a) * 1.13, 0, 0, a - Math.PI / 2);
      }
      for (let i = 0; i < 9; i++) {
        const a = ((i + 0.5) / 9) * Math.PI;
        s.ball(0.1, Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0, 0xe8f0c8, 1, 1, 0.6, 5);
      }
    },
    { cast: true, anim: 'breathe' },
  );
  // and the end of it that looks at you: a serpent's head on its neck, standing out of the water beside the take-off (r18: it was
  // a ball on a cylinder that swung; now props/serpenthead.js, and LIFE.serphead in scenery/SolsticeLife.js gives it life:
  // breathing with its jaws as a moray does, looking about, and watching the car come, the neck bending to turn the head)
  def('x_head', (s, g) => serpentHead(s, g, { withNeck: true }), { anim: 'serphead' });
}
