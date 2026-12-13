// What one frame of each circuit costs: draw calls, triangles, and what is held. node tools/frame-cost.mjs [q] [track …]
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , q = 'high', ...only0] = process.argv;
const noChunk = only0.includes('nochunk'),
  only = only0.filter((x) => x !== 'nochunk');
const { circuitWorlds } = await import('./registry.mjs');
const ids = only.length ? only : Object.keys(circuitWorlds());
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
for (const id of ids) {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  if (noChunk)
    await page.addInitScript(() => {
      globalThis.__noChunk = true;
    });
  await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=${q}&autostart=race&auto=1&sky=128x16&nodr`);
  while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(400);
  await page.waitForTimeout(2500);
  // (the same three places every time: off the car, on the free camera, at a third, half and four fifths of the way round, 25 m up, looking along the road)
  console.log(
    id.padEnd(12) +
      (await page.evaluate(async () => {
        const G = window.__game,
          R = G.gfx.renderer,
          i = R.info,
          t = G.track,
          raf = () => new Promise((r) => requestAnimationFrame(r));
        for (let k = 0; k < 400 && !G.free; k++) {
          G.toggleFree();
          await raf();
        }
        let c1 = 0,
          t1 = 0;
        i.autoReset = false;
        for (const f of [0.33, 0.5, 0.8]) {
          const u = Math.floor(t.count * f),
            x = t.pos[u * 3],
            y = t.pos[u * 3 + 1],
            z = t.pos[u * 3 + 2],
            u2 = (u + 30) % t.count;
          G.free.pos.set(x, y + 25, z);
          G.free.yaw = Math.atan2(-(t.pos[u2 * 3] - x), -(t.pos[u2 * 3 + 2] - z));
          G.free.pitch = -0.2;
          for (let k = 0; k < 4; k++) await raf();
          i.reset();
          await raf();
          c1 += i.render.calls / 3;
          t1 += i.render.triangles / 3;
        }
        c1 = Math.round(c1);
        i.autoReset = true;
        const S = G.world.scenery;
        let meshes = 0,
          mats = new Set(),
          pts = 0;
        G.gfx.scene.traverse((o) => {
          if (o.isMesh || o.isPoints) {
            meshes++;
            if (o.isPoints) pts++;
            for (const m of [].concat(o.material)) mats.add(m);
          }
        });
        return ` draws/frame ${c1}  tris/frame ${(t1 / 1000).toFixed(0)}k  | objects ${meshes} (points ${pts})  materials ${mats.size}  programs ${i.programs.length}  geometries ${i.memory.geometries}  textures ${i.memory.textures} | props ${S.stats.props} in ${S.stats.draws} batches`;
      })),
  );
  await page.close();
}
await browser.close();
