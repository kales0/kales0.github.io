// Probe the Deeps' walls along the mains' stretches (d6 helper): node tools/mains-probe.mjs [file.js with an expression body]
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
const [, , file] = process.argv;
const body = readFileSync(file, 'utf8');
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
const logs = [];
page.on('pageerror', (e) => logs.push(e.message));
await page.goto('file://' + resolve(process.env.HTML || 'dist/index.html') + `#track=deeps&q=high&sky=64x8&nodr&keepgeo`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
const r = await page.evaluate(body);
console.log(typeof r === "string" ? r : JSON.stringify(r));
console.log(logs.join('\n'));
await browser.close();
