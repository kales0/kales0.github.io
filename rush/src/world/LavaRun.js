// A BODY OF LAVA LYING ON THE GROUND ALONG A PATH: the geometry that render/Lava.js `lavaFlowMaterial` draws (plates of crust
// riding down on it, fire in the cracks, a black rind at its margins). A mound, not a sheet: thick in the middle, its margins
// sunk into the rock, and every point of it stood on the land as the land is drawn there, so it follows a slope, a ledge or a
// cliff without a bridge or a tunnel.
//
// (The owner, 13 December, of the fourteen firefalls of Cinder's crater, which were a prop of seven lit cylinders stretched
//  a hundred metres down the wall: "what is with these terrible glowing rectangles representing lava when we worked so hard
//  on good lava effects and lava systems for the lava map".)
import { BufferAttribute, BufferGeometry } from 'three';

/**
 * @param path    [{ x, z, w }]: its middle line, from where it begins to where it ends, a point every few metres; w its half width there
 * @param ground  (x, z) → the height of what it lies on there
 * @param o       { K: strips across (6), thick: metres deep in the middle (0.7) or (i) → that, sink: metres its margins go into the
 *                  rock (0.3), seed: a number of its own (so no two flows have the same plates), floor: (i) → a height it never goes
 *                  below at point i (where it runs out into a lake: the lake's level) }
 * @returns BufferGeometry with position, normal, uv (metres across, metres from its beginning) and fq (0 at the margin … 1 in the middle, seed)
 */
export function lavaRun(path, ground, o = {}) {
  const { K = 6, thick = 0.7, sink = 0.3, seed = 0, floor = null } = o,
    n = path.length,
    pos = new Float32Array(n * (K + 1) * 3),
    uv = new Float32Array(n * (K + 1) * 2),
    fq = new Float32Array(n * (K + 1) * 2),
    idx = [];
  let along = 0;
  for (let i = 0; i < n; i++) {
    const p = path[i],
      a = path[Math.max(0, i - 1)],
      b = path[Math.min(n - 1, i + 1)];
    let dx = b.x - a.x,
      dz = b.z - a.z;
    const dl = Math.hypot(dx, dz) || 1;
    dx /= dl;
    dz /= dl;
    if (i) along += Math.hypot(p.x - path[i - 1].x, p.z - path[i - 1].z);
    const th = typeof thick === 'function' ? thick(i) : thick,
      fl = floor ? floor(i) : -1e9;
    for (let k = 0; k <= K; k++) {
      const t = (k / K) * 2 - 1,
        x = p.x - dz * p.w * t,
        z = p.z + dx * p.w * t,
        m = 1 - t * t,
        v = (i * (K + 1) + k) * 3,
        q = (i * (K + 1) + k) * 2;
      pos[v] = x;
      pos[v + 1] = Math.max(fl, ground(x, z)) + th * Math.pow(m, 0.6) - sink * (1 - m);
      pos[v + 2] = z;
      uv[q] = t * p.w;
      uv[q + 1] = along;
      fq[q] = 1 - Math.abs(t);
      fq[q + 1] = seed;
    }
  }
  for (let i = 0; i + 1 < n; i++)
    for (let k = 0; k < K; k++) {
      const A = i * (K + 1) + k,
        B = A + 1,
        C = A + K + 1,
        D = C + 1;
      idx.push(A, C, B, B, C, D);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('uv', new BufferAttribute(uv, 2));
  g.setAttribute('fq', new BufferAttribute(fq, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return g;
}

/**
 * The same body where there is no ground to ask: along points in space (a stair of fire down the tiers of a pyramid).
 * @param pts    [{ x, y, z, w }] its middle line; @param right the way across it (unit); @param out the way it stands off what it lies on (unit)
 * @param o      { K, thick, seed, uvScale: how many metres one metre of its pattern covers (a flow seen from kilometres off wants its plates large) }
 */
export function lavaStrip(pts, right, out, o = {}) {
  const { K = 4, thick = 1, seed = 0, uvScale = 1 } = o,
    n = pts.length,
    pos = new Float32Array(n * (K + 1) * 3),
    uv = new Float32Array(n * (K + 1) * 2),
    fq = new Float32Array(n * (K + 1) * 2),
    idx = [];
  let along = 0;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    if (i) along += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y, p.z - pts[i - 1].z);
    for (let k = 0; k <= K; k++) {
      const t = (k / K) * 2 - 1,
        m = thick * Math.pow(1 - t * t, 0.6),
        v = (i * (K + 1) + k) * 3,
        q = (i * (K + 1) + k) * 2;
      pos[v] = p.x + right.x * p.w * t + out.x * m;
      pos[v + 1] = p.y + right.y * p.w * t + out.y * m;
      pos[v + 2] = p.z + right.z * p.w * t + out.z * m;
      uv[q] = (t * p.w) / uvScale;
      uv[q + 1] = along / uvScale;
      fq[q] = 1 - Math.abs(t);
      fq[q + 1] = seed;
    }
  }
  for (let i = 0; i + 1 < n; i++)
    for (let k = 0; k < K; k++) {
      const A = i * (K + 1) + k,
        B = A + 1,
        C = A + K + 1,
        D = C + 1;
      idx.push(A, C, B, B, C, D);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('uv', new BufferAttribute(uv, 2));
  g.setAttribute('fq', new BufferAttribute(fq, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * LAVA GOING DOWN A WALL: the geometry that render/Lava.js `lavaFallMaterial` draws (one body at its head, its plates drawn out
 * as it gathers speed, torn into ropes and gobs further down). It follows a line in space from its head to its foot, heaped in
 * its middle and standing a little off what it runs down.
 * @param pts  [{ x, y, z, w }] its middle line, top to bottom, a point every few metres (on the wall); w its half width there
 * @param o    { cols (6), stand: metres off the wall (0.5), seed }
 * @returns BufferGeometry with position, normal, uv (metres across, metres it has come) and fq (0 at its two edges, else 1; seed)
 */
export function lavaCascade(pts, o = {}) {
  const { cols = 6, stand = 0.5, seed = 0 } = o,
    n = pts.length,
    pos = new Float32Array(n * (cols + 1) * 3),
    nor = new Float32Array(n * (cols + 1) * 3),
    uv = new Float32Array(n * (cols + 1) * 2),
    fq = new Float32Array(n * (cols + 1) * 2),
    idx = [];
  let come = 0;
  for (let i = 0; i < n; i++) {
    const p = pts[i],
      a = pts[Math.max(0, i - 1)],
      b = pts[Math.min(n - 1, i + 1)];
    if (i) come += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y, p.z - pts[i - 1].z);
    // the way it is going, the way across it (level), and the way out of the wall (square to both, upward)
    let tx = b.x - a.x,
      ty = b.y - a.y,
      tz = b.z - a.z;
    const tl = Math.hypot(tx, ty, tz) || 1;
    tx /= tl;
    ty /= tl;
    tz /= tl;
    let ax = -tz,
      az = tx;
    const al = Math.hypot(ax, az);
    if (al < 1e-4) {
      ax = 1;
      az = 0;
    } else {
      ax /= al;
      az /= al;
    }
    let ox = -az * ty, // across × along
      oy = az * tx - ax * tz,
      oz = ax * ty;
    if (oy < 0) {
      ox = -ox;
      oy = -oy;
      oz = -oz;
    }
    const ol = Math.hypot(ox, oy, oz) || 1;
    ox /= ol;
    oy /= ol;
    oz /= ol;
    const thick = Math.max(0.5, Math.min(2.6, p.w * 0.42));
    for (let j = 0; j <= cols; j++) {
      const t = (j / cols) * 2 - 1,
        round = Math.max(0, Math.cos((t * Math.PI) / 2)),
        off = stand * round + thick * Math.pow(round, 0.85) - 0.25 * (1 - round),
        v = (i * (cols + 1) + j) * 3,
        q = (i * (cols + 1) + j) * 2;
      pos[v] = p.x + ax * t * p.w + ox * off;
      pos[v + 1] = p.y + oy * off;
      pos[v + 2] = p.z + az * t * p.w + oz * off;
      const nx = ox * round + ax * t * 0.9,
        ny = oy * round,
        nz = oz * round + az * t * 0.9,
        nl = Math.hypot(nx, ny, nz) || 1;
      nor[v] = nx / nl;
      nor[v + 1] = ny / nl;
      nor[v + 2] = nz / nl;
      uv[q] = t * p.w;
      uv[q + 1] = come;
      fq[q] = j === 0 || j === cols ? 0 : 1;
      fq[q + 1] = seed;
    }
  }
  for (let i = 0; i + 1 < n; i++)
    for (let j = 0; j < cols; j++) {
      const A = i * (cols + 1) + j,
        B = A + 1,
        C = A + cols + 1,
        D = C + 1;
      idx.push(A, C, B, B, C, D);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('normal', new BufferAttribute(nor, 3));
  g.setAttribute('uv', new BufferAttribute(uv, 2));
  g.setAttribute('fq', new BufferAttribute(fq, 2));
  g.setIndex(idx);
  return g;
}

/** Several of them as one geometry (one draw): the same attributes, joined. */
export function joinRuns(list) {
  const g = new BufferGeometry();
  let nv = 0,
    ni = 0;
  for (const q of list) {
    nv += q.attributes.position.count;
    ni += q.index.count;
  }
  const pos = new Float32Array(nv * 3),
    nor = new Float32Array(nv * 3),
    uv = new Float32Array(nv * 2),
    fq = new Float32Array(nv * 2),
    idx = new Uint32Array(ni);
  let v = 0,
    i = 0;
  for (const q of list) {
    pos.set(q.attributes.position.array, v * 3);
    nor.set(q.attributes.normal.array, v * 3);
    uv.set(q.attributes.uv.array, v * 2);
    fq.set(q.attributes.fq.array, v * 2);
    const I = q.index.array;
    for (let k = 0; k < I.length; k++) idx[i + k] = I[k] + v;
    v += q.attributes.position.count;
    i += I.length;
    q.dispose();
  }
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('normal', new BufferAttribute(nor, 3));
  g.setAttribute('uv', new BufferAttribute(uv, 2));
  g.setAttribute('fq', new BufferAttribute(fq, 2));
  g.setIndex(new BufferAttribute(idx, 1));
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return g;
}
