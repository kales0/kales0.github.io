// DO TWO MATERIALS WITH DIFFERENT SHADER HOOKS SHARE ONE COMPILED PROGRAM? (19 December; found while listing program cache
// keys for the shader inventory.) three reuses a compiled program for every material whose program key is the same, and the
// key of a hooked material is its `customProgramCacheKey()` (by default the hook function's text). If two materials get the
// same key but their hooks write different shaders, one of them is drawn with the other's shader: a wrong picture, silently.
//   node tools/program-share.mjs [quality] [circuits…]      headless (default high, all 8 circuits; software rendering, slow)
//   node tools/program-share.mjs card                       writes agents/builds/share-runner.html: in the owner's Chrome it
//                                                           checks every circuit at every tier, then the menu at low and high
//                                                           with every screen opened (the garage's and the trophy room's
//                                                           renderers drawing), loading agents/builds/det.html in a frame
// Each material is looked up in the renderer of the scene it was found in (the race's, the garage's, the trophy room's); a
// hooked material with no program there was not drawn in that run, and is counted (`notDrawn`), not checked.
// THE TEST SHADER holds every three chunk's #include and EVERY LITERAL PATTERN any `.replace` in the source looks for (and
// those given as a constant's name), so two hooks that differ only in an anchor of their own still write different text.
// Patterns given as a regex (5) or built at run time are not in it: a hook that differs only there is not told apart.
// For each circuit: load into a race in deterministic mode, tour the lap so everything is built, then for every material in
// the scene that has a hook, run its hook on the same test shader (every three chunk's #include, and the lines hooks look for)
// and hash what comes out. Materials are grouped by the program the renderer actually gave them; a group whose hooks write
// different text is a FAULT, listed with each material's name, type and key. Software rendering; about 2 minutes a circuit.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';

const args = process.argv.slice(2);
const q = args[0] && ['low', 'medium', 'high', 'ultra'].includes(args[0]) ? args.shift() : 'high';
const circuits = args.length && args[0] !== 'card' ? args : ['solstice', 'frostbite', 'cinder', 'starfall', 'rapids', 'wake', 'deeps', 'dreadnought'];
const html = readFileSync('dist/index.html');
const srv = createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/html' });
  res.end(html);
}).listen(0);
const port = srv.address().port;

// every literal pattern a `.replace` looks for, in the whole source (and constants named as the pattern)
import * as acorn from 'acorn';
import * as walk from 'acorn-walk';
import { readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
const ANCHORS = (() => {
  const files = [];
  (function l(d) {
    for (const n of readdirSync(d)) {
      const p = join(d, n);
      statSync(p).isDirectory() ? l(p) : n.endsWith('.js') && files.push(p);
    }
  })('src');
  const pats = new Set();
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module' });
    const consts = new Map();
    walk.full(ast, (n) => {
      if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && n.init && n.init.type === 'Literal' && typeof n.init.value === 'string') consts.set(n.id.name, n.init.value);
      if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && n.init && n.init.type === 'TemplateLiteral' && !n.init.expressions.length) consts.set(n.id.name, n.init.quasis[0].value.cooked);
    });
    walk.full(ast, (n) => {
      if (n.type !== 'CallExpression' || n.callee.type !== 'MemberExpression' || !/^replace(All)?$/.test(n.callee.property.name || '') || !n.arguments[0]) return;
      const a = n.arguments[0];
      if (a.type === 'Literal' && typeof a.value === 'string') pats.add(a.value);
      else if (a.type === 'TemplateLiteral' && !a.expressions.length) pats.add(a.quasis[0].value.cooked);
      else if (a.type === 'Identifier' && consts.has(a.name)) pats.add(consts.get(a.name));
    });
  }
  return [...pats];
})();

const PROBE = async () => {
  const up = await window.__review.up();
  if (!up.ready) return { err: 'not ready', up };
  const g = window.__game,
    r = g.gfx.renderer,
    L = g.track.length;
  if (g.state === 'race')
    for (let k = 0; k < 12; k++) {
      g.debugTeleport(((k + 0.5) / 12) * L, 70, 0, '');
      await window.__det.step(4);
    }
  else {
    // (the menu: every screen opened in turn, so the garage's and the trophy room's renderers draw what they draw)
    for (const id of Object.keys(g.ui.screens || {})) {
      try {
        g.ui.open(id);
      } catch {}
      await window.__det.step(30);
    }
    g.ui.open('garage');
    await window.__det.step(60);
  }
  // the test shader: every chunk three has, as an include, and the plain lines hooks look for
  const CHUNKS = ['common', 'begin_vertex', 'beginnormal_vertex', 'project_vertex', 'uv_vertex', 'color_vertex', 'fog_vertex', 'fog_pars_vertex', 'color_fragment', 'map_fragment', 'alphamap_fragment', 'roughnessmap_fragment', 'metalnessmap_fragment', 'normal_fragment_begin', 'normal_fragment_maps', 'emissivemap_fragment', 'lights_physical_fragment', 'lights_fragment_begin', 'lights_fragment_maps', 'lights_fragment_end', 'fog_fragment', 'fog_pars_fragment', 'tonemapping_fragment', 'colorspace_fragment', 'output_fragment', 'opaque_fragment', 'dithering_fragment', 'shadowmap_pars_fragment', 'shadowmask_pars_fragment', 'lights_pars_begin'];
  const base = CHUNKS.map((c) => '#include <' + c + '>').join('\n') + '\n' + (window.__anchors || []).join('\n') + '\nvoid main() {\ngl_Position = p.xyww;\n}\n';
  const hash = (s) => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return (h >>> 0).toString(16);
  };
  // (each scene with the renderer that draws it: a material's program is looked up in that renderer)
  const mats = new Map(); // material → renderer
  const scenes = [
    [g.gfx.scene, g.gfx.renderer, 'race'],
    [g.ui && g.ui.garageStage && g.ui.garageStage.scene, g.ui && g.ui.garageStage && g.ui.garageStage.renderer, 'garage'],
    [g.ui && g.ui.trophies && g.ui.trophies.scene, g.ui && g.ui.trophies && g.ui.trophies.renderer, 'trophy'],
  ].filter((x) => x[0] && x[1]);
  for (const [sc, rr] of scenes)
    sc.traverse((o) => {
      const ms = Array.isArray(o.material) ? [...o.material] : o.material ? [o.material] : []; // (a copy: the probe changes nothing in the scene)
      if (o.customDepthMaterial) ms.push(o.customDepthMaterial);
      if (o.customDistanceMaterial) ms.push(o.customDistanceMaterial);
      for (const m of ms) if (!mats.has(m)) mats.set(m, rr);
    });
  const groups = new Map();
  let hooked = 0,
    errs = 0,
    notDrawn = 0;
  for (const [m, rr] of mats) {
    const hook = m.onBeforeCompile;
    if (!hook || hook.toString() === 'onBeforeCompile() {}' || /^\(\)\s*=>\s*\{\s*\}$/.test(hook.toString())) continue;
    const p = rr.properties.get(m);
    const prog = p && p.currentProgram;
    if (!prog) {
      notDrawn++; // (hooked, but no program yet in its renderer: not drawn in this run; counted, not checked)
      continue;
    }
    hooked++;
    const sh = { vertexShader: base, fragmentShader: base, uniforms: {}, defines: {} };
    let out;
    try {
      hook.call(m, sh, r);
      out = hash(sh.vertexShader + '\n//--\n' + sh.fragmentShader + '\n//--\n' + Object.keys(sh.uniforms).sort().join(','));
    } catch (e) {
      errs++;
      out = 'threw: ' + String(e).slice(0, 60);
    }
    const key = (rr === r ? 'race:' : rr === (g.ui.garageStage && g.ui.garageStage.renderer) ? 'garage:' : 'trophy:') + (prog.cacheKey ? hash(prog.cacheKey) : String(prog.id));
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ name: m.name || '', type: m.type, uuid: m.uuid.slice(0, 8), key: (m.customProgramCacheKey && m.customProgramCacheKey.toString().slice(0, 80)) || '', keyNow: (() => { try { return String(m.customProgramCacheKey()).slice(0, 60); } catch { return '?'; } })(), out });
  }
  const faults = [];
  for (const [k, list] of groups) {
    const outs = new Set(list.map((x) => x.out));
    if (outs.size > 1) faults.push({ program: k, materials: list.length, distinct: outs.size, list: list.slice(0, 8) });
  }
  return { materials: mats.size, hooked, notDrawn, programs: groups.size, hookErrors: errs, faults, scenes: scenes.map((x) => x[2]).join('+') };
};

if (process.argv[2] === 'card') {
  // the probe runs in each frame's window: the frame's own `window` is the probe's `window`
  const runs = [];
  for (const t of ['low', 'medium', 'high', 'ultra']) for (const c of ['solstice', 'frostbite', 'cinder', 'starfall', 'rapids', 'wake', 'deeps', 'dreadnought']) runs.push({ label: t + '|' + c, hash: `track=${c}&q=${t}&autostart=race` });
  for (const t of ['low', 'high']) runs.push({ label: 'menu|' + t, hash: `q=${t}` });
  const page = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Program sharing runner</title><style>body{font:14px system-ui;background:#111;color:#ddd;margin:12px}iframe{width:640px;height:360px;border:1px solid #333}#log{white-space:pre;font:12px ui-monospace,monospace}</style></head><body><div id="state">starting</div><iframe id="f"></iframe><div id="log"></div><script>
const RUNS = ${JSON.stringify(runs)};
const ANCHORS = ${JSON.stringify(ANCHORS)};
const PROBE_SRC = ${JSON.stringify('(' + PROBE.toString() + ')')};
window.__share = {};
const waitFor = (test, ms = 300000) => new Promise((res, rej) => { const t0 = Date.now(); const k = setInterval(() => { let v = false; try { v = test(); } catch {} if (v) { clearInterval(k); res(v); } else if (Date.now() - t0 > ms) { clearInterval(k); rej(new Error('timed out')); } }, 200); });
(async () => {
  const f = document.getElementById('f');
  for (const r of RUNS) {
    document.getElementById('state').textContent = 'running ' + r.label;
    f.src = 'det.html?r=' + Date.now() + '#' + r.hash + '&nodr&det=1';
    let out;
    try {
      await waitFor(() => f.contentWindow && f.contentWindow.__review && f.contentWindow.__det);
      f.contentWindow.__anchors = ANCHORS;
      out = await f.contentWindow.eval(PROBE_SRC)();
    } catch (e) { out = { err: String(e).slice(0, 200) }; }
    window.__share[r.label] = { materials: out.materials, hooked: out.hooked, notDrawn: out.notDrawn, programs: out.programs, hookErrors: out.hookErrors, faults: (out.faults || []).length, faultList: out.faults, scenes: out.scenes, err: out.err };
    document.getElementById('log').textContent += r.label + ' ' + JSON.stringify(window.__share[r.label]).slice(0, 200) + '\\n';
    f.src = 'about:blank';
    await new Promise((res) => setTimeout(res, 500));
  }
  window.__shareDone = true;
  document.getElementById('state').textContent = 'DONE ' + Object.keys(window.__share).length;
})();
<\/script></body></html>`;
  mkdirSync('agents/builds', { recursive: true });
  writeFileSync('agents/builds/share-runner.html', page);
  console.log(JSON.stringify({ runs: runs.length, anchors: ANCHORS.length }));
  process.exit(0);
}
let bad = 0;
for (const c of circuits) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await page.addInitScript((a) => (window.__anchors = a), ANCHORS);
  await page.goto(`http://localhost:${port}/#track=${c}&q=${q}&autostart=race&nodr&det=1&detsize=320x180`);
  await page.waitForFunction(() => window.__review && window.__det, null, { timeout: 300000 });
  const r = await page.evaluate(PROBE);
  await browser.close();
  if (r.faults && r.faults.length) bad++;
  console.log(JSON.stringify({ circuit: c, q, ...r, pageErrors: errs }));
}
srv.close();
process.exit(bad ? 1 : 0);
