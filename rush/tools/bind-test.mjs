// Headless: rebinding. Click a key chip, press a key, check the game reads it; conflicts move; defaults restore.
// Then a still of each of the four cars in the garage (dist/car-0.png … car-3.png).   node tools/bind-test.mjs
import { chromium } from 'playwright';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
await page.goto('file://' + process.cwd() + '/dist/index.html#q=low&sky=256x24&nodr');
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.evaluate(() => {
  window.__game._begin();
  window.__game.ui.open('help');
});
await page.waitForTimeout(700);
const binds = () => page.evaluate(() => JSON.stringify(window.__game.input.binds.keys));
const row = (t) => page.locator('#help .item', { hasText: t });
await row('Accelerate').locator('kbd.k1').click();
await page.waitForTimeout(150);
await page.screenshot({ path: 'dist/bind-listen.png' });
await page.keyboard.press('KeyI');
await page.waitForTimeout(200);
const b1 = JSON.parse(await binds());
await page.keyboard.down('KeyI');
await page.waitForTimeout(120);
const thr = await page.evaluate(() => window.__game.input.state.throttle);
await page.keyboard.up('KeyI');
// give Boost the key Drift owns: Drift must lose it
await row('Boost').locator('kbd.k2').click();
await page.keyboard.press('Space');
await page.waitForTimeout(200);
const b2 = JSON.parse(await binds());
// Esc cancels without changing anything, and without leaving the screen
await row('Pause').locator('kbd.k1').click();
await page.keyboard.press('Escape');
await page.waitForTimeout(200);
const b3 = JSON.parse(await binds()),
  scr = await page.evaluate(() => window.__game.ui.stack.join('>'));
await page.screenshot({ path: 'dist/bind-after.png' });
await page.locator('#help .item', { hasText: 'Restore defaults' }).click();
await page.waitForTimeout(200);
const b4 = JSON.parse(await binds());
const ok =
  b1.accel[0] === 'KeyI' &&
  thr === 1 &&
  b2.boost[1] === 'Space' &&
  b2.drift[0] === null &&
  b3.pause[0] === 'KeyP' &&
  scr === 'main>help' &&
  b4.accel[0] === 'ArrowUp' &&
  b4.drift[0] === 'Space';
console.log(
  ok ? 'binds OK' : 'binds FAIL ' + JSON.stringify({ a: b1.accel, thr, boost: b2.boost, drift: b2.drift, pause: b3.pause, scr, back: b4.accel }),
  errs.join('|') || 'no errors',
);
// garage: the four cars
await page.evaluate(() => {
  window.__game.ui.back();
  window.__game.ui.open('garage');
});
await page.waitForTimeout(900);
for (let i = 0; i < 4; i++) {
  await page.evaluate((k) => window.__game.ui._pickCar(k), i);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `dist/car-${i}.png` });
}
console.log(errs.join('|') || 'garage no errors');
await browser.close();
