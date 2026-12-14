// The flow of play: menu → race → results, and a cup from one round to the next (scoring, records, what each event in a race sets off).
// Part of Game: these are methods of it (Game.js adds them to its prototype), kept in their own file because they are one job.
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

export const Flow = {
  // ── state changes ─────────────────────────────────────────────────────
  enterMenu() {
    this.state = 'menu';
    this.paused = false;
    this.timeScale = 1;
    this.scoreDue = false;
    this.rig.cine = false;
    document.documentElement.classList.remove('scoring');
    this.audio.finishMix(false);
    this.audio.raceMix(false);
    this.race.startAttract();
    this.ui.clearHud();
    this.ui.showHud(false);
    this.ui.open('main', true);
    this.gfx.cockpitVisible = false;
    this.playerModel.group.visible = false;
    this.ghost.visible = false;
    this.attract.shot = -1;
    this.attract.t = 0;
    if (this.audio.music) this.audio.music.setMood(0.25, 0);
    this.fadeTarget = 1;
    if (this._toastOnMenu) {
      this.ui.toast(this._toastOnMenu, /^Last session/.test(this._toastOnMenu) ? 45 : 7); // (the black box's line stays long enough to be read: Game.js `_blackBox`)
      this._toastOnMenu = null;
    }
  },
  requestStart(mode, track = this.trackId) {
    if (this.free) {
      if (this.race) this.race.spectate = false;
      this.toggleFree(false);
    } // (a new race: the camera goes back on the car, and nobody is put back anywhere)
    this._bgWarmAbort();
    // fade out, load the circuit if it is a different one (or re-bake the sky if the time of day changed), then go
    if (mode !== 'cup') this.cup = null;
    if (!themeOf(track).sky && !this._todLock) this._rollSky();
    this.cancelPreview();
    this.pendingStart = { mode, track, phase: 0 };
    this.fadeTarget = 0;
    this.ui.closeAll();
  },
  // ── grand prix ────────────────────────────────────────────────────────
  startCup(id) {
    const def = CUPS.find((c) => c.id === id);
    if (!def) return;
    this.cup = { def, index: 0, points: {}, last: {}, prevRank: null, rank: null };
    this.requestStart('cup', def.tracks[0]);
  },
  /** Which paint a standings entry's car wears. */
  paintOf(e) {
    return e.isPlayer ? this.settings.get('paint') : (this.rivalPaint[e.index] ?? 0);
  },
  /** Which world's car a standings entry drives. */
  carOf(e) {
    return e.isPlayer ? this.settings.get('car') || 0 : (e.index ?? 0) % 4;
  },
  /** Colour chip for a standings row. */
  _chip(e) {
    const p = PAINTS[e.isPlayer ? this.settings.get('paint') : (this.rivalPaint[e.index] ?? 0)];
    return ['#' + p.body.toString(16).padStart(6, '0'), '#' + p.accent.toString(16).padStart(6, '0')];
  },
  /** Bank the points for the race just run and work out the championship table. */
  _scoreCup() {
    const cup = this.cup,
      st = this.race.finalStandings;
    cup.prevRank = cup.rank;
    cup.last = {};
    st.forEach((e, i) => {
      const pts = CUP_POINTS[i] || 0;
      cup.last[e.name] = { pts, pos: i + 1 };
      cup.points[e.name] = (cup.points[e.name] || 0) + pts;
    });
    const table = st.map((e) => ({
      name: e.name,
      isPlayer: e.isPlayer,
      chip: this._chip(e),
      paint: this.paintOf(e),
      car: this.carOf(e),
      total: cup.points[e.name],
      gained: cup.last[e.name].pts,
      racePos: cup.last[e.name].pos,
    }));
    table.sort((a, b) => b.total - a.total || a.racePos - b.racePos);
    table.forEach((r, i) => {
      r.rank = i + 1;
      r.was = cup.prevRank ? cup.prevRank[r.name] : null;
    });
    cup.rank = Object.fromEntries(table.map((r) => [r.name, r.rank]));
    cup.table = table;
    cup.scored = cup.index;
    return table;
  },
  /** After a cup race: your finish and the championship table, on one screen. */
  cupContinue(rec = {}) {
    const cup = this.cup;
    if (!cup) return this.enterMenu();
    if (cup.scored !== cup.index) this._scoreCup();
    const last = cup.index === cup.def.tracks.length - 1;
    const race = this.race,
      order = (race.finalStandings || race.standings()).map((x, i) => ({
        name: x.name,
        isPlayer: !!x.isPlayer,
        finished: !!x.finished,
        time: x.time,
        gap: Math.max(0.1, (x.est || 0) - race.finishTime),
        paint: this.paintOf(x),
        car: this.carOf(x),
        pts: CUP_POINTS[i] || 0,
      }));
    this.ui.showStandings({
      pos: race.position,
      order,
      track: TRACKS[this.trackId],
      newLap: !!rec.newLap,
      cup: cup.def,
      round: cup.index + 1,
      rounds: cup.def.tracks.length,
      table: cup.table,
      next: last ? null : TRACKS[cup.def.tracks[cup.index + 1]],
      max: CUP_POINTS[0] * cup.def.tracks.length,
    });
  },
  /** Standings → next race, or the podium after the last one. */
  cupAdvance() {
    const cup = this.cup;
    if (!cup) return this.enterMenu();
    if (cup.index < cup.def.tracks.length - 1) {
      cup.index++;
      this.requestStart('cup', cup.def.tracks[cup.index]);
      return;
    }
    const me = cup.table.find((r) => r.isPlayer),
      S = this.settings,
      rec = S.get('records');
    // a trophy belongs to the difficulty it was won on
    const d = S.get('difficulty') ?? 1,
      by = rec.cupsBy || (rec.cupsBy = {}),
      mine = by[d] || (by[d] = {});
    const best = mine[cup.def.id];
    const improved = me.rank <= 3 && (!best || me.rank < best);
    if (improved) {
      mine[cup.def.id] = me.rank;
      S.save();
    }
    this.audio.fanfare(me.rank <= 3);
    this.ui.showPodium({ cup: cup.def, table: cup.table, rank: me.rank, improved });
    this.cup = null;
  },
  _beginRace(mode) {
    const S = this.settings,
      def = TRACKS[this.trackId];
    this.mode = mode;
    const laps = mode === 'timeattack' ? 99 : mode === 'cup' ? S.get('cupLaps') || 1 : S.get('laps');
    this.race.reset(mode === 'timeattack' ? 'timeattack' : 'race', laps, S.get('difficulty'), 7);
    this.state = 'race';
    this.paused = false;
    this.timeScale = 1;
    this.acc = 0;
    this.finishTimer = 0;
    this.scoreDue = false;
    this.rig.cine = false;
    document.documentElement.classList.remove('scoring');
    this.audio.finishMix(false);
    this.audio.raceMix(true);
    if (this.audio.music) this.audio.music.setTheme({ ...themeOf(this.trackId).music, seed: 2026 + TRACK_ORDER.indexOf(this.trackId) * 77 });
    this.playerModel.group.visible = true;
    this.playerModel.setPaint(S.get('paint'));
    this._applyNight();
    this.rig.view = S.get('camera');
    this.rig.chaseInit = false;
    this._syncPose(true);
    this.rig.f.copy(this.pose.f);
    this.rig.u.copy(this.pose.u);
    this.ui.clearHud();
    this.ui.showHud(true);
    this.district = null;
    this._gateIdx = 0;
    this.fadeTarget = 1;
    if (this.audio.music) this.audio.music.setMood(0.5, 0);
    const sub =
      mode === 'timeattack'
        ? 'Time trial · beat your ghost'
        : mode === 'cup'
          ? `${this.cup.def.name} · race ${this.cup.index + 1} of ${this.cup.def.tracks.length} · ${laps} laps`
          : `${laps} lap${laps > 1 ? 's' : ''} · ${this.race.rivals.length + 1} cars`;
    this.ui.announce(def.name, sub, 3.4, true);
  },
  _onEvent(e) {
    const ui = this.ui,
      audio = this.audio,
      race = this.race;
    switch (e.type) {
      case 'count':
        ui.countdown(String(e.n));
        audio.count(false);
        break;
      case 'go':
        ui.countdown('GO!');
        audio.count(true);
        this.flashFx = 0.3;
        if (audio.music) audio.music.setMood(this._raceMood());
        break;
      case 'stunt':
        ui.popStunt(e);
        audio.stunt(e.tier || 1, e.combo || 1);
        break;
      case 'lap': {
        audio.lap(e.final);
        ui.lapFlash(`${e.final ? 'FINAL LAP' : 'LAP ' + e.lap} · ${fmtTime(e.time)}${e.best ? ' · BEST' : ''}`);
        if (audio.music) audio.music.setMood(this._raceMood(), e.final ? 2 : 0);
        this._saveRecords(false);
        break;
      }
      case 'finish': {
        audio.fanfare(e.position <= 3);
        this.timeScale = 0.3;
        this.finishTimer = 3.4;
        this.flashFx = 0.5;
        const p = race.player;
        for (let i = 0; i < 6; i++)
          this.sparks.burst(
            40,
            p.px + p.fx * 20,
            p.py + 6,
            p.pz + p.fz * 20,
            p.vx * 0.5,
            9,
            p.vz * 0.5,
            30,
            [3, 0.4, 3][i % 3],
            [0.6, 2.4, 2.2][i % 3],
            [1.6, 2.6, 0.3][i % 3],
            2.6,
            0.22,
            6,
            0.8,
          );
        ui.announce(
          race.mode === 'race' ? `${ord(e.position)} place` : 'Finished',
          this.cup ? `+${CUP_POINTS[e.position - 1] || 0} points` : 'Chequered flag',
          3,
          true,
        );
        // the race is over: music up, engine down, and the car takes itself round on a lap of honour
        if (audio.music) audio.music.setMood(1, 2);
        audio.finishMix(true);
        break;
      }
      case 'route':
        if (e.route.label && !this._routeSeen?.[e.route.name]) {
          (this._routeSeen = this._routeSeen || {})[e.route.name] = 1;
          ui.announce(e.route.label, e.route.note || (e.route.secret ? 'Shortcut' : e.route.under ? 'Under the ice' : 'The other way'));
        }
        break;
      case 'feature':
        if (e.kind !== 'switch' || true)
          ui.announce(
            e.name,
            {
              loop: 'Vertical loop',
              corkscrew: 'Corkscrew',
              jump: 'Launcher',
              ceiling: 'Ceiling run',
              wall: 'Wall ride',
              spiral: 'Spiral',
              ladder: 'Vertical climb',
              plunge: 'Freefall drop',
              pipe: 'Full pipe · drive anywhere',
              halfpipe: 'Half-pipe',
              hairpin: 'Hairpin',
              cave: 'Crystal cavern',
              plaza: 'Open ground · the parade is crossing',
              vents: 'Fumaroles in the road',
              ice: 'Black ice',
              switch: 'Road flips over',
              snake: 'Banked esses',
              rollers: 'Rollers · catch air',
              orbit: 'Hull roll · all the way round',
              deck: 'On deck',
            }[e.kind] || '',
            2.2,
          );
        break;
      case 'overtake':
        if (e.lead) {
          ui.popStunt({ title: 'INTO THE LEAD', points: 500, tier: 3 });
          race.stunts.score += 500;
          audio.stunt(3, 3);
        } else audio.stunt(1, e.position < 4 ? 4 : 2);
        break;
      case 'bump':
        audio.bump(e.strength, e.side * 0.7);
        this.rig.addTrauma(0.3 * e.strength);
        this.input.rumble(0.7, 0.5, 160);
        {
          const p = race.player;
          this.sparks.burst(14, p.px + p._lx * e.side, p.py + 0.5, p.pz + p._lz * e.side, p.vx * 0.7, p.vy * 0.7 + 2, p.vz * 0.7, 9, 3, 1.8, 0.5, 0.4, 0.09);
        }
        break;
      case 'lost':
        audio.lost();
        this.fadeTarget = 0;
        break;
      case 'respawned':
        audio.respawn();
        this.fadeTarget = 1;
        this._syncPose(true);
        this.rig.chaseInit = false;
        this.rig.f.copy(this.pose.f);
        this.rig.u.copy(this.pose.u);
        break;
    }
  },
  _saveRecords(final) {
    const race = this.race,
      S = this.settings,
      all = S.get('records');
    const r = all.tracks[this.trackId] || (all.tracks[this.trackId] = {});
    const out = { newLap: false, newPos: false, newScore: false };
    if (isFinite(race.bestLap) && (!r.bestLap || race.bestLap < r.bestLap)) {
      r.bestLap = race.bestLap;
      out.newLap = true;
    }
    if (final) {
      if (race.mode === 'race' && (!r.bestPos || race.position < r.bestPos)) {
        r.bestPos = race.position;
        out.newPos = true;
      }
      if (!r.bestScore || race.stunts.score > r.bestScore) {
        r.bestScore = race.stunts.score;
        out.newScore = true;
      }
    }
    S.save();
    return out;
  },
};
