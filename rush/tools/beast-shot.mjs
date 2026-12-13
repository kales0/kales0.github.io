// Look at the animated creatures: node tools/beast-shot.mjs <track> [shots=4] [gap ms=1500] [which=0]  → dist/tour.png
// The camera stands off one creature and follows it; frames are `gap` apart, so the sheet shows it at different moments of its cycle.
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id, shotsN = '4', gap = '1500', which = '0'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: process.env.BIG ? { width: 1280, height: 720 } : { width: 640, height: 360 } });
const logs = [];
page.on('pageerror', (e) => logs.push(e.message));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=${process.env.Q || 'med'}&autostart=race&auto=1&sky=256x24&nodr`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(4000);
await page.addStyleTag({ content: '#hud, .hud, #announce, #feed, #ui { display: none !important; }' });
const shots = [];
for (let i = 0; i < +shotsN; i++) {
  const ok = await page.evaluate(
    ([which, i]) => {
      const S = window.__game.world.scenery,
        t = window.__game.world.track,
        rig = (S._beastRigs || [])[0];
      if (!rig) return false;
      const c = rig.all[+which % rig.all.length],
        f = c.f,
        a = t.obstacleA(c.o),
        r = c.r,
        P = [f.p.x + f.r.x * a, f.p.y + f.r.y * a, f.p.z + f.r.z * a],
        k = i % 2 ? 1 : -1,
        d = i % 2 ? 2.2 : 3.0;
      window.__cam = {
        pos: [
          P[0] - f.t.x * d * r + f.n.x * (i % 2 ? 0.7 : 1.2) * r + f.r.x * k * 1.6 * r,
          P[1] - f.t.y * d * r + f.n.y * (i % 2 ? 0.7 : 1.2) * r + f.r.y * k * 1.6 * r,
          P[2] - f.t.z * d * r + f.n.z * (i % 2 ? 0.7 : 1.2) * r + f.r.z * k * 1.6 * r,
        ],
        look: [P[0] + f.n.x * 0.4 * r, P[1] + f.n.y * 0.4 * r, P[2] + f.n.z * 0.4 * r],
        fov: 50,
      };
      return true;
    },
    [which, i],
  );
  if (!ok) {
    console.log('no creatures here');
    break;
  }
  await page.waitForTimeout(+gap);
  shots.push((await page.screenshot({ type: 'jpeg', quality: 86 })).toString('base64'));
}
const sheet = await browser.newPage({ viewport: { width: 1280, height: process.env.BIG ? 720 * shots.length : Math.ceil(shots.length / 2) * 360 } });
await sheet.setContent(
  '<body style="margin:0;display:flex;flex-wrap:wrap;background:#000">' +
    shots.map((b) => `<img ${process.env.BIG ? 'width="1280" height="720"' : 'width="640" height="360"'} src="data:image/jpeg;base64,${b}">`).join(''),
);
await sheet.screenshot({ path: 'dist/tour.png' });
console.log(logs.join('|') || 'no errors');
await browser.close();
