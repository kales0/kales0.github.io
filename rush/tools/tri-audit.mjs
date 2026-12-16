// What is being drawn, and how much of it? Puts the car at each place and lists what the frame costs there: the renderer's own
// count of triangles and draw calls, and then every visible mesh's triangles (instances counted), biggest first, by name.
// (Frustum culling is not allowed for: this is what COULD be drawn from there, which is what a wide view down a canyon draws.)
//   node tools/tri-audit.mjs <track> <s metres>[,<s>…] [quality=high] [top=18]
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , track = 'deeps', list = '100', q = 'high', top = '18'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
await page.goto('file://' + resolve('dist/index.html') + `#track=${track}&q=${q}&autostart=race&auto=1&sky=128x16&nodr&keepgeo`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(4000);
for (const s of list.split(',')) {
  await page.evaluate((s) => window.__game.debugTeleport(+s, 70, 0, ''), s);
  await page.waitForTimeout(1500);
  const r = await page.evaluate((top) => {
    const g = window.__game,
      by = new Map();
    let all = 0;
    // (an instanced batch of props has no name of its own: the scenery knows which prop each is)
    const prop = new Map();
    for (const b of (g.world.scenery.sc && g.world.scenery.sc.built) || []) {
      if (b.solid) prop.set(b.solid, b.prop);
      if (b.glow) prop.set(b.glow, b.prop + ' (glow)');
      if (b.lo) prop.set(b.lo, b.prop + ' (lod)');
    }
    g.gfx.scene.traverseVisible((o) => {
      if (!o.isMesh && !o.isPoints) return;
      const geo = o.geometry;
      if (!geo) return;
      const n = ((geo.index ? geo.index.count : geo.attributes.position ? geo.attributes.position.count : 0) / 3) * (o.isInstancedMesh ? o.count : 1);
      let name = prop.get(o) || o.name || (o.parent && o.parent.name) || o.type;
      name = String(name)
        .replace(/[0-9]+$/, '#')
        .slice(0, 44);
      const e = by.get(name) || { tris: 0, draws: 0 };
      e.tris += n;
      e.draws++;
      by.set(name, e);
      all += n;
    });
    return {
      frame: { tris: g.gfx.renderer.info.render.triangles, calls: g.gfx.renderer.info.render.calls },
      visible: Math.round(all),
      top: [...by.entries()]
        .sort((a, b) => b[1].tris - a[1].tris)
        .slice(0, +top)
        .map(([k, v]) => `${k}: ${Math.round(v.tris / 1000)}k in ${v.draws}`),
    };
  }, top);
  console.log(`s=${s}  frame ${Math.round(r.frame.tris / 1000)}k tris, ${r.frame.calls} calls;  visible meshes ${Math.round(r.visible / 1000)}k`);
  for (const l of r.top) console.log('   ' + l);
}
await browser.close();
