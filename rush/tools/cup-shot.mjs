// The cup screen's backdrop previews: each round is built in the background and swapped in when ready.
// Reports the size of the background work slices, frame times while building, and memory across swaps.
//   node tools/cup-shot.mjs [quality, default low] [circuits to wait for in turn, default frostbite,cinder,starfall,solstice,frostbite]   → dist/cup-b.png
// (it opens the Crossroads Cup's screen, whatever is named)
import { chromium } from 'playwright';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 800, height: 450 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errs.push(m.text());
  else if (m.text().startsWith('NEWPROG')) console.log('   ' + m.text());
});
await page.goto('file://' + process.cwd() + '/dist/index.html#q=' + (process.argv[2] || 'low') + '&sky=128x16&nodr');
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
const mem = () =>
  page.evaluate(() => {
    const m = window.__game.gfx.renderer.info.memory;
    return m.geometries + ' geometries, ' + m.textures + ' textures';
  });
const st = () =>
  page.evaluate(() => {
    const g = window.__game,
      pv = g.pendingPreview;
    return g.trackId + ' ' + g.state + ' ' + (pv ? pv.phase : 'idle');
  });
await page.evaluate(() => {
  window.__game._begin();
  window.__loadLog = [];
  window.__loadSlow = [];
  window.__pvLog = {};
  window.__ft = [];
  let last = performance.now();
  const tick = (n) => {
    window.__ft.push([Math.round(n - last), window.__game.pendingPreview ? window.__game.pendingPreview.phase : -1]);
    last = n;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  window.__game.ui.openCup('crossroads-cup');
});
console.log('opened:', await st(), '|', await mem());
for (const want of (process.argv[3] || 'frostbite,cinder,starfall,solstice,frostbite').split(',')) {
  const t0 = Date.now();
  for (let i = 0; i < 400 && !(await st()).startsWith(want + ' '); i++) await page.waitForTimeout(250);
  if (!(await st()).startsWith(want + ' ')) {
    console.log('TIMED OUT waiting for ' + want);
    break;
  }
  console.log('   single steps over 5 ms: ' + (await page.evaluate(() => window.__loadSlow.splice(0).join(', '))));
  const r = await page.evaluate(() => {
    const L = (window.__pvLog.build || []).slice(),
      F = window.__ft.splice(0);
    const med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1] || 0;
    const idle = F.filter((f) => f[1] === -1 || f[1] === 'ready').map((f) => f[0]),
      build = F.filter((f) => ['start', 'build', 'compile', 'link', 'upload'].includes(f[1])).map((f) => f[0]),
      swap = F.filter((f) => ['dim', 'swap', 'settle'].includes(f[1])).map((f) => f[0]);
    const P = window.__pvLog;
    window.__pvLog = {};
    const ph = Object.keys(P)
      .map((k) => `${k} ${P[k].length}× max ${Math.max(...P[k])}`)
      .join(', ');
    return `per-frame cost by phase (ms): ${ph} | idle slices ${L.length}, longest ${Math.max(0, ...L)} ms, over 8 ms: ${L.filter((x) => x > 8).length}, over 16 ms: ${L.filter((x) => x > 16).length} | frame ms idle ${med(idle)}, building ${med(build)} (worst ${Math.max(0, ...build)}), swap frames ${swap.length} (worst ${Math.max(0, ...swap)})`;
  });
  console.log(
    `→ ${await st()} after ${((Date.now() - t0) / 1000).toFixed(1)} s | ring on ${await page.evaluate(() => {
      const r = document.querySelector('.round.previewing');
      return r ? +r.dataset.i + 1 : 'none';
    })} | ${r} | ${await mem()}`,
  );
}
await page.screenshot({ path: 'dist/cup-b.png' });
// leave while one is building: it should be thrown away
await page.waitForTimeout(1500);
console.log('building:', await st());
await page.evaluate(() => window.__game.ui.back());
await page.waitForTimeout(600);
console.log('after Back:', await st(), '|', await mem());
// and start the cup while one is building
await page.evaluate(() => window.__game.ui.openCup('crossroads-cup'));
await page.waitForTimeout(1500);
await page.evaluate(() => window.__game.startCup('crossroads-cup'));
for (let i = 0; i < 200 && !/solstice race/.test(await st()); i++) await page.waitForTimeout(500);
console.log('start during a build:', await st());
console.log(errs.slice(0, 5).join('\n') || 'no errors');
await browser.close();
