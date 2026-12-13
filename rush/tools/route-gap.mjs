// How close does a route run to the main road?  node tools/route-gap.mjs <track> <route name>
// For points along the route: the distance from its centre line to the nearest main-road centre line, and the clear gap
// between the two kerbs (negative: the two roads overlap), with the height difference there.
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
await page.goto('file://' + resolve('dist/index.html') + `#track=${process.argv[2]}&q=low&sky=128x16&nodr`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
console.log(
  await page.evaluate((nm) => {
    const g = window.__game,
      t = g.track,
      r = t.routes.find((x) => x.name.includes(nm)),
      out = [r.name + ' count ' + r.count + ' uA ' + r.uA.toFixed(0) + ' uB ' + r.uB.toFixed(0)];
    let worst = 1e9;
    for (let k = 0; k < r.count; k += Math.max(1, Math.round(r.count / 30))) {
      const x = r.pos[k * 3],
        y = r.pos[k * 3 + 1],
        z = r.pos[k * 3 + 2];
      let best = 1e9,
        bi = 0;
      for (let i = Math.floor(r.uA) - 20; i <= r.uB + 20; i++) {
        const j = ((i % t.count) + t.count) % t.count,
          d = Math.hypot(t.pos[j * 3] - x, t.pos[j * 3 + 2] - z);
        if (d < best) {
          best = d;
          bi = j;
        }
      }
      const gap = best - t.halfWidth[bi] - r.halfWidth[k];
      worst = Math.min(worst, gap);
      out.push(k + ' d ' + best.toFixed(1) + ' gap ' + gap.toFixed(1) + ' dy ' + (y - t.pos[bi * 3 + 1]).toFixed(1) + ' hw ' + r.halfWidth[k].toFixed(1));
    }
    out.push('worst gap ' + worst.toFixed(1));
    return out.join('\n');
  }, process.argv[3]),
);
await browser.close();
