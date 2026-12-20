// THE DEVICE (the render rebuild, stage 2: docs/shared/render-architecture-plan.md). One per WebGL context. Everything
// below drawing a scene that touches WebGL or three's renderer is to live here and nowhere else (the checklist of what is
// still outside is docs/shared/device-inventory.md, made by tools/device-inventory.mjs). Built a group at a time; so far:
//
//   GROUP 1, DEPTH AND SHADOWS (19 December)
//   device.depth      the depth buffer's way round (reversed float when the card can: Graphics.js has the why), the depth
//                     range a draw uses, given NEAR-TO-FAR (0 the eye, 1 the far plane, whichever way round the buffer is),
//                     and the one list of what follows a change of direction (the review tools' A/B only).
//   device.shadows    three's shadow pass, owned once. What the game needs of it is said to it, not done by wrapping it:
//                     meshes that only cast (`castsOnly`), the camera and depth range the maps are drawn with when the first
//                     render of a frame is not the world's (`drawWith`), rules that choose casters for the whole pass and per
//                     cascade (`addRule`), and watchers told when the pass and each cascade begin (`watch`, the profilers);
//                     and whether there are maps, soft or not, drawn when asked for (`setup`, `onRequest`, `drawNext`).
//                     IN STAGE 2 THIS IS A FACADE over one wrapper of three's `shadowMap.render` (and of `setRenderTarget`
//                     while something watches, and of each shadow light's `updateMatrices` while a rule asks per cascade),
//                     because the cascades are three's CSM addon, drawn inside `renderer.render()`. Cascades as declared
//                     passes come with stage 4, when CSM is re-implemented.
//
//   GROUP 3, STATS AND CAPS (19 December)
//   device.stats      what was drawn since the counts began: `calls`, `triangles`, `points`, `lines`, the `programs` linked
//                     (a list, three's own: read it, never change it in place), `textures` and `geometries` alive, `read()`
//                     all of them at once. ONE RULE for when the counts start again: at `pictureBegins()`, which
//                     Graphics.render calls first thing. So they are THE PICTURE'S: the cockpit, the world, the post chain.
//                     Passes drawn earlier in the game's frame (water's ripples, the sky's re-bake, in World.update) are not
//                     in them: every pass drawn with `device.draw` is also counted BY ITS NAME, for the game's frame
//                     (`stats.passes`, from `frameBegins()`, which the game's frame calls first thing). Nothing else resets
//                     either.
//   device.caps       what the card and browser can do, asked once: `maxAnisotropy`, `parallelCompile` (shaders linked off
//                     the main thread: KHR_parallel_shader_compile, hidden in deterministic mode).
//
//   GROUP 4, READBACKS, THE FENCE, TIMERS (19 December)
//   device.read(target, x, y, w, h, into)   a target's pixels into `into`, LATER: a promise (the card is not waited on; the
//                     copy is taken when it is asked for, so the target may be drawn into again at once). In deterministic
//                     mode it is done at once (the promise is already settled), so two loads draw the same frames.
//   device.finish()   wait here until the card has done everything asked of it (the profilers' timings: a wait, not a read)
//   device.picture    the drawn picture's size ({ width, height }); device.capture(ctx, ...)   copy it onto a 2d canvas, the
//                     arguments after the context as drawImage's after its image. In the same task as the frame it shows.
//   device.timers     the card's own clock, or null where the browser has none: begin() → a timing, end(), ready(t),
//                     ms(t) (and lets it go), drop(t), disjoint() (the clock was disturbed: the timings since are not to be
//                     believed). One timing runs at a time.
//   device.observeDraws(o) / unobserveDraws(o)   o.before(object, material, geometry) is told before each draw and
//                     o.after(token) after it, with what before gave back (the per-draw timings and census). Costs nothing
//                     while nothing observes. device.programOf(material): the shader program it was last drawn with.
//
//   GROUP 5a, PASSES (19 December)
//   device.draw(pass)   one pass: `{ name, scene, camera, target (null: the screen), face (a cube target's), clear (true:
//                     the target is cleared first, three's own clear; false: drawn over what is there), sort (the opaque
//                     order: a function, or null for three's own; left as it is if not given), depth ([near, far], near-to-far:
//                     device.depth.range; left as it is if not given), clearColor ([colour, alpha] to clear with, put back
//                     after), keep (true: the target stays bound after; else the one bound before is put back), noShadowMaps
//                     (true: this draw never draws the shadow maps, whatever is asked of them), toneMapping ('none' | 'aces')
//                     and exposure (for a pass drawn to the screen; put back after) }`. Made once
//                     by its owner and drawn as often as wanted (nothing is made per draw). Counted by name in
//                     `stats.passes`. device.draws(list, n): the first n of a list, one after another, the target bound
//                     before put back once at the end.
//
//   GROUP 5b, TARGETS AND THE CONTEXT (19 December)
//   device.target(w, h, desc) / device.cubeTarget(size, desc)   a target made from a DESCRIPTION in words, not three's
//                     constants: `{ color: 'byte' | 'half' | 'float', depth: false | true | 'texture' | 'float-texture',
//                     samples, filter: 'linear' | 'nearest' | 'mip', mipmaps }` (no depth, linear, no mipmaps unless said).
//                     device.like(target, w, h): one made as another is (the same program keys: Previews' warm-up).
//   device.pmrem() / device.cubeCamera(near, far, target)   three's environment-map maker and cube camera, made for this
//                     device (the first kept: its shaders are compiled once). device.environment(sceneOrFn, sigma, near, far):
//                     a one-off bake by a maker made for it and let go of after (shares nothing with the kept maker: group 6's
//                     fix). A function in place of the scene is called after the maker is made; the returned target is the
//                     caller's to dispose.
//   device.onLost(fn) / onRestored(fn) / off(fn)   the context dropped and given back. When it is lost the browser is asked to
//                     give it back; when it is back three makes every target and texture again as it is next used (all of
//                     them were made through three), and what was drawn once and kept (the sky) is the listener's to draw
//                     again. Nothing listens to the canvas itself.
//   Device.of(renderer)   the device of a renderer, or null (a draw callback is handed the renderer that draws it).
//   device.targetHeight()   the height of what is being drawn into: the target's, or the drawing buffer's.
//   device.caps.maxPointSize   the largest point the card draws.
//
//   GROUP 5c, COMPILING (19 December)
//   device.compile(object, camera, scene, target)   the shader programs an object needs, made now (three keys a program on the
//                     target's colour space, so the target the object will be drawn into is given; the one bound before is
//                     put back) → the set of its materials. device.compileAsync(object, camera, scene, target): the same
//                     without waiting for the driver → a promise (deterministic mode: made at once). device.ready(material):
//                     its program is linked (or it has none yet). device.upload(texture): handed to the card now.
//   device.releasePrograms(roots)   every material under the roots let go of its programs (a quality change: three keeps
//                     every variant a material has compiled until it is disposed).
//
//   GROUP 6, THE GARAGE AND THE TROPHY ROOM (19 December)
//   Each has a device of its own on its own context (`reverse: false`: the normal depth buffer), made with CREATION DEFAULTS:
//                     createDevice({ clearColor: [colour, alpha], toneMapping: 'none' | 'aces', exposure, ... }).
//   device.draw(pass) also takes `viewport` and `scissor`: [x, y, w, h] in the drawing buffer's own pixels (from its lower
//                     left), the part of the picture drawn into (a scissor also limits the pass's clear to it); both put back
//                     after. SCREEN PASSES ONLY (`target` null): three draws into a target through the target's own viewport
//                     and scissor, so a pass that gives a target and either of them is an error (thrown).
//   device.clear(rect)   the bound target or the screen cleared with the clear colour: all of it, or only [x, y, w, h]
//                     (drawing-buffer pixels).
//   device.size(w, h, pr)   the picture's size in CSS pixels, and the device pixels to one (left as it is if not given); the
//                     canvas's own style is left to the page.
//   device.dispose()  the device and its context let go of, deliberately: its loss is not heard (no listener told, the browser
//                     not asked to give it back).
//   (each stage calls `stats.pictureBegins()` at the start of each of its pictures: a card's portrait, the trophy board's frame)
//
// Until the other groups are built, `device.renderer` is three's renderer and the rest of the game still uses it.
import {
  ACESFilmicToneMapping,
  Color,
  NoToneMapping,
  CubeCamera,
  DepthTexture,
  FloatType,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  NearestFilter,
  PCFShadowMap,
  PCFSoftShadowMap,
  PMREMGenerator,
  RGBAFormat,
  UnsignedByteType,
  UnsignedIntType,
  Vector2,
  Vector4,
  WebGLCubeRenderTarget,
  WebGLRenderTarget,
  WebGLRenderer,
} from 'three';

const DEVICES = new WeakMap(); // (renderer → its device: `Device.of`)
const TYPES = { byte: UnsignedByteType, half: HalfFloatType, float: FloatType };
const TONES = { none: NoToneMapping, aces: ACESFilmicToneMapping };

/**
 * Make the device and its renderer. `reverse`: ask for the reversed depth buffer (it is used only where the card has
 * EXT_clip_control). `noClipControl`: behave as a browser without EXT_clip_control (a test of the fallback: `#noclip`).
 * The rest is three's WebGLRenderer options.
 */
export function createDevice({ reverse = true, noClipControl = false, deterministic = false, clearColor, toneMapping, exposure, ...options }) {
  // (only this device's context is told there is no clip control: the canvas hands three a context whose getExtension
  //  hides it; the garage's and trophy room's contexts are not touched)
  const cv = options.canvas;
  if (noClipControl && !cv) throw new Error('createDevice: noClipControl needs the canvas (the context made on it is the one told)');
  if (noClipControl) {
    const gc = cv.getContext.bind(cv);
    cv.getContext = (name, attrs) => {
      const gl = gc(name, attrs);
      if (gl && !gl.__noClip) {
        const ge = gl.getExtension.bind(gl);
        gl.getExtension = (n) => (n === 'EXT_clip_control' ? null : ge(n));
        gl.__noClip = true;
      }
      return gl;
    };
  }
  const dev = new Device(new WebGLRenderer({ ...options, reverseDepthBuffer: reverse }), { deterministic }),
    r = dev.renderer;
  if (clearColor) r.setClearColor(clearColor[0], clearColor[1]);
  if (toneMapping) r.toneMapping = TONES[toneMapping];
  if (exposure !== undefined) r.toneMappingExposure = exposure;
  return dev;
}

export class Device {
  /** The device of a renderer, or null. */
  static of(renderer) {
    return DEVICES.get(renderer) || null;
  }

  constructor(renderer, { deterministic = false } = {}) {
    this.renderer = renderer;
    DEVICES.set(renderer, this);
    this._lost = new Set();
    this._restored = new Set();
    const cv = renderer.domElement;
    if (cv && cv.addEventListener) {
      cv.addEventListener('webglcontextlost', (e) => {
        if (this._disposed) return; // (let go of on purpose: `dispose`)
        e.preventDefault(); // (so that the browser gives it back)
        for (const f of this._lost) f(e);
      });
      cv.addEventListener('webglcontextrestored', (e) => {
        if (this._disposed) return;
        for (const f of this._restored) f(e);
      });
    }
    this._det = deterministic;
    this._gl = renderer.getContext();
    this._px = new Uint8Array(4);
    this._observers = [];
    this.stats = new Stats(renderer);
    this.caps = new Caps(renderer);
    this.depth = new DepthPolicy(renderer);
    this.shadows = new ShadowPass(renderer, this.depth);
  }

  /** The card's own clock, or null where the browser has none (asked when first wanted: asking turns the extension on). */
  get timers() {
    if (this._timers === undefined) {
      const ext = this._gl.getExtension('EXT_disjoint_timer_query_webgl2');
      this._timers = ext ? new Timers(this._gl, ext) : null;
    }
    return this._timers;
  }

  /** A target from a description (see the head of this file). */
  target(w, h, d = {}) {
    return new WebGLRenderTarget(w, h, this._opts(w, h, d));
  }

  /** A cube target from a description. */
  cubeTarget(size, d = {}) {
    return new WebGLCubeRenderTarget(size, this._opts(size, size, d));
  }

  /** A target made as another is, at another size. */
  like(target, w, h) {
    const t = target.clone();
    t.setSize(w, h);
    return t;
  }

  _opts(w, h, d) {
    const o = {
      type: TYPES[d.color || 'byte'],
      format: RGBAFormat,
      depthBuffer: !!d.depth,
      stencilBuffer: false,
      samples: d.samples || 0,
      minFilter: d.filter === 'nearest' ? NearestFilter : d.filter === 'mip' ? LinearMipmapLinearFilter : LinearFilter,
      magFilter: d.filter === 'nearest' ? NearestFilter : LinearFilter,
      generateMipmaps: !!d.mipmaps,
    };
    if (d.depth === 'texture' || d.depth === 'float-texture') {
      const t = new DepthTexture(w, h, d.depth === 'float-texture' ? FloatType : UnsignedIntType);
      t.minFilter = t.magFilter = NearestFilter;
      o.depthTexture = t;
    }
    return o;
  }

  /** The programs an object needs, made now, keyed on `target`; → the set of its materials. */
  compile(object, camera, scene, target) {
    const r = this.renderer,
      prev = r.getRenderTarget();
    r.setRenderTarget(target || null);
    try {
      return r.compile(object, camera, scene);
    } finally {
      r.setRenderTarget(prev);
    }
  }

  /** The same without waiting for the driver: a promise (deterministic mode: made at once, in order). */
  compileAsync(object, camera, scene, target) {
    const r = this.renderer,
      prev = r.getRenderTarget();
    r.setRenderTarget(target || null);
    try {
      if (this._det) {
        r.compile(object, camera, scene);
        return Promise.resolve(object);
      }
      return r.compileAsync(object, camera, scene);
    } finally {
      r.setRenderTarget(prev);
    }
  }

  /** Is the material's program linked (or has it none yet)? */
  ready(material) {
    const pr = this.renderer.properties.get(material).currentProgram;
    return !pr || !pr.isReady || pr.isReady();
  }

  /** Hand a texture to the card now. */
  upload(texture) {
    this.renderer.initTexture(texture);
  }

  /** Every material under the roots (and their own depth and distance materials) lets go of its programs. → how many. */
  releasePrograms(roots) {
    const seen = new Set();
    for (const root of roots)
      if (root)
        root.traverse((o) => {
          const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
          for (const m of ms) seen.add(m);
          if (o.customDepthMaterial) seen.add(o.customDepthMaterial);
          if (o.customDistanceMaterial) seen.add(o.customDistanceMaterial);
        });
    for (const m of seen) m.dispose();
    return seen.size;
  }

  /** Three's environment-map maker for this device (one, kept: its shaders are compiled once). */
  pmrem() {
    return this._pmrem || (this._pmrem = new PMREMGenerator(this.renderer));
  }

  /** A scene baked once into an environment map (the target; its `.texture` is the map) by a maker of its own, made for this
   *  bake and let go of after it: not the kept `pmrem()`. (Each maker three makes creates objects, each with an id drawn from
   *  Math.random, deterministic mode's one seeded stream: a bake shares nothing with later bakes, so the objects made, and the
   *  numbers drawn, are the same whoever bakes next.) `scene` may be a function giving the scene: it is then made after the
   *  maker, as three's own order has it (`new PMREMGenerator(r).fromScene(new RoomEnvironment())`). */
  environment(scene, sigma = 0, near, far) {
    const pm = new PMREMGenerator(this.renderer);
    try {
      return pm.fromScene(typeof scene === 'function' ? scene() : scene, sigma, near, far);
    } finally {
      pm.dispose();
    }
  }

  /** Three's cube camera (six cameras, one a face) for a cube target. */
  cubeCamera(near, far, target) {
    return new CubeCamera(near, far, target);
  }

  /** `fn` when the context is lost / given back; `off(fn)` takes it away from both. */
  onLost(fn) {
    this._lost.add(fn);
  }
  onRestored(fn) {
    this._restored.add(fn);
  }
  off(fn) {
    this._lost.delete(fn);
    this._restored.delete(fn);
  }

  /** The picture's size in CSS pixels, and (if given) the device pixels to one; the canvas's style is left to the page. */
  size(w, h, pr) {
    const r = this.renderer;
    if (pr !== undefined) r.setPixelRatio(pr);
    r.setSize(w, h, false);
  }

  /** Let the device and its context go, on purpose: the loss is not heard and the context is not asked back. */
  dispose() {
    this._disposed = true;
    this._lost.clear();
    this._restored.clear();
    if (this._pmrem) this._pmrem.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  /** Clear the bound target (or the screen) with the clear colour: all of it, or only `rect` ([x, y, w, h], device pixels). */
  clear(rect) {
    const r = this.renderer,
      st = r.getScissorTest();
    let sc = null;
    if (rect) {
      sc = r.getScissor(this._sc0 || (this._sc0 = new Vector4()));
      const k = r.getPixelRatio();
      r.setScissor(rect[0] / k, rect[1] / k, rect[2] / k, rect[3] / k);
    }
    r.setScissorTest(!!rect);
    try {
      r.clear();
    } finally {
      if (sc) r.setScissor(sc);
      r.setScissorTest(st);
    }
  }

  /** Device pixels to a CSS pixel of the picture. */
  get pixelRatio() {
    return this.renderer.getPixelRatio();
  }

  /** The height of what is being drawn into: the bound target's, or the drawing buffer's. */
  targetHeight() {
    const rt = this.renderer.getRenderTarget();
    return rt ? rt.height : this.renderer.getDrawingBufferSize(this._v2 || (this._v2 = new Vector2())).y;
  }

  /** Draw one pass (see the head of this file). */
  draw(p) {
    const r = this.renderer;
    if (p.keep) return this._one(p);
    const prev = r.getRenderTarget(),
      prevFace = r.getActiveCubeFace();
    try {
      this._one(p);
    } finally {
      r.setRenderTarget(prev, prevFace);
    }
  }

  /** Draw the first n passes of a list, one after another; the target bound before is put back once, at the end. */
  draws(list, n = list.length) {
    const r = this.renderer,
      prev = r.getRenderTarget(),
      prevFace = r.getActiveCubeFace();
    try {
      for (let i = 0; i < n; i++) this._one(list[i]);
    } finally {
      r.setRenderTarget(prev, prevFace);
    }
  }

  _one(p) {
    if ((p.viewport || p.scissor) && p.target) throw new Error(`device.draw('${p.name}'): viewport and scissor are for passes drawn to the screen`);
    const r = this.renderer,
      info = r.info.render,
      ac = r.autoClear,
      c0 = info.calls,
      t0 = info.triangles;
    let cc = null,
      ca = 1;
    if (p.depth) this.depth.range(p.depth[0], p.depth[1]);
    if (p.sort !== undefined) r.setOpaqueSort(p.sort);
    if (p.clearColor) {
      cc = r.getClearColor(this._cc || (this._cc = new Color()));
      ca = r.getClearAlpha();
      r.setClearColor(p.clearColor[0], p.clearColor[1]);
    }
    r.setRenderTarget(p.target || null, p.face || 0);
    r.autoClear = !!p.clear;
    if (p.noShadowMaps) this.shadows._hold = true;
    const tm = r.toneMapping,
      ex = r.toneMappingExposure;
    if (p.toneMapping) r.toneMapping = TONES[p.toneMapping];
    if (p.exposure !== undefined) r.toneMappingExposure = p.exposure;
    // (a part of the picture: three's viewport and scissor are in CSS pixels, the pass's in the drawing buffer's)
    let vp = null,
      sc = null,
      st = false;
    if (p.viewport || p.scissor) {
      const k = r.getPixelRatio();
      if (p.viewport) {
        vp = r.getViewport(this._vp || (this._vp = new Vector4()));
        r.setViewport(p.viewport[0] / k, p.viewport[1] / k, p.viewport[2] / k, p.viewport[3] / k);
      }
      if (p.scissor) {
        sc = r.getScissor(this._sc || (this._sc = new Vector4()));
        st = r.getScissorTest();
        r.setScissor(p.scissor[0] / k, p.scissor[1] / k, p.scissor[2] / k, p.scissor[3] / k);
        r.setScissorTest(true);
      }
    }
    try {
      r.render(p.scene, p.camera);
    } finally {
      if (vp) r.setViewport(vp);
      if (sc) {
        r.setScissor(sc);
        r.setScissorTest(st);
      }
      this.shadows._hold = false;
      r.toneMapping = tm;
      r.toneMappingExposure = ex;
      r.autoClear = ac;
      if (cc) r.setClearColor(cc, ca);
      this.stats._count(p.name, info.calls - c0, info.triangles - t0);
    }
  }

  /** A target's pixels into `into`, later (deterministic mode: at once). Resolves with `into`. */
  read(target, x, y, w, h, into) {
    const r = this.renderer;
    if (this._det) {
      this._gl.bindBuffer(this._gl.PIXEL_PACK_BUFFER, null); // (as in `finish`)
      r.readRenderTargetPixels(target, x, y, w, h, into);
      return Promise.resolve(into);
    }
    return r.readRenderTargetPixelsAsync(target, x, y, w, h, into);
  }

  /** Wait until the card has finished everything asked of it so far. */
  finish() {
    const gl = this._gl;
    // (a read still on its way (`read`, the light meter's) leaves three's pixel buffer bound, and a read into memory is then
    //  refused and waits for nothing: unbound first. three binds its buffer again before it takes the read's answer.)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, this._px);
  }

  /** The drawn picture's size, as it is when asked (`width`, `height`). */
  get picture() {
    if (!this._picture) {
      const c = this.renderer.domElement;
      this._picture = {
        get width() {
          return c.width;
        },
        get height() {
          return c.height;
        },
      };
    }
    return this._picture;
  }

  /** Copy the drawn picture onto a 2d context: `capture(ctx, dx, dy)`, or with drawImage's other forms of arguments. */
  capture(ctx, ...a) {
    ctx.drawImage(this.renderer.domElement, ...a);
  }

  /** Be told of each draw: `o.before(object, material)` → a token, `o.after(token)`. */
  observeDraws(o) {
    if (this._observers.includes(o)) return;
    this._observers.push(o);
    if (this._observers.length === 1) {
      const r = this.renderer,
        rbd = r.renderBufferDirect,
        O = this._observers,
        dev = this;
      this._rbd = rbd;
      r.renderBufferDirect = function (cam, sc, geo, mat, ob, grp) {
        if (O.length === 1) {
          // (the usual case, one observer: nothing made per draw)
          // (an observer that fails never stops the draw)
          const o = O[0];
          let t;
          try {
            t = o.before(ob, mat, geo);
          } catch (e) {
            dev._observerFault(e);
            return rbd.apply(this, arguments);
          }
          try {
            return rbd.apply(this, arguments);
          } finally {
            o.after(t);
          }
        }
        const t = [];
        try {
          for (const x of O) t.push(x.before(ob, mat, geo));
        } catch (e) {
          dev._observerFault(e);
        }
        try {
          return rbd.apply(this, arguments);
        } finally {
          for (let i = t.length - 1; i >= 0; i--) O[i].after(t[i]);
        }
      };
      this._rbdOwn = r.renderBufferDirect;
    }
  }

  /** The shader program a material was last drawn with (for the review tools' count of program changes). */
  programOf(material) {
    return this.renderer.properties.get(material).currentProgram;
  }

  /** Stop telling `o` (the draws are not watched at all once nothing observes them). */
  unobserveDraws(o) {
    const i = this._observers.indexOf(o);
    if (i < 0) return;
    this._observers.splice(i, 1);
    if (this._observers.length) return;
    const r = this.renderer;
    // (put back only if the draw call is still ours: something that wrapped it since would otherwise be dropped)
    if (r.renderBufferDirect === this._rbdOwn) r.renderBufferDirect = this._rbd;
    else console.warn('[device] the draw call was wrapped again after the device: left as it is');
  }

  _observerFault(e) {
    if (!this._faulted) console.warn('[device] a draw observer failed (the draw went ahead):', e);
    this._faulted = true;
  }
}

// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// TIMERS (the card's clock: EXT_disjoint_timer_query_webgl2)
class Timers {
  constructor(gl, ext) {
    this._gl = gl;
    this._ext = ext;
  }
  /** Start a timing (one at a time: a second while one runs is refused, as the card would refuse it silently). */
  begin() {
    if (this._running) throw new Error('timers: one timing at a time');
    this._running = true;
    const q = this._gl.createQuery();
    this._gl.beginQuery(this._ext.TIME_ELAPSED_EXT, q);
    return q;
  }
  /** End the timing running. */
  end() {
    this._running = false;
    this._gl.endQuery(this._ext.TIME_ELAPSED_EXT);
  }
  /** Has the card answered? */
  ready(t) {
    return !!this._gl.getQueryParameter(t, this._gl.QUERY_RESULT_AVAILABLE);
  }
  /** Its milliseconds; the timing is let go. */
  ms(t) {
    const ns = this._gl.getQueryParameter(t, this._gl.QUERY_RESULT);
    this._gl.deleteQuery(t);
    return ns / 1e6;
  }
  /** Let a timing go unread. */
  drop(t) {
    this._gl.deleteQuery(t);
  }
  /** Was the clock disturbed since it was last asked? */
  disjoint() {
    return !!this._gl.getParameter(this._ext.GPU_DISJOINT_EXT);
  }
}

// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// STATS (three's own counters, read here and only here; three counts each draw as it is made)
class Stats {
  constructor(r) {
    this._info = r.info;
    r.info.autoReset = false; // (the counts are the picture's, not the last render call's: `pictureBegins`)
    /** Each pass drawn since the game's frame began, by name: `{ calls, triangles, draws }` (`frameBegins`). A picture drawn
     *  outside the game's frame (a review tool's `gfx.render`) adds to them. The objects are reused from frame to frame: to
     *  keep the counts, take `readPasses()`. */
    this.passes = new Map();
    this._spare = [];
  }
  /** The picture begins (Graphics.render): the picture's counts start again. */
  pictureBegins() {
    this._info.reset();
  }
  /** The game's frame begins: the passes' counts start again. */
  frameBegins() {
    for (const v of this.passes.values()) this._spare.push(v);
    this.passes.clear();
  }
  _count(name, calls, triangles) {
    let e = this.passes.get(name);
    if (!e) {
      e = this._spare.pop() || {};
      e.calls = e.triangles = e.draws = 0;
      this.passes.set(name, e);
    }
    e.calls += calls;
    e.triangles += triangles;
    e.draws++;
  }
  /** The passes' counts as a plain object (for storing). */
  readPasses() {
    const o = {};
    for (const [k, v] of this.passes) o[k] = { calls: v.calls, triangles: v.triangles, draws: v.draws };
    return o;
  }
  /** Frames drawn since the start (three's count). */
  get frame() {
    return this._info.render.frame;
  }
  get calls() {
    return this._info.render.calls;
  }
  get triangles() {
    return this._info.render.triangles;
  }
  get points() {
    return this._info.render.points;
  }
  get lines() {
    return this._info.render.lines;
  }
  /** The shader programs linked and alive (three's own list, each with `name`, `type`, `cacheKey`: read it, do not sort or
   *  filter it in place). */
  get programs() {
    return this._info.programs || [];
  }
  get textures() {
    return this._info.memory.textures;
  }
  get geometries() {
    return this._info.memory.geometries;
  }
  /** All of them at once (`programs` as a count). */
  read() {
    const i = this._info;
    return {
      calls: i.render.calls,
      triangles: i.render.triangles,
      points: i.render.points,
      lines: i.render.lines,
      programs: (i.programs || []).length,
      textures: i.memory.textures,
      geometries: i.memory.geometries,
    };
  }
}

// CAPS
class Caps {
  constructor(r) {
    this._r = r;
    this.maxAnisotropy = r.capabilities.getMaxAnisotropy();
  }
  /** The largest point the card draws, in pixels (asked once). */
  get maxPointSize() {
    if (this._mps === undefined) {
      const gl = this._r.getContext();
      this._mps = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1] || 64;
    }
    return this._mps;
  }
  /** Shaders link off the main thread (asked the first time it is wanted: asking turns the extension on). */
  get parallelCompile() {
    if (this._pc === undefined) this._pc = !!this._r.extensions.has('KHR_parallel_shader_compile');
    return this._pc;
  }
}

// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// DEPTH
class DepthPolicy {
  constructor(r) {
    this._r = r;
    this._gl = r.getContext();
    this._followers = new Set();
    this._range = [0, 1]; // (near-to-far, as last asked for)
    /** Is the depth buffer the reversed float one (near 1, far 0)? */
    this.reversed = r.capabilities.reverseDepthBuffer === true && r.state.buffers.depth.getReversed() === true;
    /** Can it be turned round (for the review tools' A/B)? Only where it started reversed. */
    this.canReverse = this.reversed;
    this._rev = this.reversed; // (the direction the GL state is in now: the shadow pass draws the old way round)
    if (this.reversed) this._reverseState();
  }

  /** Draw in this slice of the depth range, NEAR-TO-FAR (0 at the eye, 1 at the far plane), whichever way the buffer runs. */
  range(near, far) {
    this._range[0] = near;
    this._range[1] = far;
    if (this.reversed) this._gl.depthRange(1 - far, 1 - near);
    else this._gl.depthRange(near, far);
  }

  /** `fn(reversed)` is called whenever the direction changes (once for each function, however often it is given). */
  follow(fn) {
    this._followers.add(fn);
  }

  /** FOR THE REVIEW TOOLS ONLY: the old way round and back within one frozen moment, so `__review.flicker` can compare the
   *  two on exactly the same picture (the depth texture stays a float: near 1 a float has the old 24 bits' steps). */
  setMode(v) {
    v = !!v;
    if (!this.canReverse || v === this.reversed) return;
    this.reversed = v;
    this._setRev(v);
    for (const f of this._followers) f(v);
  }

  // What the reversed depth buffer needs that three r170 does not do by itself.
  _reverseState() {
    const r = this._r,
      gl = this._gl,
      depth = r.state.buffers.depth,
      clip = r.extensions.get('EXT_clip_control');
    this._setRev = (v) => {
      depth.setReversed(v);
      // (three r170's setReversed sets the clip control the WRONG WAY ROUND (it tests the old state): reversed got -1..1, so
      //  every depth landed near 0.5 of the buffer, where a float has no more steps than the old 24 bits. Set here.)
      clip.clipControlEXT(clip.LOWER_LEFT_EXT, v ? clip.ZERO_TO_ONE_EXT : clip.NEGATIVE_ONE_TO_ONE_EXT);
      gl.clearDepth(v ? 0 : 1); // (three keeps the clear value already turned round and turns it again on every switch)
      this._rev = v;
      this._polyApply();
    };
    clip.clipControlEXT(clip.LOWER_LEFT_EXT, clip.ZERO_TO_ONE_EXT);
    gl.clearDepth(0);
    // (POLYGON OFFSETS, which pull a decal, a lamp face or the water's edge towards the eye, push it away when near is 1: they
    //  are turned round. And a float buffer's unit is a part in eight million of the depth at hand, not a fixed step, so the
    //  units are scaled: x48 holds a decal clear by about as much as before at 100 m and a few centimetres at 1 km, where the
    //  24-bit step had grown to 40 cm and pulled distant decals through what stood in front of them.)
    //  three remembers the last offset it asked for and does not ask again, so on every switch of direction the one in force is
    //  asked for again the new way round (else the first offset after the shadow pass stayed unturned and pushed decals away).)
    const po = gl.polygonOffset.bind(gl),
      last = [0, 0],
      apply = () => (this._rev ? po(-last[0], -last[1] * 48) : po(last[0], last[1]));
    gl.polygonOffset = (f, u) => {
      last[0] = f;
      last[1] = u;
      apply();
    };
    this._polyApply = apply;
  }
}

// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// SHADOWS
// The pass runs, from the outside in: watchers told it begins; each rule's `begin`; the casts-only meshes shown; the camera
// and depth range of `drawWith`; the old way round, when the buffer is reversed (three r170's shadow lookup compares against
// an unreversed projection); three's own pass. Before each cascade (a shadow light's `updateMatrices`), each rule's
// `cascade`; each time a shadow map becomes the target, the watchers' `cascade`. Then all of it undone in the reverse order.
// None of it runs for a call of the pass that draws nothing (shadows off, or not asked for this frame).
class ShadowPass {
  constructor(r, depth) {
    this._r = r;
    this._depth = depth;
    this._castsOnly = new Set();
    this._rules = [];
    this._watchers = [];
    this._cam = null;
    this._camRange = null;
    this._lights = null;
    /** True while the shadow maps are being drawn. */
    this.drawing = false;
    const sm = r.shadowMap,
      inner = sm.render.bind(sm);
    sm.render = (lights, scene, camera) => {
      if (this._hold) return; // (a pass that never draws the maps: they stay as they are, and still to be drawn if asked)
      if (!sm.enabled || !sm.needsUpdate) return inner(lights, scene, camera);
      this._run(inner, lights, scene, camera);
    };
  }

  /** Shadow maps on or off, soft (PCF soft) or not (PCF). */
  setup({ enabled, soft }) {
    const sm = this._r.shadowMap;
    sm.enabled = !!enabled;
    sm.type = soft ? PCFSoftShadowMap : PCFShadowMap;
  }

  /** Draw the maps only when asked for (`drawNext`), not in every render. */
  onRequest() {
    this._r.shadowMap.autoUpdate = false;
  }

  /** The maps are drawn in the next render (the frame's first), if shadows are on. */
  drawNext() {
    const sm = this._r.shadowMap;
    sm.needsUpdate = sm.enabled;
  }

  /** Meshes whose material is shown only while the shadow maps are drawn: they cast, and draw nothing in the picture. */
  castsOnly(mesh) {
    this._castsOnly.add(mesh);
    mesh.material.visible = false;
  }

  /** Draw the maps with this camera's layers and in this depth range (near-to-far: required) until `drawWith(null)`. For a
   *  frame whose first render is not the world's (the cockpit drawn first: the maps are drawn in the first render of a frame).
   *  The range before the pass is put back after it: it must have been set through `range` (nothing outside the device sets
   *  the GL depth range: tools/device-inventory.mjs lists any that does). */
  drawWith(camera, range) {
    if (camera && !(range && range.length === 2)) throw new Error('drawWith: give the depth range the maps are drawn in');
    this._cam = camera;
    this._camRange = camera ? range : null;
  }

  /** A rule choosing casters: `{ begin(), cascade(shadow, light), end() }`, each optional. Rules run in the order given. */
  addRule(rule) {
    if (!this._rules.includes(rule)) this._rules.push(rule);
  }

  /** Take a rule away. */
  removeRule(rule) {
    const i = this._rules.indexOf(rule);
    if (i >= 0) this._rules.splice(i, 1);
  }

  /** Stop telling a watcher. */
  unwatch(w) {
    const i = this._watchers.indexOf(w);
    if (i >= 0) this._watchers.splice(i, 1);
  }

  /** A watcher of the pass: `{ begin(), cascade(), end() }`, each optional (the profilers' timings). */
  watch(w) {
    if (this._watchers.includes(w)) return;
    this._watchers.push(w);
    if (!this._rtHooked) this._hookTargets();
  }

  _run(inner, lights, scene, camera) {
    const W = this._watchers,
      R = this._rules;
    this.drawing = true;
    this._lights = lights;
    for (const w of W) if (w.begin) w.begin();
    let ruled = 0;
    try {
      if (R.some((x) => x.cascade)) this._hookLights(lights);
      for (; ruled < R.length; ruled++) if (R[ruled].begin) R[ruled].begin();
      for (const m of this._castsOnly) m.material.visible = true;
      try {
        const cam = this._cam || camera,
          prev = this._cam ? [this._depth._range[0], this._depth._range[1]] : null;
        if (prev) this._depth.range(this._camRange[0], this._camRange[1]);
        try {
          const d = this._depth;
          if (d.reversed) {
            d._setRev(false);
            try {
              inner(lights, scene, cam);
            } finally {
              d._setRev(true);
            }
          } else inner(lights, scene, cam);
        } finally {
          if (prev) this._depth.range(prev[0], prev[1]);
        }
      } finally {
        for (const m of this._castsOnly) m.material.visible = false;
      }
    } finally {
      for (let i = ruled - 1; i >= 0; i--) if (R[i].end) R[i].end();
      this.drawing = false;
      this._lights = null;
      for (let i = W.length - 1; i >= 0; i--) if (W[i].end) W[i].end();
    }
  }

  // (each shadow light's matrices are set before each of its maps is drawn: the rules choose that cascade's casters there.
  //  Put on each light once; lights made anew after a quality change (Graphics._buildLights) get it at their first pass.)
  _hookLights(lights) {
    for (const l of lights) {
      const sh = l.shadow;
      if (!sh || sh.__devHook) continue;
      const um = sh.updateMatrices,
        pass = this;
      sh.updateMatrices = function (light, vp) {
        um.call(this, light, vp);
        if (pass.drawing) for (const x of pass._rules) if (x.cascade) x.cascade(this, light);
      };
      sh.__devHook = true;
    }
  }

  // (each cascade begins by setting its shadow map as the target)
  _hookTargets() {
    this._rtHooked = true;
    const r = this._r,
      setRT = r.setRenderTarget.bind(r);
    r.setRenderTarget = (rt, ...a) => {
      if (this.drawing && rt && this._lights && this._lights.some((l) => l.shadow && l.shadow.map === rt))
        for (const w of this._watchers) if (w.cascade) w.cascade();
      return setRT(rt, ...a);
    };
  }
}
