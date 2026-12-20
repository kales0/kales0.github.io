// DETERMINISTIC MODE (18 December; docs/shared/render-architecture-plan.md, step 0). Off unless the page's address carries
// `det=<seed>` (in the hash or the query). Then the same build, loaded twice on the same machine at the same window size,
// draws the same pixels at the same moment, so a change can be compared with the picture before it, pixel for pixel. What
// makes a load differ, and what this mode does about each (found by searching src, 18 December):
//   - Math.random (90 calls in 16 scene files): one seeded stream (mulberry32, core/math.js `makeRng`).
//   - three's uuids (MathUtils.generateUUID: 4 random numbers for every Object3D, geometry, material, texture and render
//     target made): a seeded stream of their own (`globalThis.__uuidRandom`, seed apart from the shared one), so making a
//     render object more or fewer can never move the race's random numbers. tools/build.mjs rewrites that one function in
//     three's module to call `(globalThis.__uuidRandom || Math.random)()`, and fails the build if its text is not found;
//     outside this mode __uuidRandom is never set, so it is Math.random as before. (Added 19 December: references taken
//     before it, `ref19`, do not match builds after it; its references are the `ref20` family.)
//   - The wall clock (performance.now, Date.now: softflame, CarModel's uTime, build-time budgets): a virtual clock that
//     moves only when the harness runs a frame, plus a millionth of a millisecond per read, so a loop that waits for time
//     to pass still ends, and ends after the same number of reads every time.
//   - Frames and timers (requestAnimationFrame 20 uses, setTimeout 24, requestIdleCallback 2, setInterval none yet but
//     covered): queued, and run only by the
//     harness (`__det.step`, `__det.until`), timers in order of their due time on the virtual clock.
//   - Worker threads (core/Jobs.js): not started; jobs run on the page (their results are identical: Jobs.js).
//   - Work the GPU finishes when it likes (three's compileAsync in game/Warm.js, readRenderTargetPixelsAsync in PostFX's
//     light meter, background shader compiles polled by Warm.js and Previews.js): done at once, in order (render/Graphics.js
//     reads `DET`; KHR_parallel_shader_compile is not offered).
//   - The player's own settings (localStorage) and the machine's speed (first-boot benchmark, autoQuality, dynamicRes):
//     the stored settings are neither read nor written; defaults, then the address (`q=`), apply; quality never steps on
//     its own (core/Settings.js reads `DET`).
//   - Events from outside (mouse, keys, focus, visibility, resize): stopped before the game hears them, and counted.
// Nothing here runs in normal play: without `det=` the module only exports `DET = null`.
// The harness keeps the real timers for itself in `DET.real` (game/Remote.js uses them for its own waits).

const read = () => {
  if (typeof location === 'undefined') return null;
  const m = /(?:^|[#&?])det=(\d+)/.exec(location.hash) || /(?:^|[?&])det=(\d+)/.exec(location.search);
  if (!m) return null;
  const z = /(?:^|[#&?])detsize=(\d+)x(\d+)/.exec(location.hash + '&' + location.search);
  return { seed: +m[1] >>> 0, size: z ? [Math.max(320, +z[1]), Math.max(180, +z[2])] : null };
};

export const DET = read();

/** A random stream of a system's own (audio, for one): in deterministic mode seeded apart from the shared one, so what that
 *  system draws, and when, can never shift what the picture draws; otherwise Math.random itself. */
export function streamFor(name) {
  if (!DET) return () => Math.random();
  let h = 0x811c9dc5;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 0x01000193);
  return mulberry32((DET.seed ^ h) >>> 0);
}

if (DET && typeof window !== 'undefined') install(DET);

function mulberry32(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function install(D) {
  const W = window;
  D.real = {
    now: performance.now.bind(performance),
    dateNow: Date.now,
    setTimeout: W.setTimeout.bind(W),
    clearTimeout: W.clearTimeout.bind(W),
    setInterval: W.setInterval.bind(W),
    clearInterval: W.clearInterval.bind(W),
    raf: W.requestAnimationFrame.bind(W),
    caf: W.cancelAnimationFrame.bind(W),
    random: Math.random,
  };

  // (shaders compiled in the background finish when the card likes, and the game's warming of the other worlds waits on
  //  them frame by frame (game/Warm.js, game/Previews.js): without the extension three treats every program as ready at
  //  once, its documented fallback, so the same frames do the same work)
  if (typeof WebGL2RenderingContext !== 'undefined') {
    const P = WebGL2RenderingContext.prototype,
      ge = P.getExtension,
      gs = P.getSupportedExtensions;
    P.getExtension = function (name) {
      return name === 'KHR_parallel_shader_compile' ? null : ge.call(this, name);
    };
    P.getSupportedExtensions = function () {
      return (gs.call(this) || []).filter((n) => n !== 'KHR_parallel_shader_compile');
    };
  }

  // (randomness: one seeded stream)
  const rnd = mulberry32(D.seed || 1);
  D.calls = 0; // (random numbers drawn so far: two runs that differ, differ first where this does)
  Math.random = () => (D.calls++, rnd());
  // (three's uuids: a stream of their own, not counted in D.calls; tools/build.mjs points generateUUID at it)
  globalThis.__uuidRandom = streamFor('three-uuid');

  // (the clock: virtual milliseconds since load, moved by frames; each read adds a millionth of a millisecond)
  let vt = 0;
  const EPS = 1e-6;
  performance.now = () => (vt += EPS);
  const DATE0 = 1765000000000; // (a fixed day, so anything that shows the date shows the same one)
  Date.now = () => DATE0 + Math.floor(vt);

  // (frames and timers: queued for the harness)
  let seq = 0;
  let frames = new Map();
  const timers = new Map();
  W.requestAnimationFrame = (cb) => {
    const id = ++seq;
    frames.set(id, cb);
    return id;
  };
  W.cancelAnimationFrame = (id) => frames.delete(id);
  W.setTimeout = (fn, ms = 0, ...args) => {
    const id = ++seq;
    if (typeof fn === 'function') timers.set(id, { due: vt + Math.max(0, +ms || 0), id, fn, args });
    return id;
  };
  W.clearTimeout = (id) => timers.delete(id);
  // (intervals, on the same queue: the game uses none today, but one added later must not run on the real clock. Each run
  //  puts the next in the queue under the same id, unless it was cleared meanwhile, during its own run included.)
  const intervals = new Map();
  W.setInterval = (fn, ms = 0, ...args) => {
    const id = ++seq,
      every = Math.max(1, +ms || 0);
    if (typeof fn !== 'function') return id;
    const entry = { every, live: true };
    intervals.set(id, entry);
    const tick = (...a) => {
      fn(...a);
      if (entry.live) timers.set(id, { due: vt + every, id, fn: tick, args });
    };
    timers.set(id, { due: vt + every, id, fn: tick, args });
    return id;
  };
  W.clearInterval = (id) => {
    const e = intervals.get(id);
    if (e) e.live = false;
    intervals.delete(id);
    timers.delete(id);
  };
  if (W.requestIdleCallback) {
    W.requestIdleCallback = (fn) => W.setTimeout(() => fn({ didTimeout: false, timeRemaining: () => 8 }), 1);
    W.cancelIdleCallback = (id) => W.clearTimeout(id);
  }

  // Run the timers that are due, in due order (ties: in the order they were set). A timer set by a timer runs in the same
  // pass if it is already due.
  const runTimers = () => {
    for (let guard = 0; guard < 100000; guard++) {
      let next = null;
      for (const t of timers.values()) if (t.due <= vt && (!next || t.due < next.due || (t.due === next.due && t.id < next.id))) next = t;
      if (!next) return;
      timers.delete(next.id);
      D.timersRun = (D.timersRun || 0) + 1;
      next.fn(...next.args);
    }
    throw new Error('[det] timers did not settle');
  };

  let frameNo = 0;
  const FRAME = 1000 / 60;
  // ONE FRAME: the clock moves to the next sixtieth of a second, the timers due by then run, then the frame callbacks
  // queued before it began, with that time.
  const frame = () => {
    frameNo++;
    vt = Math.max(vt, frameNo * FRAME);
    runTimers();
    const due = frames;
    frames = new Map();
    for (const cb of due.values()) cb(vt);
  };
  // (between frames the harness lets the page's promises settle: a real macrotask break, which runs no virtual timer)
  const settle = () =>
    new Promise((r) => {
      const c = new MessageChannel();
      c.port1.onmessage = () => r();
      c.port2.postMessage(0);
    });

  D.frame = frame; // (one frame at once, with no break for promises: for code that steps frames itself)
  D.step = async (n = 1) => {
    for (let i = 0; i < n; i++) {
      frame();
      await settle();
    }
    return frameNo;
  };
  // Frames until `test()` is true, at most `max`; reports how many it took.
  D.until = async (test, max = 36000) => {
    for (let i = 0; i < max; i++) {
      if (test()) return { ok: true, frames: frameNo };
      frame();
      await settle();
    }
    return { ok: !!test(), frames: frameNo };
  };
  D.state = () => ({
    seed: D.seed,
    frame: frameNo,
    ms: vt,
    frames: frames.size,
    timers: timers.size,
    calls: D.calls,
    timersRun: D.timersRun || 0,
    events: { ...D.events },
  });
  // EVENTS FROM OUTSIDE (a mouse over the tab, a key, the tab losing focus or being hidden, the window resized) arrive in real
  // time, so they would make two runs differ. They are stopped before the game hears them: this module is imported first,
  // so its listeners, on the window in the capture phase, run before any of the game's, and stop the event there. Each is
  // still counted (`state().events`). The page also says it is visible and focused and has no gamepads, whatever the tab is.
  D.events = {};
  const OUTSIDE = [
    'resize',
    'visibilitychange',
    'focus',
    'blur',
    'focusin',
    'focusout',
    'pageshow',
    'pagehide',
    'pointerdown',
    'pointermove',
    'pointerup',
    'pointercancel',
    'pointerover',
    'pointerout',
    'mousedown',
    'mousemove',
    'mouseup',
    'click',
    'dblclick',
    'wheel',
    'contextmenu',
    'keydown',
    'keyup',
    'keypress',
    'touchstart',
    'touchmove',
    'touchend',
    'gamepadconnected',
    'gamepaddisconnected',
  ];
  for (const ev of OUTSIDE)
    W.addEventListener(
      ev,
      (e) => {
        D.events[ev] = (D.events[ev] || 0) + 1;
        e.stopImmediatePropagation();
      },
      true,
    );
  try {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
    document.hasFocus = () => true;
    if (navigator.getGamepads) navigator.getGamepads = () => [];
  } catch {
    /* (a browser that will not let them be set: the events are still stopped) */
  }
  W.__det = D;
}
