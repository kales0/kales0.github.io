// The foam cars leave on water: stamped into the water's interaction map once a frame.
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
import { Track, TrackFrame, featureOf } from '../track/Track.js';
import { TRACKS, TRACK_ORDER, CUPS, CUP_POINTS, makeTrack, makeTrackSteps, retireCircuit } from '../track/tracks.js';
import { THEMES, themeFor } from '../world/themes.js';
import { PAINTS } from '../render/CarModel.js';
import { Race, START_U } from './Race.js';
import { buildDistricts, districtAt } from './districts.js';
import { AudioEngine } from '../audio/Audio.js';
import { UI, fmtTime, ord } from '../ui/UI.js';
import { TUNE, DISPLAY_SPEED_SCALE } from '../physics/tuning.js';

import { DT, HASH, TF, themeOf, WARM_ORDER, WARM_WHEN_IDLE, warmWhenIdle, warmId } from './shared.js';

export const Wakes = {
  /** Every car that is on water leaves foam on it: where it is, how wide, how hard (render/Water.js keeps the map). Once a frame. */
  _stampWakes(simDt, inRace, sp, alpha) {
    const gfx = this.gfx,
      race = this.race,
      p = race.player;
    const st = this.world.waterStamps || (this.world.waterStamps = []),
      R = this.race,
      RV = this.world.theme && this.world.theme.look && this.world.theme.look.river;
    if (R && R.player && !RV) R.player.wet = false;
    if (R && RV) {
      // The river is moving, and the wake is made by the water going past the car as much as by the car going through the
      // water: a car standing in the current trails a wake downstream, and one drifting with it leaves almost none. So
      // everything here is worked out against the water, and the foam map itself is carried along at the river's speed.
      const tk = this.track,
        n = tk.count,
        fz0 = RV.flip ? featureOf(tk, RV.flip[0]) : null,
        uFlip = fz0 ? fz0.u0 + (RV.flip[1] || 0) : Infinity,
        wsp = RV.speed || 10;
      const flowAt = (u) => {
        const i = ((Math.floor(u) % n) + n) % n,
          tx = tk.tan[i * 3],
          tz = tk.tan[i * 3 + 2],
          l = Math.hypot(tx, tz) || 1,
          sg = i < uFlip ? -1 : 1;
        return [(tx / l) * sg * wsp, (tz / l) * sg * wsp];
      };
      this.world.waterFlow = R.player && R.player.u !== undefined ? flowAt(R.player.u) : null;
      for (const v of [R.player, ...(R.rivals || [])]) {
        if (!v || v.px === undefined) continue;
        const pa = v.path || tk,
          fl =
            pa && pa.flags
              ? pa.flags[Math.max(0, Math.min(pa.count - 1, Math.floor(v.path && v.path !== tk ? (v.ru ?? v.u) : ((v.u % pa.count) + pa.count) % pa.count)))]
              : 0;
        if (v === R.player) v.wet = !!(fl & 4096) && !((v.airTime || 0) > 0.06); // (for the sound of it: audio/Audio.js)
        if (!(fl & 4096) || (v.airTime || 0) > 0.06) {
          if (v._wk) v._wk.fill(NaN);
          continue;
        }
        const fw = flowAt(v.u || 0),
          sp = v.speed ?? v.v ?? 0,
          fx = v.fx ?? 0,
          fz = v.fz ?? 0,
          vx = fx * sp - fw[0],
          vz = fz * sp - fw[1],
          rel = Math.hypot(vx, vz),
          k = Math.min(1, rel / 100);
        // How hard: a car standing in the current makes a faint wake, one going through the water at speed a white one. And how
        // much is laid down is by the metre of water gone through, not by the frame (it used to be by the frame: the faster the
        // screen, the whiter a parked car's wake and the fainter a moving one's).
        const tq = Math.min(1, Math.max(0, (rel - 8) / 45)),
          S = 0.2 + 0.8 * tq * tq * (3 - 2 * tq),
          gone = rel * simDt;
        const dx = rel > 0.5 ? vx / rel : fx,
          dz = rel > 0.5 ? vz / rel : fz,
          rx = fz,
          rz = -fx,
          sx = dz,
          sz = -dx; // d: the way the car is going through the water; s: across that
        // A line from each tyre, where the rubber meets the water: drawn unbroken from where that water was last frame (it has
        // moved on with the river) to where the wheel is now, spreading and breaking up behind.
        // (all four wheels: standing in the current, each one trails its own thin line downstream; at speed the rears run in the
        // fronts' tracks and it is two lines)
        const me = v === R.player,
          cap = me ? 22 : 10,
          W0 = v._wk || (v._wk = [NaN, 0, NaN, 0, NaN, 0, NaN, 0]),
          Sl = 0.75 + 0.25 * tq,
          fl2 = Math.hypot(fw[0], fw[1]) || 1,
          un = 1; // (stamps are no longer added up: Water.js. A stamp's strength is how white the water is under the wheel, and that is all)      // (un: the foam map scales every stamp by the length of the frame, for things that stamp once a frame. These are weighed by the metre already, and scaled twice they came to nothing on a fast screen: a parked car's wake most of all)
        for (let wi = 0; wi < 4; wi++) {
          const s = wi & 1 ? 1 : -1,
            front = wi > 1;
          if (front && sp > 16) {
            W0[wi * 2] = NaN;
            continue;
          }
          const cx = v.px + rx * s * 0.95 + fx * (front ? 1.45 : -1.25),
            cz = v.pz + rz * s * 0.95 + fz * (front ? 1.45 : -1.25),
            ox = W0[wi * 2] + fw[0] * simDt,
            oz = W0[wi * 2 + 1] + fw[1] * simDt,
            d = Math.hypot(cx - ox, cz - oz);
          if (!(d < 40)) {
            // just put here (the grid, a respawn): the water has been going past this wheel all along, and its wake is already there
            if (sp < 16)
              for (let q = 0; q < 44; q++) {
                const a = q * 0.42;
                st.push(cx + (fw[0] / fl2) * a, cz + (fw[1] / fl2) * a, 0.32 + a * 0.008, Sl * 0.56 * Math.exp(-a / (fl2 * 1.2)));
              }
            W0[wi * 2] = cx;
            W0[wi * 2 + 1] = cz;
            continue;
          }
          const m = d > 0.3 ? Math.min(cap, Math.ceil(d / 0.3)) : 1,
            mv = Math.min(1, tq / 0.25),
            cw = 0.56 + (0.46 - 0.56) * mv * mv * (3 - 2 * mv),
            wgt = Sl * cw; // (cw: a parked car's lines are laid on heavily enough to be seen, since there is so little of them; a moving car's lightly, as lace: its owner liked it that way, which was what a 165 Hz screen made of the old weights: his number, read off the F3 counter)      // (another car's at speed is faint and soon gone: it is in front of you, across the road you are reading)
          for (let i = 1; i <= m; i++) {
            const q = m > 1 ? i / m : 1;
            st.push(m > 1 ? ox + (cx - ox) * q : cx, m > 1 ? oz + (cz - oz) * q : cz, 0.32 + (0.08 + 0.12 * k) * mv, wgt);
          }
          W0[wi * 2] = cx;
          W0[wi * 2 + 1] = cz;
          if (front) continue;
          // and the bow wave: a V off each side of the car, opening behind it down the way the water is going past (only when it is really moving through the water)
          // (laid along the way the car came, a stamp every 0.6 m, so it is the same wave at 20 frames a second as at 165: it used to be one stamp a frame)
          if (tq > 0.05 && me) {
            const nV = Math.max(1, Math.min(10, Math.ceil(gone / 0.6))),
              wV = 0.3 * tq;
            for (let q = 0; q < 6; q++) {
              const b = q * 1.4,
                bx = v.px + sx * s * (1.1 + b * (0.3 - 0.14 * k)) + dx * (1.8 - b),
                bz = v.pz + sz * s * (1.1 + b * (0.3 - 0.14 * k)) + dz * (1.8 - b);
              for (let e = 0; e < nV; e++) {
                const back = (e * gone) / nV;
                st.push(bx - dx * back, bz - dz * back, 0.42 + 0.09 * q, wV * (1 - q * 0.14));
              }
            }
          }
          // …and what it throws up: spray off each rear wheel, a rooster tail when it is really moving
          if (sp > 7 && this.sparks && (me || (this._sprayN = (this._sprayN || 0) + 1) % 3 === 0)) {
            const kk = Math.min(1, sp / 90),
              acc = (v._spr = (v._spr || 0) + (me ? 120 + 420 * kk : 130 * kk) * simDt),
              nn = Math.floor(acc / 2);
            if (nn > 0) {
              v._spr = acc - nn * 2;
              this.sparks.burst(
                Math.min(nn, 9),
                cx,
                (v.py ?? 0) + 0.25,
                cz,
                fx * sp * 0.22 + rx * s * (1.5 + 3 * kk),
                3.2 + 5.5 * kk,
                fz * sp * 0.22 + rz * s * (1.5 + 3 * kk),
                3.2 + 4.4 * kk,
                1.1,
                1.35,
                1.35,
                0.32 + 0.36 * kk,
                0.055 + 0.05 * kk,
                22,
                1.6,
              );
            }
          }
        }
      }
    }
  },
};
