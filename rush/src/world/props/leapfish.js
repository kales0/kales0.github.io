// THE FISH THAT LEAP THE RAPIDS (Jade Rapids; placed by RapidsScenery `_afloat('fish', …)`, in the water beside the road).
//
// A river fish of the mahseer's build (the great carp of the monsoon rivers that runs up white water as a salmon does): a
// deep, muscular, spindle body, olive-jade over the back, bronze-gold on the flanks under big scales, pale below; coral fins;
// a forked tail. Nose to +Z, back to +Y, about 4.4 long at scale 1 (the size the old ball-and-cone fish was), its middle at
// the origin. The water line the prop is placed on is y = 0.
//
// HOW IT MOVES (`LIFE.salmon`, a vertex shader on the instanced batch: no CPU, no extra draw), from salmon leaping falls,
// stepped frame by frame (Adobe Stock 515084693 "Sockeye Salmon jumping Brooks Falls … slow motion" 6.9-9.4 s, and 2171697522
// "A large salmon leaps out of a river waterfall … Port Hope" 1.3-3.7 s; see issues/reports/a3-rapids.md):
// - it comes up from below steeply, beating hard, and leaves the water at 60-75 degrees, nearly upright;
// - in the air it is a thrown body under gravity (the arc is a parabola, the time in the air is what the height says it is);
//   its long axis turns over with its flight (nose up going up, level at the top, nose down coming down), a little behind it;
// - the tail beats in the air too: hard as it clears the water, a flick or two after, the body bending in a travelling wave
//   from a stiff head to a tail that sweeps furthest (a C at the top of the leap, where it "flips" in the footage);
// - it goes back in head first and the body follows the head through the hole it made; a crown of spray and drops goes up
//   where it leaves the water and again, bigger, where it falls back (the river's spray particles and its foam map, thrown
//   by the JS twin of the timing, `fishLeap`, from RapidsScenery `_fishFoam`).
// Every fish has its own rhythm (7-11 s), height, angle and moment, from where it is placed.
import { LIFE } from '../SceneryBase.js';
import { loft, wing, vnoise, curve, smoothstep3, hexRGB, mix3 } from '../Beasts.js';

// (the colours as the renderer wants them, linear: a hex written into a Geo is turned so by three's Color; an array is taken as it is)
const lin = (h) => hexRGB(h).map((v) => v ** 2.2);

/** The leap's numbers, shared by the shader and the JS twin (`fishLeap`): seconds, model units, radians. */
export const LEAP = { G: 9.81, P0: 7, P1: 4, H0: 3.4, H1: 1.8, A0: 1.08, A1: 0.24, PRE: 0.55, POST: 0.75, SPLASH: 1.05 };
const f = (x) => (+x).toFixed(4);

// (a hash a graphics card works out exactly as JS does, and the moment in the round taken as a share of the round: the phase
//  is a few hundred, and sin() of it times 43758, or the phase times three modulo a round, is noise that differs between the
//  card and JS, which put the splashes seconds away from the leaps)
const fr = (x) => x - Math.floor(x);
const hash = (x) => fr(fr(x * 0.1373) * 97.31 + 0.17);
/**
 * JS twin of the shader's timing: for a fish whose phase is lp, at time t, where the leap is in its cycle. Returns
 * { ta (seconds since it left the water), T (time in the air), R (range, model units), out (0..1 how far its exit splash
 * is), back (0..1 its entry splash) } with out/back -1 when that splash is not running.
 */
export function fishLeap(lp, t) {
  const P = LEAP.P0 + LEAP.P1 * hash(lp),
    h = LEAP.H0 + LEAP.H1 * hash(lp + 1.3),
    th = LEAP.A0 + LEAP.A1 * hash(lp + 2.7),
    vy = Math.sqrt(2 * LEAP.G * h),
    T = (2 * vy) / LEAP.G,
    R = (vy / Math.tan(th)) * T,
    tc = (((t + fr(lp * 0.0731) * P) % P) + P) % P,
    ta = tc - 1,
    out = ta >= -0.05 && ta < LEAP.SPLASH ? (ta + 0.05) / (LEAP.SPLASH + 0.05) : -1,
    tb = ta - T,
    back = tb >= -0.05 && tb < LEAP.SPLASH ? (tb + 0.05) / (LEAP.SPLASH + 0.05) : -1;
  return { ta, T, R, out, back };
}

// The pose, in GLSL. lfState: where the fish's middle is in its leap plane (z along the leap, y up), its pitch, how hard it
// beats and where in the beat it is; vis 0 when it is deep under (all of it folded to a point).
const FN = `
  float lfH(float x) { return fract(fract(x * 0.1373) * 97.31 + 0.17); }
  void lfState(float lp, out vec2 c, out float pitch, out float amp, out float beat, out float vis, out float ta, out float T, out float R) {
    float P = ${f(LEAP.P0)} + ${f(LEAP.P1)} * lfH(lp), h = ${f(LEAP.H0)} + ${f(LEAP.H1)} * lfH(lp + 1.3), th = ${f(LEAP.A0)} + ${f(LEAP.A1)} * lfH(lp + 2.7);
    float vy = sqrt(2.0 * ${f(LEAP.G)} * h), vh = vy / tan(th);
    T = 2.0 * vy / ${f(LEAP.G)}; R = vh * T;
    float tc = mod(uLife + fract(lp * 0.0731) * P, P);
    ta = tc - 1.0;
    float tq = clamp(ta, 0.0, T);
    // in the air: a thrown body; before it: coming up the same line under the water; after: going on down the line it fell on
    float y = vy * tq - 0.5 * ${f(LEAP.G)} * tq * tq + vy * min(ta, 0.0) - vy * 0.55 * max(ta - T, 0.0);
    float z = -0.5 * R + vh * (tq + min(ta, 0.0) + 0.5 * max(ta - T, 0.0));
    c = vec2(z, y);
    // its long axis follows its flight, a little behind it (it turns over late at the top, as in the footage)
    float vyy = vy - ${f(LEAP.G)} * clamp(ta - 0.06, 0.0, T);
    pitch = atan(vyy, vh) * (ta > T ? 1.0 : 0.92);
    // beating: hard as it clears the water, easing in the air, a flick at the top
    float top = exp(-pow(abs(ta - 0.5 * T) * 4.0, 2.0));
    amp = 0.16 * exp(-max(ta, 0.0) * 2.6) + 0.035 + 0.09 * top + 0.12 * step(ta, 0.0) + 0.06 * step(T, ta);
    beat = uLife * (ta < 0.15 ? 3.4 : 2.6) * 6.2832 + lp * 5.0;
    vis = step(-${f(LEAP.PRE)}, ta) * step(ta, T + ${f(LEAP.POST)});
  }
  // the body's sideways wave at z (model units): head stiff, tail sweeping furthest; and its slope (for the light)
  vec2 lfWave(float z, float amp, float beat) {
    float u = clamp((2.05 - z) / 4.45, 0.0, 1.0), e = 0.08 + 0.92 * u * u, k = 6.2832 / 4.6;
    float a = beat - k * (2.05 - z);
    return vec2(amp * 4.4 * e * sin(a), amp * 4.4 * (e * cos(a) * k - 1.84 * u / 4.45 * sin(a)));
  }
`;
LIFE.salmon = {
  fn: FN,
  n: `{ vec2 c; float pitch, amp, beat, vis, ta, T, R; lfState(lifePhase(), c, pitch, amp, beat, vis, ta, T, R);
    {
      vec2 w = lfWave(position.z, amp, beat); float yw = -atan(w.y);
      objectNormal.xz = vec2(objectNormal.x * cos(yw) - objectNormal.z * sin(yw), objectNormal.x * sin(yw) + objectNormal.z * cos(yw));
      float cp = cos(pitch), sp = sin(pitch);
      objectNormal.zy = vec2(objectNormal.z * cp - objectNormal.y * sp, objectNormal.z * sp + objectNormal.y * cp);
    } }`,
  v: `{ vec2 c; float pitch, amp, beat, vis, ta, T, R; lfState(lp, c, pitch, amp, beat, vis, ta, T, R);
    vec3 p = position;
    p.x += lfWave(p.z, amp, beat).x;
    float cp = cos(pitch), sp = sin(pitch);
    p.zy = vec2(p.z * cp - p.y * sp, p.z * sp + p.y * cp);
    transformed = vec3(p.x, p.y + c.y, p.z + c.x);
    if (vis < 0.5) transformed = vec3(0.0, -6.0, c.x);
    }`,
};

/** The fish (s: the solid geometry). Its splashes are spray from the river's own particles (RapidsScenery `_fishFoam`). */
export function leapFish(s, far = false, P = {}) {
  const back = lin(P.back ?? 0x2c5446),
    flank = lin(P.flank ?? 0xc8a04a),
    belly = lin(P.belly ?? 0xeee8d2),
    fin = lin(P.fin ?? 0xe8664e),
    dfin = lin(P.dfin ?? 0x9a3c30),
    dark = [0.06, 0.07, 0.06];
  // THE BODY: depth (top, bottom) and half width along z, nose +2.05 to the tail stock at -1.55
  const BD = curve([
    [-1.6, 0.17, 0.15, 0.09],
    [-1.2, 0.27, 0.25, 0.15],
    [-0.5, 0.47, 0.42, 0.27],
    [0.3, 0.55, 0.47, 0.32],
    [1.0, 0.5, 0.42, 0.3],
    [1.55, 0.36, 0.33, 0.24],
    [1.9, 0.19, 0.2, 0.14],
    [2.05, 0.03, 0.04, 0.03],
  ]);
  const NR = far ? 9 : 26,
    NA = far ? 8 : 16,
    rings = [],
    cols = [];
  for (let j = 0; j <= NR; j++) {
    const z = -1.6 + (3.65 * j) / NR,
      [T, B, W] = BD(z),
      ring = [],
      rc = [];
    for (let i = 0; i < NA; i++) {
      const a = (i / NA) * 6.2832,
        c = Math.cos(a),
        sn = Math.sin(a),
        x = W * Math.sign(c) * Math.abs(c) ** 0.85,
        y = sn > 0 ? T * sn ** 0.9 : -B * (-sn) ** 0.85,
        up = smoothstep3(-0.35, 0.55, sn + 0.05 * Math.sin(z * 5)),
        low = smoothstep3(-0.2, -0.75, sn);
      let col = mix3(mix3(flank, back, up), belly, low);
      // big scales: a dark edge round each, in rows along the flank (the mahseer's armour), fading on the back and belly
      const sr = 0.5 + 0.5 * Math.cos(z * 15 + (i % 2) * 3.14),
        sc = 0.5 + 0.5 * Math.cos(a * 9 + Math.floor((z * 15) / 6.2832) * 1.57);
      col = col.map((v) => v * (1 - 0.22 * (1 - up) * (1 - low) * Math.max(sr, sc) ** 6));
      col = col.map((v) => v * (0.88 + 0.22 * vnoise(x * 6 + 2, y * 6, z * 6)));
      if (Math.abs(y - 0.06 + 0.02 * z) < 0.03 && Math.abs(c) > 0.5 && z < 1.5) col = mix3(col, back, 0.45); // (the lateral line)
      if (z > 1.45 && z < 1.62 && Math.abs(y - 0.1) < 0.06 && Math.abs(c) > 0.55) col = dark; // (the eye)
      if (z > 1.38 && z < 1.68 && Math.abs(y - 0.1) < 0.1 && Math.abs(c) > 0.55 && col !== dark) col = mix3(col, [0.95, 0.75, 0.3], 0.6); // (its gold ring)
      if (z > 1.1 && z < 1.25 && Math.abs(c) > 0.3 && sn < 0.6) col = col.map((v) => v * 0.72); // (the gill cover's edge)
      if (z > 1.8 && Math.abs(y + 0.03) < 0.025) col = dark; // (the mouth)
      ring.push([x, y, z]);
      rc.push(col);
    }
    rings.push(ring);
    cols.push(rc);
  }
  s.surf('paint');
  s.add(loft(rings, cols), 0xffffff);
  const finCol = (dk) => (q, up, x) => mix3(fin, dfin, Math.min(1, q * 0.6 + dk + 0.3 * (x < 0 ? -x : 0)));
  // THE TAIL: a deep fork, two lobes from the stock
  for (const k of [1, -1])
    s.add(
      wing(
        [0, 0.02 * k, -1.5],
        [0, 0.62 * k, -0.78],
        [0, -0.35 * k, 0.9],
        1.05,
        (q) => 0.5 * (1 - q) + 0.12,
        (q) => 0.06 * (1 - q) + 0.012,
        (q) => -0.05 * q,
        finCol(0.15),
        far ? 4 : 7,
        far ? 5 : 7,
      ),
      0xffffff,
    );
  if (!far) {
    // fins: dorsal, the paired pectoral and pelvic, the anal; airfoils, thin, the colour deepening to the edge
    s.add(
      wing(
        [0, 0.48, 0.55],
        [0, 1, -0.75],
        [0, 0.2, 1],
        0.6,
        (q) => 0.62 * (1 - q) + 0.12,
        (q) => 0.05 * (1 - q) + 0.012,
        (q) => -0.15 * q,
        finCol(0.05),
        6,
        7,
      ),
      0xffffff,
    );
    for (const k of [1, -1]) {
      s.add(
        wing(
          [0.24 * k, -0.22, 1.08],
          [k, -0.5, -0.9],
          [0, 0.3, 1],
          0.55,
          (q) => 0.26 * (1 - q) + 0.08,
          (q) => 0.04 * (1 - q) + 0.01,
          (q) => -0.05 * q,
          finCol(0.1),
          5,
          6,
        ),
        0xffffff,
      );
      s.add(
        wing(
          [0.15 * k, -0.4, -0.05],
          [k * 0.5, -1, -0.8],
          [0, 0, 1],
          0.42,
          (q) => 0.24 * (1 - q) + 0.06,
          (q) => 0.035 * (1 - q) + 0.01,
          (q) => -0.05 * q,
          finCol(0.1),
          5,
          6,
        ),
        0xffffff,
      );
    }
    s.add(
      wing(
        [0, -0.3, -0.85],
        [0, -1, -0.6],
        [0, 0, 1],
        0.38,
        (q) => 0.3 * (1 - q) + 0.08,
        (q) => 0.04 * (1 - q) + 0.01,
        (q) => -0.08 * q,
        finCol(0.1),
        5,
        6,
      ),
      0xffffff,
    );
    // the barbels at the mouth's corners (a mahseer's), hanging back
    for (const k of [1, -1])
      s.add(
        wing(
          [0.07 * k, -0.06, 1.88],
          [0.3 * k, -0.6, -1],
          [0, 0, 1],
          0.22,
          () => 0.035,
          () => 0.03,
          () => 0,
          () => [0.55, 0.42, 0.25],
          3,
          4,
        ),
        0xffffff,
      );
  }
  s.surf(null);
}
