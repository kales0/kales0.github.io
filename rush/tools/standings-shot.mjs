// The screen after a cup race: its two tabs, the rows arriving, the cars turning.  node tools/standings-shot.mjs [w] [h]
import { chromium } from 'playwright';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: +(process.argv[2] || 1600), height: +(process.argv[3] || 900) } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errs.push(m.text());
});
await page.goto('file://' + process.cwd() + '/dist/index.html#q=low&sky=128x16&nodr');
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.evaluate(() => {
  window.__game._begin();
  window.__game.startCup('crossroads-cup');
});
for (let i = 0; i < 200 && !(await page.evaluate(() => window.__game.state === 'race' && !window.__game.pendingStart)); i++) await page.waitForTimeout(300);
await page.evaluate(() => window.__game.debugFinish(2));
for (let i = 0; i < 200 && !(await page.evaluate(() => window.__game.ui.stack.includes('standings'))); i++) await page.waitForTimeout(200);
await page.waitForTimeout(2600);
console.log(
  await page.evaluate(() => {
    const b = window.__game.ui.standBody,
      rows = [...b.querySelectorAll('[data-pane="race"] .st-row')];
    const r = rows[0];
    const cs = r ? getComputedStyle(r) : null;
    const pane = b.querySelector('[data-pane="race"]');
    return JSON.stringify({
      tab: window.__game.ui._tab,
      rows: rows.length,
      paneHidden: pane.hidden,
      paneDisplay: getComputedStyle(pane).display,
      opacity: cs && cs.opacity,
      anim: cs && cs.animationName,
      rect: r && r.getBoundingClientRect().height,
      car:
        r &&
        (() => {
          const q = r.querySelector('.st-car').getBoundingClientRect();
          return [q.width, q.height];
        })(),
    });
  }),
);
console.log(
  await page.evaluate(() => {
    const b = window.__game.ui.standBody,
      r = b.querySelector('[data-pane="race"] .st-row'),
      q = r.getBoundingClientRect(),
      cs = getComputedStyle(r),
      e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
    return JSON.stringify({
      rect: [q.left | 0, q.top | 0, q.width | 0, q.height | 0],
      vis: cs.visibility,
      tf: cs.transform,
      bg: cs.backgroundColor.slice(0, 30),
      at: e && (e.className || e.tagName),
      time: window.__game.ui._tab,
      anims: r
        .getAnimations()
        .map((a) => a.playState + ':' + Math.round(a.currentTime))
        .join(','),
    });
  }),
);
await page.screenshot({ path: 'dist/st-race.png' });
await page.waitForTimeout(4500);
await page.screenshot({ path: 'dist/st-gp.png' });
console.log('later tab:', await page.evaluate(() => window.__game.ui._tab), errs.slice(0, 3).join(' | ') || 'no errors');
await browser.close();
