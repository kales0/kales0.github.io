// A kit: the props a circuit's routes, gaps and open stretches are dressed with, named in its `meta.theme.extras.kit`. One file, found by the
// build (tools/registry.mjs); delete the file and the kit is gone, and a circuit that still asks for it gets the bare minimum.
// High orbit, the battle fleet: gunmetal, brass, signal red and amber
import {
  BufferGeometry,
  BufferAttribute,
  TorusGeometry,
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  Matrix4,
  Mesh,
  Quaternion,
  SphereGeometry,
  Vector3,
  LatheGeometry,
  PlaneGeometry,
  Vector2,
} from 'three';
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
export const traits = { pier: [0x3a3f4c, 0x8a8f9c] };

export function props(def) {
  const STEEL = 0x8a8f9c,
    DARK = 0x2a2e3c,
    BRASS = 0xd9a441,
    SHELL = 0x5d6474,
    RED = [3.4, 0.5, 0.3],
    AMB = [3.2, 1.7, 0.3],
    WHITE = [2.8, 2.6, 2.2];
  const ring = (s, g, y = 0.02, col = AMB) => {
    g.torus(1.0, 0.014, 0, y, 0, col, Math.PI / 2, 0, 6.2832, 40);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.2832;
      s.add(new BoxGeometry(0.11, 0.014, 0.05), i % 2 ? DARK : BRASS, Math.cos(a) * 0.93, 0.008, Math.sin(a) * 0.93, 0, -a, 0);
    }
  };
  // a main-battery shell: driving band, ogive, a painted nose. Lying along +Z, `len` long
  const shell = (G, len, r, x, y, z, rx = Math.PI / 2, rz = 0) => {
    const c = new Geo();
    c.cyl(r, r, len * 0.62, 0, 0, 0, SHELL, 9)
      .cyl(r * 1.06, r * 1.06, len * 0.05, 0, len * 0.07, 0, BRASS, 9)
      .cyl(r * 0.55, r, len * 0.26, 0, len * 0.62, 0, SHELL, 9)
      .cone(r * 0.55, len * 0.12, 0, len * 0.88, 0, 0xb5483f, 9);
    G.add(c.build(), [1, 1, 1], x, y, z, rx, 0, rz);
  };
  // THE DECK ROUND A TURRET, radius 1 (eleven metres where it stands: the reach of the obstacle). The scenery stands the turret
  // itself in the middle (Broadside.js: its barbette comes up through the deck to here, 0.94 across). Round the barbette its
  // ARMOURED COLLAR: a sloped ring of cast segments, painted in hazard bands, bolted down at its foot; outside it the training
  // ring marked off by its amber line and the brass index marks, and four deck lamps under their guards. (It was a painted ring.)
  def(
    'x_turret',
    (s, g) => {
      s.surf('metal');
      for (let i = 0; i < 16; i++) {
        // (each segment of the collar a solid: its sloped face, its top, its foot; the inside is against the barbette)
        const seg = new LatheGeometry(
          [
            [0.938, 0],
            [0.992, 0],
            [0.95, 0.034],
            [0.938, 0.034],
          ].map(([r, y]) => new Vector2(r, y)),
          3,
          (i / 16) * 6.2832,
          6.2832 / 16,
        );
        s.surf(i % 2 ? 'paint' : 'metal');
        s.add(seg, i % 2 ? 0xd9a441 : DARK);
      }
      s.surf('metal');
      for (let i = 0; i < 16; i++) {
        const a = ((i + 0.5) / 16) * 6.2832;
        s.decal('stud', 0.012, 0.012, Math.cos(a) * 0.944, 0.034, Math.sin(a) * 0.944, { n: [0, 1, 0], col: STEEL, lift: 0.0015 }); // (r15: the collar's bolts, heads on its top)
      }
      g.add(new TorusGeometry(1.004, 0.01, 3, 40), AMB, 0, 0.007, 0, Math.PI / 2, 0, 0);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 6.2832,
          L = i % 4 ? 0.03 : 0.06;
        // (r15: an index mark is paint on the deck: its top face alone, at the height the 6 mm box had: two triangles for twelve)
        const q = new PlaneGeometry(L, 0.012);
        q.rotateX(-Math.PI / 2);
        s.add(q, i % 4 ? STEEL : BRASS, Math.cos(a) * (1.03 + L / 2), 0.006, Math.sin(a) * (1.03 + L / 2), 0, -a, 0);
      }
      for (let i = 0; i < 4; i++) {
        const a = i * 1.5708 + 0.3927,
          c = Math.cos(a),
          n = Math.sin(a);
        s.add(new BoxGeometry(0.03, 0.01, 0.02), DARK, c * 1.03, 0.005, n * 1.03, 0, -a, 0);
        for (const k of [-1, 1]) s.add(new BoxGeometry(0.004, 0.012, 0.022), STEEL, c * 1.03 - n * k * 0.016, 0.012, n * 1.03 + c * k * 0.016, 0, -a, 0);
        g.add(new BoxGeometry(0.018, 0.004, 0.012), AMB, c * 1.03, 0.012, n * 1.03, 0, -a, 0);
      }
      s.surf(null);
    },
    { cast: false },
  );
  def(
    'x_shells',
    (s, g) => {
      // ready-use shells: five in a cradle, two stood on end, lashed down. Radius 1
      s.box(1.5, 0.1, 1.5, 0, 0, 0, DARK);
      for (const z of [-0.5, 0, 0.5]) s.box(1.4, 0.16, 0.1, 0, 0.1, z, STEEL);
      for (let i = 0; i < 3; i++) shell(s, 1.3, 0.17, -0.38 + i * 0.38, 0.42, -0.62);
      for (let i = 0; i < 2; i++) shell(s, 1.3, 0.17, -0.19 + i * 0.38, 0.72, -0.62);
      for (const x of [-0.62, 0.62]) {
        s.box(0.07, 0.8, 0.07, x, 0.1, 0.45, STEEL);
        s.box(0.07, 0.8, 0.07, x, 0.1, -0.45, STEEL);
      }
      for (const z of [-0.3, 0.3]) s.box(1.3, 0.03, 0.05, 0, 0.92, z, BRASS);
      shell(s, 1.2, 0.16, 0.62, 0.1, 0.66, 0);
      shell(s, 1.2, 0.16, -0.6, 0.1, 0.7, 0);
      g.ball(0.07, 0.62, 1.42, 0.66, RED, 1, 1, 1, 5);
      ring(s, g, 0.02, RED);
    },
    { cast: true },
  );
  def(
    'x_loader',
    (s, g) => {
      // an ammunition train: a tracked car with one shell up in its cradle, on its way to a hoist. Radius 1, travels along X
      s.box(1.7, 0.22, 1.1, 0, 0.2, 0, STEEL);
      for (const z of [-0.56, 0.56]) {
        s.box(1.8, 0.3, 0.16, 0, 0.04, z, DARK);
        for (let i = 0; i < 5; i++) s.cyl(0.13, 0.13, 0.18, -0.7 + i * 0.35, 0.19, z, SHELL, 7, Math.PI / 2);
      }
      s.box(0.5, 0.5, 0.7, -0.55, 0.42, 0, 0x6a707e);
      g.box(0.04, 0.2, 0.5, -0.81, 0.62, 0, [0.5, 2.6, 2.8]);
      s.box(0.9, 0.12, 0.6, 0.3, 0.42, 0, DARK);
      shell(s, 1.5, 0.2, 0.3, 0.6, 0, 0, -1.0);
      for (const z of [-0.26, 0.26]) s.add(new BoxGeometry(0.08, 0.9, 0.06), BRASS, 0.3, 0.86, z, 0, 0, -1.0);
      for (const k of [-1, 1]) {
        g.ball(0.07, k * 0.8, 0.5, 0.42, AMB, 1, 1, 1, 5);
        g.box(0.05, 0.08, 0.14, k * 0.86, 0.3, -0.3, WHITE);
      }
      s.cyl(0.02, 0.02, 0.6, -0.55, 0.92, 0.25, DARK, 4);
      g.ball(0.06, -0.55, 1.56, 0.25, RED, 1, 1, 1, 5);
      ring(s, g, 0.02, AMB);
    },
    { cast: true, glowAnim: 'flicker' },
  );
  def(
    'x_spout',
    (s, g) => {
      g.cyl(0.07, 0.16, 1, 0, 0, 0, WHITE, 5);
      g.cyl(0.34, 0.34, 0.03, 0, 0.02, 0, AMB, 8);
    },
    { glowAnim: 'rise' },
  );
  def(
    'x_hoop',
    (s, g) => {
      // a ranging ring: the fleet's gunners practise through these. Graduated like a sight, lit red and amber. Radius 1
      s.torus(1, 0.045, 0, 0, 0, STEEL, 0, 0, 6.2832, 40);
      g.torus(1, 0.018, 0, 0, 0.05, RED, 0, 0, 6.2832, 40);
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * 6.2832,
          big = i % 6 === 0,
          L = big ? 0.2 : 0.09;
        (big ? g : s).add(new BoxGeometry(L, 0.02, 0.03), big ? AMB : DARK, Math.cos(a) * (0.96 - L / 2), Math.sin(a) * (0.96 - L / 2), 0, 0, 0, a);
      }
      // (r13, DRE-H3: from across the rock the rings over Escape Velocity read as "rings hanging in the air" with nothing to
      //  hold them. Each of the four clamp blocks is now a STATION-KEEPING POD: the clamp on the ring, the pod's drum standing
      //  out from it, a band, and at its outer end two small thrusters in their bells, lit blue, holding the ring where it
      //  hangs, the same drive as the Tractor Beam's emitter drones.)
      for (let i = 0; i < 4; i++) {
        const a = i * 1.5708 + 0.7854,
          c = Math.cos(a),
          n = Math.sin(a);
        s.add(new BoxGeometry(0.16, 0.12, 0.22), DARK, c * 1.07, n * 1.07, 0, 0, 0, a);
        s.add(new CylinderGeometry(0.05, 0.06, 0.16, 8), SHELL, c * 1.2, n * 1.2, 0, 0, 0, a - Math.PI / 2);
        s.add(new TorusGeometry(0.058, 0.008, 3, 8), 0xb5483f, c * 1.2, n * 1.2, 0, Math.PI / 2, a + Math.PI / 2, 0); // (its axis along the drum)
        for (const k of [-0.03, 0.03]) {
          s.add(new CylinderGeometry(0.014, 0.024, 0.04, 6, 1, true), DARK, c * 1.3 - n * k, n * 1.3 + c * k, 0, 0, 0, a - Math.PI / 2);
          g.add(new CylinderGeometry(0.013, 0.013, 0.006, 6), [0.55, 1.1, 2.2], c * 1.318 - n * k, n * 1.318 + c * k, 0, 0, 0, a - Math.PI / 2);
        }
      }
    },
    { cast: false },
  );
  def(
    'x_coil',
    (s, g) => {
      g.torus(1, 0.03, 0, 0, 0, RED, 0, 0, 6.283, 40);
      g.torus(1.07, 0.012, 0, 0, 0, AMB, 0, 0, 6.283, 40);
    },
    { glowAnim: 'throb' },
  );
  def(
    'x_head',
    (s, g) => {
      // A PICKET MINE, long since made safe, adrift where the jump takes off. Two cast half-shells bolted together at a flange
      // round its middle; the horns all round it, each on its boss with its lead cap; a lifting eye on the top and the mooring
      // lug under it with a length of broken chain; the safing band, painted, across the flange; and the lamp that still works.
      // (The horns stand square out of the shell: each is turned onto its own direction.)
      s.surf('iron');
      s.add(new SphereGeometry(1, 14, 9), DARK, 0, 0, 0);
      s.surf('metal');
      s.add(new TorusGeometry(1.0, 0.07, 4, 24), 0x4a5068, 0, 0, 0, Math.PI / 2, 0, 0);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 6.2832;
        s.add(new BoxGeometry(0.07, 0.16, 0.07), STEEL, Math.cos(a) * 1.06, 0, Math.sin(a) * 1.06);
      }
      const q = new Quaternion();
      for (let i = 0; i < 12; i++) {
        // (twelve directions spread over the ball: a spiral, skipping the poles, where the eye and the lug are)
        const y = 0.82 - (i / 11) * 1.64,
          r = Math.sqrt(1 - y * y),
          a = i * 2.39996,
          d = new Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
        if (Math.abs(d.y) < 0.3) d.y = 0.3 * Math.sign(d.y || 1); // (off the flange and its band)
        d.normalize();
        q.setFromUnitVectors(UP, d);
        for (const [geo, col, at] of [
          [new CylinderGeometry(0.13, 0.15, 0.12, 8), STEEL, 1.0],
          [new CylinderGeometry(0.055, 0.08, 0.36, 6), STEEL, 1.2],
          [new CylinderGeometry(0.035, 0.07, 0.1, 6), 0x9a8a70, 1.42],
        ]) {
          geo.applyQuaternion(q);
          s.add(geo, col, d.x * at, d.y * at, d.z * at);
        }
      }
      s.add(new TorusGeometry(0.12, 0.035, 4, 8), STEEL, 0, 1.08, 0);
      s.add(new CylinderGeometry(0.14, 0.18, 0.18, 8), STEEL, 0, -1.02, 0);
      for (let k = 0; k < 3; k++) s.add(new TorusGeometry(0.07, 0.022, 3, 6), DARK, 0, -1.17 - k * 0.12, 0, 0, k % 2 ? Math.PI / 2 : 0, 0);
      s.surf('paint');
      s.add(new CylinderGeometry(1.025, 1.025, 0.16, 24, 1, true), 0xc8a030, 0, 0.12, 0);
      s.surf(null);
      s.box(0.16, 0.08, 0.16, 0, 1.13, 0.0, DARK);
      g.ball(0.11, 0, 1.24, 0, RED, 1, 1, 1, 5);
      g.torus(1.03, 0.012, 0, 0.12, 0, AMB, Math.PI / 2, 0, 6.283, 24);
    },
    { anim: 'spin' }, // (no `glowAnim`: a glow with its own animation does not turn with the shell, and the band's light and the lamp stood still while the mine tumbled: the motion sheet of 12 December)
  );
}
