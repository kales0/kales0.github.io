// THE STAND ON THE BERG (Leviathan Wake: props `icestand` (the timber stand, its lamps; it was `bergstand`) and `bergslab` (the berg it stands on);
// round 13, WAKE-H7).
//
// Why: the GPU review after round 12 (issues/wake-gpu2.md, WAKE-H7): "`bergstand`: a tall smooth pale-blue tiered blob in one
// flat colour with a grandstand on top; like plastic from the road" and, close, "it reads like a plastic cake". It was one
// smooth-shaded ring stack in the plain prop material (no ice in it), round-shouldered tiers, and on top four boxes of snow with
// a plank on each and a hide windbreak. The owner's bar: "photo realism not arcade .. basic polygonal shapes are not acceptable,
// things need smaller details .. mechanicaly stuff need to LOOK functional, and have layers and depth"; and on materials: "give
// a lot more thought to the texture you are applying and if they make sense narritively".
//
// What it is now. A grounded berg that the camp has CUT INTO TERRACES to climb it: on the face toward the road four sheer
// sawn walls, each banded where the saw went along it, each with a sloping ledge of trodden snow and a rounded lip; round the
// sides and the back no steps (the first pass of this, steps all round, read as a wedding cake): the berg's own broken cliff,
// battered out as it goes down, ragged, faceted (flat-shaded: ice breaks flat) and streaked dark down the cracks; behind the stand the berg's unbroken crest stands higher, its windbreak. All
// of it in the lake's ice material (`mat: 'ice'`, render/Ice.js: clear blue, frosted, cracked), the snow left snow.
// On top a TIMBER GRANDSTAND that is built: nine bents of a squared raker on posts set on sill beams on the snow, braced
// diagonally; four rows of deck boards with open risers, a bench on legs on each; X-bracing across the back; a boarded back
// wall with battens; a roof of boards on rafters and purlins carried by posts at the back and four slim posts at the front,
// a red-painted fascia board, two lanterns hung under it; a hand rail along the front of the walkway; and a timber stair with
// landings that zig-zags up the sawn face from the floe to the top, rail and stringers and treads, bolted to the ledges.
//
// (THE NAMES: world/Declash.js takes a name with `berg` in it for a rock, and of two things inside each other a rock loses: the
//  stand, called `bergstand`, was taken out from on top of its own berg. The berg is `bergslab` (a `slab` is a mass, built on on
//  purpose), the stand `icestand` (built), and a mass and a built thing may stand in each other.)
// Two props because the berg needs the ice material and the timber the plain one (one material a prop); the scenery puts
// `bergslab` wherever it puts `icestand` (Wake.js `_stand`). Origin: the top of the berg (the walkway) at the stand's middle,
// +Z toward the road. The crowd stands on the four rows: Wake's `seats.icestand` = [4, 28, 1.1, 1.1, -1, -2] (row i's deck at
// y 1.1 (i + 1), its middle at z -1 - 2i), unchanged.
// FAR: one builder with a `far` flag: the berg the same rings in sixteen sides less the saw bands' rings; the stand its bents,
// rows, back wall and roof; benches, rails, stair treads, bolts and lanterns left out.
import { BoxGeometry, BufferAttribute, Matrix4, Quaternion, Vector3 } from 'three';
import { ringsGeo, rgb3, mix3 } from '../scenery/Monsoon.js';
import { fbm3, smoothstep } from '../../core/math.js';

const ICE = 0xd8f0f6,
  DICE = 0x9fd6e8,
  DEEP = 0x5aa8c8,
  SNOW = 0xfff4f6,
  TIMBER = 0x7c6c58, // (squared timber, weathered grey-brown)
  BOARD = 0x928068, // (deck and wall boards, paler where feet and wind wear them)
  DARKT = 0x584a3c, // (the timber in shade: the structure under the rows)
  TAR = 0x2c2a32, // (iron straps, bolts)
  RED = 0xb8382c, // (the fascia, painted)
  LAMP = [3.4, 1.9, 0.7];

// ── the berg ──
// The top outline: 17 m either side, 9 m deep about z -2 (front edge z 7); each terrace steps out D[i] and stands T[i] high.
const AX = 17,
  AZ = 9,
  CZ = -2,
  SQ = 0.42,
  T = [0, -9, -18.5, -28.5],
  WL = -39, // (where the sea comes to, as the berg is placed in the Wake: 41 m over the water)
  D = [0, 4.2, 8.6, 13.4];
const CI = rgb3(ICE),
  CD = rgb3(DICE),
  CP = rgb3(DEEP),
  CS = rgb3(SNOW);
// how much of the outline at angle a is the sawn face (toward the road, +z): 1 there, 0 round the back
// (round 16; the review: "a stepped ice PYRAMID, terraces even all round: reads as man-made from the drone". It was 0 only
//  where sin(a) < 0.12: the terraces ran round both front corners and half way down each side, and with the berg battered out
//  evenly on every side below them the whole read as a pyramid. Now the saw has worked ONE face, the one toward the road, from
//  corner to corner of it and no further; the sides and back are the berg's own broken cliff)
const cut = (a) => smoothstep((Math.sin(a) - 0.55) / 0.3);
const ringPts = (y, d, N, seed = 0) => {
  const pts = [];
  for (let j = 0; j < N; j++) {
    const a = (j / N) * 6.2832 + 0.13,
      c = Math.cos(a),
      sn = Math.sin(a),
      nat = 1 - cut(a),
      big = fbm3(c * 1.4 + seed, 0.7, sn * 1.4, 2) - 0.5,
      small = fbm3(c * 3.1 + seed, y * 0.21, sn * 3.1, 2) - 0.5,
      // (round 16: the natural cliff is no longer an even batter: each part of it leans out at its own rate, swells in buttresses
      //  and draws in under overhangs as it goes down, and its outline below the top is rounder than the sawn square)
      deep = smoothstep((-y - 3) / 10),
      lean = 0.42 * (0.55 + 1.2 * (fbm3(c * 2.2 + 5, 1.3, sn * 2.2, 2) - 0.2)),
      swell = deep * 4.5 * Math.sin(y * 0.13 + c * 2.6 + sn * 1.9) * (0.6 + big * 1.6),
      r = 1 + nat * (big * 0.16 + small * 0.12) * (1 + deep * 0.8),
      // (round the back no steps: the berg's own broken cliff)
      dd = d * (1 - nat) + Math.max(0, -y * lean + big * 5 + swell) * nat,
      e = SQ + (0.85 - SQ) * nat * deep;
    pts.push([Math.sign(c) * Math.abs(c) ** e * (AX + dd) * r, CZ + Math.sign(sn) * Math.abs(sn) ** e * (AZ + dd) * r]);
  }
  return pts;
};
// the berg's colour: banded on the sawn face (each ring a cut of the saw), streaked and layered round the rest, deep toward
// the floe, snow on what faces up
const iceCol = (x, y, z, ny) => {
  const a = Math.atan2(z - CZ, x),
    nat = 1 - cut(a),
    n = fbm3(x * 0.09, y * 0.06, z * 0.09, 3),
    band = fbm3(x * 0.015, y * 0.4, z * 0.015, 2),
    crack = fbm3(a * 3.2, y * 0.012, 0.5, 2),
    saw = (Math.round(y / 1.3) & 1) * (1 - nat);
  let c = mix3(CI, CD, 0.35 + (n - 0.5) * 0.6 + saw * 0.35);
  c = mix3(c, CP, nat * (Math.max(0, band - 0.52) * 2.4 + Math.max(0, crack - 0.58) * 3.0));
  c = mix3(c, CP, (1 - smoothstep((y + 44) / 14)) * 0.7);
  return mix3(c, CS, smoothstep((ny - 0.62) / 0.22));
};
// round the back the steps were broken, not sawn: their heights wander (nothing moves near the top, where the stand is)
const warp = (geo) => {
  const P = geo.attributes.position;
  for (let k = 0; k < P.count; k++) {
    const x = P.getX(k),
      y = P.getY(k),
      z = P.getZ(k),
      a = Math.atan2(z - CZ, x),
      nat = 1 - cut(a),
      dy = nat * smoothstep((-y - 2) / 5) * (fbm3(Math.cos(a) * 1.9, Math.sin(a) * 1.9, y * 0.015) - 0.5) * 6.5;
    P.setY(k, y + dy);
  }
  geo.computeVertexNormals();
  const N = geo.attributes.normal,
    C = geo.attributes.color;
  for (let k = 0; k < P.count; k++) C.setXYZ(k, ...iceCol(P.getX(k), P.getY(k), P.getZ(k), N.getY(k)));
  C.needsUpdate = true;
  return geo;
};

export function bergIce(s, far) {
  const N = far ? 16 : 26,
    R = [];
  // each terrace: its top edge, the rounded lip, the wall (a ring at every cut of the saw near; top and foot far), and the ledge
  // below sloping out and down to the next terrace's edge
  for (let i = 0; i < T.length; i++) {
    const top = T[i],
      d = D[i],
      foot = i + 1 < T.length ? T[i + 1] + 0.45 : -34;
    R.push({ y: top, pts: ringPts(top, d, N) });
    R.push({ y: top - 0.4, pts: ringPts(top - 0.4, d + 0.3, N) });
    const n = far ? 1 : Math.max(1, Math.round((top - 0.4 - foot) / 1.3));
    for (let k = 1; k <= n; k++) {
      const y = top - 0.4 - ((top - 0.4 - foot) * k) / n;
      R.push({ y, pts: ringPts(y, d + 0.3 + (top - 0.4 - y) * 0.035, N) });
    }
  }
  // the foot, frozen into the floe and going on down under it
  for (const [y, d] of [
    [-40, 16.8],
    [-62, 20],
    [-104, 24],
  ])
    R.push({ y, pts: ringPts(y, d, N) });
  // (bottom first: ringsGeo takes its first ring for the foot, and turns that cap to face down; given top first both caps faced in)
  s.add(warp(ringsGeo(R.reverse(), iceCol)), [1, 1, 1]);
  // THE QUARRY'S YIELD (round 16): blocks sawn out of the face, stacked on the lowest ledge left of the stair to be hauled
  // down, two courses and two on the sledge (icestand), one fallen askew; each a saw band high (1.3 m), squared, the same ice
  {
    const lz = CZ + AZ + D[2] + 0.3 + 1.2, // (the ledge's inner part, clear of the wall above it)
      ly = T[3] + 0.2; // (the ledge falls outward: their backs a little sunk in its snow, their fronts on it)
    for (const [x, y, z, w, h, d, ry, col] of [
      [-16.4, 0, 0.4, 2.2, 1.3, 1.6, 0.04, DICE],
      [-14.1, 0, 0.5, 2.2, 1.3, 1.6, -0.03, ICE],
      [-11.8, 0, 0.3, 2.2, 1.3, 1.6, 0.02, DICE],
      [-15.2, 1.3, 0.45, 2.2, 1.3, 1.6, 0.06, ICE],
      [-12.9, 1.3, 0.35, 2.2, 1.3, 1.6, -0.05, DICE],
      [-8.2, 0.64, 1.0, 1.9, 1.2, 1.4, 0.1, ICE], // (on the sledge's bed)
      [-9.4, -0.12, 2.3, 2.0, 1.3, 1.5, 0.55, DICE], // (fallen askew at the ledge's lip)
    ])
      s.add(new BoxGeometry(w, h, d), col, x, ly + y + h / 2, lz + z, 0, ry, 0);
  }
  // the crest behind the stand, where the berg was not cut: higher than the roof's foot, ragged, its foot sunk in the top
  const M = far ? 9 : 14,
    crest = (y, k, ph) => {
      const pts = [];
      for (let j = 0; j < M; j++) {
        const a = (j / M) * 6.2832,
          n = fbm3(Math.cos(a) * 2 + ph, y * 0.15, Math.sin(a) * 2, 2) - 0.5;
        pts.push([Math.cos(a) * 18.5 * k * (1 + n * 0.25), -14.6 + Math.sin(a) * 3.6 * k * (1 + n * 0.5)]);
      }
      return { y, pts };
    };
  s.add(
    ringsGeo(
      far
        ? [crest(-3, 1.05, 2), crest(3.5, 0.9, 2.6), crest(7.4, 0.35, 3)]
        : [crest(-3, 1.05, 2), crest(0.6, 1.0, 2.2), crest(3.5, 0.9, 2.6), crest(6.0, 0.66, 2.8), crest(7.4, 0.35, 3)],
      iceCol,
    ),
    [1, 1, 1],
  );
}

// ── the timber ──
const _m = new Matrix4(),
  _q = new Quaternion(),
  _a = new Vector3(),
  _b = new Vector3(),
  UPV = new Vector3(0, 1, 0);
// a squared member from point p to point q, w across and h deep (h in the plane of the bent where it can be), any slope
const strut = (s, p, q, w, h, col) => {
  _a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
  const L = _a.length();
  _a.normalize();
  _q.setFromUnitVectors(UPV, _a);
  const g = new BoxGeometry(w, L, h);
  g.applyMatrix4(_m.makeRotationFromQuaternion(_q));
  s.add(g, col, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2);
};
// the bents: x of each
const BX = [-14, -10.5, -7, -3.5, 0, 3.5, 7, 10.5, 14];
const ROWS = 4,
  RH = 1.1,
  RD = 2,
  BACK = -RD * ROWS - 0.2; // (z of the back wall: -8.2)

export function bergStand(s, g, far) {
  s.surf('wood');
  // the bents: a sill on the snow, a post under the front of every row, a raker over them, a brace corner to corner
  for (const x of BX) {
    strut(s, [x, 0.1, 0.6], [x, 0.1, BACK - 0.4], 0.3, 0.26, DARKT);
    for (let i = 0; i <= ROWS; i++) {
      const z = -RD * i - 0.1,
        h = RH * Math.min(i + 1, ROWS) - 0.14;
      if (i < ROWS) strut(s, [x, 0.2, z], [x, h, z], 0.22, 0.22, TIMBER);
    }
    strut(s, [x, RH * ROWS - 0.14, BACK + 0.1], [x, 0.2, BACK + 0.1], 0.24, 0.24, TIMBER); // (the back post)
    strut(s, [x, RH - 0.2, 0.25], [x, RH * ROWS - 0.2, BACK + 0.2], 0.18, 0.3, TIMBER); // (the raker, under the rows)
    if (!far) strut(s, [x, 0.3, -0.3], [x, RH * ROWS - 0.6, BACK + 0.3], 0.12, 0.16, DARKT); // (the brace)
  }
  // the rows: a bearer along each row's front and back, deck boards on them (three, with gaps), the riser open (two boards
  // with a gap), the bench on its legs at the front
  for (let i = 0; i < ROWS; i++) {
    const y = RH * (i + 1),
      z0 = -RD * i,
      z1 = z0 - RD;
    s.box(28.6, 0.2, 0.16, 0, y - 0.27, z0 - 0.1, DARKT);
    s.box(28.6, 0.2, 0.16, 0, y - 0.27, z1 + 0.1, DARKT);
    for (let k = 0; k < 3; k++) s.box(28.8, 0.08, 0.6, 0, y - 0.08, z0 - 0.04 - 0.33 - k * 0.65, k % 2 ? BOARD : 0x9a8a72);
    if (i > 0) for (const yy of [y - RH + 0.22, y - RH + 0.66]) s.box(28.8, 0.3, 0.05, 0, yy, z0 + 0.06, BOARD);
    if (!far) {
      s.box(28.4, 0.07, 0.36, 0, y + 0.42, z0 - 0.45, 0x9a8a72);
      for (const x of BX) s.box(0.1, 0.42, 0.26, x + 0.6, y, z0 - 0.45, DARKT);
    }
  }
  // the walkway in front, boards on bearers over the snow, and its rail
  for (let k = 0; k < 9; k++) s.box(29.4, 0.07, 0.55, 0, -0.02, 0.3 + k * 0.6, k % 3 ? BOARD : 0x9a8a72);
  if (!far) {
    for (let k = 0; k < 9; k++) {
      const x = -14 + k * 3.5;
      s.box(0.12, 1.1, 0.12, x, 0, 5.6, TIMBER);
    }
    s.box(28.4, 0.1, 0.14, 0, 1.06, 5.6, TIMBER);
    s.box(28.4, 0.07, 0.08, 0, 0.6, 5.6, TIMBER);
  }
  // the back: X-braces between the back posts, the boarded wall over the top row with battens on it
  for (let b = 0; b + 1 < BX.length; b++) {
    const x0 = BX[b] + 0.15,
      x1 = BX[b + 1] - 0.15,
      z = BACK - 0.15;
    strut(s, [x0, 0.3, z], [x1, RH * ROWS - 0.4, z], 0.16, 0.08, DARKT);
    if (!far) strut(s, [x1, 0.3, z - 0.08], [x0, RH * ROWS - 0.4, z - 0.08], 0.16, 0.08, DARKT);
  }
  const WT = RH * ROWS,
    WH = 2.4;
  for (let k = 0; k < 6; k++) s.box(28.6, 0.38, 0.06, 0, WT + k * 0.4, BACK + 0.04, k % 2 ? BOARD : 0x86765e);
  if (!far) for (const x of BX) s.box(0.14, WH, 0.1, x, WT, BACK - 0.035, TIMBER);
  // the roof: posts at the back to 8.2, four at the front to 6.6; a rafter over each bent; purlins; boards; the fascia
  const RB = 8.2,
    RF = 6.6,
    ZF = 0.6;
  for (const x of BX) strut(s, [x, WT - 0.2, BACK + 0.17], [x, RB, BACK + 0.17], 0.22, 0.22, TIMBER);
  for (const x of [-14, -7, 7, 14]) {
    strut(s, [x, 0.0, ZF], [x, RF, ZF], 0.2, 0.2, TIMBER);
    if (!far) strut(s, [x, RF - 1.6, ZF], [x, RF - 0.1, ZF - 1.4], 0.1, 0.12, DARKT); // (the knee brace)
  }
  const rise = (z) => RF + ((RB - RF) * (ZF - z)) / (ZF - BACK);
  for (const x of BX) strut(s, [x, rise(ZF + 0.6) + 0.12, ZF + 0.6], [x, rise(BACK - 0.2) + 0.12, BACK - 0.2], 0.16, 0.28, DARKT);
  for (let k = 0; k < 5; k++) {
    const z = ZF + 0.3 - k * ((ZF - BACK) / 4);
    s.box(29.2, 0.16, 0.14, 0, rise(z) + 0.24, z, TIMBER);
  }
  // (the boards: eight runs, each lapped over the one below it, each a little turned to the pitch)
  const pitch = Math.atan2(RB - RF, ZF - BACK);
  for (let k = 0; k < 8; k++) {
    const z = ZF + 0.9 - (k + 0.5) * ((ZF + 1.2 - BACK) / 8);
    s.add(new BoxGeometry(29.6, 0.07, 1.25), k % 2 ? 0x6a5c4c : 0x74644f, 0, rise(z) + 0.42 + (k % 2) * 0.03, z, pitch, 0, 0);
  }
  s.box(29.4, 0.6, 0.08, 0, RF - 0.12, ZF + 0.95, RED); // (the fascia, painted)
  // a stair up through the rows at each end of the middle bay
  if (!far) for (const x of [-1.75, 1.75]) for (let i = 0; i < ROWS; i++) s.box(1.2, 0.55, 0.6, x, RH * i - 0.02, -RD * i + 0.33, BOARD);
  // the iron: a strap at each post's foot and head (a bolt plate) where they meet the sill and the raker
  if (!far) {
    s.surf('iron');
    for (const x of BX)
      for (let i = 0; i < ROWS; i++) {
        const z = -RD * i - 0.1;
        s.box(0.26, 0.32, 0.03, x, 0.24, z + 0.13, TAR);
        s.box(0.26, 0.26, 0.03, x, RH * (i + 1) - 0.62, z + 0.13, TAR);
      }
    // the lanterns under the fascia: a hook, cap, cage and foot, and the light
    for (const x of [-7, 7]) {
      s.box(0.04, 0.5, 0.04, x, RF - 0.95, ZF + 0.4, TAR);
      s.box(0.4, 0.08, 0.4, x, RF - 1.0, ZF + 0.4, TAR);
      for (let i = 0; i < 4; i++) s.box(0.04, 0.55, 0.04, x + (i & 1 ? 0.15 : -0.15), RF - 1.55, ZF + 0.4 + (i & 2 ? 0.15 : -0.15), TAR);
      s.box(0.36, 0.06, 0.36, x, RF - 1.6, ZF + 0.4, TAR);
      g.ball(0.17, x, RF - 1.27, ZF + 0.4, LAMP, 1, 1.3, 1, 6);
    }
    s.surf('wood');
  }
  // THE STAIR UP THE SAWN FACE: from the floe up each wall to its ledge, turning on the ledges, along the face at the right
  stair(s, far);
  // THE CAMP'S SLEDGE (round 16), on the lowest ledge beside the stacked blocks, a block on it: two runners turned up at the
  // front, cross bearers, a slatted bed, a towing bar
  {
    const lz = CZ + AZ + D[2] + 0.3 + 2.2,
      ly = T[3] + 0.2,
      X = -8.2;
    for (const k of [-1, 1]) {
      s.box(0.1, 0.16, 3.0, X + k * 0.6, ly, lz, DARKT);
      strut(s, [X + k * 0.6, ly + 0.08, lz + 1.45], [X + k * 0.6, ly + 0.5, lz + 1.85], 0.1, 0.12, DARKT); // (its turned-up toe)
      if (!far) for (const dz of [-1.0, 0, 1.0]) s.box(0.1, 0.42, 0.1, X + k * 0.6, ly + 0.14, lz + dz, TIMBER);
    }
    s.box(1.5, 0.08, 2.9, X, ly + 0.56, lz, BOARD);
    if (!far) {
      for (const dz of [-1.0, 0, 1.0]) s.box(1.5, 0.1, 0.12, X, ly + 0.46, lz + dz, TIMBER);
      strut(s, [X - 0.6, ly + 0.5, lz + 1.85], [X, ly + 0.45, lz + 2.9], 0.06, 0.06, TAR);
      strut(s, [X + 0.6, ly + 0.5, lz + 1.85], [X, ly + 0.45, lz + 2.9], 0.06, 0.06, TAR);
    }
  }
  s.surf(null);
}

// the sawn face's z at x on terrace i (the front of the outline: no noise there), less a little so the stair stands off it
const faceZ = (i, x) => {
  const d = D[i] + 0.3,
    // (the superellipse solved for z at this x, front half)
    u = Math.min(1, Math.abs(x) / (AX + d)),
    c = u ** (1 / SQ),
    sn = Math.sqrt(Math.max(0, 1 - c * c));
  return CZ + sn ** SQ * (AZ + d);
};
const stair = (s, far) => {
  // flight i climbs wall i (from ledge T[i+1] to ledge T[i]), running along x, alternately right-to-left and left-to-right
  for (let i = 0; i < T.length; i++) {
    const yTop = T[i],
      yBot = i + 1 < T.length ? T[i + 1] : WL + 0.9,
      run = (yTop - yBot) * 1.15,
      dir = i % 2 ? 1 : -1, // (flight 0, the top one, climbs leftward to x 2)
      xTop = 2 + (i % 2 ? 9.5 : 0),
      xBot = xTop - dir * run,
      z = Math.min(faceZ(i, xTop), faceZ(i, xBot)) + 0.9;
    const steps = Math.round((yTop - yBot) / 0.24);
    // the two stringers (the outer one bolted to the posts, the inner one to the ice)
    for (const dz of [-0.55, 0.55]) strut(s, [xBot, yBot - 0.1, z + dz], [xTop, yTop - 0.15, z + dz], 0.32, 0.1, DARKT);
    if (!far) {
      for (let k = 1; k < steps; k++) {
        const t = k / steps;
        s.box(0.32, 0.06, 1.1, xBot + (xTop - xBot) * t, yBot + (yTop - yBot) * t - 0.06, z, BOARD);
      }
      // posts on the outer side every three metres, down to the ledge below, and the rail along their heads
      const n = Math.ceil(Math.abs(run) / 3);
      for (let k = 0; k <= n; k++) {
        const t = k / n,
          x = xBot + (xTop - xBot) * t,
          y = yBot + (yTop - yBot) * t;
        const y0 = i === T.length - 1 ? WL - 2 : yBot - 0.3; // (the last flight's posts are piles, driven into the sea bed)
        strut(s, [x, y0, z + 0.66], [x, y + 1.0, z + 0.66], 0.12, 0.12, TIMBER);
        if (k > 0 && k < n) strut(s, [x, y0, z - 0.66], [x, y - 0.1, z - 0.66], 0.12, 0.12, DARKT);
      }
      strut(s, [xBot, yBot + 1.0, z + 0.66], [xTop, yTop + 1.0, z + 0.66], 0.1, 0.1, TIMBER);
    } else
      for (const t of [0.25, 0.75])
        strut(s, [xBot + (xTop - xBot) * t, yBot - 0.6, z + 0.6], [xBot + (xTop - xBot) * t, yBot + (yTop - yBot) * t, z + 0.6], 0.14, 0.14, TIMBER);
    // the landing at the top of the flight, on the ledge: boards on two bearers
    s.box(2.2, 0.12, 2.25, xTop + dir * 1.0, yTop + 0.03, z - 0.375, BOARD);
    // at the foot of the last flight, the boat stage at the water: a deck on four piles driven down past the waterline, a
    // bollard and a fender plank on its face (where the stair meets the sea, not the floe: this berg is grounded in a lead)
    if (i === T.length - 1) {
      const xs = xBot - dir * 2.0;
      s.box(4.4, 0.16, 3.0, xs, yBot - 0.16, z + 0.4, BOARD);
      for (const [dx, dz] of [
        [-1.9, -0.9],
        [1.9, -0.9],
        [-1.9, 1.7],
        [1.9, 1.7],
      ])
        s.cyl(0.16, 0.18, 4.2, xs + dx, yBot - 4.0, z + 0.4 + dz, DARKT, 7);
      if (!far) {
        s.cyl(0.2, 0.24, 0.55, xs - dir * 1.4, yBot, z + 1.4, TAR, 8);
        s.box(4.4, 0.3, 0.14, xs, yBot - 0.75, z + 1.97, DARKT);
      }
    }
  }
};
