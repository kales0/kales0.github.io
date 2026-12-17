// Renderer, cameras, lighting and the frame graph.
//
// Frame, from the seat: shadow cascades → cockpit pass into a reserved depth slice (the classic
// view-model trick: the dash never clips into scenery, keeps its own stable FOV, and post can
// tell "car interior" from "world") → world pass (HDR, MSAA) → PostFX chain. The cockpit is
// drawn FIRST since round 17, so that the world under the nose is never shaded (see `render`,
// THE NOSE FIRST; `__perf.noNoseFirst` draws the world first, as it was). The shadow maps are
// drawn inside whichever of the two is the first render of the frame. From the chase view
// there is no cockpit pass.
import {
  Color,
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  Matrix4,
  NoToneMapping,
  PCFShadowMap,
  PCFSoftShadowMap,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';
import { CSM } from 'three/examples/jsm/csm/CSM.js';
import { PostFX, COCKPIT_DEPTH } from './PostFX.js';
import { PX } from '../core/Px.js';
import { setSurfaceRelief } from './SurfaceTex.js';
import { installGpuBy } from './CardProf.js';

/**
 * Add a hook to a material's shader, keeping whatever hook it has (the shadow system's, or an accessor's, which then runs it
 * after what is beneath). Returns the material.
 */
export function addHook(mat, fn) {
  const d = Object.getOwnPropertyDescriptor(mat, 'onBeforeCompile');
  if (d && d.get) {
    // (an accessor: ours goes on top of it, and what is set into the slot still goes to it)
    const get = d.get,
      set = d.set;
    Object.defineProperty(mat, 'onBeforeCompile', {
      configurable: true,
      get: () => (sh, r) => {
        const f = get.call(mat);
        if (f) f(sh, r);
        fn(sh, r);
      },
      set: (f) => set && set.call(mat, f),
    });
  } else if (d && d.value && d.value._shadow) {
    // (registered under the shadow system: ours joins the material's own, which runs before the shadow system's)
    const own = mat.userData.ownHook;
    mat.userData.ownHook = own
      ? function (sh, r) {
          own.call(this, sh, r);
          fn(sh, r);
        }
      : fn;
  } else if (d && d.value) {
    const below = d.value;
    mat.onBeforeCompile = function (sh, r) {
      below.call(this, sh, r);
      fn(sh, r);
    };
  } else mat.onBeforeCompile = fn;
  mat.needsUpdate = true;
  return mat;
}
import { clamp, damp } from '../core/math.js';

/** Shared sun direction. Mutated in place by the sky when the time of day changes. */
export const SUN_DIR = new Vector3(Math.sin(0.34) * Math.cos(0.2), Math.sin(0.2), -Math.cos(0.34) * Math.cos(0.2)).normalize();
const SUN_COLOR = new Color(1.0, 0.7, 0.43);

export class Graphics {
  constructor(canvas, settings) {
    this.canvas = canvas;
    this.settings = settings;
    installGpuBy(); // (a measuring tool for the console: render/CardProf.js)
    const q = (this.q = settings.quality);
    setSurfaceRelief(q.relief !== false); // (the grain's relief: render/SurfaceTex.js)

    // THE DEPTH BUFFER IS REVERSED AND FLOATING POINT where the browser can (EXT_clip_control: near is 1, far is 0, kept in a
    // 32-bit float). The distance flicker the owner reported ("stuff in the distance is flickering bad .. zfighting at
    // distance maybe?") was the old buffer running out: near 0.6 m, far 90 km, 24 bits, so two faces closer than about 2 cm
    // at 450 m, 10 cm at 1 km, 40 cm at 2 km could not be told apart and swapped from frame to frame. Reversed float keeps
    // about the same RELATIVE precision at every distance (a few parts in ten million: well under a millimetre at a
    // kilometre). The shadow maps are drawn the old way (three r170's shadow lookup does not know the reversed buffer), the
    // sky is pinned to depth 0 (World.js), the post chain reads the reversed depth (PostFX.js), and every polygon offset is
    // turned round and scaled to a float buffer's units (`_reverseHooks`). `#zrev=0` in the address draws it the old way.
    const wantRev = !/[#&]zrev=0\b/.test((typeof location !== 'undefined' && location.hash) || '');
    // (`#noclip` in the address: behave as a browser without EXT_clip_control, to see that it falls back to the old buffer)
    if (/[#&]noclip\b/.test((typeof location !== 'undefined' && location.hash) || '') && typeof WebGL2RenderingContext !== 'undefined') {
      const ge = WebGL2RenderingContext.prototype.getExtension;
      WebGL2RenderingContext.prototype.getExtension = function (n) {
        return n === 'EXT_clip_control' ? null : ge.call(this, n);
      };
    }
    const renderer = (this.renderer = new WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      stencil: false,
      depth: false,
      powerPreference: 'high-performance',
      reverseDepthBuffer: wantRev,
    }));
    this.reversed = renderer.capabilities.reverseDepthBuffer === true && renderer.state.buffers.depth.getReversed() === true;
    this.canReverse = this.reversed; // (`setDepthMode` may turn it back the old way for the review tools' A/B; the game never does)
    if (this.reversed) this._reverseHooks(renderer);
    // (THE SHADOWS WHEN THE COCKPIT IS DRAWN FIRST: three picks the casters by the layers of the camera it is rendering with and
    //  draws the maps in whatever depth range is set. When the first render of a frame is the cockpit's (`render`, the nose
    //  first), the casters are picked by the world camera and the maps drawn in the world's range, exactly as before.)
    this._shadowCam = null;
    this._worldRange = [0, 1];
    // OPAQUE THINGS BY SHADER, THEN BY MATERIAL, THEN NEAREST FIRST (round 17, helper "card"). three sorts opaque things nearest
    // first by their origin, so neighbours in the list keep changing shader, and each change of shader sends the card that
    // shader's uniforms and lights again. On the owner's card the picture does not wait on its pixels (drawn at a sixteenth of
    // the pixels, or with a third of the triangles, the picture pass takes as long) but on the stream of draws and state the
    // browser hands it, so a shader change costs more than the depth test can save. Grouped by shader the changes go from
    // about 124 to 101 a frame at Solstice's start. renderOrder still comes first; transparent things are sorted as before.
    // `__perf.noProgSort`: three's own order.
    const props = renderer.properties,
      pk = (m) => {
        if (m._pkv !== m.version) {
          const pr = props.get(m).currentProgram;
          if (!pr) return -1;
          m._pk = pr.id;
          m._pkv = m.version;
        }
        return m._pk;
      };
    this._progSort = (a, b) => {
      if (a.groupOrder !== b.groupOrder) return a.groupOrder - b.groupOrder;
      if (a.renderOrder !== b.renderOrder) return a.renderOrder - b.renderOrder;
      const pa = pk(a.material),
        pb = pk(b.material);
      if (pa !== pb) return pa - pb;
      if (a.material.id !== b.material.id) return a.material.id - b.material.id;
      if (a.z !== b.z) return a.z - b.z;
      return a.id - b.id;
    };
    {
      const sm = renderer.shadowMap,
        smR = sm.render.bind(sm),
        gl = renderer.getContext();
      sm.render = (lights, scene, camera) => {
        if (!this._shadowCam || !sm.enabled || !sm.needsUpdate) return smR(lights, scene, camera);
        gl.depthRange(this._worldRange[0], this._worldRange[1]);
        try {
          return smR(lights, scene, this._shadowCam);
        } finally {
          // (back to the cockpit's slice, which the render that asked for the shadows is drawing in)
          gl.depthRange(this.reversed ? 1 - COCKPIT_DEPTH : 0, this.reversed ? 1 : COCKPIT_DEPTH);
        }
      };
    }
    renderer.setPixelRatio(1);
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = NoToneMapping; // tone mapping happens in the composite pass
    renderer.shadowMap.autoUpdate = false;
    renderer.info.autoReset = false;
    this.maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    this.scene = new Scene();
    this.scene.fog = new FogExp2(new Color(0.95, 0.62, 0.42), 0.000105);

    this.camera = new PerspectiveCamera(74, 16 / 9, 0.6, 90000);
    this.cockpitCamera = new PerspectiveCamera(70, 16 / 9, 0.04, 14);
    this.cockpitCamera.layers.set(1);
    this.cockpitVisible = false;

    // ── lighting ──
    this.materials = new Set(); // every lit material, so shadow modes can be swapped live
    this.csm = null;
    this.sun = null;
    this.preset = null;
    this._buildLights(q);
    // a whisper of fill so shadowed cockpit plastics never crush to black. ITS STRENGTH IS EACH WORLD'S (`look.fill`, set when the
    // world goes live: World.adopt), 0.25 unless the world says otherwise: the night worlds take less, so their shadows go dark.
    // The owner, 16 December: "general ambient lighting was jacked up without be asking for it"; "make a subjective decision".
    const fill = (this.fill = new HemisphereLight(new Color(0.55, 0.65, 1.0), new Color(1.0, 0.55, 0.35), 0.25));
    fill.layers.enable(1);
    this.scene.add(fill);

    this.post = new PostFX(renderer, { msaa: q.msaa, motionBlur: q.motionBlur, reversed: this.reversed, floatDepth: this.reversed });
    this.post.blurMat.uniforms.uSamples.value = q.blurSamples || 8;
    this.post.raysEnabled = q.rays;
    this.monitor = false; // set by the game while frame times are meaningful
    this.onStruggle = null; // called when the machine cannot hold frame rate at this tier
    this._struggle = 0;

    // dynamic resolution
    this.scale = this._topScale(settings);
    this._frameAvg = 1 / 60;
    this._resTimer = 0;
    this.exposure = 1;
    // (see `render`: the snow in the air, and the lamp that shines in it)
    this.air = { k: 0, len: 14, col: new Color(1, 1, 1) };
    this.lamp = { p: new Vector3(), d: new Vector3(0, 0, -1), gain: 0 };
    this._shade = [1, 1];
    this.fx = { boost: 0, speed: 0, blur: 0, fade: 1, flash: 0, impact: 0, roar: 0, roarX: 0.5, roarY: 0.5 };
    this._fwd = new Vector3();
    this._m = new Matrix4();
    // (a CUT: the camera somewhere it could not have got to by moving: see `_cutCheck`)
    this._camP = new Vector3();
    this._camV = new Vector3();
    this._camF = new Vector3();
    this._camOk = false;
    this._cutDue = false;
    this.cuts = 0;
    this.resize();
  }

  /** The next frame is a new shot (a respawn, a change of view, a cut of the camera): nothing is carried over from the last. */
  cut() {
    this._cutDue = true;
  }

  // THE FIRST FRAME AFTER A CUT (round 16; docs/archive 4bi 'NOT DONE': "the first render or two after a long camera jump is washed
  // pale and colour-fringed"). Three things read the last frame: the motion blur (it smears every pixel along the line from where
  // it was to where it is: after a cut that is across half the picture, the sky streaked into everything), the far resolve (its
  // history is of another place) and the eye's exposure (it adapts over a second). Seen on the card at a respawn, at the switch
  // between the seat and the chase view and at a look behind. A cut is the camera where it could not have got to by moving: more
  // than 3 m off where its last motion would have put it, or turned more than 30 degrees in one frame (nothing the rig does
  // steadily moves a metre off its course or turns 10 degrees in a frame). On a cut the picture starts afresh.
  _cutCheck(cam, dt) {
    const p = cam.position;
    cam.getWorldDirection(this._fwd);
    let cut = this._cutDue || !this._camOk;
    if (!cut) {
      const ex = this._camP.x + this._camV.x * dt - p.x,
        ey = this._camP.y + this._camV.y * dt - p.y,
        ez = this._camP.z + this._camV.z * dt - p.z;
      cut = ex * ex + ey * ey + ez * ez > 9 || this._fwd.dot(this._camF) < 0.866;
    }
    if (cut || !(dt > 0)) this._camV.set(0, 0, 0);
    else this._camV.copy(p).sub(this._camP).divideScalar(dt);
    this._camP.copy(p);
    this._camF.copy(this._fwd);
    this._camOk = true;
    this._cutDue = false;
    return cut;
  }

  _depthModeHooks = [];

  /** What the reversed depth buffer needs that three r170 does not do by itself. */
  _reverseHooks(r) {
    const gl = r.getContext(),
      depth = r.state.buffers.depth,
      clip = r.extensions.get('EXT_clip_control'),
      setRev = (v) => {
        depth.setReversed(v);
        // (three r170's setReversed sets the clip control the WRONG WAY ROUND (it tests the old state): reversed got -1..1, so
        //  every depth landed near 0.5 of the buffer, where a float has no more steps than the old 24 bits. Set here.)
        clip.clipControlEXT(clip.LOWER_LEFT_EXT, v ? clip.ZERO_TO_ONE_EXT : clip.NEGATIVE_ONE_TO_ONE_EXT);
        gl.clearDepth(v ? 0 : 1); // (three keeps the clear value already turned round and turns it again on every switch)
        this._rev = v;
        this._polyApply();
      };
    this._rev = true;
    clip.clipControlEXT(clip.LOWER_LEFT_EXT, clip.ZERO_TO_ONE_EXT);
    gl.clearDepth(0);
    // (the shadow maps the old way round: three's shadow lookup compares against an unreversed projection)
    const sm = r.shadowMap,
      smRender = sm.render.bind(sm);
    sm.render = (...a) => {
      if (!sm.enabled || !sm.needsUpdate || !this.reversed) return smRender(...a);
      setRev(false);
      try {
        smRender(...a);
      } finally {
        setRev(true);
      }
    };
    // (FOR THE REVIEW TOOLS ONLY: the old way round and back again within one frozen moment, so that `__review.flicker` can
    //  compare the two on exactly the same picture. The depth texture stays a float: near 1 a float has the old 24 bits' steps.)
    this.setDepthMode = (v) => {
      v = !!v;
      if (v === this.reversed) return;
      this.reversed = v;
      setRev(v);
      this.post.setReversed(v);
      for (const f of this._depthModeHooks) f(v);
    };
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

  /** Whoever else has a hook on a lit material: each is called again after the shadow system has been rebuilt (`_buildLights`). */
  rehooks = new Set();
  /** Forget a material that is about to be disposed (track or scenery being unloaded). */
  unregister = (material) => {
    this.materials.delete(material);
    if (material.userData && material.userData.rehook) this.rehooks.delete(material.userData.rehook);
    if (this.csm && this.csm.shaders) this.csm.shaders.delete(material);
  };
  /** Register a lit material so it receives cascaded shadows. */
  register = (material) => {
    this.materials.add(material);
    if (this.csm) this._shadowHook(material);
    return material;
  };

  // A MATERIAL'S OWN HOOK AND THE SHADOW SYSTEM'S, BOTH (round 16; docs/archive 4bi 'NOT DONE'). `csm.setupMaterial` ASSIGNS its own
  // `onBeforeCompile`, so a material registered with a hook of its own lost it (a helper had to bake colours into geometry for
  // it), and `csm.dispose` DELETES the hook at every change of shadows. Now: the material's own hook is kept in
  // `userData.ownHook` and the slot holds one function that runs it and then the shadow system's. A hook put on after
  // registering goes in the same way through `addHook` (render/Ice.js). An ACCESSOR on the slot (the props' grain, the road's
  // stones, the lava, the creatures: each runs what is set into it and then its own) is left to do that, as before.
  _shadowHook(m) {
    const d = Object.getOwnPropertyDescriptor(m, 'onBeforeCompile');
    if (d && d.get) return this.csm.setupMaterial(m);
    if (d && d.value && !d.value._shadow) m.userData.ownHook = d.value;
    this.csm.setupMaterial(m);
    const shadow = m.onBeforeCompile,
      both = function (sh, r) {
        const own = m.userData.ownHook;
        if (own) own.call(this, sh, r);
        shadow.call(this, sh, r);
      };
    both._shadow = true;
    m.onBeforeCompile = both;
  }

  /** Put the material's own hook back where the shadow system took the slot away (CSM.dispose deletes it). */
  _ownHooksBack() {
    for (const m of this.materials) {
      const own = m.userData && m.userData.ownHook;
      if (own && !Object.getOwnPropertyDescriptor(m, 'onBeforeCompile')) m.onBeforeCompile = own;
    }
  }

  /** (Re)create the sun for a shadow mode: cascades, one map, or none. Safe to call live. */
  _buildLights(q) {
    const r = this.renderer,
      intensity = (this.preset ? this.preset.intensity : 3.4) * (this._shade ? this._shade[0] : 1);
    if (this.csm) {
      for (const l of this.csm.lights) l.dispose();
      this.csm.remove();
      this.csm.dispose();
      this.csm = null; // dispose() also strips the cascade hooks from materials
    }
    if (this.sun) {
      this.scene.remove(this.sun, this.sun.target);
      this.sun.dispose();
      this.sun = null;
    }
    r.shadowMap.enabled = q.shadows !== 'off';
    r.shadowMap.type = q.softShadows ? PCFSoftShadowMap : PCFShadowMap;
    if (q.shadows === 'csm') {
      this.csm = new CSM({
        camera: this.camera,
        parent: this.scene,
        cascades: q.shadowSize >= 4096 ? 4 : 3,
        maxFar: 1100,
        mode: 'practical',
        shadowMapSize: Math.min(q.shadowSize, 2048),
        lightDirection: SUN_DIR.clone().negate(),
        lightIntensity: intensity,
        lightNear: 1,
        lightFar: 4000,
        lightMargin: 600,
        shadowBias: -0.00008,
      });
      this.csm.fade = true;
      for (const l of this.csm.lights) {
        l.color.copy(SUN_COLOR);
        l.layers.enable(1);
        l.shadow.normalBias = 0.06;
      }
      this._ownHooksBack();
      for (const m of this.materials) this._shadowHook(m);
    } else {
      this._ownHooksBack();
      const sun = (this.sun = new DirectionalLight(SUN_COLOR, intensity));
      sun.layers.enable(1);
      if (q.shadows === 'single') {
        sun.castShadow = true;
        sun.shadow.mapSize.set(q.shadowSize, q.shadowSize);
        const c = sun.shadow.camera;
        c.left = -120;
        c.right = 120;
        c.top = 120;
        c.bottom = -120;
        c.near = 1;
        c.far = 1400;
        sun.shadow.bias = -0.0002;
        sun.shadow.normalBias = 0.08;
      }
      this.scene.add(sun, sun.target);
    }
    // (WHOEVER ELSE HAS A HOOK ON A LIT MATERIAL PUTS IT BACK. Taking the cascades down DELETES `onBeforeCompile` from every
    //  registered material, ours with it, and putting them up assigns a new one. A material whose hook is gone but whose
    //  program key still names it is given its OLD program, which reads a texture nobody now supplies: the road's stones
    //  became whatever texture happened to be bound, a net of dotted lines, after High → Medium → High (the owner: "the
    //  road texture breaks"). `rehooks`: each is called here, after the shadow system has finished with the materials.)
    for (const f of this.rehooks) f();
    for (const m of this.materials) m.needsUpdate = true;
    if (this.preset) this.applyPreset(this.preset);
  }

  /** Switch quality tier without rebuilding the world. */
  setQuality(q) {
    const prev = this.q;
    this.q = q;
    setSurfaceRelief(q.relief !== false);
    if ((prev.relief !== false) !== (q.relief !== false)) for (const m of this.materials) m.needsUpdate = true; // (their shaders are written again)
    if (prev.shadows !== q.shadows || prev.shadowSize !== q.shadowSize || prev.softShadows !== q.softShadows) this._buildLights(q);
    this.post.configure({ msaa: q.msaa, motionBlur: q.motionBlur });
    this.post.blurMat.uniforms.uSamples.value = q.blurSamples || 8;
    this.post.raysEnabled = q.rays;
    this.scale = this._topScale();
    this._struggle = 0;
    this._frameAvg = 1 / 60;
    this._resTimer = 0;
    this.resize();
  }

  setEnvironment(envMap) {
    this.scene.environment = envMap;
  }

  /**
   * The scene's own light turned down, for a place that something has put in shade (the avalanche's roof of snow): the sun's
   * light by `sun`, the sky's by `sky` (1 = as the preset has them). What gives its own light is not touched, which is the
   * point: lamps and lit strips then stand out. Put back with setShade(1, 1).
   */
  setShade(sun = 1, sky = 1) {
    if (this._shade[0] === sun && this._shade[1] === sky) return;
    this._shade = [sun, sky];
    const p = this.preset;
    if (!p) return;
    for (const l of this.csm ? this.csm.lights : [this.sun]) if (l) l.intensity = p.intensity * sun;
    this.scene.environmentIntensity = p.envIntensity * sky;
    this._carEnv(p);
  }

  /**
   * How strongly the cars reflect the sky: the preset's `carEnv` (render/Sky.js), not the world's `envIntensity`, in the shade
   * as the world is. Kept on the scene for render/CarModel.js, whose car draws put it in place of the scene's own.
   */
  _carEnv(p) {
    this.scene.userData.carEnv = (p.carEnv !== undefined ? p.carEnv : p.envIntensity) * this._shade[1];
  }

  /** Apply a time-of-day preset's scene lighting (the sky itself is baked separately). */
  applyPreset(p, haze) {
    this.preset = p;
    if (haze !== undefined) this._haze = haze; // a circuit's own weather: thicker air than the sky's preset has
    const lights = this.csm ? this.csm.lights : [this.sun];
    for (const l of lights) {
      l.color.setRGB(p.light[0], p.light[1], p.light[2]);
      l.intensity = p.intensity * this._shade[0];
    }
    if (this.csm) this.csm.lightDirection.copy(SUN_DIR).negate();
    const hz = this._haze;
    this.scene.fog.color.setRGB(...(hz ? hz.color : p.fog));
    this.scene.fog.density = hz ? hz.density : p.fogDensity;
    this.scene.environmentIntensity = p.envIntensity * this._shade[1];
    this._carEnv(p);
    this.baseExposure = p.exposure;
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = Math.max(320, Math.floor(this.canvas.clientWidth * dpr)),
      h = Math.max(180, Math.floor(this.canvas.clientHeight * dpr));
    // (THE QUALITY LEVEL DOES NOT CAP THE PICTURE'S SIZE ANY MORE. Low was held to 1280x720 and Medium to 1920x1080 whatever the
    //  screen, and stretched: on a 2560x1440 screen Medium was a 1080p picture blown up, which is what the owner meant by
    //  "anything below high is a blurry mess". The size is the player's (render scale); one ceiling for every level, 4K.)
    const px = w * h,
      max = 3840 * 2160;
    if (px > max) {
      const k = Math.sqrt(max / px);
      w = Math.floor(w * k);
      h = Math.floor(h * k);
    }
    this.outW = w;
    this.outH = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = this.cockpitCamera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.cockpitCamera.updateProjectionMatrix();
    this._applyScale();
    if (this.csm) this.csm.updateFrustums();
  }

  _applyScale() {
    this.post.setSize(Math.round(this.outW * this.scale), Math.round(this.outH * this.scale));
    PX.value = this.scale; // (everything sized in pixels follows the picture's scale: core/Px.js)
  }

  /**
   * THE SIZE THE PICTURE IS DRAWN AT IS THE PLAYER'S, NOT THE QUALITY LEVEL'S (settings 'renderScale': 1 is the screen's own
   * size, 0.5 half of it stretched, 2 twice it and shrunk). Low used to force three quarters and Medium nine tenths, which
   * is much of why the owner found "anything below high is a blurry mess". With dynamic resolution on, this is the most
   * the picture is drawn at and it comes down from here under load; with it off, this is what it is drawn at, always.
   */
  _topScale(settings = this.settings) {
    if (!settings || !settings.get) return 1;
    // (dynamic resolution on: the screen's own size, or twice it with "super sampling"; off: the size the player chose)
    if (settings.get('dynamicRes')) return settings.get('superSample') ? 2 : 1;
    const v = +settings.get('renderScale');
    return v >= 0.5 && v <= 2 ? v : 1;
  }
  /** Nudge internal resolution to hold frame rate. Steps are coarse to avoid reallocating often. */
  _dynamicRes(dt) {
    // (ONE LONG FRAME IS NOT A SLOW MACHINE. A very long frame is a hitch: a circuit being built, the tab coming back, a
    //  shader being compiled. It used to go into the average like any other, and one of them was enough to take the picture
    //  down a step at once, on a machine that draws 165 frames a second (the owner: "is there a flaw causing it to lower
    //  when it did not need to?"). What stops that is the line below: no one frame counts for more than 50 ms, and at a
    //  twentieth of its weight one hitch moves the average by two and a half milliseconds at most. There was also a test
    //  here that left out frames of a quarter of a second or more; it could never fire, because Game._frame caps the frame
    //  time it hands to `render` at a tenth of a second (every other caller hands it a sixtieth, or nothing), so it is gone.)
    this._frameAvg += (Math.min(dt, 0.05) - this._frameAvg) * 0.05;
    this._resTimer += dt;
    if (this._resTimer < 1.5) return;
    this._resTimer = 0;
    const ms = this._frameAvg * 1000,
      top = this._topScale(),
      floor = Math.min(this.q.minScale, top),
      dyn = this.settings.get('dynamicRes');
    if (dyn) {
      let s = Math.min(this.scale, top);
      // (ABOVE THE SCREEN'S OWN SIZE IT IS HELD TO A FAST FRAME: super sampling is drawn with what the machine has to spare and
      //  never bought with frame rate. It goes up past 1 only while frames are under 6.5 ms and comes back at 8.5.)
      const slow = s > 1.001 ? 8.5 : 19.5,
        quick = s >= 0.999 ? 6.5 : 12.5;
      if (ms > slow && s > floor) s = Math.max(floor, s - (ms > 26 ? 0.15 : 0.08));
      else if (ms < quick && s < top) s = Math.min(top, s + 0.05);
      if (Math.abs(s - this.scale) > 0.001) {
        this.scale = s;
        this._applyScale();
      }
    } else if (Math.abs(this.scale - top) > 0.001) {
      // TURNED OFF MEANS FULL SIZE AGAIN. (The picture was only ever put back up by the same code that takes it down: with
      // "dynamic resolution" switched off after it had dropped, the picture stayed at whatever it had dropped to, three
      // quarters of the screen or less, for the rest of the session. The owner, on High with it off, was looking at a
      // picture drawn small and stretched: "how did that happen?")
      this.scale = top;
      this._applyScale();
    }
    // resolution is already as low as this tier goes and frames are still slow: ask for a lower tier
    if (!this.monitor) {
      this._struggle = 0;
      return;
    }
    if (ms > 25 && (!dyn || this.scale <= floor + 0.001)) {
      if (++this._struggle >= 3) {
        this._struggle = 0;
        if (this.onStruggle) this.onStruggle(ms);
      }
    } else if (ms < 21) this._struggle = 0;
  }

  setFov(fov, cockpitFov) {
    if (Math.abs(this.camera.fov - fov) > 0.01) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
      if (this.csm) this.csm.updateFrustums();
    }
    if (Math.abs(this.cockpitCamera.fov - cockpitFov) > 0.01) {
      this.cockpitCamera.fov = cockpitFov;
      this.cockpitCamera.updateProjectionMatrix();
    }
  }

  // THE FAR CASCADE EVERY OTHER FRAME WHEN THE VIEW HOLDS STILL (round 17, helper "card"). The last of the sun's cascades covers
  // 300-1100 m and holds more casters than the two near ones (about 74 draws of 175 at Solstice's start). Its map is drawn in
  // the world's own space and read through the matrix it was drawn with (three keeps `shadow.matrix` from the last time the
  // map was drawn), so a map one frame old still puts every standing thing's shadow exactly where it was: only a thing moving
  // 300 m off can lag by one frame (half a metre at 100 km/h: under one texel of that map, 0.4-0.8 m). It is skipped only on
  // every other frame, never after a cut, and only while the camera has turned less than 0.6 degrees and moved less than 3 m
  // since the map was drawn (so the band the map covers is still the band in view: in a bend, on a jump, it is drawn every
  // frame). `__perf.noShadowSkip`: every frame, as before.
  _farCascade(cam, cut) {
    if (!this.csm) return;
    const L = this.csm.lights,
      sh = L[L.length - 1].shadow;
    if (globalThis.__perf?.noShadowSkip) {
      sh.autoUpdate = true;
      return;
    }
    sh.autoUpdate = false;
    const F = this._skipF || (this._skipF = new Vector3()),
      P = this._skipP || (this._skipP = new Vector3());
    const still = !cut && sh.map && !this._skipLast && this._fwd.dot(F) > 0.99995 && cam.position.distanceToSquared(P) < 9;
    if (still) {
      sh.needsUpdate = false;
      this._skipLast = true;
      this.shadowSkips = (this.shadowSkips || 0) + 1;
    } else {
      sh.needsUpdate = true;
      this._skipLast = false;
      F.copy(this._fwd);
      P.copy(cam.position);
    }
  }

  render(dt) {
    const r = this.renderer,
      gl = r.getContext(),
      cam = this.camera,
      post = this.post;
    r.info.reset();
    this._dynamicRes(dt);
    cam.updateMatrixWorld();
    // cockpit camera rides exactly on the world camera
    this.cockpitCamera.position.copy(cam.position);
    this.cockpitCamera.quaternion.copy(cam.quaternion);
    this.cockpitCamera.updateMatrixWorld();

    if (this.csm) {
      this.csm.update();
      // (each cascade's shadow offset is most of one of its texels: a flat 0.06 m was a fraction of a texel in the wider ones,
      //  and smooth-shaded rock seen from 60 m and more shadowed itself in triangles and fine stripes (Dreadnought, the
      //  owner, 17 December: "weird lines, triangles all over"). 0.14, 0.3 and 0.8 m with cascades of 350, 780, 2070 m.)
      for (const l of this.csm.lights) {
        const c = l.shadow.camera;
        l.shadow.normalBias = Math.max(0.06, ((c.right - c.left) / l.shadow.mapSize.x) * 0.8);
      }
    } else if (this.sun) {
      // keep the single shadow frustum centred ahead of the camera, snapped to texels
      cam.getWorldDirection(this._fwd);
      const cx = cam.position.x + this._fwd.x * 70,
        cy = cam.position.y + this._fwd.y * 70,
        cz = cam.position.z + this._fwd.z * 70;
      this.sun.target.position.set(cx, cy, cz);
      this.sun.position.set(cx + SUN_DIR.x * 700, cy + SUN_DIR.y * 700, cz + SUN_DIR.z * 700);
      this.sun.target.updateMatrixWorld();
    }

    const cut = this._cutCheck(cam, dt) && this.cutsOn !== false; // (`cutsOn = false`: the old way, for an A/B in one page)
    if (cut) {
      this.cuts++;
      post.cut();
    }
    this._farCascade(cam, cut);
    // eye adaptation: stare at the sun and the world stops down a touch (after a cut, at once)
    const facing = clamp(this._fwd.dot(SUN_DIR), 0, 1),
      ex = (this.baseExposure || 1) * (1.06 - 0.26 * facing * facing);
    this.exposure = cut ? ex : damp(this.exposure, ex, 2.5, dt);

    // (the shader order for the world; the cockpit's few parts keep three's own order, so that its coplanar faces (the glowing
    //  rim in the tyre) settle their ties exactly as before)
    const sortW = globalThis.__perf?.noProgSort ? null : this._progSort;
    r.setRenderTarget(post.sceneRT);
    r.shadowMap.needsUpdate = r.shadowMap.enabled;
    r.autoClear = true;
    // (the cockpit's slice of the depth range is at the near end: 0..C the old way, 1-C..1 reversed)
    const rev = this.reversed,
      w0 = rev ? 0 : COCKPIT_DEPTH,
      w1 = rev ? 1 - COCKPIT_DEPTH : 1;
    this._worldRange[0] = w0;
    this._worldRange[1] = w1;
    // THE NOSE FIRST (round 17, helper "card"). From the seat the cockpit (the car's nose, the wheels, the dash) covers a
    // quarter of the picture and is the nearest thing in it. It used to be drawn LAST, over a world already drawn behind it,
    // so every pixel of road and land under the nose was shaded and then thrown away. Drawn FIRST, in its own slice of the
    // depth range (which is nearer than any of the world's), the depth test throws those world pixels away before their
    // shaders run. The same picture: the cockpit is opaque, and nothing of the world is drawn without the depth test. The
    // shadow maps are drawn in the first render of a frame: here that is the cockpit's, so they are drawn with the world
    // camera's layers and in the world's depth range (`_shadowCam`, see the constructor). `__perf.noNoseFirst`: the old way.
    if (this.cockpitVisible && !globalThis.__perf?.noNoseFirst) {
      r.autoClear = false;
      r.clear();
      gl.depthRange(rev ? 1 - COCKPIT_DEPTH : 0, rev ? 1 : COCKPIT_DEPTH);
      this._shadowCam = cam;
      r.setOpaqueSort(null);
      try {
        r.render(this.scene, this.cockpitCamera);
      } finally {
        this._shadowCam = null;
      }
      gl.depthRange(w0, w1);
      r.setOpaqueSort(sortW);
      r.render(this.scene, cam);
      r.autoClear = true;
    } else {
      gl.depthRange(w0, w1);
      r.setOpaqueSort(sortW);
      r.render(this.scene, cam);
      if (this.cockpitVisible) {
        r.setOpaqueSort(null);
        r.autoClear = false;
        gl.depthRange(rev ? 1 - COCKPIT_DEPTH : 0, rev ? 1 : COCKPIT_DEPTH);
        r.render(this.scene, this.cockpitCamera);
        r.autoClear = true;
      }
    }
    gl.depthRange(0, 1);

    const fx = this.fx,
      u = post.compositeMat.uniforms;
    post.setSun(cam, SUN_DIR);
    u.uExposure.value = this.exposure;
    u.uAO.value = this.q.ao || 0; // (the shade in corners: PostFX, `corners`)
    // (snow in the air round the eye, and the car's lamp shining in it: PostFX, `air`. `this.air` is set by whatever fills the
    //  air, the avalanche's whiteout; `this.lamp` by Game each frame. Both cost nothing while air.k is 0.)
    u.uAir.value.set(this.air.k, this.air.len, this.air.k > 0.001 ? this.lamp.gain : 0, u.uTime.value);
    if (this.air.k > 0.001) {
      u.uAirCol.value.set(this.air.col.r, this.air.col.g, this.air.col.b);
      u.uLampP.value.copy(this.lamp.p).applyMatrix4(cam.matrixWorldInverse);
      u.uLampD.value.copy(this.lamp.d).transformDirection(cam.matrixWorldInverse);
    }
    u.uCam.value.set(cam.near, cam.far, COCKPIT_DEPTH);
    u.uProjY.value = cam.projectionMatrix.elements[5];
    u.uBloom.value = this.q.bloom ? 0.3 * this.settings.get('bloom') * (1 + fx.boost * 0.5) : 0;
    u.uBoost.value = fx.boost;
    u.uSpeed.value = fx.speed;
    u.uFade.value = fx.fade;
    u.uFlash.value = fx.flash;
    u.uImpact.value = fx.impact;
    u.uRoar.value = fx.roar;
    u.uRoarAt.value.set(fx.roarX, fx.roarY);
    u.uTime.value = (u.uTime.value + dt) % 1000;
    post.render(cam, dt, fx.blur * this.settings.get('motionBlur'), this.outW, this.outH);
  }
}
