// SOLSTICE'S SKY WHALE (prop `whale` in world/Props.js; flown by `_skyLife` in scenery/Solstice.js, moved by `LIFE.skywhale`
// in scenery/SolsticeLife.js). Built as a humpback, the nearest real animal: a body that is one smooth tube from the snout to
// the tail stock (rings close enough along it that it bends smoothly when the shader bends it), dark above and pale below with
// the throat pleats, long flippers with the knobbed leading edge, a small dorsal hump, broad swept flukes with the notch.
// Model units: snout at z -33, flukes' trailing edge at z +34 (the old one's length), the body's axis the line y = 0, x = 0.
// The shader reads the parts from where they are: flippers are what lies beyond |x| 9 ahead of z 3, flukes all behind z 26.
import { BufferGeometry, BufferAttribute, Shape, ExtrudeGeometry } from 'three';

// half girth along the body: [z, radius]; humpback proportions (widest a third of the way back, a long tapering stock)
const PROF = [
  [-33, 0.6],
  [-32, 2.6],
  [-30, 4.4],
  [-27, 6.0],
  [-23, 7.4],
  [-18, 8.6],
  [-12, 9.4],
  [-6, 9.5],
  [0, 9.0],
  [6, 7.9],
  [11, 6.4],
  [16, 4.7],
  [20, 3.3],
  [23, 2.4],
  [25.5, 1.9],
  [27.5, 1.4],
  [29, 0.8],
  [30, 0.1],
];
export const whaleR = (z) => {
  if (z <= PROF[0][0]) return PROF[0][1];
  for (let i = 1; i < PROF.length; i++)
    if (z <= PROF[i][0]) {
      const [z0, r0] = PROF[i - 1],
        [z1, r1] = PROF[i],
        t = (z - z0) / (z1 - z0),
        s = t * t * (3 - 2 * t);
      return r0 + (r1 - r0) * (0.5 * t + 0.5 * s);
    }
  return PROF[PROF.length - 1][1];
};
// the section's shape: the head flat on top and deep in the jaw, the stock tall and narrow (laterally flattened, as a whale's is)
const secW = (z) => (z > 12 ? 1 - Math.min(1, (z - 12) / 14) * 0.42 : 1);
const secH = (z) => (z < -20 ? 0.78 : z > 12 ? 0.86 + Math.min(1, (z - 12) / 14) * 0.3 : 0.86);
const secY = (z) => (z < -18 ? -0.9 * (1 - (z + 33) / 15) : 0); // (the head's line is a little low: the jaw hangs)

/** The body: NZ rings round the axis, NS points a ring; vertex colours: back, flank shading, pale belly with pleats. */
function bodyGeo(back, belly, NZ = 40, NS = 22) {
  const pos = [],
    nor = [],
    col = [],
    idx = [];
  const z0 = -33,
    z1 = 30;
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  for (let i = 0; i <= NZ; i++) {
    const u = i / NZ,
      z = z0 + (z1 - z0) * (u < 0.15 ? u * u * (1 / 0.15) * 0.5 + u * 0.5 : u), // (rings closer at the snout, where it rounds)
      r = whaleR(z),
      w = secW(z),
      h = secH(z),
      yc = secY(z);
    for (let j = 0; j <= NS; j++) {
      const a = (j / NS) * Math.PI * 2,
        cx = Math.sin(a),
        cy = Math.cos(a); // (j 0: the top of the back; NS/2: the belly)
      const yy = cy < 0 && z < 4 ? cy * (1 + 0.12 * Math.max(0, -cy)) : cy; // (the throat's fullness)
      pos.push(cx * r * w, yc + yy * r * h, z);
      const nx = cx / Math.max(0.3, w),
        ny = cy / Math.max(0.3, h),
        nz = i === 0 ? -3 : -(whaleR(z + 0.5) - whaleR(z - 0.5)),
        l = Math.hypot(nx, ny, nz) || 1;
      nor.push(nx / l, ny / l, nz / l);
      // colour: dark back, the dark coming down the flanks unevenly, the pale belly from the chin to the navel, ridged by the pleats
      const pale = Math.max(0, Math.min(1, (-cy - 0.35) / 0.35)) * (z < 10 ? 1 : Math.max(0, 1 - (z - 10) / 8));
      const pleat = z < 2 && -cy > 0.45 ? (j % 2 ? 0.82 : 1) : 1;
      const mott = 0.92 + 0.08 * Math.sin(z * 1.7 + j * 2.3) * Math.sin(z * 0.6 - j);
      const c = mix(back, belly, pale);
      col.push(c[0] * pleat * mott, c[1] * pleat * mott, c[2] * pleat * mott);
    }
  }
  for (let i = 0; i < NZ; i++)
    for (let j = 0; j < NS; j++) {
      const a = i * (NS + 1) + j,
        b = a + NS + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  // close the stock's end (hidden in the flukes' root)
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  g.setIndex(idx);
  return g;
}

/** A flat part from an outline in its own plane, `t` thick, lying flat (outline x -> x, outline y -> z). */
function flat(outline, t) {
  const sh = new Shape();
  outline.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
  const g = new ExtrudeGeometry(sh, { depth: t, bevelEnabled: false, curveSegments: 2 });
  g.translate(0, 0, -t / 2);
  g.rotateX(Math.PI / 2); // (outline y -> z, the thickness -> y)
  return g;
}

/**
 * A FLIPPER as a fin really is (span along x, chord along z, leading edge toward -z): a streamlined section, thickest a third
 * back, thinning to its edges, tapering in chord and thickness to a rounded tip; the humpback's tubercles as smooth bumps on
 * the leading edge. Smooth normals, and faces out on both sides of the animal (`k` -1 is the mirror: wound the other way).
 * (Replaces an extruded plank of a sawtooth outline: at a glance every tooth of it glinted, a dotted line down one edge, and
 * the mirrored one was inside out, a black line down the other; the owner, 17 December: "they have a issue on the fines,
 * seeing the black lines that mean something is broken".)
 */
function flipperGeo(k, L = 20, NS = 60, NC = 14) {
  const pos = [],
    idx = [];
  for (let i = 0; i <= NS; i++) {
    const t = i / NS,
      tip = Math.sqrt(Math.max(0, 1 - Math.pow(t, 6))), // (rounds the tip)
      c = 3.4 * (1 - t * 0.72) * (0.25 + 0.75 * tip),
      bump = t > 0.12 && t < 0.92 ? 0.28 * Math.pow(Math.sin(t * Math.PI * 9), 2) * (1 - t * 0.5) : 0, // (tubercles)
      lead = -c * 0.35 - bump,
      trail = c * 0.65,
      th = 0.55 * (1 - t * 0.6) * (0.3 + 0.7 * tip);
    for (let j = 0; j < NC; j++) {
      const a = (j / NC) * Math.PI * 2,
        u = 0.5 - 0.5 * Math.cos(a), // 0 at the leading edge, 1 at the trailing
        z = lead + (trail - lead) * u,
        // (a section thickest a third of the way back, sharp at the trailing edge)
        half = th * Math.sqrt(Math.max(0, u)) * (1 - u) * 2.6;
      pos.push(k * t * L, Math.sin(a) >= 0 ? half : -half, z);
    }
  }
  for (let i = 0; i < NS; i++)
    for (let j = 0; j < NC; j++) {
      const a = i * NC + j,
        b = i * NC + ((j + 1) % NC),
        c2 = a + NC,
        d = b + NC;
      if (k > 0) idx.push(a, b, c2, b, d, c2);
      else idx.push(a, c2, b, b, c2, d);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function skyWhale(s, g, P) {
  const back = [0.16, 0.22, 0.32],
    belly = [0.86, 0.82, 0.74];
  s.surf('paint');
  s.add(bodyGeo(back, belly), 0xffffff);
  // the flukes: broad, swept, a notch in the middle of the trailing edge, the tips a little up
  const fl = [];
  const half = [
    [0, 25.5],
    [3, 26.6],
    [7, 28.4],
    [10.5, 30.6],
    [12.6, 32.6],
    [12.2, 33.6],
    [9, 33.0],
    [5, 33.2],
    [2, 34.0],
    [0, 33.2],
  ];
  for (const [x, z] of half) fl.push([x, z]);
  for (let i = half.length - 2; i > 0; i--) fl.push([-half[i][0], half[i][1]]);
  s.add(flat(fl, 0.7), P.navy, 0, 0, 0);
  // their pale undersides
  s.add(
    flat(
      fl.map(([x, z]) => [x * 0.94, z + 0.15]),
      0.2,
    ),
    0xd8d0c4,
    0,
    -0.32,
    0,
  );
  // the flippers, a third of the length: root under the shoulder, swept back 0.75 rad and the tip lowered (dihedral -0.18);
  // pale (a humpback's flippers are mostly white)
  for (const k of [-1, 1]) s.add(flipperGeo(k), 0xc4c0b8, k * 7.2, -4.2, -14, 0, k * -0.75, k * -0.18);
  // the dorsal hump and fin
  s.add(
    flat(
      [
        [0, 0],
        [4.5, 0],
        [3.6, 1.5],
        [2.6, 1.6],
      ],
      0.6,
    ).rotateX(-Math.PI / 2),
    P.navy,
    0,
    whaleR(9) * secH(9) - 0.4,
    8,
    0,
    -Math.PI / 2,
    0,
  );
  // eyes, low on the head behind the jaw's corner
  for (const k of [-1, 1]) s.ball(0.45, k * whaleR(-19) * 0.96, -2.2, -19, 0x0a0c10, 1, 1, 1, 6);
  // the lights it carries (a sky whale's own): six a side along the flank, on the skin
  for (let i = 0; i < 6; i++) {
    const z = -14 + i * 5.4,
      r = whaleR(z) * secW(z),
      y = (1 - (i % 2)) * 1.4 - 0.4;
    for (const k of [-1, 1]) g.ball(0.6, k * (r * Math.sqrt(1 - (y / (r * secH(z))) ** 2) + 0.05), y, z, [0.5, 2.2, 2.6], 0.4, 1, 1, 6);
  }
}
