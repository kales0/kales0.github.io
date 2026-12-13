// What stood inside what when this world was built?  node tools/clash-audit.mjs <track> [more tracks…]
// Scatter.declash runs on every build: it takes out plants, rocks and trees that are inside things they could not be inside,
// and reports the clashes it cannot settle (two buildings, a building and an animal). This prints both lists. "LOOK" lines are
// for a person: either the two are meant to touch (then name one of them in declash's `skip` list) or one of them is misplaced.
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
for (const id of process.argv.slice(2)) {
  const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
  const logs = [];
  page.on('pageerror', (e) => logs.push(e.message));
  await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=high&sky=128x16&nodr`);
  while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) {
    if (logs.length) break;
    await page.waitForTimeout(500);
  }
  const c = await page.evaluate(() => window.__game.world.scenery.sc.clash || null);
  if (!c) {
    console.log(id + ': no report ' + logs.join('|'));
    await page.close();
    continue;
  }
  const rem = Object.entries(c.removed).sort((a, b) => b[1] - a[1]),
    look = Object.entries(c.look).sort((a, b) => b[1].deep - a[1].deep);
  console.log(`${id}: took out ${rem.reduce((s, r) => s + r[1], 0)} misplaced plants, rocks and trees; ${look.length} kinds of clash to look at`);
  for (const [k, n] of rem.slice(0, 8)) console.log('   removed  ' + k + ' ×' + n);
  for (const [k, r] of look.slice(0, 14)) console.log('   LOOK     ' + k + ' ×' + r.n + ', ' + r.deep + ' m in, at ' + r.at);
  await page.close();
}
await browser.close();
