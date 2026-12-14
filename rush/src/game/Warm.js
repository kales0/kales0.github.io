// Preparing circuits ahead of need: building a world out of sight to have its shaders compiled and kept, behind a cup's loading screen
// or (where the browser can compile quietly) a little each frame behind the menu.
// Part of Game: these are methods of it (Game.js adds them to its prototype), kept in their own file because they are one job.
import { began } from '../core/Slice.js';
import { BufferAttribute, BufferGeometry, Euler, Group, Matrix4, Mesh, SpotLight, Vector3 } from 'three';
import { Settings, QUALITY, TIERS } from '../core/Settings.js';
import { benchmarkGPU } from '../core/Benchmark.js';
import { Input } from '../core/Input.js';
import { clamp, damp, saturate, wrap } from '../core/math.js';
import { Graphics, SUN_DIR } from '../render/Graphics.js';
import { World } from '../render/World.js';
import { CarModel, makeGhost, makeShadowProxy, shadowGeo } from '../render/CarModel.js';
import { roadTextures, roadTexturesReady, TRACK_LOOK } from '../render/TrackMesh.js';
import { runJob, jobHandlers, jobsMode } from '../core/Jobs.js';
import { CameraRig } from '../render/CameraRig.js';
import { SpeedStreaks, Sparks } from '../render/Particles.js';
import { SKY_PRESETS } from '../render/Sky.js';
import { Track, TrackFrame } from '../track/Track.js';
import { TRACKS, TRACK_ORDER, CUPS, CUP_POINTS, makeTrack, makeTrackSteps, retireCircuit } from '../track/tracks.js';
import { THEMES, themeFor } from '../world/themes.js';
import { PAINTS } from '../render/CarModel.js';
import { Race, START_U } from './Race.js';
import { buildDistricts, districtAt } from './districts.js';
import { AudioEngine } from '../audio/Audio.js';
import { UI, fmtTime, ord } from '../ui/UI.js';
import { TUNE, DISPLAY_SPEED_SCALE } from '../physics/tuning.js';

import { DT, HASH, TF, themeOf, WARM_ORDER, WARM_WHEN_IDLE, warmWhenIdle, warmId } from './shared.js';

export const Warm = {
  /**
   * Build a circuit and its whole world behind the loading screen, freeing the previous
   * one first. `done` runs once every shader is compiled and the scene is ready to show.
   */
  /**
   * Keep every shader program the renderer has, for good. three.js frees a program when the last material using it goes, so
   * each time a world left the screen its shaders went too and had to be compiled again the next time it came round: on a
   * real GPU that is the single slowest thing a frame can be asked to wait for. Held on to, each is compiled once per session.
   */
  _pinPrograms() {
    for (const p of this.gfx.renderer.info.programs || [])
      if (!p._pinned) {
        p._pinned = true;
        p.usedTimes++;
      }
  },
  /**
   * The same, for hand-written shaders. three.js numbers each distinct shader source and forgets the number when the last
   * material using it goes; the next material with the very same source then gets a new number, and with it a "new" program
   * to compile. One spare material per source, never thrown away, keeps the numbers (and so the programs) for good.
   */
  _keepShaders(meshes) {
    const K = this._kept || (this._kept = new Map()),
      R = this.gfx.renderer;
    let made = null;
    for (const mesh of meshes)
      for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        if (!m || !m.isShaderMaterial) continue;
        let byV = K.get(m.fragmentShader);
        if (!byV) K.set(m.fragmentShader, (byV = new Set()));
        if (byV.has(m.vertexShader)) continue;
        byV.add(m.vertexShader);
        const keep = m.clone();
        keep.uniforms = m.uniforms; // (its uniforms are never used: it is never drawn)
        (made = made || new Group()).add(
          new Mesh(this._keepGeo || (this._keepGeo = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(9), 3))), keep),
        );
      }
    if (!made) return;
    const prev = R.getRenderTarget();
    R.setRenderTarget(this.gfx.post.sceneRT);
    try {
      R.compile(made, this.gfx.camera, this.gfx.scene);
    } catch {
      /* nothing lost */
    }
    R.setRenderTarget(prev);
    (this._keepers = this._keepers || []).push(made);
  },
  /**
   * WARMING THE OTHER WORLDS. Each world brings its own shaders, road textures and grids, and the first time any of them is
   * wanted the frame that wants it stops. So each other world is built once, purely to hand those to the driver, and thrown away.
   * That used to happen behind the FIRST LOADING SCREEN, for every world there is: two thirds of the first load, and growing by
   * a second or more for every circuit added (eight circuits: ten seconds of sixteen, measured). It now happens after the game
   * is up, in the menu, a slice a frame, giving way to anything else that is going on (`_bgWarmStep`). The first load is one
   * circuit's worth, however many circuits there are; and a world that has not been reached yet is simply warmed when it is
   * loaded or previewed, behind its own loading bar, as it would be anyway.
   */
  *_warmWorld(id) {
    const R = this.gfx.renderer,
      W = this.world,
      ready = (m) => {
        const pr = R.properties.get(m).currentProgram;
        return !pr || !pr.isReady || pr.isReady();
      };
    const at = (what) => {
      this._warmAt = what;
    }; // (what it is doing, for tools/warm-cost.mjs)
    // the road's textures: painted on a worker thread, then handed to the graphics card one at a time
    at('road textures');
    yield* roadTexturesReady(this.gfx.maxAnisotropy, themeOf(id).look);
    for (const t of Object.values(roadTextures(this.gfx.maxAnisotropy, { ...TRACK_LOOK, ...(themeOf(id).look || {}) }))) {
      at('road texture to the card');
      if (t && t.isTexture) R.initTexture(t);
      yield;
    }
    at('road: laying out');
    if (!(this._tracks && this._tracks[id])) {
      const t = yield* makeTrackSteps(id);
      (this._tracks = this._tracks || {})[id] = this._tracks[id] || t;
      yield;
    }
    at('stage');
    const gen = W.stage(this._trackFor(id), themeOf(id));
    let r;
    do {
      r = gen.next();
      const st0 = W.staging;
      at(st0 && st0.scenery ? 'build: ' + st0.scenery.at : st0 && st0.at ? st0.at : 'stage');
      yield r.value === 'wait' ? 'wait' : undefined;
    } while (!r.done);
    const st = r.value,
      mats = new Set(),
      prev = R.getRenderTarget();
    if (st.scenery.prewarm) {
      at('prewarm');
      st.scenery.prewarm(R);
      yield;
    }
    for (const m of W.stagedMeshes(st)) {
      at('compile ' + (m.name || m.type));
      R.setRenderTarget(this.gfx.post.sceneRT); // programs are keyed on the target's colour space
      try {
        for (const x of R.compile(m, this.gfx.camera, this.gfx.scene)) mats.add(x);
      } catch {
        /* skip it */
      }
      R.setRenderTarget(prev);
      yield;
    }
    at('waiting for the shaders');
    const until = performance.now() + 15000;
    while (performance.now() < until && [...mats].some((m) => !ready(m))) yield 'wait';
    at('keep');
    this._keepShaders(W.stagedMeshes(st));
    this._pinPrograms();
    yield;
    at('discard');
    this._retire(W.release(st)); // (freed a little at a time, like any world that has been replaced)
  },
  /**
   * A slice of that, from the menu's frame: only when nothing else wants the time, and never in a frame that is already running long.
   * The exception is a RUSH (`prepareCup`): the circuits of the cup that has just been chosen, done at once and at full speed
   * behind a loading screen, so that the previews which follow on the cup's screen have nothing left to compile.
   */
  _bgWarmStep(real) {
    const bw = this._bgWarm;
    if (!bw || this.pendingStart || this.pendingQuality || this.pendingPreview) return;
    const rush = this._rushing();
    if (!rush) {
      if (bw.hold || this.fade < 0.9 || performance.now() < bw.at) return;
      if (real > (this._ftBase || 1 / 60) * 1.6 + 0.004 && !globalThis.__warmBudget) bw.rest = 4;
      if (bw.rest > 0) {
        bw.rest--;
        return;
      }
    }
    if (!bw.gen) {
      const here = warmId(this.trackId);
      bw.ids = bw.ids.filter((id) => id !== here && !bw.done.has(id));
      if (bw.rush) bw.rush = bw.rush.filter((id) => bw.ids.includes(id));
      if (!bw.ids.length) {
        this._bgWarm = null;
        return;
      }
      if (bw.hold && !this._rushing()) return;
      bw.gen = this._warmWorld(bw.ids[0]);
      bw.n = 0;
    }
    // How much of a frame this may have: a quarter of what a frame is on this screen (1.5 ms at 165 Hz, 4 ms at 60), and never a step
    // started that could not end inside it. A step runs for about 1.5 ms before it hands back (the clock in every build loop), so at
    // 165 Hz that is one step a frame; behind a loading screen there is nothing to keep smooth, and it has 28 ms.
    const SLICE = 1.5,
      t1 = performance.now(),
      budget = rush ? 28 : globalThis.__warmBudget || Math.min(4, Math.max(SLICE, (this._ftBase || 1 / 60) * 250));
    let w;
    do {
      const t2 = performance.now();
      began();
      w = bw.gen.next();
      bw.n++;
      if (window.__warmLog) {
        const d = performance.now() - t2;
        if (d > 3) window.__warmLog.push([+d.toFixed(1), bw.ids[0], this._warmAt, t2]);
      }
    } while (!w.done && w.value !== 'wait' && performance.now() - t1 + SLICE <= budget);
    if (w.done) {
      const id = bw.ids.shift();
      bw.done.add(id);
      bw.gen = null;
      if (bw.rush) bw.rush = bw.rush.filter((x) => x !== id);
    }
  },
  /** Is a cup's rush still going? */
  _rushing() {
    const bw = this._bgWarm;
    return !!(bw && bw.rush && bw.rush.length);
  },
  /** Does the background warm want this frame? */
  // (WARM_WHEN_IDLE. The other circuits are prepared behind the menu, a quarter of each frame (see _bgWarmStep). That only works because nothing in
  // a build holds the thread for long any more: the heavy sums are jobs on worker threads (core/Jobs.js), and everything else in a
  // build yields every few milliseconds. `node tools/warm-cost.mjs` lists every step that still takes longer than it should; a
  // new world's build steps must be written the same way (generators that yield by the clock inside their loops), or it will show there.)
  _bgWarmDue() {
    const bw = this._bgWarm;
    return !!bw && (this._rushing() || (warmWhenIdle() && (globalThis.__warmIdle || this._quietCompile()) && !bw.hold && performance.now() >= bw.at));
  },
  /**
   * Can this browser compile shaders without stopping the picture? Only with KHR_parallel_shader_compile (Chrome, Edge, Safari).
   * Firefox has never had it: there every shader compiled stalls the drawing until it is done, however the work is sliced on our
   * side, so behind a menu there is nothing that can be prepared quietly. In such a browser circuits are prepared only behind
   * loading screens (a cup's when the cup is chosen, any when it is raced), and the menu is left alone.
   */
  _quietCompile() {
    if (this._quiet === undefined) {
      this._quiet = !!this.gfx.renderer.extensions.has('KHR_parallel_shader_compile');
      if (!this._quiet)
        console.info(
          '[warm] this browser cannot compile shaders in the background (no KHR_parallel_shader_compile): circuits are prepared behind loading screens, not behind the menu',
        );
    }
    return this._quiet;
  },
  /**
   * A cup has been chosen in the menu. Its screen shows its circuits behind the menu, one after another, so before the screen
   * opens, behind a loading screen: (1) whichever of them have not been warmed yet are done, first in the queue and at full
   * speed, and (2) if the circuit behind the menu is not one of this cup's, the cup's first is put there. `then` (which opens
   * the cup's screen) is called when that is done, or at once when there was nothing to do.
   */
  prepareCup(cupId, then) {
    if (this._cupLoad) return;
    const bw = this._bgWarm,
      cup = CUPS.find((c) => c.id === cupId),
      here = warmId(this.trackId),
      want = [];
    if (!cup || this.state !== 'menu' || this.pendingStart || this.pendingQuality) {
      then();
      return;
    }
    if (bw)
      for (const t of cup.tracks) {
        const id = warmId(t);
        if (id && id !== here && !bw.done.has(id) && bw.ids.includes(id) && !want.includes(id)) want.push(id);
      }
    const pv = this.pendingPreview,
      arriving = pv && (pv.phase === 'swap' || pv.phase === 'settle') ? pv.track : this.trackId;
    // (one of the cup's circuits that was put aside when it left the screen is the one to show: it is there already)
    const swap = cup.tracks.includes(arriving) ? null : cup.tracks.find((t) => this.parked(t)) || cup.tracks[0];
    // (the circuit about to be put behind the menu is not warmed first: showing it warms it, and it would only be built twice)
    if (swap) {
      const k = want.indexOf(warmId(swap));
      if (k >= 0) want.splice(k, 1);
    }
    if (!want.length && !swap) {
      then();
      return;
    }
    if (!want.length && this.parked(swap)) {
      // nothing to load at all: the cup opens at once, and its circuit changes places with the one behind the menu (a quick fade)
      this._pvQueued = null;
      this.cancelPreview();
      then();
      if (!this.pendingPreview && this.previewTrack(swap, 0, true)) {
        this.pendingPreview.dark = true;
        this.fadeTarget = 0;
      } else this._pvQueued = swap;
      return;
    }
    this._pvQueued = null;
    this.cancelPreview(); // (one that is changing places this very moment is left to finish)
    if (want.length) {
      if (bw.gen && want.includes(bw.ids[0])) {
        want.splice(want.indexOf(bw.ids[0]), 1);
        want.unshift(bw.ids[0]);
      } else this._bgWarmAbort(); // (one of them is already under way: it goes first, and keeps what it has done)
      bw.ids = [...want, ...bw.ids.filter((id) => !want.includes(id))];
      bw.rush = want;
      bw.rushN = want.length;
    }
    this._cupLoad = { then, swap, parts: want.length + (swap ? 1 : 0), stage: 'warm', n: 0 };
    this.ui.showLoading(
      { place: 'Grand Prix', name: cup.name, blurb: cup.tracks.map((t) => TRACKS[t].name).join('  ·  '), colors: TRACKS[cup.tracks[0]].colors },
      false,
    );
  },
  /**
   * A frame of that. While circuits are being warmed nothing else is done or drawn (returns true: the frame ends here); while
   * the cup's first circuit is being brought up behind the loading screen the frame goes on as usual, because that needs it.
   */
  _cupLoadStep(real) {
    const cl = this._cupLoad,
      bw = this._bgWarm;
    if (cl.stage === 'warm') {
      if (this._rushing()) {
        this._bgWarmStep(real);
        if (this._rushing()) {
          const at = bw.rushN - bw.rush.length;
          this.ui.setLoading((at + (bw.gen ? 1 - Math.exp(-bw.n / 140) : 0)) / cl.parts, TRACKS[bw.rush[0]].name);
          return true;
        }
      }
      if (bw) bw.rush = null;
      if (this.pendingPreview) return false; // (the one that was changing places when the cup was chosen: let it land)
      cl.stage = 'swap';
      if (!cl.swap || cl.swap === this.trackId || !this.previewTrack(cl.swap, 0, true)) cl.swap = null;
      else this.pendingPreview.force = true;
      return false;
    }
    if (this.pendingPreview) {
      cl.n++;
      this.ui.setLoading((cl.parts - 1 + (1 - Math.exp(-cl.n / 90))) / cl.parts, TRACKS[cl.swap].name);
      return false;
    }
    this._cupLoad = null;
    this.ui.setLoading(1);
    this.ui.hideLoading();
    this.last = performance.now();
    cl.then();
    return false;
  },
  /**
   * The cup screen is open (its id) or not (null). While it is, the warming of every other world STOPS: nothing but the
   * previews gets the machine. Leaving the screen picks it up again.
   */
  _cupFocus(cupId) {
    if (cupId === this._cupAt) return;
    this._cupAt = cupId;
    const bw = this._bgWarm;
    if (!bw) return;
    if (cupId) {
      this._bgWarmAbort();
      bw.hold = true;
    } else {
      bw.hold = false;
      bw.at = Math.max(bw.at, performance.now() + 1500);
    }
  },
  /** Something else wants the world's staging slot (a preview, a race): a world half warmed is dropped, to be started again later. */
  _bgWarmAbort() {
    const bw = this._bgWarm;
    if (bw && bw.gen) {
      bw.gen = null;
      try {
        this.world.discard();
      } catch {
        /* nothing staged yet */
      }
    }
  },
  /** Ask the driver to build all shader programs for the current scene, without blocking. */
  _precompile() {
    const r = this.gfx.renderer,
      prev = r.getRenderTarget();
    try {
      r.setRenderTarget(this.gfx.post.sceneRT); // programs are keyed on the target's colour space
      const p = r.compileAsync(this.gfx.scene, this.gfx.camera);
      // (THE COCKPIT TOO. It is drawn by its own camera, which sees its own lights, so its six shaders are not the ones the
      //  line above builds; they were built the first time the seat view was shown, which for anyone who starts in the
      //  chase view is in the middle of a race. The owner, 14 December: "when I toggle cameras mid race I find there is
      //  stutter when it switches to cockpit view". Measured: 77 programs before the first switch, 83 after, none after that.)
      const ck = this.playerModel && this.playerModel.cockpit,
        p2 = ck ? r.compileAsync(ck, this.gfx.cockpitCamera, this.gfx.scene) : null;
      r.setRenderTarget(prev);
      return Promise.all([p, p2]).catch(() => {});
    } catch {
      r.setRenderTarget(prev);
      return Promise.resolve();
    }
  },
};
