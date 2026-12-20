// FRAME COST AND THE PROFILERS' OWN OUTPUT, TWO BUILDS SIDE BY SIDE ON THE OWNER'S CARD (19 December; the plan's "Checking a
// stage", step 3). Writes agents/builds/cost-runner.html. Opened in his Chrome from the folder of the builds, in NORMAL mode
// (not det: the virtual clock makes timing meaningless), it loads each build in turn for each circuit (A, B, A, B … so a
// drift of the machine falls on both), puts the review drone at 5, 40 and 75 % of the lap and runs `__review.prof(n)`
// there; on the first circuit it also runs the depth A/B (`__review.flicker(s, 10, 0.02, { ab: true })`) and
// `__gpuBy(20)` in each build. Two loads differ by about ±0.3 ms (docs/shared/performance.md): compare differences larger
// than that, and the draw calls of each pass, which must be the same.
//   cost-runner.html?builds=<a.html>,<b.html>[&tracks=a,b][&n=300][&q=high][&rounds=1][&size=2488x1319]
// (the game is drawn in a frame of `size` CSS pixels, the size the table in tools/baseline/README.md was taken at)
// Answers on the runner's `window.__cost` (per build, circuit, place) and `window.__costDone`. Close every other tab first.
//   node tools/cost-card.mjs
import { mkdirSync, writeFileSync } from 'node:fs';

const TRACKS = ['solstice', 'cinder', 'deeps', 'dreadnought', 'frostbite', 'rapids', 'starfall', 'wake'];
const page = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Frame cost runner</title>
<style>body{font:14px system-ui;background:#111;color:#ddd;margin:0}iframe{position:fixed;left:0;top:0;border:0}#state{position:fixed;z-index:2;left:8px;top:8px;background:#000a;padding:4px 8px}</style></head>
<body><div id="state">starting</div><iframe id="f"></iframe><script>
const P = new URLSearchParams(location.search);
const BUILDS = (P.get('builds') || '').split(',').filter(Boolean), Q = P.get('q') || 'high', N = +(P.get('n') || 300), ROUNDS = +(P.get('rounds') || 1);
const TRACKS = P.get('tracks') ? P.get('tracks').split(',') : ${JSON.stringify(TRACKS)};
window.__cost = {};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const waitFor = (test, ms = 300000) => new Promise((res, rej) => { const t0 = Date.now(); const k = setInterval(() => { let v = false; try { v = test(); } catch {} if (v) { clearInterval(k); res(v); } else if (Date.now() - t0 > ms) { clearInterval(k); rej(new Error('timed out')); } }, 250); });
(async () => {
  const f = document.getElementById('f');
  // (the size the frame-cost table in tools/baseline/README.md was taken at, whatever the window: \`size=WxH\` to change)
  const [FW, FH] = (P.get('size') || '2488x1319').split('x').map(Number);
  f.style.width = FW + 'px';
  f.style.height = FH + 'px';
  for (let round = 0; round < ROUNDS; round++)
    for (const [ti, t] of TRACKS.entries())
      for (const b of BUILDS) {
        const key = b + '|' + t + (ROUNDS > 1 ? '|' + round : '');
        document.getElementById('state').textContent = 'running ' + key;
        f.src = b + '?r=' + Date.now() + '#track=' + t + '&q=' + Q + '&autostart=race&nodr';
        const out = {};
        try {
          await waitFor(() => f.contentWindow && f.contentWindow.__review && f.contentWindow.__review.prof);
          const w = f.contentWindow, R = w.__review;
          const up = await R.up();
          if (!up || up.ready === false) throw new Error('the game did not come up');
          const L = w.__game.track.length;
          for (const pc of [5, 40, 75]) {
            await R.drone(Math.round((L * pc) / 100));
            await sleep(2500);
            const p = await R.prof(N);
            out[pc] = { wall: p.wall, cpu: p.cpu, gpu: p.gpu, by: p.by };
          }
          if (ti === 0 && round === 0) {
            const fl = await R.flicker(Math.round(L * 0.4), 10, 0.02, { ab: true });
            out.flicker = JSON.parse(JSON.stringify(fl, (k, v) => (k === 'tiles' || k === 'worst' ? undefined : v)));
            if (w.__gpuBy) { const gb = await w.__gpuBy(20, 8); out.gpuBy = { total: gb.total, draws: gb.draws, fam: gb.fam || gb.families }; }
          }
        } catch (e) { out.err = String(e).slice(0, 200); }
        window.__cost[key] = out;
        f.src = 'about:blank';
        await sleep(1500);
      }
  window.__costDone = true;
  document.getElementById('state').textContent = 'DONE';
})();
<\/script></body></html>`;
mkdirSync('agents/builds', { recursive: true });
writeFileSync('agents/builds/cost-runner.html', page);
console.log('agents/builds/cost-runner.html');
