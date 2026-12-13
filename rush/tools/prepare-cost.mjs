// Where the time goes when a circuit is prepared behind the menu, and how long the single longest steps are (a step cannot be interrupted, so a long
// one is a dropped frame however the work is sliced).   node tools/prepare-cost.mjs [circuit to prepare, default rapids] [q]
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id = 'rapids', q = 'high'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id === 'solstice' ? 'cinder' : 'solstice'}&q=${q}&sky=64x8&nodr`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(300);
await page.keyboard.press('Enter');
await page.waitForTimeout(400);
await page.evaluate((id) => {
  const G = window.__game,
    U = G.ui;
  window.__pvLog = {};
  window.__loadSlow = [];
  G._bgWarm = null;
  U.openCups();
  U.openCup(window.__cups.find((c) => c.tracks.includes(id)).id);
  G.previewNow(id);
}, id);
const t0 = Date.now();
while (await page.evaluate((id) => window.__game.trackId !== id || !!window.__game.pendingPreview, id)) {
  if (Date.now() - t0 > 240000) break;
  await page.waitForTimeout(500);
}
const r = await page.evaluate(() => {
  const L = window.__pvLog,
    out = {};
  for (const k of Object.keys(L))
    if (Array.isArray(L[k]) && k !== 'newPrograms')
      out[k] = { ms: Math.round(L[k].reduce((a, b) => a + b, 0)), calls: L[k].length, worst: Math.round(Math.max(...L[k])) };
  return { phases: out, slow: window.__loadSlow };
});
let total = 0;
for (const k of Object.keys(r.phases)) total += r.phases[k].ms;
console.log(`${id} at ${q}: ${total} ms of work`);
for (const [k, v] of Object.entries(r.phases))
  console.log(`  ${k.padEnd(8)} ${String(v.ms).padStart(6)} ms  ${Math.round((v.ms / total) * 100)}%   in ${v.calls} slices, worst slice ${v.worst} ms`);
const steps = r.slow.map((s) => [+s.split(' ')[0], s.split(' ').slice(1).join(' ')]).sort((a, b) => b[0] - a[0]);
console.log(
  `single build steps over 5 ms: ${steps.length}, adding up to ${steps.reduce((a, b) => a + b[0], 0)} ms; over 16 ms: ${steps.filter((s) => s[0] > 16).length}; the longest: ${steps
    .slice(0, 8)
    .map((s) => s[0] + ' ms ' + s[1])
    .join(', ')}`,
);
console.log(errs.length ? errs.join(' | ') : 'no errors');
await browser.close();
