// Drive a stretch and watch for the picture stopping: node tools/drive-watch.mjs <track> <to sample> [quality]
// The car drives itself from the grid to <to sample>. Printed: every error the page threw or logged (once each, with how often),
// whether the renderer kept drawing frames, and whether the GL context was lost.
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id = 'deeps', to = '700', q = 'low'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
const errs = new Map(),
  note = (m) => errs.set(m, (errs.get(m) || 0) + 1);
page.on('pageerror', (e) => note((e.stack || e.message).slice(0, 700)));
page.on('console', (m) => m.type() === 'error' && note(m.text().slice(0, 500)));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=${q}&autostart=race&auto=1&sky=64x8` + (process.env.DR ? "" : "&nodr"));
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.keyboard.press('Enter');
let tier = null,
  last = -1,
  stuck = 0,
  seen = 0;
for (;;) {
  const s = await page.evaluate(() => {
    const G = window.__game,
      r = G.gfx.renderer;
    return { u: G.race.player.u % G.world.track.count, f: G.gfx.device.stats.frame, lost: r.getContext().isContextLost(), t: G.race.time, q: G.appliedQuality, sc: +G.gfx.scale.toFixed(2) };
  });
  if (s.f === last) stuck++;
  else stuck = 0;
  last = s.f;
  if (s.q !== tier) {
    console.log(`quality ${tier} → ${s.q} at sample ${s.u.toFixed(0)}, race time ${(+s.t || 0).toFixed(1)} s, scale ${s.sc}`);
    tier = s.q;
  }
  if (errs.size > seen) {
    seen = errs.size;
    console.log(`first error at sample ${s.u.toFixed(0)}, race time ${(+s.t || 0).toFixed(1)} s`);
  }
  if (s.lost || stuck > 12 || s.u >= +to) {
    console.log(`stopped at sample ${s.u.toFixed(0)}: frames drawn ${s.f}, ${stuck > 12 ? 'THE PICTURE HAS STOPPED' : 'still drawing'}${s.lost ? ', CONTEXT LOST' : ''}`);
    break;
  }
  await page.waitForTimeout(500);
}
// is the PICTURE still moving? (the middle of it, where no HUD is, a second and a half apart)
{
  const clip = { x: 120, y: 95, width: 240, height: 110 },
    a = await page.screenshot({ clip }),
    _ = await page.waitForTimeout(1500),
    b = await page.screenshot({ clip });
  void _;
  console.log(a.equals(b) ? 'THE PICTURE IS NOT CHANGING' : 'the picture is changing');
}
for (const [m, n] of errs) console.log(`×${n}  ${m}`);
if (!errs.size) console.log('no errors');
await browser.close();
