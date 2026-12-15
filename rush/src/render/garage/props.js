// THE BAY'S FITTINGS: the machines, tools, hoses and lights that make the hangar bay of render/GarageStage.js a working garage.
// Built once with the stage; `update(t, dt)` each frame for whatever moves or pulses.
//
// The owner, 15 December: "the garage room needs alot more stuff should lool spacy and functional, tools, machines, hoses,
// glowy shit". And, the same day: "some of those machines better animate a little, subtle, slow.. some lights on, some slow
// blinks, etc".
//
// How it is drawn: every part that stands still is merged by surface (painted steel, bare metal, rubber, near black, the label
// atlas, hazard paint, three kinds of glow, the screens) into one mesh each; every part that moves (the two arms, the crane's
// trolley, hook and pendant, gauge needles, fans, pump rods) is merged the same way into one skinned mesh per surface, one bone
// per moving part. Status lights and the cells' bands are two instanced meshes, their colours set each frame. About 25 draws.
//
// Where things stand (measured with the stage's cameras; see issues/reports/props.md): the wide view sees the back wall from
// x -14 to +7 and only up to y 5-7, the left part under the menu; the upright view sees x -9..+9 at the back and up to the
// ceiling. So the machines stand round the back wall both sides of the viewport, the arms and the crane's hook a little
// behind the pedestal, and the fittings the task put in the near corners (cart, tyres, jack) are pulled back to where either
// view sees them.
import {
  Bone,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  Skeleton,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { Batch, Frame, makeSurfaces, trs } from './kit.js';
import { makeScreens } from './screens.js';
import { makeArmBones, armIdle } from './arms.js';
import {
  P,
  M,
  G,
  wallRuns,
  engine,
  catwalk,
  charger,
  cellRack,
  toolWall,
  crate,
  drum,
  console_,
  toolCart,
  tyres,
  jack,
  pipes,
  floorLamp,
  workLight,
  hose,
  hang,
} from './machines.js';

const _q = new Quaternion(),
  _Z = new Vector3(0, 0, 1),
  _col = new Color();

/**
 * @param {object} ctx
 * @param {import('three').Scene} ctx.scene  add everything to this (or to a Group added to it)
 * @param {'high'|'medium'|'low'} ctx.tier
 * @param {{metal, panel, dark}} ctx.mats   the bay's own standard materials (dark gunmetal, wall plate, near black)
 * @param {(gain:number, which?:'light'|'second') => import('three').MeshBasicMaterial} ctx.strip
 *        a glowing material that takes the chosen world's colour ('light' its main colour, 'second' the other) at that gain
 * @param {{ROOM_R:number, ROOM_H:number, PED_R:number, TOP_Y:number, WIN_A:number, SILL:number, HEAD:number}} ctx.dims
 * @returns {{ update(t:number, dt:number): void }}
 */
export function buildGarageProps(ctx) {
  const { scene, tier, strip } = ctx;
  const root = new Group();
  root.name = 'garage-props';
  scene.add(root);
  const S = makeSurfaces(tier),
    lv = S.lv,
    T = S.T;
  const scr = makeScreens(lv);
  const sb = new Batch(tier),
    db = new Batch(tier, true);
  const bones = [new Bone()]; // (bone 0 holds still: the fixed end of anything that stretches)
  root.add(bones[0]);
  const SF = new Frame(sb),
    DF = new Frame(db, new Matrix4(), { bone: 0 });
  const leds = [],
    bands = [],
    needles = [],
    spins = [],
    strokes = [];

  const K = {
    rects: S.rects,
    scr,
    /** A moving part at a local point of a (still) frame: its bone, and a frame to build it in. */
    bone(f, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, parent = root) {
      const m = f.m.clone().multiply(trs(x, y, z, ry, rx, rz));
      const b = new Bone();
      parent.updateMatrixWorld(true);
      new Matrix4().copy(parent.matrixWorld).invert().multiply(m).decompose(b.position, b.quaternion, b.scale);
      parent.add(b);
      bones.push(b);
      b.updateMatrixWorld(true);
      return { bone: b, idx: bones.length - 1, f: new Frame(db, m, { bone: bones.length - 1 }) };
    },
    needle: (b, base, amp, rate) => needles.push({ b, q0: b.quaternion.clone(), base, amp, rate, ph: needles.length * 2.3 }),
    spin: (b, rate) => spins.push({ b, q0: b.quaternion.clone(), rate }),
    stroke: (b, amp, rate) =>
      strokes.push({ b, p0: b.position.clone(), ax: new Vector3(0, 1, 0).applyQuaternion(b.quaternion), amp, rate, ph: strokes.length * 1.7 }),
    led: (f, x, y, z, o = {}) => leds.push({ m: f.m.clone().multiply(trs(x, y, z, 0, o.up ? -Math.PI / 2 : 0)), ...o }),
    band: (f, x, y, z, R, r, o = {}) => bands.push({ m: f.m.clone().multiply(trs(x, y, z, 0, 0, 0, R, R, R)), ...o }),
  };
  const wall = (a, r) => SF.child(r * Math.sin(a), 0, -r * Math.cos(a), -a);
  const toward = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);

  // ── the back wall, left of the viewport: service pipes, a charger, the cell rack, a tool wall ──
  pipes(wall(-0.411, 16.25), K, { label: 'o2' });
  const L1 = wall(-0.561, 16.55);
  const c1 = charger(L1, K, { slot: 'charge', label: 'h2' });
  cellRack(wall(-0.785, 16.5), K);
  toolWall(wall(-1.01, 16.8), K, { slot: 'wave' });
  // a big wall screen over the rack, a junction box with lights over the tool wall
  {
    const w = wall(-0.785, 16.95);
    w.box('paint', 1.78, 1.04, 0.12, 0, 4.75, 0.06, { c: P.dark, r: 0.03 });
    w.plate('scr', scr.rect('status'), 1.62, 0.9, 0, 4.75, 0.125);
    w.box('gs', 1.6, 0.02, 0.02, 0, 4.17, 0.1, { r: 0, c: [1.6, 1.6, 1.6] });
    const j = wall(-1.01, 16.95);
    j.box('paint', 0.8, 0.5, 0.2, 0.6, 4.55, 0.1, { c: P.gun, r: 0.03 });
    [G.green, G.green, G.amber, G.dim].forEach((c, i) =>
      K.led(j, 0.36 + i * 0.12, 4.43, 0.205, { c, mode: ['on', 'breathe', 'blink', 'off'][i], rate: 0.12 + i * 0.05, phase: i }),
    );
    j.plate('atlas', S.rects.hv, 0.4, 0.15, 0.6, 4.67, 0.202, { lod: 1 });
  }
  // ── the back wall, right: pipes, the coolant unit, a second tool wall, cases ──
  pipes(wall(0.411, 16.25), K, { label: 'o2', ledC: G.amber, ledMode: 'blink' });
  const R1 = wall(0.561, 16.55);
  const c2 = charger(R1, K, { slot: 'bars', label: 'cool', accent: P.teal, fanRate: 0.6, pumpRate: 0.13 });
  toolWall(wall(0.785, 16.8), K, { slot: 'log', accent: P.blue });
  {
    const w = wall(1.01, 16.2);
    crate(w, K, 1.7, 0.95, 1.0, -0.3, 0, 0.5, 0.02, { c: P.gun, label: 'cells', led: { c: G.green, mode: 'breathe', rate: 0.1 } });
    crate(w, K, 1.1, 0.7, 0.8, -0.2, 0.95, 0.55, -0.12, { c: P.amber, c2: 0xb87418, label: 'lift', labelAspect: 0.33 });
    drum(w, 0.95, 0.55, { c: P.blue });
    const s = wall(0.785, 16.95);
    s.box('paint', 1.5, 0.9, 0.12, 0, 4.75, 0.06, { c: P.dark, r: 0.03 });
    s.plate('scr', scr.rect('radar'), 1.36, 0.78, 0, 4.75, 0.125);
  }
  // ── control desks below the viewport, facing the room ──
  console_(SF.child(-3.6, 0, -14.15, 0.17), K, { slots: ['tele', 'wire', 'graph'] });
  console_(SF.child(3.7, 0, -14.1, -0.15), K, { slots: ['cells', 'tele2', 'radar'] });

  // ── the floor: hazard paint at the wall's foot, cable trays, marker lamps, cases, drums ──
  sb.add('hazard', ring(15.15, 15.5, 512, 0.45), trs(0, 0.004, 0), { uv: 'keep' });
  tray(SF, S.rects, -0.6, 6.1, 15.35);
  for (const a of [-0.53, -0.673, -0.898, -1.122, 0.53, 0.673, 0.898, 1.122]) floorLamp(wall(a, 15.0), 0, 0, 0, Math.abs(a) > 0.8 ? 'gs' : 'gl');
  crate(SF, K, 1.5, 0.85, 1.0, -10.4, 0, -9.5, 0.75, { c: P.dark, label: 'h2', glow: 'gl' });
  crate(SF, K, 0.9, 0.55, 0.7, -10.5, 0.85, -9.45, 0.55, {
    c: P.amber,
    c2: 0xb87418,
    label: 'warn',
    labelAspect: 0.875,
    led: { c: G.amber, mode: 'blink', rate: 0.22 },
  });
  crate(SF, K, 1.3, 0.75, 0.9, 5.65, 0, -12.35, -0.35, { c: P.gun, label: 'noflame', glow: 'gs' });
  crate(SF, K, 0.8, 0.5, 0.6, 5.75, 0.75, -12.3, -0.5, { c: P.white, c2: P.light, label: 'num2', labelAspect: 0.66 });
  drum(SF, -5.6, -13.0, { c: P.blue });
  drum(SF, -6.2, -12.6, { c: P.amber });
  drum(SF, 8.6, -10.6, { c: P.red });
  // service runs along the wall above the machines, both sides; a thruster on its cradle on the floor
  wallRuns(SF, -0.42, -1.4, [-0.449, -0.673, -0.898, -1.122, -1.346]);
  wallRuns(SF, 0.42, 1.4, [0.449, 0.673, 0.898, 1.122, 1.346]);
  catwalk(SF, K, -0.462, -1.42, [-0.673, -0.898, -1.122, -1.346]);
  catwalk(SF, K, 0.462, 1.42, [0.673, 0.898, 1.122, 1.346]);
  engine(SF.child(-8.6, 0, -6.4, toward(-8.6, -6.4, 1.1, 11.6)), K);
  // near the left arm: the spare tyres, a jack and a stand, a work light on a tripod aimed at the car
  tyres(SF, -6.7, -1.3, 4);
  tyres(SF, -7.55, -1.75, 2);
  jack(SF, K, -5.7, 0.4, 0.5);
  workLight(SF, -7.6, -4.2, toward(-7.6, -4.2, 0, 0), 0.22);
  // near the right arm: the tool cart
  toolCart(SF.child(4.75, 0, -9.4, -0.35), K, { slot: 'diag', c: P.red });

  // ── hoses: from each charger's nozzle along the floor to the pedestal's foot; a cable from each desk; slung hoses ──
  {
    const r = 0.075;
    const a = L1.at(...c1.port);
    const pedFoot = (b) => [4.24 * Math.sin(b), r, -4.24 * Math.cos(b)];
    const near = (b, d) => [(4.24 + d) * Math.sin(b), r, -(4.24 + d) * Math.cos(b)];
    const polar = (an, rr) => [rr * Math.sin(an), r, -rr * Math.cos(an)];
    // (each runs beside the tray, never over it: the left one on the viewport's side of its tray, the right one has none)
    hose(
      SF,
      [
        [a.x, a.y, a.z],
        L1.at(0.0, 0.55, 1.2).toArray(),
        L1.at(0.25, r, 1.6).toArray(),
        polar(-0.535, 13.6),
        polar(-0.555, 11.4),
        polar(-0.53, 9.0),
        polar(-0.5, 6.6),
        polar(-0.5, 5.2),
        pedFoot(-0.5),
      ],
      r,
    );
    const b = R1.at(...c2.port);
    hose(
      SF,
      [
        [b.x, b.y, b.z],
        R1.at(0.0, 0.55, 1.2).toArray(),
        R1.at(-0.25, r, 1.6).toArray(),
        polar(0.585, 13.6),
        polar(0.605, 11.0),
        polar(0.585, 8.6),
        polar(0.55, 6.3),
        polar(0.55, 5.2),
        pedFoot(0.55),
      ],
      r,
    );
    hose(
      SF,
      [
        [-3.2, 0.05, -13.9],
        [-2.6, 0.035, -11.0],
        [-1.4, 0.035, -7.5],
        near(-0.22, 0.7).map((v, i) => (i === 1 ? 0.035 : v)),
        [4.24 * Math.sin(-0.22), 0.035, -4.24 * Math.cos(-0.22)],
      ],
      0.035,
      { ends: 'b' },
    );
    hose(
      SF,
      [
        [3.4, 0.05, -13.85],
        [2.9, 0.035, -10.5],
        [1.5, 0.035, -7.4],
        near(0.25, 0.7).map((v, i) => (i === 1 ? 0.035 : v)),
        [4.24 * Math.sin(0.25), 0.035, -4.24 * Math.cos(0.25)],
      ],
      0.035,
      { ends: 'b', glow: 'gs' },
    );
    // slung between the pipes and the chargers' hoods, and between the junction boxes high on the wall
    hang(SF, wall(-0.411, 16.25).at(0.0, 3.5, 0.3).toArray(), L1.at(-0.9, 3.42, 0.45).toArray(), 0.55, 0.05, { ends: 'both' });
    hang(SF, wall(0.411, 16.25).at(0.0, 3.6, 0.3).toArray(), R1.at(0.9, 3.42, 0.45).toArray(), 0.5, 0.05, { ends: 'both', glow: 'gs' });
    hang(SF, L1.at(0.9, 5.25, 0.2).toArray(), wall(-0.785, 16.6).at(-0.4, 4.4, 0.2).toArray(), 0.4, 0.03, { ends: 'none' });
    hang(SF, wall(-0.785, 16.6).at(0.5, 4.45, 0.2).toArray(), wall(-1.01, 16.6).at(0.3, 4.35, 0.25).toArray(), 0.45, 0.03, { ends: 'none', part: { lod: 1 } });
  }

  // ── the service arms ──
  const ARMS = [
    {
      x: -5.2,
      z: -2.6,
      poses: (c) => [
        [c + 2.65, 1.7, 1.7, 2.3, 7],
        [c + 0.6, 1.3, 3.0, 1.8, 0.5],
        [c + 0.12, 2.6, 2.75, 2.7, 5],
        [c - 0.25, 2.3, 2.9, 2.5, 6],
        [c + 0.5, 1.3, 3.0, 1.8, 0.5],
        [c + 0.95, 2.0, 1.5, 1.9, 6],
      ],
      ph: 0.1,
    },
    {
      x: 5.1,
      z: -5.6,
      poses: (c) => [
        [c + 3.45, 1.7, 1.7, 2.3, 8],
        [c + 1.6, 1.3, 2.8, 1.8, 0.3],
        [c + 0.3, 3.0, 1.6, 1.8, 6],
        [c + 0.4, 3.2, 2.8, 2.0, 5],
        [c + 1.6, 1.3, 2.8, 1.8, 0.3],
        [c + 4.01, 1.6, 1.35, 2.8, 6],
      ],
      ph: 0.55,
    },
  ];
  const arms = ARMS.map((A) => {
    armBase(SF, S.rects, A.x, A.z, toward(A.x, A.z, 0, 0));
    const arm = makeArmBones(root, bones, A.x, A.z);
    root.updateMatrixWorld(true);
    dressArm(db, S.rects, arm);
    const c = Math.atan2(A.z, -A.x); // (the yaw that faces the car: forward is (cos yaw, -sin yaw))
    return armIdle(arm, A.poses(c), A.ph, 6.5);
  });

  // ── the crane: a truss across the bay at the roof, its trolley, the hook and the pendant hanging from it ──
  const crane = buildCrane(SF, K, root, bones, db);

  // ── merge, skin, light ──
  const std = (o) => new MeshStandardMaterial({ vertexColors: true, ...o });
  const paint = std({ map: T.paint, roughnessMap: T.paintRM, metalnessMap: T.paintRM, roughness: 1, metalness: 1 });
  paint.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      #ifdef USE_METALNESSMAP
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.30, 0.32), smoothstep(0.55, 0.9, texture2D(metalnessMap, vMetalnessMapUv).b));
      #endif`,
    );
  };
  const glL = strip(1, 'light'),
    glS = strip(1, 'second');
  glL.vertexColors = glS.vertexColors = true;
  const mats = {
    paint,
    metal: std({ map: T.metal, roughnessMap: T.metalR, roughness: 1, metalness: 0.9 }),
    rubber: std({ color: 0x18181a, roughness: 0.8, metalness: 0, normalMap: T.ribs, normalScale: new Vector2(0.9, 0.9) }),
    dark: std({ color: 0x0c0c0f, roughness: 0.55, metalness: 0.5 }),
    atlas: std({ map: T.atlas, roughness: 0.55, metalness: 0.2 }),
    hazard: std({ map: T.hazard, roughness: 0.7, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    gl: glL,
    gs: glS,
    gf: new MeshBasicMaterial({ vertexColors: true }),
    scr: new MeshBasicMaterial({ map: scr.tex, vertexColors: true, color: new Color(1.5, 1.5, 1.5) }),
  };
  const stats = { staticTris: sb.tris, movingTris: db.tris, byKey: sb.byKey, dynByKey: db.byKey };
  sb.build(root, mats);
  root.updateMatrixWorld(true);
  const skeleton = new Skeleton(bones);
  const moving = db.build(root, mats);
  for (const m of Object.values(moving)) {
    m.bind(skeleton, new Matrix4());
    m.frustumCulled = false;
  }

  // status lights: a small lens each, instanced, coloured every frame by its state
  const ledMesh = new InstancedMesh(
    new CylinderGeometry(1, 1, 1, 10).rotateX(Math.PI / 2),
    new MeshBasicMaterial({ color: 0xffffff }),
    Math.max(1, leds.length),
  );
  leds.forEach((L, i) => {
    const s = L.s ?? 0.022;
    ledMesh.setMatrixAt(i, L.m.clone().multiply(new Matrix4().makeScale(s, s, L.h ?? s * 0.7)));
    ledMesh.setColorAt(i, _col.setRGB(...L.c));
  });
  ledMesh.count = leds.length;
  ledMesh.name = 'prop:leds';
  root.add(ledMesh);
  // the cells' bands of light, breathing slowly in the world's second colour
  const bandMesh = new InstancedMesh(new TorusGeometry(1, 0.11, 4, lv === 2 ? 22 : 14).rotateX(Math.PI / 2), strip(1, 'second'), Math.max(1, bands.length));
  bands.forEach((B, i) => {
    bandMesh.setMatrixAt(i, B.m);
    bandMesh.setColorAt(i, _col.setRGB(1, 1, 1));
  });
  bandMesh.count = bands.length;
  bandMesh.name = 'prop:bands';
  root.add(bandMesh);
  stats.leds = leds.length;
  stats.bands = bands.length;
  stats.bones = bones.length;
  stats.ledTris = leds.length * 40;
  stats.bandTris = bands.length * (lv === 2 ? 176 : 112);
  root.userData.stats = stats;

  const wave = (t, rate, ph) => t * rate + ph;
  return {
    root,
    stats,
    update(t, dt) {
      // (the stage's first frame can carry a small negative step: rAF's time is from before start() read the clock)
      t = Math.max(0, t);
      dt = Math.max(0, dt);
      for (const a of arms) a.update(t);
      crane.update(t);
      for (const n of needles) {
        // a needle drifts round its reading, with a little tremble
        const a = n.base + n.amp * Math.sin(wave(t, n.rate, n.ph)) + 0.02 * Math.sin(t * 2.1 + n.ph) * Math.sin(t * 0.7);
        n.b.quaternion.copy(n.q0).multiply(_q.setFromAxisAngle(_Z, -a));
      }
      for (const s of spins) s.b.quaternion.copy(s.q0).multiply(_q.setFromAxisAngle(_Z, t * s.rate));
      for (const s of strokes) s.b.position.copy(s.p0).addScaledVector(s.ax, -s.amp * (0.5 - 0.5 * Math.cos(t * s.rate * Math.PI * 2 + s.ph)));
      for (let i = 0; i < leds.length; i++) {
        const L = leds[i];
        let k = 1;
        if (L.mode === 'off') k = 0.08;
        else if (L.mode === 'blink') {
          const f = (t * (L.rate ?? 0.4) + (L.phase ?? 0)) % 1;
          k = 0.06 + 0.94 * smooth(0, 0.06, f) * (1 - smooth(0.28, 0.36, f));
        } else if (L.mode === 'breathe') k = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * (L.rate ?? 0.3) * Math.PI * 2 + (L.phase ?? 0)));
        ledMesh.setColorAt(i, _col.setRGB(L.c[0] * k, L.c[1] * k, L.c[2] * k));
      }
      if (ledMesh.instanceColor) ledMesh.instanceColor.needsUpdate = true;
      for (let i = 0; i < bands.length; i++) {
        const B = bands[i],
          k = 1.1 + 0.9 * Math.sin(t * B.rate * Math.PI * 2 + B.phase);
        bandMesh.setColorAt(i, _col.setRGB(k, k, k));
      }
      if (bandMesh.instanceColor) bandMesh.instanceColor.needsUpdate = true;
      scr.update(t, dt);
    },
  };
}

const smooth = (a, b, x) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** A flat ring on the floor (y up), its u running round it in tiles of `tile` metres. */
function ring(r0, r1, n, tile) {
  const pos = [],
    nor = [],
    uv = [],
    idx = [];
  const len = Math.PI * (r0 + r1);
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2,
      s = Math.sin(a),
      c = Math.cos(a);
    pos.push(s * r0, 0, -c * r0, s * r1, 0, -c * r1);
    nor.push(0, 1, 0, 0, 1, 0);
    const u = ((i / n) * len) / tile;
    uv.push(u, 0, u, 1);
    if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  return g;
}

/** A cable tray let into the floor along the radius at angle `a`: rails and grating plates from r0 to r1. */
function tray(SF, rects, a, r0, r1) {
  const L = r1 - r0,
    f = SF.child(((r0 + r1) / 2) * Math.sin(a), 0, -((r0 + r1) / 2) * Math.cos(a), -a);
  for (const sx of [-1, 1]) f.box('metal', 0.05, 0.035, L, sx * 0.2, 0.0175, 0, { c: M.gun, r: 0.01 });
  const n = Math.round(L / 0.9);
  for (let i = 0; i < n; i++) f.plate('atlas', rects.grate, 0.35, L / n - 0.02, 0, 0.022, -L / 2 + (i + 0.5) * (L / n), { rx: -Math.PI / 2 });
  for (const z of [-L / 2, L / 2]) f.box('metal', 0.46, 0.04, 0.06, 0, 0.02, z, { c: M.steel, r: 0.01 });
}

/** The arm's floor mount: an octagonal plate with anchor bolts, the riser, a keep-out ring, a cable into a floor box. */
function armBase(SF, rects, x, z, ry) {
  const f = SF.child(x, 0, z, ry);
  f.cyl('paint', 0.74, 0.05, 0, 0.025, 0, { c: P.graph, n: 8 });
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
    f.cyl('metal', 0.032, 0.05, Math.sin(a) * 0.62, 0.07, Math.cos(a) * 0.62, { c: M.steel, n: 6 });
    f.cyl('metal', 0.05, 0.012, Math.sin(a) * 0.62, 0.055, Math.cos(a) * 0.62, { c: M.gun, n: 12, lod: 1 });
  }
  f.lathe(
    'paint',
    [
      [0, 0.05],
      [0.52, 0.05],
      [0.52, 0.12],
      [0.44, 0.17],
      [0.42, 0.52],
      [0.47, 0.55],
      [0.47, 0.62],
      [0, 0.62],
    ],
    0,
    0,
    0,
    { c: P.gun, n: 28 },
  );
  f.plate('atlas', rects.keep, 0.42, 0.105, 0, 0.36, 0.43, { rx: -0.04 });
  f.tor('gs', 0.47, 0.012, 0, 0.59, 0, { ax: 'y', c: [1.6, 1.6, 1.6], n: 40, rn: 4 });
  // a cable out of the riser's back into a box on the floor
  f.box('paint', 0.5, 0.3, 0.36, 0, 0.15, -1.25, { c: P.dark, r: 0.03 });
  f.plate('atlas', rects.hv, 0.32, 0.12, 0, 0.2, -1.068, { lod: 1 });
  hose(
    f,
    [
      [0, 0.3, -0.42],
      [0, 0.15, -0.7],
      [0, 0.06, -0.85],
      [0, 0.12, -1.06],
    ],
    0.045,
    { ends: 'b' },
  );
  f.geo('hazard', ring(0.95, 1.08, 64, 0.45), 0, 0.004, 0, { uv: 'keep' });
}

/** Paint, metal and lights on an arm, each part on its joint's bone (rest pose: straight up, forward +x). */
function dressArm(db, rects, arm) {
  const F = (b) => new Frame(db, b[0].matrixWorld.clone(), { bone: b[1] });
  const tu = F(arm.turret),
    sh = F(arm.shoulder),
    el = F(arm.elbow),
    wr = F(arm.wrist),
    to = F(arm.tool);
  const body = 0x8b9096,
    acc = P.amber;
  // turret: the turntable, the housing with its rear motor, the yoke round the shoulder, the shoulder's motor
  tu.cyl('metal', 0.47, 0.12, 0, 0.06, 0, { c: M.gun, n: 32 });
  tu.box('paint', 0.86, 0.36, 0.62, -0.06, 0.3, 0, { c: body, r: 0.08 });
  tu.cyl('metal', 0.15, 0.32, -0.55, 0.3, 0, { ax: 'x', c: M.gun, n: 16 });
  tu.cyl('metal', 0.156, 0.04, -0.72, 0.3, 0, { ax: 'x', c: M.black, n: 16 });
  for (const s of [-1, 1]) tu.box('paint', 0.44, 0.66, 0.07, 0.22, 0.44, s * 0.31, { c: body, r: 0.03 });
  tu.cyl('metal', 0.17, 0.12, 0.25, 0.52, 0.41, { ax: 'z', c: M.black, n: 20 });
  tu.tor('gs', 0.12, 0.012, 0.25, 0.52, 0.475, { c: [2, 2, 2], n: 24, rn: 4 });
  tu.box('paint', 0.04, 0.26, 0.5, 0.36, 0.3, 0, { c: acc, r: 0.01 });
  tu.bolts(
    'metal',
    [
      [0.08, 0.3],
      [0.36, 0.3],
      [0.08, 0.62],
      [0.36, 0.62],
    ],
    0.345,
    0.014,
    { c: M.steel },
  );
  // the upper arm
  sh.cyl('metal', 0.24, 0.54, 0, 0, 0, { ax: 'z', c: M.gun, n: 24 });
  sh.box('paint', 0.34, 1.46, 0.36, 0, 0.85, 0, { c: body, r: 0.07 });
  sh.box('paint', 0.03, 1.0, 0.24, 0.175, 0.85, 0, { c: acc, r: 0.01 });
  for (const s of [-1, 1]) sh.box('dark', 0.2, 1.05, 0.01, 0, 0.85, s * 0.182, { r: 0 });
  for (const dx of [-0.07, 0.07]) {
    sh.cyl('rubber', 0.02, 1.15, dx, 0.85, 0.205, { n: 8 });
    for (const y of [0.26, 1.44]) sh.cyl('metal', 0.03, 0.05, dx, y, 0.205, { c: M.brass, n: 8 });
  }
  sh.bolts(
    'metal',
    [
      [-0.12, 0.3],
      [0.12, 0.3],
      [-0.12, 1.4],
      [0.12, 1.4],
    ],
    0.18,
    0.012,
    { c: M.steel, rx: 0 },
  );
  sh.plate('atlas', rects.num0, 0.12, 0.08, 0, 1.25, 0.188, { lod: 1 });
  // the elbow and forearm, the fork round the wrist
  el.cyl('metal', 0.19, 0.46, 0, 0, 0, { ax: 'z', c: M.gun, n: 22 });
  el.cyl('metal', 0.13, 0.1, 0, 0, 0.28, { ax: 'z', c: M.black, n: 18 });
  el.tor('gs', 0.095, 0.01, 0, 0, 0.335, { c: [2, 2, 2], n: 20, rn: 4 });
  el.box('paint', 0.24, 0.96, 0.26, 0, 0.6, 0, { c: body, r: 0.06 });
  el.box('paint', 0.02, 0.6, 0.16, 0.125, 0.6, 0, { c: acc, r: 0.005 });
  el.cyl('metal', 0.1, 0.3, 0, 1.22, 0, { c: M.alu, n: 18 });
  el.cyl('metal', 0.115, 0.03, 0, 1.07, 0, { c: M.gun, n: 18 });
  for (const s of [-1, 1]) el.box('metal', 0.16, 0.24, 0.03, 0, 1.43, s * 0.135, { c: M.gun, r: 0.01 });
  for (const dx of [-0.05, 0.05]) el.cyl('rubber', 0.016, 0.8, dx, 0.6, 0.145, { n: 8, lod: 1 });
  // the wrist, the tool: a probe with a ring and a tip of the world's light, a sensor with a cyan eye
  wr.cyl('metal', 0.1, 0.24, 0, 0, 0, { ax: 'z', c: M.black, n: 18 });
  wr.cyl('metal', 0.075, 0.08, 0, 0.14, 0, { c: M.alu, n: 16 });
  to.cyl('paint', 0.085, 0.2, 0, 0.08, 0, { c: P.graph, n: 18 });
  to.tor('gl', 0.088, 0.01, 0, 0.17, 0, { ax: 'y', c: [2.6, 2.6, 2.6], n: 22, rn: 4 });
  to.lathe(
    'metal',
    [
      [0.07, 0.18],
      [0.045, 0.28],
      [0.025, 0.38],
      [0.014, 0.43],
      [0, 0.43],
    ],
    0,
    0,
    0,
    { c: M.chrome, n: 16 },
  );
  to.cyl('gl', 0.013, 0.05, 0, 0.455, 0, { c: [3.2, 3.2, 3.2], n: 8 });
  to.box('paint', 0.06, 0.1, 0.05, 0.11, 0.08, 0, { c: P.dark, r: 0.01 });
  to.box('gf', 0.012, 0.02, 0.02, 0.142, 0.1, 0, { r: 0, c: G.cyan });
}

/** The crane: a truss beam across the bay under the roof on wall brackets, and on it a trolley that drifts along, with a hook
 *  block on two ropes (stretched by skinning as it lifts) and a pendant on its cable. */
function buildCrane(SF, K, root, bones, db) {
  const Z = -6.2,
    Y = 7.35,
    X = Math.sqrt(16.3 * 16.3 - Z * Z) - 0.25;
  const f = SF.child(0, Y, Z);
  // the truss: bottom flange beam (I), top chord, posts and diagonals
  f.box('metal', 2 * X, 0.04, 0.34, 0, 0.02, 0, { c: M.gun, r: 0 });
  f.box('metal', 2 * X, 0.42, 0.04, 0, 0.23, 0, { c: M.gun, r: 0 });
  f.box('paint', 2 * X, 0.04, 0.3, 0, 0.44, 0, { c: P.amber, r: 0 });
  f.box('metal', 2 * X, 0.16, 0.16, 0, 1.05, 0, { c: M.gun, r: 0.01 });
  const n = Math.round((2 * X) / 1.2);
  for (let i = 0; i <= n; i++) {
    const x = -X + (i * 2 * X) / n;
    f.box('metal', 0.08, 0.6, 0.08, x, 0.75, 0, { c: M.steel, r: 0 });
    if (i < n) f.box('metal', 0.05, Math.hypot(1.2, 0.6), 0.05, x + X / n, 0.75, 0, { rz: (i % 2 ? 1 : -1) * Math.atan2(1.2, 0.6), c: M.steel, r: 0, lod: 1 });
  }
  f.box('gl', 2 * X - 0.4, 0.02, 0.03, 0, -0.01, 0.12, { r: 0, c: [1.4, 1.4, 1.4] });
  for (const s of [-1, 1]) {
    // the brackets on the wall, and the end stops
    f.box('paint', 0.9, 1.6, 0.6, s * (X + 0.2), 0.5, 0, { c: P.dark, r: 0.04 });
    f.box('paint', 0.5, 0.9, 0.4, s * (X + 0.4), -0.6, 0, { c: P.dark, r: 0.03, rz: s * 0.5 });
    f.box('paint', 0.12, 0.3, 0.36, s * (X - 0.5), -0.1, 0, { c: P.yellow, r: 0.02 });
  }
  // the trolley (a bone), its hoist (a bone that sways), the hook block (a bone that lifts), the pendant (a bone that sways)
  const x0 = -5.3;
  const tr = K.bone(SF, x0, Y, Z);
  tr.f.box('paint', 1.2, 0.46, 0.82, 0, -0.28, 0, { c: P.amber, r: 0.05 });
  tr.f.box('paint', 1.26, 0.06, 0.88, 0, -0.05, 0, { c: P.dark, r: 0.02 });
  for (const sx of [-0.4, 0.4]) for (const sz of [-1, 1]) tr.f.cyl('metal', 0.07, 0.05, sx, 0.08, sz * 0.12, { ax: 'z', c: M.steel, n: 12 });
  for (const sx of [-0.4, 0.4]) for (const sz of [-1, 1]) tr.f.box('metal', 0.08, 0.16, 0.03, sx, 0.0, sz * 0.2, { c: M.gun, r: 0.005 });
  tr.f.cyl('metal', 0.17, 0.9, 0, -0.32, 0.25, { ax: 'x', c: M.gun, n: 18 });
  tr.f.cyl('metal', 0.13, 0.32, 0.75, -0.32, 0.25, { ax: 'x', c: M.black, n: 16 });
  tr.f.box('gl', 1.0, 0.025, 0.02, 0, -0.42, 0.415, { r: 0, c: [2.2, 2.2, 2.2] });
  tr.f.plate('atlas', K.rects.num2, 0.18, 0.12, -0.35, -0.28, 0.414);
  tr.f.cyl('gf', 0.04, 0.05, 0.45, -0.53, 0.3, { c: G.amber, n: 10 });
  const hoist = K.bone(tr.f, 0, -0.5, 0, 0, 0, 0, tr.bone);
  const hook = K.bone(hoist.f, 0, -3.0, 0, 0, 0, 0, hoist.bone);
  const yTop = hoist.f.at(0, 0, 0).y,
    yBot = hook.f.at(0, 0, 0).y;
  for (const dx of [-0.09, 0.09])
    hoist.f.cyl('metal', 0.026, 3.0, dx, -1.5, 0, { c: M.steel, n: 8, bone: hoist.idx, bone2: hook.idx, w2: (p) => (yTop - p.y) / (yTop - yBot) });
  hoist.f.box('metal', 0.3, 0.12, 0.16, 0, -0.03, 0, { c: M.gun, r: 0.02 });
  const h = hook.f;
  // (the block reads as a hook block, not "a floating speaker": its sheaves turned edge on to the bay between two cheek plates,
  //  the ropes thick enough to see, a proper hook under it)
  h.box('paint', 0.3, 0.46, 0.2, 0, -0.2, 0, { c: P.yellow, r: 0.04 });
  for (const s of [-1, 1]) h.box('metal', 0.03, 0.52, 0.26, s * 0.17, -0.2, 0, { c: M.gun, r: 0.01 });
  for (const s of [-1, 1]) h.cyl('metal', 0.13, 0.05, s * 0.075, 0.02, 0, { ax: 'x', c: M.steel, n: 18 });
  h.plate('atlas', K.rects.lift, 0.28, 0.093, 0, -0.33, 0.122);
  h.cyl('metal', 0.05, 0.22, 0, -0.56, 0, { c: M.steel, n: 12 });
  h.tor('metal', 0.15, 0.045, 0.08, -0.8, 0, { arc: Math.PI * 1.45, rz: 1.0, c: M.steel, n: 20, rn: 10 });
  h.box('paint', 0.03, 0.06, 0.03, -0.035, -0.66, 0, { c: P.red, r: 0 });
  const pend = K.bone(tr.f, -0.62, -0.45, 0.32, 0, 0, 0, tr.bone);
  pend.f.cyl('rubber', 0.01, 5.55, 0, -2.78, 0, { n: 6 });
  pend.f.box('paint', 0.11, 0.3, 0.09, 0, -5.7, 0, { c: P.yellow, r: 0.02 });
  for (let k = 0; k < 4; k++) pend.f.cyl('gf', 0.016, 0.02, 0, -5.62 - k * 0.055, 0.05, { ax: 'z', c: k ? (k === 3 ? G.red : G.green) : G.amber, n: 8 });
  pend.f.cyl('paint', 0.02, 0.06, 0, -5.53, 0, { c: P.dark, n: 8 });
  return {
    update(t) {
      // the trolley drifts along the beam (left of the viewport in both views), the hook lifts and lowers, both sway a little
      tr.bone.position.x = x0 + 1.0 * Math.sin(t * 0.04);
      const v = Math.cos(t * 0.04) * 0.04;
      hoist.bone.rotation.x = 0.015 * Math.sin(t * 0.9);
      hoist.bone.rotation.z = -v * 0.15 + 0.01 * Math.sin(t * 0.7 + 1);
      hook.bone.position.y = -3.0 - 0.35 * (0.5 + 0.5 * Math.sin(t * 0.06 + 1));
      pend.bone.rotation.z = -v * 0.12 + 0.008 * Math.sin(t * 0.55);
      pend.bone.rotation.x = 0.01 * Math.sin(t * 0.43 + 2);
    },
  };
}
