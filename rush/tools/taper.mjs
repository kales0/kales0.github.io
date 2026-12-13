// Does the avalanche let go before the chute ends?  node tools/taper.mjs
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
await page.goto('file://' + resolve('dist/index.html') + '#track=frostbite&q=low&autostart=race&auto=1&sky=128x16&nodr');
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(6000);
const end = await page.evaluate(() => {
  const g = window.__game,
    st = g.world.scenery._show.st.st;
  g.debugTeleport(2200, 90);
  return Math.round(st[st.length - 1].u * g.track.ds);
});
// (the front runs at 150 m/s: give it time to get there before jumping ahead of it)
await page.waitForTimeout(12500);
await page.evaluate((e) => window.__game.debugTeleport(e - 800, 100), end);
const out = ['chute ends at s=' + end];
for (let i = 0; i < 14; i++) {
  await page.waitForTimeout(1000);
  out.push(
    await page.evaluate((e) => {
      const g = window.__game,
        p = g.race.player,
        st = g.world.scenery._show.st;
      return 'to end ' + Math.round(e - (p.u % g.track.count) * g.track.ds) + ' m: white ' + (+st.white || 0).toFixed(2);
    }, end),
  );
}
console.log(out.join('\n'));
await browser.close();
