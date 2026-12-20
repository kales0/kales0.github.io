// WHICH CIRCUITS USE EACH ROW OF THE SHADER INVENTORY (step 1 of docs/shared/render-architecture-plan.md; 18 December).
//   node tools/shader-usage.mjs [only=<label,...>]      (resumes where a stopped run was; about two hours in all)
// Measured, not guessed from imports: the game is built unminified with a source map, each run loads it in a fresh headless
// browser in deterministic mode with V8's precise block coverage on, and a row of tools/baseline/shader-inventory.json counts
// as USED in a run when its OWN line ran there (every row has its own: a writer's first statement, an install's own line, a
// material's construction).
// THE RUNS:
//   <tier>|<circuit>   each circuit at each tier (low, medium, high, ultra): load into a race, then a tour of the lap (the car
//                      put at 24 places round it, 6 frames at each: what is made or compiled as the car comes near, shows
//                      included, is reached; code needs a frame to run, not a settled picture. A frame costs about 250 ms
//                      in software rendering, whatever the size, so the tour is kept to what reaches the code).
//   sky:<name>|<circuit>   each circuit at high under each sky that is rolled at random (`tod=`), plus the world's own.
//   flip|<circuit>     at low, then the quality changed during the race to ultra, then to medium (what a change rebuilds).
//   menu               the menu, then every screen opened in turn (garage, course select with its previews, trophies…).
// Writes tools/baseline/shader-usage.json and remakes docs/shared/shader-inventory.md. Run `node tools/shader-inventory.mjs`
// first if the source changed (this reads its JSON).
import { build } from 'esbuild';
import { threeUuid } from './esbuild-three-uuid.mjs';
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, relative } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import * as acorn from 'acorn';

const ROOT = resolve(new URL('..', import.meta.url).pathname);
const only = (process.argv.find((a) => a.startsWith('only=')) || '').slice(5).split(',').filter(Boolean);
const TIERS = ['low', 'medium', 'high', 'ultra'];
const CIRCUITS = ['solstice', 'frostbite', 'cinder', 'starfall', 'rapids', 'wake', 'deeps', 'dreadnought'];
const inv = JSON.parse(readFileSync(ROOT + '/tools/baseline/shader-inventory.json', 'utf8'));

// the skies rolled at random (render/Sky.js SKY_PRESETS without `themed`), read from the source
const SKIES = (() => {
  const src = readFileSync(ROOT + '/src/render/Sky.js', 'utf8');
  const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module' });
  for (const n of ast.body)
    if (n.type === 'ExportNamedDeclaration' && n.declaration && n.declaration.declarations)
      for (const d of n.declaration.declarations)
        if (d.id.name === 'SKY_PRESETS') return d.init.properties.filter((p) => !p.value.properties.some((q) => q.key && q.key.name === 'themed' && q.value.value === true)).map((p) => p.key.name);
  throw new Error('SKY_PRESETS not found in render/Sky.js');
})();

// ---- the build (unminified; the map gives each position's source line)
const uuid = threeUuid(); // (three's uuids from their own stream, as in the game's build: tools/esbuild-three-uuid.mjs)
const res = await build({
  entryPoints: [ROOT + '/src/main.js'],
  bundle: true,
  format: 'iife',
  write: false,
  minify: false,
  target: 'es2022',
  legalComments: 'none',
  define: { __DEV__: 'false', __BUILD__: '"usage"' },
  sourcemap: 'external',
  outfile: 'game.js',
  logLevel: 'silent',
  plugins: [uuid.plugin],
});
uuid.check();
const js = res.outputFiles.find((f) => f.path.endsWith('.js')).text.replace(/\/\/# sourceMappingURL=.*\s*$/, '');
const map = JSON.parse(res.outputFiles.find((f) => f.path.endsWith('.map')).text);
if (js.includes('</script')) throw new Error('the script contains </script: the page cannot hold it as is');
const css = readFileSync(ROOT + '/src/ui/styles.css', 'utf8');
const html = readFileSync(ROOT + '/src/ui/index.html', 'utf8')
  .replace('/*__CSS__*/', () => css)
  .replace('/*__JS__*/', () => js);

// ---- source map: (source file, line) → generated offsets (VLQ, as the source-map spec gives it)
const B64 = Object.fromEntries([...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'].map((c, i) => [c, i]));
function vlq(str, pos) {
  let v = 0,
    shift = 0,
    c;
  do {
    c = B64[str[pos.i++]];
    v += (c & 31) << shift;
    shift += 5;
  } while (c & 32);
  return v & 1 ? -(v >>> 1) : v >>> 1;
}
const lineStart = [0];
for (let i = 0; i < js.length; i++) if (js.charCodeAt(i) === 10) lineStart.push(i + 1);
const srcName = map.sources.map((s) => relative(ROOT, resolve(ROOT, s)).replace(/\\/g, '/'));
const bySrcLine = new Map();
{
  let src = 0,
    sl = 0,
    sc = 0;
  map.mappings.split(';').forEach((lineStr, gl) => {
    let gc = 0;
    if (!lineStr) return;
    for (const seg of lineStr.split(',')) {
      const pos = { i: 0 };
      gc += vlq(seg, pos);
      if (pos.i >= seg.length) continue;
      src += vlq(seg, pos);
      sl += vlq(seg, pos);
      sc += vlq(seg, pos);
      const k = srcName[src] + ':' + (sl + 1);
      if (!bySrcLine.has(k)) bySrcLine.set(k, []);
      bySrcLine.get(k).push([sc, lineStart[gl] + gc]);
    }
  });
}
function genAt(at) {
  const l = bySrcLine.get(at.file + ':' + at.line);
  if (!l) return null;
  const after = l.filter(([c]) => c >= at.col).sort((a, b) => a[0] - b[0]);
  return (after[0] || l.sort((a, b) => b[0] - a[0])[0])[1];
}
function countAt(ranges, off) {
  let best = null;
  for (const r of ranges) if (r.startOffset <= off && off < r.endOffset && (!best || r.endOffset - r.startOffset < best.endOffset - best.startOffset)) best = r;
  return best ? best.count : 0;
}

const rows = [...inv.writers.map((r) => ({ kind: 'writer', r })), ...inv.installs.map((r) => ({ kind: 'install', r })), ...inv.mats.map((r) => ({ kind: 'mat', r }))];
for (const x of rows) x.off = x.r.at ? genAt(x.r.at) : null;
const unmapped = rows.filter((x) => x.r.at && x.off == null).map((x) => x.r.at.file + ':' + x.r.at.line);
// (two rows proving themselves by the same generated position would be measured as one: refuse)
{
  const seen = new Map();
  for (const x of rows) {
    if (x.off == null) continue;
    const k = x.off;
    if (seen.has(k) && seen.get(k).kind === x.kind) console.error('note: same proof position for', seen.get(k).r.at, 'and', x.r.at);
    seen.set(k, x);
  }
}

// ---- the runs
const srv = createServer((req, r2) => {
  r2.writeHead(200, { 'content-type': 'text/html' });
  r2.end(html);
}).listen(0);
const port = srv.address().port;
async function run(hash, script) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 480, height: 270 }, deviceScaleFactor: 1 });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.startPreciseCoverage', { callCount: true, detailed: true });
  const t0 = Date.now();
  await page.goto(`http://localhost:${port}/#${hash}&nodr&det=1&detsize=480x270`);
  await page.waitForFunction(() => window.__review && window.__det, null, { timeout: 300000 });
  let info = {};
  try {
    info = await page.evaluate(script);
  } catch (e) {
    errs.push('script: ' + String(e).slice(0, 200));
  }
  const { result } = await cdp.send('Profiler.takePreciseCoverage');
  await browser.close();
  const cov = result.filter((s) => s.functions.some((f) => f.ranges[0].endOffset >= js.length - 2 && f.ranges[0].endOffset <= js.length + 2));
  if (cov.length !== 1) throw new Error('could not find the game script in the coverage (' + cov.length + ')');
  const ranges = [];
  for (const fn of cov[0].functions) for (const r of fn.ranges) ranges.push(r);
  return { counts: rows.map((x) => (x.off == null ? 0 : countAt(ranges, x.off))), info, errs, secs: Math.round((Date.now() - t0) / 1000) };
}
// (in the page: frames are run by the harness on the virtual clock, with promises let through between frames)
const RACE_TOUR = async () => {
  const up = await window.__review.up();
  if (!up.ready) return { ready: false, up };
  await window.__det.step(60);
  const g = window.__game,
    L = g.track.length;
  for (let k = 0; k < 24; k++) {
    g.debugTeleport(((k + 0.5) / 24) * L, 70, 0, '');
    await window.__det.step(6);
  }
  return { ready: true, programs: (g.gfx.device ? g.gfx.device.stats.programs : g.gfx.renderer.info.programs).length, state: g.state, sky: g.settings.get('sky') };
};
const FLIP = async () => {
  const up = await window.__review.up();
  if (!up.ready) return { ready: false, up };
  const g = window.__game;
  await window.__det.step(60);
  const out = [];
  for (const q of ['ultra', 'medium']) {
    g.settings.set('quality', q);
    // (until the change has been taken up and finished: Game.js pendingQuality, phases 0 to 4)
    const r = await window.__det.until(() => g.appliedQuality === q && !g.pendingQuality, 3000);
    out.push(q + ':' + (r.ok ? 'done' : 'NOT DONE') + ':' + (g.gfx.device ? g.gfx.device.stats.programs : g.gfx.renderer.info.programs).length);
    await window.__det.step(30);
  }
  return { ready: true, programs: out.join(' '), state: g.state };
};
const MENU = async () => {
  const up = await window.__review.up();
  const g = window.__game,
    ui = g.ui;
  await window.__det.step(60);
  const ids = Object.keys(ui.screens || {});
  const opened = [];
  for (const id of ids) {
    try {
      ui.open(id);
      opened.push(id);
    } catch (e) {
      opened.push(id + ' (' + String(e).slice(0, 60) + ')');
    }
    await window.__det.step(20);
  }
  return { ready: !!up.ready, screens: opened.join(' '), programs: (g.gfx.device ? g.gfx.device.stats.programs : g.gfx.renderer.info.programs).length };
};
const plan = [];
for (const t of TIERS) for (const c of CIRCUITS) plan.push({ label: t + '|' + c, hash: `track=${c}&q=${t}&autostart=race`, script: RACE_TOUR });
for (const s of SKIES) for (const c of CIRCUITS) plan.push({ label: 'sky:' + s + '|' + c, hash: `track=${c}&q=high&autostart=race&tod=${s}`, script: RACE_TOUR });
for (const c of CIRCUITS) plan.push({ label: 'flip|' + c, hash: `track=${c}&q=low&autostart=race`, script: FLIP });
plan.push({ label: 'menu', hash: `q=high`, script: MENU });

// ---- resumable: each run's counts are kept under the build's hash as it finishes
const buildHash = createHash('sha256').update(js).update(JSON.stringify(rows.map((x) => x.off))).digest('hex').slice(0, 16);
const CACHE = ROOT + '/tools/baseline/.shader-usage-partial.json';
let cache = {};
try {
  cache = JSON.parse(readFileSync(CACHE, 'utf8'));
} catch {}
if (cache.build !== buildHash) cache = { build: buildHash, runs: {} };
for (const p of plan) {
  if (only.length && !only.some((o) => p.label.startsWith(o))) continue;
  if (cache.runs[p.label]) {
    console.error(p.label, 'kept from before');
    continue;
  }
  const r = await run(p.hash, p.script);
  console.error(p.label, r.secs + ' s', JSON.stringify(r.info).slice(0, 160), r.errs.length ? r.errs : '');
  cache.runs[p.label] = r;
  writeFileSync(CACHE, JSON.stringify(cache));
}
srv.close();

// ---- the result per row
const R = cache.runs;
const out = { tiers: TIERS, circuits: CIRCUITS, skies: SKIES, when: new Date().toISOString(), unmapped, runs: {}, rows: [] };
for (const [k, r] of Object.entries(R)) out.runs[k] = { info: r.info, errs: r.errs, secs: r.secs };
const complete = plan.every((p) => R[p.label]);
rows.forEach((x, i) => {
  if (x.off == null) return;
  const used = {};
  for (const c of CIRCUITS) {
    const ts = TIERS.filter((t) => R[t + '|' + c] && R[t + '|' + c].counts[i] > 0);
    if (ts.length) used[c] = ts;
  }
  // (what the other runs reach beyond the tier runs of the same circuit)
  const extra = {};
  for (const [label, r] of Object.entries(R)) {
    if (TIERS.some((t) => label.startsWith(t + '|')) || !(r.counts[i] > 0)) continue;
    const [kind, c] = label.split('|');
    if (c ? used[c] : Object.keys(used).length) continue; // (the menu: named only for a row no circuit's run reaches)
    (extra[kind] = extra[kind] || []).push(c || '');
  }
  out.rows.push({ kind: x.kind, file: x.r.at.file, line: x.r.at.line, used, only: Object.entries(extra).map(([k, cs]) => k + (cs.filter(Boolean).length ? ' (' + cs.filter(Boolean).join(', ') + ')' : '')) });
});
out.complete = complete;
writeFileSync(ROOT + '/tools/baseline/shader-usage.json', JSON.stringify(out, null, 1));
const errsAll = Object.entries(R).filter(([, r]) => r.errs.length);
console.log(JSON.stringify({ complete, runs: Object.keys(R).length, of: plan.length, rows: out.rows.length, unmapped: unmapped.length, neverRan: out.rows.filter((r) => !Object.keys(r.used).length && !r.only.length).length, runsWithErrors: errsAll.map(([k]) => k) }));
execFileSync('node', [ROOT + '/tools/shader-inventory.mjs'], { stdio: 'inherit' });
