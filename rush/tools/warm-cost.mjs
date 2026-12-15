// The background preparation of the other circuits, as it runs behind the menu: every single step that takes over 3 ms, by circuit and by what
// it was doing. A step cannot be interrupted, so anything over a frame's worth here is a stutter in the menu.   node tools/warm-cost.mjs [q] [limit ms, default 8] [why | alloc | survive] [function]
// With `why`, the browser's profiler runs throughout, and each kind of step over the limit is followed by where its worst case spent the time:
// the functions it was in, and the chain of calls down to the busiest of them. `alloc` in place of `why`: also where the memory was asked for;
// `survive`: only what outlived a minor collection; a function's name after any of the three: the lines of it the run spent longest on.
// With any of the three it opens the unminified build, which must be there: node tools/build.mjs src/main.js dist/dev.html --dev
// (It is run here with a large budget per frame so that it finishes quickly; the steps are the same steps.)
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , q = 'high', lim = '8', why = ''] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
await page.goto('file://' + resolve(why ? 'dist/dev.html' : 'dist/index.html') + `#track=solstice&q=${q}&sky=64x8&nodr`); // (with `why`: the unminified build, `node tools/build.mjs src/main.js dist/dev.html --dev`, so the profile has names)
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(300);
await page.keyboard.press('Enter');
await page.waitForTimeout(400);
// (the profiler's clock is not the page's: a function with a name of its own is run for 40 ms, and where it shows up in the profile ties the two together)
let cdp = null,
  sync = null;
if (why) {
  // (`alloc` in place of `why`: also where the memory was asked for, since every pause of the garbage collector is paid for by somebody's `new`)
  cdp = await page.context().newCDPSession(page);
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 150 });
  await cdp.send('Profiler.start');
  // (`survive`: only what outlived a minor collection. That is what makes a minor collection slow: it copies whatever is still alive.)
  if (why === 'alloc' || why === 'survive')
    await cdp.send('HeapProfiler.startSampling', {
      samplingInterval: why === 'survive' ? 2048 : 8192,
      includeObjectsCollectedByMajorGC: true,
      includeObjectsCollectedByMinorGC: why === 'alloc',
    });
  sync = await page.evaluate(() => {
    const f = new Function(
      'const t0 = performance.now(); let x = 0; while (performance.now() - t0 < 40) x += Math.sqrt(x + 1); return [t0, performance.now()];',
    );
    Object.defineProperty(f, 'name', { value: 'clockSyncMarker' });
    window.clockSyncMarker = f;
    return eval(
      '(function clockSyncMarker(){const t0 = performance.now(); let x = 0; while (performance.now() - t0 < 40) x += Math.sqrt(x + 1); return [t0, performance.now()];})()',
    );
  });
}
await page.evaluate(() => {
  window.__warmLog = [];
  globalThis.__jobLog = [];
  globalThis.__warmIdle = true;
  globalThis.__warmBudget = 60;
  window.__game._bgWarm.at = 0;
});
const t0 = Date.now();
while (await page.evaluate(() => !!window.__game._bgWarm)) {
  if (Date.now() - t0 > 500000) {
    console.log('did not finish in time');
    break;
  }
  await page.waitForTimeout(1000);
}
const log = await page.evaluate(() => window.__warmLog);
const heap = cdp && (why === 'alloc' || why === 'survive') ? (await cdp.send('HeapProfiler.stopSampling')).profile : null;
const prof = cdp ? (await cdp.send('Profiler.stop')).profile : null;
const gl = (w) => /^compile|to the card|prewarm|waiting/.test(w || ''),
  by = new Map();
for (const [ms, id, what, at] of log) {
  const k = (what || '?').replace(/#\d+$/, '').replace(/^compile .*/, 'compile');
  const e = by.get(k) || { n: 0, sum: 0, worst: 0, where: '', at: 0 };
  e.n++;
  e.sum += ms;
  if (ms > e.worst) {
    e.worst = ms;
    e.where = id;
    e.at = at;
  }
  by.set(k, e);
}
const rows = [...by].sort((a, b) => b[1].worst - a[1].worst),
  L = +lim;
console.log(`steps over 3 ms while preparing 7 circuits at ${q}: ${log.length}, ${Math.round(log.reduce((a, b) => a + b[0], 0))} ms in all. Over ${L} ms:`);
// the profile: every sample's time on the page's clock, and its stack
let samples = null;
if (prof) {
  const node = new Map(),
    parent = new Map();
  for (const n of prof.nodes) {
    node.set(n.id, n);
    for (const c of n.children || []) parent.set(c, n.id);
  }
  let t = prof.startTime;
  const ts = prof.samples.map((_, i) => (t += prof.timeDeltas[i]));
  const first = prof.samples.findIndex((id) => {
    for (let x = id; x; x = parent.get(x)) if (node.get(x).callFrame.functionName === 'clockSyncMarker') return true;
    return false;
  });
  if (first >= 0) {
    const off = sync[0] - ts[first] / 1000; // page ms = profile µs / 1000 + off
    const name = (n) =>
      (n.callFrame.functionName || '(anonymous)') +
      (n.callFrame.url && !/index\.html/.test(n.callFrame.url) ? '' : ':' + (n.callFrame.lineNumber + 1) + ':' + n.callFrame.columnNumber);
    samples = { ts: ts.map((x) => x / 1000 + off), ids: prof.samples, node, parent, name };
  }
}
const explain = (t0, ms) => {
  if (!samples) return [];
  const self = new Map(),
    chains = new Map();
  let n = 0;
  for (let i = 0; i < samples.ts.length; i++) {
    const t = samples.ts[i];
    if (t < t0 || t > t0 + ms) continue;
    n++;
    const leaf = samples.node.get(samples.ids[i]),
      nm = leaf.callFrame.functionName || '(anonymous)';
    self.set(nm, (self.get(nm) || 0) + 1);
    const ch = [];
    for (let x = samples.ids[i]; x; x = samples.parent.get(x)) {
      const f = samples.node.get(x).callFrame.functionName;
      if (f && f !== '(root)' && f !== '(program)') ch.push(f);
    }
    const key = ch.slice(0, 7).reverse().join(' > ');
    chains.set(key, (chains.get(key) || 0) + 1);
  }
  if (!n) return ['        (no samples in that window)'];
  const top = (m, k) =>
    [...m]
      .sort((a, b) => b[1] - a[1])
      .slice(0, k)
      .map(([a, c]) => `${Math.round((100 * c) / n)}% ${a}`);
  return ['        in: ' + top(self, 5).join(', '), ...top(chains, 2).map((c) => '        via ' + c)];
};
for (const [k, e] of rows)
  if (e.worst > L) {
    console.log(
      `  ${String(Math.round(e.worst)).padStart(4)} ms worst (${e.where})  ×${String(e.n).padStart(3)}  ${Math.round(e.sum)} ms in all   ${k}${gl(k) ? '   [graphics card]' : ''}`,
    );
    for (const l of explain(e.at, e.worst)) console.log(l.slice(0, 330));
  }
const over = rows.filter(([k, e]) => e.worst > L),
  js = over.filter(([k]) => !gl(k));
console.log(
  `${over.length} kinds of step over ${L} ms (${js.length} of them the game's own work, ${over.length - js.length} the graphics card's, which a software renderer greatly overstates)`,
);
if (heap) {
  const by = new Map();
  let all = 0;
  const walk = (n, chain) => {
    const nm = n.callFrame.functionName || '(anonymous)',
      ch = [...chain, nm];
    if (n.selfSize) {
      const key = ch.slice(-4).join(' > ');
      by.set(key, (by.get(key) || 0) + n.selfSize);
      all += n.selfSize;
    }
    for (const c of n.children || []) walk(c, ch);
  };
  walk(heap.head, []);
  console.log(`memory ${why === 'survive' ? 'that outlived a minor collection' : 'asked for'} during the whole run: ${Math.round(all / 1048576)} MB; by whom:`);
  for (const [k, v] of [...by].sort((a, b) => b[1] - a[1]).slice(0, 30)) console.log(`  ${(v / 1048576).toFixed(1).padStart(6)} MB  ${k}`);
}
// with `why <function>`: the lines of that function the whole run spent longest on (dist/dev.html line numbers, and the line itself)
const fnName = process.argv[5];
if (prof && fnName) {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync('dist/dev.html', 'utf8').split('\n'),
    lines = new Map();
  let all = 0;
  for (const n of prof.nodes)
    if (n.callFrame.functionName === fnName)
      for (const t of n.positionTicks || []) {
        lines.set(t.line, (lines.get(t.line) || 0) + t.ticks);
        all += t.ticks;
      }
  // (and everything done on its behalf: every sample with it anywhere in the stack)
  if (samples) {
    let incl = 0;
    for (let i = 0; i < samples.ids.length; i++)
      for (let x = samples.ids[i]; x; x = samples.parent.get(x))
        if (samples.node.get(x).callFrame.functionName === fnName) {
          incl++;
          break;
        }
    console.log(`${fnName}: ${Math.round(incl * 0.15)} ms in it and in what it calls, in the whole run`);
  }
  console.log(`${fnName}: ${Math.round(all * 0.15)} ms of its own in the whole run; its busiest lines:`);
  for (const [l, c] of [...lines].sort((a, b) => b[1] - a[1]).slice(0, 14))
    console.log(`  ${String(Math.round((100 * c) / all)).padStart(3)}%  ${l}: ${(src[l - 1] || '').trim().slice(0, 150)}`);
}
{
  const jl = await page.evaluate(() => globalThis.__jobLog || []),
    here = jl.filter((l) => /done here/.test(l));
  console.log(
    `worker jobs: ${jl.length - here.length} done on a worker thread, ${here.length} done on the page${here.length ? ' (' + here.slice(0, 6).join('; ') + ')' : ''}`,
  );
}
console.log(errs.length ? errs.slice(0, 3).join(' | ') : 'no errors');
await browser.close();
