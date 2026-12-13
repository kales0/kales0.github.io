// The picture of each circuit that the course select screen shows: the view the cup screen's camera gives of a chosen stretch of the road,
// as the game draws it, written into src/ui/thumbs.js as small JPEGs. Run it when a world's look has changed or a circuit has been added, then build.
//   node tools/thumbs.mjs [circuit …]        (no names: every circuit; named ones are replaced, the rest kept)
//   node tools/thumbs.mjs --try <circuit> <where> [where …]   → dist/thumb-try.png, to choose. where = "fraction of a lap[,swing]", or a
//                                                                staged picture (see `staged` below): "The Maelstrom@0.4|16,7,24|40,0,2"
// tools/thumbs.json holds the choice for each circuit, with a note of what the picture is of: { "rapids": { "at": "…", "what": "…" } }  (swing: which side the camera stands, in radians of its
// slow swing; "tod": a sky to hold, for the worlds whose sky is otherwise rolled afresh each session)
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
const W = 640,
  H = 360,
  OUT = 'src/ui/thumbs.js';
/** Where on each circuit its picture is taken (default: a tenth of the way round). */
const WHEN = JSON.parse(readFileSync('tools/thumbs.json', 'utf8'));
const args = process.argv.slice(2),
  trying = args[0] === '--try';
const { circuitWorlds } = await import('./registry.mjs');
const all = Object.keys(circuitWorlds());
const ids = trying ? [args[1]] : args.length ? args : all;
const have = existsSync(OUT)
  ? JSON.parse(
      readFileSync(OUT, 'utf8')
        .replace(/^[^{]*/, '')
        .replace(/;\s*$/, ''),
    )
  : {};
/**
 * A STAGED PICTURE: the camera rides beside the cars as they come up to a named part of the circuit, and the picture is taken as
 * they reach it. Because it arrives with them, whatever the place does when somebody comes (a serpent, an avalanche, a broadside)
 * is happening in the picture.   where = "anchor | side,up,back | ahead,across,up | lens | run-up | speed"
 *   anchor   a feature's name with how far through it (`The Maelstrom@0.4`), or a fraction of the lap (`0.62`)
 *   side,up,back   where the camera is, in metres, from the middle car: to its right (negative: left), above, behind
 *   ahead,across,up   what it looks at: a point that far on along the road, that far to the right of it, that far above it
 *   lens     field of view in degrees (default 52)     run-up   metres before the anchor that the cars start (default 260)
 *   speed    of the cars, m/s (default 62)
 */
async function staged(page, where) {
  const [anchor, camS = '14,6,20', lookS = '30,0,2', fov = '52', run = '260', speed = '62'] = where.split('|').map((x) => x.trim());
  const r = await page.evaluate(
    ([anchor, cam, look, fov, run, speed]) => {
      const G = window.__game,
        t = G.track,
        F = new t.constructor.Frame(),
        m = /^(.*?)(?:@([\d.]+))?$/.exec(anchor);
      let u;
      if (isNaN(+anchor)) {
        const f = t.features.find((x) => x.name === m[1]);
        if (!f) return 'no feature ' + m[1] + ' (there are: ' + t.features.map((x) => x.name).join(', ') + ')';
        u = f.u0 + (f.u1 - f.u0) * (m[2] === undefined ? 0.5 : +m[2]);
      } else u = +anchor * t.count;
      const start = u - run / t.ds,
        mid = G.race.rivals.length >> 1;
      G.race.rivals.forEach((r, i) => {
        r.reset(start + (i - mid) * 5, ((i % 3) - 1) * 3.2);
        r.v = speed;
      });
      G.timeScale = 1;
      const car = G.race.rivals[mid],
        C = G.gfx.camera;
      window.__staged = { u, done: false };
      G._attractCam = () => {
        t.frameAt(car.u, F);
        // right and up for the camera: level with the world unless the road is standing on end or on its side, when the road's own are used
        let rx = -F.tz,
          rz = F.tx,
          l = Math.hypot(rx, rz);
        const steep = l < 0.35 || F.ny < 0.5;
        if (steep) [rx, rz, l] = [F.rx, F.rz, 1];
        rx /= l;
        rz /= l;
        const ry = steep ? F.ry : 0,
          ux = steep ? F.nx : 0,
          uy = steep ? F.ny : 1,
          uz = steep ? F.nz : 0;
        C.position.set(
          F.px + rx * cam[0] + ux * cam[1] - F.tx * cam[2],
          F.py + ry * cam[0] + uy * cam[1] - F.ty * cam[2],
          F.pz + rz * cam[0] + uz * cam[1] - F.tz * cam[2],
        );
        const L = new t.constructor.Frame();
        t.frameAt(car.u + look[0] / t.ds, L);
        C.up.set(0, 1, 0);
        C.lookAt(L.px + rx * look[1] + ux * look[2], L.py + ry * look[1] + uy * look[2], L.pz + rz * look[1] + uz * look[2]);
        if (C.fov !== fov) {
          C.fov = fov;
          C.updateProjectionMatrix();
        }
        const gone = ((car.u - u + t.count * 1.5) % t.count) - t.count / 2;
        if (gone >= 0 && !window.__staged.done) {
          window.__staged.done = true;
          G.race.rivals.forEach((r) => (r.v = 0.001));
        }
      };
      return 'ok';
    },
    [anchor, camS.split(',').map(Number), lookS.split(',').map(Number), +fov, +run, +speed],
  );
  if (r !== 'ok') console.log(r);
  // The run-up is not watched: the game is stepped a sixtieth of a second at a time with nothing drawn (drawing is what is slow
  // here), until the cars arrive. Everything else happens as it would: the cars drive, the place does what it does.
  if (r === 'ok') {
    const left = await page.evaluate(() => {
      const G = window.__game,
        raf = window.requestAnimationFrame,
        draw = G.gfx.render;
      window.requestAnimationFrame = () => 0;
      G.gfx.render = () => {};
      let now = performance.now(),
        n = 0;
      try {
        while (!window.__staged.done && n++ < 3600) G.frame((now += 1000 / 60));
      } finally {
        window.requestAnimationFrame = raf;
        G.gfx.render = draw;
        G.last = performance.now();
      }
      return window.__staged.done ? 0 : n;
    });
    if (left) console.log(`the cars never reached "${anchor}"`);
  }
  await page.waitForTimeout(1500);
  return page.screenshot({ type: 'jpeg', quality: trying ? 85 : 74, scale: trying ? 'device' : 'css' });
}
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
for (const id of ids) {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
  page.on('pageerror', (e) => console.log('page error: ' + String(e.message).slice(0, 300)));
  await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=high&sky=256x24&nodr${(WHEN[id] || {}).tod ? '&tod=' + WHEN[id].tod : ''}`);
  while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(300);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    const G = window.__game;
    G._bgWarm = null;
    G._attractCam = (dt) => G._previewCam(dt);
  }); // the cup screen's camera: it shows the place, not the cars
  await page.addStyleTag({ content: '.screen, #hud, #toast, #fps { display: none !important; }' });
  const times = trying ? args.slice(2) : [(WHEN[id] || {}).at ?? '0.1'],
    shots = [];
  for (const at of times) {
    if (String(at).includes('|')) {
      shots.push(await staged(page, String(at)));
      continue;
    }
    const [f, swing] = String(at).split(',').map(Number);
    await page.evaluate(
      ([f, swing]) => {
        const G = window.__game,
          u = f * G.track.length;
        G.race.rivals.forEach((r, i) => {
          r.reset(u + i * 9, ((i % 3) - 1) * 3.2);
          r.v = 60;
        });
        G._pvCam = false;
        G._pvSwing = swing || 0;
      },
      [f, swing],
    );
    await page.waitForTimeout(trying ? 1500 : 2500);
    shots.push(await page.screenshot({ type: 'jpeg', quality: trying ? 85 : 72, scale: trying ? 'device' : 'css' }));
  }
  if (trying) {
    const html = `<body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(3,${W}px);gap:4px;color:#fff;font:14px sans-serif">${shots.map((b, i) => `<div><img width="${W}" src="data:image/jpeg;base64,${b.toString('base64')}"><br>${times[i]}</div>`).join('')}</body>`;
    const p2 = await browser.newPage({ viewport: { width: W * 3 + 8, height: Math.ceil(shots.length / 3) * (H + 24) } });
    await p2.setContent(html);
    await p2.screenshot({ path: 'dist/thumb-try.png' });
    console.log('dist/thumb-try.png');
  } else {
    have[id] = 'data:image/jpeg;base64,' + shots[0].toString('base64');
    console.log(`${id}: ${(shots[0].length / 1024).toFixed(0)} KB at ${times[0]}`);
  }
  await page.close();
}
if (!trying) {
  const keep = {};
  for (const id of all) if (have[id]) keep[id] = have[id];
  writeFileSync(
    OUT,
    '// GENERATED by tools/thumbs.mjs: the picture of each circuit on the course select screen. Do not edit by hand.\nexport const THUMBS = ' +
      JSON.stringify(keep, null, 1) +
      ';\n',
  );
  console.log(OUT + ': ' + (JSON.stringify(keep).length / 1024).toFixed(0) + ' KB, ' + Object.keys(keep).length + ' circuits');
}
await browser.close();
