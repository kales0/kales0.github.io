// Player settings with safe persistence (storage may be unavailable or throw).
const KEY = 'solstice-rush:v1';

// Each tier is a complete budget. Everything here except the sky bake can be switched live.
export const QUALITY = {
  low: {
    label: 'Low',
    msaa: 0,
    skySize: 512,
    skySteps: 36,
    cloudSlices: 6, // how finely the clouds are stepped through (render/Clouds.js)
    ao: 0, // how dark the corners where things meet are made (render/PostFX.js, `corners`); 0: not done
    relief: false, // the grain of surfaces without its relief: one look at the texture for a pixel, not three (render/SurfaceTex.js)
    shadows: 'off',
    shadowSize: 0,
    softShadows: false,
    motionBlur: false,
    blurSamples: 0,
    bloom: false,
    rays: false,
    scale: 0.75,
    minScale: 0.4,
    scenery: 0.5,
    crowd: 0.4,
    trackLod: 220,
    railLights: 0.5,
    maxPixels: 1280 * 720,
  },
  medium: {
    label: 'Medium',
    msaa: 2,
    skySize: 1024,
    skySteps: 56,
    cloudSlices: 8, // how finely the clouds are stepped through (render/Clouds.js)
    ao: 0.5, // how dark the corners where things meet are made (render/PostFX.js, `corners`); 0: not done
    shadows: 'single',
    shadowSize: 2048,
    softShadows: false,
    motionBlur: true,
    blurSamples: 8,
    bloom: true,
    rays: true,
    scale: 0.9,
    minScale: 0.5,
    scenery: 0.8,
    crowd: 1,
    trackLod: 420,
    railLights: 1,
    maxPixels: 1920 * 1080,
  },
  high: {
    label: 'High',
    msaa: 4,
    skySize: 1024,
    skySteps: 80,
    cloudSlices: 10, // how finely the clouds are stepped through (render/Clouds.js)
    ao: 0.7, // how dark the corners where things meet are made (render/PostFX.js, `corners`); 0: not done
    shadows: 'csm',
    shadowSize: 2048,
    softShadows: true,
    motionBlur: true,
    blurSamples: 10,
    bloom: true,
    rays: true,
    scale: 1.0,
    minScale: 0.55,
    scenery: 1.0,
    crowd: 1,
    trackLod: 700,
    railLights: 1,
    maxPixels: 2560 * 1440,
  },
  ultra: {
    label: 'Ultra',
    msaa: 4,
    skySize: 1536,
    skySteps: 112,
    cloudSlices: 14, // how finely the clouds are stepped through (render/Clouds.js)
    ao: 0.8, // how dark the corners where things meet are made (render/PostFX.js, `corners`); 0: not done
    shadows: 'csm',
    shadowSize: 4096,
    softShadows: true,
    motionBlur: true,
    blurSamples: 12,
    bloom: true,
    rays: true,
    scale: 1.0,
    minScale: 0.6,
    scenery: 1.0,
    crowd: 1,
    trackLod: 1200,
    railLights: 1,
    maxPixels: 3840 * 2160,
  },
};
export const TIERS = ['low', 'medium', 'high', 'ultra'];

const DEFAULTS = {
  quality: 'high',
  autoQuality: true, // pick a tier on first boot and step down if the machine struggles
  benchmarked: false,
  dynamicRes: true,
  renderScale: 1, // (the size the picture is drawn at: render/Graphics.js `_topScale`)
  superSample: false, // (with dynamic resolution on: may it draw up to twice the screen's size when there is time to spare)
  motionBlur: 1.0,
  bloom: 1.0,
  shake: 1.0,
  fov: 74,
  master: 0.8,
  music: 0.6,
  sfx: 0.9,
  laps: 2,
  car: 0, // which world's car (visual only; see render/CarModel.js CARS)
  track: 'solstice', // last course picked in Select Course
  binds: null, // custom key / controller bindings (null = defaults, see core/Input.js)
  courseMode: 'race',
  cupLaps: 1, // 'race' | 'timeattack' (shown as Time trial)
  sky: 'golden',
  difficulty: 1, // 0 easy, 1 normal, 2 hard
  units: 'kmh',
  camera: 'cockpit',
  paint: 0,
  autoAccel: false,
  records: {}, // { bestLap, bestRace, bestScore }
};

export class Settings {
  constructor() {
    this.values = { ...DEFAULTS, records: {} };
    this.listeners = [];
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        Object.assign(this.values, saved);
        // an install from before auto-detection keeps whatever tier it was already running
        if (saved.benchmarked === undefined) this.values.benchmarked = true;
      }
    } catch {
      /* storage unavailable: run with defaults */
    }
    if (!QUALITY[this.values.quality]) this.values.quality = 'high';
  }
  get(k) {
    return this.values[k];
  }
  set(k, v) {
    if (this.values[k] === v) return;
    this.values[k] = v;
    this.save();
    for (const fn of this.listeners) fn(k, v);
  }
  onChange(fn) {
    this.listeners.push(fn);
  }
  save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.values));
    } catch {
      /* ignore */
    }
  }
  get quality() {
    return QUALITY[this.values.quality];
  }
}
