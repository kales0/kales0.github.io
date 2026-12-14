// Loading a circuit behind the loading screen, and what is kept about circuits between loads (roads, outlines, records).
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

export const Loading = {
  /** The sampled road for a circuit: built once and kept (it never changes). */
  _trackFor(id) {
    this._tracks = this._tracks || {};
    return this._tracks[id] || (this._tracks[id] = makeTrack(id));
  },
  /** Everything about the game that belongs to one circuit, set up for a road that the world is now showing. */
  _installTrack(id, track) {
    const theme = themeOf(id);
    this.trackId = id;
    this.track = track;
    this.race = new Race(track);
    this.race.floor = theme.floor !== null && theme.floor !== undefined ? theme.floor : track.bounds.minY - 170;
    this.districts = buildDistricts(track, theme.districts);
  },
  loadTrack(id, done) {
    const def = TRACKS[id],
      theme = themeOf(id),
      firstBoot = !this.trackId;
    this.cancelPreview(true);
    this._dropParked(); // (a race is being loaded: every world put aside behind the menu is freed first)
    this._freeStep(true);
    this._bgWarmAbort();
    if (this._bgWarm) {
      const bw = this._bgWarm;
      bw.done.add(warmId(id));
      bw.hold = false;
      bw.rush = null;
    }
    this._cupAt = null;
    this._cupLoad = null;
    this.state = 'loading';
    this.trackId = id;
    this.ui.showLoading(def, firstBoot);
    for (const m of this.rivalModels) m.group.visible = false;
    this.playerModel.group.visible = false;
    this.ghost.visible = false;
    this.gfx.cockpitVisible = false;
    let gen = null;
    const step = () => {
      const t0 = performance.now();
      if (!gen) {
        // building the road itself is the first slice of work
        this._installTrack(id, this._trackFor(id));
        gen = this.world.load(this.track, theme);
      }
      let r;
      // do work for up to ~12 ms per frame so the bar animates
      do {
        began();
        r = gen.next();
      } while (!r.done && performance.now() - t0 < 12 && r.value && r.value[0] > 0.46 && !r.value[2]); // (third place true: it is waiting on a worker thread, so let the frame go)
      if (!r.done) {
        this.ui.setLoading(r.value[0], r.value[1]);
        requestAnimationFrame(step);
        return;
      }
      // first time in: paint every world's road surface now, one a frame, so nothing later has to stop for it
      if (firstBoot && !this._uiWarm) {
        this._uiWarm = true;
        this.ui.warm();
        requestAnimationFrame(step);
        return;
      }
      this.ui.buildMinimap(this.track);
      this.race.startAttract();
      this._applyNight();
      if (this.audio.music) this.audio.music.setTheme({ ...theme.music, seed: 2026 + TRACK_ORDER.indexOf(id) * 77 });
      this.settings.values.lastTrack = id;
      this.settings.save();
      if (firstBoot && !this._bgWarm) this._bgWarm = { ids: WARM_ORDER.slice(), done: new Set(), gen: null, rest: 0, at: performance.now() + 2500 }; // (the other worlds are warmed later, in the menu: see `_warmWorld`)
      // compile every shader now, behind the loading bar, instead of hitching when things first come into view
      this.ui.setLoading(0.99, 'Warming up shaders');
      let fired = false;
      const fin = () => {
        if (fired) return;
        fired = true;
        {
          const all = [];
          this.gfx.scene.traverse((o) => {
            if (o.material) all.push(o);
          });
          this._keepShaders(all);
        }
        this._pinPrograms();
        this.last = performance.now();
        done();
      };
      this._precompile().then(fin);
      setTimeout(fin, 20000);
    };
    requestAnimationFrame(step);
  },
  /** Plan-view outline of a circuit for menu cards: [[x, z], …] normalised to 0..1, cached. */
  outline(id) {
    if (this._outlines[id]) return this._outlines[id];
    const t = id === this.trackId && this.track ? this.track : makeTrack(id);
    const b = t.bounds,
      w = b.maxX - b.minX,
      d = b.maxZ - b.minZ,
      sc = 1 / Math.max(w, d),
      pts = [];
    for (let i = 0; i < t.count; i += 6) pts.push([(t.pos[i * 3] - b.minX) * sc + (1 - w * sc) / 2, (t.pos[i * 3 + 2] - b.minZ) * sc + (1 - d * sc) / 2]);
    return (this._outlines[id] = pts);
  },
  /** Records used to be one flat set for the only circuit there was. */
  _migrateRecords() {
    const S = this.settings,
      r = S.get('records') || {};
    if (!r.tracks) {
      S.values.records = { tracks: { solstice: { bestLap: r.bestLap, bestPos: r.bestPos, bestScore: r.bestScore } }, cups: {} };
      S.save();
    }
    if (!S.values.records.cups) S.values.records.cups = {};
    const c = S.values.records.cups;
    if (c['solstice-cup'] && !c['concord-cup']) {
      c['concord-cup'] = c['solstice-cup'];
      delete c['solstice-cup'];
      S.save();
    } // the cup was renamed
    // trophies used to be kept without their difficulty: those go to the difficulty selected when this version first runs
    if (!S.values.records.cupsBy) {
      S.values.records.cupsBy = { [S.get('difficulty') ?? 1]: { ...c } };
      S.save();
    }
    // The Concord Cup and its four circuits were retired, and the Crossroads circuits took their names (they had been
    // 'solstice2' and so on). Once: each new circuit's records move to the plain name, the old circuits' go, and so does
    // the retired cup's. A time set on the old road means nothing on the new one.
    const R = S.values.records;
    if (!R.retiredConcord) {
      const maps = [R.tracks, ...Object.values(R.tracksBy || {})].filter(Boolean);
      for (const T of maps)
        for (const k of ['solstice', 'frostbite', 'cinder', 'starfall']) {
          if (T[k + '2']) T[k] = T[k + '2'];
          else delete T[k];
          delete T[k + '2'];
        }
      for (const C of [R.cups, ...Object.values(R.cupsBy || {})].filter(Boolean)) delete C['concord-cup'];
      for (const key of ['track', 'lastTrack']) {
        const v = S.get(key);
        if (typeof v === 'string' && /^(solstice|frostbite|cinder|starfall)2$/.test(v)) S.set(key, v.slice(0, -1));
      }
      R.retiredConcord = true;
      S.save();
    }
    // A circuit says in its meta which revision of its road this is. When that changes, times set on the old road go.
    // (A circuit seen for the first time is simply noted.)
    {
      const revs = R.revs || (R.revs = {});
      let dirty = false;
      for (const id of Object.keys(TRACKS)) {
        const rev = TRACKS[id].rev;
        if (revs[id] === rev) continue;
        if (revs[id] !== undefined) for (const T of [R.tracks, ...Object.values(R.tracksBy || {})].filter(Boolean)) delete T[id];
        revs[id] = rev;
        dirty = true;
      }
      if (dirty) S.save();
    }
  },
  _ready() {
    this.state = 'ready';
    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
    const begin = () => {
      if (this.state !== 'ready') return;
      this.audio.unlock();
      this.audio.fadeIn(2); // (the title dismissed: the sound comes in from silence, whenever the context was made)
      if (this.audio.music) {
        this.audio.music.start();
        this.audio.music.setMood(0.25);
      }
      this.ui.hideLoading();
      this.enterMenu();
    };
    this._begin = begin;
    this.ui.loadingReady(begin);
    window.__ready = true;
    if (this.benchmark && this.benchmark.tier !== 'high')
      this._toastOnMenu = `Graphics set to ${QUALITY[this.benchmark.tier].label} for this device · change it in Options`;
    if (HASH.has('autostart')) {
      begin();
      const m = HASH.get('autostart') || 'race';
      if (m === 'cup') this.startCup(CUPS[0].id);
      else this.requestStart(m, this.trackId);
    }
  },
  // ── quality ───────────────────────────────────────────────────────────
  /** The machine cannot hold frame rate even at this tier's lowest resolution: drop a tier, live. */
  _stepDown(ms) {
    const S = this.settings,
      i = TIERS.indexOf(this.appliedQuality);
    if (!S.get('autoQuality') || i <= 0 || this.pendingQuality || this.pendingStart) return;
    const name = TIERS[i - 1];
    S.values.quality = name;
    S.save();
    this.appliedQuality = name;
    this.gfx.setQuality(QUALITY[name]);
    this.world.applyQuality(QUALITY[name], false); // keep the sky that is already baked
    this._precompile();
    this.ui.toast(`Graphics lowered to ${QUALITY[name].label} to keep things smooth`);
    void ms;
  },
};
