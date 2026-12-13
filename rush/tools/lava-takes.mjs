// What is in the lava's sounds (audio/LavaSounds.js)? Makes each take as the game does and prints: length, RMS, the level
// every 0.2 s (dB), and how the energy is shared between four bands (under 100 Hz, 100-400, 400-2000, over 2000), in the first
// 0.25 s and after it. `node tools/lava-takes.mjs [out.wav dir]` also writes each as a WAV to listen to.
import { writeFileSync, mkdirSync } from 'node:fs';
const sr = 48000;
globalThis.setTimeout = (f) => f();
const ctx = {
  sampleRate: sr,
  createBuffer: (c, n) => ({
    d: new Float32Array(n),
    duration: n / sr,
    getChannelData() {
      return this.d;
    },
  }),
};
const { renderLava } = await import('../src/audio/LavaSounds.js');
const out = renderLava(ctx, 4);
const dB = (x) => (10 * Math.log10(x + 1e-12)).toFixed(0);
const bands = (x, i0, i1) => {
  // four one-pole splits: rough, but enough to say where the weight is
  const fc = [100, 400, 2000],
    k = fc.map((f) => 1 - Math.exp((-2 * Math.PI * f) / sr)),
    st = [0, 0, 0, 0, 0, 0],
    e = [0, 0, 0, 0];
  for (let i = i0; i < i1; i++) {
    const lp = [];
    for (let b = 0; b < 3; b++) {
      st[b * 2] += k[b] * (x[i] - st[b * 2]);
      st[b * 2 + 1] += k[b] * (st[b * 2] - st[b * 2 + 1]);
      lp.push(st[b * 2 + 1]);
    }
    e[0] += lp[0] ** 2;
    e[1] += (lp[1] - lp[0]) ** 2;
    e[2] += (lp[2] - lp[1]) ** 2;
    e[3] += (x[i] - lp[2]) ** 2;
  }
  const s = e[0] + e[1] + e[2] + e[3];
  return e.map((v) => Math.round((100 * v) / s) + '%').join(' ');
};
const dir = process.argv[2];
if (dir) mkdirSync(dir, { recursive: true });
for (const kind of ['erupt', 'impact'])
  out[kind].forEach((b, n) => {
    const x = b.d;
    let bad = 0,
      s = 0;
    for (const v of x) {
      if (!Number.isFinite(v)) bad++;
      s += v * v;
    }
    const env = [];
    for (let i = 0; i + sr * 0.2 <= x.length; i += sr * 0.2) {
      let e = 0;
      for (let j = i; j < i + sr * 0.2; j++) e += x[j] * x[j];
      env.push(dB(e / (sr * 0.2)));
    }
    console.log(
      `${kind} ${n}: ${b.duration.toFixed(2)} s  rms ${dB(s / x.length)} dB  bad ${bad}\n   level ${env.join(' ')}\n   bands first 0.25 s: ${bands(x, 0, sr * 0.25)}   after: ${bands(x, sr * 0.25, x.length)}`,
    );
    if (dir) {
      const w = Buffer.alloc(44 + x.length * 2);
      w.write('RIFF', 0);
      w.writeUInt32LE(36 + x.length * 2, 4);
      w.write('WAVEfmt ', 8);
      w.writeUInt32LE(16, 16);
      w.writeUInt16LE(1, 20);
      w.writeUInt16LE(1, 22);
      w.writeUInt32LE(sr, 24);
      w.writeUInt32LE(sr * 2, 28);
      w.writeUInt16LE(2, 32);
      w.writeUInt16LE(16, 34);
      w.write('data', 36);
      w.writeUInt32LE(x.length * 2, 40);
      for (let i = 0; i < x.length; i++) w.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i])) * 32767), 44 + i * 2);
      writeFileSync(`${dir}/${kind}-${n}.wav`, w);
    }
  });
