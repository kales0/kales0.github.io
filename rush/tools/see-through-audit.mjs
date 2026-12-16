// Can anything be seen through? Rays from cameras round a place name every surface they meet and count each one that sees INTO something.
//   node tools/see-through-audit.mjs <track> ring|roads "x,y,z"      (or: scan|ray "cx,cy,cz:tx,ty,tz" …; all of it below)
//
// (The owner, of the Deeps' volcano: "this volcano I have xray vision up through it". Two guesses at the cause had been
// made and taken out; this measures instead, and it found the crater wound facing down.) Nothing is rendered: the
// triangles are the ones the page holds, moved by each mesh's own matrix, hidden meshes left out, so it reads the same in
// the cloud and on a graphics card.
//
//   … ray  "cx,cy,cz:tx,ty,tz" "px,py" …    EVERY surface under those places in that camera's picture (px, py: 0..1 across
//        and down), nearest first: how far, where, which mesh and triangle, which side of it was struck and whether from
//        above or below, whether it is DRAWN from that side, and how its material is drawn (side, depth write and test,
//        see-through, blending, draw order, layers). Props are looked at copy by copy.
//   … scan "cx,cy,cz:tx,ty,tz" …            a grid of rays over each picture, and every ray that saw INTO something within
//        NEAR metres of the look point: it went through the back of a surface that is drawn from one side only; or what it
//        sees is a sheet struck from below; or what it sees has another solid surface straight above it. The rule, and why
//        it holds, is in see-through-audit.page.js (`scan`). Plain meshes only: props are not in it.
//   … ring "x,y,z"                          the same from a ring of cameras round x,y,z: eight bearings at 80, 140, 260,
//        500 and 900 m, each 3, 25 and 90 m over whatever stands there (so none is inside the rock)
//   … roads "x,y,z"                         the same from the driver's eye, every 20 m of every road (the circuit and its
//        routes) within 450 m of x,y,z
// The part that runs in the page is tools/see-through-audit.page.js (`window.__xr`), a file of its own so that the same text
// can be run on the owner's card: paste it into his Chrome, then `__xr.stand(pos, look, 55)` and `__xr.ray(px, py)` or
// `__xr.view(pos, look, 160, 90, 150)`.
// Environment: Q=low|medium|high (high), FOV (55), GRID=160x90, NEAR=150, SKIP='track|glowbake' (a pattern: surfaces of
// that name are not counted: the road and what is built on it, and the lights baked out of props), HASH (added to the
// address, e.g. "&landmerge=0"), OUT (a file for the whole result as JSON).
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { readFileSync, writeFileSync } from 'node:fs';
const [, , id, mode, ...rest] = process.argv;
const q = process.env.Q || 'high';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
const logs = [];
page.on('pageerror', (e) => logs.push(e.message));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=${q}&autostart=race&auto=1&sky=256x24&nodr&keepgeo${process.env.HASH || ''}`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(3000);

await page.evaluate(readFileSync('tools/see-through-audit.page.js', 'utf8'));

const FOV = +(process.env.FOV || 55),
  [GW, GH] = (process.env.GRID || '160x90').split('x').map(Number),
  NEAR = +(process.env.NEAR || 150),
  SKIP = process.env.SKIP || 'track|glowbake';
// (the game's free camera, so that a still taken afterwards is from the same place; and the camera itself, at once, so that
//  the rays do not wait on a frame)
const setCam = (c, l) =>
  page.evaluate(
    ([c, l, fov]) => {
      window.__cam = { pos: c, look: l, fov };
      window.__xr.stand(c, l, fov);
    },
    [c, l, FOV],
  );
const result = { track: id, quality: q, mode, fov: FOV, views: [] };
if (mode === 'ray') {
  const [c, l] = rest[0].split(':').map((s) => s.split(',').map(Number));
  await setCam(c, l);
  for (const p of rest.slice(1)) {
    const [px, py] = p.split(',').map(Number);
    result.views.push({
      cam: c,
      look: l,
      px,
      py,
      ...(await page.evaluate(
        ([c, l, fov, px, py]) => {
          window.__xr.stand(c, l, fov);
          return window.__xr.ray(px, py);
        },
        [c, l, FOV, px, py],
      )),
    });
  }
} else {
  let views = [];
  if (mode === 'ring' || mode === 'roads') {
    const P = rest[0].split(',').map(Number);
    views = await page.evaluate(([mode, P]) => window.__xr[mode](P), [mode, P]);
  } else
    views = rest.map((v) => {
      const [cam, look] = v.split(':').map((s) => s.split(',').map(Number));
      return { cam, look, name: 'camera' };
    });
  for (const v of views) {
    await setCam(v.cam, v.look);
    const r = await page.evaluate(
      ([c, l, fov, gw, gh, near, skip]) => {
        window.__xr.stand(c, l, fov);
        return window.__xr.view(c, l, gw, gh, near, new RegExp(skip));
      },
      [v.cam, v.look, FOV, GW, GH, NEAR, SKIP],
    );
    result.views.push({ ...v, ...r });
  }
}
if (process.env.OUT) writeFileSync(process.env.OUT, JSON.stringify(result, null, 1));
if (mode === 'ray') console.log(JSON.stringify(result, null, 1));
else {
  let worst = 0,
    total = 0;
  const all = {};
  for (const v of result.views) {
    worst = Math.max(worst, v.flagged);
    total += v.flagged;
    for (const k in v.cats) all[k] = (all[k] || 0) + v.cats[k];
    if (v.flagged) console.log(`${v.name} [${v.cam.join(', ')}]: ${v.flagged} of ${v.rays} rays saw into something ` + JSON.stringify(v.cats));
  }
  console.log(
    `${result.views.length} views, ${result.views.filter((v) => v.flagged).length} of them saw into something; ${total} rays in all, ${worst} in the worst view`,
  );
  console.log(JSON.stringify(all, null, 1));
}
console.log(logs.join('\n') || 'no errors');
await browser.close();
