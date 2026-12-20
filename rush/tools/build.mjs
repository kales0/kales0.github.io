// Bundles the game into a single self-contained HTML file (dist/index.html).
//   node tools/build.mjs                                     → dist/index.html, minified; its map is kept under maps/ by the build's name
//   node tools/build.mjs src/main.js dist/dev.html --dev     unminified (the entry and the output must both be given before --dev)
// A failure prints BUILD FAILED on the last line, removes the output and exits 1. It runs tools/registry.mjs first.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { readdirSync, statSync } from 'node:fs';
import { syncRegistry } from './registry.mjs';
import { threeUuid } from './esbuild-three-uuid.mjs';

// the circuits are whatever files are in src/track/layouts, the worlds whatever files in src/world/scenery export WORLD;
// what is kept per circuit elsewhere (pictures, accepted findings) is put in step with them here
const registry = syncRegistry();

const entry = process.argv[2] || 'src/main.js';
const out = process.argv[3] || 'dist/index.html';
const dev = process.argv.includes('--dev');
// A build that fails must not look like one that worked. It used to end in a stack trace whose last line was Node's version number,
// with yesterday's dist/index.html still sitting there: twice in one day a "fixed" build was looked at that was the old one.
// Now a failure says BUILD FAILED on the last line, the old output is removed, and the exit code is 1.
// Every build has a NAME (shown by the game beside anything that goes wrong in it: Game._fault), and the map from its one long
// line back to the source is kept under maps/ by that name: `node tools/where.mjs <name> <line>:<col>` says which line of which
// file a report from the owner's machine is about. (Kept out of dist/: the game does not need it and nor does anybody playing it.)
// DETERMINISM: THREE'S UUIDS: three's generateUUID draws from a stream of its own in det mode (tools/esbuild-three-uuid.mjs says why
// and how; the build FAILS if the rewrite did not happen exactly once in the file that holds it).
const uuid = threeUuid();
const BUILD = Math.floor(Date.now() / 1000).toString(36);
let result;
try {
  result = await build({
    entryPoints: [entry],
    bundle: true,
    format: 'iife',
    write: false,
    minify: !dev,
    target: 'es2022',
    legalComments: 'none',
    define: { __DEV__: String(dev), __BUILD__: JSON.stringify(BUILD) },
    sourcemap: 'external',
    outfile: 'game.js',
    logLevel: 'silent',
    metafile: true,
    plugins: [uuid.plugin],
  });
  uuid.check();
} catch (e) {
  rmSync(out, { force: true });
  for (const x of (e.errors || []).slice(0, 6))
    console.error(
      `${x.location ? `${x.location.file}:${x.location.line}:${x.location.column}: ` : ''}${x.text}${x.location ? `\n    ${x.location.lineText.trim().slice(0, 200)}` : ''}`,
    );
  if (!(e.errors || []).length) console.error(String((e && e.message) || e));
  console.error(`BUILD FAILED (${(e.errors || []).length || 1} error${(e.errors || []).length === 1 ? '' : 's'}): ${out} removed`);
  process.exit(1);
}
const outJs = result.outputFiles.find((f) => f.path.endsWith('.js')),
  outMap = result.outputFiles.find((f) => f.path.endsWith('.map'));
const js = outJs.text.replace(/\/\/# sourceMappingURL=.*\s*$/, '').replace(/<\/script/g, '<\\/script');
// (the worker threads run this same script: src/main.js says which it is, core/Jobs.js starts them from the page's own #game-src)
const css = readFileSync('src/ui/styles.css', 'utf8');
const html = readFileSync('src/ui/index.html', 'utf8')
  .replace('/*__CSS__*/', () => css)
  .replace('/*__JS__*/', () => js);
mkdirSync('dist', { recursive: true });
writeFileSync(out, html);
if (!dev && outMap) {
  // where the script starts in the page (a report gives a line and column of the PAGE)
  const before = html.slice(0, html.indexOf(js)).split('\n');
  mkdirSync('maps', { recursive: true });
  writeFileSync(
    'maps/' + BUILD + '.json',
    JSON.stringify({ build: BUILD, line0: before.length, col0: before[before.length - 1].length, map: JSON.parse(outMap.text) }),
  );
  const kept = readdirSync('maps').sort();
  for (const f of kept.slice(0, Math.max(0, kept.length - 12))) rmSync('maps/' + f); // (the last dozen builds)
}
// source files that nothing reaches any more (a deleted world's helpers, say): said here, shelved by `node tools/retire.mjs --orphans`
const reached = new Set(Object.keys(result.metafile.inputs)),
  unreached = [];
const walk = (d) => {
  for (const f of readdirSync(d)) {
    const p = d + '/' + f;
    if (statSync(p).isDirectory()) walk(p);
    else if (f.endsWith('.js') && !f.startsWith('_') && !reached.has(p)) unreached.push(p);
  }
};
walk('src');
for (const n of registry.notes) console.log('note: ' + n);
if (unreached.length) console.log('note: not used by anything (node tools/retire.mjs --orphans shelves them): ' + unreached.join(', '));
console.log(`${out}: ${(html.length / 1024).toFixed(0)} KB`);
