// Renderer, cameras, lighting and the frame graph.
//
// Frame: shadow cascades → world pass (HDR, MSAA) → cockpit pass into a reserved depth
// slice (the classic view-model trick: the dash never clips into scenery, keeps its own
// stable FOV, and post can tell "car interior" from "world") → PostFX chain.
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
import { setSurfaceRelief } from './SurfaceTex.js';
import { clamp, damp } from '../core/math.js';

/** Shared sun direction. Mutated in place by the sky when the time of day changes. */
export const SUN_DIR = new Vector3(Math.sin(0.34) * Math.cos(0.2), Math.sin(0.2), -Math.cos(0.34) * Math.cos(0.2)).normalize();
const SUN_COLOR = new Color(1.0, 0.7, 0.43);

export class Graphics {
  constructor(canvas, settings) {
    this.canvas = canvas;
    this.settings = settings;
    const q = (this.q = settings.quality);
    setSurfaceRelief(q.relief !== false); // (the grain's relief: render/SurfaceTex.js)

    const renderer = (this.renderer = new WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      stencil: false,
      depth: false,
      powerPreference: 'high-performance',
    }));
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
    // a whisper of fill so shadowed cockpit plastics never crush to black
    const fill = new HemisphereLight(new Color(0.55, 0.65, 1.0), new Color(1.0, 0.55, 0.35), 0.25);
    fill.layers.enable(1);
    this.scene.add(fill);

    this.post = new PostFX(renderer, { msaa: q.msaa, motionBlur: q.motionBlur });
    this.post.blurMat.uniforms.uSamples.value = q.blurSamples || 8;
    this.post.raysEnabled = q.rays;
    this.monitor = false; // set by the game while frame times are meaningful
    this.onStruggle = null; // called when the machine cannot hold frame rate at this tier
    this._struggle = 0;

    // dynamic resolution
    this.scale = q.scale;
    this._frameAvg = 1 / 60;
    this._resTimer = 0;
    this.exposure = 1;
    this.fx = { boost: 0, speed: 0, blur: 0, fade: 1, flash: 0, impact: 0, roar: 0, roarX: 0.5, roarY: 0.5 };
    this._fwd = new Vector3();
    this._m = new Matrix4();
    this.resize();
  }

  /** Register a lit material so it receives cascaded shadows. */
  /** Forget a material that is about to be disposed (track or scenery being unloaded). */
  rehooks = new Set();
  unregister = (material) => {
    this.materials.delete(material);
    if (material.userData && material.userData.rehook) this.rehooks.delete(material.userData.rehook);
    if (this.csm && this.csm.shaders) this.csm.shaders.delete(material);
  };
  register = (material) => {
    this.materials.add(material);
    if (this.csm) this.csm.setupMaterial(material);
    return material;
  };

  /** (Re)create the sun for a shadow mode: cascades, one map, or none. Safe to call live. */
  _buildLights(q) {
    const r = this.renderer,
      intensity = this.preset ? this.preset.intensity : 3.4;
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
      for (const m of this.materials) this.csm.setupMaterial(m);
    } else {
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
    this.scale = q.scale;
    this._struggle = 0;
    this._frameAvg = 1 / 60;
    this._resTimer = 0;
    this.resize();
  }

  setEnvironment(envMap) {
    this.scene.environment = envMap;
  }

  /** Apply a time-of-day preset's scene lighting (the sky itself is baked separately). */
  applyPreset(p, haze) {
    this.preset = p;
    if (haze !== undefined) this._haze = haze; // a circuit's own weather: thicker air than the sky's preset has
    const lights = this.csm ? this.csm.lights : [this.sun];
    for (const l of lights) {
      l.color.setRGB(p.light[0], p.light[1], p.light[2]);
      l.intensity = p.intensity;
    }
    if (this.csm) this.csm.lightDirection.copy(SUN_DIR).negate();
    const hz = this._haze;
    this.scene.fog.color.setRGB(...(hz ? hz.color : p.fog));
    this.scene.fog.density = hz ? hz.density : p.fogDensity;
    this.scene.environmentIntensity = p.envIntensity;
    this.baseExposure = p.exposure;
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = Math.max(320, Math.floor(this.canvas.clientWidth * dpr)),
      h = Math.max(180, Math.floor(this.canvas.clientHeight * dpr));
    // cap the back buffer by the quality tier's pixel budget
    const px = w * h,
      max = this.q.maxPixels;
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
  }

  /** Nudge internal resolution to hold frame rate. Steps are coarse to avoid reallocating often. */
  _dynamicRes(dt) {
    // (ONE LONG FRAME IS NOT A SLOW MACHINE. A frame of a quarter of a second or more is a hitch: a circuit being built, the
    //  tab coming back, a shader being compiled. It used to go into the average like any other, and one of them was enough
    //  to take the picture down a step at once, on a machine that draws 165 frames a second (the owner: "is there a flaw
    //  causing it to lower when it did not need to?"). Hitches are left out, and no one frame counts for more than 50 ms.)
    if (dt > 0.25) return;
    this._frameAvg += (Math.min(dt, 0.05) - this._frameAvg) * 0.05;
    this._resTimer += dt;
    if (this._resTimer < 1.5) return;
    this._resTimer = 0;
    const ms = this._frameAvg * 1000,
      floor = this.q.minScale,
      dyn = this.settings.get('dynamicRes');
    if (dyn) {
      let s = this.scale;
      if (ms > 19.5 && s > floor) s = Math.max(floor, s - (ms > 26 ? 0.15 : 0.08));
      else if (ms < 12.5 && s < this.q.scale) s = Math.min(this.q.scale, s + 0.05);
      if (Math.abs(s - this.scale) > 0.001) {
        this.scale = s;
        this._applyScale();
      }
    } else if (Math.abs(this.scale - this.q.scale) > 0.001) {
      // TURNED OFF MEANS FULL SIZE AGAIN. (The picture was only ever put back up by the same code that takes it down: with
      // "dynamic resolution" switched off after it had dropped, the picture stayed at whatever it had dropped to, three
      // quarters of the screen or less, for the rest of the session. The owner, on High with it off, was looking at a
      // picture drawn small and stretched: "how did that happen?")
      this.scale = this.q.scale;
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

    if (this.csm) this.csm.update();
    else if (this.sun) {
      // keep the single shadow frustum centred ahead of the camera, snapped to texels
      cam.getWorldDirection(this._fwd);
      const cx = cam.position.x + this._fwd.x * 70,
        cy = cam.position.y + this._fwd.y * 70,
        cz = cam.position.z + this._fwd.z * 70;
      this.sun.target.position.set(cx, cy, cz);
      this.sun.position.set(cx + SUN_DIR.x * 700, cy + SUN_DIR.y * 700, cz + SUN_DIR.z * 700);
      this.sun.target.updateMatrixWorld();
    }

    // eye adaptation: stare at the sun and the world stops down a touch
    cam.getWorldDirection(this._fwd);
    const facing = clamp(this._fwd.dot(SUN_DIR), 0, 1);
    this.exposure = damp(this.exposure, (this.baseExposure || 1) * (1.06 - 0.26 * facing * facing), 2.5, dt);

    r.setRenderTarget(post.sceneRT);
    r.shadowMap.needsUpdate = r.shadowMap.enabled;
    r.autoClear = true;
    gl.depthRange(COCKPIT_DEPTH, 1);
    r.render(this.scene, cam);
    if (this.cockpitVisible) {
      r.autoClear = false;
      gl.depthRange(0, COCKPIT_DEPTH);
      r.render(this.scene, this.cockpitCamera);
      r.autoClear = true;
    }
    gl.depthRange(0, 1);

    const fx = this.fx,
      u = post.compositeMat.uniforms;
    post.setSun(cam, SUN_DIR);
    u.uExposure.value = this.exposure;
    u.uAO.value = this.q.ao || 0; // (the shade in corners: PostFX, `corners`)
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
