// What lava is heard from where the car is, and from how far? For `secs` seconds from sample `from` (0: on the grid, from
// the moment the race loads), every eruption and splash the game asks the audio for: metres away and volume given.
//   node tools/lava-heard.mjs <track> <from sample> <secs>
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id = 'deeps', from = '0', secs = '10'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=low&autostart=race&auto=1&sky=128x16&nodr`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.keyboard.press('Enter');
await page.evaluate(() => {
  const g = window.__game,
    a = g.audio;
  window.__heard = [];
  window.__on = false;
  for (const fn of ['eruption', 'lavaSplash']) {
    const was = a[fn].bind(a);
    a[fn] = (v, pan, size, d) => {
      if (window.__on) window.__heard.push([fn === 'eruption' ? 'E' : 'S', Math.round(d == null ? -1 : d), +v.toFixed(2), +size.toFixed(2)]);
      return was(v, pan, size, d);
    };
  }
});
if (+from)
  for (;;) {
    const u = await page.evaluate(() => window.__game.race.player.u % window.__game.world.track.count);
    if (u >= +from && u < +from + 400) break;
    await page.waitForTimeout(400);
  }
await page.evaluate(() => (window.__on = true));
await page.waitForTimeout(+secs * 1000);
const h = await page.evaluate(() => window.__heard);
console.log(h.length + ' heard: ' + h.map((r) => r.join('/')).join(' '));
await browser.close();
