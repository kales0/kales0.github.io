// Garage at a few window sizes; drags the turntable; walks the buttons with the keys.  node tools/garage-shot.mjs [q=high] [car]
// (the hangar bay's own turntable: `ui.garageStage`; the old one over the race is only drawn where the bay cannot be)
import { chromium } from 'playwright';
const [, , Q = 'high', CAR = ''] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const errs = [];
// (desktop, a phone both ways, a tablet both ways: the owner, 15 December, "this better work for pc but also mobile sizes,
//  phone, tablet, portrait and landscape")
for (const [w, h, touch] of [
  [1920, 1080, false],
  [1280, 720, false],
  [844, 390, true],
  [390, 844, true],
  [1180, 820, true],
  [820, 1180, true],
]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errs.push(m.text());
  });
  await page.goto('file://' + process.cwd() + '/dist/index.html#q=' + Q + '&sky=128x16&nodr');
  while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
  await page.evaluate((car) => {
    window.__game._begin();
    if (car !== '') window.__game.settings.set('car', +car);
    window.__game.ui.open('garage');
  }, CAR);
  await page.waitForTimeout(1500);
  if (!touch && w === 1920) {
    const a0 = await page.evaluate(() => (window.__game.ui.garageStage || window.__game.ui.trophies.views.find((v) => v.canvas.closest('.showroom'))).angle);
    await page.mouse.move(1300, 500);
    await page.mouse.down();
    await page.mouse.move(1500, 500, { steps: 6 });
    await page.mouse.up();
    const a1 = await page.evaluate(() => (window.__game.ui.garageStage || window.__game.ui.trophies.views.find((v) => v.canvas.closest('.showroom'))).angle);
    console.log('drag turned it by', (a1 - a0).toFixed(2), 'rad');
    const walk = [];
    for (const k of ['ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowLeft']) {
      await page.keyboard.press(k);
      await page.waitForTimeout(120);
      walk.push(await page.evaluate(() => window.__game.ui.screens.garage.grid.focus));
    }
    console.log(
      'key walk:',
      walk.join(' '),
      '| car',
      await page.evaluate(() => window.__game.settings.get('car')),
      'paint',
      await page.evaluate(() => window.__game.settings.get('paint')),
    );
    await page.waitForTimeout(600);
  }
  await page.screenshot({ path: `dist/garage-${w}.png` });
  await ctx.close();
}
console.log(errs.slice(0, 5).join('\n') || 'no errors');
await browser.close();
