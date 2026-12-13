// How many of the lava's sounds are asked for, and how many are played, on a stretch of the lap?
//   node tools/lava-sound-test.mjs <track> <from sample> <seconds>
// The car drives itself from the grid; counting starts when it passes <from sample>. Printed: eruptions and splashes asked for
// by the game (Game.js `b.erupt`, `b.splash`), how many of each the audio played (was ready, had room), and the loudest of each.
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id = 'deeps', from = '1400', secs = '10'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
const logs = [];
page.on('pageerror', (e) => logs.push(e.message));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=low&autostart=race&auto=1&sky=128x16&nodr`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.keyboard.press('Enter');
await page.evaluate(() => {
  const a = window.__game.audio,
    c = (window.__lava = { on: false, erupt: 0, splash: 0, eruptPlayed: 0, splashPlayed: 0, eruptMax: 0, splashMax: 0, ready: false, nodes: 0 });
  for (const [fn, key] of [
    ['eruption', 'erupt'],
    ['lavaSplash', 'splash'],
  ]) {
    const was = a[fn].bind(a);
    a[fn] = (v, pan, size, d) => {
      const ok = was(v, pan, size, d);
      if (c.on) {
        c[key]++;
        c[key + 'Max'] = Math.max(c[key + 'Max'], v);
        if (ok) c[key + 'Played']++;
        else (c[key + 'Lost'] || (c[key + 'Lost'] = [])).push(+v.toFixed(2)); // (the volume of each one not played: they should be the faint ones)
        c.most = Math.max(c.most || 0, a._lavaLive ? a._lavaLive[0].length + a._lavaLive[1].length : 0);
      }
      return ok;
    };
  }
});
for (;;) {
  const u = await page.evaluate(() => window.__game.race.player.u % window.__game.world.track.count);
  if (u >= +from && u < +from + 400) break;
  await page.waitForTimeout(400);
}
await page.evaluate(() => (window.__lava.on = true));
await page.waitForTimeout(+secs * 1000);
console.log(JSON.stringify(await page.evaluate(() => window.__lava)));
console.log(logs.join('|') || 'no errors');
await browser.close();
