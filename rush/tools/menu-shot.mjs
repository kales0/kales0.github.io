// The main menu, bottom-left corner enlarged: node tools/menu-shot.mjs → dist/tour.png
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
await page.goto('file://' + resolve('dist/index.html') + '#q=low&sky=128x16&nodr');
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(1500);
await page.keyboard.press('Enter');
await page.waitForTimeout(3500);
console.log(
  JSON.stringify(
    await page.evaluate(() => {
      const r = (q) => {
        const e = document.querySelector(q);
        if (!e) return null;
        const b = e.getBoundingClientRect();
        return [b.left, b.top, b.right, b.bottom].map(Math.round);
      };
      const items = [...document.querySelectorAll('.item')].filter((e) => e.offsetParent);
      const last = items[items.length - 1].getBoundingClientRect();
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
        cam = r('.camtoggle');
      return {
        cam,
        car: r('canvas.menucar'),
        inked: [Math.round(b.top + y0 * k), Math.round(b.top + y1 * k)],
        camCentre: (cam[1] + cam[3]) / 2,
        inkCentre: Math.round(b.top + ((y0 + y1) / 2) * k),
        lastItemBottom: Math.round(last.bottom),
      };
    }),
  ),
  errs.join('|'),
);
await page.screenshot({ path: 'dist/tour.png', clip: { x: 0, y: 520, width: 700, height: 380 } });
await browser.close();
