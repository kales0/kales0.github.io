// Menu screenshots with the real web fonts injected (the sandbox cannot reach Google Fonts).
// Needs: npm i --no-save @fontsource/unbounded @fontsource/barlow-condensed
//   node tools/font-shot.mjs [WxH,WxH,…]   → dist/font-WxH-load.png and dist/font-WxH-menu.png for each window size (four sizes if none are given)
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const b64 = (p) => readFileSync(p).toString('base64');
const face = (fam, w, style, file) =>
  `@font-face{font-family:'${fam}';font-weight:${w};font-style:${style};src:url(data:font/woff2;base64,${b64(file)}) format('woff2');}`;
const U = 'node_modules/@fontsource/unbounded/files/unbounded-latin-',
  B = 'node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-';
const css = [
  face('Unbounded', 600, 'normal', U + '600-normal.woff2'),
  face('Unbounded', 900, 'normal', U + '900-normal.woff2'),
  face('Barlow Condensed', 500, 'normal', B + '500-normal.woff2'),
  face('Barlow Condensed', 700, 'normal', B + '700-normal.woff2'),
  face('Barlow Condensed', 600, 'italic', B + '600-italic.woff2'),
  face('Barlow Condensed', 800, 'italic', B + '800-italic.woff2'),
].join('\n');
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const sizes = (process.argv[2] || '1600x1100,1280x720,900x1100,700x900').split(',').map((s) => s.split('x').map(Number));
for (const [w, h] of sizes) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto('file://' + resolve('dist/index.html') + '#q=low&sky=128x12&nodr');
  await page.addStyleTag({ content: css });
  await page.waitForFunction('window.__ready===true', null, { timeout: 180000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  await page.screenshot({ path: `dist/font-${w}x${h}-load.png` });
  await page.evaluate(() => window.__game._begin());
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `dist/font-${w}x${h}-menu.png` });
  const m = await page.evaluate(() => {
    const l = document.querySelector('#main .logo').getBoundingClientRect();
    return { left: Math.round(l.left), right: Math.round(l.right), vw: innerWidth };
  });
  console.log(`${w}x${h} logo box ${m.left}..${m.right} of ${m.vw}`);
  await page.close();
}
await browser.close();
