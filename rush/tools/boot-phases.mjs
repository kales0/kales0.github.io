// Where the first load goes: node tools/boot-phases.mjs [track] [q]. Polls the loading label and adds up how long each one stood.
import { chromium } from 'playwright';
const [, , track = '', q = 'low'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 800, height: 450 } });
await page.addInitScript(() => {
  window.__ph = [];
  let last = '',
    t = performance.now();
  setInterval(() => {
    const g = window.__game,
      l = g && g.ui && g.ui.loadLabel ? g.ui.loadLabel.textContent : '(before the game exists)';
    if (l !== last) {
      const now = performance.now();
      window.__ph.push([last, now - t]);
      last = l;
      t = now;
    }
  }, 15);
});
const t0 = Date.now();
await page.goto('file://' + process.cwd() + '/dist/index.html#q=' + q + '&sky=128x16&nodr' + (track ? '&track=' + track : ''));
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(200);
const total = (Date.now() - t0) / 1000,
  ph = await page.evaluate(() => window.__ph),
  sum = {};
for (const [l, ms] of ph) {
  const k = l.replace(/ · .*/, ' · (each world)');
  sum[k] = (sum[k] || 0) + ms;
}
console.log('first load ' + total.toFixed(1) + ' s');
for (const [k, ms] of Object.entries(sum).sort((a, b) => b[1] - a[1])) if (ms > 80) console.log('  ' + (ms / 1000).toFixed(2).padStart(6) + ' s  ' + k);
const per = ph.filter(([l]) => / · /.test(l));
console.log('  per world: ' + per.map(([l, ms]) => l.replace(/.* · /, '') + ' ' + (ms / 1000).toFixed(1)).join(', '));
console.log(
  await page.evaluate(() => {
    const i = window.__game.gfx.renderer.info;
    return 'held after boot: programs ' + i.programs.length + ', geometries ' + i.memory.geometries + ', textures ' + i.memory.textures;
  }),
);
await browser.close();
