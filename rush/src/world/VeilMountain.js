// THE VEIL'S MOUNTAIN (Jade Rapids).
// The Veil used to come off the top of a slab: a wall of grey boxes 130 m high and 12 m thick standing by itself in the
// valley, with nothing behind it and nothing above it for the water to come from. From across the map it was a castle wall.
// Now it is the face of a mountain, and the mountain is the land:
//   - a ridge a kilometre and a half long down the west side of the gorge, highest (250 m) behind the Veil, falling away south
//     into the hills and running north-west over a saddle into the foot of the great escarpment that Skyfall climbs. It is
//     terrain (`lift`, below), the same benched rock and jungle as that escarpment, so the trees, the colour and the strata
//     are the country's own;
//   - its east face comes down in three risers and two benches to a shelf forty metres deep, 40 m above the road, and on the
//     shelf lies a pool. Three cascades come down gullies in the risers into the pool, and the pool brims over its whole
//     length: that is the Veil. There is water up there, and you can see where it comes from;
//   - the last forty metres, from the lip of the pool down past the road into the river, are a cliff too steep and too close
//     to the road for a 13 m grid of land: that is built here, bed by bed, ledged and jointed, mossed on the ledges, hung with
//     vines, and it runs on past both ends of the wall ride, swinging back from the river and coming down into the valley floor.
// Everything is laid out in the wall's own coordinates: s metres along it from where the wall ride starts, d metres into the
// rock behind the plane of the road, and e = d − df(s) metres behind the cliff's own face.
import { PX } from '../core/Px.js';
import { normalsSteps } from './NormalsSteps.js';
import { spent, slots } from '../core/Slice.js';
import { Vector3, BufferAttribute, BufferGeometry, Mesh } from 'three';
import { fbm3, ridged3, smoothstep, lerp, makeRng } from '../core/math.js';
import { DoubleSide, NormalBlending, Points, ShaderMaterial } from 'three';
import { fallMaterial, waterMaterial, waterEnv, plungeMaterial, shoreMaterial, bakedWater } from '../render/Water.js';
import { Sparks } from '../render/Particles.js';

const SL = slots(24); // (one count for each loop below that asks whether its time is up: core/Slice.js)

const UP = new Vector3(0, 1, 0);
const LAKEW = 20.5; // how far the river's own strip of water goes in under the near bank
const lin = (c) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255].map((v) => v ** 2.2);
const hash = (v) => {
  const x = Math.sin(v * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// the ridge: [s, how far behind the wall its crest is, how high the crest is (for a road at y = 36)]
const SPINE = [
  [-490, 120, 0],
  [-340, 155, 58],
  [-160, 200, 168],
  [20, 236, 262],
  [200, 252, 304],
  [380, 256, 250],
  [560, 285, 200],
  [740, 335, 182],
  [900, 392, 215],
  [1040, 430, 250],
  [1200, 470, 250],
];
// the three gullies the cascades come down: [s, half the width of the water, how far up the face it starts (0 the shelf, 1 the crest)]
// the horns of rock in the rim that part the Veil: [s, width, how high it stands over the water]
const ISLES = [
  [58, 9, 3.4],
  [128, 16, 5.2],
  [215, 7, 2.8],
  [262, 12, 4.4],
];
export const GULLY = [
  [64, 4.6, 0.6],
  [171, 7, 0.62],
  [262, 4.2, 0.41],
];
const STRATUM = 7.5,
  ROWS = [0, 0.2, 0.7, 0.93]; // a bed of rock, and where up it the face is sampled: its foot, its wall, under its ledge, the lip of the ledge

export function veilShape(S0) {
  const f = S0.feature('Veil Wall'),
    f0 = S0.frame(f.u0),
    f1 = S0.frame(f.u1);
  const T = new Vector3(f0.t.x, 0, f0.t.z).normalize(),
    N = new Vector3(f0.n.x, 0, f0.n.z).normalize(),
    O = f0.p.clone();
  const Lw = (f1.p.x - O.x) * T.x + (f1.p.z - O.z) * T.z,
    roadY = O.y,
    hw = f0.hw,
    TOP = roadY + 40,
    FLOOR = roadY - 11,
    DY = roadY - 36;
  // How far behind the plane of the wall the cliff's face stands. On the wall ride, three metres: the road is bolted to it. Where
  // the road is still rolling up on to the wall its high kerb is further back than that, and the face is behind the kerb.
  const S_LO = -150,
    S_HI = Lw + 150,
    TS = 2,
    END = hw + 2.8,
    n = Math.round((S_HI - S_LO) / TS) + 1;
  let tab = new Float32Array(n).fill(-1);
  for (let u = f.u0 - 90; u <= f.u1 + 90; u++) {
    const q = S0.frame(u);
    if (!(q.flags & 1)) continue;
    const s = (q.p.x - O.x) * T.x + (q.p.z - O.z) * T.z,
      i = Math.round((s - S_LO) / TS);
    if (i < 0 || i >= n) continue;
    let far = -1e9;
    for (const a of [-q.hw, q.hw]) far = Math.max(far, -((q.p.x + q.r.x * a - O.x) * N.x + (q.p.z + q.r.z * a - O.z) * N.z));
    tab[i] = Math.max(tab[i], u >= f.u0 && u <= f.u1 ? 3 : Math.max(3, far + 2.8));
  }
  for (let i = 0; i < n; i++) if (tab[i] < 0) tab[i] = i && tab[i - 1] > 0 && i < n - 1 && tab[i + 1] > 0 ? Math.max(tab[i - 1], tab[i + 1]) : END;
  {
    const d = tab.slice();
    for (let i = 0; i < n; i++) for (let k = -3; k <= 3; k++) d[i] = Math.max(d[i], tab[clamp(i + k, 0, n - 1)]);
    tab = d;
  }
  const blur = () => {
    const d = tab.slice();
    for (let i = 0; i < n; i++) {
      let a = 0;
      for (let k = -2; k <= 2; k++) a += tab[clamp(i + k, 0, n - 1)];
      d[i] = Math.max(3, a / 5);
    }
    tab = d;
  };
  blur();
  blur();
  for (let i = 0; i < n; i++) {
    const s = S_LO + i * TS;
    if (s >= 0 && s <= Lw) tab[i] = 3;
  }
  blur();
  const df = (s) => {
    if (s <= S_LO || s >= S_HI) {
      const out = s <= S_LO ? S_LO - s : s - S_HI;
      return END + Math.min(out * 0.3, 110) + (fbm3(s * 0.011, 3.1, 0.4, 2) - 0.5) * 24 * smoothstep(out / 120);
    }
    const x = (s - S_LO) / TS,
      i = Math.floor(x),
      k = x - i;
    return tab[i] * (1 - k) + tab[Math.min(n - 1, i + 1)] * k;
  };
  const cliffK = (s) => smoothstep((s + 250) / 170) * smoothstep((Lw + 310 - s) / 230); // how much of a cliff there is: all of it behind the wall, none 250 m south and 310 m north of it
  const wallK = (s) => smoothstep((s + 110) / 40) * smoothstep((Lw + 110 - s) / 40); // where the road is on, or rolling on to, the face
  const poolK = (s) => smoothstep((s + 34) / 60) * smoothstep((Lw + 34 - s) / 60); // where the shelf is deep enough to hold the pool
  const endsK = (s) => smoothstep((s + 8) / 10) * smoothstep((Lw + 8 - s) / 10); // where the pool lies against the rim
  // …and where it goes over: everywhere along that except at the four horns of rock that stand up out of the rim. It is five falls, not one curtain.
  const isle = (s) => {
    let m = 0;
    for (const [c, w] of ISLES) m = Math.max(m, 1 - smoothstep((Math.abs(s - c) - w / 2) / 5));
    return m;
  };
  const isleH = (s) => {
    let h = 0;
    for (const [c, w, hh] of ISLES) h = Math.max(h, (1 - smoothstep((Math.abs(s - c) - w / 2) / 3)) * hh);
    return h * (0.75 + 0.5 * fbm3(s * 0.35, 1.9, 0.4, 2));
  };
  const veilK = (s) => endsK(s) * (1 - isle(s));
  const rimY = (s) => 2.2 + 3.5 * (fbm3(s * 0.035, 5.5, 0.2, 2) - 0.3); // (past the ends of the pool the rim stands above the water: that is what holds it)
  const lipY = (s) => {
    const c = cliffK(s),
      ek = endsK(s);
    return FLOOR + (TOP - FLOOR) * c + c * ((1 - ek) * rimY(s) + ek * isleH(s));
  };
  // The shelf is dry land, a couple of metres above the water, except where the pool lies in it: and the pool is a basin with a
  // shore, round at both ends, not a strip of water cut off square where the falls stop. (`poolBack`: how far back from the rim the
  // water goes at s; nothing at all eight metres past each end of the wall.)
  const shelfY = (s) => {
    const c = cliffK(s);
    return FLOOR + (TOP - FLOOR) * c + c * (1.4 + 0.5 * rimY(s));
  };
  const poolBack = (s) => {
    const a = Math.max(0, Math.abs(s - Lw / 2) - (Lw / 2 - 30)) / 38;
    return a >= 1 ? 0 : (shelfE(s) - 5) * Math.sqrt(1 - a * a);
  };
  const poolIn = (s, e) => {
    const b = poolBack(s);
    return b > 0 ? smoothstep((b - e) / 5) : 0;
  };
  const shelfAt = (s, e) => {
    const hi = shelfY(s);
    return hi - (hi - (FLOOR + (TOP - FLOOR) * cliffK(s) - 2.6)) * poolIn(s, e);
  };
  const lowE = (s) => 16 + 5 * (1 - wallK(s)); // the land stays as it was this far behind the face: nearer than that the grid cannot stand up without leaning through the road
  const shelfE = (s) => lowE(s) + 4 + poolK(s) * (22 + 14 * fbm3(s * 0.02, 6.6, 0.3, 2));
  // THE PLUNGE LAKE. The Veil used to come down into a river twenty metres wide at the bottom of a trench: from anywhere but the
  // road the falls simply stopped at a line in the grass. Now the river opens out under them into a lake a hundred metres across
  // (`lakeE`: how far its east shore is beyond the river's own bank), which the falls land in and the river runs on out of.
  // It is the river itself, widened (Rapids.js `riverPath`), so it is the same water, moving the same way.
  // (and for the whole of the stretch where the road is out of the water, 150 m either side of the wall, the far bank wanders in and
  // out by ten metres: a bank that runs dead straight beside a road is a canal)
  const LAKE0 = hw + 10,
    lakeE = (s) => {
      const k = smoothstep((s + 125) / 110) * smoothstep((Lw + 125 - s) / 110),
        tk = smoothstep((s + 150) / 30) * smoothstep((Lw + 150 - s) / 30);
      return tk < 1e-3 ? 0 : k * (84 + 76 * fbm3(s * 0.011, 4.4, 0.9, 2)) + tk * (12 + 20 * (fbm3(s * 0.045, 2.2, 0.5, 2) - 0.5));
    };
  const shore = (s) => LAKE0 + lakeE(s) - 9; // (where the land comes up out of it: the water goes on nine metres under the bank)
  let ly = null;
  const lakeY = () => {
    if (ly === null && S0.river && S0.river.length) ly = S0.river[S0._ri(f.u0 + 40)].p.y;
    return ly;
  };
  const spine = (s) => {
    const L = SPINE.length;
    if (s <= SPINE[0][0] || s >= SPINE[L - 1][0]) return null;
    let i = 1;
    while (SPINE[i][0] < s) i++;
    const a = SPINE[i - 1],
      b = SPINE[i],
      k = smoothstep((s - a[0]) / (b[0] - a[0]));
    return [lerp(a[1], b[1], k), lerp(a[2], b[2], k) + DY];
  };
  const gully = (s) => {
    let g = 0;
    for (const q of GULLY) {
      const a = (s - q[0]) / 13;
      g += Math.exp(-a * a);
    }
    return Math.min(1, g);
  };
  const sd = (x, z) => {
    const dx = x - O.x,
      dz = z - O.z;
    return [dx * T.x + dz * T.z, -(dx * N.x + dz * N.z)];
  };
  const at = (s, d) => [O.x + T.x * s - N.x * d, O.z + T.z * s - N.z * d];
  /** The crest as e, and where up the east face a point is (0 the back of the shelf, 1 the crest), with the benches' wander in it. */
  const crestE = (s, dfs, es) => {
    const sp = spine(s);
    return sp ? Math.max(sp[0] - dfs, es + 60) : 0;
  };
  const height = (x, z) => {
    const dx = x - O.x,
      dz = z - O.z,
      s = dx * T.x + dz * T.z,
      d = -(dx * N.x + dz * N.z);
    if (d < 0 || d > 1100) return -1e9;
    const sp = spine(s);
    if (!sp) return -1e9;
    const dfs = df(s),
      e = d - dfs;
    if (e < lowE(s)) return -1e9;
    const sh = shelfY(s),
      es = shelfE(s);
    if (e <= es) return shelfAt(s, e);
    const dcE = Math.max(sp[0] - dfs, es + 60),
      fine = fbm3(x * 0.021, 1.3, z * 0.021, 3);
    const hc = Math.max(sh, sp[1] + (ridged3(s * 0.005, 3.3, 0.2, 3) - 0.5) * 34 * smoothstep((sp[1] - 60) / 90));
    if (e < dcE) {
      const t0 = (e - es) / (dcE - es),
        g = gully(s) * (1 - smoothstep((t0 - 0.66) / 0.2));
      const tt = clamp(t0 + (fbm3(s * 0.012, 7.7, e * 0.006, 3) - 0.5) * 0.14 * smoothstep(t0 * 7) - 0.05 * g * smoothstep(t0 * 6), 0, 1);
      const b1 = 0.34 + (fbm3(s * 0.006, 1.1, 0.7, 2) - 0.5) * 0.1;
      const benched =
        b1 * smoothstep(tt / 0.1) +
        0.05 * smoothstep((tt - 0.1) / 0.22) +
        (0.67 - b1) * smoothstep((tt - 0.32) / 0.11) +
        0.04 * smoothstep((tt - 0.43) / 0.2) +
        0.24 * smoothstep((tt - 0.63) / 0.37);
      const frac = lerp(smoothstep(tt), benched, smoothstep((hc - sh - 50) / 70)); // (a spur forty metres high is a hill, not three cliffs)
      return sh + (hc - sh) * frac + (fine - 0.5) * 8 * smoothstep(t0 * 5) - 2.5 * g * smoothstep(t0 * 6);
    }
    // the back of it: down to the sea, in spurs
    const u = (e - dcE) / (300 * (0.8 + 0.5 * fbm3(x * 0.003, 9, z * 0.003, 3))),
      k = smoothstep(u);
    return (
      -12 +
      (hc + 12) * Math.pow(1 - k, 1.2) +
      (fine - 0.5) * (8 + 3 * smoothstep(u * 6)) +
      (ridged3(x * 0.004, 1.9, z * 0.004, 3) - 0.5) * 26 * smoothstep(u * 3) * (1 - k)
    );
  };
  /** For the terrain (Terrain.js `lift`): the mountain, wherever it is higher than the land was and no road forbids it. */
  const lift = (x, z, h) => {
    const dx = x - O.x,
      dz = z - O.z,
      s = dx * T.x + dz * T.z,
      d = -(dx * N.x + dz * N.z);
    // the bed of the lake: level under the water, shelving up to the shore and on up the bank at one in two
    if (s > -152 && s < Lw + 152 && d < 40) {
      const E = lakeE(s);
      if (E > 0.5 && d - df(s) < lowE(s)) {
        const y0 = lakeY();
        if (y0 !== null) {
          const out = -d,
            sh = shore(s),
            bed = y0 - 3.6;
          if (out < sh + 22) h = Math.min(h, out < sh - 7 ? bed : bed + (out - (sh - 7)) * 0.55);
        }
      }
    }
    const y = height(x, z);
    return y > h ? Math.max(h, Math.min(y, S0.occ.ceiling(x, z, true) + 4.6)) : h;
  };
  return {
    f,
    T,
    N,
    O,
    Lw,
    roadY,
    hw,
    TOP,
    FLOOR,
    df,
    cliffK,
    wallK,
    poolK,
    veilK,
    endsK,
    isle,
    lakeE,
    shore,
    lakeY,
    poolBack,
    poolIn,
    shelfAt,
    lipY,
    shelfY,
    lowE,
    shelfE,
    spine,
    gully,
    sd,
    at,
    crestE,
    height,
    lift,
  };
}

/** The ground the pool and the cascades lie on is taken before anything is planted: no tree stands in the water. */
export function reserveVeil(S0, V) {
  const { TOP, Lw } = V;
  for (let s = -12; s <= Lw + 12; s += 9) {
    const dfs = V.df(s),
      back = V.shelfE(s) + 6;
    for (let e = -2; e <= back; e += 9) {
      const [x, z] = V.at(s, dfs + e);
      S0.occ._mark(x, z, TOP, false);
    }
  }
  {
    const y0 = V.lakeY();
    if (y0 !== null)
      for (let s = -144; s <= Lw + 144; s += 12) {
        const sh = V.shore(s);
        for (let out = 0; out < sh; out += 12) {
          const [x, z] = V.at(s, -out);
          S0.occ._mark(x, z, y0, false);
        }
      }
  }
  for (const [sg, w, tTop] of GULLY) {
    const dfs = V.df(sg),
      es = V.shelfE(sg),
      dc = V.crestE(sg, dfs, es);
    for (let e = es; e <= es + (dc - es) * (tTop + 0.04); e += 8)
      for (const a of [-w, w]) {
        const [x, z] = V.at(sg + a, dfs + e);
        S0.occ._mark(x, z, V.height(x, z), false);
      }
  }
}

/**
 * The cliff, the pool, the cascades and what grows on them. (The Veil itself, the water in the air, is Rapids.js `_veil`.)
 * A generator: it yields between its parts, like every other step of a world being built.
 */
export function* buildVeilMountain(S0, V) {
  if (spent()) yield;

  const { T, N, O, Lw, roadY, hw, TOP } = V,
    rng = makeRng(733),
    sc = S0.sc.group('veil');
  if (spent()) yield;
  const ROCK = lin(0x5f7f78),
    MOSS = lin(0x5c8a3a),
    GRASS = lin(0x2f9a4c),
    ALGAE = lin(0x2c4a3a),
    BED = lin(0x1c4a44),
    WET = [0.74, 0.82, 0.84];
  if (spent()) yield;
  const riverY = (() => {
    const q = S0.river && S0.river[S0._ri(V.f.u0 + 40)];
    return q ? q.p.y : roadY - 14;
  })();
  if (spent()) yield;
  // (it yields by the clock inside its long loops, as well as between its parts: no part of it may hold a frame up)
  if (spent()) yield;
  const NS = 13,
    NF = NS * ROWS.length,
    TOPE = [0.9, 2.6, 5.5, 10];
  // a boulder standing in the lake: it is remembered, because water is white round everything it meets, and that goes for a stone as much as a shore
  const lakeRocks = [],
    lakeRock = (x, z, y, scl) => {
      const rot = rng() * 6.283;
      // (RAP-4: none where the Veil's sheet comes down, between the road and the fall line and a little beyond it: round green tops
      //  standing in a falling sheet of water, white landing on them and nothing breaking. Seen from the drone at s 2100.)
      const [ls, ld] = V.sd(x, z);
      if (V.veilK(ls) > 0.05 && ld > -48 && ld < 8) return; // (r13 RAPIDS-H2: and none at the foot of the road's own wall either, d -3 to 0: the round green lump seen through the sheet from the seat at s 2100-2220)
      sc.add('mossrock', x, y, z, rot, scl);
      lakeRocks.push({ x, z, scl, rot });
    };
  // ── the face ──────────────────────────────────────────────────────────
  // How far a point of the face stands out from (−) or back from (+) its own line. Beds of rock seven and a half metres thick, each
  // with a ledge at its top and an undercut above the ledge below; joints running up it every few metres; and the whole face
  // swelling and falling back over tens of metres. Behind the road, and above it as far as the lip, it may only fall back: nothing
  // stands out into the road, or through the water.
  if (spent()) yield;
  const warp = (s) => (fbm3(s * 0.013, 8.8, 0.1, 2) - 0.5) * 16;
  // (a bed is broken along its length into blocks ten to twenty metres long, each standing out or back by itself: those are the joints)
  if (spent()) yield;
  const block = (m, s) => {
    const Lb = 10 + 10 * hash(m * 1.37),
      b = Math.floor((s + 60 * hash(m * 2.9)) / Lb);
    return (hash(m * 5.1 + b * 9.7) - 0.5) * 4.4;
  };
  if (spent()) yield;
  const faceE = (s, y, v, wk, top) => {
    const sy = y + warp(s),
      m = Math.floor(sy / STRATUM + 1e-4),
      fy = sy / STRATUM - m,
      hs = hash(m * 7.13 + Math.floor(s / 26) * 3.71);
    const big = (fbm3(s * 0.016, y * 0.02, 1.7, 3) - 0.5) * 7;
    const ledge = (-2.2 * smoothstep((fy - 0.62) / 0.3) + 1.2 * (1 - smoothstep(fy / 0.2))) * (0.45 + hs);
    const free = big + block(m, s) + ledge - 4.5 * (1 - smoothstep(v / 0.14)) * (1 - 0.6 * wk); // (and it spreads at the foot)
    let e = free;
    if (wk > 0) {
      // behind the road itself the rock is close under it (the road is bolted to it); where the road is only rolling up on to the
      // wall, and above the road, it may fall back as far as it likes
      const on = smoothstep((s + 6) / 8) * smoothstep((Lw + 6 - s) / 8),
        band = on * smoothstep((y - (roadY - hw - 6)) / 3) * (1 - smoothstep((y - (roadY + hw + 2.5)) / 4)),
        under = 1 - smoothstep((y - (roadY - hw - 6)) / 3);
      const back = -0.4 + clamp((free + 3.6) / 9.5, 0, 1) * lerp(7.5, 1.3, band);
      e = lerp(free, lerp(back, Math.max(free, -3.2), under), wk);
    }
    // the lip itself is a clean edge: water leaves it. (And where the pool lies behind it, the rock is up to that edge from below the
    // level of the water, however high the rim stands over it: a face that fell back there left the pool sticking out of the cliff,
    // a shelf of water seen from underneath.)
    const pn = smoothstep((s + 36) / 10) * smoothstep((Lw + 36 - s) / 10),
      ref = lerp(top, Math.min(top, TOP), pn) - lerp(2.2, 3.2, pn);
    return lerp(e, -0.4, smoothstep((y - ref) / 2.4));
  };
  if (spent()) yield;
  const stn = [];
  for (let s = -250; s <= Lw + 310; s += 2.5) {
    if (spent(SL[0])) yield;
    const ck = V.cliffK(s);
    if (ck < 0.012) continue;
    const dfs = V.df(s),
      g = (e) => {
        const [x, z] = V.at(s, dfs + e);
        return S0.groundAt(x, z, -1e9);
      };
    stn.push({
      p: new Vector3(O.x + T.x * s, 0, O.z + T.z * s),
      a: N,
      b: UP,
      s,
      dfs,
      top: V.lipY(s),
      sh: V.shelfY(s),
      le: V.lowE(s),
      wk: V.wallK(s),
      vk: V.veilK(s),
      ek: V.endsK(s),
      foot: Math.min(g(-6), g(0), g(5)) - 3,
      w: warp(s),
    });
  }
  if (spent()) yield;
  yield;
  const m0 = Math.floor(Math.min(...stn.map((q) => q.foot + q.w)) / STRATUM) - 1;
  if (spent()) yield;
  const profile = (i, q) => {
    const out = [],
      H = Math.max(1, q.top - q.foot);
    for (let r = 0; r < NF; r++) {
      const m = m0 + Math.floor(r / ROWS.length),
        fy = ROWS[r % ROWS.length],
        y = clamp((m + fy) * STRATUM - q.w, q.foot, q.top),
        v = (y - q.foot) / H,
        e = faceE(q.s, y, v, q.wk, q.top);
      // every bed its own grey (a light one over a dark one is what makes it read as beds), darker where it stands back in shadow
      const nz = fbm3(q.s * 0.02, y * 0.03, 2.9, 3),
        tone = 0.78 + 0.27 * hash(m * 4.77) + (nz - 0.5) * 0.3 + (fbm3(q.s * 0.045, m * 3.1, 0.2, 2) - 0.5) * 0.22,
        ao = 1 - 0.24 * clamp((e - 0.5) / 4, 0, 1) + 0.07 * clamp(-e / 4, 0, 1);
      let c = ROCK.map((k, j) => k * tone * ao * (j === 0 ? 1 + 0.25 * hash(m * 9.1) : 1));
      const wet = q.vk * smoothstep((v - 0.3) / 0.3);
      c = c.map((k, j) => k * lerp(1, WET[j], wet)); // wet rock is dark rock
      const al = 1 - smoothstep((y - riverY - 0.5) / 3);
      c = c.map((k, j) => lerp(k, ALGAE[j], al * 0.8));
      out.push([-(q.dfs + e), y, c[0], c[1], c[2]]);
    }
    {
      const c = ROCK.map((k, j) => k * lerp(0.8, 0.42, q.ek) * lerp(1, WET[j], q.vk));
      out.push([-(q.dfs - 0.4), q.top, c[0], c[1], c[2]]);
    } // the lip (dark: it is wet, and pale rock here is a white line along the top of every fall)
    // over the lip and back across the shelf (the bed of the pool, where there is one), and down into the land behind
    const es = [...TOPE, q.le, q.le + 7, q.le + 14],
      ny = (e) => 0.3 + 0.35 * fbm3(q.s * 0.05, e * 0.07, 5.1, 2),
      mossy = fbm3(q.s * 0.04, 3.3, 0.6, 2);
    es.forEach((e, k) => {
      const wetK = V.poolIn(q.s, e),
        y = k === 0 ? q.top - 0.25 * q.vk + 0.1 * (1 - q.vk) : k === 1 ? lerp(q.top, V.shelfAt(q.s, e) + 0.3, 0.55) : V.shelfAt(q.s, e) + ny(e);
      const dry = k < 2 ? ROCK.map((c, j) => lerp(c * lerp(0.9, 0.5, q.ek), MOSS[j] * 0.8, (1 - q.vk) * mossy)) : GRASS.map((c) => c * (0.78 + 0.3 * mossy)),
        c = dry.map((cc, j) => lerp(cc, BED[j], k < 2 ? q.vk * 0.9 : wetK * 0.9));
      out.push([-(q.dfs + e), y, c[0], c[1], c[2]]);
    });
    out.push([-(q.dfs + q.le + 17), q.sh - 9, GRASS[0] * 0.6, GRASS[1] * 0.6, GRASS[2] * 0.6]);
    return out;
  };
  if (spent()) yield;
  {
    // Every facet one colour (the mean of its corners), so that it reads as cut stone and not as a smear; and whatever of the face
    // lies flat enough to hold soil (a ledge, the top of a block) is mossed, in patches.
    yield;
    const src = yield* S0._loftSteps(stn, profile);
    yield;
    const P = src.attributes.position.array,
      C = src.attributes.color.array,
      I = src.index.array,
      K = NF + 1 + TOPE.length + 3 + 1,
      nT = I.length / 3,
      pos = new Float32Array(nT * 9),
      col = new Float32Array(nT * 9);
    for (let t = 0; t < nT; t++) {
      if (spent(SL[1])) yield;
      const a = I[t * 3],
        b = I[t * 3 + 1],
        c = I[t * 3 + 2];
      let r = 0,
        g = 0,
        bl = 0;
      for (const [k, v] of [
        [0, a],
        [1, b],
        [2, c],
      ]) {
        if (spent(SL[2])) yield;
        pos[t * 9 + k * 3] = P[v * 3];
        pos[t * 9 + k * 3 + 1] = P[v * 3 + 1];
        pos[t * 9 + k * 3 + 2] = P[v * 3 + 2];
        r += C[v * 3] / 3;
        g += C[v * 3 + 1] / 3;
        bl += C[v * 3 + 2] / 3;
      }
      if (Math.max(a % K, b % K, c % K) <= NF) {
        const o = t * 9,
          ux = pos[o + 3] - pos[o],
          uy = pos[o + 4] - pos[o + 1],
          uz = pos[o + 5] - pos[o + 2],
          vx = pos[o + 6] - pos[o],
          vy = pos[o + 7] - pos[o + 1],
          vz = pos[o + 8] - pos[o + 2];
        const nx = uy * vz - uz * vy,
          ny = uz * vx - ux * vz,
          nzz = ux * vy - uy * vx,
          len = Math.hypot(nx, ny, nzz) || 1,
          up = ny / len,
          cx = (pos[o] + pos[o + 3] + pos[o + 6]) / 3,
          cy = (pos[o + 1] + pos[o + 4] + pos[o + 7]) / 3,
          cz = (pos[o + 2] + pos[o + 5] + pos[o + 8]) / 3;
        const mz = smoothstep((up - 0.42) / 0.25) * smoothstep((fbm3(cx * 0.05, cy * 0.05, cz * 0.05, 2) - 0.3) / 0.25) * (cy > riverY + 1.5 ? 1 : 0),
          sh = 0.75 + 0.5 * hash(Math.floor(cx * 0.31) + Math.floor(cz * 0.29) * 7.7 + Math.floor(cy * 0.4) * 3.1);
        r = lerp(r, MOSS[0] * sh, mz);
        g = lerp(g, MOSS[1] * sh, mz);
        bl = lerp(bl, MOSS[2] * sh, mz);
      }
      for (let k = 0; k < 3; k++) {
        if (spent(SL[3])) yield;
        col[t * 9 + k * 3] = r;
        col[t * 9 + k * 3 + 1] = g;
        col[t * 9 + k * 3 + 2] = bl;
      }
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(pos, 3));
    geo.setAttribute('color', new BufferAttribute(col, 3));
    yield* normalsSteps(geo);
    geo.computeBoundingSphere();
    geo.computeBoundingBox();
    src.dispose();
    const m = new Mesh(geo, S0.terrainMat);
    m.castShadow = true;
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    m.name = 'veilcliff';
    S0.group.add(m);
  }
  if (spent()) yield;
  yield;
  // ── the pool ──────────────────────────────────────────────────────────
  // Level, the colour of the river, sliding slowly to the lip the whole length of it; its back shore is wherever the mountain comes up through it.
  // (Its own mesh: the water as far as the shore and fourteen metres on under it, all the way round, because the shore is wherever a
  // thirteen-metre grid of land happens to come up through the water, and that is never where the sums say.)
  // (And it is not still water with a strip of running water laid along its edge. It is one surface, and it gathers speed over
  // the last dozen metres to the lip: `fall` goes from nothing to a half there, and the shader runs it faster and draws it out into
  // strands as it does, so that what goes over the edge is what was coming towards it.)
  {
    const pos = [],
      uv = [],
      fl = [],
      idx = [],
      EJ = [-0.5, 1.2, 3.5, 7, 12],
      FJ = [0.56, 0.44, 0.28, 0.11, 0],
      K = EJ.length + 2;
    let n = 0,
      len = 0;
    for (let s = -24; s <= Lw + 24; s += 3) {
      if (spent(SL[4])) yield;
      let bm = -1;
      for (let dl = -14; dl <= 14; dl += 2) {
        if (spent(SL[5])) yield;
        const b = V.poolBack(s + dl);
        if (b > 0) bm = Math.max(bm, b + Math.sqrt(196 - dl * dl));
      }
      if (bm < 0) continue;
      const dfs = V.df(s),
        vk = V.veilK(s),
        es = [...EJ, Math.max(14, (12 + bm) / 2), Math.max(16, bm)];
      es[0] = lerp(0.7, -0.5, smoothstep(vk * 2)); // (it comes out to the edge only where it goes over it: behind a horn, or past the ends, it stops inside the rock)
      es.forEach((e, k) => {
        const [x, z] = V.at(s, dfs + e);
        pos.push(x, TOP + 0.2, z);
        uv.push(e / 36, len);
        fl.push((FJ[k] || 0) * vk);
        if (n && k) {
          const o = n * K + k,
            A = o - K - 1,
            B = o - K,
            C = o - 1;
          idx.push(A, B, C, B, o, C, A, C, B, B, C, o);
        }
      });
      len += 3;
      n++;
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
    g.setAttribute('fall', new BufferAttribute(new Float32Array(fl), 1));
    g.setIndex(idx);
    yield* normalsSteps(g);
    g.computeBoundingSphere();
    g.computeBoundingBox();
    const uTime = S0._flowTime || (S0._flowTime = { value: 0 });
    if (!S0.timeUniforms.includes(uTime)) S0.timeUniforms.push(uTime);
    const L = S0._look(),
      mat = waterMaterial(
        { a: L.a, b: L.b, foam: L.foam, speed: 3.5, streaks: 0.3, alpha: 1, scale: [1, 36], across: true, fade: 0, bank: 0, fallAttr: true, tint: S0._tint() },
        uTime,
      );
    (S0._waters || (S0._waters = [])).push(mat);
    waterEnv(mat, S0._skyTex(), S0.sunDir);
    const m = new Mesh(g, mat);
    m.matrixAutoUpdate = false;
    m.name = 'veilpool';
    S0.group.add(m);
  }
  if (spent()) yield;
  yield;
  // ── the cascades ──────────────────────────────────────────────────────
  // (the cascades' stones and ferns have dice of their own: how many they take follows the land as it is drawn, and the land is
  //  cut finer where it bends (Terrain.js `refine`), so on the one stream every vine, fern, palm and stone laid after them moved
  //  whenever the land did, and one vine came to hang in the air: the float audit of 17 December)
  const crng = makeRng(7331);
  // Each starts where a spring comes out of the foot of a riser, runs across the bench in a stream, and goes down the next riser
  // white, on the rock: these are slopes of seventy degrees, not overhangs, and water on a slope like that slides. They follow
  // the land as it is drawn (`meshGround`), not as it is computed: between the corners of the grid the two are metres apart.
  const feet = [],
    falls = { pos: [], uv: [], fq: [], idx: [] },
    L = S0._look();
  // a strand of falling water down a drop: `off(t)` metres to one side of the line and `half(t)` wide, t from 0 at the top to 1 at the foot
  if (spent()) yield;
  const strand = (seg, gi, k0, off, half, seedX) => {
    let d = 0,
      first = true;
    const base = falls.pos.length / 3;
    let n = 0;
    for (let k = k0; k < seg.length; k++) {
      const q = seg[k],
        t = seg.length > 1 ? k / (seg.length - 1) : 0,
        a0 = off(t),
        hh = half(t);
      if (!first) d += Math.hypot(q.e - seg[k - 1].e, q.y0 - seg[k - 1].y0);
      let y = -1e9;
      for (const a of [-1, 0, 1]) y = Math.max(y, S0.meshGround(q.x + T.x * (a0 + a * hh), q.z + T.z * (a0 + a * hh), -1e9));
      if (q.pool) y = Math.max(y, TOP + 0.1);
      for (const a of [-1, 1]) {
        falls.pos.push(q.x + N.x * 0.9 + T.x * (a0 + a * hh), y + 0.9, q.z + N.z * 0.9 + T.z * (a0 + a * hh));
        falls.uv.push(seedX + a0 + a * hh, d);
        falls.fq.push(first ? 0 : 1, gi + seedX * 0.01);
      }
      if (!first) {
        const A = base + (n - 1) * 2;
        falls.idx.push(A, A + 2, A + 1, A + 1, A + 2, A + 3);
      }
      first = false;
      n++;
    }
  };
  if (spent()) yield;
  for (const [gi, [sg, w, tTop]] of GULLY.entries()) {
    if (spent(SL[6])) yield;
    const dfs0 = V.df(sg),
      es0 = V.shelfE(sg),
      eTop = es0 + (V.crestE(sg, dfs0, es0) - es0) * tTop,
      path = [];
    for (let e = eTop; e >= es0 - 10; e -= 2.5) {
      if (spent(SL[7])) yield;
      const s = sg + 5 * Math.sin(e * 0.045 + gi * 2.1) * smoothstep((e - es0) / 40),
        [x, z] = V.at(s, V.df(s) + e);
      let y = -1e9;
      for (const a of [-1, -0.5, 0, 0.5, 1]) y = Math.max(y, S0.meshGround(x + T.x * a * w, z + T.z * a * w, -1e9));
      const pool = V.poolIn(s, e) > 0.5;
      path.push({ x, z, y0: y, y: Math.max(y, pool ? TOP + 0.2 : -1e9) + 0.45, e, s, pool });
    }
    const steep = path.map((q, i) => {
      const a = path[Math.max(0, i - 1)],
        b = path[Math.min(path.length - 1, i + 1)];
      return (a.y - b.y) / Math.max(1, a.e - b.e) > 0.75;
    });
    for (let i = 2; i < steep.length - 2; i++) {
      if (spent(SL[23])) yield;
      if (steep[i - 1] === steep[i + 1] && steep[i] !== steep[i - 1]) steep[i] = steep[i - 1];
    }
    for (let i = 0; i < path.length;) {
      if (spent(SL[8])) yield;
      let j = i;
      while (j + 1 < path.length && steep[j + 1] === steep[i]) j++;
      const seg = path.slice(Math.max(0, i - 1), Math.min(path.length, j + 2));
      if (steep[i]) {
        // the body of it, fanning out as it comes down; and a thinner strand either side that leaves it part of the way down
        strand(
          seg,
          gi,
          0,
          () => 0,
          (t) => w * (0.62 + 0.62 * t),
          gi * 53,
        );
        if (seg.length > 6) {
          strand(
            seg,
            gi,
            2,
            (t) => -w * (0.9 + 0.75 * t),
            (t) => w * (0.16 + 0.2 * t),
            gi * 53 + 17,
          );
          strand(
            seg,
            gi,
            3 + (gi % 2),
            (t) => w * (1.0 + 0.6 * t),
            (t) => w * (0.13 + 0.22 * t),
            gi * 53 + 31,
          );
        }
        const ft = seg[seg.length - 1];
        feet.push(new Vector3(ft.x, ft.y + 1, ft.z));
        for (const a of [-1, 1]) {
          const scl = crng.range(0.7, 1.3),
            x = ft.x + T.x * a * (w * 1.5 + 2.4 * scl) + N.x * crng.range(-1, 3),
            z = ft.z + T.z * a * (w * 1.5 + 2.4 * scl) + N.z * crng.range(-1, 3);
          if (!ft.pool) sc.add('mossrock', x, S0.meshGround(x, z, -1e9) - 0.7 * scl, z, crng() * 6.283, scl);
        }
      } else if (seg.length > 1) {
        // (white where it has just landed, running clear by the time it reaches the next edge; stones and ferns along both banks)
        const after = i > 0;
        S0._ribbon(
          seg.map((q, k) => ({
            p: new Vector3(q.x, q.y, q.z),
            r: T,
            fall: Math.max(
              after ? 0.75 * Math.exp(-k / 2.5) : 0,
              clamp(((seg[Math.max(0, k - 1)].y - seg[Math.min(seg.length - 1, k + 1)].y) / 5) * 0.8, 0, 0.7),
            ),
            half: w * (0.95 + (after ? 0.5 * Math.exp(-k / 2) : 0)),
          })),
          { a: L.a, b: [0.2, 0.7, 0.64], foam: [0.95, 1.0, 0.98], speed: 9, streaks: 0.5, half: (q) => q.half },
        );
        for (let k = 2; k < seg.length - 1; k += 3) {
          const q = seg[k],
            a = k % 2 ? 1 : -1,
            scl = crng.range(0.45, 0.9),
            d = w + 1.2 + 2.2 * scl,
            x = q.x + T.x * a * d,
            z = q.z + T.z * a * d;
          if (crng() < 0.6) sc.add('mossrock', x, S0.meshGround(x, z, -1e9) - 0.8 * scl, z, crng() * 6.283, scl);
          else sc.add('fern', x, S0.meshGround(x, z, -1e9), z, crng() * 6.283, crng.range(0.8, 1.6));
        }
      }
      i = j + 1;
    }
    // where it comes out of the mountain: a tumble of mossed boulders, the water from under them
    const top = path[0];
    for (const [a, b, scl] of [
      [-0.9, 2.5, 1.5],
      [0.8, 3, 1.7],
      [0, 5.5, 2.1],
      [-1.5, 0, 1.1],
      [1.5, 0.5, 1.2],
    ]) {
      if (spent(SL[9])) yield;
      const x = top.x + T.x * a * w - N.x * b,
        z = top.z + T.z * a * w - N.z * b;
      sc.add('mossrock', x, S0.meshGround(x, z, -1e9) - 0.6 * scl, z, crng() * 6.283, scl);
    }
    yield;
  }
  if (spent()) yield;
  if (falls.idx.length) {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(falls.pos), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(falls.uv), 2));
    g.setAttribute('fq', new BufferAttribute(new Float32Array(falls.fq), 2));
    g.setIndex(falls.idx);
    yield* normalsSteps(g);
    g.computeBoundingSphere();
    g.computeBoundingBox();
    const uTime = S0._flowTime || (S0._flowTime = { value: 0 });
    if (!S0.timeUniforms.includes(uTime)) S0.timeUniforms.push(uTime);
    const mat = fallMaterial({ a: L.a, b: [0.22, 0.74, 0.68], foam: [0.94, 1.0, 0.98], tear: 30, wobble: 0.22, tint: S0._tint() }, uTime);
    (S0._waters || (S0._waters = [])).push(mat);
    waterEnv(mat, S0._skyTex(), S0.sunDir);
    const m = new Mesh(g, mat);
    m.matrixAutoUpdate = false;
    m.renderOrder = 5;
    m.name = 'veilcascades';
    S0.group.add(m);
  }
  if (spent()) yield;
  S0.veilFeet = feet;
  yield;
  // ── what grows on it ──────────────────────────────────────────────────
  // vines down the face from the ledges (never down over the road: they stop above its top kerb), and from the rim past the ends of the pool
  // (no two curtains of vine hung one through the other: the clash audit of 12 December found a pair 1.2 m into each other. Each
  //  is about six metres across at scale 1; the next keeps clear of every one before it that it would overlap in height)
  const vines = [];
  for (const q of stn) {
    if (spent(SL[10])) yield;
    if (rng() > 0.22 || q.top - q.foot < 22) continue;
    const onWall = q.wk > 0.5,
      yLo = onWall ? roadY + hw + 3 : Math.max(q.foot + 9, riverY + 6),
      yTop = lerp(Math.max(yLo + 6, q.top - 22), q.top - 1.5, rng()),
      len = Math.min(yTop - yLo, rng.range(7, 17));
    if (len < 4) continue;
    const e = faceE(q.s, yTop, (yTop - q.foot) / (q.top - q.foot), q.wk, q.top),
      [x, z] = V.at(q.s, q.dfs + e - 0.35),
      sx = rng.range(0.8, 1.5);
    if (vines.some((v) => Math.hypot(v[0] - x, v[2] - z) < (v[3] + sx) * 3.3 && yTop > v[1] - v[4] - 1 && yTop - len < v[1] + 1)) continue;
    // (none where the Veil comes down over the face: water falling on it all day strips a rock bare, and from the wall ride the
    //  vines stood as green lumps in the falling sheet: the driver's eye, 13 December. Asked last, so every other vine is where it was)
    if (q.vk > 0.04) continue;
    vines.push([x, yTop, z, sx, len]);
    sc.addBasis('cliffvine', x, yTop, z, T.clone().negate(), UP, N, sx, len / 10, 1);
  }
  // ferns on the ledges: where a bed stands out from under the one above it
  if (spent()) yield;
  for (const q of stn) {
    if (spent(SL[11])) yield;
    if (rng() > 0.4) continue;
    const m = m0 + 1 + Math.floor(rng() * (NS - 1)),
      yb = m * STRATUM - q.w - 0.25;
    if (yb < Math.max(q.foot + 5, riverY + 3) || yb > q.top - 4) continue;
    if (q.wk > 0.01 && yb > roadY - hw - 7 && yb < roadY + hw + 5) continue;
    const v = (yb - q.foot) / (q.top - q.foot),
      e0 = faceE(q.s, yb - 0.3, v, q.wk, q.top),
      e1 = faceE(q.s, yb + 1.2, v, q.wk, q.top);
    if (e1 - e0 < 1.3) continue;
    const [x, z] = V.at(q.s, q.dfs + e0 + 0.9),
      kind = rng() < 0.8 ? 'fern' : 'bloom',
      ry = rng() * 6.283,
      sz = rng.range(0.5, q.wk > 0.5 ? 0.9 : 1.3);
    if (q.vk > 0.04) continue; // (nor ferns on the ledges behind the falling water: the same)
    sc.add(kind, x, yb, z, ry, sz);
  }
  // ferns, flowers and stones along the rim where it is dry, and stones in the river at the foot of the face
  if (spent()) yield;
  for (const q of stn) {
    if (spent(SL[12])) yield;
    if (q.ek > 0.5) {
      if (q.vk < 0.25 && rng() < 0.75) {
        const e = rng.range(0.5, 2.3),
          [x, z] = V.at(q.s, q.dfs + e),
          y = lerp(q.top, lerp(q.top, q.sh + 0.3, 0.55), clamp((e - 0.9) / 1.7, 0, 1)),
          k = rng(); // a horn in the rim: stones, a fern, a flower
        sc.add(
          k < 0.45 ? 'mossrock' : k < 0.85 ? 'fern' : 'bloom',
          x,
          y - (k < 0.45 ? 0.7 : 0.15),
          z,
          rng() * 6.283,
          k < 0.45 ? rng.range(0.5, 0.95) : k < 0.85 ? rng.range(0.6, 1.2) : rng.range(0.5, 0.8),
        );
      }
    } else if (q.top - q.foot > 8 && rng() < 0.55) {
      const e = rng.range(2.5, 11),
        [x, z] = V.at(q.s + rng.range(-1.5, 1.5), q.dfs + e),
        k = rng();
      if (V.poolIn(q.s, e) > 0.05) continue;
      sc.add(
        k < 0.5 ? 'fern' : k < 0.72 ? 'bloom' : 'mossrock',
        x,
        q.sh + (k < 0.72 ? 0.3 : -0.9),
        z,
        rng() * 6.283,
        k < 0.5 ? rng.range(1, 2.2) : k < 0.72 ? rng.range(0.7, 1.3) : rng.range(0.6, 1.3),
      );
    }
    if (q.wk > 0.2 && q.s > -100 && q.s < Lw + 100 && rng() < 0.2) {
      const scl = rng.range(0.6, 1.05),
        [x, z] = V.at(q.s, q.dfs - rng.range(3.5, 7));
      if (!S0.roadNear(x, riverY - 4, riverY + 1.2, z, 1)) lakeRock(x, z, riverY - 1.5 * scl, scl);
    }
  }
  if (spent()) yield;
  yield;
  // the lake: reeds and stones round its shore, rafts of lilies in the quiet water under the far bank, and boulders where the falls come down
  {
    const y0 = V.lakeY(),
      SILK = [0xff8ab8, 0xffffff, 0xffd0e4];
    if (y0 !== null) {
      for (let s = -100; s <= Lw + 100; s += 4) {
        if (spent(SL[13])) yield;
        const E = V.lakeE(s);
        if (E < 18) continue;
        const sh = V.shore(s);
        if (rng() < 0.75) {
          const [x, z] = V.at(s + rng.range(-2, 2), -(sh + rng.range(-3, 1)));
          sc.add('reeds', x, y0 - 0.2, z, rng() * 6.283, rng.range(0.9, 2));
        }
        if (rng() < 0.16) {
          const scl = rng.range(0.6, 1.5),
            [x, z] = V.at(s, -(sh + rng.range(-5, 2)));
          lakeRock(x, z, y0 - 1.1 * scl, scl);
        }
        if (rng() < 0.34) {
          const [x, z] = V.at(s + rng.range(-2, 2), -(sh - rng.range(7, 34)));
          sc.add('lily', x, y0 + 0.02, z, rng() * 6.283, rng.range(0.3, 0.75), rng.pick(SILK));
        }
        if (V.veilK(s) > 0.9 && rng() < 0.11) {
          // (RAP-4, "green round lumps stand in the falling water sheet", s 1920-2220: these were laid 12-21 m out, and the sheet comes
          //  down at the lip's reach and 18 m more, so they stood in it, white water landing on round green tops and nothing
          //  breaking round them. The draws are kept, so that nothing else moves; the stones are not put)
          const scl = rng.range(0.9, 1.7),
            [x, z] = V.at(s, -rng.range(12, 21));
          (void scl, x, z);
        }
      }
    }
  }
  if (spent()) yield;
  yield;
  // ── the lake's own water, and every shore ─────────────────────────────
  {
    const y0 = V.lakeY();
    if (y0 !== null) {
      const uTime = S0._flowTime || (S0._flowTime = { value: 0 });
      if (!S0.timeUniforms.includes(uTime)) S0.timeUniforms.push(uTime);
      const L = S0._look(),
        tint = S0._tint(),
        wLine = (s) => {
          const q = stn.find((o) => Math.abs(o.s - s) < 1.3);
          return q && q.foot < y0 - 0.5 ? q.dfs + faceE(q.s, y0, (y0 - q.foot) / Math.max(1, q.top - q.foot), q.wk, q.top) : 1e9;
        };
      // A lake is slow water. The river under it runs at the river's speed (it is the river: Rapids.js `riverPath`), so over it, from
      // bank to bank, lies the same water moving at a fifth of that, laid in plain metres (no seam: the river's strip is in the
      // river's own coordinates, which bend where the lake opens, and a bend in them is a crease in the light along every diagonal).
      // It fades away over fifty metres at each end, where the lake narrows and the water picks up speed again.
      {
        const sg = S0._rc ? Math.sign(S0._rc(V.f.u0 + 20) - S0._rc(V.f.u0)) || 1 : 1,
          COLS = 10,
          pos = [],
          wp = [],
          fl = [],
          uv = [],
          idx = [];
        let n = 0;
        for (let s = -148; s <= Lw + 148; s += 4) {
          if (spent(SL[14])) yield;
          const E = V.lakeE(s);
          if (E <= 0) continue;
          const west = -Math.min(V.df(s) + 2.5, LAKEW),
            east = V.shore(s) + 9,
            edge = Math.max(1 - smoothstep((s + 148) / 55), 1 - smoothstep((Lw + 148 - s) / 55));
          for (let k = 0; k < COLS; k++) {
            if (spent(SL[15])) yield;
            const out = lerp(west, east, k / (COLS - 1)),
              [x, z] = V.at(s, -out);
            pos.push(x, y0 + 0.05, z);
            wp.push(out, sg * s, edge);
            fl.push(0);
            uv.push(0, 0);
            if (n && k) {
              const o = n * COLS + k,
                A = o - COLS - 1,
                B = o - COLS,
                C = o - 1;
              idx.push(A, B, C, B, o, C);
            }
          }
          n++;
        }
        const g = new BufferGeometry();
        g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
        g.setAttribute('wp', new BufferAttribute(new Float32Array(wp), 3));
        g.setAttribute('fall', new BufferAttribute(new Float32Array(fl), 1));
        g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
        g.setIndex(idx);
        yield* normalsSteps(g);
        g.computeBoundingSphere();
        g.computeBoundingBox();
        const mat = waterMaterial(
          {
            a: L.a,
            b: L.b,
            foam: L.foam,
            speed: L.speed * 0.2,
            streaks: L.streaks * 0.6,
            metres: true,
            bank: 0,
            fallAttr: true,
            alpha: 0.999,
            fade: 1,
            shore: false,
            tint,
          },
          uTime,
        );
        (S0._waters || (S0._waters = [])).push(mat);
        waterEnv(mat, S0._skyTex(), S0.sunDir);
        const m = new Mesh(g, mat);
        m.matrixAutoUpdate = false;
        m.renderOrder = 3;
        m.name = 'veillake';
        S0.group.add(m);
      }
      // Where water meets anything, it is white (the rule for every bank and kerb of the river, and it holds for a lake and a pool):
      // the waterline is found where the land AS DRAWN comes up through the water, and the foam is laid along that.
      const smat = shoreMaterial({ foam: L.foam, tint }, uTime);
      (S0._waters || (S0._waters = [])).push(smat);
      const strip = (line, y, wide = 9, closed = false) => {
        if (line.length < 3) return;
        const pos = [],
          uv = [],
          kk = [],
          idx = [],
          nL = line.length;
        let len = 0;
        line.forEach((q, i) => {
          const a = closed ? line[i ? i - 1 : nL - 2] : line[Math.max(0, i - 1)],
            b = closed ? line[i < nL - 1 ? i + 1 : 1] : line[Math.min(nL - 1, i + 1)];
          let tx = b.x - a.x,
            tz = b.z - a.z;
          const tl = Math.hypot(tx, tz) || 1;
          tx /= tl;
          tz /= tl;
          let nx = -tz,
            nz = tx;
          if (nx * q.lx + nz * q.lz < 0) {
            nx = -nx;
            nz = -nz;
          } // n: towards the land
          if (i) len += Math.hypot(q.x - line[i - 1].x, q.z - line[i - 1].z);
          const k = closed ? 1 : Math.min(1, i / 4, (line.length - 1 - i) / 4) * (q.k === undefined ? 1 : q.k);
          for (const o of [-wide, 1.4]) {
            pos.push(q.x + nx * o, y + 0.1, q.z + nz * o);
            uv.push(len, o);
            kk.push(k);
          }
          if (i) {
            const A = (i - 1) * 2;
            idx.push(A, A + 1, A + 2, A + 1, A + 3, A + 2);
          }
        });
        const g = new BufferGeometry();
        g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
        g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
        g.setAttribute('k', new BufferAttribute(new Float32Array(kk), 1));
        g.setIndex(idx);
        g.computeBoundingSphere();
        g.computeBoundingBox();
        const m = new Mesh(g, smat);
        m.matrixAutoUpdate = false;
        m.renderOrder = 4;
        m.name = 'veilshore';
        S0.group.add(m);
      };
      // the far shore: out from the middle of the lake until the land is above the water
      const far = [];
      {
        const line = [];
        for (let s = -150; s <= Lw + 150; s += 2) {
          if (spent(SL[16])) yield;
          const sh = V.shore(s);
          let out = -1;
          for (let o = Math.max(12, sh - 20); o < sh + 16; o += 0.5) {
            if (spent(SL[17])) yield;
            const [x, z] = V.at(s, -o);
            if (S0.meshGround(x, z, -1e9) >= y0) {
              out = o;
              break;
            }
          }
          if (out < 0) {
            if (line.length) {
              strip(line.splice(0), y0);
            }
            continue;
          }
          const [x, z] = V.at(s, -out);
          line.push({ x, z, lx: N.x, lz: N.z });
          far.push({ x, z, s });
        }
        strip(line, y0);
      }
      // the near shore: the foot of the cliff, or the bank in front of it where the cliff stands back from the river
      {
        const line = [];
        for (let s = -150; s <= Lw + 150; s += 2) {
          if (spent(SL[18])) yield;
          const lim = Math.min(wLine(s), V.df(s) + V.lowE(s));
          let d = lim;
          for (let o = -6; o < lim; o += 0.5) {
            if (spent(SL[19])) yield;
            const [x, z] = V.at(s, o);
            if (S0.meshGround(x, z, -1e9) >= y0) {
              d = o;
              break;
            }
          }
          if (d > 60) {
            if (line.length) strip(line.splice(0), y0, 7);
            continue;
          }
          const [x, z] = V.at(s, d);
          line.push({ x, z, lx: -N.x, lz: -N.z });
        }
        strip(line, y0, 7);
      }
      // the pool on the shelf: its back shore and round both ends
      {
        const line = [];
        for (let s = -8; s <= Lw + 8; s += 2) {
          if (spent(SL[20])) yield;
          const b = V.poolBack(s);
          if (b <= 0) continue;
          let e = b + 3;
          for (let o = Math.max(1, b - 8); o < b + 14; o += 0.5) {
            if (spent(SL[21])) yield;
            const [x, z] = V.at(s, V.df(s) + o),
              gy = o < V.lowE(s) + 13 ? Math.max(V.shelfAt(s, o) + 0.5, S0.meshGround(x, z, -1e9)) : S0.meshGround(x, z, -1e9);
            if (gy >= TOP + 0.2) {
              e = o;
              break;
            }
          }
          const [x, z] = V.at(s, V.df(s) + e);
          line.push({ x, z, lx: -N.x, lz: -N.z });
        }
        strip(line, TOP + 0.2, 6);
      }
      // and along both banks of the river either side of the lake, where the road is up off the water and nothing was ever put: reeds, stones
      // (on the waterline as found, and never where the road is)
      S0.veilShore = far.filter((q) => V.lakeE(q.s) > 30);
      for (const [i, q] of far.entries()) {
        if (spent(SL[22])) yield;
        if (i % 3 === 2 || V.lakeE(q.s) >= 40 || rng() < 0.2) continue;
        const o = rng.range(-0.5, 1.6),
          x = q.x + N.x * o + T.x * rng.range(-1, 1),
          z = q.z + N.z * o + T.z * rng.range(-1, 1);
        if (S0.roadNear(x, y0 - 3, y0 + 4, z, 4)) continue;
        if (rng() < 0.7) sc.add('reeds', x, y0 - 0.2, z, rng() * 6.283, rng.range(0.8, 1.7));
        else {
          const scl = rng.range(0.5, 1.2);
          lakeRock(x, z, y0 - 1.0 * scl, scl);
        }
      }
      // (the boulders, the lily pads and everything else standing in it get their own white from SceneryBase `_contactFoam`, like everything in every water)
    }
  }
  if (spent()) yield;
  yield;
  // and the mountain's own jungle: the country's trees are spread over four kilometres of land, and a mountain wants more than its share
  const [xa, za] = V.at(-460, 20),
    [xb, zb] = V.at(1000, 760),
    reg = S0.land.region(Math.min(xa, xb), Math.max(xa, xb), Math.min(za, zb), Math.max(za, zb)),
    on = (x, z) => V.height(x, z) > -1e8;
  if (spent()) yield;
  yield* S0._strewSteps(reg, rng, 230, 'kapok', { min: 50, r: 6, height: 40, slopeMax: 6, sc: [0.8, 1.7], where: on });
  if (spent()) yield;
  yield* S0._strewSteps(reg, rng, 380, 'palm', { min: 40, r: 2, slopeMax: 6, sc: [0.9, 1.7], where: on });
  if (spent()) yield;
  yield* S0._strewSteps(reg, rng, 700, 'fern', { min: 40, r: 1.5, slopeMax: 9, sc: [1.2, 3], where: on });
  if (spent()) yield;
  yield* S0._strewSteps(reg, rng, 150, 'bloom', { min: 40, r: 2, slopeMax: 6, sc: [0.8, 2], tints: [0xff8ab8, 0xffffff, 0xffb040], where: on });
  if (spent()) yield;
  yield* S0._strewSteps(reg, rng, 240, 'mossrock', { min: 40, r: 3, slopeMax: 14, sc: [1, 3.2], where: on });
  if (spent()) yield;
  yield;
}

/**
 * THE FOOT OF THE VEIL. Where three hundred metres of falling water meets the lake there used to be a white strip with straight
 * sides. Now there are four things, none of which has an edge:
 *   - the white of it on the water (render/Water.js `plungeMaterial`): churning where it lands, going out across the lake in
 *     tongues that break into rafts and lace, in a cloud of pale aerated water;
 *   - the mist: three kinds of cloud in one draw. A low, thick billow rolling off the impact; a tall thin plume standing over
 *     the falls and leaning with the wind; and a veil drifting out low across the lake. Every puff is a piece of noise, not a
 *     disc, turned its own way, and it takes its colour from the daylight;
 *   - the spray: drops thrown up and out where the water lands, near whoever is watching;
 *   - and in the mist, with the sun behind you, a rainbow: where the angle between your eye and the point opposite the sun is
 *     forty-two degrees, and nowhere else, so it moves as you do, as a real one does.
 * `st`: the stations of the fall (Rapids.js `_veil`): { c, N, T, k, lip, s }.
 */
export function buildPlunge(S0, V, st) {
  const y0 = V.lakeY();
  if (y0 === null || st.length < 4) return null;
  const { N, T } = V,
    B = bakedWater(),
    uTime = S0._flowTime || (S0._flowTime = { value: 0 });
  if (!S0.timeUniforms.includes(uTime)) S0.timeUniforms.push(uTime);
  const rng = makeRng(911),
    tint = S0._tint();
  // the fall line, a little beyond both ends, with how much water lands at each point (smoothed: foam spreads sideways, under the horns too)
  const line = [],
    PAD = 12;
  for (let i = -PAD; i < st.length + PAD; i++) {
    const q = st[clamp(i, 0, st.length - 1)],
      over = i < 0 ? i : i >= st.length ? i - st.length + 1 : 0;
    line.push({ x: q.c.x + N.x * (q.lip + 18) + T.x * over * 2, z: q.c.z + N.z * (q.lip + 18) + T.z * over * 2, s: q.s + over * 2, k0: over ? 0 : q.k });
  }
  line.forEach((q, i) => {
    let a = 0,
      n = 0;
    for (let j = -7; j <= 7; j++) {
      const o = line[clamp(i + j, 0, line.length - 1)],
        w = 8 - Math.abs(j);
      a += o.k0 * w;
      n += w;
    }
    q.k = Math.max(q.k0 * 0.85, a / n);
  });
  // ── the foam ──
  {
    const COL = [-11, -5, 0, 5, 12, 22, 36, 52, 70, 86, 100],
      n = line.length,
      K = COL.length,
      pos = new Float32Array(n * K * 3),
      uv = new Float32Array(n * K * 2),
      kk = new Float32Array(n * K),
      idx = [];
    line.forEach((q, i) =>
      COL.forEach((c, j) => {
        const o = i * K + j;
        pos[o * 3] = q.x + N.x * c;
        pos[o * 3 + 1] = y0 + 0.14;
        pos[o * 3 + 2] = q.z + N.z * c;
        uv[o * 2] = q.s;
        uv[o * 2 + 1] = c;
        kk[o] = q.k;
        if (i && j) {
          const A = o - K - 1,
            Bq = o - K,
            C = o - 1;
          idx.push(A, Bq, C, Bq, o, C, A, C, Bq, Bq, C, o);
        }
      }),
    );
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('uv', new BufferAttribute(uv, 2));
    g.setAttribute('k', new BufferAttribute(kk, 1));
    g.setIndex(idx);
    g.computeBoundingSphere();
    g.computeBoundingBox();
    var foamMat = plungeMaterial({ tint }, uTime);
    const m = new Mesh(g, foamMat);
    m.matrixAutoUpdate = false;
    m.renderOrder = 4;
    m.name = 'veilfoam';
    S0.group.add(m);
  }
  // ── the mist ──
  const em = line.filter((q) => q.k0 > 0.3),
    P = [],
    SD = [];
  for (const q of em)
    for (const [kind, per] of [
      [0, 3],
      [1, 2],
      [2, 1],
    ])
      for (let j = 0; j < per; j++) {
        if (kind && rng() < 0.4) continue;
        const o = rng.range(-3, 4),
          a = rng.range(-1.5, 1.5);
        P.push(q.x + N.x * o + T.x * a, y0 + (kind === 1 ? rng.range(1, 9) : 0.6), q.z + N.z * o + T.z * a);
        SD.push(rng(), rng(), kind);
      }
  const mg = new BufferGeometry();
  mg.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
  mg.setAttribute('seed', new BufferAttribute(new Float32Array(SD), 3));
  mg.computeBoundingSphere();
  mg.boundingSphere.radius += 90;
  const mistMat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: NormalBlending,
    uniforms: {
      uPxK: PX,
      uTime,
      uNrm: B.nrm,
      uCol: { value: new Vector3(1, 1, 1) },
      uOut: { value: new Vector3(N.x, 0, N.z) },
      uWind: { value: new Vector3(1.5, 0, 0.6) },
    },
    vertexShader: `attribute vec3 seed; uniform float uTime; uniform vec3 uOut, uWind; varying float vA; varying vec2 vR;
      uniform float uPxK; void main(){
        float kind = seed.z, life = kind < 0.5 ? 2.7 : kind < 1.5 ? 8.5 : 7.5;
        float ph = fract(uTime / life * (0.8 + seed.y * 0.4) + seed.x), e = 1.0 - (1.0 - ph) * (1.0 - ph);      // thrown up fast, slowing as it goes
        float rise = kind < 0.5 ? 6.5 : kind < 1.5 ? 27.0 : 5.0, outw = kind < 0.5 ? 6.0 : kind < 1.5 ? 11.0 : 46.0;
        vec3 p = position + vec3(0.0, rise * e, 0.0) + uOut * outw * e * (0.55 + seed.y * 0.9) + uWind * ph * ph * (kind < 1.5 ? 7.0 : 3.0);
        p.x += sin(seed.y * 40.0 + ph * 4.0) * 3.2 * ph; p.z += cos(seed.x * 31.0 + ph * 3.0) * 3.2 * ph;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        float size = (kind < 0.5 ? 13.0 : kind < 1.5 ? 21.0 : 25.0) * (0.5 + ph * 1.7), a0 = kind < 0.5 ? 0.24 : kind < 1.5 ? 0.075 : 0.085;      // (the plume is thin, and it stops short of the height of the road: you drive behind the falls, and you have to be able to see where)
        vA = a0 * smoothstep(0.0, 0.1, ph) * (1.0 - ph) * smoothstep(2000.0, 1200.0, -mv.z) * smoothstep(5.0, 26.0, -mv.z);      // (and it lets go as it comes up to the eye: a puff does not fill the screen)
        vR = vec2(seed.x * 6.283 + ph * (seed.y - 0.5) * 2.4, seed.y);
        gl_PointSize = (clamp(size * 520.0 / -mv.z, 0.0, 230.0)) * uPxK; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `precision highp float; uniform sampler2D uNrm; uniform vec3 uCol; varying float vA; varying vec2 vR;
      void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c) * 2.0, cs = cos(vR.x), sn = sin(vR.x); vec2 r = vec2(c.x * cs - c.y * sn, c.x * sn + c.y * cs);
        float n = texture2D(uNrm, r * 0.33 + vR.y * 7.0).a, m = texture2D(uNrm, r * 0.9 + vR.y * 3.0).a;
        float a = (1.0 - smoothstep(0.2, 1.0, d + (n - 0.5) * 0.8 + (m - 0.5) * 0.3)) * vA; if (a < 0.004) discard; gl_FragColor = vec4(uCol * (0.92 + 0.16 * n), a); }`,
  });
  const mist = new Points(mg, mistMat);
  mist.renderOrder = 6;
  mist.matrixAutoUpdate = false;
  mist.name = 'veilmist';
  S0.group.add(mist);
  // ── the rainbow ──
  const a = line[PAD],
    b = line[line.length - 1 - PAD],
    H = 88,
    OUT = 7,
    rp = [],
    rk = [],
    ri = [];
  line.forEach((q, i) => {
    for (const h of [0, H]) {
      rp.push(q.x + N.x * OUT, y0 + h, q.z + N.z * OUT);
      rk.push(q.k, h);
    }
    if (i) {
      const A = (i - 1) * 2;
      ri.push(A, A + 1, A + 2, A + 1, A + 3, A + 2);
    }
  });
  const rg = new BufferGeometry();
  rg.setAttribute('position', new BufferAttribute(new Float32Array(rp), 3));
  rg.setAttribute('kh', new BufferAttribute(new Float32Array(rk), 2));
  rg.setIndex(ri);
  rg.computeBoundingSphere();
  rg.computeBoundingBox();
  const bowMat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: NormalBlending,
    side: DoubleSide, // (laid over the mist as colour, not added to it as light: added to white it is white)
    uniforms: { uSun: { value: new Vector3(0.4, 0.6, 0.5) }, uGain: { value: 0 } },
    vertexShader:
      'attribute vec2 kh; varying vec3 vW; varying vec2 vK; void main(){ vK = kh; vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }',
    fragmentShader: `precision highp float; uniform vec3 uSun; uniform float uGain; varying vec3 vW; varying vec2 vK;
      vec3 hue(float h){ return clamp(abs(fract(h + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }
      void main(){ vec3 V = normalize(vW - cameraPosition); float ang = degrees(acos(clamp(dot(V, -normalize(uSun)), -1.0, 1.0))), t = (ang - 39.8) / 2.6;      // violet inside at 40°, red outside at 42°
        float band = smoothstep(0.0, 0.2, t) * (1.0 - smoothstep(0.8, 1.0, t)), inner = (1.0 - smoothstep(-9.0, 0.0, t - 0.0)) * 0.0;
        float mist = (1.0 - smoothstep(22.0, 86.0, vK.y)) * smoothstep(0.0, 3.0, vK.y) * smoothstep(0.05, 0.5, vK.x);
        float al = (band + inner) * mist * uGain * 0.42; if (al < 0.003) discard; gl_FragColor = vec4(hue(0.76 * (1.0 - t)), al); }`,
  });
  const bow = new Mesh(rg, bowMat);
  bow.matrixAutoUpdate = false;
  bow.renderOrder = 7;
  bow.name = 'veilbow';
  S0.group.add(bow);
  void a;
  void b;
  // ── the spray ──
  const spray = new Sparks(900);
  S0.group.add(spray.points);
  let acc = 0,
    acc2 = 0;
  const mid = em[em.length >> 1] || line[line.length >> 1];
  return {
    /** drops thrown up where the water lands, for as long as anybody is near enough to see them */
    tick(dt, eye) {
      if (eye && em.length && (eye.x - mid.x) ** 2 + (eye.z - mid.z) ** 2 < 420 * 420) {
        acc += dt * 300;
        while (acc >= 1) {
          acc -= 1;
          const q = em[(Math.random() * em.length) | 0],
            o = Math.random() * 6 - 2,
            big = Math.random() < 0.2,
            v = 2 + Math.random() * 5;
          spray.burst(
            big ? 4 : 2,
            q.x + N.x * o + T.x * (Math.random() * 2 - 1),
            y0 + 0.3,
            q.z + N.z * o + T.z * (Math.random() * 2 - 1),
            N.x * v,
            big ? 10 : 6,
            N.z * v,
            big ? 7 : 4.5,
            0.9,
            1.0,
            1.0,
            big ? 1.5 : 1.0,
            big ? 0.2 : 0.13,
            13,
            0.7,
          );
        }
      }
      // and where the breakers come ashore: small splashes along the lake's edge, near whoever is watching
      const sh = S0.veilShore;
      if (eye && sh && sh.length) {
        acc2 += dt * 90;
        while (acc2 >= 1) {
          acc2 -= 1;
          const q = sh[(Math.random() * sh.length) | 0];
          if ((eye.x - q.x) ** 2 + (eye.z - q.z) ** 2 > 190 * 190) continue;
          spray.burst(
            3,
            q.x - N.x * (0.5 + Math.random() * 1.5) + T.x * (Math.random() * 2 - 1),
            y0 + 0.15,
            q.z - N.z * (0.5 + Math.random() * 1.5) + T.z * (Math.random() * 2 - 1),
            N.x * 1.2,
            2.6,
            N.z * 1.2,
            1.6,
            0.9,
            1.0,
            1.0,
            0.7,
            0.1,
            11,
            0.6,
          );
        }
      }
      spray.update(dt);
    },
    /** the daylight on all of it: `c` the colour and strength of the light (Rapids.js `_tint`), `sun` where the sun is */
    light(c, sun) {
      foamMat.uniforms.uTint.value.set(c[0], c[1], c[2]);
      mistMat.uniforms.uCol.value.set(c[0] * 1.2, c[1] * 1.28, c[2] * 1.28);
      if (sun) bowMat.uniforms.uSun.value.copy(sun);
      const lum = (c[0] + c[1] + c[2]) / 3;
      bowMat.uniforms.uGain.value = clamp((sun ? sun.y : 0.5) * 4, 0, 1) * clamp((lum - 0.3) * 2.2, 0, 1);
    },
  };
}
