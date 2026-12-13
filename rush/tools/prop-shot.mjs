// Look at instances of one prop: node tools/prop-shot.mjs <track> <prop> [dist=40] [count=4] → dist/tour.png
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id, prop, dist = '40', count = '4'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
const logs = [];
page.on('pageerror', (e) => logs.push(e.message));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=high&autostart=race&auto=1&sky=256x24&nodr`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(4000);
await page.addStyleTag({ content: '#hud, .hud, #announce, #feed { display: none !important; }' });
const shots = [];
for (let i = 0; i < +count; i++) {
  const ok = await page.evaluate(
    ([prop, d, i]) => {
      const S = window.__game.world.scenery;
      for (const B of S.sc.batches.values()) {
        if (B.prop !== prop) continue;
        const m = B.mats,
          n = m.length / 16,
          k = Math.floor((i * n) / 4) * 16,
          x = m[k + 12],
          y = m[k + 13],
          z = m[k + 14],
          s = Math.hypot(m[k], m[k + 1], m[k + 2]),
          a = i * 1.9 + 0.6;
        window.__cam = { pos: [x + Math.cos(a) * d * s, y + d * s * 0.45, z + Math.sin(a) * d * s], look: [x, y + d * s * 0.18, z], fov: 55, up: [0, 1, 0] };
        return true;
      }
      return false;
    },
    [prop, +dist, i],
  );
  if (!ok) {
    console.log('no such prop');
    break;
  }
  await page.waitForTimeout(1800);
  shots.push((await page.screenshot({ type: 'jpeg', quality: 82 })).toString('base64'));
}
const sheet = await browser.newPage({ viewport: { width: 1280, height: Math.ceil(shots.length / 2) * 360 } });
await sheet.setContent(
  '<body style="margin:0;display:flex;flex-wrap:wrap;background:#000">' +
    shots.map((b) => `<img width="640" height="360" src="data:image/jpeg;base64,${b}">`).join(''),
);
await sheet.screenshot({ path: 'dist/tour.png' });
console.log(logs.join('|') || 'no errors');
await browser.close();
