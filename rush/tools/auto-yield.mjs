// Give build steps their time checks (src/core/Slice.js says what they are and why). A build step is a generator; anything it does
// between two yields holds the thread, and behind a menu that is a dropped frame. Nobody writes the checks by hand: this puts them in.
//
//   node tools/auto-yield.mjs [--dry] <file or folder> …
//       In every generator that is a build step (it has a bare `yield;`, a `yield*` or a check already), each of its own loops, and
//       each loop directly inside one of those, is given   if (spent(SL[k])) yield;   as its first statement, k being the next free
//       count in the file's `const SL = slots(n)` (added, or made longer). Loops inside a function within the step are left alone (a yield cannot be there), as are loops nested
//       deeper than that, and any loop that has its check already. A loop written without braces is given them.
//
//   node tools/auto-yield.mjs [--dry] --between <file> <function or method name> … | --all
//       For a step that is one long run of statements rather than a loop (a statue built part by part): makes each named function a
//       generator if it is not one, and puts   if (spent()) yield;   between its own top-level statements. `--all`: every function in
//       the file that is a generator already. Whoever calls a function that has just become a generator must now `yield*` it: every
//       call found in the source is listed, to be put right by hand.
//
// Results cannot change: a yield only hands the thread back. After either: `npm run format`, then `node tools/fingerprint.mjs`.
import { parse } from 'acorn';
import { ancestor } from 'acorn-walk';
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { relative, dirname } from 'node:path';
const args = process.argv.slice(2).filter((a) => a !== '--dry'),
  dry = process.argv.includes('--dry');
const LOOPS = new Set(['ForStatement', 'ForOfStatement', 'ForInStatement', 'WhileStatement', 'DoWhileStatement']),
  FUNCS = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression']);
const text = (src, n) => src.slice(n.start, n.end),
  isCheck = (src, n) => n && n.type === 'IfStatement' && /^spent\(/.test(text(src, n.test)),
  apply = (src, ins) => {
    for (const [at, t] of ins.sort((a, b) => b[0] - a[0] || b[2] - a[2])) src = src.slice(0, at) + t + src.slice(at);
    return src;
  },
  /** `import { spent } from '…/core/Slice.js'` (and `slots`, for a file with loops), if the file has not got it. */
  withImport = (file, src, also) => {
    const m = /import \{([^}]*)\} from '([./]*core\/Slice\.js)';/.exec(src),
      want = ['spent', also].filter(Boolean);
    if (m) {
      const got = m[1].split(',').map((x) => x.trim()),
        all = [...new Set([...got, ...want])];
      return all.length === got.length ? src : src.replace(m[0], `import { ${all.join(', ')} } from '${m[2]}';`);
    }
    let rel = relative(dirname(file), 'src/core/Slice.js');
    if (!rel.startsWith('.')) rel = './' + rel;
    const at = src.search(/^import /m),
      line = `import { ${want.join(', ')} } from '${rel}';\n`;
    return at >= 0 ? src.slice(0, at) + line + src.slice(at) : line + src;
  };

if (args[0] === '--between') {
  const file = args[1],
    names = new Set(args.slice(2)),
    every = names.has('--all'),
    src = readFileSync(file, 'utf8'),
    ast = parse(src, { ecmaVersion: 'latest', sourceType: 'module' }),
    ins = [],
    became = [];
  const doFn = (fn, name, starAt) => {
    if (fn.type === 'ArrowFunctionExpression' || fn.body.type !== 'BlockStatement') return console.log(`${name}: an arrow function cannot yield; left alone`);
    const body = fn.body.body;
    if (!fn.generator) {
      ins.push([starAt, '*', 0]);
      became.push(name);
    }
    let n = 0;
    for (let i = 1; i < body.length; i++) {
      const prev = body[i - 1],
        cur = body[i];
      if (
        isCheck(src, prev) ||
        isCheck(src, cur) ||
        (prev.type === 'ExpressionStatement' && prev.expression.type === 'YieldExpression' && !prev.expression.delegate)
      )
        continue;
      if (!/[(]/.test(text(src, prev))) continue; // (nothing was called or made since the last time it could have asked)
      if (cur.type === 'FunctionDeclaration') continue;
      ins.push([cur.start, 'if (spent()) yield;\n', 0]);
      n++;
    }
    if (n || !fn.generator) console.log(`${file}: ${name}: asks between its statements at ${n} places${fn.generator ? '' : ' (and it is a generator now)'}`);
  };
  ancestor(ast, {
    MethodDefinition(n) {
      if (n.key.type === 'Identifier' && (names.has(n.key.name) || (every && n.value.generator)) && n.kind === 'method') doFn(n.value, n.key.name, n.key.start);
    },
    FunctionDeclaration(n) {
      if (n.id && (names.has(n.id.name) || (every && n.generator))) doFn(n, n.id.name, n.id.start);
    },
  });
  if (!dry && ins.length) writeFileSync(file, withImport(file, apply(src, ins)));
  if (became.length) {
    const all = [];
    const walk = (p) => {
      if (statSync(p).isDirectory()) for (const f of readdirSync(p)) walk(p + '/' + f);
      else if (p.endsWith('.js')) all.push(p);
    };
    walk('src');
    for (const f of all)
      readFileSync(f, 'utf8')
        .split('\n')
        .forEach((l, i) => {
          for (const nm of became)
            if (new RegExp(`(?<![*\\w])${nm}\\(`).test(l) && !new RegExp(`yield\\* ?[\\w.]*${nm}\\(|function\\* ?${nm}\\(|^\\s*\\*${nm}\\(`).test(l))
              console.log(`   call to check: ${f}:${i + 1}: ${l.trim().slice(0, 110)}`);
        });
  }
  process.exit(0);
}

const files = [];
const walk = (p) => {
  if (statSync(p).isDirectory()) for (const f of readdirSync(p)) walk(p + '/' + f);
  else if (p.endsWith('.js') && !p.endsWith('/index.js')) files.push(p);
};
for (const a of args) walk(a);
let total = 0;
for (const file of files) {
  const src = readFileSync(file, 'utf8');
  let ast;
  try {
    ast = parse(src, { ecmaVersion: 'latest', sourceType: 'module' });
  } catch (e) {
    console.log(`${file}: not parsed (${e.message})`);
    continue;
  }
  // which generators are build steps: they yield nothing (bare), hand on to another (yield*), or ask the time already
  const step = new Set();
  ancestor(ast, {
    YieldExpression(n, _s, anc) {
      const fn = [...anc].reverse().find((a) => FUNCS.has(a.type));
      if (fn && fn.generator && (n.delegate || !n.argument)) step.add(fn);
    },
  });
  // (each loop gets the next count in the file's `const SL = slots(n)`, which is made, or made longer, below)
  const had = /const SL = slots\((\d+)\)/.exec(src);
  let next = had ? +had[1] : 0;
  const ins = [];
  let n = 0;
  const loop = (nd, _s, anc) => {
    const chain = [...anc].reverse(), // [loop, parent, …]
      fi = chain.findIndex((a) => FUNCS.has(a.type)),
      fn = chain[fi];
    if (!fn || !step.has(fn) || nd.body.type === 'EmptyStatement') return;
    if (chain.slice(1, fi).filter((a) => LOOPS.has(a.type)).length > 1) return;
    if (nd.body.type !== 'BlockStatement') {
      // (a loop written without braces, `for (…) one(thing);`: it is given them, and its check)
      ins.push([nd.body.start, `{ if (spent(SL[${next++}])) yield; `, 1]);
      ins.push([nd.body.end, ' }', 0]);
      n++;
      return;
    }
    if (isCheck(src, nd.body.body[0])) return;
    ins.push([nd.body.start + 1, ` if (spent(SL[${next++}])) yield;`, 1]);
    n++;
  };
  ancestor(ast, { ForStatement: loop, ForOfStatement: loop, ForInStatement: loop, WhileStatement: loop, DoWhileStatement: loop });
  if (!n) continue;
  total += n;
  console.log(`${file}: ${n} loops`);
  if (dry) continue;
  let out = withImport(file, apply(src, ins), 'slots');
  if (had) out = out.replace(/const SL = slots\(\d+\)/, `const SL = slots(${next})`);
  else {
    let at = 0;
    for (const m of out.matchAll(/^import [^;]*;\n/gms)) at = m.index + m[0].length;
    out =
      out.slice(0, at) + `\nconst SL = slots(${next}); // (one count for each loop below that asks whether its time is up: core/Slice.js)\n` + out.slice(at);
  }
  writeFileSync(file, out);
}
console.log(`${total} loops given a time check${dry ? ' (dry run: nothing written)' : ''}`);
