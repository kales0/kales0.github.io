// REFERENCE PICTURES ON THE OWNER'S CARD, ALL CIRCUITS IN ONE GO (19 December; game/Baseline.js, the plan's "Checking a
// stage"). Writes agents/builds/base-runner.html. Opened in his Chrome from the same folder as a build, it loads the build in
// a frame once for each circuit (`#track=<id>&q=<q>&autostart=race&nodr&det=1`) and once into the menu for the garage
// (`#q=<q>&nodr&det=1`), captures set `set` in each and compares it with `ref`. Its address says what to do:
//   base-runner.html?build=<file>&set=<name>&ref=<name>[&q=high][&replace=1][&tracks=a,b][&garage=0][&capture=0]
//                    [&extra=noclip&extra=noshfar][&change=ultra,medium,high][&compare=0][&passesRef=<set>]
//     capture=0 compares a set already stored, without taking it again; compare=0 only captures (a new reference).
//     passesRef: the set whose counts of each pass are the reference for them (default: ref itself; `false`: not compared,
//     for a reference from before the counts with no set to stand in; a set with counts against a reference without is an error).
//     extra: words added to the page's address (`#noclip`: no EXT_clip_control; `#noshfar`: no far cascades' twins).
//     change: the quality changed live to each in turn after the game is up, each change finished, before the pictures
//     (the last is the quality the pictures are taken at; the reference must be taken the same way).
//   base-runner.html?runs=<JSON list of such queries>[&par=3]   several runs one after another, each with `par` circuits at
//   once in frames side by side in the one tab (default 3).
// Results are kept in localStorage under the runner's address: reloading it carries on with the first run not yet done.
// The answers are on the runner's `window.__base` ('<set>|<circuit or garage>', with `pass`) and `window.__baseDone`,
// and in its log. Each capture is one frame's evaluation: nothing waits with the page's own timers (det mode queues them).
//   node tools/base-card.mjs
import { mkdirSync, writeFileSync } from 'node:fs';

const TRACKS = ['solstice', 'cinder', 'deeps', 'dreadnought', 'frostbite', 'rapids', 'starfall', 'wake'];
const page = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Reference pictures runner</title>
<style>body{font:14px system-ui;background:#111;color:#ddd;margin:12px}iframe{width:640px;height:360px;border:1px solid #333;margin:2px}#log{white-space:pre;font:12px ui-monospace,monospace}</style></head>
<body><div id="state">starting</div><div id="frames"></div><div id="log"></div><script>
// (several runs one after another: \`?runs=<JSON list of address queries>\`, each as the single form above)
const RUNLIST = new URLSearchParams(location.search).get('runs');
const PAR = Math.max(1, +(new URLSearchParams(location.search).get('par') || 3)); // (circuits at once: \`par=N\`, default 3)
// (KEPT IN localStorage under the runner's own address, so a reload (Chrome puts a background tab to sleep, 19 December)
//  carries on with the first run not yet done; the results so far are shown again)
const STORE = 'base-runner|' + location.search;
let kept = {};
try { kept = JSON.parse(localStorage.getItem(STORE) || '{}'); } catch {}
window.__base = kept;
const log = (s) => (document.getElementById('log').textContent += s + '\\n');
const waitFor = (test, ms = 600000) => new Promise((res, rej) => { const t0 = Date.now(); const k = setInterval(() => { let v = false; try { v = test(); } catch {} if (v) { clearInterval(k); res(v); } else if (Date.now() - t0 > ms) { clearInterval(k); rej(new Error('timed out')); } }, 250); });
const keep = (r) => ({ pass: r.pass, identical: r.identical, within: r.within, over: r.over, countsChanged: r.countsChanged, passesCompared: r.passesCompared, passesChanged: r.passesChanged, worst: r.worst, errors: r.errors, outsideEvents: r.outsideEvents, err: r.err, rows: r.rows });
async function one(P) {
  const BUILD = P.get('build'), SET = P.get('set'), REF = P.get('ref') || 'ref19', Q = P.get('q') || 'high';
  const REPLACE = P.get('replace') === '1', CAPTURE = P.get('capture') !== '0', GARAGE = P.get('garage') !== '0', COMPARE = P.get('compare') !== '0';
  const EXTRA = P.getAll('extra').map((x) => '&' + x).join(''), CHANGE = P.get('change') ? P.get('change').split(',') : [];
  const TRACKS = P.get('tracks') ? P.get('tracks').split(',') : ${JSON.stringify(TRACKS)};
  if (!BUILD || !SET) { log('give build=<file>&set=<name>'); return; }
  const runs = TRACKS.map((t) => ({ id: t, hash: 'track=' + t + '&q=' + Q + '&autostart=race&nodr&det=1' + EXTRA }));
  if (GARAGE) runs.push({ id: 'garage', hash: 'q=' + Q + '&nodr&det=1' + EXTRA });
  // (PAR frames side by side in this one visible tab, each taking the next circuit: deterministic mode runs on its own clock,
  //  so pictures do not depend on how busy the machine is. A background tab is slowed and put to sleep by Chrome: not used.)
  const queue = runs.slice();
  const worker = async (f) => {
   for (let r; (r = queue.shift()); ) {
    const key = SET + '|' + r.id;
    if (window.__base[key]) { log(key + ' (done before) ' + JSON.stringify({ ...window.__base[key], rows: undefined })); continue; }
    document.getElementById('state').textContent = 'running ' + key;
    f.src = BUILD + '?r=' + Date.now() + '#' + r.hash;
    let out;
    try {
      await waitFor(() => f.contentWindow && f.contentWindow.__review && f.contentWindow.__det && f.contentWindow.__review.base);
      const w = f.contentWindow, R = w.__review;
      const up = await R.up();
      if (!up || !up.ready) throw new Error('the game did not come up');
      const changes = [];
      if (CHANGE.length && r.id !== 'garage') {
        const g = w.__game;
        await w.__det.step(60);
        for (const q of CHANGE) {
          g.settings.set('quality', q);
          const u = await w.__det.until(() => g.appliedQuality === q && !g.pendingQuality, 3000);
          if (!u.ok) throw new Error('the change to ' + q + ' did not finish');
          changes.push(q + ':' + (g.gfx.device ? g.gfx.device.stats.programs : g.gfx.renderer.info.programs).length);
          await w.__det.step(30);
        }
      }
      let cap = null;
      if (CAPTURE) cap = r.id === 'garage' ? await R.base.captureGarage(SET, { replace: REPLACE }) : await R.base.capture(SET, 10, { replace: REPLACE });
      if (cap && cap.err) throw new Error(cap.err);
      out = COMPARE ? keep(await R.base.compare(REF, SET, { track: r.id, passesRef: P.get('passesRef') === 'false' ? false : P.get('passesRef') || undefined })) : { pass: !!cap, captured: cap ? cap.shots.length : 0 };
      if (changes.length) out.changes = changes.join(' ');
    } catch (e) { out = { err: String(e).slice(0, 200) }; }
    window.__base[key] = out;
    try { localStorage.setItem(STORE, JSON.stringify(window.__base, (k, v) => (k === 'rows' ? undefined : v))); } catch {}
    log(key + ' ' + JSON.stringify({ ...out, rows: undefined }));
    f.src = 'about:blank';
    await new Promise((res) => setTimeout(res, 500));
   }
  };
  const frames = [];
  for (let i = 0; i < PAR; i++) {
    const f = document.createElement('iframe');
    document.getElementById('frames').appendChild(f);
    frames.push(f);
  }
  await Promise.all(frames.map(worker));
  for (const f of frames) f.remove();
}
(async () => {
  const list = RUNLIST ? JSON.parse(RUNLIST) : [location.search.slice(1)];
  for (const q of list) await one(new URLSearchParams(q));
  window.__baseDone = true;
  const bad = Object.entries(window.__base).filter(([, v]) => !v.pass).map(([k]) => k);
  document.getElementById('state').textContent = 'DONE: ' + (bad.length ? 'NOT PASSED ' + bad.join(' ') : 'all passed');
})();
<\/script></body></html>`;
mkdirSync('agents/builds', { recursive: true });
writeFileSync('agents/builds/base-runner.html', page);
console.log('agents/builds/base-runner.html');
