// FACES THE WRONG WAY. Every prop of every circuit, taken apart into its closed shells (corners that are in the same place are
// one corner; a shell is closed if every edge of it has exactly two triangles); a closed shell whose faces look INWARD has a
// volume below nothing, is drawn from its far side only, and is seen through from the outside (the owner: "we need to ensure
// there is no mistakes like faces the wrong way and seeing xray through objects"). A part added with one of its scales
// negative is the usual cause (a mirror turns its triangles over). Also counted: triangles whose own normal disagrees with
// the normals stored at their corners by more than a right angle (lit from the wrong side).
//   node tools/inside-out.mjs [circuit …]      (builds nothing; reads dist/index.html)
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const only = process.argv.slice(2);
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'],
});
const page = await browser.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(String(e.message)));
await page.goto('file://' + resolve('dist/index.html') + '#track=solstice&q=low');
await page.waitForFunction(() => window.__game && window.__propTable, null, { timeout: 120000 });
const out = await page.evaluate((only) => {
  const rows = [];
  const audit = (geo) => {
    const P = geo.attributes.position.array,
      N = geo.attributes.normal.array,
      I = geo.index.array,
      nv = P.length / 3,
      nt = I.length / 3;
    // corners in the same place are one corner
    const key = new Map(),
      w = new Int32Array(nv);
    for (let v = 0; v < nv; v++) {
      const k = Math.round(P[v * 3] * 500) + ',' + Math.round(P[v * 3 + 1] * 500) + ',' + Math.round(P[v * 3 + 2] * 500);
      let id = key.get(k);
      if (id === undefined) key.set(k, (id = key.size));
      w[v] = id;
    }
    const par = new Int32Array(key.size).map((_, i) => i),
      find = (a) => {
        while (par[a] !== a) a = par[a] = par[par[a]];
        return a;
      };
    for (let t = 0; t < nt; t++) {
      const a = find(w[I[t * 3]]),
        b = find(w[I[t * 3 + 1]]),
        c = find(w[I[t * 3 + 2]]);
      par[b] = a;
      par[find(c)] = a;
    }
    const comp = new Map(); // root → { vol, tris, edges, cx, cy, cz, box }
    let wrongLit = 0;
    for (let t = 0; t < nt; t++) {
      const ia = I[t * 3],
        ib = I[t * 3 + 1],
        ic = I[t * 3 + 2];
      const ax = P[ia * 3],
        ay = P[ia * 3 + 1],
        az = P[ia * 3 + 2],
        bx = P[ib * 3],
        by = P[ib * 3 + 1],
        bz = P[ib * 3 + 2],
        cx = P[ic * 3],
        cy = P[ic * 3 + 1],
        cz = P[ic * 3 + 2];
      const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay),
        ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az),
        nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      const area = Math.hypot(nx, ny, nz);
      if (area < 1e-9) continue;
      const sx = N[ia * 3] + N[ib * 3] + N[ic * 3],
        sy = N[ia * 3 + 1] + N[ib * 3 + 1] + N[ic * 3 + 1],
        sz = N[ia * 3 + 2] + N[ib * 3 + 2] + N[ic * 3 + 2];
      if (nx * sx + ny * sy + nz * sz < -0.2 * area * Math.hypot(sx, sy, sz)) wrongLit++;
      const r = find(w[ia]);
      let c = comp.get(r);
      if (!c) comp.set(r, (c = { vol: 0, tris: 0, edges: new Map(), box: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9] }));
      c.tris++;
      c.vol += (ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx)) / 6;
      for (const [x, y, z] of [
        [ax, ay, az],
        [bx, by, bz],
        [cx, cy, cz],
      ]) {
        if (x < c.box[0]) c.box[0] = x;
        if (y < c.box[1]) c.box[1] = y;
        if (z < c.box[2]) c.box[2] = z;
        if (x > c.box[3]) c.box[3] = x;
        if (y > c.box[4]) c.box[4] = y;
        if (z > c.box[5]) c.box[5] = z;
      }
      const wa = w[ia],
        wb = w[ib],
        wc = w[ic];
      for (const [p, q] of [
        [wa, wb],
        [wb, wc],
        [wc, wa],
      ]) {
        if (p === q) continue;
        const e = p < q ? p * 4194304 + q : q * 4194304 + p;
        c.edges.set(e, (c.edges.get(e) || 0) + 1);
      }
    }
    const bad = [];
    for (const c of comp.values()) {
      let closed = true;
      for (const n of c.edges.values())
        if (n !== 2) {
          closed = false;
          break;
        }
      if (!closed) continue;
      const b = c.box,
        bv = (b[3] - b[0]) * (b[4] - b[1]) * (b[5] - b[2]);
      if (c.vol < -1e-6 && c.vol < -0.01 * bv)
        bad.push(
          `${c.tris}t at ${((b[0] + b[3]) / 2).toFixed(1)},${((b[1] + b[4]) / 2).toFixed(1)},${((b[2] + b[5]) / 2).toFixed(1)} (${(b[3] - b[0]).toFixed(1)}x${(b[4] - b[1]).toFixed(1)}x${(b[5] - b[2]).toFixed(1)})`,
        );
    }
    return { bad, wrongLit, nt };
  };
  for (const id of window.__tracks) {
    if (only.length && !only.includes(id)) continue;
    const K = window.__propTable(id);
    let n = 0;
    for (const name of Object.keys(K)) {
      let g;
      try {
        g = K[name].solid;
      } catch (e) {
        rows.push(`${id} ${name}: THREW ${e.message}`);
        continue;
      }
      if (!g || !g.index) continue;
      n++;
      const r = audit(g);
      if (r.bad.length || r.wrongLit > Math.max(2, r.nt * 0.02))
        rows.push(
          `${id} ${name}: ${r.bad.length ? 'INSIDE OUT ' + r.bad.slice(0, 6).join('; ') + (r.bad.length > 6 ? ` … ${r.bad.length} shells` : '') : ''}${r.wrongLit > Math.max(2, r.nt * 0.02) ? ` lit from the wrong side: ${r.wrongLit} of ${r.nt} triangles` : ''}`,
        );
    }
    rows.push(`${id}: ${n} props looked at`);
  }
  return rows;
}, only);
console.log(out.join('\n'));
if (errs.length) console.log('ERRORS\n' + errs.join('\n'));
await browser.close();
