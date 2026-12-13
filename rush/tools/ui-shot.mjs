// Stills of the screens round a race: node tools/ui-shot.mjs  → dist/ui-*.png (main menu, results, award ceremony, the seat of each car)
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message + (e.stack || '').slice(0, 400)));
await page.goto('file://' + resolve('dist/index.html') + '#q=low&sky=128x16&nodr&tod=golden');
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(400);
await page.keyboard.press('Enter');
await page.waitForTimeout(2500);
await page.screenshot({ path: 'dist/ui-main.png' });
// the award ceremony, with a made-up table
await page.evaluate(() => {
  const g = window.__game,
    ui = g.ui,
    cup = { id: 'crossroads-cup', name: 'Crossroads Cup', colors: ['#ff7a3a', '#4fd2ff'], tracks: [] };
  const table = ['You', 'Santoro', 'Marlowe', 'Zhou'].map((name, i) => ({
    name,
    paint: i,
    car: i % 4,
    total: 60 - i * 9,
    rank: i + 1,
    isPlayer: i === 0,
    chip: ['#f80', '#fd6'],
  }));
  ui.showPodium({ cup, table, rank: 1, improved: true });
});
await page.waitForTimeout(3500);
await page.screenshot({ path: 'dist/ui-podium.png' });
// a race result
await page.evaluate(() => {
  const g = window.__game;
  g.ui.closeAll();
  g.requestStart('race', 'frostbite');
});
await page.waitForTimeout(16000);
await page.evaluate(() => window.__game.debugFinish(2));
await page.waitForTimeout(12000);
await page.screenshot({ path: 'dist/ui-results.png' });
// the seat of each car
for (let c = 0; c < 4; c++) {
  await page.evaluate((c) => {
    const g = window.__game;
    g.ui.closeAll();
    g.settings.set('car', c);
    g.ui.h.car(c);
    g.settings.set('camera', 'cockpit');
    g.requestStart('race', 'solstice');
  }, c);
  await page.waitForTimeout(13000);
  await page.screenshot({ path: `dist/ui-seat${c}.png` });
  await page.evaluate(() => window.__game.enterMenu && window.__game.enterMenu());
  await page.waitForTimeout(1500);
}
console.log(errs.slice(0, 5).join('\n') || 'no errors');
await browser.close();
