// Take a circuit out of the game, with everything that only it used, in one go. Nothing is destroyed: files are MOVED to attic/<date>-<what>/
// (same paths as under the project), so putting one back is moving it back and building.
//   node tools/retire.mjs <circuit> [<circuit> …]   the circuit's file, its round in any cup, and then whatever is left with no user:
//                                                   its world, kit and show if no other circuit asks for them, and any source file nothing reaches
//   node tools/retire.mjs --orphans                 only that last part: shelve worlds, kits, shows and source files that nothing uses
//   add --dry to either to be told what would move, and move nothing
// (Deleting a circuit's file by hand and building is also fine: the game and the build cope. This is for clearing up after it.)
import { build } from 'esbuild';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { syncRegistry, layoutIds, worldFiles, circuitWorlds, circuitParts, partIds } from './registry.mjs';

const args = process.argv.slice(2),
  dry = args.includes('--dry'),
  orphansOnly = args.includes('--orphans'),
  ids = args.filter((a) => !a.startsWith('--'));
if (!orphansOnly && !ids.length) {
  console.log('usage: node tools/retire.mjs <circuit> [<circuit> …] | --orphans   [--dry]');
  process.exit(1);
}
const known = layoutIds();
for (const id of ids)
  if (!known.includes(id)) {
    console.log(`there is no circuit '${id}' (have: ${known.join(', ')})`);
    process.exit(1);
  }
const stamp = new Date().toISOString().slice(0, 10),
  attic = `attic/${stamp}-${orphansOnly ? 'orphans' : ids.join('+')}`,
  moved = [];
const gone = new Set(); // (a dry run moves nothing, so it has to remember what it would have moved)
const shelve = (file, why) => {
  if (gone.has(file) || !existsSync(file)) return;
  gone.add(file);
  moved.push(`${file}   (${why})`);
  if (dry) return;
  const to = `${attic}/${file}`;
  mkdirSync(dirname(to), { recursive: true });
  renameSync(file, to);
};
const there = (file) => existsSync(file) && !gone.has(file);

// 1. the circuits themselves, and their rounds in the cups
for (const id of ids) shelve(`src/track/layouts/${id}.js`, 'the circuit');
if (ids.length) {
  const p = 'src/track/cups.js',
    was = readFileSync(p, 'utf8');
  const now = was.replace(
    /tracks:\s*\[([^\]]*)\]/g,
    (m, list) =>
      'tracks: [' +
      list
        .split(',')
        .map((x) => x.trim())
        .filter((x) => x && !ids.includes(x.replace(/['"]/g, '')))
        .join(', ') +
      ']',
  );
  if (now !== was) {
    moved.push(`${p}   (rounds removed: ${ids.join(', ')})`);
    if (!dry) writeFileSync(p, now);
  }
}
// 2. whatever is left with no user, until nothing more turns up (a world goes, then the base it was grown from, then what only that used…)
const liveCircuits = () => Object.fromEntries(Object.entries(circuitWorlds()).filter(([c]) => there(`src/track/layouts/${c}.js`)));
for (let pass = 0; pass < 12; pass++) {
  const before = moved.length;
  if (!dry) syncRegistry();
  const want = liveCircuits(),
    usedWorlds = new Set(Object.values(want));
  for (const w of worldFiles()) if (!usedWorlds.has(w.id)) shelve(`src/world/scenery/${w.file}`, `world '${w.id}': no circuit asks for it`);
  const parts = Object.entries(circuitParts())
    .filter(([c]) => want[c] !== undefined)
    .map(([, p]) => p);
  for (const [kind, key] of [
    ['kits', 'kit'],
    ['shows', 'show'],
  ]) {
    const asked = new Set(parts.map((p) => p[key]).filter(Boolean));
    for (const id of partIds(kind)) if (!asked.has(id)) shelve(`src/world/${kind}/${id}.js`, `${key} '${id}': no circuit asks for it`);
  }
  // source files the game no longer reaches (bundling says which are reached; a dry run cannot rebuild, so it stops at what it can see)
  if (!dry) {
    syncRegistry();
    const r = await build({
      entryPoints: ['src/main.js'],
      bundle: true,
      write: false,
      outdir: 'dist/_x',
      metafile: true,
      logLevel: 'silent',
      format: 'esm',
    }) // (the game and its worker threads: both are the game)
      .catch((e) => {
        console.log('the game no longer builds after this: ' + ((e.errors || [])[0] || {}).text);
        process.exit(1);
      });
    const reached = new Set(Object.keys(r.metafile.inputs));
    const walk = (d) => {
      for (const f of readdirSync(d)) {
        const p = d + '/' + f;
        if (statSync(p).isDirectory()) walk(p);
        else if (f.endsWith('.js') && !f.startsWith('_') && !reached.has(p)) shelve(p, 'nothing uses it any more');
      }
    };
    walk('src');
  }
  if (moved.length === before) break;
}
console.log(moved.length ? (dry ? 'would move to ' : 'moved to ') + attic + ':\n  ' + moved.join('\n  ') : 'nothing to shelve');
if (dry) {
  if (moved.length) console.log('(a dry run cannot see the source files that would be left unused after these go: the real run finds them)');
  process.exit(0);
}
// 3. build, which also drops the pictures, findings and fingerprints kept for circuits that are gone
try {
  console.log(execFileSync('node', ['tools/build.mjs'], { encoding: 'utf8' }).trim());
} catch (e) {
  console.log((e.stdout || '') + (e.stderr || ''));
  process.exit(1);
}
console.log(
  `left: ${layoutIds().join(', ') || 'no circuits'}.  To put something back: move it from ${attic}/ to the same path here and build.  Now run: node tools/check.mjs quick`,
);
