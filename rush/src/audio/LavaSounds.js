// THE LAVA'S SOUNDS, MADE ONCE AND PLAYED MANY TIMES.
//
// The owner, of the first set (oscillators falling in pitch, built per eruption): "it just sounds like drums and not
// believable .. it should be fwoosh sounds with a fire sound and an explosion on impact, deep boom realistic sounds". A
// tone that falls in pitch IS a drum; nothing that burns or bursts has a pitch. So there is no oscillator in any of this:
// every layer is NOISE, shaped the way the thing itself shapes air, written out sample by sample into a few buffers when
// the audio wakes (about 20 ms of work in all, a buffer at a time between frames) and then only played: one source, one
// filter, one gain and one panner per sound, however much is in it.
//
//   GOING UP (`erupt`): the crust lets go (a boom: noise under a low-pass that shuts from 700 Hz to 45 in a twentieth of a
//     second, driven until it is dense), the ground under it (noise rung at 36 Hz), then the FWOOSH: a band of noise that
//     swells and climbs as the fountain climbs and sinks as it falls, the FIRE in it (a roar that trembles as flame does)
//     and the CRACKLE of spatter.
//   COMING DOWN (`impact`): a crack, the EXPLOSION (the same boom, harder and deeper), the ground, the SPLATTER thrown out
//     of thick stuff (a band falling from 1600 Hz, and a few glops after it), the rolling rumble after, and the hiss.
//
// Each is made in several takes that differ (lengths, where the fwoosh peaks, how much crackle), and each play picks a take
// and a speed, so no two in a row are the same sound.
import { streamFor } from '../core/Determinism.js';
const rnd = streamFor('lava-sounds'); // (its own random stream in deterministic mode; Math.random otherwise)

const TAU = Math.PI * 2;
const noise = () => rnd() * 2 - 1;
/** a = the one-pole coefficient for a cutoff of `fc` Hz */
const pole = (fc, sr) => 1 - Math.exp((-TAU * fc) / sr);
const peakOf = (a) => {
  let p = 1e-9;
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i]) > p) p = Math.abs(a[i]);
  return p;
};
/** `into += layer · weight / (the layer's own peak)`: every layer is mixed by what it should weigh, not by what its filter left of it */
function mix(into, layer, weight) {
  const k = weight / peakOf(layer);
  for (let i = 0; i < into.length; i++) into[i] += layer[i] * k;
}
/** noise under two one-poles whose cutoff is `fc(t)`, times `env(t)` */
function lowNoise(n, sr, fc, env) {
  const o = new Float32Array(n);
  let a = 0,
    b = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr,
      k = pole(fc(t), sr);
    a += k * (noise() - a);
    b += k * (a - b);
    o[i] = b * env(t);
  }
  return o;
}
/** noise through a band (a state-variable filter) centred on `fc(t)`, `q` = 1/Q, times `env(t)` */
function bandNoise(n, sr, fc, q, env) {
  const o = new Float32Array(n);
  let low = 0,
    band = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr,
      f = 2 * Math.sin((Math.PI * Math.min(fc(t), sr / 7)) / sr);
    low += f * band;
    const high = noise() - low - q * band;
    band += f * high;
    o[i] = band * env(t);
  }
  return o;
}
/** what is left of noise over `fc` Hz, trembling as flame does (`flick` Hz: how fast), times `env(t)` */
function hiss(n, sr, fc, flick, env) {
  const o = new Float32Array(n),
    k = pole(fc, sr),
    kf = pole(flick, sr);
  let a = 0,
    m = 0;
  for (let i = 0; i < n; i++) {
    const x = noise();
    a += k * (x - a);
    m += kf * (noise() - m);
    o[i] = (x - a) * Math.min(1.6, Math.max(0.25, 0.8 + m * 14)) * env(i / sr);
  }
  return o;
}
/** attack `a` s, then falling away with time constant `tau` */
const hit = (a, tau) => (t) => (1 - Math.exp(-t / a)) * Math.exp(-t / tau);
/** dense: driven into a soft clip, as a thing too loud for the air is */
function drive(a, g) {
  const p = peakOf(a);
  for (let i = 0; i < a.length; i++) a[i] = Math.tanh((a[i] / p) * g);
  return a;
}
function finish(ctx, x, sr) {
  const n = x.length,
    fade = Math.floor(sr * 0.12);
  for (let i = 0; i < n; i++) x[i] = Math.tanh(x[i] * 1.25);
  for (let i = 0; i < fade; i++) x[n - 1 - i] *= i / fade;
  const k = 0.95 / peakOf(x);
  for (let i = 0; i < n; i++) x[i] *= k;
  const buf = ctx.createBuffer(1, n, sr);
  buf.getChannelData(0).set(x);
  return buf;
}

/** LAVA GOING UP: boom, fwoosh, fire. `v` 0..1: which take (they run from short and sharp to long and roaring). */
function eruptTake(ctx, v) {
  const sr = ctx.sampleRate,
    dur = 2.1 + 0.9 * v,
    n = Math.floor(sr * dur),
    x = new Float32Array(n),
    tp = 0.16 + 0.16 * v + rnd() * 0.05, // (when the fwoosh is fullest: the fountain at its fastest)
    fall = 0.34 + 0.3 * v; // (how long it takes to die away)
  // the crust letting go
  mix(
    x,
    drive(
      lowNoise(n, sr, (t) => 45 + 700 * Math.exp(-t / 0.05), hit(0.005, 0.36 + 0.1 * v)),
      2.6,
    ),
    1,
  );
  // the ground under it
  mix(
    x,
    bandNoise(n, sr, () => 36, 0.22, hit(0.03, 0.55)),
    0.7,
  );
  // the fwoosh: swelling and climbing, then sinking
  const up = (t) => (t < tp ? Math.pow(t / tp, 1.5) : 0.25 + 0.75 * Math.exp(-(t - tp) / (fall * 1.3))),
    sw = (t) => (t < tp ? Math.pow(t / tp, 2) : Math.exp(-(t - tp) / fall));
  mix(
    x,
    bandNoise(n, sr, (t) => 220 + 1250 * up(t), 0.85, sw),
    0.95,
  );
  mix(
    x,
    bandNoise(n, sr, (t) => 600 + 2400 * up(t), 1.1, sw),
    0.09,
  );
  // the fire in it: a roar that trembles
  {
    const o = new Float32Array(n),
      k1 = pole(850, sr),
      k2 = pole(130, sr),
      kf = pole(16, sr);
    let a = 0,
      b = 0,
      m = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      a += k1 * (noise() - a);
      b += k2 * (a - b);
      m += kf * (noise() - m);
      o[i] = (a - b) * Math.min(1.5, Math.max(0.2, 0.75 + m * 16)) * (1 - Math.exp(-t / 0.1)) * Math.exp(-Math.max(0, t - 0.25) / (0.55 + 0.5 * v));
    }
    mix(x, o, 0.6);
  }
  // spatter: sparse snaps, thinning out
  {
    const o = new Float32Array(n),
      dec = Math.exp(-1 / (0.0012 * sr));
    let c = 0,
      last = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      if (t > 0.04 && rnd() < ((50 + 60 * v) * Math.exp(-t / 0.7)) / sr) c = (rnd() < 0.5 ? -1 : 1) * Math.pow(rnd(), 2);
      c *= dec;
      o[i] = c - last * 0.6; // (a little of the low taken out of it: a snap, not a thump)
      last = c;
    }
    mix(x, o, 0.17);
  }
  return finish(ctx, x, sr);
}

/** LAVA COMING DOWN INTO LAVA: the explosion of it. `v` 0..1: which take. */
function impactTake(ctx, v) {
  const sr = ctx.sampleRate,
    dur = 1.7 + 0.7 * v,
    n = Math.floor(sr * dur),
    x = new Float32Array(n);
  // the crack of it
  mix(
    x,
    lowNoise(n, sr, () => 3200, hit(0.0008, 0.011)),
    0.55,
  );
  // the explosion: everything at once, shutting down to almost nothing but weight
  mix(
    x,
    drive(
      lowNoise(n, sr, (t) => 38 + 1200 * Math.exp(-t / 0.032), hit(0.003, 0.42 + 0.16 * v)),
      3.2,
    ),
    1.1,
  );
  // the ground
  mix(
    x,
    bandNoise(n, sr, () => 33, 0.18, hit(0.02, 0.7)),
    0.85,
  );
  // thick stuff thrown out of thick stuff, and the glops that follow
  {
    const o = bandNoise(n, sr, (t) => 300 + 1300 * Math.exp(-t / 0.18), 0.9, hit(0.025, 0.2)),
      glops = 2 + Math.floor(rnd() * 3),
      p = peakOf(o);
    for (let g = 0; g < glops; g++) {
      const at = 0.1 + rnd() * 0.5,
        f0 = 250 + rnd() * 250,
        a = (0.35 + rnd() * 0.4) * p,
        gl = bandNoise(Math.floor(sr * 0.3), sr, (t) => f0 * (1 + 2.5 * t), 0.5, hit(0.008, 0.045)),
        gp = peakOf(gl),
        i0 = Math.floor(at * sr);
      for (let i = 0; i < gl.length && i0 + i < n; i++) o[i0 + i] += (gl[i] / gp) * a;
    }
    mix(x, o, 0.5);
  }
  // the rolling rumble an explosion leaves
  mix(
    x,
    lowNoise(
      n,
      sr,
      () => 210,
      (t) => (1 - Math.exp(-t / 0.09)) * Math.exp(-t / (0.5 + 0.3 * v)),
    ),
    0.4,
  );
  // and the hiss of it on the crust
  mix(
    x,
    hiss(n, sr, 3400, 22, (t) => (1 - Math.exp(-t / 0.06)) * Math.exp(-t / 0.5)),
    0.16,
  );
  return finish(ctx, x, sr);
}

/**
 * Makes the takes, one between each frame, into `out.erupt[]` and `out.impact[]` (which are played from as soon as there
 * is anything in them). Returns `out`.
 */
export function renderLava(ctx, takes = 4) {
  const out = { erupt: [], impact: [] },
    jobs = [];
  for (let i = 0; i < takes; i++) {
    const v = takes > 1 ? i / (takes - 1) : 0.5;
    jobs.push(
      () => out.erupt.push(eruptTake(ctx, v)),
      () => out.impact.push(impactTake(ctx, v)),
    );
  }
  const next = () => {
    const j = jobs.shift();
    if (!j) return;
    j();
    setTimeout(next, 0);
  };
  setTimeout(next, 0);
  return out;
}
