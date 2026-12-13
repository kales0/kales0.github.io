// Shared math helpers. Everything here is allocation-free and safe for hot paths.
export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;

export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const saturate = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, x) => saturate((x - a) / (b - a));
export const remap = (x, a, b, c, d) => c + (d - c) * invLerp(a, b, x);
export const smoothstep = (t) => {
  t = saturate(t);
  return t * t * (3 - 2 * t);
};
export const smootherstep = (t) => {
  t = saturate(t);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
/** Frame-rate independent exponential approach. */
export const damp = (a, b, lambda, dt) => b + (a - b) * Math.exp(-lambda * dt);
export const sign = (x) => (x < 0 ? -1 : 1);
export const wrap = (x, n) => ((x % n) + n) % n;
/** Shortest signed distance from a to b on a ring of size n. */
export const wrapDelta = (a, b, n) => {
  let d = (b - a) % n;
  if (d > n / 2) d -= n;
  else if (d < -n / 2) d += n;
  return d;
};

/** Deterministic PRNG (mulberry32). */
export function makeRng(seed) {
  let s = seed >>> 0;
  const r = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (a, b) => a + (b - a) * r();
  r.int = (a, b) => Math.floor(a + (b - a + 1) * r());
  r.pick = (arr) => arr[Math.floor(r() * arr.length)];
  r.sign = () => (r() < 0.5 ? -1 : 1);
  return r;
}

// ---- CPU value noise (used by procedural scenery generation, not per-frame) ----
function hash3(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function noise3(x, y, z) {
  const xi = Math.floor(x),
    yi = Math.floor(y),
    zi = Math.floor(z);
  const xf = x - xi,
    yf = y - yi,
    zf = z - zi;
  const u = xf * xf * (3 - 2 * xf),
    v = yf * yf * (3 - 2 * yf),
    w = zf * zf * (3 - 2 * zf);
  const c000 = hash3(xi, yi, zi),
    c100 = hash3(xi + 1, yi, zi);
  const c010 = hash3(xi, yi + 1, zi),
    c110 = hash3(xi + 1, yi + 1, zi);
  const c001 = hash3(xi, yi, zi + 1),
    c101 = hash3(xi + 1, yi, zi + 1);
  const c011 = hash3(xi, yi + 1, zi + 1),
    c111 = hash3(xi + 1, yi + 1, zi + 1);
  const x00 = c000 + (c100 - c000) * u,
    x10 = c010 + (c110 - c010) * u;
  const x01 = c001 + (c101 - c001) * u,
    x11 = c011 + (c111 - c011) * u;
  const y0 = x00 + (x10 - x00) * v,
    y1 = x01 + (x11 - x01) * v;
  return y0 + (y1 - y0) * w; // 0..1
}
export function fbm3(x, y, z, octaves = 4, lac = 2.03, gain = 0.5) {
  let a = 0.5,
    f = 1,
    s = 0,
    n = 0;
  for (let i = 0; i < octaves; i++) {
    s += a * noise3(x * f, y * f, z * f);
    n += a;
    a *= gain;
    f *= lac;
  }
  return s / n;
}
/** Ridged multifractal, 0..1 — good for cliffs and spires. */
export function ridged3(x, y, z, octaves = 4) {
  let a = 0.5,
    f = 1,
    s = 0,
    n = 0;
  for (let i = 0; i < octaves; i++) {
    const v = 1 - Math.abs(noise3(x * f, y * f, z * f) * 2 - 1);
    s += a * v * v;
    n += a;
    a *= 0.5;
    f *= 2.1;
  }
  return s / n;
}
