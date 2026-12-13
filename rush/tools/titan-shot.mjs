// Stills of the Cinderback (Obsidian Deeps) from a free camera, held in a pose:
//   node tools/titan-shot.mjs <e> "x,y,z:tx,ty,tz" … [q=high]  → dist/tour.png
// <e>: the pose it is held in is the one it has with a car that many seconds off (9 = lying, 5 = standing, 3 = rearing,
// 2 = roaring and breathing). Each view is where the camera stands and what it looks at, in metres in the Cinderback's own
// frame: x to its right, y up from the top of its rock, z ahead of it. The race is going on meanwhile; the camera is not in it.
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , e, ...rest] = process.argv;
const q = /^(low|medium|high|ultra)$/.test(rest[rest.length - 1]) ? rest.pop() : 'high';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
const logs = [];
page.on('pageerror', (er) => logs.push(er.message));
await page.goto('file://' + resolve('dist/index.html') + `#track=deeps&q=${q}&autostart=race&auto=1&sky=256x24&nodr`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.addStyleTag({ content: '#hud, .hud, #announce, #feed, #ui { display: none !important; }' });
await page.evaluate((e) => {
  window.__titan = { e };
}, +e);
const shots = [];
for (const v of rest) {
  const [o, l] = v.split(':').map((s) => s.split(',').map(Number));
  await page.evaluate(
    ([o, l]) => {
      const T = window.__game.world.scenery.titan,
        at = (p) => [T.c.x + T.X.x * p[0] + T.F.x * p[2], T.yI + p[1], T.c.z + T.X.z * p[0] + T.F.z * p[2]];
      window.__cam = { pos: at(o), look: at(l), fov: +(window.__fov || 60) };
    },
    [o, l],
  );
  await page.waitForTimeout(shots.length ? 2500 : 9000);
  shots.push((await page.screenshot({ type: 'jpeg', quality: 86 })).toString('base64'));
}
const sheet = await browser.newPage({ viewport: { width: 1280, height: Math.ceil(shots.length / 2) * 360 } });
await sheet.setContent(
  '<body style="margin:0;display:flex;flex-wrap:wrap;background:#000">' +
    shots.map((b) => `<img width="640" height="360" src="data:image/jpeg;base64,${b}">`).join(''),
);
await sheet.screenshot({ path: 'dist/tour.png' });
console.log(logs.join('|') || 'no errors');
await browser.close();
