// Is the car on the main menu level with the camera button, for every design?  node tools/menucar-check.mjs
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await page.goto('file://' + resolve('dist/index.html') + '#q=low&sky=128x16&nodr');
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(1500);
await page.keyboard.press('Enter');
await page.waitForTimeout(3000);
for (let i = 0; i < 8; i++) {
  await page.evaluate((i) => window.__game.settings.set('car', i), i);
  await page.waitForTimeout(900);
  console.log(
    i,
    JSON.stringify(
      await page.evaluate(() => {
        const c = document.querySelector('canvas.menucar'),
          b = c.getBoundingClientRect(),
          d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        let y0 = c.height,
          y1 = 0;
        for (let y = 0; y < c.height; y++)
          for (let x = 0; x < c.width; x += 2)
            if (d[(y * c.width + x) * 4 + 3] > 40) {
              if (y < y0) y0 = y;
              if (y > y1) y1 = y;
            }
        const k = b.height / c.height,
          cam = document.querySelector('.camtoggle').getBoundingClientRect();
        return { button: [Math.round(cam.top), Math.round(cam.bottom)], car: [Math.round(b.top + y0 * k), Math.round(b.top + y1 * k)] };
      }),
    ),
  );
}
await browser.close();
