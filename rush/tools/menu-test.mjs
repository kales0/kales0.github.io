// Headless: the two menu input modes. Mouse lights a row only while over it; keys reveal and move a selection.   node tools/menu-test.mjs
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
await page.evaluate(() => window.__game._begin());
await page.waitForTimeout(900);
const active = () => page.evaluate(() => [...document.querySelectorAll('#main .item')].map((r) => (r.classList.contains('active') ? 'X' : '.')).join(''));
const out = [];
out.push('open ' + (await active()));
const rows = page.locator('#main .item');
await rows.nth(2).hover();
await page.waitForTimeout(200);
out.push('hover3 ' + (await active()));
await page.screenshot({ path: 'dist/menu-hover.png' });
await page.mouse.move(900, 600);
await page.waitForTimeout(200);
out.push('away ' + (await active()));
await page.screenshot({ path: 'dist/menu-idle.png' });
await page.keyboard.press('ArrowDown');
await page.waitForTimeout(250);
out.push('key1 ' + (await active()));
await page.keyboard.press('ArrowDown');
await page.waitForTimeout(250);
out.push('key2 ' + (await active()));
await page.mouse.move(905, 605);
await page.waitForTimeout(200);
out.push('mouse ' + (await active()));
console.log(out.join(' | '), errs.join('|') || 'no errors');
await browser.close();
