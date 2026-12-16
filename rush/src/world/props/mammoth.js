// THE MAMMOTHS OF MIRROR LAKE (the kit prop `x_mammoth`, world/kits/frostbite.js): the four that cross the road on the lake as
// the race goes by (six times this size, 3.8 for the young one; moved by Extras.js as a whole, turning to face the way it walks:
// no `anim` reaches a mover, so nothing in here is chosen by its position).
//
// The fault (driver's-seat review, round 11): from the car they "read as balls on posts". What it replaced: three balls on six
// posts, two flat boards for ears, five four-sided cones on the back. A helper's first rebuild hung cones for hair, which "read
// as SPIKES"; its second (the `drape` below) never loaded: one call gave the drape a seed that was not a whole number, the
// colour it picked was `undefined`, and building it threw "Cannot read properties of undefined (reading '0')".
//
// What it is now: a high-shouldered beast. The barrel of the body, the hump over the shoulders and the lower haunch; a skirt of
// long hair hanging from the flanks in locks, longer under the belly than at chest and rump, and over the hump and back one hide (`hide`),
// so the outline is shag and not a ball and the legs are seen only below the knee; six legs, each a thigh in its own hair, a
// shin and a broad foot with toenails; a domed skull with the brow over small dark eyes, small ears laid back, hair down the
// cheeks; the trunk hanging in a curl, ringed, its tip turned up and closed; two great tusks of ice curving out, down and up
// again, lit from inside; ice grown out of the hump in six-sided crystals with a light at their root; the tail and its tuft.
// Hair dark brown, its ends rimed; the locks smooth `paint` (their strands are in the colours: the `thatch` grain laid bands across
// them like tiles), the body under them `thatch`, hide `plaster` (creased, stained), the ice the kit's own.
// Radius about 1.3, head at +Z, feet on y = 0. `far`: the same numbers without nails, eyes and tuft, a little coarser round.
import { BufferAttribute, BufferGeometry, ConeGeometry, CylinderGeometry, Vector3 } from 'three';
import { Geo, withLod } from '../Geo.js';
import { tubeGeo } from '../ShowTools.js';

const FUR = 0x4a3a30,
  FUR2 = 0x6e5644,
  FUR3 = 0x352a24,
  HIDE = 0x2e2622,
  NAIL = 0xb8b0a0,
  ICE = [0.7, 2.6, 3.1],
  // (colours given as numbers here are LINEAR, as the GPU takes them; a hex colour is sRGB and is turned linear by three.js: a
  //  first version wrote the hair as 0.37 and the like, and the beast came out pale lilac where its hide was dark)
  HAIR = [
    [0.06, 0.04, 0.028],
    [0.1, 0.065, 0.042],
    [0.04, 0.027, 0.019],
    [0.08, 0.052, 0.034],
    [0.14, 0.09, 0.055],
  ];

// A DRAPE OF HAIR: a band round (cx, cz) from y0 (radii rx0, rz0: inside the body) out to radii rx1, rz1 a fifth of the way down
// and on down to its hem `len` below y0 (each column `jag` longer or shorter, longer at the sides than at the ends), flaring a
// tenth wider as it goes. Each column is a lock: one shade of the hair, a little nearer or further out than the next (so the
// fall is uneven, not a lampshade), its point paler. Both sides drawn (from under the hem it is hair, not nothing), each side
// its own triangles. Shaded smooth ACROSS the locks (the normal is the way the hair faces there, not the facet's), so it reads
// as a mass of hair; a first version shaded every facet flat and read as a pleated cloth.
function drape(cx, cz, y0, rx0, rz0, rx1, rz1, len, jag, n, seed, crown = 0, inner = true) {
  const sd = Math.abs(Math.round(seed)),
    pos = [],
    nor = [],
    col = [],
    rnd = (i) => {
      const v = Math.sin((i % n) * 12.9898 + sd * 78.233) * 43758.5453;
      return v - Math.floor(v);
    },
    T = [0, 0.1, 0.2, 0.32, 0.45, 0.58, 0.72, 0.86, 1],
    at = (i, t) => {
      const a = (i / n) * 6.283,
        // (the hem: "a little regular" (GPU review, round 12), every column its own length made an even saw-tooth. Now the
        //  locks hang in clumps of two that share most of their length, the hem rises and falls in long waves round the body,
        //  and one lock in five or six hangs well below the rest)
        m = i % n,
        L =
          len * (0.75 + 0.35 * Math.abs(Math.sin(a))) * (1 + 0.13 * Math.sin(3 * a + sd) + 0.08 * Math.sin(7 * a + sd * 1.7)) +
          jag * (rnd(Math.floor(m / 2) + 61) * 0.55 + rnd(m) * 0.3 + (rnd(m + 47) > 0.82 ? 0.75 : 0)),
        s0 = t < 0.2 ? Math.sin((t / 0.2) * 1.5708) : 1,
        // (`crown`: how far the top fifth drops, curving over like the back it lies on; 0: a fifth of a step, as off a flank)
        c0 = t < 0.2 ? 1 - Math.cos((t / 0.2) * 1.5708) : 1,
        // (round 13, FROST2-H10: "long flat faceted panels (a shingled skirt of planes), not hair". Every edge between two locks
        //  now stands in or out of the next (the fall is fluted, as hair hangs in hanks), and its normal leans the way the flute
        //  turns, so each hank is lit on one side and shaded on the other down its length; and each lock ends in a point)
        fz = Math.round(i) % 2 ? 1 : -1,
        fl = (1 + Math.max(0, t - 0.2) * 0.12) * (1 + (rnd(i + 17) - 0.5) * 0.09 * Math.min(1, t * 3)) * (1 + fz * 0.045 * Math.min(1, t * 4)),
        rx = (rx0 + (rx1 - rx0) * s0) * fl,
        rz = (rz0 + (rz1 - rz0) * s0) * fl,
        y = crown ? y0 - crown * c0 - Math.max(0, t - 0.2) * 1.1 * L : y0 - (t < 0.2 ? t * 0.6 : 0.12 + (t - 0.2) * 1.1) * L,
        // (the way it faces: out from the middle, tipped up where it comes off the body and a little down at the hem)
        lean = fz * 0.45 * Math.min(1, t * 4),
        nx = Math.sin(a) / rx + (Math.cos(a) * lean) / rx,
        nz = Math.cos(a) / rz - (Math.sin(a) * lean) / rz,
        ny = t < 0.2 ? (1 - t / 0.2) * (crown ? 3 : 0.9) * Math.hypot(nx, nz) : -0.08 * Math.hypot(nx, nz),
        nl = Math.hypot(nx, ny, nz);
      return [
        [cx + Math.sin(a) * rx, y, cz + Math.cos(a) * rz],
        [nx / nl, ny / nl, nz / nl],
      ];
    };
  for (let i = 0; i < n; i++) {
    const c = HAIR[Math.floor(rnd(i + 3) * 5)],
      // (strands: within a lock the hair is a little lighter on one side than the other)
      k2 = 0.9 + rnd(i + 5) * 0.2;
    for (let r = 0; r < T.length - 1; r++) {
      const [A, nA] = at(i, T[r]),
        [B, nB] = at(i + 1, T[r]),
        [C, nC] = at(i, T[r + 1]),
        [D, nD] = at(i + 1, T[r + 1]),
        // (darker at the root, in the shadow of the hair over it; the ends lighter and rimed with frost)
        rime = (tt) => Math.max(0, tt - 0.7) * 0.6,
        tone = (tt) => c.map((v, j) => v * (0.72 + tt * 0.42) * (1 - rime(tt)) + [0.5, 0.55, 0.62][j] * rime(tt)),
        cA = tone(T[r]),
        cC = tone(T[r + 1]),
        cB = cA.map((v) => v * k2),
        cD = cC.map((v) => v * k2);
      // (outward: A C B, B C D; inward: the same turned over, its normals turned in)
      for (const [P, N, q, s] of [
        [A, nA, cA, 1],
        [C, nC, cC, 1],
        [B, nB, cB, 1],
        [B, nB, cB, 1],
        [C, nC, cC, 1],
        [D, nD, cD, 1],
        [A, nA, cA, -1],
        [B, nB, cB, -1],
        [C, nC, cC, -1],
        [B, nB, cB, -1],
        [D, nD, cD, -1],
        [C, nC, cC, -1],
      ]) {
        if (s < 0 && !inner) continue; // (round 14: a cape lying on the hump has no inside anyone sees: the hump fills it)
        pos.push(...P);
        nor.push(N[0] * s, N[1] * s, N[2] * s);
        col.push(...(s > 0 ? q : q.map((v) => v * 0.7))); // (the inside of the hair, in its own shadow)
      }
    }
    // the point of the lock, below its hem, between its two edges (outward C E D, inward C D E)
    {
      const [C, nC] = at(i, 1),
        [D, nD] = at(i + 1, 1),
        [E] = at(i + 0.5, 1.13 + rnd(i + 29) * 0.12),
        nE = [(nC[0] + nD[0]) / 2, (nC[1] + nD[1]) / 2, (nC[2] + nD[2]) / 2],
        tip = c.map((v, j) => v * 0.9 * 0.7 + [0.5, 0.55, 0.62][j] * 0.25);
      for (const [P, N, s] of [
        [C, nC, 1],
        [E, nE, 1],
        [D, nD, 1],
        [C, nC, -1],
        [D, nD, -1],
        [E, nE, -1],
      ]) {
        pos.push(...P);
        nor.push(N[0] * s, N[1] * s, N[2] * s);
        col.push(...(s > 0 ? tip : tip.map((v) => v * 0.7)));
      }
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  geo.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  return geo;
}

// THE CAPE AS ONE HIDE (round 15; the owner's review: the cape "reads as 36 separate flat shingled locks"). What it replaced: a
// second `drape` over the hump, 36 locks, each a strip of its own a little in or out of the next. Now it is ONE SURFACE: a shell
// cast over the hump, the back and the top of the skirt (each point the farthest of the body along a ray from inside the hump,
// plus the depth of the hair, which grows the lower it lies, so the coat has body and stands off the flanks), its vertices
// shared and shaded smooth; hanks in it as long low ridges running down the fall (a ridge lit on one side, shaded on the
// other), the colour in streaks running ALONG the hair (each meridian its own shade, a few lighter strands), dark at the roots
// on the crown, the ends rimed. The hem is heavy and uneven: each hank ends in a lock hanging a hand to a forearm below the
// next, a few far below, and the edge is turned under (a return strip up the inside) so it is never a paper edge.
// `cols` meridians round the hump, `rows` steps from crown to hem.
const BODY = [
  // [cx, cy, cz, rx, ry, rz]: the hump, the barrel, the haunch (as built in `mammoth`), and the outside of the skirt's top
  [0, 1.78, 0.32, 0.589, 0.446, 0.62],
  [0, 1.3, -0.05, 0.72, 0.66, 1.05],
  [0, 1.42, -0.72, 0.61, 0.52, 0.49],
];
function inBody(x, y, z) {
  for (const [cx, cy, cz, rx, ry, rz] of BODY) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2 < 1) return true;
  // the skirt's upper hair (drape from y 1.42 out to 0.78 x 1.13 and flaring, its flutes standing 9 % proud at most)
  if (y < 1.44 && y > 0.7) {
    const f = 0.9 + (1.44 - y) * 0.14;
    if ((x / (0.8 * f)) ** 2 + ((z + 0.05) / (1.16 * f)) ** 2 < 1) return true;
  }
  return false;
}
function hide(cols, rows, seed) {
  const C = [0, 1.62, 0.18],
    rnd = (i) => {
      const v = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
      return v - Math.floor(v);
    },
    // a smooth wave round the hump for the hanks (period: cols / 9 .. / 15), one value a meridian
    hank = (i) => {
      const a = (i / cols) * 6.2832;
      return 0.55 * Math.sin(11 * a + seed) + 0.3 * Math.sin(17 * a + seed * 2.3) + 0.15 * Math.sin(5 * a + seed * 0.7);
    },
    fine = (i) => {
      const a = (i / cols) * 6.2832;
      return 0.6 * Math.sin(23 * a + seed * 1.3) + 0.4 * Math.sin(31 * a + seed * 0.4);
    },
    // how far down each meridian the hide runs (radians from the top): short over the neck behind the head (the head and its
    // cheek hair cover there), long over the flanks, on the back over the haunch and down the rump
    reach = (a) => {
      const sa = Math.sin(a),
        ca = Math.cos(a);
      return 1.02 + 0.5 * sa * sa + (ca > 0 ? -0.26 * ca * ca : 0.5 * ca * ca);
    },
    P = [],
    N = [],
    COL = [],
    idx = [],
    W = cols + 1; // (a seam column, the first one again, so colours and texture wrap clean)
  // the shell: the farthest body point along each ray from inside the hump, then out by the hair's depth. Each meridian is
  // cast densely first and its rows are then spaced EVENLY ALONG IT (rays from one point sweep a long back fast: spaced by
  // angle, the haunch came up through the hide between two rows)
  const ray = (a, phi) => {
    const d = [Math.sin(phi) * Math.sin(a), Math.cos(phi), Math.sin(phi) * Math.cos(a)];
    let k = 2.6;
    while (k > 0.05 && !inBody(C[0] + d[0] * k, C[1] + d[1] * k, C[2] + d[2] * k)) k -= 0.005;
    return [C[0] + d[0] * k, C[1] + d[1] * k, C[2] + d[2] * k, d];
  };
  const merid = [];
  for (let i = 0; i < cols; i++) {
    const a = (i / cols) * 6.2832,
      S = [],
      len = [0];
    for (let j = 0; j <= 48; j++) {
      S.push(ray(a, (j / 48) * reach(a)));
      if (j) len.push(len[j - 1] + Math.hypot(S[j][0] - S[j - 1][0], S[j][1] - S[j - 1][1], S[j][2] - S[j - 1][2]));
    }
    merid.push([S, len]);
  }
  const at = (i, r) => {
    const t = r / (rows - 1),
      [S, len] = merid[i],
      want = t * len[48];
    let j = 0;
    while (j < 47 && len[j + 1] < want) j++;
    const f = Math.min(1, Math.max(0, (want - len[j]) / (len[j + 1] - len[j] || 1))),
      A = S[j],
      B = S[j + 1],
      d = [0, 1, 2].map((m) => A[3][m] + (B[3][m] - A[3][m]) * f),
      // the hair's depth: thin on the crown, deep over the flanks; the hanks stand out of it more the further down they run
      // (round 16: "from directly above it reads a little smooth, like leather": the crown and back carry ridges too now, finer
      //  ones (a second wave, 23 and 31 to the round) that give way to the flanks' hanks lower down; only the first ring is left
      //  smooth, where the hair parts)
      depth =
        0.05 +
        0.13 * t * t +
        hank(i) * 0.05 * Math.min(1, t * 6) +
        (fine(i) * 0.045 + (rnd(i + 201) - 0.5) * 0.04) * Math.max(0, 1 - t * 1.1) * Math.min(1, t * 6),
      // the fall: below the widest part the hair no longer follows the body in, it hangs (pulled down, a little out)
      sag = Math.max(0, t - 0.55) * 0.22;
    return [0, 1, 2].map((m) => A[m] + (B[m] - A[m]) * f + d[m] * depth - (m === 1 ? sag : 0));
  };
  const grid = [];
  for (let r = 0; r < rows; r++) {
    grid.push([]);
    for (let i = 0; i <= cols; i++) grid[r].push(r === 0 ? [C[0], 0, C[2]] : at(i % cols, r));
  }
  // the crown: one point a hand over the top of the first ring (the shell's own top), so the first ring meets in a dome
  {
    let y = 0;
    for (let i = 0; i < cols; i++) y += grid[1][i][1];
    const top = at(0, 0.0001);
    for (let i = 0; i <= cols; i++) grid[0][i] = [top[0], Math.max(top[1], y / cols + 0.02), top[2]];
  }
  const R = grid.length;
  // colour: streaks along the fall (a shade a meridian, eased into its neighbours), roots darker, ends rimed. One scale `T`
  // runs from the crown (0) through the hide's hem (0.62) to the hanks' points (1), so the rime is on the ends of the hair
  const streak = [];
  for (let i = 0; i <= cols; i++) {
    const m = i % cols,
      c0 = HAIR[Math.floor(rnd(m + 3) * 5)],
      c1 = HAIR[Math.floor(rnd(((m + 1) % cols) + 3) * 5)],
      // (a lighter strand now and then, a dark one in the trough of a hank)
      k = 0.8 + rnd(m + 7) * 0.4 + (rnd(m + 13) > 0.84 ? 0.55 : 0) + hank(m) * 0.2;
    streak.push(c0.map((v, j) => ((v * 3 + c1[j]) / 4) * k));
  }
  const tone = (i, T) => {
    const rime = Math.max(0, T - 0.72) * 0.75;
    return streak[i].map((v, j) => v * (0.62 + T * 0.55) * (1 - rime) + [0.5, 0.55, 0.62][j] * rime * 0.6);
  };
  for (let r = 0; r < R; r++)
    for (let i = 0; i <= cols; i++) {
      P.push(...grid[r][i]);
      COL.push(...tone(i, (r / (R - 1)) * 0.55));
    }
  // outward faces (seen from outside, counter-clockwise)
  for (let r = 0; r < R - 1; r++)
    for (let i = 0; i < cols; i++) {
      const a = r * W + i,
        b = a + 1,
        c = a + W,
        d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  // THE HANKS (round 16; the review: the lower skirt was "still the old separate flat locks under round 15's new hide"). What
  // they replaced: a second `drape` round the barrel, 60 single-sheet locks starting inside the hide. Now the hide's hem runs on
  // down in hanks: each takes three to five of the hide's meridians, its top edge IS the hem (the same vertices, so the light
  // and the streaks run on without a seam), it hangs straight down outside the body to its own length (longer at the flanks
  // than at chest and rump, some short, one in seven well below the rest), narrows a little and ends ragged (each meridian its
  // own length; a first try ran each hank to a point and the hem read as a row of icicles), and has a back: an inner face a
  // hand in from the outer one, thick in the middle of the hank and thin at its edges, with the sides closed, so it is a lock
  // of hair with body and never a sheet seen edge-on.
  const AX = [0, -0.05], // (the skirt's axis, x and z)
    reachAt = (dx, dz, y) => {
      let k = 1.7;
      while (k > 0.1 && !inBody(AX[0] + dx * k, y, AX[1] + dz * k)) k -= 0.01;
      return k;
    },
    K = rows > 10 ? 6 : 3,
    widths = [];
  {
    const pat = cols > 60 ? [4, 3, 5, 4, 3, 5, 4, 4, 3, 5] : [2, 3, 2, 2, 3],
      least = cols > 60 ? 3 : 2;
    let sum = 0,
      j = 0;
    while (sum < cols) {
      let w = pat[j++ % pat.length];
      if (cols - sum - w < least) w = cols - sum;
      widths.push(w);
      sum += w;
    }
  }
  const vert = (p, c) => {
      P.push(...p);
      COL.push(...c);
      return P.length / 3 - 1;
    },
    // a triangle wound to face `want` (each one checked, so no face can come out the wrong way)
    tri = (a, b, c, want) => {
      const A = [P[a * 3], P[a * 3 + 1], P[a * 3 + 2]],
        u = [P[b * 3] - A[0], P[b * 3 + 1] - A[1], P[b * 3 + 2] - A[2]],
        v = [P[c * 3] - A[0], P[c * 3 + 1] - A[1], P[c * 3 + 2] - A[2]],
        n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) idx.push(a, c, b);
      else idx.push(a, b, c);
    },
    strands = []; // [vertex, meridian, across x, across z]: the hanks' outer vertices, for the strand light below
  let i0 = 0;
  for (let h = 0; h < widths.length; h++) {
    const w = widths[h],
      i1 = i0 + w,
      E0 = grid[R - 1][i0],
      E1 = grid[R - 1][i1],
      a0 = Math.atan2(E0[0] - AX[0], E0[2] - AX[1]),
      a1 = Math.atan2(E1[0] - AX[0], E1[2] - AX[1]),
      ac = a0 + Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)) / 2,
      // its foot: about 0.75 up at the flanks, 0.9 at chest and rump (the legs' own hair shows under it); some shorter, one in seven well below the rest
      yb = 0.74 + 0.16 * Math.cos(ac) ** 2 + (rnd(h + 91) - 0.5) * 0.18 - (rnd(h + 97) > 0.86 ? 0.15 : 0),
      O = [],
      I = [],
      out = [];
    for (let k = 0; k <= K; k++) {
      O.push([]);
      I.push([]);
    }
    for (let i = i0; i <= i1; i++) {
      const u = (i - i0) / w,
        bulge = Math.sin(Math.PI * u),
        H = grid[R - 1][i],
        ai = Math.atan2(H[0] - AX[0], H[2] - AX[1]),
        da = Math.atan2(Math.sin(ai - ac), Math.cos(ai - ac)),
        rH = Math.hypot(H[0] - AX[0], H[2] - AX[1]),
        // (each meridian of the hank a little longer or shorter: the end is ragged, not cut)
        ybi = yb + (rnd(i + 131) - 0.5) * 0.12 - (rnd(i + 151) > 0.8 ? 0.07 : 0);
      O[0].push((R - 1) * W + i);
      let rr = rH;
      for (let k = 0; k <= K; k++) {
        const f = k / K,
          y = H[1] + (ybi - H[1]) * f,
          // (narrowing to the point: the meridians drawn in toward the hank's middle, slowly at first)
          a = ac + da * (1 - 0.5 * f ** 1.5),
          dx = Math.sin(a),
          dz = Math.cos(a);
        // hanging straight: never drawn in under the body, pushed out where the body is wider (with the hair's depth)
        rr = Math.max(rr, reachAt(dx, dz, y) + 0.05);
        const ro = rr * (1 + 0.05 * f) + bulge * 0.035 * (1 - 0.5 * f),
          th = k === 0 ? 0.12 : (0.025 + 0.055 * bulge) * (1 - 0.65 * f),
          ri = ro - th,
          c = tone(i, 0.55 + 0.3 * f);
        if (k > 0) {
          const o = vert([AX[0] + dx * ro, y, AX[1] + dz * ro], c);
          O[k].push(o);
          strands.push([o, i % cols, dz, -dx]);
        }
        I[k].push(
          vert(
            [AX[0] + dx * ri, y + (k === 0 ? 0.06 : 0), AX[1] + dz * ri],
            c.map((v) => v * 0.6),
          ),
        );
        if (k === 0) out.push([dx, 0, dz]);
      }
    }
    for (let j = 0; j < w; j++) {
      const ow = out[j],
        iw = [-ow[0], 0, -ow[2]];
      for (let k = 0; k < K; k++) {
        tri(O[k][j], O[k + 1][j], O[k][j + 1], ow);
        tri(O[k][j + 1], O[k + 1][j], O[k + 1][j + 1], ow);
        tri(I[k][j], I[k + 1][j], I[k][j + 1], iw);
        tri(I[k][j + 1], I[k + 1][j], I[k + 1][j + 1], iw);
      }
      // the end of the hank, ragged (each meridian its own length) and closed between its two faces
      tri(O[K][j], I[K][j], O[K][j + 1], [0, -1, 0]);
      tri(O[K][j + 1], I[K][j], I[K][j + 1], [0, -1, 0]);
      // the top of the hank's back, under the hem (faces down: its own copies of the hem's points, so the hem keeps its light)
      const h0 = vert(grid[R - 1][i0 + j], [0.01, 0.008, 0.006]),
        h1 = vert(grid[R - 1][i0 + j + 1], [0.01, 0.008, 0.006]);
      tri(h0, I[0][j], h1, [0, -1, 0]);
      tri(h1, I[0][j], I[0][j + 1], [0, -1, 0]);
    }
    // the sides, closed down to the point
    for (const [j, sgn] of [
      [0, -1],
      [w, 1],
    ]) {
      const side = [out[j][2] * sgn, 0, -out[j][0] * sgn];
      for (let k = 0; k < K; k++) {
        const o0 = k === 0 ? vert(grid[R - 1][i0 + j], tone(i0 + j, 0.55)) : O[k][j];
        tri(o0, O[k + 1][j], I[k][j], side);
        tri(I[k][j], O[k + 1][j], I[k + 1][j], side);
      }
    }
    i0 = i1;
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
  geo.setAttribute('color', new BufferAttribute(new Float32Array(COL), 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // (the seam column shares no vertex with the first: give both the same normal so no line shows down the back)
  const n = geo.attributes.normal;
  for (let r = 0; r < R; r++) {
    const a = r * W,
      b = a + cols;
    const x = n.getX(a) + n.getX(b),
      y = n.getY(a) + n.getY(b),
      z = n.getZ(a) + n.getZ(b),
      l = Math.hypot(x, y, z) || 1;
    n.setXYZ(a, x / l, y / l, z / l);
    n.setXYZ(b, x / l, y / l, z / l);
  }
  // STRANDS IN THE LIGHT: each meridian's normal turned a little to one side or the other across the fall, so the hide is lit
  // in fine streaks running down it (as hair is), not as one smooth blanket. Not on the crown, where the hair is parted.
  for (let r = 1; r < R; r++)
    for (let i = 0; i <= cols; i++) {
      const m = i % cols,
        k = r * W + i,
        A = grid[r][(m + cols - 1) % cols],
        B = grid[r][(m + 1) % cols],
        ax = B[0] - A[0],
        ay = B[1] - A[1],
        az = B[2] - A[2],
        al = Math.hypot(ax, ay, az) || 1,
        j = (0.55 * (rnd(m + 71) - 0.5) + 0.22 * Math.sin(m * 2.7 + seed)) * Math.min(1, 0.85 + (r / (R - 1)) * 2),
        x = n.getX(k) + (ax / al) * j,
        y = n.getY(k) + (ay / al) * j,
        z = n.getZ(k) + (az / al) * j,
        l = Math.hypot(x, y, z) || 1;
      n.setXYZ(k, x / l, y / l, z / l);
    }
  // (and down the hanks, the same streak a meridian as the hide above them)
  for (const [k, m, ax, az] of strands) {
    const j = 0.55 * (rnd(m + 71) - 0.5) + 0.22 * Math.sin(m * 2.7 + seed),
      x = n.getX(k) + ax * j,
      y = n.getY(k),
      z = n.getZ(k) + az * j,
      l = Math.hypot(x, y, z) || 1;
    n.setXYZ(k, x / l, y / l, z / l);
  }
  return geo;
}

// THE HAIR OF A LEG IN HANKS (round 17; round 16's NOT DONE: "the mammoth's leg hair is still the old pleated locks" under the
// new coat). What it replaced: a `drape` of 14 single-sheet locks round each thigh, pleated, each ending in a point. Now the leg
// wears what the coat's hem wears (see the hanks in `hide`): a ring of hanks round the thigh from inside it (`y0`, hidden under
// the skirt) down past the knee to the ankle, each hank three or four meridians wide, standing out of the next where it bulges,
// narrowing a little as it falls, its end ragged (each meridian its own length), one in six or seven well below the rest; each
// has a back a finger or two in from the front (thick in the hank's middle, thin at its edges) and closed sides and end, so it
// is a lock with body and never a sheet. The colour is the coat's: a streak a meridian from the same five browns, a lighter
// strand now and then, darker at the root, the ends rimed; and the light breaks in strands down it as on the coat.
// `m` meridians round, `K` steps from top to end.
function legHanks(cx, cz, y0, seed, m, K) {
  const rnd = (i) => {
      const v = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
      return v - Math.floor(v);
    },
    hank = (i) => {
      const a = (i / m) * 6.2832;
      return 0.6 * Math.sin(3 * a + seed) + 0.4 * Math.sin(5 * a + seed * 2.3);
    },
    streak = [];
  for (let i = 0; i <= m; i++) {
    const q = i % m,
      c0 = HAIR[Math.floor(rnd(q + 3) * 5)],
      c1 = HAIR[Math.floor(rnd(((q + 1) % m) + 3) * 5)],
      k = 0.8 + rnd(q + 7) * 0.4 + (rnd(q + 13) > 0.84 ? 0.55 : 0) + hank(q) * 0.2;
    streak.push(c0.map((v, j) => ((v * 3 + c1[j]) / 4) * k));
  }
  const tone = (i, T) => {
      const rime = Math.max(0, T - 0.72) * 0.75;
      return streak[i].map((v, j) => v * (0.62 + T * 0.55) * (1 - rime) + [0.5, 0.55, 0.62][j] * rime * 0.6);
    },
    P = [],
    COL = [],
    idx = [],
    strands = [],
    vert = (p, c) => {
      P.push(...p);
      COL.push(...c);
      return P.length / 3 - 1;
    },
    tri = (a, b, c, want) => {
      const A = [P[a * 3], P[a * 3 + 1], P[a * 3 + 2]],
        u = [P[b * 3] - A[0], P[b * 3 + 1] - A[1], P[b * 3 + 2] - A[2]],
        v = [P[c * 3] - A[0], P[c * 3 + 1] - A[1], P[c * 3 + 2] - A[2]],
        n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) idx.push(a, c, b);
      else idx.push(a, b, c);
    };
  // the hanks' widths in meridians (uneven), the first one starting at a turn of its own so no two legs part the same way
  const pat = m > 20 ? [4, 3, 5, 4, 3, 5, 4] : [3, 4, 3, 4],
    widths = [];
  for (let sum = 0, j = Math.floor(rnd(5) * pat.length); sum < m; j++) {
    let w = pat[j % pat.length];
    if (m - sum - w < 2) w = m - sum;
    widths.push(w);
    sum += w;
  }
  const turn = rnd(9) * 6.2832;
  let i0 = 0;
  for (let h = 0; h < widths.length; h++) {
    const w = widths[h],
      ac = turn + ((i0 + w / 2) / m) * 6.2832,
      // its end: about at the ankle (0.2 up), some a little shorter, one in seven down over the foot
      yb = 0.22 + (rnd(h + 91) - 0.5) * 0.12 - (rnd(h + 97) > 0.86 ? 0.09 : 0),
      O = [],
      I = [],
      out = [];
    for (let k = 0; k <= K; k++) {
      O.push([]);
      I.push([]);
    }
    for (let i = i0; i <= i0 + w; i++) {
      const u = (i - i0) / w,
        bulge = Math.sin(Math.PI * u),
        da = ((i - i0 - w / 2) / m) * 6.2832 * (1 + ((h % 2) * 0.6) / w),
        ybi = yb + (rnd(i + 131) - 0.5) * 0.1 - (rnd(i + 151) > 0.75 ? 0.07 : 0);
      for (let k = 0; k <= K; k++) {
        const f = k / K,
          y = y0 + (ybi - y0) * f,
          a = ac + da * (1 - 0.12 * f ** 1.5),
          dx = Math.sin(a),
          dz = Math.cos(a),
          // out of the thigh (0.19, inside it) to its full spread a step down, then hanging with a little flare
          ro = k === 0 ? 0.19 : 0.262 + 0.03 * f + (h % 2) * 0.022 + bulge * 0.045 * (1 - 0.4 * f),
          th = k === 0 ? 0.02 : (0.022 + 0.04 * bulge) * (1 - 0.6 * f),
          c = tone(i, 0.55 + 0.3 * f);
        const o = vert([cx + dx * ro, y, cz + dz * ro], c);
        O[k].push(o);
        if (k > 0) strands.push([o, i % m, dz, -dx]);
        I[k].push(
          vert(
            [cx + dx * (ro - th), y, cz + dz * (ro - th)],
            c.map((v) => v * 0.6),
          ),
        );
        if (k === 0) out.push([dx, 0, dz]);
      }
    }
    for (let j = 0; j < w; j++) {
      const ow = out[j],
        iw = [-ow[0], 0, -ow[2]];
      for (let k = 0; k < K; k++) {
        tri(O[k][j], O[k + 1][j], O[k][j + 1], ow);
        tri(O[k][j + 1], O[k + 1][j], O[k + 1][j + 1], ow);
        tri(I[k][j], I[k + 1][j], I[k][j + 1], iw);
        tri(I[k][j + 1], I[k + 1][j], I[k + 1][j + 1], iw);
      }
      // the end, ragged and closed between the two faces
      tri(O[K][j], I[K][j], O[K][j + 1], [0, -1, 0]);
      tri(O[K][j + 1], I[K][j], I[K][j + 1], [0, -1, 0]);
    }
    // the sides, closed (the top lies inside the thigh)
    for (const [j, sgn] of [
      [0, -1],
      [w, 1],
    ]) {
      const side = [out[j][2] * sgn, 0, -out[j][0] * sgn];
      for (let k = 0; k < K; k++) {
        tri(O[k][j], O[k + 1][j], I[k][j], side);
        tri(I[k][j], O[k + 1][j], I[k + 1][j], side);
      }
    }
    i0 += w;
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
  geo.setAttribute('color', new BufferAttribute(new Float32Array(COL), 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // the light in strands down each hank (the coat's own streak: each meridian's normal turned a little across the fall)
  const n = geo.attributes.normal;
  for (const [k, q, ax, az] of strands) {
    const j = 0.55 * (rnd(q + 71) - 0.5) + 0.22 * Math.sin(q * 2.7 + seed),
      x = n.getX(k) + ax * j,
      y = n.getY(k),
      z = n.getZ(k) + az * j,
      l = Math.hypot(x, y, z) || 1;
    n.setXYZ(k, x / l, y / l, z / l);
  }
  return geo;
}

// THE UNDER-LAYER (round 17, the review FR4: from the seat the coat "reads as a fringe of flat planks with light between them"):
// behind the hanks, a band of dark under-hair round the skirt from inside the hide down to just above the hanks' feet, so where
// two hanks part the eye meets more hair in shadow, never the light beyond. On the skirt's own outline (`inBody`), a hand in from
// the hanks; both sides drawn (from under the belly it is hair too). `m` steps round.
function underLayer(m) {
  const P = [],
    C = [],
    N = [],
    idx = [],
    Y = [1.34, 1.06, 0.8],
    dark = [0.022, 0.015, 0.011];
  for (const y of Y)
    for (let i = 0; i <= m; i++) {
      const a = (i / m) * 6.2832,
        f = (0.9 + (1.44 - y) * 0.14) * 1.01;
      P.push(Math.sin(a) * 0.8 * f, y, -0.05 + Math.cos(a) * 1.16 * f);
      N.push(Math.sin(a), -0.1, Math.cos(a)); // (one normal for both sides: two windings on shared points would cancel)
      C.push(...dark.map((v) => v * (0.8 + (0.4 * ((i * 7) % 5)) / 4)));
    }
  const W = m + 1;
  for (let r = 0; r < Y.length - 1; r++)
    for (let i = 0; i < m; i++) {
      const a = r * W + i,
        b = a + 1,
        c = a + W,
        d = c + 1;
      idx.push(a, c, b, b, c, d, a, b, c, b, d, c);
    }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
  geo.setAttribute('color', new BufferAttribute(new Float32Array(C), 3));
  geo.setAttribute('normal', new BufferAttribute(new Float32Array(N), 3));
  geo.setIndex(idx);
  return geo;
}

// THE SKELETON (round 18, the owner: "mammoths are animated like shit they are not even trying to walk ot move like animals"). The
// model is skinned: every vertex names two bones and how much of the first it follows (`aBone`, `aBw`), and world/Mammoths.js
// poses the bones every frame from where the beast really is and draws the herd as one instanced mesh whose vertex shader does
// the skinning. Bone numbers (`MB`), and the joints (model units, the rest pose: legs straight down, feet flat on y = 0):
export const MB = { BODY: 0, SKIRT: 1, HEAD: 2, TRUNK: 3, TAIL: 7, EAR: 9, LEG: 11, N: 23 };
// the legs, as an elephant's (the nearest living animal): forelegs under the shoulders, hind legs under the haunch, each a column
// with three joints: shoulder / hip, elbow / knee, wrist / hock; below that the foot. +X is the beast's LEFT. In the order
// left fore, right fore, left hind, right hind (`MB.LEG + 3 * j` the upper bone, +1 the lower, +2 the foot).
export const LEGS = [
  { x: 0.42, z: 0.45, hip: 1.3, knee: 0.8, ankle: 0.27, fore: true },
  { x: -0.42, z: 0.45, hip: 1.3, knee: 0.8, ankle: 0.27, fore: true },
  { x: 0.42, z: -0.7, hip: 1.32, knee: 0.74, ankle: 0.27, fore: false },
  { x: -0.42, z: -0.7, hip: 1.32, knee: 0.74, ankle: 0.27, fore: false },
];
export const NECK = [0, 1.72, 0.72], // (the head turns and nods about this)
  SKIRT_PIVOT = [0, 1.36, -0.05], // (the coat's skirt swings about this, a beat behind the body)
  EARS = [
    [0.39, 1.86, 1.0],
    [-0.39, 1.86, 1.0],
  ], // (each ear swings about its front edge)
  TAIL = [
    [0, 1.552, -1.117],
    [0, 1.27, -1.22],
  ], // (the tail's root and its middle)
  // the trunk's line, from the face to the tip (t 0..1): its four bones turn about the points at t = 0, 1/4, 1/2 and 3/4
  trunkAt = (t) => [0, 1.45 - t * 1.05 + Math.max(0, t - 0.8) * 1.1, 1.42 + Math.sin(t * 2.6) * 0.32 - Math.max(0, t - 0.75) * 0.5];
const sstep = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)),
  one = (b) => () => [b, b, 1],
  // a leg's vertex: upper bone above the elbow / knee, lower bone down to the wrist / hock, the foot below; eased across each joint
  legW = (j) => {
    const L = LEGS[j],
      b = MB.LEG + 3 * j;
    return (x, y) => {
      if (y > L.knee + 0.08) return [b, b, 1];
      if (y > L.knee - 0.08) return [b, b + 1, sstep((y - (L.knee - 0.08)) / 0.16)];
      if (y > L.ankle + 0.045) return [b + 1, b + 1, 1];
      if (y > L.ankle - 0.045) return [b + 1, b + 2, sstep((y - (L.ankle - 0.045)) / 0.09)];
      return [b + 2, b + 2, 1];
    };
  },
  // the coat: the body's above the shoulder line, the skirt's below it, eased between
  coatW = (x, y) => [MB.BODY, MB.SKIRT, sstep((y - 0.82) / 0.5)],
  // the trunk: the nearest point of its line, then the two bones either side of it
  trunkW = (() => {
    const P = [];
    for (let i = 0; i <= 48; i++) P.push(trunkAt(i / 48));
    return (x, y, z) => {
      let best = 1e9,
        bt = 0;
      for (let i = 0; i <= 48; i++) {
        const d = (P[i][0] - x) ** 2 + (P[i][1] - y) ** 2 + (P[i][2] - z) ** 2;
        if (d < best) {
          best = d;
          bt = i / 48;
        }
      }
      const u = Math.max(0, Math.min(2.999, bt * 4 - 0.5)),
        i0 = Math.floor(u);
      return [MB.TRUNK + i0, MB.TRUNK + Math.min(3, i0 + 1), 1 - sstep(u - i0)];
    };
  })(),
  // the tail: by how far down its length a vertex is
  tailW = (x, y, z) => {
    const [a, b] = TAIL,
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      t = ((y - a[1]) * dy + (z - a[2]) * dz) / (dy * dy + dz * dz); // (0 at the root, 1 at the middle, 2 at the end)
    return [MB.TAIL, MB.TAIL + 1, 1 - sstep(t - 0.5)];
  };

/**
 * The beast, its parts in `s` (solid) and `g` (what glows). `rig` (optional, world/Mammoths.js): { s: [], g: [] } is filled with
 * [first vertex, one past the last, weights(x, y, z) → [bone, bone, share of the first]] for each part, in the rest pose.
 */
export function mammoth(s, g, far = false, rig = null) {
  let sv = 0,
    gv = 0;
  const tag = (fn) => {
      if (!rig) return;
      const v = s.p.length / 3;
      if (v > sv) rig.s.push([sv, v, fn]);
      sv = v;
    },
    gtag = (fn) => {
      if (!rig) return;
      const v = g.p.length / 3;
      if (v > gv) rig.g.push([gv, v, fn]);
      gv = v;
    };
  const V = (x, y, z) => new Vector3(x, y, z),
    R = (n) => (far ? Math.max(6, Math.round(n * 0.75)) : n); // (round a section: 12 to 9, 8 to 6, never fewer than six)
  // THE HAIR AND THE BODY UNDER IT
  s.surf('thatch');
  s.ball(1, 0, 1.3, -0.05, FUR, 0.72, 0.66, 1.05, R(12), FUR2); // (barrel)
  s.ball(0.62, 0, 1.78, 0.32, FUR2, 0.95, 0.72, 1.0, R(10), FUR); // (hump over the shoulders)
  s.ball(0.58, 0, 1.42, -0.72, FUR, 1.05, 0.9, 0.85, R(9), FUR3); // (haunch)
  tag(one(MB.BODY));
  // (the skirt is the hide's own hanks now (round 16): see `hide`)
  s.surf('paint');
  // THE CAPE: one hide over the hump, the back and the top of the skirt (see `hide`), so the hair is layered and not one fringe,
  // and the back is hair and not a plateau (the ice comes up through it)
  s.add(hide(far ? 44 : 88, far ? 8 : 13, 7), [1, 1, 1]);
  s.add(underLayer(far ? 16 : 32), [1, 1, 1]); // (the dark under-hair behind the hanks: see `underLayer`)
  tag(coatW);
  // THE LEGS: four, as a mammoth has (round 18: there were six, three a side, which no mammoth ever had), each a thigh in its
  // hair, a shin, a broad foot and toenails, under the shoulders and under the haunch (`LEGS`)
  for (const [j, Lg] of LEGS.entries()) {
    {
      const x = Lg.x,
        z = Lg.z,
        k = Math.sign(x);
      s.surf('thatch');
      s.cyl(0.2, 0.25, 0.62, x, 0.5, z, FUR, R(8));
      s.cyl(0.17, 0.2, 0.5, x, 0.1, z, FUR3, R(8)); // (the shin, in its own shorter hair)
      // the hair of the leg, from under the skirt down over the knee to the ankle, so the leg is a column of hair and not a post
      s.surf('paint');
      // (round 17: in hanks like the coat's hem; it was `drape(x, z, 0.98, 0.17, 0.17, 0.27, 0.27, 0.74, 0.1, far ? 9 : 14, seed)`)
      s.add(legHanks(x, z, 0.98, 5 + (j >> 1) * 3 + (k > 0 ? 1 : 0), far ? 14 : 28, far ? 2 : 3), [1, 1, 1]);
      s.surf('plaster');
      s.cyl(0.21, 0.25, 0.14, x, 0, z, HIDE, R(10)); // (the foot: broad, its sole on the ice)
      if (!far)
        for (let t = 0; t < 4; t++) {
          const a = -0.9 + t * 0.6;
          s.ball(0.055, x + Math.sin(a) * 0.22, 0.05, z + Math.cos(a) * 0.21, NAIL, 1, 0.8, 0.7, 5);
        }
      tag(legW(j));
    }
  }
  // THE HEAD: skull, brow, face, eyes, ears, hair down the cheeks
  s.surf('thatch');
  s.ball(0.5, 0, 1.78, 1.02, FUR, 0.85, 1.0, 0.9, R(10), FUR2);
  s.ball(0.3, 0, 2.08, 1.08, FUR2, 1.1, 0.8, 0.9, R(8));
  s.surf('plaster');
  s.ball(0.32, 0, 1.48, 1.3, HIDE, 0.9, 0.9, 0.8, R(8), FUR);
  for (const k of [-1, 1]) {
    if (!far) {
      s.ball(0.05, k * 0.26, 1.86, 1.36, 0x0c0a10, 1, 1, 0.7, 6); // (an eye)
      s.ball(0.08, k * 0.27, 1.92, 1.34, FUR3, 1.3, 0.5, 0.8, 6); // (the brow over it)
    }
    s.surf('thatch');
    tag(one(MB.HEAD));
    s.ball(0.17, k * 0.42, 1.86, 0.88, FUR3, 0.4, 1, 0.8, R(6)); // (an ear, laid back)
    tag(one(MB.EAR + (k > 0 ? 0 : 1)));
    s.add(new ConeGeometry(0.12, 0.42, R(6)), FUR2, k * 0.38, 1.56, 1.12, Math.PI + 0.25, 0, -k * 0.3); // (hair down the cheek)
    s.surf('plaster');
  }
  tag(one(MB.HEAD));
  // THE TRUNK: hanging from the face in a curl, ringed, its tip turned up and closed
  {
    const P = [];
    for (let i = 0; i <= 12; i++) P.push(V(...trunkAt(i / 12)));
    const hide = [0.045, 0.034, 0.028],
      ring = [0.028, 0.021, 0.017];
    s.add(
      tubeGeo(
        P,
        (t) => 0.2 - t * 0.15,
        R(8),
        (t) => (Math.floor(t * 24) % 2 ? ring : hide),
      ),
      [1, 1, 1],
    );
    const e = P[P.length - 1];
    s.ball(0.06, e.x, e.y, e.z, 0x2a2430, 1, 1, 1, 6); // (its tip: the tube is not left open)
    tag(trunkW);
  }
  // THE TUSKS OF ICE: out from the lip, down, forward and up again, tapering, lit
  for (const k of [-1, 1]) {
    const P = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      P.push(V(k * (0.2 + t * 0.42 - t * t * 0.18), 1.42 - Math.sin(t * 2.2) * 0.5 + t * t * 0.55, 1.28 + t * 0.85));
    }
    g.add(
      tubeGeo(
        P,
        (t) => 0.085 * (1 - t * 0.92),
        far ? 6 : 7,
        (t) => [0.7 + t * 0.4, 2.6 + t * 0.3, 3.1],
      ),
      [1, 1, 1],
    );
    gtag(one(MB.HEAD));
    s.cyl(0.11, 0.12, 0.14, k * 0.2, 1.36, 1.28, HIDE, R(7), -1.2, 0); // (the socket in the lip the tusk comes out of)
  }
  tag(one(MB.HEAD));
  // ICE GROWN OUT OF THE HUMP: six-sided crystals, each with its point, leaning out from the middle
  s.surf(null);
  for (let i = 0; i < 7; i++) {
    const h = 0.42 + (i % 3) * 0.2,
      w = 0.09 + (i % 2) * 0.04,
      x = (i - 3) * 0.13,
      z = 0.2 + Math.sin(i * 2.1) * 0.18,
      q = new Geo();
    q.add(new CylinderGeometry(w * 0.7, w, h * 0.75, 6, 1, true), 0x9fd8ee, 0, h * 0.375, 0, 0, i, 0, 1, 1, 1, 0xbfe8f6);
    q.add(new ConeGeometry(w * 0.7, h * 0.25, 6, 1, true), 0xe8f8ff, 0, h * 0.875, 0, 0, i, 0);
    s.add(q.build(), [1, 1, 1], x, 2.1 - Math.abs(i - 3) * 0.05, z, (z - 0.2) * 0.9, 0, -(i - 3) * 0.16);
  }
  tag(one(MB.BODY));
  g.ball(0.05, 0, 2.31, 0.22, ICE, 2.6, 0.6, 1.6, 5); // (the light at the crystals' root, where they break through the hair)
  gtag(one(MB.BODY));
  // THE TAIL and its tuft
  s.surf('thatch');
  // (its root in the haunch, 1.55 up; it hangs down and a little back, 0.2 clear of the rump at its end: the first rebuild had
  //  it leaning the other way, its root a hand's breadth behind the body in the air)
  s.add(new CylinderGeometry(0.04, 0.06, 0.6, R(6)), HIDE, 0, 1.27, -1.22, 0.35, 0, 0);
  if (!far) s.add(new ConeGeometry(0.1, 0.28, 6), FUR3, 0, 0.877, -1.36, 0.35, 0, 0); // (the tuft, flaring from the tail's end)
  tag(tailW);
  s.surf(null);
}

/**
 * The skinned beast for world/Mammoths.js: { solid, glow }, each a built geometry with `aBone` (two bones a vertex) and `aBw` (the
 * share of the first). `base`: what it is made of where its colours do not say (the kit's, as PropDef gives it). `far`: the far
 * version, made as PropDef makes one (small parts left out, round sections coarser), with the same bones.
 */
export function mammothRig(base = 0, far = false, lod = null) {
  const build = () => {
    const s = new Geo(),
      g = new Geo(),
      rig = { s: [], g: [] };
    s.base = base;
    g.glow = true;
    mammoth(s, g, far, rig);
    return [skin(s.build(), rig.s), skin(g.build(false), rig.g)];
  };
  const [solid, glow] = lod ? withLod(lod, build) : build();
  return { solid, glow };
}
function skin(geo, parts) {
  const P = geo.attributes.position,
    n = P.count,
    B = new Float32Array(n * 2),
    W = new Float32Array(n);
  W.fill(1); // (anything not tagged: the body's)
  for (const [v0, v1, fn] of parts)
    for (let v = v0; v < Math.min(v1, n); v++) {
      const [a, b, w] = fn(P.getX(v), P.getY(v), P.getZ(v));
      B[v * 2] = a;
      B[v * 2 + 1] = b;
      W[v] = w;
    }
  geo.setAttribute('aBone', new BufferAttribute(B, 2));
  geo.setAttribute('aBw', new BufferAttribute(W, 1));
  return geo;
}
