// Where does the water's surface cut a thing standing in it? Each copy of a prop is put where it stands, every triangle the surface
// crosses gives one short line, and the lines that join are one outline: a boulder has one, a jetty on six posts has six.
// Plain numbers in, plain numbers out, so it runs on a worker thread (jobs/index.js `contactCut`); SceneryBase._contactFoam decides
// what to do with each outline.

/**
 * @param A   the prop's vertex positions (x, y, z…), @param I its triangle indices or null
 * @param E   the copies' matrices (16 numbers each), @param o which one (an offset into E), @param yw the water's height there
 * @param W3  scratch, three numbers per vertex
 * @returns   one entry per outline: { pts: [ax, az, bx, bz, …] its lines, sx, sz: the sum of their ends, n: how many ends }
 */
export function cutOutlines(A, I, E, o, yw, W3) {
  const n = A.length / 3,
    nT = (I ? I.length : n) / 3,
    x = E[o + 12],
    y = E[o + 13],
    z = E[o + 14];
  for (let i = 0; i < n; i++) {
    const vx = A[i * 3],
      vy = A[i * 3 + 1],
      vz = A[i * 3 + 2];
    W3[i * 3] = E[o] * vx + E[o + 4] * vy + E[o + 8] * vz + x;
    W3[i * 3 + 1] = E[o + 1] * vx + E[o + 5] * vy + E[o + 9] * vz + y - yw;
    W3[i * 3 + 2] = E[o + 2] * vx + E[o + 6] * vy + E[o + 10] * vz + z;
  }
  const segs = [];
  for (let t = 0; t < nT; t++) {
    const a = (I ? I[t * 3] : t * 3) * 3,
      c = (I ? I[t * 3 + 1] : t * 3 + 1) * 3,
      d = (I ? I[t * 3 + 2] : t * 3 + 2) * 3,
      ya = W3[a + 1],
      yc = W3[c + 1],
      yd = W3[d + 1];
    if (ya > 0 === yc > 0 && yc > 0 === yd > 0) continue;
    const cut = [];
    for (const [p, q] of [
      [a, c],
      [c, d],
      [d, a],
    ]) {
      const y0 = W3[p + 1],
        y1 = W3[q + 1];
      if (y0 > 0 !== y1 > 0) {
        const k = y0 / (y0 - y1);
        cut.push(W3[p] + (W3[q] - W3[p]) * k, W3[p + 2] + (W3[q + 2] - W3[p + 2]) * k);
      }
    }
    if (cut.length === 4) segs.push(cut[0], cut[1], cut[2], cut[3]);
  }
  if (!segs.length) return [];
  // the lines that join are one outline
  const par = [],
    keyOf = new Map(),
    find = (i) => {
      while (par[i] !== i) i = par[i] = par[par[i]];
      return i;
    },
    node = (px, pz) => {
      const k = Math.round(px * 25) + ':' + Math.round(pz * 25);
      let i = keyOf.get(k);
      if (i === undefined) {
        i = par.length;
        par.push(i);
        keyOf.set(k, i);
      }
      return i;
    },
    ends = [];
  for (let i = 0; i < segs.length; i += 4) {
    const na = node(segs[i], segs[i + 1]),
      nb = node(segs[i + 2], segs[i + 3]);
    ends.push(na);
    par[find(na)] = find(nb);
  }
  const comp = new Map();
  for (let i = 0; i < segs.length; i += 4) {
    const r = find(ends[i / 4]);
    let c = comp.get(r);
    if (!c) comp.set(r, (c = { pts: [], sx: 0, sz: 0, n: 0 }));
    c.pts.push(segs[i], segs[i + 1], segs[i + 2], segs[i + 3]);
    c.sx += segs[i] + segs[i + 2];
    c.sz += segs[i + 1] + segs[i + 3];
    c.n += 2;
  }
  return [...comp.values()];
}
/**
 * The whole of a world's cutting in one go. `geos`: [{ A, I }], `items`: for each copy to cut, (which geo, the water's height) then
 * its 16 matrix numbers. Returns one flat list: for each item, how many outlines; for each outline: sx, sz, n, how many numbers, the numbers.
 */
export function cutAll({ geos, items }) {
  const out = [];
  let W3 = new Float32Array(0);
  for (let k = 0; k < items.length; k += 18) {
    const g = geos[items[k]];
    if (W3.length < g.A.length) W3 = new Float32Array(g.A.length);
    const comps = cutOutlines(g.A, g.I, items, k + 2, items[k + 1], W3);
    out.push(comps.length);
    for (const c of comps) {
      out.push(c.sx, c.sz, c.n, c.pts.length);
      for (let i = 0; i < c.pts.length; i++) out.push(c.pts[i]);
    }
  }
  return new Float64Array(out);
}
