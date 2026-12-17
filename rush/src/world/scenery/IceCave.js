// THE ICE CAVE UNDER MIRROR LAKE (Frostbite). The owner, of the old flooded road seven metres down: "it it not nearly deep
// enough", "it looks weirdly artifical down there, I want it to feel like we fell into a ice cave, more natural curved and angled
// ground, ice, and we are driving back out". The route `Under the Ice` (track/layouts/frostbite.js) says where the floor is; it
// is not drawn as a road (`hidden`), this draws the cave round it:
//  · ONE SHELL, swept along the route a row at a time: each row a closed loop (the floor, which is the road exactly where the
//    road is, curving up at each side into walls of blue ice and rock that arch over), pushed in and out by noise so that no
//    wall is straight and no ceiling flat. Where the loop would rise under the lake it stops at the lake's ice (`SKY`), and that
//    part is left open: the lake is the ceiling, lit from above, the hole in it the brightest thing down here. Beyond the lake's
//    edge the cave has a roof of its own: under the first bend a bank of ice and snow over the basin the cars fall into (a car
//    leaves the hole going straight on and lands well out beyond the lake's edge, see the layout), then rock under the frozen
//    sea, and at the end a cut open to the sky up which the road climbs out to the far shore.
//    Icicles hang from every roof and from the lake's ice along the walls, and boulders lie at the foot of the walls: all in
//    the same mesh, so the cave is ONE draw, and it is drawn only within 260 m of the cave (`cull`).
//  · The lake's sides (from lakeA to where the lake ends): ice cliffs from the frozen sea up under the edge of the lake's ice,
//    where world/Extras.js `underStep` drew flat dark walls. One more draw, always.
//  · The world's sheet of ground ice lies at 0, over most of the cave: it is cut away (render/Ground.js `cut`) wherever the cave
//    is open at that height, while the cave is drawn.
// The light down here is worked out once, per vertex, and kept in the `cave` attribute: x how much of the sky's light reaches
// that point (under the lake's ice, near the hole, out in the cut: much; under the rock: little), y how much the ice glows with
// light come through it. The shell's back faces are its outside (the bank seen from the lake, a cut's lip): snow, fully lit.
import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  DoubleSide,
  Group,
  LinearFilter,
  Mesh,
  MeshStandardMaterial,
  RedFormat,
  Sphere,
  UnsignedByteType,
  Vector3,
} from 'three';
import { spent, slots } from '../../core/Slice.js';
import { makeRng, fbm3, noise3, clamp, smoothstep, lerp } from '../../core/math.js';
import { TrackFrame } from '../../track/Track.js';
import { iceLook } from '../../render/Ice.js';
import { addHook } from '../../render/Graphics.js';
import { normalsSteps } from '../NormalsSteps.js';

const SKY = 7.85; // the underside of the lake's ice where the cave meets it (the lake's surface is at 8: nothing of the cave may stand higher there)
const EDGE_IN = 43, // metres out from the lake's middle line: within this the lake's ice is overhead
  EDGE_OUT = 45, // and beyond this it is not (between: a ledge of ice tucked under the lake's edge, never open)
  RAIL_CLEAR = 46.5; // (and the bank over the basin stays down at the lake's level as far as this, so the lake's rail stands clear of it)
// the loop of a row, in order (counter-clockwise looking along the road): the floor from left to right, the right cove and wall,
// the arch over from right to left, the left wall and cove back down
const KB = 8,
  KC = 4,
  KW = 3,
  KA = 10,
  N = KB + 1 + KC + KW + (KA - 1) + KW + KC,
  I_RT = KB + KC + KW, // the right (inner) wall's top
  I_LT = I_RT + KA, // the left (outer) wall's top
  ROLE = [];
for (let i = 0; i < N; i++) ROLE.push(i <= KB ? 0 : i <= KB + KC ? 1 : i <= I_RT ? 2 : i < I_LT ? 3 : i < I_LT + KW ? 2 : 1); // floor, cove, wall, arch
const SL = slots(42);
// THE LIGHT DOWN HERE, IN ONE PLACE (16 December). The owner, of all the game's dark places: "general ambient lighting was jacked up
// without be asking for it", "shadows are fun, exciting", "work to bold colors and away from neutral greyed out bland lighting".
// As first built the whole cave was lit at a third to a half of the sky's light, the deep floor and the rock tunnel included,
// with a fifth of the sky's light kept even where none reaches, and the ice glowed in its own pale colour: one even, pale blue-grey
// from wall to wall (measured on his card, seat views 400-600 m along the route: mean brightness 0.41-0.54, spread 0.14-0.19,
// saturation 0.39-0.55; after: 0.20-0.39, 0.14-0.20, 0.72-0.94). Now the light comes from
// where it comes from: down through the lake's ice (bright under it, falling away fast with depth), in at the hole (a pool
// round the foot of the fall), from the cut at the end; the ice glows a deep, saturated blue where light comes through it,
// and the floor of the deep basin and the tunnel is dark between, for the car's own lamps (which switch on by brightness).
// Old values in brackets, so any one can be put back.
const LIGHT = {
  deep: 0.1, // (0.4) the share of the light through the lake's ice that still reaches the deepest point
  fall: 11, // (16) metres of depth under the lake's ice over which that light falls away
  hole: 0.8, // (0.55) the light that falls in at the hole, round it
  floor: 0.05, // (0.2) the sky's indirect light kept where none of it reaches (a floor, so nothing is ever flat black)
  tint: [0.3, 0.64, 1.0], // ([1, 1, 1]) the ice's glow: light come through thick ice is a deep blue, not the ice's pale colour
  gain: 1.25, // (1) and its strength
  thru: [0.34, 0.66, 1.0], // ([1, 1, 1]) the colour of the sky's and the sun's light come down through the ice, where only part of it gets in (white where it all does)
  // (and the sun's own light, as a beam, falls away as the square of the share that gets in (it was in step with it): a wall twenty
  //  metres down under the lake took a third of the low sun's full light and stood out as a white haze beside the road)
  spec: 0.3, // (1) the sky seen mirrored in the glossy ice: a cave's walls see each other, not the open sky (it was a pale sheen on every wall)
};

/** One row's loop in the road's own section: [across, up] for each point. */
function loop(w, yf, P) {
  const pts = [];
  for (let k = 0; k <= KB; k++) pts.push([-w + (2 * w * k) / KB, yf]);
  for (let i = 1; i <= KC; i++) {
    const f = (i / KC) * Math.PI * 0.5;
    pts.push([w + P.mR * Math.sin(f), yf + P.hR * (1 - Math.cos(f))]);
  }
  for (let i = 1; i <= KW; i++) pts.push([w + P.mR, yf + P.hR + ((P.Hr - P.hR) * i) / KW]);
  const aR = w + P.mR,
    yR = yf + P.Hr,
    aL = -(w + P.mL),
    yL = yf + P.Hl;
  for (let i = 1; i < KA; i++) {
    const s = i / KA;
    pts.push([aR + (aL - aR) * s, yR + (yL - yR) * s + P.crown * Math.sin(Math.PI * s)]);
  }
  for (let i = 0; i < KW; i++) pts.push([aL, yf + P.Hl + ((P.hL - P.Hl) * i) / KW]);
  for (let i = KC; i >= 1; i--) {
    const f = (i / KC) * Math.PI * 0.5;
    pts.push([-w - P.mL * Math.sin(f), yf + P.hL * (1 - Math.cos(f))]);
  }
  return pts;
}

export function* iceCave(S = this) {
  if (spent()) yield;
  const T = S.track,
    r = (T.routes || []).find((x) => x.under && x.hidden);
  if (!r) return;
  const F = new TrackFrame(),
    G = new TrackFrame(),
    rng = makeRng(907),
    n = r.count,
    tOf = (j) => (r.toMain(j) - r.uA) / (r.uB - r.uA),
    UP = new Vector3(0, 1, 0);
  // what each row is: 'mound' (the basin under the bank), 'chute' (the funnel, still under the lake's ice), 'tunnel' (under
  // the frozen sea), 'trench' (open to the sky, the climb out) and 'bank' (out: the road at the far shore, the bank under it)
  const kind = (j, yf) => {
    const t = tOf(j);
    return t < 0.4 ? 'mound' : t < 0.68 ? 'chute' : yf < -8 ? 'tunnel' : yf < 0.3 ? 'trench' : 'bank';
  };
  let j0 = 0;
  while (j0 < n - 1 && tOf(j0) < 0.17) {
    if (spent(SL[12])) yield;
    j0++;
  }
  const rows = [];
  for (let j = j0; j < n; j++) {
    if (spent(SL[0])) yield;
    const i = j * 3,
      P = new Vector3(r.pos[i], r.pos[i + 1], r.pos[i + 2]),
      R = new Vector3(r.rgt[i], 0, r.rgt[i + 2]).normalize(),
      Tg = new Vector3(r.tan[i], 0, r.tan[i + 2]).normalize(),
      w = r.halfWidth[i / 3],
      yf = P.y,
      k = kind(j, yf),
      u = r.toMain(j);
    T.frameAt(u, F);
    const c = (P.x - F.px) * F.rx + (P.z - F.pz) * F.rz, // the road's middle, across the lake's
      fhw = F.halfWidth,
      nz = (s) => fbm3(P.x * s + 11.3, 3.7, P.z * s - 5.1, 3); // (along the road: the cave widens and narrows, rises and falls)
    let p;
    if (k === 'mound' || k === 'chute')
      p = {
        mL: Math.max(4 + 5 * nz(0.02), c - w + 47 + 3 * nz(0.05)), // (the outside wall: always out past the lake's edge)
        hL: 2.5 + 2 * nz(0.04),
        Hl: 14 + 6 * nz(0.03),
        mR: 3 + 4 * nz(0.03),
        hR: 2 + 2.5 * nz(0.06),
        Hr: 40,
        crown: 6,
      };
    else if (k === 'tunnel') {
      const room = -1.6 - yf; // (from the floor to the rock under the frozen sea)
      p = {
        mL: 3 + 3 * nz(0.05),
        hL: 2 + 1.5 * nz(0.07),
        Hl: room * (0.55 + 0.2 * nz(0.04)),
        mR: 2 + 1.5 * nz(0.06),
        hR: 2.5,
        Hr: room * 0.7,
        crown: room * 0.35,
      };
    } else if (k === 'trench')
      p = {
        mL: 3 + 2 * nz(0.06),
        hL: Math.min(3.5, -yf * 0.45),
        Hl: -0.02 - yf,
        mR: 2.2 + 1.2 * nz(0.05),
        hR: Math.min(3, (SKY - yf) * 0.3),
        Hr: SKY - yf,
        crown: 0,
      };
    else {
      const d = yf + 1; // (down to below the sea's ice)
      p = { mL: 3 + d * 1.1, hL: -d * 0.35, Hl: -d, mR: 0.3, hR: Math.max(0.02, Math.min(1, SKY - yf)), Hr: Math.max(0.04, SKY - yf), crown: 0 };
    }
    rows.push({ j, P, R, Tg, w, yf, k, u, c, fhw, t: tOf(j), base: loop(w, yf, p), p });
  }
  if (rows.length < 4) return;
  // THE CUT, A GORGE (round 2: it was a trench in a box, straight walls and a level rim). Its outer wall leans in over the road
  // near the mouth and bulges elsewhere, and ends in a rounded crest of wind-blown snow standing over the frozen sea, its height
  // and width undulating, a lip of snow running out from it on to the sea; the lake's cliff on the other side leans out over
  // it. The arch's points (not drawn here) sit on the lip's far end.
  {
    const t0 = rows.findIndex((w) => w.k === 'trench');
    for (let ri = Math.max(0, t0); ri < rows.length; ri++) {
      if (spent(SL[41])) yield;
      const row = rows[ri];
      if (row.k !== 'trench') continue;
      const d = (ri - t0) * r.ds,
        mouth = 1 - smoothstep(clamp(d / 34, 0, 1)),
        n1 = fbm3(row.P.x * 0.05, 4.4, row.P.z * 0.05, 3),
        n2 = fbm3(row.P.x * 0.11, 9.2, row.P.z * 0.11, 2),
        deep = clamp(-row.yf / 6, 0, 1),
        B = row.base,
        aL = B[I_LT][0],
        crest = 0.3 + 1.4 * n2,
        ov = (3.4 * mouth + 1.6 * n1) * deep;
      B[I_LT] = [aL - (2.2 + 3.2 * n1), -0.25];
      B[I_LT + 1] = [aL + ov * 0.7 - 0.5, crest];
      B[I_LT + 2] = [aL + ov, lerp(row.yf + row.p.hL, crest, 0.55)];
      B[I_RT] = [B[I_RT][0] - (0.6 + 2.2 * n2) * deep, SKY];
      B[I_RT - 1] = [B[I_RT - 1][0] - (0.3 + 1.4 * n1) * deep, B[I_RT - 1][1]];
    }
  }
  yield;

  // ── where every point of every row ends up ─────────────────────────────────────────────────────────────────────────
  // (`open`: under the lake's ice, at its underside, where no face of the cave is drawn; and in the cut and out of it, the
  //  part of the loop that would be its roof)
  const roof = (x, z) => -1.4 - 2.6 * fbm3(x * 0.045, 1.9, z * 0.045, 3), // the rock under the frozen sea, never flat
    // (the bank over the basin: it rises from behind the lake's rail, never over it (RAIL_CLEAR), to some ten metres, and goes
    //  down to the frozen sea sixty metres out; drifted, never smooth)
    bank = (L, x, z) => {
      const k = smoothstep(clamp((L - RAIL_CLEAR) / 9, 0, 1));
      return (
        SKY -
        0.1 +
        2.9 * k -
        Math.max(0, L - 56) * 0.235 +
        k * (2.4 * (fbm3(x * 0.03, 7.1, z * 0.03, 3) - 0.5) + 0.6 * (fbm3(x * 0.11, 2.3, z * 0.11, 2) - 0.5))
      );
    };
  const NR = rows.length,
    X = new Float32Array(NR * N * 3),
    LAT = new Float32Array(NR * N),
    OPEN = new Uint8Array(NR * N),
    v = new Vector3();
  let uh = rows[0].u;
  for (let ri = 0; ri < NR; ri++) {
    if (spent(SL[1])) yield;
    const row = rows[ri],
      { P, R, yf, base, k } = row,
      amp = k === 'bank' ? 0.7 : k === 'trench' ? 2.6 : 3.1,
      mb = smoothstep(clamp((row.t - 0.36) / 0.08, 0, 1)); // (the bank over the basin comes down into the rock over 70 m)
    for (let i = 0; i < N; i++) {
      if (spent(SL[2])) yield;
      const [a, y] = base[i],
        role = ROLE[i];
      v.copy(P)
        .addScaledVector(R, a)
        .addScaledVector(UP, y - yf);
      if (role > 0) {
        // in or out along the loop's own normal (+: into the rock). A cove only ever goes back: nothing comes up into the road.
        const [a0, y0] = base[(i + N - 1) % N],
          [a1, y1] = base[(i + 1) % N];
        let na = y1 - y0,
          ny = -(a1 - a0);
        const l = Math.hypot(na, ny) || 1;
        na /= l;
        ny /= l;
        const big = fbm3(v.x * 0.032, v.y * 0.05, v.z * 0.032, 3) - 0.5,
          small = fbm3(v.x * 0.14 + 3.1, v.y * 0.18, v.z * 0.14, 2) - 0.5;
        let d = (big * 2 * amp + small * 1.4) * (role === 1 ? 0.6 : 1);
        if (role === 1) d = Math.abs(d) + 0.15;
        v.addScaledVector(R, na * d).addScaledVector(UP, ny * d);
        v.addScaledVector(row.Tg, (fbm3(v.x * 0.07, v.y * 0.07 + 5, v.z * 0.07, 2) - 0.5) * (role === 1 ? 0.6 : 2.2));
      }
      // (and nothing of a wall hangs over the road below the height of a car and a half, however the noise fell)
      if (role > 0) {
        const ax = (v.x - P.x) * R.x + (v.z - P.z) * R.z,
          lim = row.w + 0.5;
        if (Math.abs(ax) < lim && v.y - yf < 4) v.addScaledVector(R, Math.sign(ax || 1) * lim - ax);
      }
      // across the lake: is this point under its ice, at its edge or out beyond it?
      T.locate(v.x, v.y, v.z, uh, G);
      uh = G.u;
      const lat = G.d,
        L = Math.abs(lat),
        o = ri * N + i;
      let cap = Infinity,
        open = 0;
      if (k === 'tunnel') cap = roof(v.x, v.z);
      else if (L <= EDGE_OUT || (L <= RAIL_CLEAR && (k === 'mound' || k === 'chute'))) cap = SKY;
      else if (k === 'mound' || k === 'chute') cap = lerp(bank(L, v.x, v.z), roof(v.x, v.z), mb);
      if (v.y >= cap) {
        v.y = cap;
        if (cap === SKY && L <= EDGE_IN && (k === 'mound' || k === 'chute')) open = 1;
      }
      if ((k === 'trench' || k === 'bank') && (i === I_RT || i === I_LT || ROLE[i] === 3)) open = 1;
      if (k === 'trench' && i === I_LT) v.y = Math.min(v.y, -0.25); // (the snow lip runs out under the frozen sea's edge)
      X[o * 3] = v.x;
      X[o * 3 + 1] = v.y;
      X[o * 3 + 2] = v.z;
      LAT[o] = lat;
      OPEN[o] = open;
    }
    // (in the cut, and out of it, there is no arch: its points sit on the outer wall's top, so the faces it would make have no area)
    if (k === 'trench' || k === 'bank')
      for (let i = I_RT + 1; i < I_LT; i++) {
        if (spent(SL[13])) yield;
        const o = ri * N + i,
          t = ri * N + I_LT;
        X[o * 3] = X[t * 3];
        X[o * 3 + 1] = X[t * 3 + 1];
        X[o * 3 + 2] = X[t * 3 + 2];
      }
  }
  yield;

  // ── light and colour ───────────────────────────────────────────────────────────────────────────────────────────────
  // how far along the road (metres) each row is from one with sky over it
  const sky = rows.map((rw) => (rw.k === 'tunnel' ? Infinity : 0));
  for (let ri = 1; ri < NR; ri++) {
    if (spent(SL[14])) yield;
    sky[ri] = Math.min(sky[ri], sky[ri - 1] + r.ds);
  }
  for (let ri = NR - 2; ri >= 0; ri--) {
    if (spent(SL[15])) yield;
    sky[ri] = Math.min(sky[ri], sky[ri + 1] + r.ds);
  }
  const holes = T.holes.map((h) => {
    T.frameAt(h.u, F);
    return { x: F.px + F.rx * h.a, z: F.pz + F.rz * h.a, r: h.r };
  });
  const holeLight = (x, z) => {
    let m = 0;
    for (const h of holes) {
      const d2 = (x - h.x) ** 2 + (z - h.z) ** 2,
        s = h.r + 7;
      m = Math.max(m, Math.exp(-d2 / (2 * s * s)));
    }
    return m;
  };
  const COL = new Float32Array(NR * N * 3),
    CAV = new Float32Array(NR * N * 2);
  const ICE = [0.58, 0.82, 1.0],
    ROCK = [0.26, 0.29, 0.33],
    SNOW = [0.93, 0.96, 1.0],
    POOL = [0.4, 0.64, 0.88],
    FROST = [0.66, 0.8, 0.94],
    WORN = [0.46, 0.66, 0.9];
  const mix3 = (A, B, t, out, o) => {
    out[o] = A[0] + (B[0] - A[0]) * t;
    out[o + 1] = A[1] + (B[1] - A[1]) * t;
    out[o + 2] = A[2] + (B[2] - A[2]) * t;
  };
  for (let ri = 0; ri < NR; ri++) {
    if (spent(SL[3])) yield;
    const row = rows[ri],
      k = row.k;
    for (let i = 0; i < N; i++) {
      if (spent(SL[4])) yield;
      const o = ri * N + i,
        x = X[o * 3],
        y = X[o * 3 + 1],
        z = X[o * 3 + 2],
        L = Math.abs(LAT[o]),
        role = ROLE[i];
      // the sky's light
      let ls, ld;
      if (k === 'mound' || k === 'chute') {
        ls = L <= EDGE_IN ? 1 : Math.exp(-(L - EDGE_IN) / 14);
        ld = LIGHT.deep + (1 - LIGHT.deep) * Math.exp(-(SKY - y) / LIGHT.fall);
      } else if (k === 'tunnel') {
        ls = 0.85 * Math.exp(-sky[ri] / 18);
        ld = 1;
      } else {
        ls = 1;
        ld = k === 'bank' ? 1 : 0.72 + 0.28 * clamp((y + 10) / 10, 0, 1);
      }
      const lh = holeLight(x, z),
        lit = clamp(ls * ld + LIGHT.hole * lh, 0.05, 1);
      // what it is made of
      let ice = 1;
      if (role === 0) {
        const a = (x - row.P.x) * row.R.x + (z - row.P.z) * row.R.z,
          mid = 1 - Math.abs(a) / Math.max(1, row.w),
          f = fbm3(x * 0.05, 0.5, z * 0.05, 3);
        if (k === 'mound') mix3(POOL, FROST, smoothstep(clamp((f - 0.45) / 0.25, 0, 1)) * 0.7, COL, o * 3);
        else if (k === 'bank') mix3(SNOW, FROST, 0.35 + 0.5 * smoothstep(clamp(mid * 1.6, 0, 1)), COL, o * 3);
        else mix3(FROST, WORN, smoothstep(clamp((mid - 0.25) / 0.5, 0, 1)) * (0.6 + 0.4 * f), COL, o * 3); // (the middle worn clear, a lane)
        ice = 0.5;
      } else if (role === 1) {
        const rock = smoothstep(clamp((fbm3(x * 0.09, y * 0.12, z * 0.09, 3) - 0.48) / 0.12, 0, 1));
        mix3(SNOW, ROCK, rock * 0.85, COL, o * 3);
        ice = 0.4 * (1 - rock);
      } else if (k === 'bank' || (k === 'trench' && (i === I_LT || i === I_LT + 1))) {
        mix3(SNOW, FROST, 0.25 * fbm3(x * 0.1, y * 0.1, z * 0.1, 2), COL, o * 3);
        ice = 0.1;
      } else {
        // walls and roof: blue ice, with bands of rock frozen into it, more of them the deeper
        const band = noise3(x * 0.018, y * 0.42 + fbm3(x * 0.03, 2.2, z * 0.03, 2) * 3.4, z * 0.018),
          rock = clamp(smoothstep(clamp((band - 0.56) / 0.14, 0, 1)) + smoothstep(clamp((-4 - y) / 16, 0, 1)) * 0.55, 0, 1);
        mix3(ICE, ROCK, rock, COL, o * 3);
        ice = 1 - rock * 0.85;
      }
      CAV[o * 2] = k === 'bank' ? 1 : lit;
      CAV[o * 2 + 1] = k === 'bank' ? 0.03 : ice * (0.34 * ls * (0.4 + 0.6 * ld) + 0.3 * lh) * (role === 0 ? 0.6 : 1);
    }
  }
  yield;

  // ── the shell: two triangles between each pair of rows for each step round the loop, wound to face the inside ──────────
  const pos = [],
    col = [],
    cav = [],
    idx = [];
  for (let o = 0; o < NR * N; o++) {
    if (spent(SL[5])) yield;
    pos.push(X[o * 3], X[o * 3 + 1], X[o * 3 + 2]);
    col.push(COL[o * 3], COL[o * 3 + 1], COL[o * 3 + 2]);
    cav.push(CAV[o * 2], CAV[o * 2 + 1]);
  }
  const tri = (a, b, c) => {
    if (OPEN[a] && OPEN[b] && OPEN[c]) return; // (the lake's own ice is the ceiling there)
    idx.push(a, b, c);
  };
  for (let ri = 0; ri < NR - 1; ri++) {
    if (spent(SL[6])) yield;
    // (where the tunnel comes out into the cut, its roof ends: nothing from the roof's last row to the cut's open top. The
    //  lintel below closes the roof's end up to the frozen sea.)
    const mouth = rows[ri].k === 'tunnel' && rows[ri + 1].k === 'trench';
    for (let i = 0; i < N; i++) {
      if (spent(SL[16])) yield;
      if (mouth && i >= I_RT && i < I_LT) continue;
      const i1 = (i + 1) % N,
        A = ri * N + i,
        B = ri * N + i1,
        C = A + N,
        D = B + N;
      tri(A, B, C);
      tri(B, D, C);
    }
  }
  // the back of the cave, behind the hole: the loop drawn in to a point well behind it, in two steps, bulging
  {
    const r0 = rows[0],
      base = pos.length / 3,
      cx = [0, 0, 0];
    for (let i = 0; i < N; i++) {
      if (spent(SL[18])) yield;
      for (let e = 0; e < 3; e++) {
        if (spent(SL[17])) yield;
        cx[e] += X[i * 3 + e] / N;
      }
    }
    const back = (x, y, z, k) => {
      const f = fbm3(x * 0.06, y * 0.06, z * 0.06, 2) - 0.5;
      return [x - r0.Tg.x * k * (1 + f), Math.min(SKY - 0.2, y + f * 2), z - r0.Tg.z * k * (1 + f)];
    };
    for (let i = 0; i < N; i++) {
      if (spent(SL[19])) yield;
      const p = back(lerp(X[i * 3], cx[0], 0.5), lerp(X[i * 3 + 1], cx[1], 0.5), lerp(X[i * 3 + 2], cx[2], 0.5), 7);
      pos.push(...p);
      col.push(...(i <= KB ? SNOW : ICE));
      cav.push(0.35, 0.16);
    }
    pos.push(...back(cx[0], cx[1], cx[2], 12));
    col.push(...ICE);
    cav.push(0.25, 0.12);
    const tip = base + N,
      a = new Vector3(),
      b = new Vector3(),
      c = new Vector3(),
      face = (i, j, k) => {
        a.fromArray(pos, i * 3);
        b.fromArray(pos, j * 3).sub(a);
        c.fromArray(pos, k * 3).sub(a);
        b.cross(c);
        if (b.x * r0.Tg.x + b.z * r0.Tg.z < 0) idx.push(i, k, j);
        else idx.push(i, j, k);
      };
    for (let i = 0; i < N; i++) {
      if (spent(SL[20])) yield;
      const i1 = (i + 1) % N;
      face(i, i1, base + i);
      face(i1, base + i1, base + i);
      face(base + i, base + i1, tip);
    }
  }
  // the lintel over the mouth: the roof's last row taken up to just under the frozen sea. Not a flat face: it bellies out over
  // the mouth and back, a lip of ice with snow along its top edge, and short icicles hang from it (the road is six metres under).
  const hangs = [];
  for (let ri = 0; ri < NR - 1; ri++) {
    if (spent(SL[38])) yield;
    if (rows[ri].k !== 'tunnel' || rows[ri + 1].k !== 'trench') continue;
    const b0 = pos.length / 3,
      Tg = rows[ri].Tg,
      M = I_LT - I_RT + 1,
      a = new Vector3(),
      b = new Vector3(),
      c = new Vector3();
    for (let i = I_RT; i <= I_LT; i++) {
      if (spent(SL[34])) yield;
      const o = ri * N + i,
        x = X[o * 3],
        y = X[o * 3 + 1],
        z = X[o * 3 + 2],
        f = fbm3(x * 0.2, 3.3, z * 0.2, 2) - 0.5,
        out = 1.1 + 1.6 * f;
      pos.push(x + Tg.x * out, (y - 0.05) / 2 + f * 0.8, z + Tg.z * out);
      col.push(COL[o * 3], COL[o * 3 + 1], COL[o * 3 + 2]);
      cav.push(0.8, 0.12);
    }
    for (let i = I_RT; i <= I_LT; i++) {
      if (spent(SL[35])) yield;
      const o = ri * N + i,
        x = X[o * 3],
        z = X[o * 3 + 2],
        f = fbm3(x * 0.15, 8.1, z * 0.15, 2) - 0.5;
      pos.push(x + Tg.x * (0.3 + f), -0.05 - Math.abs(f) * 0.5, z + Tg.z * (0.3 + f));
      col.push(...SNOW);
      cav.push(1, 0.05);
    }
    const quad = (A, B, C, D) => {
      for (const [p, q, r2] of [
        [A, B, C],
        [B, D, C],
      ]) {
        a.fromArray(pos, p * 3);
        b.fromArray(pos, q * 3).sub(a);
        c.fromArray(pos, r2 * 3).sub(a);
        b.cross(c);
        if (b.x * Tg.x + b.z * Tg.z < 0) idx.push(p, r2, q);
        else idx.push(p, q, r2);
      }
    };
    for (let i = 0; i < M - 1; i++) {
      if (spent(SL[36])) yield;
      quad(ri * N + I_RT + i, ri * N + I_RT + i + 1, b0 + i, b0 + i + 1);
      quad(b0 + i, b0 + i + 1, b0 + M + i, b0 + M + i + 1);
    }
    for (let i = I_RT + 1; i < I_LT; i++) {
      if (spent(SL[37])) yield;
      const o = ri * N + i,
        room = X[o * 3 + 1] - rows[ri].yf - 4.8;
      if (room > 0.5 && rng() < 0.7)
        hangs.push([X[o * 3] + Tg.x * 0.6, X[o * 3 + 1] + 0.1, X[o * 3 + 2] + Tg.z * 0.6, Math.min(1.8, room) * (0.4 + 0.6 * rng())]);
    }
  }
  yield;

  // ── icicles from every roof and from the lake's ice along the walls; boulders at the foot of the walls ──────────────
  // AN ICICLE: a tapered cone of seven sides in four rings, its top sunk into the ice it hangs from, thick at the root (a fifth
  // of its length and more) and drawn out to a point, a little bent; its own clear blue (the Ice material's bare ice), glowing
  // with the light come through it, the tip paler. (They were thin white slivers, some on walls, pointing nowhere.)
  const hang = (x, y, z, len, lit) => {
    const b0 = pos.length / 3,
      lx = (rng() - 0.5) * 0.1,
      lz = (rng() - 0.5) * 0.1,
      rb = 0.08 + len * (0.1 + 0.05 * rng()),
      S7 = 7;
    const rings = [
      [0.45, 1.05, [0.5, 0.76, 0.98]],
      [-0.12 * len, 1.0, [0.42, 0.7, 0.96]],
      [-0.4 * len, 0.62 + 0.15 * rng(), [0.4, 0.69, 0.96]],
      [-0.72 * len, 0.3, [0.5, 0.78, 1.0]],
    ];
    const ph = rng() * 6.283;
    for (const [dy, sc, c] of rings)
      for (let k = 0; k < S7; k++) {
        const ang = ph + (k / S7) * Math.PI * 2,
          rr = rb * sc * (0.8 + 0.35 * rng());
        pos.push(x + Math.cos(ang) * rr + lx * -dy, y + dy, z + Math.sin(ang) * rr + lz * -dy);
        col.push(...c);
        cav.push(lit, 0.34);
      }
    pos.push(x + lx * len, y - len, z + lz * len);
    col.push(0.62, 0.86, 1.0);
    cav.push(lit, 0.5);
    for (let q = 0; q < 3; q++)
      for (let k = 0; k < S7; k++) {
        const k1 = (k + 1) % S7,
          A = b0 + q * S7 + k,
          B = b0 + q * S7 + k1;
        idx.push(A, B, B + S7, A, B + S7, A + S7); // (wound to face out)
      }
    const tipI = b0 + 4 * S7;
    for (let k = 0; k < S7; k++) idx.push(b0 + 3 * S7 + k, b0 + 3 * S7 + ((k + 1) % S7), tipI);
  };
  const nShell = idx.length; // (everything before this is the shell, the back of the cave and the lintel; after, icicles and stones)
  let nIce = 0,
    nRock = 0;
  // They hang only where the ice faces DOWN (a roof, an overhang, the ledge under the lake's edge; never a wall), in clusters
  // where the water drips (a slow noise over the roof: none in the dry stretches, many under a wet patch), one long one and
  // a few short round it, as long as the room under them allows: metres in the basin, a hand's breadth over the road in the tunnel.
  const nv = new Vector3(),
    e1 = new Vector3(),
    e2 = new Vector3();
  for (let ri = 1; ri < NR - 1; ri++) {
    if (spent(SL[7])) yield;
    const row = rows[ri];
    if (row.k === 'bank') continue;
    for (let i = KB + 1; i < N; i++) {
      if (spent(SL[21])) yield;
      const o = ri * N + i;
      if (OPEN[o] || ROLE[i] === 1) continue;
      const iA = ri * N + ((i + 1) % N),
        iB = ri * N + ((i + N - 1) % N);
      e1.set(X[iA * 3] - X[iB * 3], X[iA * 3 + 1] - X[iB * 3 + 1], X[iA * 3 + 2] - X[iB * 3 + 2]);
      e2.set(X[(o + N) * 3] - X[(o - N) * 3], X[(o + N) * 3 + 1] - X[(o - N) * 3 + 1], X[(o + N) * 3 + 2] - X[(o - N) * 3 + 2]);
      nv.crossVectors(e1, e2);
      const l = nv.length();
      if (!(l > 1e-6) || nv.y / l > -0.72) continue; // (the inside of the loop is on this side: down means a roof)
      const x = X[o * 3],
        y = X[o * 3 + 1],
        z = X[o * 3 + 2],
        drip = fbm3(x * 0.07, 1.7, z * 0.07, 3);
      if (rng() > (drip - 0.44) * 2.8) continue;
      const a = (x - row.P.x) * row.R.x + (z - row.P.z) * row.R.z,
        room = y - (Math.abs(a) < row.w + 1.5 ? row.yf + 4.8 : row.yf + 1.0);
      if (room < 0.6) continue;
      const big = Math.min(room, (1.4 + 4.6 * rng()) * (0.6 + drip)),
        mm = 2 + Math.floor(rng() * 5);
      for (let m = 0; m < mm; m++) {
        const len = m === 0 ? big : Math.min(room, big * (0.2 + 0.55 * rng())),
          r = m === 0 ? 0 : 0.2 + 0.35 * rng(),
          an = rng() * 6.283;
        if (len < 0.35) continue;
        hang(x + Math.cos(an) * r, y + 0.1, z + Math.sin(an) * r, len, CAV[o * 2]);
        nIce++;
      }
    }
  }
  for (const [x, y, z, len] of hangs) {
    if (spent(SL[39])) yield;
    if (len > 0.4) {
      hang(x, y, z, len, 0.8);
      nIce++;
    }
  }
  // (a stone or a slumped block of ice: a ball of 42 corners pushed about by noise and squashed, smooth, not faceted)
  const ICO = (() => {
    const t = (1 + Math.sqrt(5)) / 2,
      V = [
        [-1, t, 0],
        [1, t, 0],
        [-1, -t, 0],
        [1, -t, 0],
        [0, -1, t],
        [0, 1, t],
        [0, -1, -t],
        [0, 1, -t],
        [t, 0, -1],
        [t, 0, 1],
        [-t, 0, -1],
        [-t, 0, 1],
      ].map((p) => {
        const l = Math.hypot(...p);
        return p.map((c) => c / l);
      }),
      F0 = [
        0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5,
        2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1,
      ],
      mid = new Map(),
      Fc = [];
    const m = (a, b) => {
      const k = a < b ? a + ':' + b : b + ':' + a;
      if (!mid.has(k)) {
        const p = V[a].map((c, e) => c + V[b][e]),
          l = Math.hypot(...p);
        V.push(p.map((c) => c / l));
        mid.set(k, V.length - 1);
      }
      return mid.get(k);
    };
    for (let f = 0; f < F0.length; f += 3) {
      const [a, b, c] = [F0[f], F0[f + 1], F0[f + 2]],
        ab = m(a, b),
        bc = m(b, c),
        ca = m(c, a);
      Fc.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca);
    }
    return { V, Fc };
  })();
  const stone = (x, y, z, rad, isIce, lit) => {
    const sq = 0.5 + 0.3 * rng(),
      b0 = pos.length / 3,
      C = isIce ? [0.55, 0.8, 0.98] : [0.3, 0.32, 0.36];
    for (const [a, b, c] of ICO.V) {
      const f = 0.7 + 0.55 * fbm3(a * 1.3 + x, b * 1.3, c * 1.3 + z, 2);
      pos.push(x + a * rad * f, y + b * rad * f * sq, z + c * rad * f);
      col.push(...C);
      cav.push(lit, isIce ? 0.25 : 0.02);
    }
    for (let f = 0; f < ICO.Fc.length; f++) idx.push(b0 + ICO.Fc[f]);
    nRock++;
  };
  for (let ri = 2; ri < NR - 2; ri += 1) {
    if (spent(SL[8])) yield;
    const row = rows[ri];
    if (row.k === 'bank') continue;
    // (in the gorge, more and bigger: blocks slumped from its walls at their foot, and ledges, blocks half in the wall higher up)
    const gorge = row.k === 'trench';
    for (const i of gorge ? [KB + 2, KB + 3, N - 3, N - 2, I_RT - 1, I_LT + 2] : [KB + 2, KB + 3, N - 3, N - 2]) {
      if (spent(SL[22])) yield;
      const ledge = ROLE[i] === 2;
      if (rng() > (gorge ? (ledge ? 0.14 : 0.4) : 0.09)) continue;
      const o = ri * N + i,
        x = X[o * 3],
        y = X[o * 3 + 1],
        z = X[o * 3 + 2],
        a = (x - row.P.x) * row.R.x + (z - row.P.z) * row.R.z,
        rad = ledge ? 0.8 + rng() * 1.2 : gorge ? 1 + rng() * 2.6 : 0.7 + rng() * rng() * 2.8;
      if (Math.abs(a) - rad < row.w + 0.4 || y > SKY - rad || (ledge && y - row.yf < 4.5)) continue;
      stone(x, y - rad * (ledge ? 0.1 : 0.25), z, rad, rng() < (gorge ? 0.75 : 0.45), CAV[o * 2]);
    }
  }
  yield;

  // ── the material: the lake's ice (render/Ice.js), lit as the cave says ────────────────────────────────────────────────
  const mat = S.gfx.register(new MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0, envMapIntensity: 1.25, side: DoubleSide }));
  iceLook(mat, { s1: 0.045, s2: 0.16, alpha: 1, glow: 0.08 });
  addHook(mat, (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 cave; varying vec2 vCave;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCave = cave;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vCave; vec2 gCave; vec3 gThru;')
      // (a back face is the cave's outside: the bank seen from the lake, a lip of the cut. Snow, in the open.)
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n  gCave = gl_FrontFacing ? vCave : vec2(1.0, 0.03);\n  if (!gl_FrontFacing) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.96, 1.0), 0.85);',
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * vec3(${LIGHT.tint.map((v) => v.toFixed(3)).join(', ')}) * (gCave.y * ${LIGHT.gain.toFixed(3)});`,
      )
      .replace(
        '#include <lights_fragment_begin>',
        `#include <lights_fragment_begin>\n  gThru = mix(vec3(${LIGHT.thru.map((v) => v.toFixed(3)).join(', ')}), vec3(1.0), gCave.x * gCave.x);\n  reflectedLight.directDiffuse *= gCave.x * gCave.x * gThru; reflectedLight.directSpecular *= gCave.x * gCave.x * gThru;`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `  irradiance *= mix(${LIGHT.floor.toFixed(3)}, 1.0, gCave.x) * gThru; iblIrradiance *= mix(${LIGHT.floor.toFixed(3)}, 1.0, gCave.x) * gThru; radiance *= gCave.x * gCave.x * ${LIGHT.spec.toFixed(3)};\n#include <lights_fragment_end>`,
      );
  });
  {
    const key = mat.customProgramCacheKey;
    mat.customProgramCacheKey = () => key.call(mat) + ':cave';
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  geo.setAttribute('cave', new BufferAttribute(new Float32Array(cav), 2));
  geo.setIndex(idx);
  yield* normalsSteps(geo);
  // TWO MESHES OVER THE SAME POINTS. What can be seen from outside, over the frozen sea and beyond the lake's edge (the bank over
  // the basin, the lake's side along the cut, the road out and the bank under it), is always drawn, as anything standing on the
  // ice is; the rest, the inside, only near (`cull`): from further off the frozen sea is whole again over it.
  const outIdx = [],
    inIdx = [],
    latOf = new Map(),
    lat = (i) => {
      if (i < NR * N) return LAT[i];
      let l = latOf.get(i);
      if (l === undefined) {
        T.locate(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], rows[0].u, G);
        latOf.set(i, (l = G.d));
      }
      return l;
    };
  for (let t = 0; t < idx.length; t += 3) {
    if (spent(SL[40])) yield;
    const a = idx[t],
      b = idx[t + 1],
      c = idx[t + 2],
      out =
        t < nShell && Math.max(pos[a * 3 + 1], pos[b * 3 + 1], pos[c * 3 + 1]) > 0.05 && Math.min(Math.abs(lat(a)), Math.abs(lat(b)), Math.abs(lat(c))) > 42;
    (out ? outIdx : inIdx).push(a, b, c);
  }
  const part = (ix, name) => {
    const g = new BufferGeometry();
    for (const k of ['position', 'color', 'cave', 'normal']) g.setAttribute(k, geo.getAttribute(k));
    g.setIndex(ix);
    // (the bounds of its own points, not of all of them)
    let x0 = Infinity,
      y0 = Infinity,
      z0 = Infinity,
      x1 = -Infinity,
      y1 = -Infinity,
      z1 = -Infinity;
    for (const i of ix) {
      x0 = Math.min(x0, pos[i * 3]);
      x1 = Math.max(x1, pos[i * 3]);
      y0 = Math.min(y0, pos[i * 3 + 1]);
      y1 = Math.max(y1, pos[i * 3 + 1]);
      z0 = Math.min(z0, pos[i * 3 + 2]);
      z1 = Math.max(z1, pos[i * 3 + 2]);
    }
    g.boundingSphere = new Sphere(new Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2);
    const m = new Mesh(g, mat);
    m.name = name;
    m.matrixAutoUpdate = false;
    m.castShadow = false;
    m.receiveShadow = true;
    S.group.add(m);
    return m;
  };
  const shell = part(inIdx, 'icecave'),
    outside = part(outIdx, 'icecave-outside');
  yield;

  // ── the lake's sides: ice cliffs from under the frozen sea up under the lake's edge, except where the cave is ──────────
  {
    const sp = [],
      sc = [],
      sv = [],
      si = [],
      LV = [-0.9, 1.3, 3.7, 6.0, SKY],
      LS = [-0.2, 0.7, 2.0, 3.3, 4.6, 5.9, 7.0, SKY], // (a snow apron out on the sea, then the cliff, bottom to top)
      u0 = Math.ceil(r.uA);
    let u1 = u0;
    while (u1 < T.count - 1 && T.halfWidth[u1 + 1] > 13.5) {
      if (spent(SL[23])) yield;
      u1++;
    }
    const caveAt = (u) => {
      const ri = Math.round(r.fromMain(u)) - j0;
      return ri >= 0 && ri < NR && rows[ri].k !== 'tunnel';
    };
    const col3 = (x, y, z) => {
      const f = fbm3(x * 0.06, y * 0.08, z * 0.06, 2);
      return y < 0.4 ? SNOW : [ICE[0] * (0.92 + 0.16 * f), ICE[1] * (0.95 + 0.1 * f), ICE[2]];
    };
    const a = new Vector3(),
      b = new Vector3(),
      c = new Vector3(),
      tri = (i, j, k, ox, oz) => {
        a.fromArray(sp, i * 3);
        b.fromArray(sp, j * 3).sub(a);
        c.fromArray(sp, k * 3).sub(a);
        b.cross(c);
        if (b.x * ox + b.z * oz < 0) si.push(i, k, j);
        else si.push(i, j, k);
      };
    for (const side of [1, -1]) {
      if (spent(SL[24])) yield;
      let prev = -1;
      for (let u = u0; u <= u1; u++) {
        if (spent(SL[9])) yield;
        if (side < 0 && caveAt(u)) {
          prev = -1;
          continue;
        }
        T.frameAt(u, F);
        const b0 = sp.length / 3,
          ex = F.px + F.rx * side * F.halfWidth,
          ez = F.pz + F.rz * side * F.halfWidth;
        // (not one flat face: big bulges and hollows along it, bands of ledges, the top tucked under the lake's edge, and at
        //  the foot a drift of snow out on the frozen sea)
        for (let q = 0; q < LS.length; q++) {
          const y = LS[q],
            big = fbm3(ex * 0.07, y * 0.12, ez * 0.07, 3) - 0.45,
            small = fbm3(ex * 0.2, y * 0.28, ez * 0.2, 2) - 0.5,
            band = fbm3(ex * 0.06, Math.floor(y / 2.1) * 3.1, ez * 0.06, 2) > 0.56 ? 1.2 : 0;
          let inset = y === SKY ? 0 : clamp(4.2 * big + 1.6 * small + band, -1.6, 3.6);
          if (q === 0) inset = -(1.8 + 2.4 * fbm3(ex * 0.08, 5.5, ez * 0.08, 2));
          if (q === 1) inset = Math.min(inset, -0.4);
          const lat = side * (F.halfWidth - 0.25 - inset),
            x = F.px + F.rx * lat + F.tx * small * 2.4,
            z = F.pz + F.rz * lat + F.tz * small * 2.4;
          sp.push(x, q === 1 ? y + 0.5 * small : y, z);
          // (a hollow is deeper blue and in shade, a bulge pale with frost, a ledge's top dusted with snow: so the shape reads
          //  in the flat light of the polar twilight)
          const hol = clamp(inset / 3.2, 0, 1),
            c3 = col3(x, y, z),
            cc =
              q < 2
                ? SNOW
                : band && y % 2.1 > 1.5
                  ? [0.86, 0.92, 0.98]
                  : [c3[0] * (1 - 0.45 * hol) + 0.12 * (1 - hol), c3[1] * (1 - 0.3 * hol) + 0.08 * (1 - hol), c3[2]];
          sc.push(...cc);
          sv.push(q < 2 ? 1 : 1 - 0.55 * hol, q < 2 ? 0.03 : 0.04 + 0.2 * hol);
        }
        if (prev >= 0)
          for (let q = 0; q < LS.length - 1; q++) {
            tri(prev + q, b0 + q, prev + q + 1, F.rx * side, F.rz * side);
            tri(b0 + q, b0 + q + 1, prev + q + 1, F.rx * side, F.rz * side);
          }
        prev = b0;
      }
    }
    // and across the upstream end, where the space under the lake begins
    T.frameAt(u0, F);
    const M = 18,
      e0 = sp.length / 3;
    for (let m = 0; m <= M; m++) {
      if (spent(SL[10])) yield;
      const lat = -(F.halfWidth - 0.25) + (2 * (F.halfWidth - 0.25) * m) / M;
      for (const y of LV) {
        if (spent(SL[25])) yield;
        const x0 = F.px + F.rx * lat,
          z0 = F.pz + F.rz * lat,
          back = 0.3 + (y === SKY ? 0 : 1.4 * fbm3(x0 * 0.08, y * 0.12, z0 * 0.08, 3));
        sp.push(x0 + F.tx * back, y, z0 + F.tz * back);
        sc.push(...col3(x0, y, z0));
        sv.push(1, 0.1);
      }
      if (m)
        for (let q = 0; q < LV.length - 1; q++) {
          if (spent(SL[26])) yield;
          const A = e0 + (m - 1) * LV.length + q,
            B = e0 + m * LV.length + q;
          tri(A, B, A + 1, -F.tx, -F.tz);
          tri(B, B + 1, A + 1, -F.tx, -F.tz);
        }
    }
    const sg = new BufferGeometry();
    sg.setAttribute('position', new BufferAttribute(new Float32Array(sp), 3));
    sg.setAttribute('color', new BufferAttribute(new Float32Array(sc), 3));
    sg.setAttribute('cave', new BufferAttribute(new Float32Array(sv), 2));
    sg.setIndex(si);
    yield* normalsSteps(sg);
    sg.computeBoundingSphere();
    const sides = new Mesh(sg, mat);
    sides.name = 'icecave-sides';
    sides.matrixAutoUpdate = false;
    sides.castShadow = false;
    sides.receiveShadow = true;
    S.group.add(sides);
  }
  yield;

  // ── the hole in the frozen sea: wherever the cave is open at its height (0), a mask of it ───────────────────────────────
  const spans = rows.map((row, ri) => {
    if (row.k !== 'mound' && row.k !== 'chute' && row.k !== 'trench') return null;
    let lo = null,
      hi = null;
    for (let i = 0; i < N; i++) {
      const A = ri * N + i,
        B = ri * N + ((i + 1) % N),
        ya = X[A * 3 + 1],
        yb = X[B * 3 + 1];
      if (ya < 0 === yb < 0) continue;
      const f = ya / (ya - yb),
        x = X[A * 3] + (X[B * 3] - X[A * 3]) * f,
        z = X[A * 3 + 2] + (X[B * 3 + 2] - X[A * 3 + 2]) * f,
        a = (x - row.P.x) * row.R.x + (z - row.P.z) * row.R.z;
      if (!lo || a < lo[2]) lo = [x, z, a];
      if (!hi || a > hi[2]) hi = [x, z, a];
    }
    return lo && hi && hi[2] - lo[2] > 0.5 ? [lo, hi] : null;
  });
  let cx0 = Infinity,
    cz0 = Infinity,
    cx1 = -Infinity,
    cz1 = -Infinity;
  for (const s of spans) {
    if (spent(SL[28])) yield;
    if (s)
      for (const p of s) {
        if (spent(SL[27])) yield;
        cx0 = Math.min(cx0, p[0] - 2);
        cz0 = Math.min(cz0, p[1] - 2);
        cx1 = Math.max(cx1, p[0] + 2);
        cz1 = Math.max(cz1, p[1] + 2);
      }
  }
  let mask = null;
  if (cx1 > cx0) {
    const CW = Math.min(1024, Math.ceil((cx1 - cx0) / 0.4)),
      CH = Math.min(1024, Math.ceil((cz1 - cz0) / 0.4)),
      data = new Uint8Array(CW * CH),
      tx = (x) => ((x - cx0) / (cx1 - cx0)) * CW - 0.5,
      tz = (z) => ((z - cz0) / (cz1 - cz0)) * CH - 0.5;
    // (a triangle of the mask filled: every texel whose middle is inside it)
    const fill = (A, B, C) => {
      const ax = tx(A[0]),
        az = tz(A[1]),
        bx = tx(B[0]),
        bz = tz(B[1]),
        cx = tx(C[0]),
        cz = tz(C[1]),
        d = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
      if (Math.abs(d) < 1e-9) return;
      for (let zz = Math.max(0, Math.floor(Math.min(az, bz, cz))); zz <= Math.min(CH - 1, Math.ceil(Math.max(az, bz, cz))); zz++)
        for (let xx = Math.max(0, Math.floor(Math.min(ax, bx, cx))); xx <= Math.min(CW - 1, Math.ceil(Math.max(ax, bx, cx))); xx++) {
          const w0 = ((bx - xx) * (cz - zz) - (bz - zz) * (cx - xx)) / d,
            w1 = ((cx - xx) * (az - zz) - (cz - zz) * (ax - xx)) / d,
            w2 = 1 - w0 - w1;
          if (w0 >= -1e-6 && w1 >= -1e-6 && w2 >= -1e-6) data[zz * CW + xx] = 255;
        }
    };
    for (let ri = 0; ri < NR - 1; ri++) {
      if (spent(SL[11])) yield;
      const s0 = spans[ri],
        s1 = spans[ri + 1];
      if (!s0 || !s1) continue;
      fill(s0[0], s0[1], s1[1]);
      fill(s0[0], s1[1], s1[0]);
      // (and nothing may be put on the frozen sea over the cave: S.occ, read by everything strewn after this)
      if (S.occ && ri % 2 === 0)
        for (let m = 0; m <= 8; m++) {
          if (spent(SL[29])) yield;
          S.occ._mark(lerp(s0[0][0], s0[1][0], m / 8), lerp(s0[0][1], s0[1][1], m / 8), 10, false);
        }
    }
    mask = new DataTexture(data, CW, CH, RedFormat, UnsignedByteType);
    mask.minFilter = mask.magFilter = LinearFilter;
    mask.generateMipmaps = false;
    mask.needsUpdate = true;
  }

  // ── drawn only near: the cave, its hole in the frozen sea, and no snow falling inside ────────────────────────────────
  let bx0 = Infinity,
    bz0 = Infinity,
    bx1 = -Infinity,
    bz1 = -Infinity;
  for (let o = 0; o < NR * N; o++) {
    if (spent(SL[30])) yield;
    bx0 = Math.min(bx0, X[o * 3]);
    bx1 = Math.max(bx1, X[o * 3]);
    bz0 = Math.min(bz0, X[o * 3 + 2]);
    bz1 = Math.max(bz1, X[o * 3 + 2]);
  }
  const ground = S.ctx && S.ctx.ground && S.ctx.ground.cut ? S.ctx.ground : null,
    NEAR = 260;
  let on = null,
    inside = false;
  S.iceCave = {
    shell,
    outside,
    mask,
    box: [cx0, cz0, cx1, cz1],
    stats: { verts: pos.length / 3, tris: idx.length / 3, outside: outIdx.length / 3, icicles: nIce, stones: nRock },
  };
  S.movers.push({
    grp: new Group(),
    fn: () => {
      const cam = S.gfx.camera;
      if (!cam) return;
      const p = cam.position,
        dx = Math.max(0, bx0 - p.x, p.x - bx1),
        dz = Math.max(0, bz0 - p.z, p.z - bz1),
        near = dx * dx + dz * dz < NEAR * NEAR && p.y < 900;
      if (near !== on) {
        on = near;
        shell.visible = near;
        if (ground) {
          if (near && mask) ground.cut(mask, cx0, cz0, cx1, cz1);
          else ground.cut(null);
        }
      }
      const inn = near && dx === 0 && dz === 0 && p.y < 7.2;
      if (inn !== inside) {
        inside = inn;
        for (const w of S.weather || []) if (!w.userData.own) w.visible = !inn && !S.covered;
      }
    },
  });
}
