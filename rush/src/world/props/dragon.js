// THE LANTERN PARADE'S DRAGON (Solstice `x_dragon`, kits/solstice.js; a mover across the road at the Lantern Parade, s 7500-7560:
// layouts/solstice.js `obstacle(…, { kind: 'dragon', body: 3 })`, scaled by the obstacle's radius, head at +z, radius 1 units).
//
// r13, the GPU review SOL-G6: "a long dragon or caterpillar made of a chain of plain coloured spheres (red, orange, yellow) that
// reads as balls on a string". It was nine squashed balls with a cone on each and a ball for a head. The owner's bar: "basic
// polygonal shapes are not acceptable, things need smaller details … we want subtle lighting integrated into designs".
//
// Now a paper parade dragon as one is made: ONE BODY, a tube of paper on cane hoops lofted along a weaving spine and tapering to
// the tail, red over a gold belly with a darker band at every hoop and the hoops themselves standing proud in gold; a frill of
// jade and gold fins along its back; a gold fringe hanging down each flank; the poles it is carried on, bound at the grips; a
// lantern hung under the body between each pair of poles; the tail fanned out; and THE HEAD: a long snout and brow, the jaws
// open with teeth and a red tongue, glowing eyes under heavy brows, nostrils, swept-back horns, a jade mane round its neck,
// whiskers and a beard; in front of it the pearl it chases, a lantern on its own pole. The lit parts flicker (`flicker`).
import { BufferAttribute, BufferGeometry, ConeGeometry, CylinderGeometry, BoxGeometry, SphereGeometry, TorusGeometry } from 'three';
import { rgb } from '../Geo.js';

const RED = 0xc8302a,
  DRED = 0x7e1d1a,
  GOLD = 0xf0b43a,
  DGOLD = 0xb07a22,
  JADE = 0x1f8a7a,
  CANE = 0x6a4a2a,
  WHITE = 0xf4ecd8;

/** The spine: where the body's middle is at z (tail -3, neck 2.3), and its radius there. */
const spine = (z) => [0.22 * Math.sin(z * 1.15 + 0.6), 1.28 + 0.3 * Math.sin(z * 1.55 + 0.5), z],
  radius = (z) => 0.13 + 0.33 * Math.min(1, Math.max(0, (z + 3.0) / 3.2)) ** 0.7 + 0.04 * Math.max(0, z - 1.6);

/** Quads → a flat-shaded geometry with a colour per corner; each face turned away from `inside(face centre)`. */
function shell(quads) {
  const pos = [],
    nor = [],
    col = [];
  for (const [P, C, I] of quads) {
    for (const T of P[2] === P[3]
      ? [[0, 1, 2]]
      : [
          [0, 1, 2],
          [0, 2, 3],
        ]) {
      let [a, b, c] = T.map((k) => P[k]);
      let ca = C[T[0]],
        cb = C[T[1]],
        cc = C[T[2]];
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
        n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
        m = [(a[0] + b[0] + c[0]) / 3 - I[0], (a[1] + b[1] + c[1]) / 3 - I[1], (a[2] + b[2] + c[2]) / 3 - I[2]];
      if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) {
        [b, c] = [c, b];
        [cb, cc] = [cc, cb];
        n[0] = -n[0];
        n[1] = -n[1];
        n[2] = -n[2];
      }
      const l = Math.hypot(...n) || 1;
      for (const [p, q] of [
        [a, ca],
        [b, cb],
        [c, cc],
      ]) {
        pos.push(...p);
        nor.push(n[0] / l, n[1] / l, n[2] / l);
        col.push(...q);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  return g;
}

export function dragon(s, g) {
  const SIDES = 10,
    Z0 = -3.0,
    Z1 = 2.3,
    STEP = 0.16,
    rings = [],
    red = rgb(RED),
    dred = rgb(DRED),
    gold = rgb(GOLD),
    dgold = rgb(DGOLD);
  // ---- the body: rings round the spine, square to it in plan; every third ring a hoop (a darker band of paper)
  for (let z = Z0, k = 0; z <= Z1 + 1e-6; z += STEP, k++) {
    const c = spine(z),
      c2 = spine(z + 0.01),
      tx = c2[0] - c[0],
      tz = c2[2] - c[2],
      tl = Math.hypot(tx, tz),
      side = [tz / tl, -tx / tl],
      r = radius(z),
      hoop = k % 3 === 0,
      ring = [];
    for (let j = 0; j < SIDES; j++) {
      const a = (j / SIDES) * Math.PI * 2,
        ca = Math.cos(a),
        sa = Math.sin(a),
        // (a = 0 the top; the belly the lowest three facets)
        belly = ca < -0.45,
        col = belly ? (hoop ? dgold : gold) : hoop ? dred : red;
      ring.push([c[0] + side[0] * sa * r, c[1] + ca * r * 1.08, c[2] + side[1] * sa * r, col]);
    }
    rings.push({ c, r, ring, side, hoop, z, th: Math.atan2(tx, tz) });
  }
  const quads = [];
  for (let i = 0; i + 1 < rings.length; i++)
    for (let j = 0; j < SIDES; j++) {
      const A = rings[i].ring[j],
        B = rings[i].ring[(j + 1) % SIDES],
        C = rings[i + 1].ring[(j + 1) % SIDES],
        D = rings[i + 1].ring[j],
        mid = [(rings[i].c[0] + rings[i + 1].c[0]) / 2, (rings[i].c[1] + rings[i + 1].c[1]) / 2, (rings[i].c[2] + rings[i + 1].c[2]) / 2];
      quads.push([[A, B, C, D].map((p) => p.slice(0, 3)), [A[3], B[3], C[3], D[3]], mid]);
    }
  // (the tail end closed in a point; the neck end is inside the head)
  const T0 = rings[0];
  for (let j = 0; j < SIDES; j++) {
    const A = T0.ring[j],
      B = T0.ring[(j + 1) % SIDES],
      tip = [T0.c[0], T0.c[1], T0.c[2] - 0.25];
    quads.push([
      [A.slice(0, 3), B.slice(0, 3), tip, tip],
      [A[3], B[3], dred, dred],
      [T0.c[0], T0.c[1], T0.c[2] + 0.1],
    ]);
  }
  s.surf('cloth');
  s.add(shell(quads), [1, 1, 1]);

  // ---- the hoops standing proud, the fins along the back, the fringe down each flank
  for (const R of rings) {
    const th = R.th; // (the spine's heading here: a shape's +z turned by it lies along the spine)
    if (R.hoop && R.z > Z0 + 0.2) {
      s.surf('wood');
      s.add(new TorusGeometry(R.r * 1.04, 0.025, 3, 12), GOLD, R.c[0], R.c[1], R.c[2], 0, th, 0, 1, 1.08, 1);
    }
    if (R.z < Z1 - 0.3) {
      // a fin: a flat blade standing on the top of the body, along it, leaning back (about its own z, before it is turned)
      s.surf('cloth');
      const h = 0.12 + R.r * 0.45;
      s.add(
        new ConeGeometry(0.11, h, 3),
        (Math.round(R.z / STEP) & 1) === 0 ? JADE : GOLD,
        R.c[0],
        R.c[1] + R.r * 1.04 + h * 0.4,
        R.c[2] - 0.03,
        0,
        th - Math.PI / 2,
        0.35,
        1,
        1,
        0.25,
      );
      // the fringe: a strip of gold cloth hanging from the flank, each side
      for (const k of [-1, 1])
        s.add(
          new BoxGeometry(0.012, 0.22 + R.r * 0.35, STEP * 1.02),
          DGOLD,
          R.c[0] + R.side[0] * k * R.r * 0.86,
          R.c[1] - R.r * 0.62 - (0.11 + R.r * 0.17),
          R.c[2] + R.side[1] * k * R.r * 0.86,
          0,
          th,
          0,
        );
    }
  }

  // ---- the poles, bound at the grips; a lantern under the body between each pair
  s.surf('wood');
  for (let z = -2.4; z <= 1.8; z += 0.84) {
    const c = spine(z),
      r = radius(z),
      top = c[1] - r * 0.95;
    s.add(new CylinderGeometry(0.03, 0.035, top + 0.02, 5), CANE, c[0], top / 2, c[2]);
    s.surf('cloth');
    for (const y of [0.45, 0.62]) s.add(new CylinderGeometry(0.042, 0.042, 0.08, 5), RED, c[0], y, c[2]);
    s.surf('wood');
    const zl = z + 0.42;
    if (zl < 2.0) {
      const cl = spine(zl),
        rl = radius(zl),
        yl = cl[1] - rl * 1.05;
      s.add(new CylinderGeometry(0.006, 0.006, 0.16, 3), CANE, cl[0], yl - 0.08, cl[2]);
      s.surf('cloth').add(new CylinderGeometry(0.07, 0.07, 0.03, 6), DRED, cl[0], yl - 0.17, cl[2]);
      g.add(new SphereGeometry(0.1, 6, 4), [3.2, 1.5, 0.45], cl[0], yl - 0.29, cl[2], 0, 0, 0, 1, 1.25, 1);
      s.surf('wood');
    }
  }
  // ---- the tail fanned out
  s.surf('cloth');
  for (let k = -2; k <= 2; k++)
    // (tipped back about z first, then spread round y: each blade points back from the tail's end, fanned)
    s.add(
      new ConeGeometry(0.1, 0.6, 3),
      k % 2 ? GOLD : JADE,
      T0.c[0] + k * 0.05,
      T0.c[1] + 0.04 - Math.abs(k) * 0.03,
      T0.c[2] - 0.42,
      0,
      -Math.PI / 2 + k * 0.32,
      1.35,
      1,
      1,
      0.22,
    );

  // ---- the head, at the neck (spine at z 2.3), facing +z
  const H = spine(Z1),
    hx = H[0],
    hy = H[1] + 0.12,
    hz = H[2] + 0.35;
  s.surf('cloth');
  // the skull and brow, the snout, the upper jaw (lifted), the lower jaw (dropped)
  s.add(new SphereGeometry(0.5, 10, 7), RED, hx, hy + 0.05, hz - 0.1, 0, 0, 0, 1.05, 0.95, 1.1);
  s.add(new BoxGeometry(0.56, 0.3, 0.75), RED, hx, hy + 0.12, hz + 0.45, -0.18, 0, 0);
  s.add(new BoxGeometry(0.62, 0.12, 0.62), GOLD, hx, hy + 0.3, hz + 0.18, -0.12, 0, 0);
  s.add(new BoxGeometry(0.5, 0.12, 0.7), DRED, hx, hy - 0.22, hz + 0.4, 0.32, 0, 0);
  s.add(new BoxGeometry(0.44, 0.03, 0.55), 0xd85a6a, hx, hy - 0.14, hz + 0.38, 0.22, 0, 0);
  s.add(new BoxGeometry(0.2, 0.025, 0.3), 0xe86a7a, hx, hy - 0.1, hz + 0.62, 0.05, 0, 0);
  // the teeth along both jaws
  s.surf('paint');
  for (const k of [-1, 1])
    for (let i = 0; i < 4; i++) {
      s.add(new ConeGeometry(0.03, 0.09, 4), WHITE, hx + k * 0.2, hy - 0.04, hz + 0.25 + i * 0.13, Math.PI, 0, 0);
      s.add(new ConeGeometry(0.028, 0.08, 4), WHITE, hx + k * 0.19, hy - 0.2 + i * -0.03, hz + 0.22 + i * 0.12, 0.3, 0, 0);
    }
  s.surf('cloth');
  for (const k of [-1, 1]) {
    // the brow over the eye, the eye glowing under it, the nostril
    s.add(new BoxGeometry(0.2, 0.08, 0.26), GOLD, hx + k * 0.22, hy + 0.36, hz + 0.25, -0.3, 0, k * -0.35);
    s.add(new SphereGeometry(0.1, 7, 5), WHITE, hx + k * 0.23, hy + 0.24, hz + 0.33);
    g.add(new SphereGeometry(0.06, 6, 4), [3.6, 2.6, 0.5], hx + k * 0.25, hy + 0.25, hz + 0.41);
    s.add(new CylinderGeometry(0.05, 0.06, 0.06, 6), GOLD, hx + k * 0.13, hy + 0.26, hz + 0.82, Math.PI / 2 - 0.2, 0, 0);
    // the horns swept back, in two pieces
    s.surf('wood');
    s.add(new ConeGeometry(0.05, 0.5, 5), DGOLD, hx + k * 0.2, hy + 0.55, hz - 0.15, -0.8, 0, k * -0.3);
    s.add(new ConeGeometry(0.03, 0.28, 5), DGOLD, hx + k * 0.3, hy + 0.66, hz - 0.43, -1.5, 0, k * -0.5);
    s.surf('cloth');
    // the whiskers from the snout, curving back, and the cheek fins
    s.add(new BoxGeometry(0.02, 0.02, 0.7), GOLD, hx + k * 0.42, hy + 0.04, hz + 0.6, 0.25, k * -0.6, 0);
    s.add(new BoxGeometry(0.02, 0.02, 0.45), GOLD, hx + k * 0.66, hy - 0.05, hz + 0.22, 0.55, k * -1.05, 0);
    s.add(new ConeGeometry(0.12, 0.45, 3), JADE, hx + k * 0.5, hy - 0.05, hz - 0.15, 0, 0, -k * 1.3, 1, 1, 0.3);
  }
  // the mane round the neck: jade and gold blades spread round the back of the head
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * Math.PI - Math.PI / 2,
      x = Math.sin(a) * 0.5,
      y = Math.cos(a) * 0.45;
    s.add(new ConeGeometry(0.1, 0.5, 3), i % 2 ? GOLD : JADE, hx + x, hy + y * 0.9, hz - 0.45, -1.2, 0, -a * 0.9, 1, 1, 0.3);
  }
  // the beard under the chin
  s.add(new ConeGeometry(0.12, 0.4, 5), WHITE, hx, hy - 0.42, hz + 0.25, Math.PI - 0.4, 0, 0);
  // ---- the pearl it chases: a lantern on its own pole, ahead of the jaws
  s.surf('wood');
  s.add(new CylinderGeometry(0.025, 0.03, 1.55, 5), CANE, hx, 0.78, hz + 1.15);
  s.add(new BoxGeometry(0.02, 0.02, 0.3), CANE, hx, 1.56, hz + 1.0);
  g.add(new SphereGeometry(0.2, 9, 6), [3.4, 2.7, 1.4], hx, 1.42, hz + 0.9);
  s.surf(null);
}
