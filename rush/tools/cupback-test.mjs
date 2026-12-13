// Going back into a cup that has been looked at already: there must be NO loading screen, and one of its circuits must be behind
// its screen within a couple of seconds (the world that was showing when the cup was left is kept, whole: Previews._parkWorld).
//   node tools/cupback-test.mjs      cup A (loads), back, cup B (loads), back, cup A again, back, cup B again
import { chromium } from 'playwright';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const errs = [],
  bad = [];
page.on('pageerror', (e) => errs.push(e.message));
await page.goto('file://' + process.cwd() + '/dist/index.html#q=low&sky=128x16&nodr');
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(200);
await page.keyboard.press('Enter');
await page.waitForTimeout(400);
const snap = () =>
  page.evaluate(() => {
    const G = window.__game,
      U = G.ui;
    return {
      loader: U.screens.loading.el.classList.contains('show'),
      cup: U.cupOpen,
      show: G.trackId,
      pv: G.pendingPreview ? G.pendingPreview.track + ':' + G.pendingPreview.phase : '',
      aside: (G._parked || []).map((e) => e.id).join(','),
    };
  });
const choose = async (ci, again) => {
  const t0 = Date.now();
  const cup = await page.evaluate((ci) => {
    const U = window.__game.ui,
      c = window.__cups[ci];
    if (U.cupOpen) U.back();
    if (U.current !== U.screens.cups) U.openCups();
    U.h.prepareCup(c.id, () => U.openCup(c.id));
    return { id: c.id, tracks: c.tracks };
  }, ci);
  let sawLoader = false,
    opened = 0,
    shown = 0;
  for (;;) {
    const s = await snap(),
      t = (Date.now() - t0) / 1000;
    if (s.loader) sawLoader = true;
    if (s.cup && !s.loader && !opened) opened = t;
    if (opened && !s.pv && cup.tracks.includes(s.show)) {
      shown = t;
      console.log(
        `${cup.id}${again ? ' AGAIN' : ''}: ${sawLoader ? 'loading screen' : 'no loading screen'}, open after ${opened.toFixed(1)} s, showing ${s.show} after ${shown.toFixed(1)} s; put aside: ${s.aside || 'none'}`,
      );
      break;
    }
    if (t > 240) {
      bad.push(cup.id + ' never settled: ' + JSON.stringify(s));
      break;
    }
    await page.waitForTimeout(80);
  }
  if (again && sawLoader) bad.push(cup.id + ': a loading screen on going back into it');
  if (again && shown > 4) bad.push(cup.id + `: its circuit took ${shown.toFixed(1)} s to show`);
  await page.waitForTimeout(600);
};
await choose(0, false);
await choose(1, false);
await choose(0, true);
await choose(1, true);
await choose(0, true);
await page.waitForTimeout(1500);
await page.screenshot({ path: 'dist/cupback.png' }); // (the circuit that came back, to look at: its sky and its water's reflections came back with it)
console.log((bad.length ? 'FAILED: ' + bad.join('; ') : 'ok') + ' | ' + (errs.length ? errs.slice(0, 3).join(' | ') : 'no errors'));
await browser.close();
process.exit(bad.length || errs.length ? 1 : 0);
