// Top-level game: owns every system, runs the fixed-step simulation and the frame.
import { makeDriver } from './game/Driver.js';
import { poolSize } from './core/Jobs.js';
import { BufferAttribute, BufferGeometry, DataTexture, Euler, Group, LinearFilter, Matrix4, Mesh, SpotLight, Vector3 } from 'three';
import { Settings, QUALITY, TIERS } from './core/Settings.js';
import { benchmarkGPU } from './core/Benchmark.js';
import { Input } from './core/Input.js';
import { clamp, damp, saturate, wrap } from './core/math.js';
import { Graphics, SUN_DIR } from './render/Graphics.js';
import { World } from './render/World.js';
import { CarModel, makeGhost, makeShadowProxy, shadowGeo } from './render/CarModel.js';
import { roadTextures, roadTexturesReady, TRACK_LOOK } from './render/TrackMesh.js';
import { runJob, jobHandlers, jobsMode } from './core/Jobs.js';
import { CameraRig } from './render/CameraRig.js';
import { SpeedStreaks, Sparks } from './render/Particles.js';
import { SKY_PRESETS } from './render/Sky.js';
import { Track, TrackFrame } from './track/Track.js';
import { TRACKS, TRACK_ORDER, CUPS, CUP_POINTS, makeTrack, makeTrackSteps, retireCircuit } from './track/tracks.js';
import { reviveTrack } from './track/Carry.js';
import { propTableFor } from './jobs/index.js';
import { THEMES, themeFor } from './world/themes.js';
import { PAINTS } from './render/CarModel.js';
import { Race, START_U } from './game/Race.js';
import { buildDistricts, districtAt } from './game/districts.js';
import { AudioEngine } from './audio/Audio.js';
import { UI, fmtTime, ord } from './ui/UI.js';
import { TUNE, DISPLAY_SPEED_SCALE } from './physics/tuning.js';

import { DT, HASH, TF, themeOf, WARM_ORDER, WARM_WHEN_IDLE, warmWhenIdle, warmId } from './game/shared.js';
import { Warm } from './game/Warm.js';
import { Previews } from './game/Previews.js';
import { Loading } from './game/Loading.js';
import { Flow } from './game/Flow.js';
import { FreeCamera } from './game/FreeCamera.js';
import { Wakes } from './game/Wakes.js';

// (lamps by day: see Game._dayLamp. `on` and `off` in the meter's scene units; the rest in seconds.)
const LAMP = { on: 0.085, off: 0.125, down: 0.2, up: 1.2, holdOn: 6, holdOff: 1, dwell: 3 };

export class Game {
  constructor(canvas, uiRoot) {
    const settings = (this.settings = new Settings());
    this.benchmark = null;
    if (HASH.get('q') && QUALITY[HASH.get('q')]) {
      settings.values.quality = HASH.get('q');
      settings.values.autoQuality = false;
    } else if (settings.get('autoQuality') && !settings.get('benchmarked')) {
      // first boot on this machine: measure the GPU and start on a tier it can hold
      const b = (this.benchmark = benchmarkGPU());
      if (b) settings.values.quality = b.tier;
      settings.values.benchmarked = true;
      settings.save();
    }
    this.appliedQuality = settings.values.quality;
    this.pendingQuality = null;
    this._qualityTimer = 0;
    if (HASH.get('sky')) {
      const [a, b] = HASH.get('sky').split('x');
      settings.quality.skySize = +a;
      settings.quality.skySteps = +b;
    }
    // nobody picks the weather: Halcyon turns up in a different light each time (unless a debug link pins it)
    this._todLock = !!HASH.get('tod');
    if (this._todLock) {
      settings.values.sky = HASH.get('tod');
      settings.values.skyLock = true; // (a world's own default time of day gives way to this: render/World.js `skyName`)
    } else {
      // (the pin lasts one visit. It is kept with the settings, and the settings are saved: a review with `tod=noon` left every
      //  later visit from that address at noon, Solstice's own nightfall included. Found 13 December on the owner's own machine.)
      settings.values.skyLock = false;
      this._rollSky();
    }
    this.debugAuto = HASH.has('auto');
    if (HASH.has('nodr')) settings.values.dynamicRes = false;
    // F3 (or #fps in the address): frames a second, in the top left corner, with whether there are worker threads here, which circuit is being
    // prepared behind the menu and which are kept ready. Not a setting: it is for telling somebody what the numbers are.
    {
      const el = document.createElement('div');
      el.style.cssText =
        'position:fixed;left:4px;top:4px;z-index:99;font:600 13px/1 ui-monospace,Menlo,Consolas,monospace;color:#fff;background:rgba(0,0,0,.55);padding:4px 7px;border-radius:5px;pointer-events:none;display:none';
      document.body.appendChild(el);
      this._fps = { el, on: HASH.has('fps'), t: 0, n: 0 };
      el.style.display = this._fps.on ? 'block' : 'none';
      window.addEventListener('keydown', (e) => {
        if (e.code === 'F3') {
          e.preventDefault();
          this._fps.on = !this._fps.on;
          el.style.display = this._fps.on ? 'block' : 'none';
        }
      });
    }
    this.input = new Input(window);
    this.input.setBinds(settings.get('binds'));
    this.gfx = new Graphics(canvas, settings);
    this.audio = new AudioEngine(settings);
    this.state = 'loading';
    this.paused = false;
    this.acc = 0;
    this.last = 0;
    this.timeScale = 1;
    this.realTime = 0;
    this.fade = 1;
    this.fadeTarget = 1;
    this.pose = { p: new Vector3(), f: new Vector3(0, 0, -1), u: new Vector3(0, 1, 0), r: new Vector3(1, 0, 0) };
    this.prev = { p: new Vector3(), f: new Vector3(), u: new Vector3() };
    this._m = new Matrix4();
    this._v = new Vector3();
    this._v2 = new Vector3();
    this._v3 = new Vector3();
    this.ghostPose = new Float32Array(9);
    this.boostFx = 0;
    this.impactFx = 0;
    this.roarFx = 0; // (something has roared: the picture shakes and its colours come apart for most of a second)
    this.roarAt = new Vector3();
    this._roarV = new Vector3();
    this.flashFx = 0;
    this._wasBoost = false;
    this._gateIdx = 0;
    this._whooshT = 0;
    this.district = null;
    this.attract = { t: 0, shot: -1, target: 0, pos: new Vector3(), look: new Vector3() };
    this.finishTimer = 0;
    this.pendingStart = null;
    this.mode = 'race';
    this.cup = null;
    this.trackId = null;
    this._outlines = {};
    this._migrateRecords();

    this.ui = new UI(uiRoot, settings, {
      sound: (k) => this.audio.ui(k),
      start: (mode, track) => this.requestStart(mode, track),
      startCup: (id) => this.startCup(id),
      cupAdvance: () => this.cupAdvance(),
      resume: () => this.setPaused(false),
      restart: () => this.requestStart(this.mode, this.trackId),
      quit: () => {
        this.cup = null;
        this.enterMenu();
      },
      outline: (id) => this.outline(id),
      paintOf: (e) => this.paintOf(e),
      carOf: (e) => this.carOf(e),
      preview: (id, dwell) => this.previewTrack(id, dwell),
      previewing: () => !!this.pendingPreview || this._rushing(),
      prepareCup: (id, then) => this.prepareCup(id, then),
      previewNow: (id) => this.previewNow(id),
      car: (d) => {
        if (!this.playerModel) return;
        this.playerModel.setDesign(d);
        if (this.shadowProxy) this.shadowProxy.geometry = shadowGeo(d);
      },
      capture: (cb) => this.input.capture(cb),
      binds: (b) => this.input.setBinds(b),
      device: () => this.input.device,
      trackId: () => this.trackId,
      where: () => ({
        track: TRACKS[this.trackId] || null,
        cup: this.cup ? { name: this.cup.def.name, round: this.cup.index + 1, rounds: this.cup.def.tracks.length } : null,
      }),
      paint: (i) => this.playerModel && this.playerModel.setPaint(i),
      camera: (v) => {
        if (this.rig) {
          this.rig.view = v;
          this.rig.chaseInit = false;
        }
      },
      quality: () => {
        this._qualityTimer = 0.7;
      }, // applied once the player stops flicking through tiers
    });
    this.input.bindTouch(uiRoot);
    this.gfx.onStruggle = (ms) => this._stepDown(ms);
    // THE GRAPHICS CARD DROPPING THE GAME (a driver reset, the browser's GPU process dying): the picture stops where it was
    // while everything else carries on. It is said on the screen; and when the card comes back three.js builds everything
    // again as it is next drawn, EXCEPT what was drawn once and kept: the sky. That is baked again here, a face a frame.
    // (the device hears the canvas and asks the browser to give the context back: render/device/Device.js)
    this.gfx.device.onLost(() => {
      this._ctxLost = true;
      this._fault('graphics', new Error('the graphics card dropped the game (WebGL context lost); waiting for it to come back'));
    });
    this.gfx.device.onRestored(() => {
      this._ctxLost = false;
      this._ctxBack = true; // (picked up at the top of the next frame: `_frame`)
      if (this.ui && this.ui.toast) this.ui.toast('Graphics restored');
    });
    window.addEventListener('resize', () => this.gfx.resize());
    // (The game does not pause itself. It used to, whenever its tab was hidden; the player pauses when the player chooses to.)
    canvas.addEventListener('pointerdown', () => this.audio.unlock());
    window.addEventListener('keydown', (e) => {
      this.audio.unlock();
      if (e.code === 'F3') {
        e.preventDefault();
        this._pvDebug = !this._pvDebug;
        if (this._pvEl) this._pvEl.style.display = this._pvDebug ? 'block' : 'none';
      }
      if (e.code === 'KeyC' && e.altKey && e.shiftKey && !e.ctrlKey && !e.repeat) {
        e.preventDefault();
        this.input.actions.delete('camera');
        this.toggleFree();
        return;
      } // (Shift+Alt+C, and only that)
      if (this.free && (e.ctrlKey || e.altKey || e.code === 'Space')) e.preventDefault(); // (flying with Ctrl held: no Save dialog on Ctrl+S, no bookmark on Ctrl+D. Ctrl+W no page can stop, except full screen with the keyboard locked: toggleFree asks for that)
      if (e.code === 'KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) {
        const off = this.audio.setMuted(!this.audio.muted);
        if (this.ui && this.ui.toast) this.ui.toast(off ? 'Sound off  ·  M' : 'Sound on  ·  M', 1.6);
      }
      if (e.code === 'KeyF' && !e.repeat) {
        // fullscreen must come straight from a key press
        try {
          if (document.fullscreenElement) document.exitFullscreen();
          else document.documentElement.requestFullscreen().catch(() => {});
        } catch {
          /* not allowed here */
        }
      }
    });
    window.__game = this;
    window.__cups = CUPS;
    window.__tracks = TRACK_ORDER;
    window.__TRACKS = TRACKS;
    window.__road = { makeTrack, makeTrackSteps, reviveTrack };
    window.__propTable = propTableFor;
    window.__jobs = { runJob, jobHandlers, jobsMode };
    window.__debugInfo = () => ({
      calls: this.gfx.device.stats.calls,
      tris: this.gfx.device.stats.triangles,
      props: this.world.scenery ? this.world.scenery.stats : null,
      scale: this.gfx.scale,
      mem: { geometries: this.gfx.device.stats.geometries, textures: this.gfx.device.stats.textures },
    });
  }

  /** Pick a time of day for Halcyon, never the same twice running. */
  _rollSky() {
    const S = this.settings,
      opts = Object.keys(SKY_PRESETS).filter((k) => !SKY_PRESETS[k].themed && k !== S.values.sky);
    S.values.sky = opts[Math.floor(Math.random() * opts.length)];
  }
  /**
   * LAMPS BY DAY: is the place the car is in too dark to see by? MEASURED from the picture, never read off the circuit.
   * The owner, 14 December, of a first version that switched lamps inside the circuit's `pipe` and `cave` stretches: "why are we
   * doing stupid logic by type of track section ... can't we just have some measure of brightness for a area and it turns on if it
   * is not bright enogh ?". He was right on the evidence too: Cinder's Hellmouth, a pipe, is lit by lava and reads 0.3 to 0.5,
   * while its Magma Dive, which is neither pipe nor cave, reads 0.035.
   *
   * THE MEASURE is the geometric mean of the meter's top and middle bands (render/PostFX.js: what is overhead and far off, and
   * what is ahead at eye height), in scene units before exposure. CALIBRATED ON THE OWNER'S CARD, 15 December: a reading every
   * 40 m round every circuit, from both seats, lamp off and on. By day in the open it is never under 0.137 (Frostbite 0.137 at its
   * darkest, Rapids 0.14, Wake 0.18; medians 0.3 to 0.6). The dark places read 0.03 to 0.08: Cinder's Magma Dive 0.04, the heart of
   * Glowstone Deep 0.06, the Deeps' slots 0.04 to 0.06. The lamp's own light raises a dark place's reading by a tenth to a third
   * (0.054 to 0.071 at the worst seen), which is why OFF stands well clear of ON. So: ON under LAMP.on, OFF over LAMP.off, and
   * OFF is under every reading the three bright circuits ever gave, so on them the lamps can never light and stay lit.
   * TIMING, in seconds, never frames: the reading is smoothed on a logarithmic scale, QUICKLY when it falls (LAMP.down: a car
   * is into the Magma Dive and out again in two seconds, and a first version with one slow constant never lit there at racing
   * speed) and slowly when it rises (LAMP.up: one bright lamp going by does not put them out). Once on they stay on at least
   * LAMP.holdOn; once off, at least LAMP.holdOff. (holdOn is long on purpose: a driven lap of Cinder with it at 3 s put the lamps
   * out and on again inside one cave as a bright bank of crystal went by. A lamp left on in daylight for a few seconds can hardly
   * be seen; a lamp flicking in a cave can.)
   * And they go out only after it has been bright for LAMP.dwell seconds WITHOUT A BREAK: the Deeps' canyon hovers between
   * the two levels for kilometres, and with the levels alone the lamps hunted (24 to 34 switches a lap in a run of the
   * calibration data through this rule; 10 to 12 with the dwell, each a real change from slot to firelit open).
   * DRIVEN ON HIS CARD WITH THESE NUMBERS, 15 December, one lap each at racing speed: Cinder lit at 2910 m (the Magma Dive) and
   * went out at 3532; lit 5495 to 7196 (the caves) and 7436 to 8957. The Deeps, where the test driver took the side roads, lit
   * 111 m in and stayed lit to 11,674 m: that lap never read over 0.13 for three seconds until the open ground at its end. The
   * Deeps is a dusk canyon; by this measure it is a lamps-on circuit, and that is the measure working, not a fault in it.
   * THE METER COSTS, on his card: 0.005 ms for its pass and 0.02 ms for the read (worst 0.1), one frame in eight; the answer
   * is back within a frame.
   * If no reading has ever arrived (a browser that cannot read back), the lamps stay off by day: the safe side.
   */
  _dayLamp(dt) {
    const post = this.gfx.post,
      L = post.light;
    let st = this._lampSt;
    if (!st || st.track !== this.track) st = this._lampSt = { track: this.track, v: null, on: false, held: 1e9, since: 0, seen: null, bright: 0 };
    if (this.free) return st.on; // (the picture is the free camera's, not the car's: hold what it was)
    st.held += dt;
    st.since += dt;
    if (L && L !== st.seen) {
      const x = 0.5 * Math.log2(Math.max(L[0], 1e-4) * Math.max(L[1], 1e-4));
      st.v = st.v === null ? x : st.v + (x - st.v) * (1 - Math.exp(-st.since / (x < st.v ? LAMP.down : LAMP.up)));
      st.seen = L;
      st.since = 0;
    }
    if (st.v !== null) {
      const b = Math.pow(2, st.v);
      st.bright = b > LAMP.off ? st.bright + dt : 0; // (seconds it has been bright without a break)
      if (st.on ? st.held >= LAMP.holdOn && st.bright >= LAMP.dwell : st.held >= LAMP.holdOff && b < LAMP.on) {
        st.on = !st.on;
        st.held = 0;
      }
    }
    return st.on;
  }
  /** After dark every car runs its lamps, and yours actually light the road. */
  _applyNight() {
    const night = (this.night = this.world.night);
    this.playerModel.setNight(night);
    for (const m of this.rivalModels) m.setNight(night);
  }

  // ── boot ──────────────────────────────────────────────────────────────
  boot() {
    try {
      const last = localStorage.getItem('rush.box');
      if (last && localStorage.getItem('rush.box.clean') !== '1') {
        localStorage.setItem('rush.crash', last);
        this._toastOnMenu = 'Last session was cut off: ' + last;
      }
      localStorage.removeItem('rush.box');
    } catch {}
    this.world = new World(this.gfx);
    this._initActors();
    // the circuit behind the menu is a different one each time the game is started: any of them, at random (its time of day, where
    // the world has more than one, was rolled in the constructor: `_rollSky`). `#track=` in the address names one, for the tools.
    // (SELECT COURSE OPENS ON WHAT THE MENU IS SHOWING. The owner, 14 December: "when I click select course it takes extra long
    //  to load level previews … ensure it is not doing something dumb like loading level 1 prix 1 every time THEN the selected
    //  level", and then: "or we jsut have select course default to what thye menu is showing". The random circuit behind the menu
    //  is written down as the chosen course, so Select Course opens on it with nothing to load. `#track=` does not write it.)
    const first = TRACKS[HASH.get('track')] ? HASH.get('track') : TRACK_ORDER[Math.floor(Math.random() * TRACK_ORDER.length)];
    if (!TRACKS[HASH.get('track')]) this.settings.set('track', first);
    this.loadTrack(first, () => this._ready());
  }

  /** Cars, camera and particles: made once, reused on every circuit. */
  _initActors() {
    const gfx = this.gfx,
      ctx = { register: gfx.register };
    const paint = this.settings.get('paint');
    const car = this.settings.get('car') || 0;
    this.playerModel = new CarModel(ctx, paint, true, car);
    this.playerModel.group.matrixAutoUpdate = false;
    this.playerModel.group.visible = false;
    gfx.scene.add(this.playerModel.group);
    this.shadowProxy = makeShadowProxy(this.playerModel.design);
    this.playerModel.group.add(this.shadowProxy);
    // (r17: the proxy only casts the car's shadow; in the picture it drew nothing (no colour, no depth) and was still a draw.
    //  It is shown only while the shadow maps are drawn: render/device/Device.js)
    gfx.device.shadows.castsOnly(this.shadowProxy);
    this.rivalModels = [];
    this.rivalPaint = [];
    for (let i = 0; i < 7; i++) {
      const pi = (paint + 1 + i) % 8;
      const m = new CarModel(ctx, pi, false, i % 4);
      m.group.matrixAutoUpdate = false;
      m.group.visible = false; // two of each world's car on the grid
      gfx.scene.add(m.group);
      this.rivalModels.push(m);
      this.rivalPaint.push(pi);
    }
    this.ghost = makeGhost();
    this.ghost.visible = false;
    gfx.scene.add(this.ghost);
    this.rig = new CameraRig(gfx, this.settings);
    this.streaks = new SpeedStreaks();
    gfx.scene.add(this.streaks.mesh);
    this.sparks = new Sparks();
    gfx.scene.add(this.sparks.points);
    // one real headlamp, always in the scene (so no shader ever has to be rebuilt), switched off by day
    // (A DIPPED BEAM. With a round cone the lamp lit everything above the road as hard as the road: from a jump gap the
    //  underside of the landing ahead, 10-50 m off and square to the lamp, came up as a pale slab (SOL-3 s 3480, the landings
    //  on Wake, Starfall, the Deeps). A real low beam has a cut-off: light above the lamp's own level is masked. The mask is a
    //  small picture laid over the cone (a spot light's `map`; no shadow is drawn), turned with the car's up each frame, so the
    //  road pool below the line is exactly what it was, and decks, soffits and walls above it are left in the dark. `distance`
    //  ends the throw at 64 m (the pool within 25 m keeps 96 % or more of its light, a deck 56 m off a fifth of it).)
    this.headlight = new SpotLight(0xfff0d6, 0, 64, 0.5, 0.8, 1.3);
    {
      const W = 8,
        H = 64,
        px = new Uint8Array(W * H * 4),
        // v of the cut-off: the lamp's own level is 2.2 degrees above the cone's axis (aimed 2.5 m down at 90 m from 0.9 m up);
        // the light fades out from half a degree below that level to four above (flat road out to 25 m lies wholly under it)
        v0 = 0.5 + (0.5 * Math.tan(0.03)) / Math.tan(0.5),
        v1 = 0.5 + (0.5 * Math.tan(0.11)) / Math.tan(0.5);
      for (let j = 0; j < H; j++) {
        const v = (j + 0.5) / H,
          k = saturate((v - v0) / (v1 - v0)),
          c = Math.round(255 * (1 - k * k * (3 - 2 * k)));
        for (let i = 0; i < W; i++) px.set([c, c, c, 255], (j * W + i) * 4);
      }
      const cut = new DataTexture(px, W, H);
      cut.magFilter = cut.minFilter = LinearFilter;
      cut.needsUpdate = true;
      this.headlight.map = cut;
    }
    gfx.scene.add(this.headlight, this.headlight.target);
  }

  /** Debug: end the race now with the player in the given position (1-based). */
  debugFinish(pos = 1) {
    const r = this.race;
    if (this.state !== 'race') return;
    r.state = 'finished';
    r.finishTime = r.time || 61.234;
    const st = r.standings().filter((e) => !e.isPlayer),
      me = { name: 'YOU', isPlayer: true, finished: true, time: r.finishTime, index: -1 };
    st.splice(Math.min(st.length, pos - 1), 0, me);
    st.forEach((e, i) => {
      if (i < pos - 1) {
        e.finished = true;
        e.time = r.finishTime - (pos - 1 - i) * 1.7;
      }
    });
    r.finalStandings = st;
    r.position = pos;
    r.events.push({ type: 'finish', position: pos, time: r.finishTime });
  }

  /** Debug: put the player on the track at arc length s (metres). */
  debugTeleport(s, speed = 80, a = 0, route = '') {
    const p = this.race.player,
      r = route ? this.track.routes.find((x) => x.name.toLowerCase().includes(route.toLowerCase())) : null;
    p.reset(Math.floor(p.u / this.track.count) * this.track.count + s / this.track.ds, a, speed, r);
    p.safeU = p.u;
    this._syncPose(true);
    this.rig.f.copy(this.pose.f);
    this.rig.u.copy(this.pose.u);
    this.rig.chaseInit = false;
  }

  setPaused(p) {
    if (this.state !== 'race') return;
    if (p && this.race && this.race.state === 'finished') return; // the race is over: there is nothing to pause, and a score screen is on its way
    this.paused = p;
    if (p) {
      this.ui.showHud(false);
      this.ui.open('pause', true);
      if (this.audio.music) this.audio.music.setMood(0.2);
    } else {
      if (this.scoreDue) {
        this.ui.closeAll();
        return;
      }
      this.ui.closeAll();
      this.ui.showHud(true);
      this.last = performance.now();
      if (this.audio.music) this.audio.music.setMood(this._raceMood());
    }
    // (with the free camera up: the menu wants the mouse, and gives it back; and there is no HUD to put back)
    if (this.free) {
      if (p) {
        if (document.pointerLockElement) document.exitPointerLock();
      } else {
        this.ui.showHud(false);
        this.free.grab();
      }
    }
  }
  _raceMood() {
    const r = this.race;
    return r.state === 'countdown' ? 0.5 : r.lap + 1 >= r.laps && r.mode === 'race' ? 1 : 0.82;
  }

  // ── simulation ────────────────────────────────────────────────────────
  /**
   * (tests) Hand the car to src/game/Driver.js: a lane, a weave, or a named side road (`{ lateral, wobble, throttle, boost,
   * route: 'its name' }`); null gives it back. With `#auto`, so that the whole game can be driven as tools/sim-test.mjs drives
   * the physics: tools/lap-test.mjs.
   */
  setTestDriver(o) {
    const t = this.race.track;
    this._testDrive = o ? makeDriver(t, { ...o, route: o.route ? t.routes.find((r) => r.name === o.route) || null : null }) : null;
    this._testT = 0;
    return this._testDrive ? this._testDrive.state : null;
  }

  _autoInput(s) {
    const p = this.race.player;
    if (this._testDrive) {
      const want = this._testDrive(p, (this._testT += DT), DT, s).boost;
      s.boost = want && p.boost > 0.05;
      return;
    }
    const side = p.tx * (p.fy * p.nz - p.fz * p.ny) + p.ty * (p.fz * p.nx - p.fx * p.nz) + p.tz * (p.fx * p.ny - p.fy * p.nx);
    s.steer = clamp(-p.a * 0.06 + side * 2.2, -1, 1);
    s.throttle = 1;
    s.brake = 0;
    s.boost = p.boost > 0.3;
    s.handbrake = false;
  }

  _tick() {
    // THE CAR'S OWN SOUNDS ONLY IN A RACE. This tick also runs behind the title and the menu (the attract race), where the
    // player's car is hidden but still simulated: when the title was dismissed the attract race reset it onto the grid, and its
    // landing, a boost pad under it, a launcher or a wall were PLAYED: the "sound burst" at 'press any key' the owner reported
    // for days ("fix the … issue causing the burst of sound"), on the circuits whose start does one of those. Outside a race
    // NONE of the car's events does anything: no sound, no rumble in the pad, no jolt or shake of the camera, no flash, no sparks,
    // no race announcement (`racing`). (First cut silenced only the sounds and left the rest: the owner: "so fix it?")
    const race = this.race,
      p = race.player,
      input = this.input.state,
      audio = this.audio,
      racing = this.state === 'race';
    this.prev.p.set(p.px, p.py, p.pz);
    this.prev.f.set(p.fx, p.fy, p.fz);
    this.prev.u.set(p.ux, p.uy, p.uz);
    if (this.debugAuto || this.free) this._autoInput(input); // (with the camera off the car, the car drives itself)
    input.resetPressed = this._resetPressed;
    this._resetPressed = false;
    race.step(DT, input);

    // vehicle events
    if (racing && p.evLand > 0) {
      this.rig.land(p.evLand);
      audio.land(p.evLand);
      this.impactFx = Math.min(1, p.evLand / 28);
      this.input.rumble(Math.min(1, p.evLand / 20), 0.6, 220);
      this.sparks.burst(24, p.px, p.py + 0.2, p.pz, p.vx * 0.3, 3, p.vz * 0.3, 14, 1.6, 1.3, 1.0, 0.5, 0.16, 12, 2);
    }
    if (racing && p.evWall > 0) {
      const side = p.a > 0 ? 1 : -1;
      audio.wall(p.evWall, side * 0.7);
      this.rig.addTrauma(Math.min(0.5, p.evWall * 0.035));
      this.input.rumble(0.6, 0.9, 140);
      this.sparks.burst(
        18,
        p.px + p._lx * side * 1.1,
        p.py + p._ly * side * 1.1 + 0.4,
        p.pz + p._lz * side * 1.1,
        p.vx * 0.6,
        p.vy * 0.6 + 3,
        p.vz * 0.6,
        10,
        3.2,
        1.6,
        0.4,
        0.45,
        0.09,
      );
    }
    if (racing && p.evPad) {
      audio.pad();
      this.flashFx = 0.22;
      this.rig.addTrauma(0.18);
      this.input.rumble(0.3, 0.8, 200);
    }
    if (racing && p.evTurbo) {
      audio.turbo(p.evTurbo);
      this.flashFx = 0.1;
    }
    if (racing && p.evLaunch) {
      const f = this.track.featureAt(wrap(p.u + 3, this.track.count));
      if (f && f.boom) {
        // (a launch the circuit's own file declares a gun: `boom` on its `b.gap`. Not matched by name.)
        audio.cannon();
        this.rig.addTrauma(0.8);
        this.flashFx = 0.45;
        this.input.rumble(1, 1, 600);
      } else {
        audio.boostStart();
        this.rig.addTrauma(0.35);
      }
    }
    const boostNow = p.boosting && input.boost && p.padTimer <= 0;
    if (racing && boostNow && !this._wasBoost) {
      audio.boostStart();
      this.rig.addTrauma(0.3);
      this.input.rumble(0.5, 1, 250);
    }
    this._wasBoost = boostNow;

    if (racing) for (const e of race.events) this._onEvent(e);
    race.events.length = 0;
  }

  _syncPose(snap) {
    const p = this.race.player,
      a = snap ? 1 : this.acc / DT,
      pose = this.pose,
      prev = this.prev;
    if (snap) {
      prev.p.set(p.px, p.py, p.pz);
      prev.f.set(p.fx, p.fy, p.fz);
      prev.u.set(p.ux, p.uy, p.uz);
    }
    pose.p.set(prev.p.x + (p.px - prev.p.x) * a, prev.p.y + (p.py - prev.p.y) * a, prev.p.z + (p.pz - prev.p.z) * a);
    pose.f.set(prev.f.x + (p.fx - prev.f.x) * a, prev.f.y + (p.fy - prev.f.y) * a, prev.f.z + (p.fz - prev.f.z) * a).normalize();
    pose.u.set(prev.u.x + (p.ux - prev.u.x) * a, prev.u.y + (p.uy - prev.u.y) * a, prev.u.z + (p.uz - prev.u.z) * a);
    pose.u.addScaledVector(pose.f, -pose.u.dot(pose.f)).normalize();
    pose.r.crossVectors(pose.f, pose.u);
  }

  _place(group, px, py, pz, fx, fy, fz, ux, uy, uz) {
    const e = group.matrix.elements;
    const rx = fy * uz - fz * uy,
      ry = fz * ux - fx * uz,
      rz = fx * uy - fy * ux;
    e[0] = rx;
    e[1] = ry;
    e[2] = rz;
    e[3] = 0;
    e[4] = ux;
    e[5] = uy;
    e[6] = uz;
    e[7] = 0;
    e[8] = -fx;
    e[9] = -fy;
    e[10] = -fz;
    e[11] = 0;
    e[12] = px;
    e[13] = py;
    e[14] = pz;
    e[15] = 1;
    group.matrixWorldNeedsUpdate = true;
  }

  // ── frame ─────────────────────────────────────────────────────────────
  /**
   * ONE FRAME. Whatever goes wrong in it, the next one is asked for first, the picture is still drawn, and what went wrong is
   * SAID (`_fault`). (The owner, 11 December: "game broke when I hit this jump .. I was seeing text move on screen still and
   * popups appear and hearing the engine .. but the car was stationary on my screen (render not updating?)". The HUD is
   * written early in a frame and the picture drawn last, so anything that throws in between leaves exactly that: a race
   * going on behind a still picture, for good if it throws every frame. It could not be made to happen again here, so
   * the game now cannot be stopped that way, and says what it was.)
   */
  frame(now) {
    requestAnimationFrame((t) => this.frame(t));
    try {
      this._frame(now);
    } catch (e) {
      this._fault('frame', e);
      try {
        if (this.state !== 'loading' && this.world && !this.pendingStart) this.gfx.render(1 / 60);
      } catch (e2) {
        this._fault('picture', e2);
      }
      this.input.endFrame();
    }
  }

  /**
   * Something threw. It is written to the console once, and shown in a corner of the screen (what, where in the frame, the
   * build's name and the first lines of where in the code) so that a screenshot of it is enough to find it:
   * `node tools/where.mjs <build> <line>:<col>`.
   */
  _fault(where, e) {
    const F = this._faults || (this._faults = { seen: new Map(), el: null, at: '' }),
      key = where + ': ' + String((e && e.message) || e).slice(0, 160),
      n = (F.seen.get(key) || 0) + 1;
    F.seen.set(key, n);
    if (n === 1) {
      console.error('[' + where + ']', e);
      // (the places in the code, innermost first. Chrome's stack begins with a line that is the message; Firefox's does not:
      //  taking "all but the first line" threw away the one place that mattered, on the owner's Firefox)
      F.at = String((e && e.stack) || '')
        .split('\n')
        .map((l) => (/(\d+:\d+)\)?\s*$/.exec(l) || [])[1])
        .filter(Boolean)
        .slice(0, 4)
        .join('  ');
      F.last = key + (F.at ? '   at ' + F.at : '');
    }
    if (n !== 1 && n % 60) return;
    if (!F.el) {
      const d = (F.el = document.createElement('div'));
      d.style.cssText =
        'position:fixed;left:10px;top:50%;z-index:99;max-width:46vw;font:12px/1.5 monospace;color:#fff;background:rgba(120,0,20,.82);padding:8px 10px;white-space:pre-wrap;pointer-events:none;border-radius:4px';
      document.body.appendChild(d);
    }
    F.el.textContent =
      'Something went wrong; the game is carrying on.\nA screenshot of this box is what is needed to fix it.\nbuild ' +
      (typeof __BUILD__ === 'string' ? __BUILD__ : '?') +
      '\n' +
      [...F.seen]
        .slice(-3)
        .map(([k, c]) => k + (c > 1 ? '  ×' + c : ''))
        .join('\n') +
      (F.at ? '\nat ' + F.at : '');
  }

  _frame(now) {
    this.gfx.device.stats.frameBegins(); // (the passes' counts are the game frame's: render/device/Device.js)
    if (this._ctxBack && this.world && this.state !== 'loading') {
      // the card is back: the sky again, then every program
      if (this._ctxBack === true) {
        this.world.sky.rebake();
        this._ctxBack = 1;
      }
      if (this.world.rebakeStep()) {
        this._ctxBack = false;
        this._precompile();
        if (this._faults && this._faults.el) {
          this._faults.el.remove(); // (it has been said, and it is over)
          this._faults.el = null;
          this._faults.seen.clear();
        }
      }
    }
    // The free camera runs at sixty frames a second whatever the screen does. (Frames are let through against a clock that ticks
    // every sixtieth, not whenever a sixtieth has gone by since the last one: on a 165 Hz screen that second rule gives 55.)
    // And a paused race is a still picture: the loop drops to thirty a second (enough for the menu to answer the keys) and the
    // picture itself is redrawn four times a second, not a hundred and sixty-five. Pause, walk away, and the machine rests.
    {
      const still = this.paused && this.state === 'race',
        cap = still ? 30 : this.free ? 60 : 0;
      if (cap) {
        const due = this._freeDue || 0;
        if (now < due - 0.5) return;
        this._freeDue = Math.max(due + 1000 / cap, now - 1000 / cap);
      } else this._freeDue = 0;
    }
    const real = Math.min(0.1, Math.max(0.0005, (now - this.last) / 1000));
    this.last = now;
    this.realTime += real;
    if (this._cupLoad && this.state === 'menu' && this._cupLoadStep(real)) {
      if (this.audio.music) this.audio.music.update(real);
      this.input.endFrame();
      return;
    } // a cup's circuits are being loaded behind the loading screen
    if (this.state === 'menu') {
      this._cupFocus(this.ui.cupOpen ? this.ui._cupId : this.ui.placeOpen ? 'course select' : null);
      this.ui.tickCup();
      if (this.pendingPreview)
        this._previewStep(real); // first: it may replace the race
      else if (this._bgWarmDue())
        this._bgWarmStep(real); // (the other worlds, warmed a slice at a time: and no frame of that counts as a normal one)
      else this._ftBase = (this._ftBase || real) + (Math.min(real, 0.05) - (this._ftBase || real)) * 0.04; // how long a frame takes here when nothing is being prepared
    }
    if (this.state !== 'loading') this._freeStep();
    if (this.state === 'menu') {
      // worst frame seen in each stage of preparing the next map ('showing' = nothing being prepared)
      const ph = this.pendingPreview ? this.pendingPreview.phase : this._retired && this._retired.length ? 'freeing' : 'showing',
        W = this._pvWorst || (this._pvWorst = {});
      {
        const was = this._pvPhase || ph;
        W[was] = Math.max(W[was] || 0, Math.round(real * 1000));
        this._pvPhase = ph;
      } // this frame's length was made by the stage before it
      if (this._pvDebug && (this._pvTick = (this._pvTick || 0) + 1) % 6 === 0) {
        if (!this._pvEl) {
          const d = (this._pvEl = document.createElement('div'));
          d.style.cssText =
            'position:fixed;left:10px;bottom:10px;z-index:99;font:12px/1.5 monospace;color:#fff;background:rgba(0,0,0,.72);padding:8px 10px;white-space:pre;pointer-events:none';
          document.body.appendChild(d);
        }
        const row = (o) =>
          ['showing', 'start', 'build', 'compile', 'link', 'upload', 'ready', 'dim', 'swap', 'settle', 'freeing']
            .filter((k) => o && o[k] !== undefined)
            .map((k) => k + ' ' + o[k])
            .join(' · ');
        this._pvEl.textContent =
          'next map: ' +
          ph +
          (this.pendingPreview
            ? ' → ' +
              this.pendingPreview.track +
              '   held back ' +
              (this.pendingPreview.slow || 0) +
              '×, working at ' +
              Math.round(this.pendingPreview.scale * 100) +
              '%'
            : '') +
          '   usual frame ' +
          Math.round((this._ftBase || 0) * 1000) +
          ' ms' +
          '\nworst frame, ms   now:  ' +
          row(W) +
          '\n                  last: ' +
          row(this._pvLast);
      }
    }
    const input = this.input,
      ui = this.ui,
      race = this.race,
      gfx = this.gfx,
      p = race.player;
    input.poll(this.settings.get('autoAccel'));
    if (this.state === 'ready' && (input.hit('confirm') || input.hit('pause'))) this._begin();
    if (this.audio.music) this.audio.music.lookahead = this.state === 'race' ? 0.14 : 1.5; // outside a race the music is written well ahead, so a busy frame cannot starve it
    if (this.state === 'loading') {
      if (this.audio.music) this.audio.music.update(real);
      input.endFrame();
      return;
    } // a circuit is being built; nothing to draw yet

    // a quality tier chosen in Options: fade → swap budgets → rebake sky if its size changed → recompile → fade back
    if (this._qualityTimer > 0) this._qualityTimer -= real;
    if (this._qualityTimer <= 0 && !this.pendingQuality && this.world && this.state !== 'loading' && this.settings.get('quality') !== this.appliedQuality) {
      this._dropParked(); // (worlds put aside behind the menu were built for the old tier)
      this.pendingQuality = { phase: 0 };
    }
    if (this.pendingQuality) {
      const pq = this.pendingQuality,
        name = this.settings.get('quality');
      if (pq.phase === 0) {
        this.fadeTarget = 0;
        if (this.fade < 0.02) {
          this.appliedQuality = name;
          gfx.setQuality(QUALITY[name]);
          pq.phase = this.world.applyQuality(QUALITY[name], true) ? 1 : 2;
        }
      } else if (pq.phase === 1) {
        if (this.world.rebakeStep()) pq.phase = 2;
      } else if (pq.phase === 2) {
        pq.phase = 3;
        // (the old tier's shader variants let go first, so only the new tier's are kept: render/device/Device.js)
        gfx.device.releasePrograms([gfx.scene, this.playerModel && this.playerModel.cockpit]);
        this._precompile().then(() => {
          pq.phase = 4;
        });
        setTimeout(() => {
          pq.phase = 4;
        }, 15000);
      } else if (pq.phase === 4) {
        this.pendingQuality = null;
        this.fadeTarget = 1;
        this.last = performance.now();
        ui.toast(`Graphics: ${QUALITY[name].label}`);
      }
      if (ui.isOpen && !this._cupLoad) ui.nav(input);
    } else if (this.pendingStart && !this.pendingPreview) {
      const ps = this.pendingStart;
      if (ps.phase === 0) this.fadeTarget = 0;
      if (ps.phase === 0 && this.fade < 0.02) {
        if (ps.track !== this.trackId) {
          ps.phase = 3;
          this.loadTrack(ps.track, () => {
            this.ui.hideLoading();
            this.pendingStart = null;
            this._beginRace(ps.mode);
          });
          return;
        }
        ps.phase = this.world.setTimeOfDay(this.settings.get('sky')) ? 1 : 2;
      } else if (ps.phase === 1) {
        if (this.world.rebakeStep()) ps.phase = 2;
      } else if (ps.phase === 2) {
        this.pendingStart = null;
        this._beginRace(ps.mode);
      }
    } else if (ui.isOpen && !this._cupLoad) ui.nav(input);
    else if (this.state === 'race') {
      if (this.free) {
        if (input.hit('camera')) this.toggleFree();
        input.hit('reset');
      } // (the camera key by itself puts the camera back on the car; Esc is the pause menu, as it always is)
      if (input.hit('pause')) this.setPaused(true);
      if (input.hit('camera')) {
        const v = this.rig.nextView();
        ui.announce(v, 'Camera', 1);
      }
      if (input.hit('reset')) this._resetPressed = true;
    }

    // simulate
    if (this.free && this.state !== 'race') this.toggleFree(false);
    const simulating = ((this.state === 'race' && !this.paused) || this.state === 'menu' || this.state === 'ready') && !this.pendingQuality;
    if (simulating) {
      this.timeScale = damp(this.timeScale, 1, this.finishTimer > 0 ? 0.7 : 4, real);
      this.acc += real * this.timeScale;
      let steps = 0;
      while (this.acc >= DT && steps < 8) {
        this._tick();
        this.acc -= DT;
        steps++;
      }
      if (steps === 8) this.acc = 0;
    }
    const simDt = simulating ? real * this.timeScale : 0;
    gfx.monitor =
      simulating && !this.pendingQuality && !this.pendingStart && !this.pendingPreview && this.fade > 0.9 && (this.state === 'race' || this.state === 'menu');

    // finish → results
    if (this.scoreDue && this.state === 'race' && race.state === 'finished' && !ui.isOpen && !this.pendingStart) {
      ui.showHud(false);
      if (this.cup)
        this.cupContinue(this._scoreRec); // in a cup there is one screen after a race: where you finished, and the table
      else ui.showResults(race, this._scoreRec, { track: TRACKS[this.trackId] });
    }
    if (this.state === 'race' && race.state === 'finished' && this.finishTimer > 0) {
      this.finishTimer -= real;
      if (this.finishTimer <= 0) {
        this.paused = false;
        this.scoreDue = true;
        this._scoreRec = this._saveRecords(true);
        this.rig.view = 'chase';
        this.rig.chaseInit = false;
        this.rig.cine = true;
        this.rig.cineT = 0;
        this.rig.cineShot = -1;
        document.documentElement.classList.add('scoring');
      }
    }

    // ── presentation ──
    const inRace = this.state === 'race';
    if (inRace) {
      this._syncPose(false);
      const pose = this.pose;
      this._place(this.playerModel.group, pose.p.x, pose.p.y, pose.p.z, pose.f.x, pose.f.y, pose.f.z, pose.u.x, pose.u.y, pose.u.z);
      const first = this.rig.firstPerson && !this.free;
      this.playerModel.setView(first);
      if (this.rig.hideCar && !this.free) this.playerModel.exterior.visible = false;
      gfx.cockpitVisible = first;
      this.shadowProxy.visible = !this.playerModel.exterior.visible;
      this.playerModel.animate(simDt, p.speed, p.steer, p.boosting || p.launching);
      const kmh = Math.abs(p.speed) * DISPLAY_SPEED_SCALE * (this.settings.get('units') === 'mph' ? 0.621371 : 1);
      this.playerModel.updateDash(real, kmh, this.audio.rpm, this.audio.gear, p.boost, p.boosting, this.settings.get('units') === 'mph' ? 'MPH' : 'KM/H');
      if (this.free) {
        if (!this.paused) this._freeFly(real);
      } else if (!this.paused) this.rig.update(real, pose, p, input.state.lookBack);
      // ghost
      if (race.ghostPose(this.ghostPose)) {
        const g = this.ghostPose;
        this.ghost.visible = true;
        this._place(this.ghost, g[0], g[1], g[2], g[3], g[4], g[5], g[6], g[7], g[8]);
      } else this.ghost.visible = false;
      // district call-outs
      const d = districtAt(this.districts, wrap(p.u, this.track.count));
      if (d !== this.district) {
        this.district = d;
        if (race.state === 'racing' && ui._annT <= 0 && !this.free) ui.announce(d.name, '', 3.0); // (names only: the owner, 14 December: "level descriptions cut, names only": a district's blurb is not shown)
      }
      if (!this.paused) ui.updateHud(real, race, d.name);
      this._passBys(real);
    } else this._attractCam(real);

    if (window.__cam) {
      const c = window.__cam;
      gfx.camera.position.set(c.pos[0], c.pos[1], c.pos[2]);
      if (c.up) gfx.camera.up.set(c.up[0], c.up[1], c.up[2]);
      else gfx.camera.up.set(0, 1, 0);
      gfx.camera.lookAt(c.look[0], c.look[1], c.look[2]);
      gfx.setFov(c.fov || 55, 70);
      gfx.cockpitVisible = false;
      this.playerModel.setView(false);
    }
    // rivals
    const alpha = this.acc;
    for (let i = 0; i < this.rivalModels.length; i++) {
      const m = this.rivalModels[i],
        r = race.rivals[i];
      if (!r) {
        m.group.visible = false;
        continue;
      }
      m.group.visible = true;
      const k = r.v * alpha;
      this._place(m.group, r.px + r.fx * k, r.py + r.fy * k, r.pz + r.fz * k, r.fx, r.fy, r.fz, r.ux, r.uy, r.uz);
      m.animate(simDt, r.v, clamp(r.latV * 0.1, -1, 1), r.boostTimer > 0);
      if (!this.night && m.beams) m.beams.visible = !!(this._lampSt && this._lampSt.on); // (a rival's lamps by day: on when yours are; they are in the same place, and their beams are a faint cone 13 m long)
    }

    // effects
    const sp = Math.abs(p.speed),
      boosting = inRace && (p.boosting || p.launching);
    this.ui.setWet(inRace && p.inWater);
    if (this.world.scenery) this.world.scenery.covered = inRace && p.inWater;
    this.boostFx = damp(this.boostFx, boosting ? 1 : 0, boosting ? 10 : 3, real);
    this.impactFx = Math.max(0, this.impactFx - real * 3);
    this.roarFx = Math.max(0, this.roarFx - real * 1.15);
    this.flashFx = Math.max(0, this.flashFx - real * 1.8);
    this.fade += clamp(this.fadeTarget - this.fade, -real * 5, real * 3.5);
    const fx = gfx.fx;
    // (after the flag the film crew has the camera: none of the driver's-seat effects, or the car they are following is drawn
    // smeared and doubled. The speed blur, the boost's colour split and pinch, and the streaks are all for the seat.)
    const seat = inRace && !this.rig.cine && !this.free;
    fx.boost = seat ? this.boostFx : 0;
    fx.speed = seat ? saturate(sp / TUNE.boostSpeed) : 0.15;
    fx.impact = seat ? this.impactFx : 0;
    fx.roar = this.roarFx * this.roarFx * (3 - 2 * this.roarFx);
    if (this.roarFx > 0) {
      // (the rings go out from where its head is on the screen; from the middle if it is behind the camera)
      const v = this._roarV.copy(this.roarAt).project(gfx.camera),
        on = v.z < 1 && Math.abs(v.x) < 2 && Math.abs(v.y) < 2;
      fx.roarX = on ? v.x * 0.5 + 0.5 : 0.5;
      fx.roarY = on ? v.y * 0.5 + 0.5 : 0.5;
    }
    fx.flash = this.free ? 0 : this.flashFx;
    fx.fade = this.free ? 1 : this.fade; // (the white flash of a boost pad or a launch, and the fade to black of a fall, are the driver's: with the camera off the car they were happening to somebody a kilometre away from it)
    // Motion blur here is camera-motion blur: it assumes the world stands still. That is right from
    // the driver's seat, but a menu camera panning with a car would smear the very car it is tracking,
    // so the cinematic shots run without it.
    fx.blur = seat ? saturate((sp - 10) / 55) * (this.paused ? 0 : 1) : 0;
    // (the car followed from outside is kept out of the speed blur, as the cockpit is: it moves with the camera, so the blur, which
    //  takes everything as standing still, streaked it. The owner, 17 December: "when I am in first person my cockpit looks pretty
    //  crisp, so why is it in third person my car is blurry all the time?")
    const cm = this.gfx.post && this.gfx.post.carMask;
    if (cm) {
      if (seat && !this.rig.firstPerson) {
        const q = this.pose;
        cm.set(q.p.x + q.u.x * 0.6, q.p.y + q.u.y * 0.6, q.p.z + q.u.z * 0.6, 3.0);
      } else cm.w = 0;
    }
    if (seat) this.streaks.update(simDt, this.pose, sp, this.boostFx);
    else this.streaks.mesh.visible = false;
    // headlamp: rides on the nose, aimed down the road
    {
      const wo = (this.world.scenery && this.world.scenery.whiteout) || 0; // (a whiteout, 0 to 1. AFTER DARK the lamps are dipped by it and the faint cone drawn in front of them is not drawn: both were only glare. BY DAY it turns the lamp ON at full strength: see the note below)
      // (LAMPS BY DAY, IN THE DARK. The owner, 14 December: "we really should be able to have headlamps on bright maps what
      //  fi I drive through a dark tunnel ?". By day the lamp comes on where the place is measured to be dark (`_dayLamp`), at
      //  full strength, and goes off again in the light. And under the avalanche, which says so itself (`scenery.whiteout`):
      //  of lamps in that white air he said "the headlamps would be hitting the snowy fog so visiblity will be bad regardless".)
      this.gfx.post.meterOn = inRace && !this.night;
      const dark = inRace && !this.night && (this._dayLamp(real) || wo > 0.08),
        h = this.headlight,
        on = inRace && (this.night || dark),
        q = this.pose;
      h.intensity = damp(h.intensity, on ? (dark ? 760 : 760 * (1 - 0.7 * wo)) : 0, 6, real);
      this.gfx.lamp.gain = (h.intensity / 760) * 1.2; // (how strongly it shows as a beam in snow in the air: render/PostFX.js `air`)
      if (this.playerModel && this.playerModel.beams) this.playerModel.beams.visible = dark || (!!this.night && wo < 0.2);
      if (on) {
        // (in the air the lamp is levelled with the road under the jump, not with the car's nose: climbing off a lip the nose
        //  points up, and the dipped beam with it went straight into the underside of the landing ahead)
        let fx = q.f.x,
          fy = q.f.y,
          fz = q.f.z,
          ux = q.u.x,
          uy = q.u.y,
          uz = q.u.z;
        const T = this.track;
        if (!p.grounded && T && T.nrm) {
          const k = wrap(Math.round(p.u), T.count) * 3,
            nx = T.nrm[k],
            ny = T.nrm[k + 1],
            nz = T.nrm[k + 2],
            d = fx * nx + fy * ny + fz * nz,
            l = Math.hypot(fx - d * nx, fy - d * ny, fz - d * nz);
          if (l > 0.3) {
            fx = (fx - d * nx) / l;
            fy = (fy - d * ny) / l;
            fz = (fz - d * nz) / l;
            ux = nx;
            uy = ny;
            uz = nz;
          }
        }
        // (THE LIGHT IS AHEAD OF THE CAR, NOT IN IT. It was 1.6 m ahead of the car's middle, and the bodywork reaches 2.55 m:
        //  the last metre of the nose, the front wing and the front wheels stood in front of their own headlamp and were lit
        //  by it. The owner, 14 December: "the car is being lit up by it's own headlights which makes no sense ... the lighting
        //  suggests we are projecting light from more center of the car instead of in front", "the car should be behind the
        //  lgiht, no ?". Now just ahead of the foremost point of whichever car it is, at the lamps' height.)
        const fw = (this.playerModel && this.playerModel.front > 1 && this.playerModel.front < 4 ? this.playerModel.front : 2.55) + 0.15;
        h.position.set(q.p.x + q.f.x * fw + q.u.x * 0.9, q.p.y + q.f.y * fw + q.u.y * 0.9, q.p.z + q.f.z * fw + q.u.z * 0.9);
        h.target.position.set(h.position.x + fx * 88 - ux * 3.4, h.position.y + fy * 88 - uy * 3.4, h.position.z + fz * 88 - uz * 3.4);
        h.target.updateMatrixWorld();
        this.gfx.lamp.p.copy(h.position);
        this.gfx.lamp.d.copy(h.target.position).sub(h.position).normalize();
        h.shadow.camera.up.set(ux, uy, uz); // (the cut-off stays level with the car, on a bank or upside down)
      }
    }
    this.sparks.update(simDt);
    this._stampWakes(simDt, inRace, sp, alpha);
    if (this.world.scenery) this.world.scenery.watchCars = this.free && inRace && this.race ? this.race : null; // (a set piece that minds the cars, not the watcher: the Cinderback)
    // (the world's shows, what they fire, and the sound: each on its own. One of them throwing is said, and stops nothing else.)
    try {
      this.world.update(simDt, gfx.camera, this.free ? this.free.pos : inRace ? this.pose.p : null); // (with the camera off the car, what happens near the watcher happens near the camera)
    } catch (e) {
      this._fault('world', e);
    }
    {
      const sc = this.world.scenery; // anything the scenery fired this frame is heard, and felt, by how near it was
      if (sc && sc.booms.length) {
        // (taken off the list BEFORE they are played: were one to throw with the list still full, it would be played again
        //  next frame, and throw again, for ever)
        const fired = sc.booms.splice(0);
        if (inRace && !this.paused) for (const b of fired) this._boom(b, gfx);
      }
    }
    try {
      this.audio.world(inRace); // (outside a race nothing of the race is wired to the speakers: audio/Audio.js `world`)
      this._blackBox(gfx);
      this.audio.heardFrom(this.free ? Math.max(0.01, Math.hypot(this.free.pos.x - p.px, this.free.pos.y - p.py, this.free.pos.z - p.pz)) : 0);
      this.audio.update(real, p, (inRace && !this.paused && race.state !== 'countdown') || (inRace && !this.paused), this._nearRival);
    } catch (e) {
      this._fault('sound', e);
    }
    this._frameEnd(real, input, gfx);
  }

  /**
   * THE BLACK BOX (the owner, of Firefox closing outright twice while he flew the free camera round Obsidian Deeps: "we will
   * need to try to understand what could cause firefox to crash under these conditions and if it can be logged somehow").
   * Every two seconds a line of where the game is and what it holds is written to localStorage, and on leaving the page
   * properly it is marked clean. A session that ends with no such mark was cut off: the next start shows its last line
   * on the menu (and keeps it in localStorage 'rush.crash'), so a screenshot of the menu says where it happened and
   * whether anything was growing.
   */
  _blackBox(gfx) {
    const now = performance.now();
    if (now - (this._boxT || 0) < 2000) return;
    this._boxT = now;
    try {
      if (!this._boxOn) {
        this._boxOn = true;
        this._boxN = 0;
        addEventListener('pagehide', () => {
          try {
            localStorage.setItem('rush.box.clean', '1');
          } catch {}
        });
        const cv = gfx.renderer.domElement;
        cv.addEventListener('webglcontextlost', () => (this._boxLost = (this._boxLost || 0) + 1));
        localStorage.removeItem('rush.box.clean');
      }
      const r = gfx.device.stats,
        f = this.free,
        c = gfx.camera.position;
      localStorage.setItem(
        'rush.box',
        `${this.trackId} ${this.state}${f ? ' free' : ''} at ${c.x | 0},${c.y | 0},${c.z | 0} · ${Math.round(now / 1000)} s in · geo ${r.geometries} tex ${r.textures} prog ${r.programs.length} draws ${r.calls} tris ${Math.round(r.triangles / 1000)}k · lost ${this._boxLost || 0} · faults ${this._faults ? this._faults.seen.size : 0} · n ${++this._boxN}`,
      );
    } catch {}
  }
  /** One thing the scenery fired this frame: heard, and felt, by how near it was. */
  _boom(b, gfx) {
    try {
      this._boomDo(b, gfx);
    } catch (e) {
      this._fault('event', e);
    }
  }
  _boomDo(b, gfx) {
    const d = Math.hypot(gfx.camera.position.x - b.x, gfx.camera.position.y - b.y, gfx.camera.position.z - b.z);
    if (b.horn) {
      this.audio.horn(Math.min(1, 330 / (d + 130)));
      return;
    }
    if (b.quake) {
      // the ground itself going: the camera shakes and the pad rumbles and it is heard, low. Nothing is done to any car
      if (d < 520) {
        const k = b.quake * (1 - d / 520);
        this.rig.addTrauma(0.16 * k);
        this.input.rumble(0.7 * k, 0.4 * k, 180);
        this.audio.boom(Math.min(1, 0.3 + 0.5 * k));
      }
      return;
    }
    if (b.erupt || b.splash) {
      // LAVA: something going up out of it (`erupt`: how big) or coming back down into it (`splash`). Each has its own
      // sound, as loud as it is big and near, on the side it is on. (The owner: "each lava explosion needs it's own
      // sound, and a sound when the projectile lands back into the lava and splashes .. I heard only 1 when many
      // explosions were happening on screen": they were being played through the one-at-a-time voice the guns use,
      // quietly, on the bus that is turned down under the engine.)
      const size = b.erupt || b.splash;
      this.audio.warmLava();
      // HOW FAR IT IS HEARD (the owner: "why am I hearing them happening at spawn / starting spot I am nowhere near the
      // lava": they carried 1200 m, and one 300 m off was at half volume). A burst is heard to a distance by its
      // size (√size · 175 m going up, · 150 coming down; 330 at the most) and falls away as the square inside that:
      // for one of ordinary size, full within 25 m, half at 70, a fifth at 100, nothing beyond 175.
      const R = Math.min(330, Math.sqrt(size) * (b.erupt ? 175 : 150));
      if (d < R) {
        const v = Math.pow(Math.min(1, 1.15 * (1 - d / R)), 2),
          e = gfx.camera.matrixWorld.elements,
          pan = Math.max(-0.9, Math.min(0.9, ((b.x - gfx.camera.position.x) * e[0] + (b.z - gfx.camera.position.z) * e[2]) / (d + 20)));
        if (v > 0.03) {
          if (b.erupt) this.audio.eruption(v, pan, size, d);
          else this.audio.lavaSplash(v, pan, size, d);
        }
        if (b.erupt && d < 170) this.rig.addTrauma(0.08 * Math.min(2, size) * (1 - d / 170));
      }
      return;
    }
    if (b.roar) {
      // A ROAR (the owner: "when it roars could it cause a brief chromatic blur distortion like it is shaking reality"):
      // heard and felt from as far as it is seen, and the picture itself shakes (render/PostFX.js `uRoar`)
      if (d < 900) {
        const k = b.roar * Math.min(1, 1.25 - d / 900);
        this.audio.roar(k);
        this.rig.addTrauma(0.6 * k);
        this.input.rumble(1, 1, 700);
        this.roarFx = Math.max(this.roarFx, k);
        this.roarAt.set(b.x, b.y, b.z);
      }
      return;
    }
    if (b.big && d < 260) {
      const k = b.big * (1 - d / 300);
      this.audio.broadside(Math.min(1, 0.5 + k));
      this.rig.addTrauma(0.7 * k);
      this.flashFx = Math.max(this.flashFx, 0.1 * k);
      this.impactFx = Math.max(this.impactFx, 0.5 * k);
      this.input.rumble(1, 1, 320);
    } else if (d < 1100) {
      this.audio.boom(Math.min(1, (b.size * 150) / (d + 70)));
      if (d < 300) this.rig.addTrauma(0.22 * b.size * (1 - d / 300));
    }
  }

  /** The end of a frame: the counter, the picture. */
  _frameEnd(real, input, gfx) {
    if (this.audio.music) this.audio.music.boost = this.boostFx;
    if (this._fps.on) {
      const f = this._fps;
      f.t += real;
      f.n++;
      if (f.t >= 0.5) {
        // (and what is going on behind the picture: are there worker threads here, is a circuit being prepared, which are kept ready)
        const bw = this._bgWarm,
          kept = (this._parked || []).map((e) => e.id);
        f.el.textContent =
          Math.round(f.n / f.t) +
          ' fps · ' +
          (poolSize() ? 'worker threads ×' + poolSize() : 'no worker threads') +
          (bw && bw.gen && bw.ids[0] ? ' · preparing ' + bw.ids[0] : '') +
          (kept.length ? ' · kept: ' + kept.join(', ') : '');
        f.t = 0;
        f.n = 0;
      }
    }
    if (this.paused && this.state === 'race' && !this.pendingQuality && !this.pendingStart && (this._stillT = (this._stillT || 0) + real) < 0.25) {
      /* nothing has moved: the last picture stands */
    } else if (this.ui.garageUp && this.ui.garageUp()) {
      /* the garage's hangar bay covers the screen and has a renderer of its own: the race behind it is not drawn */
    } else {
      this._stillT = 0;
      gfx.render(real);
    }
    input.endFrame();
  }

  /** Whooshes for gates and cars flashing past; also picks the rival whose engine we hear. */
  _passBys(dt) {
    const race = this.race,
      p = race.player,
      t = this.track,
      n = t.count;
    this._whooshT -= dt;
    const gates = this.world.trackMesh.gateSamples;
    if (gates && gates.length) {
      const u = wrap(p.u, n);
      let i = this._gateIdx % gates.length,
        guard = 0;
      // advance past every gate now behind us
      while (guard++ < 8) {
        let du = gates[i] - u;
        if (du < -n / 2) du += n;
        else if (du > n / 2) du -= n;
        if (du > 0) break;
        if (du > -6 && Math.abs(p.speed) > 45 && this._whooshT <= 0 && this.rig.view !== 'chase') {
          this.audio.whoosh(i & 1 ? 0.4 : -0.4, 0.55 + 0.3 * saturate(p.speed / 110));
          this._whooshT = 0.07;
        }
        i = (i + 1) % gates.length;
      }
      this._gateIdx = i;
    }
    let best = null,
      bd = 1e9;
    for (const r of race.rivals) {
      let du = (r.u - p.u) % n;
      if (du > n / 2) du -= n;
      else if (du < -n / 2) du += n;
      const dist = du * t.ds,
        ad = Math.abs(dist);
      if (r._prevDist !== undefined && Math.sign(r._prevDist) !== Math.sign(dist) && ad < 8 && Math.abs(p.speed - r.v) > 7)
        this.audio.whoosh(r.a > p.a ? 0.8 : -0.8, 1);
      r._prevDist = dist;
      if (ad < bd) {
        bd = ad;
        best = r;
      }
    }
    if (best && bd < 70) {
      const nr = this._nr || (this._nr = {});
      nr.dist = bd;
      nr.side = clamp((best.a - p.a) / 5, -1, 1);
      nr.v = best.v;
      nr.closing = (p.speed - best.v) * (best.u > p.u ? 1 : -1);
      this._nearRival = nr;
    } else this._nearRival = null;
  }
}

// The rest of Game, by job: each file is a set of its methods (see the head of each).
for (const part of [Warm, Previews, Loading, Flow, FreeCamera, Wakes]) Object.defineProperties(Game.prototype, Object.getOwnPropertyDescriptors(part));
