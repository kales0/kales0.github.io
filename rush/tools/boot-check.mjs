// Boots the built page headless and reports how long it took and anything it complained about: node tools/boot-check.mjs [seconds to wait]
import { chromium } from 'playwright';
const limit = +(process.argv[2] || 120) * 1000;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message + (e.stack || '').slice(0, 500)));
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text().slice(0, 300));
});
const t0 = Date.now();
await page.goto('file://' + process.cwd() + '/dist/index.html#q=low&sky=128x16&nodr');
while (!(await page.evaluate(() => window.__ready === true).catch(() => false)) && Date.now() - t0 < limit) await page.waitForTimeout(250);
console.log(
  'ready',
  await page.evaluate(() => window.__ready === true),
  'after',
  ((Date.now() - t0) / 1000).toFixed(1),
  's;',
  await page.evaluate(() => {
    const g = window.__game;
    return g ? `state ${g.state} track ${g.trackId} programs ${g.gfx?.renderer?.info?.programs?.length}` : 'no game';
  }),
);
console.log(errs.length ? 'ERRORS\n' + [...new Set(errs)].slice(0, 8).join('\n') : 'no errors');
await browser.close();
