// Anything the page complains of while a circuit loads and runs for a while: node tools/errs.mjs [circuit] [ms to watch, default 25000]
import { chromium } from 'playwright';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
const logs = [];
page.on('pageerror', (e) => logs.push('ERR ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' | ').slice(0, 400)));
page.on('console', (m) => {
  if (m.type() === 'warning' || m.type() === 'error') logs.push(m.type() + ' ' + m.text().slice(0, 200));
});
await page.goto('file:///home/claude/solstice-rush/dist/index.html#q=low&sky=128x16&nodr' + (process.argv[2] ? '&track=' + process.argv[2] : ''));
await page.waitForTimeout(+(process.argv[3] || 25000));
console.log(
  logs
    .filter((l) => !/KHR|GPU stall|WebGL|Canvas2D/.test(l))
    .slice(0, 30)
    .join('\n') || 'nothing logged',
  '| ready',
  await page.evaluate(() => window.__ready === true),
);
await browser.close();
