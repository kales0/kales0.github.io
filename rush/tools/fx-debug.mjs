// The screen effects' own numbers (bloom, exposure, the passes that ran) at a point on a circuit: node tools/fx-debug.mjs <circuit> <s metres> [wait ms]
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , track, s0, wait = '3000'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
await page.goto('file://' + resolve('dist/index.html') + `#track=${track}&q=med&autostart=race&auto=1&sky=256x24&nodr`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(5000);
await page.evaluate(([s]) => window.__game.debugTeleport(+s, 90), [s0]);
await page.waitForTimeout(+wait);
console.log(
  JSON.stringify(
    await page.evaluate(() => {
      const g = window.__game,
        sc = g.world.scenery,
        sh = sc._show,
        fx = sh.fx,
        d = fx.d,
        by = {},
        cam = g.gfx.camera.position;
      let near = null;
      for (let i = 0; i < fx.max; i++) {
        const o = i * 16,
          age = fx.time - d[o + 3];
        if (age < 0 || age > d[o + 7]) continue;
        const k = d[o + 12] + '/' + d[o + 14];
        by[k] = (by[k] || 0) + 1;
        if (d[o + 14] === 4) {
          const dist = Math.hypot(d[o] - cam.x, d[o + 1] - cam.y, d[o + 2] - cam.z);
          if (!near || dist < near[0]) near = [Math.round(dist), Math.round(d[o + 1] - cam.y), d[o + 8], d[o + 9]];
        }
      }
      return { T: sh.st.T, time: fx.time, visible: fx.mesh.visible, by, near, speed: sh.speed, hint: sh.hint, u0: sh.st.u0, lit: fx.mat.uniforms.uLit.value };
    }),
  ),
);
await browser.close();
