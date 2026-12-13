// The garbage collector's pauses while the other circuits are prepared behind the menu: how many of each kind, how long, and the longest.
// A pause is the page stopped, whatever was running: this is the part of a long step that is not the game's own code.
//   node tools/gc-trace.mjs [q, default high]
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , q = 'high'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
await page.goto('file://' + resolve('dist/index.html') + `#track=solstice&q=${q}&sky=64x8&nodr`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(300);
await page.keyboard.press('Enter');
await page.waitForTimeout(400);
const cdp = await page.context().newCDPSession(page);
const events = [];
cdp.on('Tracing.dataCollected', (e) => events.push(...e.value));
await cdp.send('Tracing.start', {
  traceConfig: { includedCategories: ['v8', 'v8.gc', 'devtools.timeline', 'disabled-by-default-v8.gc'], recordMode: 'recordAsMuchAsPossible' },
  transferMode: 'ReportEvents',
});
const sync = await page.evaluate(() => {
  console.timeStamp('gc-trace-sync');
  return performance.now();
});
await page.evaluate(() => {
  window.__warmLog = [];
  globalThis.__warmIdle = true;
  globalThis.__warmBudget = 60;
  window.__game._bgWarm.at = 0;
});
const t0 = Date.now();
while (await page.evaluate(() => !!window.__game._bgWarm)) {
  if (Date.now() - t0 > 400000) {
    console.log('did not finish in time');
    break;
  }
  await page.waitForTimeout(1000);
}
const heap = await page.evaluate(() => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 0));
await new Promise((res) => {
  cdp.once('Tracing.tracingComplete', res);
  cdp.send('Tracing.end');
});
const wlog = await page.evaluate(() => window.__warmLog || []);
// Whose pause? The page's own thread is the one that matters: a worker thread stopping to collect holds nothing up. The page's
// thread is the one the mark at the start was made on, and that mark also ties the trace's clock to the page's.
const mark = events.find((e) => e.name === 'TimeStamp' && e.args && e.args.data && e.args.data.message === 'gc-trace-sync'),
  off = mark ? sync - mark.ts / 1000 : null,
  onPage = (e) => !mark || (e.pid === mark.pid && e.tid === mark.tid),
  GC = /^(MinorGC|MajorGC)$/,
  PARTS = /^(V8\.GC_SCAVENGER|V8\.GC_MARK_COMPACTOR|V8\.GCFinalizeMC|V8\.GCIncrementalMarking|V8\.GC_TIME_TO_SAFEPOINT)$/;
const kinds = new Map();
for (const e of events) {
  if (e.ph !== 'X' || !(GC.test(e.name) || (PARTS.test(e.name) && onPage(e)))) continue;
  const name = (onPage(e) ? '' : '(on a worker thread) ') + e.name,
    k = kinds.get(name) || { n: 0, sum: 0, max: 0, over5: 0, page: onPage(e) },
    ms = e.dur / 1000;
  k.n++;
  k.sum += ms;
  if (ms > k.max) k.max = ms;
  if (ms > 5) k.over5++;
  kinds.set(name, k);
}
console.log(`preparing the other circuits took ${Math.round((Date.now() - t0) / 1000)} s; the page's JS heap ended at ${heap} MB.`);
console.log("The collector's pauses on the page's own thread (a worker thread's hold nothing up, and are listed after):");
for (const [k, v] of [...kinds].sort((a, b) => b[1].page - a[1].page || b[1].sum - a[1].sum))
  console.log(
    `  ${k.padEnd(40)} ×${String(v.n).padStart(5)}   ${String(Math.round(v.sum)).padStart(6)} ms in all   longest ${v.max.toFixed(1)} ms   over 5 ms: ${v.over5}`,
  );
console.log("the ten longest on the page's own thread, and what was being built when each fell:");
for (const e of events
  .filter((e) => e.ph === 'X' && onPage(e) && GC.test(e.name))
  .sort((a, b) => b.dur - a.dur)
  .slice(0, 10)) {
  const t = off === null ? null : e.ts / 1000 + off,
    d = e.dur / 1000,
    step = t === null ? null : wlog.find((w) => w[3] >= t && w[3] - w[0] <= t + d + 1),
    a = e.args || {};
  console.log(
    `  ${d.toFixed(1).padStart(5)} ms ${e.name}  heap ${a.usedHeapSizeBefore ? Math.round(a.usedHeapSizeBefore / 1048576) + ' → ' + Math.round(a.usedHeapSizeAfter / 1048576) + ' MB' : '?'}  ${a.type || ''}  during ${step ? step[1] + ' / ' + step[2] : 'no step over 3 ms'}`,
  );
}
// what a full collection's pause is made of (the parts of the longest one on the page's thread)
{
  const big = events.filter((e) => e.ph === 'X' && onPage(e) && e.name === 'MajorGC').sort((a, b) => b.dur - a.dur)[0];
  if (big) {
    const parts = events
      .filter((e) => e.ph === 'X' && onPage(e) && e.ts >= big.ts && e.ts + e.dur <= big.ts + big.dur && /^V8\.GC_/.test(e.name) && e.dur > 300)
      .sort((a, b) => b.dur - a.dur)
      .slice(0, 12);
    console.log(
      `the longest full collection (${(big.dur / 1000).toFixed(1)} ms) was: ` +
        parts.map((e) => e.name.replace('V8.GC_', '') + ' ' + (e.dur / 1000).toFixed(1)).join(', '),
    );
  }
}
await browser.close();
