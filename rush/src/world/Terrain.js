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
 * @param o { cx, cz, rx, rz, res, biome, height(x,z,r) -> h, occ, clearance, steep, terrace, range, water, fitShore }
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
  /** The mesh itself, a row per step: heights, then colours, then the triangles. Whoever made the island decides when. */
  isl.fill = function* () {
    const pos = new Float32Array((N + 1) * (N + 1) * 3),
      col = new Float32Array((N + 1) * (N + 1) * 3),
      hs = new Float32Array((N + 1) * (N + 1)),
      off = o.out ? new Uint8Array((N + 1) * (N + 1)) : null;
    for (let j = 0; j <= N; j++) {
      if (spent(SL[0])) yield;
      for (let i = 0; i <= N; i++) {
        if (spent(SL[1])) yield;
        let x = cx + ((i / N) * 2 - 1) * rx * half,
          z = cz + ((j / N) * 2 - 1) * rz * half;
        const k = j * (N + 1) + i;
        // (`out`: this point is off the edge of the land. A cell is drawn unless all four corners are. `snap` then slides such
        //  a point back onto the edge, so that the land ends along its own outline and not along the grid's)
        let h;
        if (off && (off[k] = o.out(x, z) ? 1 : 0) && o.snap) {
          const q = o.snap(x, z);
          x = q[0];
          z = q[1];
          h = q[2];
        } else {
          const c = !off && isl._hc ? isl._hc.get(k) : undefined;
          h = c === undefined ? heightAt(x, z) : c;
        } // (a corner somebody has already asked `meshGround` for is not worked out twice)
        hs[k] = h;
        pos[k * 3] = x;
        pos[k * 3 + 1] = h;
        pos[k * 3 + 2] = z;
      }
      yield;
    }
    const cellX = (rx * half * 2) / N,
      cellZ = (rz * half * 2) / N,
      maxH = o.maxH || 150,
      sea = o.sea === undefined ? -7 : o.sea;
    for (let j = 0; j <= N; j++) {
      if (spent(SL[2])) yield;
      for (let i = 0; i <= N; i++) {
        if (spent(SL[3])) yield;
        const k = j * (N + 1) + i,
          h = hs[k];
        const hl = hs[j * (N + 1) + Math.max(0, i - 1)],
          hr = hs[j * (N + 1) + Math.min(N, i + 1)];
        const hu = hs[Math.max(0, j - 1) * (N + 1) + i],
          hd = hs[Math.min(N, j + 1) * (N + 1) + i];
        const slope = Math.hypot((hr - hl) / (2 * cellX), (hd - hu) / (2 * cellZ));
        const x = pos[k * 3],
          z = pos[k * 3 + 2];
        const n = fbm3(x * 0.01, h * 0.02, z * 0.01, 3);
        let c = mix3(pal.low, pal.mid, smoothstep((h - 2) / 14));
        c = mix3(c, pal.high, smoothstep((h / maxH - 0.35) / 0.4 + (n - 0.5)));
        // strata on steep faces
        const band = 0.78 + 0.3 * Math.sin(h * 0.22 + n * 5.0) * 0.5 + (n - 0.5) * 0.3;
        c = mix3(c, [pal.rock[0] * band, pal.rock[1] * band, pal.rock[2] * band], smoothstep((slope - 0.55) / 0.5));
        if (o.flatTop && h > o.flatTop - 1.5 && slope < 0.3) c = mix3(c, pal.top, 0.8);
        if (o.range) c = rangeColour(c, pal, h, slope, n, (hl + hr + hu + hd) * 0.25 - h, cellX, maxH, x, z);
        const shade = 0.88 + n * 0.24;
        col[k * 3] = c[0] * shade;
        col[k * 3 + 1] = c[1] * shade;
        col[k * 3 + 2] = c[2] * shade;
      }
      yield;
    }
    if (!off && o.fitShore !== false) yield* fitShore(o, heightAt, pos, hs, N, cx, cz, rx * half, rz * half);
    const idx = new Corners(); // (render/Grow.js: a list the collector never has to move)
    for (let j = 0; j < N; j++) {
      if (spent(SL[5])) yield;
      for (let i = 0; i < N; i++) {
        if (spent()) yield;
        const a = j * (N + 1) + i,
          b = a + 1,
          c = a + N + 1,
          d = c + 1;
        if (off ? off[a] && off[b] && off[c] && off[d] : hs[a] < sea && hs[b] < sea && hs[c] < sea && hs[d] < sea) continue; // fully under water (or, for a rock with nothing under it, off the edge)
        idx.push(a, c, b, b, c, d);
      }
    }
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('color', new BufferAttribute(col, 3));
    if (o.uvScale) {
      const uv = new Float32Array((N + 1) * (N + 1) * 2);
      for (let k = 0; k < (N + 1) * (N + 1); k++) {
        if (spent(SL[4])) yield;
        uv[k * 2] = pos[k * 3] * o.uvScale;
        uv[k * 2 + 1] = pos[k * 3 + 2] * o.uvScale;
      }
      g.setAttribute('uv', new BufferAttribute(uv, 2));
    }
    g.setIndex(idx.index());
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
