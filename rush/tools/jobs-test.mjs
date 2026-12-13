// The worker threads: are there any here, and does each job give exactly what the same job gives on the main thread?   node tools/jobs-test.mjs
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
await page.goto('file://' + resolve('dist/index.html') + '#track=rapids&q=low&sky=64x8&nodr');
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(300);
const r = await page.evaluate(async () => {
  const J = window.__jobs,
    G = window.__game,
    out = [J.jobsMode()];
  // the road: painted here, and painted on a worker; the worker's comes back upside down on purpose (see jobs/index.js), so it is turned back to compare
  const th = G.world.trackMesh.look,
    t0 = performance.now(),
    here = J.jobHandlers.roadPaint({ th }, false).result,
    t1 = performance.now(),
    there = await J.runJob('roadPaint', { th }),
    t2 = performance.now();
  for (const k of ['alb', 'rgh', 'nrm']) {
    const S = here[k].width,
      a = here[k].getContext('2d').getImageData(0, 0, S, S).data,
      c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    g.translate(0, S);
    g.scale(1, -1);
    g.drawImage(there[k], 0, 0);
    const b = g.getImageData(0, 0, S, S).data;
    let diff = 0,
      worst = 0;
    for (let i = 0; i < a.length; i++) {
      const d = Math.abs(a[i] - b[i]);
      if (d) {
        diff++;
        if (d > worst) worst = d;
      }
    }
    out.push(`road ${k}: ${diff ? diff + ' values differ, by at most ' + worst : 'identical'}`);
  }
  out.push(`road paint: ${Math.round(t1 - t0)} ms here, ${Math.round(t2 - t1)} ms round trip to a worker (none of it on the main thread)`);
  // the cutting: one prop's copies, here and there
  const S0 = G.world.scenery,
    geos = [],
    items = [];
  for (const b of S0.sc.batches.values()) {
    const g = S0.sc.props[b.prop].solid;
    if (!g || !g.attributes.position || b.mats.length < 16) continue;
    const gi = geos.length;
    geos.push({ A: g.attributes.position.array, I: g.index ? g.index.array : null });
    for (let o = 0; o < Math.min(b.mats.length, 16 * 40); o += 16) {
      items.push(gi, b.mats[o + 13] + 0.3);
      for (let e = 0; e < 16; e++) items.push(b.mats[o + e]);
    }
    if (geos.length > 60) break;
  }
  const payload = { geos, items: new Float64Array(items) },
    c0 = performance.now(),
    A = J.jobHandlers.contactCut(payload, false).result,
    c1 = performance.now(),
    B = await J.runJob('contactCut', payload),
    c2 = performance.now();
  let same = A.length === B.length;
  for (let i = 0; same && i < A.length; i++) if (A[i] !== B[i]) same = false;
  out.push(
    `cutting ${items.length / 18} copies of ${geos.length} props: ${same ? 'identical' : 'DIFFERENT'} (${A.length} numbers); ${Math.round(c1 - c0)} ms here, ${Math.round(c2 - c1)} ms round trip`,
  );
  // the road survey: here and there
  {
    const pl = { id: 'rapids', cell: 16, margin: 900, strict: true, mask: null, follow: [9, 3] },
      o0 = performance.now(),
      A = J.jobHandlers.occupancy(pl, false).result,
      o1 = performance.now(),
      B = await J.runJob('occupancy', pl),
      o2 = performance.now();
    let same = true,
      n = 0;
    const cmp = (x, y) => {
      if (x && x.length !== undefined && typeof x !== 'string') {
        if (!y || x.length !== y.length) {
          same = false;
          return;
        }
        for (let i = 0; i < x.length; i++) {
          n++;
          if (!(x[i] === y[i] || (x[i] !== x[i] && y[i] !== y[i]))) {
            same = false;
            return;
          }
        }
      } else if (x && typeof x === 'object') {
        for (const k of Object.keys(x)) cmp(x[k], y && y[k]);
      } else if (x !== y) same = false;
    };
    cmp(A, B);
    out.push(`road survey: ${same ? 'identical' : 'DIFFERENT'} (${n} numbers); ${Math.round(o1 - o0)} ms here, ${Math.round(o2 - o1)} ms round trip`);
  }
  // every circuit's road: made here, and made on a worker and brought back as data. Every number, array, Map and name must be the
  // same, the routes must point back at their circuit, and the functions a road carries must give the same answers
  for (const id of window.__tracks) {
    const t0 = performance.now(),
      A = window.__road.makeTrack(id),
      t1 = performance.now(),
      data = await J.runJob('track', { id }),
      t2 = performance.now(),
      B = window.__road.reviveTrack(data),
      t3 = performance.now();
    let n = 0;
    const bad = [],
      seen = new Map();
    const cmp = (x, y, at) => {
      if (bad.length > 4) return;
      if (typeof x === 'function') {
        if (typeof y !== 'function') return bad.push(at + ' is not a function');
        for (const v of [-3, 0, 0.5, 1, 7.25, 40, 333.3, 1200, 99999]) {
          n++;
          if (!Object.is(x(v), y(v))) return bad.push(`${at}(${v}): ${x(v)} against ${y(v)}`);
        }
        return;
      }
      if (x === null || typeof x !== 'object') {
        n++;
        if (!Object.is(x, y)) bad.push(`${at}: ${x} against ${y}`);
        return;
      }
      if (!y || typeof y !== 'object') return bad.push(at + ' is missing');
      if (seen.has(x)) {
        if (seen.get(x) !== y) bad.push(at + ': shared there, not shared here');
        return;
      }
      seen.set(x, y);
      if (Object.getPrototypeOf(x) !== Object.getPrototypeOf(y)) return bad.push(at + ': a different kind of thing');
      if (ArrayBuffer.isView(x)) {
        if (x.length !== y.length) return bad.push(at + ': length');
        for (let i = 0; i < x.length; i++) {
          n++;
          if (!Object.is(x[i], y[i])) return bad.push(`${at}[${i}]: ${x[i]} against ${y[i]}`);
        }
        return;
      }
      if (x instanceof Map) {
        if (x.size !== y.size) return bad.push(at + ': size');
        for (const [k, v] of x) cmp(v, y.get(k), `${at}.get(${k})`);
        return;
      }
      const kx = Object.keys(x),
        ky = Object.keys(y);
      if (kx.join() !== ky.join())
        return bad.push(`${at}: its properties, or their order (${kx.filter((k) => !ky.includes(k))} | ${ky.filter((k) => !kx.includes(k))})`);
      for (const k of kx) cmp(x[k], y[k], at + '.' + k);
    };
    cmp(A, B, id);
    out.push(
      `road ${id}: ${bad.length ? 'DIFFERENT: ' + bad.join('; ') : 'identical'} (${n} values, ${A.routes.length} routes); ${Math.round(t1 - t0)} ms here, ${Math.round(t2 - t1)} ms on a worker, ${(t3 - t2).toFixed(1)} ms to take delivery`,
    );
  }
  return out;
});
console.log(r.join('\n'));
// (the workers run the game's own script: if a module touches the page as it loads, they cannot start, and that fails this test)
const noWorkers = !/^workers/.test(r[0] || '');
if (noWorkers) console.log('NO WORKER THREADS: the game script did not start in a worker (does some module use `document` or `window` as it loads?)');
console.log((noWorkers || r.some((l) => /differ|DIFFERENT/.test(l)) ? 'FAILED' : 'ok') + ' | ' + (errs.length ? errs.join(' | ') : 'no errors'));
await browser.close();
