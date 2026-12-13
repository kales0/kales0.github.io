// The free camera (Shift+Alt+C), as the player gets it: node tools/freecam-shot.mjs <track> "x,y,z,yaw,pitch" ["x,y,z,yaw,pitch" …]  → dist/tour.png (one above another)
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { writeFileSync } from 'node:fs';
const [, , id, ...views] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const logs = [];
page.on('pageerror', (e) => logs.push(e.message));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=high&autostart=race&auto=1&sky=256x24&nodr${process.env.HASH || ''}`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(6000);
await page.keyboard.down('Shift');
await page.keyboard.down('Alt');
await page.keyboard.press('KeyC');
await page.keyboard.up('Alt');
await page.keyboard.up('Shift');
const shots = [];
for (const v of views) {
  if (v.startsWith('js:')) {
    await page.evaluate(v.slice(3));
    continue;
  } // ("js:…" between views: run that in the page, to change something for the views after it)
  const [x, y, z, yaw, pitch] = v.split(',').map(Number);
  await page.evaluate(
    ([x, y, z, yaw, pitch]) => {
      const f = window.__game.free;
      if (f) {
        f.pos.set(x, y, z);
        f.yaw = yaw;
        f.pitch = pitch;
      }
    },
    [x, y, z, yaw, pitch],
  );
  await page.waitForTimeout(2500);
  shots.push(await page.screenshot());
}
const on = await page.evaluate(() => !!window.__game.free);
await page.setContent(
  `<body style="margin:0;background:#000">${shots.map((b) => `<img style="display:block;width:960px" src="data:image/png;base64,${b.toString('base64')}">`).join('')}</body>`,
);
await page.setViewportSize({ width: 960, height: 540 * shots.length });
writeFileSync('dist/tour.png', await page.screenshot({ fullPage: true }));
console.log('free ' + on + (logs.length ? ' | ' + logs.join(' | ') : ' | no errors'));
await browser.close();
