// FACES FIGHTING. Two faces of a prop that lie in the same plane, over the same ground, looking the same way, are drawn at the
// same depth: which of them wins changes from pixel to pixel and frame to frame, and the surface flickers (the owner: "a
// house had some overlapping bits that seemed to have the tris fighting and flickering.. you need to try to ensure we don't
// have issues like that"). For every prop of every circuit: its triangles (the lit shape and the glowing one together) are
// sorted by the plane they lie in (to a centimetre: faces that near fight as soon as they are some way off) and the way they face; in each plane, triangles that belong to different pieces
// (pieces: corners in the same place are one corner) and overlap by more than a hand's breadth of area are fighting.
//   node tools/zfight.mjs [circuit …]      (builds nothing; reads dist/index.html)
// Prints, per prop: how many pairs, how much area, where the worst is, and which shapes (lit/lit, lit/glow, glow/glow).
// The cure is in the model: sink one part properly into the other, or stand it at least 3 cm proud.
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
  // the area two triangles in a plane share (b clipped by each edge of a)
  const shared = (A, B) => {
    const cross = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
    const sa = cross(A[0], A[1], A[2]);
    if (Math.abs(sa) < 1e-12) return 0;
    let poly = B;
    for (let e = 0; e < 3 && poly.length; e++) {
      const p = A[e],
        q = A[(e + 1) % 3],
        next = [];
      for (let i = 0; i < poly.length; i++) {
        const c = poly[i],
          d = poly[(i + 1) % poly.length],
          sc = cross(p, q, c) * Math.sign(sa),
          sd = cross(p, q, d) * Math.sign(sa);
        if (sc >= 0) next.push(c);
        if (sc >= 0 !== sd >= 0) {
          const t = sc / (sc - sd);
          next.push([c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t]);
        }
      }
      poly = next;
    }
    let area = 0;
    for (let i = 0; i < poly.length; i++) {
      const c = poly[i],
        d = poly[(i + 1) % poly.length];
      area += c[0] * d[1] - c[1] * d[0];
    }
    return Math.abs(area) / 2;
  };
  const audit = (solid, glow) => {
    const tris = []; // { n, d, P:[3 points], comp, g }
    let base = 0;
    for (const [geo, isGlow] of [
      [solid, 0],
      [glow, 1],
    ]) {
      if (!geo || !geo.index) continue;
      const P = geo.attributes.position.array,
        I = geo.index.array,
        nv = P.length / 3;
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
      for (let t = 0; t < I.length; t += 3) {
        const a = find(w[I[t]]);
        par[find(w[I[t + 1]])] = a;
        par[find(w[I[t + 2]])] = a;
      }
      for (let t = 0; t < I.length; t += 3) {
        const p = [0, 1, 2].map((j) => [P[I[t + j] * 3], P[I[t + j] * 3 + 1], P[I[t + j] * 3 + 2]]);
        const u = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]],
          v = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]];
        let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const l = Math.hypot(n[0], n[1], n[2]);
        if (l < 1e-7) continue;
        n = [n[0] / l, n[1] / l, n[2] / l];
        tris.push({ n, d: n[0] * p[0][0] + n[1] * p[0][1] + n[2] * p[0][2], P: p, comp: base + find(w[I[t]]), g: isGlow, area: l / 2 });
      }
      base += key.size;
    }
    // (a prop made one unit tall, long or wide is stretched where it is placed: distances along that axis are judged as they
    //  will be then, sixty times as long. The same rule as the cure's: world/Geo.js, `_settle`.)
    const ext = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (const t of tris) for (const p of t.P) for (let a = 0; a < 3; a++) ((ext[a] = Math.min(ext[a], p[a])), (ext[a + 3] = Math.max(ext[a + 3], p[a])));
    const ST = [0, 1, 2].map((a) => (Math.abs(ext[a + 3] - ext[a] - 1) < 0.06 ? 1 / 60 : 1));
    const buckets = new Map();
    for (const t of tris) {
      const k = Math.round(t.n[0] * 40) + ',' + Math.round(t.n[1] * 40) + ',' + Math.round(t.n[2] * 40) + ',' + Math.round(t.d / 0.006);
      let b = buckets.get(k);
      if (!b) buckets.set(k, (b = []));
      b.push(t);
    }
    let pairs = 0,
      area = 0,
      worst = 0,
      at = null,
      tested = 0;
    const kinds = [0, 0, 0];
    const seen = new Set();
    for (const [k, b] of buckets) {
      // (with the next plane along too: two faces 3 mm apart can fall either side of a line between buckets)
      const parts = k.split(','),
        nb = buckets.get(parts[0] + ',' + parts[1] + ',' + parts[2] + ',' + (+parts[3] + 1)),
        nc = buckets.get(parts[0] + ',' + parts[1] + ',' + parts[2] + ',' + (+parts[3] + 2)),
        all = b.concat(nb || [], nc || []);
      if (all.length < 2 || all.length > 1500) continue;
      for (let i = 0; i < b.length; i++) {
        const A = b[i];
        // the plane's own two directions
        const ax = Math.abs(A.n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0],
          e1 = [A.n[1] * ax[2] - A.n[2] * ax[1], A.n[2] * ax[0] - A.n[0] * ax[2], A.n[0] * ax[1] - A.n[1] * ax[0]],
          l1 = Math.hypot(...e1),
          u = e1.map((x) => x / l1),
          v = [A.n[1] * u[2] - A.n[2] * u[1], A.n[2] * u[0] - A.n[0] * u[2], A.n[0] * u[1] - A.n[1] * u[0]],
          flat = (p) => [p[0] * u[0] + p[1] * u[1] + p[2] * u[2], p[0] * v[0] + p[1] * v[1] + p[2] * v[2]],
          A2 = A.P.map(flat);
        for (let j = 0; j < all.length; j++) {
          const B = all[j];
          if (B === A || B.comp === A.comp) continue;
          if (
            // (how far A's middle is from B's plane, not the difference of the two planes' distances from the prop's origin:
            //  two faces a hair out of parallel, 30 m from the origin, 20 cm apart, came out as "the same plane")
            Math.abs(B.n[0] * (A.P[0][0] + A.P[1][0] + A.P[2][0]) / 3 + B.n[1] * (A.P[0][1] + A.P[1][1] + A.P[2][1]) / 3 + B.n[2] * (A.P[0][2] + A.P[1][2] + A.P[2][2]) / 3 - B.d) >
              0.01 * Math.hypot(A.n[0] * ST[0], A.n[1] * ST[1], A.n[2] * ST[2]) ||
            A.n[0] * B.n[0] + A.n[1] * B.n[1] + A.n[2] * B.n[2] < 0.9995
          )
            continue;
          const id = A.comp < B.comp ? A.comp + ':' + B.comp + ':' + i + ':' + j : null;
          if (++tested > 400000) break;
          const s = shared(A2, B.P.map(flat));
          if (s < 0.004 && s < 0.15 * Math.min(A.area, B.area)) continue;
          if (s < 0.0004) continue;
          const pk = Math.min(A.comp, B.comp) + ':' + Math.max(A.comp, B.comp);
          void id;
          area += s / 2; // (each pair is met from both sides)
          if (!seen.has(pk)) {
            seen.add(pk);
            pairs++;
            kinds[A.g + B.g]++;
          }
          if (s > worst) {
            worst = s;
            at = A.P[0].map((x) => +x.toFixed(2)).join(',') + ' facing ' + A.n.map((x) => +x.toFixed(1)).join(',');
          }
        }
      }
    }
    return { pairs, area, worst, at, kinds };
  };
  for (const id of window.__tracks) {
    if (only.length && !only.includes(id)) continue;
    const K = window.__propTable(id);
    let n = 0,
      bad = 0;
    const list = [];
    for (const name of Object.keys(K)) {
      let s, g;
      try {
        s = K[name].solid;
        g = K[name].glow;
      } catch (e) {
        rows.push(`${id} ${name}: THREW ${e.message}`);
        continue;
      }
      if (!s || !s.index) continue;
      n++;
      const r = audit(s, g);
      if (r.pairs) {
        bad++;
        list.push([
          r.area,
          `${id} ${name}: ${r.pairs} pairs of pieces fight over ${r.area.toFixed(2)} m² (lit/lit ${r.kinds[0]}, lit/glow ${r.kinds[1]}, glow/glow ${r.kinds[2]}); worst ${r.worst.toFixed(2)} m² at ${r.at}`,
        ]);
      }
    }
    list.sort((a, b) => b[0] - a[0]);
    for (const l of list) rows.push(l[1]);
    rows.push(`${id}: ${n} props looked at, ${bad} with faces fighting`);
  }
  return rows;
}, only);
console.log(out.join('\n'));
if (errs.length) console.log('ERRORS\n' + errs.join('\n'));
await browser.close();
