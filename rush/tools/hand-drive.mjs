// Drive BY HAND (the keys, badly) and watch for the picture stopping: node tools/hand-drive.mjs <track> <to sample> <runs> [quality]
// Each run: from the grid with the throttle down, steering by the keys towards the middle of the road with a hand that slips
// (wrong way for half a second now and then), boosting, drifting and resetting at random; until <to sample> or 150 s. Printed:
// anything that threw or was logged as an error (once each, with the sample it first happened at), and whether the renderer
// stopped drawing frames while the race went on.
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id = 'deeps', to = '1300', runs = '4', q = 'low'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
});
const errs = new Map();
let seed = (Date.now() % 100000) + process.pid;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
for (let run = 0; run < +runs; run++) {
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  let at = 0;
  const note = (m) => {
    const e = errs.get(m) || { n: 0, at, run };
    e.n++;
    errs.set(m, e);
  };
  page.on('pageerror', (e) => note((e.stack || e.message).slice(0, 900)));
  page.on('console', (m) => m.type() === 'error' && note('console: ' + m.text().slice(0, 500)));
  await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=${q}&autostart=race&sky=64x8&nodr`);
  while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
  await page.keyboard.press('Enter');
  await page.keyboard.down('KeyW');
  const held = { KeyA: false, KeyD: false, ShiftLeft: false, Space: false };
  const set = async (k, on) => {
    if (held[k] === on) return;
    held[k] = on;
    await (on ? page.keyboard.down(k) : page.keyboard.up(k));
  };
  let last = -1,
    stuck = 0,
    wrong = 0,
    why = 'reached the end';
  const t0 = Date.now();
  let walls = 0,
    air = 0;
  for (;;) {
    const s = await page.evaluate(() => {
      const G = window.__game,
        p = G.race.player;
      return { u: p.u % G.world.track.count, a: p.a, f: G.gfx.renderer.info.render.frame, t: G.race.time, st: G.race.state, v: p.speed, g: p.grounded, hw: 0 };
    });
    at = Math.round(s.u);
    if (!s.g) air++;
    if (s.f === last) stuck++;
    else stuck = 0;
    last = s.f;
    if (stuck > 10) {
      why = 'THE PICTURE HAS STOPPED (race time ' + (+s.t).toFixed(1) + ' s still running)';
      break;
    }
    if (s.u >= +to && s.u < +to + 600) break;
    if (Date.now() - t0 > 150000) {
      why = 'ran out of time';
      break;
    }
    // the hand
    if (wrong > 0) wrong--;
    else if (rnd() < 0.06) wrong = 2 + Math.floor(rnd() * 3);
    const want = wrong > 0 ? (rnd() < 0.5 ? -1 : 1) * 9 : -s.a; // (which way to go: against where it has got to; or anywhere)
    await set('KeyA', want < -1.5);
    await set('KeyD', want > 1.5);
    if (rnd() < 0.12) await set('ShiftLeft', !held.ShiftLeft);
    if (rnd() < 0.08) await set('Space', !held.Space);
    if (rnd() < 0.01) await page.keyboard.press('KeyR');
    await page.waitForTimeout(160);
  }
  console.log(`run ${run + 1}: ${why}; got to sample ${at}, in the air ${air} of the looks`);
  await page.close();
  void walls;
}
for (const [m, e] of errs) console.log(`×${e.n} (first in run ${e.run + 1} at sample ${e.at})  ${m}`);
if (!errs.size) console.log('nothing threw');
await browser.close();
