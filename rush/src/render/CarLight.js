// ONE LIGHT FOR EVERY PICTURE OF A CAR. The car on the garage's pedestal (render/GarageStage.js), the garage's car cards, the
// car turning under the main menu, the cars on the podium and down the results (render/Trophy.js): all lit by this one rig, in
// this one studio's reflections, at this one exposure, each car in its own world's colours. The owner, 15 December, of a card
// beside the car on the pedestal: "see how it is very red why si the small button not the exact same, it looks pale and
// depressing", and "to be clear, I would expect the same colors for all examples, score screens, preview in menu, buttons,
// trophys". (The menus' stage had its own white studio, a pink rim and a brighter exposure, and washed every paint out.)
import {
  BackSide,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Scene,
  SphereGeometry,
  SpotLight,
} from 'three';

/** The four worlds, in the order of the cars (CARS in CarModel.js): the light a car of that world is shown in. */
export const HOMEWORLDS = [
  { name: 'Halcyon', light: 0xffb45a, second: 0x3fdcff },
  { name: 'Boreas', light: 0x8fe8ff, second: 0xb48cff },
  { name: 'Kessra', light: 0xff6a24, second: 0xffc247 },
  { name: 'Maelor High Orbit', light: 0xa77bff, second: 0x3ff0d2 },
];

/** Exposure (ACES) and the strength of the studio's reflections in the paint. */
export const CAR_EXPOSURE = 1.05;
export const CAR_ENV = 0.55;

/**
 * The lights: a soft sky fill, a warm key from high in front, two rims from behind in the world's two colours, a faint front
 * fill. Positions are round a car standing at the origin, nose or tail any way. `top` is the key's height (the bay's ceiling).
 */
export function carLights(top = 8.8) {
  const hemi = new HemisphereLight(0x8890a0, 0x101014, 0.35);
  const key = new SpotLight(0xfff2e4, 90, 30, 0.5, 0.75, 1.6);
  key.position.set(1.5, top, 4.5);
  key.target.position.set(0, 0.6, 0);
  const rimA = new DirectionalLight(0xffffff, 1.3);
  rimA.position.set(-6, 3.5, -7);
  const rimB = new DirectionalLight(0xffffff, 0.9);
  rimB.position.set(7, 2.5, -5);
  const front = new DirectionalLight(0xfff4ea, 0.35);
  front.position.set(-2, 2.2, 10);
  return {
    hemi,
    key,
    rimA,
    rimB,
    front,
    all: [hemi, key, key.target, rimA, rimB, front],
    /** The rims in world `i`'s colours. */
    world(i) {
      const W = HOMEWORLDS[i] || HOMEWORLDS[0];
      rimA.color.set(W.light);
      rimB.color.set(W.second);
    },
  };
}

/** The studio whose reflections the paint shows: a dark room, a soft box overhead, six tall strips in the world's colours. */
export function carStudio() {
  const scene = new Scene();
  scene.add(new Mesh(new SphereGeometry(30, 24, 16), new MeshBasicMaterial({ color: 0x050507, side: BackSide })));
  const soft = new Mesh(new PlaneGeometry(14, 14), new MeshBasicMaterial({ color: new Color(1, 0.97, 0.92).multiplyScalar(1.6) }));
  soft.position.y = 12;
  soft.rotation.x = Math.PI / 2;
  scene.add(soft);
  const strips = [];
  for (let k = 0; k < 6; k++) {
    const m = new MeshBasicMaterial({ color: 0xffffff });
    const s = new Mesh(new PlaneGeometry(1.2, 14), m);
    const a = (k / 6) * Math.PI * 2 + 0.3;
    s.position.set(Math.sin(a) * 16, 4, Math.cos(a) * 16);
    s.lookAt(0, 4, 0);
    scene.add(s);
    strips.push(m);
  }
  const floor = new Mesh(new PlaneGeometry(60, 60), new MeshBasicMaterial({ color: 0x0c0c10 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2;
  scene.add(floor);
  return {
    scene,
    /** Colour the strips for world `W` (an entry of HOMEWORLDS, or anything with light and second). */
    tint(W) {
      strips.forEach((m, k) => m.color.set(k % 2 ? W.second : W.light).multiplyScalar(0.9));
    },
  };
}

/** The studio baked for each world once, on a given device (render/device/Device.js): `get(i)` is world i's reflection map. */
export class CarReflections {
  constructor(device) {
    this.pmrem = device.pmrem();
    this.studio = carStudio();
    this.maps = [];
  }
  get(i) {
    i = Math.max(0, Math.min(HOMEWORLDS.length - 1, i | 0));
    if (!this.maps[i]) {
      this.studio.tint(HOMEWORLDS[i]);
      this.maps[i] = this.pmrem.fromScene(this.studio.scene, 0.04).texture;
    }
    return this.maps[i];
  }
}

// THE GLOW, AS THE BAY'S BLOOM DRAWS IT. The bay puts its picture through a bloom pass, so a car's lit parts (the wheel rims,
// the light strips: the parts drawn in `glowMat`, unlit and brighter than white) glow there; a card, the menu car or a podium
// car drawn without it showed them flat ("they don't see equal still.. the tires are not glowing in the buttons but they are in
// the garage"). So those pictures get the same halo: the glowing parts drawn alone (the rest of the car black, so it still hides
// what is behind it), then laid over the picture blurred, twice, added.
// (the rest of the car only HIDES what is behind it: it writes depth, never colour or alpha. Drawn black, it laid a dark smear
//  round the car and a black box round its flames once blurred and added: "why is the black outline back on the main menu?")
const _black = new MeshBasicMaterial({ color: 0x000000, colorWrite: false });
const _glowPass = { name: 'glow', scene: null, camera: null, target: null, clear: true, clearColor: [0x000000, 0], viewport: null, scissor: null, exposure: undefined };
const _glows = (m) => !!(m && m.userData && m.userData.glow); // (CarModel marks its lit materials)
/** Render only the glowing parts of `obj` (with `scene` and `camera` as set up for the picture just drawn) on `device`, into
 *  `rect` ([x, y, w, h] of the drawing buffer, as the picture was), cleared see-through first, at the picture's `exposure` (left
 *  as the device has it if not given). */
export function renderGlow(device, scene, camera, obj, rect, exposure) {
  const kept = [];
  const hidden = [];
  obj.traverse((o) => {
    if (!o.isMesh && !o.isInstancedMesh) return;
    const m = o.material;
    // (see-through things, the exhaust above all, are left out: they glow by their own drawing already)
    if (o.visible && !Array.isArray(m) && m && (m.transparent || m.blending !== 1) && !_glows(m)) {
      hidden.push(o);
      o.visible = false;
      return;
    }
    if (Array.isArray(m)) {
      kept.push([o, m]);
      o.material = m.map((x) => (_glows(x) ? x : _black));
    } else if (!_glows(m)) {
      kept.push([o, m]);
      o.material = _black;
    }
  });
  const bg = scene.background,
    env = scene.environment;
  scene.background = null;
  try {
    const p = _glowPass;
    p.scene = scene;
    p.camera = camera;
    p.viewport = p.scissor = rect;
    p.exposure = exposure;
    device.draw(p);
  } finally {
    scene.background = bg;
    scene.environment = env;
    for (const [o, m] of kept) o.material = m;
    for (const o of hidden) o.visible = true;
  }
}
/** Lay the glow just rendered on `device` (region sx, sy, w, h of its picture) over `ctx`'s picture of the same size, blurred
 *  and added. */
export function addGlow(ctx, device, sx, sy, w, h, dw = w, dh = h) {
  if (!('filter' in ctx)) return; // (no canvas filters here: the picture stays without its halo)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const [r, a] of [
    [0.006, 0.9],
    [0.022, 0.65],
  ]) {
    ctx.globalAlpha = a;
    ctx.filter = `blur(${Math.max(1, dw * r).toFixed(1)}px)`;
    device.capture(ctx, sx, sy, w, h, 0, 0, dw, dh);
  }
  ctx.restore();
}
