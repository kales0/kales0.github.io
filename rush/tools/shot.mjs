// Headless screenshot / smoke test: node tools/shot.mjs "<hash params>" out.png [waitMs] [w] [h]
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , params = '', out = 'dist/shot.png', wait = '6000', w = '1280', h = '720'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: [
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--enable-webgl',
    '--no-sandbox',
    '--autoplay-policy=no-user-gesture-required',
  ],
});
const page = await browser.newPage({ viewport: { width: +w, height: +h } });
const logs = [];
page.on('console', (m) => {
  const t = m.text();
  if (!/GPU stall|Automatic fallback|GroupMarkerNotSet/.test(t)) logs.push(`[${m.type()}] ${t}`);
});
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}\n${e.stack || ''}`));
await page.goto('file://' + resolve('dist/index.html') + '#' + params);
const deadline = Date.now() + 240000;
while (Date.now() < deadline) {
  const ready = await page.evaluate(() => window.__ready === true).catch(() => false);
  if (ready) break;
  if (logs.some((l) => l.startsWith('[pageerror]'))) break;
  await page.waitForTimeout(500);
}
await page.waitForTimeout(+wait);
const steps = (process.env.SHOTS || out).split(';;');
for (const s of steps) {
  const [file, evalJs] = s.split('::');
  if (evalJs) {
    await page.evaluate(evalJs);
    await page.waitForTimeout(+wait);
  }
  await page.screenshot({ path: file });
}
const info = await page.evaluate(() => (window.__debugInfo ? window.__debugInfo() : null)).catch(() => null);
console.log(logs.slice(0, 40).join('\n'));
if (info) console.log('info', JSON.stringify(info));
await browser.close();
