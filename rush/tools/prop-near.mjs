// Where instances of one prop stand relative to the road: node tools/prop-near.mjs <track> <prop>
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id, prop] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
const logs = [];
page.on('pageerror', (e) => logs.push(e.message));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=high&sky=256x24&nodr`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.evaluate(() => {
  window.__far = 5000;
});
console.log(
  JSON.stringify(
    await page.evaluate((prop) => {
      const g = window.__game,
        t = g.track,
        S = g.world.scenery,
        n = t.count;
      let total = 0;
      const near = [];
      for (const B of S.sc.batches.values()) {
        if (B.prop !== prop) continue;
        const m = B.mats;
        for (let i = 0; i < m.length; i += 16) {
          total++;
          const x = m[i + 12],
            y = m[i + 13],
            z = m[i + 14];
          let bd = 1e9,
            bu = 0;
          for (let u = 0; u < n; u += 3) {
            const k = u * 3,
              d = (t.pos[k] - x) ** 2 + (t.pos[k + 2] - z) ** 2;
            if (d < bd) {
              bd = d;
              bu = u;
            }
          }
          if (bd < (window.__far || 45) ** 2) near.push([bu, Math.round(Math.sqrt(bd)), Math.round(y - t.pos[bu * 3 + 1])]);
        }
      }
      return { total, nearCount: near.length, sample: near.slice(0, 14), quality: S.density };
    }, prop),
  ),
  logs.join('|'),
);
await browser.close();
