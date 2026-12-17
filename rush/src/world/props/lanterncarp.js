// THE LANTERN PARADE'S CARP (Solstice `x_koi`, kits/solstice.js; a mover across the road at the Lantern Parade:
// layouts/solstice.js `obstacle(…, { kind: 'koi' })`, scaled by the obstacle's radius 6.5; head at +z, radius-1 units).
//
// r18, the owner's rule "animals must move as animals": it was a squashed ball with two boxes and two plates for fins, floating
// over a box of a cart. It is a parade float: a lantern carp (a koi of paper on a cane frame, lit from inside) carried on its
// float on three poles that the bearers hidden in the float work, so it SWIMS as a carp swims (footage of koi, stepped frame by
// frame: docs/shared/animals.md, Solstice): LIFE.koiswim in scenery/SolsticeLife.js moves it. So the body is built to bend: ONE
// skin lofted from the tail's root to the snout in 44 rings (a koi's deep body, the back high behind the head, the belly full,
// the root of the tail slim), kohaku colours (white paper, red-orange patches, the red cap on the head) with the frame's hoops
// showing through as fainter bands; a round mouth with barbels; big gold-rimmed eyes that glow; a gill line; the fins as paper
// on cane ribs: the long dorsal, the pectorals (which scull), the pelvics, the anal fin, and a long forked tail fin that trails.
// The float under it: a deck on a skirt of red cloth to the ground (it hides the wheels), gold trim, a lantern at each corner.
// Model: the body's middle at y 1.75, from the tail's root z -1.35 to the snout z 1.25; the tail fin to about z -2.0.
import { BufferAttribute, BufferGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { rgb } from '../Geo.js';
import { loft } from './serpenthead.js';

const PAPER = rgb(0xf6efe0),
  RED = rgb(0xe8502a),
  DRED = rgb(0xb0281c),
  GOLD = rgb(0xf0b43a),
  CANE = 0x6a4a2a;

export const CARP = { cy: 1.75, z0: -1.35, z1: 1.25 };
const sm = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
/** Half the body's height at t (0 the tail's root, 1 the snout), and half its width. */
export const carpH = (t) => 0.09 + 0.38 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t * 0.93 + 0.02))), 0.75) * (1 - 0.25 * sm((t - 0.8) / 0.2));
export const carpW = (t) => carpH(t) * (0.7 - 0.08 * sm((t - 0.7) / 0.3));

/** A fin: a fan of paper on cane ribs from `root` through the edge points, both faces, ribs as darker strips. */
function fin(root, edge, colA, colB) {
  const P = [],
    C = [],
    N = [];
  const tri = (a, b, c, ca, cb, cc) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
      n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
      l = Math.hypot(...n) || 1;
    for (const [p, q] of [
      [a, ca],
      [b, cb],
      [c, cc],
    ])
      (P.push(...p), C.push(...q), N.push(n[0] / l, n[1] / l, n[2] / l));
    for (const [p, q] of [
      [a, ca],
      [c, cc],
      [b, cb],
    ])
      (P.push(...p), C.push(...q), N.push(-n[0] / l, -n[1] / l, -n[2] / l));
  };
  for (let i = 0; i + 1 < edge.length; i++) {
    const rib = i % 2 === 0;
    tri(root, edge[i], edge[i + 1], rib ? colB : colA, rib ? colB : colA, colA);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(N), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(C), 3));
  return g;
}
const arc = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

export function lanternCarp(s, g) {
  const { cy, z0, z1 } = CARP,
    NR = 44,
    M = 22,
    zAt = (t) => z0 + (z1 - z0) * t;
  // ---- the body: one paper skin on its hoops
  s.surf('cloth');
  s.add(
    loft(
      NR,
      M,
      (i) => {
        const t = i / (NR - 1),
          z = zAt(t),
          h = carpH(t),
          w = carpW(t),
          hoop = i % 4 === 0,
          out = [];
        for (let j = 0; j < M; j++) {
          const a = (j / M) * Math.PI * 2, // (0 the back)
            ca = Math.cos(a),
            sa = Math.sin(a);
          // kohaku: red patches on the back and flanks, the red cap on the head, the belly white
          const patch =
            ca > -0.2 && (Math.sin(t * 13 + 1.1) * 0.6 + Math.cos(a * 1.7 + t * 5 + (sa > 0 ? 0.6 : 0)) * 0.6 > 0.45 || (t > 0.8 && t < 0.93 && ca > 0.45));
          let c = patch ? RED : PAPER;
          if (t > 0.76 && t < 0.79 && ca > -0.6) c = GOLD; // (the gill cover's line)
          if (hoop) c = c.map((x) => x * 0.8);
          out.push([w * sa * (1 - 0.06 * Math.max(0, -ca)), cy + h * ca * (ca < 0 ? 1.04 : 1), z, c]);
        }
        return out;
      },
      [0, cy, z0 - 0.04, PAPER],
      [0, cy - 0.02, z1 + 0.05, RED],
    ),
    [1, 1, 1],
  );
  // ---- the head: the round mouth with its lips, the barbels, the eyes (gold rims, glowing), the nostrils
  s.add(new TorusGeometry(0.07, 0.03, 6, 12), DRED, 0, cy - 0.03, z1 + 0.04);
  g.add(new SphereGeometry(0.05, 6, 4), [1.6, 0.5, 0.2], 0, cy - 0.03, z1 + 0.02);
  s.surf('wood');
  for (const k of [-1, 1]) {
    s.add(new CylinderGeometry(0.008, 0.012, 0.2, 4), GOLD, k * 0.07, cy - 0.13, z1 - 0.02, 0.35, 0, k * 0.25);
    s.add(new CylinderGeometry(0.006, 0.01, 0.12, 4), GOLD, k * 0.09, cy - 0.06, z1 - 0.08, 0.6, 0, k * 0.5);
    const te = 0.88,
      ze = zAt(te),
      xe = k * carpW(te) * 0.9,
      ye = cy + carpH(te) * 0.28;
    s.add(new TorusGeometry(0.075, 0.02, 5, 12), GOLD, xe, ye, ze, 0, k * (Math.PI / 2 - 0.25), 0);
    g.add(new SphereGeometry(0.07, 8, 6), [3.6, 2.6, 0.6], xe - k * 0.01, ye, ze, 0, 0, 0, 0.5, 1, 1);
  }
  // ---- the fins: paper on cane ribs
  s.surf('cloth');
  // the long dorsal fin, swept back along the top
  {
    const tA = 0.38,
      tB = 0.66,
      root = [0, cy + carpH(0.52) - 0.02, zAt(0.52)],
      edge = arc(8, (u) => {
        const t = tB - (tB - tA) * u,
          ht = 0.05 + 0.3 * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (1 - 0.4 * u);
        return [0, cy + carpH(t) - 0.02 + ht, zAt(t) - ht * 0.45];
      });
    edge.unshift([0, cy + carpH(tB) - 0.03, zAt(tB)]);
    edge.push([0, cy + carpH(tA) - 0.03, zAt(tA)]);
    s.add(fin(root, edge, PAPER, RED), [1, 1, 1]);
  }
  for (const k of [-1, 1]) {
    // the pectoral fin behind the gill, low on the flank, swept back and out (it sculls)
    const tp = 0.72,
      rp = [k * carpW(tp) * 0.8, cy - carpH(tp) * 0.55, zAt(tp)];
    s.add(
      fin(
        rp,
        arc(6, (u) => [rp[0] + k * (0.12 + 0.22 * Math.sin(u * Math.PI * 0.9)), rp[1] - 0.12 - 0.12 * u, rp[2] - 0.06 - 0.38 * u]),
        PAPER,
        RED,
      ),
      [1, 1, 1],
    );
    // the pelvic fin under the belly
    const tv = 0.45,
      rv = [k * carpW(tv) * 0.45, cy - carpH(tv) * 0.92, zAt(tv)];
    s.add(
      fin(
        rv,
        arc(4, (u) => [rv[0] + k * 0.12 * Math.sin(u * 3), rv[1] - 0.14 - 0.06 * u, rv[2] - 0.05 - 0.22 * u]),
        PAPER,
        RED,
      ),
      [1, 1, 1],
    );
  }
  // the anal fin, under the tail's root
  {
    const ta = 0.17,
      ra = [0, cy - carpH(ta) * 0.95, zAt(ta)];
    s.add(
      fin(
        ra,
        arc(4, (u) => [0, ra[1] - 0.06 - 0.12 * Math.sin(u * 2.6), ra[2] + 0.05 - 0.26 * u]),
        PAPER,
        RED,
      ),
      [1, 1, 1],
    );
  }
  // the tail fin: long, forked, trailing (two lobes and the fork between them)
  {
    const r = [0, cy, z0 + 0.02],
      lobe = (sg) => arc(6, (u) => [0, cy + sg * (0.08 + 0.5 * Math.sin(u * Math.PI * 0.55)), z0 - 0.08 - 0.62 * Math.sin(u * Math.PI * 0.5) - 0.05 * u]),
      up = lobe(1),
      dn = lobe(-1).reverse(),
      fork = [0, cy, z0 - 0.38];
    s.add(fin(r, [[0, cy + 0.08, z0 - 0.02], ...up, fork, ...dn, [0, cy - 0.08, z0 - 0.02]], PAPER, RED), [1, 1, 1]);
  }
  // ---- the poles it is worked on (pivoting at the deck), bound in red at the grips
  s.surf('wood');
  for (const t of [0.22, 0.5, 0.78]) {
    const z = zAt(t),
      top = cy - carpH(t) * 0.9;
    s.add(new CylinderGeometry(0.022, 0.028, top - 0.24 + 0.02, 6), CANE, 0, (top + 0.24) / 2, z);
    s.surf('cloth').add(new CylinderGeometry(0.034, 0.034, 0.08, 6), DRED, 0, 0.5, z);
    s.surf('wood');
  }
  // ---- the float: a deck on a red skirt to the ground, gold trim, a lantern on a post at each corner
  s.surf('cloth');
  s.box(1.12, 0.2, 1.62, 0, 0.0, 0, 0xb0281c);
  s.surf('wood');
  s.box(1.18, 0.04, 1.68, 0, 0.2, 0, 0x6a4a2a);
  s.surf('metal');
  s.box(1.2, 0.025, 1.7, 0, 0.175, 0, 0xf0b43a);
  for (const kx of [-1, 1])
    for (const kz of [-1, 1]) {
      s.surf('wood');
      s.cyl(0.015, 0.015, 0.26, kx * 0.52, 0.24, kz * 0.76, CANE, 4);
      s.surf('cloth');
      s.cyl(0.05, 0.05, 0.015, kx * 0.52, 0.5, kz * 0.76, 0xb0281c, 8);
      g.ball(0.05, kx * 0.52, 0.44, kz * 0.76, [3.2, 1.5, 0.45], 1, 1.2, 1, 6);
    }
  s.surf(null);
}
