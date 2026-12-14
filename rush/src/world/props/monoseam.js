// THE MONOLITH'S CRYSTAL VEIN (Deeps' prop `monolith`, r17). The review of round 16 (DE4/W1): the seam was a thin lit zig-zag
// line two centimetres proud of the stone, "a painted crack, not a crystal vein: no width, no depth, no facets". Now it is a
// GROOVE: the glass split open along a crack, its two lips standing a few centimetres out of the face with their inner walls
// dark and falling to the vein's floor; on that floor, deep in the split, the crystal glows dimly, and out of it small lit
// facets of crystal stand up, points towards the open air, more of them and bigger where the groove is wider, at its foot.
// Every point of it is laid ON the stone's own faceted face (its z found from the stone's triangles), so nothing floats and
// nothing is buried where the knapped faces turn.
//
//   monoSeam(tris, pts, sign, wFoot, wTop, seed) -> { solid, glow }  (two BufferGeometries with vertex colours, in the stone's
//   frame; `tris`: the stone's triangles in that frame (flat array, 9 numbers each); `pts`: the crack's path [[x, y]…] up the
//   face that looks to `sign` (+1 front, -1 back) on z.)
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { makeRng } from '../../core/math.js';

const LIP_OUT = [0.03, 0.023, 0.038], // (the stone beside the split: the glass's own colour (the vein's light on it is added by the prop))
  LIP_TOP = [0.075, 0.06, 0.09], // (the broken edge itself, a little paler where it is fresh)
  WALL = [0.012, 0.01, 0.016], // (the split's inner walls: dark)
  FLOOR = [0.5, 0.5, 0.5], // (the crystal deep in the split: dim; the glow's light, tinted where it is put)
  F_ROOT = [0.3, 0.3, 0.3],
  F_TIP = [1.7, 1.7, 1.7];

// the stone's face along z at (x, y): the nearest-to-the-air triangle under that point, and its normal
function faceAt(tris, x, y, sign) {
  let best = -1e9,
    nx = 0,
    ny = 0,
    nz = sign;
  for (let i = 0; i < tris.length; i += 9) {
    const ax = tris[i],
      ay = tris[i + 1],
      az = tris[i + 2],
      bx = tris[i + 3],
      by = tris[i + 4],
      bz = tris[i + 5],
      cx = tris[i + 6],
      cy = tris[i + 7],
      cz = tris[i + 8],
      d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(d) < 1e-9) continue;
    const l1 = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d,
      l2 = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d,
      l3 = 1 - l1 - l2;
    if (l1 < -1e-4 || l2 < -1e-4 || l3 < -1e-4) continue;
    const z = (l1 * az + l2 * bz + l3 * cz) * sign;
    if (z <= best) continue;
    best = z;
    const ux = bx - ax,
      uy = by - ay,
      uz = bz - az,
      vx = cx - ax,
      vy = cy - ay,
      vz = cz - az;
    let qx = uy * vz - uz * vy,
      qy = uz * vx - ux * vz,
      qz = ux * vy - uy * vx;
    const L = Math.hypot(qx, qy, qz) || 1;
    if (qz * sign < 0) ((qx = -qx), (qy = -qy), (qz = -qz));
    ((nx = qx / L), (ny = qy / L), (nz = qz / L));
  }
  return best < -1e8 ? null : { z: best * sign, n: [nx, ny, nz] };
}

export function monoSeam(tris, pts, sign, wFoot, wTop, seed = 1) {
  const S = [],
    SC = [],
    G = [],
    GC = [],
    R = makeRng(seed),
    // (the path, every segment cut in two, so the lips follow the face between the crack's turns)
    path = [];
  for (let i = 0; i + 1 < pts.length; i++)
    for (let k = 0; k < 2; k++) {
      const t = k / 2;
      path.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]);
    }
  path.push(pts[pts.length - 1]);
  const n = path.length,
    y0 = path[0][1],
    y1 = path[n - 1][1],
    // across the groove: [offset as a share of the half-width (or past it, the lip), height out of the face]
    slices = [];
  for (let i = 0; i < n; i++) {
    const [x, y] = path[i],
      a = path[Math.max(0, i - 1)],
      b = path[Math.min(n - 1, i + 1)],
      tx = b[0] - a[0],
      ty = b[1] - a[1],
      tl = Math.hypot(tx, ty) || 1,
      cx = -ty / tl, // (across the crack, in the face)
      cy = tx / tl,
      t = (y - y0) / (y1 - y0 || 1),
      // (wide at the foot, narrowing up the stone; both ends closing to nothing)
      end = Math.min(1, i / 1.2, (n - 1 - i) / 1.2),
      w = (wFoot + (wTop - wFoot) * Math.pow(t, 0.7)) * (0.35 + 0.65 * end) * (0.85 + R() * 0.3),
      lip = w * 0.45 + 0.03,
      hl = (0.035 + w * 0.22) * (0.4 + 0.6 * end),
      ws = R() < 0.5 ? 1 : -1; // (one lip a little higher than the other: a split, not a moulding)
    const prof = [
      [-(w / 2 + lip), -0.025, LIP_OUT],
      [-(w / 2) - lip * 0.25, hl * (ws > 0 ? 1.15 : 0.85), LIP_TOP],
      [-(w / 2) * 0.62, 0.004, WALL],
      [(w / 2) * 0.62, 0.004, WALL],
      [w / 2 + lip * 0.25, hl * (ws > 0 ? 0.85 : 1.15), LIP_TOP],
      [w / 2 + lip, -0.025, LIP_OUT],
    ].map(([u, h, c]) => {
      const px = x + cx * u,
        py = y + cy * u,
        f = faceAt(tris, px, py, sign) || faceAt(tris, x, y, sign) || { z: 0, n: [0, 0, sign] };
      return [px + f.n[0] * h, py + f.n[1] * h, f.z + f.n[2] * h, c];
    });
    const fc = faceAt(tris, x, y, sign) || { z: 0, n: [0, 0, sign] };
    slices.push({ prof, x, y, z: fc.z, nrm: fc.n, cx, cy, w, t });
  }
  // (the strips are wound for the front face; on the back the same order looks in, so it is turned round there)
  const tri = (A, Bq, a, b, c, flip = sign < 0) => (
    flip ? ([b, c] = [c, b]) : 0,
    A.push(...a.slice(0, 3), ...b.slice(0, 3), ...c.slice(0, 3)),
    Bq.push(...a[3], ...b[3], ...c[3])
  );
  for (let i = 0; i + 1 < n; i++) {
    const p = slices[i].prof,
      q = slices[i + 1].prof;
    // the lips (outer face, broken top, inner wall) in the stone
    for (const k of [0, 1, 3, 4]) {
      // (the walls down into the split end ON the floor: their lower corners are the floor's edge, in the dark)
      const a = p[k],
        b = p[k + 1],
        c = q[k],
        d = q[k + 1];
      if (k === 1 || k === 3) {
        const w0 = k === 1 ? [p[2], q[2]] : [p[3], q[3]],
          A = k === 1 ? a : [...w0[0].slice(0, 3), WALL],
          B2 = k === 1 ? [...w0[0].slice(0, 3), WALL] : b,
          C2 = k === 1 ? c : [...w0[1].slice(0, 3), WALL],
          D2 = k === 1 ? [...w0[1].slice(0, 3), WALL] : d;
        tri(S, SC, A, C2, B2);
        tri(S, SC, B2, C2, D2);
        continue;
      }
      tri(S, SC, a, c, b);
      tri(S, SC, b, c, d);
    }
    // the floor: the crystal deep in the split, lit dimly
    const fa = [...p[2].slice(0, 3), FLOOR],
      fb = [...p[3].slice(0, 3), FLOOR],
      fc = [...q[2].slice(0, 3), FLOOR],
      fd = [...q[3].slice(0, 3), FLOOR];
    tri(G, GC, fa, fc, fb);
    tri(G, GC, fb, fc, fd);
  }
  // the facets standing in it: five-sided points out of the floor, aimed out of the face and leaning along the crack, more
  // and bigger near the foot
  for (let i = 0; i + 1 < n; i++) {
    const A = slices[i],
      Bs = slices[i + 1],
      len = Math.hypot(Bs.x - A.x, Bs.y - A.y),
      m = Math.max(1, Math.round(len / (0.13 + 0.12 * A.t)));
    for (let j = 0; j < m; j++) {
      const f = (j + 0.5) / m,
        w = A.w + (Bs.w - A.w) * f;
      if (w < 0.06 || R() < 0.3) continue; // (not a row of teeth: some places bare, others a cluster)
      const across = (R() - 0.5) * w * 0.5,
        x = A.x + (Bs.x - A.x) * f + A.cx * across,
        y = A.y + (Bs.y - A.y) * f + A.cy * across,
        fc = faceAt(tris, x, y, sign);
      if (!fc) continue;
      const big = R() < 0.18,
        h = (0.05 + R() * 0.1) * (0.6 + w * 2.6) * (big ? 1.7 : 1),
        r = Math.min(w * 0.3, 0.025 + h * 0.28),
        lean = [(R() - 0.5) * 1.4, (R() - 0.5) * 1.4],
        N = fc.n,
        // a frame round the point's axis
        ax0 = N[0] + lean[0] * 0.6,
        ay0 = N[1] + lean[1] * 0.6,
        az0 = N[2],
        al = Math.hypot(ax0, ay0, az0),
        ax = ax0 / al,
        ay = ay0 / al,
        az = az0 / al,
        e1 = Math.abs(ax) < 0.9 ? [0, -az, ay] : [az, 0, -ax],
        e1l = Math.hypot(...e1),
        u = e1.map((v) => v / e1l),
        v = [ay * u[2] - az * u[1], az * u[0] - ax * u[2], ax * u[1] - ay * u[0]],
        bx = x,
        by = y,
        bz = fc.z,
        tip = [bx + ax * h, by + ay * h, bz + az * h, F_TIP],
        rot = R() * 6.283,
        ring = [];
      for (let k = 0; k < 5; k++) {
        const an = rot + (k / 5) * 6.283 + (R() - 0.5) * 0.5,
          rr = r * (0.75 + R() * 0.5),
          c = Math.cos(an) * rr,
          s = Math.sin(an) * rr,
          q = 0.8 + (k % 3) * 0.2; // (each face its own shade)
        ring.push([
          bx + u[0] * c + v[0] * s - N[0] * 0.01,
          by + u[1] * c + v[1] * s - N[1] * 0.01,
          bz + u[2] * c + v[2] * s - N[2] * 0.01,
          F_ROOT.map((z) => z * q),
        ]);
      }
      for (let k = 0; k < 5; k++) {
        const a = ring[k],
          b = ring[(k + 1) % 5],
          sh = 0.75 + ((k * 3) % 5) * 0.12;
        tri(G, GC, a, b, [...tip.slice(0, 3), F_TIP.map((z) => z * sh)], false);
      }
    }
  }
  const mk = (P, C) => {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(P, 3));
    g.setAttribute('color', new Float32BufferAttribute(C, 3));
    g.computeVertexNormals();
    return g;
  };
  return { solid: mk(S, SC), glow: mk(G, GC) };
}
