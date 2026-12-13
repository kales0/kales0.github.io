// QUALITY CHANGED AND CHANGED BACK: does everything still look as it did? A still low over the road as the circuit loads
// (High), another after High → Medium → High, side by side → dist/tour.png (the owner, 12 December: "switch it to medium
// manually, then back to high.. the road texture breaks").   node tools/quality-flip.mjs [track=solstice] [sample=40]
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { writeFileSync } from 'node:fs';
const [, , id = 'solstice', at = '40'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const logs = [];
page.on('pageerror', (e) => logs.push(e.message));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=high&autostart=race&auto=1&sky=256x24&nodr&tod=noon`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(3000);
await page.addStyleTag({ content: '#hud, .hud, #announce, #feed, #ui { display: none !important; }' });
await page.evaluate((at) => {
  const t = window.__game.world.track,
    k = +at,
    p = [t.pos[k * 3], t.pos[k * 3 + 1], t.pos[k * 3 + 2]],
    f = [t.tan[k * 3], t.tan[k * 3 + 1], t.tan[k * 3 + 2]],
    r = [t.rgt[k * 3], t.rgt[k * 3 + 1], t.rgt[k * 3 + 2]];
  window.__cam = { pos: [p[0] + r[0] * 3, p[1] + 0.9, p[2] + r[2] * 3], look: [p[0] + f[0] * 30 + r[0] * 3, p[1] - 1.5, p[2] + f[2] * 30 + r[2] * 3], fov: 60 };
}, at);
await page.waitForTimeout(2000);
const shots = [await page.screenshot({ type: 'jpeg', quality: 88 })];
for (const q of (process.env.TIERS || 'medium,high').split(',')) {
  await page.evaluate((q) => window.__game.settings.set('quality', q), q);
  // (until the game has taken it up and faded back in)
  for (let i = 0; i < 60; i++) {
    await page.waitForTimeout(500);
    if (await page.evaluate((q) => window.__game.appliedQuality === q && !window.__game.pendingQuality, q)) break;
  }
  await page.waitForTimeout(2500);
  logs.push('now ' + (await page.evaluate(() => window.__game.appliedQuality + ' shadows ' + window.__game.gfx.q.shadows)));
}
shots.push(await page.screenshot({ type: 'jpeg', quality: 88 }));
const sheet = await browser.newPage({ viewport: { width: 1920, height: 540 } });
await sheet.setContent(
  `<body style="margin:0;background:#000;font-size:0">${shots.map((b) => `<img width="960" height="540" src="data:image/jpeg;base64,${b.toString('base64')}">`).join('')}</body>`,
);
await sheet.screenshot({ path: 'dist/tour.png' });
void writeFileSync;
console.log(logs.join('\n') || 'no errors');
await browser.close();
