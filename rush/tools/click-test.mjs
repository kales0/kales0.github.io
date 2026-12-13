// Real mouse clicks on the ‹ › arrows and the sliders of the options screens: does each do what it shows?  node tools/click-test.mjs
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
  window.__game.ui.open('setup');
});
await page.waitForTimeout(800);
const laps = () => page.evaluate(() => window.__game.settings.get('laps'));
const row = page.locator('#setup .item', { hasText: 'Laps' });
const a = await laps();
await row.locator('i.next').click();
const b = await laps();
await row.locator('i.prev').click();
await row.locator('i.prev').click();
const c = await laps();
await row.locator('span').first().click();
const d = await laps();
console.log('laps', a, '→ next', b, '→ prev prev', c, '→ label', d, b === (a % 5) + 1 && c === ((b - 3 + 5) % 5) + 1 && d === (c % 5) + 1 ? 'OK' : 'CHECK');
await page.evaluate(() => {
  window.__game.ui.back();
  window.__game.ui.open('options');
});
await page.waitForTimeout(600);
const vol = () => page.evaluate(() => window.__game.settings.get('bloom'));
const srow = page.locator('#options .item', { hasText: 'Bloom' }),
  box = await srow.locator('.val').boundingBox();
const v0 = await vol();
await page.mouse.click(box.x + box.width * 0.2, box.y + box.height / 2);
const v1 = await vol();
await page.mouse.click(box.x + box.width * 0.85, box.y + box.height / 2);
await page.mouse.click(box.x + box.width * 0.85, box.y + box.height / 2);
const v2 = await vol();
console.log('bloom', v0, '→ left', v1, '→ right right', v2, v1 < v0 && v2 > v1 ? 'OK' : 'CHECK', errs.join('|') || 'no errors');
await browser.close();
