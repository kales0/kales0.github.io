// First-boot GPU benchmark. Draws a fixed fragment-shader workload into an off-screen
// target on a throwaway context and times it, then maps the result to a quality tier.
// It only has to be roughly right: the renderer also watches real frame times and steps
// down a tier if the machine turns out to be struggling.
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
  let gl = null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 16;
    gl = canvas.getContext('webgl2', { antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    const S = 512;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, S, S);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.viewport(0, 0, S, S);
    gl.useProgram(prog);
    const seed = gl.getUniformLocation(prog, 'uSeed'),
      px = new Uint8Array(4);
    const pass = (n, k) => {
      for (let i = 0; i < n; i++) {
        gl.uniform1f(seed, k + i * 0.37);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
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
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || '');
    const software = /swiftshader|llvmpipe|software|basic render/i.test(gpu);
    const handheld = matchMedia('(pointer: coarse)').matches && Math.max(screen.width, screen.height) < 1400;
    let tier = best < 6 ? 'high' : best < 20 ? 'medium' : 'low';
    if (software) tier = 'low';
    else if (handheld && tier === 'high') tier = 'medium';
    return { ms: best, gpu, tier };
  } catch {
    return null;
  } finally {
    try {
      const lose = gl && gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
    } catch {
      /* ignore */
    }
  }
}
