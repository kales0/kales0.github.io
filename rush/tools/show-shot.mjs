// A strip of stills as the car drives on from a point: node tools/show-shot.mjs <track> <s metres> [frames=6] [ms between=700] [speed=90] [cam: fp|chase]  → dist/tour.png
// For looking at things that happen as you approach (the set pieces: one file each in src/world/shows, run by src/world/Shows.js).
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , track, s0, frames = '6', gap = '700', speed = '90', cam = 'fp'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
const logs = [];
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}\n${(e.stack || '').slice(0, 500)}`));
await page.goto('file://' + resolve('dist/index.html') + `#track=${track}&q=med&autostart=race&auto=1&sky=256x24&nodr&tod=${process.env.TOD || 'golden'}`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) {
  if (logs.length) break;
  await page.waitForTimeout(500);
}
await page.waitForTimeout(7000);
await page.addStyleTag({ content: '#hud, .hud, #announce, #feed { display: none !important; }' });
await page.evaluate(
  ([s, v, cam]) => {
    const g = window.__game;
    if (cam === 'chase') (g.settings.set('camera', 'chase'), g.rig && g.rig.setView && g.rig.setView('chase'));
    g.debugTeleport(+s, +v);
  },
  [s0, speed, cam],
);
const shots = [];
for (let i = 0; i < +frames; i++) {
  await page.waitForTimeout(+gap);
  const s = await page.evaluate(() => {
    const g = window.__game,
      p = g.race.player,
      sh = g.world.scenery._show,
      st = sh && sh.st,
      fog = g.gfx.scene.fog;
    return (
      Math.round((p.u % g.track.count) * g.track.ds) +
      (st && st.white !== undefined ? ' white ' + (+st.white).toFixed(2) + ' fog ' + fog.density.toFixed(5) : '')
    );
  });
  shots.push([(await page.screenshot({ type: 'jpeg', quality: 78 })).toString('base64'), 's=' + s]);
}
const sheet = await browser.newPage({ viewport: { width: 1280, height: Math.ceil(shots.length / 2) * 360 } });
await sheet.setContent(
  '<body style="margin:0;display:flex;flex-wrap:wrap;background:#000">' +
    shots
      .map(
        ([b, t]) =>
          `<div style="position:relative"><img width="640" height="360" src="data:image/jpeg;base64,${b}"><b style="position:absolute;left:6px;top:4px;color:#fff;font:12px sans-serif;text-shadow:0 0 3px #000">${t}</b></div>`,
      )
      .join(''),
);
await sheet.screenshot({ path: 'dist/tour.png' });
console.log(logs.slice(0, 5).join('\n') || 'no errors');
await browser.close();
