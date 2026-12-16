// EVERY PROP OF A CIRCUIT, measured, so that a person can judge which are sketches: node tools/prop-census.mjs <track> [quality]
// For each kind of prop that was placed: how many, how big, how many triangles (and how many of those glow), how many colours it is
// painted in, how many separate parts it is made of, whether it moves and by what, and how near the road its nearest ones stand.
// SEEN: how much it is looked at (how many, how big, how near). ROUGH: few triangles and few colours for its size. The list is
// sorted by seen × rough: the top of it is where a sketch does the most harm. Also the one-off meshes with a name (set pieces).
// → review/props-<track>.json (everything) and a table on the console.
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { writeFileSync, mkdirSync } from 'node:fs';
const [, , id = 'deeps', q = 'high'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=${q}&autostart=race&auto=1&sky=64x8&nodr&keepgeo`, { timeout: 0 });
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(1500);
const data = await page.evaluate(() => {
  const G = window.__game,
    S = G.world.scenery,
    T = G.world.track,
    n = T.count,
    by = {};
  const tris = (g) => (g ? (g.index ? g.index.count : g.attributes.position.count) / 3 : 0);
  const parts = (g) => {
    // separate pieces: connected groups of triangles, by shared vertex positions (a box and a cone on it are two)
    if (!g) return 0;
    const p = g.attributes.position,
      ix = g.index,
      key = new Map(),
      par = [];
    const find = (a) => {
      while (par[a] !== a) a = par[a] = par[par[a]];
      return a;
    };
    const idOf = (i) => {
      const k = Math.round(p.getX(i) * 50) + ',' + Math.round(p.getY(i) * 50) + ',' + Math.round(p.getZ(i) * 50);
      if (!key.has(k)) {
        key.set(k, par.length);
        par.push(par.length);
      }
      return key.get(k);
    };
    const m = ix ? ix.count : p.count;
    for (let t = 0; t < m; t += 3) {
      const a = find(idOf(ix ? ix.getX(t) : t)),
        b = find(idOf(ix ? ix.getX(t + 1) : t + 1)),
        c = find(idOf(ix ? ix.getX(t + 2) : t + 2));
      par[b] = a;
      par[find(c)] = a;
    }
    const roots = new Set();
    for (let i = 0; i < par.length; i++) roots.add(find(i));
    return roots.size;
  };
  const colours = (g) => {
    if (!g || !g.attributes.color) return 0;
    const c = g.attributes.color,
      set = new Set();
    for (let i = 0; i < c.count; i += Math.max(1, Math.floor(c.count / 4000))) set.add(Math.round(c.getX(i) * 12) + ',' + Math.round(c.getY(i) * 12) + ',' + Math.round(c.getZ(i) * 12));
    return set.size;
  };
  for (const b of S.sc.built) {
    if (b.isLo) continue;
    const name = b.prop,
      def = S.sc.props[name] || {},
      m = b.solid || b.glow;
    if (!m) continue;
    const e = by[name] || (by[name] = { name, count: 0, near: 1e9, nearAt: null, sizes: [] });
    if (!e.tris) {
      const gs = b.solid && b.solid.geometry,
        gg = b.glow && b.glow.geometry;
      if (gs && !gs.boundingBox) gs.computeBoundingBox();
      if (gg && !gg.boundingBox) gg.computeBoundingBox();
      const bb = (gs || gg).boundingBox;
      e.tris = Math.round(tris(gs) + tris(gg));
      e.glow = Math.round(tris(gg));
      e.dim = [bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z].map((v) => +v.toFixed(1));
      e.colours = colours(gs) + colours(gg);
      e.parts = parts(gs) + parts(gg);
      e.anim = def.anim || null;
      e.glowAnim = def.glowAnim || null;
      e.lights = !!def.lights;
      e.air = def.air || null;
    }
    const a = m.instanceMatrix.array,
      cnt = m.count;
    e.count += cnt;
    for (let i = 0; i < cnt; i += Math.max(1, Math.floor(cnt / 40))) {
      const x = a[i * 16 + 12],
        y = a[i * 16 + 13],
        z = a[i * 16 + 14],
        sc = Math.hypot(a[i * 16], a[i * 16 + 1], a[i * 16 + 2]);
      e.sizes.push(sc);
      let best = 1e9,
        bu = 0;
      for (let u = 0; u < n; u += 6) {
        const d = (x - T.pos[u * 3]) ** 2 + (y - T.pos[u * 3 + 1]) ** 2 + (z - T.pos[u * 3 + 2]) ** 2;
        if (d < best) {
          best = d;
          bu = u;
        }
      }
      best = Math.sqrt(best);
      if (best < e.near) {
        e.near = best;
        e.nearAt = [Math.round(x), Math.round(y), Math.round(z), bu];
      }
    }
  }
  const list = Object.values(by).map((e) => {
    e.sizes.sort((a, b) => a - b);
    e.scale = +e.sizes[Math.floor(e.sizes.length / 2)].toFixed(2);
    delete e.sizes;
    e.near = Math.round(e.near);
    const size = Math.max(...e.dim) * e.scale;
    e.size = +size.toFixed(1);
    // how much it is looked at: more of them, bigger, nearer
    e.seen = +((Math.sqrt(e.count) * size) / (e.near + 15)).toFixed(2);
    // how much of a sketch: triangles and colours and parts are few for something that size
    e.rough = +(1 / (1 + (e.tris / 60) * (0.4 + 0.2 * Math.min(8, e.colours)) * (0.5 + 0.1 * Math.min(20, e.parts)) / Math.max(1, Math.sqrt(size / 3)))).toFixed(3);
    e.score = +(e.seen * e.rough).toFixed(3);
    return e;
  });
  // the one-off meshes with names
  const named = [];
  S.group.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || !o.geometry) return;
    named.push({ name: o.name || '(no name)', tris: Math.round(tris(o.geometry)) });
  });
  const sets = {};
  for (const m of named) {
    const e = sets[m.name] || (sets[m.name] = { name: m.name, n: 0, tris: 0 });
    e.n++;
    e.tris += m.tris;
  }
  return { props: list.sort((a, b) => b.score - a.score), sets: Object.values(sets).sort((a, b) => b.tris - a.tris) };
});
mkdirSync('review', { recursive: true });
writeFileSync(`review/props-${id}.json`, JSON.stringify(data));
const moving = data.props.filter((p) => p.anim || p.glowAnim).length;
console.log(`── ${id}: ${data.props.length} kinds of prop placed, ${data.props.reduce((a, p) => a + p.count, 0)} of them in all; ${moving} kinds move; ${data.sets.length} named one-off meshes`);
console.log('   score  seen rough  name                 count  size  tris(glow) colours parts  moves        nearest');
for (const p of data.props.slice(0, +process.env.TOP || 40))
  console.log(
    `   ${p.score.toFixed(2).padStart(5)} ${p.seen.toFixed(1).padStart(5)} ${p.rough.toFixed(2).padStart(5)}  ${p.name.padEnd(20)} ${String(p.count).padStart(5)} ${String(p.size).padStart(5)}  ${String(p.tris).padStart(5)}(${p.glow}) ${String(p.colours).padStart(5)} ${String(p.parts).padStart(5)}  ${(p.anim || p.glowAnim || '-').toString().slice(0, 12).padEnd(12)} ${p.near} m @${p.nearAt ? p.nearAt[3] : ''}`,
  );
await browser.close();
