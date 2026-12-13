// Run an expression in the page once a circuit is up: node tools/eval.mjs <track> "<js returning something JSON-able>" [q=high]
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id, expr, q = 'high'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
const logs = [];
page.on('pageerror', (e) => logs.push(e.message));
page.on('console', (m) => {
  if (m.text().startsWith('DBG')) logs.push(m.text());
});
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=${q}&autostart=race&auto=1&sky=256x24&nodr`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(3000);
console.log(JSON.stringify(await page.evaluate(expr)));
console.log(logs.join('\n'));
await browser.close();
