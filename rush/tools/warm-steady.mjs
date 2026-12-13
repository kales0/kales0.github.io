// The same measurement as warm-cost.mjs, three times over, because one run is not to be trusted: the machine pauses for its own
// reasons (the garbage collector, another process) and whichever step is running then looks long. A step that IS long is long
// every time. For each kind of step: its worst in each run, and the middle one of those, which is the figure to act on.
//   node tools/warm-steady.mjs [q] [limit ms, default 6] [runs, default 3]
import { execFileSync } from 'node:child_process';
const [, , q = 'high', lim = '6', runs = '3'] = process.argv;
const N = +runs,
  kinds = new Map();
let jobs = '';
for (let r = 0; r < N; r++) {
  const out = execFileSync('node', ['tools/warm-cost.mjs', q, '3'], { encoding: 'utf8', timeout: 400000 });
  for (const l of out.split('\n')) {
    const m = /^\s+(\d+) ms worst \((\w+)\)\s+×\s*(\d+)\s+(\d+) ms in all\s+(.*?)(\s+\[graphics card\])?$/.exec(l);
    if (m) {
      const e = kinds.get(m[5]) || { worst: Array(N).fill(0), where: [], gl: !!m[6] };
      e.worst[r] = +m[1];
      e.where.push(m[2]);
      kinds.set(m[5], e);
    }
    if (/^worker jobs:/.test(l)) jobs = l;
    if (/^(did not finish|[^n].*rror)/.test(l) && !/^no errors/.test(l)) console.log(`run ${r + 1}: ${l}`);
  }
}
const mid = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)],
  rows = [...kinds].map(([k, e]) => [k, mid(e.worst), e]).sort((a, b) => b[1] - a[1]);
console.log(`the longest single step of each kind, preparing 7 circuits at ${q}, in ${N} runs (middle run first; over ${lim} ms):`);
for (const [k, m, e] of rows) if (m > +lim) console.log(`  ${String(m).padStart(4)} ms   (${e.worst.join(', ')})   ${k}${e.gl ? '   [graphics card]' : ''}`);
const own = rows.filter(([, m, e]) => m > +lim && !e.gl);
console.log(`${own.length} kinds of the game's own work over ${lim} ms; the longest: ${own.length ? own[0][1] + ' ms (' + own[0][0] + ')' : 'none'}`);
console.log(jobs);
