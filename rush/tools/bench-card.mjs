// THE FIRST-BOOT BENCHMARK, A AGAINST B, ON THE OWNER'S CARD (19 December; core/Benchmark.js, moved by group 7 onto
// render/device/Probe.js `probeContext`). Writes agents/builds/bench-runner.html. Opened in his Chrome from the same folder as
// the builds, it loads build A and build B in turn in one frame, NOT in deterministic mode (det mode marks the machine
// benchmarked and never measures: core/Settings.js), each time with the saved settings made to look like a first boot, and
// records what the game measured:
//   bench-runner.html?a=<file>&b=<file>[&n=5][&settle=2000]
//     n        rounds; round i loads a then b when i is even, b then a when it is odd (a,b,b,a,a,b,...): n loads of each.
//     settle   ms the frame rests on about:blank between loads, so the last build's WebGL context is gone before the next.
// Before each load the save, localStorage 'solstice-rush:v1' (core/Settings.js KEY), is read, `benchmarked: false` and
// `autoQuality: true` merged into it (every other field kept) and written back; the address carries no `q=` (Game.js: a `q`
// in the address skips the benchmark). Game's constructor then runs benchmarkGPU() and keeps its answer on
// `__game.benchmark` ({ ms, gpu, tier }, or null if it could not measure); `window.__game` is set at the end of that same
// constructor, so its appearing means the benchmark is done. The frame is sent to about:blank at once.
// The benchmark is synchronous (no requestAnimationFrame), but keep the runner's tab IN FRONT: Chrome slows the timers of a
// background tab (the runner polls with them), may put it to sleep, and may clock the card differently.
// Nothing else in localStorage is touched. The save as it was before the first load is kept with the runner's progress
// (so a reload carries on and still restores the right one) and written back when the runs end (removed if there was none).
// Results: the runner's `window.__bench` = { a: [...], b: [...], summary: { tierA, tierB, msMedianA, msMedianB, gpuSame } }
// (tierA/tierB: the one tier every load of that build gave, or 'mixed:<list>'), `window.__benchDone`, its log, and #state:
// 'DONE: PASS' when every load of both builds gave the same tier and the same card name, else 'DONE: NOT PASSED <why>'.
// Progress is kept in localStorage under the runner's address: reloading carries on; add any `&run=<x>` to start afresh.
//   node tools/bench-card.mjs
import { mkdirSync, writeFileSync } from 'node:fs';

const page = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Benchmark A/B runner</title>
<style>body{font:14px system-ui;background:#111;color:#ddd;margin:12px}iframe{width:640px;height:360px;border:1px solid #333;margin:2px}#log{white-space:pre;font:12px ui-monospace,monospace}</style></head>
<body><div id="state">starting</div><div id="frames"></div><div id="log"></div><script>
const P = new URLSearchParams(location.search);
const A = P.get('a'), B = P.get('b'), N = Math.max(1, +(P.get('n') || 5)), SETTLE = Math.max(0, +(P.get('settle') || 2000));
const SAVE = 'solstice-rush:v1'; // (core/Settings.js KEY)
const STORE = 'bench-runner|' + location.search;
const log = (s) => (document.getElementById('log').textContent += s + '\\n');
const state = (s) => (document.getElementById('state').textContent = s);
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
const waitFor = (test, ms = 120000) => new Promise((res, rej) => { const t0 = Date.now(); const k = setInterval(() => { let v = false; try { v = test(); } catch {} if (v) { clearInterval(k); res(v); } else if (Date.now() - t0 > ms) { clearInterval(k); rej(new Error('timed out')); } }, 50); });
let kept = null;
try { kept = JSON.parse(localStorage.getItem(STORE) || 'null'); } catch {}
// (the save as it was before the first load: taken once, kept with the progress, so a reload half way still restores it)
if (!kept) kept = { orig: localStorage.getItem(SAVE), loads: [], restored: false };
const keep = () => { try { localStorage.setItem(STORE, JSON.stringify(kept)); } catch {} };
keep();
const firstBoot = () => {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(SAVE) || '{}') || {}; } catch { s = {}; }
  s.benchmarked = false;
  s.autoQuality = true;
  localStorage.setItem(SAVE, JSON.stringify(s));
};
const restore = () => {
  if (kept.restored) return;
  if (kept.orig === null) localStorage.removeItem(SAVE);
  else localStorage.setItem(SAVE, kept.orig);
  kept.restored = true;
  keep();
  log('save restored to what it was before the runs');
};
async function one(f, file) {
  firstBoot();
  f.src = file + '?r=' + Date.now();
  try {
    await waitFor(() => f.contentWindow && f.contentWindow.__game && 'benchmark' in f.contentWindow.__game);
    const b = f.contentWindow.__game.benchmark;
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(SAVE) || '{}'); } catch {}
    if (!b) return { ran: false, err: 'the benchmark gave null', benchmarkedAfter: saved.benchmarked };
    return { ran: true, ms: +b.ms.toFixed(3), gpu: b.gpu, tier: b.tier, quality: saved.quality, benchmarkedAfter: saved.benchmarked };
  } catch (e) {
    return { ran: false, err: String(e).slice(0, 200) };
  } finally {
    f.src = 'about:blank';
    await sleep(SETTLE);
  }
}
const median = (l) => { if (!l.length) return null; const s = l.slice().sort((x, y) => x - y), m = s.length >> 1; return +(s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2).toFixed(3); };
function summarise() {
  const a = kept.loads.filter((r) => r.side === 'a'), b = kept.loads.filter((r) => r.side === 'b');
  const tier = (l) => { const t = [...new Set(l.map((r) => (r.ran ? r.tier : 'none')))]; return t.length === 1 ? t[0] : 'mixed:' + t.join(','); };
  const gpus = [...new Set(kept.loads.map((r) => (r.ran ? r.gpu : null)))];
  const summary = { tierA: tier(a), tierB: tier(b), msMedianA: median(a.filter((r) => r.ran).map((r) => r.ms)), msMedianB: median(b.filter((r) => r.ran).map((r) => r.ms)), gpuSame: gpus.length === 1 && gpus[0] !== null, gpus };
  window.__bench = { a, b, summary };
  return summary;
}
(async () => {
  if (!A || !B) { state('give a=<file>&b=<file>[&n=5]'); return; }
  const plan = [];
  for (let i = 0; i < N; i++) for (const side of i % 2 ? ['b', 'a'] : ['a', 'b']) plan.push({ i, side });
  for (const r of kept.loads) log((r.i + 1) + r.side + ' (done before) ' + JSON.stringify(r));
  if (!kept.restored) {
    const f = document.createElement('iframe');
    document.getElementById('frames').appendChild(f);
    for (const p of plan) {
      if (kept.loads.some((r) => r.i === p.i && r.side === p.side)) continue;
      const file = p.side === 'a' ? A : B;
      state('running ' + (p.i + 1) + '/' + N + ' ' + p.side + ' (' + file + ')');
      const out = { i: p.i, side: p.side, build: file, ...(await one(f, file)) };
      kept.loads.push(out);
      keep();
      log((p.i + 1) + p.side + ' ' + JSON.stringify(out));
    }
    f.remove();
    restore();
  }
  const s = summarise();
  log('summary ' + JSON.stringify(s));
  window.__benchDone = true;
  const why = [];
  const bad = kept.loads.filter((r) => !r.ran);
  if (bad.length) why.push(bad.length + ' load(s) without a result');
  if (s.tierA !== s.tierB || s.tierA.startsWith('mixed') || s.tierA === 'none') why.push('tiers A=' + s.tierA + ' B=' + s.tierB);
  if (!s.gpuSame) why.push('card names differ: ' + JSON.stringify(s.gpus));
  document.getElementById('frames').textContent = 'ms median A ' + s.msMedianA + ', B ' + s.msMedianB;
  state('DONE: ' + (why.length ? 'NOT PASSED ' + why.join('; ') : 'PASS'));
})();
<\/script></body></html>`;
mkdirSync('agents/builds', { recursive: true });
writeFileSync('agents/builds/bench-runner.html', page);
console.log('agents/builds/bench-runner.html');
