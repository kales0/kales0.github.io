// The cup grid and one cup's screen, with a trophy shown as won: node tools/cup2-shot.mjs [cup id] [tier 0-3] [wait for track]  → dist/cup2.png
import { chromium } from 'playwright';
const [, , cup = 'frontier-cup', tier = '1', want = ''] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message + (e.stack || '').slice(0, 400)));
page.on('console', (m) => {
  if (m.type() === 'error') errs.push(m.text().slice(0, 300));
});
const t0 = Date.now();
await page.goto('file://' + process.cwd() + '/dist/index.html#q=low&sky=128x16&nodr');
while (!(await page.evaluate(() => window.__ready === true).catch(() => false)) && Date.now() - t0 < 240000) await page.waitForTimeout(250);
console.log('boot', ((Date.now() - t0) / 1000).toFixed(1), 's');
const shots = [];
await page.evaluate(
  ([cup, tier]) => {
    const g = window.__game;
    g._begin();
    const r = g.settings.get('records') || {};
    r.cups = r.cups || {};
    if (+tier) r.cups[cup] = +tier;
    g.settings.set('records', r);
    g.ui.openCups();
  },
  [cup, tier],
);
await page.waitForTimeout(2500);
shots.push(await page.screenshot({ type: 'jpeg', quality: 85 }));
await page.evaluate((cup) => window.__game.ui.openCup(cup), cup);
await page.waitForTimeout(3500);
shots.push(await page.screenshot({ type: 'jpeg', quality: 85 }));
if (want) {
  const st = () => page.evaluate(() => window.__game.trackId);
  for (let i = 0; i < 600 && (await st()) !== want; i++) await page.waitForTimeout(250);
  console.log('showing', await st(), 'after', ((Date.now() - t0) / 1000).toFixed(0), 's');
  await page.waitForTimeout(2500);
  shots.push(await page.screenshot({ type: 'jpeg', quality: 85 }));
}
const sheet = await browser.newPage({ viewport: { width: 1280, height: (720 * shots.length) / 2 } });
await sheet.setContent(
  '<body style="margin:0;display:flex;flex-wrap:wrap;background:#000">' +
    shots.map((b) => `<img width="640" height="360" src="data:image/jpeg;base64,${b.toString('base64')}">`).join(''),
);
await sheet.screenshot({ path: 'dist/cup2.png' });
console.log(errs.length ? 'ERRORS\n' + errs.slice(0, 6).join('\n') : 'no errors');
await browser.close();
