// See what a wave does to something standing in the water: finds a thing in open water, sends a wave over it, and takes stills as the crest
// arrives and after it has passed.   node tools/react-shot.mjs <circuit> [body index] [which thing]   → dist/react.png
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { writeFileSync } from 'node:fs';
const [, , id, bi = '0', pick = '0'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const logs = [];
page.on('pageerror', (e) => logs.push(e.message));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=high&autostart=race&auto=1&sky=256x24&nodr&tod=golden`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(5000);
await page.keyboard.down('Shift');
await page.keyboard.down('Alt');
await page.keyboard.press('KeyC');
await page.keyboard.up('Alt');
await page.keyboard.up('Shift');
await page.waitForTimeout(800);
const go = (lead) =>
  page.evaluate(
    ([bi, pick, lead]) => {
      const G = window.__game,
        S = G.world.scenery,
        sw = S._swell;
      if (!sw) return 'this world has no swell';
      const b = sw.bodies[bi],
        [wx, wz] = sw.wind,
        small = !!b.small,
        half = small ? 7 : 30,
        f = G.free;
      const ok = sw.objects.filter(
        (o) => Math.abs(o.y - b.level) < 0.6 && o.r > 0.25 && sw._fits(b, o.x - wx * (small ? 6 : 16), o.z - wz * (small ? 6 : 16), half * 0.5),
      );
      if (!ok.length) return 'nothing stands in open water on body ' + bi + ' (' + sw.objects.length + ' things in water)';
      const o = ok[Math.min(ok.length - 1, pick)];
      for (const w of sw.waves) {
        w.on = false;
        w.mesh.visible = false;
        w.wait = 999;
      }
      const w = sw.waves[0];
      w.on = true;
      w.body = b;
      w.x = o.x - wx * lead;
      w.z = o.z - wz * lead;
      w.age = 4;
      w.rise = 4;
      w.hold = 60;
      w.fall = 5;
      w.half = half;
      w.speed = small ? 1.5 : 3;
      w.u.uDir.value.set(wx, wz, half, small ? 1.4 : 3.8);
      w.u.uShape.value.set(small ? 0.42 : 1.6, 0.2, 2.2);
      if (b.deep) w.u.uDeep.value.set(...b.deep);
      if (b.lit) w.u.uLit.value.set(...b.lit);
      w.bow = 0.2;
      w.tall = small ? 0.42 : 1.6;
      w.hit = new Set();
      w.near = sw.objects.map((_, i) => i);
      w.mesh.visible = true;
      const k = small ? 0.45 : 1,
        sx = -wz,
        sz = wx;
      f.pos.set(o.x + sx * 15 * k - wx * 9 * k, b.level + 7 * k, o.z + sz * 15 * k - wz * 9 * k);
      f.yaw = Math.atan2(sx * 15 * k - wx * 9 * k, sz * 15 * k - wz * 9 * k);
      f.pitch = -0.42;
      return `${ok.length} things in open water; this one at ${Math.round(o.x)},${Math.round(o.z)} r ${o.r.toFixed(2)}`;
    },
    [+bi, +pick, lead],
  );
console.log(await go(7));
const shots = [];
for (const wait of [1800, 1700, 1700]) {
  await page.waitForTimeout(wait);
  shots.push(await page.screenshot());
}
console.log('rings set off: ' + (await page.evaluate(() => window.__game.world.scenery._swell.ringAt)));
await page.setContent(
  `<body style="margin:0;background:#000">${shots.map((b) => `<img style="display:block;width:960px" src="data:image/png;base64,${b.toString('base64')}">`).join('')}</body>`,
);
await page.setViewportSize({ width: 960, height: 540 * shots.length });
writeFileSync('dist/react.png', await page.screenshot({ fullPage: true }));
console.log(logs.length ? logs.join(' | ') : 'no errors');
await browser.close();
