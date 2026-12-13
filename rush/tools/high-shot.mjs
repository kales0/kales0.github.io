// Where is the road carried high over the ground, and what does it look like from beside it?  node tools/high-shot.mjs <track> [min gap=15]  → dist/tour.png
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id, min = '15'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
const logs = [];
page.on('pageerror', (e) => logs.push(e.message));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=high&autostart=race&auto=1&sky=256x24&nodr`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(3000);
await page.addStyleTag({ content: '#hud, .hud, #announce, #feed, #ui { display: none !important; }' });
const runs = await page.evaluate((min) => {
  const g = window.__game,
    T = g.track,
    S = g.world.scenery,
    out = [];
  let cur = null;
  for (let i = 0; i < T.count; i += 4) {
    const wet = T.flags[i] & 4096 && T.flags[i] & 1,
      gap = wet ? T.pos[i * 3 + 1] - S.groundAt(T.pos[i * 3], T.pos[i * 3 + 2], -1e9) : 0;
    if (gap > min) {
      if (!cur) out.push((cur = { a: i, b: i, hi: 0, at: i }));
      cur.b = i;
      if (gap > cur.hi) {
        cur.hi = Math.round(gap);
        cur.at = i;
      }
    } else cur = null;
  }
  return out.filter((r) => r.b - r.a > 20).map((r) => ({ ...r, name: (T.featureAt(r.at) || {}).name || '' }));
}, +min);
for (const r of runs) console.log(`samples ${r.a}–${r.b} (${Math.round((r.b - r.a) * 2)} m long), up to ${r.hi} m over the ground at ${r.at} ${r.name}`);
const shots = [];
for (const r of runs.sort((x, y) => y.hi - x.hi).slice(0, 4))
  for (const side of [1]) {
    await page.evaluate(
      ([i, side, hi]) => {
        const T = window.__game.track,
          q = i * 3,
          d = Math.max(90, hi * 1.6);
        window.__cam = {
          pos: [T.pos[q] + T.rgt[q] * side * d - T.tan[q] * d * 0.5, T.pos[q + 1] - hi * 0.35, T.pos[q + 2] + T.rgt[q + 2] * side * d - T.tan[q + 2] * d * 0.5],
          look: [T.pos[q], T.pos[q + 1] - hi * 0.4, T.pos[q + 2]],
          fov: 62,
        };
      },
      [r.at, side, r.hi],
    );
    await page.waitForTimeout(2500);
    shots.push([(await page.screenshot({ type: 'jpeg', quality: 86 })).toString('base64'), `${r.name || 'sample ' + r.at}: ${r.hi} m up`]);
  }
const sheet = await browser.newPage({ viewport: { width: 1280, height: Math.ceil(shots.length / 2) * 360 } });
await sheet.setContent(
  '<body style="margin:0;display:flex;flex-wrap:wrap;background:#000">' +
    shots
      .map(
        ([b, t]) =>
          `<div style="position:relative"><img width="640" height="360" src="data:image/jpeg;base64,${b}"><b style="position:absolute;left:6px;top:4px;color:#fff;font:13px sans-serif;text-shadow:0 0 3px #000">${t}</b></div>`,
      )
      .join(''),
);
await sheet.screenshot({ path: 'dist/tour.png' });
console.log(logs.join('|') || 'no errors');
await browser.close();
