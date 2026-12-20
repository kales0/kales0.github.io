// WHICH CIRCUITS USE EACH ROW OF THE SHADER INVENTORY, MEASURED ON THE OWNER'S CARD (19 December). The same question as
// tools/shader-usage.mjs, answered in his own Chrome instead of headless software rendering (about 250 ms a frame there,
// seconds a run here): the browser extension cannot reach Chrome's coverage profiler, so the counting is BUILT IN.
//   node tools/shader-usage-card.mjs build        writes agents/builds/usage.html (the game with a counter at every row's own
//                                                 line, and every error and unhandled rejection kept from its first line)
//                                                 and agents/builds/usage-runner.html (the runner)
//   (then, in his Chrome: open usage-runner.html; it loads every run in turn in a frame and keeps the counts; when it shows
//    DONE, `JSON.stringify(window.__usage)` is the result)
//   node tools/shader-usage-card.mjs read <file>  turns the runner's result into tools/baseline/shader-usage.json and remakes
//                                                 docs/shared/shader-inventory.md
// THE COUNTERS: for each row of tools/baseline/shader-inventory.json (writers, installs, materials, in that order) the node at
// the row's own position is found with a parser; a statement gets `;__H(i);` put before it, an expression is wrapped as
// `(__H(i), <expression>)`. Nothing else in the build changes. The runs are those of tools/shader-usage.mjs (every tier with
// a tour of the lap, every sky at high, a change of quality during a race, the menu with every screen), with the tour at
// 40 frames a place, since frames are cheap here.
import { build } from 'esbuild';
import { threeUuid } from './esbuild-three-uuid.mjs';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, relative, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import * as acorn from 'acorn';
import * as walk from 'acorn-walk';

const ROOT = resolve(new URL('..', import.meta.url).pathname);
const OUT = ROOT + '/agents/builds'; // (the folder the owner's server shows: http://localhost/kales0.github.io/rush/agents/builds/)
const [cmd = 'build', arg] = process.argv.slice(2);
const inv = JSON.parse(readFileSync(ROOT + '/tools/baseline/shader-inventory.json', 'utf8'));
const rows = [...inv.writers.map((r) => ({ kind: 'writer', at: r.at })), ...inv.installs.map((r) => ({ kind: 'install', at: r.at })), ...inv.mats.map((r) => ({ kind: 'mat', at: r.at }))];
const TIERS = ['low', 'medium', 'high', 'ultra'];
const CIRCUITS = ['solstice', 'frostbite', 'cinder', 'starfall', 'rapids', 'wake', 'deeps', 'dreadnought'];
const SKIES = (() => {
  const src = readFileSync(ROOT + '/src/render/Sky.js', 'utf8');
  const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module' });
  for (const n of ast.body)
    if (n.type === 'ExportNamedDeclaration' && n.declaration && n.declaration.declarations)
      for (const d of n.declaration.declarations)
        if (d.id.name === 'SKY_PRESETS') return d.init.properties.filter((p) => !p.value.properties.some((q) => q.key && q.key.name === 'themed' && q.value.value === true)).map((p) => p.key.name);
  throw new Error('SKY_PRESETS not found');
})();
const PLAN = [];
for (const t of TIERS) for (const c of CIRCUITS) PLAN.push({ label: t + '|' + c, hash: `track=${c}&q=${t}&autostart=race`, script: 'tour' });
for (const s of SKIES) for (const c of CIRCUITS) PLAN.push({ label: 'sky:' + s + '|' + c, hash: `track=${c}&q=high&autostart=race&tod=${s}`, script: 'tour' });
for (const c of CIRCUITS) PLAN.push({ label: 'flip|' + c, hash: `track=${c}&q=low&autostart=race`, script: 'flip' });
PLAN.push({ label: 'menu', hash: 'q=high', script: 'menu' });

if (cmd === 'build') {
  // ---- where each counter goes, per file
  const byFile = new Map();
  rows.forEach((r, i) => {
    if (!r.at) return;
    if (!byFile.has(r.at.file)) byFile.set(r.at.file, []);
    byFile.get(r.at.file).push({ i, ...r });
  });
  const patched = new Map(),
    problems = [];
  for (const [file, list] of byFile) {
    const src = readFileSync(ROOT + '/' + file, 'utf8');
    const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module', locations: true });
    const edits = []; // { at, text }
    for (const r of list) {
      // the nodes that start exactly at the row's position, with their parents
      const here = [];
      walk.fullAncestor(ast, (n, _s, anc) => {
        if (n.loc.start.line === r.at.line && n.loc.start.column === r.at.col) here.push({ n, parent: anc[anc.length - 2] });
      });
      const inList = (h) => h.parent && ((Array.isArray(h.parent.body) && h.parent.body.includes(h.n)) || (Array.isArray(h.parent.consequent) && h.parent.consequent.includes(h.n)));
      const stmt = here.find((h) => /Statement$|Declaration$/.test(h.n.type) && inList(h));
      if (stmt) {
        edits.push({ at: stmt.n.start, text: `;__H(${r.i});` });
        continue;
      }
      const want = r.kind === 'mat' ? /^(NewExpression|CallExpression)$/ : r.kind === 'install' ? /^(AssignmentExpression|CallExpression)$/ : /Expression$|^Identifier$|^Literal$/;
      const ex = here.filter((h) => want.test(h.n.type)).sort((a, b) => b.n.end - b.n.start - (a.n.end - a.n.start))[0];
      if (!ex) {
        problems.push(file + ':' + r.at.line + ':' + r.at.col + ' (' + r.kind + ')');
        continue;
      }
      edits.push({ at: ex.n.start, text: `(__H(${r.i}), ` });
      edits.push({ at: ex.n.end, text: ')', close: true });
    }
    // (applied from the end, so earlier offsets hold; at one offset, closings before openings)
    edits.sort((a, b) => b.at - a.at || (a.close ? -1 : 1) - (b.close ? -1 : 1));
    let s = src;
    for (const e of edits) s = s.slice(0, e.at) + e.text + s.slice(e.at);
    patched.set(resolve(ROOT, file), s);
  }
  if (problems.length) {
    console.error('no node found for:', problems.join(', '));
    process.exit(1);
  }
  const uuid = threeUuid(); // (three's uuids from their own stream, as in the game's build: tools/esbuild-three-uuid.mjs)
  const res = await build({
    entryPoints: [ROOT + '/src/main.js'],
    bundle: true,
    format: 'iife',
    write: false,
    minify: true,
    target: 'es2022',
    legalComments: 'none',
    define: { __DEV__: 'false', __BUILD__: '"usage-card"' },
    banner: { js: `globalThis.__cov=new Uint32Array(${rows.length});globalThis.__H=function(i){globalThis.__cov[i]++};globalThis.__errs=[];addEventListener('error',function(e){__errs.push(String(e.message).slice(0,160))});addEventListener('unhandledrejection',function(e){__errs.push('rejection: '+String(e.reason&&e.reason.message||e.reason).slice(0,160))});` },
    logLevel: 'silent',
    plugins: [
      {
        name: 'counters',
        setup(b) {
          b.onLoad({ filter: /\.js$/ }, (a) => (patched.has(a.path) ? { contents: patched.get(a.path), loader: 'js' } : null));
        },
      },
      uuid.plugin, // (after the counters: they return nothing for three's files, so this one loads them)
    ],
  });
  uuid.check();
  const js = res.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
  const css = readFileSync(ROOT + '/src/ui/styles.css', 'utf8');
  const html = readFileSync(ROOT + '/src/ui/index.html', 'utf8')
    .replace('/*__CSS__*/', () => css)
    .replace('/*__JS__*/', () => js);
  mkdirSync(OUT, { recursive: true });
  writeFileSync(OUT + '/usage.html', html);
  writeFileSync(OUT + '/usage-runner.html', runnerPage());
  console.log(JSON.stringify({ rows: rows.length, files: byFile.size, runs: PLAN.length, out: [OUT + '/usage.html', OUT + '/usage-runner.html'] }));
} else if (cmd === 'read') {
  const R = JSON.parse(readFileSync(arg, 'utf8'));
  if (R.rows !== rows.length) throw new Error(`the result has ${R.rows} rows, the inventory ${rows.length}: build again from this inventory`);
  const out = { method: "counters built into the game, on the owner's card (tools/shader-usage-card.mjs)", tiers: TIERS, circuits: CIRCUITS, skies: SKIES, when: R.when, runs: {}, rows: [] };
  for (const [k, v] of Object.entries(R.runs)) out.runs[k] = { info: v.info, errs: v.errs };
  rows.forEach((x, i) => {
    const ran = (label) => R.runs[label] && R.runs[label].hit.includes(i);
    const used = {};
    for (const c of CIRCUITS) {
      const ts = TIERS.filter((t) => ran(t + '|' + c));
      if (ts.length) used[c] = ts;
    }
    const extra = {};
    for (const label of Object.keys(R.runs)) {
      if (TIERS.some((t) => label.startsWith(t + '|')) || !ran(label)) continue;
      const [kind, c] = label.split('|');
      if (c ? used[c] : Object.keys(used).length) continue; // (the menu: named only for a row no circuit's run reaches)
      (extra[kind] = extra[kind] || []).push(c || '');
    }
    out.rows.push({ kind: x.kind, file: x.at.file, line: x.at.line, used, only: Object.entries(extra).map(([k, cs]) => k + (cs.filter(Boolean).length ? ' (' + cs.filter(Boolean).join(', ') + ')' : '')) });
  });
  out.complete = PLAN.every((p) => R.runs[p.label]);
  writeFileSync(ROOT + '/tools/baseline/shader-usage.json', JSON.stringify(out, null, 1));
  const errs = Object.entries(R.runs).filter(([, v]) => v.errs && v.errs.length);
  console.log(JSON.stringify({ complete: out.complete, runs: Object.keys(R.runs).length, of: PLAN.length, neverRan: out.rows.filter((r) => !Object.keys(r.used).length && !r.only.length).length, runsWithErrors: errs.map(([k]) => k) }));
  execFileSync('node', [ROOT + '/tools/shader-inventory.mjs'], { stdio: 'inherit' });
}

// ---- the runner: loads each run in a frame of the same origin, drives it, keeps the counts (also in localStorage, so a
// reload of the runner carries on where it stopped)
function runnerPage() {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Shader usage runner</title>
<style>body{font:14px system-ui;background:#111;color:#ddd;margin:12px}iframe{width:640px;height:360px;border:1px solid #333}#log{white-space:pre;font:12px ui-monospace,monospace;max-height:300px;overflow:auto}</style></head>
<body><div id="state">starting</div><iframe id="f"></iframe><div id="log"></div>
<script>
const PLAN = ${JSON.stringify(PLAN)};
const ROWS = ${rows.length};
const KEY = 'sr-usage-card-2-${rows.length}-${PLAN.length}';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch {}
window.__usage = { rows: ROWS, when: new Date().toISOString(), runs: saved.runs || {} };
const log = (s) => { document.getElementById('log').textContent += s + '\\n'; };
const state = (s) => { document.getElementById('state').textContent = s; };
const waitFor = (test, ms = 300000) => new Promise((res, rej) => { const t0 = Date.now(); const k = setInterval(() => { let v = false; try { v = test(); } catch {} if (v) { clearInterval(k); res(v); } else if (Date.now() - t0 > ms) { clearInterval(k); rej(new Error('timed out')); } }, 200); });
const SCRIPTS = {
  async tour(w) {
    const up = await w.__review.up(); if (!up.ready) return { ready: false };
    await w.__det.step(60);
    const g = w.__game, L = g.track.length;
    for (let k = 0; k < 24; k++) { g.debugTeleport(((k + 0.5) / 24) * L, 70, 0, ''); await w.__det.step(40); }
    return { ready: true, programs: (g.gfx.device ? g.gfx.device.stats.programs : g.gfx.renderer.info.programs).length, sky: g.settings.get('sky') };
  },
  async flip(w) {
    const up = await w.__review.up(); if (!up.ready) return { ready: false };
    const g = w.__game; await w.__det.step(60); const out = [];
    for (const q of ['ultra', 'medium']) { g.settings.set('quality', q); const r = await w.__det.until(() => g.appliedQuality === q && !g.pendingQuality, 3000); out.push(q + ':' + (r.ok ? 'done' : 'NOT DONE') + ':' + (g.gfx.device ? g.gfx.device.stats.programs : g.gfx.renderer.info.programs).length); await w.__det.step(30); }
    return { ready: true, programs: out.join(' ') };
  },
  async menu(w) {
    const up = await w.__review.up(); const g = w.__game, ui = g.ui; await w.__det.step(60); const opened = [];
    for (const id of Object.keys(ui.screens || {})) { try { ui.open(id); opened.push(id); } catch (e) { opened.push(id + '(' + e + ')'); } await w.__det.step(30); }
    return { ready: !!up.ready, screens: opened.join(' '), programs: (g.gfx.device ? g.gfx.device.stats.programs : g.gfx.renderer.info.programs).length };
  },
};
(async () => {
  const f = document.getElementById('f');
  let n = 0;
  for (const p of PLAN) {
    n++;
    if (window.__usage.runs[p.label]) continue;
    state('running ' + n + ' of ' + PLAN.length + ': ' + p.label);
    const errs = [];
    f.src = 'usage.html?r=' + Date.now() + '#' + p.hash + '&nodr&det=1';
    let info = {};
    try {
      await waitFor(() => f.contentWindow && f.contentWindow.__review && f.contentWindow.__det && f.contentWindow.__cov);
      info = await SCRIPTS[p.script](f.contentWindow);
    } catch (e) { errs.push('runner: ' + String(e).slice(0, 160)); }
    try { errs.push(...(f.contentWindow.__errs || [])); } catch {}
    const cov = f.contentWindow && f.contentWindow.__cov;
    const hit = []; if (cov) for (let i = 0; i < cov.length; i++) if (cov[i] > 0) hit.push(i);
    window.__usage.runs[p.label] = { hit, info, errs };
    try { localStorage.setItem(KEY, JSON.stringify({ runs: window.__usage.runs })); } catch {}
    log(p.label + '  rows ' + hit.length + '  ' + JSON.stringify(info) + (errs.length ? '  ERR ' + errs.join(' | ') : ''));
    f.src = 'about:blank';
    await new Promise((r) => setTimeout(r, 500));
  }
  window.__usageDone = true;
  state('DONE: ' + Object.keys(window.__usage.runs).length + ' runs');
})();
</script></body></html>`;
}
