// LOOKING AT THE GAME FROM OUTSIDE IT. The published game runs in a frame on its own origin, and nothing outside that frame can
// reach into it. This lets the page that HOLDS the frame (and only it, or a frame between) put the camera or the car somewhere
// and ask how the game is doing, by message: which is how the game is reviewed on the owner's own computer, drawn by his own
// graphics card at the speed and quality he sees it, from a browser the reviewer drives. (In the cloud workspace a frame takes
// fifteen to twenty seconds to draw in software; there it takes none.) Nothing here runs code that is sent to it: a message
// names one of the few things below and gives it numbers.
//   { sr: 1, id, cmd: 'stat' }                         → how it is: ready, which circuit, what is drawn, the last errors
//   { cmd: 'go', hash: 'track=cinder&q=high&…' }       → start again with those options (the same ones the tools use)
//   { cmd: 'at', s, v?, route? }                       → the car to s metres round the lap, at speed v
//   { cmd: 'cam', cam: { pos, look, fov } | null }     → the camera there, or back to the car
//   { cmd: 'drone', s, high? }                         → the car to s and the camera up behind it
//   { cmd: 'hud', off: true|false }                    → hide what is written over the picture
//   { cmd: 'shot', w?, h?, q?, ay? }                      → a small JPEG of the picture as drawn (for sheets of many stills)
//   { cmd: 'time', frames? }                           → milliseconds a frame, measured over that many frames
// It answers each with { sr: 2, id, out } to whoever asked.
// (the same bundle runs in the worker threads, where there is no window: nothing here is for them)
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  // `&pump=1` in the address: frames are asked for by a timer, sixty a second, not by the browser's own call for a frame. (A
  // browser driven from outside holds many tabs "visible" at once and gives each two or three frames a second: a circuit
  // then takes minutes to load, because loading is paced by frames, and a still is taken before the picture has settled.)
  if (/[#&]pump=1\b/.test(location.hash)) {
    window.requestAnimationFrame = (cb) => setTimeout(() => cb(performance.now()), 16);
    window.cancelAnimationFrame = (id) => clearTimeout(id);
  }
  const errs = [];
  window.addEventListener('error', (e) => errs.length < 20 && errs.push(String(e.message).slice(0, 200)));
  window.addEventListener('unhandledrejection', (e) => errs.length < 20 && errs.push(String(e.reason).slice(0, 200)));

  function above(src) {
    // (is it a window this one is inside of?)
    try {
      for (let w = window; w !== w.parent;) {
        w = w.parent;
        if (src === w) return true;
      }
    } catch (e) {
      return false;
    }
    return false;
  }
  const num = (v, d = 0) => (Number.isFinite(+v) ? +v : d),
    vec = (a) => (Array.isArray(a) && a.length === 3 ? a.map((v) => num(v)) : null);

  async function act(d) {
    const g = window.__game;
    switch (d.cmd) {
      case 'stat': {
        const sc = g && g.world && g.world.scenery;
        return {
          ready: window.__ready === true,
          track: g && g.track && g.track.id,
          at: sc && sc.at,
          stats: sc && sc.stats,
          tris: g && g.gfx.renderer.info.render.triangles,
          calls: g && g.gfx.renderer.info.render.calls,
          size: [innerWidth, innerHeight, devicePixelRatio],
          length: g && g.track && Math.round(g.track.length),
          errs,
        };
      }
      case 'go':
        location.hash = String(d.hash || '').replace(/[^\w=&.,:\-]/g, '');
        setTimeout(() => location.reload(), 30);
        return { going: true };
      case 'at':
        g.debugTeleport(num(d.s), num(d.v, 70), 0, typeof d.route === 'string' ? d.route.slice(0, 40) : '');
        // (the driver's seat is what was asked for: a reviewer's stills turned to the view from behind part-way round a lap.
        //  `state` tells a helper when the race itself has ended and the page must be opened again)
        if (g.rig && g.state === 'race') g.rig.firstPerson = true;
        return { s: num(d.s), state: g.state };
      case 'cam': {
        const c =
          d.cam && vec(d.cam.pos) && vec(d.cam.look)
            ? { pos: vec(d.cam.pos), look: vec(d.cam.look), fov: Math.max(8, Math.min(110, num(d.cam.fov, 60))) }
            : null;
        window.__cam = c;
        return { cam: !!c };
      }
      case 'drone': {
        const s = num(d.s);
        g.debugTeleport(s, 70, 0, '');
        const f = g.world.scenery.frame(s / g.track.ds),
          up = f.n.y > 0.5 ? 1 : 0.4,
          back = d.high ? 150 : 70,
          high = d.high ? 90 : 30;
        window.__cam = {
          pos: [f.p.x - f.t.x * back + f.r.x * 26 + f.n.x * 6, f.p.y - f.t.y * back + high * up + f.n.y * 6, f.p.z - f.t.z * back + f.r.z * 26 + f.n.z * 6],
          look: [f.p.x + f.t.x * 70, f.p.y + f.t.y * 70 + 4, f.p.z + f.t.z * 70],
          fov: 60,
        };
        return { s };
      }
      case 'hud': {
        let st = document.getElementById('sr-nohud');
        if (d.off && !st) {
          st = document.createElement('style');
          st.id = 'sr-nohud';
          st.textContent = '.hud, #hud, .announce, .pop, .toast, #announce, #feed { display: none !important; }';
          document.head.appendChild(st);
        } else if (!d.off && st) st.remove();
        return { hud: !d.off };
      }
      case 'shot': {
        // a small picture of what is drawn, taken in the same frame it was drawn in (the drawing is gone the frame after)
        const w = Math.max(64, Math.min(960, num(d.w, 320))),
          h = Math.max(36, Math.min(540, num(d.h, 180)));
        return await new Promise((res) =>
          requestAnimationFrame(() => {
            const src = g.gfx.renderer.domElement,
              cv = document.createElement('canvas');
            cv.width = w;
            cv.height = h;
            // (cover: the middle of the picture, at the shape asked for)
            const k = Math.max(w / src.width, h / src.height),
              sw = w / k,
              sh = h / k;
            cv.getContext('2d').drawImage(src, (src.width - sw) / 2, (src.height - sh) * Math.max(0, Math.min(1, num(d.ay, 0.5))), sw, sh, 0, 0, w, h); // (`ay`: 0 keeps the top of the picture, 1 the bottom)
            res({ jpg: cv.toDataURL('image/jpeg', Math.max(0.3, Math.min(0.95, num(d.q, 0.72)))) });
          }),
        );
      }
      case 'time': {
        const n = Math.max(10, Math.min(600, num(d.frames, 120)));
        const t = [];
        await new Promise((res) => {
          const step = (now) => {
            t.push(now);
            if (t.length > n) res();
            else requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        });
        const dt = t
          .slice(1)
          .map((v, i) => v - t[i])
          .sort((a, b) => a - b);
        return { frames: n, mean: +((t[t.length - 1] - t[0]) / n).toFixed(2), median: +dt[dt.length >> 1].toFixed(2), worst: +dt[dt.length - 1].toFixed(2) };
      }
    }
    return { unknown: String(d.cmd).slice(0, 20) };
  }

  // THE SAME, CALLED DIRECTLY, for when the game is open as an ordinary page (the owner's Chrome, served from his own machine:
  // http://localhost/…/index.html#track=<id>&q=high&autostart=race&auto=1&nodr): `window.__review`.
  //   await __review.up()                       resolves with the state once the circuit is ready (and hides the HUD)
  //   await __review.sheet([s…], '' | 'drone' | 'high', cols?, tileW?, tileH?)   the car at each s; a sheet of stills over the page
  //   __review.hide()   __review.at(s)   __review.drone(s, high?)   __review.cam({ pos, look, fov } | null)   __review.state()
  {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    // FRAMES BY HAND. `steps(n)` runs n frames of the game now, a sixtieth of a second apart on a clock of its own, without
    // waiting for the browser to ask for one; `tile` copies the picture in the same breath it was drawn in.
    let vnow = 0;
    const steps = (n) => {
      const g = window.__game,
        f = g.__real || g._frame.bind(g);
      vnow = Math.max(vnow, g.last || 0, performance.now());
      for (let i = 0; i < n; i++) f((vnow += 1000 / 60));
    };
    const breath = () =>
      new Promise((r) => {
        const c = new MessageChannel();
        c.port1.onmessage = () => r();
        c.port2.postMessage(0);
      });
    const tile = async (w, h, ay, n = 40) => {
      for (let k = 0; k < n; k += 10) {
        steps(Math.min(10, n - k));
        if (k + 10 < n) await breath();
      }
      steps(1);
      const src = window.__game.gfx.renderer.domElement,
        cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      const k = Math.max(w / src.width, h / src.height),
        sw = w / k,
        sh = h / k;
      cv.getContext('2d').drawImage(src, (src.width - sw) / 2, (src.height - sh) * ay, sw, sh, 0, 0, w, h);
      return cv;
    };
    const over = () => {
      let cv = document.getElementById('sr-sheet');
      if (!cv) {
        cv = document.createElement('canvas');
        cv.id = 'sr-sheet';
        cv.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;background:#000';
        document.body.appendChild(cv);
      }
      return cv;
    };
    // (one still, the whole window: the picture as it is after a second of the game, held over the page)
    const still = async () => {
      const t = await tile(innerWidth, innerHeight, 0.5, 60),
        cv = over();
      cv.width = t.width;
      cv.height = t.height;
      cv.getContext('2d').drawImage(t, 0, 0);
      cv.style.display = 'block';
    };
    window.__review = {
      state: () => act({ cmd: 'stat' }),
      async up() {
        // (a build that throws while it loads never becomes ready: a helper's tab then hung on this for 45 s and the error
        //  showed only later; now the wait ends a few seconds after an error with the circuit still not ready, and says so)
        let bad = 0;
        for (let i = 0; i < 120 && window.__ready !== true; i++) {
          await wait(1000);
          if (errs.length && ++bad >= 6) return { ready: false, errs: errs.slice(0, 8), note: 'the build threw while loading' };
        }
        await wait(1500);
        await act({ cmd: 'hud', off: true });
        return act({ cmd: 'stat' });
      },
      async at(s) {
        await act({ cmd: 'cam', cam: null });
        const o = await act({ cmd: 'at', s });
        await still();
        return o;
      },
      async drone(s, high) {
        const o = await act({ cmd: 'drone', s, high });
        await still();
        return o;
      },
      async cam(cam) {
        const o = await act({ cmd: 'cam', cam });
        await still();
        return o;
      },
      // (HOW MUCH THE PICTURE FLICKERS as the camera creeps forward: n stills `step` metres apart from the drone's place, each
      //  settled for three frames; for every pixel of the upper middle of the picture the brightness that does NOT follow from
      //  its neighbours in time, |L(k-1) - 2 L(k) + L(k+1)|, which a smooth change leaves near nothing and a pixel that blinks
      //  fills. `mean` is its average (0..255), `busy` the share of pixels over 24. Compare builds at the same s.)
      async flicker(s, n = 12, step = 0.25) {
        const src = window.__game.gfx.renderer.domElement,
          w = Math.min(1280, src.width),
          h = Math.min(520, Math.floor(src.height * 0.5)),
          cv = document.createElement('canvas'),
          L = [];
        cv.width = w;
        cv.height = h;
        const cx = cv.getContext('2d', { willReadFrequently: true });
        for (let k = 0; k < n; k++) {
          await act({ cmd: 'drone', s: s + k * step });
          steps(3);
          cx.drawImage(src, Math.floor((src.width - w) / 2), Math.floor(src.height * 0.08), w, h, 0, 0, w, h);
          const d = cx.getImageData(0, 0, w, h).data,
            l = new Float32Array(w * h);
          for (let i = 0; i < l.length; i++) l[i] = 0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2];
          L.push(l);
          await breath();
        }
        let sum = 0,
          busy = 0,
          cnt = 0;
        for (let k = 1; k + 1 < n; k++)
          for (let i = 0; i < w * h; i++) {
            const v = Math.abs(L[k - 1][i] - 2 * L[k][i] + L[k + 1][i]);
            sum += v;
            if (v > 24) busy++;
            cnt++;
          }
        return { s, mean: +(sum / cnt).toFixed(3), busy: +((busy / cnt) * 100).toFixed(3), w, h };
      },
      // (milliseconds a frame, by hand: n frames one after another and the card made to finish them)
      async time(frames = 120) {
        const g = window.__game,
          gl = g.gfx.renderer.getContext(),
          px = new Uint8Array(4),
          n = Math.max(10, Math.min(600, frames));
        steps(5);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        const t0 = performance.now();
        for (let i = 0; i < n; i += 10) {
          steps(10);
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        }
        return { frames: n, mean: +((performance.now() - t0) / n).toFixed(2), note: 'by hand, ten frames between each wait for the card; other tabs share it' };
      },
      hide() {
        const cv = document.getElementById('sr-sheet');
        if (cv) cv.style.display = 'none';
      },
      async sheet(list, mode = '', cols = 3, tw = 0, th = 0, ay = 0.2) {
        tw = tw || Math.floor(innerWidth / cols);
        th = th || Math.round(tw * 0.5);
        const cv = over();
        cv.style.display = 'none';
        const tiles = [];
        for (const s of list) {
          if (mode === 'drone' || mode === 'high') await act({ cmd: 'drone', s, high: mode === 'high' });
          else {
            await act({ cmd: 'cam', cam: null });
            await act({ cmd: 'at', s });
          }
          tiles.push(await tile(tw, th, mode ? 0.5 : ay, mode ? 54 : 40));
        }
        cv.width = cols * tw;
        cv.height = Math.ceil(list.length / cols) * th;
        const cx = cv.getContext('2d');
        tiles.forEach((t, n) => {
          const x = (n % cols) * tw,
            y = Math.floor(n / cols) * th;
          cx.drawImage(t, x, y);
          cx.font = 'bold 15px monospace';
          cx.fillStyle = '#000';
          cx.fillRect(x, y, 62, 19);
          cx.fillStyle = '#fff';
          cx.fillText(String(list[n]), x + 4, y + 14);
        });
        cv.style.display = 'block';
        return list.length;
      },
    };
    // RESTING. A page a helper has open draws nothing between looks (several are open at once on the one graphics card): the
    // game runs while a look is being taken and for a moment after, then holds its last picture. `__review.run(true)` lets it
    // run on; `run(false)` rests it.
    {
      let parked = false,
        parkT = 0;
      const hook = () => {
        const g = window.__game;
        if (g && !g.__rest) {
          const real = (g.__real = g._frame.bind(g));
          g._frame = (now) => {
            if (!parked) real(now);
          };
          g.__rest = true;
        }
      };
      const run = (ms = 0) => {
        hook();
        parked = false;
        clearTimeout(parkT);
        if (ms) parkT = setTimeout(() => (parked = true), ms);
      };
      const R = window.__review;
      for (const [k, ms] of [['up', 500]]) {
        const f = R[k];
        R[k] = async (...a) => {
          run(0);
          try {
            return await f(...a);
          } finally {
            run(ms);
          }
        };
      }
      R.run = (on = true) => (on ? run(0) : ((parked = true), false));

      // WHERE A PROP STANDS: up to `n` of its places nearest the road → [{ s, d (metres from the road), pos, size }], to put a
      // camera on with `cam`.
      R.find = (name, n = 8) => {
        const G = window.__game,
          S = G.world.scenery,
          T = G.track,
          out = [];
        for (const b of S.sc.built) {
          if (b.prop !== name || b.isLo) continue;
          const m = b.solid || b.glow;
          if (!m) continue;
          const g = m.geometry;
          if (!g.boundingSphere) g.computeBoundingSphere();
          const a = m.instanceMatrix.array;
          for (let i = 0; i < m.count; i++) {
            const x = a[i * 16 + 12],
              y = a[i * 16 + 13],
              z = a[i * 16 + 14];
            let best = 1e18,
              bu = 0;
            for (let u = 0; u < T.count; u += 4) {
              const q = (x - T.pos[u * 3]) ** 2 + (y - T.pos[u * 3 + 1]) ** 2 + (z - T.pos[u * 3 + 2]) ** 2;
              if (q < best) ((best = q), (bu = u));
            }
            out.push({
              s: Math.round(bu * T.ds),
              d: Math.round(Math.sqrt(best)),
              pos: [Math.round(x), Math.round(y), Math.round(z)],
              size: +(g.boundingSphere.radius * 2 * Math.hypot(a[i * 16], a[i * 16 + 1], a[i * 16 + 2])).toFixed(1),
            });
          }
        }
        return out.sort((p, q) => p.d - q.d).slice(0, n);
      };

      // PROPS BY THEMSELVES, on a sheet over the page (the cloud's tools/prop-sheet.mjs, drawn here): each alone, lit as the
      // circuit is lit, through a depth buffer, with its name, how many, its size and its triangles.
      //   await __review.props(['name', …])            those, twelve to a sheet (4 × 3)
      //   await __review.props(null, '', from)         every prop of the circuit, most looked-at first, twelve from `from`
      //   mode 'motion': each four times, 0.9 s apart on the animation's clock    mode 'far': near and far versions side by side
      //   turn: degrees round (180 = from behind)      lift: how far above (0.36 = three-quarters; -0.3 = from underneath)
      // → what is on the sheet: [{ name, count, size, tris, anim, near }]
      R.props = async (only = null, mode = '', from = 0, turn = 0, lift = 0.36) => {
        hook();
        parked = true;
        clearTimeout(parkT);
        const G = window.__game,
          S = G.world.scenery,
          T = G.track,
          by = {},
          FAR = mode === 'far',
          MOTION = mode === 'motion';
        for (const b of S.sc.built) {
          if (b.isLo && !FAR) continue;
          const m = b.solid || b.glow;
          if (!m) continue;
          const e = by[b.prop] || (by[b.prop] = { name: b.prop, count: 0, near: 1e9, b });
          e.count += m.count;
          const a = m.instanceMatrix.array;
          for (let i = 0; i < m.count; i += Math.max(1, Math.floor(m.count / 25))) {
            let best = 1e18;
            for (let u = 0; u < T.count; u += 8)
              best = Math.min(best, (a[i * 16 + 12] - T.pos[u * 3]) ** 2 + (a[i * 16 + 13] - T.pos[u * 3 + 1]) ** 2 + (a[i * 16 + 14] - T.pos[u * 3 + 2]) ** 2);
            e.near = Math.min(e.near, Math.sqrt(best));
            e.scale = Math.hypot(a[i * 16], a[i * 16 + 1], a[i * 16 + 2]);
          }
        }
        const tris = (g) => (g ? (g.index ? g.index.count : g.attributes.position.count) / 3 : 0);
        let list = Object.values(by).map((e) => {
          const g = (e.b.solid || e.b.glow).geometry;
          if (!g.boundingSphere) g.computeBoundingSphere();
          e.size = g.boundingSphere.radius * 2 * (e.scale || 1);
          e.seen = (Math.sqrt(e.count) * Math.min(e.size, 80)) / (e.near + 15);
          e.tris = Math.round(tris(e.b.solid && e.b.solid.geometry) + tris(e.b.glow && e.b.glow.geometry));
          const def = S.sc.props[e.name] || {};
          e.anim = def.anim || def.glowAnim || '';
          e.moves = !!((e.b.solid && e.b.solid.material !== S.propMat) || (e.b.glow && e.b.glow.material !== S.glowMat));
          const still = /^(throb|flicker|fall|rise|sign|ember|lights)/;
          if (e.moves && [def.anim, def.glowAnim].filter(Boolean).every((k) => still.test(String(k)))) e.moves = false;
          return e;
        });
        list.sort((a, b) => b.seen - a.seen);
        // (a prop asked for by name that the scatter did not draw: a kit's hazard, moved as a body of its own, or one drawn another
        //  way: shown from its definition, with the circuit's own materials; `count` 0 says so)
        for (const n of only || []) {
          if (list.find((e) => e.name === n)) continue;
          const def = (S.sc.props || {})[n] || (S.props || {})[n];
          let so = null,
            gl = null;
          try {
            so = def && def.solid;
            gl = def && def.glow;
          } catch (err) {
            so = gl = null;
          }
          if (!(so && so.attributes) && !(gl && gl.attributes)) continue;
          const g = so && so.attributes ? so : gl;
          if (!g.boundingSphere) g.computeBoundingSphere();
          list.push({
            name: n,
            count: 0,
            near: -1,
            scale: 1,
            size: g.boundingSphere.radius * 2,
            seen: 0,
            tris: Math.round(tris(so && so.attributes ? so : null) + tris(gl && gl.attributes ? gl : null)),
            anim: (def && (def.anim || def.glowAnim)) || '',
            moves: false,
            b: {
              solid: so && so.attributes ? { geometry: so, material: S.propMat } : null,
              glow: gl && gl.attributes ? { geometry: gl, material: S.glowMat } : null,
            },
          });
        }
        const missing = only ? only.filter((n) => !list.find((e) => e.name === n)) : [];
        let pick = only ? only.map((n) => list.find((e) => e.name === n)).filter(Boolean) : MOTION ? list.filter((e) => e.moves) : list;
        if (FAR)
          pick = pick.flatMap((e) => {
            let lo = null;
            try {
              lo = (S.sc.props[e.name] || {}).lod;
            } catch (err) {
              lo = null;
            }
            return lo && lo.attributes
              ? [
                  { ...e, anim: 'NEAR ' + Math.round(tris(e.b.solid.geometry)) + 't' },
                  { ...e, geo: lo, anim: 'FAR ' + Math.round(tris(lo)) + 't' },
                ]
              : [];
          });
        if (MOTION) pick = pick.flatMap((e) => [0, 1, 2, 3].map((k) => ({ ...e, at: k * 0.9, anim: (e.anim || 'life') + ' +' + (k * 0.9).toFixed(1) + 's' })));
        const COLS = 4,
          ROWS = 3,
          CW = Math.floor(innerWidth / COLS),
          CH = Math.floor(innerHeight / ROWS),
          W = COLS * CW,
          H = ROWS * CH;
        pick = pick.slice(from, from + COLS * ROWS);
        const r = G.gfx.renderer,
          scene = G.gfx.scene,
          keep = [];
        for (const c of scene.children) {
          if (c.isLight || (c.type === 'Object3D' && c.children.length && c.children.every((k) => k.isLight))) continue;
          keep.push([c, c.visible]);
          c.visible = false;
        }
        const RT = new G.gfx.post.sceneRT.constructor(W, H, { depthBuffer: true, type: 1015 });
        RT.scissorTest = true;
        const ac = r.autoClear,
          tm = r.toneMapping,
          ex = r.toneMappingExposure;
        r.autoClear = false;
        const C = G.gfx.camera.constructor,
          Mesh = G.playerModel.group.children.find((o) => o.isMesh)?.constructor || G.world.sky.mesh.constructor,
          made = [],
          a0 = (turn * Math.PI) / 180;
        try {
          pick.forEach((e, k) => {
            const col = k % COLS,
              row = Math.floor(k / COLS),
              mine = [];
            if (e.at !== undefined) {
              if (S._lifeTime) S._lifeTime.value = 100 + e.at;
              for (const u of S.timeUniforms || []) u.value = 100 + e.at;
            }
            for (const im of [e.b.solid, e.b.glow]) {
              if (!im) continue;
              const m = new Mesh(e.geo && im === e.b.solid ? e.geo : im.geometry, im.material);
              m.frustumCulled = false;
              m.position.set(0, 5000, 0);
              m.updateMatrixWorld(true);
              scene.add(m);
              mine.push(m);
              made.push(m);
            }
            const bs = (e.b.solid || e.b.glow).geometry.boundingSphere,
              Rr = Math.max(0.3, bs.radius),
              cx = bs.center.x,
              cy = bs.center.y + 5000,
              cz = bs.center.z,
              cc = new C(34, CW / CH, Rr * 0.05, Rr * 40),
              d = (Rr / Math.sin((17 * Math.PI) / 180)) * 1.02,
              hx = 0.62 * Math.cos(a0) + 0.7 * Math.sin(a0),
              hz = -0.62 * Math.sin(a0) + 0.7 * Math.cos(a0),
              hn = Math.hypot(hx, lift, hz);
            cc.position.set(cx + (d * hx) / hn, cy + (d * lift) / hn, cz + (d * hz) / hn);
            cc.lookAt(cx, cy, cz);
            cc.updateMatrixWorld(true);
            const x = col * CW,
              y = H - (row + 1) * CH;
            RT.viewport.set(x, y, CW, CH);
            RT.scissor.set(x, y, CW, CH);
            r.setRenderTarget(RT);
            r.setClearColor(0x05070a, 1);
            r.clear(true, true, true);
            r.render(scene, cc);
            for (const m of mine) m.visible = false;
          });
          const buf = new Float32Array(W * H * 4);
          r.readRenderTargetPixels(RT, 0, 0, W, H, buf);
          let cv = document.getElementById('sr-sheet');
          if (!cv) {
            cv = document.createElement('canvas');
            cv.id = 'sr-sheet';
            cv.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;background:#000';
            document.body.appendChild(cv);
          }
          cv.width = W;
          cv.height = H;
          const g2 = cv.getContext('2d'),
            im = g2.createImageData(W, H),
            tone = (v) => Math.pow(1 - Math.exp(-Math.max(0, v) * 1.5), 1 / 2.2) * 255 + 22;
          for (let yy = 0; yy < H; yy++)
            for (let xx = 0; xx < W; xx++) {
              const a = ((H - 1 - yy) * W + xx) * 4,
                b = (yy * W + xx) * 4;
              im.data[b] = tone(buf[a]);
              im.data[b + 1] = tone(buf[a + 1]);
              im.data[b + 2] = tone(buf[a + 2]);
              im.data[b + 3] = 255;
            }
          g2.putImageData(im, 0, 0);
          g2.font = 'bold 14px monospace';
          pick.forEach((e, k) => {
            const x = (k % COLS) * CW,
              y = Math.floor(k / COLS) * CH,
              t = `${e.name} x${e.count} ${e.size.toFixed(0)}m ${e.tris}t ${e.anim || ''}`;
            g2.fillStyle = 'rgba(0,0,0,.6)';
            g2.fillRect(x, y, Math.min(CW, 10 + t.length * 8.5), 20);
            g2.fillStyle = '#fff';
            g2.fillText(t, x + 4, y + 15);
            g2.strokeStyle = '#333';
            g2.strokeRect(x + 0.5, y + 0.5, CW, CH);
          });
          cv.style.display = 'block';
        } finally {
          r.setRenderTarget(null);
          RT.dispose();
          for (const m of made) scene.remove(m);
          r.autoClear = ac;
          r.toneMapping = tm;
          r.toneMappingExposure = ex;
          for (const [c, v] of keep) c.visible = v;
        }
        return {
          shown: pick.map((e) => ({ name: e.name, count: e.count, size: +e.size.toFixed(1), tris: e.tris, anim: String(e.anim), near: Math.round(e.near) })),
          missing,
          all: list.length,
        };
      };
    }
  }

  window.addEventListener('message', (e) => {
    const d = e.data;
    if (!d || d.sr !== 1 || !above(e.source)) return;
    Promise.resolve()
      .then(() => act(d))
      .then(
        (out) => e.source.postMessage({ sr: 2, id: d.id, out }, '*'),
        (err) => e.source.postMessage({ sr: 2, id: d.id, out: { error: String(err).slice(0, 200) } }, '*'),
      );
  });
}
