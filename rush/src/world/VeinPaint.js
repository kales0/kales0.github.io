// The fire world's glowing veins: a tiling picture worked out pixel by pixel (a twentieth of a second of sums), and nothing but sums,
// so it is a job for a worker thread (jobs/index.js `veinPaint`). Returns the picture's bytes, S × S × 4.
import { smoothstep } from '../core/math.js';

export function paintVeins(S = 512) {
  const d = new Uint8ClampedArray(S * S * 4);
  const hash = (x, y, s) => {
    let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const tn = (x, y, per, s) => {
    const xi = Math.floor(x),
      yi = Math.floor(y),
      fx = x - xi,
      fy = y - yi,
      ux = fx * fx * (3 - 2 * fx),
      uy = fy * fy * (3 - 2 * fy),
      w = (v) => ((v % per) + per) % per;
    const a = hash(w(xi), w(yi), s),
      b = hash(w(xi + 1), w(yi), s),
      c = hash(w(xi), w(yi + 1), s),
      e = hash(w(xi + 1), w(yi + 1), s);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + e) * ux * uy;
  };
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const u = x / S,
        v = y / S;
      const warp = tn(u * 6, v * 6, 6, 3) * 0.9;
      const n = tn(u * 5 + warp, v * 5 + warp * 0.7, 5, 1) * 0.65 + tn(u * 10, v * 10, 10, 2) * 0.35;
      const mask = smoothstep((tn(u * 3, v * 3, 3, 7) - 0.4) / 0.2);
      const line = Math.max(0, 1 - Math.abs(n - 0.5) / 0.022) * mask,
        glow = Math.max(0, 1 - Math.abs(n - 0.5) / 0.075) * mask;
      const o = (y * S + x) * 4;
      d[o] = Math.min(255, 255 * (line + glow * 0.55));
      d[o + 1] = Math.min(255, 255 * (line * 0.72 + glow * 0.1));
      d[o + 2] = Math.min(255, 255 * line * 0.22);
      d[o + 3] = 255;
    }
  return d;
}
