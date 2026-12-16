// Where a quality tier's triangles go, by kind of thing: node tools/tri-budget.mjs [q, default low]
// (of whichever circuit comes up behind the menu: it names none, and the game now picks that one at random)
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
await page.goto('file://' + resolve('dist/index.html') + '#q=' + (process.argv[2] || 'low') + '&sky=256x20&nodr&keepgeo');
await page.waitForFunction('window.__ready===true', null, { timeout: 180000 });
await page.waitForTimeout(2500);
const r = await page.evaluate(() => {
  const g = window.__game,
    sc = g.world.scenery,
    out = {};
  const tri = (geo) => (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
  for (const b of sc.sc.built) {
    const t = tri(b.solid.geometry) * b.solid.count + (b.glow ? tri(b.glow.geometry) * b.glow.count : 0);
    out[b.prop] = (out[b.prop] || 0) + t;
  }
  let track = 0,
    gates = 0;
  g.world.trackMesh.group.traverse((o) => {
    if (!o.visible) return;
    if (o.isInstancedMesh) {
      gates += tri(o.geometry) * o.count;
    } else if (o.isMesh) track += tri(o.geometry);
  });
  out._gatesAndLights = gates;
  let terrain = 0,
    other = 0;
  sc.group.children.forEach((o) => {
    if (o.isInstancedMesh) return;
    if (o.isMesh && o.material === sc.terrainMat) terrain += tri(o.geometry);
  });
  out._track = track;
  out._terrain = terrain;
  out._crowd = sc.crowdMesh ? tri(sc.crowdMesh.geometry) * sc.crowdMesh.count : 0;
  return Object.entries(out)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 22)
    .map(([k, v]) => `${k} ${(v / 1000).toFixed(0)}k`);
});
console.log(r.join('  '));
await browser.close();
