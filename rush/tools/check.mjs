// ONE COMMAND THAT SAYS WHETHER ANYTHING IS BROKEN.   node tools/check.mjs [quick|full] [circuit …]
//   quick (default): build; then every circuit must come up with no errors and no scenery steps skipped.          (~3 min)
//   full:            the same, and for every circuit the road audit (nothing standing in the road) and the driving
//                    simulation (eight cars must get round).                                                        (~40 min)
// A finding that is known and accepted lives in tools/check-known.json; anything else fails the run (exit code 1).
// Run `quick` before every publish and `full` before anything that touched a road, the terrain or the physics.
import { spawnSync } from 'node:child_process';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
const [, , mode = 'quick', ...only] = process.argv;
const ids = only.length
  ? only
  : readdirSync('src/track/layouts')
      .filter((f) => f.endsWith('.js') && f !== 'index.js' && /\bworld:\s*'/.test(readFileSync('src/track/layouts/' + f, 'utf8')))
      .map((f) => f.slice(0, -3))
      .sort(); // (a circuit is a layout file that names its world)
const known = existsSync('tools/check-known.json') ? JSON.parse(readFileSync('tools/check-known.json', 'utf8')) : {};
const run = (args, ms = 600000) => {
  const r = spawnSync('node', args, { encoding: 'utf8', timeout: ms });
  return (r.stdout || '') + (r.stderr || '');
};
let openN = 0;
let bad = 0;
const fail = (m) => {
    bad++;
    console.log('  FAIL  ' + m);
  },
  t0 = Date.now();
{
  const o = run(['tools/build.mjs']);
  if (/BUILD FAILED/.test(o) || !existsSync('dist/index.html')) {
    console.log(o.trim());
    console.log('check: the build failed; nothing else was run');
    process.exit(1);
  }
  console.log('build   ' + o.trim().split('\n').pop());
}
for (const id of ids) {
  const o = run(['tools/errs.mjs', id], 240000),
    last = o.trim().split('\n').pop() || '',
    ready = /ready true/.test(o),
    errs = last
      .replace(/\s*\|?\s*ready true\s*$/, '')
      .replace(/warning UniformsUtils[^|]*\|?/g, '')
      .trim();
  if (!ready) fail(`${id}: did not come up${errs ? ': ' + errs.slice(0, 200) : ''}`);
  else if (errs) fail(`${id}: came up with errors: ${errs.slice(0, 300)}`);
  else console.log(`loads   ${id}`);
  if (mode !== 'full') continue;
  {
    const a = run(['tools/full-audit.mjs', id]),
      lines = a
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l && !/^x_/.test(l) && !new RegExp('^' + id + ':\\s*$').test(l) && / @ /.test(l));
    const unknown = lines.filter((l) => !(known[id] || []).some((k) => l.includes(k))),
      open = unknown.filter((l) => ((known._open || {})[id] || []).some((k) => l.includes(k))),
      fresh = unknown.filter((l) => !open.includes(l));
    if (fresh.length) fail(`${id}: in the road: ${fresh.join(' ; ').slice(0, 300)}`);
    else console.log(`road    ${id}${lines.length - open.length ? '  (' + (lines.length - open.length) + ' known)' : ''}`);
    for (const l of open) {
      openN++;
      console.log(`  OPEN  ${id}: ${l.slice(0, 110)}   (${((known._openWhy || {})[id] || 'a known defect, not fixed yet').slice(0, 140)})`);
    }
  }
  {
    const s = run(['tools/sim-test.mjs', id]),
      pass = (s.match(/PASS/g) || []).length,
      fl = (s.match(/FAIL/g) || []).length;
    if (fl || !pass) fail(`${id}: driving simulation ${pass} passed, ${fl} failed`);
    else console.log(`drives  ${id}  (${pass}/${pass})`);
  }
}
console.log(
  `check ${mode}: ${bad ? bad + ' FAILED' : 'all clear'}${openN ? ' (' + openN + ' known defect' + (openN === 1 ? '' : 's') + ' still open)' : ''}, ${ids.length} circuit${ids.length === 1 ? '' : 's'}, ${((Date.now() - t0) / 60000).toFixed(1)} min`,
);
process.exit(bad ? 1 : 0);
