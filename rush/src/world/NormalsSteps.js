// VERTEX NORMALS, A SLICE AT A TIME. three's `geometry.computeVertexNormals()` is one call, and on a mountain of a hundred
// thousand triangles that one call is most of a frame. This is the same sum, written as a build step: `yield* normalsSteps(geo)`.
// The same in every bit: each triangle's normal is added to its three corners in the order three adds them, through the same
// 32-bit array (so every running total is rounded exactly as three rounds it, and a triangle that names a corner twice counts
// once there, as it does in three), and the totals are then made unit length the way three's normalizeNormals does it.
import { BufferAttribute, BufferGeometry } from 'three';
import { spent, slots } from '../core/Slice.js';

const SL = slots(7); // (one count for each loop below that asks whether its time is up: core/Slice.js)

export function* normalsSteps(g) {
  const P = g.getAttribute('position');
  if (P === undefined) return;
  if (P.isInterleavedBufferAttribute || P.itemSize !== 3 || P.normalized || (g.index && g.index.isInterleavedBufferAttribute))
    return void g.computeVertexNormals(); // (nothing here is: three does those)
  let NA = g.getAttribute('normal');
  if (NA === undefined) {
    NA = new BufferAttribute(new Float32Array(P.count * 3), 3);
    g.setAttribute('normal', NA);
  } else if (NA.isInterleavedBufferAttribute || NA.itemSize !== 3 || NA.normalized || !(NA.array instanceof Float32Array)) return void g.computeVertexNormals();
  else NA.array.fill(0, 0, NA.count * 3);
  const A = P.array,
    N = NA.array,
    I = g.index ? g.index.array : null;
  if (I) {
    for (let i = 0, il = g.index.count; i < il; i += 3) {
      if (spent(SL[0])) yield;
      const a = I[i] * 3,
        b = I[i + 1] * 3,
        c = I[i + 2] * 3;
      const cx = A[c] - A[b],
        cy = A[c + 1] - A[b + 1],
        cz = A[c + 2] - A[b + 2],
        ax = A[a] - A[b],
        ay = A[a + 1] - A[b + 1],
        az = A[a + 2] - A[b + 2];
      const x = cy * az - cz * ay,
        y = cz * ax - cx * az,
        z = cx * ay - cy * ax;
      // (all three corners are read before any is written, as three does)
      const a0 = N[a] + x,
        a1 = N[a + 1] + y,
        a2 = N[a + 2] + z,
        b0 = N[b] + x,
        b1 = N[b + 1] + y,
        b2 = N[b + 2] + z,
        c0 = N[c] + x,
        c1 = N[c + 1] + y,
        c2 = N[c + 2] + z;
      N[a] = a0;
      N[a + 1] = a1;
      N[a + 2] = a2;
      N[b] = b0;
      N[b + 1] = b1;
      N[b + 2] = b2;
      N[c] = c0;
      N[c + 1] = c1;
      N[c + 2] = c2;
    }
  } else {
    for (let i = 0, il = P.count; i < il; i += 3) {
      if (spent(SL[1])) yield;
      const a = i * 3,
        b = a + 3,
        c = a + 6;
      const cx = A[c] - A[b],
        cy = A[c + 1] - A[b + 1],
        cz = A[c + 2] - A[b + 2],
        ax = A[a] - A[b],
        ay = A[a + 1] - A[b + 1],
        az = A[a + 2] - A[b + 2];
      const x = cy * az - cz * ay,
        y = cz * ax - cx * az,
        z = cx * ay - cy * ax;
      N[a] = N[b] = N[c] = x;
      N[a + 1] = N[b + 1] = N[c + 1] = y;
      N[a + 2] = N[b + 2] = N[c + 2] = z;
    }
  }
  for (let i = 0, il = NA.count * 3; i < il; i += 3) {
    if (spent(SL[2])) yield;
    const x = N[i],
      y = N[i + 1],
      z = N[i + 2],
      k = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    N[i] = x * k;
    N[i + 1] = y * k;
    N[i + 2] = z * k;
  }
  NA.needsUpdate = true;
}

/**
 * three's `geometry.toNonIndexed()` as a build step (`const flat = yield* nonIndexedSteps(geo)`): every triangle given corners of
 * its own, the same values in the same order. (Anything out of the ordinary, three does itself.)
 */
export function* nonIndexedSteps(g) {
  if (g.index === null || Object.keys(g.morphAttributes).length) return g.toNonIndexed();
  for (const name in g.attributes) {
    if (spent(SL[5])) yield;
    if (g.attributes[name].isInterleavedBufferAttribute) return g.toNonIndexed();
  }
  const out = new BufferGeometry(),
    I = g.index.array;
  for (const name in g.attributes) {
    if (spent(SL[4])) yield;
    const at = g.attributes[name],
      A = at.array,
      n = at.itemSize,
      B = new A.constructor(I.length * n);
    let w = 0;
    for (let i = 0, l = I.length; i < l; i++) {
      if (spent(SL[3])) yield;
      for (let j = 0, r = I[i] * n; j < n; j++) B[w++] = A[r++];
    }
    out.setAttribute(name, new BufferAttribute(B, n, at.normalized));
  }
  out.morphTargetsRelative = g.morphTargetsRelative;
  for (const gr of g.groups) {
    if (spent(SL[6])) yield;
    out.addGroup(gr.start, gr.count, gr.materialIndex);
  }
  return out;
}
