// AN ICEBERG FROZEN INTO THE MIRROR LAKE (prop `iceberg`, defined in scenery/Frostbite.js).
//
// What it replaced: round 12's block of thirteen flat walls stacked in rings of colour (deep, shade, ice, white, ice, shade),
// the bands painted round it like stripes. The GPU review of round 13 (frostbite-gpu2.md, V): "DOES NOT HOLD for the bar:
// alone it is a stack of faceted pale-blue slabs with flat white stripes (cartoon look) and a small chunk floating free off
// its left side. From the road they are far pale blocks." The owner's bar: "photo realism not arcade ... basic polygonal
// shapes are not acceptable, things need smaller details".
//
// What it is now: a tabular berg that calved off the glacier and was frozen in where it grounded. Its body is a lobed mass
// (a footprint of several lobes, walls that lean and bulge, a rounded weathered shoulder) that has then been BROKEN: eleven
// planes of fracture, each its own way and lean, cut it, and wherever one cuts, the face left is flat and fresh. So it has the
// two surfaces real bergs have: old weathered ice, white and granular, in rounded lobes; and fresh fracture faces, dense and
// blue, flat, with sharp edges where they meet. The colour follows that and nothing else: fracture blue (deeper toward the
// foot and in shade-facing faces), weathered white-blue, a snow cap on whatever faces the sky, and the layers the glacier laid
// down showing as thin dark-blue streaks of refrozen melt running at a slant across the faces (not bands round it). At the
// waterline the notch the water cut before the lake froze, worn smooth and turquoise, the wall overhanging it; a smaller slab
// that broke off leans against it, frozen in; two blocks of the fall lie half sunk in the lake ice. Its foot is 2 m under the
// lake ice (the scenery places it at y -2): local y 2 is the ice.
//
// One builder with a `far` flag from the same numbers (seeded rng, the same lobes, the same planes of fracture, the same
// notch and snow line): the far one has fewer sides round and fewer rings up, but every fracture plane, the notch and the
// slab, so its outline is the near one's. Material: the world's ice (render/Ice.js, flat shaded, translucent); the vertex
// colours are its tint.
import { BufferAttribute, BufferGeometry, Color } from 'three';
import { makeRng, fbm3 } from '../../core/math.js';

const COL = {
  snow: 0xf2f6fa,
  weathered: 0xcfe2ee,
  fracture: 0x6db6dc,
  deepFracture: 0x2f7fb8,
  vein: 0x245f96,
  notch: 0x3f98b4,
  foot: 0x2f6c92,
};
const LIN = {};
for (const k in COL) LIN[k] = new Color(COL[k]);
const TMP = new Color();

// the numbers both versions share, made once
const BERG = (() => {
  const r = makeRng(4107),
    lobes = [];
  for (let k = 2; k <= 6; k++) lobes.push([k, r.range(0.04, 0.13) / (k * 0.45), r.range(0, 6.2832)]);
  const planes = [];
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * 6.2832 + r.range(-0.22, 0.22),
      lean = r.range(-0.2, 0.1); // (a wall leaning out a little at the top, or in)
    planes.push({ n: [Math.cos(a) * Math.cos(lean), Math.sin(lean), Math.sin(a) * Math.cos(lean)], d: r.range(10.4, 12.6) });
  }
  // cuts across the top: the shoulders broken off at a slope, and the crag in the middle cut into faces
  for (const a of [0.9, 2.3, 3.7, 5.2]) {
    const t = r.range(0.62, 0.8);
    planes.push({ n: [Math.cos(a) * Math.sqrt(1 - t * t), t, Math.sin(a) * Math.sqrt(1 - t * t)], d: r.range(16.4, 18.6) });
  }
  return { lobes, planes, veinAxis: [0.22, 1, -0.12], seed: 3.1 };
})();

/**
 * One berg's geometry (non-indexed: each face its own colour). k scales it; rot turns its footprint; seed varies its noise.
 */
function bergGeo(far, k = 1, rot = 0, seed = 0, sides = 0) {
  const { lobes, planes } = BERG,
    N = sides || (far ? 11 : 18),
    // ring heights up the wall: foot under the ice, the notch (2 .. 3.2), the wall, the shoulder; the far one keeps the notch
    ys = far ? [-1.6, 1.7, 2.55, 3.4, 7.0, 10.6, 13.0] : [-1.6, 1.7, 2.1, 2.55, 3.0, 3.4, 5.2, 7.0, 8.8, 10.6, 13.0],
    capR = far ? [0.8, 0.5, 0.2, 0] : [0.86, 0.62, 0.38, 0.16, 0],
    R0 = 13.2,
    base = (a) => {
      let f = 1;
      for (const [n, amp, ph] of lobes) f += amp * Math.cos(n * a + ph + seed);
      return f;
    },
    // the wall bulges and leans: wider a little above the notch, drawn in to a rounded shoulder at the top
    prof = (y) => (y < 3.4 ? 1.0 : 1.0 + 0.05 * Math.sin(((y - 3.4) / 9.6) * 3.1)),
    notch = (y) => 1 - 0.1 * Math.max(0, 1 - Math.abs(y - 2.55) / 0.75),
    // the top: uneven, with a crag of the old glacier standing up off-centre (the top cuts face it)
    topY = (x, z) => 13.0 + 2.2 * fbm3(x * 0.07 + seed, 7.3, z * 0.07, 3) + 7.5 * Math.max(0, 1 - Math.hypot(x + 2, z - 1.5) / 8.5) + x * 0.06 - z * 0.04,
    P = [];
  // the points: wall rings, then the cap rings inward
  const point = (a, y, sc, onTop) => {
    const aa = a + rot,
      w = 0.55 * (fbm3(Math.cos(a) * 2.2 + seed, y * 0.18, Math.sin(a) * 2.2, 3) - 0.5),
      rr = R0 * base(a) * (onTop ? sc * prof(13) : prof(y)) + (onTop ? 0 : w * 2.2);
    let x = Math.cos(aa) * rr,
      z = Math.sin(aa) * rr,
      yy = y;
    if (onTop) yy = 13.0 + (topY(x, z) - 13.0) * Math.min(1, (1 - sc) * 3 + 0.25);
    // break it: wherever a plane of fracture cuts, the point goes onto the plane
    let cut = -1;
    for (let i = 0; i < planes.length; i++) {
      const { n, d } = planes[i],
        s = x * n[0] + yy * n[1] + z * n[2] - d;
      if (s > 0) {
        x -= n[0] * s;
        yy -= n[1] * s;
        z -= n[2] * s;
        cut = i;
      }
    }
    // and the notch the water cut, under whatever wall stands over it (so the wall overhangs it)
    if (!onTop) {
      const q = notch(yy);
      x *= q;
      z *= q;
      if (q < 0.99) cut = -1;
    }
    return { p: [x * k, yy * k, z * k], cut };
  };
  for (const y of ys) {
    const row = [];
    for (let i = 0; i < N; i++) row.push(point((i / N) * 6.2832, y, 1, false));
    P.push(row);
  }
  for (const sc of capR) {
    const row = [];
    for (let i = 0; i < N; i++) row.push(point((i / N) * 6.2832, 13, sc, true));
    P.push(row);
  }
  const pos = [],
    col = [],
    vein = BERG.veinAxis;
  const face = (A, B, C) => {
    const a = A.p,
      b = B.p,
      c = C.p,
      ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2],
      vx = c[0] - a[0],
      vy = c[1] - a[1],
      vz = c[2] - a[2];
    let nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx;
    const L = Math.hypot(nx, ny, nz);
    if (L < 1e-6) return; // (collapsed onto a plane edge: nothing to draw)
    nx /= L;
    ny /= L;
    nz /= L;
    const cx = (a[0] + b[0] + c[0]) / 3 / k,
      cy = (a[1] + b[1] + c[1]) / 3 / k,
      cz = (a[2] + b[2] + c[2]) / 3 / k,
      fresh = A.cut >= 0 && A.cut === B.cut && B.cut === C.cut,
      nn = fbm3(cx * 0.21 + seed, cy * 0.21, cz * 0.21, 3);
    let cc;
    if (cy < 1.75) cc = LIN.foot;
    else if (cy < 3.25 && ny < 0.5) cc = TMP.copy(LIN.notch).lerp(LIN.weathered, 0.25 * nn);
    else if (ny > 0.62) cc = TMP.copy(LIN.snow).lerp(LIN.weathered, 0.35 * nn);
    else {
      // fresh fracture: blue, deeper toward the foot and on faces turned from the light; weathered: white-blue, mottled
      if (fresh) cc = TMP.copy(LIN.fracture).lerp(LIN.deepFracture, Math.min(1, 0.25 + (1 - cy / 14) * 0.45 + (nx * 0.3 - nz * 0.2) + (nn - 0.5) * 0.6));
      else cc = TMP.copy(LIN.weathered).lerp(LIN.fracture, Math.max(0, (nn - 0.42) * 1.6) * (1 - ny));
      // the glacier's layers: thin streaks of refrozen melt, at a slant, across whatever face they cross
      const w = (cx * vein[0] + cy * vein[1] + cz * vein[2]) / 1.9 + nn * 0.8,
        f = w - Math.floor(w);
      if (fresh && f < 0.09) cc = TMP.lerp(LIN.vein, 0.6);
    }
    pos.push(...a, ...b, ...c);
    for (let e = 0; e < 3; e++) col.push(cc.r, cc.g, cc.b);
  };
  for (let j = 0; j + 1 < P.length; j++)
    for (let i = 0; i < N; i++) {
      const a = P[j][i],
        b = P[j][(i + 1) % N],
        c = P[j + 1][i],
        d = P[j + 1][(i + 1) % N];
      // (outward: rings go up, the cap inward; both the same way round)
      face(a, c, b);
      face(b, c, d);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  g.computeVertexNormals();
  return g;
}

/** The whole berg, as parts for `s.add`: [geometry, x, y, z, rx, ry, rz]. */
export function iceberg(s, far) {
  s.surf('paint');
  s.add(bergGeo(far), [1, 1, 1]);
  // the slab that broke off, leaning on the +x side, its foot frozen into the lake beside the notch
  s.add(bergGeo(far, 0.4, 0.7, 5.3, far ? 8 : 12), [1, 1, 1], 15.2, -0.4, 3.2, 0, 0.4, 0.2);
  if (!far) {
    // blocks of the fall lying half sunk in the lake ice (the ice is at y 2), each a broken lump of the same ice
    const r = makeRng(77);
    for (let i = 0; i < 2; i++) {
      const a = -0.9 + i * 0.95 + r.range(-0.2, 0.2),
        d = r.range(15.5, 17.5),
        sc = r.range(0.07, 0.11);
      s.add(
        bergGeo(true, sc, r.range(0, 6), 11 + i, 5),
        [1, 1, 1],
        Math.cos(a) * d,
        2 - 0.55 * sc * 11,
        Math.sin(a) * d,
        r.range(-0.3, 0.3),
        r.range(0, 6),
        r.range(-0.3, 0.3),
      );
    }
  }
  s.surf(null);
}
