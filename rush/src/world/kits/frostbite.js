// A kit: the props a circuit's routes, gaps and open stretches are dressed with, named in its `meta.theme.extras.kit`. One file, found by the
// build (tools/registry.mjs); delete the file and the kit is gone, and a circuit that still asks for it gets the bare minimum.
// Boreas: snow, glacier blue, timber, warm windows
import { Color, BufferGeometry, BufferAttribute, TorusGeometry, BoxGeometry, ConeGeometry, CylinderGeometry, Matrix4, Mesh, Quaternion, Vector3 } from 'three';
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
  // A SERAC: a block of glacier ice broken off and standing on the lake's shoulder. Radius 1, about 3.3 tall. (Round 14 and
  // before: "a stand of ice", six-sided crystals with smooth faces and a flat glowing ring round their feet: "smooth
  // untextured prisms with a flat glowing ring".) Now broken ice: a tall leaning tower and two lower ones, each in TIERS that
  // step in and out where the ice sheared (every face its own plane: the ice material draws them flat, frosted, cracked
  // and clear), deep blue at the foot going pale up the block, a cap of snow on each top that hangs over its lip; a slab
  // fallen against the tower, broken blocks and a drift of snow round the foot. Drawn in the lake's own ice (`mat: 'ice'`,
  // render/Ice.js); no light: the seracs stand 35 m off the line, and a lit ring on the ice was what read as a toy.
  def(
    'x_serac',
    (s) => {
      let seed = 1;
      const rnd = () => {
          const v = Math.sin(seed++ * 12.9898 + 4.1) * 43758.5453;
          return v - Math.floor(v);
        },
        DEEP = 0x2f78b4,
        PALE = 0x8cc4e0,
        SNOW = 0xf4f8ff;
      // one tier: a ring of n corners at the foot (radius r0, each corner its own way out), a ring at the head (r1) on a sloping
      // plane (y = h + tx x + tz z); sides and top, no bottom (it stands on the tier under it or in the snow). Returns the head
      // ring, so the next tier or the snow can sit on it.
      const tier = (n, r0, r1, fx, y0, fz, h, tx, tz, ox, oz, c0, c1, turn) => {
        const foot = [],
          head = [];
        for (let k = 0; k < n; k++) {
          const a = turn + (k / n) * 6.2832 + (rnd() - 0.5) * (2.6 / n),
            j0 = 0.7 + rnd() * 0.55,
            j1 = 0.62 + rnd() * 0.7;
          foot.push([fx + Math.cos(a) * r0 * j0, y0, fz + Math.sin(a) * r0 * j0]);
          const hx = ox + Math.cos(a) * r1 * j1,
            hz = oz + Math.sin(a) * r1 * j1;
          head.push([hx, y0 + h + tx * (hx - ox) + tz * (hz - oz) + (rnd() - 0.5) * h * 0.08, hz]);
        }
        const P = [],
          C = [],
          A = new Color(c0),
          B = new Color(c1),
          put = (v, c) => {
            P.push(...v);
            C.push(c.r, c.g, c.b);
          };
        for (let k = 0; k < n; k++) {
          const k2 = (k + 1) % n;
          (put(foot[k], A), put(head[k2], B), put(foot[k2], A));
          (put(foot[k], A), put(head[k], B), put(head[k2], B));
        }
        const mid = [head.reduce((q, v) => q + v[0], 0) / n, head.reduce((q, v) => q + v[1], 0) / n, head.reduce((q, v) => q + v[2], 0) / n];
        for (let k = 0; k < n; k++) (put(mid, B), put(head[(k + 1) % n], B), put(head[k], B));
        const geo = new BufferGeometry();
        geo.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
        geo.setAttribute('color', new BufferAttribute(new Float32Array(C), 3));
        geo.computeVertexNormals();
        s.add(geo, 0xffffff);
        return { head, mid };
      };
      // the snow on a top: a thin slab on the head ring, out over its lip and drooping there, its crown rounded up
      const snow = (t, d = 0.11) => {
        const n = t.head.length,
          P = [],
          ring = t.head.map((v) => [t.mid[0] + (v[0] - t.mid[0]) * 1.12, v[1] - 0.05, t.mid[2] + (v[2] - t.mid[2]) * 1.12]),
          top = t.head.map((v) => [t.mid[0] + (v[0] - t.mid[0]) * 0.78, v[1] + d * 0.75, t.mid[2] + (v[2] - t.mid[2]) * 0.78]),
          crown = [t.mid[0], t.mid[1] + d * 0.85, t.mid[2]];
        for (let k = 0; k < n; k++) {
          const k2 = (k + 1) % n;
          P.push(...ring[k], ...top[k2], ...ring[k2], ...ring[k], ...top[k], ...top[k2], ...crown, ...top[k2], ...top[k]);
          // (its underside, out past the lip, so the overhang is not seen through from below)
          P.push(...ring[k], ...ring[k2], ...t.head[k2], ...ring[k], ...t.head[k2], ...t.head[k]);
        }
        const geo = new BufferGeometry();
        geo.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
        geo.computeVertexNormals();
        s.add(geo, SNOW);
      };
      // a tower: two or three tiers stacked, each standing back from the broken head of the one under it, narrower, leaning
      // on; the top one's head tilted steeply (where it broke) and under its snow
      const tower = (x, z, h, r, n, lean, turn) => {
        const tiers = h > 2 ? 3 : 2;
        let y = -0.1,
          rr = r,
          fx = x,
          fz = z;
        for (let i = 0; i < tiers; i++) {
          const last = i === tiers - 1,
            hh = (h / tiers) * (0.85 + rnd() * 0.3),
            r1 = rr * (0.76 + rnd() * 0.14),
            ox = fx + lean[0] * hh,
            oz = fz + lean[1] * hh,
            tilt = last ? 1.5 : 0.14,
            t = tier(
              n,
              rr,
              r1,
              fx,
              y,
              fz,
              hh,
              (rnd() - 0.5) * tilt,
              (rnd() - 0.5) * tilt,
              ox,
              oz,
              i === 0 ? DEEP : PALE,
              last ? 0xa8d4ea : PALE,
              turn + i * 0.45,
            );
          if (last) snow(t);
          y = t.mid[1] - 0.03;
          rr = r1 * (0.86 + rnd() * 0.08);
          fx = t.mid[0];
          fz = t.mid[2];
        }
      };
      s.surf(null);
      tower(0, 0, 3.3, 0.62, 6, [0.07, -0.06], 0.3);
      tower(0.62, 0.38, 2.2, 0.42, 5, [0.14, -0.03], 1.4);
      tower(-0.58, -0.3, 1.6, 0.4, 5, [-0.1, 0.08], 2.2);
      // a slab broken off the tower, fallen against its foot
      s.add(new BoxGeometry(0.62, 1.5, 0.22), PALE, 0.15, 0.55, -0.66, -0.55, 0.4, 0.12, 1, 1, 1, DEEP);
      // broken blocks round the foot, and the snow drifted against them
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + 0.5,
          d = 0.82 + (i % 2) * 0.16,
          w = 0.2 + rnd() * 0.16;
        s.add(new BoxGeometry(w * 1.3, w, w), i % 2 ? PALE : DEEP, Math.cos(a) * d, w * 0.3, Math.sin(a) * d, rnd() * 0.8, -a, rnd() * 0.6, 1, 1, 1, PALE);
      }
      s.surf('snow');
      s.dome(1.05, 0, -0.06, 0, SNOW, 0.16, 10);
      s.surf(null);
    },
    { cast: true, mat: 'ice', lod: false }, // (the lake's ice. No far version: five of them)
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
