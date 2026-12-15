// A set piece: the show a circuit names in its `meta.theme.extras.show`. One file, found by the build (tools/registry.mjs); delete the file and
// the show is gone, and a circuit that still asks for it simply has none.
// ── Kessra, Obsidian Deeps: the canyon is alive ───────────────────────────────────────────────────────────
// Not one set piece but everything in the canyon that answers a car coming:
//   THE KINGS    the two heads at the foot of the Drop open their eyes as you come over the edge, and what was led through their
//                mouths is let go: two falls of fire start at the lips and reach the river as you pass between them.
//   THE SPOUTS   the vents standing in the river go off as you draw level: a fountain of fire, and three or four boulders of it
//                thrown clean over the road into the river on the other side. (They also go off on their own, smaller, when nobody is near.)
//   THE POUR     the furnace above Smelter's Elbow is tapped as you come round: the crucible tips, and the wall dead ahead runs with it.
//   THE GREAT WHEEL  the jump with three landings is THROUGH it: a wheel 150 m across that lifts the river to the smelter, always
//                turning, every bucket emptying a hundred metres of fire down one side of where you fly.
//   THE BLOWHOLE the jump out of the Coils is over three vents in a row, and they all go as you leave the ramp: fire up under you
//                and past you either side, sixteen rocks every way.
//   THE SLEDS    over the market the freight is still moving: a loaded sled crosses above the roofs ahead of you, wall to wall,
//                at each of five places as you come to it.
//   THE FALLS    every fall in the canyon (and the Firefall most of all) throws fire and sparks where it lands, for whoever is near enough to see.
// All of it is the one particle system every show uses, plus a pool of boulders (one instanced mesh) and a handful of meshes that
// are moved or let down. Nothing here touches a car.
import {
  BoxGeometry,
  Color,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  BufferAttribute,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { Geo } from '../Geo.js';
import { lavaFallMaterial } from '../../render/Lava.js';
import { CORE, DISC, EMBER, FIRE, HEAT, PUFF, STREAK, UP, due, rnd, smooth } from '../ShowTools.js';
// (No FLASH here: that row is blue-white, a gun's. The owner: "when lava explodes upward in the map I am seeing blue flashes which
//  seem kinda out of place from our reddish coloring of the lava". What a burst of lava lights is CORE: white-yellow to red.)
import { fbm3 } from '../../core/math.js';

const NR = 90, // how many thrown rocks there can be in the air at once
  G_ROCK = 22, // how hard a thrown boulder falls (a little less than a car: they are meant to be watched)
  M4 = new Matrix4(),
  Q = new Quaternion(),
  V = new Vector3(),
  S3 = new Vector3(),
  W3 = new Vector3(),
  UPZ = new Vector3(0, 0, 1),
  ZERO = new Matrix4().makeScale(0, 0, 0);

/** A lump of the river: black crust, and the seams of it still white. One unit across. */
function boulderGeo() {
  // (round 13, G21: thrown rocks were smooth blobs, flat orange all over in an unlit material, and the crust slabs read in the air
  //  as orange squares. Now each is a chunk broken off the crust: lumpy, sheared off flat on a few sides where it split (faceted,
  //  so the breaks catch the light), dark basalt lit like any rock, with the heat showing only in its cracks and on its broken
  //  faces. `glow` is what it gives off; `color` what it is made of. One shape for all of them: each is turned and scaled its own way.)
  const g = new IcosahedronGeometry(1, 2),
    P = g.attributes.position,
    col = new Float32Array(P.count * 3),
    glw = new Float32Array(P.count * 3),
    cuts = [
      [0.82, 0.31, 0.48, 0.62],
      [-0.55, 0.62, -0.56, 0.7],
      [0.12, -0.9, 0.42, 0.58],
      [-0.7, -0.2, 0.68, 0.74],
    ].map(([x, y, z, o]) => [new Vector3(x, y, z).normalize(), o]),
    v = new Vector3();
  for (let i = 0; i < P.count; i++) {
    v.set(P.getX(i), P.getY(i), P.getZ(i));
    v.multiplyScalar(0.74 + fbm3(v.x * 1.1 + 3, v.y * 1.1, v.z * 1.1, 3) * 0.62);
    let broken = 0;
    for (const [n, o] of cuts) {
      const d = v.dot(n);
      if (d > o) {
        v.addScaledVector(n, o - d);
        broken = 1;
      }
    }
    P.setXYZ(i, v.x, v.y, v.z);
    const n = fbm3(v.x * 2.8, v.y * 2.8 + 7, v.z * 2.8, 3),
      hot = Math.max(0, 1 - Math.abs(n - 0.5) * 14), // the cracks (narrow)
      g2 = fbm3(v.x * 6 + 11, v.y * 6, v.z * 6, 2); // grain in the crust
    col[i * 3] = 0.07 + 0.05 * g2;
    col[i * 3 + 1] = 0.055 + 0.035 * g2;
    col[i * 3 + 2] = 0.05 + 0.03 * g2;
    const h = Math.min(1, hot * hot + broken * 0.06); // (a fresh break is still hot inside)
    glw[i * 3] = 0.05 + 5.0 * h;
    glw[i * 3 + 1] = 0.008 + 2.2 * h * h;
    glw[i * 3 + 2] = 0.001 + 0.4 * h * h * h;
  }
  g.setAttribute('color', new BufferAttribute(col, 3));
  g.setAttribute('glow', new BufferAttribute(glw, 3));
  g.computeVertexNormals(); // (the polyhedron is not indexed: every face keeps its own normal, a faceted rock)
  return g;
}
/** Lit like the rocks around it, plus what each vertex gives off (`glow`). */
function boulderMat() {
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 glow;\nvarying vec3 vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlow;');
  };
  m.customProgramCacheKey = () => 'deeps-boulder';
  return m;
}

/** A sheet of falling fire with its own material, so that it can be let go and stopped: hangs from `top`, thrown `out`, `width` wide, `H` tall. */
function pourMesh(S, top, out, width, H, o = {}) {
  const pos = [],
    nrm = [],
    uv = [],
    fq = [],
    idx = [],
    rows = 14,
    cols = 4,
    tx = -out.z,
    tz = out.x;
  for (let i = 0; i <= rows; i++) {
    const d = (H * i) / rows,
      k = (o.reach ?? 5) * Math.sqrt(d / H),
      w = (width / 2) * (1 + 0.14 * (d / H));
    for (let j = 0; j <= cols; j++) {
      const a = (j / cols) * 2 - 1;
      pos.push(top.x + out.x * k + tx * a * w, top.y - d, top.z + out.z * k + tz * a * w);
      nrm.push(out.x, 0, out.z);
      uv.push(a * w, d);
      fq.push(j === 0 || j === cols ? 0 : 1, o.seed ?? 4.2);
    }
    if (i)
      for (let j = 0; j < cols; j++) {
        const A = (i - 1) * (cols + 1) + j,
          C = A + cols + 1;
        idx.push(A, C, A + 1, A + 1, C, C + 1);
      }
  }
  const g = S._fallMesh({ pos, nrm, uv, fq, idx }, lavaFallMaterial({ tear: 20, lip: 4, speed: 1.2 }, S._fallTime || (S._fallTime = { value: 0 })));
  g.material.fog = false;
  g.frustumCulled = false;
  return g;
}

/** Fire, sparks and shimmer where something molten is landing: `rate` is how hard (1 for a fall a few metres wide). */
// ── ERUPTIONS OUT OF THE LAKE (the owner: "could we have big lava splashes and waves?"; and of the first try, a cone of mesh
// stretched up and a ring of mesh run outward: "they look like stretching inverse cones .. a geometric cone is not acceptable ..
// more explosive uplifts of magma into the air"; and: "the explosions thematically should resemble the volcano erupting
// material, rocks, etc") ──
// Nothing here is a mesh. An eruption is MATERIAL thrown, and it lasts: `erupt` starts one and `erupting` feeds it every frame.
//   the blast     a flash, and a shock running out over the lake (rings of light on the surface: the "wave")
//   the fountain  for most of a second magma comes up the middle in gobs, each thrown to its own height near `top` and falling
//                 back the way a thrown thing does; round it a skirt of it thrown outward and lower
//   the spray     hundreds of bright drops on long arcs, far out
//   the bombs     rocks, from the pool the vents throw from (`lob`, when the caller has it)
//   after         what fell goes on glowing where it landed for a moment
const NECK = 6, // (of the Cinderback's eleven joints, how many are its neck)
  G_MAG = 26;
const FR = [0, 0, 1, 0]; // (where a piece leaves from: one array, written over for each, not one made for each)
// FOUR KINDS OF IT, so that no two in a row look alike (the owner: "design like 2 or 3 dif erupting effects so it is less
// repetitive in game, vary their rotation and size and height so they look more varied"). Each is given at random unless asked
// for, and every one has its own size and height (± a third), its own turn about the upright, and leans its own way:
//   0 FOUNTAIN  a round curtain straight up for most of a second
//   1 FISSURE   the lake splits along a line fifteen to forty metres long, any way round, and a wall of it stands along the
//               line, ragged along its top, lower than a fountain and thrown outward at its ends
//   2 BURST     no fountain to speak of: one detonation, everything at once on long tails, and five rocks
//   3 GEYSER    a thin jet half as high again, coming in three or four pulses
export function erupt(st, x, z, size, top = 0, bombs = 0, kind = -1, y0 = 0) {
  if (kind < 0) {
    const r = Math.random();
    kind = r < 0.32 ? 0 : r < 0.62 ? 1 : r < 0.82 ? 2 : 3;
  }
  size *= rnd(0.75, 1.3);
  const H = Math.max(9 + size * 10, top) * rnd(0.75, 1.3) * [1, 0.72, 0.85, 1.5][kind],
    v = Math.sqrt(2 * G_MAG * H),
    rot = rnd(0, 6.283),
    la = rnd(0, 6.283),
    lean = rnd(0, 0.16) * v;
  // (it is HEARD: the owner: "lava explosions around the level don't seem to be doing explosiony sounds as expected .. or fire
  //  sounds, kinda a mix of both would make sense". Game.js `b.erupt`, audio `eruption()`: by how big it is and how far off)
  if (st.S) st.S.booms.push({ x, y: y0 + 2, z, erupt: size * (kind === 3 ? 0.6 : kind === 2 ? 1.3 : 1) });
  // …and what it throws up comes down again: heard when it does (the owner: "a sound when the projectile lands back into the
  // lava and splashes"). A fountain's fall-back is one splash, as long after as the height it reached takes to fall from.
  if (st.backs) st.backs.push({ t: (2 * v) / G_MAG, x, y: y0 + 1, z, size: size * (kind === 3 ? 0.5 : 0.8) });
  st.erupts.push({
    x,
    z,
    y0, // (where it comes out, when that is not the lake: the crater on the Cinderback's back)
    size,
    H,
    v,
    kind,
    t: 0,
    cs: Math.cos(rot),
    sn: Math.sin(rot),
    L: kind === 1 ? rnd(8, 20) * (0.7 + size * 0.3) : 0,
    lx: Math.cos(la) * lean,
    lz: Math.sin(la) * lean,
    life: [0.55 + size * 0.25, 0.8 + size * 0.25, 0.22, 1.25][kind],
    bombs: kind === 2 ? bombs + 3 : bombs,
    first: true,
  });
}
export function erupting(st, fx, dt, lob) {
  for (let i = st.backs.length - 1; i >= 0; i--) {
    const b = st.backs[i];
    if ((b.t -= dt) > 0) continue;
    if (st.S) st.S.booms.push({ x: b.x, y: b.y, z: b.z, splash: b.size });
    st.backs.splice(i, 1);
  }
  for (let i = st.erupts.length - 1; i >= 0; i--) {
    const e = st.erupts[i],
      k = e.size,
      r = (e.kind === 3 ? 0.7 : 1.5) + k * (e.kind === 3 ? 0.6 : 2.2),
      // where on it a piece leaves from, and how hard (a fissure: anywhere along its line, lower towards the ends and in gaps)
      from = () => {
        if (!e.L) {
          FR[0] = e.x + rnd(-r, r) * 0.5;
          FR[1] = e.z + rnd(-r, r) * 0.5;
          FR[2] = 1;
          FR[3] = 0;
          return FR;
        }
        const o = rnd(-1, 1),
          w = rnd(-1.5, 1.5);
        FR[0] = e.x + e.cs * o * e.L - e.sn * w;
        FR[1] = e.z + e.sn * o * e.L + e.cs * w;
        FR[2] = (1 - 0.45 * o * o) * (0.7 + 0.3 * Math.sin(o * 9 + e.x));
        FR[3] = o;
        return FR;
      };
    if (e.first) {
      e.first = false;
      if (!st.cam || (st.cam.x - e.x) ** 2 + (st.cam.z - e.z) ** 2 > (40 + 30 * k) ** 2)
        fx.emit(CORE, PUFF, e.x, e.y0 + 3, e.z, 0, 8, 0, 0.28 + 0.1 * k, 8 * k, (e.kind === 2 ? 38 : 26) * k, 0, 0); // (never round the watcher's head)
      for (let j = 0; j < 3; j++)
        softRing(fx, EMBER, e.x, (st.ringY ?? 0) + 0.5, e.z, 0.9 + j * 0.5 + k * 0.3, 2 + j * 3, (16 + j * 14) * (0.6 + k * 0.5), j * 0.12); // (`ringY`: a lake that is not at 0: Cinder's crater)
      // the spray: all at once, with the blast (a burst is nearly all spray, on long tails)
      for (let j = 0; j < (e.kind === 2 ? 150 : 46) * k; j++) {
        const an = rnd(0, 6.283),
          el = rnd(e.kind === 2 ? 0.15 : 0.5, 1.45),
          sp = e.v * rnd(0.5, 1.15),
          [x, z] = from();
        fx.emit(
          EMBER,
          STREAK,
          x,
          e.y0 + 1,
          z,
          Math.cos(an) * Math.cos(el) * sp + e.lx,
          Math.sin(el) * sp,
          Math.sin(an) * Math.cos(el) * sp + e.lz,
          rnd(1.3, 2.8),
          rnd(0.2, 0.5),
          0.06,
          G_MAG * 0.8,
          0.15,
          e.kind === 2 ? 0.06 : 0.035,
        );
      }
      for (let j = 0; j < e.bombs && lob; j++) lob({ p: new Vector3(e.x, e.y0 + 0.5, e.z), y: e.H * 0.7, hh: 0.9 + k * 0.3 });
    }
    e.t += dt;
    const feed = (1 - smooth((e.t - e.life * 0.6) / (e.life * 0.4))) * (e.kind === 3 ? 0.35 + 0.65 * Math.max(0, Math.sin(e.t * 17)) : 1),
      narrow = e.kind === 3 ? 0.3 : 1,
      dense = e.kind === 1 ? 1.5 : e.kind === 2 ? 2.2 : 1;
    // THE FOUNTAIN (the owner sent photographs of lava erupting: a fountain is not a few big blobs, it is a dense curtain of
    // thousands of small bright fragments, white-yellow up the middle, orange round that, and red where they are thrown furthest
    // and have cooled; each one thrown to its own height near `top` and falling back the way a thrown thing does).
    let n = due(e, 'g', 260 * k * feed * dense, dt);
    while (n--) {
      const an = rnd(0, 6.283),
        mid = n % 3 === 0,
        [x, z, hf, o] = from(),
        out = rnd(0, mid ? 0.08 : 0.2) * e.v * narrow,
        vy = e.v * hf * (mid ? rnd(0.8, 1.03) : rnd(0.5, 0.95));
      fx.emit(
        mid ? CORE : FIRE,
        PUFF,
        x,
        e.y0 + 0.6,
        z,
        Math.cos(an) * out + e.lx + e.cs * o * e.v * 0.22,
        vy,
        Math.sin(an) * out + e.lz + e.sn * o * e.v * 0.22,
        (2 * vy) / G_MAG,
        rnd(0.5, 1.1) * (0.8 + k * 0.3),
        rnd(0.2, 0.45),
        G_MAG,
        0.02,
      );
    }
    // its fringe: the same, thrown outward and lower, in sheets (a geyser has none)
    n = e.kind === 3 ? 0 : due(e, 's', 150 * k * feed, dt);
    while (n--) {
      const an = rnd(0, 6.283),
        [x, z, hf] = from(),
        out = rnd(0.2, 0.55) * e.v,
        vy = e.v * hf * rnd(0.25, 0.62);
      fx.emit(
        FIRE,
        PUFF,
        x + Math.cos(an) * r,
        e.y0 + 0.6,
        z + Math.sin(an) * r,
        Math.cos(an) * out + e.lx,
        vy,
        Math.sin(an) * out + e.lz,
        (2 * vy) / G_MAG,
        rnd(0.3, 0.65) * (0.8 + k * 0.3),
        rnd(0.18, 0.4),
        G_MAG,
        0.03,
      );
    }
    // and the grain of it: red sparks all through, each with a short tail
    n = due(e, 'k', 170 * k * feed * dense, dt);
    while (n--) {
      const an = rnd(0, 6.283),
        [x, z, hf] = from(),
        out = rnd(0, 0.45) * e.v * narrow,
        vy = e.v * hf * rnd(0.4, 1.1);
      fx.emit(
        EMBER,
        STREAK,
        x,
        e.y0 + 0.8,
        z,
        Math.cos(an) * out + e.lx,
        vy,
        Math.sin(an) * out + e.lz,
        (2 * vy) / G_MAG,
        rnd(0.14, 0.3),
        0.07,
        G_MAG,
        0.03,
        0.014,
      );
    }
    // the heart of it: white, short, where it comes out
    n = due(e, 'h', 40 * feed, dt);
    while (n--) {
      const [x, z] = from();
      fx.emit(CORE, PUFF, x, e.y0 + 1, z, rnd(-3, 3), e.v * rnd(0.25, 0.5), rnd(-3, 3), rnd(0.25, 0.5), 2.4 * k * narrow, 4.2 * k * narrow, 6, 0.6);
    }
    if (e.t > e.life) st.erupts.splice(i, 1);
  }
}
/**
 * A soft shock front lying on the lake (round 14: these were RINGs, thin hard-edged hoops of light, the last ones left in the
 * game's shows). Glowing puffs round a circle at y, starting where the ring started (s0 across) and thrown outward, slowed by drag,
 * to where it ended (s1 across) in `life`: as many as it takes to overlap by half all the way round, each thrown a little faster or
 * slower than the next, so it is one ragged soft ring of light with no edge to it, never a string of beads.
 */
function softRing(fx, row, x, y, z, life, s0, s1, delay = 0) {
  const D = 2.2,
    r0 = s0 * 0.42,
    r1 = s1 * 0.42,
    v = ((r1 - r0) * D) / (1 - Math.exp(-D * life)),
    ps = Math.max(1.2, s1 * 0.14),
    n = Math.min(36, Math.max(8, Math.round((6.283 * r1) / (0.55 * ps))));
  for (let k = 0; k < n; k++) {
    const a = ((k + rnd(-0.4, 0.4)) / n) * 6.283,
      c = Math.cos(a),
      sn = Math.sin(a),
      vv = v * rnd(0.75, 1.15),
      r = r0 * rnd(0.6, 1.1);
    fx.emit(row, PUFF, x + c * r, y + ps * 0.2, z + sn * r, c * vv, rnd(0, 0.6), sn * vv, life * rnd(0.85, 1.1), ps * 0.45, ps * rnd(0.8, 1.2), 0, D, 0, delay);
  }
}
// a shock over the lake from where something went in or came out: rings of light on the surface, nothing that stands up
function wave(st, x, z, size) {
  if (!st.fx) return;
  for (let j = 0; j < 2; j++) softRing(st.fx, EMBER, x, 0.5, z, 1 + j * 0.6 + size * 0.3, 2 + j * 3, (14 + j * 12) * (0.6 + size * 0.5), j * 0.12);
}
function bigSplash(st, fx, x, z, size, S, top = 0) {
  erupt(st, x, z, size, top, size > 1.3 ? 2 : 0);
  void S; // (every eruption is heard now: `erupt`)
}
function splash(st, key, fx, dt, x, y, z, w, rate, haze = true) {
  let n = due(st, key + 'f', 16 * rate, dt);
  while (n--)
    fx.emit(
      n % 3 ? FIRE : CORE,
      PUFF,
      x + rnd(-w, w) * 0.5,
      y + rnd(0, 2),
      z + rnd(-w, w) * 0.5,
      rnd(-4, 4),
      rnd(3, 10),
      rnd(-4, 4),
      rnd(0.5, 1.1),
      rnd(1.6, 3),
      rnd(4, 8),
      -4,
      1.2,
    );
  n = due(st, key + 'e', 26 * rate, dt);
  while (n--) {
    const a = rnd(0, 6.283),
      v = rnd(6, 22);
    fx.emit(
      EMBER,
      STREAK,
      x + rnd(-w, w) * 0.4,
      y + 1,
      z + rnd(-w, w) * 0.4,
      Math.cos(a) * v,
      rnd(6, 24),
      Math.sin(a) * v,
      rnd(0.7, 1.5),
      rnd(0.12, 0.28),
      0.05,
      16,
      0.5,
      0.03,
    );
  }
  // (the haze is a big soft disc: not where a camera may drive through it, or the whole frame is grey for an instant)
  n = haze ? due(st, key + 'h', 2.2 * rate, dt) : 0;
  while (n--) fx.emit(HEAT, DISC, x + rnd(-3, 3), y + rnd(2, 10), z + rnd(-3, 3), rnd(-1, 1), rnd(5, 9), rnd(-1, 1), rnd(1, 1.8), 6, 13, 0, 0.6);
}

export const show = {
  reach: -1, // (never "near" as the other shows are: everything here looks after its own distance, in `always`)
  setup(S) {
    const st = { u: 0, frames: 0, grp: new Group() };
    S.group.add(st.grp);
    // ── boulders ──
    st.rocks = new InstancedMesh(boulderGeo(), boulderMat(), NR);
    st.rocks.frustumCulled = false;
    st.rocks.name = 'boulders';
    for (let i = 0; i < NR; i++) st.rocks.setMatrixAt(i, ZERO);
    st.grp.add(st.rocks);
    st.fly = []; // the ones in the air: { i, p, v, t, life, s, ax, w }
    st.next = 0;
    // no two vents alike: how high each throws its fire (a quarter of the tallest, for the least), and what it is given to throwing
    // with it: nothing (most), a stone or two, or everything it has
    st.spouts = (S.spouts || []).map((s) => {
      const r = Math.random();
      return {
        ...s,
        T: -1,
        idle: rnd(0.5, 8),
        done: false,
        h: s.slot ? rnd(0.5, 1.45) : rnd(0.8, 1.3),
        kind: r < 0.42 ? 0 : r < 0.78 ? 1 : 2,
        hh: 1,
        n: 0,
        dur: 1.5,
        thrown: 0,
      };
    });
    // ── the Blowhole ──
    st.blow = S.blow
      ? {
          ...S.blow,
          rows: S.blow.rows.map((r) => ({ ...r, vents: r.vents.map((v) => ({ ...v })), s: 0, col: -1, go: -1 })),
          T: -1,
          done: false,
          thrown: 0,
          idle: 0,
        }
      : null;
    if (st.blow) {
      st.blow.vents = st.blow.rows[0].vents;
      st.blow.all = st.blow.rows.flatMap((r) => r.vents);
      st.blow.Tf = ((st.blow.u1 - st.blow.u0) * S.track.ds) / 112; // (seconds in the air)
    }
    // ── the jets ──
    st.jets = (S.jets || []).map((j) => ({ ...j, T: -1, idle: rnd(1, 9), done: false }));
    // ── the Kings ──
    st.kings = (S.kings || []).map((k) => {
      const eyes = [],
        mat = new MeshBasicMaterial({ color: new Color(0, 0, 0), toneMapped: false });
      for (const e of k.eyes) {
        const m = new Mesh(new BoxGeometry(6.2, 1.45, 0.5), mat);
        m.position.copy(e);
        m.lookAt(e.x + k.dir.x, e.y, e.z + k.dir.z);
        st.grp.add(m);
        eyes.push(m);
      }
      return { ...k, eyes, mat, T: -1 };
    });
    // ── the pour ──
    if (S.pour) {
      const p = S.pour,
        H = p.top - 0.4,
        top = new Vector3(p.at.x, p.top, p.at.z),
        fall = pourMesh(S, top, p.out, 11, H, { reach: 6, seed: 2.2 });
      // the crucible: a pot of black iron on trunnions, glowing at the lip
      const cs = new Geo(),
        cg = new Geo();
      cs.cyl(5.2, 3.8, 7, 0, -3.5, 0, 0x2a2228, 12, 0, 0, 0x4a3a44).cyl(5.6, 5.6, 0.8, 0, 3.1, 0, 0x3a3040, 12);
      for (const k of [-1, 1]) cs.cyl(0.8, 0.8, 3, 0, 0, k * 6.4, 0x3a3040, 7, Math.PI / 2);
      cg.cyl(4.7, 4.7, 0.3, 0, 3.6, 0, [4, 1.2, 0.16], 12);
      cg.torus(5.3, 0.16, 0, 3.9, 0, [3.5, 0.72, 0.07], Math.PI / 2, 0, 6.2832, 20);
      const pot = new Group();
      pot.add(new Mesh(cs.build(), S.propMat), new Mesh(cg.build(), S.glowMat));
      pot.position.set(p.at.x - p.out.x * 6, p.top + 5.5, p.at.z - p.out.z * 6);
      const back = p.out.clone().negate();
      pot.quaternion.setFromRotationMatrix(M4.makeBasis(p.out.clone(), UP, new Vector3().crossVectors(p.out, UP)));
      void back;
      st.grp.add(pot);
      st.pour = {
        ...p,
        fall,
        pot,
        base: pot.quaternion.clone(),
        H,
        T: -1,
        ax: new Vector3(0, 0, 1),
        foot: { x: p.at.x + p.out.x * 6, y: 0.4, z: p.at.z + p.out.z * 6 },
      };
    }
    // ── the Great Wheel ──
    st.wheel = null;
    if (S.wheel && S.props.greatwheel) {
      const grp = S._mover('greatwheel', () => {});
      grp.position.copy(S.wheel.c);
      st.wheel = { ...S.wheel, grp, a: 0, base: new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(S.wheel.X, UP, S.wheel.Z)) };
      grp.quaternion.copy(st.wheel.base);
    }
    // ── the sleds ──
    st.sleds = [];
    if (S.lanes && S.props.sled)
      for (const L of S.lanes) {
        const grp = S._mover('sled', () => {});
        grp.visible = false;
        st.sleds.push({ ...L, grp, t: -1, len: L.a.distanceTo(L.m) + L.m.distanceTo(L.b) });
      }
    st.feet = [...(S.fallFeet || []), ...((S.firefall && S.firefall.feet) || [])].map((f) => ({ ...f }));
    st.erupts = [];
    st.backs = []; // (what eruptions have thrown up that has yet to come down: when, where, how much)
    st.baz = S.feature('The Bazaar');
    // ── the Cauldron: where the three ways cross ──
    {
      const cf = S.feature('The Cauldron');
      st.cau = null;
      if (cf) {
        const f = S.frame(Math.round((cf.u0 + cf.u1) / 2));
        st.cau = { x: f.p.x, y: f.p.y, z: f.p.z, T: -1, n: 0, done: false };
      }
    }
    // ── the Cinderback: its shell and body, four legs, a head, a jaw, and eleven joints of neck and tail ──
    st.ti = null;
    if (S.titan && S.props.tortshell && S.props.tortleg && S.props.torthead && S.props.tortjaw && S.props.tortneck) {
      const N = 11, // (six joints of neck and five of tail)
        seg = S.props.tortneck,
        // (all of it is `ember`: black crust with fire in every crack, fixed in the thing itself so it does not swim as it moves)
        hot = S._lifeMat ? S._lifeMat('beast', false) : S.propMat,
        joints = new InstancedMesh(seg.solid, hot, N),
        fire = seg.glow ? new InstancedMesh(seg.glow, S.glowMat, N) : null,
        grp = new Group();
      // (its four legs are one mesh drawn four times, as its joints are: two draws for the four of them, not eight)
      const leg = S.props.tortleg,
        legs = new InstancedMesh(leg.solid, hot, 4),
        legFire = leg.glow ? new InstancedMesh(leg.glow, S.glowMat, 4) : null;
      joints.name = "the Cinderback's neck and tail";
      legs.name = "the Cinderback's legs";
      for (const m of [joints, fire, legs, legFire])
        if (m) {
          m.frustumCulled = false;
          grp.add(m);
        }
      S.group.add(grp);
      S.movers.push({ grp, fn: () => {} });
      const T = S.titan,
        W = {
          ...T,
          N,
          joints,
          fire,
          grp,
          yaw: Math.atan2(T.F.x, T.F.z),
          body: S._mover('tortshell', () => {}, hot),
          head: S._mover('torthead', () => {}, hot),
          jaw: S._mover('tortjaw', () => {}, hot),
          look: new Vector3(T.F.x, 0, T.F.z),
          gape: 0,
          legs,
          legFire,
          legQ: new Quaternion(),
          legS: new Vector3(),
          belly: 0,
          placed: false,
          lift: [0, 0, 0, 0],
          rise: 0,
          t: 0,
          q: 0,
          shk: 0,
          fury: 0,
          roared: false,
          M: new Matrix4(),
          a: new Vector3(),
          b: new Vector3(),
          c2: new Vector3(),
          p: new Vector3(),
          k: new Vector3(),
          vx: new Vector3(1, 0, 0),
          vy: new Vector3(),
          vz: new Vector3(),
          hp: new Vector3(),
          tg: new Vector3(),
        };
      // WHAT PLACES IT, made once (these were four closures built every frame):
      // a place by it, by its own right and forward
      W.at = (out, lx, ly, lz) => out.set(W.c.x + W.X.x * lx + W.F.x * lz, ly, W.c.z + W.X.z * lx + W.F.z * lz);
      // a place ON it, in its own measure, from the middle of its rim (into W.p)
      W.L = (lx, ly, lz) => W.at(W.p, lx * W.SZ, W.belly + ly * W.SZ, lz * W.SZ);
      // a place along its neck (from W.a by W.c2 to W.hp)
      W.bez = (out, u) =>
        out
          .set(0, 0, 0)
          .addScaledVector(W.a, (1 - u) * (1 - u))
          .addScaledVector(W.c2, 2 * u * (1 - u))
          .addScaledVector(W.hp, u * u);
      // joint i of its neck or tail, from p0 to p1, that thick
      W.joint = (i, p0, p1, sc) => {
        const Z = W.SZ;
        W.vz.copy(p1).sub(p0);
        const len = W.vz.length();
        W.vz.multiplyScalar(1 / (len || 1));
        // (WHICH WAY UP A JOINT IS. It was the world's up crossed with its length, which swings right round as a joint comes
        //  near upright, and its neck rears: the owner, "the texture on the turtle's neck feels like it is rapidly spinning as
        //  he moves his head around". It is the BODY's own right now, squared off against the joint's length: a neck and a
        //  tail never lie along that, so the joint never rolls, it only bends.)
        W.vx.copy(W.X).addScaledVector(W.vz, -W.X.dot(W.vz)).normalize();
        W.vy.crossVectors(W.vz, W.vx).normalize();
        W.M.makeBasis(W.vx, W.vy, W.vz)
          .scale(W.k.set(sc * Z, sc * Z, Math.max(0.2, len / 4.4)))
          // (a joint is drawn eight over its origin, as the head is ten: `ember` is hottest low)
          .setPosition((p0.x + p1.x) / 2 - W.vy.x * 8 * sc * Z, (p0.y + p1.y) / 2 - W.vy.y * 8 * sc * Z, (p0.z + p1.z) / 2 - W.vy.z * 8 * sc * Z);
        W.joints.setMatrixAt(i, W.M);
        if (W.fire) W.fire.setMatrixAt(i, W.M);
      };
      st.ti = W;
    }
    return st;
  },
  sleep() {},
  tick() {},
  always(S, st, fx, dt, P) {
    st.fx = fx;
    st.cam = P.cam;
    st.S = S;
    const cam = P.cam || P.pos,
      warm = st.frames++ < 6; // (everything is on screen for its first few frames, so that nothing is compiled mid-race)

    // ── the Kings ──
    for (const k of st.kings) {
      const a = P.ahead(k.u),
        u = k.mesh.material.uniforms;
      if (warm) {
        u.uReach.value = 1e6;
        k.mat.color.setRGB(3.6, 1.5, 0.3);
        continue;
      }
      if (k.T < 0) {
        u.uReach.value = 0;
        k.mat.color.setRGB(0, 0, 0);
        k.mesh.visible = false;
        const e = P.eta(k.u);
        if (a > 0 && e < 6.2) {
          k.T = 0;
          S.booms.push({ x: k.p.x, y: k.p.y + 30, z: k.p.z, size: 0.6 });
          for (const m of k.eyes) fx.emit(CORE, PUFF, m.position.x + k.dir.x, m.position.y, m.position.z + k.dir.z, 0, 0, 0, 0.5, 6, 16, 0, 0);
        }
        continue;
      }
      k.T += dt;
      const eye = smooth(k.T / 0.7) * (0.86 + 0.14 * Math.sin(k.T * 9 + k.side));
      k.mat.color.setRGB(4.4 * eye, 1.9 * eye, 0.36 * eye);
      // let go at the lips, and it gathers speed as anything that falls does
      const tp = Math.max(0, k.T - 0.5),
        reach = tp * 9 + 11 * tp * tp;
      k.mesh.visible = tp > 0;
      u.uReach.value = reach > k.foot.h + 6 ? 1e6 : reach;
      if (reach < 8 && tp > 0) {
        let n = due(k, 'l', 30, dt);
        while (n--)
          fx.emit(
            EMBER,
            STREAK,
            k.lip.x,
            k.lip.y - reach,
            k.lip.z,
            k.dir.x * rnd(2, 9) + rnd(-4, 4),
            rnd(-2, 8),
            k.dir.z * rnd(2, 9) + rnd(-4, 4),
            rnd(0.5, 1),
            0.2,
            0.05,
            18,
            0.6,
            0.03,
          );
      }
      if (reach > k.foot.h) {
        if (!k.hit) {
          k.hit = true;
          S.booms.push({ x: k.foot.x, y: 2, z: k.foot.z, size: 0.5 });
          for (let i = 0; i < 50; i++) {
            const an = rnd(0, 6.283),
              v = rnd(10, 30);
            fx.emit(EMBER, STREAK, k.foot.x, 1, k.foot.z, Math.cos(an) * v, rnd(10, 34), Math.sin(an) * v, rnd(0.8, 1.7), 0.3, 0.06, 18, 0.5, 0.03);
          }
        }
        if (Math.abs(a) < 260) splash(k, 's', fx, dt, k.foot.x, 0.4, k.foot.z, 9, 1.6);
      }
      if (a < -420 || a > 1500) {
        k.T = -1;
        k.hit = false;
      }
    }

    // ── the spouts ──
    // A vent goes off when it goes off, not because somebody has arrived: each on its own clock (oftener with company), each time a
    // different height and for a different while, and what it throws, if it throws anything, goes wherever it goes: any way round
    // the compass, near or far, pebbles mostly and now and then something the size of a car. (It used to be: every vent, as you
    // reached it, four boulders the same size over the road. Eight times running, the owner counted.)
    const lob = (s, flat = false) => {
      for (let tries = 0; tries < 6; tries++) {
        const an = rnd(0, 6.283),
          r = Math.random(),
          size = r < 0.55 ? rnd(0.3, 0.8) : r < 0.9 ? rnd(0.9, 1.8) : rnd(2.3, 3.5),
          far = rnd(9, 46) * (Math.random() < 0.25 ? 1.8 : 1),
          apex = Math.max(s.p.y, (s.y ?? s.p.y) - 4) + rnd(7, 30) * s.hh * (size > 2 ? 0.8 : 1), // (from down in the river: up past the road first)
          vy = Math.sqrt(2 * G_ROCK * (apex - s.p.y)),
          tt = vy / G_ROCK + Math.sqrt((2 * apex) / G_ROCK),
          vx = (Math.cos(an) * far) / tt,
          vz = (Math.sin(an) * far) / tt;
        // over a road, yes; through one or down on to one, no
        let ok = true;
        for (let q = 1; q <= 9 && ok; q++) {
          const t = (tt * q) / 9,
            y = s.p.y + vy * t - 0.5 * G_ROCK * t * t;
          if (S.roadNear(s.p.x + vx * t, y - 3.5, y + 3.5, s.p.z + vz * t, 3 + size)) ok = false;
        }
        if (!ok) continue;
        st.fly.push({
          i: st.next,
          p: s.p.clone(),
          v: new Vector3(vx, vy, vz),
          t: 0,
          life: tt,
          s: size,
          flat,
          ax: new Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(),
          w: rnd(1.5, 5) / Math.sqrt(size),
        });
        st.next = (st.next + 1) % NR;
        if (size > 1.2) fx.emit(CORE, PUFF, s.p.x, s.p.y + 2, s.p.z, 0, 8, 0, 0.3, 3 + size, 8 + size * 2, 0, 0);
        return;
      }
    };
    for (const s of st.spouts) {
      const a = P.ahead(s.u),
        d2 = (s.p.x - cam.x) ** 2 + (s.p.z - cam.z) ** 2;
      if (d2 > 900 * 900) continue;
      if (s.T < 0) {
        // asleep: a little fire in its throat, and now and then it clears it
        if (d2 < 380 * 380) {
          let n = due(s, 'i', 5, dt);
          while (n--)
            fx.emit(
              n % 2 ? FIRE : EMBER,
              n % 2 ? PUFF : STREAK,
              s.p.x + rnd(-0.6, 0.6),
              s.p.y,
              s.p.z + rnd(-0.6, 0.6),
              rnd(-1.5, 1.5),
              rnd(3, 9),
              rnd(-1.5, 1.5),
              rnd(0.5, 1),
              n % 2 ? 1.2 : 0.14,
              n % 2 ? 2.6 : 0.04,
              n % 2 ? -3 : 12,
              1,
              0.03,
            );
        }
        s.idle -= dt;
        // (one thing is left of the old way: a vent that throws, with somebody two seconds off and nothing done lately, may go now. Half do.)
        const e = P.eta(s.u),
          now = s.kind === 2 && !s.done && a > 0 && e < 2.4 && e > 0.6;
        if (now) s.done = true;
        if (s.idle < 0 || (now && Math.random() < 0.5)) {
          const near = d2 < 420 * 420;
          s.T = 0;
          s.idle = near ? rnd(2.2, 7.5) : rnd(5, 13);
          s.hh = s.h * rnd(0.7, 1.2);
          s.dur = rnd(0.9, 2.8);
          s.n = s.kind === 2 ? 3 + Math.floor(Math.random() * 6) : s.kind === 1 && Math.random() < 0.6 ? 1 + Math.floor(Math.random() * 2) : 0;
          if (!near) s.n = Math.min(s.n, 2);
          s.thrown = 0;
          s.gap = rnd(0.07, 0.3);
          if (s.n > 0) S.booms.push({ x: s.p.x, y: s.p.y, z: s.p.z, erupt: 0.45 + 0.08 * s.n });
        }
        if (s.done && (a < -260 || a > 1200)) s.done = false;
        continue;
      }
      s.T += dt;
      if (s.lava) {
        // A LAVA EXPLOSION, out of the river itself. Not a jet that plays for a while: the skin lifts and goes white for a third of
        // a second, and then it all goes up at once: heavy gouts that climb past the road and fall back, spatter thrown wide, a
        // ring across the fire, rock and slabs of crust every way, and a thump you feel. Sometimes a second, smaller, on its heels.
        const mag = s.hh,
          base = s.y ?? 20;
        if (s.T < 0.36) {
          let n = due(s, 'w', 30, dt);
          while (n--)
            fx.emit(
              CORE,
              PUFF,
              s.p.x + rnd(-2.6, 2.6) * mag,
              0.8,
              s.p.z + rnd(-2.6, 2.6) * mag,
              rnd(-1, 1),
              rnd(1, 5),
              rnd(-1, 1),
              rnd(0.25, 0.5),
              2 * mag,
              5 * mag,
              0,
              1,
            );
        } else if (!s.burst) {
          s.burst = true;
          const rise = Math.sqrt(2 * 26 * Math.max(8, base - 2 + rnd(6, 24) * mag));
          for (let i = 0; i < 36 * Math.min(1.4, mag + 0.3); i++) {
            const an = rnd(0, 6.283),
              out = rnd(0, 13) * mag,
              r0 = rnd(0, 2.4);
            fx.emit(
              i % 3 ? FIRE : CORE,
              PUFF,
              s.p.x + Math.cos(an) * r0,
              0.8,
              s.p.z + Math.sin(an) * r0,
              Math.cos(an) * out,
              rise * rnd(0.45, 1),
              Math.sin(an) * out,
              rnd(1.6, 3),
              rnd(2.2, 3.6) * mag,
              rnd(4.5, 8) * mag,
              26,
              0.2,
            );
          }
          for (let i = 0; i < 54; i++) {
            const an = rnd(0, 6.283),
              out = rnd(4, 26) * mag;
            fx.emit(
              EMBER,
              STREAK,
              s.p.x,
              1,
              s.p.z,
              Math.cos(an) * out,
              rise * rnd(0.5, 1.35),
              Math.sin(an) * out,
              rnd(1.4, 2.8),
              rnd(0.2, 0.5),
              0.06,
              24,
              0.25,
              0.04,
            );
          }
          softRing(fx, EMBER, s.p.x, 0.6, s.p.z, 1, 3, 20 * mag);
          fx.emit(CORE, PUFF, s.p.x, 3, s.p.z, 0, 8, 0, 0.35, 9 * mag, 26 * mag, 0, 0);
          S.booms.push({ x: s.p.x, y: 2, z: s.p.z, erupt: 0.7 + 0.8 * mag });
          // (every one throws something: rock, and slabs of the crust it came up through)
          const n = Math.min(d2 < 420 * 420 ? 9 : 3, s.n + 2 + Math.floor(Math.random() * 3));
          for (let i = 0; i < n; i++) lob(s, i % 3 === 2);
          s.again = Math.random() < 0.3 ? rnd(0.5, 0.9) : 0;
        } else {
          // what follows: it falls back, and the place it left boils for a second
          let n = due(s, 'a', 70 * Math.max(0, 1 - (s.T - 0.36) / 1.1), dt);
          while (n--) {
            const an = rnd(0, 6.283),
              out = rnd(1, 9) * mag;
            fx.emit(
              n % 3 ? EMBER : FIRE,
              n % 3 ? STREAK : PUFF,
              s.p.x + rnd(-2, 2),
              0.8,
              s.p.z + rnd(-2, 2),
              Math.cos(an) * out,
              rnd(6, 20),
              Math.sin(an) * out,
              rnd(0.6, 1.3),
              n % 3 ? 0.22 : 1.6,
              n % 3 ? 0.05 : 3.6,
              24,
              0.4,
              0.035,
            );
          }
          if (s.again && s.T > 0.36 + s.again) {
            s.again = 0;
            s.burst = false;
            s.T = 0.3;
            s.hh *= 0.62;
          }
        }
        if (s.T > 2.2) {
          s.T = -1;
          s.burst = false;
        }
        continue;
      }
      const big = s.n > 2,
        dur = s.dur,
        k = s.k * s.hh,
        live = smooth(s.T / 0.12) * (1 - smooth((s.T - dur + 0.7) / 0.7));
      // the fountain: thrown straight up as hard as it will go, and it comes down round the cone
      let n = due(s, 'c', (big ? 140 : 80) * live * Math.min(1.3, s.hh + 0.3), dt);
      while (n--) {
        const an = rnd(0, 6.283),
          sp = rnd(0, 5) * k,
          up = rnd(22, 40) * k;
        fx.emit(
          n % 4 === 0 ? FIRE : CORE,
          PUFF,
          s.p.x + rnd(-0.8, 0.8),
          s.p.y,
          s.p.z + rnd(-0.8, 0.8),
          Math.cos(an) * sp,
          up,
          Math.sin(an) * sp,
          rnd(1.1, 2),
          rnd(1, 1.8) * k,
          rnd(2.2, 4.4) * k,
          24,
          0.25,
        );
      }
      n = due(s, 's', (big ? 110 : 50) * live, dt);
      while (n--) {
        const an = rnd(0, 6.283),
          sp = rnd(3, 16) * k;
        fx.emit(
          EMBER,
          STREAK,
          s.p.x,
          s.p.y + 1,
          s.p.z,
          Math.cos(an) * sp,
          rnd(16, 46) * k,
          Math.sin(an) * sp,
          rnd(1, 2.2),
          rnd(0.14, 0.34),
          0.05,
          22,
          0.3,
          0.035,
        );
      }
      // (heat haze is a big soft disc, and a camera that drives through one sees nothing but grey for a frame: not from a vent at the kerb)
      n = s.slot ? 0 : due(s, 'h', 4 * live, dt);
      while (n--)
        fx.emit(HEAT, DISC, s.p.x + rnd(-3, 3), s.p.y + rnd(4, 20) * s.hh, s.p.z + rnd(-3, 3), rnd(-1, 1), rnd(6, 12), rnd(-1, 1), rnd(1, 1.8), 7, 16, 0, 0.6);
      // what it throws, one after another and not in step
      while (s.thrown < s.n && s.T > 0.12 + s.thrown * s.gap) {
        lob(s);
        s.thrown++;
      }
      if (s.T > dur) s.T = -1;
    }
    // ── the Blowhole ──
    // THE JUMP THROUGH FIRE (the owner, of one burst and one bang as the car left the ramp: "there needs to be explosions fire, a
    // multi-step explosion, sound, more impressive, way more"). It is a string of them now, timed to the car:
    //   coming up to it    three cracks, each bigger: the left throat, the right, then both, and their columns stand up and stay
    //   at the lip         THE BLAST: the middle throat goes, with the big sound and the shake; a wall of fire stands across the
    //                      lip that the car goes through; lava is thrown up past the road all round; the rocks start
    //   in the air         five more go off under and beside the flight, one after another, running ahead of the car
    //   coming down        a gate of two either side of the landing; then it rains embers and the columns die
    if (st.blow && !warm) {
      const B = st.blow,
        a = P.ahead(B.u0),
        c = B.vents[0].p,
        d2 = (c.x - cam.x) ** 2 + (c.z - cam.z) ** 2;
      if (d2 < 900 * 900) {
        const e = P.eta(B.u0),
          // a ball of fire: where, how big, and how it is heard (`big`: the one that shakes the car)
          blast = (x, y, z, k, big = 0) => {
            fx.emit(CORE, PUFF, x, y, z, 0, 6, 0, 0.3 + 0.12 * k, 9 * k, 30 * k, 0, 0);
            for (let i = 0; i < 26 * k; i++) {
              const an = rnd(0, 6.283),
                el = rnd(-0.2, 1.3),
                sp = rnd(6, 26) * k;
              fx.emit(
                i % 3 ? CORE : FIRE,
                PUFF,
                x,
                y,
                z,
                Math.cos(an) * Math.cos(el) * sp,
                Math.sin(el) * sp + 6,
                Math.sin(an) * Math.cos(el) * sp,
                rnd(0.7, 1.5),
                rnd(2, 3.4) * k,
                rnd(6, 10) * k,
                -3,
                1.4,
              );
            }
            for (let i = 0; i < 30 * k; i++) {
              const an = rnd(0, 6.283),
                sp = rnd(10, 46) * k;
              fx.emit(EMBER, STREAK, x, y, z, Math.cos(an) * sp, rnd(8, 52) * k, Math.sin(an) * sp, rnd(1, 2.6), rnd(0.18, 0.4), 0.05, 22, 0.3, 0.035);
            }
            softRing(fx, EMBER, x, y, z, 0.6, 2, 34 * k);
            // …and it is an ERUPTION: what comes out of it is the volcano's own stuff. Gobs of magma on arcs, and rock
            for (let i = 0; i < 22 * k; i++) {
              const an = rnd(0, 6.283),
                out = rnd(4, 20) * k,
                vy = rnd(14, 38) * Math.sqrt(k);
              fx.emit(i % 4 ? CORE : FIRE, PUFF, x, y, z, Math.cos(an) * out, vy, Math.sin(an) * out, rnd(1.2, 2.2), rnd(0.9, 1.8), rnd(0.5, 0.9), G_MAG, 0.03);
            }
            for (let i = 0; i < Math.round(2 * k); i++) lob({ p: new Vector3(x, y, z), hh: 1.1 + 0.3 * k });
            if (big) S.booms.push({ x, y, z, size: 1, big });
            S.booms.push({ x, y, z, erupt: 0.7 + 0.6 * k }); // (each blast has a sound of its own: Game.js `b.erupt`)
          },
          // a place along the flight: `q` 0 at the lip … 1 at the landing, `lat` metres to the right
          along = (q, lat) => {
            const f = S.frame(Math.round(B.u0 + (B.u1 - B.u0) * q)),
              l = Math.hypot(f.r.x, f.r.z) || 1;
            return { x: f.p.x + (f.r.x / l) * lat, z: f.p.z + (f.r.z / l) * lat, hw: f.hw, y: f.p.y };
          };
        if (B.T < 0) {
          // waiting: every throat breathes, the middle ones hardest
          for (const v of B.all) {
            const i = v.lat ? 1 : 0;
            let n = due(v, 'i', i ? 4 : 9, dt);
            while (n--)
              fx.emit(
                n % 2 ? FIRE : EMBER,
                n % 2 ? PUFF : STREAK,
                v.p.x + rnd(-1.5, 1.5),
                v.p.y,
                v.p.z + rnd(-1.5, 1.5),
                rnd(-2, 2),
                rnd(4, 11),
                rnd(-2, 2),
                rnd(0.5, 1.1),
                n % 2 ? 1.6 : 0.16,
                n % 2 ? 3.4 : 0.04,
                n % 2 ? -3 : 12,
                1,
                0.03,
              );
          }
          if (!B.done && a > 0 && e < 2.5) {
            B.T = 0;
            B.done = true;
            B.thrown = 0;
            B.step = 0;
            B.launch = B.col = -1;
            for (const r of B.rows) ((r.s = 0), (r.col = r.go = -1));
          }
          if (B.done && (a < -240 || a > 1100)) B.done = false;
        } else {
          B.T += dt;
          if (B.launch < 0 && (e < 0.5 || a <= 0)) B.launch = B.T;
          const L = B.launch < 0 ? -1 : B.T - B.launch, // seconds since the blast
            [mid, lf, rt] = B.vents;
          // (`jet` is used by the blast at the lip, below, so it is made HERE. It was made after that, and the first frame of the
          //  launch threw "can't access 'jet' before initialization", and every frame after it: the picture stood still at the
          //  Blowhole with the race going on behind it. 4ae's doing; nothing run then took a car off the lip with the shows on.)
          const Tf = B.Tf,
            lava = B.vents[0].p.y - 3, // (the floor of the slot)
            // fire sent UP out of the lava from a place, as high as `to`
            jet = (x, y, z, to, k = 1) => {
              const v0 = Math.sqrt(2 * 24 * Math.max(6, to - y));
              for (let i = 0; i < 44 * k; i++)
                fx.emit(
                  i % 4 ? CORE : FIRE,
                  PUFF,
                  x + rnd(-2, 2),
                  y,
                  z + rnd(-2, 2),
                  rnd(-4, 4),
                  v0 * rnd(0.55, 1.05),
                  rnd(-4, 4),
                  rnd(1.5, 2.6),
                  rnd(1.8, 3) * k,
                  rnd(4, 7) * k,
                  24,
                  0.2,
                );
              for (let i = 0; i < 20 * k; i++)
                fx.emit(EMBER, STREAK, x, y, z, rnd(-7, 7), v0 * rnd(0.7, 1.2), rnd(-7, 7), rnd(1.4, 2.6), rnd(0.18, 0.36), 0.05, 22, 0.25, 0.035);
            };
          if (B.step === 0 && e < 2.3) {
            blast(lf.p.x, lf.p.y + 2, lf.p.z, 0.75);
            {
              const g = along(0.05, -24);
              bigSplash(st, fx, g.x, g.z, 1.2, null, B.y + 2);
            }
            B.step = 1;
          }
          if (B.step === 1 && e < 1.7) {
            blast(rt.p.x, rt.p.y + 2, rt.p.z, 0.9);
            {
              const g = along(0.05, 24);
              bigSplash(st, fx, g.x, g.z, 1.2, null, B.y + 3);
            }
            B.step = 2;
          }
          if (B.step === 2 && e < 1.1) {
            blast(lf.p.x, lf.p.y + 4, lf.p.z, 1.1);
            blast(rt.p.x, rt.p.y + 4, rt.p.z, 1.1);
            B.col = B.T;
            B.step = 3;
          }
          if (B.step === 3 && L >= 0) {
            blast(mid.p.x, mid.p.y + 3, mid.p.z, 2.5, 1);
            jet(mid.p.x, mid.p.y + 3, mid.p.z, B.rows[0].y - 5, 1.8);
            // the wall across the lip, at the height the car leaves at
            for (let lat = -12; lat <= 12; lat += 4) {
              const q = along(0.1, lat);
              for (let i = 0; i < 7; i++)
                fx.emit(
                  i % 2 ? CORE : FIRE,
                  PUFF,
                  q.x + rnd(-2, 2),
                  B.y + rnd(-6, 5),
                  q.z + rnd(-2, 2),
                  rnd(-3, 3),
                  rnd(8, 22),
                  rnd(-3, 3),
                  rnd(0.6, 1.2),
                  rnd(2.4, 3.6),
                  rnd(6, 9),
                  -4,
                  1.2,
                );
            }
            // (lava thrown up past the road either side of the flight, never in it: whoever is in the air has to see where they land)
            for (const [q, lat] of [
              [0.2, -24],
              [0.3, 25],
              [0.55, -27],
              [0.7, 26],
            ]) {
              const g = along(q, lat);
              bigSplash(st, fx, g.x, g.z, 2, null, B.y + rnd(8, 18));
            }
            wave(st, mid.p.x, mid.p.z, 2.4);
            if (B.col < 0) B.col = B.T;
            B.step = 4;
          }
          // IN THE AIR (1.8 s of it now, where there was 1.1): nine more go off running ahead of the car down the flight, to one
          // side of it and the other and every third one under it…
          while (B.step >= 4 && B.step < 13 && L > (Tf * 0.9 * (B.step - 3)) / 10) {
            const n = B.step - 3,
              lat = [10, -11, 0, 12, -10, 0, 11, -12, 0][n - 1],
              q = along(0.1 + n * 0.092, lat);
            // (each goes off IN THE LAVA, and what it throws comes up from there: beside the flight to over the cars' heads,
            //  under it to just short of them)
            blast(q.x, lava + 2, q.z, 1.3 + 0.05 * n, n % 3 === 0 ? 0.5 : 0);
            jet(q.x, lava + 2, q.z, q.y + (lat ? 10 : -7));
            B.step++;
          }
          // …and THE SECOND AND THIRD ROWS, each as the car comes to it: its left throat, its right, then the middle one under
          // the car with the big sound, lava thrown up past the road either side, and its columns stand.
          for (let r = 1; r < B.rows.length; r++) {
            const row = B.rows[r],
              tt = L < 0 ? 9 : Tf * row.q - L, // (seconds until the car is over it)
              [m2, l2, r2] = row.vents;
            if (row.s === 0 && tt < 0.8) {
              blast(l2.p.x, l2.p.y + 2, l2.p.z, 0.8);
              row.col = B.T;
              row.s = 1;
            }
            if (row.s === 1 && tt < 0.5) {
              blast(r2.p.x, r2.p.y + 2, r2.p.z, 0.9);
              row.s = 2;
            }
            if (row.s === 2 && tt < 0.12) {
              blast(m2.p.x, m2.p.y + 3, m2.p.z, 2.1, 0.7);
              jet(m2.p.x, m2.p.y + 3, m2.p.z, row.y - 6, 1.6);
              for (const sd of [-1, 1]) {
                const g = along(row.q + 0.04, sd * 27);
                bigSplash(st, fx, g.x, g.z, 1.8, null, row.y + rnd(4, 12));
              }
              wave(st, m2.p.x, m2.p.z, 2);
              row.go = B.T;
              row.s = 3;
            }
          }
          // THE ARCHES. From a second and a half before the car is over a row until it is past, the two outer throats of that
          // row each throw a rope of lava up and INWARD: each rope tops out over the middle of the flight, thirteen metres above
          // the height the cars pass at, and comes down on the far side, so the two of them make an arch and the car goes
          // under three of them. (Thrown so: up at √(2·g·rise), across at what brings it to the middle as it tops out.)
          for (const row of B.rows) {
            const tt = (L < 0 ? e : -L) + Tf * row.q;
            if (tt < -0.35) continue;
            for (const v of row.vents) {
              if (!v.lat) continue;
              // (out of the lava, forty and fifty metres under the cars: it is two seconds getting to the top, so it starts
              //  that long before the car is there)
              const rise = row.y + 13 - v.p.y,
                vy = Math.sqrt(2 * G_MAG * rise),
                tc = vy / G_MAG,
                vl = -v.lat / tc;
              if (tt > tc + 0.5) continue;
              const live = smooth((tc + 0.5 - tt) / 0.15);
              let n = due(v, 'a', 48 * live, dt);
              while (n--) {
                const k = rnd(0.96, 1.04),
                  w = rnd(-1.2, 1.2);
                fx.emit(
                  n % 5 ? CORE : FIRE,
                  PUFF,
                  v.p.x + rnd(-0.6, 0.6),
                  v.p.y,
                  v.p.z + rnd(-0.6, 0.6),
                  row.R.x * vl * k + row.R.z * w,
                  vy * rnd(0.97, 1.03),
                  row.R.z * vl * k - row.R.x * w,
                  (2 * vy) / G_MAG,
                  rnd(2.2, 3.2),
                  rnd(1, 1.5),
                  G_MAG,
                  0,
                );
              }
              n = due(v, 'b', 26 * live, dt);
              while (n--)
                fx.emit(
                  EMBER,
                  STREAK,
                  v.p.x,
                  v.p.y,
                  v.p.z,
                  row.R.x * vl * rnd(0.7, 1.2) + rnd(-3, 3),
                  vy * rnd(0.8, 1.1),
                  row.R.z * vl * rnd(0.7, 1.2) + rnd(-3, 3),
                  rnd(1.2, 2.2),
                  rnd(0.16, 0.34),
                  0.05,
                  G_MAG,
                  0.1,
                  0.035,
                );
            }
          }
          // COMING DOWN: a gate of two either side of the landing as the car comes to it, and one more behind it as it lands
          if (B.step === 13 && L > Tf - 0.4) {
            for (const sd of [-1, 1]) {
              const q = along(1.03, 0),
                g = along(1.03, sd * (q.hw + 7));
              blast(g.x, q.y + 3, g.z, 1.3, sd > 0 ? 0.45 : 0);
            }
            B.step = 14;
          }
          if (B.step === 14 && L > Tf + 0.15) {
            const q = along(0.93, 0);
            blast(q.x, q.y - 12, q.z, 1.6, 0.4);
            B.step = 15;
          }
          // the columns: the outer two from the third crack, the middle one from the blast, all of them dying two seconds after it
          for (const [ri, row] of B.rows.entries()) {
            // (the first row's are set off on the way up to the lip: `B.col`, `B.launch`; the others' as the car comes to them)
            const col = ri ? row.col : B.col,
              go = ri ? row.go : B.launch;
            if (col < 0) continue;
            const die = L < 0 ? 1 : 1 - smooth((L - Tf * row.q - 1.9) / 1.3);
            for (const [i, v] of row.vents.entries()) {
              if (!i && go < 0) continue;
              const live = smooth((B.T - (i ? col : go)) / 0.12) * die * (ri ? 0.7 : 1),
                wide = i ? 3.5 : 8;
              let n = due(v, 'c', (i ? 150 : 230) * live, dt);
              while (n--) {
                const an = rnd(0, 6.283),
                  sp = rnd(0, wide);
                fx.emit(
                  n % 4 === 0 ? FIRE : CORE,
                  PUFF,
                  v.p.x + rnd(-1.2, 1.2),
                  v.p.y,
                  v.p.z + rnd(-1.2, 1.2),
                  Math.cos(an) * sp,
                  // (from the lava: the outer two to over the cars' heads, the middle one to just under them)
                  Math.sqrt(48 * Math.max(8, row.y + (i ? 12 : -7) - v.p.y)) * rnd(0.6, 1.05),
                  Math.sin(an) * sp,
                  rnd(1.5, 2.5),
                  rnd(1.3, 2.2) * v.k,
                  rnd(3, 5.5) * v.k,
                  24,
                  0.25,
                );
              }
              n = due(v, 's', 120 * live, dt);
              while (n--) {
                const an = rnd(0, 6.283),
                  sp = rnd(4, 20);
                fx.emit(
                  EMBER,
                  STREAK,
                  v.p.x,
                  v.p.y + 1,
                  v.p.z,
                  Math.cos(an) * sp,
                  rnd(20, 60),
                  Math.sin(an) * sp,
                  rnd(1, 2.4),
                  rnd(0.16, 0.36),
                  0.05,
                  22,
                  0.3,
                  0.035,
                );
              }
            }
          }
          if (L >= 0) {
            // rocks: sixty of them over the first two and a half seconds, from all nine, every way
            while (B.thrown < 60 && L > 0.04 * B.thrown) {
              const v = B.all[B.thrown % B.all.length];
              lob({ p: v.p, hh: v.lat ? 1.6 : 1.25 });
              B.thrown++;
            }
            // and what went up comes down: embers out of the air the whole length of the flight
            let n = due(B, 'rain', 120 * smooth(L / 0.6) * (1 - smooth((L - Tf - 1.3) / 1.4)), dt);
            while (n--) {
              const q = along(rnd(0, 1.1), rnd(-26, 26));
              fx.emit(EMBER, STREAK, q.x, B.y + rnd(24, 46), q.z, rnd(-3, 3), rnd(-8, 4), rnd(-3, 3), rnd(1.4, 2.6), rnd(0.16, 0.34), 0.05, 20, 0.2, 0.035);
            }
          }
          if (L > Tf + 3.2 || B.T > 11) B.T = -1;
        }
      }
    }
    // ── the jets: gas out of a crack in the wall, alight, across over the road ──
    for (const j of st.jets) {
      const a = P.ahead(j.u),
        d2 = (j.p.x - cam.x) ** 2 + (j.p.z - cam.z) ** 2;
      if (d2 > 600 * 600) continue;
      if (j.T < 0) {
        j.idle -= dt;
        const e = P.eta(j.u),
          now = !j.done && a > 0 && e < 1.7 && e > 0.5;
        if (now) j.done = true;
        if (j.idle < 0 || now) {
          j.T = 0;
          j.idle = rnd(4, 11);
          j.dur = rnd(0.7, 1.5);
        }
        if (j.done && (a < -200 || a > 900)) j.done = false;
        continue;
      }
      j.T += dt;
      const live = smooth(j.T / 0.1) * (1 - smooth((j.T - j.dur + 0.3) / 0.3)),
        v = j.len * 1.5;
      let n = due(j, 'f', 130 * live, dt);
      while (n--)
        fx.emit(
          n % 3 ? FIRE : CORE,
          PUFF,
          j.p.x,
          j.p.y + rnd(-0.4, 0.4),
          j.p.z,
          j.dir.x * v * rnd(0.7, 1.1) + rnd(-2, 2),
          j.dir.y * v + rnd(-1, 3),
          j.dir.z * v * rnd(0.7, 1.1) + rnd(-2, 2),
          rnd(0.4, 0.75),
          rnd(0.8, 1.4),
          rnd(2.6, 4.6),
          -5,
          0.9,
        );
      n = due(j, 'e', 50 * live, dt);
      while (n--)
        fx.emit(
          EMBER,
          STREAK,
          j.p.x,
          j.p.y,
          j.p.z,
          j.dir.x * v * rnd(0.8, 1.5),
          rnd(-3, 6),
          j.dir.z * v * rnd(0.8, 1.5),
          rnd(0.5, 1.1),
          0.2,
          0.04,
          14,
          0.6,
          0.03,
        );
      if (j.T > j.dur) j.T = -1;
    }
    // ── what is in the air ──
    let moved = warm;
    if (warm) for (let i = 0; i < NR; i++) st.rocks.setMatrixAt(i, M4.makeTranslation(cam.x, cam.y - 400, cam.z));
    for (let j = st.fly.length - 1; j >= 0; j--) {
      const b = st.fly[j];
      b.t += dt;
      b.v.y -= G_ROCK * dt;
      b.p.addScaledVector(b.v, dt);
      moved = true;
      const gy = b.t > 0.4 ? S.groundAt(b.p.x, b.p.z, 0) : 0;
      if (b.p.y < Math.max(0.2, gy) || b.t > b.life + 1) {
        st.rocks.setMatrixAt(b.i, ZERO);
        st.fly.splice(j, 1);
        if (gy > 1.5) {
          // on to rock: it breaks, and that is all
          for (let i = 0; i < 4 + b.s * 4; i++)
            fx.emit(EMBER, STREAK, b.p.x, b.p.y + 0.3, b.p.z, rnd(-9, 9), rnd(3, 14), rnd(-9, 9), rnd(0.4, 0.9), 0.2, 0.04, 20, 0.5, 0.03);
          continue;
        }
        // into the river: a crown of it thrown up, and (for a big one) the thump
        S.booms.push({ x: b.p.x, y: 1, z: b.p.z, splash: b.s }); // (every one that comes down in the lava is heard to: Game.js `b.splash`)
        for (let i = 0; i < 5 + b.s * 8; i++) {
          const an = rnd(0, 6.283),
            v = rnd(5, 17);
          fx.emit(
            i % 3 ? EMBER : CORE,
            i % 3 ? STREAK : PUFF,
            b.p.x,
            0.6,
            b.p.z,
            Math.cos(an) * v,
            rnd(9, 26),
            Math.sin(an) * v,
            rnd(0.6, 1.4),
            i % 3 ? 0.26 : 2,
            i % 3 ? 0.05 : 5,
            20,
            0.5,
            0.03,
          );
        }
        softRing(fx, EMBER, b.p.x, 0.5, b.p.z, 0.7, 1 + b.s * 0.5, 5 + b.s * 4);
        continue;
      }
      Q.setFromAxisAngle(b.ax, b.t * b.w);
      st.rocks.setMatrixAt(b.i, M4.compose(b.p, Q, S3.set(b.s * (b.flat ? 1.3 : 1), b.s * (b.flat ? 0.62 : 0.86), b.s * (b.flat ? 1.1 : 1)))); // (`flat`: a lump of the river's crust, chunky: as a thin slab it read as a square)
      // what it trails
      let n = due(b, 'tr', 12 + b.s * 13, dt);
      while (n--) {
        fx.emit(
          FIRE,
          PUFF,
          b.p.x + rnd(-0.6, 0.6),
          b.p.y + rnd(-0.6, 0.6),
          b.p.z + rnd(-0.6, 0.6),
          b.v.x * 0.2,
          b.v.y * 0.2 + 1,
          b.v.z * 0.2,
          rnd(0.4, 0.8),
          b.s * 1.1,
          b.s * 0.5,
          -1,
          1.5,
        );
        if (n % 3 === 0)
          fx.emit(
            EMBER,
            STREAK,
            b.p.x,
            b.p.y,
            b.p.z,
            b.v.x * 0.5 + rnd(-5, 5),
            b.v.y * 0.5 + rnd(-3, 6),
            b.v.z * 0.5 + rnd(-5, 5),
            rnd(0.5, 1.1),
            0.2,
            0.04,
            14,
            0.8,
            0.03,
          );
      }
    }
    if (moved) st.rocks.instanceMatrix.needsUpdate = true;

    // ── the pour ──
    if (st.pour) {
      const p = st.pour,
        u = p.fall.material.uniforms,
        a = P.ahead(p.u);
      if (warm) u.uReach.value = 1e6;
      else if (p.T < 0) {
        u.uReach.value = 0;
        p.fall.visible = false;
        p.pot.quaternion.copy(p.base);
        const e = P.eta(p.u);
        if (p.T > -1.5 && a > 0 && e < 5.4 && e > -0.5) {
          p.T = 0;
          S.booms.push({ x: p.at.x, y: p.top, z: p.at.z, size: 0.7 });
        }
        if (p.T < -1.5 && (a < -300 || a > 1500)) p.T = -1;
      } else {
        const T = (p.T += dt),
          tip = smooth(T / 0.9) * (1 - smooth((T - 7) / 1.2)),
          tp = Math.max(0, T - 0.5),
          reach = tp * 10 + 11 * tp * tp;
        p.pot.quaternion.copy(p.base).multiply(Q.setFromAxisAngle(p.ax, -0.95 * tip));
        p.fall.visible = tp > 0 && T < 9.6;
        u.uReach.value = reach > p.H + 6 ? 1e6 : reach;
        u.uGain.value = 1 - smooth((T - 7.4) / 2);
        if (reach > p.H && T < 8.6) splash(p, 's', fx, dt, p.foot.x, p.foot.y, p.foot.z, 10, 2.4);
        let n = due(p, 'l', 16 * tip, dt);
        while (n--) fx.emit(EMBER, STREAK, p.at.x, p.top + 1, p.at.z, rnd(-6, 6), rnd(2, 10), rnd(-6, 6), rnd(0.5, 1), 0.2, 0.05, 20, 0.6, 0.03);
        if (T > 9.8) {
          p.T = -2;
          u.uGain.value = 1;
        }
      }
    }

    // ── the sleds ──
    // THEY HANG ABOUT OVER THE MARKET. (They crossed it at 46 m/s from over one wall to over the other, which is to say out of
    // the rock and into it. The owner: "I was watching ships fly across the market then .. disappear into the rock face .. I
    // like the ships flying over the market but they should hover around, move slowly, you could have the odd one rise up
    // into the sky or new ones come down, but they cannot go through rock".) Each has a stretch of the market of its own and
    // drifts about over it, forty to fifty-six metres above the streets (over the signs, under the flag lines) and never
    // more than fifty metres off the middle of the road, which is thirty short of either wall: to a place, a wait there,
    // to another, at five or six metres a second. Every minute or so one of them goes STRAIGHT UP into the sky and is
    // gone; a few seconds later it, or another, comes straight down somewhere else on its stretch. Nothing it does is
    // sideways at a wall.
    {
      const near =
        st.baz &&
        (cam.x - S.frame(Math.round((st.baz.u0 + st.baz.u1) / 2)).p.x) ** 2 + (cam.z - S.frame(Math.round((st.baz.u0 + st.baz.u1) / 2)).p.z) ** 2 < 1500 * 1500;
      for (const L of st.sleds) {
        if (warm) {
          L.grp.visible = true;
          L.grp.position.copy(L.m);
          L.grp.scale.setScalar(2.2);
          continue;
        }
        if (!near) {
          if (L.grp.visible) L.grp.visible = false;
          continue;
        }
        // a place over its stretch of the market
        const place = (out) => {
          const f = S.frame(Math.round(L.u + rnd(-45, 45))),
            lat = rnd(-50, 50);
          return out.set(f.p.x + f.r.x * lat, f.p.y + rnd(40, 56), f.p.z + f.r.z * lat);
        };
        if (!L.pos) {
          L.pos = place(new Vector3());
          L.to = place(new Vector3());
          L.vel = new Vector3();
          L.dir = new Vector3(1, 0, 0);
          L.wait = rnd(0, 4);
          L.life = rnd(20, 90);
          L.mode = 0; // (0 about its business, 1 going up, 2 away, 3 coming down)
          L.t = 0;
        }
        L.t += dt;
        if (L.mode === 0) {
          L.life -= dt;
          V.copy(L.to).sub(L.pos);
          const d = V.length();
          if (d < 5) {
            L.wait -= dt;
            V.set(0, 0, 0);
            if (L.wait < 0) {
              place(L.to);
              L.wait = rnd(2, 7);
              if (L.life < 0) L.mode = 1;
            }
          } else V.multiplyScalar(Math.min(6, 1.5 + d * 0.12) / d);
          L.vel.lerp(V, Math.min(1, dt * 0.7));
        } else if (L.mode === 1) {
          // straight up, faster and faster, and gone at four hundred metres
          L.vel.x *= 1 - Math.min(1, dt * 1.5);
          L.vel.z *= 1 - Math.min(1, dt * 1.5);
          L.vel.y = Math.min(70, L.vel.y + 14 * dt);
          if (L.pos.y > L.m.y + 420) {
            L.mode = 2;
            L.wait = rnd(3, 9);
          }
        } else if (L.mode === 2) {
          L.wait -= dt;
          if (L.wait < 0) {
            place(L.to);
            L.pos.set(L.to.x, L.to.y + 420, L.to.z);
            L.vel.set(0, -60, 0);
            L.mode = 3;
          }
        } else {
          // straight down, slowing all the way: it stops where it is going
          const h = L.pos.y - L.to.y;
          L.vel.set(0, -Math.max(1.5, Math.min(60, h * 0.6)), 0);
          if (h < 1) {
            L.mode = 0;
            L.life = rnd(50, 110);
            L.wait = rnd(2, 6);
            L.vel.set(0, 0, 0);
          }
        }
        L.grp.visible = L.mode !== 2;
        if (!L.grp.visible) continue;
        L.pos.addScaledVector(L.vel, dt);
        L.grp.position.copy(L.pos);
        L.grp.position.y += Math.sin(L.t * 1.3) * 0.5;
        // (nose the way it is going over the ground, and it keeps the heading it had when it stops; it leans a little into its drift)
        const sp = Math.hypot(L.vel.x, L.vel.z);
        if (sp > 0.4) L.dir.lerp(W3.set(L.vel.x / sp, 0, L.vel.z / sp), Math.min(1, dt * 1.2)).normalize();
        V.copy(L.dir);
        const roll = Math.sin(L.t * 0.9) * 0.05;
        S3.crossVectors(V, UP).normalize();
        W3.crossVectors(S3, V).multiplyScalar(Math.cos(roll)).addScaledVector(S3, Math.sin(roll)).normalize();
        S3.crossVectors(V, W3).normalize();
        L.grp.quaternion.setFromRotationMatrix(M4.makeBasis(V, W3, S3));
        L.grp.scale.setScalar(
          2.2 * (L.mode === 1 ? Math.max(0.05, 1 - (L.pos.y - L.m.y - 60) / 360) : L.mode === 3 ? Math.max(0.05, 1 - (L.pos.y - L.to.y - 40) / 380) : 1),
        );
        // what the lifters throw down, and what it leaves behind it
        let n = due(L, 'e', 22, dt);
        while (n-- > 0) {
          const sd = Math.random() < 0.5 ? -1 : 1;
          fx.emit(
            EMBER,
            PUFF,
            L.grp.position.x + S3.x * sd * 6.4 - V.x * 0.9,
            L.grp.position.y - 2.3,
            L.grp.position.z + S3.z * sd * 6.4 - V.z * 0.9,
            rnd(-1, 1),
            rnd(-9, -5),
            rnd(-1, 1),
            rnd(0.35, 0.7),
            0.5,
            0.05,
            0,
            1.5,
            0,
            0,
          );
        }
        if (sp > 2 && due(L, 'h', 6, dt))
          fx.emit(HEAT, PUFF, L.grp.position.x - V.x * 8, L.grp.position.y, L.grp.position.z - V.z * 8, -V.x * 4, 0.5, -V.z * 4, 0.9, 1.2, 3.4, 0, 0.6, 0, 0);
      }
    }

    // ── the Great Wheel: it never stops. Round once in twenty seconds; every bucket comes up out of the river full, carries it over
    // the top, and lets it go down the far side, a hundred metres of falling fire beside whoever is flying through the middle ──
    if (st.wheel) {
      const Wh = st.wheel,
        d2 = (Wh.c.x - cam.x) ** 2 + (Wh.c.z - cam.z) ** 2;
      Wh.a = (Wh.a + dt * Wh.w) % 6.2832;
      // where the two aqueducts pour on to its rim: what it throws off the buckets going by under it
      if (S.wheelPours && d2 < 700 * 700)
        for (const p of S.wheelPours) {
          let n = due(Wh, 'pour' + (p.x > Wh.c.x ? 1 : 0), 46, dt);
          while (n--) {
            if (n % 3)
              fx.emit(
                n % 2 ? CORE : FIRE,
                PUFF,
                p.x + rnd(-4, 4),
                p.y + rnd(0, 3),
                p.z + rnd(-4, 4),
                rnd(-7, 7),
                rnd(2, 14),
                rnd(-7, 7),
                rnd(0.7, 1.4),
                rnd(1.2, 2.4),
                rnd(0.4, 0.9),
                24,
                0.1,
              );
            else
              fx.emit(
                EMBER,
                STREAK,
                p.x + rnd(-4, 4),
                p.y + 1,
                p.z + rnd(-4, 4),
                rnd(-14, 14),
                rnd(4, 22),
                rnd(-14, 14),
                rnd(1, 2),
                rnd(0.2, 0.4),
                0.05,
                24,
                0.2,
                0.03,
              );
          }
        }
      // (the lake it turns in is never still: something goes up out of it by one foot of the wheel or the other every second or so)
      if (d2 < 900 * 900 && due(Wh, 'feet', 0.9, dt)) {
        const sd = Math.random() < 0.5 ? -1 : 1,
          ex = Wh.c.x + Wh.X.x * sd * rnd(20, 95) + Wh.Z.x * rnd(-60, 60),
          ez = Wh.c.z + Wh.X.z * sd * rnd(20, 95) + Wh.Z.z * rnd(-60, 60);
        if (S.land.heightAt(ex, ez) < 0.4 && !S.roadNear(ex, -5, 120, ez, 13)) erupt(st, ex, ez, rnd(0.8, 1.8), rnd(10, 30), 0);
      }
      // (the prop's rim is in its XY plane, and it turns about its Z; +angle carries the top towards −X, so the pour is on the −X side)
      Wh.grp.quaternion.copy(Wh.base).multiply(Q.setFromAxisAngle(UPZ, Wh.a));
      if (!warm && d2 < 1100 * 1100) {
        const near = d2 < 520 * 520 ? 1 : 0.45,
          rim = Wh.w * Wh.Rb; // how fast a bucket is going
        for (let i = 0; i < Wh.n; i++) {
          // where this bucket is: `th` round from the top, the way it is turning
          const th = (Wh.a + (i * 6.2832) / Wh.n) % 6.2832,
            sx = -Math.sin(th),
            cy = Math.cos(th),
            bx = Wh.c.x + Wh.X.x * sx * Wh.Rb,
            by = Wh.c.y + cy * Wh.Rb,
            bz = Wh.c.z + Wh.X.z * sx * Wh.Rb,
            // its velocity: along the rim
            vx = Wh.X.x * -cy * rim,
            vy = -Math.sin(th) * rim,
            vz = Wh.X.z * -cy * rim,
            key = 'b' + i;
          if (th > 0.5 && th < 1.75) {
            // over the top and tipping: it empties, most at first
            const full = 1 - (th - 0.5) / 1.25;
            let n = due(Wh, key, (22 + 46 * full) * near, dt);
            while (n--) {
              const o = rnd(-3.6, 3.6);
              fx.emit(
                n % 3 ? FIRE : CORE,
                PUFF,
                bx + Wh.Z.x * o + rnd(-1, 1),
                by - 1.5,
                bz + Wh.Z.z * o + rnd(-1, 1),
                vx * 0.6 + rnd(-1, 1),
                vy * 0.5 - rnd(0, 4),
                vz * 0.6 + rnd(-1, 1),
                rnd(2.2, 3.4),
                rnd(1.6, 2.6),
                rnd(2.8, 4.6),
                22,
                0.12,
              );
            }
            n = due(Wh, key + 's', 16 * full * near, dt);
            while (n--)
              fx.emit(
                EMBER,
                STREAK,
                bx + Wh.Z.x * rnd(-4, 4),
                by - 1,
                bz + Wh.Z.z * rnd(-4, 4),
                vx * 0.7 + rnd(-4, 4),
                vy * 0.6 + rnd(-2, 5),
                vz * 0.7 + rnd(-4, 4),
                rnd(1.6, 3),
                rnd(0.2, 0.44),
                0.05,
                22,
                0.2,
                0.04,
              );
          } else if (th > 3.5 && th < 5.9) {
            // coming up out of the river, brim full and slopping
            let n = due(Wh, key, 5 * near, dt);
            while (n--)
              fx.emit(
                EMBER,
                STREAK,
                bx + Wh.Z.x * rnd(-4, 4),
                by,
                bz + Wh.Z.z * rnd(-4, 4),
                rnd(-2, 2),
                rnd(-6, 2),
                rnd(-2, 2),
                rnd(1, 2),
                rnd(0.18, 0.36),
                0.05,
                22,
                0.3,
                0.035,
              );
          } else if (th > 2.75 && th < 3.5 && by < 9) {
            // going into the river and through it: it throws the fire up either side of itself
            let n = due(Wh, key, 30 * near, dt);
            while (n--) {
              const o = rnd(-5, 5);
              fx.emit(
                n % 2 ? FIRE : EMBER,
                n % 2 ? PUFF : STREAK,
                bx + Wh.Z.x * o,
                0.8,
                bz + Wh.Z.z * o,
                vx * 0.5 + Wh.Z.x * rnd(-9, 9),
                rnd(8, 24),
                vz * 0.5 + Wh.Z.z * rnd(-9, 9),
                rnd(0.8, 1.6),
                n % 2 ? 2 : 0.24,
                n % 2 ? 4.4 : 0.05,
                24,
                0.4,
                0.035,
              );
            }
          }
        }
        // where what it lets go comes down: the river boils there
        splash(Wh, 'f', fx, dt, Wh.c.x - Wh.X.x * Wh.Rb * 0.93, 0.4, Wh.c.z - Wh.X.z * Wh.Rb * 0.93, 12, 1.6 * near, d2 > 90 * 90);
      }
    }
    // ── the Cauldron erupts ──
    // (The owner, of the place where the three ways jump over one another: "more big explosions as you drive by and do the
    // crisscross jump"; "the explosions thematically should resemble the volcano erupting material, rocks, etc".) Whichever way a
    // car comes at it, when it is three hundred metres off the lake starts to go up: nine eruptions in three and a half seconds,
    // all round the crossing and never under a road, each thrown past the height of the flight, with rock; every third one is
    // the kind that shakes the car.
    if (st.cau && !warm) {
      const C = st.cau,
        d2 = (C.x - cam.x) ** 2 + (C.z - cam.z) ** 2;
      if (C.T < 0) {
        if (!C.done && d2 < 300 * 300) {
          C.T = 0;
          C.n = 0;
          C.done = true;
        }
        if (C.done && d2 > 650 * 650) C.done = false;
      } else {
        C.T += dt;
        while (C.n < 9 && C.T > C.n * 0.4) {
          for (let tries = 0; tries < 10; tries++) {
            const an = rnd(0, 6.283),
              r = rnd(22, 90),
              x = C.x + Math.cos(an) * r,
              z = C.z + Math.sin(an) * r;
            if (S.land.heightAt(x, z) > 0.4 || S.roadNear(x, -5, 130, z, 13)) continue;
            erupt(st, x, z, rnd(2.2, 3.4), C.y + rnd(6, 26), 3);
            if (C.n % 3 === 0) S.booms.push({ x, y: 4, z, size: 1, big: 0.7 });
            break;
          }
          C.n++;
        }
        if (C.T > 5) C.T = -1;
      }
    }
    // ── THE CINDERBACK ──
    // A turtle the size of a hill, of black glass plate over fire, that lives on a rock in the lake beside this road. When no
    // car is near it LIES there, on its plastron, its head down in front of it: a hill of spikes with a crater smoking in it.
    // WHEN A CAR COMES (eight and a half seconds off) it STANDS UP, lava running off its rim; its neck comes out from between
    // its shells and carries its head to the road's edge to look at what is coming, swaying, panting; at two and a half seconds
    // it rears and ROARS (the sound, the shake, and the picture itself coming apart: Game.js `b.roar`) and breathes a river of
    // fire over the road above the cars; it watches each car go by; and it stamps, one leg after another, each stamp a blow
    // felt in the ground. Its tail goes from side to side, the crater on its back erupts, the lake erupts all round its rock,
    // the cracks in the road burn up and smoke, grit jumps off the road's edges. It lies down again when the cars have gone.
    // Nothing of it touches a car or the road. (All of it is drawn by scenery/Deeps.js `_titan` and the `tort…` props.)
    if (st.ti) {
      const W = st.ti,
        pose = globalThis.__titan, // (tools/titan-shot.mjs: `{ e }` holds it as it is with a car that many seconds off)
        d2 = (cam.x - W.c.x) ** 2 + (cam.z - W.c.z) ** 2,
        far = d2 > 2400 * 2400,
        near = d2 < 650 * 650; // (near enough to see what comes up out of the cracks in the road)
      // WHAT IT MINDS. In a race, the player's car (`P`: so that whoever is driving gets the whole of it, wherever they are in
      // the field). WITH THE CAMERA OFF THE CAR (the owner: "turtle should be reacting to cars not my free movement camera when
      // in free roam"), every car in the race: whichever will be at it soonest, then the one after, for as long as they keep
      // coming (`S.watchCars`, which Game.js sets to the race while the free camera is up). Never the camera.
      let toT = P.ahead(W.u),
        eta = P.eta(W.u);
      W.tg.copy(cam);
      if (S.watchCars) {
        const n = S.track.count,
          ds = S.track.ds;
        let best = 1e9,
          bu = -1;
        const mind = (u, v) => {
          let d = (((W.u - u) % n) + n) % n;
          if (d > n / 2) d -= n;
          const t = (d * ds) / Math.max(28, v);
          if (d > -10 && t < best) {
            best = t;
            toT = d;
            bu = u;
          }
        };
        toT = -1;
        mind(S.watchCars.player.u, S.watchCars.player.speed);
        for (const r of S.watchCars.rivals) if (!r.finished) mind(r.u, r.v);
        eta = best;
        if (bu >= 0) {
          const f = S.frame(Math.round(((bu % n) + n) % n));
          W.tg.set(f.p.x, f.p.y + 1, f.p.z);
        }
      }
      const coming = pose ? true : toT > 0 && toT < 1700,
        e = pose ? pose.e : coming ? eta : 99,
        want = e < 8.5 ? 1 : 0;
      W.grp.visible = W.body.visible = W.head.visible = W.jaw.visible = !far;
      W.rise += (want - W.rise) * Math.min(1, dt * (want ? 0.85 : 0.22));
      W.t += dt;
      // (it roars for a car, and again as that car goes under it; then not again for forty-five seconds, however many more
      //  come by. The owner: "turtle may roar too rapidly when many cars go by, twice in a short time is fine, but we don't
      //  want it to sound too repetitive". A lap is two minutes: whoever is racing hears it every time round.)
      if (e > 20 && W.t - (W.roarT || -99) > 45) W.roared = W.passed = false;
      // the ground: most as its head comes over
      {
        const q = coming ? Math.max(0, 1 - Math.abs(e - 2.2) / 6.5) : W.rise * 0.5;
        W.q += (q - W.q) * Math.min(1, dt * 4);
        if (W.cracks) W.cracks.material.color.setScalar(0.55 + 1.3 * W.q);
      }
      if (!far) {
        const up = smooth(W.rise),
          t = W.t,
          Z = W.SZ,
          at = W.at,
          L = W.L,
          bez = W.bez,
          joint = W.joint,
          // `belly`: the height of the rim of its shell. Lying, the studs under its plastron are on the rock (they are 13.4 under
          // the rim); standing, eight more: a turtle's legs, not stilts
          belly = W.yI + (13.4 + 8 * up + Math.sin(t * 0.8) * 0.5 * up) * Z + (W.rise < 0.98 && want ? Math.sin(t * 23) * 0.35 * (1 - up) : 0);
        W.belly = belly;
        // (It LIES on its rock, on its plastron, legs short under it and head down in front of it: a hill of spikes. And it STANDS.)
        // Its weight goes off whichever foot is in the air: the shell rolls and pitches away from it.
        // IT RISES, IT SHAKES, IT ROARS (the owner: "could he shake his shell and lava flies off, as we approach, so you see him
        // there .. rise up, shake, roar .. and the whole time there is lava explosions all over, intensity goes up during the
        // roar"). `shake`: once it is up, from six and a half seconds off to four, it shakes itself as a wet dog does: the shell
        // thrown from side to side twice a second, its head and its tail after it, and the lava on it flung off in sheets, to
        // one side and then the other. `W.fury`: how hard the lake is going off round it: up for the roar and until the car is by.
        const shake = coming && up > 0.6 ? smooth((6.5 - e) / 0.5) * (1 - smooth((4.4 - e) / 0.6)) : 0,
          swing = Math.sin(W.shk) * shake; // (where in the swing it is; its speed is the cosine)
        if (shake > 0) W.shk += dt * 11.5;
        else W.shk = 0;
        W.fury += ((coming && e < 3.2 ? 1 : 0) - W.fury) * Math.min(1, dt * (coming && e < 3.2 ? 3 : 0.8));
        // (LYING STILL, it is not posed again: every part of it is where the last frame put it. A lap is two minutes and it is up
        //  for fifteen seconds of them.)
        if (!W.placed || up > 0.0005 || want) {
          W.placed = true;
          let roll = 0,
            pitch = 0;
          for (let i = 0; i < 4; i++) {
            roll += (i % 2 ? -1 : 1) * W.lift[i];
            pitch += (i < 2 ? 1 : -1) * W.lift[i];
          }
          // (the owner: "the turtle could use some more emissive light on them while he is sitting on approach, a bit too dark":
          //  lying, the fire in it shows through it half as bright again, and comes and goes as it breathes; and its crater spits)
          if (S.beastGlow) S.beastGlow.value = 1 + (1 - up) * (0.75 + 0.3 * Math.sin(t * 1.3));
          if (up < 0.15 && due(W, 'idle', 0.45, dt)) erupt(st, W.c.x, W.c.z, 0.9, 16, 0, 0, belly + 25 * Z);
          W.body.position.set(W.c.x, belly - 14 * Z, W.c.z); // (its rim is drawn fourteen over its origin)
          W.body.scale.setScalar(Z);
          W.body.rotation.set(
            Math.sin(t * 0.6) * 0.012 * up + pitch * 0.004,
            W.yaw + Math.sin(W.shk - 0.9) * 0.05 * shake,
            Math.sin(t * 0.71) * 0.014 * up + roll * 0.005 + swing * 0.16,
          );
          // legs: soles on the rock, hips in its body; they stamp in turn when it is up
          for (let i = 0; i < 4; i++) {
            const lx = (i % 2 ? 1 : -1) * 25,
              lz = (i < 2 ? 1 : -1) * 27,
              ph = Math.sin(t * 1.7 + i * 1.571 + (i > 1 ? 0.6 : 0)),
              lift = Math.pow(Math.max(0, ph), 3) * 3.4 * up;
            at(W.p, lx * Z, W.yI + lift * Z, lz * Z);
            // (splayed: the front feet out and forward, the hind feet back; a turtle's leg: a fifth of its shell through)
            W.M.compose(
              W.p,
              W.legQ.setFromAxisAngle(UP, W.yaw + (i % 2 ? 1 : -1) * (i < 2 ? 0.5 : 2.4)),
              W.legS.set(0.72 * Z, Math.max(0.12 * Z, (belly - 2.5 * Z - W.yI - lift * Z) / 17), 0.72 * Z),
            );
            W.legs.setMatrixAt(i, W.M);
            if (W.legFire) W.legFire.setMatrixAt(i, W.M);
            if (up > 0.7 && W.lift[i] > 0.5 && lift <= 0.5) {
              S.booms.push({ x: W.c.x, y: W.yI + 4, z: W.c.z, quake: 0.95 });
              S.booms.push({ x: W.p.x, y: W.p.y, z: W.p.z, size: 1 });
              // a stamp on rock: stone and sparks from under the foot, and the lake jumps at the shore beyond it
              for (let j = 0; j < 36; j++) {
                const an = rnd(0, 6.283);
                fx.emit(
                  EMBER,
                  STREAK,
                  W.p.x + Math.cos(an) * 13,
                  W.p.y + 0.5,
                  W.p.z + Math.sin(an) * 13,
                  Math.cos(an) * rnd(8, 24),
                  rnd(6, 22),
                  Math.sin(an) * rnd(8, 24),
                  rnd(0.7, 1.5),
                  rnd(0.2, 0.4),
                  0.05,
                  22,
                  0.3,
                  0.03,
                );
              }
              lob({ p: W.p.clone(), hh: 0.7 });
              at(W.k, lx * 3.3 * Z, 0, lz * 3.6 * Z);
              if (S.land.heightAt(W.k.x, W.k.z) < 0.4 && !S.roadNear(W.k.x, -5, 120, W.k.z, 13)) bigSplash(st, fx, W.k.x, W.k.z, 1.6, null, W.yI + 10);
            }
            W.lift[i] = lift;
          }
          // THE NECK AND THE HEAD. Its neck comes out from between its two shells, under the arch at the front of the rim, level
          // at first and then up: a turtle's, a quarter of the length of its shell. Lying, its head is down in front of it; up,
          // it is out over the road's edge, swaying; and it rears for the roar. It LOOKS AT THE CAR, and turns to follow it as a
          // heavy thing does, not at once.
          const rear = coming ? smooth((3.6 - e) / 0.8) * (1 - smooth((1.5 - e) / 0.9)) : 0;
          L(0, -7, 33);
          W.a.copy(W.p);
          L(
            Math.sin(t * 0.63) * 6 + Math.sin(W.shk + 0.7) * 8 * shake,
            1.5 + Math.sin(t * 0.9) * 2.5 + rear * 11 - 3 * shake,
            60 + Math.sin(t * 0.47) * 2 - rear * 5,
          );
          W.b.copy(W.p);
          L(0, -7.5, 40);
          W.hp.copy(W.p).lerp(W.b, up * up);
          W.c2.copy(W.a).lerp(W.hp, 0.6);
          W.c2.y = W.a.y + (up + rear * 4) * Z;
          // (six joints; it breathes: a swelling goes along them)
          for (let i = 0; i < NECK; i++) {
            bez(W.p, i / NECK);
            bez(W.b, (i + 1) / NECK);
            joint(i, W.p, W.b, (1.95 - i * 0.03) * (1 + 0.035 * Math.sin(t * 2.1 - i * 0.9)));
          }
          W.vz.set(W.tg.x - W.hp.x, (W.tg.y - W.hp.y) * 0.6 + rear * 40, W.tg.z - W.hp.z).normalize(); // (at what it minds: see above)
          if (shake > 0) W.vz.addScaledVector(W.X, Math.sin(W.shk + 1.2) * 0.7 * shake).normalize(); // (its head goes with the shake, a little after the shell)
          // (WITH NOTHING COMING it looks where its neck points, and it never looks back ALONG its neck at all. The owner:
          //  "whenever the turtle goes back into a rest state after looking at cars he faces his head through his neck
          //  awkwardly until fully at rest": it was still looking at the car that had gone, which was behind it by then.)
          W.k.copy(W.hp).sub(W.a).setY(0).normalize();
          if (!coming || up < 0.2)
            W.vz
              .set(W.k.x, -0.1, W.k.z)
              .lerp(W.b.set(W.F.x, -0.1, W.F.z), 0.5)
              .normalize();
          else {
            const d = W.vz.x * W.k.x + W.vz.z * W.k.z;
            if (d < 0.25) W.vz.addScaledVector(W.k, (0.25 - d) * 1.4).normalize();
          }
          W.look.lerp(W.vz, Math.min(1, dt * (3.2 + 9 * shake))).normalize();
          W.vz.copy(W.look);
          W.k.crossVectors(UP, W.vz);
          if (W.k.lengthSq() > 0.01) W.vx.copy(W.k).normalize();
          W.vy.crossVectors(W.vz, W.vx).normalize();
          W.head.quaternion.setFromRotationMatrix(W.M.makeBasis(W.vx, W.vy, W.vz));
          W.head.scale.setScalar(Z);
          W.head.position.copy(W.hp).addScaledVector(W.vy, -10 * Z); // (its head is drawn ten over its origin)
          // its jaw: shut when it lies, a little open when it is up (it pants, slowly), wide for the roar and while it breathes fire
          {
            const breathing = W.roared && coming && e < 2.6 && e > -0.4 ? 1 : 0,
              gape = up * (0.12 + 0.06 * Math.sin(t * 1.9)) + Math.max(rear, breathing) * 0.62;
            W.gape += (gape - W.gape) * Math.min(1, dt * 7);
            W.jaw.quaternion.copy(W.head.quaternion).multiply(Q.setFromAxisAngle(W.k.set(1, 0, 0), W.gape));
            W.jaw.position
              .copy(W.head.position)
              .addScaledVector(W.vy, 5.4 * Z)
              .addScaledVector(W.vz, Z) // (the hinge)
              .addScaledVector(W.k.set(0, 1, 0).applyQuaternion(W.jaw.quaternion), -10 * Z); // (and it too is drawn ten over its origin)
            W.jaw.scale.setScalar(Z);
          }
          // the tail: five joints, short and thick, tapering, drooping, going from side to side
          L(0, -7, -31);
          W.a.copy(W.p);
          for (let j = 0; j < W.N - NECK; j++) {
            L(
              Math.sin(t * 1.25 - (j + 1) * 0.6) * (j + 1) * 1.4 * (0.3 + up) + Math.sin(W.shk - 1.4 - j * 0.5) * (j + 1) * 3 * shake,
              -7 - (j + 1) * 1.3,
              -31 - (j + 1) * 5.2,
            );
            W.b.copy(W.p);
            joint(NECK + j, W.a, W.b, 1.9 - j * 0.3);
            W.a.copy(W.b);
          }
          W.joints.instanceMatrix.needsUpdate = W.legs.instanceMatrix.needsUpdate = true;
          if (W.fire) W.fire.instanceMatrix.needsUpdate = true;
          if (W.legFire) W.legFire.instanceMatrix.needsUpdate = true;
        }
        // what the shake throws off it: lava in sheets off whichever side the shell is going to, from all over its back; sparks
        // through it; stones; and where it comes down in the lake, the lake jumps
        if (shake > 0.05) {
          const way = Math.cos(W.shk),
            sd = way < 0 ? -1 : 1,
            hard = Math.abs(way) * shake;
          // (The owner: "when he shakes, the debris he tosses off is too much and it obscures seeing him, could we do less
          //  particles, but more varied sizes and some much larger". A quarter of what it was. Four in five are spatter, half
          //  a metre to two; one in six is a gob, three to six; one in twenty-five is a SLAB of it, eight to fourteen metres,
          //  that goes slower and lower and lasts longer. Sparks with it, a few.)
          let n = due(W, 'fling', 150 * hard, dt);
          while (n--) {
            const th = rnd(0, 6.283),
              ph = rnd(0.25, 1.5),
              sx = Math.sin(ph) * Math.cos(th),
              sy = Math.cos(ph),
              sz = Math.sin(ph) * Math.sin(th),
              u = Math.random(),
              big = u < 0.04 ? 2 : u < 0.2 ? 1 : 0,
              size = big === 2 ? rnd(8, 14) : big ? rnd(3, 6) : rnd(0.5, 2),
              slow = big === 2 ? 0.55 : big ? 0.8 : 1,
              out = (sd * rnd(22, 62) * (0.55 + 0.45 * sy) + sx * rnd(2, 12)) * slow,
              fwd = (sz * rnd(4, 16) + rnd(-5, 5)) * slow,
              vy = rnd(10, 38) * (0.45 + sy) * slow;
            at(W.p, 35 * sx * Z, belly + (2 + 25 * sy) * Z, 45 * sz * Z);
            if (big || n % 4)
              fx.emit(
                CORE,
                PUFF,
                W.p.x,
                W.p.y,
                W.p.z,
                W.X.x * out + W.F.x * fwd,
                vy,
                W.X.z * out + W.F.z * fwd,
                rnd(1.8, 3.2) * (1 + 0.35 * big),
                size,
                size * rnd(0.3, 0.5),
                G_MAG,
                0.05,
              );
            else
              fx.emit(
                EMBER,
                STREAK,
                W.p.x,
                W.p.y,
                W.p.z,
                W.X.x * out * 1.3 + W.F.x * fwd,
                vy * 1.2,
                W.X.z * out * 1.3 + W.F.z * fwd,
                rnd(1.2, 2.4),
                rnd(0.4, 0.9),
                0.1,
                G_MAG,
                0.05,
                0.03,
              );
          }
          if (due(W, 'flrock', 5 * shake, dt)) {
            at(W.p, sd * 30 * Z, belly + 8 * Z, rnd(-30, 30) * Z);
            lob({ p: W.p.clone(), hh: 1.4 });
          }
          if (due(W, 'flsplash', 4 * shake, dt)) {
            at(W.k, sd * rnd(62, 100) * Z, 0, rnd(-70, 70) * Z);
            if (S.land.heightAt(W.k.x, W.k.z) < 0.4 && !S.roadNear(W.k.x, -5, 120, W.k.z, 13)) bigSplash(st, fx, W.k.x, W.k.z, rnd(0.8, 1.5), null, W.yI + 8);
          }
          if (due(W, 'flquake', 3.5, dt)) S.booms.push({ x: W.c.x, y: W.yI + 4, z: W.c.z, quake: 0.5 * shake });
        }
        // THE LAKE ERUPTS ALL ROUND IT while it is up (the owner: "have lava erupting all around the turtle too"): somewhere on a
        // ring outside its rock, about twice a second, each of its own kind and size, thrown past the height of its back
        {
          // (the whole time; and four times as much, and bigger, from the roar until the car is by)
          let n = due(W, 'ring', (2.4 + 7 * W.fury) * up, dt);
          while (n--) {
            const an = rnd(0, 6.283),
              rr = rnd(1.5, 2.1 + 0.9 * W.fury) * Z;
            at(W.k, Math.cos(an) * 50 * rr, 0, Math.sin(an) * 60 * rr);
            if (S.land.heightAt(W.k.x, W.k.z) < 0.4 && !S.roadNear(W.k.x, -5, 120, W.k.z, 13))
              erupt(st, W.k.x, W.k.z, rnd(1.3, 2.6) * (1 + 0.5 * W.fury), W.yI + rnd(12, 40) * (1 + 0.6 * W.fury), 1);
          }
        }
        // SMOKE AND LAVA UP OUT OF THE CRACKS IN THE ROAD (the owner: "lava and smoke coming up the cracks"). On the road itself:
        // spits of lava that go up a metre and fall back, and wisps of smoke that never get as high as a driver's eyes (a puff
        // of smoke driven through is a grey frame). Where a crack runs out under the kerb: a column of it, as tall as it
        // likes. More of all of it while the ground is shaking. Nothing a car can feel.
        if (W.vents.length && near) {
          let k = due(W, 'vent', 22 + 80 * W.q, dt);
          while (k--) {
            const i = Math.floor(Math.random() * (W.vents.length / 3)) * 3,
              x = W.vents[i],
              y = W.vents[i + 1],
              z = W.vents[i + 2];
            if (k % 3 === 0) fx.emit(FIRE, PUFF, x, y, z, rnd(-0.3, 0.3), rnd(0.4, 0.8), rnd(-0.3, 0.3), rnd(0.5, 0.75), 0.2, rnd(0.45, 0.6), 0, 0.5);
            else fx.emit(CORE, PUFF, x, y, z, rnd(-1.2, 1.2), rnd(2.5, 5.5) * (1 + 0.6 * W.q), rnd(-1.2, 1.2), rnd(0.35, 0.7), rnd(0.14, 0.26), 0.05, 16, 0.2);
          }
        }
        if (W.kerbs.length && near) {
          let k = due(W, 'kerb', 9 + 30 * W.q, dt);
          while (k--) {
            const i = Math.floor(Math.random() * (W.kerbs.length / 3)) * 3;
            fx.emit(
              FIRE,
              PUFF,
              W.kerbs[i],
              W.kerbs[i + 1],
              W.kerbs[i + 2],
              rnd(-0.7, 0.7),
              rnd(3, 6),
              rnd(-0.7, 0.7),
              rnd(1.6, 2.6),
              0.5,
              rnd(2, 3.4),
              -1.2,
              0.5,
            );
          }
        }
        // lava runs off its rim while it is coming up or going down
        {
          let n = due(W, 'run', 120 * Math.min(1, Math.abs(want - W.rise) * 2.2), dt);
          while (n--) {
            const th = rnd(0, 6.283);
            at(W.p, Math.cos(th) * 35 * Z, belly - Z, Math.sin(th) * 45 * Z);
            fx.emit(n % 3 ? CORE : FIRE, PUFF, W.p.x, W.p.y, W.p.z, rnd(-2, 2), rnd(-2, 4), rnd(-2, 2), rnd(0.9, 1.6), rnd(0.8, 1.6), rnd(0.4, 0.8), 22, 0.05);
          }
        }
        // the crater on its back
        if (up > 0.15 && due(W, 'crater', 0.4, dt)) erupt(st, W.c.x, W.c.z, 1.5, 30, 2, Math.random() < 0.6 ? 0 : 3, belly + 25 * Z);
        // THE ROAR, once each time a car comes: the big sound and the shake, and then its breath, over the road above the cars
        if (coming && e < 2.6 && !W.roared && up > 0.6) {
          W.roared = true;
          W.roarT = W.t;
          S.booms.push({ x: W.hp.x, y: W.hp.y, z: W.hp.z, size: 1, roar: 1 });
          S.booms.push({ x: W.c.x, y: W.yI + 4, z: W.c.z, quake: 1 });
        }
        // and again as the car goes by under its head (the owner: "he roars as you near and pass")
        if (W.roared && !W.passed && coming && e < 0.55) {
          W.passed = true;
          S.booms.push({ x: W.hp.x, y: W.hp.y, z: W.hp.z, size: 1, roar: 0.75 });
        }
        if (W.roared && coming && e < 2.6 && e > -0.4) {
          let n = due(W, 'breath', 190, dt);
          while (n--)
            fx.emit(
              n % 3 ? CORE : FIRE,
              PUFF,
              W.hp.x + W.vz.x * 13 * W.SZ,
              W.hp.y - 4 * W.SZ,
              W.hp.z + W.vz.z * 13 * W.SZ,
              W.vz.x * rnd(30, 52) + rnd(-5, 5),
              10 + rnd(0, 16),
              W.vz.z * rnd(30, 52) + rnd(-5, 5),
              rnd(0.8, 1.5),
              rnd(1, 2),
              rnd(2.5, 5),
              14,
              0.2,
            );
        }
        // the ground shaking, and what it shakes loose
        if (W.q > 0.05) {
          if (due(W, 'quake', 3.2, dt)) S.booms.push({ x: W.c.x, y: W.yI + 4, z: W.c.z, quake: W.q });
          let k = due(W, 'grit', 70 * W.q, dt);
          while (k--) {
            const f = S.frame(Math.round(W.u0 + (W.u1 - W.u0) * Math.random())),
              lat = (Math.random() < 0.5 ? -1 : 1) * (f.hw + rnd(-1.5, 1.5));
            fx.emit(
              k % 3 ? EMBER : FIRE,
              k % 3 ? STREAK : PUFF,
              f.p.x + f.r.x * lat,
              f.p.y + 0.3,
              f.p.z + f.r.z * lat,
              rnd(-3, 3),
              rnd(5, 15),
              rnd(-3, 3),
              rnd(0.5, 1.1),
              k % 3 ? 0.16 : 0.9,
              k % 3 ? 0.05 : 2.2,
              k % 3 ? 20 : -2,
              0.6,
              0.03,
            );
          }
        }
      }
    }
    // ── WHAT LIGHTS THE LAND AND THE PROPS: ten lamps at most (render/Lava.js `heatGlow`, `spots`). The organisers' lights
    // (scenery `_floods`): the four that shine nearest the eye; they fade in from 740 m, so none is seen to come on. And the
    // crystals on the roofs (`_crystalLights`): the six nearest within 260 m, each turned down as it comes to be the
    // seventh nearest, so that the one that drops out is already dark when it does. ──
    if (S.spotU && ((S.spots && S.spots.length) || (S.lamps && S.lamps.length))) {
      const U = S.spotU,
        pick = st.spotPick || (st.spotPick = []),
        near = st.lampPick || (st.lampPick = []);
      pick.length = near.length = 0;
      for (const s of S.spots || []) {
        s.d2 = (cam.x - s.tx) ** 2 + (cam.z - s.tz) ** 2;
        if (s.d2 > 740 * 740) continue;
        let i = pick.length;
        pick.push(s);
        while (i > 0 && pick[i - 1].d2 > s.d2) {
          pick[i] = pick[i - 1];
          i--;
        }
        pick[i] = s;
        if (pick.length > 4) pick.length = 4;
      }
      for (const s of S.lamps || []) {
        s.d2 = (cam.x - s.px) ** 2 + (cam.y - s.py) ** 2 + (cam.z - s.pz) ** 2;
        if (s.d2 > 260 * 260) continue;
        let i = near.length;
        near.push(s);
        while (i > 0 && near[i - 1].d2 > s.d2) {
          near[i] = near[i - 1];
          i--;
        }
        near[i] = s;
        if (near.length > 7) near.length = 7;
      }
      let n = 0;
      for (const s of pick) {
        const k = 1 - smooth((Math.sqrt(s.d2) - 520) / 220);
        U.uSpotP.value[n].set(s.px, s.py, s.pz, s.range);
        U.uSpotD.value[n].set(s.dx, s.dy, s.dz, s.cos);
        U.uSpotC.value[n++].set(s.r * k, s.g * k, s.b * k);
      }
      const edge = near.length > 6 ? Math.sqrt(near[6].d2) : 260;
      for (let i = 0; i < Math.min(6, near.length); i++) {
        const s = near[i],
          k = Math.min(1, Math.max(0, (edge - Math.sqrt(s.d2)) / (0.6 * edge)));
        U.uSpotP.value[n].set(s.px, s.py, s.pz, s.range);
        U.uSpotD.value[n].set(0, -1, 0, -1);
        U.uSpotC.value[n++].set(s.r * k, s.g * k, s.b * k);
      }
      U.uSpotN.value = n; // (the land's and the props' shaders go through this many and no more)
    }
    // ── FIRE THAT IS FIRE (the owner, of flames drawn as cones of light: "you must make fire look like fire, small embers,
    // smoke, flickering, particles, you cannot just do a cone"). Every bowl the scenery has put a fire in (`S.fires`: the
    // gate's, the stands', the posts', the towers') burns here, while it is within 340 m of the eye: tongues of flame that
    // leap and are gone in half a second, white at the root; slower ones that redden and go to smoke as they rise; sparks. ──
    if (S.fires && S.fires.length) {
      const F = S.fires,
        near = st.nearFires || (st.nearFires = []);
      near.length = 0;
      for (let i = 0; i < F.length; i += 4)
        if ((cam.x - F[i]) ** 2 + (cam.y - F[i + 1]) ** 2 + (cam.z - F[i + 2]) ** 2 < 340 * 340) {
          near.push(i);
          if (F[i + 3] > 0.8) near.push(i, i, i); // (a big fire is four fires' worth of flame)
        }
      let n = near.length ? due(st, 'fires', Math.min(1600, 36 * near.length), dt) : 0;
      while (n--) {
        const i = near[Math.floor(Math.random() * near.length)],
          s = F[i + 3] * 1.8,
          x = F[i] + rnd(-0.55, 0.55) * s,
          y = F[i + 1],
          z = F[i + 2] + rnd(-0.55, 0.55) * s,
          r = n % 8;
        if (r < 4)
          fx.emit(
            CORE,
            PUFF,
            x,
            y + rnd(0, 0.3) * s,
            z,
            rnd(-0.4, 0.4) * s,
            rnd(2.2, 4.6) * s,
            rnd(-0.4, 0.4) * s,
            rnd(0.32, 0.6),
            rnd(0.8, 1.3) * s,
            0.15 * s,
            -3,
            0.6,
          );
        else if (r < 7)
          fx.emit(
            FIRE,
            PUFF,
            x,
            y + rnd(0.2, 0.8) * s,
            z,
            rnd(-0.5, 0.5) * s,
            rnd(2.6, 5.2) * s,
            rnd(-0.5, 0.5) * s,
            rnd(0.6, 1.15),
            rnd(0.9, 1.5) * s,
            rnd(0.5, 0.9) * s,
            -2,
            0.5,
          );
        else fx.emit(EMBER, STREAK, x, y + 0.5 * s, z, rnd(-1.5, 1.5), rnd(3, 8), rnd(-1.5, 1.5), rnd(0.8, 1.7), rnd(0.07, 0.13), 0.03, -1.5, 0.7, 0.03);
      }
    }
    // ── the volcano on the Trident's island: its crater spits and smokes while anybody can see it ──
    if (S.volcano) {
      const V = S.volcano;
      if ((cam.x - V.x) ** 2 + (cam.z - V.z) ** 2 < 1300 * 1300) {
        if (due(st, 'volc', 0.6, dt))
          erupt(st, V.x + rnd(-5, 5), V.z + rnd(-5, 5), rnd(0.9, 1.8), rnd(16, 44), Math.random() < 0.3 ? 1 : 0, Math.random() < 0.6 ? 0 : 3, V.y);
        let n = due(V, 'smoke', 7, dt);
        while (n--) {
          const a = rnd(0, 6.283),
            r = rnd(0, V.r * 0.8);
          fx.emit(
            FIRE,
            PUFF,
            V.x + Math.cos(a) * r,
            V.y + 1,
            V.z + Math.sin(a) * r,
            rnd(-1.5, 1.5),
            rnd(5, 11),
            rnd(-1.5, 1.5),
            rnd(2.2, 4),
            rnd(3, 5),
            rnd(9, 15),
            -2.5,
            0.6,
          );
        }
        n = due(V, 'spit', 16, dt);
        while (n--) {
          const a = rnd(0, 6.283),
            r = rnd(0, V.r * 0.9),
            sp = rnd(2, 9);
          fx.emit(
            n % 3 ? CORE : EMBER,
            n % 3 ? PUFF : STREAK,
            V.x + Math.cos(a) * r,
            V.y + 0.5,
            V.z + Math.sin(a) * r,
            Math.cos(a) * sp,
            rnd(8, 24),
            Math.sin(a) * sp,
            rnd(1, 2),
            n % 3 ? rnd(0.8, 1.6) : 0.2,
            n % 3 ? 0.5 : 0.05,
            G_MAG,
            0.05,
            0.035,
          );
        }
      }
    }
    // ── the lake is not still: now and then, somewhere ahead and off to one side, it heaves and bursts ──
    {
      let nb = due(st, 'burp', 1.1, dt);
      const T = S.track;
      while (nb--) {
        const f = S.frame(T._ix(Math.round(T.count - P.ahead(0) + rnd(30, 130)))),
          d = (f.hw + rnd(10, 55)) * (Math.random() < 0.5 ? -1 : 1),
          x = f.p.x + f.r.x * d,
          z = f.p.z + f.r.z * d;
        // (not in the market: its streets are a road eighty metres wide that `roadNear` knows as eleven, and the lake is under it)
        if (st.baz && f.u > st.baz.u0 - 90 && f.u < st.baz.u1 + 90) continue;
        if (S.land.heightAt(x, z) < 0.4 && !S.roadNear(x, -5, 90, z, 12)) bigSplash(st, fx, x, z, rnd(0.6, 1.8), S, f.p.y + rnd(4, 16));
      }
    }
    erupting(st, fx, dt, lob);
    // ── where every fall lands ──
    for (const f of st.feet) {
      const d2 = (f.x - cam.x) ** 2 + (f.z - cam.z) ** 2;
      if (d2 > 300 * 300) continue;
      splash(f, 's', fx, dt, f.x, f.y, f.z, f.w, (d2 < 150 * 150 ? 1 : 0.5) * Math.min(1.6, f.w / 9), d2 > 55 * 55);
      if (due(f, 'wv', 0.45, dt)) wave(st, f.x + rnd(-3, 3), f.z + rnd(-3, 3), 0.5 + Math.min(0.8, f.w / 20));
    }
  },
};
