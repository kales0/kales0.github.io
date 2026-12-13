// Do the rivals ever move sideways in one step (a "teleport" on or off a side road)?  node tools/jump-test.mjs <track> [seconds=70]
// Watches every rival every frame of a race; reports any frame in which one moved more than 1.6 m across its own heading.
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id, secs = '70'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
const logs = [];
page.on('pageerror', (e) => logs.push(e.message));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=low&autostart=race&auto=1&sky=128x16&nodr`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.evaluate(() => {
  const G = window.__game,
    R = G.race,
    last = new Map();
  window.__jumps = [];
  window.__took = new Set();
  const tick = () => {
    for (const v of R.rivals || []) {
      const l = last.get(v);
      if (v.path && v.path !== G.track) window.__took.add(v.path.name);
      if (l) {
        const dx = v.px - l.x,
          dz = v.pz - l.z,
          lat = Math.abs(dx * l.fz - dz * l.fx),
          on = v.path && v.path !== G.track ? v.path.name : 'road';
        if (lat > 1.6 && Math.hypot(dx, dz) < 60)
          window.__jumps.push(
            lat.toFixed(1) +
              ' m sideways at s=' +
              Math.round((((v.u % G.track.count) + G.track.count) % G.track.count) * G.track.ds) +
              ' (' +
              l.on +
              ' → ' +
              on +
              ')',
          );
      }
      last.set(v, { x: v.px, z: v.pz, fx: v.fx, fz: v.fz, on: v.path && v.path !== G.track ? v.path.name : 'road' });
    }
    requestAnimationFrame(tick);
  };
  tick();
});
await page.waitForTimeout(+secs * 1000);
const out = await page.evaluate(() => ({ jumps: window.__jumps.slice(0, 12), n: window.__jumps.length, took: [...window.__took] }));
console.log(id + ': rivals took ' + (out.took.join(', ') || 'no side road') + '; sideways jumps: ' + out.n);
for (const j of out.jumps) console.log('   ' + j);
console.log(logs.join('|') || 'no errors');
await browser.close();
