// How long from opening the page to the start screen, and how many shader programs are held by then: node tools/boot-time.mjs
import { chromium } from 'playwright';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 800, height: 450 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errs.push(m.text());
});
const t0 = Date.now();
await page.goto('file://' + process.cwd() + '/dist/index.html#q=low&sky=128x16&nodr');
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(250);
console.log(
  'boot',
  ((Date.now() - t0) / 1000).toFixed(1),
  's; programs held',
  await page.evaluate(() => window.__game.gfx.renderer.info.programs.length),
  errs.slice(0, 3).join(' | ') || 'no errors',
);
await browser.close();
