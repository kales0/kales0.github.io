// PUFFS, SEEN: a row of the show effects' cloud shapes let off in front of a fixed camera, to look at their outlines
// (render: world/ShowTools.js FX_FRAG). node tools/puff-shot.mjs [track=deeps] [row=11] → dist/tour.png
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id = 'deeps', row = '11'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const logs = [];
page.on('pageerror', (e) => logs.push(e.message));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=high&autostart=race&auto=1&sky=256x24&nodr`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(3000);
await page.addStyleTag({ content: '#hud, .hud, #announce, #feed, #ui { display: none !important; }' });
const info = await page.evaluate((row) => {
  const G = window.__game,
    t = G.world.track,
    k = 40,
    p = [t.pos[k * 3], t.pos[k * 3 + 1], t.pos[k * 3 + 2]],
    f = [t.tan[k * 3], t.tan[k * 3 + 1], t.tan[k * 3 + 2]],
    r = [t.rgt[k * 3], t.rgt[k * 3 + 1], t.rgt[k * 3 + 2]];
  window.__cam = { pos: [p[0], p[1] + 6, p[2]], look: [p[0] + f[0] * 40, p[1] + 6, p[2] + f[2] * 40], fov: 60 };
  const sh = G.world.scenery._show;
  if (!sh) return 'no show';
  let n = 0;
  // (shape 0: puff; 4: powder), sizes like the Deeps' own bursts, lives long enough to photograph
  for (let i = -3; i <= 3; i++)
    for (const [shape, up] of [
      [0, 2],
      [4, 12],
    ]) {
      const x = p[0] + f[0] * 38 + r[0] * i * 9,
        z = p[2] + f[2] * 38 + r[2] * i * 9;
      sh.fx.emit(+row, shape, x, p[1] + up, z, 0, 0.5, 0, 6, 7, 10, 0, 0);
      n++;
    }
  return n + ' let off';
}, row);
await page.waitForTimeout(1500);
await page.screenshot({ path: 'dist/tour.png' });
console.log(info, logs.join('\n') || 'no errors');
await browser.close();
