// Heightfield islands. Each island is a function h(x, z); the mesh is a grid sampled from
// it and clamped under the circuit, so hills part and canyons open wherever the road goes.
import { Corners } from '../render/Grow.js';
import { normalsSteps } from './NormalsSteps.js';
import { spent, slots } from '../core/Slice.js';
import { BufferAttribute, BufferGeometry, Mesh } from 'three';
import { fbm3, ridged3, clamp, smoothstep, lerp } from '../core/math.js';

const SL = slots(7); // (one count for each loop below that asks whether its time is up: core/Slice.js)

const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hex = (h) => {
  const r = ((h >> 16) & 255) / 255,
    g = ((h >> 8) & 255) / 255,
    b = (h & 255) / 255;
  const l = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return [l(r), l(g), l(b)];
};

export const BIOMES = {
  hills: { low: hex(0xe2cf9c), mid: hex(0x8fae4e), high: hex(0xb9c36a), rock: hex(0xa7866a), top: hex(0xe9dcc0) },
  mesa: { low: hex(0xd9b48a), mid: hex(0xc67f4e), high: hex(0xdf9a5c), rock: hex(0xb5623c), top: hex(0xe7c9a0) },
  canyon: { low: hex(0xc98a5a), mid: hex(0xb4532f), high: hex(0xcf6a3a), rock: hex(0x8f3f28), top: hex(0xe0a070) },
  city: { low: hex(0xcbb89a), mid: hex(0x9a9690), high: hex(0xa8a39b), rock: hex(0x857f7a), top: hex(0xb8b2a8) },
  fort: { low: hex(0xb9b1a0), mid: hex(0x8f948c), high: hex(0x9aa095), rock: hex(0x7c7f7a), top: hex(0xaeb0a8) },
  xeno: { low: hex(0x3fb6a8), mid: hex(0x6a3fa8), high: hex(0xb04fb8), rock: hex(0x3a2a6a), top: hex(0xff8ac0) },
  fair: { low: hex(0xe9d5a8), mid: hex(0x9cc06a), high: hex(0xb7d27a), rock: hex(0xb89a78), top: hex(0xe9dcc0) },
  // Boreas
  snow: { low: hex(0xc4e6f4), mid: hex(0xf2f8ff), high: hex(0xffffff), rock: hex(0x5d6e88), top: hex(0xffffff) },
  glacier: { low: hex(0x7fcbe4), mid: hex(0xbfe9f5), high: hex(0xe8f8ff), rock: hex(0x58a8cc), top: hex(0xffffff) },
  // Kessra
  basalt: { low: hex(0x6a2a20), mid: hex(0x4c4650), high: hex(0x6c6470), rock: hex(0x2a2630), top: hex(0x7e7482) },
  ash: { low: hex(0x40373a), mid: hex(0x5f5350), high: hex(0x82746d), rock: hex(0x2b2124), top: hex(0x91837a) },
  // the back country of the same worlds
  jungle: { low: hex(0xd9cf9a), mid: hex(0x2f9a4c), high: hex(0x1f7a52), rock: hex(0x5f7f78), top: hex(0x7fc85a) },
  floe: { low: hex(0x9fdcec), mid: hex(0xf6eef6), high: hex(0xffe9f0), rock: hex(0x62c2dc), top: hex(0xffffff) },
  slate: { low: hex(0x9a2a3a), mid: hex(0x5a4478), high: hex(0x7a5c94), rock: hex(0x3a2a56), top: hex(0xa884b0) },
  regolith: { low: hex(0x4a4038), mid: hex(0x8a7c6c), high: hex(0xa89a88), rock: hex(0x5a4c44), top: hex(0xc4b8a4) },
  crater: { low: hex(0x8a2208), mid: hex(0x4a1c12), high: hex(0x4d3a35), rock: hex(0x2a1412), top: hex(0x6e5c54) },
};

/**
 * The colour the land gives a point of itself (the same sums as in the mesh below: keep the two alike), for rock that is BUILT
 * beside the land and has to be the same rock: red low down by the fire, purple above, banded strata on anything steep.
 */
export function landColour(biome, x, h, z, slope, maxH = 150) {
  const pal = BIOMES[biome],
    n = fbm3(x * 0.01, h * 0.02, z * 0.01, 3);
  let c = mix3(pal.low, pal.mid, smoothstep((h - 2) / 14));
  c = mix3(c, pal.high, smoothstep((h / maxH - 0.35) / 0.4 + (n - 0.5)));
  const band = 0.78 + 0.3 * Math.sin(h * 0.22 + n * 5.0) * 0.5 + (n - 0.5) * 0.3;
  c = mix3(c, [pal.rock[0] * band, pal.rock[1] * band, pal.rock[2] * band], smoothstep((slope - 0.55) / 0.5));
  const shade = 0.88 + n * 0.24;
  return [c[0] * shade, c[1] * shade, c[2] * shade];
}

/**
 * A far range's colour (`range` islands, see SceneryBase._island): what makes a mountain read as one from kilometres off when
 * its triangles are 40 m across. Gullies (where the land lies below the mean of its neighbours) are darker and keep their rock,
 * ridges and crests are a little lighter; below a ragged snow line the slopes show their rock and scree through thin snow,
 * above it snow holds on all but the steepest faces, which are bare rock with its strata. The same sums every time (no dice).
 */
function rangeColour(c, pal, h, slope, n, dip, cell, maxH, x, z) {
  const curv = clamp(dip / (cell * 0.35), -1, 1), // + gully, - ridge
    line = maxH * (0.3 + (fbm3(x * 0.0016, 7.7, z * 0.0016, 3) - 0.5) * 0.36),
    under = smoothstep((line - h) / (maxH * 0.12)), // 0 above the snow line, 1 well below it
    steep = smoothstep((slope - 0.36) / 0.32),
    // (snow lies in the gullies and on the benches; the wind strips the ribs and arêtes between them, and nothing holds on
    //  a face too steep: so rock on steep faces, most of all on ridges, least in gullies, and everywhere under the snow line)
    rockT = clamp(steep * (0.8 + 0.6 * Math.max(0, -curv)) - Math.max(0, curv) * 0.55 + under * 0.85 + (n - 0.5) * 0.7, 0, 1),
    band = 0.62 + 0.2 * Math.sin(h * 0.05 + n * 6.0) + (n - 0.5) * 0.3,
    rock = [pal.rock[0] * band, pal.rock[1] * band, pal.rock[2] * band];
  const out = mix3(c, rock, rockT),
    lift = 1 - curv * 0.16; // gullies in shade, crests catching the light
  return [out[0] * lift, out[1] * lift, out[2] * lift];
}

/**
 * THE WATER'S EDGE WHERE IT REALLY IS (the owner saw Wake's open leads with "hard stairsteps ... plainly a grid"). Where the
 * land drops sharply into the water (an ice floe's edge: +2 m to -8 m from one corner of the grid to the next), the line the
 * water cuts across the triangles runs from cell to cell, half way between corners: a staircase at the grid's spacing, with the
 * surf laid along it. Here every edge of the grid that crosses the water's level with a steep step is searched (a few looks
 * at the land's own height function) for where it really crosses, and every corner of such an edge is moved onto the shore
 * through those crossings, at most 0.42 of a cell either way (so no triangle turns over): the shore, its surf and the face of
 * the ice follow the true outline. No triangle is added. Gentle shores (a beach rising a metre or two across a cell) and cliffs
 * (land more than 6 m over the water at the next corner: Deeps' lava walls grew teeth) are left alone. Each edge is searched the same way from whichever tile it is in, so tiles still meet.
 */
export const shoreFit = { corners: 0, ms: 0 }; // (what it cost, for the scenery's stats)
function* fitShore(o, heightAt, pos, hs, N, cx, cz, wx, wz) {
  let T = performance.now();
  const LV = o.water ?? 0,
    cellX = (wx * 2) / N,
    cellZ = (wz * 2) / N,
    gx = (i) => cx + ((i / N) * 2 - 1) * wx,
    gz = (j) => cz + ((j / N) * 2 - 1) * wz,
    at = (i, j) => (i >= 0 && i <= N && j >= 0 && j <= N ? hs[j * (N + 1) + i] : heightAt(gx(i), gz(j))),
    V = (N + 1) * (N + 1),
    pts = new Float32Array(V * 8), // up to four crossings round each corner, x and z
    cnt = new Uint8Array(V);
  const note = (i, j, x, z) => {
    if (i < 0 || i > N || j < 0 || j > N) return;
    const q = j * (N + 1) + i,
      c = cnt[q]++;
    pts[q * 8 + c * 2] = x;
    pts[q * 8 + c * 2 + 1] = z;
  };
  const edge = (i0, j0, i1, j1, len) => {
    const h0 = at(i0, j0),
      h1 = at(i1, j1);
    if (h0 > LV === h1 > LV || Math.abs(h1 - h0) < 0.6 * len || Math.max(h0, h1) > LV + 6) return; // (a low edge: a floe, a shelf; never a cliff, whose corners would be dragged sideways tens of metres up)
    const x0 = gx(i0),
      z0 = gz(j0),
      x1 = gx(i1),
      z1 = gz(j1),
      up0 = h0 > LV;
    let a = 0,
      b = 1;
    for (let s = 0; s < 7; s++) {
      const m = (a + b) * 0.5;
      if (heightAt(x0 + (x1 - x0) * m, z0 + (z1 - z0) * m) > LV === up0) a = m;
      else b = m;
    }
    const m = (a + b) * 0.5,
      x = x0 + (x1 - x0) * m,
      z = z0 + (z1 - z0) * m;
    note(i0, j0, x, z);
    note(i1, j1, x, z);
  };
  for (let j = -1; j <= N; j++) {
    if (spent(SL[6])) {
      shoreFit.ms += performance.now() - T;
      yield;
      T = performance.now();
    }
    for (let i = -1; i <= N; i++) {
      if (spent()) {
        shoreFit.ms += performance.now() - T;
        yield;
        T = performance.now();
      }
      if (j >= 0 && j <= N) edge(i, j, i + 1, j, cellX);
      if (i >= 0 && i <= N) edge(i, j, i, j + 1, cellZ);
    }
  }
  // (each corner goes to the shore: onto the line through the two crossings nearest it, or along its one crossing edge;
  //  it stops 12 cm short, on its own side of the water, and never goes more than 0.42 of a cell either way)
  for (let q = 0; q < V; q++) {
    const n = cnt[q];
    if (!n) continue;
    const x = pos[q * 3],
      z = pos[q * 3 + 2];
    let tx, tz;
    if (n === 1) {
      tx = pts[q * 8];
      tz = pts[q * 8 + 1];
    } else {
      let a = -1,
        b = -1,
        da = 1e9,
        db = 1e9;
      for (let c = 0; c < n; c++) {
        const d = Math.hypot(pts[q * 8 + c * 2] - x, pts[q * 8 + c * 2 + 1] - z);
        if (d < da) {
          b = a;
          db = da;
          a = c;
          da = d;
        } else if (d < db) {
          b = c;
          db = d;
        }
      }
      const ax = pts[q * 8 + a * 2],
        az = pts[q * 8 + a * 2 + 1],
        ex = pts[q * 8 + b * 2] - ax,
        ez = pts[q * 8 + b * 2 + 1] - az,
        L2 = ex * ex + ez * ez;
      const t = L2 > 1e-6 ? Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2)) : 0;
      tx = ax + ex * t;
      tz = az + ez * t;
    }
    let dx = tx - x,
      dz = tz - z;
    const d = Math.hypot(dx, dz);
    if (d < 1e-4) continue;
    const k = Math.max(0, d - 0.12) / d;
    dx = Math.max(-0.42 * cellX, Math.min(0.42 * cellX, dx * k));
    dz = Math.max(-0.42 * cellZ, Math.min(0.42 * cellZ, dz * k));
    pos[q * 3] = x + dx;
    pos[q * 3 + 2] = z + dz;
    shoreFit.corners++;
  }
  shoreFit.ms += performance.now() - T;
}

/**
 * How far (x, z) is from the nearest road, in plan, in metres (to within a cell of the occupancy grid, 16 m): a distance field
 * worked out once per grid (two sweeps) and kept on it. Beyond the grid, the distance to its edge plus what is at the edge.
 */
export function roadDistance(occ) {
  if (!occ || !occ.lo) return null;
  if (occ._roadDist) return occ._roadDist;
  const { nx, nz, cell, x0, z0, lo } = occ,
    D = new Float32Array(nx * nz),
    s = Math.SQRT2;
  for (let k = 0; k < nx * nz; k++) D[k] = lo[k] === Infinity ? 1e9 : 0;
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      let d = D[k];
      if (i > 0) d = Math.min(d, D[k - 1] + 1);
      if (j > 0) {
        d = Math.min(d, D[k - nx] + 1);
        if (i > 0) d = Math.min(d, D[k - nx - 1] + s);
        if (i < nx - 1) d = Math.min(d, D[k - nx + 1] + s);
      }
      D[k] = d;
    }
  for (let j = nz - 1; j >= 0; j--)
    for (let i = nx - 1; i >= 0; i--) {
      const k = j * nx + i;
      let d = D[k];
      if (i < nx - 1) d = Math.min(d, D[k + 1] + 1);
      if (j < nz - 1) {
        d = Math.min(d, D[k + nx] + 1);
        if (i < nx - 1) d = Math.min(d, D[k + nx + 1] + s);
        if (i > 0) d = Math.min(d, D[k + nx - 1] + s);
      }
      D[k] = d;
    }
  return (occ._roadDist = (x, z) => {
    const fx = (x - x0) / cell - 0.5,
      fz = (z - z0) / cell - 0.5,
      cx = Math.min(nx - 1, Math.max(0, fx)),
      cz = Math.min(nz - 1, Math.max(0, fz)),
      i = Math.min(nx - 2, Math.floor(cx)),
      j = Math.min(nz - 2, Math.floor(cz)),
      tx = cx - i,
      tz = cz - j,
      k = j * nx + i,
      d = (D[k] * (1 - tx) + D[k + 1] * tx) * (1 - tz) + (D[k + nx] * (1 - tx) + D[k + nx + 1] * tx) * tz;
    return (Math.max(0, d - 0.5) + Math.hypot(fx - cx, fz - cz)) * cell;
  });
}

/**
 * @param o { cx, cz, rx, rz, res, biome, height(x,z,r) -> h, occ, clearance, steep, terrace, range, water, fitShore, refine, refineK, parts }
 * @returns { mesh, heightAt(x,z), inside(x,z) }
 */
export function makeIsland(o, material) {
  const { cx, cz, rx, rz, res = 96, biome, occ, clearance = 6, terrace = 0 } = o;
  const pal = BIOMES[biome];
  const heightAt = (x, z) => {
    const dx = (x - cx) / rx,
      dz = (z - cz) / rz;
    const r = Math.hypot(dx, dz);
    let h = o.height(x, z, r);
    if (terrace > 0 && h > 6) {
      const q = Math.floor(h / terrace) * terrace;
      h = lerp(h, q + smoothstep(((h - q) / terrace) * 3) * terrace * 0.25 + q * 0, 0.75);
    }
    if (occ && !o.ignoreTrack) {
      const c = occ.ceiling(x, z, !!o.steep) + (7 - clearance);
      if (h > c) h = Math.max(o.sea === undefined ? -8 : o.sea - 1, c);
    }
    // (`lift`: a world that knows a road better than the ceiling grid does may bring the ground back up under it. The grid keeps
    //  ground below the LOWEST road in each cell, which under a road that climbs almost on end is the foot of the climb.)
    if (o.lift) h = o.lift(x, z, h);
    return h;
  };
  const N = res,
    half = 1.12;
  const g = new BufferGeometry(),
    mesh = new Mesh(g, material);
  mesh.userData.land = true; // (so that tools can tell the land from what stands on it)
  mesh.receiveShadow = true;
  mesh.castShadow = !!o.cast;
  mesh.matrixAutoUpdate = false;
  const inside = (x, z) => Math.hypot((x - cx) / rx, (z - cz) / rz) < 1;
  const isl = { mesh, heightAt, inside, cx, cz, rx, rz, N, built: false };
  const cellX = (rx * half * 2) / N,
    cellZ = (rz * half * 2) / N,
    maxH = o.maxH || 150,
    sea = o.sea === undefined ? -7 : o.sea,
    wx = rx * half,
    wz = rz * half;
  // ── THE LAND'S OUTLINE FOLLOWS THE LAND (the owner, 14 December: "hills and area read as weirdly geometric with very visible
  //  triangles"). The grid is 11-13 m; where the land bends more than that can show (a crest, a gully, a knoll, the lip of the
  //  road's cut), a hill's edge against the sky was a row of straight 12 m segments, and the smooth light had a crease along
  //  every such edge. Here every cell of the grid is looked at half-way along each edge and in its middle: where the true
  //  land is more than `refine` metres off the two triangles (0.6 m on a 12 m grid by the road, more further off), the cell is drawn
  //  as four of half the size (eight triangles), and a cell next to one so cut is drawn as a fan round its own middle through
  //  the shared points, so no crack can open. Gentle land keeps its two triangles. Which cells are cut is decided from the
  //  land's own heights alone, the same from whichever tile asks, so tiles still meet; cells at or near the water's level
  //  are never cut (the shore is fitted there: `fitShore`). The grid's corners stay the first (N+1)^2 vertices, in order.
  //  `refine: false` (or 0) leaves an island as it was; `#landrefine=0` in the address, every island.
  const REF_OFF = typeof location !== 'undefined' && /[#&]landrefine=0\b/.test(location.hash || '');
  const refT = o.out || REF_OFF || o.refine === false ? 0 : (o.refine ?? Math.max(0.6, 0.05 * Math.max(cellX, cellZ))),
    refK = o.refineK ?? 0.005,
    RD = refT && refK ? roadDistance(o.occ) : null,
    LV = Math.max(o.water ?? 0, sea) + 0.5,
    OFF = 4,
    LW = 2 * N + 1 + 2 * OFF,
    lat = new Float32Array(LW * LW).fill(NaN),
    refC = new Uint8Array((N + 2) * (N + 2)).fill(255);
  /** The land's height at a point of the half-cell lattice (a, b from -4 to 2N+4: the grid's corners are the even points). */
  const H = (a, b) => {
    const k = (b + OFF) * LW + a + OFF;
    let v = lat[k];
    if (v !== v) v = lat[k] = heightAt(cx + ((a / (2 * N)) * 2 - 1) * wx, cz + ((b / (2 * N)) * 2 - 1) * wz);
    return v;
  };
  /** Is cell (i, j) (from -1 to N) cut in four? */
  const cut = (i, j) => {
    if (!refT || i < -1 || j < -1 || i > N || j > N) return 0;
    const k = (j + 1) * (N + 2) + i + 1;
    let r = refC[k];
    if (r !== 255) return r;
    r = 0;
    let lo = Infinity;
    for (let b = -1; b <= 2 && lo >= LV; b++) for (let a = -1; a <= 2; a++) lo = Math.min(lo, H(2 * (i + a), 2 * (j + b)));
    if (lo >= LV) {
      const a2 = 2 * i,
        b2 = 2 * j,
        A = H(a2, b2),
        B = H(a2 + 2, b2),
        C = H(a2, b2 + 2),
        D = H(a2 + 2, b2 + 2);
      const dev = Math.max(
        Math.abs(H(a2 + 1, b2) - (A + B) * 0.5),
        Math.abs(H(a2 + 1, b2 + 2) - (C + D) * 0.5),
        Math.abs(H(a2, b2 + 1) - (A + C) * 0.5),
        Math.abs(H(a2 + 2, b2 + 1) - (B + D) * 0.5),
        Math.abs(H(a2 + 1, b2 + 1) - (B + C) * 0.5),
      );
      // (how far off is too far depends on how far off it is seen from: 0.6 m by the road, a metre at 200 m from any road, 5 m
      //  at a kilometre: about a third of a degree from the road, six or seven pixels on the owner's screen)
      r = dev > (RD ? Math.max(refT, refK * RD(cx + (((i + 0.5) / N) * 2 - 1) * wx, cz + (((j + 0.5) / N) * 2 - 1) * wz)) : refT) ? 1 : 0;
    }
    refC[k] = r;
    return r;
  };
  /** 0: two triangles; 1: cut in four; 2: a fan round its middle (a neighbour is cut). Bits 4-7: which edges have a middle point. */
  const kind = (i, j) => {
    if (cut(i, j)) return 1;
    const e = (cut(i, j - 1) ? 16 : 0) | (cut(i + 1, j) ? 32 : 0) | (cut(i, j + 1) ? 64 : 0) | (cut(i - 1, j) ? 128 : 0);
    return e ? 2 | e : 0;
  };
  isl.refine = refT;
  isl.exact = !o.out; // (`drawnAt` is the land as drawn everywhere but on land whose edge is slid onto its outline: `out`)
  isl.H = H;
  isl.kind = kind;
  /** The height of the land AS DRAWN at (x, z) inside this island's square (SceneryBase `meshGround`). */
  isl.drawnAt = (x, z) => {
    const fx = Math.min(N - 1e-6, Math.max(0, ((x - cx) / wx + 1) * 0.5 * N)),
      fz = Math.min(N - 1e-6, Math.max(0, ((z - cz) / wz + 1) * 0.5 * N)),
      ix = Math.floor(fx),
      iz = Math.floor(fz);
    let tx = fx - ix,
      tz = fz - iz;
    const t = isl.kinds ? isl.kinds[iz * N + ix] : kind(ix, iz);
    let a = 2 * ix,
      b = 2 * iz,
      s = 2;
    if ((t & 3) === 2) {
      // (the fan: the cell's middle and its rim, corners and the middle points of the edges that have one, in order)
      const rim = [[0, 0], t & 16 ? [1, 0] : null, [2, 0], t & 32 ? [2, 1] : null, [2, 2], t & 64 ? [1, 2] : null, [0, 2], t & 128 ? [0, 1] : null].filter(
        Boolean,
      );
      const px = tx * 2,
        pz = tz * 2;
      for (let q = 0; q < rim.length; q++) {
        const P = rim[q],
          Q = rim[(q + 1) % rim.length];
        // (barycentric weights of the point in the triangle middle, P, Q)
        const ux = P[0] - 1,
          uz = P[1] - 1,
          vx = Q[0] - 1,
          vz = Q[1] - 1,
          wx2 = px - 1,
          wz2 = pz - 1,
          det = ux * vz - uz * vx;
        if (Math.abs(det) < 1e-9) continue;
        const l1 = (wx2 * vz - wz2 * vx) / det,
          l2 = (ux * wz2 - uz * wx2) / det;
        if (l1 < -1e-6 || l2 < -1e-6 || l1 + l2 > 1 + 1e-6) continue;
        return H(a + 1, b + 1) * (1 - l1 - l2) + H(a + P[0], b + P[1]) * l1 + H(a + Q[0], b + Q[1]) * l2;
      }
      return H(a + 1, b + 1);
    }
    if (t === 1) {
      const sx = Math.min(1, Math.floor(tx * 2)),
        sz = Math.min(1, Math.floor(tz * 2));
      tx = tx * 2 - sx;
      tz = tz * 2 - sz;
      a += sx;
      b += sz;
      s = 1;
    }
    const A = H(a, b),
      B = H(a + s, b),
      C = H(a, b + s),
      D = H(a + s, b + s);
    return tx + tz <= 1 ? A + (B - A) * tx + (C - A) * tz : D + (C - D) * (1 - tx) + (B - D) * (1 - tz);
  };
  /** The colour the land gives itself at a point (legacy: one colour, its rock blended by slope), and its parts. */
  const colourAt = (x, z, h, hl, hr, hu, hd, out, k) => {
    const slope = Math.hypot((hr - hl) / (2 * cellX), (hd - hu) / (2 * cellZ));
    const n = fbm3(x * 0.01, h * 0.02, z * 0.01, 3);
    let c = mix3(pal.low, pal.mid, smoothstep((h - 2) / 14));
    c = mix3(c, pal.high, smoothstep((h / maxH - 0.35) / 0.4 + (n - 0.5)));
    const soil = o.flatTop && h > o.flatTop - 1.5 && slope < 0.3 ? mix3(c, pal.top, 0.8) : c;
    // strata on steep faces
    const band = 0.78 + 0.3 * Math.sin(h * 0.22 + n * 5.0) * 0.5 + (n - 0.5) * 0.3;
    c = mix3(c, [pal.rock[0] * band, pal.rock[1] * band, pal.rock[2] * band], smoothstep((slope - 0.55) / 0.5));
    if (o.flatTop && h > o.flatTop - 1.5 && slope < 0.3) c = mix3(c, pal.top, 0.8);
    if (o.range) c = rangeColour(c, pal, h, slope, n, (hl + hr + hu + hd) * 0.25 - h, cellX, maxH, x, z);
    const shade = 0.88 + n * 0.24;
    out.col[k * 3] = c[0] * shade;
    out.col[k * 3 + 1] = c[1] * shade;
    out.col[k * 3 + 2] = c[2] * shade;
    // (the parts, for land whose shader blends rock in by the pixel: render/SurfaceTex.js `applySurface`, land)
    if (out.la) {
      out.la[k * 4] = soil[0] * shade;
      out.la[k * 4 + 1] = soil[1] * shade;
      out.la[k * 4 + 2] = soil[2] * shade;
      out.la[k * 4 + 3] = n;
      out.lb[k * 4] = pal.rock[0] * shade;
      out.lb[k * 4 + 1] = pal.rock[1] * shade;
      out.lb[k * 4 + 2] = pal.rock[2] * shade;
      out.lb[k * 4 + 3] = 2;
    }
  };
  /** The mesh itself, a row per step: heights, then colours, then the triangles. Whoever made the island decides when. */
  isl.fill = function* () {
    const V0 = (N + 1) * (N + 1),
      pos = new Float32Array(V0 * 3),
      col = new Float32Array(V0 * 3),
      hs = new Float32Array(V0),
      off = o.out ? new Uint8Array(V0) : null,
      // (the parts of the colour, for land whose shader lays rock on by the pixel: `parts`)
      out = { col, la: o.parts && !o.range ? new Float32Array(V0 * 4) : null, lb: o.parts && !o.range ? new Float32Array(V0 * 4) : null };
    for (let j = 0; j <= N; j++) {
      if (spent(SL[0])) yield;
      for (let i = 0; i <= N; i++) {
        if (spent(SL[1])) yield;
        let x = cx + ((i / N) * 2 - 1) * wx,
          z = cz + ((j / N) * 2 - 1) * wz;
        const k = j * (N + 1) + i;
        // (`out`: this point is off the edge of the land. A cell is drawn unless all four corners are. `snap` then slides such
        //  a point back onto the edge, so that the land ends along its own outline and not along the grid's)
        let h;
        if (off && (off[k] = o.out(x, z) ? 1 : 0) && o.snap) {
          const q = o.snap(x, z);
          x = q[0];
          z = q[1];
          h = q[2];
        } else h = H(2 * i, 2 * j); // (a corner somebody has already asked `meshGround` for is not worked out twice)
        hs[k] = h;
        pos[k * 3] = x;
        pos[k * 3 + 1] = h;
        pos[k * 3 + 2] = z;
      }
      yield;
    }
    for (let j = 0; j <= N; j++) {
      if (spent(SL[2])) yield;
      for (let i = 0; i <= N; i++) {
        if (spent(SL[3])) yield;
        const k = j * (N + 1) + i;
        colourAt(
          pos[k * 3],
          pos[k * 3 + 2],
          hs[k],
          hs[j * (N + 1) + Math.max(0, i - 1)],
          hs[j * (N + 1) + Math.min(N, i + 1)],
          hs[Math.max(0, j - 1) * (N + 1) + i],
          hs[Math.min(N, j + 1) * (N + 1) + i],
          out,
          k,
        );
      }
      yield;
    }
    if (!off && o.fitShore !== false) yield* fitShore(o, heightAt, pos, hs, N, cx, cz, wx, wz);
    // (the cells cut in four and the fans round them: the points they add go after the grid's corners)
    const kinds = new Uint8Array(N * N),
      L1 = 2 * N + 1,
      vid = refT ? new Int32Array(L1 * L1).fill(-1) : null,
      xp = [],
      xc = [],
      xa = [],
      xb = [];
    let nx = 0;
    const vAt = (a, b) => {
      if (!(a & 1) && !(b & 1)) return (b >> 1) * (N + 1) + (a >> 1);
      const q = b * L1 + a;
      if (vid[q] >= 0) return vid[q];
      const x = cx + ((a / (2 * N)) * 2 - 1) * wx,
        z = cz + ((b / (2 * N)) * 2 - 1) * wz,
        h = H(a, b),
        t = { col: new Float32Array(3), la: out.la ? new Float32Array(4) : null, lb: out.lb ? new Float32Array(4) : null };
      colourAt(x, z, h, H(a - 2, b), H(a + 2, b), H(a, b - 2), H(a, b + 2), t, 0);
      xp.push(x, h, z);
      xc.push(t.col[0], t.col[1], t.col[2]);
      if (t.la) (xa.push(t.la[0], t.la[1], t.la[2], t.la[3]), xb.push(t.lb[0], t.lb[1], t.lb[2], t.lb[3]));
      return (vid[q] = V0 + nx++);
    };
    const idx = new Corners(); // (render/Grow.js: a list the collector never has to move)
    let cuts = 0,
      drawn = 0;
    for (let j = 0; j < N; j++) {
      if (spent(SL[5])) yield;
      for (let i = 0; i < N; i++) {
        if (spent()) yield;
        const a = j * (N + 1) + i,
          b = a + 1,
          c = a + N + 1,
          d = c + 1;
        if (off ? off[a] && off[b] && off[c] && off[d] : hs[a] < sea && hs[b] < sea && hs[c] < sea && hs[d] < sea) continue; // fully under water (or, for a rock with nothing under it, off the edge)
        const t = refT ? kind(i, j) : 0;
        kinds[j * N + i] = t;
        drawn++;
        const a2 = 2 * i,
          b2 = 2 * j;
        if (t === 1) {
          cuts++;
          for (let sq = 0; sq < 2; sq++)
            for (let sp = 0; sp < 2; sp++) {
              const A = vAt(a2 + sp, b2 + sq),
                B = vAt(a2 + sp + 1, b2 + sq),
                C = vAt(a2 + sp, b2 + sq + 1),
                D = vAt(a2 + sp + 1, b2 + sq + 1);
              idx.push(A, C, B, B, C, D);
            }
        } else if (t) {
          // (a fan round the cell's middle, through its corners and the middle points its cut neighbours share with it)
          const M = vAt(a2 + 1, b2 + 1),
            rim = [a];
          if (t & 16) rim.push(vAt(a2 + 1, b2));
          rim.push(b);
          if (t & 32) rim.push(vAt(a2 + 2, b2 + 1));
          rim.push(d);
          if (t & 64) rim.push(vAt(a2 + 1, b2 + 2));
          rim.push(c);
          if (t & 128) rim.push(vAt(a2, b2 + 1));
          const n = rim.length;
          for (let q = 0; q < n; q += 2) {
            const P0 = rim[q],
              Q0 = rim[(q + 1) % n];
            if (q + 1 < n) {
              const Q1 = rim[(q + 2) % n];
              idx.push(M, Q0, P0, M, Q1, Q0);
            } else idx.push(M, Q0, P0, M, M, M); // (an odd rim: the last triangle is paired with nothing, a point)
          }
        } else idx.push(a, c, b, b, c, d);
      }
    }
    isl.kinds = kinds; // (from now on `drawnAt` reads the land as it was made)
    isl.cuts = cuts;
    const V = V0 + nx,
      P = nx ? new Float32Array(V * 3) : pos,
      Cl = nx ? new Float32Array(V * 3) : col;
    if (nx) {
      P.set(pos);
      P.set(xp, V0 * 3);
      Cl.set(col);
      Cl.set(xc, V0 * 3);
    }
    g.setAttribute('position', new BufferAttribute(P, 3));
    g.setAttribute('color', new BufferAttribute(Cl, 3));
    if (out.la) {
      const A = new Float32Array(V * 4),
        B = new Float32Array(V * 4);
      A.set(out.la);
      B.set(out.lb);
      if (nx) {
        A.set(xa, V0 * 4);
        B.set(xb, V0 * 4);
      }
      g.setAttribute('aLandA', new BufferAttribute(A, 4));
      g.setAttribute('aLandB', new BufferAttribute(B, 4));
    }
    if (o.uvScale) {
      const uv = new Float32Array(V * 2);
      for (let k = 0; k < V; k++) {
        if (spent(SL[4])) yield;
        uv[k * 2] = P[k * 3] * o.uvScale;
        uv[k * 2 + 1] = P[k * 3 + 2] * o.uvScale;
      }
      g.setAttribute('uv', new BufferAttribute(uv, 2));
    }
    g.setIndex(idx.index());
    mesh.userData.gridTris = 2 * drawn; // (what the land would be in two triangles a cell: SceneryBase `_mergeLand` counts this)
    yield;
    yield* normalsSteps(g);
    g.computeBoundingSphere();
    g.computeBoundingBox();
    isl.built = true;
  };
  return isl;
}

// ── reusable height recipes ────────────────────────────────────────────────
export const shore = (r, edge = 0.25) => smoothstep((1 - r) / edge);
export function hillsHeight(seed, amp, base = 6) {
  return (x, z, r) => {
    const n = fbm3(x * 0.0022 + seed, 0.3, z * 0.0022, 5),
      rg = ridged3(x * 0.0016, seed, z * 0.0016, 3);
    return -8 + (base + 8 + (n * 0.75 + rg * 0.45) * amp) * shore(r, 0.32) * (0.55 + 0.45 * smoothstep(1 - r));
  };
}
export function flatHeight(level, seed, bump = 2) {
  return (x, z, r) =>
    -8 + (level + 8 + (fbm3(x * 0.006 + seed, 1, z * 0.006, 3) - 0.5) * bump * 2) * shore(r + (fbm3(x * 0.004, seed, z * 0.004, 3) - 0.5) * 0.25, 0.1);
}
export { clamp };
