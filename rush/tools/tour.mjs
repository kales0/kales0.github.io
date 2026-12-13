// A contact sheet of one circuit: node tools/tour.mjs <track> <s1,s2,…> [quality] [drone|high|fp] [out]  → dist/tour.png
// An s written "name:s" puts the car on the route whose name contains `name`, level with s on the circuit.
// Each s is metres round the lap; the car is put there at speed and the frame taken from the driver's seat (or, with
// "drone", from 60 m up and behind).
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , track = 'monsoon', list = '100', q = 'medium', mode = '', out = 'dist/tour.png'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: [
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--enable-webgl',
    '--no-sandbox',
    '--autoplay-policy=no-user-gesture-required',
  ],
});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
const logs = [];
page.on('console', (m) => {
  const t = m.text();
  if (m.type() === 'error' || m.type() === 'warning')
    if (!/GPU stall|Automatic fallback|GroupMarkerNotSet|swiftshader/i.test(t)) logs.push(`[${m.type()}] ${t}`.slice(0, 300));
});
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}\n${(e.stack || '').slice(0, 600)}`));
await page.goto('file://' + resolve('dist/index.html') + `#track=${track}&q=${q}&autostart=race&auto=1&sky=256x24&nodr${process.env.TOD ? '&tod=' + process.env.TOD : ''}`); // (TOD=noon|dusk|… in the environment locks the time of day)
const deadline = Date.now() + 240000;
while (Date.now() < deadline) {
  if (await page.evaluate(() => window.__ready === true).catch(() => false)) break;
  if (logs.some((l) => l.startsWith('[pageerror]'))) break;
  await page.waitForTimeout(500);
}
await page.waitForTimeout(5000);
await page.addStyleTag({ content: '.hud, #hud, .announce, .pop, .toast { display: none !important; }' });
const shots = [];
for (const s of list.split(',')) {
  await page
    .evaluate(
      ([s, drone]) => {
        let route = '';
        if (String(s).includes(':')) [route, s] = String(s).split(':'); // "twin:6900" puts the car on that route, level with s
        const g = window.__game;
        g.debugTeleport(+s, 70, 0, route);
        if (drone) {
          const sc = g.world.scenery,
            f = sc.frame(+s / g.track.ds),
            up = f.n.y > 0.5 ? 1 : 0.4,
            back = drone === 2 ? 150 : 70,
            high = drone === 2 ? 90 : 30;
          window.__cam = {
            pos: [f.p.x - f.t.x * back + f.r.x * 26 + f.n.x * 6, f.p.y - f.t.y * back + high * up + f.n.y * 6, f.p.z - f.t.z * back + f.r.z * 26 + f.n.z * 6],
            look: [f.p.x + f.t.x * 70, f.p.y + f.t.y * 70 + 4, f.p.z + f.t.z * 70],
            fov: 60,
          };
        }
      },
      [s, mode === 'drone' ? 1 : mode === 'high' ? 2 : 0],
    )
    .catch((e) => logs.push('teleport ' + e.message));
  await page.waitForTimeout(mode ? 2600 : 700);
  shots.push((await page.screenshot({ type: 'jpeg', quality: 80 })).toString('base64'));
}
const info = await page
  .evaluate(() => {
    const g = window.__game,
      s = g.world.scenery;
    return { stats: s.stats, at: s.at, tris: g.gfx.renderer.info.render.triangles, calls: g.gfx.renderer.info.render.calls };
  })
  .catch((e) => ({ err: e.message }));
const sheet = await browser.newPage({ viewport: { width: 1280, height: Math.ceil(shots.length / 2) * 360 } });
await sheet.setContent(
  '<body style="margin:0;display:flex;flex-wrap:wrap;background:#000">' +
    shots
      .map(
        (b, i) =>
          `<div style="position:relative"><img width="640" height="360" src="data:image/jpeg;base64,${b}"><b style="position:absolute;left:6px;top:4px;color:#fff;font:12px sans-serif;text-shadow:0 0 3px #000">s=${list.split(',')[i]}</b></div>`,
      )
      .join(''),
);
await sheet.screenshot({ path: out });
console.log(logs.slice(0, 12).join('\n'));
console.log('info', JSON.stringify(info));
await browser.close();
