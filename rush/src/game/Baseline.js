// REFERENCE PICTURES, AND COMPARING A BUILD WITH THEM (18 December; docs/shared/render-architecture-plan.md, step 0).
// For a change that must not alter the picture (the render rebuild: every stage is checked this way). Used from the page,
// in deterministic mode (core/Determinism.js: `det=1` in the address), through `window.__review.base`:
//   await __review.base.capture(set, n?, o?) n places round the lap (default 10): each from the review drone, each from
//                                          the driver's seat in the chase view, and every third from the cockpit
//                                          (2n + ceil(n/3) pictures), each drawn after `o.settle` frames (default 240: 4 s
//                                          of game on the virtual clock), kept as lossless PNG in the browser's IndexedDB
//                                          under `set` (database `sr-baseline`, on the machine the page runs on). A set
//                                          already stored for this circuit is not overwritten unless `o.replace` is true.
//   await __review.base.compare(ref, set)  every place of `set` against `ref`, for this circuit: per place the pixels
//                                          over tolerance (any channel by more than `tol`, default 1 of 255: the noise
//                                          floor) and the largest difference. The answer counts places IDENTICAL (same
//                                          bytes), WITHIN (not identical, no pixel over tolerance) and OVER, and places
//                                          whose draw calls, triangles or programs changed; `pass` is true only with none
//                                          over, none changed in counts and no errors. `show: true` lays reference, new and
//                                          difference over the page for the worst places. Each place also holds the counts
//                                          of every pass of its frame by name (the device's `stats.passes`, since group 5
//                                          of the render rebuild): they are compared against `passesRef` (a set taken with
//                                          them; `ref` itself when not given), and a pass drawn differently is a change
//                                          (`passesCompared`, `passesChanged`). A set with them against a reference without
//                                          is an error, unless `passesRef: false`. Since 19 December `g5ah` (high, all
//                                          circuits and the garage) is the reference for the passes
//   await __review.base.captureGarage(set, o?) the garage with each car, from 3 fixed angles of its turntable (track
//                                          'garage'), with the garage device's own counts; same `settle` and `replace`
//   await __review.base.list()             what is stored
// Frames are run with the page's promises let through between them (`__det.step`), as in play; the last frame of each
// place is drawn and copied in one task (the canvas keeps no drawing after it). Stored with each picture: draw calls,
// triangles, shader programs, textures and geometries (renderer.info) in the frame drawn, and any outside events the page
// stopped (core/Determinism.js), so a picture is known to have been taken undisturbed.

import { CARS } from '../render/CarModel.js';

const DB = 'sr-baseline',
  STORE = 'shots';

const idb = () =>
  new Promise((res, rej) => {
    const q = indexedDB.open(DB, 1);
    q.onupgradeneeded = () => q.result.createObjectStore(STORE);
    q.onsuccess = () => res(q.result);
    q.onerror = () => rej(q.error);
  });
const tx = async (mode, fn) => {
  const db = await idb();
  return new Promise((res, rej) => {
    const t = db.transaction(STORE, mode),
      st = t.objectStore(STORE);
    let out;
    Promise.resolve(fn(st)).then((v) => (out = v));
    t.oncomplete = () => res(out);
    t.onerror = () => rej(t.error);
  });
};
const req = (r) =>
  new Promise((res, rej) => {
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });

// FNV-1a over the pixels: two pictures with the same hash are the same picture
const hashOf = (data) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < data.length; i++) h = Math.imul(h ^ data[i], 0x01000193);
  return (h >>> 0).toString(16).padStart(8, '0');
};

const toBlob = (cv) => new Promise((r) => cv.toBlob(r, 'image/png'));
const pixelsOf = async (blob) => {
  const bmp = await createImageBitmap(blob),
    cv = document.createElement('canvas');
  cv.width = bmp.width;
  cv.height = bmp.height;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(bmp, 0, 0);
  return { w: bmp.width, h: bmp.height, data: cx.getImageData(0, 0, bmp.width, bmp.height).data, cv };
};

export function installBaseline(R, { act }) {
  const settleFrames = 240;
  // n places round the lap, each seen twice: by the drone (every third one high) and from the driver's seat (the cockpit,
  // which always shows the road ahead; a drone can land inside scenery). Pictures 0..n-1 are the drone's, n..2n-1 the seat's.
  const places = (L, n) => {
    const out = [];
    for (let i = 0; i < n; i++) out.push({ i, s: Math.round(((i + 0.5) / n) * L), view: i % 3 === 2 ? 'high' : 'drone' });
    for (let i = 0; i < n; i++) out.push({ i: n + i, s: Math.round(((i + 0.5) / n) * L), view: 'seat' });
    // (and every third place from the cockpit: its own camera and materials, drawn over the world)
    for (let i = 0, k = 0; i < n; i += 3, k++) out.push({ i: 2 * n + k, s: Math.round(((i + 0.5) / n) * L), view: 'cockpit' });
    return out;
  };

  // One place: the camera set, the game run on for `settleFrames` frames, and the picture copied in the same task it was
  // drawn in (the canvas keeps no drawing after that).
  const grab = async (p, settle) => {
    const g = window.__game;
    if (p.view === 'seat' || p.view === 'cockpit') {
      await act({ cmd: 'cam', cam: null });
      await act({ cmd: 'at', s: p.s });
      g.rig.view = p.view === 'cockpit' ? 'cockpit' : 'chase';
    } else await act({ cmd: 'drone', s: p.s, high: p.view === 'high' });
    await window.__det.step(settle - 1);
    window.__det.frame(); // (the last frame, and the copy below, in one task)
    // (the counts of that frame: the device starts them again as each frame begins, render/device/Device.js `stats`)
    const st = g.gfx.device.stats,
      info = {
        calls: st.calls,
        triangles: st.triangles,
        programs: st.programs.length,
        textures: st.textures,
        geometries: st.geometries,
        // (and each pass of the frame by name, the ones before the picture too: render/device/Device.js `stats.passes`)
        passes: st.readPasses(),
      };
    const D = g.gfx.device,
      cv = document.createElement('canvas');
    cv.width = D.picture.width;
    cv.height = D.picture.height;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    D.capture(cx, 0, 0);
    const hash = hashOf(cx.getImageData(0, 0, cv.width, cv.height).data);
    return { cv, hash, info, w: cv.width, h: cv.height };
  };

  let busy = false;
  R.base = {
    async capture(set, n = 10, o = {}) {
      if (!window.__det) return { err: 'not in deterministic mode: open the page with det=1 in the address' };
      if (!/^[\w.-]{1,40}$/.test(set)) return { err: 'set: letters, digits, . _ - only' };
      // (one capture at a time: two at once move one camera between them and both sets come out wrong. Seen 18 December, when
      //  a harness's polling timer, queued by the deterministic clock, started a second capture inside the first.)
      if (busy) return { err: 'a capture is already running in this page' };
      busy = true;
      try {
        if (!o.replace && (await this._has(set, window.__game.trackId)))
          return { err: `set '${set}' is already stored for this circuit: give { replace: true } to overwrite it` };
        return await this._capture(set, n, o.settle || settleFrames);
      } finally {
        busy = false;
      }
    },
    async _has(set, track) {
      const keys = await tx('readonly', (st) => req(st.getAllKeys()));
      return keys.some((k) => String(k).startsWith(`${set}|${track}|`));
    },
    async _capture(set, n, settle) {
      const g = window.__game,
        track = g.trackId,
        out = [];
      for (const p of places(g.track.length, n)) {
        const s = await grab(p, settle),
          blob = await toBlob(s.cv);
        const rec = {
          set,
          track,
          i: p.i,
          s: p.s,
          view: p.view,
          w: s.w,
          h: s.h,
          hash: s.hash,
          info: s.info,
          png: blob,
          frame: window.__det.state().frame,
          settle,
          events: window.__det.state().events,
          at: new Date(window.__det.real.dateNow()).toISOString(),
        };
        await tx('readwrite', (st) => st.put(rec, `${set}|${track}|${p.i}`));
        out.push({ i: p.i, s: p.s, view: p.view, hash: s.hash, ...s.info, det: window.__det.state() });
      }
      return { set, track, w: g.gfx.renderer.domElement.width, h: g.gfx.renderer.domElement.height, shots: out };
    },

    // THE GARAGE (its own renderer and post path, render/GarageStage.js): the hangar with each car on its stand, after 4 s
    // of the garage on the virtual clock. Stored as track 'garage', one picture per car.
    async captureGarage(set, o = {}) {
      if (!window.__det) return { err: 'not in deterministic mode: open the page with det=1 in the address' };
      if (busy) return { err: 'a capture is already running in this page' };
      busy = true;
      try {
        if (!o.replace && (await this._has(set, 'garage'))) return { err: `set '${set}' already has the garage: give { replace: true } to overwrite it` };
        return await this._captureGarage(set, o.settle || settleFrames);
      } finally {
        busy = false;
      }
    },
    async _captureGarage(set, settle) {
      const g = window.__game,
        ui = g.ui,
        out = [];
      // (the garage's own animations run on the clock since load: only a fresh load into the menu opens it at the same
      //  moment every time; opened after a race, it differed by up to 2.4 % of its pixels. Measured on his card, 18 December.)
      if (g.state !== 'ready' || window.__det.state().frame > 100)
        return { err: 'open the page fresh into the menu (no autostart: #q=high&nodr&det=1), then __review.up(), then this' };
      const ANGLES = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3]; // (the turntable held at each: seen from behind, then from either side; looked at 19 December)
      for (let c = 0; c < CARS.length; c++) {
        g.settings.values.car = c;
        ui.open('garage', true);
        await window.__det.step(settle);
        const st = ui.garageStage;
        if (!st || !st.device) return { err: 'no garage stage', cars: c };
        for (let a = 0; a < ANGLES.length; a++) {
          // (held, as when the player drags it: the turntable stands at the angle; its own slow spin stops)
          st.held = true;
          st.vel = 0;
          st.angle = ANGLES[a];
          await window.__det.step(a === 0 ? 1 : 30);
          // (the garage's own device, render/device/Device.js: its counts are the bay's picture, begun by the stage's frame)
          const dev = st.device;
          dev.stats.pictureBegins();
          window.__det.frame(); // (the last frame, and the copy below, in one task)
          const s = dev.stats,
            info = { calls: s.calls, triangles: s.triangles, programs: s.programs.length, textures: s.textures, geometries: s.geometries };
          const cv = document.createElement('canvas');
          cv.width = dev.picture.width;
          cv.height = dev.picture.height;
          const cx = cv.getContext('2d', { willReadFrequently: true });
          dev.capture(cx, 0, 0);
          const hash = hashOf(cx.getImageData(0, 0, cv.width, cv.height).data),
            blob = await toBlob(cv);
          const i = c * ANGLES.length + a;
          const rec = {
            set,
            track: 'garage',
            i,
            view: 'garage car ' + c + ' angle ' + a,
            w: cv.width,
            h: cv.height,
            hash,
            info,
            png: blob,
            frame: window.__det.state().frame,
            settle,
            events: window.__det.state().events,
          };
          await tx('readwrite', (stx) => stx.put(rec, `${set}|garage|${i}`));
          out.push({ i, hash, w: cv.width, h: cv.height, ...info });
        }
        st.held = false;
      }
      ui.open('main', true);
      return { set, track: 'garage', shots: out };
    },

    async list() {
      const keys = await tx('readonly', (st) => req(st.getAllKeys()));
      const by = {};
      for (const k of keys) {
        const [set, track] = String(k).split('|');
        by[set] = by[set] || {};
        by[set][track] = (by[set][track] || 0) + 1;
      }
      return by;
    },

    async remove(set) {
      const keys = await tx('readonly', (st) => req(st.getAllKeys()));
      let n = 0;
      await tx('readwrite', (st) => {
        for (const k of keys)
          if (String(k).startsWith(set + '|')) {
            st.delete(k);
            n++;
          }
      });
      return { removed: n };
    },

    async compare(ref, set, o = {}) {
      const changed = (r) =>
        r.calls[0] !== r.calls[1] || r.triangles[0] !== r.triangles[1] || r.programs[0] !== r.programs[1] || (r.passes && r.passes.length > 0);
      const track = o.track || window.__game.trackId,
        tol = o.tol ?? 1, // (measured 18 December on his card: two loads of one build differ in at most 3 pixels of 921,600, by 1 level of 255)
        rows = [];
      for (let i = 0; i < 64; i++) {
        const a = await tx('readonly', (st) => req(st.get(`${ref}|${track}|${i}`))),
          b = await tx('readonly', (st) => req(st.get(`${set}|${track}|${i}`)));
        if (!a && !b) break;
        if (!a || !b) {
          rows.push({ i, err: !a ? 'missing in ' + ref : 'missing in ' + set });
          continue;
        }
        if (a.w !== b.w || a.h !== b.h) {
          rows.push({ i, err: `sizes differ: ${a.w}x${a.h} and ${b.w}x${b.h}` });
          continue;
        }
        // (a picture stored without its counts cannot show a change in draws: refused, not passed)
        if (!a.info || a.info.calls === undefined || !b.info || b.info.calls === undefined) {
          rows.push({ i, err: 'no draw counts stored with ' + (!a.info || a.info.calls === undefined ? ref : set) + ': take it again' });
          continue;
        }
        if ((a.settle || 240) !== (b.settle || 240)) {
          rows.push({ i, err: `taken after different numbers of frames: ${a.settle || 240} and ${b.settle || 240}` });
          continue;
        }
        const counts = { calls: [a.info.calls, b.info.calls], triangles: [a.info.triangles, b.info.triangles], programs: [a.info.programs, b.info.programs] };
        // (THE PASSES' COUNTS, by name, against `o.passesRef` (a set taken with them; the reference itself when not given):
        //  a pass drawn differently, or one there and not here, is a change)
        const pr = o.passesRef ? await tx('readonly', (st) => req(st.get(`${o.passesRef}|${track}|${i}`))) : a;
        // (a set taken with pass counts and a reference without them would compare nothing there, and pass: refused unless
        //  the caller says so (`passesRef: false`, for a reference from before them with no set to stand in))
        if (o.passesRef !== false && b.info.passes && !(pr && pr.info && pr.info.passes)) {
          rows.push({ i, err: 'no pass counts in ' + (o.passesRef || ref) + ': give passesRef (a set taken with them), or passesRef: false' });
          continue;
        }
        if (o.passesRef !== false && pr && pr.info && pr.info.passes && b.info.passes) {
          const P0 = pr.info.passes,
            P1 = b.info.passes,
            diff = [];
          for (const k of new Set([...Object.keys(P0), ...Object.keys(P1)])) {
            const x = P0[k],
              y = P1[k];
            if (!x || !y || x.calls !== y.calls || x.triangles !== y.triangles || x.draws !== y.draws)
              diff.push(k + ' ' + (x ? x.calls + '/' + x.triangles : '-') + ' → ' + (y ? y.calls + '/' + y.triangles : '-'));
          }
          counts.passes = diff;
        }
        const events = { [ref]: a.events || {}, [set]: b.events || {} };
        if (a.hash === b.hash) {
          rows.push({ i, s: a.s, same: true, over: 0, ...counts, events });
          continue;
        }
        const A = await pixelsOf(a.png),
          B = await pixelsOf(b.png),
          N = A.w * A.h;
        let over = 0,
          max = 0;
        const dv = document.createElement('canvas');
        dv.width = A.w;
        dv.height = A.h;
        const dcx = dv.getContext('2d'),
          D = dcx.createImageData(A.w, A.h);
        for (let k = 0; k < N; k++) {
          const j = k * 4,
            d = Math.max(Math.abs(A.data[j] - B.data[j]), Math.abs(A.data[j + 1] - B.data[j + 1]), Math.abs(A.data[j + 2] - B.data[j + 2]));
          if (d > max) max = d;
          if (d > tol) over++;
          const v = Math.min(255, d * 8);
          D.data[j] = v;
          D.data[j + 1] = d > tol ? v : 0;
          D.data[j + 2] = 0;
          D.data[j + 3] = 255;
        }
        dcx.putImageData(D, 0, 0);
        rows.push({
          i,
          s: a.s,
          same: false,
          over,
          diffPct: +((100 * over) / N).toFixed(3),
          maxDiff: max,
          ...counts,
          events,
          _v: [A.cv, B.cv, dv],
        });
      }
      if (o.show)
        show(
          rows
            .filter((r) => r._v)
            .sort((x, y) => y.diffPct - x.diffPct)
            .slice(0, o.show === true ? 3 : o.show),
        );
      return {
        ref,
        set,
        track,
        tol,
        identical: rows.filter((r) => r.same).length,
        within: rows.filter((r) => r.same === false && r.over === 0).length,
        over: rows.filter((r) => r.over > 0).length,
        countsChanged: rows.filter((r) => r.calls && changed(r)).length,
        passesCompared: rows.filter((r) => r.passes).length,
        passesChanged: rows.filter((r) => r.passes && r.passes.length).length,
        worst: rows.reduce((m, r) => Math.max(m, r.maxDiff || 0), 0),
        errors: rows.filter((r) => r.err).length,
        // (outside events are stopped before the game hears them (core/Determinism.js), so they do not fail a comparison;
        //  they are reported, for a picture that differs where nothing should)
        outsideEvents: rows.reduce(
          (m, r) => m + (r.events ? Object.values(r.events).reduce((x, e) => x + Object.values(e).reduce((y, v) => y + v, 0), 0) : 0),
          0,
        ),
        pass: rows.length > 0 && rows.every((r) => !r.err && !(r.over > 0) && !changed(r)),
        rows: rows.map(({ _v, ...r }) => r),
      };
    },
  };

  // reference, new and difference side by side, one row per place, over the page (click to close)
  function show(rows) {
    document.getElementById('sr-base')?.remove();
    if (!rows.length) return;
    const W = Math.floor(innerWidth / 3),
      first = rows[0]._v[0],
      H = Math.round((W * first.height) / first.width),
      cv = document.createElement('canvas');
    cv.id = 'sr-base';
    cv.width = W * 3;
    cv.height = H * rows.length;
    cv.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;background:#000;max-height:100vh';
    const cx = cv.getContext('2d');
    rows.forEach((r, y) =>
      r._v.forEach((c, x) => {
        cx.drawImage(c, x * W, y * H, W, H);
        cx.fillStyle = '#ff0';
        cx.font = '14px sans-serif';
        cx.fillText(`${['reference', 'new', 'difference x8'][x]}  place ${r.i}  ${r.diffPct}% over, max ${r.maxDiff}`, x * W + 8, y * H + 18);
      }),
    );
    cv.onclick = () => cv.remove();
    document.body.appendChild(cv);
  }
}
