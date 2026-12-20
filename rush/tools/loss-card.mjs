// THE GRAPHICS CARD DROPPING THE GAME, ON THE OWNER'S CARD, ALL CIRCUITS IN ONE GO (19 December; the checks of
// tools/context-loss.mjs, which runs one circuit headless, made a page for his Chrome). Writes agents/builds/loss-runner.html.
// Opened in his Chrome from the same folder as a build, it loads the build in a frame once for each circuit and once into the
// menu for the garage. DETERMINISTIC MODE (`det=1`, core/Determinism.js), as base-card.mjs and warm-card.mjs: the game's
// frames and timers run only when the runner steps them (`__det.step` / `__det.until` / `__det.frame`), so the check finishes
// in a background tab too (its first run, in real time, never left the countdown there: Chrome stops a hidden tab's frames).
// Times below are game time, 60 frames a second. The loss and the restore are still the browser's own events: they reach the
// page in the real breaks between stepped frames, and the game's clock must carry on through them.
//   race|<circuit>  `#track=<id>&q=<q>&autostart=race&auto=1&sky=64x8&nodr&det=1` (context-loss.mjs's address, in det mode; the
//                   countdown runs by itself, no Enter: det mode stops outside keys), the car on the autopilot until 110 m round.
//                   Then, as context-loss.mjs: the picture and the race clock looked at for 1.5 s before, while lost
//                   (WEBGL_lose_context loseContext() on the game canvas's context), 4 s after restoreContext() and 10 s after
//                   (should the browser's restored event come later than 4 s, the 4 s are counted from it, and it is reported as
//                   `restoreLate`). PASS when all of these hold:
//                     picture changing before, at 4 s and at 10 s after (the frame's own picture, copied in the frame's task);
//                     race clock running before, while lost, and both times after;
//                     the fault box shown while lost, saying the context was lost, and gone once the card is back;
//                     the device's onLost and onRestored each fired exactly once (a listener of the runner's own on the device);
//                     the game knew (`_ctxLost` true while lost, false after);
//                     the programs the renderer holds back to the count before the loss once the sky is baked again and
//                     `_precompile` has run (waited for up to 30 s);
//                     no error in `__review.state().errs`.
//   garage          `#q=<q>&sky=64x8&nodr&det=1`, into the menu: the garage opened and closed, then its stage disposed as the UI does on a
//                   change of quality (GarageStage.dispose: renderer.dispose + forceContextLoss on ITS OWN canvas), then opened
//                   and closed again (a new stage made). PASS: the garage's canvas lost its context once; the game's device
//                   onLost did NOT fire, the game's context is not lost and no fault box; the garage came up again; no error.
//   loss-runner.html?build=<file>[&tracks=a,b][&garage=0][&q=high][&par=3][&extra=noclip]
//     tracks: default all 8 circuits. par: frames side by side in this one tab (default 3; the tab may be in the background).
// Results are kept in localStorage under the runner's address: reloading it carries on with the first check not yet done.
// The answers are on the runner's `window.__loss` ('race|<circuit>' / 'garage', each with `pass`, `bad` and its numbers) and
// `window.__lossDone`, and in its log.
//   node tools/loss-card.mjs
import { mkdirSync, writeFileSync } from 'node:fs';

const TRACKS = ['solstice', 'cinder', 'deeps', 'dreadnought', 'frostbite', 'rapids', 'starfall', 'wake'];
const page = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Context loss runner</title>
<style>body{font:14px system-ui;background:#111;color:#ddd;margin:12px}iframe{width:640px;height:360px;border:1px solid #333;margin:2px}#log{white-space:pre;font:12px ui-monospace,monospace}</style></head>
<body><div id="state">starting</div><div id="frames"></div><div id="log"></div><script>
const P = new URLSearchParams(location.search);
const BUILD = P.get('build'), Q = P.get('q') || 'high', PAR = Math.max(1, +(P.get('par') || 3)), GARAGE = P.get('garage') !== '0';
const EXTRA = P.getAll('extra').map((x) => '&' + x).join('');
const TRACKS = P.get('tracks') ? P.get('tracks').split(',') : ${JSON.stringify(TRACKS)};
// (a store of its own for the det-mode runner, so results from the real-time runner before it are not taken as done)
const STORE = 'loss-runner-det|' + location.search;
let kept = {};
try { kept = JSON.parse(localStorage.getItem(STORE) || '{}'); } catch {}
window.__loss = kept;
const log = (s) => (document.getElementById('log').textContent += s + '\\n');
// (the runner's own waits: tried at once, then every 250 ms. In a background tab Chrome slows these timers to once a second or
//  less, so they wait only for a page to load; everything the game does is stepped frame by frame through its __det)
const waitFor = (test, ms = 600000) => new Promise((res, rej) => { const t0 = Date.now(); const go = () => { let v = false; try { v = test(); } catch {} if (v) { res(v); return true; } if (Date.now() - t0 > ms) { rej(new Error('timed out')); return true; } return false; }; if (go()) return; const k = setInterval(() => go() && clearInterval(k), 250); });
// (a frame's address set and its load event awaited: no timer, so not slowed in a background tab)
const load = (f, src) => new Promise((res) => { f.onload = () => { f.onload = null; res(); }; f.src = src; });
// (the programs the renderer holds, read as warm-card.mjs and Baseline.js read them)
const progs = (g) => (g.gfx.device ? g.gfx.device.stats.programs : g.gfx.renderer.info.programs);
async function open(f, hash) {
  await load(f, BUILD + '?r=' + Date.now() + '#' + hash);
  await waitFor(() => f.contentWindow && f.contentWindow.__review && f.contentWindow.__game);
  if (!f.contentWindow.__det) throw new Error('the build has no deterministic mode (no __det with det=1)');
  // (in det mode up() runs the frames itself, on the virtual clock, until the circuit is ready: game/Remote.js)
  const w = f.contentWindow, up = await w.__review.up();
  if (!up || !up.ready) throw new Error('the game did not come up ' + JSON.stringify((up && up.errs) || []).slice(0, 150));
  return w;
}
// THE FRAME'S OWN PICTURE: the canvas is copied straight after the game's frame has drawn it, in the same task (a WebGL canvas
// read in another task may be blank: render/device/Device.js \`capture\`; a stepped frame runs the game's frame and this copy in
// one task). The middle of the picture, as context-loss.mjs clips it (x 120-360, y 95-205 of 480 x 270), at 96 x 44, hashed.
// Frames are stepped one at a time until one is copied: 'no frame' when the game drew nothing in 180 frames (3 s).
function hooker(w, g, D) {
  const cv = w.document.createElement('canvas');
  cv.width = 96;
  cv.height = 44;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  let want = null;
  const orig = g._frameEnd;
  g._frameEnd = function (...a) {
    const r = orig.apply(this, a);
    if (want) {
      const done = want;
      want = null;
      let h = 'unreadable';
      try {
        const c = g.gfx.renderer.domElement, W = c.width, H = c.height;
        cx.clearRect(0, 0, 96, 44);
        cx.drawImage(c, W * 0.25, H * (95 / 270), W * 0.5, H * (110 / 270), 0, 0, 96, 44);
        const d = cx.getImageData(0, 0, 96, 44).data;
        let x = 2166136261;
        for (let i = 0; i < d.length; i++) x = Math.imul(x ^ d[i], 16777619);
        h = (x >>> 0).toString(16);
      } catch (e) { h = 'unreadable: ' + String(e).slice(0, 60); }
      done(h);
    }
    return r;
  };
  return async () => {
    let got = null;
    want = (h) => (got = h);
    for (let i = 0; i < 180 && got === null; i++) await D.step(1);
    want = null;
    return got === null ? 'no frame' : got;
  };
}
async function race(f, id) {
  const w = await open(f, 'track=' + id + '&q=' + Q + '&autostart=race&auto=1&sky=64x8&nodr&det=1' + EXTRA), g = w.__game, D = w.__det, dev = g.gfx.device, bad = [];
  // (context-loss.mjs presses Enter once the page is ready; det mode stops outside keys before the game hears them, and the
  //  countdown runs by itself, as in warm-card.mjs. At most 180 s of game time, as the real-time runner waited.)
  const went = await D.until(() => g.race && g.race.player && g.race.player.u > 110, 10800);
  if (!went.ok) throw new Error('the car never got 110 m round (state ' + g.state + ', race ' + (g.race && g.race.state) + ', frame ' + D.state().frame + ')');
  let lostN = 0, restoredN = 0;
  const onL = () => lostN++, onR = () => restoredN++;
  dev.onLost(onL);
  dev.onRestored(onR);
  const snap = hooker(w, g, D);
  const look = async (tag) => {
    const a = await snap(), t0 = g.race.time;
    await D.step(90);
    const b = await snap(), t1 = g.race.time;
    return { tag, changing: a !== b && a !== 'no frame' && b !== 'no frame' && !/^unreadable/.test(a + b), running: t1 > t0, a, b };
  };
  const looks = [];
  const before = await look('before');
  looks.push(before);
  const pre = progs(g).length;
  const gl = g.gfx.renderer.getContext(), lose = gl.getExtension('WEBGL_lose_context');
  if (!lose) throw new Error('no WEBGL_lose_context on this card');
  lose.loseContext();
  const lost = await look('lost');
  looks.push(lost);
  const F = g._faults, box = F && F.el;
  const fault = !!(box && box.isConnected && /context lost/i.test(box.textContent));
  const knewLost = g._ctxLost === true, lostAfterLoss = lostN, restoredWhileLost = restoredN;
  lose.restoreContext();
  // (4 s of game time; the browser's restored event reaches the page in the breaks between frames. Should it not have come by
  //  then, frames go on until it does (up to 30 s of real time) and the 4 s are counted from it: reported as restoreLate)
  await D.step(240);
  let restoreLate = false;
  if (restoredN === 0) {
    restoreLate = true;
    const r0 = Date.now();
    while (restoredN === 0 && Date.now() - r0 < 30000) await D.step(1);
    await D.step(240);
  }
  const back4 = await look('given back');
  looks.push(back4);
  await D.step(360);
  const back10 = await look('ten seconds on');
  looks.push(back10);
  // the warm-up after the card is back: the sky baked again, then every program (Game.js \`_frame\`, \`_ctxBack\`)
  const rebaked = (await D.until(() => g._ctxBack === false, 1800)).ok;
  let post = progs(g).length;
  await D.until(() => (post = progs(g).length) === pre, 1800);
  await D.step(60);
  post = progs(g).length;
  const boxGone = !(g._faults && g._faults.el);
  for (const l of looks) {
    if (l.tag !== 'lost' && !l.changing) bad.push('picture not changing ' + l.tag + ' (' + l.a + ' ' + l.b + ')');
    if (!l.running) bad.push('race clock stopped ' + l.tag);
  }
  if (!fault) bad.push('no fault box saying the context was lost' + (box ? ': ' + box.textContent.slice(0, 120) : ''));
  if (!knewLost) bad.push('the game did not know it was lost (_ctxLost ' + g._ctxLost + ')');
  if (lostAfterLoss !== 1 || lostN !== 1) bad.push('onLost fired ' + lostN + ' times');
  if (restoredWhileLost !== 0) bad.push('onRestored fired before restoreContext');
  if (restoredN !== 1) bad.push('onRestored fired ' + restoredN + ' times');
  if (g._ctxLost) bad.push('the game still thinks it is lost');
  if (!rebaked) bad.push('the warm-up after the loss never finished (_ctxBack ' + g._ctxBack + ')');
  if (post !== pre) bad.push('programs ' + post + ' after the warm-up, ' + pre + ' before the loss');
  if (!boxGone) bad.push('the fault box still up after the card came back');
  const errs = (await w.__review.state()).errs || [];
  if (errs.length) bad.push(errs.length + ' errors');
  dev.off(onL);
  dev.off(onR);
  return {
    pass: bad.length === 0, bad, looks: looks.map((l) => l.tag + ':' + (l.changing ? 'moving' : 'STILL') + '/' + (l.running ? 'running' : 'STOPPED')).join(' '),
    fault, onLost: lostN, onRestored: restoredN, restoreLate, programsBefore: pre, programsAfter: post, rebaked, boxGone, raceState: g.race.state, raceTime: +(g.race.time || 0).toFixed(1), errs: errs.slice(0, 4),
  };
}
async function garage(f) {
  const w = await open(f, 'q=' + Q + '&sky=64x8&nodr&det=1' + EXTRA), g = w.__game, D = w.__det, U = g.ui, dev = g.gfx.device, bad = [];
  let gameLost = 0, garageLost = 0;
  dev.onLost(() => gameLost++);
  U.open('garage');
  await D.step(120);
  const st = U.garageStage;
  if (!st || !st.renderer) throw new Error('no garage stage (' + st + ')');
  const gcv = st.renderer.domElement;
  gcv.addEventListener('webglcontextlost', () => garageLost++);
  U.back();
  await D.step(60);
  // (closing the garage keeps its stage; it is disposed when the quality changes: UI.js \`_bay\`. Done here as \`_bay\` does it.)
  if (U.garageStage === st) {
    st.dispose();
    U.garageStage = undefined;
  }
  await D.step(90);
  U.open('garage');
  await D.step(120);
  const again = U.garageStage;
  const reopened = !!(again && again !== st && again.renderer);
  U.back();
  await D.step(60);
  const gameGlLost = g.gfx.renderer.getContext().isContextLost();
  const box = g._faults && g._faults.el;
  if (garageLost !== 1) bad.push("the garage's canvas lost its context " + garageLost + ' times (dispose not exercised?)');
  if (gameLost) bad.push("the game's onLost fired " + gameLost + ' times');
  if (gameGlLost) bad.push("the game's context is lost");
  if (g._ctxLost) bad.push('the game thinks it is lost');
  if (box) bad.push('a fault box: ' + box.textContent.slice(0, 120));
  if (!reopened) bad.push('the garage did not come up again after its stage was disposed');
  const errs = (await w.__review.state()).errs || [];
  if (errs.length) bad.push(errs.length + ' errors');
  return { pass: bad.length === 0, bad, garageLost, gameLost, gameGlLost, reopened, errs: errs.slice(0, 4) };
}
(async () => {
  if (!BUILD) { document.getElementById('state').textContent = 'give build=<file>'; return; }
  const queue = [...TRACKS.map((t) => ['race', t]), ...(GARAGE ? [['garage', '']] : [])];
  const worker = async (f) => {
    for (let j; (j = queue.shift()); ) {
      const key = j[0] === 'garage' ? 'garage' : 'race|' + j[1];
      if (window.__loss[key]) { log(key + ' (done before) ' + JSON.stringify(window.__loss[key])); continue; }
      document.getElementById('state').textContent = 'running ' + key;
      let out;
      try { out = await (j[0] === 'race' ? race(f, j[1]) : garage(f)); } catch (e) { out = { pass: false, err: String(e).slice(0, 200) }; }
      window.__loss[key] = out;
      try { localStorage.setItem(STORE, JSON.stringify(window.__loss)); } catch {}
      log(key + ' ' + JSON.stringify(out));
      await load(f, 'about:blank');
    }
  };
  const frames = [];
  for (let i = 0; i < PAR; i++) { const f = document.createElement('iframe'); document.getElementById('frames').appendChild(f); frames.push(f); }
  await Promise.all(frames.map(worker));
  for (const f of frames) f.remove();
  window.__lossDone = true;
  const bad = Object.entries(window.__loss).filter(([, v]) => !v.pass).map(([k]) => k);
  document.getElementById('state').textContent = 'DONE: ' + (bad.length ? 'NOT PASSED ' + bad.join(' ') : 'all passed');
})();
<\/script></body></html>`;
mkdirSync('agents/builds', { recursive: true });
writeFileSync('agents/builds/loss-runner.html', page);
console.log('agents/builds/loss-runner.html');
