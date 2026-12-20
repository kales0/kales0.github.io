// The list of everything in tools/, by what it is for, written to tools/README.md from each script's own first comment lines.
//   node tools/index.mjs          (run after adding, renaming or retiring a script, or after changing a script's first lines)
// Every tool (.mjs, .js, .py, .sh) must be named in GROUPS below, must say in its first comment lines what it is for, and (unless it
// is a .js pasted into a page) must give its own command line there (`node tools/<name> …`). Anything missing is reported and the
// exit code is 1; a script in no group is listed under "Not yet sorted". Which tools need a built page is read from their code.
import { readFileSync, readdirSync, writeFileSync, statSync } from 'node:fs';

// One entry a group: its heading, one line under it, the scripts in the order they are listed.
const GROUPS = [
  [
    'Building the game',
    'The build, what the build is made from, and the tools that write source files.',
    ['build.mjs', 'registry.mjs', 'circuits.mjs', 'retire.mjs', 'thumbs.mjs', 'auto-yield.mjs', 'strip-methods.py', 'index.mjs'],
  ],
  [
    'Is anything broken? (run these before publishing)',
    'Does every circuit come up clean, and is each world still built of the same things?',
    ['check.mjs', 'errs.mjs', 'console-check.mjs', 'boot-check.mjs', 'fingerprint.mjs'],
  ],
  [
    'The render rebuild (docs/shared/render-architecture-plan.md)',
    'The reference it is checked against (deterministic loads), and the list of every shader hook and custom material with where each is used.',
    ['det-test.mjs', 'base-card.mjs', 'warm-card.mjs', 'loss-card.mjs', 'bench-card.mjs', 'cost-card.mjs', 'meter-card.mjs', 'shader-inventory.mjs', 'shader-usage-card.mjs', 'shader-usage.mjs', 'program-share.mjs', 'device-inventory.mjs'],
  ],
  [
    'Driving tests',
    'A car taken round the road: the physics alone, then the whole game with the shows running.',
    ['sim-test.mjs', 'lap-test.mjs', 'race-test.mjs', 'jump-test.mjs', 'drive-watch.mjs', 'hand-drive.mjs', 'show-stress.mjs'],
  ],
  [
    'When the game throws',
    'Reading a fault report, finding the kind of fault before it happens, and making the game fail on purpose.',
    ['where.mjs', 'tdz.mjs', 'fault-test.mjs', 'context-loss.mjs', 'quality-flip.mjs'],
  ],
  [
    'Menu, flow and platform tests: one behaviour each, pass or fail',
    'The screens, a cup from end to end, saves, worker threads, a sandboxed frame, Firefox.',
    [
      'cup-test.mjs',
      'cupwarm-test.mjs',
      'cupback-test.mjs',
      'course-test.mjs',
      'esc-test.mjs',
      'menu-test.mjs',
      'arrows-test.mjs',
      'click-test.mjs',
      'bind-test.mjs',
      'migrate-test.mjs',
      'menucar-check.mjs',
      'jobs-test.mjs',
      'props-test.mjs',
      'normals-test.mjs',
      'sandbox-test.mjs',
      'firefox-test.mjs',
    ],
  ],
  [
    'Audits: looking for a kind of fault across a whole circuit',
    'In the road, in the air, in the rock, in each other, inside out; and every prop measured or laid out to be judged.',
    [
      'full-audit.mjs',
      'ray-audit.mjs',
      'clip-audit.mjs',
      'float-audit.mjs',
      'float-band.mjs',
      'bury-audit.mjs',
      'pole-audit.mjs',
      'mains-probe.mjs',
      'awning-audit.mjs',
      'clash-audit.mjs',
      'motion-audit.mjs',
      'sky-audit.mjs',
      'see-through-audit.mjs',
      'see-through-audit.page.js',
      'terrain-audit.mjs',
      'inside-out.mjs',
      'zfight.mjs',
      'prop-census.mjs',
      'prop-sheet.mjs',
      'decal-audit.mjs',
      'dead-code.mjs',
      'taper.mjs',
      'flow-notes.mjs',
    ],
  ],
  [
    'Measuring cost: frames, triangles, loading, memory',
    "In the cloud only counts and ratios mean anything; frame times are taken on the owner's card (docs/shared/review-on-his-card.md).",
    [
      'frame-cost.mjs',
      'where-cost.mjs',
      'prop-cost.mjs',
      'tri-audit.mjs',
      'tri-budget.mjs',
      'compare.mjs',
      'fx-debug.mjs',
      'profile-lap.mjs',
      'script-series.mjs',
      'boot-time.mjs',
      'boot-phases.mjs',
      'prepare-cost.mjs',
      'warm-cost.mjs',
      'warm-steady.mjs',
      'gc-trace.mjs',
      'cup-shot.mjs',
    ],
  ],
  [
    'Pictures of a circuit',
    'Stills in the cloud. Time is frozen in a still: nothing here shows motion.',
    [
      'cam.mjs',
      'look-at.mjs',
      'free-shot.mjs',
      'freecam-shot.mjs',
      'tour.mjs',
      'show-shot.mjs',
      'route-shot.mjs',
      'high-shot.mjs',
      'shore-shot.mjs',
      'shore-find.mjs',
      'swell-shot.mjs',
      'react-shot.mjs',
      'wake-shot.mjs',
      'prop-shot.mjs',
      'beast-shot.mjs',
      'mover-shot.mjs',
      'chase-shot.mjs',
      'titan-shot.mjs',
      'puff-shot.mjs',
      'shot.mjs',
      'drive.sh',
      'views.sh',
      'montage.py',
    ],
  ],
  ['The sky', 'Stills of it, what its clouds cost, and how much of it they cover.', ['sky-shot.mjs', 'sky-cost.mjs', 'cloud-cover.mjs']],
  [
    'Pictures of the menus and screens',
    'The screens round a race, the garage, the cups, the cars, and every menu on a phone and a tablet.',
    ['ui-shot.mjs', 'menu-shot.mjs', 'garage-shot.mjs', 'garage-look.mjs', 'garage-time.mjs', 'cup2-shot.mjs', 'standings-shot.mjs', 'cars-shot.mjs', 'font-shot.mjs', 'device-shot.mjs'],
  ],
  [
    'The road itself',
    'Closing a layout, sizing a route, and what stands near the road.',
    [
      'export-track.mjs',
      'closure.mjs',
      'flex.mjs',
      'feat.mjs',
      'marks.mjs',
      'prof.mjs',
      'plan2.mjs',
      'plan2.py',
      'plan-shot.mjs',
      'open-shot.mjs',
      'route-gap.mjs',
      'near.mjs',
      'prop-near.mjs',
      'under-props.mjs',
    ],
  ],
  [
    'Sound (nothing here hears)',
    'Levels and counts measured in the page or made in node.',
    ['audio-test.mjs', 'lava-takes.mjs', 'lava-heard.mjs', 'lava-level.mjs', 'lava-sound-test.mjs'],
  ],
  ['Asking a running page something', "One in the cloud, one pasted into a page on the owner's PC.", ['eval.mjs', 'gpu-review.js']],
];

const DIR = 'tools',
  ME = 'index.mjs',
  IS_TOOL = /\.(mjs|js|py|sh)$/,
  PAGE = 'dist/index.html',
  DEV = 'dist/dev.html',
  esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
  tidy = (s) => s.replace(/\s+/g, ' ').trim();
const files = readdirSync(DIR)
  .filter((f) => statSync(DIR + '/' + f).isFile() && IS_TOOL.test(f))
  .sort();
const src = Object.fromEntries(files.map((f) => [f, readFileSync(DIR + '/' + f, 'utf8')]));

/** A script's leading comment lines, without their marker (a `#!` line first is passed over). */
function header(text) {
  const lines = text.split('\n'),
    out = [];
  for (let i = lines[0].startsWith('#!') ? 1 : 0; i < lines.length; i++) {
    const m = /^(?:\/\/|#)(.*)$/.exec(lines[i]);
    if (!m) break;
    out.push(m[1]);
  }
  return out;
}
/** Where a script's own command line starts and ends in one comment line, or null: { before, cmd, after }. */
function usage(line, name) {
  const own = esc('tools/' + name),
    m =
      new RegExp("`?(?:(?:[A-Z][A-Z0-9_]*=\\S+|xvfb-run(?:\\s+-\\w+|\\s+'[^']*')*)\\s+)*(?:node|python3|bash)\\s+" + own + '(?![\\w.-])').exec(line) ||
      new RegExp(own + '(?![\\w.-])').exec(line);
  if (!m) return null;
  const rest = line.slice(m.index);
  let end = rest.length;
  if (rest[0] === '`') end = rest.indexOf('`', 1) + 1 || rest.length;
  else
    for (const re of [/\s+→/, /\s{2,}(?=[a-z(])/, /\s{3,}/, /(?<!\.)\.(?=\s+[A-Z(`]|\s*$)/]) {
      const k = re.exec(rest);
      if (k && k.index < end) end = k.index;
    }
  let cmd = rest.slice(0, end).replace(/^`|`$/g, '');
  // (a command quoted inside brackets: "(node tools/x.mjs)" ends at the bracket that was opened before it)
  for (let i = 0, depth = 0; i < cmd.length; i++) {
    if (cmd[i] === '(') depth++;
    else if (cmd[i] === ')' && --depth < 0) {
      end -= cmd.length - i;
      cmd = cmd.slice(0, i);
      break;
    }
  }
  return { before: line.slice(0, m.index), cmd: tidy(cmd), after: rest.slice(end).replace(/^`/, '') };
}
/** The first sentence of some prose, and the next ones too while what has been taken is shorter than 60 letters (a title in capitals). */
function lead(prose) {
  // (a remark in brackets that quotes the owner stays in the script: the index describes, it does not quote him)
  const p = tidy(prose.replace(/\s*\((?:[^()]|\([^()]*\))*\)/g, (b) => (/owner/i.test(b) && /["“]/.test(b) ? '' : b))),
    re = /[.?!]["')]*(?=\s+[A-Z("`]|\s*$)/g;
  let m,
    end = p.length;
  while ((m = re.exec(p))) {
    end = m.index + m[0].length;
    if (end >= 60) break;
  }
  return p.slice(0, end);
}
/** What the index says of one script, from its header: { text, ran } (ran: did the header give its command line). */
function describe(name) {
  const H = header(src[name]);
  if (!H.length || !tidy(H[0])) return { text: '(no description)', ran: false, bare: true };
  const code = (c) => '`' + c + '`',
    first = usage(H[0], name);
  // the usual case: the first line says what it is for and how it is run. It is given whole, the command marked as code.
  if (first) return { text: tidy(`${first.before} ${code(first.cmd)} ${first.after}`).replace(/` (?=[.,;:](\s|$))/g, '`'), ran: true };
  // otherwise: the opening sentence of the header, then every command line the header gives
  const prose = [],
    cmds = [];
  let open = true;
  for (const line of H) {
    const u = usage(line, name),
      row = /^\s{3,}\S/.test(line); // (a line set in from the rest is a row of usage, not a sentence)
    if (open) {
      if (u) prose.push(u.before);
      else if (!row) prose.push(line);
      if (u || row) open = false;
    }
    if (!u) continue;
    // a row of usage keeps only where its output goes; a command in the middle of a sentence keeps the rest of that line
    const out = /^\s*→/.test(u.after),
      tail = row ? (out ? tidy(u.after).split(/[.;,:](?:\s|$)/)[0] : '') : tidy(u.after);
    cmds.push(code(u.cmd) + (tail ? ' ' + tail : ''));
  }
  const what = lead(prose.join(' '));
  return { text: what + (cmds.length ? (/:$/.test(what) ? ' ' : ' Run: ') + cmds.join(' or ') : ''), ran: cmds.length > 0 };
}

// ── which tools open the built page (read from the code, comments left out, and followed through the tools a tool runs) ──────
// (this file's own code is full of the words it looks for in the others, so it is not read: it opens no page and runs no tool)
const codeOf = (f) =>
  (f === ME ? '' : src[f])
    .split('\n')
    .filter((l) => !/^\s*(\/\/|#)/.test(l))
    .map((l) => l.replace(/\s\/\/\s.*$/, ''))
    .join('\n');
const runs = (f) => files.filter((g) => g !== f && new RegExp('(?:[\'"`]|node\\s+|python3\\s+)tools/' + esc(g) + '(?![\\w.-])').test(codeOf(f)));
const builds = (f) => /\[\s*'tools\/build\.mjs'/.test(codeOf(f)); // (handed to node as a command of its own)
const opensPage = (f, seen = new Set()) => {
  if (seen.has(f)) return false;
  seen.add(f);
  return codeOf(f).includes(PAGE) || /src="index\.html/.test(codeOf(f)) || runs(f).some((g) => g !== 'build.mjs' && opensPage(g, seen));
};
const browser = (f) => /from 'playwright'|from 'puppeteer/.test(codeOf(f)),
  self = files.filter(builds), // (they run the build themselves)
  page = files.filter((f) => !builds(f) && opensPage(f)),
  given = files.filter((f) => !page.includes(f) && !builds(f) && browser(f) && /\.goto\(/.test(codeOf(f))), // (a page named on the command line)
  draw = files.filter((f) => !page.includes(f) && !builds(f) && browser(f) && !given.includes(f)), // (Chrome as a drawing board only)
  free = files.filter((f) => ![page, self, given, draw].some((a) => a.includes(f))),
  dev = files.filter((f) => !builds(f) && codeOf(f).includes(DEV)),
  pil = files.filter((f) => /from PIL import/.test(codeOf(f))),
  maps = files.filter((f) => f !== 'build.mjs' && /['"`]maps['"`/]/.test(codeOf(f))),
  pasted = files.filter((f) => f.endsWith('.js')),
  list = (a) => a.map((f) => '`' + f + '`').join(', ');

// ── the file ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const out = [
    '# tools/',
    '',
    "GENERATED by `node tools/index.mjs` from the first comment lines of each script. Do not edit this file: correct the script's own",
    'first lines (or `GROUPS` in `tools/index.mjs`) and run it again. What the tools have found, their traps, and how much to check',
    'for a change are in `docs/shared/tools-and-testing.md` and `docs/05-working-method.md`.',
    '',
    `${files.length} scripts, run from the project folder after \`npm install\`` +
      (pasted.length ? ` (${list(pasted)} is not run: it is pasted into a page)` : '') +
      '. WHAT EACH NEEDS BEFORE IT CAN RUN, as its code has it:',
    '',
    `- ${page.length} OPEN THE BUILT GAME, \`${PAGE}\`, in headless Chrome with a software renderer (\`firefox-test.mjs\`: in Firefox):`,
    '  build first with `node tools/build.mjs`. That is every script not named in the lines below.',
    `- ${self.length} RUN THE BUILD THEMSELVES: ${list(self)}.`,
    ...(given.length ? [`- ${given.length} OPEN${given.length === 1 ? 'S' : ''} THE BUILDS NAMED ON THE COMMAND LINE: ${list(given)}.`] : []),
    ...(draw.length ? [`- ${draw.length} BUILD THE ROAD IN NODE AND USE CHROME ONLY TO DRAW THE PICTURE (no built page): ${list(draw)}.`] : []),
    `- ${free.length} NEED NO BROWSER AND NO BUILT PAGE: ${list(free)}.`,
    ...(dev.length
      ? [`- WANTS THE UNMINIFIED BUILD \`${DEV}\` AS WELL when asked to profile (\`node tools/build.mjs src/main.js ${DEV} --dev\`): ${list(dev)}.`]
      : []),
    ...(maps.length
      ? [`- READ THE MAPS A BUILD LEAVES IN \`maps/\` (a position is only right against the map of the build it came from): ${list(maps)}.`]
      : []),
    ...(pil.length ? [`- NEED PYTHON WITH PILLOW: ${list(pil)}.`] : []),
    '',
    'Run one heavy browser job at a time (`flock /tmp/cloud.lock node tools/…`). Pictures and reports go to `dist/` or `review/`.',
    '',
  ],
  placed = new Set(),
  bare = [],
  norun = [],
  gone = [];
const entry = (f) => {
  const d = describe(f);
  if (d.bare) bare.push(f);
  else if (!d.ran && !f.endsWith('.js')) norun.push(f);
  return `- \`${f}\`: ${d.text}`;
};
for (const [title, note, names] of GROUPS) {
  const mine = names.filter((f) => (files.includes(f) ? !placed.has(f) : (gone.push(f), false)));
  if (!mine.length) continue;
  out.push(`## ${title}`, '', note, '');
  for (const f of mine) {
    placed.add(f);
    out.push(entry(f));
  }
  out.push('');
}
const loose = files.filter((f) => !placed.has(f));
if (loose.length)
  out.push('## Not yet sorted', '', 'In `tools/` and in no group of `GROUPS` in `tools/index.mjs`: put each in one.', '', ...loose.map(entry), '');
const DATA = {
  'check-known.json': 'the road-audit findings that are by design, by circuit, with why (read by `check.mjs`)',
  'fingerprints/': 'what each world is made of, one file a circuit (`fingerprint.mjs`)',
  'baseline/': 'the render rebuild\'s reference record (README: build, pictures, noise floor, frame cost) and the shader inventory and usage data (`shader-inventory.mjs`, `shader-usage.mjs`)',
  'thumbs.json': "where each circuit's course picture is taken, and what it is of (`thumbs.mjs`)",
};
const data = readdirSync(DIR)
    .filter((f) => f !== 'README.md' && !files.includes(f))
    .sort()
    .map((f) => f + (statSync(DIR + '/' + f).isDirectory() ? '/' : '')),
  unsaid = data.filter((f) => !DATA[f]);
out.push('## Data kept beside them', '', ...data.map((f) => `- \`${f}\`: ${DATA[f] || '(not described in tools/index.mjs)'}`), '');
writeFileSync(DIR + '/README.md', out.join('\n'));
const faults = [
  loose.length && 'in no group: ' + loose.join(', '),
  gone.length && 'named in GROUPS but not in tools/: ' + gone.join(', '),
  bare.length && 'no description on its first comment line: ' + bare.join(', '),
  norun.length && 'no command line of its own in its first comment lines: ' + norun.join(', '),
  unsaid.length && 'a file beside the tools that DATA does not describe: ' + unsaid.join(', '),
].filter(Boolean);
console.log(
  `tools/README.md: ${files.length} scripts in ${GROUPS.length} groups (${page.length} open the built page, ${files.length - page.length} do not)` +
    faults.map((x) => '\n  FIX: ' + x).join(''),
);
process.exit(faults.length ? 1 : 0);
