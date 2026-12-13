// Free-camera stills: node tools/free-shot.mjs <track> "j:dx,dy,dz[:lx,ly,lz]" … [q=high]  → dist/tour.png
// The camera stands at road sample j plus (dx,dy,dz) in world axes (prefix r: right,up,forward of the road) and looks at sample j
// plus (lx,ly,lz) in world axes, or with "@n" at road sample n, or with "@n+a,h" at the point a metres right of sample n and h up.
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id, ...rest] = process.argv;
const q = /^(low|medium|high|ultra)$/.test(rest[rest.length - 1]) ? rest.pop() : 'high';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
// (BIG=1 in the environment: each still 1280 x 720, one to a row, for looking at fine things)
const BIG = process.env.BIG ? 2 : 1;
const page = await browser.newPage({ viewport: { width: 640 * BIG, height: 360 * BIG } });
const logs = [];
page.on('pageerror', (e) => logs.push(e.message));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=${q}&autostart=race&auto=1&sky=256x24&nodr${process.env.TOD ? "&tod=" + process.env.TOD : ""}`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(4000);
if (process.env.FOV)
  await page.evaluate((f) => {
    window.__fov = f;
  }, process.env.FOV);
await page.addStyleTag({ content: '#hud, .hud, #announce, #feed, #ui { display: none !important; }' });
const shots = [];
for (const v of rest) {
  const [j, off0, look = '0,0,0'] = v.split(':'),
    loc = off0[0] === 'r',
    off = loc ? off0.slice(1) : off0,
    o = off.split(',').map(Number),
    at = look[0] === '@' ? +look.slice(1).split('+')[0] : null,
    l = at === null ? look.split(',').map(Number) : (look.split('+')[1] || '0,0').split(',').map(Number).concat([0]).slice(0, 3); // ("@n+a,h": a metres right of it, h up)      // ("@n": look at road sample n instead)
  await page.evaluate(
    ([j, o, l, at, loc]) => {
      const t = window.__game.world.track,
        k = ((+j % t.count) + t.count) % t.count,
        p = [t.pos[k * 3], t.pos[k * 3 + 1], t.pos[k * 3 + 2]];
      const k2 = at === null ? k : ((at % t.count) + t.count) % t.count,
        q = [t.pos[k2 * 3], t.pos[k2 * 3 + 1], t.pos[k2 * 3 + 2]];
      if (loc) {
        const q3 = k * 3,
          r = [t.rgt[q3], t.rgt[q3 + 1], t.rgt[q3 + 2]],
          f = [t.tan[q3], t.tan[q3 + 1], t.tan[q3 + 2]];
        o = [r[0] * o[0] + f[0] * o[2], o[1] + r[1] * o[0] + f[1] * o[2], r[2] * o[0] + f[2] * o[2]];
      }
      if (at !== null) {
        const q3 = k2 * 3;
        l = [t.rgt[q3] * l[0], l[1] + t.rgt[q3 + 1] * l[0], t.rgt[q3 + 2] * l[0]];
      }
      window.__cam = {
        pos: [p[0] + o[0], p[1] + o[1], p[2] + o[2]],
        look: [q[0] + l[0], q[1] + l[1] + (at === null ? 0 : 2), q[2] + l[2]],
        fov: +(window.__fov || 60),
      };
    },
    [j, o, l, at, loc],
  );
  await page.waitForTimeout(2500);
  shots.push((await page.screenshot({ type: 'jpeg', quality: 84 })).toString('base64'));
}
const sheet = await browser.newPage({ viewport: { width: 1280, height: Math.ceil(shots.length / (2 / BIG)) * 360 * BIG } });
await sheet.setContent(
  '<body style="margin:0;display:flex;flex-wrap:wrap;background:#000">' +
    shots.map((b) => `<img width="${640 * BIG}" height="${360 * BIG}" src="data:image/jpeg;base64,${b}">`).join(''),
);
await sheet.screenshot({ path: 'dist/tour.png' });
console.log(logs.join('|') || 'no errors');
await browser.close();
