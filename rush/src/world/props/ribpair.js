// THE RIBS OF THE COILS (the Deeps' prop `ribpair`): one pair of the ribs of whatever died in the canyon, the vertebra they hang
// from, and the length of backbone that joins it to the next pair along.
//
// What it replaced (round 12): a half torus of one round section in one flat colour, a box for the vertebra, a box 16 m long for
// the backbone, two boxes for its processes and a box for its spine. From the driver's seat (the owner's GPU review, DEEPS-G9,
// s 1440-1620 and 11400-11640): "Rib arches over the road (beige smooth tubes with a box crossbar and a box hub on top): plain
// shapes, one flat colour, no fixings." The owner's bar: "basic polygonal shapes are not acceptable, things need smaller details".
//
// What it is now: bone, as bone is.
//   THE RIBS are flattened bands, not tubes: an oval section half again as wide (along the body) as it is thick, thickest at the
//   head and thinning to the far end, with the groove along the inner lower edge that every rib has. Each swings out from its
//   vertebra and down on the same arc the old torus followed (17 m out, 20 m up: so the road under them is as clear as it was),
//   swept back a little towards the tail as real ribs are, and ends sunk in the ash of the gutter, a heap of black rubble over
//   its foot. The head of each rib is a knob that sits on the tip of its vertebra's transverse process.
//   THE VERTEBRA: a waisted centrum with rims at both ends, the neural arch over its canal (open: a hole through),
//   a tall neural spine leaning towards the tail with a rough knob at its tip, the transverse processes out to the rib heads, and
//   the pegs (zygapophyses) where it locks to its neighbours.
//   THE BACKBONE between the pairs: two smaller vertebrae each side, each with a short spine and stub processes, and the darker
//   discs of what was cartilage between them, to ±8.3 m along Z, where the next pair's backbone takes over (16 m on).
//   WEATHERING in the vertex colours: sun-bleached on top, grimed below, sooted and charred where it nears the fire of the
//   gutter, fine dark cracks across the ribs, darker in the hollows of the centrum's waist.
// Frame (as before, so every placement stands as it did): X across the road (feet at ±17), Y up (spine ~20 m over the road),
// Z backwards along the road (the backbone runs along it). Scaled k, k, 1 by the scenery.
// The far version is this builder with s.far set (Narrows.js `farFrom` drops the small parts): every rib, vertebra, disc and
// spine is kept at the same place and size; only the number of rings along each rib and the sides round it come down (10 → 6: at the distance it is swapped a rib is a few pixels thick).
import { Float32BufferAttribute, IcosahedronGeometry } from 'three';
import { sweep } from './sweep.js';

const BONE = [0.82, 0.77, 0.67], // (sRGB-ish multipliers for the geometry's own colours: the part is added with white)
  BONE_DARK = [0.5, 0.44, 0.37],
  SOOT = [0.16, 0.13, 0.13],
  CART = [0.42, 0.34, 0.29]; // (the discs: what was cartilage, dried dark)

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// a lathe about Z with its own colours: prof [[r, z]…] from one end to the other, closed at both ends
function latheZ(prof, seg, col) {
  return sweep(
    prof.map(([, z]) => [0, 0, z]),
    seg,
    (i) => [prof[i][0], prof[i][0]],
    [0, 1, 0],
    col,
  );
}

// how weathered a point of bone is: bleached on top, grimed below, sooted near the ground (the gutter's fire)
const weather = (p, n, base = BONE, crack = 0) => {
  let c = mix(BONE_DARK, base, 0.55 + 0.45 * Math.max(0, n[1]));
  const low = Math.max(0, Math.min(1, (6 - p[1]) / 7));
  c = mix(c, SOOT, low * low * 0.9);
  if (crack) c = mix(c, SOOT, crack);
  return c;
};

export function ribpair(s, g) {
  const far = !!s.far,
    SEG = far ? 6 : 10;
  s.surf('plaster'); // (bone: matte, mottled, crazed. Surface.js: plaster is also bone)
  // ── THE RIBS ──
  const HEAD = [2.95, 19.75], // (on the tip of the transverse process)
    th0 = Math.acos(HEAD[0] / 17),
    th1 = -0.065, // (below the ground: the foot is in the ash)
    NR = far ? 12 : 24;
  for (const k of [-1, 1]) {
    const pts = [];
    for (let i = 0; i < NR; i++) {
      const t = i / (NR - 1),
        // (rings a little closer near the head, where the rib bends most)
        th = th0 + (th1 - th0) * (t * 0.75 + 0.25 * t * t),
        x = 17 * Math.cos(th),
        y = 20.06 * Math.sin(th),
        z = -1.5 * Math.pow(t, 1.4); // (swept back towards the tail)
      pts.push([k * x, y, z]);
    }
    // (the section, as sweep() is given it: first across the band, along the body (Z: the ring's N, kept towards `up`), then
    //  its thickness in the arc's plane. Thick at the head, thinning; flat as a band in the middle; the groove along one
    //  edge, a notch in the section)
    const sec = (i, a) => {
        const t = i / (NR - 1),
          th = 0.5 + 0.38 * (1 - t) * (1 - t) + 0.06 * Math.sin(t * 9.0) * (1 - t),
          wd = th * (1.12 + 0.62 * Math.sin(Math.PI * Math.min(1, t * 1.25))),
          groove = far ? 0 : Math.max(0, Math.cos(a - 3.6)) ** 8 * 0.32 * Math.sin(Math.PI * Math.min(1, t * 1.1));
        return [wd * (1 - groove * 0.5), th * (1 - groove)];
      },
      cracks = new Set([5, 9, 14, 18].map((c) => Math.round((c / 23) * (NR - 1))));
    s.add(
      sweep(pts, SEG, sec, [0, 0, 1], (i, a, p, n) => weather(p, n, BONE, cracks.has(i) && !far ? 0.45 : 0)),
      [1, 1, 1],
    );
    // the head: a knob on the process tip, and the tubercle just out from it
    s.add(rough(0.95, 3, far ? 0 : 1), [1, 1, 1], k * HEAD[0], HEAD[1], 0, 0, 0, 0, 1.1, 0.95, 1.25);
    s.add(rough(0.62, 5, far ? 0 : 1), [1, 1, 1], k * 3.9, 19.55, 0.05, 0, 0, 0, 1, 0.9, 1.1);
    // the foot: rubble and ash heaped over where it went in (the canyon's own black stone, not bone)
    s.surf('rock');
    s.rock(1.9, k * 17.25, -0.2, -1.5, 0x2c2834, 1.3, 0.62, 1.15, 40 + k, far ? 0 : 1, 0.4, 0x4a3c40);
    s.rock(1.1, k * 18.6, 0.05, -0.4, 0x3a2f36, 1.2, 0.7, 1, 43 + k, far ? 0 : 1, 0.45);
    s.rock(0.8, k * 16.0, 0.0, -2.5, 0x3a2f36, 1, 0.6, 1.3, 46 + k, far ? 0 : 1, 0.45);
    s.surf('plaster');
  }
  // ── THE BACKBONE ── (the main vertebra at z 0, two smaller ones each side, discs between; to ±8.3)
  const AX = 20.0, // (height of the centra's axis)
    vert = (z0, z1, R, main) => {
      const L = z1 - z0,
        prof = [
          [R * 0.86, z0],
          [R, z0 + L * 0.07],
          [R * 0.98, z0 + L * 0.16],
          [R * 0.84, z0 + L * 0.5],
          [R * 0.98, z1 - L * 0.16],
          [R, z1 - L * 0.07],
          [R * 0.86, z1],
        ];
      s.add(
        latheZ(prof, SEG, (i, a, p, n) => weather(p, n, BONE, i === 3 ? 0.18 : 0)),
        [1, 1, 1],
        0,
        AX,
        0,
      );
      const zm = (z0 + z1) / 2,
        top = AX + R * 0.8;
      // the neural arch: two pedicles up from the centrum, and the roof of the canal over them (not in the far version: from
      //  there the arch and the spine's foot are one; the spine is run down into the centrum instead, below)
      if (!far)
        for (const k of [-1, 1])
          s.add(
            sweep(
              [
                [k * R * 0.55, AX + R * 0.5, zm],
                [k * R * 0.5, top + R * 0.55, zm],
              ],
              6,
              () => [L * 0.3, R * 0.24],
              [0, 0, 1],
              (i, a, p, n) => weather(p, n),
            ),
            [1, 1, 1],
          );
      if (!far)
        s.add(
          sweep(
            [
              [-R * 0.62, top + R * 0.62, zm],
              [0, top + R * 0.82, zm],
              [R * 0.62, top + R * 0.62, zm],
            ],
            6,
            () => [L * 0.31, R * 0.24],
            [0, 0, 1],
            (i, a, p, n) => weather(p, n),
          ),
          [1, 1, 1],
        );
      // the neural spine, leaning to the tail (−Z, as the old one did), flattened fore and aft, knobbed at its tip
      const H = main ? 5.6 : 2.6,
        sp = [];
      for (let i = 0; i <= 5; i++) {
        const t = i / 5;
        sp.push([0, (far && !i ? AX + R * 0.85 : top + R * 0.7) + (i ? t * H : 0), zm - t * t * H * 0.42]);
      }
      s.add(
        sweep(
          sp,
          6,
          (i) => [L * (0.34 - 0.08 * (i / 5)), 0.36 - 0.1 * (i / 5)],
          [0, 0, 1],
          (i, a, p, n) => weather(p, n),
        ),
        [1, 1, 1],
      );
      s.add(rough(main ? 0.62 : 0.38, 7 + z0, main && !far ? 1 : 0), [1, 1, 1], 0, top + R * 0.7 + H, zm - H * 0.42, 0, 0, 0, 0.9, 0.85, 1.4);
      // the transverse processes: to the rib heads (the main one) or short stubs
      for (const k of main || !far ? [-1, 1] : []) {
        const tip = main ? [k * (HEAD[0] - 0.2), HEAD[1] + 0.25] : [k * (R + 0.9), AX + R * 0.45];
        s.add(
          sweep(
            [
              [k * R * 0.6, AX + R * 0.35, zm],
              [k * (Math.abs(tip[0]) * 0.75), (AX + R * 0.35 + tip[1]) / 2 + 0.15, zm],
              [tip[0], tip[1], zm],
            ],
            6,
            (i) => [L * (0.22 - i * 0.03), 0.42 - i * 0.07],
            [0, 0, 1],
            (i, a, p, n) => weather(p, n),
          ),
          [1, 1, 1],
        );
        // the pegs fore and aft, where it locks to its neighbours
        if (main && !far)
          for (const e of [z0 + 0.15, z1 - 0.15]) s.add(rough(0.3, 11 + k + e, 0), [1, 1, 1], k * R * 0.42, top + R * 0.7, e, 0, 0, 0, 1, 0.8, 1.3);
      }
    },
    disc = (z0, z1, R) =>
      s.add(
        latheZ(
          [
            [R * 0.8, z0],
            [R, (z0 + z1) / 2],
            [R * 0.8, z1],
          ],
          Math.max(6, SEG - 2),
          () => CART,
        ),
        [1, 1, 1],
        0,
        AX,
        0,
      );
  vert(-1.8, 1.8, 1.75, true);
  for (const k of [-1, 1]) {
    const o = (a, b) => (k > 0 ? [a, b] : [-b, -a]);
    disc(...o(1.72, 2.28), 1.45);
    vert(...o(2.2, 5.0), 1.55, false);
    disc(...o(4.92, 5.48), 1.36);
    vert(...o(5.4, 7.95), 1.45, false);
    disc(...o(7.87, 8.3), 1.25);
  }
  // (the canal through the arch is left open: it is a hole, and is seen through as one)
  s.surf(null);
}

// a lump of bone: an icosahedron pushed about a little (a knob, a tubercle, a peg), coloured as bone
function rough(r, seed, detail) {
  const geo = new IcosahedronGeometry(r, detail),
    p = geo.attributes.position,
    C = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      d = 1 + 0.12 * Math.sin(x * 5.1 + seed) * Math.cos(y * 4.3 - seed * 0.7) + 0.06 * Math.sin(z * 7.7 + seed * 1.3);
    p.setXYZ(i, x * d, y * d, z * d);
    const l = Math.hypot(x, y, z) || 1;
    C.push(...mix(BONE_DARK, BONE, 0.55 + 0.45 * Math.max(0, y / l)));
  }
  geo.setAttribute('color', new Float32BufferAttribute(C, 3));
  geo.computeVertexNormals();
  return geo;
}
