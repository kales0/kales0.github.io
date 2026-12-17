// A SKIN OF TURF OVER THE OPEN HILLS (Jade Rapids).
// THE OWNER'S BAR: "basic polygonal shapes are not acceptable, things need smaller details"; the round-12 helpers' own verdict
// (issues/rapids-r13.md, RAP-R1): "RAPIDS-G5 the hills at s 6660-6800 and RAP-8 the lagoon banks s 660-900 are terrain drawn in
// 13 m flat facets: drape detail over the faces a driver sees ... cheaply, with a far version".
// The land is a grid of triangles thirteen metres across, drawn flat-shaded: on the grassy slopes below the Leap and round the
// lagoon each triangle is one great plane of one shade, and the creases between them run in straight lines across the hill.
// cliffskin.js covers the steep walls with bedded rock; this covers the open slopes that are not walls with ground of their own:
// a heightfield three metres a cell laid over the land as it is drawn, following the land's COMPUTED height (`groundAt`, the
// sum the grid's corners were taken from) as a smooth patch through those same corners, so the long straight creases go and the
// hill swells and falls between them; hummocks and hollows a few metres across on top of that; and its colour the land's own
// (`landColour`, the same sum as the land's mesh) varied by patches of dark moss, dry grass and bare earth on the steeper parts.
// Drawn with the land's own material (its grain, its flat facets: at three metres a facet is grain, not a plane).
// It never comes nearer a road than `clear` metres, sinks back into the land at every edge (no edge to see), and never stands more
// than 1.1 m over the drawn land (what is strewn on the land stands on it and must not be buried).
// Cost: two triangles per nine square metres near; cut into tiles of 120 m (240 m round the lagoon), each culled by itself, swapped beyond FAR for a far
// version of every other corner at the same heights and colours (the same hill, coarser grain), and nothing beyond GONE.
import { BufferAttribute, BufferGeometry, LOD, Mesh, Object3D } from 'three';
import { spent, slots } from '../../core/Slice.js';
import { fbm3, smoothstep } from '../../core/math.js';
import { landColour } from '../Terrain.js';

const SL = slots(4);
const CELL = 3, // (metres a cell)
  TILE = 40, // (cells a tile side: 120 m. At 60 m the two runs were 115 draws, 80 of them in the start line's view)
  FAR = 260,
  GONE = 900,
  LIFT = 1.1; // (the most it stands over the drawn land)
const lin = (c) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255].map((v) => v ** 2.2);
const MOSS = lin(0x2c5a26),
  DRY = lin(0x93a252),
  EARTH = lin(0x6e5a3c),
  // (r17 W1, the review: "big flat-shaded green facets, one green". A second and third green over tens of metres (a blue-green
  //  sward and a yellow-green one), and the bank's wet soil along the river's edge)
  SWARD = lin(0x2f6a3a),
  YELLOW = lin(0x7f9a3e),
  SOIL = lin(0x4a3e2c);

/**
 * Lay the skin over the land beside the road from lap position u0 to u1 (samples), both sides.
 *  o.clear: metres outside the road's edge it keeps (the river's margin and its bank); o.reach: how far out from the road's edge it
 *  goes; o.seed; o.biome / o.maxH: the land's own colour sum (Monsoon's land is 'jungle', maxH 320).
 */
export function* hillSkin(S, u0, u1, o = {}) {
  const { clear = 12, reach = 130, seed = 1, biome = 'jungle', maxH = 320, tile = TILE, far: farAt = FAR, side = 0 } = o; // (side: -1 the left of the road only, 1 the right, 0 both) // (tile: cells a side; the lagoon's, in the start line's view, are larger: every tile is a draw)
  const N = S.track.count,
    ds = S.track.ds || 2;
  // the road along the run, a station every three metres (and the run's ends, for the fade along it)
  const st = [];
  for (let u = u0; u <= u1; u += CELL / ds) {
    if (spent(SL[0])) yield;
    const f = S.frame(((u % N) + N) % N);
    st.push({ x: f.p.x, z: f.p.z, y: f.p.y, hw: f.hw, u, rx: f.r.x, rz: f.r.z });
  }
  if (st.length < 2) return [];
  let x0 = 1e9,
    x1 = -1e9,
    z0 = 1e9,
    z1 = -1e9;
  for (const p of st) {
    x0 = Math.min(x0, p.x - p.hw - reach);
    x1 = Math.max(x1, p.x + p.hw + reach);
    z0 = Math.min(z0, p.z - p.hw - reach);
    z1 = Math.max(z1, p.z + p.hw + reach);
  }
  const NX = Math.ceil((x1 - x0) / CELL),
    NZ = Math.ceil((z1 - z0) / CELL),
    W = NX + 1,
    V = W * (NZ + 1);
  const pos = new Float32Array(V * 3),
    wt = new Float32Array(V),
    col = new Float32Array(V * 3);
  // ── the land's own surface made smooth: a Catmull-Rom patch through the same corners the drawn grid was made from. It passes
  //    through every corner the land does, so it is the same hill; between them it curves where the drawn land is flat, and the
  //    long straight creases are gone. (r13: the first skin followed `groundAt` where that was higher and the drawn land elsewhere,
  //    and on a convex flat, s 2420-2460, that was the drawn land's own planes three metres a cell: the same facets.) ──
  const cache = new Map();
  const corner = (isl, a, b) => {
    const wx = isl.rx * 1.12,
      wz = isl.rz * 1.12,
      x = isl.cx + ((a / isl.N) * 2 - 1) * wx,
      z = isl.cz + ((b / isl.N) * 2 - 1) * wz,
      key = Math.round(x * 4) + ',' + Math.round(z * 4);
    let v = cache.get(key);
    if (v === undefined) cache.set(key, (v = isl.heightAt(x, z)));
    return v;
  };
  const cr1 = (p0, p1, p2, p3, t) => p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
  const smooth = (x, z, fall) => {
    for (const isl of S.islands) {
      const wx = isl.rx * 1.12,
        wz = isl.rz * 1.12;
      if (!isl.N || Math.abs(x - isl.cx) > wx || Math.abs(z - isl.cz) > wz) continue;
      const N2 = isl.N,
        fx = ((x - isl.cx) / wx + 1) * 0.5 * N2,
        fz = ((z - isl.cz) / wz + 1) * 0.5 * N2,
        ix = Math.floor(fx),
        iz = Math.floor(fz),
        tx = fx - ix,
        tz = fz - iz,
        row = [];
      for (let b = -1; b <= 2; b++)
        row.push(cr1(corner(isl, ix - 1, iz + b), corner(isl, ix, iz + b), corner(isl, ix + 1, iz + b), corner(isl, ix + 2, iz + b), tx));
      return cr1(row[0], row[1], row[2], row[3], tz);
    }
    return fall;
  };
  // ── where it is (its weight, 0 at every edge), the drawn land, and the smooth surface ──
  const MG = new Float32Array(V),
    DE = new Float32Array(V),
    CR = new Float32Array(V),
    LF = new Float32Array(V);
  for (let j = 0; j <= NZ; j++) {
    if (spent(SL[1])) yield;
    for (let i = 0; i <= NX; i++) {
      const x = x0 + i * CELL,
        z = z0 + j * CELL,
        k = j * W + i;
      // (the nearest station: the distance from the road's edge, and how far along the run)
      let best = 1e18,
        bi = 0;
      for (let m = 0; m < st.length; m += 2) {
        const p = st[m],
          d2 = (p.x - x) ** 2 + (p.z - z) ** 2;
        if (d2 < best) {
          best = d2;
          bi = m;
        }
      }
      for (let m = Math.max(0, bi - 2); m <= Math.min(st.length - 1, bi + 2); m++) {
        const p = st[m],
          d2 = (p.x - x) ** 2 + (p.z - z) ** 2;
        if (d2 < best) {
          best = d2;
          bi = m;
        }
      }
      const p = st[bi],
        dE = Math.sqrt(best) - p.hw,
        alongK = Math.min(smoothstep(bi / 8), smoothstep((st.length - 1 - bi) / 8));
      const mg = S.meshGround(x, z, -1e9);
      const onSide = !side || ((x - p.x) * p.rx + (z - p.z) * p.rz) * side > 0;
      let w = mg < -1e8 || !onSide ? 0 : smoothstep((dE - clear) / 9) * smoothstep((reach - dE) / 25) * alongK;
      // (no nearer any road than `clear`, at the land's own height: where a road goes over high above, the hill goes on under it)
      // (graded, not cut: a hard stop left a staircase of 3 m steps along the edge where the skin met the land, seen at s 2420)
      if (w > 0 && S.roadNear(x, mg - 12, mg + 14, z, clear + 8))
        w *= S.roadNear(x, mg - 12, mg + 14, z, clear) ? 0 : S.roadNear(x, mg - 12, mg + 14, z, clear + 4) ? 0.25 : 0.6;
      // (not in water: the lagoon's margin, a pool)
      if (w > 0) {
        const wet = S.waterAt(x, z);
        if (wet !== null && wet > mg - 0.6) w = 0;
      }
      wt[k] = w;
      DE[k] = dE;
      MG[k] = mg;
      const c = w > 0 ? smooth(x, z, mg) : mg;
      CR[k] = c;
      LF[k] = Math.max(0, mg - c); // (where the smooth surface is under the drawn land, how far)
      pos[k * 3] = x;
      pos[k * 3 + 2] = z;
    }
  }
  // (that shortfall, spread: the most of it within two cells, then averaged over one: never less than it was at any corner, and
  //  smooth, so the skin is always over the land and still has no creases)
  const M2 = new Float32Array(V);
  for (let j = 0; j <= NZ; j++) {
    if (spent(SL[1])) yield;
    for (let i = 0; i <= NX; i++) {
      let m = 0;
      for (let b = Math.max(0, j - 2); b <= Math.min(NZ, j + 2); b++)
        for (let a = Math.max(0, i - 2); a <= Math.min(NX, i + 2); a++) m = Math.max(m, LF[b * W + a]);
      M2[j * W + i] = m;
    }
  }
  for (let j = 0; j <= NZ; j++) {
    if (spent(SL[1])) yield;
    for (let i = 0; i <= NX; i++) {
      const k = j * W + i,
        x = pos[k * 3],
        z = pos[k * 3 + 2],
        w = wt[k],
        mg = MG[k];
      let y = mg - 0.8;
      if (w > 0) {
        let m = 0,
          n = 0;
        for (let b = Math.max(0, j - 1); b <= Math.min(NZ, j + 1); b++)
          for (let a = Math.max(0, i - 1); a <= Math.min(NX, i + 1); a++) {
            m += M2[b * W + a];
            n++;
          }
        const hum = 0.32 * fbm3(x * 0.085, 1.7 + seed, z * 0.085, 3) + 0.14 * fbm3(x * 0.31, 3.1, z * 0.31, 2),
          T = Math.min(mg + LIFT, CR[k] + m / n + 0.12 + hum);
        y = mg - 0.8 + (T - mg + 0.8) * w;
      }
      pos[k * 3 + 1] = y;
    }
  }
  // ── what grows on it near the road (r13, the last helper's own verdict: "the turf skin is smooth with nothing on it close up"):
  //    tufts of grass scattered over the first thirty metres beside the road, thicker in the hollows, and the odd stone half sunk ──
  if (o.tufts !== false && S.sc)
    for (let j = 1; j < NZ; j++) {
      if (spent(SL[1])) yield;
      for (let i = 1; i < NX; i++) {
        const k = j * W + i;
        if (wt[k] < 0.85 || DE[k] < clear + 1 || DE[k] > clear + 30) continue;
        const x = pos[k * 3],
          z = pos[k * 3 + 2],
          h = Math.abs((Math.sin(x * 12.9898 + z * 78.233 + seed) * 43758.5453) % 1),
          h2 = Math.abs((Math.sin(x * 39.346 + z * 11.135 + seed) * 23421.631) % 1),
          // (the slope here, so a tuft moved off its corner is moved along the ground, not into the air or under it)
          gx = (pos[(k + 1) * 3 + 1] - pos[(k - 1) * 3 + 1]) / (2 * CELL),
          gz = (pos[(k + W) * 3 + 1] - pos[(k - W) * 3 + 1]) / (2 * CELL),
          ox = (h2 - 0.5) * 1.6,
          oz = (h - 0.5) * 1.6,
          y = pos[k * 3 + 1] + gx * ox + gz * oz;
        const dense = 0.4 + 0.3 * (1 - DE[k] / (clear + 30)),
          bank = DE[k] < clear + 6; // (r17: stones along the bank, many more than on the open turf)
        // (no tuft where the skin is a cliff: moved off its corner along a slope of more than about 50 degrees it was metres off the
        //  ground, at the foot of the Skyfall escarpment: the float audit of 17 December)
        if (h < dense && Math.abs(gx) + Math.abs(gz) < 1.2) S.sc.add('tuft', x + ox, y - 0.08, z + oz, h2 * 6.283, 0.9 + 1.0 * h2);
        else if (h > (bank ? 0.93 : 0.985) && Math.abs(gx) + Math.abs(gz) < 0.6)
          S.sc.add('mossrock', x + ox, y - 0.5, z + oz, h * 6.283, (0.12 + 0.12 * h2) * (bank ? 1.6 : 1));
      }
    }
  // ── colours: the land's own, and on the slopes away from the edges patches of moss, dry grass and earth ──
  for (let j = 0; j <= NZ; j++) {
    if (spent(SL[2])) yield;
    for (let i = 0; i <= NX; i++) {
      const k = j * W + i,
        x = pos[k * 3],
        y = pos[k * 3 + 1],
        z = pos[k * 3 + 2],
        hl = pos[(j * W + Math.max(0, i - 1)) * 3 + 1],
        hr = pos[(j * W + Math.min(NX, i + 1)) * 3 + 1],
        hu = pos[(Math.max(0, j - 1) * W + i) * 3 + 1],
        hd = pos[(Math.min(NZ, j + 1) * W + i) * 3 + 1],
        slope = Math.hypot(hr - hl, hd - hu) / (2 * CELL);
      let c = landColour(biome, x, y, z, slope, maxH);
      const w = wt[k];
      if (w > 0) {
        const pa = fbm3(x * 0.03, 7.3 + seed, z * 0.03, 3),
          pb = fbm3(x * 0.045, 2.1, z * 0.045 + seed, 3),
          mo = smoothstep((pa - 0.55) / 0.14) * 0.55 * w, // (dark moss in the hollows)
          dr = smoothstep((pb - 0.58) / 0.12) * 0.45 * w, // (dry, paler grass on the open parts)
          ea = smoothstep((slope - 0.5) / 0.3) * smoothstep((fbm3(x * 0.07, 5.5, z * 0.07, 2) - 0.45) / 0.15) * 0.45 * w, // (bare earth where it is steep)
          sh = 1 + (fbm3(x * 0.27, 9.1, z * 0.27, 2) - 0.5) * 0.5 * w, // (a mottle a few metres across)
          fq = fbm3(x * 0.011 + seed, 3.3, z * 0.011, 3), // (r17: the sward's own greens, field by field)
          gs = smoothstep((0.47 - fq) / 0.1) * 0.7 * w,
          gy = smoothstep((fq - 0.55) / 0.1) * 0.6 * w,
          // (r17: wet soil and grit along the bank, the first few metres from the water, broken where the turf runs down to it)
          bk = (1 - smoothstep((DE[k] - clear - 3) / 9)) * smoothstep((fbm3(x * 0.09, 4.4, z * 0.09 + seed, 2) - 0.3) / 0.25) * 0.75 * w;
        for (let a = 0; a < 3; a++) {
          let v = c[a];
          v += (SWARD[a] - v) * gs;
          v += (YELLOW[a] - v) * gy;
          v += (MOSS[a] - v) * mo;
          v += (DRY[a] - v) * dr;
          v += (EARTH[a] - v) * ea;
          v += (SOIL[a] - v) * bk;
          c[a] = v * sh;
        }
      }
      col[k * 3] = c[0];
      col[k * 3 + 1] = c[1];
      col[k * 3 + 2] = c[2];
    }
  }
  // ── tiles: each a mesh near and its far version, culled by itself ──
  const out = [];
  for (let tj = 0; tj < NZ; tj += tile)
    for (let ti = 0; ti < NX; ti += tile) {
      if (spent(SL[3])) yield;
      const tI = Math.min(NX, ti + tile),
        tJ = Math.min(NZ, tj + tile);
      const piece = (step) => {
        const P = [],
          C = [],
          I = [],
          map = new Map();
        let cx = 0,
          cy = 0,
          cz = 0,
          n = 0;
        const vert = (i, j) => {
          const k = j * W + i;
          let v = map.get(k);
          if (v === undefined) {
            v = P.length / 3;
            map.set(k, v);
            P.push(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
            C.push(col[k * 3], col[k * 3 + 1], col[k * 3 + 2]);
          }
          return v;
        };
        for (let j = tj; j < tJ; j += step)
          for (let i = ti; i < tI; i += step) {
            const i2 = Math.min(tI, i + step),
              j2 = Math.min(tJ, j + step),
              a = j * W + i,
              b = j * W + i2,
              c = j2 * W + i,
              d = j2 * W + i2;
            if (wt[a] <= 0 && wt[b] <= 0 && wt[c] <= 0 && wt[d] <= 0) continue;
            const A = vert(i, j),
              B = vert(i2, j),
              Cc = vert(i, j2),
              D = vert(i2, j2);
            I.push(A, Cc, B, B, Cc, D); // (the land's own winding: faces up)
          }
        if (!I.length) return null;
        for (let v = 0; v < P.length; v += 3) {
          cx += P[v];
          cy += P[v + 1];
          cz += P[v + 2];
          n++;
        }
        cx /= n;
        cy /= n;
        cz /= n;
        for (let v = 0; v < P.length; v += 3) {
          P[v] -= cx;
          P[v + 1] -= cy;
          P[v + 2] -= cz;
        }
        const g = new BufferGeometry();
        g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
        g.setAttribute('color', new BufferAttribute(new Float32Array(C), 3));
        g.setIndex(I);
        g.computeVertexNormals();
        g.computeBoundingSphere();
        g.computeBoundingBox();
        const mesh = new Mesh(g, S.terrainMat);
        mesh.receiveShadow = true;
        mesh.castShadow = false; // (it is the land's own shape: the land's shadow is the one that matters)
        mesh.matrixAutoUpdate = false;
        mesh.name = step > 1 ? 'hillskin-far' : 'hillskin';
        return { mesh, c: [cx, cy, cz] };
      };
      const near = piece(1);
      if (!near) continue;
      const far = piece(2);
      const lod = new LOD();
      lod.position.set(near.c[0], near.c[1], near.c[2]);
      lod.updateMatrix();
      lod.matrixAutoUpdate = false;
      lod.name = 'hillskin';
      lod.addLevel(near.mesh, 0);
      if (far) {
        far.mesh.position.set(far.c[0] - near.c[0], far.c[1] - near.c[1], far.c[2] - near.c[2]);
        far.mesh.updateMatrix();
        lod.addLevel(far.mesh, farAt);
      }
      lod.addLevel(new Object3D(), GONE);
      S.group.add(lod);
      out.push(lod);
    }
  return out;
}
