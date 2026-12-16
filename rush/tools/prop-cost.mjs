// Which props a frame is drawing at a place, and how many triangles each: node tools/prop-cost.mjs <track> <s metres> [quality]
// The car is put at s; every square of every prop that is switched on and inside the camera's view is counted (its near or far
// version, whichever is showing, and its lights), with whether it is also being drawn into the shadow maps. Exact, unlike
// where-cost.mjs's per-prop column (which times frames while the car drives on).
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , track, s = '0', q = 'medium'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
await page.goto('file://' + resolve('dist/index.html') + `#track=${track}&q=${q}&autostart=race&auto=1&sky=128x16&nodr&keepgeo`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(3000);
await page.evaluate((s) => window.__game.debugTeleport(+s, 70, 0, ''), s);
await page.waitForTimeout(900);
const out = await page.evaluate(() => {
  const g = window.__game,
    sc = g.world.scenery.sc,
    cam = g.gfx.camera,
    m = cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse).elements,
    P = [];
  for (const [a, sg] of [
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [2, 1],
    [2, -1],
  ]) {
    const p = [m[3] + sg * m[a], m[7] + sg * m[4 + a], m[11] + sg * m[8 + a], m[15] + sg * m[12 + a]],
      l = Math.hypot(p[0], p[1], p[2]);
    P.push(p.map((v) => v / l));
  }
  const tri = (geo) => (geo ? (geo.index ? geo.index.count : geo.attributes.position.count) / 3 : 0),
    T = {};
  let all = 0,
    sh = 0;
  for (const b of sc.built) {
    const on = b.solid.visible || (b.lo && b.lo.visible);
    if (!on) continue;
    const c = b.c;
    if (P.some((p) => p[0] * c.x + p[1] * c.y + p[2] * c.z + p[3] < -b.r)) continue;
    const mesh = b.lo && b.lo.visible ? b.lo : b.solid,
      t = mesh.count * tri(mesh.geometry) + (b.glow && b.glow.visible ? b.glow.count * tri(b.glow.geometry) : 0),
      e = (T[b.prop] = T[b.prop] || [0, 0, 0, '']);
    e[0] += mesh.count;
    e[1] += t;
    e[2]++;
    if (mesh.castShadow) {
      e[3] = 'shadow';
      sh += mesh.count * tri(mesh.geometry);
    }
    all += t;
  }
  return {
    frame: g.gfx.renderer.info.render.triangles,
    calls: g.gfx.renderer.info.render.calls,
    props: Math.round(all),
    shadowed: Math.round(sh),
    top: Object.entries(T)
      .sort((a, b) => b[1][1] - a[1][1])
      .slice(0, 34)
      .map(([k, v]) => `${k} ×${v[0]} ${Math.round(v[1] / 1000)}k in ${v[2]}${v[3] ? ' +shadow' : ''}`),
  };
});
console.log(
  `${track} at ${s} m (${q}): frame ${Math.round(out.frame / 1000)}k triangles, ${out.calls} draws; props in view ${Math.round(out.props / 1000)}k, of which casting shadows ${Math.round(out.shadowed / 1000)}k`,
);
console.log(out.top.join('\n'));
await browser.close();
