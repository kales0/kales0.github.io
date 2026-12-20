// First-boot GPU benchmark. Draws a fixed fragment-shader workload into an off-screen
// target on a throwaway context and times it, then maps the result to a quality tier.
// It only has to be roughly right: the renderer also watches real frame times and steps
// down a tier if the machine turns out to be struggling.
import { probeContext } from '../render/device/Probe.js';
const VS = `#version 300 es
void main(){ vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
const FS = `#version 300 es
precision highp float;
uniform float uSeed;
out vec4 o;
float h(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
void main(){
  vec3 p = vec3(gl_FragCoord.xy * 0.013, uSeed);
  float a = 0.0;
  for (int i = 0; i < 64; i++) {
    vec3 c = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    a += mix(mix(h(c), h(c + vec3(1, 0, 0)), f.x), mix(h(c + vec3(0, 1, 0)), h(c + vec3(1, 1, 0)), f.x), f.y) * 0.02;
    p = p * 1.07 + 0.31;
  }
  o = vec4(a, a * 0.5, uSeed, 1.0);
}`;

/** @returns {{ ms: number, gpu: string, tier: 'low'|'medium'|'high' } | null} */
export function benchmarkGPU() {
  // (every WebGL call goes through the probe, render/device/Probe.js: its context is lost in the `finally`, before Graphics
  //  makes the game's own. Deterministic mode never gets here: core/Settings.js marks the machine benchmarked.)
  let probe = null;
  try {
    probe = probeContext({ size: 16 });
    if (!probe) return null;
    const prog = probe.program(VS, FS);
    if (!prog) return null;
    probe.target(512);
    const u = { uSeed: 0 };
    const pass = (n, k) => {
      for (let i = 0; i < n; i++) {
        u.uSeed = k + i * 0.37;
        probe.draw(prog, u, 3);
      }
      probe.finish();
    };
    pass(1, 0); // warm-up: compile, upload, wake the GPU
    let best = Infinity;
    for (let run = 0; run < 3; run++) {
      const t0 = performance.now();
      pass(6, run + 1);
      const t = performance.now() - t0;
      if (t < best) best = t;
      if (t > 400) break; // clearly slow: no need to keep the user waiting
    }
    const gpu = probe.gpuName;
    const software = probe.software;
    const handheld = matchMedia('(pointer: coarse)').matches && Math.max(screen.width, screen.height) < 1400;
    let tier = best < 6 ? 'high' : best < 20 ? 'medium' : 'low';
    if (software) tier = 'low';
    else if (handheld && tier === 'high') tier = 'medium';
    return { ms: best, gpu, tier };
  } catch {
    return null;
  } finally {
    if (probe) probe.close();
  }
}
