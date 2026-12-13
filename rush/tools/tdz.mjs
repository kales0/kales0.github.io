// A name used before the line that makes it: node tools/tdz.mjs <file.js> …
// For every `let`/`const` (and class) of a function's or block's own scope: every mention of that name EARLIER in the text of the
// same scope. Most are harmless (inside a function that is only called later); the ones to read are those in a function that is
// called before the name's line is reached: that throws ("can't access lexical declaration before initialization") the first
// time it is called that early, and only then, which is why it can sit unseen. Printed: name, where made, where mentioned early.
import { readFileSync } from 'node:fs';
import { parse } from 'acorn';
import { ancestor } from 'acorn-walk';
for (const file of process.argv.slice(2)) {
  const src = readFileSync(file, 'utf8'),
    ast = parse(src, { ecmaVersion: 'latest', sourceType: 'module', locations: true });
  const scopes = new Map(); // scope node → Map(name → declaration position)
  const scopeOf = (anc, forVar) => {
    for (let i = anc.length - 2; i >= 0; i--) {
      const t = anc[i].type;
      if (t === 'BlockStatement' || t === 'Program' || t === 'ForStatement' || t === 'ForOfStatement' || t === 'ForInStatement' || t === 'SwitchStatement') return anc[i];
    }
    return ast;
  };
  const names = (p, out) => {
    if (!p) return;
    if (p.type === 'Identifier') out.push(p);
    else if (p.type === 'ObjectPattern') for (const q of p.properties) names(q.value || q.argument, out);
    else if (p.type === 'ArrayPattern') for (const q of p.elements) names(q, out);
    else if (p.type === 'AssignmentPattern') names(p.left, out);
    else if (p.type === 'RestElement') names(p.argument, out);
  };
  ancestor(ast, {
    VariableDeclaration(node, _s, anc) {
      if (node.kind === 'var') return;
      const sc = scopeOf(anc),
        m = scopes.get(sc) || scopes.set(sc, new Map()).get(sc);
      for (const d of node.declarations) {
        const ids = [];
        names(d.id, ids);
        for (const id of ids) m.set(id.name, { start: id.start, end: d.end, line: id.loc.start.line });
      }
    },
  });
  // every identifier mentioned: is it one of an enclosing scope's names, before that name is made?
  const found = [];
  ancestor(ast, {
    Identifier(node, _s, anc) {
      const par = anc[anc.length - 2];
      if (par && ((par.type === 'MemberExpression' && par.property === node && !par.computed) || (par.type === 'Property' && par.key === node && !par.computed && par.value !== node))) return;
      // the nearest scope that makes this name (params and inner `var`/function names shadow: stop at any function that names it)
      for (let i = anc.length - 2; i >= 0; i--) {
        const a = anc[i];
        if (/Function/.test(a.type)) {
          const ps = [];
          for (const p of a.params) names(p, ps);
          if (ps.some((p) => p.name === node.name) || (a.id && a.id.name === node.name)) return;
        }
        const m = scopes.get(a);
        if (m && m.has(node.name)) {
          const d = m.get(node.name);
          if (node.start < d.start) {
            // in a function between here and that scope? (then it matters only if that function is called early)
            let fn = null;
            for (let j = anc.length - 2; j > i; j--) if (/Function/.test(anc[j].type)) fn = anc[j];
            found.push({ name: node.name, made: d.line, used: node.loc.start.line, fn: fn ? fn.loc.start.line : 0 });
          }
          return;
        }
      }
    },
  });
  const seen = new Set();
  for (const f of found.sort((a, b) => a.made - b.made || a.used - b.used)) {
    const k = f.name + ':' + f.made + ':' + f.fn;
    if (seen.has(k)) continue;
    seen.add(k);
    console.log(`${file}: '${f.name}' made at line ${f.made}, mentioned at ${f.used}` + (f.fn ? ` inside the function that starts at ${f.fn}` : ' IN THE OPEN (throws as written)'));
  }
  if (!found.length) console.log(`${file}: none`);
}
