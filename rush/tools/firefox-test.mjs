// The game in FIREFOX (a stock one, driven over WebDriver BiDi by puppeteer-core): does it start, do the worker threads start, what
// does the graphics side offer, and how do the menu, a cup and a second visit to that cup go?
//   LIBGL_ALWAYS_SOFTWARE=1 xvfb-run -a -s '-screen 0 1280x800x24' node tools/firefox-test.mjs [q, default low]      (FIREFOX=/path/to/firefox if not the one below)
// (Firefox is not in the workspace by default. It was installed from conda-forge: micromamba create -p /opt/ff/env -c conda-forge firefox)
import puppeteer from 'puppeteer-core';
import { resolve } from 'node:path';
const [, , q = 'low'] = process.argv;
const exe = process.env.FIREFOX || '/opt/ff/env/bin/firefox';
const browser = await puppeteer.launch({
  browser: 'firefox',
  executablePath: exe,
  headless: !process.env.DISPLAY, // (with a display, even Xvfb's, it runs with a window: its headless mode has no graphics driver to draw 3D with here)
  protocolTimeout: 600000,
  extraPrefsFirefox: {
    'webgl.force-enabled': true,
    'webgl.disable-fail-if-major-performance-caveat': true,
    'gfx.webrender.software': true,
    'security.fileuri.strict_origin_policy': false,
  },
});
const page = await browser.newPage();
await page.setViewport({ width: 960, height: 540 });
const errs = [];
page.on('pageerror', (e) => errs.push(String(e.message || e).slice(0, 200)));
page.on('console', (m) => {
  if (m.type() === 'error' || /^\[jobs\]/.test(m.text())) errs.push(m.text().slice(0, 200));
});
const t0 = Date.now();
await page.goto('file://' + resolve('dist/index.html') + `#q=${q}&sky=128x16&nodr`);
let ready = false;
while (Date.now() - t0 < 300000) {
  ready = await page.evaluate(() => window.__ready === true).catch(() => false);
  if (ready) break;
  await new Promise((r) => setTimeout(r, 500));
}
console.log(`${(await browser.version()).trim()}: ${ready ? 'the game started in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s' : 'THE GAME DID NOT START'}`);
if (ready) {
  const info = await page.evaluate(() => {
    const G = window.__game,
      R = G.gfx.renderer,
      gl = R.getContext(),
      dbg = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      workers: window.__jobs.jobsMode(),
      parallelCompile: R.extensions.has('KHR_parallel_shader_compile'),
      quietCompile: G._quietCompile ? G._quietCompile() : null,
      renderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      showing: G.trackId,
    };
  });
  console.log(JSON.stringify(info));
  await page.keyboard.press('Enter');
  await new Promise((r) => setTimeout(r, 600));
  // the menu for five seconds: how long do frames take, and is anything being prepared behind it?
  const menu = await page.evaluate(
    () =>
      new Promise((res) => {
        const ft = [];
        let last = performance.now();
        const t0 = last;
        const f = () => {
          const n = performance.now();
          ft.push(n - last);
          last = n;
          if (n - t0 < 5000) requestAnimationFrame(f);
          else {
            ft.sort((a, b) => a - b);
            const G = window.__game;
            res({
              frames: ft.length,
              median: +ft[ft.length >> 1].toFixed(1),
              worst: +ft[ft.length - 1].toFixed(1),
              over50: ft.filter((x) => x > 50).length,
              warming: !!(G._bgWarm && G._bgWarm.gen),
              bgWarmDue: G._bgWarmDue ? G._bgWarmDue() : null,
            });
          }
        };
        requestAnimationFrame(f);
      }),
  );
  console.log('menu, 5 s: ' + JSON.stringify(menu));
  const snap = () =>
    page.evaluate(() => {
      const G = window.__game,
        U = G.ui;
      return { loader: U.screens.loading.el.classList.contains('show'), cup: U.cupOpen, show: G.trackId, pv: G.pendingPreview ? G.pendingPreview.phase : '' };
    });
  const choose = async (ci) => {
    const t = Date.now();
    const cup = await page.evaluate((ci) => {
      const U = window.__game.ui,
        c = window.__cups[ci];
      if (U.cupOpen) U.back();
      if (U.current !== U.screens.cups) U.openCups();
      U.h.prepareCup(c.id, () => U.openCup(c.id));
      return { id: c.id, tracks: c.tracks };
    }, ci);
    let saw = false;
    for (;;) {
      const s = await snap();
      if (s.loader) saw = true;
      if (s.cup && !s.loader && !s.pv && cup.tracks.includes(s.show))
        return `${cup.id}: ${saw ? 'loading screen' : 'no loading screen'}, showing ${s.show} after ${((Date.now() - t) / 1000).toFixed(1)} s`;
      if (Date.now() - t > 400000) return cup.id + ': never settled ' + JSON.stringify(s);
      await new Promise((r) => setTimeout(r, 150));
    }
  };
  console.log(await choose(0));
  console.log(await choose(1));
  console.log('again → ' + (await choose(0)));
  await page.screenshot({ path: 'dist/firefox.png' });
}
console.log(errs.length ? 'complaints: ' + [...new Set(errs)].slice(0, 6).join(' | ') : 'no errors');
await browser.close();
