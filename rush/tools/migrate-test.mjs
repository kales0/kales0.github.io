// What happens to a save from before the Concord Cup was retired?  node tools/migrate-test.mjs
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const ctx = await browser.newContext({ viewport: { width: 320, height: 180 } });
await ctx.addInitScript(() => {
  if (!localStorage.getItem('seeded')) {
    localStorage.setItem('seeded', '1');
    localStorage.setItem(
      'solstice-rush:v1',
      JSON.stringify({
        track: 'frostbite2',
        lastTrack: 'cinder2',
        difficulty: 1,
        records: {
          tracks: { solstice: { bestLap: 61 }, solstice2: { bestLap: 150 }, frostbite: { bestLap: 70 }, monsoon: { bestLap: 88 }, cinder2: { bestLap: 140 } },
          cups: { 'concord-cup': 1, 'crossroads-cup': 2, 'outlands-cup': 3 },
          cupsBy: { 1: { 'concord-cup': 1, 'crossroads-cup': 2 } },
        },
      }),
    );
  }
});
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
await page.goto('file://' + resolve('dist/index.html') + '#q=low&sky=128x16&nodr');
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
const v = await page.evaluate(() => JSON.parse(localStorage.getItem('solstice-rush:v1')));
console.log(
  JSON.stringify({
    track: v.track,
    lastTrack: v.lastTrack,
    tracks: v.records.tracks,
    cups: v.records.cups,
    cupsBy: v.records.cupsBy,
    retired: v.records.retiredConcord,
    revs: v.records.revs,
  }),
  errs.join('|') || 'no errors',
);
await browser.close();
