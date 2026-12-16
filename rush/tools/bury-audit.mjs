// What has been put INSIDE the rock?  node tools/bury-audit.mjs <track> [least fraction buried = 0.5]
// (The owner: "review and audit for poorly placed props like buildings almost entirely inside rock and barely visible".)
// Every placed prop is measured: how much of it (by its corners) is under the ground (the land, and whatever else a world says
// is ground: `_hAt`), or inside one of the big rocks that stand on it (anything named like a rock: a stack, a butte, a slab, a
// standing stone, a geode, a cone). Rocks and plants themselves are not listed: a rock is meant to be in the ground.
// Printed: each kind with any instance at least that much buried, how many, and the worst few with where they are (x,y,z),
// the road sample nearest and how far off it is.
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id, least = '0.5'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
const logs = [];
page.on('pageerror', (e) => logs.push(e.message));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=high&sky=128x16&nodr&keepgeo`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
const out = await page.evaluate((least) => {
  const S = window.__game.world.scenery,
    t = window.__game.world.track,
    hAt = typeof S._hAt === 'function' ? (x, z) => S._hAt(x, z) : (x, z) => S.groundAt(x, z, -1e9),
    ROCK = /rock|boulder|butte|slab|hoodoo|monolith|geode|crystal|hornito|volcano|stack|spire|crag|stone|plant|tree|cactus|bush|grass|reed|fern|coral|kelp|rib|bone|mound|scree|ember|hang|overhang|fissure|chute|mouth/i,
    CELL = 40,
    grid = new Map(),
    rocks = [];
  // the big rocks: each as the ellipsoid that fits in its box
  for (const b of S.sc.batches.values()) {
    const P = S.props[b.prop];
    if (!P || !P.solid || !/rock|boulder|butte|slab|hoodoo|monolith|geodegiant|hornito|volcano|stack|spire|crag/i.test(b.prop)) continue;
    P.solid.computeBoundingBox();
    const bb = P.solid.boundingBox,
      c = [(bb.min.x + bb.max.x) / 2, (bb.min.y + bb.max.y) / 2, (bb.min.z + bb.max.z) / 2],
      h = [(bb.max.x - bb.min.x) / 2, (bb.max.y - bb.min.y) / 2, (bb.max.z - bb.min.z) / 2];
    if (Math.min(h[0], h[1], h[2]) < 1.5) continue;
    for (let i = 0; i < b.mats.length; i += 16) {
      const m = b.mats,
        ax = [m[i], m[i + 1], m[i + 2]],
        ay = [m[i + 4], m[i + 5], m[i + 6]],
        az = [m[i + 8], m[i + 9], m[i + 10]],
        sx = Math.hypot(...ax),
        sy = Math.hypot(...ay),
        sz = Math.hypot(...az);
      if (Math.min(h[0] * sx, h[1] * sy, h[2] * sz) < 2.5) continue;
      const r = {
        prop: b.prop,
        i,
        o: [m[i + 12] + ax[0] * c[0] + ay[0] * c[1] + az[0] * c[2], m[i + 13] + ax[1] * c[0] + ay[1] * c[1] + az[1] * c[2], m[i + 14] + ax[2] * c[0] + ay[2] * c[1] + az[2] * c[2]],
        ux: ax.map((v) => v / sx),
        uy: ay.map((v) => v / sy),
        uz: az.map((v) => v / sz),
        r: [h[0] * sx * 0.8, h[1] * sy * 0.8, h[2] * sz * 0.8],
      };
      rocks.push(r);
      const R = Math.max(r.r[0], r.r[2]);
      for (let gx = Math.floor((r.o[0] - R) / CELL); gx <= Math.floor((r.o[0] + R) / CELL); gx++)
        for (let gz = Math.floor((r.o[2] - R) / CELL); gz <= Math.floor((r.o[2] + R) / CELL); gz++) {
          const k = gx + ',' + gz;
          (grid.get(k) || grid.set(k, []).get(k)).push(r);
        }
    }
  }
  const inRock = (x, y, z, self) => {
    for (const r of grid.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) || []) {
      if (r === self) continue;
      const dx = x - r.o[0],
        dy = y - r.o[1],
        dz = z - r.o[2],
        a = (dx * r.ux[0] + dy * r.ux[1] + dz * r.ux[2]) / r.r[0],
        b = (dx * r.uy[0] + dy * r.uy[1] + dz * r.uy[2]) / r.r[1],
        c = (dx * r.uz[0] + dy * r.uz[1] + dz * r.uz[2]) / r.r[2];
      if (a * a + b * b + c * c < 1) return r.prop;
    }
    return null;
  };
  const kinds = {};
  for (const b of S.sc.batches.values()) {
    const P = S.props[b.prop];
    if (!P || !P.solid || ROCK.test(b.prop)) continue;
    const A = P.solid.attributes.position,
      step = Math.max(1, Math.floor(A.count / 240));
    if (A.count < 8) continue;
    for (let i = 0; i < b.mats.length; i += 16) {
      const m = b.mats;
      let n = 0,
        under = 0,
        rock = 0,
        what = '';
      for (let v = 0; v < A.count; v += step) {
        const px = A.getX(v),
          py = A.getY(v),
          pz = A.getZ(v),
          x = m[i] * px + m[i + 4] * py + m[i + 8] * pz + m[i + 12],
          y = m[i + 1] * px + m[i + 5] * py + m[i + 9] * pz + m[i + 13],
          z = m[i + 2] * px + m[i + 6] * py + m[i + 10] * pz + m[i + 14];
        n++;
        if (y < hAt(x, z) - 0.4) under++;
        else {
          const r = inRock(x, y, z, null);
          if (r) {
            rock++;
            what = r;
          }
        }
      }
      const f = (under + rock) / n;
      if (f < least) continue;
      const k = (kinds[b.prop] = kinds[b.prop] || { n: 0, worst: [] });
      k.n++;
      k.worst.push({ f, x: m[i + 12], y: m[i + 13], z: m[i + 14], in: rock > under ? what : 'the ground' });
    }
  }
  const lines = [];
  for (const [name, k] of Object.entries(kinds).sort((a, b) => b[1].n - a[1].n)) {
    k.worst.sort((a, b) => b.f - a.f);
    lines.push(
      `${name} ×${k.n}: ` +
        k.worst
          .slice(0, 6)
          .map((w) => {
            let best = 1e18,
              bu = 0;
            for (let u = 0; u < t.count; u += 4) {
              const d = (t.pos[u * 3] - w.x) ** 2 + (t.pos[u * 3 + 2] - w.z) ** 2;
              if (d < best) {
                best = d;
                bu = u;
              }
            }
            return `${Math.round(w.f * 100)}% in ${w.in} at ${w.x.toFixed(0)},${w.y.toFixed(0)},${w.z.toFixed(0)} (u ${bu}, ${Math.sqrt(best).toFixed(0)} m off)`;
          })
          .join(' | '),
    );
  }
  return lines;
}, +least);
console.log(`${id}: ${out.length} kinds of thing with an instance at least ${Math.round(+least * 100)}% buried`);
for (const l of out) console.log('   ' + l);
console.log(logs.join('|') || 'no errors');
await browser.close();
