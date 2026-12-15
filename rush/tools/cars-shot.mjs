// Renders the four car designs (three-quarter front, rear, and from above) to dist/cars.png.   node tools/cars-shot.mjs
import { chromium } from 'playwright';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1320, height: 1000 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errs.push(m.text());
});
await page.goto('file://' + process.cwd() + '/dist/index.html#q=low&sky=256x24&nodr');
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.evaluate(() => {
  const ui = window.__game.ui,
    car = ui._car(),
    urls = [];
  const side = { fov: 22, cam: [0, 2.2, 11], look: [0, 0.7, 0], speed: 0 },
    top = { fov: 22, cam: [0, 12, 3.5], look: [0, 0.4, 0], speed: 0 };
  for (let d = 0; d < 4; d++) {
    car.setDesign(d);
    car.setPaint([0, 1, 7, 5][d]);
    for (const [v, a] of [
      [side, 2.2],
      [side, 5.3],
      [top, 3.5],
    ])
      urls.push(ui.trophies.snapshotObject('dbg' + d + a, car.group, v, 440, 250, a));
  }
  document.body.insertAdjacentHTML(
    'beforeend',
    '<div style="position:fixed;inset:0;background:#667;z-index:99;display:grid;grid-template-columns:1fr 1fr 1fr">' +
      urls.map((u) => '<img src="' + u + '" style="width:440px">').join('') +
      '</div>',
  );
});
await page.waitForTimeout(500);
await page.screenshot({ path: 'dist/cars.png' });
console.log(errs.slice(0, 5).join('\n') || 'no errors');
await browser.close();
