// Stills from a free camera on one of a circuit's routes: node tools/route-shot.mjs <track> <route name part> <j1,j2,… each may be j:lateral> [height] [quality]  → dist/tour.png
// j is the sample along the route (2 m each); the camera stands `height` metres over the road there and looks along it.
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , track, name, list, height = '3', q = 'med'] = process.argv;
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
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}\n${(e.stack || '').slice(0, 600)}`));
await page.goto('file://' + resolve('dist/index.html') + `#track=${track}&q=${q}&autostart=race&auto=1&sky=256x24&nodr&tod=${process.env.TOD || 'golden'}`);
const deadline = Date.now() + 240000;
while (Date.now() < deadline) {
  if (await page.evaluate(() => window.__ready === true).catch(() => false)) break;
  if (logs.length) break;
  await page.waitForTimeout(500);
}
await page.waitForTimeout(5000);
await page.addStyleTag({ content: '.hud, #hud, .announce, .pop, .toast { display: none !important; }' });
const shots = [];
if (process.env.BACK)
  await page.evaluate(() => {
    window.__back = true;
  }); // BACK=1 looks the other way along the road
for (const j of list.split(',')) {
  const info = await page
    .evaluate(
      ([name, j, h]) => {
        const g = window.__game,
          r = name === 'main' ? g.track : g.track.routes.find((x) => x.name.toLowerCase().includes(name.toLowerCase()));
        if (!r) return 'no route ' + name;
        const F = new g.track.constructor.Frame();
        const [ju, jl = 0] = String(j).split(':').map(Number);
        r.frameAt(ju, F);
        F.px += F.rx * jl;
        F.py += F.ry * jl;
        F.pz += F.rz * jl;
        if (window.__back) {
          F.tx = -F.tx;
          F.ty = -F.ty;
          F.tz = -F.tz;
        }
        window.__cam = {
          pos: [F.px + F.nx * h - F.tx * 6, F.py + F.ny * h - F.ty * 6, F.pz + F.nz * h - F.tz * 6],
          look: [F.px + F.tx * 60 + F.nx * h * 0.6, F.py + F.ty * 60 + F.ny * h * 0.6, F.pz + F.tz * 60 + F.nz * h * 0.6],
          fov: 70,
          up: [F.nx, F.ny, F.nz],
        };
        return `${r.name} j=${j} y=${F.py.toFixed(1)}`;
      },
      [name, j, +height],
    )
    .catch((e) => 'ERR ' + e.message);
  await page.waitForTimeout(2200);
  shots.push([(await page.screenshot({ type: 'jpeg', quality: 80 })).toString('base64'), info]);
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
console.log(logs.slice(0, 6).join('\n') || 'no errors');
await browser.close();
