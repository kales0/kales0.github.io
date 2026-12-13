// Race director: grid, countdown, laps, positions, traffic interactions, ghost.
import { Vehicle } from '../physics/Vehicle.js';
import { Rival, buildPace } from './AI.js';
import { Stunts } from './Stunts.js';
import { TUNE } from '../physics/tuning.js';
import { clamp, wrap } from '../core/math.js';

export const START_U = 62; // sample index of the start / finish line
const GHOST_HZ = 30;

export class Race {
  constructor(track) {
    this.track = track;
    this.pace = buildPace(track);
    this.player = new Vehicle(track);
    this.rivals = [];
    this.stunts = new Stunts(track);
    this.events = []; // {type, ...} consumed by Game each tick
    this.state = 'idle'; // idle | countdown | racing | finished
    this.mode = 'race';
    this.laps = 2;
    this.floor = 1.5; // fall below this height and you are fished out
    this.entrants = [];
    this.ghost = null; // best-lap recording { data: Float32Array, frames }
    this._ghostRec = [];
    this.reset('race', 2, 1, 7);
  }

  reset(mode, laps, difficulty, rivalCount) {
    const t = this.track;
    this.mode = mode;
    this.laps = laps;
    this.difficulty = difficulty;
    this.rivals = [];
    const count = mode === 'race' ? rivalCount : 0;
    for (let i = 0; i < count; i++) this.rivals.push(new Rival(t, this.pace, i, difficulty));
    // grid: two columns, fastest at the front, player at the back
    const slot = (k) => [START_U - 4 - k * 4.5, k % 2 ? 3.3 : -3.3];
    this.rivals.forEach((r, i) => {
      const [u, a] = slot(count - 1 - i);
      r.reset(u, a);
      r.lapStartU = START_U;
    });
    const [pu, pa] = slot(count);
    this.player.reset(pu, pa, 0);
    this.player.boost = 0.5;
    this.player.frozen = false;
    this.stunts.reset();
    this.time = 0;
    this.countdown = 3.999;
    this.state = 'countdown';
    this.goFlash = 0;
    this.lap = 0;
    this.lapTime = 0;
    this.lapTimes = [];
    this.bestLap = Infinity;
    this.lastLap = 0;
    this.spectate = false;
    this.specT = 0;
    this.position = count + 1;
    this.prevPosition = this.position;
    this.wrongWay = 0;
    this.finishTime = 0;
    this.respawnTimer = 0;
    this.respawning = false;
    this.slip = 0;
    this.launchBonus = 0;
    this.revHeld = 0;
    this.sector = -1;
    this.events.length = 0;
    this._ghostRec = [];
    this._ghostT = 0;
    this.ghostPlay = 0;
    this._lapCrossed = false;
    this.others = [...this.rivals, this.player];
    this.finalStandings = null;
  }

  /** Menu backdrop: rivals circulate, spread around the lap. */
  startAttract() {
    this.reset('race', 99, 1, 7);
    this.state = 'attract';
    this.rivals.forEach((r, i) => {
      r.reset(START_U + 40 + i * 9, ((i % 3) - 1) * 3.2);
      r.v = 60;
    });
    this.others = this.rivals;
  }

  get playerProgress() {
    return (this.player.u - START_U) / this.track.count;
  }
  progressOf(e) {
    return (e.u - START_U) / this.track.count;
  }

  emit(type, data) {
    this.events.push({ type, ...data });
  }

  step(dt, input) {
    const t = this.track,
      n = t.count,
      p = this.player;
    if (this.state === 'idle') return;
    if (this.state === 'attract') {
      // menu backdrop: the field races on without us
      t.time += dt;
      for (const r of this.rivals) r.step(dt, this.rivals, 0, false);
      return;
    }

    if (this.state === 'countdown') {
      const before = Math.floor(this.countdown);
      this.countdown -= dt;
      const after = Math.floor(this.countdown);
      if (after !== before && after >= 1) this.emit('count', { n: after });
      // holding throttle just before GO earns a rocket start; too early spins the wheels
      if (input.throttle > 0.5) this.revHeld += dt;
      else this.revHeld = 0;
      if (this.countdown <= 1) {
        this.state = 'racing';
        this.goFlash = 1;
        const perfect = this.revHeld > 0.05 && this.revHeld < 0.9;
        if (perfect) {
          p.turboTimer = 1.6;
          this.emit('stunt', { title: 'ROCKET START', points: 500, tier: 2 });
          this.stunts.score += 500;
        }
        this.emit('go', { perfect });
      }
      p._clearEvents(); // held on the grid
      for (const r of this.rivals) r.step(dt, this.others, 0, true);
      return;
    }

    // (`spectate`: the free camera is up. Everybody drives, the player's car on the autopilot, and nothing is counted: no clock, no
    // laps, no finish, no score. The world's own clock goes on, so that what moves on the track still moves.)
    const live = !this.spectate;
    if (live) this.time += dt;
    else this.specT = (this.specT || 0) + dt;
    t.time = this.time + (this.specT || 0);
    if (this.goFlash > 0) this.goFlash -= dt;

    // ── player ──
    if (this.respawning) {
      this.respawnTimer -= dt;
      if (this.respawnTimer <= 0) {
        p.respawn();
        p.frozen = false;
        this.respawning = false;
        this.emit('respawned', {});
      }
    } else {
      const drive = this.state === 'finished' ? this._autopilot(p) : input;
      p.step(dt, drive);
      if (p.evRoute) this.emit('route', { route: p.evRoute });
      if (p.isLost(this.floor) || (input.resetPressed && this.state === 'racing')) {
        this.respawning = true;
        this.respawnTimer = 0.55;
        p.frozen = true;
        this.emit('lost', {});
      }
    }

    // ── rivals ──
    const pu = p.u;
    for (const r of this.rivals) {
      const gap = (pu - r.u) * t.ds; // + when rival is behind the player
      const rubber = clamp(gap / 420, -1, 1);
      r.step(dt, this.others, rubber, false);
      if (live && !r.finished && (r.u - START_U) / n >= this.laps) {
        r.finished = true;
        r.finishTime = this.time;
      }
    }

    this._traffic(dt);

    // ── stunts & boost economy ──
    if (this.state === 'racing' && live) {
      const gain = this.stunts.step(dt, p, 0);
      if (gain > 0) p.boost = Math.min(1, p.boost + gain);
      if (p.drifting) p.boost = Math.min(1, p.boost + 0.035 * dt);
      if (!p.grounded && p.airTime > 0.4) p.boost = Math.min(1, p.boost + 0.06 * dt);
      for (const f of this.stunts.feed) this.emit('stunt', f);
      this.stunts.feed.length = 0;
    }

    // ── laps ──
    if (this.state === 'racing' && live) {
      this.lapTime += dt;
      const prog = this.playerProgress;
      const lap = Math.floor(prog);
      if (lap > this.lap) {
        this.lastLap = this.lapTime;
        this.lapTimes.push(this.lapTime);
        const best = this.lapTime < this.bestLap;
        if (best) {
          this.bestLap = this.lapTime;
          if (this._ghostRec.length > 30) this.ghost = { data: Float32Array.from(this._ghostRec), frames: this._ghostRec.length / 9 };
        }
        this._ghostRec = [];
        this._ghostT = 0;
        this.ghostPlay = 0;
        this.lap = lap;
        this.lapTime = 0;
        if (lap >= this.laps) {
          this.state = 'finished';
          this.finishTime = this.time;
          this.finalStandings = this.standings();
          this.position = this.finalStandings.findIndex((x) => x.isPlayer) + 1;
          this.emit('finish', { position: this.position, time: this.time });
        } else this.emit('lap', { lap: lap + 1, time: this.lastLap, best, final: lap + 1 === this.laps });
      }
      // time attack is a flying lap: the clock starts at the line
      if (!this._lapCrossed && prog >= 0) {
        this._lapCrossed = true;
        this.ghostPlay = 0;
        this._ghostT = 0;
        this._ghostRec = [];
        if (this.mode === 'timeattack') this.lapTime = 0;
      }
      // ghost recording / playback clock
      this._ghostT += dt;
      this.ghostPlay += dt;
      if (this.lap >= 0 && prog >= 0 && this._ghostT >= 1 / GHOST_HZ) {
        this._ghostT -= 1 / GHOST_HZ;
        this._ghostRec.push(p.px, p.py, p.pz, p.fx, p.fy, p.fz, p.ux, p.uy, p.uz);
      }
      // wrong way
      const along = p.vx * p.tx + p.vy * p.ty + p.vz * p.tz;
      this.wrongWay = along < -6 ? this.wrongWay + dt : 0;
      // district / set-piece announcements
      const f = t.featureAt(wrap(p.u + 45, n));
      if (f && f !== this._announced) {
        this._announced = f;
        this.emit('feature', { name: f.name, kind: f.type });
      }
    }

    // ── positions ──
    let pos = 1;
    for (const r of this.rivals) if (r.u > p.u) pos++;
    if (this.state === 'racing' && live) {
      if (pos < this.position && this.time > 2) this.emit('overtake', { position: pos, lead: pos === 1 });
      this.position = pos;
    }
  }

  /** Sample the ghost pose for the current lap time into out[9]; false if none. */
  ghostPose(out) {
    const g = this.ghost;
    if (!g || this.state !== 'racing' || this.mode !== 'timeattack') return false;
    const ft = this.ghostPlay * GHOST_HZ,
      i = Math.floor(ft),
      k = ft - i;
    if (i + 1 >= g.frames) return false;
    for (let c = 0; c < 9; c++) out[c] = g.data[i * 9 + c] + (g.data[(i + 1) * 9 + c] - g.data[i * 9 + c]) * k;
    return true;
  }

  _autopilot(p) {
    // lap of honour: the car carries on at racing pace, hands off
    const side = p.tx * (p.fy * p.nz - p.fz * p.ny) + p.ty * (p.fz * p.nx - p.fx * p.nz) + p.tz * (p.fx * p.ny - p.fy * p.nx);
    AUTO.steer = clamp(-p.a * 0.06 + side * 2.2, -1, 1);
    AUTO.throttle = 1;
    AUTO.brake = 0;
    AUTO.boost = false;
    AUTO.handbrake = false;
    return AUTO;
  }

  _traffic(dt) {
    const t = this.track,
      n = t.count,
      p = this.player;
    this.slip = Math.max(0, this.slip - dt * 2);
    if (this.respawning) return;
    for (const r of this.rivals) {
      let du = (r.u - p.u) % n;
      if (du > n / 2) du -= n;
      else if (du < -n / 2) du += n;
      const dist = du * t.ds,
        da = r.a - p.a;
      if (Math.abs(dist) > 60 || r.path !== p.path) {
        r._near = false;
        continue;
      }
      const near = p.hs < 1.6;
      if (near && Math.abs(dist) < 4.7 && Math.abs(da) < 2.15) {
        // side-swipe / bump: shove apart, trade a little speed
        const dir = da >= 0 ? 1 : -1;
        const push = (2.15 - Math.abs(da)) * 9 + 3;
        const lx = p._lx,
          ly = p._ly,
          lz = p._lz;
        p.vx -= lx * dir * push * 0.6;
        p.vy -= ly * dir * push * 0.6;
        p.vz -= lz * dir * push * 0.6;
        r.bump += dir * push * 0.5;
        const rel = p.speed - r.v;
        if (Math.abs(dist) > 2.5) {
          const k = clamp(rel * 0.25, -6, 6) * Math.sign(dist);
          if (dist > 0 && rel > 0) {
            p.vx -= p.fx * k;
            p.vy -= p.fy * k;
            p.vz -= p.fz * k;
            r.v += k * 0.8;
          } else if (dist < 0 && rel < 0) {
            r.v = Math.max(10, r.v + k * 0.8);
            p.vx += p.fx * 3;
            p.vy += p.fy * 3;
            p.vz += p.fz * 3;
          }
        }
        if (!r._hit) {
          this.emit('bump', { strength: Math.min(1, Math.abs(rel) * 0.03 + 0.35), side: dir });
          r._hit = 0.4;
        }
      }
      if (r._hit) r._hit = Math.max(0, r._hit - dt);
      // near miss: thread past at speed without touching
      const closing = p.speed - r.v;
      if (near && Math.abs(dist) < 5 && Math.abs(da) >= 2.15 && Math.abs(da) < 3.6 && closing > 9) {
        if (!r._near && !r._hit) {
          r._near = true;
          this.stunts.feed.push({ title: 'NEAR MISS', detail: r.name, points: Math.round(200 * this.stunts.combo), combo: this.stunts.combo, tier: 1 });
          this.stunts.score += Math.round(200 * this.stunts.combo);
          this.stunts.comboTimer = 5.5;
          this.stunts.combo = Math.min(9, this.stunts.combo + 1);
          p.boost = Math.min(1, p.boost + 0.07);
        }
      } else if (Math.abs(dist) > 12) r._near = false;
      // slipstream
      if (dist > 5 && dist < 46 && Math.abs(da) < 2.6 && p.speed > 50 && near) {
        this.slip = Math.min(1, this.slip + dt * 3.5);
        p.boost = Math.min(1, p.boost + 0.05 * dt);
        if (p.speed < TUNE.topSpeed + 9) {
          p.vx += p.fx * 5 * dt;
          p.vy += p.fy * 5 * dt;
          p.vz += p.fz * 5 * dt;
        }
      }
    }
  }

  /** Current running order: [{name, isPlayer, progress, finished, time}] */
  standings() {
    const list = this.rivals.map((r) => ({
      name: r.name,
      isPlayer: false,
      progress: this.progressOf(r),
      finished: r.finished,
      time: r.finishTime,
      index: r.index,
    }));
    list.push({ name: 'YOU', isPlayer: true, progress: this.playerProgress, finished: this.state === 'finished', time: this.finishTime, index: -1 });
    list.sort((a, b) => (a.finished && b.finished ? a.time - b.time : a.finished ? -1 : b.finished ? 1 : b.progress - a.progress));
    // estimate times for cars still running when the player finishes
    const pace = this.track.length / 100;
    for (const e of list) if (!e.finished) e.est = this.time + Math.max(0, this.laps - e.progress) * pace;
    return list;
  }
}
const AUTO = { steer: 0, throttle: 0, brake: 0, handbrake: false, boost: false };
