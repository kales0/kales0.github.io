// WORKER THREADS. The heavy, self-contained parts of building a circuit (painting its road textures, cutting every prop by the
// water's surface…) are JOBS: a name and a plain function of plain data (jobs/index.js). On the page they are sent to a small pool
// of worker threads, so the game goes on drawing while they are done; where workers cannot be had (a host that forbids them), or
// when the caller cannot wait, the very same function is run here instead. Results are identical either way.
//
// A worker runs THE GAME'S OWN SCRIPT (the page's #game-src, started from its text): src/main.js sees that it has no page and
// serves jobs instead of starting a game. So a job may use any code the game has, as long as it needs no page: the one rule is
// that no module touches `document` or `window` as it loads (tools/jobs-test.mjs fails if one does).
import { DET } from './Determinism.js';
const JOBS = {};
/** Register a job: fn(payload, inWorker) → { result, transfer?: [] }. Called by jobs/index.js, on the page and in the worker alike. */
export function defineJob(name, fn) {
  JOBS[name] = fn;
}
export const jobHandlers = JOBS;

let pool = null,
  next = 0,
  seq = 0,
  dead = false;
const waiting = new Map();
function start() {
  if (pool || dead) return;
  if (DET) {
    // (deterministic mode, core/Determinism.js: jobs on the page, in the order asked; results are identical either way)
    dead = true;
    return;
  }
  try {
    const src = typeof document !== 'undefined' && document.getElementById('game-src');
    if (!src || !src.textContent || src.textContent.length < 50 || typeof Worker === 'undefined') {
      dead = true;
      return;
    }
    const url = URL.createObjectURL(new Blob([src.textContent], { type: 'text/javascript' }));
    const n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 1));
    pool = [];
    for (let i = 0; i < n; i++) {
      const w = new Worker(url);
      w.onmessage = (e) => {
        const d = e.data,
          p = waiting.get(d.id);
        if (!p) return;
        waiting.delete(d.id);
        if (d.ok) p.resolve(d.result);
        else p.reject(new Error(d.error));
      };
      w.onerror = (e) => {
        if (e && e.preventDefault) e.preventDefault();
        fail('a worker could not run: ' + ((e && e.message) || 'unknown'));
      };
      pool.push(w);
    }
  } catch (e) {
    fail('workers are not available here: ' + (e && e.message));
  }
}
/** Workers are no use here: say so once, and give every job that was waiting on one back to its caller (who will do it here). */
function fail(why) {
  if (!dead) console.warn('[jobs] ' + why + ': jobs will run on the main thread');
  dead = true;
  if (pool)
    for (const w of pool) {
      try {
        w.terminate();
      } catch {
        /* gone already */
      }
    }
  pool = null;
  for (const p of waiting.values()) p.reject(new Error(why));
  waiting.clear();
}
/** How the jobs are being run: 'workers ×n' or 'main thread'. */
export function jobsMode() {
  start();
  return pool ? `workers ×${pool.length}` : 'main thread';
}
/**
 * Run a job on a worker. Rejects if there are none (the caller then runs it here: see awaitJob). The payload is copied, except for
 * the buffers named in `transfer`, which are handed over (the page no longer has them: only for data made for the worker alone).
 */
export function runJob(name, payload, transfer) {
  start();
  if (!pool) return Promise.reject(new Error('no workers'));
  return new Promise((resolve, reject) => {
    const id = ++seq;
    waiting.set(id, { resolve, reject });
    try {
      pool[next++ % pool.length].postMessage({ id, name, payload }, transfer || []);
    } catch (e) {
      waiting.delete(id);
      reject(e);
    }
  });
}
/**
 * For a build written as a generator: `const r = yield* awaitJob('name', payload)`. Yields until the worker answers, and
 * returns its result. If there are no workers, if the worker fails, or if whoever is driving the generator never lets the
 * page breathe (a tool running a build straight through, which would otherwise wait for ever), the job is done here.
 * `transfer`: buffers in the payload to hand over rather than copy; then `spare()` must give the payload again for that case.
 */
export function* awaitJob(name, payload, transfer = null, spare = null) {
  let out,
    state = 0,
    turned = false;
  runJob(name, payload, transfer).then(
    (r) => {
      out = r;
      state = 1;
    },
    () => {
      state = 2;
    },
  );
  setTimeout(() => {
    turned = true;
  }, 0);
  const t0 = performance.now();
  // (and a worker that has not answered in ten seconds is not going to: nothing must ever hang a load)
  while (state === 0) {
    const dt = performance.now() - t0;
    if ((!turned && dt > 1200) || dt > 10000) {
      state = 2;
      break;
    }
    yield 'wait';
  }
  if (globalThis.__jobLog) globalThis.__jobLog.push(`${name}: ${Math.round(performance.now() - t0)} ms, ${state === 1 ? 'from a worker' : 'done here'}`); // (for tools)
  return state === 1 ? out : JOBS[name](spare ? spare() : payload, false).result; // (`spare`: the payload again, where the first was handed over)
}

/** How many worker threads there are (0: none, jobs run on the page). */
export function poolSize() {
  start();
  return pool ? pool.length : 0;
}
/**
 * Several jobs of one kind at once, one to each worker in turn, waited for together (a generator, as awaitJob is). Returns their
 * results in order, with null for any that could not be done on a worker: these are NOT then done on the page. For work that is
 * only worth doing if it is done elsewhere (making prop shapes ahead of need): whoever asked does without.
 */
export function* awaitAll(name, payloads) {
  const out = payloads.map(() => undefined);
  let left = payloads.length,
    turned = false;
  payloads.forEach((p, i) =>
    runJob(name, p).then(
      (r) => {
        out[i] = r;
        left--;
      },
      () => {
        out[i] = null;
        left--;
      },
    ),
  );
  setTimeout(() => {
    turned = true;
  }, 0);
  const t0 = performance.now();
  while (left > 0) {
    const dt = performance.now() - t0;
    if ((!turned && dt > 1200) || dt > 10000) break;
    yield 'wait';
  }
  if (globalThis.__jobLog)
    globalThis.__jobLog.push(`${name} ×${payloads.length}: ${Math.round(performance.now() - t0)} ms, ${left ? left + ' not answered' : 'from workers'}`);
  return out.map((r) => (r === undefined ? null : r));
}
/** What a worker thread does with its life: whichever job it is sent (src/main.js calls this where there is no page). */
export function serveJobs() {
  self.onmessage = (e) => {
    const { id, name, payload } = e.data;
    try {
      const r = JOBS[name](payload, true);
      self.postMessage({ id, ok: true, result: r.result }, r.transfer || []);
    } catch (err) {
      self.postMessage({ id, ok: false, error: String((err && err.message) || err) });
    }
  };
}
