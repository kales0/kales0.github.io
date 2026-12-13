// A kit: the props a circuit's routes, gaps and open stretches are dressed with, named in its `meta.theme.extras.kit`. One file, found by the
// build (tools/registry.mjs); delete the file and the kit is gone, and a circuit that still asks for it gets the bare minimum.
// Boreas in the break-up: sea ice, old bone, slate hide, and the leviathans' own cold light
import {
  BufferGeometry,
  BufferAttribute,
  TorusGeometry,
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Matrix4,
  Mesh,
  Quaternion,
  Shape,
  Vector3,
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
export const traits = { pier: [0x8fd0e4, 0xfff4f6] };

export function props(def) {
  const ICE = 0xd8f0f6,
    DICE = 0x8fd0e4,
    DEEP = 0x4aa6c8,
    SNOW = 0xfff4f6,
    BONE = 0xe9e0cc,
    DBONE = 0xb8aa92,
    HIDE = 0x33435f,
    DARK = 0x1f2940,
    WATER = 0x0b2233,
    ROPE = 0xb89a68,
    GL = [0.45, 2.5, 2.9],
    GL2 = [3.2, 1.1, 1.9];
  const ring = (g) => {
    g.torus(1.0, 0.014, 0, 0.03, 0, GL, Math.PI / 2, 0, 6.2832, 36);
  };
  // (round 13) A SLAB OF BROKEN FLOE: the outline a plate of sea ice breaks into (five to seven straight edges, no two alike),
  // `w` across, `d` deep, `th` thick, its faces flat and its edges chamfered where it was ground against the next one. Lies in
  // X-Z, its middle at the origin, its underside at y 0. (issues/wake-gpu2.md: x_ridge's slabs were thin boxes, "shards like
  // playing cards"; wake-r13 WAK-R5: the plates round the fin holes "plain boxes".)
  const slab = (w, d, th, seed) => {
    let q = seed * 9301 + 49297;
    const rnd = () => (q = (q * 9301 + 49297) % 233280) / 233280;
    const n = 5 + Math.floor(rnd() * 3),
      sh = new Shape(),
      bev = Math.min(th * 0.22, 0.05);
    for (let i = 0; i < n; i++) {
      const a = ((i + rnd() * 0.6) / n) * 6.2832,
        r = 0.72 + rnd() * 0.28,
        x = Math.cos(a) * r * (w / 2 - bev),
        y = Math.sin(a) * r * (d / 2 - bev);
      i ? sh.lineTo(x, y) : sh.moveTo(x, y);
    }
    sh.closePath();
    const g = new ExtrudeGeometry(sh, { depth: th - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 1, curveSegments: 1 });
    // (the shape's X-Y is the slab's X-Z, its depth the slab's height: turn it to lie flat, underside on y 0)
    g.rotateX(-Math.PI / 2);
    g.translate(0, bev, 0);
    return g;
  };
  def(
    'x_ridge',
    (s, g) => {
      // a pressure ridge: slabs of floe shoved up on end and frozen where they stopped. Radius 1 (drawn about 15 m across)
      // (round 13: the slabs were nine boxes 0.22 thick turned every way, "shards like playing cards" on the card from the seat.
      //  Now each a broken plate of floe with its own outline and chamfered edges, thick as a floe is (a fifth of a metre to a
      //  third at this size: 2.5-4 m drawn), leaning on each other along a crest, the tallest in the middle, the rubble of
      //  smaller ones at their feet, and the snow drifted into the lee)
      for (let i = 0; i < 9; i++) {
        const t = (i - 4) / 4, // (along the crest, -1..1)
          h = 1.55 - Math.abs(t) * 0.7 + (i % 3) * 0.12,
          lean = (i % 2 ? 1 : -1) * (0.28 + (i % 3) * 0.1),
          x = t * 0.78,
          z = (i % 2 ? -1 : 1) * 0.1;
        s.add(
          slab(0.62 - Math.abs(t) * 0.1, h, 0.2 + (i % 3) * 0.05, 11 + i),
          i % 3 ? ICE : i % 2 ? DICE : DEEP,
          x,
          h * 0.36,
          z,
          Math.PI / 2 + lean,
          0.35 * t + (i % 2) * 0.3,
          0,
        );
      }
      for (let i = 0; i < 7; i++) {
        const a = i * 2.1 + 0.4,
          r = 0.55 + (i % 3) * 0.14,
          w = 0.28 + (i % 3) * 0.08;
        s.add(
          slab(w, w * 0.8, 0.1 + (i % 2) * 0.05, 31 + i),
          i % 2 ? ICE : DICE,
          Math.cos(a) * r,
          -0.02,
          Math.sin(a) * r * 0.6,
          0.3 * Math.sin(a * 1.3),
          a,
          0.35 * Math.cos(a),
        );
      }
      s.rock(0.62, 0, 0.0, 0.18, SNOW, 1.5, 0.3, 0.9, 9, 1, 0.3, ICE);
      ring(g);
    },
    { cast: true, mat: 'ice' },
  );
  def(
    'x_fin',
    (s, g) => {
      // a calf under the floe with its fin through it, the ice breaking ahead of it. Radius 1, travels along X
      s.add(new ConeGeometry(0.62, 2.5, 5), HIDE, 0.06, 1.2, 0, 0, 0, 0.3, 1, 1, 0.2);
      s.add(new ConeGeometry(0.4, 1.2, 4), DARK, -0.5, 0.56, 0, 0, 0, 0.9, 1, 1, 0.2);
      for (let i = 0; i < 5; i++)
        (g.ball(0.05, 0.3 - i * 0.06, 0.5 + i * 0.36, 0.14 - i * 0.02, i % 2 ? GL2 : GL, 1, 1, 1, 4),
          g.ball(0.05, 0.3 - i * 0.06, 0.5 + i * 0.36, -0.14 + i * 0.02, i % 2 ? GL2 : GL, 1, 1, 1, 4));
      s.cyl(0.86, 0.9, 0.05, 0, 0.0, 0, WATER, 9);
      // the floe broken round the hole and tipped up out of it (round 13, WAK-R5: these were eight plain boxes): broken plates,
      // their inner edges lifted by the fin, their outer edges still in the floe
      s.surf('paint'); // (broken floe: clear ice, smooth, not wind-worked snow)
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * 6.283 + 0.3 + (i % 2) * 0.12,
          w = 0.42 + (i % 3) * 0.07;
        s.add(
          slab(w, w * 0.78, 0.11 + (i % 2) * 0.03, 51 + i),
          i % 2 ? ICE : DICE,
          Math.cos(a) * 0.9,
          0.0,
          Math.sin(a) * 0.9,
          0.0,
          -a,
          -(0.32 + (i % 3) * 0.1),
        );
      }
      s.surf(null);
      ring(g);
    },
    { cast: true, anim: 'bob' },
  );
  def(
    'x_spout',
    (s, g) => {
      g.cyl(0.07, 0.14, 1, 0, 0, 0, [2.4, 2.6, 2.8], 5);
      g.cyl(0.36, 0.36, 0.03, 0, 0.02, 0, GL, 8);
    },
    { glowAnim: 'rise' },
  );
  def(
    'x_hoop',
    (s, g) => {
      // A RIB BENT ROUND AND BOUND: old bone, and a line of their light let into it. Radius 1 (drawn some 23 m across a gap).
      // (r12, WAK-1's sheet: the eight bindings were plain cubes 4.6 m on a side, read from the car as cardboard boxes stuck
      //  on a smooth hexagonal tube.) Now eight lengths of rib, each swelling to a knuckle at its ends where it meets the next
      //  (a long bone's head), the joint lashed with a fat turn of hide rope over the knuckle and pinned through with a peg;
      //  the bone fluted faintly along its length. The light runs in two seams along its faces, under the lashings.
      const N = 8,
        seg = (a) => {
          const f = ((((a / 6.2832) * N) % 1) + 1) % 1;
          return Math.min(f, 1 - f); // (0 at a joint, 0.5 in the middle of a length)
        },
        tube = new TorusGeometry(1, 0.07, 6, 48), // (six round: eight cost the start line, where six of these are in view, more than its budget)
        P = tube.attributes.position;
      for (let k = 0; k < P.count; k++) {
        const x = P.getX(k),
          y = P.getY(k),
          z = P.getZ(k),
          a = Math.atan2(y, x),
          cx = Math.cos(a),
          cy = Math.sin(a),
          ox = x - cx,
          oy = y - cy, // (out from the middle of the tube, in the ring's plane)
          b = Math.atan2(z, ox * cx + oy * cy),
          k1 = 1 + 0.26 * (1 - Math.min(1, seg(a) / 0.16)) ** 2 + 0.035 * Math.cos(b * 5 + a * 3);
        P.setXYZ(k, cx + ox * k1, cy + oy * k1, z * k1);
      }
      tube.computeVertexNormals();
      s.add(tube, BONE);
      g.torus(1, 0.02, 0, 0, 0.066, GL, 0, 0, 6.2832, 24);
      g.torus(1, 0.02, 0, 0, -0.066, GL, 0, 0, 6.2832, 24);
      for (let i = 0; i < N; i++) {
        const a = (i / N) * 6.2832;
        s.surf('cloth');
        for (const d of [0]) {
          const f = (Math.abs(d) * N) / 6.2832,
            w = new TorusGeometry(0.07 * (1 + 0.26 * (1 - Math.min(1, f / 0.16)) ** 2) + 0.006, 0.026, 4, 8); // (one fat turn of hide over the knuckle) // (hard on the bone: sunk into it a little, never standing off it)
          w.rotateX(Math.PI / 2); // (its axis along the ring at this point)
          s.add(w, ROPE, Math.cos(a + d), Math.sin(a + d), 0, 0, 0, a + d);
        }
        s.surf(null);
        // the peg through the knuckle, square to the ring's plane, standing proud of the bone both sides
        s.add(new CylinderGeometry(0.014, 0.012, 0.25, 5), DBONE, Math.cos(a), Math.sin(a), 0, Math.PI / 2, 0, 0);
      }
    },
    { cast: false },
  );
  def(
    'x_head',
    (s, g) => {
      // a calf's skull on a cairn of ice: both tusks, and somebody has put lamps in the eyes
      s.rock(1, 0, 0, 0, BONE, 0.7, 0.62, 1.0, 4, 1, 0.18, DBONE);
      s.add(new BoxGeometry(0.66, 0.3, 1.2), BONE, 0, -0.2, 1.1, 0.12, 0, 0);
      for (const k of [-1, 1]) {
        g.ball(0.13, k * 0.5, 0.12, 0.5, GL, 1, 1, 1, 5);
        s.add(new ConeGeometry(0.09, 1.6, 5), BONE, k * 0.24, -0.26, 2.3, Math.PI / 2, 0, 0);
      }
    },
    { glowAnim: 'flicker' },
  );
}
