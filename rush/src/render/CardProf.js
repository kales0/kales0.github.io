// WHAT THE CARD SPENDS ON EACH THING IN THE PICTURE (r17, helper "card"). `__gpuBy(n, top)` runs n frames by hand and times
// every draw of the picture pass on the card (one timer query a draw), summed by family (sky, ground, road, land, the
// player's car, rivals, scenery near / far / glow ..., movers) and by object. A measuring tool only: nothing calls it.
/* eslint-disable */
export function installGpuBy() {
  if (typeof window === 'undefined' || window.__gpuBy) return;
  window.__gpuBy = async (n = 20, top = 25) => {
    const W = window,
      g = W.__game,
      gfx = g.gfx,
      r = gfx.renderer;
    const S = g.world && g.world.scenery,
      TM = g.world && g.world.trackMesh,
      kind = new Map();
    if (S && S.sc && S.sc.built)
      for (const b of S.sc.built) {
        const put = (m, k) => m && kind.set(m, [k, b.prop]);
        put(b.solid, 'near');
        put(b.glow, 'glow');
        put(b.lo, 'far');
        put(b.lg, 'farglow');
        put(b.twin, 'twin');
        if (b.solid) for (const ch of b.solid.children) if (!kind.has(ch)) put(ch, 'trim');
      }
    if (S && S.sc && S.sc._baked) for (const m of S.sc._baked) kind.set(m, ['glowbake', 'glowbake']);
    if (TM)
      TM.group.traverse((o) => {
        if (o.isMesh || o.isPoints || o.isLine) kind.set(o, ['road', (o.name || '') + ':' + o.material.type + (o.material.transparent ? 'T' : '')]);
      });
    if (g.world.ground) kind.set(g.world.ground.mesh, ['ground', g.world.ground.constructor.name]);
    kind.set(g.world.sky.mesh, ['sky', 'dome']);
    const cars = new Set();
    for (const m of [g.playerModel, ...(g.rivalModels || [])]) if (m) cars.add(m.group);
    const player = g.playerModel && g.playerModel.group;
    const land = new Set();
    if (S && S.islands) for (const i of S.islands) if (i.mesh) land.add(i.mesh);
    const movG = new Set();
    if (S && S.movers) for (const m of S.movers) if (m.grp) movG.add(m.grp);
    const root = S && S.group;
    const what = (ob) => {
      const k = kind.get(ob);
      if (k) return k;
      for (let q = ob; q; q = q.parent)
        if (cars.has(q)) return [q === player ? 'car-player' : 'car-rival', (ob.name || ob.type) + ':' + (ob.material && ob.material.type)];
      if (land.has(ob) || (ob.userData && ob.userData.land)) return ['land', 'land'];
      let inS = false,
        mv = false,
        path = ob.name || '';
      for (let p = ob; p; p = p.parent) {
        if (p === root) inS = true;
        if (movG.has(p)) mv = true;
        if (!path && p.name) path = p.name;
      }
      const mt = ob.material
        ? Array.isArray(ob.material)
          ? 'multi'
          : ob.material.type + (ob.material.transparent ? 'T' : '') + (ob.material.blending === 2 ? '+' : '')
        : '';
      if (/^movers:/.test(ob.name || '')) return ['mover', ob.name + ':' + mt];
      return [mv ? 'mover' : inS ? 'scen-other' : 'world-other', (path || ob.type) + ':' + mt + (ob.isInstancedMesh ? ':inst' : '')];
    };
    // (draws of the shadow pass are not the picture's: the device says when it runs (render/device/Device.js); a build from
    //  before the device, which this may be pasted into, has its pass wrapped for the time of the run)
    const dev = gfx.device;
    let inSh = false;
    const sm = r.shadowMap,
      smR = sm.render;
    if (!dev)
      sm.render = function (...a) {
        inSh = true;
        try {
          return smR.apply(this, a);
        } finally {
          inSh = false;
        }
      };
    const shadowing = dev ? () => dev.shadows.drawing : () => inSh;
    // (each draw of the picture timed on the card's clock: the device tells of each draw and keeps the clock
    //  (render/device/Device.js `observeDraws`, `timers`, `finish`); a build from before the device gets the same made here)
    let T, finish, watch, unwatch;
    if (dev) {
      T = dev.timers;
      finish = () => dev.finish();
      watch = (o) => dev.observeDraws(o);
      unwatch = (o) => dev.unobserveDraws(o);
    } else {
      const gl = r.getContext(),
        ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'),
        px = new Uint8Array(4),
        rbd = r.renderBufferDirect;
      finish = () => {
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); // (a read on its way leaves a pixel buffer bound: render/device/Device.js)
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      };
      T = ext && {
        begin() {
          const q = gl.createQuery();
          gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
          return q;
        },
        end: () => gl.endQuery(ext.TIME_ELAPSED_EXT),
        ready: (q) => !!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE),
        ms(q) {
          const ns = gl.getQueryParameter(q, gl.QUERY_RESULT);
          gl.deleteQuery(q);
          return ns / 1e6;
        },
      };
      watch = (o) => {
        r.renderBufferDirect = function (cam, sc, geo, mat, ob) {
          const t = o.before(ob, mat);
          try {
            return rbd.apply(this, arguments);
          } finally {
            o.after(t);
          }
        };
      };
      unwatch = () => (r.renderBufferDirect = rbd);
    }
    if (!T) {
      if (!dev) sm.render = smR;
      return { err: 'no GPU timer in this browser (EXT_disjoint_timer_query_webgl2)' };
    }
    const pend = [];
    let on = false;
    const observer = {
      before(ob, mat) {
        if (!on || shadowing() || r.getRenderTarget() !== gfx.post.sceneRT) return null;
        return [T.begin(), ob, mat];
      },
      after(t) {
        if (!t) return;
        T.end();
        pend.push([t[0], what(t[1]), t[2].transparent]);
      },
    };
    watch(observer);
    const f = g.__real || g._frame.bind(g);
    let vnow = Math.max(g.last || 0, performance.now());
    try {
      for (let i = 0; i < 3; i++) f((vnow += 1000 / 60));
      on = true;
      for (let i = 0; i < n; i++) f((vnow += 1000 / 60));
      on = false;
    } finally {
      unwatch(observer);
      if (!dev) sm.render = smR;
    }
    finish();
    for (let t = 0; t < 400; t++) {
      const l = pend[pend.length - 1];
      if (!l || T.ready(l[0])) break;
      await new Promise((res) => setTimeout(res, 5));
    }
    const fam = {},
      obj = {};
    let tot = 0;
    for (const [q, [k, nm]] of pend) {
      const ms = T.ms(q);
      tot += ms;
      fam[k] = (fam[k] || 0) + ms;
      obj[k + ' ' + nm] = (obj[k + ' ' + nm] || 0) + ms;
    }
    const r3 = (v) => +(v / n).toFixed(3);
    return {
      total: r3(tot),
      draws: pend.length / n,
      fam: Object.fromEntries(
        Object.entries(fam)
          .sort((a, b) => b[1] - a[1])
          .map(([a, b]) => [a, r3(b)]),
      ),
      top: Object.entries(obj)
        .sort((a, b) => b[1] - a[1])
        .slice(0, top)
        .map(([a, b]) => [a, r3(b)]),
    };
  };
  // (A `__perf` SWITCH BOTH WAYS IN ONE FROZEN MOMENT, as `__review.abFeature` does for its own switches: `__abPerf(key)` draws
  //  the picture standing on screen with `__perf[key]` false, true and false again → onOff / onOn: per cent of pixels that
  //  differ by more than `tol` (sum of RGB), by anything, and the largest difference. Take the still first (`at`, `cam`).)
  window.__abPerf = async (key, tol = 30) => {
    const G = window.__game.gfx,
      D = G.device, // (the picture and its copy: the device's; a build from before it, the renderer's canvas)
      src = D ? D.picture : G.renderer.domElement,
      W = src.width,
      H = src.height,
      P = (globalThis.__perf = globalThis.__perf || {});
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const cx = cv.getContext('2d', { willReadFrequently: true }),
      bl = G.fx.blur;
    const grab = () => {
      G.render(0);
      if (D) D.capture(cx, 0, 0);
      else cx.drawImage(src, 0, 0);
      return cx.getImageData(0, 0, W, H).data;
    };
    const wait = () => new Promise((r) => setTimeout(r, 300));
    const take = async (v) => {
      P[key] = v;
      for (let i = 0; i < 6; i++) G.render(0);
      await wait();
      return grab();
    };
    G.fx.blur = 0;
    let a, b, c;
    try {
      a = await take(false);
      b = await take(true);
      c = await take(false);
    } finally {
      P[key] = false;
      G.fx.blur = bl;
    }
    const cmp = (p, q) => {
      let n = 0,
        any = 0,
        mx = 0;
      for (let i = 0; i < W * H; i++) {
        const d = Math.abs(p[i * 4] - q[i * 4]) + Math.abs(p[i * 4 + 1] - q[i * 4 + 1]) + Math.abs(p[i * 4 + 2] - q[i * 4 + 2]);
        if (d > tol) n++;
        if (d) any++;
        if (d > mx) mx = d;
      }
      return [+((100 * n) / (W * H)).toFixed(3), +((100 * any) / (W * H)).toFixed(2), mx];
    };
    // (where the switch changed pixels by more than tol: a coarse map, 16 x 9 cells, of how many)
    const cells = {};
    for (let i = 0; i < W * H; i++) {
      const d = Math.abs(a[i * 4] - b[i * 4]) + Math.abs(a[i * 4 + 1] - b[i * 4 + 1]) + Math.abs(a[i * 4 + 2] - b[i * 4 + 2]);
      const e = Math.abs(a[i * 4] - c[i * 4]) + Math.abs(a[i * 4 + 1] - c[i * 4 + 1]) + Math.abs(a[i * 4 + 2] - c[i * 4 + 2]);
      if (d > tol && e <= tol) {
        const k = Math.floor(((i % W) * 16) / W) + ',' + Math.floor((Math.floor(i / W) * 9) / H);
        cells[k] = (cells[k] || 0) + 1;
      }
    }
    return { onOff: cmp(a, b), onOn: cmp(a, c), cells };
  };
  // (THE TABLE: at track metre s (the seat), `prof(60)` five times each with this round's switches off (the old way) and on,
  //  alternated, medians → [wall, cpu, gpu, sh0+sh1+sh2 gpu, pic gpu, post gpu, pic calls, all calls]; and `__gpuBy` families.)
  window.__cardTable = async (s, n = 5, keys = ['noNoseFirst', 'noProgSort', 'noShadowSkip']) => {
    const P = (globalThis.__perf = globalThis.__perf || {}),
      R = window.__review,
      set = (v) => {
        for (const k of keys) P[k] = v;
      };
    const med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
    const rows = { old: [], now: [] };
    try {
      for (let i = 0; i < n * 2; i++) {
        const old = i % 2 === 0;
        set(old);
        await R.at(s);
        const p = await R.prof(60),
          b = p.by,
          gs = (L) => (b[L] && b[L].gpu) || 0,
          cs = (L) => (b[L] && b[L].calls) || 0;
        rows[old ? 'old' : 'now'].push([
          p.wall,
          p.cpu,
          p.gpu,
          gs('sh0') + gs('sh1') + gs('sh2'),
          gs('pic'),
          gs('post'),
          cs('pic'),
          cs('sh0') + cs('sh1') + cs('sh2') + cs('pic') + cs('post'),
        ]);
      }
    } finally {
      set(false);
    }
    const out = {};
    for (const k in rows) out[k] = rows[k][0].map((_, j) => +med(rows[k].map((r) => r[j])).toFixed(3));
    await R.at(s);
    const f = await window.__gpuBy(15, 12);
    out.fam = f.fam;
    out.top = f.top;
    return out;
  };
}
