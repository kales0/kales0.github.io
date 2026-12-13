// The list of everything in tools/, by what it is for, written to tools/README.md from each script's own first line.
//   node tools/index.mjs          (run after adding a script; a script with no first-line description is reported)
import { readFileSync, readdirSync, writeFileSync, statSync } from 'node:fs';
const GROUPS = [
  ['Building the game', /^(build|registry|retire|circuits|thumbs|auto-yield|index)\.mjs$|^strip-methods\.py$/],
  ['Is anything broken? (run these before publishing)', /^(check|fingerprint|console-check|boot-check|errs)\.mjs$/],
  ['Tests: one behaviour each, pass or fail', /-test\.mjs$/],
  ['Audits: looking for a kind of fault across a whole circuit', /-audit\.mjs$|^(dead-code|menucar-check|taper)\.mjs$/],
  [
    'Measuring: time, frames, triangles, memory',
    /^(warm-cost|warm-steady|prepare-cost|frame-cost|boot-phases|boot-time|compare|tri-budget|fx-debug|gc-trace|where-cost|prop-cost)\.mjs$/,
  ],
  ['Pictures', /-shot\.mjs$|^(shot|tour)\.mjs$|\.sh$|^montage\.py$|^shore-find\.mjs$/],
  ['The road itself (no browser needed for most)', /^(closure|flex|export-track|feat|marks|prof|near|prop-near|route-gap|under-props|plan2)\.mjs$|^plan2\.py$/],
  ['Asking the running page something', /^eval\.mjs$/],
];
const files = readdirSync('tools').filter((f) => statSync('tools/' + f).isFile() && /\.(mjs|py|sh)$/.test(f)),
  out = [
    '# tools/',
    '',
    'Every script here says on its first line what it is for and how to run it. This list is made from those lines by `node tools/index.mjs`.',
    'All of them are run from the project folder, and all but the build need `dist/index.html` built first (`npm run build`).',
    '',
  ],
  placed = new Set(),
  bare = [];
for (const [title, re] of GROUPS) {
  const mine = files.filter((f) => re.test(f) && !placed.has(f));
  if (!mine.length) continue;
  out.push(`## ${title}`, '');
  for (const f of mine) {
    placed.add(f);
    const first = readFileSync('tools/' + f, 'utf8')
      .split('\n')
      .find((l) => !l.startsWith('#!'));
    const m = /^(?:\/\/|#)\s?(.*)$/.exec(first);
    if (!m || /^!/.test(m[1])) bare.push(f);
    out.push(`- \`${f}\`: ${m ? m[1].trim() : '(no description)'}`);
  }
  out.push('');
}
const loose = files.filter((f) => !placed.has(f));
if (loose.length) out.push('## Not yet sorted', '', ...loose.map((f) => `- \`${f}\``), '');
out.push(
  "Data kept beside them: `check-known.json` (findings that are by design, with why), `fingerprints/` (what each world is made of), `thumbs.json` (where each circuit's picture is taken from).",
  '',
);
writeFileSync('tools/README.md', out.join('\n'));
console.log(
  `tools/README.md: ${files.length} scripts in ${GROUPS.length} groups${loose.length ? '; not sorted: ' + loose.join(', ') : ''}${bare.length ? '; no description: ' + bare.join(', ') : ''}`,
);
