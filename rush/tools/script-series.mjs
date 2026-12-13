// The script's cost a frame THROUGH a race, 600 frames at a time: node tools/script-series.mjs <track>
// (Does a frame get dearer as the race goes on? Something that grows shows here as a rising line; a place that is dear shows
// as a bump at the same sample on each lap.) Everything running, nothing drawn, as tools/lap-test.mjs.
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id = 'rapids'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=low&autostart=race&auto=1&sky=64x8&nodr`, { timeout: 0 });
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(400);
await page.keyboard.press('Enter');
await page.waitForTimeout(600);
await page.evaluate(() => {
  const G = window.__game;
  window.__t = G.last || performance.now();
  window.requestAnimationFrame = () => 0;
  G.gfx.render = () => {};
  G.setTestDriver({ boost: true });
});
const out = [];
for (let k = 0; k < 60; k++) {
  const r = await page.evaluate(() => {
    const G = window.__game,
      N = G.race.track.count,
      t0 = performance.now();
    let i = 0;
    for (; i < 600 && G.race.state !== 'finished'; i++) G.frame((window.__t += 1000 / 60));
    return { ms: (performance.now() - t0) / Math.max(1, i), u: Math.round(((G.race.player.u % N) + N) % N), lap: G.race.player.lap, st: G.race.state, t: G.race.time, i };
  });
  if (r.i) out.push(`${r.ms.toFixed(2)}@${r.u}`);
  if (r.st === 'finished' || r.i < 600) {
    out.push(`(finished at ${r.t.toFixed(0)} s)`);
    // and after the flag: the frames while the result is up
    const a = await page.evaluate(() => {
      const G = window.__game,
        t0 = performance.now();
      for (let i = 0; i < 600; i++) G.frame((window.__t += 1000 / 60));
      return (performance.now() - t0) / 600;
    });
    out.push(`after the flag ${a.toFixed(2)}`);
    break;
  }
  await page.waitForTimeout(5);
}
console.log(`${id}: ms a frame @ sample, every 600 frames:\n  ` + out.join('  '));
await browser.close();
