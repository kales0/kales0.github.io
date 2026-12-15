// Runtime track representation.
//
// The circuit is stored as uniformly spaced samples in flat typed arrays (cache friendly,
// zero GC). Every system — physics, AI, camera, audio, minimap — talks to the track through
// `frameAt` / `locate`, so the spline is the single source of truth for the course.
import { FLAG } from './TrackBuilder.js';
import { wrap, clamp } from '../core/math.js';

export { FLAG };

/** Reusable result of a track query. Allocate once per caller. */
export class TrackFrame {
  constructor() {
    this.px = 0;
    this.py = 0;
    this.pz = 0; // centre-line position
    this.tx = 0;
    this.ty = 0;
    this.tz = -1; // tangent (direction of travel)
    this.nx = 0;
    this.ny = 1;
    this.nz = 0; // surface normal
    this.rx = 1;
    this.ry = 0;
    this.rz = 0; // right
    this.u = 0; // continuous sample coordinate [0, count)
    this.s = 0; // arc length along the lap
    this.d = 0; // lateral offset of the queried point
    this.h = 0; // height of the queried point above the surface
    this.halfWidth = 9; // half arc-length of the cross-section
    this.kc = 0; // cross-section curvature
    this.launch = 0; // launcher / ballistic speed, 0 when not applicable
    this.flags = 0;
  }
}

/** A feature that has been replaced by a different one in a later version of a circuit: scenery built round the old name finds the new. */
/** Where a moving obstacle is across its swing, −1…+1. With `rest` it stops at each side for that share of the cycle and eases in and out of moving. */
export function obstacleWave(o, time) {
  const ph = time / o.period + o.phase;
  if (!o.rest) return Math.sin(ph * 6.2831853);
  const f = ph - Math.floor(ph),
    m = 0.5 * (1 - o.rest),
    e = (x) => x * x * (3 - 2 * x);
  return f < m ? -1 + 2 * e(f / m) : f < 0.5 ? 1 : f < 0.5 + m ? 1 - 2 * e((f - 0.5) / m) : -1;
}
/** Metres off the centre line for any obstacle at a time: the one place this is worked out. */
export function obstacleLat(o, time) {
  return o.amp ? o.a + o.amp * obstacleWave(o, time) : o.a;
}
export const FEATURE_AKA = { 'Aurora Helix': 'Aurora Tube', 'Brimstone Twist': 'Brimstone Reach' };

// WHAT A WORLD CALLS A THING, AND WHAT A LAYOUT CALLS IT. A world's scenery dresses set pieces: "the Colossus" gets its statue,
// "the Maelstrom" its bowl. It asks for them by the name the world knows them by. A layout that has the same kind of place under
// another name says so in its `meta.anchors` ({ 'the world's name': 'this layout's name' }), and everything that looks a feature up
// goes through these, so that a second layout can wear a world made for the first. Nothing compares `feature.name` to a word itself.
const akaOf = (track, name) => (track.aka && track.aka[name]) || FEATURE_AKA[name];
/** The feature a world calls `name` (or undefined): the layout's own of that name, else the one its anchors say stands for it. */
export function featureOf(track, name) {
  const f = track.features.find((x) => x.name === name);
  if (f) return f;
  const aka = akaOf(track, name);
  return aka ? track.features.find((x) => x.name === aka) : undefined;
}
/** Every feature a world calls `name`. */
export function featuresOf(track, name) {
  const aka = akaOf(track, name);
  return track.features.filter((x) => x.name === name || (aka !== undefined && x.name === aka));
}
/** Is feature `f` the one (or one of those) a world calls `name`? */
export const isFeature = (track, f, name) => !!f && (f.name === name || f.name === akaOf(track, name));
/** What a world calls feature `f`: the name its anchors give for it, else its own. */
export function roleOf(track, f) {
  if (track.aka) for (const k in track.aka) if (track.aka[k] === f.name) return k;
  return f.name;
}
/** The route a world calls `name` (or undefined). */
export function routeOf(track, name) {
  const aka = akaOf(track, name);
  return (track.routes || []).find((r) => r.name === name) || (aka ? (track.routes || []).find((r) => r.name === aka) : undefined);
}

/** A sample index brought into range: held at the ends of an open path, wrapped round a circuit. */
export const indexer = (open, n) => (open ? (i) => (i < 0 ? 0 : i > n - 1 ? n - 1 : i) : (i) => wrap(i, n));

export class Track {
  static Frame = TrackFrame;
  /** @param {import('./TrackBuilder.js').TrackBuilder} builder closed layout */
  constructor(builder, spacing = 2) {
    const src = builder.points;
    // A circuit: the last authoring point coincides with the first; drop it and treat as a ring.
    // An open path (a route that leaves the circuit and rejoins it) keeps both ends and never wraps.
    const open = (this.open = !!builder.open);
    const m = src.length - 1;
    const nx = open ? (i) => src[Math.min(i + 1, m)] : (i) => src[(i + 1) % m];
    const cum = new Float64Array(m + 1);
    for (let i = 0; i < m; i++) cum[i + 1] = cum[i] + src[i].p.distanceTo(nx(i).p);
    const total = cum[m];
    const n = open ? Math.round(total / spacing) + 1 : Math.round(total / spacing);
    const ix = (this._ix = indexer(open, n));
    this.count = n;
    this.length = total;
    this.ds = open ? total / (n - 1) : total / n;
    this.routes = []; // open paths hung off this one
    this.time = 0; // race clock, for anything on the road that moves
    this.pos = new Float32Array(n * 3);
    this.tan = new Float32Array(n * 3);
    this.nrm = new Float32Array(n * 3);
    this.rgt = new Float32Array(n * 3);
    this.halfWidth = new Float32Array(n);
    this.flags = new Uint16Array(n);
    this.kc = new Float32Array(n);
    this.launch = new Float32Array(n);
    this.padIndex = new Int16Array(n).fill(-1);
    this.kYaw = new Float32Array(n); // signed curvature about the normal (+ = turning right)
    this.kPitch = new Float32Array(n); // signed curvature about right (+ = surface curls up, e.g. loop entry)
    const upHint = new Float32Array(n * 3);
    const srcIndex = new Float32Array(m + 1);

    let j = 0;
    for (let i = 0; i < n; i++) {
      const s = i * this.ds;
      while (j < m - 1 && cum[j + 1] <= s) j++;
      const t = (s - cum[j]) / Math.max(1e-9, cum[j + 1] - cum[j]);
      const a = src[j],
        b = nx(j);
      this.pos[i * 3] = a.p.x + (b.p.x - a.p.x) * t;
      this.pos[i * 3 + 1] = a.p.y + (b.p.y - a.p.y) * t;
      this.pos[i * 3 + 2] = a.p.z + (b.p.z - a.p.z) * t;
      upHint[i * 3] = a.u.x + (b.u.x - a.u.x) * t;
      upHint[i * 3 + 1] = a.u.y + (b.u.y - a.u.y) * t;
      upHint[i * 3 + 2] = a.u.z + (b.u.z - a.u.z) * t;
      this.halfWidth[i] = a.hw + (b.hw - a.hw) * t;
      this.kc[i] = a.kc + (b.kc - a.kc) * t;
      this.launch[i] = a.launch && b.launch ? a.launch + (b.launch - a.launch) * t : (t < 0.5 ? a : b).launch;
      this.flags[i] = (t < 0.5 ? a : b).flags;
    }
    for (let k = 0; k <= m; k++) srcIndex[k] = cum[k] / this.ds;

    // Frames from geometry: tangent by central difference, normal from the up hint.
    const P = this.pos,
      T = this.tan,
      N = this.nrm,
      R = this.rgt;
    for (let i = 0; i < n; i++) {
      const a = ix(i - 1) * 3,
        b = ix(i + 1) * 3,
        c = i * 3;
      let tx = P[b] - P[a],
        ty = P[b + 1] - P[a + 1],
        tz = P[b + 2] - P[a + 2];
      let l = 1 / Math.hypot(tx, ty, tz);
      tx *= l;
      ty *= l;
      tz *= l;
      let ux = upHint[c],
        uy = upHint[c + 1],
        uz = upHint[c + 2];
      const dot = ux * tx + uy * ty + uz * tz;
      ux -= tx * dot;
      uy -= ty * dot;
      uz -= tz * dot;
      l = 1 / Math.hypot(ux, uy, uz);
      ux *= l;
      uy *= l;
      uz *= l;
      T[c] = tx;
      T[c + 1] = ty;
      T[c + 2] = tz;
      N[c] = ux;
      N[c + 1] = uy;
      N[c + 2] = uz;
      R[c] = ty * uz - tz * uy;
      R[c + 1] = tz * ux - tx * uz;
      R[c + 2] = tx * uy - ty * ux;
    }
    for (let i = 0; i < n; i++) {
      const a = ix(i - 1) * 3,
        b = ix(i + 1) * 3,
        c = i * 3;
      const dx = (T[b] - T[a]) / (2 * this.ds),
        dy = (T[b + 1] - T[a + 1]) / (2 * this.ds),
        dz = (T[b + 2] - T[a + 2]) / (2 * this.ds);
      this.kYaw[i] = dx * R[c] + dy * R[c + 1] + dz * R[c + 2];
      this.kPitch[i] = dx * N[c] + dy * N[c + 1] + dz * N[c + 2];
    }

    // Features (loops, corkscrews, jumps) in sample coordinates.
    this.features = builder.features.map((f) => ({
      type: f.type,
      name: f.name,
      boom: !!f.boom, // (a launch its circuit declares a gun: TrackBuilder.gap)
      u0: srcIndex[Math.min(f.i0, m)],
      u1: srcIndex[Math.min(f.i1, m)],
    }));

    // Boost pads in sample coordinates, with a per-sample lookup for O(1) queries.
    this.pads = builder.pads.map((p) => ({ u0: srcIndex[Math.min(p.i0, m)], u1: srcIndex[Math.min(p.i1, m)], a0: p.a0, a1: p.a1 }));
    this.padIndex2 = new Int16Array(n).fill(-1); // a second strip abreast of the first
    this.pads.forEach((p, k) => {
      for (let i = Math.ceil(p.u0); i <= Math.floor(p.u1); i++) {
        const q = ix(i);
        if (this.padIndex[q] < 0) this.padIndex[q] = k;
        else this.padIndex2[q] = k;
      }
    });
    // Named places, things on the road, and holes in it.
    this.marks = {};
    for (const k in builder.marks || {}) this.marks[k] = srcIndex[Math.min(builder.marks[k], m)];
    this.obstacles = (builder.obstacles || []).map((o) => ({ ...o, u: srcIndex[Math.min(o.i, m)], u1: srcIndex[Math.min(o.i1 ?? o.i, m)] })); // (u1: where a wall ends; a round thing's is its u)
    this.holes = (builder.holes || []).map((o) => ({ ...o, u: srcIndex[Math.min(o.i, m)] }));
    // the painted line through open areas: where across the road it is at each sample (NaN where there is none)
    this.guide = null;
    for (const g of builder.guides || []) {
      if (!this.guide) this.guide = new Float32Array(n).fill(NaN);
      for (let k = 0; k < g.length - 1; k++) {
        const u0 = srcIndex[Math.min(g[k].i, m)],
          u1 = srcIndex[Math.min(g[k + 1].i, m)];
        for (let u = Math.ceil(u0); u <= Math.floor(u1) && u < n; u++) {
          const t = (u - u0) / Math.max(1e-6, u1 - u0),
            e = t * t * (3 - 2 * t);
          this.guide[u] = g[k].a + (g[k + 1].a - g[k].a) * e;
        }
      }
    }

    // other lines through an open area (alleys beside the street): the same, one array each
    this.guideAlt = null;
    for (const g of builder.guidesAlt || []) {
      const line = new Float32Array(n).fill(NaN);
      for (let k = 0; k < g.length - 1; k++) {
        const u0 = srcIndex[Math.min(g[k].i, m)],
          u1 = srcIndex[Math.min(g[k + 1].i, m)];
        for (let u = Math.ceil(u0); u <= Math.floor(u1) && u < n; u++) {
          const t = (u - u0) / Math.max(1e-6, u1 - u0),
            e = t * t * (3 - 2 * t);
          line[u] = g[k].a + (g[k + 1].a - g[k].a) * e;
        }
      }
      (this.guideAlt = this.guideAlt || []).push(line);
    }

    // Bounding box for the minimap / scenery placement.
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity,
      minZ = Infinity,
      maxZ = -Infinity;
    for (let i = 0; i < n; i++) {
      const x = P[i * 3],
        y = P[i * 3 + 1],
        z = P[i * 3 + 2];
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
    this.bounds = { minX, maxX, minY, maxY, minZ, maxZ };
  }

  hasFlag(i, f) {
    return (this.flags[this._ix(i | 0)] & f) !== 0;
  }

  /** Interpolated frame at continuous sample coordinate u. No allocation. */
  frameAt(u, out) {
    const n = this.count;
    u = this.open ? clamp(u, 0, n - 1.0001) : wrap(u, n);
    const i = Math.floor(u),
      t = u - i;
    const a = i * 3,
      b = ((i + 1) % n) * 3;
    const P = this.pos,
      T = this.tan,
      N = this.nrm;
    out.px = P[a] + (P[b] - P[a]) * t;
    out.py = P[a + 1] + (P[b + 1] - P[a + 1]) * t;
    out.pz = P[a + 2] + (P[b + 2] - P[a + 2]) * t;
    let tx = T[a] + (T[b] - T[a]) * t,
      ty = T[a + 1] + (T[b + 1] - T[a + 1]) * t,
      tz = T[a + 2] + (T[b + 2] - T[a + 2]) * t;
    let l = 1 / Math.hypot(tx, ty, tz);
    tx *= l;
    ty *= l;
    tz *= l;
    let nx = N[a] + (N[b] - N[a]) * t,
      ny = N[a + 1] + (N[b + 1] - N[a + 1]) * t,
      nz = N[a + 2] + (N[b + 2] - N[a + 2]) * t;
    const dot = nx * tx + ny * ty + nz * tz;
    nx -= tx * dot;
    ny -= ty * dot;
    nz -= tz * dot;
    l = 1 / Math.hypot(nx, ny, nz);
    nx *= l;
    ny *= l;
    nz *= l;
    out.tx = tx;
    out.ty = ty;
    out.tz = tz;
    out.nx = nx;
    out.ny = ny;
    out.nz = nz;
    out.rx = ty * nz - tz * ny;
    out.ry = tz * nx - tx * nz;
    out.rz = tx * ny - ty * nx;
    out.u = u;
    out.s = u * this.ds;
    out.halfWidth = this.halfWidth[i] + (this.halfWidth[(i + 1) % n] - this.halfWidth[i]) * t;
    const j = (i + 1) % n;
    out.kc = this.kc[i] + (this.kc[j] - this.kc[i]) * t;
    out.launch = this.launch[t < 0.5 ? i : j];
    out.flags = this.flags[t < 0.5 ? i : j];
    out.d = 0;
    out.h = 0;
    return out;
  }

  /**
   * Find the cross-section plane containing a world position, starting from `hint`.
   * Newton iteration on (p - P(u))·T(u) = 0: O(1), no window search, and because it only
   * ever walks from the previous coordinate it stays on the correct piece of road where
   * the circuit passes over, under or beside itself. Independent of lateral / vertical
   * offset, so it is equally valid on a pipe ceiling or mid-air over a gap.
   */
  locate(x, y, z, hint, out) {
    const n = this.count,
      P = this.pos,
      T = this.tan,
      inv = 1 / this.ds;
    let u = hint;
    for (let it = 0; it < 4; it++) {
      const c = this._ix(Math.round(u)) * 3;
      const base = this.open ? this._ix(Math.round(u)) : Math.round(u);
      const along = (x - P[c]) * T[c] + (y - P[c + 1]) * T[c + 1] + (z - P[c + 2]) * T[c + 2];
      let nu = base + along * inv;
      if (nu > u + 16) nu = u + 16;
      else if (nu < u - 16) nu = u - 16;
      const done = Math.abs(nu - u) < 0.02;
      u = nu;
      if (done) break;
    }
    if (this.open) u = clamp(u, 0, n - 1.0001);
    this.frameAt(u, out);
    out.u = u; // unwrapped so callers can accumulate progress
    const rx = x - out.px,
      ry = y - out.py,
      rz = z - out.pz;
    out.d = rx * out.rx + ry * out.ry + rz * out.rz;
    out.h = rx * out.nx + ry * out.ny + rz * out.nz;
    return out;
  }

  /** Boost pad under (u, a) or -1. */
  padAt(u, a) {
    const i = this._ix(Math.round(u)),
      k = this.padIndex[i];
    if (k < 0) return -1;
    const p = this.pads[k];
    if (a >= p.a0 && a <= p.a1) return k;
    const k2 = this.padIndex2[i];
    return k2 >= 0 && a >= this.pads[k2].a0 && a <= this.pads[k2].a1 ? k2 : -1;
  }

  /** Where a sliding obstacle is across the road right now. */
  obstacleA(o) {
    return obstacleLat(o, this.time);
  }
  /** Which way it is going and how hard, −1…+1 (0 as it turns round at either end). */
  obstacleV(o) {
    return o.amp
      ? o.rest
        ? Math.max(-1, Math.min(1, ((obstacleWave(o, this.time + 0.1) - obstacleWave(o, this.time - 0.1)) * o.period) / 1.2566))
        : Math.cos((this.time / o.period + o.phase) * 6.2831853)
      : 0;
  }

  /** Feature containing sample coordinate u, or null. */
  featureAt(u) {
    for (let i = 0; i < this.features.length; i++) {
      const f = this.features[i];
      if (u >= f.u0 && u <= f.u1) return f;
    }
    return null;
  }
}
