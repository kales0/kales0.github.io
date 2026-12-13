// Choosing a cup: a loading screen while its unloaded circuits are loaded and its first circuit is put behind the menu; the cup's screen opens
// already showing one of ITS circuits; the other worlds wait while it is open; a click on a round shows that circuit at once.   node tools/cupwarm-test.mjs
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
      U = G.ui,
      b = G._bgWarm;
    return {
      loader: U.screens.loading.el.classList.contains('show'),
      label: U.loadLabel.textContent + ' ' + U.loadBar.style.width,
      cup: U.cupOpen,
      show: G.trackId,
      pv: G.pendingPreview ? G.pendingPreview.track + ':' + G.pendingPreview.phase : '',
      hold: !!(b && b.hold),
      left: b ? b.ids.filter((x) => !b.done.has(x)).join(',') : '',
      fade: +G.fade.toFixed(2),
    };
  });
const choose = async (ci, shot) => {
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
    last = '';
  for (;;) {
    const s = await snap();
    if (s.loader) {
      if (!sawLoader && shot) await page.screenshot({ path: 'dist/' + shot });
      sawLoader = true;
      if (s.cup) bad.push('the cup screen was open under the loader');
    }
    const line = (s.loader ? 'loading: ' + s.label : 'open') + (s.pv ? ' [' + s.pv + ']' : '');
    if (line.replace(/\d+%/, '') !== last) {
      console.log('   ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s ' + line);
      last = line.replace(/\d+%/, '');
    }
    if (s.cup && !s.loader) {
      console.log(
        `${cup.id}: ${sawLoader ? 'loader for ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s' : 'opened at once'}, showing ${s.show}, others held ${s.hold}, still to warm: ${s.left || 'none'}`,
      );
      if (!cup.tracks.includes(s.show)) bad.push(cup.id + ' opened showing ' + s.show);
      if (s.left && !s.hold) bad.push('other worlds not held');
      for (const t of cup.tracks) if (s.left.split(',').includes(t)) bad.push(t + ' not loaded when the cup opened');
      return cup;
    }
    if (Date.now() - t0 > 150000) {
      bad.push('timed out choosing ' + cup.id);
      return cup;
    }
    await page.waitForTimeout(500);
  }
};
const c0 = await choose(0, 'cupload.png');
{
  const now = (await snap()).show,
    ri = c0.tracks.findIndex((t, i) => i >= 1 && t !== now),
    t0 = Date.now(),
    want = c0.tracks[ri];
  await page.locator('.round').nth(ri).click();
  let s; // (a round that is not the one already showing: which circuit the game starts on is random) await page.waitForTimeout(700); { const f = await page.evaluate(() => [window.__game.fadeTarget, +window.__game.fade.toFixed(2)]); console.log(`   0.7 s after the click: fading to ${f[0]}, picture at ${f[1]}`); if (f[0] !== 0) bad.push('the picture did not start to go dark on the click'); }
  for (;;) {
    s = await snap();
    if (s.show === want && !s.pv) break;
    if (Date.now() - t0 > 90000) {
      bad.push('click on a round never arrived: ' + JSON.stringify(s));
      break;
    }
    await page.waitForTimeout(400);
  }
  console.log(
    `click on round ${ri + 1} (${want}): showing after ${((Date.now() - t0) / 1000).toFixed(0) + ' s'}, ring on ${await page.evaluate(() => [...document.querySelectorAll('.round')].findIndex((r) => r.classList.contains('previewing')) + 1)}`,
  );
}
await choose(1, 'cupload2.png');
await page.evaluate(() => window.__game.ui.back());
await page.waitForTimeout(1500);
{
  const s = await snap();
  if (s.hold) bad.push('still held after leaving');
  console.log('left: held ' + s.hold);
}
console.log((bad.length ? 'FAILED: ' + [...new Set(bad)].join(' | ') : 'ok') + ' | ' + (errs.length ? errs.slice(0, 3).join(' | ') : 'no errors'));
await browser.close();
