// What a frame costs at one place on a circuit, by kind of thing and by prop: each is hidden in turn and the frame drawn again; the difference is
// what it was costing (shadow passes included).   node tools/where-cost.mjs <circuit> <s metres> [quality]
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id = 'deeps', s = '6900', q = 'medium'] = process.argv;
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=${q}&autostart=race&auto=1&sky=128x16&nodr&keepgeo`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(3000);
await page.evaluate((s) => window.__game.debugTeleport(+s, 80), s);
await page.waitForTimeout(2500);
const r = await page.evaluate(async () => {
  const g = window.__game,
    W = g.world,
    sc = W.scenery,
    info = g.gfx.renderer.info;
  const snap = async () => {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return [info.render.calls, Math.round(info.render.triangles / 1000)];
  };
  const out = {};
  out.all = await snap();
  const isl = new Set(sc.islands.map((i) => i.mesh)),
    groups = { terrain: [...isl], props: [], road: [], other: [] },
    byProp = {};
  for (const b of sc.sc.built) {
    for (const m of [b.solid, b.glow]) if (m && m.isMesh) (byProp[b.prop] = byProp[b.prop] || []).push(m);
  }
  sc.group.traverse((o) => {
    if (o.isInstancedMesh) groups.props.push(o);
    else if ((o.isMesh || o.isPoints) && !isl.has(o)) groups.other.push(o);
  });
  W.trackMesh.group.traverse((o) => {
    if (o.isMesh) groups.road.push(o);
  });
  const cost = async (list) => {
    // (taken out of every camera's sight by its layers, not by `visible`: the game sets that itself each frame, near and far)
    const base = await snap(), // (the car is still being driven: measured against the frame just before, not the first one)
      was = list.map((o) => o.layers.mask);
    list.forEach((o) => (o.layers.mask = 0));
    const a = await snap();
    list.forEach((o, i) => (o.layers.mask = was[i]));
    return [base[0] - a[0], base[1] - a[1]];
  };
  for (const [k, list] of Object.entries(groups)) out[k + ' (' + list.length + ')'] = await cost(list);
  const P = [];
  for (const [k, list] of Object.entries(byProp)) {
    const c = await cost(list);
    if (c[1] > 8 || c[0] > 6) P.push([k, c[0], c[1]]);
  }
  out.props = P.sort((a, b) => b[2] - a[2])
    .slice(0, 22)
    .map((p) => p.join(' '));
  return out;
});
console.log(JSON.stringify(r, null, 1));
await browser.close();
