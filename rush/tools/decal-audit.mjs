// Where a circuit's models spend triangles on things a texture or a decal could draw: node tools/decal-audit.mjs <track> [rows=40]
// Every prop is built again part by part (PropDef `audit`), and each part is put in a class:
//   PLATE  thin against its own size (a panel, a strip, a stripe, a letter, a hatch, a pane lying on a face)
//   TINY   smaller than 2 % of the prop (rivets, bolts, studs, small lamps)
//   REPEAT one of eight or more parts of the same size and triangle count (slats, louvres, window grids, rungs, posts)
// The cost is that class's triangles times how many of the prop the circuit places. A class is a QUESTION, not a verdict:
// a railing is a repeat and must stay geometry where it is seen against the sky; a row of rivets on a hull need not.
// DECALS (world/Geo.js `decal`) are counted apart, in their own column: a decal is two triangles laid on a face, not a part,
// and is never a plate, tiny or a repeat (PropDef `audit` gives the parts without them, and the number of decals third).
// Writes review/decal-<track>.txt. One-off meshes that are not kit props (landmarks in src/world/props/*.js, ships, creatures) are not counted here.
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { writeFileSync, mkdirSync } from 'node:fs';
const [, , id, rows = '40'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=high&autostart=race&auto=1&sky=128x16&nodr&keepgeo`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(2000);
const out = await page.evaluate(() => {
  const sc = window.__game.world.scenery,
    n = {};
  for (const b of sc.sc.batches.values()) n[b.prop] = (n[b.prop] || 0) + b.mats.length / 16;
  const R = [];
  for (const name of Object.keys(sc.props)) {
    const P = sc.props[name];
    if (!P || !P.audit) continue;
    let a;
    try {
      a = P.audit();
    } catch (e) {
      continue;
    }
    const parts = a[0].concat(a[1]);
    if (!parts.length) continue;
    const size = P.solid.boundingSphere.radius * 2;
    let all = 0,
      plate = 0,
      tiny = 0,
      rep = 0,
      nPlate = 0,
      nTiny = 0;
    const groups = new Map(),
      cls = new Array(parts.length).fill('');
    parts.forEach((p, i) => {
      all += p[0];
      if (p[1] < size * 0.02) {
        cls[i] = 't';
        tiny += p[0];
        nTiny++;
      } else if (p[2] <= Math.max(0.06, size * 0.006) && p[1] >= p[2] * 5) {
        cls[i] = 'p';
        plate += p[0];
        nPlate++;
      }
      const k = p[0] + '/' + p[1].toFixed(2) + '/' + p[2].toFixed(2);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(i);
    });
    let nRep = 0;
    for (const g of groups.values())
      if (g.length >= 8)
        for (const i of g)
          if (!cls[i]) {
            rep += parts[i][0];
            nRep++;
          }
    const decals = a[2] || 0;
    R.push({ name, placed: n[name] || 0, size: +size.toFixed(1), parts: parts.length, all, plate, nPlate, tiny, nTiny, rep, nRep, decals, far: !!P.lod });
  }
  return R;
});
await browser.close();
for (const r of out) {
  r.cand = r.plate + r.tiny + r.rep;
  r.world = r.cand * r.placed;
}
out.sort((a, b) => b.world - a.world || b.cand - a.cand);
const k = (v) => (v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : v >= 1000 ? (v / 1000).toFixed(1) + 'k' : '' + v),
  pad = (s, w) => ('' + s).padEnd(w),
  L = [];
L.push(`DECAL AUDIT, ${id}: props by (triangles in plates + tiny parts + repeats) x placed. See the top of tools/decal-audit.mjs for what the classes mean.`);
L.push(
  pad('prop', 16) +
    pad('placed', 8) +
    pad('size m', 8) +
    pad('tris', 8) +
    pad('plates', 14) +
    pad('tiny', 14) +
    pad('repeats', 14) +
    pad('cand %', 8) +
    pad('x placed', 10) +
    pad('decals', 8) +
    'far',
);
let tw = 0,
  ta = 0,
  td = 0;
for (const r of out) {
  tw += r.world;
  ta += r.all * r.placed;
  td += r.decals * r.placed;
}
for (const r of out.slice(0, +rows))
  L.push(
    pad(r.name, 16) +
      pad(r.placed, 8) +
      pad(r.size, 8) +
      pad(k(r.all), 8) +
      pad(`${k(r.plate)} (${r.nPlate})`, 14) +
      pad(`${k(r.tiny)} (${r.nTiny})`, 14) +
      pad(`${k(r.rep)} (${r.nRep})`, 14) +
      pad(r.all ? Math.round((100 * r.cand) / r.all) : 0, 8) +
      pad(k(r.world), 10) +
      pad(r.decals, 8) +
      (r.far ? 'yes' : 'no'),
  );
L.push(
  `TOTAL placed prop triangles (near versions): ${k(ta)}; in candidate classes: ${k(tw)} (${Math.round((100 * tw) / (ta || 1))} %); decals placed: ${k(td)} (${k(td * 2)} triangles, not in the totals)`,
);
mkdirSync('review', { recursive: true });
writeFileSync(`review/decal-${id}.txt`, L.join('\n') + '\n');
console.log(L.join('\n'));
