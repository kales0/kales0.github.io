// What happens when the graphics card drops the game (a driver reset, the GPU process dying): node tools/context-loss.mjs <track> [quality]
// The car drives itself; the GL context is taken away for a second and given back (WEBGL_lose_context), as a browser does.
// Printed before, while lost, and after: is the picture changing, is the race still running; and anything thrown. → dist/context.png
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id = 'deeps', q = 'high'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
const errs = new Map(),
  note = (m) => errs.set(m, (errs.get(m) || 0) + 1);
page.on('pageerror', (e) => note((e.stack || e.message).slice(0, 900)));
page.on('console', (m) => (m.type() === 'error' || /Context/.test(m.text())) && note(m.type() + ': ' + m.text().slice(0, 500)));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=${q}&autostart=race&auto=1&sky=64x8&nodr`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.keyboard.press('Enter');
for (;;) {
  if ((await page.evaluate(() => window.__game.race.player.u)) > 110) break;
  await page.waitForTimeout(500);
}
const look = async (tag) => {
  const clip = { x: 120, y: 95, width: 240, height: 110 },
    a = await page.screenshot({ clip }),
    t0 = await page.evaluate(() => window.__game.race.time);
  await page.waitForTimeout(1500);
  const b = await page.screenshot({ clip }),
    t1 = await page.evaluate(() => window.__game.race.time);
  console.log(`${tag}: ${a.equals(b) ? 'PICTURE NOT CHANGING' : 'picture changing'}; race clock ${t1 > t0 ? 'running' : 'stopped'}`);
};
await look('before');
await page.evaluate(() => {
  const gl = window.__game.gfx.renderer.getContext();
  window.__lose = gl.getExtension('WEBGL_lose_context');
  window.__lose.loseContext();
});
await look('lost');
await page.evaluate(() => window.__lose.restoreContext());
await page.waitForTimeout(4000);
await look('given back');
await page.waitForTimeout(6000);
await look('ten seconds on');
await page.screenshot({ path: 'dist/context.png' });
for (const [m, n] of errs) console.log(`×${n}  ${m}`);
await browser.close();
