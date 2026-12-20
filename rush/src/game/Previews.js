// The circuit shown behind the menus: building the next one out of sight, changing places with it, freeing the old one, and the
// cameras that show it.
// Part of Game: these are methods of it (Game.js adds them to its prototype), kept in their own file because they are one job.
import { began } from '../core/Slice.js';
import { BufferAttribute, BufferGeometry, Euler, Group, Matrix4, Mesh, SpotLight, Vector3 } from 'three';
import { Settings, QUALITY, TIERS } from '../core/Settings.js';
import { Input } from '../core/Input.js';
import { clamp, damp, saturate, wrap } from '../core/math.js';
import { Graphics, SUN_DIR } from '../render/Graphics.js';
import { World } from '../render/World.js';
import { CarModel, makeGhost, makeShadowProxy, shadowGeo } from '../render/CarModel.js';
import { roadTextures, roadTexturesReady, TRACK_LOOK } from '../render/TrackMesh.js';
import { runJob, jobHandlers, jobsMode } from '../core/Jobs.js';
import { CameraRig } from '../render/CameraRig.js';
import { SpeedStreaks, Sparks } from '../render/Particles.js';
import { Sky, SKY_PRESETS } from '../render/Sky.js';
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

export const Previews = {
  /** mode: 'race' (single), 'timeattack' or 'cup' (one round of the cup in progress). */
  // ── menu backdrop previews ─────────────────────────────────────────────
  // Another circuit is prepared behind the one on screen, and none of it is allowed to hold a frame up:
  //   build    its geometry is worked out in the browser's idle time, in steps of a few milliseconds
  //   compile  its shaders are handed to the driver a few at a time, and we wait for them without asking (asking blocks)
  //   upload   its meshes are drawn, a few a frame, into a scrap target by a camera that sees only them, which puts them on
  //            the GPU; its sky is baked into a spare cube a strip at a time in the frames between
  //   ready    nothing left to do but wait for the one on screen to have had its time
  //   dim/swap/settle  the picture fades quickly to black, the two worlds change places (pointers and layer masks: nothing is
  //            built), a few frames are drawn unseen, and it fades back. What was showing is freed later, a little at a time.
  /** Ask for circuit `id` behind the menu, no sooner than `dwell` seconds from now. Returns false if it cannot be queued. */
  previewTrack(id, dwell = 0, fast = false) {
    if (!TRACKS[id] || this.state !== 'menu' || this.pendingStart || this.pendingQuality || this.pendingPreview || id === this.trackId || this._rushing())
      return false;
    this._bgWarmAbort();
    this._pvLast = this._pvWorst;
    this._pvWorst = {};
    this.pendingPreview = {
      fast,
      force: false,
      scale: 1,
      rest: 0,
      track: id,
      phase: 'start',
      gen: null,
      st: null,
      road: null,
      at: this.realTime + dwell,
      idle: false,
      skip: false,
      meshes: null,
      i: 0,
      mats: null,
      K: 2,
      tick: false,
      sky: false,
      wait: 0,
    };
    return true;
  },
  /** A round has been clicked on the cup's screen: show that circuit behind the menu NOW, whatever was being prepared. */
  previewNow(id) {
    if (!TRACKS[id] || this.state !== 'menu' || this.pendingStart || this.pendingQuality || this._cupLoad) return;
    const pv = this.pendingPreview;
    this._pvQueued = null;
    // (the picture goes dark AT ONCE, so the click is answered the moment it is made; the circuit is then built behind the dark as fast as it will go)
    if (pv && pv.track === id) {
      pv.fast = true;
      pv.at = this.realTime;
      if (pv.phase !== 'swap' && pv.phase !== 'settle') {
        pv.dark = true;
        this.fadeTarget = 0;
      }
      return;
    }
    if (pv && (pv.phase === 'swap' || pv.phase === 'settle')) {
      if (id !== pv.track) this._pvQueued = id;
      return;
    } // (changing places this very moment: straight after)
    this.cancelPreview();
    if (id !== this.trackId && this.previewTrack(id, 0, true)) {
      this.pendingPreview.dark = true;
      this.fadeTarget = 0;
    }
  },
  /** Drop a preview that has not been swapped in yet (`force`: even one in mid-swap, because the whole world is being replaced). */
  cancelPreview(force = false) {
    const pv = this.pendingPreview;
    if (!pv) return;
    const late = pv.phase === 'swap' || pv.phase === 'settle';
    if (late && !force) return;
    if (pv.parked && pv.st && pv.phase !== 'settle') {
      (this._parked = this._parked || []).push({ id: pv.track, st: pv.st }); // (one that was put aside and has not gone up after all: aside again)
      pv.st = null;
    } else if (pv.phase !== 'settle') this.world.discard();
    if (pv.phase === 'dim' || late || pv.dark) this.fadeTarget = 1;
    this.pendingPreview = null;
  },
  _previewStep(real) {
    const pv = this.pendingPreview,
      W = this.world,
      R = this.gfx.renderer,
      PARK = 4,
      WARM = 3;
    // What is on screen comes first. Every frame is timed against how long frames take when nothing is being prepared; if one
    // runs long, preparation stops for a few frames and then carries on doing less per frame, creeping back up while all is well.
    const base = this._ftBase || 1 / 60;
    if (real > base * 1.6 + 0.004 && pv.worked) {
      pv.scale = Math.max(0.3, pv.scale * 0.6);
      pv.rest = 3;
      pv.slow = (pv.slow || 0) + 1;
    } else if (pv.scale < 1) pv.scale = Math.min(1, pv.scale + 0.03);
    pv.worked = false;
    if (pv.fast) {
      pv.scale = pv.force || pv.dark ? 30 : 8;
      pv.rest = 0;
    } // (`force`: behind a loading screen, where there is no picture to keep smooth at all)      // asked for by hand (a click on a round, or a cup being opened): as fast as it will go, the picture behind can wait
    if (pv.rest > 0 && (pv.phase === 'build' || pv.phase === 'compile' || pv.phase === 'upload')) {
      pv.rest--;
      return;
    }
    if (pv.phase !== 'swap' && pv.phase !== 'settle' && ((!this.ui.placeOpen && !pv.force) || this.pendingQuality || this.pendingStart)) {
      this.cancelPreview();
      return;
    }
    const log = (ph, t0) => {
      if (window.__pvLog) {
        const d = performance.now() - t0,
          L = window.__pvLog;
        (L[ph] = L[ph] || []).push(+d.toFixed(1));
      }
    };
    const T = performance.now();
    switch (pv.phase) {
      case 'start': {
        // one that was put aside when it left the screen: nothing to build, compile or send to the card. It changes places.
        {
          const k = (this._parked || []).findIndex((e) => e.id === pv.track);
          if (k >= 0) {
            pv.st = this._parked.splice(k, 1)[0].st;
            pv.road = this._trackFor(pv.track);
            pv.parked = true;
            pv.phase = 'ready';
            log('start', T);
            break;
          }
        }
        // its road, if this is the first time the circuit has been wanted: made on a worker thread (track/Carry.js), waited for here
        this._tracks = this._tracks || {};
        if (!this._tracks[pv.track]) {
          pv.roadGen = pv.roadGen || makeTrackSteps(pv.track);
          const r = pv.roadGen.next();
          if (!r.done) break;
          this._tracks[pv.track] = this._tracks[pv.track] || r.value;
        }
        pv.road = this._trackFor(pv.track);
        pv.gen = W.stage(pv.road, themeOf(pv.track));
        pv.phase = 'build';
        log('start', T);
        break;
      }
      case 'build': {
        if (pv.idle) break;
        const work = (limit) => {
          if (this.pendingPreview !== pv || pv.phase !== 'build' || pv.rest > 0) return;
          pv.worked = true;
          const t0 = performance.now();
          let r;
          do {
            const t1 = performance.now();
            began();
            r = pv.gen.next();
            const d = performance.now() - t1;
            if (d > 5 && window.__loadSlow) {
              const st = W.staging;
              window.__loadSlow.push(Math.round(d) + ' ' + (st && st.scenery ? st.scenery.at : st && st.at ? st.at : 'start'));
            }
          } while (!r.done && r.value !== 'wait' && limit(performance.now() - t0));
          log('build', t0);
          if (r.done) {
            pv.st = r.value;
            pv.meshes = W.stagedMeshes(pv.st);
            pv.i = 0;
            pv.mats = new Set();
            pv.phase = 'compile';
          }
        };
        if (pv.fast) work((used) => used < (pv.force || pv.dark ? 40 : 14));
        else if (window.requestIdleCallback) {
          // whatever is left of each frame after the game has drawn; a frame that runs long gets none of it done.
          // (if the machine never has a spare moment, a little still gets done ten times a second, so the build cannot stall)
          pv.idle = true;
          requestIdleCallback(
            (d) => {
              pv.idle = false;
              work((used) => (d.didTimeout ? used < 1 : d.timeRemaining() > 3 && used < 5 * pv.scale));
            },
            { timeout: 120 },
          );
        } else {
          pv.skip = !pv.skip;
          if (!pv.skip) work((used) => used < 2 * pv.scale);
        }
        break;
      }
      case 'compile': {
        pv.worked = true;
        try {
          // (programs are keyed on the target's colour space: the scene target's. render/device/Device.js)
          while (pv.i < pv.meshes.length && performance.now() - T < 1.2 * pv.scale)
            for (const m of this.gfx.device.compile(pv.meshes[pv.i++], this.gfx.camera, this.gfx.scene, this.gfx.post.sceneRT)) pv.mats.add(m);
        } catch {
          pv.i = pv.meshes.length;
        }
        if (pv.i >= pv.meshes.length) {
          pv.phase = 'link';
          pv.until = this.realTime + 8;
          if (window.__pvLog) {
            const np = this.gfx.device.stats.programs.filter((p) => !p._pinned);
            (window.__pvLog.newPrograms = window.__pvLog.newPrograms || []).push(np.length);
            if (np.length) console.log('NEWPROG ' + np.map((p) => p.name + '/' + p.type).join(', '));
          }
          this._keepShaders(pv.meshes);
          this._pinPrograms();
        }
        if (performance.now() - T > 5) pv.rest = 3;
        log('compile', T);
        break;
      }
      case 'link': {
        let ready = true;
        for (const m of pv.mats)
          if (!this.gfx.device.ready(m)) {
            ready = false;
            break;
          }
        if (ready || this.realTime > pv.until) {
          W.park(pv.st, PARK);
          this.gfx.scene.traverse((o) => {
            if (o.isLight) o.layers.enable(WARM);
          }); // the scrap camera must see the same lights, or it would want different shaders
          pv.i = 0;
          pv.K = 2;
          pv.phase = 'upload';
        }
        log('link', T);
        break;
      }
      case 'upload': {
        pv.worked = true;
        if (pv.fast) {
          const t = performance.now();
          while (!pv.sky && performance.now() - t < 6) pv.sky = W.sky.bakeNextStep();
        }
        pv.tick = !pv.tick;
        if (pv.tick && !pv.sky) pv.sky = W.sky.bakeNextStep();
        else if (pv.i < pv.meshes.length) {
          const cam = this._warmCam || (this._warmCam = this.gfx.camera.clone()),
            batch = [];
          cam.copy(this.gfx.camera, false);
          cam.layers.set(WARM);
          if (!this._warmRT) {
            this._warmRT = this.gfx.device.like(this.gfx.post.sceneRT, 8, 8); // (the scene target's kind: the same program keys)
          }
          const many = Math.max(1, Math.round(pv.K * pv.scale));
          while (pv.i < pv.meshes.length && batch.length < many) batch.push(pv.meshes[pv.i++]);
          for (const m of batch) {
            m.userData.was = [m.frustumCulled, m.visible];
            m.frustumCulled = false;
            m.visible = true;
            m.layers.set(WARM);
          }
          // (a pass of the device, into a small target nobody looks at, that never draws the shadow maps: render/device/Device.js)
          const wp = this._warmPass || (this._warmPass = { name: 'preview-warm', scene: null, camera: null, target: null, clear: true, noShadowMaps: true });
          wp.scene = this.gfx.scene;
          wp.camera = cam;
          wp.target = this._warmRT;
          this.gfx.device.draw(wp);
          for (const m of batch) {
            [m.frustumCulled, m.visible] = m.userData.was;
            delete m.userData.was;
            m.layers.set(PARK);
          }
          const ms = performance.now() - T;
          pv.K = ms < 1.2 ? Math.min(12, pv.K + 1) : ms > 3 ? Math.max(1, pv.K >> 1) : pv.K;
        } else if (!pv.sky) pv.sky = W.sky.bakeNextStep();
        if (pv.sky && pv.i >= pv.meshes.length) pv.phase = 'ready';
        if (performance.now() - T > 5) pv.rest = 3;
        log('upload', T);
        break;
      }
      case 'ready':
        if (pv.dark) pv.phase = 'dim';
        else if (this.realTime >= pv.at && this.fade > 0.98) {
          this.fadeTarget = 0;
          pv.phase = 'dim';
        }
        break; // (`dark`: it went dark when it was asked for)
      case 'dim':
        if (this.fade < 0.02) pv.phase = 'swap';
        break; // black: now they change places
      case 'swap': {
        // What comes down is put aside whole, with its sky (`_parkWorld`), not freed: going back to it is then a change of
        // places and nothing else. And if the one going up was itself put aside, its sky goes back up with it.
        const wasId = this.trackId;
        if (pv.parked && !W.sky.restore(pv.st.sky)) {
          // (its sky no longer fits, the sky's size having changed: it cannot be shown as it is, so it is freed and built afresh)
          Sky.dropKept(pv.st.sky);
          this._retire(pv.st);
          Object.assign(pv, { parked: false, st: null, phase: 'start' });
          break;
        }
        this._parkWorld(wasId, W.adopt(pv.st, true));
        this._pinPrograms();
        if (this._bgWarm) this._bgWarm.done.add(warmId(pv.track)); // (a world that has been shown has been warmed)
        this._installTrack(pv.track, pv.road);
        this.ui.buildMinimap(this.track);
        this.race.startAttract();
        this._applyNight();
        this.attract.shot = 0;
        this.attract.t = 0;
        this.acc = 0;
        this._pvCam = false;
        // stay dark until the new one has been drawn a few times and nothing is still compiling
        pv.phase = 'settle';
        pv.wait = 5;
        pv.ok = false;
        {
          const go = () => {
            pv.ok = true;
          };
          this._precompile().then(go, go);
          setTimeout(go, 5000);
        }
        log('swap', T);
        break;
      }
      case 'settle':
        if (--pv.wait <= 0 && pv.ok) {
          this.fadeTarget = 1;
          this.pendingPreview = null;
          this.last = performance.now();
          this.ui.previewShown(this.trackId);
          if (this._pvQueued) {
            const q = this._pvQueued;
            this._pvQueued = null;
            if (this.ui.placeOpen) this.previewNow(q);
          }
        }
        break;
    }
  },
  /**
   * WORLDS PUT ASIDE. A world that leaves the screen behind the menu is kept, whole and on the graphics card, with the sky that
   * lit it, so that showing it again (going back into the cup it belongs to, clicking its round again) is a change of places:
   * no loading screen, nothing built. One is kept on the lower quality tiers and two on the higher; the one put aside longest
   * ago is freed to make room. All are freed when a race is loaded, the quality changes or a circuit is taken out.
   */
  _parkWorld(id, old) {
    const P = (this._parked = this._parked || []),
      max = globalThis.__parkMax ?? ({ high: 2, ultra: 2 }[this.gfx.settings.get('quality')] || 1);
    if (!id || !old || !old.scenery || !old.sky || max < 1) {
      if (old && old.sky) Sky.dropKept(old.sky);
      this._retire(old);
      return;
    }
    P.push({ id, st: old });
    while (P.length > max) {
      const e = P.shift();
      Sky.dropKept(e.st.sky);
      this._retire(e.st);
    }
  },
  /** Is circuit `id` put aside, ready to be shown at once? */
  parked(id) {
    return !!(this._parked && this._parked.some((e) => e.id === id));
  },
  /** Free every world that was put aside. */
  _dropParked() {
    for (const e of this._parked || []) {
      Sky.dropKept(e.st.sky);
      this._retire(e.st);
    }
    this._parked = [];
  },
  /** A world that has left the screen: freed a little at a time, starting once the swap has settled. */
  _retire(old) {
    (this._retired = this._retired || []).push({ gen: this.world.freeSteps(old), at: this.realTime + 1.5 });
  },
  _freeStep(all = false) {
    const Q = this._retired;
    if (!Q || !Q.length) return;
    const t0 = performance.now();
    while (Q.length && (all || this.realTime >= Q[0].at)) {
      let r;
      do {
        began();
        r = Q[0].gen.next();
      } while (!r.done && (all || performance.now() - t0 < 1.2));
      if (!r.done) break;
      Q.shift();
    }
  },
  /**
   * The camera while a cup's rounds are being shown behind its menu: there to show the place, not the cars. It rides high and
   * well back from the middle of the pack, swinging slowly from one side of the road to the other, on a wide lens, and
   * never dips into the ground. (The main menu keeps its own cameras, below.)
   */
  _previewCam(dt) {
    const race = this.race,
      cam = this.gfx.camera,
      A = this.attract;
    const car = race.rivals[race.rivals.length >> 1],
      lead = car.v * this.acc;
    const cx = car.px + car.fx * lead,
      cy = car.py + car.fy * lead,
      cz = car.pz + car.fz * lead;
    // which way the pack is heading over the ground, smoothed (so loops and twists do not spin the camera)
    const H = this._pvHead || (this._pvHead = new Vector3(0, 0, 1)),
      hl = Math.hypot(car.fx, car.fz),
      fresh = !this._pvCam;
    if (hl > 0.35) {
      const k = fresh ? 1 : Math.min(1, dt * 0.9);
      H.x += (car.fx / hl - H.x) * k;
      H.z += (car.fz / hl - H.z) * k;
      const n = Math.hypot(H.x, H.z) || 1;
      H.x /= n;
      H.z /= n;
    }
    this._pvSwing = (this._pvSwing || 0) + dt * 0.11;
    const yaw = Math.atan2(-H.x, -H.z) + Math.sin(this._pvSwing) * 1.0,
      dist = 64,
      high = 30;
    const tx = cx + Math.sin(yaw) * dist,
      tz = cz + Math.cos(yaw) * dist;
    let ty = cy + high;
    const sc = this.world.scenery;
    if (sc && sc.groundAt) ty = Math.max(ty, sc.groundAt(tx, tz, -1e9) + 10);
    const k = fresh ? 1 : 1 - Math.exp(-dt * 1.8);
    A.pos.x += (tx - A.pos.x) * k;
    A.pos.y += (ty - A.pos.y) * (fresh ? 1 : 1 - Math.exp(-dt * 1.1));
    A.pos.z += (tz - A.pos.z) * k;
    const v = this._v.set(cx + H.x * 34, cy + 3, cz + H.z * 34);
    if (fresh) A.look.copy(v);
    else A.look.lerp(v, Math.min(1, dt * 4));
    this._pvCam = true;
    cam.up.lerp(this._v2.set(0, 1, 0), Math.min(1, dt * 3)).normalize();
    cam.position.copy(A.pos);
    cam.lookAt(A.look);
    this.gfx.setFov(58, 70);
  },
  /** Menu backdrop: a rotating set of broadcast-style shots of the field. */
  _attractCam(dt) {
    const A = this.attract,
      race = this.race,
      cam = this.gfx.camera,
      t = this.track;
    if (!race.rivals.length) return;
    if (this.ui.placeOpen) return this._previewCam(dt);
    if (this._pvCam) {
      this._pvCam = false;
      A.t = 0;
    } // back from a cup: straight to one of the usual shots
    A.t -= dt;
    const car = race.rivals[A.target % race.rivals.length];
    if (A.t <= 0) {
      A.shot = (A.shot + 1) % 4;
      A.t = 9;
      A.target = (A.target + 3) % race.rivals.length;
      const c = race.rivals[A.target];
      // trackside camera a little ahead of the chosen car
      t.frameAt(c.u + 60 + (A.shot === 2 ? 40 : 0), TF);
      const side = A.shot % 2 ? 1 : -1,
        hw = TF.halfWidth + 6;
      A.pos.set(
        TF.px + TF.rx * side * hw + TF.nx * (4 + A.shot * 3),
        TF.py + TF.ry * side * hw + TF.ny * (4 + A.shot * 3),
        TF.pz + TF.rz * side * hw + TF.nz * (4 + A.shot * 3),
      );
      A.look.set(c.px, c.py + 1, c.pz);
    }
    // Aim at the car where it is *drawn* (physics position carried forward by the leftover
    // fraction of a step), not at its raw 120 Hz position — through a long lens the gap
    // between the two reads as camera shake.
    const lead = car.v * this.acc;
    const v = this._v.set(car.px + car.fx * lead, car.py + car.fy * lead + 1, car.pz + car.fz * lead);
    if (A.shot === 1 || A.shot === 3) {
      // chase / orbit shot
      const ang = this.realTime * 0.25,
        back = A.shot === 1 ? 11 : 16,
        h = A.shot === 1 ? 3.2 : 6;
      this._v2.set(car.fx, car.fy, car.fz).multiplyScalar(-back * Math.cos(ang * (A.shot === 3 ? 1 : 0)));
      this._v3
        .set(car.fy * car.uz - car.fz * car.uy, car.fz * car.ux - car.fx * car.uz, car.fx * car.uy - car.fy * car.ux)
        .multiplyScalar(back * Math.sin(ang * (A.shot === 3 ? 1 : 0)) + (A.shot === 1 ? 2.5 : 0));
      A.pos
        .copy(v)
        .add(this._v2)
        .add(this._v3)
        .addScaledVector(this._v2.set(car.ux, car.uy, car.uz), h);
      cam.up.lerp(this._v2, Math.min(1, dt * 3)).normalize();
    } else cam.up.lerp(this._v2.set(0, 1, 0), Math.min(1, dt * 2)).normalize();
    A.look.lerp(v, Math.min(1, dt * 8));
    cam.position.copy(A.pos);
    cam.lookAt(A.look);
    this.gfx.setFov(A.shot === 0 ? 38 : A.shot === 2 ? 30 : 62, 70);
  },
};
