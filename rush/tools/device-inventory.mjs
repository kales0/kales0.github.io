// THE DEVICE INVENTORY (step 2 of docs/shared/render-architecture-plan.md, 19 December): every place the game touches WebGL
// or three's renderer below its scene-drawing surface, read from the source with a parser, so the device layer (layer A) is
// designed against the real call sites and every one of them can be checked off as it moves behind it. The device itself
// (src/render/device/) is where they are meant to end up, and is not read.
//   node tools/device-inventory.mjs     writes docs/shared/device-inventory.md and tools/baseline/device-inventory.json
// What counts (each a category in the output):
//   CONTEXT     getContext('webgl'|'webgl2'|…) and renderer.getContext(): a raw WebGL context in hand
//   GL CALL     any call on a raw context: a name whose declaration or a later assignment takes it from getContext() (not
//               '2d'), or from an object's `gl` property (`gl = h.gl`), or a call on `<object>.gl` itself
//   RENDERER INTERNALS  renderer.properties, renderer.state, renderer.info (read), renderer.capabilities, renderer.extensions,
//               shadowMap.render or any renderer method replaced by assignment, renderer.getContext
//   READBACK    readRenderTargetPixels, readRenderTargetPixelsAsync, readPixels, getImageData on a WebGL canvas copy
//   TARGET      new WebGLRenderTarget / WebGLCubeRenderTarget / WebGL3DRenderTarget / WebGLArrayRenderTarget, and setRenderTarget
//   DRAW        renderer.render(...) calls: every pass the game draws, with what it draws
//   COMPILE     compile / compileAsync
//   STATE       setClearColor, setViewport, setScissor(Test), clear*, autoClear, toneMapping, outputColorSpace, setPixelRatio,
//               setSize, shadowMap.* settings
//   TIMING      EXT_disjoint_timer_query and its queries
//   LIFECYCLE   webglcontextlost / restored listeners, renderer.dispose(), forceContextLoss()
//   ADDON       three addons that own render targets or passes (EffectComposer, Reflector, PMREMGenerator, CSM, …)
//   TOOLS (in page)  code in tools/*.mjs that runs in the page and reaches the renderer (found by text: it is passed to the
//               browser as a function or a string)
// Also counted: renderer methods and three internals replaced (renderBufferDirect, a light's shadow.updateMatrices,
// WebGL2RenderingContext.prototype patched), state reads (getRenderTarget, getDrawingBufferSize, …), canvas copies of the
// drawing buffer (drawImage of a renderer's canvas), extension objects taken from renderer.extensions.get and used.
// SCOPES: `let`/`const` belong to their block and `var` to its function; parameters are renderers when three's callbacks
// hand one there (onBeforeRender's first, onBeforeCompile's second) or when a call in the file passes one there.
// A "renderer" is `renderer`, any `<object>.renderer`, or a name whose declaration or a later assignment in force where it
// is used (scopes are followed: `r` the renderer in one function and `r` a racer in another are told apart) takes its value
// from one of those or from `new WebGLRenderer`. A name bound to one of a renderer's parts (`const sm = renderer.shadowMap`)
// carries that part: its writes and calls are the renderer's. THE DRAWN PICTURE: a renderer's canvas (`domElement`, the
// canvas handed to `new WebGLRenderer({ canvas })`, `this.canvas` set from one, a name or a parameter bound to one, also a
// parameter of a helper in another file it is handed to) copied with drawImage or read with toDataURL/toBlob is a READBACK.
// TOOLS: page code in tools/ by text, with names bound to `gfx.renderer` and to its `getContext()` followed in the file.
import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import * as acorn from 'acorn';
import * as walk from 'acorn-walk';

const ROOT = process.cwd();
const files = [];
(function list(d) {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    // (the device itself, src/render/device/, is where all of this is meant to be: not listed)
    if (statSync(p).isDirectory()) {
      if (relative(ROOT, p).replace(/\\/g, '/') !== 'src/render/device') list(p);
    }
    else if (n.endsWith('.js')) files.push(p);
  }
})(join(ROOT, 'src'));
const relOf = (f) => relative(ROOT, f).replace(/\\/g, '/');
const textOf = (src, n) => src.slice(n.start, n.end);
const keyName = (k) => (k ? (k.type === 'Identifier' ? k.name : k.type === 'Literal' ? String(k.value) : k.type === 'PrivateIdentifier' ? '#' + k.name : '') : '');
const isFn = (n) => n && /^(FunctionExpression|ArrowFunctionExpression|FunctionDeclaration)$/.test(n.type);

const INTERNALS = new Set(['properties', 'state', 'capabilities', 'extensions', 'info', 'shadowMap', 'xr', 'getContext', 'debug']);
const STATE = new Set(['getRenderTarget', 'getDrawingBufferSize', 'getSize', 'getPixelRatio', 'getClearColor', 'getClearAlpha', 'getViewport', 'getScissor', 'getActiveCubeFace', 'getActiveMipmapLevel', 'setClearColor', 'setClearAlpha', 'setViewport', 'setScissor', 'setScissorTest', 'clear', 'clearColor', 'clearDepth', 'clearStencil', 'setPixelRatio', 'setSize', 'setDrawingBufferSize', 'resetState', 'setAnimationLoop', 'setOpaqueSort', 'setTransparentSort', 'copyFramebufferToTexture', 'copyTextureToTexture', 'initTexture', 'initRenderTarget']);
const STATE_PROPS = new Set(['autoClear', 'autoClearColor', 'autoClearDepth', 'autoClearStencil', 'toneMapping', 'toneMappingExposure', 'outputColorSpace', 'sortObjects', 'localClippingEnabled', 'clippingPlanes', 'shadowMap']);
const TARGETS = /^WebGL(Cube|3D|Array)?RenderTarget$/;
const ADDONS = /^(EffectComposer|RenderPass|UnrealBloomPass|OutputPass|ShaderPass|Reflector|Refractor|PMREMGenerator|CSM|CubeCamera|WebGLRenderer)$/;

const rows = [];
const push = (cat, f, n, src, anc, what) => rows.push({ cat, file: relOf(f), line: n.loc.start.line, in: enclosing(anc), code: textOf(src, n).replace(/\s+/g, ' ').slice(0, 110), what });
function enclosing(anc) {
  const names = [];
  for (let i = anc.length - 2; i >= 0; i--) {
    const a = anc[i];
    if (a.type === 'MethodDefinition') names.push(keyName(a.key));
    else if (a.type === 'FunctionDeclaration' && a.id) names.push(a.id.name);
    else if (a.type === 'VariableDeclarator' && isFn(a.init)) names.push(keyName(a.id));
    else if (a.type === 'Property' && isFn(a.value)) names.push(keyName(a.key));
    else if ((a.type === 'ClassDeclaration' || a.type === 'ClassExpression') && a.id) {
      names.push(a.id.name);
      break;
    }
    if (names.length >= 2) break;
  }
  return names.reverse().join('.') || '(top level)';
}

// HELPERS IN OTHER FILES: a renderer or its canvas handed to a function imported from another file makes that function's
// parameter one too (`addGlow(g, r.domElement, …)` in GarageStage → CarLight's `addGlow(ctx, src, …)`). The files are read
// twice: the first reading only collects these, the second makes the rows.
const handed = new Map(); // 'file|function|index' → 'renderer-param' | 'canvas-param'
const resolveImport = (f, spec) => (spec.startsWith('.') ? relOf(join(f, '..', spec)) : null);
for (const reading of [1, 2]) {
rows.length = 0;
for (const f of files) {
  const src = readFileSync(f, 'utf8');
  let ast;
  try {
    ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module', locations: true });
  } catch (e) {
    console.error('could not parse', relOf(f), e.message);
    process.exitCode = 1;
    continue;
  }
  // SCOPES: each function's (and the module's) own declarations, name → what it was bound to, so a name is judged by the
  // declaration that is really in force where it is used (`r` the renderer in one function, `r` a racer in another)
  const decls = new Map(); // scope node → Map(name → init node | 'param')
  // (`let`/`const` belong to their block, `var` to its function: a `const r` radius in an inner block does not hide the `r`
  //  renderer of the function around it)
  const scopeOf = (anc, kind) => {
    for (let i = anc.length - 1; i >= 0; i--) {
      const a = anc[i];
      if (isFn(a) || a.type === 'Program') return a;
      if (kind !== 'var' && /^(BlockStatement|ForStatement|ForInStatement|ForOfStatement|SwitchStatement|StaticBlock)$/.test(a.type)) return a;
    }
    return ast;
  };
  walk.ancestor(ast, {
    VariableDeclarator(n, _s, anc) {
      if (n.id.type !== 'Identifier') return;
      const declNode = anc[anc.length - 2];
      const sc = scopeOf(anc.slice(0, -2), declNode && declNode.kind);
      if (!decls.has(sc)) decls.set(sc, new Map());
      decls.get(sc).set(n.id.name, n.init || null);
    },
    Function(n, _s, anc) {
      if (!decls.has(n)) decls.set(n, new Map());
      // PARAMETERS: three's callbacks hand the renderer in a known place (`onBeforeRender(renderer, …)`, `onAfterRender`,
      // `onBeforeShadow`, `onAfterShadow` first; `onBeforeCompile(shader, renderer)` second); any other function's parameter
      // is a renderer when a call of that function in this file passes one there (resolved below, `paramRoles`)
      const p = anc[anc.length - 2];
      const slot = p && p.type === 'AssignmentExpression' && p.right === n && p.left.type === 'MemberExpression' ? keyName(p.left.property) : '';
      n.params.forEach((q, i) => {
        if (q.type !== 'Identifier') return;
        const role = (/^on(Before|After)(Render|Shadow)$/.test(slot) && i === 0) || (slot === 'onBeforeCompile' && i === 1) ? 'renderer-param' : 'param';
        decls.get(n).set(q.name, role);
      });
    },
  });
  // (later assignments count too: `let gl = null; … gl = canvas.getContext('webgl2')`)
  const assigned = new Map(); // scope node → Map(name → [right-hand sides])
  const declScope = (name, anc) => {
    for (let i = anc.length - 1; i >= 0; i--) if (decls.get(anc[i]) && decls.get(anc[i]).has(name)) return anc[i];
    return null;
  };
  walk.ancestor(ast, {
    AssignmentExpression(n, _s, anc) {
      if (n.left.type !== 'Identifier') return;
      const sc = declScope(n.left.name, anc);
      if (!sc) return;
      if (!assigned.has(sc)) assigned.set(sc, new Map());
      const m = assigned.get(sc);
      if (!m.has(n.left.name)) m.set(n.left.name, []);
      m.get(n.left.name).push(n.right);
    },
  });
  const valuesOf = (name, anc) => {
    const sc = declScope(name, anc);
    if (!sc) return [];
    const init = decls.get(sc).get(name);
    return [init, ...((assigned.get(sc) && assigned.get(sc).get(name)) || [])].filter((x) => x && typeof x === 'object');
  };
  const bindingOf = (name, anc) => {
    for (let i = anc.length - 1; i >= 0; i--) {
      const m = decls.get(anc[i]);
      if (m && m.has(name)) return m.get(name);
    }
    return undefined;
  };
  const isRendererExpr = (t) => /(^|\.)renderer$|new WebGLRenderer\(/.test(t);
  const isRenderer = (e, anc, depth = 0) => {
    if (!e || depth > 6) return false;
    if (e.type === 'MemberExpression') return keyName(e.property) === 'renderer';
    if (e.type === 'Identifier') {
      if (e.name === 'renderer') return true;
      if (bindingOf(e.name, anc) === 'renderer-param') return true;
      return valuesOf(e.name, anc).some((v) => isRendererExpr(textOf(src, v)) || (v.type === 'Identifier' && v.name !== e.name && isRenderer(v, anc, depth + 1)));
    }
    return false;
  };
  // THE DRAWN PICTURE: a renderer's canvas (`renderer.domElement`, a context's `.canvas`), a name bound to one, or a
  // parameter that a call in this file (or in a file importing the function) hands one to. Copying it with drawImage is a
  // readback (`device.capture()` takes these over).
  const isCanvas = (e, anc, depth = 0) => {
    if (!e || depth > 6) return false;
    if (e.type === 'MemberExpression') {
      const k = keyName(e.property);
      if (e.object.type === 'ThisExpression' && canvasMembers.has(k)) return true;
      return (k === 'domElement' && isRenderer(e.object, anc)) || (k === 'canvas' && (isGl(e.object, anc) || /(^|\.)(renderer|gl)$/.test(textOf(src, e.object))));
    }
    if (e.type === 'Identifier') {
      if (bindingOf(e.name, anc) === 'canvas-param') return true;
      return valuesOf(e.name, anc).some((v) => canvasInits.has(v) || (v.type !== 'Identifier' || v.name !== e.name ? isCanvas(v, anc, depth + 1) : false));
    }
    return false;
  };
  // (a canvas made first and handed to the renderer, `new WebGLRenderer({ canvas })`, is the renderer's canvas too, and so is
  //  `this.canvas` when it is that canvas or is set from a renderer's: Trophy.js)
  const canvasInits = new Set(),
    canvasMembers = new Set();
  const markThis = (v) => {
    if (v && v.type === 'AssignmentExpression' && v.left.type === 'MemberExpression' && v.left.object.type === 'ThisExpression') canvasMembers.add(keyName(v.left.property));
  };
  for (let pass = 0; pass < 2; pass++)
    walk.ancestor(ast, {
      NewExpression(n, _s, anc) {
        if (keyName(n.callee.type === 'MemberExpression' ? n.callee.property : n.callee) !== 'WebGLRenderer') return;
        const o = n.arguments[0];
        const pr = o && o.type === 'ObjectExpression' && o.properties.find((q) => q.type === 'Property' && keyName(q.key) === 'canvas');
        if (!pr) return;
        const V = pr.value;
        if (V.type === 'Identifier')
          for (const v of valuesOf(V.name, anc)) {
            canvasInits.add(v);
            markThis(v);
          }
        else if (V.type === 'MemberExpression' && V.object.type === 'ThisExpression') canvasMembers.add(keyName(V.property));
      },
      AssignmentExpression(n, _s, anc) {
        if (n.left.type === 'MemberExpression' && n.left.object.type === 'ThisExpression' && isCanvas(n.right, anc)) canvasMembers.add(keyName(n.left.property));
      },
    });
  const isGl = (e, anc) => {
    if (!e) return false;
    if (e.type === 'MemberExpression') return keyName(e.property) === 'gl'; // (a context carried on an object: `h.gl`)
    if (e.type !== 'Identifier') return false;
    return valuesOf(e.name, anc).some((v) => {
      const t = textOf(src, v);
      return (/getContext\(/.test(t) && !/getContext\(\s*['"]2d['"]/.test(t)) || /\.gl$/.test(t);
    });
  };
  // PARAMETERS FROM CALL SITES: a function (or method) whose call somewhere in this file passes a renderer at position i
  // takes a renderer there (`this._reverseHooks(renderer)` → `_reverseHooks(r)`); run twice, so a renderer handed on twice
  // is followed too
  const fnsByName = new Map();
  walk.ancestor(ast, {
    Function(n, _s, anc) {
      const p = anc[anc.length - 2];
      const nm = n.id ? n.id.name : p && (p.type === 'MethodDefinition' || p.type === 'Property') ? keyName(p.key) : p && p.type === 'VariableDeclarator' ? keyName(p.id) : null;
      if (nm) (fnsByName.get(nm) || fnsByName.set(nm, []).get(nm)).push(n);
    },
  });
  const imported = new Map(); // local name → [declaring file, its exported name]
  for (const st of ast.body)
    if (st.type === 'ImportDeclaration') {
      const from = resolveImport(f, st.source.value);
      if (from) for (const sp of st.specifiers) if (sp.type === 'ImportSpecifier') imported.set(sp.local.name, [from, keyName(sp.imported)]);
    }
  const setRole = (fn, i, role) => {
    const q = fn.params[i];
    if (q && q.type === 'Identifier' && decls.get(fn)) decls.get(fn).set(q.name, role);
  };
  for (const [k, role] of handed) {
    const [file, nm, i] = k.split('|');
    if (file === relOf(f) && fnsByName.has(nm)) for (const fn of fnsByName.get(nm)) setRole(fn, +i, role);
  }
  for (let pass = 0; pass < 2; pass++)
    walk.ancestor(ast, {
      CallExpression(n, _s, anc) {
        const c = n.callee,
          nm = c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' ? keyName(c.property) : null;
        if (!nm) return;
        n.arguments.forEach((a, i) => {
          const role = isRenderer(a, anc) ? 'renderer-param' : isCanvas(a, anc) ? 'canvas-param' : null;
          if (!role) return;
          if (fnsByName.has(nm)) for (const fn of fnsByName.get(nm)) setRole(fn, i, role);
          else if (c.type === 'Identifier' && imported.has(nm)) handed.set(imported.get(nm).join('|') + '|' + i, role);
        });
      },
    });
  if (reading === 1) continue;
  // a name bound to one of a renderer's parts (`const sm = renderer.shadowMap`)
  // (any chain that starts at a renderer and goes into one of its internals: `r.shadowMap`, `r.state.buffers.depth`,
  //  `r.extensions.get('EXT_clip_control')`; returns the path after the renderer, or null)
  const chainPath = (node, anc) => {
    const segs = [];
    let x = node;
    while (x) {
      if (x.type === 'MemberExpression') {
        segs.unshift(keyName(x.property));
        x = x.object;
      } else if (x.type === 'CallExpression' && x.callee.type === 'MemberExpression') {
        segs.unshift(keyName(x.callee.property) + '()');
        x = x.callee.object;
      } else break;
    }
    if (!segs.length || !INTERNALS.has(segs[0].replace('()', '')) || !isRenderer(x, anc)) return null;
    return segs.join('.');
  };
  const partOf = (e, anc) => {
    if (!e || e.type !== 'Identifier') return null;
    const b = bindingOf(e.name, anc);
    if (!b || typeof b !== 'object') return null;
    return chainPath(b, anc);
  };
  const protoNames = new Set();
  walk.full(ast, (n) => {
    if (n.type === 'VariableDeclarator' && n.init && /^(WebGL2?RenderingContext|WebGLRenderer)\.prototype$/.test(textOf(src, n.init)) && n.id.type === 'Identifier') protoNames.add(n.id.name);
  });
  walk.ancestor(ast, {
    CallExpression(n, _s, anc) {
      const c = n.callee;
      if (c.type === 'Identifier' && imported.has(c.name) && n.arguments.some((a) => isCanvas(a, anc))) return push('READBACK', f, n, src, anc, 'the drawn picture handed to ' + c.name + ' (' + imported.get(c.name)[0] + ')');
      if (c.type !== 'MemberExpression') return;
      const m = keyName(c.property),
        obj = c.object;
      if ((m === 'dispose' || m === 'forceContextLoss') && isRenderer(obj, anc)) return push('LIFECYCLE', f, n, src, anc, 'renderer.' + m + '()');
      if ((m === 'addEventListener' || m === 'removeEventListener') && n.arguments[0] && n.arguments[0].type === 'Literal' && /^webglcontext(lost|restored|creationerror)$/.test(n.arguments[0].value)) return push('LIFECYCLE', f, n, src, anc, n.arguments[0].value);
      if ((m === 'toDataURL' || m === 'toBlob') && isCanvas(obj, anc)) return push('READBACK', f, n, src, anc, "the renderer's canvas read: " + m);
      if (m === 'drawImage' && isCanvas(n.arguments[0], anc)) return push('READBACK', f, n, src, anc, 'canvas copy: drawImage(' + textOf(src, n.arguments[0]).slice(0, 30) + ')');
      if (m === 'get' && obj.type === 'MemberExpression' && keyName(obj.property) === 'extensions' && isRenderer(obj.object, anc)) return push('RENDERER INTERNALS', f, n, src, anc, 'renderer.extensions.get(' + (n.arguments[0] ? textOf(src, n.arguments[0]) : '') + ')');
      if (m === 'getContext') {
        const a = n.arguments[0];
        if (isRenderer(obj, anc)) push('CONTEXT', f, n, src, anc, "the renderer's own context");
        else if (a && a.type === 'Literal' && a.value !== '2d') push('CONTEXT', f, n, src, anc, 'a context of its own: ' + a.value);
        else if (!a) push('CONTEXT', f, n, src, anc, 'getContext() on something not known as a renderer: read by hand');
        return;
      }
      if (/^readRenderTargetPixels(Async)?$|^readPixels$/.test(m)) return push('READBACK', f, n, src, anc, m);
      if (/^(beginQuery|endQuery|getQueryParameter|getQuery|createQuery|deleteQuery|queryCounterEXT|beginQueryEXT|endQueryEXT)$/.test(m)) return push('TIMING', f, n, src, anc, m);
      if (isGl(obj, anc)) return push('GL CALL', f, n, src, anc, 'gl.' + m);
      if (partOf(obj, anc)) return push('RENDERER INTERNALS', f, n, src, anc, 'renderer.' + partOf(obj, anc) + '.' + m + '()');
      if (/^readRenderTargetPixels(Async)?$|^readPixels$/.test(m)) return push('READBACK', f, n, src, anc, m);
      if (m === 'setRenderTarget') return push('TARGET', f, n, src, anc, 'setRenderTarget');
      if (m === 'setSize' && obj.type === 'CallExpression' && keyName(obj.callee.property) === 'getRenderTarget') return push('TARGET', f, n, src, anc, 'a target an addon owns, resized: ' + textOf(src, obj).slice(0, 40));
      if (m === 'render' && (isRenderer(obj, anc) || n.arguments.length >= 2)) {
        const a0 = n.arguments[0];
        if (isRenderer(obj, anc) || (a0 && /scene|Scene|_scene/.test(textOf(src, a0)))) return push('DRAW', f, n, src, anc, 'render(' + n.arguments.map((x) => textOf(src, x).slice(0, 24)).join(', ') + ')');
      }
      if (/^compile(Async)?$/.test(m) && isRenderer(obj, anc)) return push('COMPILE', f, n, src, anc, m);
      if (STATE.has(m) && isRenderer(obj, anc)) return push('STATE', f, n, src, anc, m);
      if (/^(beginQuery|endQuery|getQueryParameter|createQuery|deleteQuery)$/.test(m)) return push('TIMING', f, n, src, anc, m);
      if (m === 'getExtension') return push('RENDERER INTERNALS', f, n, src, anc, 'getExtension(' + (n.arguments[0] ? textOf(src, n.arguments[0]) : '') + ')');
    },
    MemberExpression(n, _s, anc) {
      const p = anc[anc.length - 2];
      if (p && p.type === 'CallExpression' && p.callee === n) return; // (calls handled above)
      const m = keyName(n.property);
      if (isRenderer(n.object, anc) && INTERNALS.has(m)) {
        // (a write to one of the renderer's methods or parts: shadowMap.render replaced, …)
        const asg = anc.find((a, i) => a.type === 'AssignmentExpression' && i >= anc.length - 4 && a.left.start <= n.start && a.left.end >= n.end);
        push('RENDERER INTERNALS', f, n, src, anc, 'renderer.' + m + (asg ? ' (written)' : ''));
      } else if (isRenderer(n.object, anc) && STATE_PROPS.has(m)) push('STATE', f, n, src, anc, 'renderer.' + m);
    },
    AssignmentExpression(n, _s, anc) {
      // a renderer method replaced: `renderer.render = …`, `r.shadowMap.render = …`
      const L = n.left;
      if (L.type === 'MemberExpression' && L.object.type === 'Identifier' && protoNames.has(L.object.name)) push('RENDERER INTERNALS', f, n, src, anc, 'prototype patched: ' + textOf(src, L));
      else if (L.type === 'MemberExpression' && /^(render|compile|compileAsync|setRenderTarget|readRenderTargetPixels|readRenderTargetPixelsAsync)$/.test(keyName(L.property)) && (isRenderer(L.object, anc) || (L.object.type === 'MemberExpression' && isRenderer(L.object.object, anc))))
        push('RENDERER INTERNALS', f, n, src, anc, 'method replaced: ' + textOf(src, L));
      else if (L.type === 'MemberExpression' && partOf(L.object, anc)) push('RENDERER INTERNALS', f, n, src, anc, 'renderer.' + partOf(L.object, anc) + '.' + keyName(L.property) + ' (written)');
      else if (L.type === 'MemberExpression' && isRenderer(L.object, anc) && !STATE_PROPS.has(keyName(L.property))) push('RENDERER INTERNALS', f, n, src, anc, 'renderer method replaced: ' + textOf(src, L));
      else if (L.type === 'MemberExpression' && /^(WebGL2?RenderingContext|WebGLRenderer|WebGLShadowMap|WebGLState|Material|Object3D|Mesh)\.prototype\.\w+$/.test(textOf(src, L))) push('RENDERER INTERNALS', f, n, src, anc, 'prototype patched: ' + textOf(src, L));
      else if (L.type === 'MemberExpression' && /^(updateMatrices|renderBufferDirect|renderBufferImmediate|getProgramCacheKey)$/.test(keyName(L.property))) push('RENDERER INTERNALS', f, n, src, anc, 'three internal replaced: ' + textOf(src, L).slice(0, 40));
    },
    VariableDeclarator(n, _s, anc) {
      if (n.init && /^(WebGL2?RenderingContext|WebGLRenderer)\.prototype$/.test(textOf(src, n.init)) && n.id.type === 'Identifier') protoNames.add(n.id.name);
    },
    NewExpression(n, _s, anc) {
      const nm = keyName(n.callee.type === 'MemberExpression' ? n.callee.property : n.callee);
      if (TARGETS.test(nm)) push('TARGET', f, n, src, anc, 'new ' + nm);
      else if (ADDONS.test(nm)) push('ADDON', f, n, src, anc, 'new ' + nm);
    },
  });
}
}

// (one row per site: the same node reached by two rules is kept once)
{
  const seen = new Set();
  for (let i = rows.length - 1; i >= 0; i--) {
    const k = rows[i].file + ':' + rows[i].line + ':' + rows[i].code;
    if (seen.has(k)) rows.splice(i, 1);
    else seen.add(k);
  }
}
// TOOLS: code in tools/*.mjs that runs in the page (inside page.evaluate and the like) and reaches the renderer; found by
// text, since it is written as strings or functions passed to the browser. The planned check must cover these too.
const toolsDir = join(ROOT, 'tools');
// Names bound to the renderer (`R = G.gfx.renderer`) or to its context (`gl = R.getContext()`) in the same file count too.
// (This file is skipped: its patterns are not page code.)
const PARTS = 'info|properties|state|shadowMap|getContext|capabilities|extensions|readRenderTargetPixels\\w*|setRenderTarget|render|compile\\w*|domElement';
for (const n of readdirSync(toolsDir)) {
  if (!/\.(mjs|js)$/.test(n) || n === 'device-inventory.mjs') continue;
  const lines = readFileSync(join(toolsDir, n), 'utf8').split('\n');
  const rNames = new Set(['renderer']),
    glNames = new Set();
  for (const l of lines) {
    for (const m of l.matchAll(/\b(\w+)\s*=\s*[\w.]*\bgfx\.renderer\b(?!\.)/g)) rNames.add(m[1]);
  }
  for (const l of lines) for (const m of l.matchAll(/\b(\w+)\s*=\s*([\w.]+)\.getContext\(\s*\)/g)) if (rNames.has(m[2].split('.').pop()) || /gfx\.renderer$/.test(m[2])) glNames.add(m[1]);
  const rRe = new RegExp('\\b(?:' + [...rNames].join('|') + ')\\.(' + PARTS + ')\\b'),
    glRe = glNames.size ? new RegExp('\\b(?:' + [...glNames].join('|') + ')\\.(\\w+)\\(') : null;
  lines.forEach((l, i) => {
    const m = rRe.exec(l),
      g = glRe && glRe.exec(l);
    if (m && (m[0].startsWith('renderer.') ? /__game|gfx|renderer/.test(l) : true)) rows.push({ cat: 'TOOLS (in page)', file: 'tools/' + n, line: i + 1, in: '', code: l.trim().slice(0, 110), what: 'renderer.' + m[1] });
    else if (g) rows.push({ cat: 'TOOLS (in page)', file: 'tools/' + n, line: i + 1, in: '', code: l.trim().slice(0, 110), what: 'gl.' + g[1] });
  });
}
const cats = ['CONTEXT', 'GL CALL', 'RENDERER INTERNALS', 'READBACK', 'TIMING', 'TARGET', 'DRAW', 'COMPILE', 'STATE', 'LIFECYCLE', 'ADDON', 'TOOLS (in page)'];
rows.sort((a, b) => cats.indexOf(a.cat) - cats.indexOf(b.cat) || a.file.localeCompare(b.file) || a.line - b.line);
const byCat = Object.fromEntries(cats.map((c) => [c, rows.filter((r) => r.cat === c)]));
const byFile = {};
for (const r of rows) byFile[r.file] = (byFile[r.file] || 0) + 1;
const esc = (s) => String(s).replace(/\|/g, '\\|');
let md = `# Device inventory (made by \`node tools/device-inventory.mjs\`; do not edit by hand)

Step 2 of \`render-architecture-plan.md\`: every place the game touches WebGL or three's renderer below drawing a scene,
read from the source with a parser, OUTSIDE the device (src/render/device/, where all of it is meant to end up). The device
layer (layer A) takes each of these; a row goes from this list when its site goes through the device, with the reference
pictures unchanged.

Totals: ${cats.map((c) => c.toLowerCase() + ' ' + byCat[c].length).join(', ')}. In ${Object.keys(byFile).length} files: ${Object.entries(byFile)
  .sort((a, b) => b[1] - a[1])
  .map(([k, v]) => k.replace('src/', '') + ' ' + v)
  .join(', ')}.
`;
for (const c of cats) {
  md += `\n## ${c} (${byCat[c].length})\n| file | line | in | what | code |\n|---|---|---|---|---|\n`;
  for (const r of byCat[c]) md += `| ${r.file} | ${r.line} | ${esc(r.in)} | ${esc(r.what)} | \`${esc(r.code)}\` |\n`;
}
mkdirSync(join(ROOT, 'tools/baseline'), { recursive: true });
writeFileSync(join(ROOT, 'docs/shared/device-inventory.md'), md);
writeFileSync(join(ROOT, 'tools/baseline/device-inventory.json'), JSON.stringify({ rows }, null, 1));
console.log(JSON.stringify({ total: rows.length, ...Object.fromEntries(cats.map((c) => [c, byCat[c].length])), files: Object.keys(byFile).length }));
