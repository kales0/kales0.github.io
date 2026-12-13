// The shows of a stretch, run many times over, looking for anything that throws: node tools/show-stress.mjs <track> <from> <to|lap> [passes]
// The watcher is carried from sample <from> to <to> at 96 m/s, <passes> times, sixty steps a second, with no picture drawn; the world
// is updated as Game.frame does and every sound the scenery fires is put through the same arithmetic and the real audio. Printed:
// each thing that threw (where, the event that did it, how often) and any sound asked for with a number that is not a number.
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id = 'deeps', from = '300', to = '1300', passes = '40'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
const errs = [];
page.on('pageerror', (e) => errs.push((e.stack || e.message).slice(0, 500)));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=high&autostart=race&auto=1&sky=64x8&nodr`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.keyboard.press('Enter');
await page.waitForTimeout(1500);
await page.evaluate(() => {
  const G = window.__game,
    A = G.audio,
    R = (window.__st = { errs: {}, bad: {}, steps: 0, sounds: 0 });
  R.note = (where, e, extra) => {
    const k = where + ' :: ' + (e.stack || e.message || String(e)).slice(0, 500);
    (R.errs[k] || (R.errs[k] = { n: 0, first: extra })).n++;
  };
  for (const fn of ['eruption', 'lavaSplash', 'boom', 'roar', 'horn', 'broadside']) {
    const was = A[fn].bind(A);
    A[fn] = (...a) => {
      R.sounds++;
      if (a.some((v) => typeof v === 'number' && !isFinite(v))) R.bad[fn + '(' + a.join(', ') + ')'] = (R.bad[fn + '(' + a.join(', ') + ')'] || 0) + 1;
      return was(...a);
    };
  }
  G.frame = () => {}; // (the game's own loop stands still: this drives the world)
});
const TO = to === 'lap' ? await page.evaluate(() => window.__game.world.track.count) : +to;
for (let pass = 0; pass < +passes; pass++) {
  for (let u0 = +from; u0 < TO; u0 += 200) {
    await page.evaluate(
      ([u0, u1]) => {
        const G = window.__game,
          W = G.world,
          T = W.track,
          cam = G.gfx.camera,
          sc = W.scenery,
          R = window.__st,
          A = G.audio,
          n = T.count;
        for (let u = u0; u < u1; u += 0.8) {
          const i = Math.floor(u) % n,
            j = (i + 8) % n,
            x = T.pos[i * 3],
            y = T.pos[i * 3 + 1] + 3,
            z = T.pos[i * 3 + 2];
          cam.position.set(x, y, z);
          cam.up.set(0, 1, 0);
          cam.lookAt(T.pos[j * 3], T.pos[j * 3 + 1] + 3, T.pos[j * 3 + 2]);
          cam.updateMatrixWorld();
          R.steps++;
          try {
            W.update(1 / 60, cam, { x, y, z });
          } catch (e) {
            R.note('world.update', e, 'sample ' + i);
          }
          for (const b of sc.booms) {
            try {
              const d = Math.hypot(x - b.x, y - b.y, z - b.z);
              if (b.horn) A.horn(Math.min(1, 330 / (d + 130)));
              else if (b.quake) {
                if (d < 520) A.boom(Math.min(1, 0.3 + 0.5 * b.quake * (1 - d / 520)));
              } else if (b.erupt || b.splash) {
                const size = b.erupt || b.splash;
                A.warmLava();
                const Rr = Math.min(330, Math.sqrt(size) * (b.erupt ? 175 : 150));
                if (d < Rr) {
                  const v = Math.pow(Math.min(1, 1.15 * (1 - d / Rr)), 2),
                    e = cam.matrixWorld.elements,
                    pan = Math.max(-0.9, Math.min(0.9, ((b.x - x) * e[0] + (b.z - z) * e[2]) / (d + 20)));
                  if (v > 0.03) b.erupt ? A.eruption(v, pan, size, d) : A.lavaSplash(v, pan, size, d);
                }
              } else if (b.roar) {
                if (d < 900) A.roar(b.roar * Math.min(1, 1.25 - d / 900));
              } else if (b.big && d < 260) A.broadside(Math.min(1, 0.5 + b.big * (1 - d / 300)));
              else if (d < 1100) A.boom(Math.min(1, (b.size * 150) / (d + 70)));
            } catch (e) {
              R.note('sound', e, JSON.stringify(b));
            }
          }
          sc.booms.length = 0;
        }
      },
      [u0, Math.min(TO, u0 + 200)],
    );
    await page.waitForTimeout(20); // (let the audio's own timers run)
  }
}
const r = await page.evaluate(() => ({ errs: window.__st.errs, bad: window.__st.bad, steps: window.__st.steps, sounds: window.__st.sounds }));
console.log(`${id} ${from}-${to} × ${passes}: ${r.steps} steps, ${r.sounds} sounds asked for`);
for (const [k, v] of Object.entries(r.errs)) console.log(`THREW ×${v.n}  ${k}\n   first: ${v.first}`);
for (const [k, v] of Object.entries(r.bad).slice(0, 12)) console.log(`NOT A NUMBER ×${v}  ${k}`);
for (const e of new Set(errs)) console.log('page: ' + e);
if (!Object.keys(r.errs).length && !Object.keys(r.bad).length && !errs.length) console.log('nothing threw');
await browser.close();
