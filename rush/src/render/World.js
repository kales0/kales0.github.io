// Assembles everything the player can see that is not a car — for whichever world is
// loaded. The sky object is kept for the life of the game; ground, road and scenery are
// built per circuit and torn down again when the game moves on.
import { Sky, SKY_PRESETS } from './Sky.js';
import { Ocean } from './Ocean.js';
import { WaterInteraction } from './Water.js';
import { Ground } from './Ground.js';
import { TrackMesh, roadTexturesReady, roadPlainReady, roadMayNeedPlain } from './TrackMesh.js';
import { SUN_DIR } from './Graphics.js';

/** How strongly a moon lights the cloud in front of it, every world (1 = the light its drawn face can give; 2 chosen by eye on his
 *  card on the Deeps, 17 December). A world's `look.moonGlow` overrides it. */
const MOON_GLOW = 2;

export class World {
  /** @param {import('./Graphics.js').Graphics} gfx */
  constructor(gfx) {
    this.gfx = gfx;
    const q = gfx.q;
    this.sky = new Sky(gfx.renderer, { device: gfx.device, sunDir: SUN_DIR, size: q.skySize, steps: q.skySteps });
    this.sky.mesh.renderOrder = 1000;
    // (the sky is pinned to the far plane, z = w: with the depth buffer reversed (Graphics.js) the far plane is depth 0, and z = w
    //  would put the sky in front of everything)
    if (gfx.reversed) {
      const m = this.sky.mesh.material,
        vs = m.vertexShader
          .replace('void main() {', 'uniform float uSkyRev;\nvoid main() {')
          .replace('gl_Position = p.xyww;', 'gl_Position = vec4(p.xy, uSkyRev > 0.5 ? 0.0 : p.w, p.w);');
      if (!vs.includes('uSkyRev > 0.5')) console.error('World: the sky is not pinned to the far plane as expected');
      m.vertexShader = vs;
      m.uniforms.uSkyRev = { value: 1 };
      m.needsUpdate = true;
      gfx.device.depth.follow((v) => (m.uniforms.uSkyRev.value = v ? 1 : 0));
    }
    this.sky.setCloudSlices(q.cloudSlices);
    gfx.scene.add(this.sky.mesh);
    this.ground = null;
    this.trackMesh = null;
    this.scenery = null;
    this.track = null;
    this.theme = null;
    this.time = 0;
  }

  /** Name of the sky this world should wear: its signature one, or the player's time of day. */
  skyName(theme = this.theme) {
    // (a world's signature sky; or the time of day it is always played in, `skyDefault`, unless a debug link has pinned one;
    //  or the time of day that was rolled)
    const S = this.gfx.settings;
    return (theme && theme.sky) || (!S.values.skyLock && theme && theme.skyDefault) || S.get('sky');
  }

  /** Remove and free the current circuit's ground, road and scenery. */
  _roadCtx(theme) {
    return { register: this.gfx.register, rehooks: this.gfx.rehooks, maxAnisotropy: this.gfx.maxAnisotropy, theme: theme.look, farRoad: theme.farRoad || 0 };
  }

  /**
   * Build another circuit's ground, road and scenery without showing any of it: the world on screen carries on. A generator
   * that does a little per step; its return value is the staged build, to hand to adopt() (or discard()).
   */
  *stage(track, theme) {
    const gfx = this.gfx,
      skyName = this.skyName(theme),
      preset = SKY_PRESETS[skyName] || SKY_PRESETS.golden;
    const st = (this.staging = { track, theme, skyName, ground: null, trackMesh: null, scenery: null, inScene: false });
    const skyTex = this.sky.prepare(skyName); // its sky is baked into a spare cube (see Game), so the ground and anything else reflecting it can be given that now
    if (theme.ground === 'ocean') st.ground = new Ocean(skyTex, SUN_DIR, theme.sea);
    else if (theme.ground !== 'none') st.ground = new Ground(theme.ground, skyTex, SUN_DIR, preset);
    yield;
    st.at = 'road: paint';
    yield* roadTexturesReady(gfx.maxAnisotropy, theme.look); // (on a worker thread: see TrackMesh.roadTexturesReady)
    if (roadMayNeedPlain(track)) yield* roadPlainReady(gfx.maxAnisotropy, theme.look); // (the ground of its open areas, likewise)
    st.at = 'road: new';
    st.trackMesh = new TrackMesh(track, this._roadCtx(theme), true);
    st.at = 'road: mesh';
    yield* st.trackMesh.buildSteps();
    st.at = 'road: detail';
    st.trackMesh.setDetail(gfx.q.trackLod, gfx.q.railLights);
    yield;
    st.at = 'scenery: new';
    st.scenery = new theme.Scenery(gfx, track, SUN_DIR, { sky: { cubeRT: { texture: skyTex } }, preset, theme, ground: st.ground });
    for (const p of st.scenery.build()) yield p === 'wait' ? 'wait' : undefined;
    return st;
  }
  /** The roots of a staged build (its ground, road and scenery). */
  stagedRoots(st) {
    return [st.ground && st.ground.mesh, st.trackMesh && st.trackMesh.group, st.scenery && st.scenery.group].filter(Boolean);
  }
  /** Every drawable in a staged build. */
  stagedMeshes(st) {
    const out = [];
    for (const o of this.stagedRoots(st))
      if (o)
        o.traverse((m) => {
          if (m.isMesh || m.isPoints || m.isLine) out.push(m);
        });
    return out;
  }
  /** Put a finished staged build into the scene on a layer the game's camera does not draw (so it can be sent to the GPU bit by bit). */
  park(st, layer) {
    for (const o of [st.ground && st.ground.mesh, st.trackMesh.group, st.scenery.group])
      if (o) {
        o.traverse((m) => {
          m.userData.mask = m.layers.mask;
          m.layers.set(layer);
        });
        this.gfx.scene.add(o);
      }
    st.inScene = true;
  }
  /** Throw a staged build away (finished or not). */
  discard(st = this.staging) {
    if (!st) return;
    if (st === this.staging) this.staging = null;
    this.sky.cancelPrepare();
    const keep = [this.ground, this.trackMesh, this.scenery];
    this.ground = st.ground;
    this.trackMesh = st.trackMesh;
    this.scenery = st.scenery;
    this.unload();
    [this.ground, this.trackMesh, this.scenery] = keep;
  }
  /** Let go of a staged build that was never shown: its parts, to be freed with freeSteps() when there is time (one that is parked in the scene is simply discarded). */
  release(st = this.staging) {
    if (!st) return {};
    if (st.inScene) {
      this.discard(st);
      return {};
    }
    if (st === this.staging) this.staging = null;
    this.sky.cancelPrepare();
    return { ground: st.ground, trackMesh: st.trackMesh, scenery: st.scenery };
  }
  /**
   * Swap a staged build in for what is showing: a matter of changing which things are in view, and which sky is up. Returns the
   * parts that were showing, already out of the scene, to be freed with freeSteps() when there is time.
   */
  adopt(st, keep = false) {
    const gfx = this.gfx,
      old = this.detach();
    if (st === this.staging) this.staging = null;
    this.track = st.track;
    this.theme = st.theme;
    this.ground = st.ground;
    this.trackMesh = st.trackMesh;
    this.scenery = st.scenery;
    for (const o of [this.ground && this.ground.mesh, this.trackMesh.group, this.scenery.group])
      if (o) {
        if (st.inScene)
          o.traverse((m) => {
            if (m.userData.mask !== undefined) {
              m.layers.mask = m.userData.mask;
              delete m.userData.mask;
            }
          });
        gfx.scene.add(o);
      }
    // (`keep`: what comes down is being put aside to be shown again, so its sky is kept with it: Game's Previews, `_parkWorld`)
    gfx.applyPreset(this.sky.commit(keep ? old : null), (this.theme && this.theme.haze) || null);
    gfx.setEnvironment(this.sky.envMap);
    this._fill();
    this._presetChanged();
    return old;
  }
  /** The scene's general fill at this world's strength (`look.fill`, 0.25 unless it says otherwise: Graphics), and its moon's glow in cloud. */
  _fill() {
    const look = this.theme && this.theme.look;
    if (this.gfx.fill) this.gfx.fill.intensity = look && look.fill !== undefined ? look.fill : 0.25;
    // (and how much its moon lights the cloud passing over it: on for EVERY world, a world's `look.moonGlow` only tunes it. The
    //  owner, 16 December: "if the rule is light from moons and things shine through it would be more universal". Sky.js)
    this.sky.setMoonGlow(look && look.moonGlow != null ? look.moonGlow : MOON_GLOW);
  }
  /** Take what is showing out of the scene without freeing it. */
  detach() {
    const scene = this.gfx.scene,
      old = { track: this.track, theme: this.theme, ground: this.ground, trackMesh: this.trackMesh, scenery: this.scenery, inScene: false };
    if (old.ground) scene.remove(old.ground.mesh);
    if (old.trackMesh) scene.remove(old.trackMesh.group);
    if (old.scenery) scene.remove(old.scenery.group);
    this.ground = this.trackMesh = this.scenery = null;
    return old;
  }
  /** Free detached parts a little at a time. */
  *freeSteps(old) {
    if (old.ground) {
      old.ground.dispose();
      yield;
    }
    if (old.trackMesh) {
      for (const m of [old.trackMesh.roadMat, old.trackMesh.shellMat, old.trackMesh.iceMat, old.trackMesh.glassMat]) this.gfx.unregister(m);
      old.trackMesh.group.traverse((o) => {
        if (o.material) this.gfx.unregister(o.material);
      });
      yield* old.trackMesh.disposeSteps();
    }
    if (old.scenery) yield* old.scenery.disposeSteps();
  }

  unload() {
    const scene = this.gfx.scene;
    if (this.ground) {
      scene.remove(this.ground.mesh);
      this.ground.dispose();
      this.ground = null;
    }
    if (this.trackMesh) {
      scene.remove(this.trackMesh.group);
      for (const m of [this.trackMesh.roadMat, this.trackMesh.shellMat, this.trackMesh.iceMat, this.trackMesh.glassMat]) this.gfx.unregister(m);
      this.trackMesh.group.traverse((o) => {
        if (o.material) this.gfx.unregister(o.material);
      });
      this.trackMesh.dispose();
      this.trackMesh = null;
    }
    if (this.scenery) {
      scene.remove(this.scenery.group);
      this.scenery.dispose();
      this.scenery = null;
    }
  }

  /** Generator of loading steps for a circuit: yields [progress 0..1, label] between slices of work. */
  *load(track, theme) {
    const gfx = this.gfx;
    this.unload();
    this.track = track;
    this.theme = theme;
    yield [0.02, 'Painting the sky'];
    this.sky._face = 0;
    gfx.applyPreset(this.sky.setPreset(this.skyName()), (this.theme && this.theme.haze) || null);
    while (!this.sky.bakeStep()) yield [0.04 + this.sky.progress * 0.4, 'Painting the sky'];
    gfx.setEnvironment(this.sky.envMap);
    this._fill();
    yield [0.48, 'Laying the ground'];
    if (theme.ground === 'ocean') this.ground = new Ocean(this.sky.cubeRT.texture, SUN_DIR, theme.sea);
    else if (theme.ground !== 'none') this.ground = new Ground(theme.ground, this.sky.cubeRT.texture, SUN_DIR, this.sky.preset);
    if (this.ground) gfx.scene.add(this.ground.mesh);
    yield [0.52, 'Laying tarmac'];
    {
      const g = roadTexturesReady(gfx.maxAnisotropy, theme.look);
      while (!g.next().done) yield [0.54, 'Laying tarmac', true];
      if (roadMayNeedPlain(track)) {
        const p = roadPlainReady(gfx.maxAnisotropy, theme.look); // (the ground of its open areas, likewise)
        while (!p.next().done) yield [0.54, 'Laying tarmac', true];
      }
    } // (painted on a worker thread, so the bar keeps moving)
    this.trackMesh = new TrackMesh(track, this._roadCtx(theme));
    this.trackMesh.setDetail(gfx.q.trackLod, gfx.q.railLights);
    gfx.scene.add(this.trackMesh.group);
    const labels = theme.labels;
    yield [0.62, labels[0]];
    this.scenery = new theme.Scenery(gfx, track, SUN_DIR, { sky: this.sky, preset: this.sky.preset, theme, ground: this.ground }); // (`ground`: a world may tell its sea something: Solstice's whirlpool cuts its own hole in it)
    // (a build yields a number when it has got somewhere, and nothing, or 'wait', when it is only letting the frame go or waiting on a
    // worker thread: the bar and its label move on the numbers, and `true` in third place tells the loader not to ask again this frame)
    let k = 0,
      got = 0;
    for (const p of this.scenery.build()) {
      if (typeof p === 'number') {
        got = p;
        k++;
      }
      yield [0.62 + got * 0.36, labels[Math.min(labels.length - 1, Math.max(0, k - 1))], p === 'wait'];
    }
    gfx.scene.add(this.scenery.group);
    this._presetChanged();
    yield [1, 'Ready'];
  }

  /** Begin switching time of day; call rebakeStep() each frame until it returns true. Worlds with a signature sky ignore it. */
  setTimeOfDay(name) {
    if (this.theme && this.theme.sky) return false;
    name = this.skyName(); // (the world's own default time of day wins over the one that was rolled)
    if (name === this.sky.presetName) return false;
    this.gfx.applyPreset(this.sky.setPreset(name), (this.theme && this.theme.haze) || null);
    this._presetChanged();
    return true;
  }
  /** Things outside the lighting model that still have to know how dark it is. */
  _presetChanged() {
    const p = this.sky.preset;
    if (this.ground && this.ground.material.uniforms.uDay) this.ground.material.uniforms.uDay.value = p.seaLight === undefined ? 1 : p.seaLight;
    if (this.scenery) this.scenery.onPreset(p);
  }
  /** Lamps on all the time: after dark, or under a sky that says so (`lamps: true`: space, where shade is black though the
   *  sun shines). Only the lamps go by this; what a night sky dims (`preset.night`) is not touched by it. */
  get night() {
    return !!(this.sky.preset.night || this.sky.preset.lamps);
  }
  rebakeStep() {
    if (!this.sky.bakeStep()) return false;
    this.gfx.setEnvironment(this.sky.envMap);
    this._fill();
    return true;
  }

  /**
   * Apply a quality tier to the world. Scenery thinning is instant; with `sky` the sky is
   * also resized, in which case this returns true and rebakeStep() must run to completion.
   */
  applyQuality(q, sky) {
    if (this.scenery) this.scenery.setDensity(q.scenery, q.crowd);
    if (this.trackMesh) this.trackMesh.setDetail(q.trackLod, q.railLights);
    this.sky.setCloudSlices(q.cloudSlices);
    // only re-bake when moving up: a sharper sky already in memory costs nothing per frame
    if (!sky || q.skySize <= this.sky.size || !this.sky.resize(q.skySize, q.skySteps)) return false;
    if (this.ground) this.ground.material.uniforms.uSky.value = this.sky.cubeRT.texture;
    if (this.scenery && this.scenery.onSky) this.scenery.onSky(this.sky.cubeRT.texture);
    return true;
  }

  update(dt, camera, focus) {
    this.time += dt;
    this.sky.update(camera, this.time);
    if (this.ground) this.ground.update(camera, this.time);
    if (this.trackMesh) this.trackMesh.update(this.time, dt, camera.position);
    if (this.scenery) this.scenery.update(dt, this.time, camera, focus);
    // water: whatever is on it this frame (the cars, from Game; anything the scenery adds) is written into the foam map
    if (this.theme && this.theme.look && this.theme.look.river) {
      if (!this.waterFx) this.waterFx = new WaterInteraction(this.gfx.device);
      const c = focus || camera.position,
        st = this.waterStamps || (this.waterStamps = []),
        more = this.scenery && this.scenery.waterStamps;
      if (more && more.length) {
        for (const v of more) st.push(v);
        more.length = 0;
      }
      this.waterFx.update(this.gfx.device, dt, c.x, c.z, st, focus ? this.waterFlow : null);
      st.length = 0;
    }
  }
}
