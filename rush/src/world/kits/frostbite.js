// A kit: the props a circuit's routes, gaps and open stretches are dressed with, named in its `meta.theme.extras.kit`. One file, found by the
// build (tools/registry.mjs); delete the file and the kit is gone, and a circuit that still asks for it gets the bare minimum.
// Boreas: snow, glacier blue, timber, warm windows
import { BufferGeometry, BufferAttribute, TorusGeometry, BoxGeometry, ConeGeometry, CylinderGeometry, Matrix4, Mesh, Quaternion, Vector3 } from 'three';
import { tubeGeo } from '../ShowTools.js';
import { crabsSetup } from '../Crabs.js';
import { CREATURE, creaturesSetup } from '../Creatures.js';
import { propKit } from '../SceneryBase.js';
import { Geo } from '../Geo.js';
import { Sparks } from '../../render/Particles.js';
import { TrackFrame } from '../../track/Track.js';
import { TF, UP, lean } from '../KitTools.js';
import { mammoth } from '../props/mammoth.js';

/** How this kit's pieces behave: `pier` the two colours of what a route stands on, `hoop` how its hoops turn and burst ('ember', 'frost', 'fire', 'warp' or plain),
 * `spout` the colour of what its vents throw up and whether that is `hot`, `coilDrop` how far its coils hang below the road. */
export const traits = { pier: [0x7f93a8, 0xd8f0f6], hoop: 'frost', spout: [0.9, 0.96, 1] };

export function props(def) {
  // THE MAMMOTHS OF MIRROR LAKE, which cross the road as the race goes by: the model is in world/props/mammoth.js (what it was, what
  // it is, the review's words). (They were three balls on six posts, flat boards for ears and five cones on the back.)
  def('x_mammoth', (s, g) => mammoth(s, g, !!s.lod), { cast: true, anim: 'waddle', glowAnim: 'throb' });
  // A STAND OF ICE come up through the lake. Radius 1. (It was four smooth cones.) Crystals as lake ice grows when it is pushed
  // up: six-sided prisms narrowing as they rise, each with its point, each turned its own way about its length and leaning out
  // from the middle; broken plates of the lake's ice heaved up round their feet; the light in the crack they came up through.
  def(
    'x_serac',
    (s, g) => {
      const crystal = (h, w, x, z, rx, rz, c) => {
        const q = new Geo(),
          spin = (x * 7.3 + z * 3.1 + h) % 6.28;
        q.add(new CylinderGeometry(w * 0.62, w, h * 0.74, 6, 1, true), c, 0, h * 0.37, 0, 0, spin, 0, 1, 1, 1, 0x6ab8dc);
        q.add(new ConeGeometry(w * 0.62, h * 0.26, 6, 1, true), 0xd8f0f6, 0, h * 0.87, 0, 0, spin, 0);
        s.add(q.build(), [1, 1, 1], x, -0.08, z, rx, 0, rz);
      };
      crystal(3.2, 0.36, 0, 0, 0.04, -0.05, 0xbfe8f6);
      crystal(2.2, 0.27, 0.48, 0.28, 0.12, -0.3, 0x9fd8ee);
      crystal(1.8, 0.25, -0.5, -0.26, -0.14, 0.28, 0xbfe8f6);
      crystal(1.35, 0.2, 0.1, -0.6, -0.32, 0.06, 0x9fd8ee);
      crystal(0.9, 0.16, -0.35, 0.52, 0.3, 0.2, 0xd8f0f6);
      // plates of lake ice heaved up round them, on edge and aslant
      for (let i = 0; i < 5; i++) {
        const a = i * 1.26 + 0.4,
          d = 0.78 + (i % 2) * 0.12;
        s.add(new BoxGeometry(0.62, 0.07, 0.42), i % 2 ? 0xd8f0f6 : 0x9fd8ee, Math.cos(a) * d, 0.06, Math.sin(a) * d, 0.5 + (i % 3) * 0.25, -a, 0.2);
      }
      g.torus(1.03, 0.045, 0, 0.07, 0, [0.4, 1.8, 2.6], Math.PI / 2, 0, 6.283, 18);
    },
    { cast: true, glowAnim: 'throb', surf: 'paint', lod: false }, // (ice: smooth. No far version: five of them)
  );
  // AN ICE-FISHING HUT on its runners, out on the lake in the way. Radius 1. (It was a box, a slab of snow, a lit square and a
  // pipe.) Two runners turned up at the front, a sill on bearers; the walls boarded, a belt rail and corner boards; the door in
  // its frame with a handle; a lit window in its frame; a lean roof of tin with the snow on it rolled over the eave; the
  // stovepipe through it with its cap; and a lantern by the door.
  def(
    'x_hut',
    (s, g) => {
      s.surf('wood');
      for (const x of [-0.6, 0.6]) {
        s.box(0.1, 0.1, 1.7, x, 0, 0, 0x4a2c1e);
        s.add(new BoxGeometry(0.1, 0.1, 0.34), 0x4a2c1e, x, 0.11, 0.92, -0.62, 0, 0); // (turned up at the front)
      }
      for (const z of [-0.55, 0.55]) s.box(1.5, 0.08, 0.12, 0, 0.1, z, 0x56301e);
      s.box(1.56, 0.08, 1.56, 0, 0.18, 0, 0x56301e); // the sill
      s.box(1.5, 1.14, 1.5, 0, 0.26, 0, 0xb8482c); // the walls (boarded: the grain of the wood)
      for (const y of [0.62]) s.box(1.54, 0.06, 1.54, 0, y, 0, 0x56301e); // the belt rail
      for (const x of [-0.74, 0.74]) for (const z of [-0.74, 0.74]) s.box(0.08, 1.14, 0.08, x, 0.26, z, 0x56301e); // corner boards
      // the door, its frame and handle (front, +z), the window (front, beside it)
      s.box(0.5, 0.86, 0.04, -0.33, 0.3, 0.765, 0x8a5232);
      s.box(0.6, 0.06, 0.06, -0.33, 1.16, 0.77, 0x56301e);
      for (const x of [-0.61, -0.05]) s.box(0.05, 0.9, 0.06, x, 0.28, 0.77, 0x56301e);
      s.surf('metal').box(0.06, 0.06, 0.05, -0.15, 0.72, 0.8, 0x2a2a30);
      s.surf('wood');
      s.box(0.42, 0.04, 0.08, 0.36, 0.7, 0.78, 0x56301e); // (the window's sill)
      for (const x of [0.15, 0.57]) s.box(0.04, 0.38, 0.06, x, 0.72, 0.77, 0x56301e);
      s.box(0.46, 0.04, 0.06, 0.36, 1.1, 0.77, 0x56301e);
      g.box(0.38, 0.36, 0.04, 0.36, 0.73, 0.76, [3.4, 2.0, 0.7]);
      // the roof: a lean of tin from back to front on the walls carried up under it (a wedge of boarding), the snow on it and
      // rolled over the front eave
      {
        const w = new BoxGeometry(1.5, 1, 1.5),
          q = w.attributes.position;
        for (let v = 0; v < q.count; v++) q.setY(v, q.getY(v) > 0 ? 1.465 - 0.141 * q.getZ(v) : 1.38);
        w.computeVertexNormals();
        s.add(w, 0xb8482c);
      }
      s.surf('metal');
      lean(s, new BoxGeometry(1.84, 0.05, 1.86), 0x6c7884, 0, 1.47, 0, 0.14);
      s.surf('snow');
      lean(s, new BoxGeometry(1.7, 0.12, 1.72), 0xf4f8ff, 0, 1.55, -0.02, 0.14);
      s.add(new CylinderGeometry(0.09, 0.09, 1.7, 6), 0xf4f8ff, 0, 1.39, 0.9, 0, 0, Math.PI / 2);
      // the stovepipe and its cap; the lantern by the door
      s.surf('metal');
      s.cyl(0.07, 0.07, 0.8, 0.45, 1.3, -0.45, 0x2a2a30, 6);
      s.cyl(0.14, 0.04, 0.1, 0.45, 2.1, -0.45, 0x2a2a30, 6);
      s.box(0.04, 0.04, 0.2, -0.7, 1.0, 0.86, 0x2a2a30);
      s.box(0.12, 0.03, 0.12, -0.7, 0.92, 0.96, 0x2a2a30);
      g.box(0.09, 0.14, 0.09, -0.7, 0.77, 0.96, [3.4, 2.0, 0.7]);
      s.surf(null);
    },
    { cast: true, lod: false },
  );
  def(
    'x_stone',
    (s, g) => {
      s.cyl(0.92, 1, 0.5, 0, 0, 0, 0x8a94a6, 14, 0, 0, 0x5a6478);
      s.cyl(0.8, 0.92, 0.2, 0, 0.5, 0, 0x2a6ab8, 14);
      s.torus(0.3, 0.07, 0, 0.95, 0, 0xd8392c, Math.PI / 2, 0, Math.PI, 8);
      g.cyl(1.02, 1.02, 0.06, 0, 0.22, 0, [0.5, 2.2, 3.2], 14);
    },
    { glowAnim: 'throb', surf: 'rock' },
  );
  def(
    'x_shaft',
    (s, g) => {
      // unit radius, unit tall: daylight coming down a hole, seen from under the ice
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * 6.283;
        g.cyl(0.03, 0.09, 1, Math.cos(a) * 0.8, 0, Math.sin(a) * 0.8, [0.5, 1.5, 1.9], 4);
      }
      g.cyl(1, 1, 0.01, 0, 0.985, 0, [2.2, 3.0, 3.2], 16);
      g.torus(1.25, 0.05, 0, 0.02, 0, [0.4, 1.6, 2.2], Math.PI / 2, 0, 6.283, 20);
    },
    { glowAnim: 'throb' },
  );
  def(
    'x_fish',
    (s, g) => {
      for (const [x, y, z] of [
        [0, 0, 0],
        [0.5, 0.3, -0.9],
        [-0.4, 0.5, -1.7],
        [0.2, -0.3, -2.4],
        [-0.6, 0.1, 0.9],
      ])
        g.ball(0.16, x, y, z, [2.6, 1.6, 0.5], 0.5, 0.7, 1.7, 5);
    },
    { glowAnim: 'flicker', anim: 'bob' },
  );
  def(
    'x_hole',
    (s, g) => {
      s.cyl(1.02, 1.1, 0.05, 0, 0.01, 0, 0xe8f4ff, 18);
      s.cyl(0.93, 0.93, 0.07, 0, 0.012, 0, 0x06141e, 18);
      g.torus(0.97, 0.025, 0, 0.09, 0, [0.4, 1.8, 2.6], Math.PI / 2, 0, 6.283, 22);
    },
    { glowAnim: 'throb', surf: 'snow' },
  );
  def(
    'x_spout',
    (s, g) => {
      g.cyl(0.4, 0.9, 1, 0, 0, 0, [1.0, 1.9, 2.4], 8);
      g.cyl(0.2, 0.44, 1, 0, 0, 0, [2.2, 2.6, 2.9], 6);
    },
    { glowAnim: 'rise' },
  );
  def(
    'x_hoop',
    (s, g) => {
      // a whole ring of ice, crystals standing out of it all the way round, light running in it. Radius 1
      s.torus(1, 0.04, 0, 0, 0, 0x8fd0e4, 0, 0, 6.2832, 40);
      g.torus(0.94, 0.014, 0, 0, 0, [0.5, 2.6, 1.6], 0, 0, 6.2832, 40);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 6.2832,
          h = 0.22 + (i % 3) * 0.13 + (i % 2) * 0.06;
        lean(
          s,
          new ConeGeometry(0.07 + (i % 2) * 0.02, h, 5),
          i % 2 ? 0xd8f0f6 : 0x8fd0e4,
          Math.cos(a) * (1.02 + h / 2),
          Math.sin(a) * (1.02 + h / 2),
          0,
          ((i % 3) - 1) * 0.25,
          a - Math.PI / 2,
        );
        if (i % 2) lean(s, new ConeGeometry(0.04, 0.14, 4), 0xf4f8ff, Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0, 0, a + Math.PI / 2);
      }
    },
    { cast: false, surf: 'paint' }, // (ice crystals: smooth)
  );
  def(
    'x_coil',
    (s, g) => {
      for (let i = 0; i < 7; i++) {
        const a = ((i + 0.5) / 7) * Math.PI;
        {
          const h = 0.3 + (i % 3) * 0.12;
          lean(s, new ConeGeometry(0.1, h, 5), i % 2 ? 0xd8f0f6 : 0x8fd0e4, Math.cos(a) * (1.02 + h / 2), Math.sin(a) * (1.02 + h / 2), 0, 0, a - Math.PI / 2);
        }
      }
      s.torus(1, 0.05, 0, 0, 0, 0x8fd0e4, 0, 0, Math.PI, 26);
      g.torus(1, 0.03, 0, 0, 0, [0.5, 2.6, 1.6], 0, 0, Math.PI, 26);
    },
    { cast: true, glowAnim: 'throb', surf: 'paint' }, // (ice crystals: smooth)
  );
  def('x_head', (s) => {
    s.surf('paint').rock(1, 0, 0, 0, 0x8fd0e4, 1, 1.5, 1, 3, 1, 0.4, 0xf4f8ff); // (a head of ice: smooth, not the grain of rock)
  });
}
