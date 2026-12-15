// One still of the garage's hangar bay, settled (no swing under way): node tools/garage-look.mjs [q=high] [car=0] [paint=2] [angle=0.7] [w=1600] [h=900]
// → dist/garage-look.png. The car, paint and turntable angle are set before the picture; the stage is given a second and a half.
import { chromium } from 'playwright';
const [, , Q = 'high', CAR = '0', PAINT = '2', ANG = '0.7', W = '1600', H = '900'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const errs = [];
const page = await browser.newPage({ viewport: { width: +W, height: +H } });
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await page.goto('file://' + process.cwd() + '/dist/index.html#q=' + Q + '&sky=128x16&nodr');
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.evaluate(
  ([c, p]) => {
    const g = window.__game;
    g._begin();
    g.settings.set('car', c);
    g.settings.set('paint', p);
    g.ui.open('garage');
  },
  [+CAR, +PAINT],
);
await page.waitForTimeout(400);
await page.evaluate((a) => {
  const s = window.__game.ui.garageStage;
  if (s) {
    s.held = true;
    s.angle = a;
    s.vel = 0;
  }
}, +ANG);
await page.waitForTimeout(2200);
await page.screenshot({ path: 'dist/garage-look.png' });
console.log(errs.slice(0, 5).join('\n') || 'no errors');
await browser.close();
