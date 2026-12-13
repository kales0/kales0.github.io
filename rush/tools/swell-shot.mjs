// See the travelling waves: finds open water near the road, stands three of them in front of the free camera, and takes stills.   node tools/swell-shot.mjs <circuit> [body index]   → dist/swell.png
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { writeFileSync } from 'node:fs';
const [, , id, bi = '0'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const logs = [];
page.on('pageerror', (e) => logs.push(e.message));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=high&autostart=race&auto=1&sky=256x24&nodr&tod=golden${process.env.HASH || ''}`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(5000);
await page.keyboard.down('Shift');
await page.keyboard.down('Alt');
await page.keyboard.press('KeyC');
await page.keyboard.up('Alt');
await page.keyboard.up('Shift');
await page.waitForTimeout(800);
const info = await page.evaluate((bi) => {
  const G = window.__game,
    S = G.world.scenery,
    sw = S._swell;
  if (!sw) return 'this world has no swell';
  const b = sw.bodies[bi],
    t = G.track,
    F = {},
    [wx, wz] = sw.wind,
    half = b.small ? 6 : 34;
  let P = null;
  for (let u = 0; u < t.count && !P; u += 9) {
    t.frameAt(u, F);
    for (const d of [30, -30, 60, -60, 100, -100, 160, -160]) {
      const x = F.px + F.rx * d,
        z = F.pz + F.rz * d;
      if (sw._fits(b, x, z, half) && sw._fits(b, x + wx * 40, z + wz * 40, half) && sw._fits(b, x - wx * 30, z - wz * 30, half)) {
        P = [x, z];
        break;
      }
    }
  }
  if (!P) return 'no open water found near the road for body ' + bi;
  const sc = b.small ? 0.25 : 1;
  window.__P = P;
  window.__sc = sc;
  for (let i = 0; i < 3; i++) {
    const w = sw.waves[i];
    w.on = true;
    w.body = b;
    w.x = P[0] + wx * (i * 34 - 20) * sc - wz * (i - 1) * 12 * sc;
    w.z = P[1] + wz * (i * 34 - 20) * sc + wx * (i - 1) * 12 * sc;
    w.age = w.rise;
    w.hold = 999;
    w.half = b.small ? 6 + i : 30 + i * 9;
    w.speed = 0.02;
    w.u.uDir.value.set(wx, wz, w.half, b.small ? 1.5 : 3.8);
    w.u.uShape.value.set(b.small ? 0.42 : 1.3 + i * 0.4, 0.14 + i * 0.07, i * 3.1);
    if (b.deep) w.u.uDeep.value.set(...b.deep);
    if (b.lit) w.u.uLit.value.set(...b.lit);
    w.u.uThin.value = b.thin ? 1 : 0;
    w.mesh.visible = true;
  }
  return 'water at ' + P.map(Math.round) + ' level ' + b.level + ' wind ' + wx.toFixed(2) + ',' + wz.toFixed(2);
}, +bi);
console.log(info);
const shots = [];
for (const [back, up, side, pitch] of [
  [-95, 5, 12, -0.07],
  [34, 3.2, 44, -0.05],
  [20, 22, 0, -0.75],
]) {
  // from in front (they come at you), from the side, from above
  await page.evaluate(
    ([back, up, side, pitch]) => {
      const G = window.__game,
        sw = G.world.scenery._swell,
        f = G.free,
        P = window.__P,
        k = window.__sc,
        [wx, wz] = sw.wind,
        b = sw.waves[0].body;
      if (!f || !P) return;
      const x = P[0] - wx * back * k - wz * side * k,
        z = P[1] - wz * back * k + wx * side * k,
        dx = P[0] + wx * 20 * k - x,
        dz = P[1] + wz * 20 * k - z;
      f.pos.set(x, b.level + up * (k < 1 ? 0.45 : 1), z);
      f.yaw = Math.atan2(-dx, -dz);
      f.pitch = pitch;
    },
    [back, up, side, pitch],
  );
  await page.waitForTimeout(2200);
  shots.push(await page.screenshot());
}
console.log(
  await page.evaluate(() =>
    window.__game.world.scenery._swell.waves
      .slice(0, 3)
      .map((w) => (w.on ? 'up ' : 'down ') + w.u.uPos.value.w.toFixed(2))
      .join(' | '),
  ),
);
await page.setContent(
  `<body style="margin:0;background:#000">${shots.map((b) => `<img style="display:block;width:960px" src="data:image/png;base64,${b.toString('base64')}">`).join('')}</body>`,
);
await page.setViewportSize({ width: 960, height: 540 * shots.length });
writeFileSync('dist/swell.png', await page.screenshot({ fullPage: true }));
console.log(logs.length ? logs.join(' | ') : 'no errors');
await browser.close();
