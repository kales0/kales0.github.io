// A kit: the props a circuit's routes, gaps and open stretches are dressed with, named in its `meta.theme.extras.kit`. One file, found by the
// build (tools/registry.mjs); delete the file and the kit is gone, and a circuit that still asks for it gets the bare minimum.
// Kessra: basalt, embers, lava light, geode crystal
import { BufferGeometry, BufferAttribute, TorusGeometry, BoxGeometry, ConeGeometry, CylinderGeometry, Matrix4, Mesh, Quaternion, Vector3 } from 'three';
import { tubeGeo } from '../ShowTools.js';
import { crabsSetup } from '../Crabs.js';
import { CREATURE, creaturesSetup } from '../Creatures.js';
import { propKit } from '../SceneryBase.js';
import { Geo } from '../Geo.js';
import { Sparks } from '../../render/Particles.js';
import { TrackFrame } from '../../track/Track.js';
import { TF, UP, lean } from '../KitTools.js';

/** How this kit's pieces behave: `pier` the two colours of what a route stands on, `hoop` how its hoops turn and burst ('ember', 'frost', 'fire', 'warp' or plain),
 * `spout` the colour of what its vents throw up and whether that is `hot`, `coilDrop` how far its coils hang below the road. */
export const traits = { pier: [0x2a2228, 0x6a3a2a], hoop: 'fire', spout: [3.6, 1.2, 0.2], hot: true };

export function props(def) {
  def(
    'x_stalag',
    (s, g) => {
      s.cone(1, 2.6, 0, 0, 0, 0x2a2630, 6, 0x4a3a52);
      // (r14: "a cone with a glowing ring": the lit hoop on the ground round its foot is gone (nothing makes such a ring), and
      //  its tip is a dull ember, not a white-hot lamp; its crystals take the cave's warm, smoky colours, not pastel blue and pink)
      g.cone(0.22, 0.36, 0, 2.38, 0, [2.6, 0.7, 0.1], 5);
      for (let i = 0; i < 4; i++) {
        const a = i * 1.7;
        lean(
          g,
          new ConeGeometry(0.2, 1.1, 4),
          i % 2 ? [1.9, 1.1, 0.42] : [1.5, 0.62, 0.34],
          Math.cos(a) * 0.55,
          0.9 + i * 0.3,
          Math.sin(a) * 0.55,
          Math.sin(a) * 0.7,
          -Math.cos(a) * 0.7,
        );
      }
    },
    { cast: true, glowAnim: 'throb', surf: 'rock' },
  );
  def(
    'x_crab',
    (s, g) => {
      // a magma crab the size of a truck: slow, armoured, lit from inside. Radius 1, eyes at +Z
      const SHELL = 0x2a2228,
        EDGE = 0x5a2e24,
        HOT = [3.6, 0.9, 0.12];
      s.add(new Geo().ball(1, 0, 0, 0, SHELL, 1, 0.52, 0.86, 9, EDGE).build(), [1, 1, 1], 0, 0.72, 0);
      for (let i = 0; i < 5; i++) {
        const a = (i - 2) * 0.5;
        lean(s, new ConeGeometry(0.16, 0.5, 4), EDGE, Math.sin(a) * 0.6, 1.3, -0.1 + Math.cos(a) * 0.1 - Math.abs(i - 2) * 0.12, -0.3, Math.sin(a) * -0.5);
      }
      for (const k of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          lean(s, new BoxGeometry(0.75, 0.13, 0.13), SHELL, k * 1.0, 0.62, -0.45 + i * 0.4, 0, k * -0.5);
          lean(s, new BoxGeometry(0.13, 0.7, 0.13), SHELL, k * 1.34, 0.36, -0.45 + i * 0.4, 0, k * 0.2);
        }
        lean(s, new BoxGeometry(0.2, 0.2, 0.7), SHELL, k * 0.72, 0.8, 0.95, 0, 0, k * 0.4);
        s.ball(0.34, k * 0.9, 0.86, 1.36, EDGE, 0.8, 0.7, 1.2, 6, SHELL);
        // (r14: "round white cartoon eyes": a crab's eyes are small dark beads on stalks; the heat shows in them as a dull glint)
        g.ball(0.055, k * 0.9, 0.86, 1.7, [1.4, 0.2, 0.05], 1, 1, 1, 4);
        g.ball(0.06, k * 0.26, 1.13, 0.74, [1.6, 0.3, 0.06], 1, 0.7, 1, 4);
      }
      g.add(new BoxGeometry(1.2, 0.04, 0.07), HOT, 0, 1.235, 0.1);
      g.add(new BoxGeometry(0.07, 0.04, 1.0), HOT, 0.28, 1.2, 0, 0, 0.4, 0);
      g.add(new BoxGeometry(0.07, 0.04, 0.8), HOT, -0.34, 1.19, -0.1, 0, -0.5, 0);
      // (r14: the lit ring on the ground round it, a game marker and not a thing, is gone)
    },
    { cast: true, anim: 'waddle', glowAnim: 'flicker' },
  );
  def(
    'x_vent',
    (s, g) => {
      // A VENT COME UP THROUGH THE ROAD. (It was a smooth cone of slag with a ring of light round it.) The road's own plates
      // heaved up and broken round it, seven slabs of basalt tipped back like the lip of a crater, clinker heaped between them,
      // a throat going down inside with the melt alight at the bottom and its glow on the walls, and cracks alight running out
      // across the road from it. Radius 1.
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * 6.2832 + (i % 2) * 0.2,
          r = 0.68 + (i % 3) * 0.06,
          tip = 0.55 + (i % 2) * 0.2;
        // (each slab a squashed stone, stood on its edge and tipped back from the throat)
        s.add(
          new Geo().rock(0.36, 0, 0, 0, i % 3 ? 0x2a2228 : 0x3a2a2e, 0.32, 0.95 + tip * 0.3, 1.0, 11 + i * 3, 0, 0.3, 0x4a2a22).build(),
          [1, 1, 1],
          Math.cos(a) * r,
          0.18 + (i % 2) * 0.06,
          Math.sin(a) * r,
          0,
          -a,
          -tip,
        );
      }
      s.surf('rock');
      // the throat's wall, inside the lip, and the clinker heaped between the slabs
      s.add(new CylinderGeometry(0.5, 0.36, 0.5, 9, 1, true), 0x1c1618, 0, 0.0, 0);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * 6.2832 + 0.3;
        s.rock(0.14 + (i % 3) * 0.04, Math.cos(a) * 0.95, 0.04, Math.sin(a) * 0.95, 0x2a2228, 1, 0.6, 1, 40 + i, 0, 0.35);
      }
      s.surf(null);
      // the melt at the bottom of the throat, its glow up the wall, and a lick of heat over it
      g.cyl(0.36, 0.36, 0.05, 0, -0.18, 0, [3.8, 2.2, 0.4], 9);
      g.add(new CylinderGeometry(0.47, 0.37, 0.3, 9, 1, true), [3.4, 0.8, 0.1], 0, -0.06, 0, 0, 0, 0, 0.97, 1, 0.97);
      // cracks alight running out across the road, each in two kinks
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257 + 0.4;
        let x = Math.cos(a) * 0.85,
          z = Math.sin(a) * 0.85,
          d = a;
        for (let k = 0; k < 2; k++) {
          const L = 0.5 - k * 0.15,
            nx = x + Math.cos(d) * L,
            nz = z + Math.sin(d) * L;
          g.add(new BoxGeometry(0.05 - k * 0.015, 0.03, L), [3.6, 0.9, 0.12], (x + nx) / 2, 0.01, (z + nz) / 2, 0, -d + Math.PI / 2, 0);
          x = nx;
          z = nz;
          d += (k % 2 ? -1 : 1) * 0.5;
        }
      }
    },
    { cast: true, glowAnim: 'rise', surf: 'rock', lod: false }, // (no far version: four of them)
  );
  def(
    'x_nest',
    (s, g) => {
      // where they come from: a slag mound and a clutch of eggs alight. Radius 1
      s.add(new Geo().ball(1, 0, 0, 0, 0x2a2228, 1, 0.4, 1, 9, 0x4a2a22).build(), [1, 1, 1], 0, 0.1, 0);
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7,
          r = i < 3 ? 0.22 : 0.62;
        g.ball(i < 3 ? 0.2 : 0.15, Math.cos(a) * r, 0.5 - (i < 3 ? 0 : 0.14), Math.sin(a) * r, i % 3 ? [3.6, 1.2, 0.15] : [3.8, 2.4, 0.5], 1, 1.3, 1, 6);
      }
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05;
        lean(s, new ConeGeometry(0.14, 0.8, 4), 0x4a3a52, Math.cos(a) * 0.9, 0.5, Math.sin(a) * 0.9, Math.sin(a) * -0.5, Math.cos(a) * 0.5);
      }
    },
    { cast: true, glowAnim: 'throb', surf: 'rock' },
  );
  def(
    'x_spout',
    (s, g) => {
      g.cyl(0.36, 1, 1, 0, 0, 0, [3.6, 0.9, 0.12], 7);
      g.cyl(0.16, 0.5, 1, 0, 0, 0, [3.8, 2.6, 0.6], 6);
    },
    { glowAnim: 'rise' },
  );
  def(
    'x_hoop',
    (s, g) => {
      // a hoop of basalt with the fire still in it; what burns round it is real fire (see Shows.js). Radius 1
      s.torus(1, 0.085, 0, 0, 0, 0x2a2228, 0, 0, 6.2832, 36);
      g.torus(1, 0.03, 0, 0, 0.075, [3.6, 0.9, 0.12], 0, 0, 6.2832, 36);
      g.torus(1, 0.03, 0, 0, -0.075, [3.6, 0.9, 0.12], 0, 0, 6.2832, 36);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 6.2832;
        lean(s, new ConeGeometry(0.07, 0.22, 4), 0x4a3a52, Math.cos(a) * 1.16, Math.sin(a) * 1.16, 0, 0, a - Math.PI / 2);
      }
    },
    { cast: false, surf: 'rock' },
  );
  def(
    'x_coil',
    (s, g) => {
      s.torus(1, 0.12, 0, 0, 0, 0x2a2228, 0, 0, Math.PI, 22);
      g.torus(1, 0.05, 0, 0, 0.11, [3.6, 0.9, 0.12], 0, 0, Math.PI, 22);
      for (let i = 1; i < 10; i++) {
        const a = (i / 10) * Math.PI;
        lean(s, new ConeGeometry(0.08, 0.3, 4), 0x4a3a52, Math.cos(a) * 1.14, Math.sin(a) * 1.14, 0, 0, a - Math.PI / 2);
      }
    },
    { cast: true, glowAnim: 'throb', anim: 'breathe', surf: 'rock' },
  );
  def(
    'x_head',
    (s, g) => {
      s.add(new Geo().ball(1, 0, 0, 0, 0x2a2228, 0.6, 0.55, 1.1, 8, 0x4a2a22).build(), [1, 1, 1], 0, 0, 0.5);
      s.cyl(0.42, 0.5, 2.6, 0, -2.6, 0, 0x2a2228, 8);
      // (r14: "two white cartoon eyes": narrow slits of dull fire set in the head, and the mouth a seam of heat along the jaw,
      //  not a lit plate under it)
      for (const k of [-1, 1]) g.ball(0.1, k * 0.36, 0.24, 1.2, [2.4, 0.5, 0.08], 1, 0.35, 0.8, 5);
      g.add(new BoxGeometry(0.4, 0.035, 0.14), [3.0, 0.7, 0.1], 0, -0.16, 1.5);
    },
    { anim: 'swing', glowAnim: 'flicker', surf: 'rock' },
  );
}
