// THE WHOLE GAME, A LAP AT A TIME, WITH EVERYTHING RUNNING BUT THE PICTURE: node tools/lap-test.mjs <track> [plan …]
// The laps tools/sim-test.mjs drives through the physics alone (the middle, boosting, each lane, weaving, and EVERY side road
// by name: the same driver, src/game/Driver.js) are driven here in the game itself: a real race, the rivals, the shows and
// what they fire, the sound, the HUD, the camera. Frames are stepped as fast as the machine goes and nothing is drawn, so a
// race takes seconds. A plan FAILS if anything in the game throws during it (said with the file and line), if the race is not
// finished, or if its side road was not taken. A car LOST on the way is said, with where, and is not a failure of this test:
// these are races among seven rivals, and whether a road can be driven is tools/sim-test.mjs's question.
// The owner, of a show that threw the moment a car left a ramp: "the driving tests don't run shows .. maybe they should".
//   plans: all of them if none are named; or any of: centre boost left right weave "route:<name>"
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { makeTrack } from '../src/track/tracks.js';
const [, , id = 'deeps', ...only] = process.argv;
const track = makeTrack(id);
const plans = [
  ['centre', {}],
  ['boost', { boost: true }],
  ['left', { lateral: -5 }],
  ['right', { lateral: 5, boost: true }],
  ['weave', { wobble: 6 }],
  ...track.routes.map((r) => ['route:' + r.name, { route: r.name }]),
].filter(([n]) => !only.length || only.includes(n));
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
});
let bad = 0,
  fell = 0;
console.log(`── ${id}: the game itself, ${plans.length} laps`);
for (const [name, opts] of plans) {
  const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
  const errs = new Set();
  page.on('pageerror', (e) => errs.add((e.stack || e.message).slice(0, 400)));
  await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=low&autostart=race&auto=1&sky=64x8&nodr`, { timeout: 0 });
  while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(400);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(600);
  await page.evaluate((opts) => {
    const G = window.__game,
      R = (window.__lap = { lost: [], frames: 0, t: G.last || performance.now(), sounds: 0 });
    window.requestAnimationFrame = () => 0; // (the frames are asked for from here)
    G.gfx.render = () => {}; // (and nothing is drawn)
    R.drive = G.setTestDriver(opts);
    const step = G.race.step.bind(G.race);
    G.race.step = (dt, inp) => {
      step(dt, inp);
      for (const e of G.race.events)
        if (e.type === 'lost' && !e._seen) {
          e._seen = true;
          const p = G.race.player,
            n = G.race.track.count;
          R.lost.push(
            `sample ${Math.round(((p.u % n) + n) % n)}${p.path !== G.race.track ? ' on ' + p.path.name : ''} at ${G.race.time.toFixed(1)} s, ${Math.round(p.speed)} m/s`,
          );
        }
    };
    for (const fn of ['eruption', 'lavaSplash', 'boom', 'roar', 'horn', 'broadside']) {
      const was = G.audio[fn].bind(G.audio);
      G.audio[fn] = (...a) => (R.sounds++, was(...a));
    }
  }, opts);
  let s;
  for (;;) {
    s = await page.evaluate(() => {
      const G = window.__game,
        R = window.__lap;
      // (what a frame costs in script alone, nothing drawn: the mean, and the worst stretch of 240 frames with where it was)
      const t0 = performance.now(),
        f0 = R.frames;
      for (let i = 0; i < 240 && G.race.state !== 'finished'; i++) {
        G.frame((R.t += 1000 / 60));
        R.frames++;
      }
      const ms = (performance.now() - t0) / Math.max(1, R.frames - f0);
      R.ms = (R.ms || 0) + (performance.now() - t0);
      if (R.frames - f0 > 100 && ms > (R.worst || 0)) {
        R.worst = ms;
        R.worstAt = Math.round(G.race.player.u % G.race.track.count);
      }
      if (R.frames - f0 > 100 && !R.g0)
        R.g0 = [
          G.gfx.renderer.info.memory.geometries,
          G.gfx.renderer.info.memory.textures,
          performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : 0,
        ];
      R.g1 = [
        G.gfx.renderer.info.memory.geometries,
        G.gfx.renderer.info.memory.textures,
        performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : 0,
      ];
      const F = G._faults;
      return {
        done: G.race.state === 'finished',
        time: G.race.time,
        frames: R.frames,
        u: G.race.player.u,
        lost: R.lost,
        sounds: R.sounds,
        drive: R.drive,
        faults: F ? [...F.seen].map(([k, n]) => k + ' ×' + n) : [],
        at: F ? F.at : '',
        build: (F && F.el && (F.el.textContent.match(/build (\S+)/) || [])[1]) || '',
        ms: R.ms / Math.max(1, R.frames),
        worst: R.worst || 0,
        worstAt: R.worstAt || 0,
        g0: R.g0 || [],
        g1: R.g1 || [],
      };
    });
    if (s.done || s.frames > 60 * 420 || s.faults.length) break;
    await page.waitForTimeout(5); // (let the audio's own timers run)
  }
  const took = !opts.route || (s.drive.entered && s.drive.back),
    ok = s.done && !s.faults.length && !errs.size && took;
  if (!ok) bad++;
  if (s.lost.length) fell++;
  console.log(
    `${ok ? 'PASS' : 'FAIL'} ${name}: ${s.done ? `finished in ${s.time.toFixed(1)} s` : `NOT FINISHED (${s.time.toFixed(1)} s, sample ${Math.round(s.u)})`}` +
      (opts.route ? (s.drive.entered ? (s.drive.back ? `, took it (${s.drive.onRoute.toFixed(1)} s on it)` : ', NEVER CAME BACK') : ', NEVER GOT ON') : '') +
      `, ${s.sounds} sounds fired, ${s.frames} frames; script ${s.ms.toFixed(2)} ms a frame, worst ${s.worst.toFixed(2)} near sample ${s.worstAt}; held at start → end: geometries ${s.g0[0]} → ${s.g1[0]}, textures ${s.g0[1]} → ${s.g1[1]}, heap ${s.g0[2]} → ${s.g1[2]} MB` +
      (s.lost.length ? `\n   CAR LOST ×${s.lost.length} (a race, with rivals; not a fault of the game, but look): ${s.lost.join('; ')}` : ''),
  );
  for (const f of s.faults) console.log('   THREW  ' + f);
  if (s.at && s.build) {
    try {
      console.log(
        execFileSync('node', ['tools/where.mjs', s.build, ...s.at.split(/\s+/)], { encoding: 'utf8' })
          .split('\n')
          .filter(Boolean)
          .map((l) => '   ' + l)
          .join('\n'),
      );
    } catch {
      console.log('   at ' + s.at);
    }
  }
  for (const e of errs) console.log('   page: ' + e);
  await page.close();
}
console.log(
  (bad ? `lap-test ${id}: ${bad} of ${plans.length} FAILED` : `lap-test ${id}: nothing threw in ${plans.length} races`) +
    (fell ? `; the car was lost in ${fell} of them` : ''),
);
await browser.close();
process.exit(bad ? 1 : 0);
