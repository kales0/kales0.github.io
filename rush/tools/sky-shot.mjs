// Stills of the SKY: node tools/sky-shot.mjs <track> "<az°>,<el°>[,<fov>[,<+seconds>]]" … [quality]  → dist/sky.png
// The camera stands 120 m over the start line and looks along a compass bearing (0 = the sun's side) at an elevation.
// "+seconds" moves the sky's clock on by that much first (to see the clouds drift and change between two stills).
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id, ...rest] = process.argv;
const q = /^(low|medium|high|ultra)$/.test(rest[rest.length - 1]) ? rest.pop() : 'high';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const logs = [];
page.on('pageerror', (e) => logs.push(e.message));
page.on('console', (m) => m.type() === 'error' && logs.push(m.text().slice(0, 900)));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=${q}&autostart=race&auto=1&sky=256x24&nodr` + (process.env.TOD ? `&tod=${process.env.TOD}` : ""));
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(3000);
await page.addStyleTag({ content: '#hud, .hud, #announce, #feed, #ui { display: none !important; }' });
const shots = [];
for (const v of rest) {
  const [az, el, fov = 70, dt = 0] = v.split(',').map(Number);
  await page.evaluate(
    ([az, el, fov, dt]) => {
      const w = window.__game.world,
        t = w.track,
        s = w.sky.material.uniforms.uSun.value,
        a = Math.atan2(s.z, s.x) + (az * Math.PI) / 180,
        e = (el * Math.PI) / 180,
        p = [t.pos[0], t.pos[1] + 120, t.pos[2]];
      if (dt) w.time += dt;
      window.__cam = { pos: p, look: [p[0] + Math.cos(a) * Math.cos(e) * 100, p[1] + Math.sin(e) * 100, p[2] + Math.sin(a) * Math.cos(e) * 100], fov };
    },
    [az, el, fov, dt],
  );
  await page.waitForTimeout(1800);
  shots.push((await page.screenshot({ type: 'jpeg', quality: 88 })).toString('base64'));
}
const cols = shots.length > 1 ? 2 : 1,
  sheet = await browser.newPage({ viewport: { width: 960 * cols, height: Math.ceil(shots.length / cols) * 540 } });
await sheet.setContent(
  '<body style="margin:0;display:flex;flex-wrap:wrap;background:#000">' + shots.map((b) => `<img width="960" height="540" src="data:image/jpeg;base64,${b}">`).join(''),
);
await sheet.screenshot({ path: 'dist/sky.png' });
console.log(logs.join('|') || 'no errors');
await browser.close();
