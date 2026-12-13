// Arcade vehicle dynamics.
//
// The car is a point riding the track surface. Each step it finds its cross-section on
// the spline, converts to surface coordinates (which handles flat road, banked road,
// half-pipes and full pipes with one code path), applies tyre / engine / gravity forces
// and resolves contact. Free flight is plain ballistics. Scalars only — no allocation.
import { FLAG, TrackFrame, obstacleLat } from '../track/Track.js';
import { TUNE } from './tuning.js';
import { clamp, saturate, lerp } from '../core/math.js';

const F = new TrackFrame(),
  G = new TrackFrame();
const PI = Math.PI;

export class Vehicle {
  constructor(track) {
    this.track = track;
    this.path = track; // the piece of road being driven: the circuit, or one of its routes
    this.pu = 0; // coordinate along that path (u is always the circuit's own, for progress)
    this._lapBase = 0;
    this.inWater = false;
    this.evRoute = null; // the route just turned on to
    // world state
    this.px = 0;
    this.py = 0;
    this.pz = 0;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.fx = 0;
    this.fy = 0;
    this.fz = -1; // heading
    this.ux = 0;
    this.uy = 1;
    this.uz = 0; // smoothed body up (visuals / camera)
    // surface state (refreshed every step)
    this.u = 0; // unwrapped track coordinate — progress is (u - startU)
    this.a = 0; // lateral arc coordinate
    this.hs = 0; // height above the surface
    this.phi = 0; // angle around a pipe (0 on the floor, ±π on the ceiling)
    this.nx = 0;
    this.ny = 1;
    this.nz = 0; // surface normal under the car
    this.tx = 0;
    this.ty = 0;
    this.tz = -1; // track tangent
    this.flags = 0;
    this.kc = 0;
    // dynamics read by other systems
    this.speed = 0; // signed forward speed
    this.slip = 0; // lateral speed (m/s)
    this.grounded = false;
    this.airTime = 0;
    this.groundTime = 0;
    this.steer = 0; // smoothed steering -1..1
    this.throttle = 0;
    this.drifting = false;
    this.driftCharge = 0;
    this.driftDir = 0;
    this.boost = 0.5; // meter 0..1
    this.boosting = false;
    this.padTimer = 0;
    this.turboTimer = 0; // drift mini-turbo
    this.launching = false;
    this.inMagnet = false;
    this.yawRate = 0;
    this.gLat = 0;
    this.gLong = 0; // felt accelerations for camera work
    this.safeU = 0;
    this.frozen = false;
    // one-frame events, consumed by gameplay / audio / fx
    this.evLand = 0; // impact speed
    this.evLandAir = 0; // air time that just ended
    this.evWall = 0; // lateral impact speed
    this.evPad = false;
    this.evTurbo = 0; // mini-turbo level released
    this.evRespawn = false;
    this.evLaunch = false;
    this._coyote = 0;
    this._touching = false;
    this._wasLaunch = false;
  }

  /** Place the car on the road at track coordinate u, lateral a, rolling at `speed`. */
  /** Put the car down at `u` on the circuit — or, given one of its routes, at the place on that route level with `u`. */
  reset(u, a = 0, speed = 0, route = null) {
    const t = this.track;
    this.path = t;
    this.pu = u;
    this.inWater = false;
    if (route) {
      const n = t.count,
        w = ((u % n) + n) % n;
      this.path = route;
      this._lapBase = u - w;
      this.pu = Math.max(0, Math.min(route.count - 2, route.fromMain(w)));
      route.frameAt(this.pu, F);
    } else t.frameAt(u, F);
    this.u = u; // keep unwrapped
    let px = F.px,
      py = F.py,
      pz = F.pz,
      nx = F.nx,
      ny = F.ny,
      nz = F.nz;
    if (F.kc > 1e-4) {
      const rc = 1 / F.kc,
        ph = a / rc,
        s = Math.sin(ph),
        c = Math.cos(ph);
      px += F.rx * rc * s + F.nx * rc * (1 - c);
      py += F.ry * rc * s + F.ny * rc * (1 - c);
      pz += F.rz * rc * s + F.nz * rc * (1 - c);
      nx = -F.rx * s + F.nx * c;
      ny = -F.ry * s + F.ny * c;
      nz = -F.rz * s + F.nz * c;
    } else {
      px += F.rx * a;
      py += F.ry * a;
      pz += F.rz * a;
    }
    this.px = px;
    this.py = py;
    this.pz = pz;
    this.fx = F.tx;
    this.fy = F.ty;
    this.fz = F.tz;
    this.vx = F.tx * speed;
    this.vy = F.ty * speed;
    this.vz = F.tz * speed;
    this.ux = nx;
    this.uy = ny;
    this.uz = nz;
    this.nx = nx;
    this.ny = ny;
    this.nz = nz;
    this.tx = F.tx;
    this.ty = F.ty;
    this.tz = F.tz;
    this.speed = speed;
    this.slip = 0;
    this.steer = 0;
    this.yawRate = 0;
    this.grounded = true;
    this._coyote = 0.1;
    this._touching = true;
    this.airTime = 0;
    this.groundTime = 1;
    this.drifting = false;
    this.driftCharge = 0;
    this.padTimer = 0;
    this.turboTimer = 0;
    this.a = a;
    this.hs = 0;
    this.safeU = u;
    this.flags = F.flags;
    this.kc = F.kc;
    this.gLat = 0;
    this.gLong = 0;
  }

  _clearEvents() {
    this.evLand = 0;
    this.evLandAir = 0;
    this.evWall = 0;
    this.evPad = false;
    this.evTurbo = 0;
    this.evRespawn = false;
    this.evLaunch = false;
    this.evRoute = null;
    this.evFall = null;
  }

  /**
   * Find the car on the road it is following, and change road if it has just driven across the open edge between a lane
   * and the circuit, into a hole with a road under it, or off the end of a route.
   */
  _locate() {
    const main = this.track,
      path = this.path;
    path.locate(this.px, this.py, this.pz, this.pu, F);
    if (path === main) {
      this.pu = this.u = F.u;
      const R = main.routes;
      for (let k = 0; k < R.length; k++) {
        const r = R[k],
          n = main.count,
          w = ((F.u % n) + n) % n;
        let hit = r.entry !== null && w >= r.entry.u0 && w <= r.entry.u1 && F.d * r.entry.side > F.halfWidth && F.h < 5 && F.h > -3.5,
          quiet = false;
        // where a route comes back alongside, its lane is road too: a car that drifts on to it is on the route, and will be handed back
        if (!hit && w >= r.xu0 && w <= r.uB && F.d * r.exitSide > F.halfWidth && F.h < 5 && F.h > -3.5) hit = quiet = true;
        // a ramp standing in the road: driven on to at its foot, where it is no higher than a kerb
        if (!hit && r.ramp !== null && r.ramp !== undefined && w >= r.ramp.u0 && w <= r.ramp.u1 && this.hs < 1.2 && this.hs > -1.5) {
          r.locate(this.px, this.py, this.pz, r.fromMain(w), G);
          if (Math.abs(G.d) < G.halfWidth && G.h < 1.6 && G.h > -1.6 && G.u > 0.5) hit = true;
        }
        if (!hit && r.holes && (this._touching || this.hs < 0.9))
          for (let j = 0; j < r.holes.length; j++) {
            const h = r.holes[j],
              ds = (w - h.u) * main.ds,
              da = F.d - h.a;
            if (ds * ds + da * da < h.r * h.r) {
              hit = true;
              break;
            }
          }
        if (!hit) continue;
        this._lapBase = F.u - w;
        this.path = r;
        r.locate(this.px, this.py, this.pz, r.fromMain(w), F);
        this.pu = F.u;
        this.u = this._lapBase + r.toMain(F.u);
        if (!quiet) this.evRoute = r;
        return;
      }
    } else {
      const ex = path.exit;
      // a road with nothing under its edges but the circuit (the roofs of the market): off the side of it is back on the circuit, in the air
      if (path.fall === true && Math.abs(F.d) > F.halfWidth + 0.5) {
        this.path = main;
        main.locate(this.px, this.py, this.pz, this._lapBase + path.toMain(F.u), F);
        this.pu = this.u = F.u;
        this.evFall = path;
        return;
      }
      const off =
        F.u >= path.count - 1.6 || (F.u >= ex.j0 && F.d * ex.side > F.halfWidth) || (path.entry !== null && F.u <= path.jIn && F.d * -path.side > F.halfWidth);
      if (off) {
        this.path = main;
        main.locate(this.px, this.py, this.pz, this._lapBase + path.toMain(F.u), F);
        this.pu = this.u = F.u;
      } else {
        this.pu = F.u;
        this.u = this._lapBase + path.toMain(F.u);
      }
    }
  }

  /** Converts the located frame into surface coords; returns true when laterally on the road. */
  _surface() {
    const d = F.d,
      h = F.h;
    this.kc = F.kc;
    this.flags = F.flags;
    this.tx = F.tx;
    this.ty = F.ty;
    this.tz = F.tz;
    if (F.kc > 1e-4) {
      const rc = 1 / F.kc,
        cy = rc - h;
      const rho = Math.hypot(d, cy) || 1e-6;
      const s = d / rho,
        c = cy / rho;
      this.phi = Math.atan2(d, cy);
      this.a = this.phi * rc;
      this.hs = rc - rho;
      this.nx = -F.rx * s + F.nx * c;
      this.ny = -F.ry * s + F.ny * c;
      this.nz = -F.rz * s + F.nz * c;
      this._lx = F.rx * c + F.nx * s;
      this._ly = F.ry * c + F.ny * s;
      this._lz = F.rz * c + F.nz * s;
      this._full = F.halfWidth * F.kc > PI - 0.06;
    } else {
      this.phi = 0;
      this.a = d;
      this.hs = h;
      this.nx = F.nx;
      this.ny = F.ny;
      this.nz = F.nz;
      this._lx = F.rx;
      this._ly = F.ry;
      this._lz = F.rz;
      this._full = false;
    }
    this._hw = F.halfWidth;
    return this._full || Math.abs(this.a) <= F.halfWidth + 0.4;
  }

  step(dt, input) {
    this._clearEvents();
    if (this.frozen) return;
    const T = TUNE,
      track = this.track;

    // ── 1. where are we? ──────────────────────────────────────────────────
    this._locate();
    let onRoad = this._surface();
    const hasSurface = (F.flags & FLAG.SURFACE) !== 0;
    const magnet = (F.flags & FLAG.MAGNET) !== 0 && hasSurface && onRoad && this.hs < T.magnetRange && this.hs > -3.5;
    this.inMagnet = magnet;
    const launch = (F.flags & FLAG.LAUNCH) !== 0 ? F.launch : 0;
    // Tyre forces need road under the car: coyote time smooths crests, never open gaps.
    const contact = this._touching || (this._coyote > 0 && hasSurface && onRoad);
    let nx = this.nx,
      ny = this.ny,
      nz = this.nz;

    // steering input smoothing
    const st = clamp(input.steer, -1, 1);
    const sr = Math.abs(st) > Math.abs(this.steer) || st * this.steer < 0 ? T.steerInSpeed : T.steerOutSpeed;
    this.steer += clamp(st - this.steer, -sr * dt, sr * dt);
    this.throttle = input.throttle;

    // ── 2. boost bookkeeping ──────────────────────────────────────────────
    if (this.padTimer > 0) this.padTimer -= dt;
    if (this.turboTimer > 0) this.turboTimer -= dt;
    let boosting = this.padTimer > 0 || this.turboTimer > 0;
    if (input.boost && this.boost > 0 && !launch) {
      boosting = true;
      this.boost = Math.max(0, this.boost - T.boostDrain * dt);
    }
    this.boosting = boosting;

    const v0x = this.vx,
      v0y = this.vy,
      v0z = this.vz;

    // ── 3. forces ─────────────────────────────────────────────────────────
    let fx = this.fx,
      fy = this.fy,
      fz = this.fz;
    if (contact) {
      // heading lives in the tangent plane of the surface
      let dot = fx * nx + fy * ny + fz * nz;
      fx -= nx * dot;
      fy -= ny * dot;
      fz -= nz * dot;
      let l = 1 / (Math.hypot(fx, fy, fz) || 1);
      fx *= l;
      fy *= l;
      fz *= l;
      let rx = fy * nz - fz * ny,
        ry = fz * nx - fx * nz,
        rz = fx * ny - fy * nx;

      let vf = this.vx * fx + this.vy * fy + this.vz * fz;
      const vn = this.vx * nx + this.vy * ny + this.vz * nz;
      const spd = Math.abs(vf);

      // drift state
      const wantDrift = input.handbrake && spd > 22 && !launch;
      if (wantDrift && !this.drifting && Math.abs(this.steer) > 0.15) {
        this.drifting = true;
        this.driftDir = Math.sign(this.steer);
        this.driftCharge = 0;
      }
      if (this.drifting) {
        if (!wantDrift) {
          const lvl = this.driftCharge >= 1 ? 3 : this.driftCharge >= 0.6 ? 2 : this.driftCharge >= 0.25 ? 1 : 0;
          if (lvl) {
            this.turboTimer = 0.45 + 0.4 * lvl;
            this.evTurbo = lvl;
            this.boost = Math.min(1, this.boost + 0.06 * lvl);
          }
          this.drifting = false;
          this.driftCharge = 0;
        } else {
          this.driftCharge = Math.min(1, this.driftCharge + (dt / T.driftChargeTime) * saturate(Math.abs(this.slip) / 6 + 0.35));
        }
      }

      // steering
      const vNorm = saturate(spd / T.boostSpeed);
      let yawMax = lerp(T.steerRateLow, T.steerRateHigh, vNorm) * saturate(spd / 9);
      if (this.drifting) yawMax *= T.driftSteerScale;
      if (launch) yawMax *= 0.3;
      let yaw = this.steer * yawMax * (vf < -0.5 ? -1 : 1);
      if (this.drifting) yaw += this.driftDir * yawMax * 0.25;
      if (launch) {
        // launchers square the car up so every jump leaves the lip true
        const side = F.tx * rx + F.ty * ry + F.tz * rz;
        yaw += clamp(side * 5, -1.2, 1.2);
      }
      this.yawRate = yaw;
      const ang = yaw * dt,
        ca = Math.cos(ang),
        sa = Math.sin(ang);
      const nfx = fx * ca + rx * sa,
        nfy = fy * ca + ry * sa,
        nfz = fz * ca + rz * sa;
      fx = nfx;
      fy = nfy;
      fz = nfz;
      rx = fy * nz - fz * ny;
      ry = fz * nx - fx * nz;
      rz = fx * ny - fy * nx;

      // tyres: rotate velocity towards the heading, limited by available grip
      vf = this.vx * fx + this.vy * fy + this.vz * fz;
      let vl = this.vx * rx + this.vy * ry + this.vz * rz;
      const plane = Math.hypot(vf, vl);
      if (plane > 0.5) {
        const slipAng = Math.atan2(vl, Math.abs(vf));
        let grip = T.grip,
          aLat = T.latAccel;
        if (this.drifting) {
          grip = T.driftGrip;
          aLat = T.driftLatAccel;
        }
        if (magnet) {
          aLat *= T.magnetGripScale;
        }
        if (launch) {
          grip *= 2;
          aLat *= 3;
        } else if ((F.flags & FLAG.ICE) !== 0) {
          grip *= T.iceGrip;
          aLat *= T.iceLatAccel;
        }
        const maxTurn = (aLat / Math.max(plane, 12)) * dt;
        const turn = clamp(slipAng * Math.min(1, grip * dt), -maxTurn, maxTurn);
        const na = slipAng - turn;
        const scrub = 1 - T.scrub * Math.abs(Math.sin(na)) * dt * (this.drifting ? 0.35 : 1);
        const sgn = vf < 0 ? -1 : 1;
        vf = Math.cos(na) * plane * scrub * sgn;
        vl = Math.sin(na) * plane * scrub;
      } else {
        vl *= Math.max(0, 1 - 10 * dt);
      }

      // engine, brakes, drag
      const wet = (F.flags & FLAG.WATER) !== 0;
      this.inWater = wet;
      // rough ground (a route may be all of it) holds a car back unless it is boosting; water holds it back a little regardless
      const top = (boosting ? T.boostSpeed : T.topSpeed * (this.path.rough || 1)) * (wet ? 0.9 : 1);
      if (launch) {
        vf += clamp(launch - vf, -T.launchAccel * dt, T.launchAccel * dt);
      } else {
        if (boosting) {
          if (vf < top) vf += T.boostAccel * (1 - (0.6 * vf) / top) * dt;
        } else if (input.throttle > 0 && vf < top) {
          vf += input.throttle * T.engineAccel * Math.pow(Math.max(0, 1 - vf / top), 0.65) * dt + (vf < 20 ? 8 * dt * input.throttle : 0);
        }
        if (vf > top) vf -= (vf - top) * T.overspeedBleed * dt;
        if (input.brake > 0) {
          if (vf > 0.5) vf = Math.max(0, vf - input.brake * T.brake * dt);
          else if (vf > -T.reverseSpeed) vf -= input.brake * 14 * dt;
        }
        if (input.throttle <= 0 && input.brake <= 0 && !boosting) {
          const dv = (T.rolling + Math.abs(vf) * T.coastDrag) * dt;
          vf = Math.abs(vf) <= dv ? 0 : vf - Math.sign(vf) * dv;
        }
      }

      this.vx = fx * vf + rx * vl + nx * vn;
      this.vy = fy * vf + ry * vl + ny * vn;
      this.vz = fz * vf + rz * vl + nz * vn;
      this.speed = vf;
      this.slip = vl;

      // pads
      if (!launch && this.path.padAt(this.pu, this.a) >= 0) {
        if (this.padTimer <= 0.2) {
          this.evPad = true;
          const k = Math.min(T.padKick, Math.max(0, T.boostSpeed - vf));
          this.vx += fx * k;
          this.vy += fy * k;
          this.vz += fz * k;
        }
        this.padTimer = T.padTime;
      }
    } else {
      // free flight: a little authority so the player can line up the landing
      this.yawRate = this.steer * T.airSteer;
      const ang = this.yawRate * dt,
        ca = Math.cos(ang),
        sa = Math.sin(ang);
      // yaw about world-ish up taken from the smoothed body up
      const ux = this.ux,
        uy = this.uy,
        uz = this.uz;
      let rx = fy * uz - fz * uy,
        ry = fz * ux - fx * uz,
        rz = fx * uy - fy * ux;
      const rl = 1 / (Math.hypot(rx, ry, rz) || 1);
      rx *= rl;
      ry *= rl;
      rz *= rl;
      fx = fx * ca + rx * sa;
      fy = fy * ca + ry * sa;
      fz = fz * ca + rz * sa;
      const k = this.steer * T.airStrafe * dt;
      this.vx += rx * k;
      this.vy += ry * k;
      this.vz += rz * k;
      // nose follows the arc
      const sp = Math.hypot(this.vx, this.vy, this.vz);
      if (sp > 10) {
        const b = Math.min(1, 2.2 * dt);
        fx += (this.vx / sp - fx) * b;
        fy += (this.vy / sp - fy) * b;
        fz += (this.vz / sp - fz) * b;
      }
      const l = 1 / (Math.hypot(fx, fy, fz) || 1);
      fx *= l;
      fy *= l;
      fz *= l;
      this.speed = this.vx * fx + this.vy * fy + this.vz * fz;
      this.slip = 0;
      this.drifting = false;
    }
    this.fx = fx;
    this.fy = fy;
    this.fz = fz;

    // gravity
    if (magnet) {
      if (!this._touching) {
        // riding the road needs no pull (contact snaps); hovering does
        const g = T.magnetGravity;
        this.vx -= nx * g * dt;
        this.vy -= ny * g * dt;
        this.vz -= nz * g * dt;
      }
      if (!launch) {
        // a share of real gravity still acts along the road, so climbs bite and dives rush
        const k = -T.gravity * T.magnetSlope * dt;
        this.vx += -nx * ny * k;
        this.vy += (1 - ny * ny) * k;
        this.vz += -nz * ny * k;
      }
    } else {
      this.vy -= T.gravity * dt;
    }

    // ── 4. integrate ──────────────────────────────────────────────────────
    this.px += this.vx * dt;
    this.py += this.vy * dt;
    this.pz += this.vz * dt;

    // ── 5. contact ────────────────────────────────────────────────────────
    this._locate();
    onRoad = this._surface();
    nx = this.nx;
    ny = this.ny;
    nz = this.nz;
    const surf = (F.flags & FLAG.SURFACE) !== 0 && onRoad;
    const mag2 = (F.flags & FLAG.MAGNET) !== 0;
    let touching = false;
    if (surf && this.hs <= 0 && this.hs > -3.5) {
      this.px -= nx * this.hs;
      this.py -= ny * this.hs;
      this.pz -= nz * this.hs;
      const vn = this.vx * nx + this.vy * ny + this.vz * nz;
      if (vn < 0) {
        if (this.airTime > 0.25) {
          this.evLand = -vn;
          this.evLandAir = this.airTime;
        }
        this.vx -= nx * vn;
        this.vy -= ny * vn;
        this.vz -= nz * vn;
      }
      this.hs = 0;
      touching = true;
    } else if (surf && mag2 && this._coyote > 0 && this.hs > 0 && this.hs < T.magnetSnap) {
      this.px -= nx * this.hs;
      this.py -= ny * this.hs;
      this.pz -= nz * this.hs;
      const vn = this.vx * nx + this.vy * ny + this.vz * nz;
      this.vx -= nx * vn;
      this.vy -= ny * vn;
      this.vz -= nz * vn;
      this.hs = 0;
      touching = true;
    }

    // rails
    if ((F.flags & FLAG.RAIL) !== 0 && !this._full && this.hs < 3.6 && this.hs > -3.5) {
      const lim = this._hw - T.carHalfWidth;
      if (Math.abs(this.a) > lim && Math.abs(this.a) < this._hw + 3 && (F.flags & (this.a > 0 ? FLAG.OPEN_R : FLAG.OPEN_L)) === 0) {
        const side = this.a > 0 ? 1 : -1,
          over = Math.abs(this.a) - lim;
        const lx = this._lx,
          ly = this._ly,
          lz = this._lz;
        this.px -= lx * side * over;
        this.py -= ly * side * over;
        this.pz -= lz * side * over;
        const vlat = (this.vx * lx + this.vy * ly + this.vz * lz) * side;
        if (vlat > 0) {
          const k = vlat * (1 + T.railBounce) * side;
          this.vx -= lx * k;
          this.vy -= ly * k;
          this.vz -= lz * k;
          if (vlat > 1.5) this.evWall = vlat;
          const keep = 1 - Math.min(0.25, vlat * 0.006);
          this.vx *= keep;
          this.vy *= keep;
          this.vz *= keep;
          // steer the nose back along the road
          const al = Math.min(1, vlat * 0.02 + 2 * dt);
          this.fx += (F.tx - this.fx) * al;
          this.fy += (F.ty - this.fy) * al;
          this.fz += (F.tz - this.fz) * al;
          const l = 1 / (Math.hypot(this.fx, this.fy, this.fz) || 1);
          this.fx *= l;
          this.fy *= l;
          this.fz *= l;
        }
        this.a = lim * side;
      }
    }

    // things standing on the road: a circle each, in the road's own (along, across) coordinates
    const obs = this.path.obstacles;
    if (obs.length && this.hs < 3 && this.hs > -3.5) {
      const P = this.path,
        time = this.track.time;
      for (let k = 0; k < obs.length; k++) {
        const o = obs[k];
        let du = this.pu - o.u;
        if (!P.open) {
          const n = P.count;
          du = ((du % n) + n) % n;
          if (du > n / 2) du -= n;
        }
        let along = du * P.ds,
          wa = o.a,
          wr = o.r;
        if (o.wall === true) {
          // a wall along the road: beside it, it is a rail (the car is put back outside it and keeps what speed it has along it);
          // past either end, it is the round thing its end is
          const L = (o.u1 - o.u) * P.ds;
          if (along > L + o.rm + 3 || along < -o.rm - 3) continue;
          if (o.sa !== null) {
            // (a wall with a shape: where its middle is and how thick it is HERE; past either end, what it is at that end)
            const f = Math.max(0, Math.min(1, along / L)) * (o.sa.length - 1),
              i = Math.min(o.sa.length - 2, Math.floor(f)),
              k = f - i;
            wa = o.sa[i] + (o.sa[i + 1] - o.sa[i]) * k;
            wr = o.sr[i] + (o.sr[i + 1] - o.sr[i]) * k;
          }
          if (along >= 0 && along <= L) {
            const da = this.a - wa,
              min = wr + T.carHalfWidth;
            if (Math.abs(da) >= min) continue;
            const sg = da >= 0 ? 1 : -1,
              over = min - Math.abs(da),
              lx = this._lx,
              ly = this._ly,
              lz = this._lz;
            this.px += lx * sg * over;
            this.py += ly * sg * over;
            this.pz += lz * sg * over;
            const vin = -(this.vx * lx + this.vy * ly + this.vz * lz) * sg;
            if (vin > 0) {
              const k = vin * (1 + T.railBounce) * sg;
              this.vx += lx * k;
              this.vy += ly * k;
              this.vz += lz * k;
              if (vin > 1.5) this.evWall = Math.max(this.evWall, vin);
              const keep = 1 - Math.min(0.25, vin * 0.006);
              this.vx *= keep;
              this.vy *= keep;
              this.vz *= keep;
              const al = Math.min(1, vin * 0.02 + 2 * dt);
              this.fx += (F.tx - this.fx) * al;
              this.fy += (F.ty - this.fy) * al;
              this.fz += (F.tz - this.fz) * al;
              const l = 1 / (Math.hypot(this.fx, this.fy, this.fz) || 1);
              this.fx *= l;
              this.fy *= l;
              this.fz *= l;
            }
            continue;
          }
          if (along > L) along -= L;
        } else if (along > o.r + 3 || along < -o.r - 3) continue;
        const oa = o.wall === true ? wa : obstacleLat(o, time);
        const da = this.a - oa,
          dist = Math.hypot(along, da),
          min = wr + T.carHalfWidth;
        if (dist >= min) continue;
        // The car is shouldered round the thing, not bounced back up the road: it goes past on whichever side it was nearer,
        // and pays for it in speed, more the squarer the hit.
        const sg = da >= 0 ? 1 : -1,
          over = Math.sqrt(Math.max(0, min * min - along * along)) - Math.abs(da),
          square = 1 - Math.abs(da) / min;
        this.px += this._lx * sg * over;
        this.py += this._ly * sg * over;
        this.pz += this._lz * sg * over;
        const vl = (this.vx * this._lx + this.vy * this._ly + this.vz * this._lz) * sg;
        if (vl < 6) {
          const kick = 6 - vl;
          this.vx += this._lx * sg * kick;
          this.vy += this._ly * sg * kick;
          this.vz += this._lz * sg * kick;
        }
        if (!o._hit || time - o._hit > 0.4 || o._who !== this) {
          const keep = 0.86 - 0.3 * square,
            sp = Math.hypot(this.vx, this.vy, this.vz);
          this.vx *= keep;
          this.vy *= keep;
          this.vz *= keep;
          this.evWall = Math.max(this.evWall, 4 + sp * 0.12 * square);
        }
        o._hit = time;
        o._who = this;
      }
    }

    // ── 6. state ──────────────────────────────────────────────────────────
    this._touching = touching;
    if (touching) {
      this._coyote = 0.07;
      this.airTime = 0;
      this.groundTime += dt;
      if ((F.flags & FLAG.NORESPAWN) === 0 && this.speed > 15) this.safeU = this.u;
    } else {
      this._coyote -= dt;
      if (!surf) this._coyote = 0;
      if (this._coyote <= 0) {
        this.airTime += dt;
        this.groundTime = 0;
      }
    }
    this.grounded = this._coyote > 0;
    const nowLaunch = launch > 0 && this.grounded;
    if (this._wasLaunch && !this.grounded && (F.flags & FLAG.SURFACE) === 0) this.evLaunch = true;
    this._wasLaunch = nowLaunch;
    this.launching = nowLaunch;

    // body up: follow the road on the ground, ease back towards it in the air
    const k = this.grounded ? Math.min(1, 14 * dt) : Math.min(1, 1.6 * dt);
    let tx = nx,
      ty = ny,
      tz = nz;
    if (!this.grounded) {
      tx = F.nx;
      ty = F.ny;
      tz = F.nz;
    }
    this.ux += (tx - this.ux) * k;
    this.uy += (ty - this.uy) * k;
    this.uz += (tz - this.uz) * k;
    const ul = 1 / (Math.hypot(this.ux, this.uy, this.uz) || 1);
    this.ux *= ul;
    this.uy *= ul;
    this.uz *= ul;

    // felt accelerations (camera, audio, rumble)
    const ax = (this.vx - v0x) / dt,
      ay = (this.vy - v0y) / dt,
      az = (this.vz - v0z) / dt;
    const rx = this.fy * this.uz - this.fz * this.uy,
      ry = this.fz * this.ux - this.fx * this.uz,
      rz = this.fx * this.uy - this.fy * this.ux;
    const kk = Math.min(1, 8 * dt);
    this.gLat += (ax * rx + ay * ry + az * rz - this.gLat) * kk;
    this.gLong += (ax * this.fx + ay * this.fy + az * this.fz - this.gLong) * kk;
  }

  /** True when the car has left the course and should be put back. */
  isLost(seaLevel = 4) {
    if (this.py < seaLevel && !this.path.under) return true;
    if (this.airTime > 1.2 && (this.hs < -45 || Math.abs(this.a) > 160)) return true;
    return this.airTime > 9;
  }

  respawn() {
    const t = this.track,
      n = t.count;
    let u = Math.floor(this.safeU) - 8;
    for (let k = 0; k < 400 && t.flags[((u % n) + n) % n] & FLAG.NORESPAWN; k++) u -= 1;
    this.reset(u, 0, 58);
    this.evRespawn = true;
  }
}
