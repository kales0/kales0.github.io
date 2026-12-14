// A kit: the props a circuit's routes, gaps and open stretches are dressed with, named in its `meta.theme.extras.kit`. One file, found by the
// build (tools/registry.mjs); delete the file and the kit is gone, and a circuit that still asks for it gets the bare minimum.
// High orbit: white hull, violet and teal light
import {
  BufferGeometry,
  BufferAttribute,
  TorusGeometry,
  BoxGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  Matrix4,
  Mesh,
  Quaternion,
  Vector3,
} from 'three';
import { tubeGeo } from '../ShowTools.js';
import { crabsSetup } from '../Crabs.js';
import { CREATURE, creaturesSetup } from '../Creatures.js';
import { propKit } from '../SceneryBase.js';
import { Geo } from '../Geo.js';
import { flameSpots } from '../props/softflame.js';
import { Sparks } from '../../render/Particles.js';
import { TrackFrame } from '../../track/Track.js';
import { TF, UP, lean } from '../KitTools.js';

/** How this kit's pieces behave: `pier` the two colours of what a route stands on, `hoop` how its hoops turn and burst ('ember', 'frost', 'fire', 'warp' or plain),
 * `spout` the colour of what its vents throw up and whether that is `hot`, `coilDrop` how far its coils hang below the road. */
export const traits = { pier: [0x4a5068, 0x8a90a8], hoop: 'warp', spout: [1.6, 0.8, 2.6], hot: true, coilDrop: 0 };

export function props(def) {
  // Freight. A container is ribbed down its sides and across its roof, framed in dark steel, has door bars at one end,
  // a painted band and a lit tag; the stack and the tug are built from them. Both wear a thin ring of light at the height
  // of a car's nose that shows exactly how much room they take.
  const HULL = 0xd8dce8,
    STEEL = 0x8b93a5,
    DARK = 0x2a2e3c,
    AMBER = 0xffc247,
    TEAL = [0.4, 2.8, 2.6],
    VIOLET = [2.4, 0.8, 3.4],
    RED = [3.2, 0.5, 0.4],
    SUN = [3.4, 1.6, 0.3];
  const bx = (G, w, h, d, x, y, z, col, rz = 0) => G.add(new BoxGeometry(w, h, d), col, x, y, z, 0, 0, rz);
  // THIS FLEET'S FIGURES (as on the station's walls and the Dreadnought's decks): a spine and strokes, no Earth letter or digit.
  // figure(G, n, x, y, z, h, k, col): figure n, h high, painted on a side wall that faces k·x, its foot at y, centred on z.
  const FIG = [
    [0.3, 0, 0.3, 1, 0.52, 0.5, 0.52, 0.5],
    [0.3, 0, 0.3, 1, 0.05, 0.65, 0.55, 0.85],
    [0.3, 0, 0.3, 1, 0.05, 0.65, 0.55, 0.85, 0.05, 0.35, 0.55, 0.55],
    [0.3, 0, 0.3, 1, 0.05, 0.85, 0.55, 0.65],
    [0.3, 0, 0.3, 1, 0.05, 0.85, 0.55, 0.65, 0.05, 0.55, 0.55, 0.35],
    [0.3, 0, 0.3, 1, 0.05, 0.65, 0.55, 0.85, 0.05, 0.55, 0.55, 0.35],
    [0.3, 0, 0.3, 1, 0.05, 0.5, 0.55, 0.7, 0.08, 0.18, 0.08, 0.18],
    [0.3, 0, 0.3, 1, 0.05, 0.65, 0.55, 0.85, 0.05, 0.35, 0.55, 0.55, 0.05, 0.05, 0.55, 0.25],
    [0.3, 0, 0.3, 1, 0.05, 0.85, 0.55, 0.65, 0.52, 0.3, 0.52, 0.3],
    [0.3, 0, 0.3, 1, 0.05, 0.35, 0.55, 0.55, 0.05, 0.25, 0.55, 0.05],
  ];
  const figure = (G, n, x, y, z, h, k, col) => {
    const f = FIG[n % 10];
    for (let i = 0; i < f.length; i += 4) {
      const dz = -k * (f[i + 2] - f[i]) * h, // (seen from outside the wall, the figure's right is -k·z)
        dy = (f[i + 3] - f[i + 1]) * h;
      G.add(
        new BoxGeometry(0.008, h * 0.12, Math.hypot(dz, dy) + h * 0.12),
        col,
        x,
        y + ((f[i + 1] + f[i + 3]) / 2) * h,
        z - k * ((f[i] + f[i + 2]) / 2 - 0.3) * h,
        -Math.atan2(dy, dz),
        0,
        0,
      );
    }
  };
  const container = (s, g, w, h, d, x, y, z, ry, col, rib, tag) => {
    // (Every layer of it stands out of the one under it by a clear step, so that no two faces lie in one plane: the skin; the
    //  ribs pressed out of it, 0.016 proud; the band painted across them, 0.012 proud of the ribs; the rails along its edges,
    //  0.03; the corner posts that carry it, 0.045. Rails and ribs are kept apart in height as well. A rib once lay a hair off
    //  the skin's own face and the two fought, thirty-seven pairs of them on the stack.)
    const c = new Geo(),
      l = new Geo(),
      n = Math.max(4, Math.round(d / 0.15)),
      dz = d / n;
    bx(c, w, h, d, 0, h / 2, 0, col);
    for (let i = 0; i < n; i++) {
      const zz = -d / 2 + (i + 0.5) * dz;
      for (const k of [-1, 1]) bx(c, 0.016, h * 0.76, dz * 0.45, k * (w / 2 + 0.008), h / 2, zz, rib);
      bx(c, w * 0.86, 0.016, dz * 0.45, 0, h + 0.008, zz, rib);
    }
    // r12 (STA-1, seen from the seat at s 10380-10440: "big dark plain blocks right of the road"): the stack's ENDS face the
    // driver coming up to it, and they were bare skin between the rails, 4.5 m of one flat colour at the stack's size. Both
    // ends are now corrugated like the sides (upright ribs between the corner posts, clear of the rails above and below,
    // and clear of the door seam and locking bars at the door end), the far end carries the side's painted band, and each
    // end has two marker lamps under its top rail, so the end reads as a container face in the dark as well as in the sun.
    {
      const ne = Math.max(4, Math.round((w - 0.16) / 0.13)),
        pe = (w - 0.16) / ne,
        bars = [0, w * 0.17, -w * 0.17, w * 0.34, -w * 0.34];
      for (let i = 0; i < ne; i++) {
        const xx = -(w - 0.16) / 2 + (i + 0.5) * pe;
        bx(c, pe * 0.45, h - 0.14, 0.016, xx, h / 2, d / 2 + 0.008, rib); // (0.07 clear of the end rails: their faces are a mm off the ribs')
        if (bars.every((b) => Math.abs(b - xx) > pe * 0.225 + 0.025)) bx(c, pe * 0.45, h - 0.14, 0.016, xx, h / 2, -d / 2 - 0.008, rib);
      }
      bx(c, w * 0.62, h * 0.17, 0.016, 0, h * 0.6, d / 2 + 0.024, 0xf4f6fa);
      for (const kx of [-1, 1]) for (const kz of [-1, 1]) bx(l, 0.035, 0.024, 0.02, kx * (w / 2 - 0.1), h - 0.08, kz * (d / 2 + 0.02), kx > 0 ? SUN : RED);
    }
    // the corner posts, on their feet (sunk a little into what it stands on)
    // (this kit's props are made a metre across and drawn ten times that: a step of a centimetre here is ten there, and Geo's
    //  own cure for flush faces works in steps of a centimetre or two: every step below is a centimetre and a half or more)
    for (const kx of [-1, 1]) for (const kz of [-1, 1]) bx(c, 0.09, h + 0.05, 0.09, (kx * w) / 2, (h + 0.05) / 2 - 0.02, (kz * d) / 2, DARK);
    for (const yy of [0.045, h - 0.045]) {
      for (const k of [-1, 1]) {
        bx(c, 0.06, 0.06, d - 0.04, (k * w) / 2, yy, 0, DARK);
        bx(c, w - 0.04, 0.034, 0.034, 0, yy, (k * d) / 2, DARK); // (slighter than the rails along: no face of one in a face of the other)
      }
    }
    // the doors: the seam, the locking bars, the handles
    // (each a clear step out from the last, and out past the rails across the door end, which they cross on a short box)
    bx(c, 0.02, h * 0.8, 0.02, 0, h / 2, -d / 2 - 0.02, DARK);
    for (const k of [-1, 1]) {
      for (const q of [0.17, 0.34]) bx(c, 0.022, h * 0.8, 0.022, k * w * q, h / 2, -d / 2 - 0.029, 0xb8c0d0);
      bx(c, w * 0.12, 0.03, 0.03, k * w * 0.255, h * 0.45, -d / 2 - 0.055, AMBER);
    }
    // the corner castings at the head and foot of every post, proud of it (their twist-lock slots, a centimetre deep at this
    // size, were folded inside out by Geo's settling of flush faces: left to the texture)
    const cw = w > 0.6 ? 0.2 : 0.15;
    for (const kx of [-1, 1])
      for (const kz of [-1, 1])
        for (const [yy, hh] of [
          [0.0325, 0.135],
          [h - 0.03, 0.15],
        ]) {
          // (r11: the castings stand clear of everything they meet: 3 cm wider than the post each side, the top ones 4.5 cm proud
          //  of the roof and the bottom ones 2.5 cm over the rails' tops. At 0.115 and level with the roof Geo's cure grew them to
          //  within a centimetre of the roof, posts and rails, and they fought there: the zfight audit, 31 pairs on the stack.)
          bx(c, cw, hh, cw, (kx * w) / 2, yy, (kz * d) / 2, DARK); // (r12, STA-6: 0.2 across on the big boxes, so their faces stand clear of the posts' after Geo's settling: at 0.15 they met within 2 mm; on the small crate 0.15, clear of its placard)
        }
    for (const k of [-1, 1]) {
      // the hazard placard (a square on its corner, white on a red border) and the container's number in the fleet's figures
      // (r13, STA-R3: the placard is bolted on over the ribs a few degrees out of their plane, its back sunk into them, and its
      //  white face is a plate on it a few degrees out of the red's: no face of the three in another's plane. Set parallel, the
      //  white 7 mm off the red, both of its faces lay in the red's planes (the audit's six pairs), and any step under Geo's
      //  1.2 cm made its cure grow one through the other)
      c.add(new BoxGeometry(0.016, 0.13, 0.13), 0xd23a30, k * (w / 2 + 0.017), h * 0.36, -d * 0.3, Math.PI / 4, 0, 0.07 * k);
      c.add(new BoxGeometry(0.018, 0.1, 0.1), 0xf4f6fa, k * (w / 2 + 0.028), h * 0.36, -d * 0.3, Math.PI / 4, 0.06, 0);
      for (let q = 0; q < 3; q++)
        figure(
          c,
          (w * 7 + d * 3 + q * 4 + (k > 0 ? 1 : 0)) | 0,
          k * (w / 2 + 0.045), // (r12, STA-6: proud of the top rail, which it crosses: it was 4 mm off the rail's face)
          h * 0.82,
          -d * 0.36 + q * 0.11 * (k > 0 ? -1 : 1) + (k > 0 ? 0.22 : 0),
          0.13,
          k,
          0xf4f6fa,
        );
      bx(c, 0.016, h * 0.17, d * 0.56, k * (w / 2 + 0.024), h * 0.6, d * 0.1, 0xf4f6fa);
      bx(l, 0.01, h * 0.09, d * 0.16, k * (w / 2 + 0.037), h * 0.6, d * 0.24, tag);
      for (let q = 0; q < 3; q++) bx(l, 0.01, 0.034, 0.034, k * (w / 2 + 0.021), h * 0.2, -d / 2 + 0.16 + q * 0.07, q ? TEAL : RED);
    }
    s.add(c.build(), [1, 1, 1], x, y, z, 0, ry, 0);
    g.add(l.build(), [1, 1, 1], x, y, z, 0, ry, 0);
  };
  def(
    'x_crate',
    (s, g) => {
      // a stack left on the deck: two containers on a magnetic pallet and a third dropped across them. Radius 1
      s.box(1.78, 0.07, 1.56, 0, 0.02, 0, DARK);
      s.box(1.86, 0.03, 1.64, 0, 0, 0, STEEL);
      for (const kz of [-1, 1]) for (let i = 0; i < 8; i++) bx(s, 0.09, 0.075, 0.02, -0.77 + i * 0.22, 0.056, kz * 0.785, AMBER, 0.5);
      // the pallet's magnetic clamps at its corners, each a housing with a lit status lens, and lit studs along its long edges
      for (const kx of [-1, 1])
        for (const kz of [-1, 1]) {
          s.box(0.16, 0.085, 0.1, kx * 0.84, 0.025, kz * 0.74, STEEL); // (r12: its end face was in a corner post's)
          s.box(0.1, 0.03, 0.1, kx * 0.84, 0.11, kz * 0.74, DARK);
          g.cyl(0.035, 0.035, 0.02, kx * 0.84, 0.125, kz * 0.74, TEAL, 6);
        }
      for (const kz of [-1, 1]) for (let i = -2; i <= 2; i++) g.box(0.05, 0.02, 0.025, i * 0.3, 0.025, kz * 0.8, i % 2 ? TEAL : AMBER);
      // (r13, STA-R3: 0.74 wide and 0.22 apart, so the castings of one, 0.2 across, stand 2 cm clear of the other's: at 0.78 and
      //  0.1 apart a casting stood 4.5 cm into the next box's corner post and their faces fought)
      container(s, g, 0.74, 0.8, 1.34, -0.48, 0.09, 0, 0, 0x8672d8, 0xa594ee, TEAL);
      container(s, g, 0.74, 0.8, 1.34, 0.48, 0.09, 0.05, 3.1416, 0xd8dce8, 0xb4bccc, VIOLET);
      container(s, g, 0.8, 0.62, 1.16, 0.04, 0.925, -0.02, 0.26, 0x35a6ba, 0x5cc6d8, SUN); // (on its corner posts, on the roofs of the two under it)
      // the lashings over the top one, standing clear of its ribs and rails and stopping short of what it lies on
      for (const k of [-1, 1])
        s.add(new BoxGeometry(0.94, 0.625, 0.04), AMBER, 0.04 + Math.sin(0.26) * 0.3 * k, 1.2675, -0.02 + Math.cos(0.26) * 0.3 * k, 0, 0.26, 0);
      // (the beacon's mast, on the pallet's clamp housing at the corner the containers leave clear: r12, STA-6, it stood up through
      //  a container's corner post, its foot in the post's)
      s.cyl(0.02, 0.02, 1.86, 0.9, 0.06, -0.765, STEEL, 5);
      g.ball(0.075, 0.9, 1.99, -0.765, SUN, 1, 1, 1, 6);
      g.torus(1.0, 0.022, 0, 0.14, 0, TEAL, Math.PI / 2, 0, 6.2832, 28);
    },
    { cast: true, glowAnim: 'flicker' },
  );
  def(
    'x_hauler',
    (s, g) => {
      // a freight tug at work: a hover sled with a cab, a container clamped on its back and a crate lashed on top. Radius 1, cab at +Z
      s.box(1.24, 0.14, 1.9, 0, 0.36, 0, HULL);
      s.box(1.0, 0.1, 1.7, 0, 0.27, 0, DARK);
      for (const k of [-1, 1]) {
        s.box(0.05, 0.08, 1.8, k * 0.64, 0.46, 0, STEEL);
        s.box(1.28, 0.12, 0.08, 0, 0.34, k * 0.97, DARK);
        for (let i = 0; i < 6; i++) bx(s, 0.09, 0.08, 0.02, -0.5 + i * 0.2, 0.385, k * 1.014, AMBER, 0.5); // (r13: 0.08 tall, 1.2 cm under the container's castings: the end ones' faces were in theirs)
        for (let i = 0; i < 5; i++) g.box(0.03, 0.03, 0.09, k * 0.668, 0.47, -0.7 + i * 0.35, k > 0 ? TEAL : VIOLET);
        g.box(0.3, 0.05, 0.03, k * 0.42, 0.38, -1.02, RED);
        g.box(0.2, 0.07, 0.03, k * 0.34, 0.6, 0.96, [3, 2.8, 2.2]);
        // what holds it up: four lift pods, each a lit plate with rings of wash falling away under it
        for (const z of [-0.62, 0.62]) {
          s.box(0.3, 0.15, 0.42, k * 0.6, 0.29, z, STEEL); // (stopping short of the deck's ends: its end faces were in theirs)
          s.box(0.32, 0.03, 0.2, k * 0.6, 0.44, z, DARK);
          g.cyl(0.17, 0.17, 0.02, k * 0.6, 0.265, z, [0.7, 3.0, 3.2], 8);
          g.torus(0.2, 0.014, k * 0.6, 0.16, z, VIOLET, Math.PI / 2, 0, 6.2832, 12);
          g.torus(0.13, 0.012, k * 0.6, 0.06, z, VIOLET, Math.PI / 2, 0, 6.2832, 10);
        }
        // the clamps: an upright off the deck's edge, and its jaw over onto the container's side, a hair off its ribs
        for (const z of [-0.72, 0.14]) {
          s.box(0.1, 0.52, 0.14, k * 0.6, 0.5, z, STEEL);
          s.box(0.098, 0.06, 0.17, k * 0.619, 1.0, z, AMBER);
        }
      }
      g.box(0.5, 0.02, 1.5, 0, 0.255, 0, TEAL);
      s.box(0.98, 0.3, 0.46, 0, 0.5, 0.72, HULL);
      s.box(0.84, 0.26, 0.4, 0, 0.8, 0.73, 0x161c2c);
      s.box(0.9, 0.05, 0.46, 0, 1.06, 0.72, HULL);
      s.box(0.4, 0.1, 0.02, 0, 0.55, 0.955, DARK);
      for (const k of [-1, 1]) s.box(0.04, 0.26, 0.04, k * 0.42, 0.8, 0.93, HULL);
      g.box(0.72, 0.035, 0.03, 0, 1.0, 0.955, TEAL);
      s.cyl(0.03, 0.03, 0.1, 0.3, 1.11, 0.72, DARK, 5);
      g.ball(0.07, 0.3, 1.26, 0.72, SUN, 1, 1, 1, 6);
      s.cyl(0.012, 0.012, 0.62, -0.34, 1.11, 0.6, STEEL, 4);
      g.ball(0.03, -0.34, 1.75, 0.6, RED, 1, 1, 1, 4);
      container(s, g, 1.02, 0.84, 1.3, 0, 0.5, -0.27, 0, 0x8672d8, 0xa594ee, TEAL);
      // (the crate on its corner posts on the container's roof; its lashings clear of its ribs and posts, and short of the roof)
      container(s, g, 0.5, 0.36, 0.62, 0.12, 1.375, -0.42, 0.3, 0x35a6ba, 0x5cc6d8, VIOLET);
      for (const k of [-1, 1])
        s.add(new BoxGeometry(0.71, 0.37, 0.03), AMBER, 0.12 + Math.sin(0.3) * 0.16 * k, 1.595, -0.42 + Math.cos(0.3) * 0.16 * k, 0, 0.3, 0); // (r12: 0.71, its ends clear of the crate's ribs and castings)
      g.torus(1.0, 0.026, 0, 0.3, 0, TEAL, Math.PI / 2, 0, 6.2832, 28);
    },
    // (no `glowAnim`: a glow layer with its own animation does not bob with the body, and its lamps and ring were left behind in
    //  the air as the hauler rose and fell: the motion sheet of 12 December)
    { cast: true, anim: 'bob' },
  );
  // A SOLID LOFTED THROUGH SECTIONS along Z (each a convex outline [x, y] at its z, the same number of corners; ends closed; every
  // face turned outward, away from the middle): the way this universe builds its hulls (the same as scenery/Starfall.js's)
  const loft = (rings) => {
    const out = [],
      c = [0, 0, 0];
    let n = 0;
    for (const r of rings)
      for (const q of r.pts) {
        c[0] += q[0];
        c[1] += q[1];
        c[2] += r.z;
        n++;
      }
    for (let k = 0; k < 3; k++) c[k] /= n;
    const face = (a, b, d) => {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
        nx = u[1] * v[2] - u[2] * v[1],
        ny = u[2] * v[0] - u[0] * v[2],
        nz = u[0] * v[1] - u[1] * v[0],
        m = [(a[0] + b[0] + d[0]) / 3 - c[0], (a[1] + b[1] + d[1]) / 3 - c[1], (a[2] + b[2] + d[2]) / 3 - c[2]];
      if (Math.abs(nx) + Math.abs(ny) + Math.abs(nz) < 1e-9) return;
      out.push(...a, ...(nx * m[0] + ny * m[1] + nz * m[2] < 0 ? [...d, ...b] : [...b, ...d]));
    };
    const P3 = rings.map((r) => r.pts.map((q) => [q[0], q[1], r.z])),
      K = P3[0].length;
    for (let i = 1; i < P3.length; i++)
      for (let k = 0; k < K; k++) {
        const a = P3[i - 1][k],
          b = P3[i - 1][(k + 1) % K],
          d = P3[i][k],
          e = P3[i][(k + 1) % K];
        face(a, b, e);
        face(a, e, d);
      }
    for (const R of [P3[0], P3[P3.length - 1]]) for (let k = 1; k < K - 1; k++) face(R[0], R[k], R[k + 1]);
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(out), 3));
    geo.computeVertexNormals();
    return geo;
  };
  def(
    'x_shuttle',
    (s, g) => {
      // A STATION FERRY parked where she should not be: on the road, on her three legs. The same boat as the ferries of the bay
      // and the traffic pattern (scenery/Starfall.js, `ferryB`), built here at a tenth of her size (radius 1, nose to +Z): her
      // hull lofted through eight-sided sections, white over a gunmetal belly, the violet belt with its teal line, the visor of
      // dark glass lit behind, a row of ports each side, the docking collar and its strobe on her back, the two radiators canted
      // over her quarters, hot along the edge, the stub wings and their drive nacelles with lit throats, the main drive, her legs
      // down on their pads; red to port, green to starboard. (It was a copy of an Earth orbiter: delta wings, a fin, two bells.)
      const S = new Geo(),
        L = new Geo();
      L.glow = true;
      S.surf('metal');
      const F = [
          [10.3, 0.5, 0.45, -0.35],
          [8.6, 1.7, 1.15, -1.25],
          [5.0, 2.7, 1.95, -1.95],
          [-4.0, 2.95, 2.1, -2.05],
          [-8.4, 2.6, 1.8, -1.85],
          [-9.6, 2.2, 1.45, -1.55],
        ],
        sec = (w, t, b, k = 1) => [
          [w * 0.52 * k, t * k],
          [w * k, t * 0.42 * k],
          [w * k, b * 0.42 * k],
          [w * 0.68 * k, b * k],
          [-w * 0.68 * k, b * k],
          [-w * k, b * 0.42 * k],
          [-w * k, t * 0.42 * k],
          [-w * 0.52 * k, t * k],
        ],
        at = (z) => {
          for (let i = 1; i < F.length; i++)
            if (z >= F[i][0]) {
              const a = F[i - 1],
                b = F[i],
                t = (z - b[0]) / (a[0] - b[0]);
              return [b[1] + (a[1] - b[1]) * t, b[2] + (a[2] - b[2]) * t, b[3] + (a[3] - b[3]) * t];
            }
          return F[F.length - 1].slice(1);
        };
      S.add(loft(F.map(([z, w, t, b]) => ({ pts: sec(w, t, b), z }))), HULL);
      S.add(
        loft(
          F.slice(1, 5).map(([z, w, t, b]) => ({
            pts: [
              [w + 0.22, b * 0.3],
              [w + 0.22, b * 0.42 - 0.22],
              [w * 0.68 + 0.16, b - 0.25],
              [-w * 0.68 - 0.16, b - 0.25],
              [-w - 0.22, b * 0.42 - 0.22],
              [-w - 0.22, b * 0.3],
            ],
            z,
          })),
        ),
        DARK,
      );
      {
        const [w, t, b] = at(2);
        S.surf('paint');
        S.add(
          loft([
            { pts: sec(w * 1.2, t * 1.1, b * 1.2), z: 2.9 },
            { pts: sec(w * 1.2, t * 1.1, b * 1.2), z: 1.3 },
          ]), // (r12, STA-6: proud of the belly by a clear step all round: at 1.12 its lower chine lay in the belly's)
          0x7a3cff,
        );
        S.surf('metal');
        for (const k of [-1, 1]) L.box(0.1, 0.16, 1.2, k * (w * 1.2 + 0.05), 0.02, 2.1, TEAL);
      }
      // the visor: a dark band over the nose, lit behind
      for (let i = 0; i < 3; i++) {
        const z = 8.0 - i * 1.0,
          [w, t] = at(z);
        S.add(new BoxGeometry(w * 1.0, 0.16, 0.8), 0x161c2c, 0, t + 0.02, z, -0.32 + i * 0.12, 0, 0);
        L.add(new BoxGeometry(w * 0.8, 0.06, 0.6), [3.0, 2.4, 1.5], 0, t + 0.12, z, -0.32 + i * 0.12, 0, 0);
      }
      // her chine lights, the length of her each side, on: in the shadow of the bay she is drawn in light, nose to drive
      // (the stills of 12 December: backlit by the sun, she was a dark shape on a dark road with a few amber dots)
      for (const k of [-1, 1])
        for (let z = 8.4; z > -9.4; z -= 1) {
          if (Math.abs(z - 2.1) < 1.0) continue; // (the belt)
          const [w, t] = at(z);
          L.box(0.12, 0.12, 1.02, k * (w + 0.02), t * 0.42 - 0.06, z, k > 0 ? [0.5, 3.4, 1.2] : [3.4, 0.6, 0.5]);
        }
      for (const k of [-1, 1])
        for (let z = 4.2; z > -7.6; z -= 1.6) {
          if (Math.abs(z - 2.1) < 1.2) continue;
          const [w] = at(z);
          S.box(0.2, 0.66, 0.9, k * (w + 0.06), 0.12, z, DARK);
          L.box(0.08, 0.42, 0.62, k * (w + 0.17), 0.24, z, (z * 7) % 3 > 1 ? TEAL : [3.0, 2.0, 1.0]);
        }
      S.cyl(1.25, 1.35, 0.55, 0, at(-1)[1] - 0.15, -1, STEEL, 12);
      S.cyl(0.95, 0.95, 0.2, 0, at(-1)[1] + 0.38, -1, DARK, 10);
      L.ball(0.18, 1.1, at(-1)[1] + 0.55, -1, [2.4, 2.5, 3.0], 1, 1, 1, 5);
      // her hazard strobes, on: amber, on her back fore and aft of the collar and under her belly, in their housings
      for (const z of [4.0, -5.0]) {
        S.cyl(0.32, 0.38, 0.22, 0, at(z)[1] - 0.06, z, DARK, 8);
        L.ball(0.3, 0, at(z)[1] + 0.3, z, [5, 2.7, 0.4], 1, 0.8, 1, 6);
      }
      S.cyl(0.38, 0.32, 0.22, 0, at(0)[2] - 0.36, 0, DARK, 8);
      L.ball(0.3, 0, at(0)[2] - 0.42, 0, [5, 2.7, 0.4], 1, 0.8, 1, 6);
      for (const k of [-1, 1]) {
        const r = new Geo();
        r.surf('metal');
        r.box(0.22, 3.4, 4.6, 0, 0, 0, STEEL);
        for (let z = -1.9; z <= 1.95; z += 0.95) r.box(0.5, 3.5, 0.12, 0, -0.05, z, 0x6d7390); // (r12, STA-6: ribs and header each a clear step out from the one under it)
        r.box(0.8, 0.5, 4.9, 0, -0.3, 0, DARK);
        S.add(r.build(), [1, 1, 1], k * 1.2, at(-6)[1] * 0.78, -6.2, 0, 0, -k * 0.62);
        const h = new Geo();
        h.glow = true;
        h.box(0.12, 0.08, 4.4, 0, 3.42, 0, [1.6, 0.45, 2.4]);
        L.add(h.build(false), [1, 1, 1], k * 1.2, at(-6)[1] * 0.78, -6.2, 0, 0, -k * 0.62);
      }
      // the stub wings, the nacelles on their tips with their intakes and lit throats, the running lights
      for (const k of [-1, 1]) {
        const [w] = at(-3);
        S.add(
          loft(
            [
              [0.6, w - 0.3, 0.28],
              [-3.4, 6.6, 0.24],
              [-6.4, 6.6, 0.24],
              [-7.4, w - 0.3, 0.28],
            ].map(([z, x, h]) => ({
              pts: [
                [k * (w - 0.3), h - 1.15],
                [k * x, h - 1.15],
                [k * x, -h - 1.15],
                [k * (w - 0.3), -h - 1.15],
              ],
              z,
            })),
          ),
          STEEL,
        );
        const x = k * 7.2,
          y = -1.15;
        S.add(new CylinderGeometry(1.05, 1.05, 6.4, 10), HULL, x, y, -4.6, Math.PI / 2, 0, 0);
        S.add(new CylinderGeometry(1.05, 0.7, 1.2, 10), STEEL, x, y, -0.8, Math.PI / 2, 0, 0);
        S.add(new TorusGeometry(0.72, 0.12, 4, 10), 0x6d7390, x, y, -0.18);
        S.surf('paint');
        S.add(new CylinderGeometry(1.16, 1.16, 0.6, 10), 0x7a3cff, x, y, -3.0, Math.PI / 2, 0, 0);
        S.surf('metal');
        S.add(new CylinderGeometry(1.0, 0.8, 1.4, 10), DARK, x, y, -8.5, Math.PI / 2, 0, 0);
        L.add(new CircleGeometry(0.8, 10), TEAL, x, y, -9.22, 0, Math.PI, 0);
        S.box(0.36, 0.5, 0.6, x + k * 1.05, y - 0.25, -4.2, DARK);
        L.box(0.14, 0.32, 0.4, x + k * 1.25, y - 0.16, -4.2, k > 0 ? [0.4, 2.8, 0.9] : RED);
      }
      S.add(new CylinderGeometry(1.5, 1.2, 1.9, 12), DARK, 0, -0.1, -10.5, Math.PI / 2, 0, 0);
      L.add(new CircleGeometry(1.2, 12), TEAL, 0, -0.1, -11.47, 0, Math.PI, 0);
      // the legs: from her belly to their pads, braced
      for (const [x, z] of [
        [0, 6.4],
        [-2.2, -5.4],
        [2.2, -5.4],
      ]) {
        const top = at(z)[2] * (x ? 0.85 : 1) + 0.15;
        S.box(0.9, 0.6, 0.9, x, top - 0.6, z, DARK); // (its foot below the belly skin, its top inside the hull)
        S.cyl(0.2, 0.2, top + 2.9, x * 1.04, -2.9, z, 0x6d7390, 6);
        S.add(new BoxGeometry(0.16, 2.0, 0.16), STEEL, x * 1.04, top - 1.4, z + (z > 0 ? -0.5 : 0.5), z > 0 ? 0.45 : -0.45, 0, 0);
        S.cyl(0.62, 0.7, 0.3, x * 1.08, -3.2, z, DARK, 8);
      }
      // chocks against each pad, fore and aft (on the road, a hand's breadth off the pad)
      for (const [x, z] of [
        [0, 6.4],
        [-2.2, -5.4],
        [2.2, -5.4],
      ])
        for (const e of [-1, 1]) {
          S.add(new BoxGeometry(1.0, 0.42, 0.5), 0xf2c230, x * 1.08, -3.2 + 0.19, z + e * 1.05, -e * 0.32, 0, 0);
          S.box(1.04, 0.08, 0.6, x * 1.08, -3.22, z + e * 1.1, DARK);
        }
      S.surf(null);
      // (she is drawn at 0.09 of her own size, shifted aft by half a metre of hers so that she sits in the middle of the circle the
      //  cars hit her as: nose 0.97, drive 0.98, nacelles 0.74 out. Her pads at y = 0)
      const K = 0.09,
        Z = 0.05,
        Y = 3.2 * K;
      s.add(S.build(), [1, 1, 1], 0, Y, Z, 0, 0, 0, K, K, K);
      g.add(L.build(false), [1, 1, 1], 0, Y, Z, 0, 0, 0, K, K, K);
      // THE CORDON somebody threw round her (the circle she collides as, radius 1, drawn in her own units): a ring painted on the
      // road in hazard stripes, worn where the traffic has run over it, with a lit stud every fifteen degrees; and four warning
      // beacons on weighted stands at the diagonals, where she leaves the circle empty, each a mast with its amber lamp in a
      // caged lens and a reflective band, flashing (the kit's flicker) so a car coming at speed sees her from a long way off.
      const C = new Geo(),
        Lc = new Geo();
      Lc.glow = true;
      C.surf('paint');
      for (let i = 0; i < 48; i++) {
        const a = ((i + 0.5) / 48) * Math.PI * 2,
          worn = (i * 37) % 11 < 2; // (a few dashes scuffed down to the road)
        if (worn && i % 2) continue;
        C.add(
          new BoxGeometry(0.115, 0.006, 0.05),
          i % 2 ? 0x1a1c22 : worn ? 0xa08a3a : 0xf2c230,
          Math.cos(a) * 0.95,
          0.001,
          Math.sin(a) * 0.95,
          0,
          Math.PI / 2 - a,
          0,
        );
      }
      C.surf('metal');
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        C.cyl(0.016, 0.02, 0.008, Math.cos(a) * 0.95, -0.002, Math.sin(a) * 0.95, 0x3a4050, 6);
        Lc.ball(0.011, Math.cos(a) * 0.95, 0.007, Math.sin(a) * 0.95, [3.4, 1.9, 0.4], 1, 0.5, 1, 4);
      }
      for (let i = 0; i < 4; i++) {
        const a = i * 1.5708 + 0.7854,
          x = Math.cos(a) * 0.8,
          z = Math.sin(a) * 0.8;
        C.cyl(0.05, 0.056, 0.022, x, -0.002, z, DARK, 8); // (its weighted foot)
        C.cyl(0.03, 0.04, 0.012, x, 0.019, z, 0xf2c230, 8);
        C.cyl(0.009, 0.01, 0.37, x, 0.028, z, STEEL, 6); // (the mast: its lamp stands over her hull, seen down the road)
        C.cyl(0.0115, 0.0115, 0.03, x, 0.2, z, 0xe8ecf4, 6); // (the reflective band)
        C.cyl(0.044, 0.046, 0.014, x, 0.392, z, DARK, 8); // (the lamp's base)
        Lc.cyl(0.04, 0.04, 0.05, x, 0.406, z, [5, 2.7, 0.4], 8); // (the lens)
        for (let q = 0; q < 4; q++) {
          const b = (q / 4) * Math.PI * 2 + 0.4;
          C.cyl(0.004, 0.004, 0.054, x + Math.cos(b) * 0.042, 0.404, z + Math.sin(b) * 0.042, DARK, 3); // (the cage)
        }
        C.cyl(0.046, 0.04, 0.01, x, 0.456, z, DARK, 8);
      }
      C.surf(null);
      s.add(C.build(), [1, 1, 1], 0, 0, 0);
      g.add(Lc.build(false), [1, 1, 1], 0, 0, 0);
    },
    { cast: true, glowAnim: 'flicker', lod: false }, // (one of it a circuit: never heavy enough for the engine to draw a far one)
  );
  def(
    'x_drone',
    (s, g) => {
      s.add(new Geo().ball(1, 0, 0, 0, 0xe8ecf4, 1, 0.34, 1, 9, 0x8a94b8).build(), [1, 1, 1], 0, 1.1, 0);
      s.box(1, 0.5, 0.7, 0, 0.3, 0, 0x6a5aa8);
      g.torus(0.98, 0.05, 0, 1.1, 0, [0.4, 2.8, 2.6], Math.PI / 2, 0, 6.283, 18);
      // (its lift jets, burning down: soft fire, `flameSpots('x_drone')` below)
      g.ball(0.16, 0, 1.56, 0, [3.2, 0.6, 0.5], 1, 1, 1, 5);
    },
    { anim: 'bob' }, // (no `glowAnim`: see x_hauler)
  );
  flameSpots(
    'x_drone',
    [-1, 1].map((k) => ({ p: [k * 0.6, 0.32, 0], h: 0.85, r: 0.2, kind: 'violet', dir: 'down' })),
  ); // (its lift jets, burning down: a drone bobs, and its flames with it)
  def('x_spout', (s, g) => {
    // A PLASMA SPOUT beside the gap: a column one unit high that Extras.js stretches in Y to stand from 60 m under the road to 16
    // m over it (76 m in orbit, where there is no floor) and five or seven times in X and Z. At its foot the emitter that throws
    // it, a drum with a bolted foot ring, a collar banded in hazard paint and its dark throat, all of it built in metres of
    // height (H: one unit is 76 m) so that the stretch does not turn it into a tower; out of the throat the column, a stream of
    // violet plasma narrowing as it climbs (a flame's shape, not a cone) with its white-hot root, and rings of light round it
    // that the kit's `rise` sends running up. (It was a lit stick and a disc; then, for one build, a vent stretched 76 times.)
    const H = 1 / 76;
    s.surf('metal');
    s.cyl(0.3, 0.26, 2.4 * H, 0, -2.6 * H, 0, DARK, 12); // (the drum under the emitter, its underside to the deep)
    s.cyl(0.36, 0.4, 0.5 * H, 0, -0.3 * H, 0, DARK, 12);
    s.cyl(0.26, 0.32, 1.0 * H, 0, 0.1 * H, 0, STEEL, 12);
    s.cyl(0.2, 0.2, 0.2 * H, 0, 1.0 * H, 0, 0x16181e, 12);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      s.box(0.045, 0.4 * H, 0.045, Math.cos(a) * 0.335, -0.1 * H, Math.sin(a) * 0.335, DARK);
    }
    s.surf('paint');
    s.cyl(0.322, 0.31, 0.35 * H, 0, 0.3 * H, 0, 0xf2c230, 12);
    s.surf(null);
    // (r13, GPU2 STARFALL-H8: the stream was a lit mesh, a flame shape with two strands wound round it and rings up it: "a solid
    //  pink twisted glowing column", plasma as polygons. The stream is now a soft volume out of the throat, drawn by the
    //  circuit's scenery with the engines' exhaust shader (scenery/Starfall.js `afterScatter`, render/Plume.js); here only the
    //  emitter and its white-hot throat.)
    g.add(new CircleGeometry(0.17, 12), [3.6, 3.0, 4.2], 0, 1.25 * H, 0, -Math.PI / 2, 0, 0);
  });
  def(
    'x_hoop',
    (s, g) => {
      // A STATION RING (radius 1): the ring itself a tube jointed every eighth of the way round by a collar, bolted; lit all round
      // on its face; four thruster pods on it at the diagonals, each a block with its tank strapped on, a nozzle pointing out
      // and its lamp, red and green by turns; between the pods the conduit along the back of the ring in its clips. A second
      // ring (x_hoop2) turns against it just inside.
      s.surf('metal');
      s.add(new TorusGeometry(1, 0.05, 6, 48), 0x8b93a5, 0, 0, 0);
      g.torus(1, 0.02, 0, 0, 0.055, [0.5, 2.6, 3.2], 0, 0, 6.2832, 40);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.2832 + 0.39;
        s.add(new CylinderGeometry(0.066, 0.066, 0.05, 8), 0x3a4050, Math.cos(a), Math.sin(a), 0, 0, 0, a);
        s.add(new BoxGeometry(0.03, 0.03, 0.14), 0x5a6278, Math.cos(a) * 1.066, Math.sin(a) * 1.066, 0, 0, 0, a);
      }
      // the conduit behind the ring, in its clips
      s.add(new TorusGeometry(1, 0.012, 4, 48), 0x2a2e3c, 0, 0, -0.06);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 6.2832;
        s.add(new BoxGeometry(0.03, 0.02, 0.05), 0x5a6278, Math.cos(a), Math.sin(a), -0.04, 0, 0, a);
      }
      for (let i = 0; i < 4; i++) {
        const a = i * 1.5708 + 0.7854,
          c = Math.cos(a),
          n = Math.sin(a);
        s.add(new BoxGeometry(0.2, 0.12, 0.3), 0x3a4050, c * 1.08, n * 1.08, 0, 0, 0, a);
        s.add(new CylinderGeometry(0.045, 0.045, 0.22, 8), 0xd8dce8, c * 1.08 - n * 0.075, n * 1.08 + c * 0.075, 0.03, Math.PI / 2, 0, 0);
        s.add(new CylinderGeometry(0.05, 0.035, 0.07, 8, 1, true), 0x2a2e3c, c * 1.2, n * 1.2, 0, 0, 0, a - Math.PI / 2);
        g.ball(0.03, c * 1.215, n * 1.215, 0, [0.6, 2.2, 3.0], 1, 1, 1, 5); // (the nozzle's throat, warm)
        g.ball(0.025, c * 1.08, n * 1.08, 0.165, i % 2 ? [3.4, 0.4, 0.3] : [0.3, 3.2, 0.6], 1, 1, 1, 5);
      }
      s.surf(null);
    },
    { cast: false },
  );
  def(
    'x_hoop2',
    (s, g) => {
      // the inner ring: six vanes pointing in at the line of flight, a dash of light between each pair
      s.torus(1, 0.028, 0, 0, 0, 0x5a6278, 0, 0, 6.2832, 36);
      for (let i = 0; i < 6; i++) {
        const a = i * 1.0472;
        s.add(new BoxGeometry(0.1, 0.05, 0.14), 0x3a4050, Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0, 0, 0, a);
        g.add(new BoxGeometry(0.035, 0.02, 0.02), [3.2, 0.6, 2.6], Math.cos(a) * 0.88, Math.sin(a) * 0.88, 0, 0, 0, a);
        g.add(new TorusGeometry(1, 0.016, 5, 7, 0.62), [3.2, 0.6, 2.6], 0, 0, 0.034, 0, 0, a + 0.21);
      }
    },
    { cast: false },
  );
  def(
    'x_coil',
    (s, g) => {
      g.torus(1, 0.035, 0, 0, 0, [2.4, 0.8, 3.4], 0, 0, 6.283, 40);
      g.torus(1.08, 0.014, 0, 0, 0, [0.4, 2.8, 2.6], 0, 0, 6.283, 40);
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047;
        s.box(0.16, 0.16, 0.3, Math.cos(a) * 1.04, Math.sin(a) * 1.04 - 0.08, 0, 0xd8dce8);
      }
    },
    { glowAnim: 'throb' },
  );
  def(
    'x_head',
    (s, g) => {
      // A CAMERA DRONE, adrift beside the take-off and watching whoever is about to try it (it faces +Z). Radius about 1: its
      // body a flattened ball, plated, with a band round it; the lens barrel on its face, the hood over it and the glass lit
      // behind it; four thruster pods on short arms, each with its jet and the faint wash under it; the aerial and the
      // red tally lamp that says it is live.
      s.surf('metal');
      s.add(new Geo().ball(0.62, 0, 0, 0, 0xe8ecf4, 1, 0.72, 1, 12, 0x8a94b8).build(), [1, 1, 1], 0, 0, 0);
      s.add(new TorusGeometry(0.63, 0.04, 4, 20), 0x3a4050, 0, 0, 0, Math.PI / 2, 0, 0);
      s.add(new CylinderGeometry(0.2, 0.24, 0.42, 12), 0x2a2e3c, 0, 0.02, 0.66, Math.PI / 2, 0, 0);
      s.add(new CylinderGeometry(0.26, 0.26, 0.1, 12, 1, true), 0x8b93a5, 0, 0.02, 0.86, Math.PI / 2, 0, 0);
      s.box(0.5, 0.04, 0.24, 0, 0.27, 0.8, 0x2a2e3c);
      g.add(new CircleGeometry(0.15, 12), [0.4, 2.0, 2.6], 0, 0.02, 0.875);
      for (let i = 0; i < 4; i++) {
        const a = i * 1.5708 + 0.785,
          c = Math.cos(a),
          n = Math.sin(a);
        s.add(new BoxGeometry(0.42, 0.06, 0.08), 0x5a6278, c * 0.72, -0.05, n * 0.72, 0, -a, 0);
        s.cyl(0.13, 0.11, 0.18, c * 0.95, -0.14, n * 0.95, 0x3a4050, 8);
        g.add(new CircleGeometry(0.08, 8), [0.6, 2.2, 3.0], c * 0.95, -0.145, n * 0.95, Math.PI / 2, 0, 0);
      }
      s.cyl(0.012, 0.012, 0.5, -0.25, 0.4, -0.2, 0x8b93a5, 4);
      g.ball(0.07, 0.24, 0.5, 0.1, [3.4, 0.4, 0.3], 1, 1, 1, 5);
      s.surf(null);
    },
    { anim: 'bob', lod: false }, // (it holds station and watches: it does not tumble) (three of it: never heavy enough for a far one)
  );
}
