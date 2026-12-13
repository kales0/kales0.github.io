// Stills of where the land meets a liquid, taken from out over the liquid looking back at the shore, at the places nearest the road.
//   node tools/shore-shot.mjs <circuit> [how many, default 4] [metres back, default 30] [height, default 9]   → dist/tour.png (one above another)
// HASH="&…" adds to the page's address (a switch being tried).
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { writeFileSync } from 'node:fs';
const [, , id, many = '4', back = '30', high = '9'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
await page.addInitScript(() => (globalThis.__shoreRuns = []));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=high&autostart=race&auto=1&sky=256x24&nodr${process.env.HASH || ''}`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(6000);
const views = await page.evaluate(
  ([many, back, high]) => {
    const G = window.__game,
      t = G.track,
      S = G.world.scenery,
      cand = [];
    for (const L of globalThis.__shoreRuns)
      for (const run of L.runs)
        for (let i = 0; i < run.length; i += 6) {
          const q = run[i];
          let best = 1e9;
          for (let k = 0; k < t.count; k += 8) {
            const d = Math.hypot(t.pos[k * 3] - q.x, t.pos[k * 3 + 2] - q.z);
            if (d < best) best = d;
          }
          cand.push({ d: best, x: q.x, z: q.z, nx: q.nx, nz: q.nz, y: L.level, kind: L.kind });
        }
    cand.sort((a, b) => a.d - b.d);
    const out = [];
    for (const c of cand) {
      if (out.length >= many) break;
      if (out.some((o) => Math.hypot(o.x - c.x, o.z - c.z) < 160)) continue;
      // (not from inside the land: the place the camera stands must be over the liquid)
      const cx = c.x + c.nx * back,
        cz = c.z + c.nz * back;
      if (S.meshGround(cx, cz, -1e9) > c.y || S.meshGround(c.x + c.nx * back * 0.5, c.z + c.nz * back * 0.5, -1e9) > c.y) continue;
      out.push({ ...c, cam: [cx, c.y + high, cz, Math.atan2(c.nx, c.nz), -Math.atan2(high, back) * 0.9] });
    }
    return {
      out,
      lines: globalThis.__shoreRuns.map(
        (L) => `${L.kind} at ${L.level}: ${L.runs.length} runs, ${Math.round(L.runs.reduce((a, r) => a + (r.length ? r[r.length - 1].len : 0), 0))} m`,
      ),
    };
  },
  [+many, +back, +high],
);
console.log(views.lines.join(' | ') || 'no shore lines');
await page.keyboard.down('Shift');
await page.keyboard.down('Alt');
await page.keyboard.press('KeyC');
await page.keyboard.up('Alt');
await page.keyboard.up('Shift');
await page.waitForTimeout(300);
const shots = [];
for (const v of views.out) {
  await page.evaluate((c) => {
    const F = window.__game._free || window.__game.free;
    if (F) {
      F.pos.set(c[0], c[1], c[2]);
      F.yaw = c[3];
      F.pitch = c[4];
    }
  }, v.cam);
  await page.waitForTimeout(1400);
  shots.push(await page.screenshot());
  console.log(
    `${v.kind} shore ${Math.round(v.d)} m from the road at ${Math.round(v.x)},${Math.round(v.z)}   view "${v.cam.map((n) => +n.toFixed(2)).join(',')}"`,
  );
}
if (shots.length) {
  const sheet = await browser.newPage({ viewport: { width: 960, height: 540 * shots.length } });
  await sheet.setContent(
    `<body style="margin:0;background:#000">${shots.map((b) => `<img style="display:block" src="data:image/png;base64,${b.toString('base64')}">`).join('')}</body>`,
  );
  writeFileSync('dist/tour.png', await sheet.screenshot());
}
console.log(errs.length ? errs.slice(0, 3).join(' | ') : 'no errors');
await browser.close();
