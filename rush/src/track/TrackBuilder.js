// Track authoring DSL.
//
// A "turtle" walks through space laying down a dense centre-line with an up-hint and
// per-point attributes. Designers compose circuits out of high level pieces (turns,
// loops, corkscrews, jumps) and the builder guarantees smooth curvature easing.
// Track.js turns the result into the runtime representation.
import { Vector3, Quaternion } from 'three';
import { DEG, TAU, smoothstep, lerp } from '../core/math.js';

export const FLAG = {
  SURFACE: 1, // drivable road exists here (cleared over jump gaps)
  MAGNET: 2, // gravity follows the road normal (loops, corkscrews, wall rides)
  RAIL: 4, // guard rails present
  BOOST: 8, // boost pad
  NORESPAWN: 16, // never respawn the player here (jump run-ups, gaps)
  GATES: 32, // dressed with rib gates (speed tunnel)
  WIDE: 64, // landing zone
  LAUNCH: 128, // launcher: cars are driven to an exact speed so jumps are deterministic
  ICE: 256, // slick surface: much less grip, long slides
  WATER: 512, // submerged: a little slower
  OPEN_R: 1024, // no rail on the right: another lane joins or leaves here
  OPEN_L: 2048, // …or on the left
  RIVER: 4096, // the surface is river water, not road: drawn as water, no kerbs; no rails either where it lies flat
};

const X = new Vector3(1, 0, 0),
  Y = new Vector3(0, 1, 0),
  Z = new Vector3(0, 0, 1);
const qTmp = new Quaternion();

/** Rate profile with unit integral over t∈[0,1]; trapezoid with eased shoulders. */
function trapezoid(t, r) {
  const k = 1 / (1 - r);
  if (t < r) return k * (t / r);
  if (t > 1 - r) return k * ((1 - t) / r);
  return k;
}
/** Bell: 0 at ends, plateau in the middle. Used for banking in and out of a turn. */
function plateau(t, r) {
  if (t < r) return smoothstep(t / r);
  if (t > 1 - r) return smoothstep((1 - t) / r);
  return 1;
}

export class TrackBuilder {
  constructor({ step = 1, halfWidth = 9 } = {}) {
    this.step = step;
    this.pos = new Vector3();
    this.q = new Quaternion();
    this.bank = 0;
    this.halfWidth = halfWidth; // half arc-length of the road cross-section
    this.baseHalfWidth = halfWidth;
    this.kc = 0; // cross-section curvature (0 flat, 1/r for pipes)
    this.points = []; // { p, u, hw, kc, launch, flags }
    this.features = []; // { type, name, i0, i1 }
    this.pads = []; // { i0, i1, a0, a1 } boost pads in dense-index / lateral coords
    this.flexDirs = {}; // name -> Vector3 direction of the flexible straight
    this.marks = {}; // name -> dense index: where routes leave and rejoin, where set pieces go
    this.obstacles = []; // { i, a, r, kind, amp, period, phase } things standing (or sliding) on the road
    this.guides = []; // the line to drive through an open area: one list of { i, a } waypoints for each `guide()` call
    this.guidesAlt = []; // more lines through an open area, beside the guide: [left, right]
    this.holes = []; // { i, a, r, route } gaps in the surface that drop on to a route underneath
    this.length = 0;
  }

  get fwd() {
    return new Vector3(0, 0, -1).applyQuaternion(this.q);
  }
  get up() {
    return new Vector3(0, 1, 0).applyQuaternion(this.q);
  }
  get right() {
    return new Vector3(1, 0, 0).applyQuaternion(this.q);
  }

  start(x, y, z, yawDeg = 0) {
    this.pos.set(x, y, z);
    this.q.setFromAxisAngle(Y, -yawDeg * DEG);
    this.startPos = this.pos.clone();
    this.startQ = this.q.clone();
    this._push(FLAG.SURFACE | FLAG.RAIL);
    return this;
  }

  _push(flags, launch = 0) {
    const f = this.fwd,
      u = this.up,
      r = this.right;
    const up = u.multiplyScalar(Math.cos(this.bank)).addScaledVector(r, Math.sin(this.bank));
    // keep the hint exactly perpendicular to travel
    up.addScaledVector(f, -up.dot(f)).normalize();
    this.points.push({ p: this.pos.clone(), u: up, hw: this.halfWidth, kc: this.kc, launch, flags });
  }

  /**
   * Core primitive. Angles in degrees, distances in metres.
   *  yaw    +right/-left, about world up (keeps climbs clean on helices)
   *  pitch  +nose up, about the local right axis
   *  roll   permanent change in bank (corkscrews)
   *  bank   temporary bank that eases in and back out (turns)
   *  shift / lift  lateral / vertical offset eased across the segment
   */
  seg(len, o = {}) {
    const {
      yaw = 0,
      pitch = 0,
      roll = 0,
      bank = 0,
      shift = 0,
      lift = 0,
      profile = 'trap',
      ease = 0.25,
      bankEase = 0.3,
      hw = null,
      kc = null,
      launch = 0,
      magnet = false,
      boost = false,
      rail = true,
      surface = true,
      gates = false,
      noRespawn = false,
      wide = false,
      feature = null,
      name = null,
      bumps = null,
      snake = null,
      sway = null,
      ice = false,
      water = false,
      river = false,
      openR = false,
      openL = false,
    } = o;
    const n = Math.max(1, Math.round(len / this.step));
    const ds = len / n;
    let flags = 0;
    if (surface) flags |= FLAG.SURFACE;
    if (surface && rail) flags |= FLAG.RAIL;
    if (magnet) flags |= FLAG.MAGNET;
    if (boost) flags |= FLAG.BOOST;
    if (gates) flags |= FLAG.GATES;
    if (noRespawn || !surface) flags |= FLAG.NORESPAWN;
    if (wide) flags |= FLAG.WIDE;
    if (ice && surface) flags |= FLAG.ICE;
    if (water) flags |= FLAG.WATER;
    if (river && surface) flags |= FLAG.RIVER;
    if (openR) flags |= FLAG.OPEN_R;
    if (openL) flags |= FLAG.OPEN_L;
    if (launch) flags |= FLAG.LAUNCH | FLAG.NORESPAWN;
    if (boost) this.pads.push({ i0: this.points.length - 1, i1: this.points.length - 1 + n, a0: -this.halfWidth * 0.62, a1: this.halfWidth * 0.62 });

    const i0 = this.points.length - 1;
    const bank0 = this.bank,
      hw0 = this.halfWidth,
      kc0 = this.kc;
    let sPrev = 0,
      bumpPrev = 0,
      snakePrev = 0;
    const win = (t) => smoothstep(t * 5) * smoothstep((1 - t) * 5);
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        tm = (i - 0.5) / n;
      let w;
      if (profile === 'bell') w = 1 - Math.cos(TAU * tm);
      else if (profile === 'linear') w = 1;
      else w = trapezoid(tm, ease);
      const dy = (yaw * DEG * w) / n,
        dp = (pitch * DEG * w) / n;
      if (dy) this.q.premultiply(qTmp.setFromAxisAngle(Y, -dy));
      if (dp) this.q.multiply(qTmp.setFromAxisAngle(X, dp));
      this.q.normalize();
      this.pos.addScaledVector(this.fwd, ds);
      const s = smoothstep(t),
        dS = s - sPrev;
      sPrev = s;
      if (shift) this.pos.addScaledVector(this.right, shift * dS);
      if (lift) this.pos.y += lift * dS;
      let extraBank = 0;
      if (bumps) {
        // rollers: whole humps, so the piece ends level
        const b = bumps[1] * 0.5 * (1 - Math.cos(TAU * bumps[0] * t));
        this.pos.y += b - bumpPrev;
        bumpPrev = b;
      }
      if (snake) {
        // lateral esses, banked into each swing
        const sn = Math.sin(TAU * snake[0] * t) * win(t),
          x = snake[1] * sn;
        this.pos.addScaledVector(this.right, x - snakePrev);
        snakePrev = x;
        extraBank -= snake[2] * DEG * sn;
      }
      if (sway) extraBank += sway[1] * DEG * Math.sin(TAU * sway[0] * t) * win(t);
      this.bank = bank0 + roll * DEG * s + bank * DEG * plateau(t, bankEase) + extraBank;
      if (hw !== null) this.halfWidth = lerp(hw0, hw, smoothstep(t));
      if (kc !== null) this.kc = lerp(kc0, kc, smoothstep(t));
      this._push(flags, launch);
    }
    this.bank = bank0 + roll * DEG;
    // collapse whole turns so later banking maths stays small
    if (Math.abs(this.bank) > 1e-6 && Math.abs(Math.sin(this.bank)) < 1e-9 && Math.cos(this.bank) > 0) this.bank = 0;
    this.length += len;
    if (feature) this.features.push({ type: feature, name: name || feature, i0, i1: this.points.length - 1 });
    return this;
  }

  // ---- High level pieces -------------------------------------------------
  straight(len, o = {}) {
    if (o.flex) this.flexDirs[o.flex] = this.fwd;
    return this.seg(len, o);
  }
  /** Vertical flex: a level stretch that may be raised or lowered to close the circuit. */
  flexLift(len, name, lift, o = {}) {
    this.flexDirs[name] = new Vector3(0, 1, 0);
    return this.seg(len, { ...o, lift });
  }
  turn(angleDeg, radius, o = {}) {
    const len = Math.abs(angleDeg) * DEG * radius;
    const bank = (o.bank ?? 0) * Math.sign(angleDeg);
    return this.seg(len, { ease: 0.22, ...o, yaw: angleDeg, bank });
  }
  /** Change of gradient: positive pitches the nose up. */
  slope(len, pitchDeg, o = {}) {
    return this.seg(len, { ...o, pitch: pitchDeg });
  }
  /** Teardrop vertical loop of the given path length; shift moves the exit sideways. */
  loop(len, shift, o = {}) {
    return this.seg(len, { pitch: 360, shift, profile: 'bell', magnet: true, feature: 'loop', ...o });
  }
  corkscrew(len, turns, o = {}) {
    return this.seg(len, { roll: 360 * turns, magnet: true, feature: 'corkscrew', ...o });
  }
  /**
   * Spiral round the outside of a cylinder whose axis lies `radius` under the road and runs straight ahead: the hull of a
   * ship. Whole turns only, so the turtle comes out as it went in, `len` further on. Positive turns go over the right side first.
   */
  orbit(len, turns, radius, o = {}) {
    const { ease = 0.14, feature = 'orbit', name = 'orbit', gates = false } = o;
    const n = Math.max(1, Math.round(len / this.step)),
      i0 = this.points.length - 1;
    const f = this.fwd,
      u0 = this.up,
      r0 = this.right,
      axis = this.pos.clone().addScaledVector(u0, -radius);
    const flags = FLAG.SURFACE | FLAG.RAIL | FLAG.MAGNET | (gates ? FLAG.GATES : 0);
    let th = 0;
    for (let i = 1; i <= n; i++) {
      th += (turns * TAU * trapezoid((i - 0.5) / n, ease)) / n;
      const up = u0.clone().multiplyScalar(Math.cos(th)).addScaledVector(r0, Math.sin(th));
      this.points.push({
        p: axis
          .clone()
          .addScaledVector(f, (len * i) / n)
          .addScaledVector(up, radius),
        u: up,
        hw: this.halfWidth,
        kc: this.kc,
        launch: 0,
        flags,
      });
    }
    this.pos.copy(axis).addScaledVector(f, len).addScaledVector(u0, radius);
    this.length += len;
    this.features.push({ type: feature, name, i0, i1: this.points.length - 1 });
    return this;
  }
  /**
   * A corkscrew whose axis is not the road's own centre line but `radius` metres off to one `side` of it: the road rolls and
   * circles the axis at once. A second road the same distance the other side of the axis twists round with it (see Routes).
   */
  helix(len, turns, radius, side = 1, o = {}) {
    const { ease = 0.16, name = 'helix', gates = false } = o;
    const n = Math.max(1, Math.round(len / this.step)),
      i0 = this.points.length - 1;
    const f = this.fwd,
      u0 = this.up,
      r0 = this.right,
      axis = this.pos.clone().addScaledVector(r0, side * radius);
    const flags = FLAG.SURFACE | FLAG.RAIL | FLAG.MAGNET | (gates ? FLAG.GATES : 0);
    let th = 0;
    for (let i = 1; i <= n; i++) {
      th += (turns * TAU * trapezoid((i - 0.5) / n, ease)) / n;
      const c = Math.cos(th),
        s = Math.sin(th);
      const r = r0.clone().multiplyScalar(c).addScaledVector(u0, s),
        up = u0.clone().multiplyScalar(c).addScaledVector(r0, -s);
      this.points.push({
        p: axis
          .clone()
          .addScaledVector(f, (len * i) / n)
          .addScaledVector(r, -side * radius),
        u: up,
        hw: this.halfWidth,
        kc: this.kc,
        launch: 0,
        flags,
      });
    }
    this.pos
      .copy(axis)
      .addScaledVector(f, len)
      .addScaledVector(r0, -side * radius);
    this.length += len;
    this.features.push({ type: 'corkscrew', name, i0, i1: this.points.length - 1 });
    return this;
  }
  /** Remember this spot by name (routes fork and merge at marks). */
  mark(name) {
    this.marks[name] = this.points.length - 1;
    return this;
  }
  _back(back) {
    return Math.max(0, this.points.length - 1 - Math.round(back / this.step));
  }
  /**
   * A boost strip a car has to aim for: it starts `back` metres behind here, runs `len`, and sits `frac` of the way from the
   * centre line to the edge (−1 hard left … +1 hard right), `w` metres either side of that.
   */
  lane(back, len, frac, w = 2.4) {
    const i = this._back(back),
      hw = this.points[i].hw,
      c = frac * Math.max(0, hw - w - 1.3);
    this.pads.push({ i0: i, i1: i + Math.round(len / this.step), a0: c - w, a1: c + w });
    return this;
  }
  /** A run of strips stepping across the road: `fracs` gives each one's place, first one furthest back. */
  lanes(back, fracs, len = 26, gap = 34, w = 2.4) {
    fracs.forEach((f, k) => this.lane(back - k * (len + gap), len, f, w));
    return this;
  }
  /** Something to drive round, `back` metres behind here: radius r, `frac` across; `amp` (as a fraction of the half-width) and `period` make it slide from side to side. */
  obstacle(back, frac, r, o = {}) {
    const i = this._back(back),
      hw = this.points[i].hw;
    // `body: n` makes it n circles long, nose to tail across the road (a herd animal, a parade float): one thing to look at, n to hit
    const n = o.body || 1,
      reach = hw - r * n - 0.6;
    for (let k = 0; k < n; k++)
      this.obstacles.push({
        i,
        a: frac * reach + (k - (n - 1) / 2) * r * 1.8,
        r,
        kind: o.kind || 'post',
        amp: (o.amp || 0) * reach,
        period: o.period || 6,
        phase: o.phase || 0,
        rest: o.rest || 0,
        ghost: n > 1 && k !== (n - 1) >> 1,
        body: n,
      });
    return this;
  }
  /**
   * The line to drive through an open area: waypoints [metres back, place across −1…+1], furthest back first. It is the line
   * the rivals take there (game/AI.js) and it is shown to the player as a row of lights set in the road, on open water a
   * single line of marker lights (render/TrackMesh.js `_buildStuds`; it was painted on the ground as running arrows once).
   * It is NOT drawn on a frozen lake, nor where the road is more than 110 m across (the Deeps' market), both by the
   * owner's word (his words are in `_buildStuds`). Nothing stops a car leaving it.
   */
  guide(pts) {
    this.guides.push(
      pts.map(([back, frac]) => {
        const i = this._back(back);
        return { i, a: frac * Math.max(0, this.points[i].hw - 4) };
      }),
    );
    return this;
  }
  /**
   * A wall standing in the road and running along it (a terrace of shops, the flank of a ramp): its near end is `back` metres
   * behind here, it runs `len` on up the road from there, its middle is `lat` metres across from the centre line and it is
   * `half` thick either side of that. A car slides along it as it does along a rail, and goes round its ends.
   */
  wall(back, len, lat, half, o = {}) {
    const i = this._back(back);
    this.obstacles.push({
      i,
      i1: i + Math.round(len / this.step),
      a: lat,
      r: half,
      // (`shape`: a wall that is not straight nor all one thickness: where its middle is and half how thick it is, at equal steps
      //  along it, { a: […], r: […] }. A terrace along a street that bends. `lat` and `half` are then what it is at its first end.)
      sa: o.shape ? Float32Array.from(o.shape.a) : null,
      sr: o.shape ? Float32Array.from(o.shape.r) : null,
      rm: o.shape ? Math.max(...o.shape.r) : half,
      kind: o.kind || 'wall',
      amp: 0,
      period: 6,
      phase: 0,
      rest: 0,
      ghost: false,
      body: 1,
      wall: true,
    });
    return this;
  }
  /** Other lines through the same open area (alleys either side of the street): rivals share themselves out between these and the guide. */
  guideAlt(...lines) {
    for (const pts of lines)
      this.guidesAlt.push(
        pts.map(([back, frac]) => {
          const i = this._back(back);
          return { i, a: frac * Math.max(0, this.points[i].hw - 4) };
        }),
      );
    return this;
  }
  /** A hole in the road that drops on to the route called `route`. */
  hole(back, frac, r, route) {
    const i = this._back(back),
      hw = this.points[i].hw;
    this.holes.push({ i, a: frac * (hw - r - 1), r, route });
    return this;
  }
  /** Boost pad starting `offset` metres from here (negative: behind here, as the layouts use it), `len` long, covering lateral range a0..a1 in metres. */
  pad(offset, len, a0, a1) {
    const i0 = this.points.length - 1 + Math.round(offset / this.step);
    this.pads.push({ i0, i1: i0 + Math.round(len / this.step), a0, a1 });
    return this;
  }
  /** Morph the cross-section into a pipe of radius r spanning ±angleDeg (180 = full pipe). */
  toPipe(len, r, angleDeg, o = {}) {
    return this.seg(len, { ...o, hw: r * angleDeg * DEG, kc: 1 / r, magnet: true });
  }
  /** And back to the builder's flat road at its own half width. */
  toFlat(len, o = {}) {
    return this.seg(len, { ...o, hw: this.baseHalfWidth, kc: 0, magnet: true });
  }
  /**
   * Open gap following the exact ballistic arc of a car leaving the lip at v0. Launchers
   * pin every car to v0, so this centre-line *is* the flight path and the landing can be
   * placed with confidence however absurd the jump.
   */
  // (`boom`: this launch is a GUN, and fires as one: the cannon's sound, shake, flash and rumble. Declared by the circuit here,
  //  in its own file. The game once decided it by matching the feature's name, which the owner forbids in shared code.)
  gap(horizontal, { v0, g = 26, name = 'jump', boom = false }) {
    const i0 = this.points.length - 1;
    const startY = this.pos.y;
    const origin = this.pos.clone();
    const flags = FLAG.NORESPAWN;
    const ds = 0.25; // fine integration, emit every `step`
    let acc = 0,
      guard = 0;
    while (guard++ < 40000) {
      const f = this.fwd;
      const v2 = Math.max(100, v0 * v0 - 2 * g * (this.pos.y - startY));
      const cosP = Math.hypot(f.x, f.z);
      // 3% extra droop: real cars always arrive from above the far lip, never into its face
      this.q.multiply(qTmp.setFromAxisAngle(X, -((1.03 * g * cosP) / v2) * ds)).normalize();
      this.pos.addScaledVector(this.fwd, ds);
      this.length += ds;
      acc += ds;
      if (acc >= this.step - 1e-9) {
        acc = 0;
        this._push(flags, Math.sqrt(v2));
      }
      if (Math.hypot(this.pos.x - origin.x, this.pos.z - origin.z) >= horizontal) break;
    }
    if (acc > 0) this._push(flags, Math.sqrt(Math.max(100, v0 * v0 - 2 * g * (this.pos.y - startY))));
    this.features.push({ type: 'jump', name, boom, i0, i1: this.points.length - 1 });
    return this;
  }
  /** Current pitch of the turtle in degrees (positive = climbing). */
  pitchDeg() {
    return Math.asin(this.fwd.y) / DEG;
  }
}

/**
 * Closes a circuit. `layout(flex)` declares several flexible straights (in different
 * headings) plus one mostly-vertical piece. Each contributes linearly to where the lap
 * ends, so for every pair of horizontal candidates one 3×3 solve closes the lap exactly;
 * we keep the pair that needs the least extra tarmac without shortening anything.
 */
export function buildClosed(layout, horizontal, vertical = 'H') {
  const zero = { [vertical]: 0 };
  for (const n of horizontal) zero[n] = 0;
  const b0 = layout(zero);
  const err = b0.startPos.clone().sub(b0.pos);
  const det = (a, b, c) => a.x * (b.y * c.z - b.z * c.y) - b.x * (a.y * c.z - a.z * c.y) + c.x * (a.y * b.z - a.z * b.y);
  let best = null;
  for (let i = 0; i < horizontal.length; i++) {
    for (let j = i + 1; j < horizontal.length; j++) {
      const d = [b0.flexDirs[horizontal[i]], b0.flexDirs[horizontal[j]], b0.flexDirs[vertical]];
      if (d.some((v) => !v)) throw new Error('layout is missing a flex piece');
      const D = det(d[0], d[1], d[2]);
      if (Math.abs(D) < 0.05) continue;
      const x = [det(err, d[1], d[2]) / D, det(d[0], err, d[2]) / D, det(d[0], d[1], err) / D];
      const cost = (x[0] < 0 ? 1e6 - x[0] * 1e3 : x[0]) + (x[1] < 0 ? 1e6 - x[1] * 1e3 : x[1]);
      if (!best || cost < best.cost) best = { cost, flex: { ...zero, [horizontal[i]]: x[0], [horizontal[j]]: x[1], [vertical]: x[2] } };
    }
  }
  if (!best) throw new Error('no usable flex pair');
  const b = layout(best.flex);
  b.flex = best.flex;
  b.closureError = b.pos.distanceTo(b.startPos);
  const f0 = new Vector3(0, 0, -1).applyQuaternion(b.startQ);
  b.headingError = Math.acos(Math.min(1, b.fwd.dot(f0))) / DEG;
  b.bankError = Math.abs(Math.sin(b.bank / 2));
  return b;
}
