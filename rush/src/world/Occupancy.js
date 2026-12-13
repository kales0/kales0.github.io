// Where is the track? A coarse grid answering "is there road above/near this spot",
// so terrain can dip under the circuit and props never grow through it.
import { Vector3 } from 'three';
import { FLAG } from '../track/Track.js';
import { sectionPoint } from '../track/Section.js';

const clampN = (v, a, b) => (v < a ? a : v > b ? b : v);

export class Occupancy {
  /** @param strict clamp terrain under every piece of road that is not a wall or a ceiling (banked turns and pipes included) */
  /** `clear(i)`: rows where the ground must stay below the road and the space cars use, however the road is rolled there (a corkscrew). */
  constructor(track, cell = 16, margin = 500, strict = false, clear = null) {
    const b = track.bounds;
    this.cell = cell;
    this.x0 = b.minX - margin;
    this.z0 = b.minZ - margin;
    this.nx = Math.ceil((b.maxX - b.minX + margin * 2) / cell);
    this.nz = Math.ceil((b.maxZ - b.minZ + margin * 2) / cell);
    this.lo = new Float32Array(this.nx * this.nz).fill(Infinity);
    this.hi = new Float32Array(this.nx * this.nz).fill(-Infinity);
    this.loFlat = new Float32Array(this.nx * this.nz).fill(Infinity); // ignores walls/ceilings: for terrain
    const p = new Vector3();
    const main = track;
    for (const track of [main, ...(main.routes || [])]) {
      const n = track.count;
      for (let i = 0; i < n; i++) {
        const w = track.halfWidth[i],
          kc = track.kc[i];
        // rolled onto a wall or ceiling? then terrain may stand right beside / above it
        const flatish = strict
          ? track.nrm[i * 3 + 1] > 0.25
          : Math.abs(track.rgt[i * 3 + 1]) < 0.6 && track.nrm[i * 3 + 1] > -0.2 && !(kc > 1e-4 && w * kc > 2.4);
        const span = kc > 1e-4 ? Math.min(w, Math.PI / kc) : w;
        for (let k = -4; k <= 4; k++) {
          sectionPoint(track, i, (span * k) / 4, 0, p, null);
          this._mark(p.x, p.z, p.y, flatish || (track.flags[i] & FLAG.SURFACE) === 0);
          if (clear && track === main && clear(i)) {
            this._mark(p.x, p.z, p.y, true);
            sectionPoint(track, i, (span * k) / 4, 3.5, p, null);
            this._mark(p.x, p.z, p.y, true);
          }
        }
      }
    }
    // ceiling for terrain: track height minus clearance, relaxing with distance
    this.ceil = new Float32Array(this.nx * this.nz).fill(Infinity);
    this.ceilSteep = new Float32Array(this.nx * this.nz).fill(Infinity);
    const R = 5;
    for (let z = 0; z < this.nz; z++)
      for (let x = 0; x < this.nx; x++) {
        const l = this.loFlat[z * this.nx + x];
        if (l === Infinity) continue;
        for (let dz = -R; dz <= R; dz++)
          for (let dx = -R; dx <= R; dx++) {
            const xx = x + dx,
              zz = z + dz;
            if (xx < 0 || zz < 0 || xx >= this.nx || zz >= this.nz) continue;
            const d = Math.hypot(dx, dz) * cell;
            const c = l - 7 + Math.max(0, d - cell * 1.2) * 0.9;
            const o = zz * this.nx + xx;
            if (c < this.ceil[o]) this.ceil[o] = c;
            const c2 = l - 7 + Math.max(0, d - cell * 1.6) * 2.6;
            if (c2 < this.ceilSteep[o]) this.ceilSteep[o] = c2;
          }
      }
  }
  /**
   * "The land the road was built on": a smooth height field that follows the circuit,
   * made by blurring road heights outwards. Returns { H(x,z), W(x,z) } — W is 0..1,
   * how strongly the road is felt at that spot (1 beneath it, 0 a long way off).
   */
  follow(radiusCells = 9, passes = 3) {
    // (the numbers and the functions that read them are kept apart: the numbers may have been worked out on a worker thread, and only numbers can cross)
    const key = radiusCells + ':' + passes;
    this._fol = this._fol || {};
    this._folData = this._folData || {};
    return (
      this._fol[key] || (this._fol[key] = this._followFns(this._folData[key] || (this._folData[key] = this._followData(radiusCells, passes)), radiusCells))
    );
  }
  _followData(radiusCells, passes) {
    const nx = this.nx,
      nz = this.nz,
      N = nx * nz;
    let sum = new Float32Array(N),
      w = new Float32Array(N),
      t1 = new Float32Array(N),
      t2 = new Float32Array(N);
    for (let i = 0; i < N; i++)
      if (this.loFlat[i] !== Infinity) {
        sum[i] = this.loFlat[i];
        w[i] = 1;
      }
    const blur = (src, dst, horiz) => {
      const r = radiusCells,
        len = horiz ? nx : nz,
        lines = horiz ? nz : nx,
        k = 1 / (2 * r + 1);
      for (let l = 0; l < lines; l++) {
        let acc = 0;
        const at = (i) => (horiz ? l * nx + i : i * nx + l);
        for (let i = -r; i <= r; i++) if (i >= 0 && i < len) acc += src[at(i)];
        for (let i = 0; i < len; i++) {
          dst[at(i)] = acc * k;
          const out = i - r,
            inn = i + r + 1;
          if (out >= 0) acc -= src[at(out)];
          if (inn < len) acc += src[at(inn)];
        }
      }
    };
    for (let p = 0; p < passes; p++) {
      blur(sum, t1, true);
      blur(t1, sum, false);
      blur(w, t2, true);
      blur(t2, w, false);
    }
    return { sum, w };
  }
  _followFns({ sum, w }, radiusCells) {
    const nx = this.nx,
      nz = this.nz;
    const peak = 1 / (2 * radiusCells + 1); // weight under a lone straight after blurring, roughly
    const samp = (g, x, z) => {
      const fx = clampN((x - this.x0) / this.cell - 0.5, 0, nx - 1.001),
        fz = clampN((z - this.z0) / this.cell - 0.5, 0, nz - 1.001);
      const x0 = Math.floor(fx),
        z0 = Math.floor(fz),
        tx = fx - x0,
        tz = fz - z0,
        o = z0 * nx + x0;
      return (g[o] * (1 - tx) + g[o + 1] * tx) * (1 - tz) + (g[o + nx] * (1 - tx) + g[o + nx + 1] * tx) * tz;
    };
    return {
      W: (x, z) => Math.min(1, samp(w, x, z) / peak),
      H: (x, z) => {
        const ww = samp(w, x, z);
        return ww > 1e-5 ? samp(sum, x, z) / ww : 0;
      },
    };
  }
  _mark(x, z, y, flat) {
    const cx = Math.floor((x - this.x0) / this.cell),
      cz = Math.floor((z - this.z0) / this.cell);
    for (let dz = -1; dz <= 1; dz++)
      for (let dx = -1; dx <= 1; dx++) {
        const xx = cx + dx,
          zz = cz + dz;
        if (xx < 0 || zz < 0 || xx >= this.nx || zz >= this.nz) continue;
        const o = zz * this.nx + xx;
        if (y < this.lo[o]) this.lo[o] = y;
        if (y > this.hi[o]) this.hi[o] = y;
        if (flat && y < this.loFlat[o]) this.loFlat[o] = y;
      }
  }
  /** Highest terrain allowed at (x, z): bilinear over the ceiling grid. */
  ceiling(x, z, steep = false) {
    const grid = steep ? this.ceilSteep : this.ceil;
    const fx = (x - this.x0) / this.cell - 0.5,
      fz = (z - this.z0) / this.cell - 0.5;
    const x0 = Math.floor(fx),
      z0 = Math.floor(fz),
      tx = fx - x0,
      tz = fz - z0;
    const g = (xx, zz) => (xx < 0 || zz < 0 || xx >= this.nx || zz >= this.nz ? Infinity : grid[zz * this.nx + xx]);
    const a = g(x0, z0),
      b = g(x0 + 1, z0),
      c = g(x0, z0 + 1),
      d = g(x0 + 1, z0 + 1);
    const m = Math.min(a, b, c, d);
    if (m === Infinity) return Infinity;
    const f = (v) => (v === Infinity ? m + 60 : v);
    return (f(a) * (1 - tx) + f(b) * tx) * (1 - tz) + (f(c) * (1 - tx) + f(d) * tx) * tz;
  }
  /** True if a prop of radius r spanning heights y0..y1 at (x, z) stays clear of the road. */
  free(x, z, r, y0, y1) {
    const c0x = Math.floor((x - r - this.x0) / this.cell),
      c1x = Math.floor((x + r - this.x0) / this.cell);
    const c0z = Math.floor((z - r - this.z0) / this.cell),
      c1z = Math.floor((z + r - this.z0) / this.cell);
    for (let zz = c0z; zz <= c1z; zz++)
      for (let xx = c0x; xx <= c1x; xx++) {
        if (xx < 0 || zz < 0 || xx >= this.nx || zz >= this.nz) continue;
        const o = zz * this.nx + xx;
        if (this.lo[o] === Infinity) continue;
        if (y1 > this.lo[o] - 9 && y0 < this.hi[o] + 12) return false;
      }
    return true;
  }
  /** Open sky: metres from (x, z) to the nearest road at ANY height, in plan, up to `max` (so `max` = nothing over it). */
  skyGap(x, z, max = 200) {
    const cx = Math.floor((x - this.x0) / this.cell),
      cz = Math.floor((z - this.z0) / this.cell),
      n = Math.ceil(max / this.cell);
    let m = max;
    for (let dz = -n; dz <= n; dz++)
      for (let dx = -n; dx <= n; dx++) {
        const xx = cx + dx,
          zz = cz + dz;
        if (xx < 0 || zz < 0 || xx >= this.nx || zz >= this.nz || this.lo[zz * this.nx + xx] === Infinity) continue;
        const d = Math.max(0, Math.hypot(dx, dz) - 0.71) * this.cell;
        if (d < m) m = d;
      }
    return m;
  }
  /** True if any road within r of (x, z), in plan, is higher than y: something that lifts off from here would meet it. */
  roadOver(x, z, r, y) {
    const c0x = Math.floor((x - r - this.x0) / this.cell),
      c1x = Math.floor((x + r - this.x0) / this.cell);
    const c0z = Math.floor((z - r - this.z0) / this.cell),
      c1z = Math.floor((z + r - this.z0) / this.cell);
    for (let zz = c0z; zz <= c1z; zz++)
      for (let xx = c0x; xx <= c1x; xx++) {
        if (xx < 0 || zz < 0 || xx >= this.nx || zz >= this.nz) continue;
        const o = zz * this.nx + xx;
        if (this.lo[o] !== Infinity && this.hi[o] > y) return true;
      }
    return false;
  }
  /** Lowest road within radius r of (x, z), or Infinity. */
  roadAbove(x, z, r = 0) {
    let m = Infinity;
    const c0x = Math.floor((x - r - this.x0) / this.cell),
      c1x = Math.floor((x + r - this.x0) / this.cell);
    const c0z = Math.floor((z - r - this.z0) / this.cell),
      c1z = Math.floor((z + r - this.z0) / this.cell);
    for (let zz = c0z; zz <= c1z; zz++)
      for (let xx = c0x; xx <= c1x; xx++) {
        if (xx < 0 || zz < 0 || xx >= this.nx || zz >= this.nz) continue;
        const l = this.lo[zz * this.nx + xx];
        if (l < m) m = l;
      }
    return m;
  }
}
