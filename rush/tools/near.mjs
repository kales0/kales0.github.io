// What is standing near a place on the road?  node tools/near.mjs <track> <sample> [radius=150]
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id, at, rad = '150'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=high&sky=128x16&nodr`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
console.log(
  await page.evaluate(
    ([at, rad]) => {
      const g = window.__game,
        T = g.track,
        S = g.world.scenery,
        q = at * 3,
        p = [T.pos[q], T.pos[q + 1], T.pos[q + 2]],
        out = {};
      for (const b of S.sc.batches.values())
        for (let i = 0; i < b.mats.length; i += 16) {
          const dx = b.mats[i + 12] - p[0],
            dz = b.mats[i + 14] - p[2];
          if (dx * dx + dz * dz > rad * rad) continue;
          const sc = Math.hypot(b.mats[i + 4], b.mats[i + 5], b.mats[i + 6]),
            r = out[b.prop] || (out[b.prop] = { n: 0, big: 0 });
          r.n++;
          r.big = Math.max(r.big, +sc.toFixed(1));
        }
      return Object.entries(out)
        .map(([k, v]) => k + ' ×' + v.n + ' (scale up to ' + v.big + ')')
        .join('\n');
    },
    [+at, +rad],
  ),
);
await browser.close();
