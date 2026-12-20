// The trophy room. Every cup has its own trophy — a real 3D model, cast in bronze, silver
// or gold — shown turning on the podium and photographed once per finish for the menus.
// It has its own tiny renderer so it never touches the race's frame graph.
import {
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  Euler,
  Group,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  MeshBasicMaterial,
} from 'three';
import { createDevice } from './device/Device.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { carLights, CarReflections, renderGlow, addGlow, CAR_EXPOSURE, CAR_ENV } from './CarLight.js';

/** Finishes. 0 is the trophy you have not won yet: a silhouette. */
const FINISH = [
  { metal: 0x4a4658, rough: 0.5, metalness: 0.7, glint: null },
  { metal: 0xffc53a, rough: 0.07, metalness: 1, glint: [255, 244, 200] }, // gold
  { metal: 0xeef3fa, rough: 0.06, metalness: 1, glint: [235, 244, 255] }, // silver
  { metal: 0xd07a40, rough: 0.16, metalness: 1, glint: [255, 214, 170] }, // bronze
];

function materials(tier, colors) {
  const f = FINISH[tier] || FINISH[0],
    dim = tier === 0;
  // not won yet: a silhouette, one flat colour, no light on it at all
  if (dim) {
    const flat = new MeshBasicMaterial({ color: 0x0b0710 });
    return { metal: flat, dark: flat, gemA: flat, gemB: flat, enamelA: flat, fancy: false, tier };
  }
  const metal = new MeshStandardMaterial({ color: f.metal, roughness: f.rough, metalness: f.metalness, envMapIntensity: dim ? 0.55 : 1.7 });
  const dark = new MeshStandardMaterial({ color: dim ? 0x2c2a36 : 0x1a1016, roughness: 0.2, metalness: 0.45, envMapIntensity: dim ? 0.4 : 1.2 });
  // only gold is jewelled and enamelled in the cup's own colours
  const fancy = tier === 1;
  const gem = (hex) =>
    fancy ? new MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.9, roughness: 0.08, metalness: 0.1, envMapIntensity: 1.6 }) : metal;
  const enamel = (hex) => (fancy ? new MeshStandardMaterial({ color: hex, roughness: 0.25, metalness: 0.4 }) : metal);
  return { metal, dark, gemA: gem(colors[0]), gemB: gem(colors[1]), enamelA: enamel(colors[1]), fancy, tier };
}

const lathe = (pts, seg = 40) =>
  new LatheGeometry(
    pts.map((p) => new Vector2(p[0], p[1])),
    seg,
  );
const put = (g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  const m = new Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  g.add(m);
  return m;
};

/**
 * THE CHALICE (the Crossroads Cup's; it was the Concord Cup's) — a chalice with a loop-the-loop for each handle, a ribbon of road
 * corkscrewing up its stem, and the solstice sun (ringed, like Solis) rising out of the bowl.
 */
function solsticeTrophy(M) {
  const g = new Group();
  // plinth
  put(g, new CylinderGeometry(0.64, 0.72, 0.16, 8), M.dark, 0, 0.08);
  put(g, new TorusGeometry(0.655, 0.028, 10, 48), M.metal, 0, 0.165, 0, Math.PI / 2);
  put(g, new CylinderGeometry(0.5, 0.6, 0.14, 8), M.metal, 0, 0.24);
  if (M.fancy)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      put(g, new SphereGeometry(0.042, 14, 10), i % 2 ? M.gemA : M.gemB, Math.cos(a) * 0.565, 0.245, Math.sin(a) * 0.565);
    }
  // stem, and the road that winds up it
  put(
    g,
    lathe([
      [0.42, 0.31],
      [0.2, 0.4],
      [0.085, 0.6],
      [0.065, 0.92],
      [0.1, 1.08],
      [0.17, 1.16],
      [0.0, 1.16],
    ]),
    M.metal,
  );
  const pts = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60,
      a = t * Math.PI * 5,
      r = 0.21 - t * 0.06;
    pts.push(new Vector3(Math.cos(a) * r, 0.42 + t * 0.66, Math.sin(a) * r));
  }
  put(g, new TubeGeometry(new CatmullRomCurve3(pts), 120, 0.024, 8), M.enamelA);
  // bowl
  put(
    g,
    lathe(
      [
        [0.15, 1.14],
        [0.31, 1.22],
        [0.45, 1.42],
        [0.51, 1.66],
        [0.54, 1.8],
        [0.5, 1.8],
        [0.465, 1.66],
        [0.4, 1.44],
        [0.27, 1.28],
        [0.0, 1.24],
      ],
      56,
    ),
    M.metal,
  );
  put(g, new TorusGeometry(0.535, 0.024, 10, 56), M.metal, 0, 1.8, 0, Math.PI / 2);
  put(g, new TorusGeometry(0.487, 0.02, 8, 56), M.enamelA, 0, 1.58, 0, Math.PI / 2);
  // handles: two vertical loops
  for (const k of [-1, 1]) {
    put(g, new TorusGeometry(0.235, 0.036, 12, 44), M.metal, k * 0.66, 1.5, 0, 0, 0, k * 0.12);
    put(g, new TorusGeometry(0.235, 0.012, 6, 44), M.enamelA, k * 0.66, 1.5, 0.036, 0, 0, k * 0.12);
    put(g, new TorusGeometry(0.235, 0.012, 6, 44), M.enamelA, k * 0.66, 1.5, -0.036, 0, 0, k * 0.12);
  }
  // the sun
  put(g, new CylinderGeometry(0.03, 0.05, 0.62, 10), M.metal, 0, 1.55);
  put(g, new SphereGeometry(0.205, 36, 24), M.gemA, 0, 2.05);
  put(g, new TorusGeometry(0.315, 0.02, 8, 56), M.metal, 0, 2.05, 0, 1.25, 0.35, 0);
  const rays = M.tier === 3 ? 8 : 12;
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2,
      long = i % 2 === 0,
      h = long ? 0.26 : 0.16,
      r = 0.4 + h / 2;
    put(g, new ConeGeometry(long ? 0.05 : 0.038, h, 4), M.metal, Math.cos(a) * r, 2.05 + Math.sin(a) * r, 0, 0, 0, a - Math.PI / 2);
  }
  if (M.fancy)
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) / 12) * Math.PI * 2;
      put(g, new SphereGeometry(0.026, 10, 8), M.gemB, Math.cos(a) * 0.4, 2.05 + Math.sin(a) * 0.4, 0);
    }
  // where it catches the light: rim, ray tips, handles, the orb, the plinth
  const sp = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    sp.push(new Vector3(Math.cos(a) * 0.54, 1.8, Math.sin(a) * 0.54));
  }
  for (let i = 0; i < rays; i += 2) {
    const a = (i / rays) * Math.PI * 2;
    sp.push(new Vector3(Math.cos(a) * 0.66, 2.05 + Math.sin(a) * 0.66, 0));
  }
  for (const k of [-1, 1]) {
    sp.push(
      new Vector3(k * 0.9, 1.5, 0),
      new Vector3(k * 0.66, 1.74, 0),
      new Vector3(0, 2.1, k * 0.2),
      new Vector3(k * 0.46, 1.45, 0.2),
      new Vector3(k * 0.4, 0.26, 0.42),
    );
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.5;
    sp.push(new Vector3(Math.cos(a) * 0.66, 0.17, Math.sin(a) * 0.66));
  }
  g.userData.sparkles = sp;
  return g;
}

/**
 * OUTLANDS CUP — not a cup at all. A twisted spire of rock with a road wound round it, and at the top a great ring
 * standing on edge with a wayfinder's star hung inside it: four long points for the four worlds, four short for the
 * country between. Round the ring, on a tilted orbit, the worlds themselves.
 */
function outlandsTrophy(M) {
  const g = new Group();
  // plinth: three hexagonal steps
  put(g, new CylinderGeometry(0.66, 0.74, 0.12, 6), M.dark, 0, 0.06);
  put(g, new CylinderGeometry(0.54, 0.62, 0.11, 6), M.metal, 0, 0.175, 0, 0, 0.52);
  put(g, new CylinderGeometry(0.42, 0.5, 0.1, 6), M.dark, 0, 0.28);
  if (M.fancy)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.26;
      put(g, new SphereGeometry(0.04, 12, 9), i % 2 ? M.gemA : M.gemB, Math.cos(a) * 0.52, 0.19, Math.sin(a) * 0.52);
    }
  // the spire: square slabs, each turned a little further than the one below
  for (let i = 0; i < 13; i++) {
    const t = i / 12,
      w = 0.36 - t * 0.22;
    put(g, new CylinderGeometry(w * 0.92, w, 0.105, 4), M.metal, 0, 0.38 + i * 0.1, 0, 0, i * 0.3);
  }
  // and the road up it
  const pts = [];
  for (let i = 0; i <= 70; i++) {
    const t = i / 70,
      a = t * Math.PI * 6.5,
      r = 0.4 - t * 0.24;
    pts.push(new Vector3(Math.cos(a) * r, 0.36 + t * 1.24, Math.sin(a) * r));
  }
  put(g, new TubeGeometry(new CatmullRomCurve3(pts), 150, 0.022, 8), M.enamelA);
  // the collar the ring stands in
  put(g, new CylinderGeometry(0.06, 0.13, 0.12, 8), M.metal, 0, 1.7);
  // the ring, on edge, and a thinner one inside it
  const RY = 2.22,
    R = 0.44;
  put(g, new TorusGeometry(R, 0.05, 14, 64), M.metal, 0, RY, 0);
  put(g, new TorusGeometry(R - 0.075, 0.014, 8, 64), M.enamelA, 0, RY, 0);
  // the star
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2,
      long = i % 2 === 0,
      h = long ? 0.36 : 0.19;
    put(g, new ConeGeometry(long ? 0.062 : 0.044, h, 4), M.metal, Math.cos(a) * (0.05 + h / 2), RY + Math.sin(a) * (0.05 + h / 2), 0, 0, 0, a - Math.PI / 2);
  }
  put(g, new SphereGeometry(0.085, 24, 16), M.gemA, 0, RY, 0);
  for (const k of [-1, 1]) put(g, new ConeGeometry(0.05, 0.16, 4), M.metal, 0, RY, k * 0.1, (k * Math.PI) / 2, 0, 0);
  // four worlds on a tilted orbit round the ring (bronze makes do with the orbit)
  put(g, new TorusGeometry(0.6, 0.012, 6, 64), M.metal, 0, RY, 0, 1.15, 0.5, 0);
  if (M.tier !== 3)
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.6,
        v = new Vector3(Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0).applyEuler(new Euler(1.15, 0.5, 0));
      put(g, new SphereGeometry(i % 2 ? 0.05 : 0.064, 16, 12), i % 2 ? M.gemB : M.gemA, v.x, RY + v.y, v.z);
    }
  // finial
  put(g, new ConeGeometry(0.04, 0.2, 4), M.metal, 0, RY + R + 0.13, 0);
  const sp = [];
  for (let i = 0; i < 8; i += 2) {
    const a = (i / 8) * Math.PI * 2;
    sp.push(new Vector3(Math.cos(a) * 0.41, RY + Math.sin(a) * 0.41, 0.03));
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    sp.push(new Vector3(Math.cos(a) * (R + 0.05), RY + Math.sin(a) * (R + 0.05), 0));
  }
  sp.push(
    new Vector3(0, RY + R + 0.24, 0),
    new Vector3(0, RY, 0.12),
    new Vector3(0, RY, -0.12),
    new Vector3(0.3, 0.8, 0.2),
    new Vector3(-0.22, 1.2, -0.16),
    new Vector3(0.16, 1.5, 0.1),
  );
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    sp.push(new Vector3(Math.cos(a) * 0.68, 0.12, Math.sin(a) * 0.68));
  }
  g.userData.sparkles = sp;
  return g;
}

/**
 * THE TWO ROADS (the Frontier Cup's; first drawn for the Crossroads Cup). Two roads leave one plinth, wind round each other all the way up, and part at the top; what they
 * were both going to hangs between them. A signpost with too many arms stands where they part.
 */
function crossroadsTrophy(M) {
  const g = new Group();
  // plinth: a round drum on a square foot, set cornerwise
  put(g, new CylinderGeometry(0.74, 0.8, 0.1, 4), M.dark, 0, 0.05, 0, 0, Math.PI / 4);
  put(g, new CylinderGeometry(0.5, 0.56, 0.14, 40), M.metal, 0, 0.17);
  put(g, new CylinderGeometry(0.44, 0.5, 0.07, 40), M.dark, 0, 0.275);
  if (M.fancy)
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      put(g, new SphereGeometry(0.045, 12, 9), i % 2 ? M.gemA : M.gemB, Math.cos(a) * 0.62, 0.12, Math.sin(a) * 0.62);
    }
  // the two roads: a double helix that narrows to a waist and opens again, then each goes its own way
  const TOP = 1.86,
    strand = (ph) => {
      const pts = [];
      for (let i = 0; i <= 64; i++) {
        const t = i / 64,
          a = ph + t * Math.PI * 3,
          r = 0.13 + 0.22 * (1 - Math.sin(t * Math.PI)) ** 1.3;
        pts.push(new Vector3(Math.cos(a) * r, 0.31 + t * (TOP - 0.31), Math.sin(a) * r));
      }
      const e = pts[pts.length - 1],
        out = new Vector3(e.x, 0, e.z).normalize();
      for (let i = 1; i <= 10; i++) {
        const t = i / 10;
        pts.push(new Vector3(e.x + out.x * 0.3 * t, e.y + 0.62 * t - 0.16 * t * t, e.z + out.z * 0.3 * t));
      }
      return pts;
    };
  const A = strand(0),
    B = strand(Math.PI);
  put(g, new TubeGeometry(new CatmullRomCurve3(A), 220, 0.05, 10), M.metal);
  put(g, new TubeGeometry(new CatmullRomCurve3(B), 220, 0.05, 10), M.fancy ? M.enamelA : M.metal);
  // rungs between them, like sleepers, up the twist
  for (let i = 4; i <= 60; i += 4) {
    const a = A[i],
      b = B[i],
      d = new Vector3().subVectors(b, a),
      m = new Vector3().addVectors(a, b).multiplyScalar(0.5);
    put(g, new CylinderGeometry(0.012, 0.012, d.length(), 6), M.dark, m.x, m.y, m.z, 0, -Math.atan2(d.z, d.x), Math.PI / 2);
  }
  // the two ends, capped
  const ea = A[A.length - 1],
    eb = B[B.length - 1];
  for (const e of [ea, eb]) put(g, new SphereGeometry(0.075, 16, 12), M.metal, e.x, e.y, e.z);
  // the prize, hung between them: a faceted stone in a ring
  const PY = ea.y - 0.02;
  put(g, new TorusGeometry(0.2, 0.022, 10, 48), M.metal, 0, PY, 0, 0, Math.atan2(ea.x, ea.z), 0);
  put(g, new SphereGeometry(0.165, 6, 4), M.gemA, 0, PY, 0);
  for (const e of [ea, eb]) {
    const d = new Vector3(e.x, 0, e.z),
      L = d.length() - 0.2;
    d.normalize();
    put(g, new CylinderGeometry(0.012, 0.012, L, 6), M.metal, d.x * (0.2 + L / 2), PY, d.z * (0.2 + L / 2), 0, -Math.atan2(d.z, d.x), Math.PI / 2);
  }
  // the signpost, up through the waist: four arms, each pointing somewhere else (bronze gets two)
  put(g, new CylinderGeometry(0.018, 0.024, TOP - 0.2, 8), M.dark, 0, 0.31 + (TOP - 0.2) / 2, 0);
  const arms = M.tier === 3 ? 2 : 4;
  for (let i = 0; i < arms; i++) {
    const a = i * 1.9 + 0.4,
      y = 1.02 + i * 0.105;
    put(g, new ConeGeometry(0.05, 0.3, 4), i % 2 ? M.gemB : M.metal, Math.cos(a) * 0.15, y, Math.sin(a) * 0.15, 0, -a, -Math.PI / 2);
  }
  // finial over the stone
  put(g, new ConeGeometry(0.035, 0.2, 4), M.metal, 0, PY + 0.32, 0);
  const sp = [
    new Vector3(0, PY, 0.14),
    new Vector3(0, PY, -0.14),
    new Vector3(0.14, PY, 0),
    new Vector3(-0.14, PY, 0),
    new Vector3(0, PY + 0.42, 0),
    ea.clone(),
    eb.clone(),
  ];
  for (let i = 6; i <= 60; i += 9) {
    sp.push(A[i].clone(), B[i].clone());
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    sp.push(new Vector3(Math.cos(a) * 0.62, 0.14, Math.sin(a) * 0.62));
  }
  g.userData.sparkles = sp;
  return g;
}

/** One design per cup. A new cup gets a new function here; until it has one it borrows the first. */
// The designs, by name. A cup says which it is played for (`trophy` in track/cups.js); a cup that names none, or one that is
// not here, gets the chalice. As track/cups.js stands: the Crossroads Cup is played for the chalice and the Frontier Cup
// for 'tworoads' (which was first drawn for the Crossroads Cup). 'outlands' was the Outlands Cup's: that cup is gone and no
// cup names the design, which is kept on purpose (see cups.js).
export const TROPHY_DESIGNS = { chalice: solsticeTrophy, outlands: outlandsTrophy, tworoads: crossroadsTrophy };

/** How a trophy sits on its turntable: a slow turn, a slower bob, a slight lean. */
// `pad`: the canvas is drawn that much larger than its box (CSS scales it to match) with the camera that much further back, so the
// trophy is the size it was but has clear space all round it for its sparkles to flare into.
export const TROPHY_VIEW = { pad: 1.3, fov: 26, cam: [0, 1.7, 6.9 * 1.52], look: [0, 1.34, 0], speed: 0.42, bob: 0.035, bobRate: 0.7, lean: 0.07 };
/** Framing for a car on the same turntable (the garage). */
export const CAR_VIEW = { fov: 24, cam: [0, 3.0, 15], look: [0, 0.95, 0], speed: 0.24, bob: 0.07, bobRate: 0.9, tilt: 0.04, start: 0.7 };
/** The cars on the garage buttons: tighter, and room for the tall ones. */
export const CAR_FACE = { fov: 17, cam: [0, 1.8, 8.2], look: [0, 0.62, 0], speed: 0 };
/** The cars down the side of a results table: all turning together. */
export const CAR_ROW = { fov: 20, cam: [0, 1.7, 8.2], look: [0, 0.5, 0], speed: 0.85, start: 2.2, aspect: 288 / 132 };
/** The car under the main menu and the cars on the podium: turning, with a bob and a lean. */
export const CAR_POD = { fov: 20, cam: [0, 1.7, 8.2], look: [0, 0.5, 0], speed: 0.9, start: 2.2, bob: 0.05, bobRate: 1.3, lean: 0.05 };
/** A still of a car: the small picture of a car in a given paint (UI `_carImg`). */
export const CAR_SHOT = { fov: 20, cam: [0, 1.7, 8.2], look: [0, 0.5, 0], speed: 0 };

/**
 * One hidden WebGL canvas serves every trophy and car on screen: each visible "view" is
 * rendered into a corner of it in turn and copied to that view's own 2D canvas, where the
 * sparkles are then drawn on top. Views look after themselves — they stop being drawn when
 * their menu screen is hidden and are forgotten when their canvas leaves the page.
 */
export class TrophyRoom {
  constructor() {
    this.ok = null;
    this.cache = new Map();
    this.shots = new Map();
    this.views = [];
    this._raf = 0;
    this._w = 0;
    this._h = 0;
  }

  _init() {
    if (this.ok !== null) return this.ok;
    try {
      const canvas = (this.canvas = document.createElement('canvas'));
      // (its own device on its own context, the normal depth buffer: render/device/Device.js, group 6; every draw a pass, cleared
      //  by the pass, at the exposure of what it shows: `_exposure`)
      const dev = (this.device = createDevice({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
        reverse: false,
        clearColor: [0x000000, 0],
        toneMapping: 'aces',
        exposure: 1.1,
      }));
      this.renderer = dev.renderer; // (three's renderer, for the review tools: tools/program-share.mjs)
      this._exposure = 1.1;
      this._pass = { name: 'trophy', scene: null, camera: null, target: null, clear: true, viewport: [0, 0, 1, 1], scissor: null, exposure: 1.1 };
      this._pass.scissor = this._pass.viewport;
      const scene = (this.scene = new Scene());
      // (a maker of its own for this bake, let go of after it; the cars' maps get the device's kept one: CarReflections. So the
      //  objects three makes here, each with an id drawn from Math.random, are the ones made before group 6: render/device/Device.js)
      scene.environment = dev.environment(() => new RoomEnvironment(), 0.02).texture;
      const key = new DirectionalLight(0xfff0d8, 2.6);
      key.position.set(3, 5, 4);
      scene.add(key);
      const rim = new DirectionalLight(0xff7ab8, 1.5);
      rim.position.set(-4, 2, -3);
      scene.add(rim);
      // a light that wanders, so highlights slide over the metal even on a slow turntable
      this.glint = new DirectionalLight(0xffffff, 3.2);
      scene.add(this.glint);
      this.trophyEnv = scene.environment;
      this.trophyLights = [key, rim, this.glint];
      // cars are shown in the one light every picture of a car has (render/CarLight.js), not in the trophies' studio
      this.carRig = carLights();
      for (const l of this.carRig.all) {
        l.visible = false;
        scene.add(l);
      }
      this.carMaps = new CarReflections(dev);
      this.camera = new PerspectiveCamera(26, 1, 0.1, 80);
      this.pivot = new Group();
      scene.add(this.pivot);
      this.ok = true;
    } catch {
      this.ok = false;
    }
    return this.ok;
  }
  get available() {
    return this._init();
  }

  _model(cup, tier) {
    const key = (cup.trophy || 'chalice') + ':' + cup.colors.join() + ':' + tier;
    if (!this.cache.has(key)) {
      const design = TROPHY_DESIGNS[cup.trophy] || TROPHY_DESIGNS.chalice;
      const g = design(
        materials(
          tier,
          cup.colors.map((c) => new Color(c).getHex()),
        ),
      );
      g.userData.glint = (FINISH[tier] || FINISH[0]).glint;
      this.cache.set(key, g);
    }
    return this.cache.get(key);
  }

  /** Render `obj` into the bottom-left w × h pixels of the shared canvas. */
  _draw(obj, angle, w, h, view, t = 0) {
    if (w > this._w || h > this._h) {
      this._w = Math.max(this._w, w);
      this._h = Math.max(this._h, h);
      this.device.size(this._w, this._h);
    }
    this.device.stats.pictureBegins(); // (one picture: this thing, and its glow if it is a car)
    this._drawAt(obj, angle, 0, 0, w, h, view, t);
  }
  _drawAt(obj, angle, x, y, w, h, view, t = 0) {
    const c = this.camera;
    c.fov = view.fov;
    c.aspect = w / h;
    c.position.set(...view.cam);
    c.lookAt(...view.look);
    c.updateProjectionMatrix();
    this.pivot.clear();
    this.pivot.add(obj);
    this._light(obj);
    this._shown = obj;
    this.pivot.rotation.set(view.tilt || 0, angle, (view.lean || 0) * Math.cos(t * 0.31));
    this.pivot.position.y = Math.sin(t * (view.bobRate || 0.9)) * (view.bob || 0);
    this.glint.position.set(Math.cos(t * 0.9) * 5, 3.5 + Math.sin(t * 0.53) * 2, Math.sin(t * 0.9) * 5 + 3);
    // (the slot w x h at x, y of the canvas, cleared see-through first)
    const p = this._pass,
      v = p.viewport;
    v[0] = x;
    v[1] = y;
    v[2] = w;
    v[3] = h;
    p.scene = this.scene;
    p.camera = c;
    p.exposure = this._exposure;
    this.device.draw(p);
  }
  /** A car (its group carries `userData.car`, the CarModel) in the cars' light, in its world's colours; anything else in the trophies'. */
  _light(obj) {
    const car = obj.userData && obj.userData.car,
      s = this.scene;
    for (const l of this.carRig.all) l.visible = !!car;
    for (const l of this.trophyLights) l.visible = !car;
    if (car) {
      this.carRig.world(car.design);
      s.environment = this.carMaps.get(car.design);
      s.environmentIntensity = CAR_ENV;
      this._exposure = CAR_EXPOSURE;
    } else {
      s.environment = this.trophyEnv;
      s.environmentIntensity = 1;
      this._exposure = 1.1;
    }
  }
  /** Copy what _draw just rendered into a 2D context. */
  _blit(ctx, w, h) {
    ctx.clearRect(0, 0, w, h);
    this.device.capture(ctx, 0, this._h - h, w, h, 0, 0, w, h);
    // a car: the halo on its lit parts, as the garage's bloom draws it (render/CarLight.js)
    const car = this._shown && this._shown.userData && this._shown.userData.car;
    if (car) {
      renderGlow(this.device, this.scene, this.camera, this._shown, [0, 0, w, h], this._exposure);
      addGlow(ctx, this.device, 0, this._h - h, w, h);
    }
  }

  /** Glints: four-pointed stars that flare on the model's edges as they swing through the light. */
  _sparkle(ctx, w, h, obj, angle, t, seed, pad = 1) {
    const pts = obj.userData.sparkles,
      col = obj.userData.glint;
    if (!pts || !col) return;
    this.pivot.updateMatrixWorld(true);
    this.camera.updateMatrixWorld(true);
    const v = _v,
      mid = _m.setFromMatrixPosition(this.pivot.matrixWorld).applyMatrix4(this.camera.matrixWorldInverse).z;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < pts.length; i++) {
      const k = Math.pow(Math.max(0, Math.sin(angle * 3.0 + i * 2.399 + seed) * 0.6 + Math.sin(t * 1.3 + i * 1.7 + seed) * 0.4), 14);
      if (k < 0.02) continue;
      v.copy(pts[i]).applyMatrix4(this.pivot.matrixWorld);
      const depth = _m.copy(v).applyMatrix4(this.camera.matrixWorldInverse).z;
      if (depth < mid - 0.05) continue; // round the back
      v.project(this.camera);
      const x = (v.x * 0.5 + 0.5) * w,
        y = (1 - (v.y * 0.5 + 0.5)) * h,
        R = Math.max(5, (Math.min(w, h) / pad) * (0.07 + 0.11 * k));
      const g = ctx.createRadialGradient(x, y, 0, x, y, R * 0.45);
      g.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},${0.95 * k})`);
      g.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, R * 0.45, 0, 6.3);
      ctx.fill();
      ctx.strokeStyle = `rgba(255,255,255,${0.9 * k})`;
      ctx.lineWidth = Math.max(1, R * 0.05);
      ctx.lineCap = 'round';
      const rot = t * 0.4 + i;
      for (let a = 0; a < 2; a++) {
        const dx = Math.cos(rot + (a * Math.PI) / 2) * R * (a ? 0.6 : 1),
          dy = Math.sin(rot + (a * Math.PI) / 2) * R * (a ? 0.6 : 1);
        ctx.beginPath();
        ctx.moveTo(x - dx, y - dy);
        ctx.lineTo(x + dx, y + dy);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  /** A still of any object as a data URL (cached under `key`), or null without 3D. */
  snapshotObject(key, obj, view, w, h, angle) {
    if (!this._init()) return null;
    if (!this.shots.has(key)) {
      this._draw(obj, angle, w, h, view);
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      this._blit(c.getContext('2d'), w, h);
      this.shots.set(key, c.toDataURL('image/png'));
    }
    return this.shots.get(key);
  }

  /** Bring a 2D canvas to life with a turning object. */
  attach(canvas, obj, view, seed = 0) {
    if (!this._init()) return false;
    this.views = this.views.filter((v) => v.canvas !== canvas);
    const v = {
      canvas,
      ctx: canvas.getContext('2d'),
      obj,
      view,
      seed,
      angle: (view.start !== undefined ? view.start : -0.9) + seed,
      t: seed * 3,
      screen: canvas.closest('.screen'),
      vel: view.speed,
      held: false,
      onFrame: null,
    };
    this.views.push(v);
    if (!this._raf) {
      this._last = performance.now();
      this._raf = requestAnimationFrame((n) => this._tick(n));
    }
    return v;
  }
  /**
   * A results board: the same object drawn once for every slot ([{ el, prepare(), scale() }]), straight onto the shared
   * canvas, which is laid over `host` for the purpose. No copies, one clear, and every one of them at the same angle.
   */
  board(host, slots, obj, view) {
    if (!this._init()) return false;
    this.endBoard();
    const c = this.canvas;
    c.className = 'boardgl';
    host.appendChild(c);
    this._board = { host, slots, obj, view, angle: view.start || 0, screen: host.closest('.screen') };
    if (!this._raf) {
      this._last = performance.now();
      this._raf = requestAnimationFrame((n) => this._tick(n));
    }
    return true;
  }
  endBoard() {
    if (!this._board) return;
    this._board = null;
    this.canvas.remove();
    this.canvas.className = '';
  }
  _drawBoard(dt) {
    const B = this._board,
      dev = this.device,
      c = this.canvas;
    if (!B.host.isConnected || (B.screen && !B.screen.classList.contains('show'))) {
      this.endBoard();
      return;
    }
    const H = B.host.getBoundingClientRect(),
      dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const W = Math.max(2, Math.round(H.width * dpr)),
      Ht = Math.max(2, Math.round(H.height * dpr));
    if (c.width !== W || c.height !== Ht) {
      dev.size(W, Ht);
      this._w = W;
      this._h = Ht;
    }
    dev.stats.pictureBegins(); // (the board's frame: one picture, every slot in it)
    dev.clear();
    B.angle += dt * B.view.speed;
    for (const s of B.slots) {
      const q = s.el.getBoundingClientRect();
      if (q.width < 4 || q.height < 4) continue; // its table is not the one showing
      const k = s.scale ? s.scale() : 1;
      if (k < 0.02) continue;
      s.prepare();
      // the picture keeps its own shape (it may stand taller than its row), sized by the slot's width
      const w = q.width * dpr * k,
        h = (B.view.aspect ? q.width / B.view.aspect : q.height) * dpr * k,
        cx = (q.left - H.left + q.width / 2) * dpr,
        cy = (q.top - H.top + q.height / 2) * dpr;
      this._drawAt(B.obj, B.angle, Math.round(cx - w / 2), Math.round(Ht - cy - h / 2), Math.round(w), Math.round(h), B.view);
    }
  }
  /** Build and draw a thing once, small, so its geometry and shaders exist before it is first wanted on screen. */
  warm(obj, view) {
    if (this._init()) this._draw(obj, 0, 48, 48, view);
  }
  /** A cup's trophy, in a finish, turning in `canvas`. */
  attachTrophy(canvas, cup, tier, seed = 0) {
    return this._init() && this.attach(canvas, this._model(cup, tier), TROPHY_VIEW, seed);
  }
  /** Turn any object inside `host` (the garage). */
  spin(host, obj, view) {
    if (!this._init()) return false;
    host.textContent = '';
    const c = document.createElement('canvas');
    c.className = 'trophy3d';
    host.appendChild(c);
    const v = this.attach(c, obj, view);
    // take hold of it: drag (mouse or finger) to turn it yourself; let go and it coasts back to its own slow spin
    let x = null,
      at = 0;
    c.addEventListener('pointerdown', (e) => {
      x = e.clientX;
      at = performance.now();
      v.held = true;
      v.vel = 0;
      try {
        c.setPointerCapture(e.pointerId);
      } catch {
        /* fine */
      }
      e.preventDefault();
    });
    c.addEventListener('pointermove', (e) => {
      if (x === null) return;
      const now = performance.now(),
        d = (e.clientX - x) * 0.011;
      v.angle += d;
      v.vel = v.vel * 0.5 + (d / Math.max(0.008, (now - at) / 1000)) * 0.5;
      x = e.clientX;
      at = now;
    });
    const drop = () => {
      if (x === null) return;
      x = null;
      v.held = false;
      if (performance.now() - at > 120) v.vel = 0;
      v.vel = Math.max(-9, Math.min(9, v.vel));
    };
    c.addEventListener('pointerup', drop);
    c.addEventListener('pointercancel', drop);
    return v;
  }
  stop() {
    /* views retire themselves when their canvas leaves the page */
  }

  _tick(now) {
    const dt = Math.min(0.1, (now - this._last) / 1000);
    this._last = now;
    this.views = this.views.filter((v) => v.canvas.isConnected);
    if (this._board) this._drawBoard(dt);
    if (!this.views.length && !this._board) {
      this._raf = 0;
      return;
    }
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const v of this.views) {
      if (v.screen && !v.screen.classList.contains('show')) continue; // its menu is not up
      const cw = v.canvas.clientWidth,
        ch = v.canvas.clientHeight;
      if (cw < 4 || ch < 4) continue;
      const pad = v.view.pad || 1,
        w = Math.min(1600, Math.round(cw * dpr * pad)),
        h = Math.min(1200, Math.round(ch * dpr * pad));
      if (v.canvas.width !== w || v.canvas.height !== h) {
        v.canvas.width = w;
        v.canvas.height = h;
      }
      if (!v.held) {
        v.vel += (v.view.speed - v.vel) * Math.min(1, dt * 1.6);
        v.angle += dt * v.vel;
      }
      v.t += dt;
      if (v.onFrame) v.onFrame(dt, v.t);
      this._draw(v.obj, v.angle, w, h, v.view, v.t);
      this._blit(v.ctx, w, h);
      this._sparkle(v.ctx, w, h, v.obj, v.angle, v.t, v.seed, pad);
    }
    this._raf = requestAnimationFrame((n) => this._tick(n));
  }
}
const _v = new Vector3(),
  _m = new Vector3();
