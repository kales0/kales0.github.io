// A kit: the props a circuit's routes, gaps and open stretches are dressed with, named in its `meta.theme.extras.kit`. One file, found by the
// build (tools/registry.mjs); delete the file and the kit is gone, and a circuit that still asks for it gets the bare minimum.
// Halcyon, the Jade River: teak, bamboo, thatch, silk in coral and jade, lantern light
import { BufferGeometry, BufferAttribute, TorusGeometry, BoxGeometry, ConeGeometry, CylinderGeometry, Matrix4, Mesh, Quaternion, Vector3 } from 'three';
import { tubeGeo } from '../ShowTools.js';
import { crabsSetup } from '../Crabs.js';
import { CREATURE, creaturesSetup } from '../Creatures.js';
import { propKit } from '../SceneryBase.js';
import { registerPalette } from '../Surface.js';
import { Geo } from '../Geo.js';
import { Sparks } from '../../render/Particles.js';
import { TrackFrame } from '../../track/Track.js';
import { TF, UP, lean } from '../KitTools.js';

/** How this kit's pieces behave: `pier` the two colours of what a route stands on, `hoop` how its hoops turn and burst ('ember', 'frost', 'fire', 'warp' or plain),
 * `spout` the colour of what its vents throw up and whether that is `hot`, `coilDrop` how far its coils hang below the road. */
export const traits = { pier: [0x8a5a3a, 0xc9b36a] };

export function props(def) {
  const TEAK = 0x8a5a3a,
    DTEAK = 0x5a3a26,
    BAMBOO = 0xc9b36a,
    THATCH = 0xb89a5a,
    CORAL = 0xff7f6a,
    JADE = 0x3fbf9a,
    MOSS = 0x4f8a4a,
    SHELL = 0x3d6b4c,
    HORN = 0xd8c9a0;
  // (what each of these is made of: kits/ do not otherwise say, and a boat of painted nothing reads as plastic)
  registerPalette({ teak: TEAK, dteak: DTEAK, bamboo: BAMBOO, thatch: THATCH, moss: MOSS });
  const LAMP = [3.4, 1.9, 0.6],
    GLOWJ = [0.5, 3.0, 2.2],
    FOAMG = [1.6, 2.0, 1.9];
  const wake = (g, r = 1) => {
    g.torus(r, 0.016, 0, 0.03, 0, FOAMG, Math.PI / 2, 0, 6.2832, 32);
    g.torus(r * 0.86, 0.008, 0, 0.03, 0, FOAMG, Math.PI / 2, 0, 6.2832, 28);
  };
  // a square rod from one point to another (a strake, a post, a pole)
  const rod = (s, col, a, b, th) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      L = Math.hypot(dx, dy, dz);
    s.add(new BoxGeometry(th, L, th), col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(dz, dy), 0, -Math.asin(dx / L));
  };
  // (the inside of a shell open at its ends: its faces turned in, for the lining of an awning)
  const inward = (g) => {
    const ix = g.index.array,
      n = g.attributes.normal;
    for (let i = 0; i < ix.length; i += 3) {
      const t = ix[i + 1];
      ix[i + 1] = ix[i + 2];
      ix[i + 2] = t;
    }
    for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
    return g;
  };
  def(
    'x_sampan',
    (s, g) => {
      // A MARKET BOAT moored in the lagoon. Radius 1 (drawn about five and a half metres), bow at +Z. (THE REVIEW: a stretched
      // ball with a board on it.) A planked hull, beamy and flat-floored, its sheer sweeping up to a raised bow and stern, a
      // keel under it, stem and stern posts; a gunwale along the sheer and a rubbing strake below it; a floor of bamboo poles
      // and a thwart at each end; amidships an awning on three hoops, half of it cotton and half matting, lined; baskets of
      // fruit forward; a lantern on a post at each end and a string of little ones along the awning's edge; the mooring line
      // it rides to, aft.
      const L = 0.98,
        half = (a) => 0.4 * Math.pow(Math.max(0, 1 - a ** 2.4), 0.55) + 0.012,
        bot = (a) => -0.07 + 0.13 * a ** 2.5,
        top = (a) => 0.26 + 0.14 * a ** 3.5,
        flare = (h) => 0.45 + 0.55 * Math.sqrt(h),
        at = (z) => Math.min(1, Math.abs(z) / L),
        side = (z, h, k) => [k * half(at(z)) * flare(h), bot(at(z)) + h * (top(at(z)) - bot(at(z))), z];
      const hull = new BoxGeometry(1, 1, 1, 2, 3, 12),
        p = hull.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          h = p.getY(i) + 0.5,
          z = p.getZ(i) * 2 * L,
          a = at(z);
        p.setXYZ(i, x * 2 * half(a) * flare(h), bot(a) + h * (top(a) - bot(a)) - (h === 0 ? (1 - 4 * x * x) * 0.025 * (1 - a) : 0), z);
      }
      hull.computeVertexNormals();
      s.surf('wood').add(hull, DTEAK, 0, 0, 0, 0, 0, 0, 1, 1, 1, TEAK);
      for (const k of [-1, 1]) rod(s, DTEAK, [0, 0.05, k * 0.95], [0, 0.34, k * 1.03], 0.03);
      for (let i = 0; i < 4; i++) {
        const z0 = -0.9 + i * 0.45,
          z1 = z0 + 0.45;
        rod(s, DTEAK, [0, bot(at(z0)) - 0.03 * (1 - at(z0)) - 0.006, z0], [0, bot(at(z1)) - 0.03 * (1 - at(z1)) - 0.006, z1], 0.025);
      }
      const ts = [-0.95, -0.6, 0, 0.6, 0.95];
      for (const k of [-1, 1])
        for (let i = 0; i + 1 < ts.length; i++) {
          const z0 = ts[i] * L,
            z1 = ts[i + 1] * L,
            g0 = side(z0, 1, k),
            g1 = side(z1, 1, k),
            r0 = side(z0, 0.55, k),
            r1 = side(z1, 0.55, k);
          rod(s, TEAK, [g0[0] + k * 0.004, g0[1] + 0.008, z0], [g1[0] + k * 0.004, g1[1] + 0.008, z1], 0.024);
          rod(s, DTEAK, [r0[0] + k * 0.006, r0[1], z0], [r1[0] + k * 0.006, r1[1], z1], 0.018);
        }
      // the floor of poles, and the thwarts
      for (let i = 0; i < 7; i++) s.cyl(0.014, 0.014, 1.2, -0.21 + i * 0.07, 0.266, 0.02, BAMBOO, 5, Math.PI / 2);
      for (const z of [-0.56, 0.6]) s.box(0.66, 0.022, 0.05, 0, 0.258, z, TEAK);
      // the awning: a half barrel on three hoops, cotton aft and matting forward, lined inside
      const shell = (r, l) => {
        const c = new CylinderGeometry(r, r, l, 10, 1, true, -Math.PI / 2, Math.PI);
        c.rotateX(-Math.PI / 2);
        return c;
      };
      s.surf('cloth').add(shell(0.31, 0.36), CORAL, 0, 0.27, -0.22);
      s.surf('thatch').add(shell(0.31, 0.36), THATCH, 0, 0.27, 0.14);
      s.surf('cloth').add(inward(shell(0.3, 0.72)), [0.62, 0.56, 0.5], 0, 0.27, -0.04);
      s.surf('wood');
      for (const z of [-0.4, -0.04, 0.32]) s.torus(0.312, 0.012, 0, 0.27, z, DTEAK, 0, 0, Math.PI, 10);
      for (const k of [-1, 1]) s.box(0.024, 0.02, 0.76, k * 0.312, 0.262, -0.04, DTEAK);
      // forward: baskets of fruit
      for (let i = 0; i < 5; i++) {
        const x = -0.18 + (i % 3) * 0.17,
          z = 0.5 + (i > 2 ? 0.15 : 0),
          y = top(at(z)) + 0.003;
        s.surf('thatch').cyl(0.075, 0.06, 0.09, x, y, z, THATCH, 8);
        s.surf('paint').ball(0.062, x, y + 0.09, z, [0xff9a3a, 0xff5a6a, 0x9ad94a, 0xffd23a, 0xff7fb0][i], 1, 0.55, 1, 7);
      }
      // a lantern on a post at each end: post, crook, cap, cage, foot, light
      s.surf('wood');
      for (const k of [-1, 1]) {
        const z = k * 0.84,
          y = top(at(z));
        s.cyl(0.012, 0.014, 0.5, 0.12 * k, y - 0.02, z, BAMBOO, 5);
        rod(s, BAMBOO, [0.12 * k, y + 0.47, z], [0.02 * k, y + 0.5, z], 0.014);
        s.box(0.006, 0.05, 0.006, 0.03 * k, y + 0.45, z, DTEAK);
        s.add(new ConeGeometry(0.06, 0.04, 6), DTEAK, 0.03 * k, y + 0.44, z);
        for (let i = 0; i < 4; i++)
          s.box(0.006, 0.08, 0.006, 0.03 * k + Math.cos(i * 1.571 + 0.78) * 0.04, y + 0.34, z + Math.sin(i * 1.571 + 0.78) * 0.04, DTEAK);
        s.cyl(0.05, 0.04, 0.014, 0.03 * k, y + 0.33, z, DTEAK, 6);
        g.ball(0.036, 0.03 * k, y + 0.38, z, LAMP, 1, 1.3, 1, 6);
      }
      // little lanterns hung along the awning's edge
      for (let i = 0; i < 3; i++) g.ball(0.026, 0.33, 0.21, -0.36 + i * 0.32, i % 2 ? GLOWJ : LAMP, 1, 1.3, 1, 5);
      // the mooring line from the stern post, down into the water to its stone (a pole driven into the bed would stand still
      // while the boat rides: `float` moves all of it)
      rod(s, THATCH, [0, 0.3, -1.0], [0.04, -0.12, -1.26], 0.008);
      s.surf(null);
      // (no ring of foam round her: a boat riding at her mooring spreads no wake, and from the road the two glowing rings read as
      //  "a hard double white ring drawn on the water with no cause": the GPU review, 13 December)
    },
    { cast: true, anim: 'float:5.5', glowAnim: 'flicker' },
  );
  def(
    'x_turtle',
    (s, g) => {
      // one of the old river turtles, with the shrine somebody built on it generations ago. Radius 1, head at +X (it swims the way it faces)
      s.add(new Geo().ball(1, 0, 0, 0, SHELL, 0.86, 0.44, 0.72, 9, 0x2c4f3a).build(), [1, 1, 1], 0, 0.2, 0);
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9,
          r = i ? 0.44 : 0;
        s.add(
          new CylinderGeometry(0.2, 0.25, 0.07, 6),
          i % 2 ? MOSS : 0x587f52,
          Math.cos(a) * r,
          0.6 - r * 0.2,
          Math.sin(a) * r * 0.8,
          Math.sin(a) * r * 0.5,
          0,
          -Math.cos(a) * r * 0.5,
        );
      }
      s.add(new Geo().ball(1, 0, 0, 0, 0x6f8f5c, 0.2, 0.16, 0.17, 7, 0x4a6a44).build(), [1, 1, 1], 0.98, 0.28, 0);
      for (const k of [-1, 1]) {
        g.ball(0.028, 1.08, 0.36, k * 0.1, LAMP, 1, 1, 1, 4);
        s.add(new BoxGeometry(0.5, 0.05, 0.24), 0x587f52, 0.5, 0.1, k * 0.72, 0, k * 0.6, 0);
        s.add(new BoxGeometry(0.34, 0.05, 0.2), 0x587f52, -0.6, 0.1, k * 0.62, 0, -k * 0.5, 0);
      }
      s.cyl(0.06, 0.1, 0.18, -0.98, 0.16, 0, 0x587f52, 5, 0, 1.2);
      s.box(0.34, 0.05, 0.34, -0.05, 0.62, 0, HORN);
      for (const [x, z] of [
        [-0.18, -0.13],
        [0.08, -0.13],
        [-0.18, 0.13],
        [0.08, 0.13],
      ])
        s.cyl(0.018, 0.018, 0.26, x, 0.66, z, DTEAK, 4);
      s.add(new ConeGeometry(0.3, 0.16, 4), CORAL, -0.05, 1.0, 0, 0, Math.PI / 4, 0);
      g.ball(0.07, -0.05, 0.78, 0, LAMP, 1, 1.2, 1, 6);
      wake(g);
    },
    { cast: true, anim: 'bob', glowAnim: 'flicker' },
  );
  def(
    'x_spout',
    (s, g) => {
      g.cyl(0.05, 0.14, 1, 0, 0, 0, FOAMG, 6);
      g.cyl(0.4, 0.4, 0.02, 0, 0.01, 0, FOAMG, 9);
    },
    { glowAnim: 'rise' },
  );
  def(
    'x_hoop',
    (s, g) => {
      // a festival hoop of bent bamboo, bound in silk and hung with lanterns. Radius 1
      s.torus(1, 0.05, 0, 0, 0, BAMBOO, 0, 0, 6.2832, 36);
      s.torus(1.06, 0.022, 0, 0, 0, DTEAK, 0, 0, 6.2832, 36);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 6.2832;
        s.surf('cloth').add(new BoxGeometry(0.07, 0.13, 0.13), i % 2 ? CORAL : JADE, Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0, 0, 0, a); // (silk bindings)
        s.surf(null);
        g.ball(0.05, Math.cos(a + 0.26) * 0.9, Math.sin(a + 0.26) * 0.9 - 0.04, 0, i % 3 ? LAMP : GLOWJ, 1, 1.35, 1, 5);
      }
      s.surf('cloth');
      for (const a of [3.6, 4.2, 5.2, 5.8])
        s.add(new BoxGeometry(0.035, 0.42, 0.012), a > 4.7 ? CORAL : JADE, Math.cos(a) * 1.0, Math.sin(a) * 1.0 - 0.24, 0.02);
      s.surf(null);
    },
    { cast: false, anim: 'sway' },
  );
  def(
    'x_head',
    (s, g) => {
      // a river guardian: a stone frog, mossed, that somebody still keeps a lamp lit in. Radius about 1
      s.rock(1, 0, 0, 0, 0x7d8a78, 1.1, 0.75, 1, 14, 1, 0.3, MOSS);
      s.rock(0.5, 0, 0.6, 0.55, 0x7d8a78, 1.1, 0.7, 1, 15, 1, 0.3, MOSS);
      for (const k of [-1, 1]) {
        s.ball(0.2, k * 0.34, 0.98, 0.5, 0x8d9a86, 1, 1, 1, 6);
        g.ball(0.09, k * 0.34, 1.0, 0.66, LAMP, 1, 1, 0.5, 5);
        s.rock(0.36, k * 0.86, -0.34, 0.3, 0x6f7c6a, 1.3, 0.6, 1.2, 16 + k, 1, 0.3);
      }
      g.box(0.5, 0.05, 0.05, 0, 0.5, 1.04, GLOWJ);
    },
    { glowAnim: 'flicker' },
  );
}
