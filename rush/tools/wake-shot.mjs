// Is there a wake? [LOW=1 chase-like camera] [PARK=1 stand in the current] node tools/wake-shot.mjs <track> [seconds in=9] [s metres=520]  → dist/tour.png: the player's car from above and behind, twice
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id = 'rapids', secs = '9'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
const logs = [];
page.on('pageerror', (e) => logs.push(e.message));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=${process.env.Q || 'med'}&autostart=race&auto=1&sky=256x24&nodr`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.addStyleTag({ content: '#hud, .hud, #announce, #feed, #ui { display: none !important; }' });
const info = await page.evaluate((low) => {
  window.__lowcam = !!low;
  const G = window.__game,
    v = G.race.player;
  window.__follow = setInterval(() => {
    const p = G.race.player;
    if (p.px === undefined) return;
    window.__cam = window.__lowcam
      ? { pos: [p.px - p.fx * 7.5, p.py + 2.8, p.pz - p.fz * 7.5], look: [p.px + p.fx * 8, p.py + 0.6, p.pz + p.fz * 8], fov: 70 }
      : { pos: [p.px - p.fx * 13, p.py + 9, p.pz - p.fz * 13], look: [p.px + p.fx * 4, p.py, p.pz + p.fz * 4], fov: 60 };
  }, 16);
  return (
    'px ' +
    typeof v.px +
    ' fx ' +
    typeof v.fx +
    ' speed ' +
    typeof v.speed +
    ' v ' +
    typeof v.v +
    ' u ' +
    typeof v.u +
    ' airTime ' +
    typeof v.airTime +
    ' | rival px ' +
    typeof (G.race.rivals && G.race.rivals[0] && G.race.rivals[0].px)
  );
}, process.env.LOW);
console.log(info);
const shots = [];
await page.waitForTimeout(10000);
await page.evaluate((s) => window.__game.debugTeleport(+s, 90), process.argv[4] || '520');
if (process.env.PARK) {
  await page.waitForTimeout(2500);
  await page.evaluate(() => {
    const p = window.__game.race.player;
    p.speed = 0;
    p.frozen = true;
  });
} // PARK=1: stand still in the current
for (const w of [+secs * 1000, 1800]) {
  await page.waitForTimeout(w);
  shots.push((await page.screenshot({ type: 'jpeg', quality: 86 })).toString('base64'));
  console.log(
    await page.evaluate(() => {
      const g = window.__game,
        p = g.race.player;
      return 's ' + Math.round((p.u % g.track.count) * g.track.ds) + ' speed ' + Math.round(p.speed) + ' state ' + g.state + ' paused ' + g.paused;
    }),
  );
}
console.log(
  await page.evaluate(() => {
    const W = window.__game.world;
    return 'waterFx ' + !!W.waterFx;
  }),
);
const sheet = await browser.newPage({ viewport: { width: 1280, height: 360 } });
await sheet.setContent(
  '<body style="margin:0;background:#000;display:flex">' + shots.map((b) => `<img width="640" height="360" src="data:image/jpeg;base64,${b}">`).join(''),
);
await sheet.screenshot({ path: 'dist/tour.png' });
console.log(logs.join('|') || 'no errors');
await browser.close();
