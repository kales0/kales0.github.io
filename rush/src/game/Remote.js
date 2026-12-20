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
import { installProf } from './Prof.js';
import { DET } from '../core/Determinism.js';
import { installBaseline } from './Baseline.js';
import { DECAL_U } from '../render/DecalTex.js';

/** The instanced lists that hold a prop square's copies: its near shape's and, if it has one, its far shape's (each drawing its first `count`). */
const copyLists = (b) => (b.pc && b.lo ? [b.solid, b.lo] : [b.solid || b.glow]).filter((m) => m && m.instanceMatrix);
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  // `&pump=1` in the address: frames are asked for by a timer, sixty a second, not by the browser's own call for a frame. (A
  // browser driven from outside holds many tabs "visible" at once and gives each two or three frames a second: a circuit
  // then takes minutes to load, because loading is paced by frames, and a still is taken before the picture has settled.)
  if (!DET && /[#&]pump=1\b/.test(location.hash)) {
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
          tris: g && g.gfx.device.stats.triangles,
          calls: g && g.gfx.device.stats.calls,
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
        if (g.rig && g.state === 'race') g.rig.view = 'cockpit'; // (was `firstPerson = true`, which has only a getter: it did nothing, so 'at' showed the chase view; fixed 18 December)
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
            const src = g.gfx.device.picture,
              cv = document.createElement('canvas');
            cv.width = w;
            cv.height = h;
            // (cover: the middle of the picture, at the shape asked for)
            const k = Math.max(w / src.width, h / src.height),
              sw = w / k,
              sh = h / k;
            g.gfx.device.capture(cv.getContext('2d'), (src.width - sw) / 2, (src.height - sh) * Math.max(0, Math.min(1, num(d.ay, 0.5))), sw, sh, 0, 0, w, h); // (`ay`: 0 keeps the top of the picture, 1 the bottom)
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
    // (the harness's own waits are in real time, also in deterministic mode, where the page's timers wait for frames)
    const rto = DET ? DET.real.setTimeout : (f, ms) => setTimeout(f, ms);
    const wait = (ms) => new Promise((r) => rto(r, ms));
    // FRAMES BY HAND. `steps(n)` runs n frames of the game now, a sixtieth of a second apart on a clock of its own, without
    // waiting for the browser to ask for one; `tile` copies the picture in the same breath it was drawn in.
    let vnow = 0;
    const steps = (n) => {
      if (DET) {
        // (deterministic mode: frames on the virtual clock, timers and all)
        for (let i = 0; i < n; i++) DET.frame();
        return;
      }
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
      const src = window.__game.gfx.device.picture,
        cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      const k = Math.max(w / src.width, h / src.height),
        sw = w / k,
        sh = h / k;
      window.__game.gfx.device.capture(cv.getContext('2d'), (src.width - sw) / 2, (src.height - sh) * ay, sw, sh, 0, 0, w, h);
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
        if (DET) {
          // (deterministic mode: nothing moves unless frames are run, so the frames are run here, on the virtual clock, until
          //  the circuit is ready or the build throws; at most 10 virtual minutes)
          const r = await DET.until(() => window.__ready === true || errs.length > 0, 36000);
          if (window.__ready !== true)
            return {
              ready: false,
              errs: errs.slice(0, 8),
              det: DET.state(),
              note: r.ok ? 'the build threw while loading' : 'not ready after 10 virtual minutes',
            };
          DET.frame();
          await act({ cmd: 'hud', off: true });
          return { ...(await act({ cmd: 'stat' })), det: DET.state() };
        }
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
      // (HOW MUCH THE PICTURE FLICKERS, measured so that the same place gives the same number every time. The drone's camera at
      //  s (or `cam`), the game settled for `settle` frames and then FROZEN: no game frame runs, so nothing moves, the sun and
      //  every clock stand still, motion blur is off; only the picture is drawn again, n times, the camera slid SIDEWAYS
      //  `step` metres each time (looking the same way). A still picture slid a hair changes smoothly; what blinks is depth
      //  that cannot tell two faces apart, a sub-pixel glint or lamp, a shadow's edge crawling. For every pixel the
      //  brightness that does not follow from its neighbours in time, |L(k-1) - 2 L(k) + L(k+1)| (0..255), averaged in BANDS
      //  of distance from the eye (metres: under 100, 100-300, 300-1000, 1-3 km, over 3 km), each with its share of the
      //  picture (`px`, per cent) and the share of its pixels over 12 (`busy`, per cent). The whole picture is used.
      //  `far` is the mean over everything beyond 300 m, `worst` the six worst 64-pixel tiles beyond 300 m (window CSS pixels,
      //  mean, metres). The scene moves between calls (ships, rocks), so compare two calls only roughly; `o.ab` measures the
      //  reversed depth buffer and the old one in the SAME frozen moment (→ { rev, old }), the only fair A/B of the two.)
      async flicker(s, n = 10, step = 0.02, o = {}) {
        const g = window.__game,
          G = g.gfx,
          src = G.device.picture,
          cam = G.camera;
        if (o.cam) await act({ cmd: 'cam', cam: o.cam });
        else await act({ cmd: 'drone', s, high: !!o.high });
        steps(o.settle || 300);
        await breath();
        steps(1);
        const P = cam.position.clone(),
          Q = cam.quaternion.clone(),
          R = new P.constructor(1, 0, 0).applyQuaternion(Q),
          fx = { ...G.fx };
        G.fx.blur = 0;
        const W = src.width,
          H = src.height,
          cv = document.createElement('canvas');
        cv.width = W;
        cv.height = H;
        const cx = cv.getContext('2d', { willReadFrequently: true }),
          mode0 = !!G.reversed,
          // (`o.ab`: both ways round of the depth buffer, reversed float and the old, in the SAME frozen moment: a true A/B)
          modes = o.ab && G.canReverse ? [true, false] : [mode0],
          seqs = [];
        let dist = null;
        const shot = () => {
          G.device.capture(cx, 0, 0);
          const d = cx.getImageData(0, 0, W, H).data,
            l = new Float32Array(W * H);
          for (let i = 0; i < l.length; i++) l[i] = 0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2];
          return l;
        };
        try {
          for (const mode of modes) {
            G.device.depth.setMode(mode);
            // (the first pass only warms: a texture or program met for the first time at this place arrives over real time and
            //  made a first measure up to three times the next; the second pass, after a pause, is the one measured)
            for (let k = 0; k < n; k++) {
              cam.position.copy(P).addScaledVector(R, k * step);
              cam.quaternion.copy(Q);
              G.render(0);
              await breath();
            }
            await new Promise((r) => rto(r, 400));
            const L = [];
            for (let k = 0; k < n; k++) {
              cam.position.copy(P).addScaledVector(R, k * step);
              cam.quaternion.copy(Q);
              G.render(0);
              L.push(shot());
              if (k === n >> 1 && !dist) dist = await G.post.distances();
              await breath();
            }
            seqs.push(L);
          }
        } finally {
          G.device.depth.setMode(mode0);
          Object.assign(G.fx, fx);
          cam.position.copy(P);
          cam.quaternion.copy(Q);
        }
        const edges = [100, 300, 1000, 3000, 1e9],
          name = ['<100', '100-300', '300-1k', '1k-3k', '>3k'],
          dw = dist.w,
          dh = dist.h,
          T = 64,
          tw = Math.ceil(W / T),
          th = Math.ceil(H / T);
        const measure = (L) => {
          const sum = new Float64Array(5),
            busy = new Float64Array(5),
            cnt = new Float64Array(5),
            tS = new Float64Array(tw * th),
            tN = new Float64Array(tw * th),
            tM = new Float64Array(tw * th);
          let farS = 0,
            farN = 0;
          for (let y = 0; y < H; y++) {
            // (the canvas is top row first, the depth bottom row first, and it may be drawn smaller than the canvas)
            const dy = Math.min(dh - 1, Math.floor(((H - 1 - y) * dh) / H));
            for (let x = 0; x < W; x++) {
              const b = dist.data[dy * dw + Math.min(dw - 1, Math.floor((x * dw) / W))];
              if (b === 0) continue; // (the car)
              const m = Math.pow(2, b / 15) - 1;
              let band = 0;
              while (m >= edges[band]) band++;
              const i = y * W + x;
              let v = 0;
              for (let k = 1; k + 1 < n; k++) v += Math.abs(L[k - 1][i] - 2 * L[k][i] + L[k + 1][i]);
              v /= n - 2;
              sum[band] += v;
              cnt[band]++;
              if (v > 12) busy[band]++;
              if (m >= 300 && m < 60000) {
                farS += v;
                farN++;
                const t = Math.floor(y / T) * tw + Math.floor(x / T);
                tS[t] += v;
                tN[t]++;
                tM[t] += m;
              }
            }
          }
          const bands = {};
          let all = 0;
          for (let b = 0; b < 5; b++) all += cnt[b];
          for (let b = 0; b < 5; b++)
            bands[name[b]] = {
              mean: +(sum[b] / Math.max(1, cnt[b])).toFixed(3),
              px: +((cnt[b] / Math.max(1, all)) * 100).toFixed(1),
              busy: +((busy[b] / Math.max(1, cnt[b])) * 100).toFixed(3),
            };
          // (where the far flicker is: the worst 64-pixel tiles beyond 300 m, as [x, y] of the tile's centre in the window's
          //  CSS pixels, its mean, and its mean distance)
          const tiles = [];
          for (let t = 0; t < tw * th; t++) if (tN[t] > T * T * 0.25) tiles.push([t, tS[t] / tN[t], tM[t] / tN[t]]);
          tiles.sort((p, q) => q[1] - p[1]);
          const k = innerWidth / W,
            worst = tiles.slice(0, 6).map(([t, v, m]) => ({
              xy: [Math.round(((t % tw) * T + T / 2) * k), Math.round((Math.floor(t / tw) * T + T / 2) * k)],
              v: +v.toFixed(2),
              m: Math.round(m),
            }));
          return { far: +(farS / Math.max(1, farN)).toFixed(3), bands, worst };
        };
        const res = seqs.map(measure);
        G.render(0);
        if (res.length === 2) return { s, rev: res[0], old: res[1], w: W, h: H };
        return { s, ...res[0], rev: mode0, w: W, h: H };
      },
      // (A SWITCH OF `feature` BOTH WAYS IN ONE FROZEN MOMENT (r15, helper "draws"): the drone at s (or the seat with `o.seat`,
      //  or `o.cam`), the picture drawn with `name` on and then off; → the share of pixels (per cent) that differ by more than
      //  `o.tol` (sum of RGB, default 30) and by anything at all, and the largest difference. Nothing moves between the two.)
      async abFeature(s, name, o = {}) {
        const G = window.__game.gfx,
          src = G.device.picture;
        if (o.cam) await act({ cmd: 'cam', cam: o.cam });
        else if (o.seat) await act({ cmd: 'at', s });
        else await act({ cmd: 'drone', s, high: !!o.high });
        steps(o.settle || 300);
        await breath();
        steps(1);
        const W = src.width,
          H = src.height,
          cv = document.createElement('canvas');
        cv.width = W;
        cv.height = H;
        const cx = cv.getContext('2d', { willReadFrequently: true }),
          bl = G.fx.blur,
          grab = () => {
            G.render(0);
            G.device.capture(cx, 0, 0);
            return cx.getImageData(0, 0, W, H).data;
          },
          wait = () => new Promise((r) => rto(r, 300));
        G.fx.blur = 0;
        let a, b, c;
        try {
          window.__review.feature(name, true);
          grab();
          await wait();
          a = grab();
          window.__review.feature(name, false);
          grab();
          await wait();
          b = grab();
          window.__review.feature(name, true);
          grab();
          await wait();
          c = grab(); // (on again: what differs between two takes of the same picture is the measure's own noise)
        } finally {
          window.__review.feature(name, true);
          G.fx.blur = bl;
        }
        const tol = o.tol ?? 30,
          cmp = (p, q) => {
            let n = 0,
              any = 0,
              mx = 0;
            for (let i = 0; i < W * H; i++) {
              const d = Math.abs(p[i * 4] - q[i * 4]) + Math.abs(p[i * 4 + 1] - q[i * 4 + 1]) + Math.abs(p[i * 4 + 2] - q[i * 4 + 2]);
              if (d > tol) n++;
              if (d) any++;
              if (d > mx) mx = d;
            }
            return { over: +((n / (W * H)) * 100).toFixed(4), any: +((any / (W * H)) * 100).toFixed(4), max: mx };
          };
        return { s, name, onOff: cmp(a, b), onOn: cmp(a, c) };
      },
      // (THE DEPTH BUFFER BOTH WAYS ROUND IN ONE FROZEN MOMENT: the drone at s (or the driver's seat with `o.seat`, or `o.cam`),
      //  drawn reversed and then the old way; → the share of pixels that differ by more than 30 (sum of RGB), and the worst
      //  tiles [x, y] in the window's CSS pixels with their count. `o.show` k: the k-th worst tile shown as a crop, old LEFT,
      //  reversed RIGHT, until the next look.)
      async ab(s, o = {}) {
        const G = window.__game.gfx,
          src = G.device.picture;
        document.getElementById('abshow')?.remove();
        if (!G.canReverse) return { err: 'no reversed buffer' };
        if (o.cam) await act({ cmd: 'cam', cam: o.cam });
        else if (o.seat) await act({ cmd: 'at', s });
        else await act({ cmd: 'drone', s, high: !!o.high });
        steps(o.settle || 300); // (long enough for the exposure to settle after the camera jumps: a first look differed by 50-80 % from a second)
        await breath();
        steps(1);
        const W = src.width,
          H = src.height,
          cv = document.createElement('canvas');
        cv.width = W;
        cv.height = H;
        const cx = cv.getContext('2d', { willReadFrequently: true }),
          bl = G.fx.blur,
          grab = () => {
            G.render(0);
            G.device.capture(cx, 0, 0);
            return cx.getImageData(0, 0, W, H).data;
          },
          wait = () => new Promise((r) => rto(r, 300));
        G.fx.blur = 0;
        let a, b;
        try {
          G.device.depth.setMode(true);
          grab();
          await wait();
          a = grab();
          G.device.depth.setMode(false);
          grab();
          await wait();
          b = grab();
        } finally {
          G.device.depth.setMode(true);
          G.fx.blur = bl;
        }
        const T = 64,
          tw = Math.ceil(W / T),
          tc = new Float64Array(tw * Math.ceil(H / T));
        let n = 0;
        for (let i = 0; i < W * H; i++) {
          const d = Math.abs(a[i * 4] - b[i * 4]) + Math.abs(a[i * 4 + 1] - b[i * 4 + 1]) + Math.abs(a[i * 4 + 2] - b[i * 4 + 2]);
          if (d > 30) {
            n++;
            tc[Math.floor(Math.floor(i / W) / T) * tw + Math.floor((i % W) / T)]++;
          }
        }
        const k = innerWidth / W,
          top = [...tc.keys()].sort((p, q) => tc[q] - tc[p]).slice(0, 5),
          tiles = top.filter((t) => tc[t] > 0).map((t) => [Math.round(((t % tw) * T + T / 2) * k), Math.round((Math.floor(t / tw) * T + T / 2) * k), tc[t]]);
        if (o.show !== undefined && top[o.show] !== undefined && tc[top[o.show]] > 0) {
          const t = top[o.show],
            X = (t % tw) * T + T / 2,
            Y = Math.floor(t / tw) * T + T / 2,
            cw = 360,
            ch = 300,
            c = document.createElement('canvas');
          c.id = 'abshow';
          c.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:99999;background:#000;object-fit:contain';
          c.width = cw * 4 + 8;
          c.height = ch * 2;
          const g = c.getContext('2d');
          g.imageSmoothingEnabled = false;
          for (const [j, img] of [
            [0, b],
            [1, a],
          ]) {
            const id = new ImageData(cw, ch);
            for (let y = 0; y < ch; y++)
              for (let x = 0; x < cw; x++) {
                const sx = Math.min(W - 1, Math.max(0, X - cw / 2 + x)),
                  sy = Math.min(H - 1, Math.max(0, Y - ch / 2 + y)),
                  si = (sy * W + sx) * 4,
                  di = (y * cw + x) * 4;
                id.data[di] = img[si];
                id.data[di + 1] = img[si + 1];
                id.data[di + 2] = img[si + 2];
                id.data[di + 3] = 255;
              }
            const t2 = document.createElement('canvas');
            t2.width = cw;
            t2.height = ch;
            t2.getContext('2d').putImageData(id, 0, 0);
            g.drawImage(t2, j * (cw * 2 + 8), 0, cw * 2, ch * 2);
          }
          document.body.appendChild(c);
        }
        return { s, pct: +((n / (W * H)) * 100).toFixed(3), tiles };
      },
      // (A JUMP-GAP HOOP'S BURST, held: the camera is put through hoop i so that it fires, the show's particles are stopped `age`
      //  seconds after, and the still is taken from `side` metres off its axis. → { fired, drawn: quads drawn })
      async hoop(i = 0, age = 0.28, side = 60) {
        const sh = window.__game.world.scenery._show,
          h = sh && sh.hoops[i];
        if (!h) return { fired: false };
        const fx = sh.fx,
          orig = fx.update;
        let t0 = null;
        fx.update = (dt) => {
          if (fx.live > 0 && t0 === null) t0 = fx.time;
          if (t0 !== null && fx.time - t0 > age) return;
          orig.call(fx, dt);
        };
        const p = h.p,
          T = h.T;
        h.fired = false;
        try {
          await act({ cmd: 'cam', cam: { pos: [p.x, p.y, p.z], look: [p.x + T.x * 10, p.y + T.y * 10, p.z + T.z * 10], fov: 60 } });
          steps(1);
          await this.cam({
            pos: [p.x - T.x * side * 0.5 + T.z * side, p.y + 6, p.z - T.z * side * 0.5 - T.x * side],
            look: [p.x + T.x * 6, p.y, p.z + T.z * 6],
            fov: 55,
          });
        } finally {
          fx.update = orig;
        }
        return { fired: h.fired, drawn: fx.geo.instanceCount, kit: h.kit, R: +h.R.toFixed(1) };
      },
      // (milliseconds a frame, by hand: n frames one after another and the card made to finish them)
      async time(frames = 120) {
        const D = window.__game.gfx.device,
          n = Math.max(10, Math.min(600, frames));
        steps(5);
        D.finish();
        const t0 = performance.now();
        for (let i = 0; i < n; i += 10) {
          steps(10);
          D.finish();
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
    installBaseline(window.__review, { act, steps }); // (reference pictures and comparing with them: game/Baseline.js)
    // RESTING. A page a helper has open draws nothing between looks (several are open at once on the one graphics card): the
    // game runs while a look is being taken and for a moment after, then holds its last picture. `__review.run(true)` lets it
    // run on; `run(false)` rests it.
    {
      let parked = false,
        parkT = 0;
      const hook = () => {
        if (DET) return; // (deterministic mode: frames run only when the harness runs them, so there is nothing to rest)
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
      installProf(window); // (`prof(n)`: script and card time a frame, by pass: game/Prof.js)
      // ONE THING OFF AND ON AGAIN IN THE SAME PAGE (r14, helper "perf"), so that A and B are the same load, the same place:
      //   shadowFar (twins casting the far shape), decals (decal vertices drawn nowhere), squareLod (false: the old rule, a whole
      //   square in one shape), crowd (false: the crowd's dealing frozen as it stands), farGlow (false: far glows not drawn),
      //   zrev (the depth buffer reversed or the old way), a2c (alpha-to-coverage on the shared prop material).
      //   → the state of every switch.
      R.feature = (name, on = true) => {
        const G = window.__game,
          S = G.world.scenery,
          P = (globalThis.__perf = globalThis.__perf || {});
        on = !!on;
        if (name === 'shadowFar') P.noShadowFar = !on;
        else if (name === 'decals') DECAL_U.uDecalOff.value = on ? 0 : 1;
        else if (name === 'squareLod') globalThis.__squareLod = !on;
        else if (name === 'crowd') P.crowdFreeze = !on;
        else if (name === 'farGlow') {
          P.noFarGlow = !on;
          for (const b of S.sc.built) if (b.lg) on ? b.lg.layers.enable(0) : b.lg.layers.disable(0);
        } else if (name === 'zrev') G.gfx.device.depth.setMode(on);
        else if (name === 'a2c') {
          for (const m of [S.propMat, S.propMatDecal]) if (m) ((m.alphaToCoverage = on), (m.needsUpdate = true));
          P.noA2C = !on;
        } else if (name === 'plainMat') {
          for (const m of S._plainList || []) m.material = on ? S._propMatPlain : S.propMat;
          P.noPlain = !on;
        } else if (name === 'views') {
          for (const [m, g, v] of S._viewed || []) m.geometry = on ? v : g;
          P.noViews = !on;
        } else if (name === 'moverInst') {
          if (S._moverInstOn) S._moverInstOn(on);
          P.noMoverInst = !on;
        } else if (name === 'shadowDepth') P.noShadowDepth = !on;
        else if (name === 'fleet') P.noFleet = !on;
        else if (name === 'crowdBatch') {
          P.noCrowdBatch = !on;
          if (S._crowdBatchOn) S._crowdBatchOn(on);
        } else if (name === 'glowBake') {
          P.noGlowBake = !on;
          if (S.sc.bakeOn) S.sc.bakeOn(on);
        } else if (name === 'roadRuns') {
          P.noRoadRuns = !on;
          if (G.world.trackMesh && G.world.trackMesh._applyRuns) G.world.trackMesh._applyRuns();
        } else if (name === 'dashSkip') P.noDashSkip = !on;
        else if (name === 'dashSoft') {
          P.dashSoft = on;
          if (G.playerModel && G.playerModel.dashSoft) G.playerModel.dashSoft(on);
        } else if (name === 'roadNear') {
          P.noRoadNear = !on;
          if (G.world.trackMesh && G.world.trackMesh._applyRuns) G.world.trackMesh._applyRuns();
        } else if (name === 'roadFix') {
          P.noRoadFix = !on;
          if (G.world.trackMesh && G.world.trackMesh._applyFix) G.world.trackMesh._applyFix();
        } else if (name === 'landMerge') {
          if (S._landMergeOn) S._landMergeOn(on);
          P.noLandMerge = !on;
        } else return { unknown: name };
        return {
          shadowFar: !P.noShadowFar,
          decals: !DECAL_U.uDecalOff.value,
          squareLod: !globalThis.__squareLod,
          crowd: !P.crowdFreeze,
          farGlow: !P.noFarGlow,
          zrev: !!G.gfx.reversed,
          a2c: !P.noA2C,
          views: !P.noViews,
          plainMat: !P.noPlain,
          moverInst: !P.noMoverInst,
          landMerge: !P.noLandMerge,
          shadowDepth: !P.noShadowDepth,
          fleet: !P.noFleet,
          roadRuns: !P.noRoadRuns,
          roadFix: !P.noRoadFix,
          roadNear: !P.noRoadNear,
          dashSkip: !P.noDashSkip,
          dashSoft: P.dashSoft !== false,
          glowBake: !P.noGlowBake,
          crowdBatch: !P.noCrowdBatch,
        };
      };

      // WHERE A PROP STANDS: up to `n` of its places nearest the road → [{ s, d (metres from the road), pos, size }], to put a
      // camera on with `cam`.
      R.find = (name, n = 8) => {
        const G = window.__game,
          S = G.world.scenery,
          T = G.track,
          out = [];
        // (EVERY COPY (r15): a square's copies are in two lists, its near shape's and its far shape's (Scatter `_swap`), each
        //  drawing its first `count`; a square wholly far has none in the near list. Both are read. And a prop that is not in
        //  a batch at all (a thing that moves, a mesh a world placed by itself) is found by its mesh's name.)
        const at = (x, y, z, sz) => {
          let best = 1e18,
            bu = 0;
          for (let u = 0; u < T.count; u += 4) {
            const q = (x - T.pos[u * 3]) ** 2 + (y - T.pos[u * 3 + 1]) ** 2 + (z - T.pos[u * 3 + 2]) ** 2;
            if (q < best) ((best = q), (bu = u));
          }
          out.push({ s: Math.round(bu * T.ds), d: Math.round(Math.sqrt(best)), pos: [Math.round(x), Math.round(y), Math.round(z)], size: +sz.toFixed(1) });
        };
        for (const b of S.sc.built) {
          if (b.prop !== name) continue;
          const g = (b.solid || b.glow).geometry;
          if (!g.boundingSphere) g.computeBoundingSphere();
          for (const m of copyLists(b)) {
            const a = m.instanceMatrix.array;
            for (let i = 0; i < m.count; i++)
              at(a[i * 16 + 12], a[i * 16 + 13], a[i * 16 + 14], g.boundingSphere.radius * 2 * Math.hypot(a[i * 16], a[i * 16 + 1], a[i * 16 + 2]));
          }
        }
        if (!out.length) {
          const v = new S.group.position.constructor();
          S.group.traverse((o) => {
            if (o.name !== name || !o.isMesh || o.isInstancedMesh) return;
            const g = o.geometry;
            if (!g.boundingSphere) g.computeBoundingSphere();
            o.updateWorldMatrix(true, false);
            v.setFromMatrixPosition(o.matrixWorld);
            at(v.x, v.y, v.z, g.boundingSphere.radius * 2 * o.matrixWorld.getMaxScaleOnAxis());
          });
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
          if (!(b.solid || b.glow)) continue;
          const e = by[b.prop] || (by[b.prop] = { name: b.prop, count: 0, near: 1e9, b });
          // (every copy: the near shape's list and the far shape's, see `find`)
          for (const m of copyLists(b)) {
            e.count += m.count;
            const a = m.instanceMatrix.array;
            for (let i = 0; i < m.count; i += Math.max(1, Math.floor(m.count / 25))) {
              let best = 1e18;
              for (let u = 0; u < T.count; u += 8)
                best = Math.min(
                  best,
                  (a[i * 16 + 12] - T.pos[u * 3]) ** 2 + (a[i * 16 + 13] - T.pos[u * 3 + 1]) ** 2 + (a[i * 16 + 14] - T.pos[u * 3 + 2]) ** 2,
                );
              e.near = Math.min(e.near, Math.sqrt(best));
              e.scale = Math.hypot(a[i * 16], a[i * 16 + 1], a[i * 16 + 2]);
            }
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
        const scene = G.gfx.scene,
          keep = [];
        for (const c of scene.children) {
          if (c.isLight || (c.type === 'Object3D' && c.children.length && c.children.every((k) => k.isLight))) continue;
          keep.push([c, c.visible]);
          c.visible = false;
        }
        const RT = G.gfx.device.target(W, H, { color: 'float', depth: true });
        RT.scissorTest = true;
        // (each tile a pass of the device into its corner of the sheet, cleared to the sheet's colour first; the target bound
        //  before is put back after each: render/device/Device.js)
        const tile = { name: 'review-sheet', scene, camera: null, target: RT, clear: true, clearColor: [0x05070a, 1] };
        const C = G.gfx.camera.constructor,
          Mesh = G.playerModel.group.children.find((o) => o.isMesh)?.constructor || G.world.sky.mesh.constructor,
          made = [],
          a0 = (turn * Math.PI) / 180;
        let restored = false;
        const restore = () => {
          if (restored) return;
          restored = true;
          for (const m of made) scene.remove(m);
          for (const [c, v] of keep) c.visible = v;
        };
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
            tile.camera = cc;
            G.gfx.device.draw(tile);
            for (const m of mine) m.visible = false;
          });
          const buf = new Float32Array(W * H * 4);
          // (the copy is taken now and arrives later: everything the sheet changed is put back before waiting for it, so no
          //  frame of the game is drawn with the sheet's scene or settings)
          const read = G.gfx.device.read(RT, 0, 0, W, H, buf);
          restore();
          await read;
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
          restore();
          RT.dispose();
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
