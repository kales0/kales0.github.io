// Rival drivers. They live in track coordinates (u along the lap, a across the road),
// which makes them cheap, robust on every surface, and impossible to lose off a jump.
import { FLAG, TrackFrame, obstacleLat } from '../track/Track.js';
import { TUNE } from '../physics/tuning.js';
import { clamp, wrap, makeRng } from '../core/math.js';

export const RIVAL_NAMES = ['Vega', 'Okonkwo', 'Tanaka', 'Bellweather', 'Zhou', 'Marlowe', 'Santoro'];
const F = new TrackFrame();

/** Per-sample speed targets shared by every rival: corner limits + braking look-ahead. */
export function buildPace(track) {
  const n = track.count,
    pace = new Float32Array(n),
    line = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    if (track.launch[i] > 0) {
      pace[i] = track.launch[i];
      continue;
    }
    const magnet = (track.flags[i] & FLAG.MAGNET) !== 0;
    const k = Math.abs(track.kYaw[i]);
    const ice = (track.flags[i] & FLAG.ICE) !== 0;
    // a route's first and last stretch is a lane on the circuit's own road: the kink in its centre line is not a corner anyone drives
    const lane = track.main !== undefined && ((track.jIn >= 0 && i <= track.jIn) || i >= track.jOut);
    const lim = k > 1e-5 && !lane ? Math.sqrt((magnet ? 95 : ice ? 30 : 54) / k) : 999;
    pace[i] = Math.min(TUNE.boostSpeed, lim);
  }
  // braking pass (two laps so the wrap is consistent)
  for (let pass = 0; pass < 2; pass++)
    for (let i = n - 1; i >= 0; i--) {
      if (track.launch[i] > 0) continue;
      const next = pace[track._ix(i + 1)];
      pace[i] = Math.min(pace[i], Math.sqrt(next * next + 2 * 48 * track.ds));
    }
  // racing line: drift towards the inside of what is coming, heavily smoothed
  const raw = new Float32Array(n);
  for (let i = 0; i < n; i++) raw[i] = clamp(track.kYaw[track._ix(i + 14)] * 420, -1, 1);
  let acc = 0;
  for (let pass = 0; pass < 2; pass++)
    for (let i = 0; i < n; i++) {
      acc += (raw[i] - acc) * 0.035;
      line[i] = acc;
    }
  return (track._pace = { pace, line });
}

export class Rival {
  constructor(track, paceData, index, difficulty) {
    this.track = track;
    track._pace = track._pace || paceData;
    this.path = track; // the circuit, or the route this car has turned on to
    this.ru = 0; // coordinate along that path (u stays the circuit's own)
    this._lapBase = 0;
    this._route = null;
    this._lastW = 0;
    this.index = index;
    this.name = RIVAL_NAMES[index % RIVAL_NAMES.length];
    const rng = makeRng(1000 + index * 77);
    this.rng = rng;
    // spread of talent; difficulty shifts the whole field
    const base = [0.915, 0.955, 0.985][difficulty] ?? 0.955;
    this.skill = base + (index / 6) * 0.05 + rng.range(-0.008, 0.008);
    this.laneBias = rng.range(-0.55, 0.55);
    this.u = 0;
    this.a = 0;
    this.v = 0;
    this.targetA = 0;
    this.boostTimer = 0;
    this.wobble = rng() * 10;
    this.px = 0;
    this.py = 0;
    this.pz = 0;
    this.fx = 0;
    this.fy = 0;
    this.fz = -1;
    this.ux = 0;
    this.uy = 1;
    this.uz = 0;
    this.finished = false;
    this.finishTime = 0;
    this.progress = 0;
    this.latV = 0;
    this.bump = 0;
  }

  reset(u, a) {
    this.path = this.track;
    this.ru = u;
    this._route = null;
    this._lastW = ((u % this.track.count) + this.track.count) % this.track.count;
    this.u = u;
    this.a = a;
    this.targetA = a;
    this.v = 0;
    this.boostTimer = 0;
    this.finished = false;
    this.latV = 0;
    this._pose();
  }

  /**
   * @param others list of {u, a, v} (rivals and player) for traffic awareness
   * @param rubber -1..1: positive when this car is behind the player
   */
  step(dt, others, rubber, frozen) {
    const main = this.track;
    let t = this.path,
      n = t.count;
    if (frozen) {
      this._pose();
      return;
    }
    // routes: decide at the approach, cross where the lane is, come back at the far end
    if (t === main && main.routes.length) {
      const w = ((this.u % n) + n) % n;
      for (const r of main.routes) {
        if (r.ramp && r.ai) {
          // a ramp standing in the road: make for its foot, and from there the car is on the road it leads to
          const e = r.ramp;
          if (this._lastW < e.u0 - 70 && w >= e.u0 - 70) {
            this._ramp = this.rng() < r.ai ? r : null;
            if (this._ramp && r.lat === undefined) {
              const G = this._G || (this._G = new main.constructor.Frame());
              main.locate(r.pos[0], r.pos[1], r.pos[2], r.uA, G);
              r.lat = G.d;
            }
          }
          if (this._ramp === r && w >= e.u0) {
            if (Math.abs(this.a - r.lat) < r.halfWidth[0] - 1) {
              this._lapBase = this.u - w;
              this.path = t = r;
              n = r.count;
              this.ru = r.fromMain(w);
              this.a -= r.lat;
              this.targetA = 0;
            }
            this._ramp = null;
          }
          continue;
        }
        if (!r.entry || !r.ai) continue;
        const e = r.entry;
        if (this._lastW < e.u0 - 40 && w >= e.u0 - 40) this._route = this.rng() < r.ai ? r : null;
        if (this._route === r && w >= e.u0 + (e.u1 - e.u0) * 0.55 && w <= e.u1) {
          const i0 = main._ix(Math.floor(w));
          this._lapBase = this.u - w;
          this.path = t = r;
          n = r.count;
          this.ru = r.fromMain(w);
          this._route = null;
          const hr = r.halfWidth[r._ix(Math.floor(this.ru))];
          // (where it is, not where the side road would like it: clamping it into the side road here moved it sideways in one frame. `_wide` lets it be outside the lines for a moment and brings them in on it instead)
          this.a = this.a - e.side * (main.halfWidth[i0] + hr);
          this._wide = Math.abs(this.a);
          this.targetA = 0;
        }
      }
      this._lastW = w;
    } else if (t !== main && this.ru >= t.count - 2.5) {
      // Back on to the circuit exactly where the car is: the place on the circuit nearest the point it has reached on the side
      // road. (It used to be put at the far end of the join, the side road's last two and a half samples further on, and on a line
      // inside a bend, where the side road is shorter than the road it shadows, that was a jump forward of six or seven metres.)
      const r = t,
        j = Math.min(r.count - 1, Math.max(0, this.ru)),
        q = Math.floor(j) * 3,
        G = this._G || (this._G = new main.constructor.Frame());
      main.locate(r.pos[q] + r.rgt[q] * this.a, r.pos[q + 1] + r.rgt[q + 1] * this.a, r.pos[q + 2] + r.rgt[q + 2] * this.a, r.toMain(j), G);
      this.path = t = main;
      n = main.count;
      const hm = main.halfWidth[main._ix(Math.floor(G.u))] - 1.25,
        near = Math.abs(G.u - r.toMain(j)) < 12 && Number.isFinite(G.d);
      this.u = this._lapBase + (near ? G.u : r.uB);
      this.ru = this.u;
      this.a = near ? G.d : r.exitSide * (hm - 0.25);
      this._wide = Math.abs(this.a);
      this.targetA = clamp(this.a, -hm, hm) * 0.5; // (the same: it joins from where it is, and is steered in, not put in)
      this._lastW = ((this.u % n) + n) % n;
    }
    const i = t._ix(Math.floor(this.ru));
    const pd = t._pace || buildPace(t);
    const launch = t.launch[i];
    const hw = t.halfWidth[i],
      kc = t.kc[i];
    const pipe = hw * kc > 1.0;

    // target speed
    const skill = this.skill * (1 + rubber * 0.045);
    if (this.boostTimer > 0) this.boostTimer -= dt;
    const top = (this.boostTimer > 0 ? TUNE.boostSpeed : (TUNE.topSpeed + 3) * (t.rough || 1)) * skill;
    let target = Math.min(pd.pace[t._ix(i + 2)] * (launch > 0 ? 1 : skill), launch > 0 ? launch : top);
    if (this.finished) target = Math.min(target, 45);
    if (launch > 0) {
      this.v += clamp(launch - this.v, -TUNE.launchAccel * dt, TUNE.launchAccel * dt);
    } else if (this.v < target) {
      const acc =
        this.boostTimer > 0 ? TUNE.boostAccel * 0.8 : TUNE.engineAccel * Math.pow(Math.max(0.02, 1 - this.v / (top + 1)), 0.65) + (this.v < 20 ? 8 : 0);
      this.v = Math.min(target, this.v + acc * dt);
    } else {
      const over = this.v - target;
      // above the cap after a launch: bleed like the player; into a corner: brake
      this.v -= Math.min(over, (target < top - 1 ? 46 : over * TUNE.overspeedBleed + 2) * dt);
    }
    if (t.padAt(this.ru, this.a) >= 0 && !launch) this.boostTimer = TUNE.padTime;

    // lane choice
    const room = pipe ? 6.5 : Math.max(1.5, hw - 1.6);
    let want = clamp((pd.line[i] * 0.55 + this.laneBias * 0.5) * room, -room, room);
    if (t.guide && !Number.isNaN(t.guide[i])) {
      // through an open area: the guide line (the layout's `b.guide`), more or less. Where there are other ways through (the market's alleys) the field shares
      // itself out: the drivers who like the left of the road take the left alley, and so on
      const alt = t.guideAlt && Math.abs(this.laneBias) > 0.27 ? t.guideAlt[this.laneBias > 0 ? 1 : 0] : null;
      if (alt && !Number.isNaN(alt[i])) want = clamp(alt[i] + this.laneBias * 4, -room, room);
      else want = clamp(t.guide[i] + this.laneBias * (t.guideAlt ? 8 : 9), -room, room);
    }
    if (this._ramp) want = this._ramp.lat; // (going for the ramp on to the roofs)
    if (this._route) want = this._route.entry.side * room;
    // things on the road, and holes in it: pick the nearer side and go round
    if (t.obstacles.length || (t === main && main.holes.length)) {
      const time = main.time;
      const dodge = (ou, oa, r, len = 0) => {
        let du = ou - this.ru;
        if (!t.open) {
          du = ((du % n) + n) % n;
          if (du > n / 2) du -= n;
        }
        const d = du * t.ds;
        if (d < -r - 2 - len || d > 30 + this.v * 0.55) return; // (a wall is in the way for as long as it runs)
        const da = want - oa,
          clear = r + 2.4;
        if (Math.abs(da) < clear) {
          const s = (da >= 0 ? 1 : -1) * (Math.abs(oa + (da >= 0 ? 1 : -1) * clear) > room ? -1 : 1);
          want = clamp(oa + s * clear, -room, room);
        }
        if (d < r + 2 && Math.abs(this.a - oa) < r + 1) this.v = Math.min(this.v, 34);
      };
      for (const o of t.obstacles) {
        if (o.sa) {
          // (a wall with a shape: what it is a little way ahead of this car, which is the part to be gone round)
          const f = clamp((this.ru + (14 + this.v * 0.3) / t.ds - o.u) / Math.max(1, o.u1 - o.u), 0, 1) * (o.sa.length - 1),
            i = Math.min(o.sa.length - 2, Math.floor(f));
          dodge(o.u, o.sa[i] + (o.sa[i + 1] - o.sa[i]) * (f - i), o.sr[i] + (o.sr[i + 1] - o.sr[i]) * (f - i), (o.u1 - o.u) * t.ds);
        } else dodge(o.u, obstacleLat(o, time), o.r, o.wall ? (o.u1 - o.u) * t.ds : 0);
      }
      if (t === main) for (const h of main.holes) dodge(h.u, h.a, h.r);
    }
    // traffic: don't sit behind someone slower, don't turn in on someone alongside
    let blockAhead = null,
      bd = 1e9;
    for (const o of others) {
      if (o === this || o.path !== t) continue;
      let du = (o.u - this.u) % n;
      if (du > n / 2) du -= n;
      else if (du < -n / 2) du += n;
      const dist = du * t.ds,
        da = o.a - this.a;
      if (dist > 0.5 && dist < 26 + this.v * 0.25 && Math.abs(da) < 2.7 && o.v < this.v + 3 && dist < bd) {
        bd = dist;
        blockAhead = o;
      }
      if (Math.abs(dist) < 5.5 && Math.abs(da) < 2.4) want = clamp(this.a - Math.sign(da || 1) * 2.6, -room, room);
    }
    if (blockAhead) {
      const side = blockAhead.a > 0 ? -1 : 1;
      want = clamp(blockAhead.a + side * 3.4, -room, room);
      if (bd < 9) this.v = Math.min(this.v, blockAhead.v + 2);
    }
    this.wobble += dt;
    want += Math.sin(this.wobble * 0.7 + this.index) * 0.35;
    this.targetA += (want - this.targetA) * Math.min(1, 2.5 * dt);
    const latTarget = clamp((this.targetA - this.a) * 2.2, -7, 7);
    this.latV += (latTarget - this.latV) * Math.min(1, 6 * dt);
    this.latV += this.bump;
    this.bump = 0;
    this._wide = Math.max(0, (this._wide || 0) - 7 * dt);
    const lim2 = Math.max(pipe ? hw : hw - 1.25, this._wide);
    this.a = clamp(this.a + this.latV * dt, -lim2, lim2);

    this.ru += (this.v * dt) / t.ds;
    this.u = t === main ? this.ru : this._lapBase + t.toMain(Math.min(this.ru, t.count - 1));
    this._pose();
  }

  _pose() {
    const t = this.path;
    t.frameAt(this.ru, F);
    let px = F.px,
      py = F.py,
      pz = F.pz,
      nx = F.nx,
      ny = F.ny,
      nz = F.nz,
      rx = F.rx,
      ry = F.ry,
      rz = F.rz;
    if (F.kc > 1e-4) {
      const rc = 1 / F.kc,
        ph = this.a * F.kc,
        s = Math.sin(ph),
        c = Math.cos(ph);
      px += F.rx * rc * s + F.nx * rc * (1 - c);
      py += F.ry * rc * s + F.ny * rc * (1 - c);
      pz += F.rz * rc * s + F.nz * rc * (1 - c);
      nx = -F.rx * s + F.nx * c;
      ny = -F.ry * s + F.ny * c;
      nz = -F.rz * s + F.nz * c;
      rx = F.rx * c + F.nx * s;
      ry = F.ry * c + F.ny * s;
      rz = F.rz * c + F.nz * s;
    } else {
      px += rx * this.a;
      py += ry * this.a;
      pz += rz * this.a;
    }
    this.px = px;
    this.py = py;
    this.pz = pz;
    // nose leans into lateral movement
    const yaw = clamp(this.latV / Math.max(20, this.v), -0.25, 0.25);
    let fx = F.tx + rx * yaw,
      fy = F.ty + ry * yaw,
      fz = F.tz + rz * yaw;
    const l = 1 / Math.hypot(fx, fy, fz);
    this.fx = fx * l;
    this.fy = fy * l;
    this.fz = fz * l;
    this.ux = nx;
    this.uy = ny;
    this.uz = nz;
  }
}
