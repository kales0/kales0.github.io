// NO SHADER COMPILED IN A RACE, ON THE OWNER'S CARD, ALL CIRCUITS AND CUPS IN ONE GO (19 December; game/Warm.js, the checks of
// cupwarm-test.mjs and of the program counts in cup-test.mjs, in deterministic mode). Writes agents/builds/warm-runner.html.
// Opened in his Chrome from the same folder as a build, it loads the build in a frame once for each circuit and once for each cup:
//   race|<circuit>  `#track=<id>&q=<q>&autostart=race&auto&nodr&det=1`: once the race has begun (everything compiled behind the
//                   loading bar by `_precompile` and pinned), `frames` frames of it with the car on the autopilot; the shader
//                   programs the renderer holds (device.stats.programs) are counted every `chunk` frames. PASS: not one program
//                   there that was not there when the race began (the new ones are named), and no error.
//   cup|<cup>       `#q=<q>&auto&nodr&det=1`, into the menu: the cup chosen as the cup screen does (`prepareCup`, its loading
//                   screen), then as cupwarm-test.mjs: the cup's screen never open under the loader, opened showing one of ITS
//                   circuits, none of its circuits still to warm, the other worlds held while it is open and let go after; the
//                   previews on its screen for `pvFrames` frames, each preview's count of programs it had to compile
//                   (window.__pvLog.newPrograms, game/Previews.js) all 0; then the cup raced round by round (`startCup`,
//                   `cupFrames` frames of each race, `debugFinish`, `cupAdvance`): programs compiled during each race 0 (those
//                   compiled behind the loading screen between circuits are reported, not judged).
//   warm-runner.html?build=<file>[&tracks=a,b|0][&cups=x,y|0][&q=high][&par=3][&frames=3600][&chunk=600][&cupFrames=1200]
//                   [&pvFrames=1800][&extra=noclip]   tracks=0 / cups=0: none of those. par: frames side by side in this tab.
// Results are kept in localStorage under the runner's address: reloading it carries on with the first check not yet done.
// The answers are on the runner's `window.__warm` ('race|<circuit>' / 'cup|<cup>', each with `pass` and its numbers) and
// `window.__warmDone`, and in its log. Deterministic mode: compiles are done at once, frames run on the virtual clock.
//   node tools/warm-card.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { CUP_LIST } from '../src/track/cups.js';

const CUPS = CUP_LIST.map((c) => c.id);
const TRACKS = [...new Set(CUP_LIST.flatMap((c) => c.tracks))];
const page = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Warm-up runner</title>
<style>body{font:14px system-ui;background:#111;color:#ddd;margin:12px}iframe{width:640px;height:360px;border:1px solid #333;margin:2px}#log{white-space:pre;font:12px ui-monospace,monospace}</style></head>
<body><div id="state">starting</div><div id="frames"></div><div id="log"></div><script>
const P = new URLSearchParams(location.search);
const BUILD = P.get('build'), Q = P.get('q') || 'high', PAR = Math.max(1, +(P.get('par') || 3));
const FRAMES = +(P.get('frames') || 3600), CHUNK = Math.max(1, +(P.get('chunk') || 600)), CUPFRAMES = +(P.get('cupFrames') || 1200), PVFRAMES = +(P.get('pvFrames') || 1800);
const EXTRA = P.getAll('extra').map((x) => '&' + x).join('');
const list = (k, all) => (P.get(k) === '0' ? [] : P.get(k) ? P.get(k).split(',') : all);
const TRACKS = list('tracks', ${JSON.stringify(TRACKS)}), CUPS = list('cups', ${JSON.stringify(CUPS)});
const STORE = 'warm-runner|' + location.search;
let kept = {};
try { kept = JSON.parse(localStorage.getItem(STORE) || '{}'); } catch {}
window.__warm = kept;
const log = (s) => (document.getElementById('log').textContent += s + '\\n');
const waitFor = (test, ms = 600000) => new Promise((res, rej) => { const t0 = Date.now(); const k = setInterval(() => { let v = false; try { v = test(); } catch {} if (v) { clearInterval(k); res(v); } else if (Date.now() - t0 > ms) { clearInterval(k); rej(new Error('timed out')); } }, 250); });
// (the programs the renderer holds, read as Baseline.js and shader-usage-card.mjs read them)
const progs = (g) => (g.gfx.device ? g.gfx.device.stats.programs : g.gfx.renderer.info.programs);
const since = (g, before) => progs(g).filter((p) => !before.has(p));
const names = (l) => l.slice(0, 8).map((p) => (p.name || '?') + '/' + (p.type || '?'));
// WHO MADE EACH PROGRAM COMPILED IN THE RACE: three's renderBufferDirect is wrapped for the race (after the start is counted), and
// each draw that adds a program records what was drawn: the object's path up its parents ('*' = marked userData.mayCast), its
// kind, instancing (count, instance colours), casting and visibility, the material drawn with and the object's own material.
function watch(g) {
  const r = g.gfx.renderer, orig = r.renderBufferDirect, out = [], dev = g.gfx.device, origDraw = dev && dev.draw;
  let pass = null; // the device pass being drawn (its name and camera layers): the render the shadow maps were drawn in
  if (dev) dev.draw = function (p) { const was = pass; pass = (p && p.name) + '/' + (p && p.camera ? p.camera.layers.mask : '-') + '/' + (r.getRenderTarget() ? 'rt' : 'screen'); try { return origDraw.apply(this, arguments); } finally { pass = was; } };
  const path = (o) => { const a = []; for (let p = o; p && a.length < 6; p = p.parent) a.push((p.name || p.type) + (p.userData && p.userData.mayCast ? '*' : '')); return a.join('<'); };
  r.renderBufferDirect = function (cam, scene, geo, mat, obj, grp) {
    const n = progs(g).length, res = orig.apply(this, arguments);
    if (progs(g).length > n && out.length < 8) {
      // the new program's key against the closest key already held: the parameters that differ name why it was new
      const all = progs(g), np = all[all.length - 1], nk = String(np.cacheKey || '').split(',');
      let best = null, bd = 1e9;
      for (const q of all) { if (q === np || q.name !== np.name) continue; const qk = String(q.cacheKey || '').split(','); let d = Math.abs(qk.length - nk.length); for (let i = 0; i < Math.min(qk.length, nk.length); i++) if (qk[i] !== nk[i]) d++; if (d < bd) { bd = d; best = qk; } }
      const diff = best ? nk.map((v, i) => (v !== best[i] ? i + ':' + String(best[i]).slice(0, 24) + '>' + v.slice(0, 24) : null)).filter(Boolean).slice(0, 12) : ['no other ' + np.name];
      const om = Array.isArray(obj.material) ? obj.material[grp ? grp.materialIndex : 0] : obj.material;
      out.push({ t: +((g.race && g.race.time) || 0).toFixed(1), keyDiff: diff, keyLen: nk.length, pass, view: g.rig && g.rig.view, camLayers: cam && cam.layers.mask, drawn: mat && mat.type, obj: path(obj), kind: obj.type, inst: obj.isInstancedMesh ? obj.count : null, instColor: !!obj.instanceColor,
        geo: obj.geometry && (obj.geometry.type + ':' + (obj.geometry.attributes.position ? obj.geometry.attributes.position.count : '?')), ud: Object.keys(obj.userData || {}).slice(0, 6).join(','),
        top: (() => { let p = obj; while (p.parent && p.parent.parent) p = p.parent; return (p.name || p.type) + '[' + Object.keys(p.userData || {}).slice(0, 6).join(',') + ']'; })(),
        at: (() => { const e = obj.matrixWorld.elements; return [e[12], e[13], e[14]].map((v) => Math.round(v)).join(','); })(), color: om && om.color ? om.color.getHexString() : null,
        cast: obj.castShadow, mayCast: !!(obj.userData && obj.userData.mayCast), visible: obj.visible, custom: !!obj.customDepthMaterial,
        own: om && { type: om.type, name: om.name, map: !!om.map, alphaTest: om.alphaTest, side: om.side, visible: om.visible, alphaMap: !!om.alphaMap, displacement: !!om.displacementMap } });
    }
    return res;
  };
  return { out, stop: () => { r.renderBufferDirect = orig; if (dev) dev.draw = origDraw; } };
}
async function open(f, hash) {
  f.src = BUILD + '?r=' + Date.now() + '#' + hash;
  await waitFor(() => f.contentWindow && f.contentWindow.__review && f.contentWindow.__det && f.contentWindow.__game);
  const w = f.contentWindow, up = await w.__review.up();
  if (!up || !up.ready) throw new Error('the game did not come up ' + JSON.stringify((up && up.errs) || []).slice(0, 150));
  return w;
}
async function race(f, id) {
  const w = await open(f, 'track=' + id + '&q=' + Q + '&autostart=race&auto&nodr&det=1' + EXTRA), g = w.__game, D = w.__det;
  const on = await D.until(() => g.state === 'race' && !g.pendingStart && g.race.state !== 'attract' && g.race.state !== 'idle', 36000);
  if (!on.ok) throw new Error('the race never began');
  const before = new Set(progs(g)), counts = [[0, before.size]];
  const who = watch(g);
  for (let n = 0; n < FRAMES; ) { const k = Math.min(CHUNK, FRAMES - n); await D.step(k); n += k; counts.push([n, progs(g).length]); }
  who.stop();
  const added = since(g, before), errs = (await w.__review.state()).errs || [];
  return { pass: added.length === 0 && errs.length === 0, atStart: before.size, compiledInRace: added.length, newPrograms: names(added), who: who.out, counts: counts.map((c) => c.join(':')).join(' '), steady: counts.every((c) => c[1] === before.size), raceState: g.race.state, raceTime: +(g.race.time || 0).toFixed(1), errs: errs.slice(0, 4) };
}
async function cup(f, id) {
  const w = await open(f, 'q=' + Q + '&auto&nodr&det=1' + EXTRA), g = w.__game, D = w.__det, U = g.ui, bad = [];
  g._begin();
  await D.step(60);
  if (g.state !== 'menu') throw new Error('not in the menu: ' + g.state);
  const c = w.__cups.find((x) => x.id === id);
  if (!c) throw new Error('no cup ' + id);
  // choosing the cup, as the cup screen does (cupwarm-test.mjs)
  let sawLoader = false;
  if (U.cupOpen) U.back();
  if (U.current !== U.screens.cups) U.openCups();
  U.h.prepareCup(c.id, () => U.openCup(c.id));
  const opened = await D.until(() => { const l = U.screens.loading.el.classList.contains('show'); if (l) { sawLoader = true; if (U.cupOpen) bad.push('the cup screen was open under the loader'); } return U.cupOpen && !l; }, 36000);
  if (!opened.ok) throw new Error('the cup screen never opened');
  const b = g._bgWarm, left = b ? b.ids.filter((x) => !b.done.has(x)) : [], hold = !!(b && b.hold);
  if (!c.tracks.includes(g.trackId)) bad.push('opened showing ' + g.trackId);
  if (left.length && !hold) bad.push('other worlds not held');
  for (const t of c.tracks) if (left.includes(t)) bad.push(t + ' not loaded when the cup opened');
  // its screen's previews: what each had to compile (game/Previews.js writes it when window.__pvLog is there)
  w.__pvLog = {};
  await D.step(PVFRAMES);
  const pv = (w.__pvLog.newPrograms || []).slice();
  w.__pvLog = null;
  if (pv.some((n) => n > 0)) bad.push('a preview compiled programs: ' + pv.join(','));
  U.back();
  await D.step(90);
  if (g._bgWarm && g._bgWarm.hold) bad.push('still held after leaving');
  // the cup raced: nothing compiled once each race has begun
  const rounds = [];
  let prev = progs(g).length;
  g.startCup(c.id);
  for (let i = 0; i < c.tracks.length; i++) {
    const t = c.tracks[i];
    const on = await D.until(() => g.state === 'race' && g.race.state !== 'attract' && !g.pendingStart && g.trackId === t, 36000);
    if (!on.ok) { bad.push('round ' + (i + 1) + ' (' + t + ') never began'); break; }
    const before = new Set(progs(g)), who = watch(g);
    await D.step(CUPFRAMES);
    who.stop();
    const added = since(g, before);
    rounds.push({ track: t, behindLoader: before.size - prev, compiledInRace: added.length, newPrograms: names(added), who: who.out });
    if (added.length) bad.push(t + ': ' + added.length + ' compiled in the race');
    prev = progs(g).length;
    g.debugFinish(1);
    const st = await D.until(() => U.stack.includes('standings'), 3600);
    if (!st.ok) { bad.push('no standings after ' + t); break; }
    g.cupAdvance();
  }
  const errs = (await w.__review.state()).errs || [];
  return { pass: bad.length === 0 && errs.length === 0, bad, loader: sawLoader, showing: g.trackId, stillToWarm: left.join(','), held: hold, previews: pv.join(','), rounds, errs: errs.slice(0, 4) };
}
(async () => {
  if (!BUILD) { document.getElementById('state').textContent = 'give build=<file>'; return; }
  const queue = [...TRACKS.map((t) => ['race', t]), ...CUPS.map((c) => ['cup', c])];
  const worker = async (f) => {
    for (let j; (j = queue.shift()); ) {
      const key = j[0] + '|' + j[1];
      if (window.__warm[key]) { log(key + ' (done before) ' + JSON.stringify(window.__warm[key])); continue; }
      document.getElementById('state').textContent = 'running ' + key;
      let out;
      try { out = await (j[0] === 'race' ? race : cup)(f, j[1]); } catch (e) { out = { pass: false, err: String(e).slice(0, 200) }; }
      window.__warm[key] = out;
      try { localStorage.setItem(STORE, JSON.stringify(window.__warm)); } catch {}
      log(key + ' ' + JSON.stringify(out));
      f.src = 'about:blank';
      await new Promise((res) => setTimeout(res, 500));
    }
  };
  const frames = [];
  for (let i = 0; i < PAR; i++) { const f = document.createElement('iframe'); document.getElementById('frames').appendChild(f); frames.push(f); }
  await Promise.all(frames.map(worker));
  for (const f of frames) f.remove();
  window.__warmDone = true;
  const bad = Object.entries(window.__warm).filter(([, v]) => !v.pass).map(([k]) => k);
  document.getElementById('state').textContent = 'DONE: ' + (bad.length ? 'NOT PASSED ' + bad.join(' ') : 'all passed');
})();
<\/script></body></html>`;
mkdirSync('agents/builds', { recursive: true });
writeFileSync('agents/builds/warm-runner.html', page);
console.log('agents/builds/warm-runner.html');
