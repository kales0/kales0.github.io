// THE SHADER INVENTORY (step 1 of docs/shared/render-architecture-plan.md; rebuilt 18 December after review). Every place the
// game writes shader text or makes a shader of its own, read from the source with a parser (acorn), so the list is complete
// BY CONSTRUCTION and can be made again after every change:
//   node tools/shader-inventory.mjs     writes docs/shared/shader-inventory.md and tools/baseline/shader-inventory.json
//
// Three lists, and a check that nothing falls between them:
// 1. WRITERS. A row is a function that writes shader text: every assignment to `<anything>.vertexShader` or `.fragmentShader`,
//    and every write to three's `ShaderChunk`, belongs to exactly one writer (the innermost function around it). Each writer
//    is LINKED to every way it is reached: given to `onBeforeCompile` (assigned, through `addHook`, or behind an accessor),
//    passed as an argument to another function (`_grain(mat, land, extra)`), called by name from somewhere, or run once on a
//    material that already exists (the sky's reversed depth, a show's gain). A writer linked to nothing is listed as such.
// 2. INSTALLS. Every place a function is put into a material's hook slot, or handed to a function that will: the unit the
//    usage run measures per circuit, because each has its own line.
// 3. MATERIALS. Every shader made whole: `new ShaderMaterial` / `RawShaderMaterial`, a class that extends them, a factory that
//    takes the shader as a parameter (one row per call), and three's addons given a shader (`Reflector({ shader })`). Then the
//    addons that bring shaders of their own (bloom, output, CSM), which a move off three must replace too.
// REPLACES are counted by RECEIVER: a `.replace` whose string is shader text (rooted at `.vertexShader`, `.fragmentShader`,
// `ShaderChunk`, or a local copied from one). A `.replace` whose pattern looks like GLSL but whose receiver is not rooted so
// is listed separately (helpers that are handed shader text, and shader assembly), so no replace is silently dropped.
// Per row: what it does (the code's own comment, or written by hand in tools/baseline/shader-notes.json), its inputs (uniforms
// by any route, attributes, defines, a program cache key), and whether it takes SHADOWS, LAMPS and FOG, first read from the
// code by rule and then CHECKED BY HAND: the notes file records each row's reading, and the table says which rows are checked.
import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import * as acorn from 'acorn';
import * as walk from 'acorn-walk';

const ROOT = process.cwd();
const files = [];
(function list(d) {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) list(p);
    else if (n.endsWith('.js')) files.push(p);
  }
})(join(ROOT, 'src'));
const relOf = (f) => relative(ROOT, f).replace(/\\/g, '/');
const textOf = (src, node) => src.slice(node.start, node.end);
const uniq = (a) => [...new Set(a)].sort();
const keyName = (k) => (k ? (k.type === 'Identifier' ? k.name : k.type === 'Literal' ? String(k.value) : k.type === 'PrivateIdentifier' ? '#' + k.name : '[computed]') : '');
const isFn = (n) => n && /^(FunctionExpression|ArrowFunctionExpression|FunctionDeclaration)$/.test(n.type);
const SHADER_PROPS = new Set(['vertexShader', 'fragmentShader']);
const GLSLISH = /#include|ShaderChunk|gl_Frag|gl_Position|vec[234]\b|diffuseColor|transformed|objectNormal|totalEmissive|outgoingLight|void main/;

// ---------------------------------------------------------------- parse every file once, with its comments
const parsed = new Map();
for (const f of files) {
  const src = readFileSync(f, 'utf8'),
    comments = [];
  let ast;
  try {
    ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module', locations: true, allowHashBang: true, onComment: comments });
  } catch (e) {
    console.error('could not parse', relOf(f), e.message);
    process.exitCode = 1;
    continue;
  }
  parsed.set(f, { src, ast, comments, rel: relOf(f) });
}

// ---------------------------------------------------------------- tables: named functions (incl. methods), strings, classes
const fnByName = new Map(), // name → [{ f, node, name }]
  strByName = new Map(), // name → [{ f, node }]
  classes = new Map(); // name → { f, superName }
const add = (m, k, v) => (m.has(k) ? m.get(k).push(v) : m.set(k, [v]));
for (const [f, { ast }] of parsed)
  walk.full(ast, (n) => {
    if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && n.init) {
      if (isFn(n.init)) add(fnByName, n.id.name, { f, node: n.init, name: n.id.name });
      else add(strByName, n.id.name, { f, node: n.init });
    } else if (n.type === 'FunctionDeclaration' && n.id) add(fnByName, n.id.name, { f, node: n, name: n.id.name });
    else if (n.type === 'MethodDefinition' && n.value) add(fnByName, keyName(n.key), { f, node: n.value, name: keyName(n.key), method: true });
    else if (n.type === 'Property' && isFn(n.value)) add(fnByName, keyName(n.key), { f, node: n.value, name: keyName(n.key), method: true });
    else if ((n.type === 'ClassDeclaration' || n.type === 'ClassExpression') && n.id && n.superClass) classes.set(n.id.name, { f, superName: n.superClass.type === 'Identifier' ? n.superClass.name : keyName(n.superClass.property) });
  });
// (a name: in this file first, else the only one of that name in the source)
const pick = (m, name, f) => {
  const l = m.get(name);
  if (!l) return null;
  return l.find((x) => x.f === f) || (l.length === 1 ? l[0] : null);
};
const SHADER_CLASSES = new Set(['ShaderMaterial', 'RawShaderMaterial']);
// (other names a file gives them: `import { ShaderMaterial as X }`, `const Y = ShaderMaterial`; per file)
const aliases = new Map(); // file → Map(local name → class name)
for (const [f, { ast }] of parsed) {
  const m = new Map();
  for (const n of ast.body)
    if (n.type === 'ImportDeclaration') for (const sp of n.specifiers) if (sp.type === 'ImportSpecifier' && SHADER_CLASSES.has(keyName(sp.imported)) && sp.local.name !== keyName(sp.imported)) m.set(sp.local.name, keyName(sp.imported));
  walk.full(ast, (n) => {
    if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && n.init && n.init.type === 'Identifier' && (SHADER_CLASSES.has(n.init.name) || m.has(n.init.name))) m.set(n.id.name, m.get(n.init.name) || n.init.name);
  });
  aliases.set(f, m);
}
const canon = (f, name) => (aliases.get(f) && aliases.get(f).get(name)) || name;
// (a class's parent read through its own file's aliases: `class P extends SMX` where `import { ShaderMaterial as SMX }`)
const isShaderClass = (name, seen = 0) => SHADER_CLASSES.has(name) || (classes.has(name) && seen < 8 && isShaderClass(canon(classes.get(name).f, classes.get(name).superName), seen + 1));

// ---------------------------------------------------------------- shader text from an expression
function shaderText(f, node, depth = 0) {
  if (!node || depth > 12) return null;
  const src = parsed.get(f).src;
  switch (node.type) {
    case 'TemplateLiteral': {
      // (each `${…}` expanded where it names shader text; otherwise left as written)
      let out = '';
      node.quasis.forEach((q, i) => {
        out += q.value.raw;
        const e = node.expressions[i];
        if (e) out += shaderText(f, e, depth + 1) ?? '${' + textOf(src, e) + '}';
      });
      return out;
    }
    case 'Literal':
      return typeof node.value === 'string' ? textOf(src, node) : null;
    case 'TaggedTemplateExpression':
      return textOf(src, node.quasi);
    case 'BinaryExpression': {
      if (node.operator !== '+') return null;
      const a = shaderText(f, node.left, depth + 1),
        b = shaderText(f, node.right, depth + 1);
      return a !== null && b !== null ? a + b : null;
    }
    case 'ConditionalExpression': {
      const a = shaderText(f, node.consequent, depth + 1),
        b = shaderText(f, node.alternate, depth + 1);
      return a !== null && b !== null ? a + '\n' + b : null;
    }
    case 'ObjectExpression': {
      const parts = node.properties.map((p) => (p.type === 'Property' ? shaderText(f, p.value, depth + 1) : null));
      return parts.length && parts.every((x) => x !== null) ? parts.join('\n') : null;
    }
    case 'MemberExpression':
      return node.computed ? shaderText(f, node.object, depth + 1) : null;
    case 'Identifier': {
      const e = pick(strByName, node.name, f);
      return e ? shaderText(e.f, e.node, depth + 1) : null;
    }
  }
  return null;
}

// ---------------------------------------------------------------- comments: the code's own description of a site
function leadComment(f, node) {
  const { comments, src } = parsed.get(f);
  // the comment block ending on the lines just above the statement holding `node`, or the first comment inside a function
  const line = node.loc.start.line;
  const above = comments.filter((c) => c.loc.end.line < line && c.loc.end.line >= line - 3);
  let txt = above.map((c) => c.value).join(' ');
  if (!txt && isFn(node) && node.body.type === 'BlockStatement') {
    const first = comments.find((c) => c.start > node.body.start && c.start < node.body.start + 400);
    if (first) txt = first.value;
  }
  txt = txt.replace(/\s*\*\s*/g, ' ').replace(/\s+/g, ' ').replace(/^[\s(]+|[\s)]+$/g, '').trim();
  return txt.length > 260 ? txt.slice(0, 257) + '…' : txt;
}

// ---------------------------------------------------------------- what a piece of shader code takes in and touches
// (a writer's helpers are followed two calls deep, by name, so a hook that calls the shared bend reads as bending)
function deepText(f, t, depth = 0, seen = new Set()) {
  let all = t;
  if (depth >= 2) return all;
  // (named pieces of shader text used in it: `HEAD`, `DECAL_VS_HEAD`, `${FOG}`, expanded)
  for (const m of t.matchAll(/\b([A-Za-z_$][\w$]*)\b/g)) {
    const name = m[1];
    if (seen.has('s:' + name)) continue;
    const e = pick(strByName, name, f);
    if (!e || !/^(TemplateLiteral|Literal|TaggedTemplateExpression|BinaryExpression)$/.test(e.node.type)) continue;
    seen.add('s:' + name);
    const x = shaderText(e.f, e.node);
    if (x && GLSLISH.test(x)) all += '\n' + x;
  }
  for (const m of t.matchAll(/\b([A-Za-z_$][\w$]*)\s*\(/g)) {
    const name = m[1];
    if (seen.has(name) || /^(if|for|while|switch|return|function|replace|replaceAll|includes|push|call|apply|set|get|max|min|floor|ceil|round|abs|sin|cos|vec\d|mat\d|float|int|texture|texture2D|mix|clamp|smoothstep|step|dot|cross|normalize|length|pow|exp|log|sqrt|fract|assign|defineProperty|getOwnPropertyDescriptor)$/.test(name)) continue;
    seen.add(name);
    const e = pick(fnByName, name, f);
    if (e) all += '\n' + deepText(e.f, textOf(parsed.get(e.f).src, e.node), depth + 1, seen);
  }
  return all;
}
function objectKeys(f, node, depth = 0) {
  if (!node || depth > 4) return [];
  if (node.type === 'ObjectExpression')
    return node.properties.flatMap((p) => (p.type === 'SpreadElement' ? objectKeys(f, p.argument, depth + 1).concat(p.argument.type === 'Identifier' && !pick(strByName, p.argument.name, f) ? ['...' + p.argument.name] : []) : [keyName(p.key)]));
  if (node.type === 'Identifier') {
    const e = pick(strByName, node.name, f);
    return e ? objectKeys(e.f, e.node, depth + 1) : ['(' + node.name + ')'];
  }
  if (node.type === 'CallExpression' && keyName(node.callee.property || node.callee) === 'clone') return objectKeys(f, node.callee.object, depth + 1);
  return [];
}
// uniforms added by any route in a body of code (`.uniforms.X =`, `.uniforms[X] =`, `Object.assign(x.uniforms, {…}|NAME)`)
function uniformsIn(f, node) {
  const out = [];
  walk.full(node, (n) => {
    if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && n.left.object.type === 'MemberExpression' && keyName(n.left.object.property) === 'uniforms')
      out.push(n.left.computed ? textOf(parsed.get(f).src, n.left.property).replace(/['"]/g, '') : keyName(n.left.property));
    if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && keyName(n.callee.object) === 'Object' && keyName(n.callee.property) === 'assign') {
      const t = n.arguments[0];
      if (t && t.type === 'MemberExpression' && keyName(t.property) === 'uniforms') for (const a of n.arguments.slice(1)) out.push(...objectKeys(f, a));
    }
  });
  return out;
}
const glslUniforms = (t) => [...t.matchAll(/\buniform\s+(?:highp\s+|mediump\s+|lowp\s+)?\w+\s+([\w\s,[\]]+?);/g)].flatMap((m) => m[1].split(',').map((s) => s.trim().replace(/\[.*$/, '')));
const glslAttributes = (t) => [...t.matchAll(/\battribute\s+\w+\s+(\w+)\s*;/g), ...t.matchAll(/(?:^|\n|;)\s*in\s+(?:highp\s+|mediump\s+|lowp\s+)?(?:float|vec[234]|ivec[234]|uvec[234]|mat[34]|int|uint)\s+(\w+)\s*;/g)].map((m) => m[1]);
const glslDefines = (t) => [...t.matchAll(/#define\s+(\w+)/g)].map((m) => m[1]);
// (shader text written in JS strings carries `\n` as two characters: made real line breaks before anything is read from it)
const norm = (t) =>
  String(t)
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ') // (comments: prose, not shader; "haze" in a comment is not fog)
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1');
const chunksIn = (t) => uniq([...t.matchAll(/#include <(\w+)>/g)].map((m) => m[1]));
// SHADOWS, LAMPS, FOG by rule (the notes file corrects and confirms each row by hand)
function lightingOf(t) {
  const ch = chunksIn(t);
  const has = (re) => ch.some((c) => re.test(c));
  return {
    shadows: has(/shadowmap|shadowmask/) || /getShadow\b|shadowMap\b|directionalShadowMap|uShadow\w*|\bCSM\b|csm_/.test(t) ? 'yes' : '',
    lamps: has(/^lights_|^envmap_physical|^lights_pars/) || /directionalLights|pointLights|spotLights|hemisphereLights|lightProbe|\buLamp\w*|\buLight\w*/.test(t) ? 'yes' : '',
    fog: has(/^fog_/) ? 'three' : /\b(u|v)?fog\w*|horizonFog|1\.0\s*-\s*exp\(\s*-\s*dist\b/i.test(t) ? 'own' : '',
    sun: /uSun\w*|sunDir\w*|uLightDir\w*|\bsunDirection\b/.test(t) ? 'yes' : '',
    time: /\buTime\b|\btime\b/.test(t) ? 'yes' : '',
  };
}

// ---------------------------------------------------------------- per file: writes, replaces, installs, materials
const writes = [], // { f, node, fnNode, kind }
  replacesRooted = [],
  replacesLoose = [],
  installs = [],
  mats = [];
// (the innermost function around a node, from an ancestor list)
const innerFn = (anc) => {
  for (let i = anc.length - 2; i >= 0; i--) if (isFn(anc[i])) return anc[i];
  return null;
};
function nameOfFn(f, fnNode, anc) {
  if (!fnNode) return '(top level)';
  // a function's own name, or the name it is given (variable, method, property), or where it is passed
  const i = anc.indexOf(fnNode),
    parent = i > 0 ? anc[i - 1] : null;
  if (fnNode.id) return fnNode.id.name;
  if (parent) {
    if (parent.type === 'VariableDeclarator') return keyName(parent.id);
    if (parent.type === 'MethodDefinition' || parent.type === 'Property') {
      const cls = [...anc.slice(0, i)].reverse().find((a) => a.type === 'ClassDeclaration' || a.type === 'ClassExpression');
      return (cls && cls.id ? cls.id.name + '.' : '') + keyName(parent.key);
    }
    if (parent.type === 'AssignmentExpression') return textOf(parsed.get(f).src, parent.left).slice(0, 40);
    if (parent.type === 'CallExpression') return '(given to ' + textOf(parsed.get(f).src, parent.callee).slice(0, 30) + ')';
  }
  return '(anonymous)';
}
const isShaderMember = (n) => n && n.type === 'MemberExpression' && !n.computed && SHADER_PROPS.has(keyName(n.property));
const isChunk = (n) => n && n.type === 'MemberExpression' && ((n.object.type === 'Identifier' && n.object.name === 'ShaderChunk') || (n.object.type === 'MemberExpression' && keyName(n.object.property) === 'ShaderChunk'));

for (const [f, { src, ast, rel }] of parsed) {
  // locals copied from shader text, per function (for replaces done on a copy)
  const rootedLocals = new Map(); // fnNode → Set(names)
  const rooted = (n, fnNode, d = 0) => {
    if (!n || d > 20) return false;
    if (isShaderMember(n) || isChunk(n)) return true;
    if (n.type === 'Identifier') return !!(rootedLocals.get(fnNode) || new Set()).has(n.name);
    if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression') return rooted(n.callee.object, fnNode, d + 1);
    if (n.type === 'BinaryExpression' && n.operator === '+') return rooted(n.left, fnNode, d + 1) || rooted(n.right, fnNode, d + 1);
    if (n.type === 'TemplateLiteral') return n.expressions.some((e) => rooted(e, fnNode, d + 1));
    return false;
  };
  walk.ancestor(ast, {
    VariableDeclarator(n, _s, anc) {
      const fn = innerFn(anc.concat([n]));
      if (n.id.type === 'Identifier' && n.init && rooted(n.init, fn)) {
        if (!rootedLocals.has(fn)) rootedLocals.set(fn, new Set());
        rootedLocals.get(fn).add(n.id.name);
      }
    },
  });
  walk.ancestor(ast, {
    AssignmentExpression(n, _s, anc) {
      const fn = innerFn(anc);
      if (isShaderMember(n.left) || isChunk(n.left)) writes.push({ f, node: n, fnNode: fn, anc: anc.slice(), kind: isChunk(n.left) ? 'chunk' : keyName(n.left.property) });
      else if (n.left.type === 'Identifier' && rooted(n.right, fn)) {
        if (!rootedLocals.has(fn)) rootedLocals.set(fn, new Set());
        rootedLocals.get(fn).add(n.left.name);
      }
    },
    CallExpression(n, _s, anc) {
      const fn = innerFn(anc);
      const c = n.callee;
      if (c.type === 'MemberExpression' && /^replace(All)?$/.test(keyName(c.property)) && n.arguments[0]) {
        const pat = textOf(src, n.arguments[0]);
        if (rooted(c.object, fn)) replacesRooted.push({ f, rel, line: n.loc.start.line, fnNode: fn });
        else if (GLSLISH.test(pat) || (n.arguments[1] && GLSLISH.test(textOf(src, n.arguments[1]).slice(0, 400)))) replacesLoose.push({ f, rel, line: n.loc.start.line, in: nameOfFn(f, fn, anc), pattern: pat.slice(0, 50) });
      }
      // Object.assign(ShaderChunk, …): a chunk write
      if (c.type === 'MemberExpression' && keyName(c.object) === 'Object' && keyName(c.property) === 'assign' && n.arguments[0] && n.arguments[0].type === 'Identifier' && n.arguments[0].name === 'ShaderChunk')
        writes.push({ f, node: n, fnNode: fn, anc: anc.slice(), kind: 'chunk' });
    },
  });
}

// ---------------------------------------------------------------- 1. WRITERS
const writerMap = new Map(); // fnNode|file → writer
for (const w of writes) {
  const key = w.fnNode || w.f + ':top';
  if (!writerMap.has(key)) writerMap.set(key, { f: w.f, rel: relOf(w.f), fnNode: w.fnNode, anc: w.anc, writes: [], name: nameOfFn(w.f, w.fnNode, w.anc) });
  writerMap.get(key).writes.push(w);
}
const writers = [...writerMap.values()];
const writerOfFn = new Map(writers.filter((w) => w.fnNode).map((w) => [w.fnNode, w]));
// writers by the names they can be reached by (their own name; a method's key)
const writerNames = new Map();
for (const w of writers) {
  if (!w.fnNode) continue;
  const i = w.anc.indexOf(w.fnNode),
    parent = i > 0 ? w.anc[i - 1] : null;
  let nm = w.fnNode.id ? w.fnNode.id.name : parent && parent.type === 'VariableDeclarator' ? keyName(parent.id) : parent && (parent.type === 'MethodDefinition' || parent.type === 'Property') ? keyName(parent.key) : null;
  if (nm) add(writerNames, nm, w);
  w.callName = nm;
}

// the names each file imports (a call across files links only through an import, or a method name found once in the source)
const importsOf = new Map();
for (const [f, { ast }] of parsed) {
  const s = new Set();
  for (const n of ast.body) if (n.type === 'ImportDeclaration') for (const sp of n.specifiers) s.add(sp.local.name);
  importsOf.set(f, s);
}
function writerByName(f, nm, member) {
  const l = writerNames.get(nm);
  if (!l) return null;
  const own = l.find((x) => x.f === f);
  if (own) return own;
  if (l.length !== 1) return null;
  const w = l[0];
  if (!member && importsOf.get(f).has(nm)) return w;
  // (a method called on an object: only if no other function anywhere has that name)
  if (member && (fnByName.get(nm) || []).length === 1) return w;
  return null;
}
// does a function (shallowly: not into functions nested in it) write shader text, or call a writer by name?
function reachesWriter(f, fnNode) {
  if (!isFn(fnNode)) return [];
  if (writerOfFn.has(fnNode)) return [writerOfFn.get(fnNode)];
  const hit = new Set();
  walk.recursive(fnNode.body, null, {
    Function() {}, // (nested functions: not this one's work)
    CallExpression(n, st, c) {
      const callee = n.callee,
        nm = callee.type === 'Identifier' ? callee.name : callee.type === 'MemberExpression' ? keyName(callee.property) : null;
      const w = nm ? writerByName(f, nm, callee.type === 'MemberExpression') : null;
      if (w) hit.add(w);
      c(callee, st);
      for (const a of n.arguments) c(a, st);
    },
  });
  return [...hit];
}

// ---------------------------------------------------------------- 2. INSTALLS (each with its own line: the usage run's unit)
for (const [f, { src, ast, rel }] of parsed) {
  const fnGiven = (node) => (isFn(node) ? node : node && node.type === 'Identifier' ? (pick(fnByName, node.name, f) || {}).node || null : null);
  // (does the function around an install also give that material a program cache key? `X.customProgramCacheKey = …`)
  // Searched in the functions around the install, three deep (an accessor's `install` sits inside the function that sets the
  // key), and, for a function handed to another (`_grain(mat, …, extra)`), in that function too, on its first parameter.
  const setsKey = (root, name, srcOf) => {
    let hit = false;
    walk.full(root, (q) => {
      if (q.type === 'AssignmentExpression' && q.left.type === 'MemberExpression' && keyName(q.left.property) === 'customProgramCacheKey' && srcOf(q.left.object) === name) hit = true;
    });
    return hit;
  };
  const cacheKeyFor = (anc, target, callNode) => {
    if (!target) return false;
    const t = textOf(src, target);
    let depth = 0;
    for (let i = anc.length - 1; i >= 0 && depth < 3; i--)
      if (isFn(anc[i])) {
        depth++;
        if (setsKey(anc[i], t, (x) => textOf(src, x))) return true;
      }
    if (callNode) {
      const c = callNode.callee,
        nm = c.type === 'Identifier' ? c.name : keyName(c.property);
      const e = pick(fnByName, nm, f);
      if (e && e.node.params[0] && e.node.params[0].type === 'Identifier') {
        const esrc = parsed.get(e.f).src;
        if (setsKey(e.node, e.node.params[0].name, (x) => textOf(esrc, x))) return true;
      }
    }
    return false;
  };
  const record = (n, anc, kind, target, given) => {
    const fn = fnGiven(given);
    let reached = fn ? reachesWriter(f, fn) : [];
    // a hook given as `h.hook` where `h = factory(...)`: the factory's writers
    if (!fn && given && given.type === 'MemberExpression' && given.object.type === 'Identifier') {
      let d = null;
      walk.full(ast, (q) => {
        if (!d && q.type === 'VariableDeclarator' && q.id.type === 'Identifier' && q.id.name === given.object.name) d = q;
      });
      if (d && d.init && d.init.type === 'CallExpression' && d.init.callee.type === 'Identifier') {
        const e = pick(fnByName, d.init.callee.name, f);
        if (e) walk.full(e.node, (q) => isFn(q) && writerOfFn.has(q) && reached.push(writerOfFn.get(q)));
      }
    }
    installs.push({ f, rel, line: n.loc.start.line, at: { file: rel, line: n.loc.start.line, col: n.loc.start.column }, kind, in: nameOfFn(f, innerFn(anc.concat([n])), anc.concat([n])), target: target ? textOf(src, target).slice(0, 40) : '', fn: given ? (isFn(given) ? 'inline' : textOf(src, given).slice(0, 40)) : '', writers: uniq(reached.map((w) => w.rel + ':' + w.fnNode.loc.start.line + ' ' + w.name)), _reached: reached, comment: leadComment(f, n), cacheKey: cacheKeyFor(anc.concat([n]), target, /^passed/.test(kind) ? n : null) });
  };
  walk.ancestor(ast, {
    AssignmentExpression(n, _s, anc) {
      if (n.left.type === 'MemberExpression' && keyName(n.left.property) === 'onBeforeCompile') record(n, anc, 'assign', n.left.object, n.right);
    },
    CallExpression(n, _s, anc) {
      const c = n.callee,
        nm = c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' ? keyName(c.property) : '';
      if (nm === 'addHook' && n.arguments.length >= 2) return record(n, anc, 'addHook', n.arguments[0], n.arguments[1]);
      if (nm === 'defineProperty' && n.arguments[1] && n.arguments[1].type === 'Literal' && n.arguments[1].value === 'onBeforeCompile') {
        // an accessor: what it runs is in the getter, and in the functions declared beside it
        const encl = innerFn(anc);
        const reached = encl ? reachesWriter(f, encl) : [];
        // (the neighbours: writers declared in the same enclosing function, e.g. `apply`, `ours`)
        let outer = null;
        for (let i = anc.length - 2; i >= 0; i--)
          if (isFn(anc[i]) && /\.replace\(|vertexShader|fragmentShader/.test(textOf(src, anc[i]))) {
            outer = anc[i];
            break;
          }
        if (outer) walk.full(outer, (q) => isFn(q) && writerOfFn.has(q) && reached.push(writerOfFn.get(q)));
        if (outer) reached.push(...reachesWriter(f, outer));
        installs.push({ f, rel, line: n.loc.start.line, at: { file: rel, line: n.loc.start.line, col: n.loc.start.column }, kind: 'accessor', in: nameOfFn(f, encl, anc), target: textOf(src, n.arguments[0]).slice(0, 40), fn: 'accessor', writers: uniq(reached.map((w) => w.rel + ':' + w.fnNode.loc.start.line + ' ' + w.name)), _reached: reached, comment: leadComment(f, n), cacheKey: cacheKeyFor(anc, n.arguments[0]) });
        return;
      }
      // a function handed to another function that reaches a writer: `_grain(mat, land, (sh) => skinShader(…))`
      if (nm === 'addHook' || nm === 'defineProperty') return;
      n.arguments.forEach((a, i) => {
        const af = isFn(a) ? a : a && a.type === 'Identifier' ? (pick(fnByName, a.name, f) || {}).node : null;
        if (!af || (a.type === 'Identifier' && pick(fnByName, a.name, f).f !== f)) return;
        const r = reachesWriter(f, af);
        // (only a function that is handed shader-side work: its writers are not this call's own callee)
        if (r.length && !r.every((w) => w.callName === nm)) record(n, anc, 'passed to ' + nm + '()', n.arguments[0] && n.arguments[0] !== a ? n.arguments[0] : null, a);
      });
    },
  });
}

// ---------------------------------------------------------------- 3. MATERIALS
for (const [f, { src, ast, rel }] of parsed) {
  walk.ancestor(ast, {
    NewExpression(n, _s, anc) {
      const nm = canon(f, keyName(n.callee.type === 'MemberExpression' ? n.callee.property : n.callee));
      let props = {};
      const optsOf = (o) => {
        if (o && o.type === 'Identifier') {
          const e = pick(strByName, o.name, f);
          if (e && e.f === f && e.node.type === 'ObjectExpression') o = e.node;
        }
        const p = {};
        if (o && o.type === 'ObjectExpression')
          for (const q of o.properties) {
            if (q.type === 'SpreadElement') {
              Object.assign(p, optsOf(q.argument));
              p['...' + textOf(src, q.argument).slice(0, 30)] = true;
            } else p[keyName(q.key)] = q.value;
          }
        return p;
      };
      let kind = null;
      if (isShaderClass(nm)) {
        kind = SHADER_CLASSES.has(nm) ? nm : nm + ' (extends ' + canon(classes.get(nm).f, classes.get(nm).superName) + ')';
        props = optsOf(n.arguments[0]);
        // a subclass: its shader is given in its own constructor's super({…})
        if (!SHADER_CLASSES.has(nm)) {
          const cls = classes.get(nm),
            cf = parsed.get(cls.f);
          walk.full(cf.ast, (q) => {
            if ((q.type === 'ClassDeclaration' || q.type === 'ClassExpression') && q.id && q.id.name === nm)
              walk.full(q, (s) => {
                if (s.type === 'CallExpression' && s.callee.type === 'Super' && s.arguments[0]) props = { ...optsOf(s.arguments[0]), ...props, _file: cls.f };
              });
          });
        }
      } else if (n.arguments.some((a) => a && a.type === 'ObjectExpression' && a.properties.some((p) => p.type === 'Property' && keyName(p.key) === 'shader'))) {
        // an addon given a shader: `new Reflector(geo, { shader: {...} })`
        kind = nm + ' (addon, given a shader)';
        const o = n.arguments.find((a) => a && a.type === 'ObjectExpression').properties.find((p) => keyName(p.key) === 'shader').value;
        props = optsOf(o);
      } else return;
      // a factory: the shader is a parameter of the function around it; one row per call of that function
      const fnNode = innerFn(anc.concat([n]));
      const paramIdx = (v) => (v && v.type === 'Identifier' && fnNode ? fnNode.params.findIndex((q) => (q.type === 'Identifier' ? q.name === v.name : q.type === 'AssignmentPattern' && q.left.name === v.name)) : -1);
      const fi = paramIdx(props.fragmentShader),
        vi = paramIdx(props.vertexShader),
        fname = fnNode && (fnNode.id ? fnNode.id.name : nameOfFn(f, fnNode, anc.concat([n])));
      if ((fi >= 0 || vi >= 0) && fname) {
        walk.full(ast, (c) => {
          if (c.type === 'CallExpression' && keyName(c.callee.type === 'MemberExpression' ? c.callee.property : c.callee) === fname) {
            // (every option that is one of the factory's parameters takes this call's argument: shaders, uniforms, blending…)
            const pv = {};
            for (const [k, v] of Object.entries(props)) {
              const pi = paramIdx(v);
              pv[k] = pi >= 0 ? c.arguments[pi] || (fnNode.params[pi].type === 'AssignmentPattern' ? fnNode.params[pi].right : undefined) : v;
            }
            pushMat(f, c, pv, kind, 'via ' + fname + '(' + textOf(src, c.arguments[fi >= 0 ? fi : vi] || c).slice(0, 24) + ')');
          }
        });
        return;
      }
      pushMat(f, n, props, kind, nameOfFn(f, fnNode, anc.concat([n])));
    },
  });
}
function pushMat(f, n, props, kind, inName) {
  const pf = props._file || f;
  const { src, rel } = parsed.get(f);
  const node = (k) => (props[k] && props[k].type ? props[k] : null);
  const vs = shaderText(pf, node('vertexShader')),
    fs = shaderText(pf, node('fragmentShader'));
  const both = norm((vs || '') + '\n' + (fs || ''));
  const flag = (k) => (node(k) ? textOf(parsed.get(pf).src, props[k]).slice(0, 24) : props[k] === undefined ? '' : String(props[k]));
  const uniforms = uniq([...(node('uniforms') ? objectKeys(pf, props.uniforms) : []), ...glslUniforms(both)]);
  const shown = (k, t) => (props[k] ? (t ? (props[k].type === 'Identifier' ? props[k].name : 'inline') : '(not resolved: ' + textOf(parsed.get(pf).src, props[k]).slice(0, 30) + ')') : '(none)');
  mats.push({
    f,
    file: rel,
    line: n.loc.start.line,
    at: { file: rel, line: n.loc.start.line, col: n.loc.start.column },
    type: kind,
    in: inName,
    name: node('name') ? textOf(parsed.get(pf).src, props.name).slice(0, 40) : '',
    lights: flag('lights'),
    fogFlag: flag('fog'),
    transparent: flag('transparent'),
    blending: flag('blending'),
    resolved: !!(vs && fs),
    vertex: shown('vertexShader', vs),
    fragment: shown('fragmentShader', fs),
    uniforms,
    attributes: uniq(glslAttributes(vs || '')),
    defines: uniq([...(node('defines') ? objectKeys(pf, props.defines) : []), ...glslDefines(both)]),
    chunks: chunksIn(both),
    ...lightingOf(both),
    comment: leadComment(f, n),
  });
}

// ---------------------------------------------------------------- links of each writer: how it is reached
for (const w of writers) {
  w.links = [];
  if (!w.fnNode) {
    w.links.push({ kind: 'runs at load (top level)' });
    continue;
  }
  for (const ins of installs) if (ins._reached.includes(w)) w.links.push({ kind: ins.kind, where: ins.rel + ':' + ins.line });
  // called by name from functions that are not installs (helpers of helpers, or run once on an existing material)
  if (w.callName)
    for (const [f, { ast, rel }] of parsed)
      walk.ancestor(ast, {
        CallExpression(n, _s, anc) {
          const c = n.callee,
            nm = c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' ? keyName(c.property) : null;
          if (nm !== w.callName) return;
          if (writerByName(f, nm, c.type === 'MemberExpression') !== w) return;
          const caller = innerFn(anc);
          const callerW = caller && writerOfFn.get(caller);
          if (!w.links.some((k) => k.where === rel + ':' + n.loc.start.line)) w.links.push({ kind: callerW ? 'called by writer ' + callerW.name : 'called from ' + nameOfFn(f, caller, anc), where: rel + ':' + n.loc.start.line });
        },
      });
  // a writer whose first parameter is not three's shader object writes on a material that exists: run once
  const p0 = w.fnNode.params[0];
  const onShaderParam = p0 && p0.type === 'Identifier' && w.writes.some((x) => x.node.left && x.node.left.object && x.node.left.object.type === 'Identifier' && x.node.left.object.name === p0.name);
  w.direct = !onShaderParam;
  if (!w.links.length) w.links.push({ kind: w.direct ? 'writes an existing material (runs where its function runs)' : 'NOT LINKED: read by hand' });
}

// ---------------------------------------------------------------- notes by hand, and the rows
const NOTES_FILE = join(ROOT, 'tools/baseline/shader-notes.json');
const notes = existsSync(NOTES_FILE) ? JSON.parse(readFileSync(NOTES_FILE, 'utf8')) : {};
const noteOf = (key) => notes[key] || null;
const writerRows = writers
  .map((w) => {
    const { src } = parsed.get(w.f);
    const body = w.fnNode ? textOf(src, w.fnNode) : w.writes.map((x) => textOf(src, x.node)).join('\n');
    const t = norm(deepText(w.f, body));
    const line = w.fnNode ? w.fnNode.loc.start.line : w.writes[0].node.loc.start.line;
    const key = w.rel + ':' + (w.fnNode ? w.fnNode.loc.start.line : w.writes[0].node.loc.start.line);
    const auto = lightingOf(t);
    const nt = noteOf(key);
    const bAt = w.fnNode ? (w.fnNode.body.type === 'BlockStatement' ? w.fnNode.body.body[0] || w.fnNode.body : w.fnNode.body) : w.writes[0].node;
    return {
      key,
      file: w.rel,
      line,
      name: w.name,
      writes: w.writes.length,
      replaces: replacesRooted.filter((r) => r.f === w.f && r.fnNode === w.fnNode).length,
      chunks: chunksIn(t),
      uniforms: uniq([...(w.fnNode ? uniformsIn(w.f, w.fnNode) : []), ...glslUniforms(t)]),
      attributes: uniq(glslAttributes(t)),
      defines: uniq([...[...t.matchAll(/\.defines\.(\w+)\s*=/g)].map((m) => m[1]), ...glslDefines(t)]),
      links: w.links,
      auto,
      shadows: nt && nt.shadows !== undefined ? nt.shadows : auto.shadows,
      lamps: nt && nt.lamps !== undefined ? nt.lamps : auto.lamps,
      fog: nt && nt.fog !== undefined ? nt.fog : auto.fog,
      purpose: (nt && nt.purpose) || leadComment(w.f, w.fnNode || w.writes[0].node),
      purposeBy: nt && nt.purpose ? 'hand' : 'comment',
      checked: !!(nt && nt.checked),
      at: { file: w.rel, line: bAt.loc.start.line, col: bAt.loc.start.column },
    };
  })
  .sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
for (const m of mats) {
  const nt = noteOf(m.file + ':' + m.line);
  m.key = m.file + ':' + m.line;
  if (nt) for (const k of ['shadows', 'lamps', 'fog']) if (nt[k] !== undefined) m[k] = nt[k];
  m.purpose = (nt && nt.purpose) || m.comment;
  m.purposeBy = nt && nt.purpose ? 'hand' : 'comment';
  m.checked = !!(nt && nt.checked);
}
for (const i of installs) {
  i.key = i.rel + ':' + i.line;
  const nt = noteOf(i.key);
  i.purpose = (nt && nt.purpose) || i.comment;
  i.machinery = i.rel === 'src/render/Graphics.js' && /^(addHook|Graphics\._shadowHook|Graphics\._ownHooksBack)$/.test(i.in);
}
installs.sort((a, b) => a.rel.localeCompare(b.rel) || a.line - b.line);
mats.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);

// ---------------------------------------------------------------- addons that bring shaders of their own
const ADDON_SHADERS = {
  'csm/CSM.js': 'patches every lit material\'s shadow lookup (cascades): replaced by our own cascade lookup (plan, layer C)',
  'postprocessing/UnrealBloomPass.js': 'the garage\'s bloom: blur and composite shaders of its own',
  'postprocessing/OutputPass.js': 'the garage\'s tone mapping and colour space pass',
  'postprocessing/EffectComposer.js': 'the garage\'s pass chain (its copy shader)',
  'postprocessing/RenderPass.js': 'no shader of its own',
  'objects/Reflector.js': 'the garage floor\'s mirror (its default shader is not used: ours is given, see Materials)',
  'environments/RoomEnvironment.js': 'the trophy\'s lighting environment: standard materials, no shader of its own',
  'utils/BufferGeometryUtils.js': 'geometry only',
  'geometries/RoundedBoxGeometry.js': 'geometry only',
};
const addons = [];
for (const [f, { ast, rel }] of parsed)
  walk.full(ast, (n) => {
    if (n.type === 'ImportDeclaration' && /three\/(examples\/jsm|addons)\//.test(n.source.value)) {
      const k = n.source.value.replace(/^three\/(examples\/jsm|addons)\//, '');
      addons.push({ file: rel, line: n.loc.start.line, module: k, names: n.specifiers.map((s) => s.local.name).join(', '), what: ADDON_SHADERS[k] || 'NOT CLASSIFIED: read it and add it to ADDON_SHADERS' });
    }
  });

// ---------------------------------------------------------------- every other use of the material classes' names (so a
// material made some way the tool does not follow is listed, not missed): a use that is not `new X(…)`, `extends X`, an
// import, an alias declaration or `instanceof X` is UNRECOGNISED and must be read by hand
const unrecognised = [];
for (const [f, { src, ast, rel }] of parsed) {
  // (the names this file can mean a material class by: three's two, its aliases, subclasses declared here, and subclasses it imports)
  // (an imported subclass only when the import comes from the file that declares it: a `P` from a palette is not a class `P`)
  const imported = new Set();
  for (const n of ast.body)
    if (n.type === 'ImportDeclaration' && n.source.value.startsWith('.')) {
      let from = join(dirname(f), n.source.value);
      if (!from.endsWith('.js')) from += '.js';
      for (const sp of n.specifiers) if (sp.type === 'ImportSpecifier' && classes.has(keyName(sp.imported)) && classes.get(keyName(sp.imported)).f === from) imported.add(sp.local.name);
    }
  const names = new Set([...SHADER_CLASSES, ...(aliases.get(f) || new Map()).keys(), ...[...classes.keys()].filter((c) => isShaderClass(c) && (classes.get(c).f === f || imported.has(c)))]);
  walk.ancestor(ast, {
    Identifier(n, _s, anc) {
      if (!names.has(n.name)) return;
      const p = anc[anc.length - 2];
      if (!p) return;
      const ok =
        (p.type === 'NewExpression' && p.callee === n) ||
        ((p.type === 'ClassDeclaration' || p.type === 'ClassExpression') && (p.superClass === n || p.id === n)) ||
        /^Import(Specifier|DefaultSpecifier|NamespaceSpecifier)$/.test(p.type) ||
        (p.type === 'VariableDeclarator' && (p.init === n || p.id === n) && aliases.get(f).has(p.id.name)) ||
        (p.type === 'BinaryExpression' && p.operator === 'instanceof' && p.right === n) ||
        (p.type === 'MemberExpression' && p.property === n && !p.computed) ||
        (p.type === 'Property' && p.key === n && !p.computed) ||
        (p.type === 'MethodDefinition' && p.key === n);
      if (!ok) unrecognised.push(rel + ':' + n.loc.start.line + ' (' + textOf(src, p).slice(0, 50).replace(/\s+/g, ' ') + ')');
    },
  });
}

// ---------------------------------------------------------------- per-draw callbacks and renderers (renderer internals a new
// render layer must replace: three calls `onBeforeRender`/`onAfterRender`/`onBeforeShadow`/`onAfterShadow` around each draw)
const callbacks = [],
  renderers = [];
for (const [f, { src, ast, rel }] of parsed)
  walk.ancestor(ast, {
    AssignmentExpression(n, _s, anc) {
      if (n.left.type === 'MemberExpression' && /^on(Before|After)(Render|Shadow)$/.test(keyName(n.left.property)))
        callbacks.push({ file: rel, line: n.loc.start.line, slot: keyName(n.left.property), on: textOf(src, n.left.object).slice(0, 40), in: nameOfFn(f, innerFn(anc), anc), comment: (noteOf(rel + ':' + n.loc.start.line) || {}).purpose || leadComment(f, n) });
    },
    NewExpression(n, _s, anc) {
      if (/^WebGL(1|2)?Renderer$/.test(keyName(n.callee.type === 'MemberExpression' ? n.callee.property : n.callee)))
        renderers.push({ file: rel, line: n.loc.start.line, in: nameOfFn(f, innerFn(anc.concat([n])), anc.concat([n])), comment: (noteOf(rel + ':' + n.loc.start.line) || {}).purpose || leadComment(f, n) });
    },
  });

// ---------------------------------------------------------------- the completeness check
// (a note whose row is gone: the source moved under it, and it must be read again)
const allKeys = new Set([...writerRows.map((r) => r.key), ...mats.map((m) => m.key), ...installs.map((i) => i.key), ...callbacks.map((c) => c.file + ':' + c.line), ...renderers.map((r) => r.file + ':' + r.line)]);
const staleNotes = Object.keys(notes).filter((k) => !k.startsWith('_') && !allKeys.has(k));
const writesInRows = writerRows.reduce((a, r) => a + r.writes, 0);
const replacesInRows = writerRows.reduce((a, r) => a + r.replaces, 0);
const strayReplaces = replacesRooted.filter((r) => !writerMap.has(r.fnNode || r.f + ':top'));
const notLinked = writerRows.filter((r) => r.links.some((l) => /NOT LINKED/.test(l.kind)));
const unresolved = mats.filter((m) => !m.resolved);
const unclassified = addons.filter((a) => /NOT CLASSIFIED/.test(a.what));
const check = { writes: writes.length, writesInRows, replacesRooted: replacesRooted.length, replacesInRows, strayReplaces: strayReplaces.map((r) => r.rel + ':' + r.line), replacesLoose: replacesLoose.length, notLinked: notLinked.map((r) => r.key), unresolvedMaterials: unresolved.map((m) => m.key), unclassifiedAddons: unclassified.map((a) => a.module), staleNotes, unrecognisedMaterialUses: unrecognised };
const replaceFiles = uniq(replacesRooted.map((r) => r.rel));

// ---------------------------------------------------------------- usage (measured by tools/shader-usage.mjs)
let usage = null;
try {
  usage = JSON.parse(readFileSync(join(ROOT, 'tools/baseline/shader-usage.json'), 'utf8'));
} catch {}
const usedIn = (kind, r) => {
  if (!usage) return '';
  const u = usage.rows.find((x) => x.kind === kind && x.file === r.at.file && x.line === r.at.line);
  if (!u) return '(not measured since the source changed: run tools/shader-usage-card.mjs)';
  const parts = [];
  const cs = Object.keys(u.used);
  const allT = (ts) => ts.length === usage.tiers.length;
  if (!cs.length && !(u.only || []).length) return '**none**';
  if (cs.length === usage.circuits.length && cs.every((c) => allT(u.used[c]))) parts.push('all');
  else if (cs.length) parts.push(cs.map((c) => (allT(u.used[c]) ? c : c + ' (' + u.used[c].join(', ') + ')')).join(', '));
  for (const o of u.only || []) parts.push('+ ' + o);
  return parts.join('; ');
};

// ---------------------------------------------------------------- write
const esc = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const yes = (v) => v || '';
let md = `# Shader inventory (made by \`node tools/shader-inventory.mjs\`; do not edit by hand)

Step 1 of \`render-architecture-plan.md\`: the checklist the rebuild works through. Read from the source with a parser; how it
is complete is said at the top of the tool. Hand readings (purpose, shadows, lamps, fog) are kept in
\`tools/baseline/shader-notes.json\`; a row marked checked has been read in the code by hand. Why some rows are used nowhere
or at some tiers only: \`shader-inventory-notes.md\`.

USED IN is measured on the owner's card (\`node tools/shader-usage-card.mjs\`: a build with a counter at every row's own line,
run in his Chrome: each circuit at each tier with a tour of the lap, every sky at high, a change of quality during a race, and
the menu with every screen; cross-checked headless with V8 coverage, \`tools/shader-usage.mjs\`). A row is used where its own
line ran. "all" is every circuit at every tier; a circuit with tiers after it ran it at those tiers only; "+ …" names the
other runs that reached it beyond those; **none** ran in no run.

WHAT THE CELLS MEAN.
- Writers: SHADOWS, LAMPS, FOG say what the writer CHANGES in its material's shadows, lighting and fog; blank = nothing
  (the material keeps three's own: a lit standard material takes the sun's shadows, the lights and the fog). "Used in" =
  where the writer's own first line ran, which is where a shader was built with it.
- Installs: "set up in" = where the install's own line ran, which is where the hook was PUT ON a material; whether it was
  then drawn (a shadow-map material is drawn only at the tiers that draw shadows) is the writer's row.
- Materials: SHADOWS, LAMPS, FOG say what the material TAKES: shadows blank = it samples no shadow map; lamps "own sun" =
  its own shading by the sun's direction, blank = no lighting at all (glows, particles, post); fog three / own / blank =
  none. "Used in" = where it was made.
- FOG means a fog law with distance (an exponential of distance), mixing toward a colour or, for added light, dimming it; a
  fade by a cut-off (a smoothstep between two distances, or not drawn beyond one) is not fog. LAMPS "painted light" = a
  light's effect written into the colour (by the sun's angle, or by the shape), not a light that lights anything.

## Totals and the completeness check
- WRITERS (functions that write shader text): ${writerRows.length}; their writes ${writesInRows} of ${writes.length} found (${writesInRows === writes.length ? 'all accounted for' : 'MISMATCH'}).
- REPLACES on shader text, counted by receiver: ${replacesRooted.length} in ${replaceFiles.length} files, ${replacesInRows} of them inside the writers above${strayReplaces.length ? ', NOT IN A WRITER: ' + check.strayReplaces.join(', ') : ''}. Replaces with GLSL in them but not on shader text (helpers handed text, and assembly of the game's own shaders): ${replacesLoose.length}, listed at the end.
- INSTALLS (a function put into a hook slot or handed to a function that does): ${installs.length} (${installs.filter((i) => i.machinery).length} of them the stacking machinery in Graphics.js).
- MATERIALS with a whole shader of their own: ${mats.length} (${unresolved.length} with a shader not read: ${check.unresolvedMaterials.join(', ') || 'none'}).
- Writers linked to nothing: ${notLinked.length ? check.notLinked.join(', ') : 'none'}. Uses of the material classes' names the tool does not follow (read by hand): ${unrecognised.length ? unrecognised.join(', ') : 'none'}. Addons not classified: ${unclassified.length ? check.unclassifiedAddons.join(', ') : 'none'}.
- Rows checked by hand: writers ${writerRows.filter((r) => r.checked).length} of ${writerRows.length}, materials ${mats.filter((m) => m.checked).length} of ${mats.length}.${staleNotes.length ? ' NOTES WHOSE ROW HAS MOVED (read again): ' + staleNotes.join(', ') : ''}
- (17 December's figures, from line searches, were wrong: "64 hooks" counted comments, "85 replaces" missed calls written
  over several lines, and the first parser count of 18 December, 158, filtered by pattern and missed replaces whose pattern
  is a variable. This count, by receiver, is the one to use.)

## 1. Writers
| file | line | function | used in | what it does | writes | replaces | three chunks rewritten (with what it calls) | inputs: uniforms · attributes · defines | shadows | lamps | fog | reached by | checked |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
`;
for (const r of writerRows)
  md += `| ${r.file} | ${r.line} | ${esc(r.name)} | ${usedIn('writer', r)} | ${esc(r.purpose) || '(none yet)'}${r.purposeBy === 'hand' ? '' : r.purpose ? ' *(its comment)*' : ''} | ${r.writes} | ${r.replaces} | ${r.chunks.join(', ')} | ${[r.uniforms.join(', '), r.attributes.join(', '), r.defines.join(', ')].map((x) => x || '–').join(' · ')} | ${yes(r.shadows)} | ${yes(r.lamps)} | ${yes(r.fog)} | ${esc(r.links.map((l) => l.kind + (l.where ? ' ' + l.where : '')).join('; '))} | ${r.checked ? 'yes' : ''} |\n`;
md += `
## 2. Installs
| file | line | kind | in | on | set up in | function given | writers it reaches | program cache key set here | what it is for |
|---|---|---|---|---|---|---|---|---|---|
`;
for (const i of installs) md += `| ${i.rel} | ${i.line} | ${i.machinery ? 'machinery' : esc(i.kind)} | ${esc(i.in)} | \`${esc(i.target)}\` | ${i.machinery ? '' : usedIn('install', i)} | ${esc(i.fn)} | ${esc(i.writers.join('; '))} | ${i.machinery ? '' : i.cacheKey ? 'yes' : '**no**'} | ${esc(i.purpose)} |\n`;
md += `
## 3. Materials with a shader of their own
| file | line | type | in | name | used in | what it does | inputs: uniforms · attributes · defines | lights flag | fog flag | transparent | shadows | lamps | fog | sun | time | three chunks | checked |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
`;
for (const m of mats)
  md += `| ${m.file} | ${m.line} | ${esc(m.type)} | ${esc(m.in)} | ${esc(m.name)} | ${usedIn('mat', m)} | ${esc(m.purpose) || '(none yet)'}${m.purposeBy === 'hand' ? '' : m.purpose ? ' *(its comment)*' : ''} | ${[m.uniforms.join(', '), m.attributes.join(', '), m.defines.join(', ')].map((x) => x || '–').join(' · ')} | ${esc(m.lights)} | ${esc(m.fogFlag)} | ${esc(m.transparent)} | ${m.resolved ? yes(m.shadows) : '?'} | ${m.resolved ? yes(m.lamps) : '?'} | ${m.resolved ? yes(m.fog) : '?'} | ${yes(m.sun)} | ${yes(m.time)} | ${m.chunks.join(', ')} | ${m.checked ? 'yes' : ''} |\n`;
md += `
## 4. three's addons in use, and the shaders they bring
| file | line | module | imported | shaders |
|---|---|---|---|---|
`;
for (const a of addons) md += `| ${a.file} | ${a.line} | ${a.module} | ${esc(a.names)} | ${esc(a.what)} |\n`;
md += `
## 5. Replaces with GLSL in them that are not on shader text (helpers and assembly)
| file | line | in | pattern |
|---|---|---|---|
`;
for (const r of replacesLoose) md += `| ${r.rel} | ${r.line} | ${esc(r.in)} | \`${esc(r.pattern)}\` |\n`;
md += `
## 6. Per-draw callbacks (renderer internals: three runs them around each draw; a new render layer must replace each)
| file | line | slot | on | in | what it does |
|---|---|---|---|---|---|
`;
for (const c of callbacks) md += `| ${c.file} | ${c.line} | ${c.slot} | \`${esc(c.on)}\` | ${esc(c.in)} | ${esc(c.comment)} |\n`;
md += `
## 7. Renderers (each \`new WebGLRenderer\`: a context of its own)
| file | line | in | what it is |
|---|---|---|---|
`;
for (const r of renderers) md += `| ${r.file} | ${r.line} | ${esc(r.in)} | ${esc(r.comment)} |\n`;

mkdirSync(join(ROOT, 'tools/baseline'), { recursive: true });
writeFileSync(join(ROOT, 'docs/shared/shader-inventory.md'), md);
const strip = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith('_') && k !== 'f'));
writeFileSync(
  join(ROOT, 'tools/baseline/shader-inventory.json'),
  JSON.stringify({ check, callbacks, renderers, writers: writerRows, installs: installs.map(strip), mats: mats.map(strip), addons, replacesLoose: replacesLoose.map(strip), replaceFiles }, null, 1),
);
console.log(JSON.stringify({ writers: writerRows.length, writes: writes.length, replaces: replacesRooted.length, replaceFiles: replaceFiles.length, loose: replacesLoose.length, installs: installs.length, mats: mats.length, callbacks: callbacks.length, renderers: renderers.length, notLinked: notLinked.length, unresolved: unresolved.length, stray: strayReplaces.length, staleNotes: staleNotes.length, unrecognised: unrecognised.length, files: parsed.size }));
