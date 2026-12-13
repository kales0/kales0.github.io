// The free camera (Shift+Alt+C): fly anywhere while the cars keep lapping on their own.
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

export const FreeCamera = {
  /**
   * FREE CAMERA (Shift+Alt+C, in a race): the camera comes off the car, to fly round the map and look at it with the race going
   * through it. Every car keeps lapping (yours on the autopilot), but nothing counts (Race.js `spectate`): no clock, no laps, no
   * finish; and when the camera goes back, every car is put back where it was and the race picks up from there.
   * The mouse looks, from the moment it is switched on; W A S D fly; Space up, Ctrl down. One speed, a fast one. Nothing else.
   * Shift+Alt+C again, or the camera key by itself, puts everything back; Esc is the pause menu, as always. A line at the foot of the screen says where the camera is: the place's
   * name and how far round the lap, for telling somebody exactly where something is wrong.
   */
  toggleFree(restore = true) {
    const cv = this.gfx.renderer.domElement;
    if (this.free) {
      const f = this.free;
      this.free = null;
      if (this.race) this.race.spectate = false;
      if (!restore) f.snap = null;
      f.el.remove();
      window.removeEventListener('mousemove', f.onMove);
      document.removeEventListener('pointerlockchange', f.onLock);
      cv.removeEventListener('mousedown', f.grab);
      window.removeEventListener('blur', f.onBlur);
      window.removeEventListener('focus', f.onFocus);
      if (document.pointerLockElement) document.exitPointerLock();
      // everybody goes back to where they were when the camera came off: the race picks up as if nothing had happened
      const race = this.race,
        t = this.track,
        sn = f.snap;
      if (race && sn) {
        race.spectate = false;
        const p = race.player;
        let u = sn.p.u;
        for (let k = 0; k < 300 && !(t.flags[((Math.floor(u) % t.count) + t.count) % t.count] & 1); k++) u -= 1;
        p.reset(u, sn.p.a, sn.p.speed);
        p.frozen = false;
        race.respawning = false;
        race.rivals.forEach((r, i) => {
          const q = sn.rivals[i];
          if (!q) return;
          r.reset(q.u, q.a);
          r.v = q.v;
          r.finished = q.finished;
        });
        this._syncPose(true);
        this.rig.f.copy(this.pose.f);
        this.rig.u.copy(this.pose.u);
      }
      this.input.rumbleEnabled = f.rumble;
      this.flashFx = 0;
      this.fade = this.fadeTarget = 1;
      this.ui.showHud(true);
      this.rig.chaseInit = false;
      return;
    }
    if (this.state !== 'race' || this.paused || this.ui.isOpen || !this.track || (this.race && this.race.state === 'finished')) return;
    const cam = this.gfx.camera,
      e = new Euler().setFromQuaternion(cam.quaternion, 'YXZ'),
      el = document.createElement('div');
    el.style.cssText =
      'position:fixed;left:8px;bottom:8px;z-index:50;font:600 12px/1.35 system-ui,sans-serif;color:#fff;background:rgba(10,14,24,.38);padding:4px 9px;border-radius:6px;text-align:left;pointer-events:none;white-space:nowrap;text-shadow:0 1px 3px rgba(0,0,0,.7)';
    document.body.appendChild(el);
    const f = (this.free = { pos: cam.position.clone(), yaw: e.y, pitch: e.x, el, t: 0, where: '', locked: false });
    {
      const race = this.race,
        p = race.player;
      f.snap = { p: { u: p.u, a: p.a, speed: p.speed }, rivals: race.rivals.map((r) => ({ u: r.u, a: r.a, v: r.v, finished: r.finished })) };
      race.spectate = true;
    }
    // (the mouse is taken at once: the key press that switched this on is all the leave a browser needs to give it. Should it be
    // refused, or let go, moving the mouse still looks, and a click takes it again.)
    f.onMove = (ev) => {
      if (!document.hasFocus() || f.away || this.paused) return; // (not while the game is not the window in use)
      f.yaw -= ev.movementX * 0.0022;
      f.pitch = clamp(f.pitch - ev.movementY * 0.0022, -1.55, 1.55);
    };
    f.grab = () => {
      try {
        const r = cv.requestPointerLock();
        if (r && r.catch) r.catch(() => {});
      } catch {
        /* not allowed here */
      }
    };
    // (Esc is the pause menu here as everywhere. While the mouse is held the browser keeps that key press to itself and only lets the
    // mouse go: so the mouse being let go, with the window still the one in use, IS Esc, and pauses. Let go because the window was
    // left (Alt+Tab, a click elsewhere) is nothing: the camera stays up, and a click takes the mouse back.)
    f.onLock = () => {
      if (document.pointerLockElement === cv) {
        f.locked = true;
        return;
      }
      const was = f.locked;
      f.locked = false;
      if (was && this.free === f && !this.paused && document.hasFocus() && !document.hidden && !f.away) this.setPaused(true);
    };
    f.onBlur = () => {
      f.away = true;
    };
    f.onFocus = () => {
      setTimeout(() => {
        f.away = false;
      }, 250);
    };
    window.addEventListener('blur', f.onBlur);
    window.addEventListener('focus', f.onFocus);
    window.addEventListener('mousemove', f.onMove);
    document.addEventListener('pointerlockchange', f.onLock);
    cv.addEventListener('mousedown', f.grab);
    this.ui.showHud(false);
    f.grab();
    f.rumble = this.input.rumbleEnabled;
    this.input.rumbleEnabled = false;
    try {
      if (navigator.keyboard && navigator.keyboard.lock && document.fullscreenElement)
        navigator.keyboard.lock(['KeyW', 'KeyS', 'KeyD', 'KeyA']).catch(() => {});
    } catch {
      /* not offered here */
    }
  },
  _freeFly(real) {
    const f = this.free,
      K = this.input.down,
      has = (c) => K.has(c),
      cam = this.gfx.camera,
      SPEED = 90;
    const cp = Math.cos(f.pitch),
      fx = -Math.sin(f.yaw) * cp,
      fy = Math.sin(f.pitch),
      fz = -Math.cos(f.yaw) * cp,
      rx = Math.cos(f.yaw),
      rz = -Math.sin(f.yaw);
    const v = SPEED * real,
      a = (has('KeyW') ? 1 : 0) - (has('KeyS') ? 1 : 0),
      b = (has('KeyD') ? 1 : 0) - (has('KeyA') ? 1 : 0),
      c = (has('Space') ? 1 : 0) - (has('ControlLeft') || has('ControlRight') ? 1 : 0);
    f.pos.x += (fx * a + rx * b) * v;
    f.pos.y += (fy * a + c) * v;
    f.pos.z += (fz * a + rz * b) * v;
    cam.position.copy(f.pos);
    cam.quaternion.setFromEuler(new Euler(f.pitch, f.yaw, 0, 'YXZ'));
    cam.updateMatrixWorld();
    f.t -= real;
    if (f.t <= 0) {
      f.t = 0.25;
      const t = this.track,
        P = t.pos;
      let best = 0,
        bd = 1e18;
      for (let i = 0; i < t.count; i += 2) {
        const dx = P[i * 3] - f.pos.x,
          dy = P[i * 3 + 1] - f.pos.y,
          dz = P[i * 3 + 2] - f.pos.z,
          d = dx * dx + dy * dy + dz * dz;
        if (d < bd) {
          bd = d;
          best = i;
        }
      }
      const d = districtAt(this.districts, best),
        ft = t.featureAt ? t.featureAt(best) : null;
      f.el.innerHTML = `${TRACKS[this.trackId] ? TRACKS[this.trackId].name + ' &nbsp;·&nbsp; ' : ''}${ft ? ft.name : d ? d.name : ''} &nbsp;·&nbsp; ${Math.round(best * t.ds)} m &nbsp;·&nbsp; x ${Math.round(f.pos.x)} y ${Math.round(f.pos.y)} z ${Math.round(f.pos.z)}<br><span style="opacity:.7;font-weight:500">WASD &nbsp; Space / Ctrl &nbsp; C to leave</span>`;
    }
  },
};
