// THE PROBE (the render rebuild, stage 2: docs/shared/render-architecture-plan.md). A THROWAWAY WebGL2 context, made before
// the game's own one, for measuring the card (today only the first-boot benchmark, core/Benchmark.js). It is not the device:
// it has no three, no renderer and no scene, only raw WebGL, and it is lost again (close) before Graphics makes the real
// context, so the two never live side by side.
//
//   GROUP 7, THE BENCHMARK'S CONTEXT (19 December)
//   probeContext(opts)   a small canvas (`opts.size` px square, 16 if not given) and its webgl2 context, asked for with no
//                     antialiasing, depth or stencil and the high-performance card; null where there is no WebGL2.
//   probe.program(vs, fs)   a program compiled and linked from two GLSL sources; null if it does not link.
//   probe.target(size)   an off-screen colour target (`size` px square, RGBA8, texStorage2D), bound and made the viewport.
//   probe.draw(prog, uniforms, n)   n vertices drawn as triangles with no buffers (the shader makes them from gl_VertexID),
//                     after setting each float uniform in `uniforms` (name → number; locations looked up once per program).
//   probe.finish()    wait until the card has done everything asked of it: a 1-px readPixels (a wait, not a read).
//   probe.gpuName     the card's name (WEBGL_debug_renderer_info's unmasked renderer, else RENDERER); probe.software: it is
//                     a software renderer (SwiftShader, llvmpipe, ...). Asked when first read.
//   probe.close()     the context let go at once (WEBGL_lose_context). Call it in a `finally`.
const SOFTWARE = /swiftshader|llvmpipe|software|basic render/i;

export function probeContext(opts = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = opts.size || 16;
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const locations = new Map(); // program → Map(uniform name → location)
  const px = new Uint8Array(4);
  let current = null,
    gpu = null;
  const shader = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const name = () => {
    if (gpu === null) {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      gpu = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || '');
    }
    return gpu;
  };
  return {
    program(vs, fs) {
      const prog = gl.createProgram();
      gl.attachShader(prog, shader(gl.VERTEX_SHADER, vs));
      gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
      locations.set(prog, new Map());
      return prog;
    },
    target(size) {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, size, size);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.viewport(0, 0, size, size);
    },
    draw(prog, uniforms, n) {
      if (prog !== current) {
        gl.useProgram(prog);
        current = prog;
      }
      const loc = locations.get(prog);
      for (const k in uniforms) {
        if (!loc.has(k)) loc.set(k, gl.getUniformLocation(prog, k));
        gl.uniform1f(loc.get(k), uniforms[k]);
      }
      gl.drawArrays(gl.TRIANGLES, 0, n);
    },
    finish() {
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    },
    get gpuName() {
      return name();
    },
    get software() {
      return SOFTWARE.test(name());
    },
    close() {
      try {
        const lose = gl.getExtension('WEBGL_lose_context');
        if (lose) lose.loseContext();
      } catch {
        /* ignore */
      }
    },
  };
}
