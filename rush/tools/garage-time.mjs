// What the garage costs: made behind the first loading screen (its timings, ms) and then opened. node tools/garage-time.mjs [q=high]
import { chromium } from 'playwright';
const Q = process.argv[2] || 'high';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
await page.goto('file://' + process.cwd() + '/dist/index.html#q=' + Q + '&sky=128x16&nodr');
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
const r = await page.evaluate(async () => {
  const g = window.__game,
    u = g.ui;
  const pre = { ...(u.garageStage ? u.garageStage.timing : {}) };
  g._begin();
  await new Promise((r) => setTimeout(r, 500));
  const t = performance.now();
  u.open('garage');
  const open = performance.now() - t;
  const t2 = performance.now();
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  return { madeWhileLoading: pre, open, nextTwoFrames: performance.now() - t2 };
});
console.log(JSON.stringify(r, (k, v) => (typeof v === 'number' ? Math.round(v) : v)));
console.log(errs.join('\n') || 'no errors');
await browser.close();
