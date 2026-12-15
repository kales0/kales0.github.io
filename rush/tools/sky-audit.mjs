// Things that go UP from where they stand, with a road over them: node tools/sky-audit.mjs <track> "prop:radius,prop:radius" [quality=high]
// (a rocket on its pad under the road is set to launch through it). Lists each instance with road above it within radius.
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id, list = '', q = 'high'] = process.argv;
const want = list.split(',').map((s) => s.split(':'));
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=${q}&autostart=race&auto=1&sky=256x24&nodr`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
const out = await page.evaluate((want) => {
  const g = window.__game,
    S = g.world.scenery,
    res = [];
  for (const [name, rad] of want) {
    let n = 0, bad = 0;
    for (const b of S.sc.batches.values()) if (b.prop === name) for (let i = 0; i + 15 < b.mats.length; i += 16) {
      const x = b.mats[i + 12], y = b.mats[i + 13], z = b.mats[i + 14];
      if (Math.hypot(b.mats[i], b.mats[i + 1], b.mats[i + 2]) < 1e-4) continue;
      n++;
      const lo = S.occ.roadAbove(x, z, +rad);
      if (lo < Infinity && lo > y) { bad++; res.push(`${name} at ${x.toFixed(0)},${y.toFixed(0)},${z.toFixed(0)}: road ${(lo - y).toFixed(0)} m above`); }
    }
    res.push(`${name}: ${n} placed, ${bad} under road`);
  }
  if (!want.length || !want[0][0]) {
    // no list: every kind of prop with road straight over it, how many, and how far over the nearest
    const by = {};
    for (const b of S.sc.batches.values())
      for (let i = 0; i + 15 < b.mats.length; i += 16) {
        if (Math.hypot(b.mats[i], b.mats[i + 1], b.mats[i + 2]) < 1e-4) continue;
        const x = b.mats[i + 12], y = b.mats[i + 13], z = b.mats[i + 14];
        const e = by[b.prop] || (by[b.prop] = { n: 0, under: 0, min: 1e9, at: '' });
        e.n++;
        const lo = S.occ.roadAbove(x, z, 0);
        if (lo < Infinity && lo > y + 6) { e.under++; if (lo - y < e.min) { e.min = lo - y; e.at = `${x.toFixed(0)},${y.toFixed(0)},${z.toFixed(0)}`; } }
      }
    for (const [k, e] of Object.entries(by).sort((a, b) => b[1].under - a[1].under)) if (e.under) res.push(`${k}: ${e.under}/${e.n} under road, nearest ${e.min.toFixed(0)} m over (${e.at})`);
  }
  return res;
}, want);
console.log(out.join('\n'));
await browser.close();
