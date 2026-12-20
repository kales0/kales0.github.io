// THE LIGHT METER'S TIMING AND THE TWO PROFILERS, ON THE OWNER'S CARD, IN NORMAL MODE (19 December; the plan's stage 2, group
// 4). Writes agents/builds/meter-runner.html. Deterministic mode does every read at once, so it cannot show how long the
// meter's read takes to come back; this does, in normal mode, for each build in turn on each circuit that meters (the others
// never read): the review drone at 40 % of the lap, then for `frames` frames of the game's own loop each read is timed from
// its asking to its answer (the device's `read`, or three's readRenderTargetPixelsAsync in a build from before it) → reads
// asked, answered, frames and milliseconds from asking to the answer (mean, max), and the light it settled on. With `prof=1`, in each build's page it also times the frame with that
// build's `__review.prof` and with the profiler pasted from `prof-old.js` (`prof=<file>`), alternating 3 times each: the same
// build measured by both, so a change in the profiler shows apart from a change in the build.
//   meter-runner.html?builds=<a.html>,<b.html>[&tracks=frostbite,cinder,rapids,wake,deeps][&frames=480][&prof=prof-old.js]
// Answers on the runner's `window.__meter` and `window.__meterDone`. Close every other tab first.
//   node tools/meter-card.mjs
import { mkdirSync, writeFileSync } from 'node:fs';

const page = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Meter runner</title>
<style>body{font:14px system-ui;background:#111;color:#ddd;margin:0}iframe{position:fixed;left:0;top:0;border:0;width:2488px;height:1319px}#state{position:fixed;z-index:2;left:8px;top:8px;background:#000a;padding:4px 8px}</style></head>
<body><div id="state">starting</div><iframe id="f"></iframe><script>
const P = new URLSearchParams(location.search);
const BUILDS = (P.get('builds') || '').split(',').filter(Boolean), FRAMES = +(P.get('frames') || 480), PROF = P.get('prof');
const TRACKS = (P.get('tracks') || 'frostbite,cinder,rapids,wake,deeps').split(',');
window.__meter = {};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const waitFor = (test, ms = 300000) => new Promise((res, rej) => { const t0 = Date.now(); const k = setInterval(() => { let v = false; try { v = test(); } catch {} if (v) { clearInterval(k); res(v); } else if (Date.now() - t0 > ms) { clearInterval(k); rej(new Error('timed out')); } }, 250); });
(async () => {
  const f = document.getElementById('f');
  const oldProf = PROF ? await (await fetch(PROF + '?r=' + Date.now())).text() : null;
  for (const t of TRACKS)
    for (const b of BUILDS) {
      const key = b + '|' + t;
      document.getElementById('state').textContent = 'running ' + key;
      f.src = b + '?r=' + Date.now() + '#track=' + t + '&q=high&autostart=race&nodr';
      const out = {};
      try {
        await waitFor(() => f.contentWindow && f.contentWindow.__review && f.contentWindow.__review.prof);
        const w = f.contentWindow, R = w.__review;
        const up = await R.up();
        if (!up || up.ready === false) throw new Error('the game did not come up');
        await R.drone(Math.round(w.__game.track.length * 0.4));
        await sleep(2500);
        const post = w.__game.gfx.post;
        if (!post.meterOn) out.meter = 'does not meter here';
        else {
          // (each read timed from the asking to its answer: in frames of the game and in milliseconds. The read is the
          //  device's (\`device.read\`) in a build with one, three's readRenderTargetPixelsAsync in one from before)
          const info = w.__game.gfx.renderer.info.render, waits = [], ms = [];
          let asked = 0;
          const wrap = (obj, name) => {
            const orig = obj[name];
            obj[name] = function (...a) {
              asked++;
              const f0 = info.frame, t0 = w.performance.now();
              return orig.apply(this, a).then((v) => { waits.push(info.frame - f0); ms.push(w.performance.now() - t0); return v; });
            };
            return () => (obj[name] = orig);
          };
          const undo = post.device ? wrap(post.device, 'read') : wrap(post.renderer, 'readRenderTargetPixelsAsync');
          R.run(true); // (the review harness rests the game between looks: let it run while the reads are timed)
          await sleep(1000);
          for (let i = 0; i < FRAMES; i++) await new Promise((r) => w.requestAnimationFrame(r));
          undo();
          R.run(false);
          const avg = (a) => (a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2) : null);
          out.meter = { asked, answered: waits.length, meanFrames: avg(waits), maxFrames: Math.max(0, ...waits), meanMs: avg(ms), maxMs: +Math.max(0, ...ms).toFixed(2), light: post.light && post.light.map((x) => +x.toFixed(3)) };
        }
        if (oldProf) {
          const neu = R.prof;
          delete R.prof;
          w.eval(oldProf);
          w.__installOldProf(w);
          const old = R.prof;
          R.prof = neu;
          const runs = [];
          for (let k = 0; k < 3; k++) for (const [nm, fn] of [['new', neu], ['old', old]]) { const p = await fn(300); runs.push([nm, p.wall, p.cpu, p.gpu]); await sleep(500); }
          out.prof = runs;
        }
      } catch (e) { out.err = String(e).slice(0, 200); }
      window.__meter[key] = out;
      f.src = 'about:blank';
      await sleep(1500);
    }
  window.__meterDone = true;
  document.getElementById('state').textContent = 'DONE';
})();
<\/script></body></html>`;
mkdirSync('agents/builds', { recursive: true });
writeFileSync('agents/builds/meter-runner.html', page);
console.log('agents/builds/meter-runner.html');
