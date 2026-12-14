// WHERE A FRAME'S TIME GOES (r14, helper "perf"). `__review.prof(n)` runs n frames of the game by hand, as `time` does, and
// says for each what the script spent (the game's update, and the renderer's own work of issuing the draws) and what the
// graphics card spent (EXT_disjoint_timer_query_webgl2, one query for each pass in turn: the game's update, each shadow
// cascade, the picture, the post chain), with the draws and triangles of each pass. Nothing here imports anything: the same
// source is pasted by hand into a build that does not have it (the published index.html) so that both are measured the
// same way. `installProf(window)` puts `prof` on `window.__review`.
export function installProf(W) {
  const R = W.__review;
  if (!R || R.prof) return;
  const now = () => performance.now();
  let H = null; // (the hooks, put on once)
  const hookUp = () => {
    const g = W.__game;
    if (H && H.g === g) return H;
    const gfx = g.gfx,
      r = gfx.renderer,
      gl = r.getContext(),
      ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    H = { g, gl, ext, on: false, seg: [], cur: null, inShadow: false };
    const mark = (label) => {
      if (!H.on) return;
      const t = now(),
        info = r.info.render;
      if (H.cur) {
        H.cur.cpu = t - H.cur.t0;
        H.cur.calls = info.calls - H.cur.c0;
        H.cur.tris = info.triangles - H.cur.tr0;
        if (H.cur.q) gl.endQuery(H.ext.TIME_ELAPSED_EXT);
        H.seg.push(H.cur);
        H.cur = null;
      }
      if (label) {
        const q = H.ext ? gl.createQuery() : null;
        if (q) gl.beginQuery(H.ext.TIME_ELAPSED_EXT, q);
        H.cur = { label, t0: t, c0: info.calls, tr0: info.triangles, q };
      }
    };
    H.mark = mark;
    // the picture: from the start of Graphics.render to the post chain (the shadow cascades are cut out of it below)
    const gRender = gfx.render.bind(gfx);
    gfx.render = (dt) => {
      if (H.on) {
        r.info.reset();
        mark('render0');
      }
      try {
        gRender(dt);
      } finally {
        if (H.on) mark('after');
      }
    };
    const post = gfx.post,
      pRender = post.render.bind(post);
    post.render = (...a) => {
      mark('post');
      return pRender(...a);
    };
    const sm = r.shadowMap,
      smRender = sm.render.bind(sm);
    let k = 0;
    sm.render = (...a) => {
      // (every render call asks for the shadows; only the first of a frame draws them)
      if (!H.on || !sm.enabled || !sm.needsUpdate) return smRender(...a);
      H.inShadow = true;
      k = 0;
      try {
        return smRender(...a);
      } finally {
        H.inShadow = false;
        mark('pic');
      }
    };
    const setRT = r.setRenderTarget.bind(r);
    r.setRenderTarget = (rt, ...a) => {
      // (each cascade begins by setting its own map as the target)
      if (H.on && H.inShadow && rt && rt.texture && /shadowMap/.test(rt.texture.name || '')) mark('sh' + k++);
      return setRT(rt, ...a);
    };
    return H;
  };
  /** n frames by hand → { frames, wall, cpu: { frame, render, by pass }, gpu: { frame, by pass }, calls/tris by pass } */
  R.prof = async (n = 120, o = {}) => {
    const g = W.__game,
      h = hookUp(),
      gl = h.gl,
      f = g.__real || g._frame.bind(g),
      px = new Uint8Array(4);
    let vnow = Math.max(g.last || 0, now());
    const step = () => f((vnow += 1000 / 60));
    for (let i = 0; i < 5; i++) step();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const frames = [];
    const t0 = now();
    for (let i = 0; i < n; i++) {
      h.on = true;
      h.seg = [];
      const a = now();
      h.mark('upd');
      step();
      h.mark(null);
      const b = now();
      h.on = false;
      frames.push({ cpu: b - a, seg: h.seg });
      if (i % 10 === 9) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    }
    const wall = (now() - t0) / n;
    // the card's answers arrive later
    let disjoint = false;
    if (h.ext) {
      for (let tries = 0; tries < 200; tries++) {
        const last = frames[frames.length - 1].seg.filter((s) => s.q).pop();
        if (!last || gl.getQueryParameter(last.q, gl.QUERY_RESULT_AVAILABLE)) break;
        await new Promise((res) => setTimeout(res, 5));
      }
      disjoint = !!gl.getParameter(h.ext.GPU_DISJOINT_EXT);
    }
    const sum = {},
      add = (k, v) => (sum[k] = (sum[k] || 0) + v);
    let gpuAll = 0,
      gpuN = 0,
      cpuAll = 0;
    for (const fr of frames) {
      cpuAll += fr.cpu;
      let gf = 0,
        okF = true;
      for (const s of fr.seg) {
        const L = s.label === 'render0' ? 'pre' : s.label === 'after' ? 'end' : s.label;
        add('cpu.' + L, s.cpu);
        add('calls.' + L, s.calls);
        add('tris.' + L, s.tris);
        if (s.q) {
          if (gl.getQueryParameter(s.q, gl.QUERY_RESULT_AVAILABLE)) {
            const ns = gl.getQueryParameter(s.q, gl.QUERY_RESULT);
            add('gpu.' + L, ns / 1e6);
            gf += ns / 1e6;
          } else okF = false;
          gl.deleteQuery(s.q);
        }
      }
      if (h.ext && okF) {
        gpuAll += gf;
        gpuN++;
      }
    }
    const out = { frames: n, wall: +wall.toFixed(3), cpu: +(cpuAll / n).toFixed(3), gpu: gpuN ? +(gpuAll / gpuN).toFixed(3) : null, disjoint, by: {} };
    for (const k in sum) {
      const [kind, L] = k.split('.');
      const e = out.by[L] || (out.by[L] = {});
      e[kind] = kind === 'gpu' ? +(sum[k] / Math.max(1, gpuN)).toFixed(3) : kind === 'cpu' ? +(sum[k] / n).toFixed(3) : Math.round(sum[k] / n);
    }
    if (o.brief) {
      const b = {};
      for (const L in out.by) b[L] = [out.by[L].cpu, out.by[L].gpu, out.by[L].calls, out.by[L].tris];
      out.by = b;
    }
    return out;
  };
  /**
   * WHAT EACH DRAW IS (r15, helper "draws"). `__review.drawsBy(n, o)` runs n frames as `prof` does and sorts every draw the
   * renderer issues (all go through `renderBufferDirect`) by pass and by kind: a prop batch's near / far / glow / farglow
   * shape or shadow twin, the crowd, movers, and every other object by its name. → { pass: { kinds: { kind: draws }, mat:
   * material changes, top: [[what, draws]] } } (a frame's average). `o.top`: how many of the busiest objects to list (20).
   */
  R.drawsBy = async (n = 10, o = {}) => {
    const g = W.__game,
      h = hookUp(),
      r = h.g.gfx.renderer,
      S = g.world && g.world.scenery,
      kind = new Map();
    if (S && S.sc && S.sc.built)
      for (const b of S.sc.built) {
        const sz = b.n;
        const put = (m, k) => m && kind.set(m, [k, b.prop + (k === 'twin' ? '' : '') + ' x' + sz]);
        put(b.solid, 'near');
        put(b.glow, 'glow');
        put(b.lo, 'far');
        put(b.lg, 'farglow');
        put(b.twin, 'twin');
        if (b.solid) for (const ch of b.solid.children) if (!kind.has(ch)) put(ch, 'trim');
      }
    if (S && S.sc && S.sc._baked) for (const m of S.sc._baked) kind.set(m, ['glowbake', 'glowbake']);
    // (r16: the road's own meshes by what they are: a chunk's near or distance version (or a merged run of distance versions),
    //  and everything else the road builder makes)
    const TM = g.world && g.world.trackMesh;
    if (TM) {
      for (const c of TM.chunks) {
        for (const m of c.hi) kind.set(m, ['road-near', 'road-near:' + m.material.type]);
        for (const m of c.lo) kind.set(m, ['road-far', 'road-far:' + m.material.type]);
      }
      for (const T of [TM, ...(TM.subs || [])]) for (const m of T._runs || []) kind.set(m, ['road-run', 'road-run:' + m.material.type]);
      for (const T of [TM, ...(TM.subs || [])])
        for (const r of T.nearRuns || []) for (const m of r.slots) kind.set(m, ['road-nearrun', 'road-nearrun:' + m.material.type]);
      TM.group.traverse((o) => {
        if ((o.isMesh || o.isPoints || o.isLine) && !kind.has(o)) kind.set(o, ['road-other', 'road-other:' + (o.name || o.material.type)]);
      });
    }
    const sceneRoot = S && S.group;
    const land = new Set(),
      movG = new Set();
    if (S && S.islands) for (const i of S.islands) if (i.mesh) land.add(i.mesh);
    if (S && S.movers) for (const m of S.movers) if (m.grp) movG.add(m.grp);
    const cars = new Set();
    for (const m of [g.playerModel, ...(g.rivalModels || [])]) if (m) cars.add(m.group);
    for (const b of globalThis.__fleet || []) kind.set(b, ['car', 'fleet:' + b.name]);
    const what = (ob) => {
      const k = kind.get(ob);
      if (k) return k;
      for (let q = ob; q; q = q.parent)
        if (cars.has(q)) return ['car', (ob.material && (Array.isArray(ob.material) ? 'multi' : ob.material.type)) + ':' + (ob.name || ob.type)];
      let p = ob,
        inScn = false,
        path = ob.name || '';
      while (p) {
        if (p === sceneRoot) inScn = true;
        if (!path && p.name) path = p.name;
        p = p.parent;
      }
      if (land.has(ob) || (ob.userData && ob.userData.land)) return ['land', 'land'];
      if (/^movers:/.test(ob.name || '')) return ['mover', ob.name];
      // (the crowd: instanced figures of an unlit material straight under the scenery)
      const isCrowd =
        inScn &&
        (ob.isInstancedMesh || ob.isBatchedMesh) &&
        ob.parent === sceneRoot &&
        (ob.material === S.crowdMat || (ob.material && ob.material.type === 'MeshBasicMaterial'));
      let mv = false;
      for (let q = ob.parent; q && !mv; q = q.parent) mv = movG.has(q);
      const kd = isCrowd ? 'crowd' : mv ? 'mover' : inScn ? 'scenery-other' : Array.isArray(ob.material) ? 'multimat' : 'world-other';
      return [kd, (path || ob.type) + ':' + ((ob.material && ob.material.type) || '') + (ob.isInstancedMesh ? ':inst' : '')];
    };
    const rbd = r.renderBufferDirect;
    const acc = {};
    let lastMat = null,
      lastProg = null;
    r.renderBufferDirect = function (cam, scene, geo, mat, ob, grp) {
      if (h.on) {
        const L = h.cur ? (h.cur.label === 'render0' ? 'pic0' : h.cur.label) : '?';
        const A = acc[L] || (acc[L] = { kinds: {}, tk: {}, objs: new Map(), ot: new Map(), mat: 0, prog: 0, draws: 0 });
        const [kd, nm] = what(ob);
        A.kinds[kd] = (A.kinds[kd] || 0) + 1;
        const nt = ((geo.index ? geo.index.count : geo.attributes.position ? geo.attributes.position.count : 0) / 3) * (ob.isInstancedMesh ? ob.count : 1);
        A.tk[kd] = (A.tk[kd] || 0) + nt;
        A.objs.set(kd + ' ' + nm, (A.objs.get(kd + ' ' + nm) || 0) + 1);
        A.ot.set(kd + ' ' + nm, (A.ot.get(kd + ' ' + nm) || 0) + nt);
        A.draws++;
        if (mat !== lastMat) A.mat++;
        lastMat = mat;
        const pr = r.properties.get(mat).currentProgram;
        if (pr !== lastProg) A.prog++;
        lastProg = pr;
      }
      return rbd.apply(this, arguments);
    };
    try {
      await R.prof(n);
    } finally {
      r.renderBufferDirect = rbd;
    }
    const out = {};
    for (const L in acc) {
      const A = acc[L],
        k = {};
      for (const x in A.kinds) k[x] = +(A.kinds[x] / n).toFixed(1);
      out[L] = {
        draws: +(A.draws / n).toFixed(1),
        mat: +(A.mat / n).toFixed(1),
        prog: +(A.prog / n).toFixed(1),
        kinds: k,
        ktris: Object.fromEntries(Object.entries(A.tk).map(([x, v]) => [x, Math.round(v / n / 1000)])), // (thousands of triangles a frame, by kind)
        top: [...A.objs]
          .sort((a, b) => b[1] - a[1])
          .slice(0, o.top ?? 20)
          .map(([a, c]) => [a, +(c / n).toFixed(1)]),
      };
      // (THE CHEAPEST DRAWS (r16): every object kind sorted by its triangles a draw, fewest first, until `o.cheap` draws are
      //  counted: [what, draws, triangles a draw])
      if (o.cheap) {
        const all = [...A.objs].map(([a, c]) => [a, +(c / n).toFixed(1), Math.round(A.ot.get(a) / c)]).sort((p, q) => p[2] - q[2]);
        const ch = [];
        let sum = 0;
        for (const e of all) {
          if (sum >= o.cheap) break;
          ch.push(e);
          sum += e[1];
        }
        out[L].cheap = ch;
      }
    }
    return out;
  };
}
