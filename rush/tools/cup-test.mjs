// Drives the whole Grand Prix flow headlessly, fast-forwarding each race, and screenshots every screen.
//   node tools/cup-test.mjs [cup id, default crossroads-cup]   → dist/cup-*.png; prints what the renderer holds at each stage (to see a leak) and any errors
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const logs = [];
page.on('console', (m) => {
  const t = m.text();
  if (m.type() === 'error') logs.push('[error] ' + t);
});
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}\n${e.stack || ''}`));
await page.goto('file://' + resolve('dist/index.html') + '#q=low&sky=256x24&nodr');
const until = async (fn, ms = 200000) => {
  const t = Date.now();
  while (Date.now() - t < ms) {
    if (await page.evaluate(fn).catch(() => false)) return true;
    await page.waitForTimeout(400);
  }
  logs.push('timeout: ' + fn);
  return false;
};
const shot = async (n) => {
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `dist/cup-${n}.png` });
};
const mem = async (tag) =>
  console.log(
    tag,
    JSON.stringify(
      await page.evaluate(() => ({
        geometries: window.__game.gfx.device.stats.geometries,
        textures: window.__game.gfx.device.stats.textures,
        programs: window.__game.gfx.device.stats.programs.length,
        mats: window.__game.gfx.materials.size,
      })),
    ),
  );
await until(() => window.__ready === true);
await page.evaluate(() => window.__game._begin());
await shot('1-main');
await mem('boot');
await page.evaluate(() => window.__game.ui.openCups());
await shot('2-cups');
const key = async (k) => {
  await page.keyboard.press(k);
  await page.waitForTimeout(250);
};
await key('ArrowRight');
await key('ArrowDown');
const f1 = await page.evaluate(() => window.__game.ui.screens.cups.grid.focus);
await key('ArrowLeft');
await key('ArrowUp');
const f2 = await page.evaluate(() => window.__game.ui.screens.cups.grid.focus);
await key('Enter');
// (a cup whose circuits are not loaded yet opens behind a loading screen: wait for that to go)
for (let i = 0; i < 300 && (await page.evaluate(() => !!window.__game._cupLoad)); i++) await page.waitForTimeout(300);
const scr = await page.evaluate(() => window.__game.ui.stack.join('>'));
console.log('grid keys:', f1 === -1 && f2 === 0 && scr === 'main>cups>cup' ? 'OK' : `FAIL ${f1} ${f2} ${scr}`); // one cup: down goes to Back, up returns to it
await shot('3-cup');
await page.evaluate(() => {
  window.__game.ui.back();
  window.__game.ui.back();
  window.__game.ui.open('setup');
});
await shot('4-course');
const order = [3, 1, 2, 1];
await page.evaluate((id) => window.__game.startCup(id), process.argv[2] || 'crossroads-cup');
const rounds = await page.evaluate(() => window.__game.cup.def.tracks.length); // a cup is as long as it is
for (let i = 0; i < rounds; i++) {
  await until(() => window.__game.state === 'race' && window.__game.race.state !== 'attract' && !window.__game.pendingStart);
  if (i === 1) {
    await page.waitForTimeout(2500);
    await page.screenshot({ path: 'dist/cup-5-race.png' });
  }
  await mem('race ' + (i + 1) + ' ' + (await page.evaluate(() => window.__game.trackId)));
  await page.evaluate((p) => window.__game.debugFinish(p), order[i % order.length]);
  await until(() => window.__game.ui.stack.includes('standings'), 30000); // one screen after a cup race: finish + table
  if (i === 0) {
    await page.waitForTimeout(1500);
    await shot('6-race-tab');
    await page.waitForTimeout(4000);
    await shot('7-grand-prix-tab');
    console.log('tab after a moment:', await page.evaluate(() => window.__game.ui._tab));
  }
  if (i === 2 || i === 3) await shot('7-standings-' + (i + 1));
  if (i === 2) {
    await page.screenshot({ path: 'dist/cup-8-loading.png' });
  }
  await page.evaluate(() => window.__game.cupAdvance());
  if (i === 1) {
    await page.waitForTimeout(1200);
    await page.screenshot({ path: 'dist/cup-8-loading.png' });
  }
}
await shot('9-podium');
await page.evaluate(() => {
  window.__game.ui.items;
  const sc = window.__game.ui.current;
  sc.items[0].action();
});
await shot('10-cups-after');
await mem('end');
console.log(logs.slice(0, 20).join('\n') || 'no errors');
await browser.close();
