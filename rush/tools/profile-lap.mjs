// WHERE THE SCRIPT'S TIME GOES at a place on a lap: node tools/profile-lap.mjs <track> <from sample | finish> [frames=600]
// The game is driven as tools/lap-test.mjs drives it (everything running, nothing drawn) to <from sample>, then the browser's
// profiler is run over the next <frames> frames. Printed: milliseconds a frame, and the functions that took the most of it
// themselves, each with the file and line it is in (through the build's map, as tools/where.mjs does).
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
const [, , id = 'rapids', from = '0', frames = '600'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=low&autostart=race&auto=1&sky=64x8&nodr`, { timeout: 0 });
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(400);
await page.keyboard.press('Enter');
await page.waitForTimeout(600);
await page.evaluate(() => {
  const G = window.__game;
  window.__t = G.last || performance.now();
  window.requestAnimationFrame = () => 0;
  G.gfx.render = () => {};
  G.setTestDriver({ boost: true });
});
const step = (n, until) =>
  page.evaluate(
    ([n, until]) => {
      const G = window.__game,
        N = G.race.track.count,
        t0 = performance.now();
      let k = 0;
      for (; k < n; k++) {
        if (until >= 0 && ((G.race.player.u % N) + N) % N >= until && ((G.race.player.u % N) + N) % N < until + 300) break;
        G.frame((window.__t += 1000 / 60));
      }
      return { k, ms: (performance.now() - t0) / Math.max(1, k), u: Math.round(((G.race.player.u % N) + N) % N), build: typeof __BUILD__ === 'string' ? __BUILD__ : '' };
    },
    [n, until],
  );
if (from === 'finish') {
  // (to the flag, however long that takes: what the frames cost while the result is up)
  for (let i = 0; i < 200; i++) {
    const done = await page.evaluate(() => {
      const G = window.__game;
      for (let k = 0; k < 300 && G.race.state !== 'finished'; k++) G.frame((window.__t += 1000 / 60));
      return G.race.state === 'finished';
    });
    if (done) break;
    await page.waitForTimeout(5); // (as tools/lap-test.mjs does: the page's own timers get their turn between the batches)
  }
} else
  for (let i = 0; i < 400; i++) {
    const r = await step(300, +from);
    if (r.k < 300) break;
    await page.waitForTimeout(5);
  }
const cdp = await page.context().newCDPSession(page);
await cdp.send('Profiler.enable');
await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
await cdp.send('Profiler.start');
const r = await step(+frames, -1);
const { profile } = await cdp.send('Profiler.stop');
const total = profile.endTime - profile.startTime,
  self = new Map(),
  dt = profile.timeDeltas,
  byId = new Map(profile.nodes.map((n) => [n.id, n]));
profile.samples.forEach((id, i) => {
  const n = byId.get(id),
    c = n.callFrame,
    key = `${c.functionName || '(anonymous)'}|${c.lineNumber + 1}:${c.columnNumber + 1}`;
  self.set(key, (self.get(key) || 0) + (dt[i] || 0));
});
const build = await page.evaluate(() => (window.__game._faults ? '' : ''));
void build;
const top = [...self].sort((a, b) => b[1] - a[1]).slice(0, +process.env.TOP || 14);
console.log(`${id} from sample ${from}: ${r.k} frames to sample ${r.u}, ${r.ms.toFixed(2)} ms a frame of script`);
const maps = execFileSync('ls', ['maps']).toString().trim().split('\n').pop().replace('.json', '');
for (const [k, us] of top) {
  const [fn, at] = k.split('|');
  let where = '';
  try {
    where = execFileSync('node', ['tools/where.mjs', maps, at], { encoding: 'utf8' }).split('\n')[0].split('→')[1] || '';
  } catch {}
  console.log(`   ${((100 * us) / total).toFixed(1).padStart(5)}%  ${fn.padEnd(22)} ${where.trim() || at}`);
}
// WHO CALLS the costliest thing that has no line of its own (a call into the browser: bufferSubData, texImage, …)?
{
  const parent = new Map();
  for (const n of profile.nodes) for (const c of n.children || []) parent.set(c, n.id);
  const [k0] = top.find(([k]) => k.endsWith('|0:0') && !/^\((program|idle|garbage collector)\)/.test(k)) || [];
  if (k0) {
    const fn0 = k0.split('|')[0],
      chains = new Map();
    profile.samples.forEach((id, i) => {
      const n = byId.get(id);
      if (n.callFrame.functionName !== fn0) return;
      const names = [];
      for (let p = parent.get(id), d = 0; p && d < 7; p = parent.get(p), d++) {
        const c = byId.get(p).callFrame;
        names.push(`${c.functionName || '(anonymous)'}|${c.lineNumber + 1}:${c.columnNumber + 1}`);
      }
      const key = names.join(' < ');
      chains.set(key, (chains.get(key) || 0) + (dt[i] || 0));
    });
    console.log(`   ${fn0} is called by:`);
    for (const [chain, us] of [...chains].sort((a, b) => b[1] - a[1]).slice(0, 2)) {
      console.log(`     ${((100 * us) / total).toFixed(1)}%`);
      for (const part of chain.split(' < ')) {
        const [fn, at] = part.split('|');
        let where = '';
        try {
          where = execFileSync('node', ['tools/where.mjs', maps, at], { encoding: 'utf8' }).split('\n')[0].split('→')[1] || '';
        } catch {}
        console.log(`        ${fn.padEnd(20)} ${where.trim() || at}`);
      }
    }
  }
}
await browser.close();
