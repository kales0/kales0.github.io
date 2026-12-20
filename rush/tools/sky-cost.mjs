// What the clouds cost: node tools/sky-cost.mjs <track> "<az°>,<el°>" [quality]
// Frame time looking that way with the clouds on, and with them off (software renderer here, so only the RATIO means anything).
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id, view = '150,20', q = 'high'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=${q}&autostart=race&auto=1&sky=256x24&nodr`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(3000);
const [az, el] = view.split(',').map(Number);
const time = async (on) =>
  page.evaluate(
    async ([az, el, on]) => {
      const w = window.__game.world,
        t = w.track,
        u = w.sky.material.uniforms,
        s = u.uSun.value,
        a = Math.atan2(s.z, s.x) + (az * Math.PI) / 180,
        e = (el * Math.PI) / 180,
        p = [t.pos[0], t.pos[1] + 120, t.pos[2]];
      window.__cam = { pos: p, look: [p[0] + Math.cos(a) * Math.cos(e) * 100, p[1] + Math.sin(e) * 100, p[2] + Math.sin(a) * Math.cos(e) * 100], fov: 70 };
      const keep = u.uCD.value.x;
      u.uCD.value.x = on ? keep : 0;
      const D = w.gfx.device;
      const ts = [];
      for (let i = 0; i < 14; i++) {
        await new Promise((r) => requestAnimationFrame(r));
        D.finish(); // (the card made to finish the frame)
        ts.push(performance.now());
      }
      u.uCD.value.x = keep;
      const d = ts.slice(4).map((v, i) => v - ts[i + 3]).sort((x, y) => x - y);
      return d[Math.floor(d.length / 2)];
    },
    [az, el, on],
  );
const on1 = await time(true),
  off = await time(false),
  on2 = await time(true);
console.log(`${id} ${view} ${q}: clouds on ${Math.min(on1, on2).toFixed(0)} ms, off ${off.toFixed(0)} ms a frame (software)`);
await browser.close();
