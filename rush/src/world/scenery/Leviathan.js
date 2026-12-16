// BOREAS — Leviathan Sound. The sea ice a long way north of Frostbite Peaks, in the weeks when the sun does not set:
// Port Thaw, the Slipway, Geyser Flats, the Table (a berg big enough for a lighthouse), the Blue Room inside it, Breach Bay,
// the Great Wave and the Stalwart, frozen in at the harbour mouth. Rose and apricot light on lilac ice; red, yellow and
// blue timber; and whales.
import { registerPalette } from '../Surface.js';
import { featureOf } from '../../track/Track.js';
import { spent, slots } from '../../core/Slice.js';
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three';
import { SceneryBase, propKit, LIFE } from '../SceneryBase.js';
import { iceLook } from '../../render/Ice.js';
import { Geo } from '../Geo.js';
import { sweepGeo, rockFar, rockFarGeo, ringsGeo, rgb3, mix3 } from './Monsoon.js';
import { Sparks } from '../../render/Particles.js';
import { MIST, DROP, FOAM, PUFF, STREAK } from '../ShowTools.js';
import { pierHead, pierGirder, girderStretch } from '../props/icepier.js';
import { makeRng, fbm3, ridged3, smoothstep, lerp } from '../../core/math.js';

const SL = slots(10); // (one count for each loop below that asks whether its time is up: core/Slice.js)

const P = {
  ice: 0xd8f0f6,
  dice: 0x8fd0e4,
  deep: 0x4aa6c8,
  snow: 0xfff4f6,
  red: 0xd8392c,
  yellow: 0xf4b62a,
  blue: 0x2a6ab8,
  teal: 0x2a9a9a,
  tar: 0x2c2a32,
  plank: 0x9a6a48,
  dplank: 0x5e3e2c,
  rope: 0xd9c08a,
  steel: 0x6a7482,
  dsteel: 0x3e4652,
  orange: 0xff7a2a,
  white: 0xf6f4f0,
  whale: 0x3a4a66,
  belly: 0xc8d4e0,
  seal: 0x6a6a72,
  tusk: 0xf4ecd8,
};
registerPalette(P, { ice: 'snow', dice: 'snow', deep: 'snow' });
const G = { warm: [3.4, 1.9, 0.7], red: [3.4, 0.4, 0.3], green: [0.4, 3.2, 1.2], pool: [0.3, 2.4, 2.2], lamp: [3.6, 3.0, 1.8], blue: [0.5, 1.8, 3.2] };
const PAINT = [0xd8392c, 0xf4b62a, 0x2a6ab8, 0x2a9a9a, 0xff7a2a, 0xf6f4f0];
const FILLERS = new Set(['shanty', 'floeberg', 'rack', 'seal', 'hummock', 'buoy', 'crate']);

function leviathanProps() {
  const [K, def] = propKit();
  const lean =
    (geo, col, x, y, z, rx, rz, ry = 0, sx = 1, sy = 1, sz = 1) =>
    (s) =>
      s.add(geo, col, x, y, z, rx, ry, rz, sx, sy, sz);
  // A bar from a to b whose section is laid along fixed axes, not square to it: `v` its second edge, `d` its depth along Z (for
  // the props that are stretched in Y: a square rod lying across one grows as thick as it is stretched).
  const bar = (s, col, a, b, v, d) => {
    const u = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      V = new Vector3(v[0], v[1], v[2]),
      W = new Vector3(0, 0, d);
    if (u.clone().cross(V).dot(W) < 0) W.negate();
    const g = new BoxGeometry(1, 1, 1);
    g.applyMatrix4(new Matrix4().makeBasis(u, V, W));
    s.add(g, col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  };
  // ── ice ──
  // A BERG FROZEN INTO THE FLOE. (THE REVIEW OF 12 DECEMBER, round 7: two faceted lumps, a hundred and sixty triangles.) A
  // calved block grounded and frozen in where it stopped: sheer, faceted sides (ice breaks flat), a little narrower at its foot
  // where the sea wore at it before it froze in; on it a second, smaller block heaved up and leaning; both rims bevelled and
  // capped in old snow; the ice blue and banded with the layers it was laid down in, darker and greener towards the foot; a
  // drift of snow packed against its lee, and broken pieces round it. All ice (`mat: 'ice'`; the snow stays snow on it).
  // (FAR, from about 250 m: the same rings at seven corners, the same second block and tipped slab, the drift as a lump of the
  //  same box; the small plates round the foot left out.) Stood only where the floe is under the whole of it: Wake `_bergFits`.
  const BICE = rgb3(P.ice),
    BDICE = rgb3(P.dice),
    BDEEP = rgb3(P.deep),
    BSNOW = rgb3(P.snow);
  const bergCol = (top) => (x, y, z, ny) => {
    const band = 0.5 + 0.5 * Math.sin(y * 1.7 + fbm3(x * 0.2, y * 0.1, z * 0.2, 2) * 4),
      n = fbm3(x * 0.15, y * 0.3, z * 0.15, 3);
    let c = mix3(BICE, BDICE, band * 0.7 + n * 0.3);
    c = mix3(c, BDEEP, (1 - smoothstep((y + 0.5) / 4)) * 0.75);
    return mix3(c, BSNOW, smoothstep((ny - 0.55) / 0.25) * smoothstep((y - top + 1.5) / 1.2));
  };
  const HSNOW = rgb3(P.snow),
    HICE = rgb3(P.ice),
    HDICE = rgb3(P.dice),
    HDEEP = rgb3(P.deep);
  const plateGeo = (w, d, th, seed, far) => {
    const r = makeRng(seed),
      n = far ? 4 : 5,
      ang = [];
    for (let k = 0; k < n; k++) ang.push(((k + 0.15 + r() * 0.7) / n) * 6.2832);
    const rad = ang.map(() => 0.7 + r() * 0.45),
      pl = (k, b) =>
        ang.map((a, q) => [Math.cos(a) * w * rad[q] * k + b * 0.13 * Math.cos(a * 3 + seed), Math.sin(a) * d * rad[q] * k + b * 0.13 * Math.sin(a * 2 + seed)]);
    const col = (x, y, z, ny) => {
      const t = fbm3(x * 0.6 + seed, y * 2, z * 0.6, 2);
      let c = mix3(HICE, HDICE, t);
      c = mix3(c, HDEEP, (1 - smoothstep((y + th * 0.5) / (th * 0.6))) * 0.6);
      return mix3(c, HSNOW, smoothstep((ny - 0.6) / 0.25) * (0.75 + 0.25 * t));
    };
    // (far: no bevel, the top and bottom only, each a quad of two triangles: twelve to a plate)
    if (far) return slabGeo(pl(0.99, 0), pl(0.98, 1), -th / 2, th / 2, col);
    return ringsGeo(
      [
        { y: -th / 2, pts: pl(0.97, 0) },
        { y: th * 0.3, pts: pl(1, 1) },
        { y: th / 2, pts: pl(0.95, 1) },
      ],
      col,
    );
  };
  // A slab between two outlines of the same corners (bottom at y0, top at y1): its sides, and its ends as fans from a corner,
  // flat-shaded and coloured by `col(x, y, z, ny)`.
  const slabGeo = (lo, hi, y0, y1, col) => {
    const n = lo.length,
      P = [],
      v = (q, y) => [q[0], y, q[1]];
    const tri = (a, b, c) => P.push(...a, ...b, ...c);
    // (corners taken in the turn that makes the sides face out: positive area in x, z)
    let area = 0;
    for (let k = 0; k < n; k++) area += lo[k][0] * lo[(k + 1) % n][1] - lo[(k + 1) % n][0] * lo[k][1];
    const o = area > 0 ? [...Array(n).keys()] : [...Array(n).keys()].reverse();
    for (let k = 0; k < n; k++) {
      const i = o[k],
        j = o[(k + 1) % n];
      tri(v(lo[i], y0), v(hi[i], y1), v(lo[j], y0));
      tri(v(lo[j], y0), v(hi[i], y1), v(hi[j], y1));
    }
    for (let k = 1; k + 1 < n; k++) {
      tri(v(hi[o[0]], y1), v(hi[o[k + 1]], y1), v(hi[o[k]], y1));
      tri(v(lo[o[0]], y0), v(lo[o[k]], y0), v(lo[o[k + 1]], y0));
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
    g.computeVertexNormals();
    const N = g.attributes.normal,
      C = new Float32Array(P.length);
    for (let k = 0; k < P.length / 3; k++) {
      const c = col(P[k * 3], P[k * 3 + 1], P[k * 3 + 2], N.getY(k));
      C.set(c, k * 3);
    }
    g.setAttribute('color', new BufferAttribute(C, 3));
    return g;
  };
  const floeberg = (s, far) => {
    // (round 8: it read as two octagonal drums stacked, flat-topped and sheer. Now each ring of the block has its own breaks,
    //  so the faces lean in and out between rings as broken ice does; a fracture runs down one side as a slot; the top is not
    //  a lid but a worn crown, bevelled to its snow; the second block leans on the first, its foot sunk in it; a slab broken off
    //  the side lies tipped against its foot, and smaller plates round it. Flat-shaded: ice breaks flat.)
    const r = makeRng(17),
      N = far ? 7 : 10,
      ring = (y, R, k, k0, cx, cz, slot = 0) => {
        const pts = [];
        for (let j = 0; j < N; j++) {
          const a = (j / N) * 6.2832,
            n = fbm3(Math.cos(a) * 1.3 + k0, 0.5 + y * 0.11, Math.sin(a) * 1.3, 2),
            q = R * k * (1 + (n - 0.5) * 0.7) * (slot && j === (far ? 2 : 3) ? slot : 1);
          pts.push([cx + Math.cos(a) * q, cz + Math.sin(a) * q]);
        }
        return { y, pts };
      };
    // (far: the same rings less the foot's notch and the slot's top and bottom: from 250 m the outline is the same)
    const main = [
      ring(-1.5, 9, 0.9, 3, 0, 0),
      ring(0.3, 9, 0.88, 3.2, 0, 0),
      ring(1.3, 9, 0.98, 3.4, 0.1, 0, 0.72),
      ring(3.0, 9, 1.02, 3.9, 0.15, 0, 0.66),
      ring(4.7, 9, 0.99, 4.3, 0.2, 0, 0.7),
      ring(6.1, 9, 0.95, 4.6, 0.25, 0, 0.8),
      ring(6.9, 9, 0.86, 4.8, 0.3, 0),
      ring(7.4, 9, 0.6, 5.0, 0.3, 0),
    ];
    s.add(ringsGeo(far ? [main[0], main[3], main[4], main[6], main[7]] : main, bergCol(7.4)), [1, 1, 1]);
    // the second block, heaved up on it and leaning over: its foot sunk a metre and a half into the first
    s.add(
      ringsGeo(
        far
          ? [ring(-1.5, 5, 0.95, 7, 0, 0), ring(3.2, 5, 1.03, 7.8, 0.2, 0), ring(5.2, 5, 0.62, 8.3, 0.3, 0)]
          : [
              ring(-1.5, 5, 0.95, 7, 0, 0),
              ring(1.0, 5, 1, 7.4, 0, 0),
              ring(3.2, 5, 1.03, 7.8, 0.2, 0),
              ring(4.6, 5, 0.94, 8.1, 0.3, 0),
              ring(5.2, 5, 0.62, 8.3, 0.3, 0),
            ],
        bergCol(5.2),
      ),
      [1, 1, 1],
      2.6,
      6.6,
      -1.4,
      -0.12,
      0.4,
      0.2,
    );
    // a slab broken from its side, tipped against the foot (its lower edge in the floe), and smaller plates round it
    s.add(plateGeo(4.2, 2.8, 1.1, 41, far), [1, 1, 1], -9.4, 1.2, 2.5, 0.1, 0.5, 0.85);
    // the drift in its lee
    if (far) rockFar(s, 3.8, -8.6, 0.3, -3.4, P.snow, 0.9, 0.5, 1.7, 31, 1, 0.12, P.ice, 'slab');
    else s.rock(3.8, -8.6, 0.3, -3.4, P.snow, 0.9, 0.5, 1.7, 31, 1, 0.12, P.ice);
    if (!far)
      for (let i = 0; i < 3; i++) {
        const a = r() * 6.283,
          d = r.range(9.8, 12.5),
          w = r.range(0.8, 1.7);
        s.add(
          plateGeo(w, w * 0.75, 0.25 + w * 0.2, 50 + i, false),
          [1, 1, 1],
          Math.cos(a) * d,
          0.1,
          Math.sin(a) * d,
          r.range(-0.4, 0.4),
          a,
          r.range(-0.4, 0.4),
        );
      }
  };
  // (cut into squares (`cell`): two hundred and seventy of these as one batch, its bounds the whole map, were drawn every frame
  //  and into every shadow cascade. Squares of a kilometre: each is a draw.)
  def('floeberg', (s) => floeberg(s, false), { cast: true, mat: 'ice', cell: 1000, far: (s) => floeberg(s, true) });
  // A HUMMOCK: floe broken and rafted up where two plates met. (THE REVIEW: five boxes tilted; then six lumpy pillows of ice,
  // round where sea ice breaks square.) Now PLATES: each a slab of floe a third of a metre to a metre thick, its outline the
  // broken polygon a plate breaks into (five to seven straight edges, no two alike), its top and bottom flat, its edge
  // faces sheer and a little bevelled where they were ground against the next plate; tipped and leaning on each other,
  // the biggest up on its edge; the top of each snow-dusted, its broken edges showing the blue of the ice inside, darker
  // where the sea wets it. Smaller pieces fallen round the foot; and the snow the wind has packed into the lee.
  // Ice, all of it (`mat: 'ice'`; what is painted snow-white stays snow under it). Flat-shaded: ice breaks flat.
  // (FAR, from 120 m: the same six plates, the same outlines with one corner in three let go, the same leans; the drift; the
  //  small pieces left out.)
  const hummock = (s, far) => {
    const r = makeRng(3);
    for (let i = 0; i < 6; i++) {
      const w = r.range(1.6, 3.4),
        th = r.range(0.32, 0.6) * (i === 0 ? 1.6 : 1),
        x = r.range(-3.5, 3.5),
        y = r.range(0.5, 1.6) + (i === 0 ? 0.8 : 0),
        z = r.range(-2.5, 2.5),
        rx = r.range(-0.7, 0.7) + (i === 0 ? 0.6 : 0),
        ry = r() * 3,
        rz = r.range(-0.6, 0.6);
      s.add(plateGeo(w * 1.1, w * r.range(0.7, 1.0), th * w * 0.5, 20 + i, far), [1, 1, 1], x, y, z, rx, ry, rz);
    }
    if (far) return rockFar(s, 2.6, -1.5, 0, 2.2, P.snow, 1.6, 0.3, 0.9, 41, 1, 0.3, P.ice, 'slab');
    // (the small pieces: broken plates too, a hand thick, lying about the foot)
    for (let i = 0; i < 3; i++) {
      const w = r.range(0.35, 0.7);
      s.add(
        plateGeo(w, w * 0.8, 0.12 + w * 0.15, 30 + i, false),
        [1, 1, 1],
        r.range(-5, 5),
        0.06,
        r.range(-3.5, 3.5),
        r.range(-0.3, 0.3),
        r() * 3,
        r.range(-0.3, 0.3),
      );
    }
    s.rock(2.6, -1.5, 0, 2.2, P.snow, 1.6, 0.3, 0.9, 41, 1, 0.3, P.ice);
  };
  def('hummock', (s) => hummock(s, false), {
    cast: true,
    mat: 'ice',
    far: (s) => hummock(s, true),
    reach: 1400,
    cell: 1000, // (big squares: each is a draw)
  });
  // A spire of twisted ice, the kind the Tusk Twist is named for. (THE REVIEW: nine short cylinders stacked, each turned a
  // little.) One spire, rising from a broken footing, its six ridges wound round it three times over as it narrows, leaning a
  // little and coming to a point; ice through and through.
  def(
    'tusk',
    (s) => {
      const P0 = [];
      for (let i = 0; i <= 28; i++) {
        const t = i / 28;
        P0.push([Math.sin(t * 2.4) * 0.9, -3 + t * 72, Math.cos(t * 2.1) * 0.7 - 0.7]);
      }
      s.add(
        sweepGeo(
          P0,
          (t, j, n) => {
            const a = (j / n) * 6.2832 + t * 3 * 6.2832,
              r = (4.0 * (1 - t) ** 0.85 + 0.12) * (j % 2 ? 0.74 : 1);
            return [Math.cos(a) * r, Math.sin(a) * r];
          },
          12,
          { up: [0, 0, 1] },
        ),
        P.deep,
        0,
        0,
        0,
        0,
        0,
        0,
        1,
        1,
        1,
        P.ice,
      );
      const r = makeRng(5);
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + r() * 0.4;
        s.add(
          new Geo().rock(r.range(1.4, 2.4), 0, 0, 0, i % 2 ? P.dice : P.ice, 1.1, 0.5, 0.9, 50 + i, 0, 0.25, P.snow).build(),
          [1, 1, 1],
          Math.cos(a) * 4.2,
          0.2,
          Math.sin(a) * 4.2,
          r.range(-0.4, 0.4),
          a,
          r.range(-0.4, 0.4),
        );
      }
      s.rock(3.2, 0, -0.4, 0, P.snow, 1.6, 0.3, 1.6, 57, 1, 0.3, P.ice);
    },
    // (it is ice, all of it: the ice the floebergs are made of, clear and cracked and lit from inside, not the snow surface)
    { cast: true, mat: 'ice' },
  );
  // A FAR BERG, on the horizon. (It was two lumps of rock in an ice material.) A tabular berg a hundred and eighty metres
  // long, sixty high: sheer walls banded with the years of snow the ice-shelf it broke from laid down, a notch the sea has cut
  // at the waterline, the top flat and white, its edge rounded off; and at one end the pinnacle where it is breaking up,
  // standing another forty metres over the table. (Seen from kilometres away only: its outline and its bands are what show.)
  // (round 13, WAKE-G11 "does not hold", issues/wake-gpu2.md: alone "still a rounded blob with a band of studs"; from the road
  //  "flat grey slab shapes in the haze just above the horizon that look like they hover". Three causes, all fixed here: its
  //  plan was a rounded oblong of sixteen corners with a soft noise (a blob); its colour bands were blotches of a 3-D noise
  //  (studs); and it was deep blue from six metres down, the colour of the hazed sea, so at a few kilometres the white top
  //  stood alone over the water. Now: the plan of a cliffed berg, twenty-eight corners with bays and buttresses cut into its
  //  walls by a sharper noise; the walls sheer to a flat top with a hard edge; the walls white ice to the waterline, banded
  //  level with the years of snow (stripes in height, broken a little by the wall's own corner, never blotches), streaked
  //  darker in the bays; and only the wave-cut notch and what is under the water blue: the berg stands ON the sea.)
  const FB = { w: rgb3(P.snow), i: rgb3(P.ice), d: rgb3(P.dice), x: rgb3(P.deep) };
  const fbRing = (y, k, seed, cx, cz, ax, az, N, cut = 0.34) => {
    const pts = [];
    for (let j = 0; j < N; j++) {
      const a = (j / N) * 6.2832,
        c = Math.cos(a),
        sn = Math.sin(a),
        n = fbm3(c * 1.8 + seed, 0.3, sn * 1.8, 3),
        bay = fbm3(c * 4.2 + seed * 2, 1.7, sn * 4.2, 2), // (the bays and buttresses: the same at every height, so the walls stay sheer)
        r = k * (1 + (n - 0.5) * cut + (bay - 0.5) * cut * 1.5);
      pts.push([cx + Math.sign(c) * Math.abs(c) ** 0.45 * ax * r, cz + Math.sign(sn) * Math.abs(sn) ** 0.45 * az * r]);
    }
    return { y, pts };
  };
  const fbCol = (x, y, z, ny) => {
    // level bands of firn, a few metres apart, faint; a darker streak where the wall turns into a bay
    const band = 0.5 + 0.5 * Math.sin(y * 0.62 + fbm3(x * 0.01, 0, z * 0.01, 2) * 2.2),
      streak = fbm3(x * 0.03, y * 0.004, z * 0.03, 2);
    let c = mix3(FB.w, FB.i, 0.35 + band * 0.4);
    c = mix3(c, FB.d, Math.max(0, streak - 0.55) * 1.6);
    c = mix3(c, FB.d, (1 - smoothstep((y - 0.4) / 2.6)) * 0.7); // (the wave-cut notch)
    c = mix3(c, FB.x, 1 - smoothstep((y + 1.5) / 1.5)); // (under the water)
    return mix3(c, FB.w, smoothstep((ny - 0.5) / 0.25));
  };
  def(
    'farberg',
    (s) => {
      // (round 13: the walls of a tabular berg are firn, matte white: drawn in the ice material its bubble grain, sized for a
      //  floeberg, tiled over a kilometre of wall as rows of studs. Snow, with the bands in its colour.)
      s.surf('snow');
      s.add(
        ringsGeo(
          [
            // (round 13, WAKE-H3: the bases were lost in the haze and the bergs hung over the horizon as grey rectangles: now a
            //  wave-cut RAM shelf awash at the waterline, white, a little wider than the wall, gives each a foot on the sea)
            [-36, 1.08],
            [-1.2, 1.15],
            [0.5, 1.13],
            [0.9, 0.985],
            [3.2, 1.02],
            [30, 1.0],
            [55, 0.995],
            [58.2, 0.975],
            [59.4, 0.93],
          ].map(([y, k]) => fbRing(y, k, 6, 0, 0, 175, 118, 32)),
          fbCol,
        ),
        [1, 1, 1],
      );
      s.add(
        ringsGeo(
          // the upper block where it is breaking up: a second shelf, stepped back, sheer, its top broken and leaning (not a dome)
          [
            [40, 1.12, 0],
            [62, 1.04, 2],
            [74, 1.0, 4],
            [78.5, 0.95, 6],
            [79.6, 0.7, 7],
          ].map(([y, k, o]) => fbRing(y, k, 2, 92 + o, 38 - o * 0.6, 52, 30, 14, 0.42)),
          fbCol,
        ),
        [1, 1, 1],
      );
    },
    // (round 14, `mat: 'berghaze'`: the haze on it is held under a limit, see the material in `_land`)
    { lod: false, mat: 'berghaze' }, // (a landmark: a far version would swap while it filled the sky)
  );
  // ── Port Thaw ──
  def(
    'boathouse',
    (s, g) => {
      // tinted: the walls
      s.box(11, 6, 9, 0, 0, 0, [1, 1, 1]);
      for (const k of [-1, 1]) lean(new BoxGeometry(7.4, 0.5, 10.4), P.tar, k * 3, 7.9, 0, 0, k * -0.62)(s);
      lean(new ConeGeometry(4.5, 4, 4), [1, 1, 1], 0, 7.4, 4.5, 0, 0, Math.PI / 4, 1.2, 1, 0.02)(s);
      s.box(11.6, 0.5, 9.6, 0, -0.4, 0, P.dplank);
      g.box(2.2, 2, 0.2, -2.6, 2, 4.56, G.warm);
      g.box(1.6, 1.4, 0.2, 2.8, 2.6, 4.56, G.warm);
      s.box(2.4, 3.6, 0.3, 0.2, 0, 4.5, P.dplank);
      s.cyl(0.5, 0.5, 2.6, 3.2, 8.4, -1, P.tar, 5);
    },
    { cast: true },
  );
  def('shanty', (s, g) => {
    s.box(3.4, 3, 3.4, 0, 0.3, 0, [1, 1, 1]);
    lean(new BoxGeometry(4.2, 0.3, 4), P.tar, 0, 3.6, 0, 0.16, 0)(s);
    g.box(0.9, 0.8, 0.2, 0, 1.9, 1.76, G.warm);
    s.cyl(0.18, 0.18, 1.6, 1, 3.4, -1, P.tar, 4);
    for (const k of [-1, 1]) s.box(0.3, 0.3, 5, k * 1.5, 0, 0, P.dplank);
  });
  def(
    'rack',
    (s) => {
      for (const k of [-1, 1]) {
        lean(new BoxGeometry(0.2, 6.4, 0.2), P.plank, k * 3, 3, -0.9, 0.3, 0)(s);
        lean(new BoxGeometry(0.2, 6.4, 0.2), P.plank, k * 3, 3, 0.9, -0.3, 0)(s);
      }
      s.beam(6.6, 0.16, 0.16, 0, 5.9, 0, P.plank);
      for (let i = 0; i < 9; i++) s.beam(0.12, 1.5, 0.5, -2.6 + i * 0.65, 5, 0, i % 3 ? P.belly : P.orange);
    },
    { anim: 'sway' },
  );
  def('crate', (s) => {
    s.box(2, 2, 2, 0, 0, 0, P.plank);
    s.box(1.6, 1.6, 1.6, 2.1, 0, 0.4, P.dplank, 0.5);
    s.box(1.5, 1.5, 1.5, 0.8, 2, 0.2, P.rope, 0.2);
    s.cyl(0.7, 0.7, 2.2, -1.9, 0, -0.6, P.blue, 7);
  });
  def(
    'kite',
    (s) => {
      // tinted. It flies on fifty metres of line; the pole is at the origin
      s.cyl(0.1, 0.14, 3, 0, 0, 0, P.plank, 4);
      lean(new BoxGeometry(0.06, 52, 0.06), P.rope, 9, 27, 0, 0, -0.35)(s);
      lean(new ConeGeometry(3.2, 4.4, 4), [1, 1, 1], 18, 53.4, 0, 0, 0, 0, 1, 1, 0.04)(s);
      lean(new ConeGeometry(3.2, 7, 4), [1, 1, 1], 18, 47.7, 0, Math.PI, 0, 0, 1, 1, 0.04)(s);
      for (let i = 0; i < 6; i++) s.beam(0.5, 0.9, 0.05, 18 + Math.sin(i) * 0.6, 42.6 - i * 1.5, 0, i % 2 ? P.white : P.yellow);
    },
    { anim: 'sway' },
  );
  def(
    'trawler',
    (s, g) => {
      // frozen in where she stopped, a few degrees off true. Tinted: the hull
      s.add(new Geo().ball(1, 0, 0, 0, [1, 1, 1], 5, 3.2, 16, 9).build(), [1, 1, 1], 0, 0.6, 0);
      s.box(8.4, 0.5, 26, 0, 2.6, 0, P.plank);
      s.box(6, 5, 7, 0, 3, -5, P.white);
      g.box(4.4, 1.2, 0.2, 0, 6, -1.44, G.warm);
      s.cyl(0.9, 1.1, 4, 0, 8, -6.4, P.red, 7);
      s.cyl(0.16, 0.2, 12, 0, 3, 6, P.dplank, 5);
      lean(new BoxGeometry(0.16, 10, 0.16), P.dplank, 0, 8.6, 2.6, -0.8, 0)(s);
      g.ball(0.4, 0, 15.2, 6, G.red, 1, 1, 1, 5);
    },
    { cast: true },
  );
  def(
    'buoy',
    (s, g) => {
      s.cyl(1.3, 1.7, 1.6, 0, 0, 0, [1, 1, 1], 8);
      s.cone(1.3, 2.6, 0, 1.6, 0, [1, 1, 1], 8);
      s.cyl(0.1, 0.1, 2, 0, 4.2, 0, P.tar, 4);
      g.ball(0.45, 0, 6.4, 0, [3.2, 2.6, 2.2], 1, 1, 1, 6);
    },
    { anim: 'bob', glowAnim: 'flicker', tintGlow: true },
  );
  def(
    'lighthouse',
    (s, g) => {
      for (let i = 0; i < 5; i++) s.cyl(5.2 - i * 0.6, 5.8 - i * 0.6, 9, 0, i * 9, 0, i % 2 ? P.white : P.red, 10);
      s.cyl(4.6, 4.6, 0.8, 0, 45, 0, P.tar, 10);
      g.cyl(2.2, 2.2, 4, 0, 45.8, 0, G.lamp, 8);
      s.cone(3.6, 3.4, 0, 49.8, 0, P.red, 10);
      s.box(9, 5, 8, 7, 0, 0, P.white);
      lean(new BoxGeometry(10, 0.5, 9), P.red, 7, 6, 0, 0, 0.2)(s);
      g.box(1.6, 1.6, 0.2, 7, 2, 4.06, G.warm);
    },
    { cast: true },
  );
  // ── the Stalwart ──
  def(
    'icebreaker',
    (s, g) => {
      // deck at y = 0, bow towards +Z; the road runs down the middle and under her bridge
      s.box(46, 15, 96, 0, -15, -6, P.tar);
      s.box(46.6, 3, 96.6, 0, -4, -6, P.red);
      s.box(47, 0.5, 97, 0, -0.5, -6, P.dplank);
      lean(new ConeGeometry(23.2, 34, 4), P.tar, 0, -7.5, 58, Math.PI / 2, 0, Math.PI / 4, 1.42, 1, 0.66)(s);
      lean(new ConeGeometry(23.4, 34, 4), P.red, 0, -2.5, 58, Math.PI / 2, 0, Math.PI / 4, 1.42, 1, 0.14)(s);
      for (const k of [-1, 1]) {
        s.box(9, 22, 22, k * 17.5, 0, -22, P.white);
        s.box(9.4, 1, 22.4, k * 17.5, 22, -22, P.red);
        for (let y = 5; y < 20; y += 6) g.box(0.2, 1.6, 16, k * 12.94, y, -22, G.warm);
        s.cyl(2.8, 3.2, 14, k * 17.5, 23, -27, P.yellow, 9);
        s.cyl(3, 3, 2.4, k * 17.5, 34.6, -27, P.tar, 9);
        s.box(1, 1.4, 90, k * 22.6, 0, -6, P.white);
      }
      s.box(44, 7, 14, 0, 15, -20, P.white);
      g.box(30, 2.2, 0.2, 0, 18, -12.94, G.warm);
      s.cyl(0.4, 0.5, 20, 0, 22, -20, P.dsteel, 5);
      g.ball(0.7, 0, 42.4, -20, G.red, 1, 1, 1, 6);
      for (const k of [-1, 1]) {
        s.box(6, 3, 12, k * 16, 0, 22, P.orange);
        s.cyl(1.8, 1.8, 0.8, k * 16, 0, 38, P.dsteel, 8);
      }
    },
    { cast: true },
  );
  // ── warm water ──
  def(
    'hotpool',
    (s, g) => {
      s.cyl(9, 10.4, 1.6, 0, -1, 0, P.ice, 12, 0, 0, P.dice);
      g.cyl(7.8, 7.8, 0.3, 0, 0.5, 0, G.pool, 12);
      g.cyl(4, 4, 0.3, 1, 0.56, 0.6, [0.9, 3.0, 2.6], 9);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.3;
        s.ball(0.9, Math.cos(a) * 5.4, 1.1, Math.sin(a) * 5.4, P.plank, 1, 1, 1, 6, P.red);
        s.ball(0.5, Math.cos(a) * 5.4, 2.1, Math.sin(a) * 5.4, P.tusk, 1, 1, 1, 5);
      }
    },
    { glowAnim: 'throb', anim: 'breathe' },
  );
  def('vent', (s, g) => {
    s.cone(4.4, 3.4, 0, -0.6, 0, P.dice, 7, P.snow);
    g.cyl(1.1, 1.1, 0.3, 0, 2.5, 0, G.pool, 6);
  });
  // ── animals ──
  // (THE REVIEW OF 11 DECEMBER: the seal was an egg with a ball on it, the whale an egg with a fin.)
  // A SEAL hauled out on the ice, nose to +Z. (It was an egg with a ball on it, then three eggs, then a turned body with balls
  // for a head.) One body from the tip of the tail to the nose, swept along a spine that lies in the "banana" a hauled-out
  // seal rests in: belly down on the ice in the middle, the hind end and the head both held up off it. Deep in the chest,
  // tapering to the hips, flat underneath; the neck rising out of the shoulders without a seam, the head on it and the
  // muzzle; dark and mottled above, pale on the belly (the mottle is in the shape's own colours, not a texture). The fore
  // flippers splayed on the ice at the chest, the hind pair held together and up behind, each a paddle thick at its root
  // and thin at its edge with the ridges of its digits; dark eyes, a dark nose with its nostrils.
  // (FAR, from 120 m: the same spine and the same sections at six corners and fewer rings, the same four flippers; the eyes
  //  and nostrils left out.)
  // (It rocks on its belly, head and tail both rising and falling (`swing` turns the whole prop about its origin, a little
  //  each way): the origin is the middle of the belly, where it touches the ice, and both ends are held up clear of it.)
  const SEALD = rgb3(0x55565e),
    SEALM = rgb3(P.seal),
    SEALB = rgb3(P.belly),
    SEALS = rgb3(0x3a3b42);
  const coat = (g, belly = true) => {
    const p = g.attributes.position,
      n = g.attributes.normal,
      c = new Float32Array(p.count * 3);
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k),
        y = p.getY(k),
        z = p.getZ(k),
        spot = fbm3(x * 2.6, y * 2.6, z * 2.6, 3),
        under = belly ? smoothstep((-n.getY(k) + 0.15) / 0.5) : 0;
      let col = mix3(SEALM, SEALD, smoothstep((n.getY(k) - 0.2) / 0.6) * 0.7);
      col = mix3(col, SEALS, Math.max(0, spot - 0.58) * 3.2);
      col = mix3(col, SEALB, under);
      c[k * 3] = col[0];
      c[k * 3 + 1] = col[1];
      c[k * 3 + 2] = col[2];
    }
    g.setAttribute('color', new BufferAttribute(c, 3));
    return g;
  };
  const seal = (s, g, far) => {
    // the spine: [z, y of the middle of the section, half width, half height above, half height below]
    // (more sections through the neck and head than before: the head is a head, with a brow, a stop and a muzzle, not the end
    //  of an egg)
    const sp = [
      [-3.25, 0.62, 0.06, 0.05, 0.05],
      [-2.85, 0.6, 0.3, 0.26, 0.22],
      [-2.2, 0.58, 0.56, 0.48, 0.42],
      [-1.3, 0.66, 0.84, 0.66, 0.6],
      [-0.3, 0.74, 0.98, 0.76, 0.72],
      [0.6, 0.82, 0.96, 0.74, 0.66],
      [1.3, 1.0, 0.8, 0.62, 0.52],
      [1.8, 1.36, 0.56, 0.46, 0.4],
      [2.1, 1.66, 0.46, 0.42, 0.36],
      [2.38, 1.86, 0.43, 0.4, 0.31],
      [2.6, 1.9, 0.36, 0.33, 0.26],
      [2.8, 1.84, 0.27, 0.2, 0.22],
      [2.98, 1.8, 0.2, 0.15, 0.17],
      [3.1, 1.79, 0.1, 0.08, 0.09],
    ];
    const keep = far ? [0, 1, 2, 4, 6, 7, 9, 11, 13] : null,
      S = keep ? sp.filter((_, i) => keep.includes(i)) : sp;
    const n = far ? 6 : 14,
      body = sweepGeo(
        S.map(([z, y]) => [0, y, z]),
        (t, j, m, i) => {
          const [z, , w, hu, hd] = S[i],
            a = (j / m) * 6.2832,
            sn = Math.sin(a),
            cs = Math.cos(a);
          // (the muzzle is broader than it is deep at its whisker pads, and the brow stands up over the eyes)
          const pad = z > 2.7 && z < 3.05 && !far ? 1 + 0.18 * Math.max(0, -sn) * Math.abs(cs) : 1,
            brow = z > 2.3 && z < 2.7 && !far ? 1 + 0.12 * Math.max(0, sn) * Math.abs(cs) : 1;
          return [cs * w * pad, sn * (sn > 0 ? hu * brow : hd)];
        },
        n,
        { up: [0, 1, 0], caps: true },
      );
    s.surf('paint'); // (wet pelt, smooth, all of it: the nose and eyes are not tarred iron, which is what their colour is elsewhere)
    s.add(coat(body), [1, 1, 1]);
    // THE FLIPPERS. A fore flipper: from a thick root at the chest out to a broad paddle, the five digits as ridges along its top
    // and a dark claw at the end of each; laid splayed on the ice, its elbow bulging out of the flank. A hind flipper: a fan,
    // narrow at the ankle and wide at the trailing edge, its digits as ridges out to five points with the web cut back
    // between them; the pair held together and up behind, sole to sole.
    const flip = (root, tip, w0, w1, th, up, digits, notch) => {
      const Pp = [],
        k = far ? 2 : 5;
      for (let i = 0; i <= k; i++) {
        const t = i / k;
        Pp.push([root[0] + (tip[0] - root[0]) * t, root[1] + (tip[1] - root[1]) * t, root[2] + (tip[2] - root[2]) * t]);
      }
      const m = far ? 4 : 10;
      const geo = sweepGeo(
        Pp,
        (t, j, mm) => {
          const a = (j / mm) * 6.2832,
            w = w0 + (w1 - w0) * Math.pow(t, 0.8),
            rib = digits && !far ? 1 + 0.4 * Math.max(0, Math.cos(a * 5)) * t : 1;
          // (the trailing edge of a hind flipper notched between its digits, near the end only)
          const cut = notch && !far ? 1 - 0.18 * Math.max(0, t - 0.75) * 4 * (0.5 + 0.5 * Math.cos(Math.cos(a) * 15)) : 1;
          return [Math.cos(a) * w * cut, Math.sin(a) * th * (1 - t * 0.6) * Math.abs(Math.cos(a)) ** 0.3 * rib + Math.sin(a) * 0.006];
        },
        m,
        { up, caps: true, flat: true },
      );
      s.add(coat(geo, false), [1, 1, 1]);
    };
    for (const k of [-1, 1]) {
      // fore: the elbow, then the flipper splayed forward and out on the ice
      if (!far) s.add(new SphereGeometry(0.24, 7, 5), P.seal, k * 0.8, 0.46, 0.9, 0, 0, 0, 1.2, 0.8, 1.1);
      flip([k * 0.74, 0.4, 0.9], [k * 1.46, 0.1, 1.2], 0.16, 0.26, 0.085, [0, 1, 0], true, false);
      // its claws: five dark points along its leading edge, curled down onto the ice
      if (!far) {
        const dx = k * 0.72,
          dz = 0.3,
          dl = Math.hypot(dx, dz),
          ux = dx / dl,
          uz = dz / dl;
        for (let i = 0; i < 5; i++) {
          const f = (i - 2) * 0.1,
            c = new ConeGeometry(0.03, 0.13, 4);
          c.rotateX(Math.PI / 2 + 0.45); // (pointing forward and curled down onto the ice)
          c.rotateY(Math.atan2(ux, uz));
          s.add(c, 0x1a1a1e, k * 1.46 + ux * 0.1 - uz * f, 0.08, 1.2 + uz * 0.1 + ux * f);
        }
      }
      // hind: the fan, held up behind
      flip([k * 0.05, 0.62, -3.05], [k * 0.38, 0.92, -3.8], 0.1, 0.27, 0.055, [k, 0.3, 0], true, true);
    }
    // the face: the nose with its two nostril slits, the eyes, dark and wet, set under the brow; the ear holes behind them;
    // the whisker pads either side of the muzzle, freckled with the pits the whiskers grow from
    s.add(new SphereGeometry(0.075, far ? 4 : 7, far ? 3 : 5), P.tar, 0, 1.83, 3.12, 0, 0, 0, 1.7, 1, 0.75);
    if (!far) {
      for (const k of [-1, 1]) {
        s.add(new SphereGeometry(0.02, 4, 3), 0x08080a, k * 0.045, 1.85, 3.17, 0, 0, 0, 0.6, 1, 0.6);
        s.add(new SphereGeometry(0.085, 8, 6), P.tar, k * 0.28, 2.0, 2.58, 0, 0, 0, 1, 1, 0.72);
        s.add(new SphereGeometry(0.018, 4, 3), 0xd8dce4, k * 0.29, 2.03, 2.622); // (the wet light in the eye)
        s.add(new SphereGeometry(0.03, 4, 3), 0x1a1a20, k * 0.36, 1.98, 2.3);
        s.add(new SphereGeometry(0.12, 7, 5), 0x7a7a82, k * 0.13, 1.72, 2.98, 0, 0, 0, 1, 0.75, 0.9);
        for (let i = 0; i < 6; i++)
          s.add(new SphereGeometry(0.012, 3, 2), 0x2a2a30, k * (0.1 + (i % 3) * 0.05), 1.7 + Math.floor(i / 3) * 0.05, 3.06 - (i % 3) * 0.04);
      }
    }
    s.surf(null);
  };
  def('seal', (s) => seal(s, null, false), { anim: 'swing', far: (s) => seal(s, null, true) });
  // A WHALE THAT SWIMS (the owner, 14 December, of the back that lay here and heaved: "thsi whale is not moving like.. at all..
  // just kinda bobbing, may as well be dead"). The whole animal, nose to +Z, its spine STRAIGHT along y = 0: the shader
  // (`LIFE.whale`, below the kit) lays that spine along the line the whale swims and bends the body to it, so the body is
  // swept through close stations (a ring every metre and a half or so) and bends smoothly. The boss of the head forward,
  // broad and deep through the back, the hump and the fin behind it, the stock narrowing and flattened side to side as a
  // whale's is, to the flukes, each a blade thick at its leading edge and thin at its trailing one, a notch between them,
  // pale underneath. The paired blowholes behind their splash guard (the blow comes from there: `WHALE.blowhole`), barnacles
  // crusted round them, pale scars raked along the back. It has no flippers: they are never above the water.
  // (lod: false: some forty of them, never drawn far.)
  const WH = rgb3(P.whale),
    WHD = rgb3(0x28344a),
    WHL = rgb3(0x5a6a84),
    WSCAR = rgb3(0xa9b4c4),
    WPALE = rgb3(0xc8ccd2);
  const hide = (g, pale = 0) => {
    const p = g.attributes.position,
      n = g.attributes.normal,
      c = new Float32Array(p.count * 3);
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k),
        y = p.getY(k),
        z = p.getZ(k),
        mot = fbm3(x * 0.35, y * 0.35, z * 0.35, 3),
        scar = fbm3(x * 3.1 + z * 0.4, y * 0.6, z * 0.12, 2);
      let col = mix3(WH, WHD, smoothstep((n.getY(k) - 0.3) / 0.6) * 0.6);
      col = mix3(col, WHL, Math.max(0, mot - 0.55) * 2.4);
      col = mix3(col, WSCAR, Math.max(0, scar - 0.7) * 3.5 * smoothstep(n.getY(k)));
      // (the underside of the flukes, which is what is seen as they go up: white, broken by the dark in blotches and along the edge)
      if (pale)
        col = mix3(
          col,
          WPALE,
          pale *
            smoothstep((-n.getY(k) - 0.2) / 0.5) *
            (0.5 + 0.5 * smoothstep((fbm3(x * 0.9, 0, z * 1.3, 3) - 0.4) * 5)) *
            (1 - smoothstep((Math.abs(x) - 4.6) * 1.5)),
        );
      c[k * 3] = col[0];
      c[k * 3 + 1] = col[1];
      c[k * 3 + 2] = col[2];
    }
    g.setAttribute('color', new BufferAttribute(c, 3));
    return g;
  };
  def(
    'whaleback',
    (s) => {
      // [z, half width, half height above, half height below] at the old stations, then a ring every metre and a half between them
      // (Catmull-Rom through each column), so that the body bends without corners when the shader arches it
      const st = [
        [15.6, 0.4, 0.35, 0.4],
        [14.2, 1.9, 1.05, 1.4],
        [12.2, 3.0, 1.62, 2.4],
        [9.6, 3.7, 1.86, 2.9],
        [6, 4.6, 1.92, 3.3],
        [1, 5.6, 2.24, 3.6],
        [-4, 5.4, 2.4, 3.4],
        [-9, 4.0, 2.12, 2.8],
        [-13, 2.4, 1.76, 2.0],
        [-16.4, 1.1, 1.45, 1.45],
        [-19, 0.62, 0.95, 0.95],
        [-20.9, 0.42, 0.55, 0.55],
        [-21.7, 0.2, 0.3, 0.3],
      ];
      const sp = [];
      for (let i = 0; i + 1 < st.length; i++) {
        const a = st[Math.max(0, i - 1)],
          b = st[i],
          c = st[i + 1],
          d = st[Math.min(st.length - 1, i + 2)],
          m = Math.max(1, Math.round((b[0] - c[0]) / 1.5));
        for (let j = 0; j < m; j++) {
          const t = j / m,
            t2 = t * t,
            t3 = t2 * t;
          sp.push(
            b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)),
          );
        }
      }
      sp.push(st[st.length - 1]);
      s.surf('paint'); // (skin, wet: smooth)
      s.add(
        hide(
          sweepGeo(
            sp.map(([z]) => [0, 0, z]),
            (t, j, m, i) => {
              const [, w, hu, hd] = sp[i],
                a = (j / m) * 6.2832,
                sn = Math.sin(a);
              return [Math.cos(a) * w, sn * (sn > 0 ? hu : hd)];
            },
            16,
            { caps: true },
          ),
        ),
        [1, 1, 1],
      );
      // the fin on the hump: a blade raked back, thick at its root and leading edge (its root sunk in the back, which is 2.4 high there)
      const fin = [];
      for (let i = 0; i <= 4; i++) {
        const t = i / 4;
        fin.push([0, 2.0 + t * 1.9, -3.2 - t * 1.9 - t * t * 0.6]);
      }
      s.add(
        hide(
          sweepGeo(
            fin,
            (t, j, m) => {
              const a = (j / m) * 6.2832,
                c = 1.8 * (1 - t * 0.82),
                th = 0.3 * (1 - t * 0.7),
                u = Math.cos(a);
              return [-Math.sin(a) * th * (u > 0 ? 1 : 0.55), u * c * (u > 0 ? 0.4 : 0.6)]; // (counter-clockwise round the path, as sweepGeo winds: it was inside out)
            },
            8,
            { up: [0, 0, 1], caps: true, flat: true },
          ),
        ),
        [1, 1, 1],
      );
      // the flukes: each a blade swept from the stock to its tip, the section a lens (round at the leading edge, sharp behind)
      for (const k of [-1, 1]) {
        const F = [];
        for (let i = 0; i <= 5; i++) {
          const t = i / 5;
          F.push([k * t * 5.4, 0.05 + t * 0.35 + Math.sin(t * Math.PI) * 0.15, -21.5 - t * 1.6 - t * t * 0.9]);
        }
        s.add(
          hide(
            sweepGeo(
              F,
              (t, j, m) => {
                const a = (j / m) * 6.2832,
                  chord = 2.9 * (1 - t * 0.62),
                  th = 0.34 * (1 - t * 0.72),
                  u = Math.cos(a);
                return [-Math.sin(a) * th * (u > 0 ? 1 : 0.35), u * chord * (u > 0 ? 0.3 : 0.7)];
              },
              8,
              { up: [0, 0, -1], caps: true, flat: true },
            ),
            1,
          ),
          [1, 1, 1],
        );
      }
      // the blowholes behind their guard: a ridge of skin, and the two slits, dark, let into the top of the head
      s.add(new SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), P.whale, 0, 1.75, 10.0, 0, 0, 0, 1.0, 0.32, 0.6);
      for (const k of [-1, 1]) s.add(new BoxGeometry(0.2, 0.12, 0.85), P.tar, k * 0.24, 1.88, 9.25, 0, k * 0.3, 0);
      const r = makeRng(17),
        boss = (x, z) => 1.86 * Math.sqrt(Math.max(0, 1 - (x / 3.7) ** 2)) * (1 - Math.abs(z - 9.6) * 0.02);
      for (let i = 0; i < 9; i++) {
        const x = r.range(-1.5, 1.5),
          z = r.range(10.6, 12.4);
        s.rock(r.range(0.18, 0.36), x, boss(x, z) - 0.12, z, P.belly, 1, 0.45, 1, 40 + i, 0, 0.4, P.white);
      }
      s.surf(null);
    },
    { anim: 'whale', lod: false }, // (some forty of them: never drawn far)
  );
  // A WHOLE ONE, nose to +Z, 66 m with its tusk (round 15, the review's W2: "254 triangles .. from the side a few flat facets, a
  // long tusk, and two flipper SLABS standing off the body like boards"). Built as `whaleback` is: the body swept through
  // stations, each an ellipse with more depth below than above, the skin's mottle in its colours (`hide`); the flippers tapered
  // blades with a lens section, their roots sunk in the flank; the flukes on the stock as whaleback's; the tusk seated in a
  // collar in the upper jaw. (NOT PLACED on any circuit today: `props(['whale'])` shows it alone.)
  def('whale', (s) => {
    // [z, y of the middle, half width, half height above, half height below]
    const sp = [
      [22.4, -0.6, 0.6, 0.5, 0.6],
      [21.2, -0.3, 3.2, 2.4, 2.8],
      [18.4, 0, 5.2, 3.9, 4.6],
      [13.5, 0.1, 6.5, 4.8, 5.6],
      [6, 0, 7.1, 5.2, 6.0],
      [-2, -0.2, 6.8, 5.1, 5.7],
      [-10, -0.2, 5.4, 4.3, 4.7],
      [-17, 0, 3.4, 3.0, 3.1],
      [-22, 0.3, 1.7, 1.9, 1.9],
      [-25.2, 0.5, 0.9, 1.2, 1.2],
      [-26.6, 0.55, 0.4, 0.5, 0.5],
    ];
    s.surf('paint');
    s.add(
      hide(
        sweepGeo(
          sp.map(([z, y]) => [0, y, z]),
          (t, j, m, i) => {
            const [, , w, hu, hd] = sp[i],
              a = (j / m) * 6.2832,
              sn = Math.sin(a);
            return [Math.cos(a) * w, sn * (sn > 0 ? hu : hd)];
          },
          16,
          { caps: true },
        ),
      ),
      [1, 1, 1],
    );
    // a blade from root to tip: the section a lens, round at the leading edge, thin behind; `up` its flat face's normal
    const blade = (path, chord0, th0, up, taper = 0.7) =>
      s.add(
        hide(
          sweepGeo(
            path,
            (t, j, m) => {
              const a = (j / m) * 6.2832,
                chord = chord0 * (1 - t * taper),
                th = th0 * (1 - t * 0.75),
                u = Math.cos(a);
              return [-Math.sin(a) * th * (u > 0 ? 1 : 0.4), u * chord * (u > 0 ? 0.3 : 0.7)];
            },
            8,
            { up, caps: true, flat: true },
          ),
        ),
        [1, 1, 1],
      );
    for (const k of [-1, 1]) {
      // the flippers: from inside the flank, out, down and swept back
      const F = [];
      for (let i = 0; i <= 5; i++) {
        const t = i / 5;
        F.push([k * (5.2 + t * 8.6), -2.6 - t * 3.4, 7.5 - t * 4.2 - t * t * 1.6]);
      }
      blade(F, 4.2, 0.9, [0, 0, 1]);
      // the flukes, on the stock
      const T = [];
      for (let i = 0; i <= 5; i++) {
        const t = i / 5;
        T.push([k * t * 9.0, 0.55 + t * 0.4 + Math.sin(t * Math.PI) * 0.25, -25.8 - t * 2.4 - t * t * 1.8]);
      }
      blade(T, 4.0, 0.6, [0, 0, -1], 0.68);
    }
    // the blowhole's guard on the crown, and the belly pale under the jaw
    s.add(new SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), P.whale, 0, 4.4, 14.5, 0, 0, 0, 1.3, 0.4, 0.9);
    for (const k of [-1, 1]) s.add(new BoxGeometry(0.26, 0.14, 1.1), P.tar, k * 0.3, 4.92, 13.6, 0, k * 0.3, 0);
    // the tusk: out of a collar of skin in the upper jaw, left of the middle, a spiral cone
    s.add(new CylinderGeometry(0.95, 1.25, 1.6, 10), P.whale, 0.8, 0.9, 21.6, Math.PI / 2, 0, 0);
    s.add(new ConeGeometry(0.85, 14, 8, 6), P.tusk, 0.8, 0.95, 29.2, Math.PI / 2, 0, 0);
    s.surf(null);
  });
  // ── race day ──
  // THE QUAY STAND. (THE REVIEW: a stack of boxes under a tilted slab.) A timber grandstand for the harbour on race day, X
  // along the front (44 m), the front at +Z, the seats rising to the back; its piles go down into the quay (over water they
  // would be what holds it up, and they are braced as if they were). A stepped bank of eight tiers, built as one, its riser
  // boards painted red and white in turn and a bench board on every tread; stepped cheek walls at the ends, boarded and
  // capped, with a hand rail up them; a boarded windbreak at the back on its studs; a rail along the front of the deck; and
  // a roof on eight posts: a rafter over each, a beam along the front and the back, purlins across, the striped canvas laid on
  // them and laced down, a scalloped valance along its front edge; a lantern hung under the front beam from each post, and
  // a pair of horns for the commentary on the end posts.
  // (WHAT IT IS MADE OF: tarred timber piles, posts and bracing, not iron; planks; boards painted; canvas: `cloth`)
  // a beam from a to b, `w` wide and `h` deep, its width kept level (for props drawn their true size: braces, rafters, rails)
  const beamAB = (s, col, a, b, w, h) => {
    const u = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      side = new Vector3().crossVectors(u, new Vector3(0, 1, 0));
    if (side.lengthSq() < 1e-8) side.set(1, 0, 0);
    side.normalize();
    const up = new Vector3().crossVectors(u, side).normalize(), // (side, up, along: right-handed. side x u was a mirror: every beam inside out)
      g = new BoxGeometry(1, 1, 1);
    g.applyMatrix4(new Matrix4().makeBasis(side.multiplyScalar(w), up.multiplyScalar(h), u));
    s.add(g, col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  };
  // the profile of a bank of `n` tiers, each `dy` high and `dz` deep, the front of the lowest at z0, lifted by `lift` (its foot stays at 0)
  const tierShape = (n, dy, dz, z0, lift = 0) => {
    const sh = new Shape();
    sh.moveTo(z0, 0);
    for (let i = 0; i < n; i++) {
      sh.lineTo(z0 - i * dz, (i + 1) * dy + lift);
      sh.lineTo(z0 - (i + 1) * dz, (i + 1) * dy + lift);
    }
    sh.lineTo(z0 - n * dz, 0);
    sh.lineTo(z0, 0);
    return sh;
  };
  // the same, built as a solid `w` wide across X, centred on x (shape X becomes the stand's Z, the front at +Z)
  const tierBank = (sh, w) => {
    const g = new ExtrudeGeometry(sh, { depth: w, bevelEnabled: false });
    g.translate(0, 0, -w / 2);
    g.rotateY(-Math.PI / 2);
    return g;
  };
  // THE QUAY STAND. (THE REVIEW: a stack of boxes under a tilted slab.) A timber grandstand for the harbour on race day, X
  // along the front (44 m), the front at +Z, the seats rising to the back; its piles go down into the quay (over water they
  // would be what holds it up, and they are braced as if they were). A stepped bank of eight tiers, built as one, its riser
  // boards painted red and white in turn and a bench board on every tread; stepped cheek walls at the ends, boarded and
  // capped, with a hand rail up them; a boarded windbreak at the back on its studs, a walk behind the top tier; a rail along
  // the front of the deck; and a roof on eight posts: a rafter over each, a beam along the front and the back, purlins across,
  // the striped canvas laid on them, a scalloped valance laced along its front edge; a lantern hung under the front beam
  // beside each post, and a pair of horns for the commentary on the end posts.
  // (WHAT IT IS MADE OF: tarred timber piles, posts and bracing, not iron; planks; boards painted; canvas: `cloth`)
  def(
    'quaystand',
    (s, g) => {
      const PX = [-21.5, -7, 7, 21.5],
        PILE = [-21.5, -14.3, -7, 0, 7, 14.3, 21.5];
      s.surf('wood');
      // the piles, their wales, and their cross bracing (in the planes of the rows)
      for (const x of PILE) for (const z of [1, -8.6, -18]) s.cyl(0.42, 0.46, 30, x, -30.4, z, P.tar, 7);
      for (const z of [1, -8.6, -18]) for (const y of [-3.4, -9]) s.box(44.2, 0.5, 0.4, 0, y, z + 0.44, P.tar);
      for (const x of PX) s.box(0.4, 0.5, 19.4, x + 0.44, -3.4, -8.6, P.tar);
      for (const z of [1, -8.6, -18])
        for (let i = 0; i < 6; i++) beamAB(s, P.dplank, [PILE[i], -8.75, z - 0.5 - (i % 2) * 0.06], [PILE[i + 1], -3.65, z - 0.5 - (i % 2) * 0.06], 0.25, 0.25); // (every other one a hand further out: where two met at a pile their faces were one plane)
      // the deck, its edge board, and the bank of seats as one stepped solid
      s.box(45, 0.7, 20.4, 0, -0.75, -8.6, P.plank);
      s.box(45.2, 0.36, 0.12, 0, -0.62, 1.66, P.dplank);
      s.add(tierBank(tierShape(8, 1.2, 2.2, 1.1), 44), P.plank, 0, 0, 0);
      // the riser boards, red and white, on the face of each riser; a bench board on each tread
      for (let i = 0; i < 8; i++) {
        s.box(43.6, 1.12, 0.06, 0, i * 1.2 + 0.04, 1.13 - i * 2.2, i % 2 ? P.white : P.red);
        s.box(43.8, 0.1, 0.62, 0, (i + 1) * 1.2 - 0.02, 0.72 - i * 2.2, P.dplank);
      }
      // the cheek walls at the ends: stepped, standing 0.6 m over the treads, capped, a hand rail up their tops
      for (const k of [-1, 1]) {
        s.add(tierBank(tierShape(8, 1.2, 2.2, 1.1, 0.6), 0.36), P.blue, k * 22.2, 0, 0);
        for (let i = 0; i < 8; i++) {
          s.box(0.5, 0.12, 2.3, k * 22.2, (i + 1) * 1.2 + 0.6, -i * 2.2, P.dplank);
          s.box(0.14, 1.1, 0.14, k * 22.2, (i + 1) * 1.2 + 0.7, 1.0 - i * 2.2, P.dplank);
        }
        beamAB(s, P.dplank, [k * 22.2, 2.95, 1.6], [k * 22.2, 11.4, -14.9], 0.14, 0.14);
      }
      // the windbreak at the back, boarded on its studs, and the posts that carry the roof
      s.box(44, 12.2, 0.4, 0, -0.05, -18.6, P.red);
      for (let x = -20; x <= 20.1; x += 2.5) s.box(0.24, 12.2, 0.14, x, -0.05, -18.33, P.white);
      s.box(44.4, 0.3, 0.6, 0, 12.15, -18.55, P.dplank);
      for (const x of PX) {
        s.box(0.8, 20.6, 0.8, x, -0.05, -17.9, P.tar);
        s.box(0.6, 15.65, 0.6, x, -0.05, 1.0, P.tar);
        s.box(1.0, 0.3, 1.0, x, -0.08, 1.0, P.dplank);
      }
      // the front rail on the deck
      for (let x = -21.2; x <= 21.3; x += 2.65) s.box(0.14, 1.1, 0.14, x, -0.05, 1.45, P.dplank);
      for (const y of [0.5, 1.0]) s.box(43, 0.1, 0.1, 0, y, 1.45, y > 0.9 ? P.dplank : P.white);
      // the roof: a rafter over each post, beams along front and back under them, purlins across on them
      const slope = Math.atan2(5.0, 18.9),
        roofY = (z) => 15.6 + ((1.0 - z) / 18.9) * 5.0;
      for (const x of PX) beamAB(s, P.tar, [x, roofY(2.6) + 0.12, 2.6], [x, roofY(-18.6) + 0.12, -18.6], 0.36, 0.36);
      s.box(44.6, 0.7, 0.5, 0, 14.92, 1.0, P.tar);
      s.box(44.6, 0.7, 0.5, 0, 19.92, -17.9, P.tar);
      for (let z = 2.2; z >= -18.2; z -= 2.55) s.box(45, 0.22, 0.22, 0, roofY(z) + 0.28, z, P.dplank);
      s.surf('cloth');
      // the canvas: stripes of blue and white, each a hand thick, laid on the purlins
      for (let i = 0; i < 12; i++)
        s.add(new BoxGeometry(3.75, 0.12, 22.4), i % 2 ? P.white : P.blue, -22.5 + i * 3.75 + 1.875, roofY(-8.2) + 0.56, -8.2, slope, 0, 0);
      // its valance along the front: a scallop of canvas flaps hanging from the edge, and the line they are laced to
      for (let i = 0; i < 22; i++)
        s.add(
          new CylinderGeometry(0.98, 0.98, 0.08, 10, 1, false, Math.PI * 1.5, Math.PI),
          i % 2 ? P.white : P.blue,
          -21 + i * 2,
          roofY(2.66) + 0.6,
          2.7,
          Math.PI / 2,
          0,
          0,
          1,
          1,
          0.62,
        );
      s.box(45, 0.16, 0.16, 0, roofY(2.66) + 0.52, 2.7, P.rope);
      s.surf(null);
      // a lantern hung under the front beam beside each post: bracket, chain, cap, cage, foot, the light
      s.surf('iron');
      for (const x of PX) {
        const lx = x + (x < 0 ? 1.4 : -1.4);
        s.box(0.08, 0.08, 0.9, lx, 14.85, 1.4, P.tar);
        s.box(0.04, 0.7, 0.04, lx, 14.15, 1.8, P.tar);
        s.add(new ConeGeometry(0.42, 0.32, 6), P.tar, lx, 14.1, 1.8);
        for (let i = 0; i < 4; i++) s.box(0.05, 0.9, 0.05, lx + Math.cos(i * 1.571 + 0.78) * 0.28, 13.07, 1.8 + Math.sin(i * 1.571 + 0.78) * 0.28, P.tar);
        s.cyl(0.36, 0.3, 0.1, lx, 12.98, 1.8, P.tar, 6);
        g.ball(0.3, lx, 13.45, 1.8, G.warm, 1, 1.25, 1, 7);
      }
      // the horns for the commentary, on the end posts under the beam, splayed
      for (const k of [-1, 1]) {
        s.box(0.12, 0.12, 1.3, k * 21.5, 13.7, 1.6, P.tar);
        s.box(1.1, 0.1, 0.1, k * 21.5, 13.66, 2.2, P.tar); // (the bar the pair is bolted to)
        for (const a of [-0.32, 0.32]) {
          const h = new CylinderGeometry(0.42, 0.07, 1.0, 9);
          h.rotateX(Math.PI / 2 + 0.22);
          h.rotateY(a);
          s.add(h, P.white, k * 21.5 + a * 1.2, 13.7, 2.55);
        }
      }
      s.surf(null);
    },
    { cast: true, glowAnim: 'flicker' },
  );
  def(
    'floestand',
    (s, g) => {
      // A SLAB OF FLOE ON A STACK OF ICE. (It hung from "four balloons, and a rope nobody is holding". The review of 11
      // December: nothing stands on nothing, and the owner had said no balloons. `floepillar` is put under every one, up
      // from the sea or the ice: see _stand below.) The slab, a deck of packed snow on it; four tiers of seats built solid to
      // the deck, each with its bench board, closed at the ends by stepped cheeks and at the back by a boarded windbreak on
      // its battens; a rail along the front of the deck, bollards at its corners; a storm lantern on a post at each corner,
      // and the harbour's bunting on a line between the back two.
      // (WHAT IT IS MADE OF: the slab is sea ice, smooth and blue where it is bare (`paint`: there is no ice surface, and `snow`
      //  is wind-worked snow), with packed snow (`snow`) on it for a deck; the seats, cheeks, windbreak and rail are painted
      //  boards (`wood`), the bunting cotton, the bollards cast iron)
      s.surf('paint').add(new Geo().rock(17, 0, 0, 0, P.dice, 1, 0.3, 0.45, 11, 2, 0.25, P.snow).build(), [1, 1, 1], 0, -5, 0);
      s.surf('snow');
      s.box(30, 1, 12, 0, -1, 0, P.snow);
      s.box(30.3, 0.25, 12.3, 0, -1.05, 0, P.ice);
      s.surf('wood');
      for (let i = 0; i < 4; i++) {
        s.box(28, 1.1 * (i + 1), 2, 0, 0, -1 - i * 2, i % 2 ? P.plank : P.red);
        s.box(28.1, 0.12, 0.8, 0, 1.1 * (i + 1), -0.45 - i * 2, P.dplank);
        for (const k of [-1, 1]) s.box(0.22, 1.1 * (i + 1) + 0.35, 2, k * 14.11, 0, -1 - i * 2, P.blue);
      }
      // the windbreak behind the top tier, boarded, on battens
      s.box(28.4, 2.4, 0.22, 0, 4.4, -8.11, P.blue);
      for (let x = -12; x <= 12.1; x += 4) s.box(0.24, 2.4, 0.14, x, 4.4, -7.95, P.white);
      s.box(28.6, 0.2, 0.4, 0, 6.8, -8.1, P.dplank);
      // the front rail, and bollards at its corners
      for (let x = -10.8; x <= 10.9; x += 3.6) s.box(0.2, 1.1, 0.2, x, 0, 5.6, P.dplank);
      s.box(28.8, 0.14, 0.18, 0, 1.0, 5.6, P.dplank);
      s.surf(null);
      s.box(28.8, 0.08, 0.08, 0, 0.55, 5.6, P.rope);
      s.surf('iron');
      for (const k of [-1, 1]) {
        s.cyl(0.3, 0.34, 0.6, k * 12.6, 0, 4.4, P.dsteel, 7);
        s.cyl(0.42, 0.42, 0.1, k * 12.6, 0.6, 4.4, P.dsteel, 7);
      }
      for (const [x, z] of [
        [-14.4, 5.4],
        [14.4, 5.4],
        [-14.4, -8.6],
        [14.4, -8.6],
      ]) {
        const h = z < 0 ? 8 : 5;
        // (round 16, the review: the automatic far version left out the two front posts and the lanterns' foot and cap, and their
        //  lights hung in the air: post, foot and cap are held into it; the cage's wires stay near only)
        s.held(() => {
          s.surf('wood').box(0.3, h, 0.3, x, 0, z, P.dplank);
          s.surf('iron');
          s.box(0.8, 0.1, 0.8, x, h, z, P.tar);
          s.add(new ConeGeometry(0.62, 0.42, 4), P.tar, x, h + 1.1, z, 0, Math.PI / 4, 0);
        });
        g.box(0.56, 0.78, 0.56, x, h + 0.1, z, G.warm);
        for (const [a, b] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ])
          s.box(0.07, 0.8, 0.07, x + a * 0.3, h + 0.1, z + b * 0.3, P.tar);
        s.box(0.06, 0.22, 0.3, x, h + 1.3, z, P.tar);
      }
      s.surf('cloth');
      s.box(29, 0.14, 0.14, 0, 7.6, -8.6, P.rope);
      for (let i = 0; i < 11; i++) s.add(new ConeGeometry(0.42, 0.9, 4), PAINT[i % 5], -12.5 + i * 2.5, 7.07, -8.6, Math.PI, 0, 0, 1, 1, 0.08);
      s.surf(null);
    },
    { cast: true, glowAnim: 'flicker' },
  );
  // What a floe stand stands on: ice, one unit tall and drawn as tall as it is from the water to the slab. (Its ledges, where
  // the ice was laid down in seasons, and the collar it is frozen into the slab with, are thin in Y: it is stretched.)
  def(
    'floepillar',
    (s) => {
      // (NOT SETTLED: Geo's cure for flush faces grows a part one to three centimetres; this prop is drawn stretched to many times its height, and its thin layers grew into each other and up through what stands on it. Its own layers are kept apart by hand.)
      s._settled = true;
      s.add(new CylinderGeometry(4.6, 7.4, 1, 6, 1, true), P.dice, 0, 0.5, 0, 0, 0.4, 0, 1, 1, 1, P.snow);
      for (const [y, r] of [
        [0.34, 6.5],
        [0.68, 5.55],
        [0.97, 4.75],
      ])
        s.add(new CylinderGeometry(r + 0.2, r + 0.45, 0.03, 6), y > 0.9 ? P.snow : P.ice, 0, y, 0, 0, 0.4, 0);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257 + 0.3,
          h = 0.3 + ((i * 5) % 4) * 0.15;
        s.add(new CylinderGeometry(1.6, 3.2, h, 5), i % 2 ? P.deep : P.dice, Math.cos(a) * 6.4, h / 2, Math.sin(a) * 6.4, 0, a, 0, 1, 1, 1, P.ice);
      }
    },
    { cast: true, mat: 'ice' },
  );
  def(
    'gantry',
    (s, g) => {
      // two channel markers and the harbourmaster's best bunting
      for (const k of [-1, 1]) {
        for (let i = 0; i < 6; i++) s.cyl(1.2, 1.2, 3, k * 12.6, i * 3, 0, i % 2 ? P.white : P.red, 8);
        s.cone(1.6, 2.6, k * 12.6, 18, 0, P.tar, 8);
        g.ball(0.8, k * 12.6, 21.6, 0, k > 0 ? G.green : G.red, 1, 1, 1, 6);
      }
      s.box(25, 3.4, 1.2, 0, 11, 0, P.tar);
      s.box(27, 0.7, 2, 0, 14.4, 0, P.yellow);
      for (let i = 0; i < 12; i++)
        for (let j = 0; j < 2; j++) if ((i + j) % 2) for (const z of [0.66, -0.66]) g.box(2.1, 1.5, 0.1, -11.5 + i * 2.09, 11.2 + j * 1.55, z, [2.6, 2.4, 2.2]);
    },
    { cast: true },
  );
  def(
    'bunting',
    (s) => {
      // (one unit long, scaled to the span. Each pennant a flat triangle of cloth with a little thickness, its own flat faces:
      //  a three-sided cone squashed flat was lit from the wrong side on half its faces: tools/inside-out.mjs)
      s.add(new BoxGeometry(1, 0.05, 0.05), P.rope, 0, 0, 0);
      const tri = new Shape();
      tri.moveTo(-0.03, 0);
      tri.lineTo(0.03, 0);
      tri.lineTo(0, -1.4);
      tri.lineTo(-0.03, 0);
      s.surf('cloth');
      for (let i = 0; i < 13; i++) {
        const fg = new ExtrudeGeometry(tri, { depth: 0.024, bevelEnabled: false });
        fg.translate(0, 0.02, -0.012);
        s.add(fg, PAINT[i % 5], -0.46 + i * 0.0766, 0, 0);
      }
      s.surf(null);
    },
    { anim: 'string:0' },
  );
  // WHAT THE ROAD STANDS ON OVER THE ICE: a column of old ice, and on it the steel. (It was all one prop stretched to the
  // height, so every plate of the steel was stretched with it and had to be kept a hair thick: a girder of cardboard.) Two
  // props now: `pier`, the column, one unit tall and drawn from the ice to under the bearing; and `pierhead`, the steel, drawn
  // its true size where the column ends (see `_piersSteps`).
  // The column: clear old ice, many-sided and not round, wider at the foot where the sea froze round it year on year, the
  // ledges of its seasons standing out frosted white, two lesser columns frozen to its flanks; deep blue low down where it
  // is thickest, paler and whiter up where it is thin and the spray freezes on it. The last fifth is straight: the steel
  // collar clamps it there.
  const ICEC = rgb3(P.ice),
    ICED = rgb3(P.deep),
    ICEM = rgb3(P.dice),
    SNW = rgb3(P.snow);
  const iceCol = (x0, z0, r0, r1, h, N, seed, led) => {
    const rings = [],
      ring = (y, k) => {
        const pts = [];
        for (let j = 0; j < N; j++) {
          const a = (j / N) * 6.2832 + seed,
            n = fbm3(Math.cos(a) * 1.3 + seed, y * 2.2, Math.sin(a) * 1.3, 3),
            r = (y > 0.75 && !led.side ? r1 : r0 + (r1 - r0) * Math.min(1, y / 0.75)) * k * (1 + (n - 0.5) * (y > 0.75 && !led.side ? 0.05 : 0.22));
          pts.push([x0 + Math.cos(a) * r, z0 + Math.sin(a) * r]);
        }
        return { y: y * h, pts };
      };
    // (round 12, WAKE-G10: the ledges of frozen spray were never drawn: their heights were not among these, so the test below never
    //  met one, and the column was a plain eleven-sided drum. They are now; and under each ledge's lip, where the spray ran off and
    //  froze, the places for icicles are handed back in `led.drips` if asked for)
    // (a ledge takes the place of the ring nearest it, and is two rings, its underside and its lip: its top slopes back to the next
    //  ring as rime does. The column so has two rings more than it had, not eight: the piers are in view from the grid)
    const ys = [...new Set([0, 0.12, 0.25, 0.4, 0.55, 0.66, 0.75, 0.88, 1].filter((y) => !led.at.some((l) => Math.abs(l - y) < 0.07)).concat(led.at))].sort(
      (p, q) => p - q,
    );
    for (const y of ys) {
      if (y > h + 1e-6) break;
      if (led.at.some((l) => Math.abs(l - y) < 1e-6)) {
        const lip = ring(y, 1.09);
        rings.push(ring(y - 0.012, 1.0), lip);
        if (led.drips) lip.pts.forEach(([x, z], j) => led.drips.push([x0 + (x - x0) * 0.975, y * h, z0 + (z - z0) * 0.975, j]));
      } else rings.push(ring(y, 1));
    }
    return ringsGeo(rings, (x, y, z, ny) => {
      const t = y / h,
        n = fbm3(x * 0.6, y * 6, z * 0.6, 3);
      let c = mix3(ICED, ICEM, Math.min(1, t * 1.3 + (n - 0.5) * 0.25));
      c = mix3(c, ICEC, smoothstep((t - 0.55) / 0.45) * 0.8);
      return mix3(c, SNW, smoothstep((ny - 0.25) / 0.4));
    }); // (round 13: smooth shading was tried for the flat stripes and lit 50 of its triangles from behind (inside-out.mjs): flat kept)
  };
  def(
    'pier',
    (s) => {
      // (NOT SETTLED: Geo's cure for flush faces grows a part one to three centimetres; this prop is drawn stretched to many times its height, and its thin layers grew into each other and up through what stands on it. Its own layers are kept apart by hand.)
      s._settled = true;
      s.surf('paint');
      s.add(iceCol(0, 0, 2.55, 1.95, 1, 11, 0.4, { at: [0.31, 0.58] }), [1, 1, 1]);
      // (icicles were hung under the ledges' lips here, two to a corner: on the card they cost the start line some ninety thousand
      //  triangles with their shadows, the piers being in view from the grid, and were taken out again. The ledges stay.)
      // the lesser columns frozen to its flanks, their feet a hair below the main one's (three feet in one plane fought)
      s.add(iceCol(2.25, 1.05, 1.55, 1.0, 1, 7, 1.7, { at: [0.31], side: true }), [1, 1, 1], 0, -0.004, 0, 0, 0, 0, 1, 0.66, 1);
      s.add(iceCol(-2.1, -1.15, 1.3, 0.85, 1, 7, 2.9, { at: [], side: true }), [1, 1, 1], 0, -0.008, 0, 0, 0, 0, 1, 0.41, 1);
      s.surf(null);
    },
    { cast: true },
  );
  // The steel on the column: props/icepier.js (round 13, WAKE-G10 "does not hold": a 12.6 m beam under a 26-31 m deck that
  // hung 1.25 m over it on nothing). `pierhead` is the clamp, plinth and struts, its own size; `piergirder` the hammerhead
  // girder with the bearings the deck rests on, stretched across to the deck's width (`_piersSteps`).
  // (no shadows of their own: they are under the deck's, and with them the piers in view from the grid cost the start line twice)
  def('pierhead', (s) => pierHead(s), { cast: false, lod: false });
  def('piergirder', (s, g) => pierGirder(s, g), { cast: false, lod: false });
  // ── what flies ──
  def('tern', (s) => {
    s.ball(1, 0, 0, 0, P.white, 0.5, 0.5, 1.7, 6);
    s.ball(0.5, 0, 0.2, 1.5, P.tar, 1, 0.8, 1, 5);
    lean(new ConeGeometry(0.2, 1, 4), P.orange, 0, 0, 2.3, Math.PI / 2, 0)(s);
    for (const k of [-1, 1]) s.add(new BoxGeometry(0.2, 0.08, 2.4), P.white, k * 0.4, 0, -2.4, 0, k * 0.2, 0);
  });
  def('ternwing', (s) => {
    s.add(new BoxGeometry(3.4, 0.1, 1.2), P.white, 1.7, 0, 0);
    s.add(new BoxGeometry(3, 0.08, 0.9), P.belly, 4.6, 0, -0.5, 0, 0.4, 0);
  });
  return K;
}

// ── THE WHALE'S SWIM ────────────────────────────────────────────────────────────────────────────────────────────────────────
// (The owner, 14 December, of the whale's back that lay in the lead by the ramp and heaved on a sine: "thsi whale is not moving
//  like.. at all.. just kinda bobbing, may as well be dead". Every whaleback now swims, comes up, blows, rolls and sounds.)
// FROM REFERENCE, frame by frame (two clips of humpbacks off Boston on Wikimedia Commons, `Humpback whales in Boston.webm` and
// `Boston Whale Watch Aug 2009.ogv`, stepped a quarter of a second at a time). A BREATH, from the head breaking water to the
// back gone (4.75 s for a whale of 14 m): the head comes up at a shallow climb and the blow goes up AT ONCE, as the blowholes
// clear (a bushy column, full height in a quarter of a second, drifting and gone in about 1.5 s); the head flattens and goes
// down while the back comes up behind it, so what shows rolls back along the body as the animal goes forward and down; the fin
// is highest about 3 s after the blow; then the back arches (the hump before the stock) and slides under; a smooth footprint of
// water is left. A SOUNDING (the dive with the flukes): the same roll, then the back arches higher for about a second, the
// stock comes up and the flukes lift trailing edge first, stand nearly upright with their pale undersides to whoever is
// behind (about 2.5 s from first showing to gone), water pouring off them, and slide straight down.
// HOW: the body is built with its spine straight (`whaleback` in the kit). Its head swims along a path through the surface,
// climbing at `a1`, turning over at curvature `k` and going down at `a2`; every part of the body follows where the head has
// been (each point's angle is the path's angle where the head was that far back), and the spine is laid out by adding up those
// angles from the nose back, so the body never stretches. A sounding also turns the rear of the body up (`b`, from `zb` back) as
// it goes over, which lifts the stock and stands the flukes up. Its rounds: a breath, then a sounding further on; it swims on
// under water, turns, and comes back the other way a little to one side, a breath and a sounding; and so on. Each copy is at a
// time of its own. The shader (`LIFE.whale`) and `whaleState` / `whalePoint` (which put the blow, the foam and the water off the
// flukes where the shader puts the body) are made from the one table below, so they cannot disagree.
export const WHALE = {
  ZH: 15.6, // (the nose; the stock ends at ZE and the flukes reach 2.8 behind it)
  ZE: -21.7,
  v: 6, // (along its path, in its own units: 4.3 m/s at the lead's 0.72)
  S0: -4, // (where along the path the head is as a round begins: just under)
  N: 16, // (steps in adding up the spine's angles)
  cycle: 58,
  // [starts at (s), kind (0 breath, 1 sounding), way (+1 along its own +Z, -1 back), where along the line, how far to one side]
  ev: [
    [0, 0, 1, -42, 0],
    [12, 1, 1, -14, 0],
    [29, 0, -1, 42, 5],
    [41, 1, -1, 14, 5],
  ],
  // (show: how long after its start the round is drawn at all; by then it is well under. Measured from the outline, side on:
  //  a breath shows from S -2 to S 41.5, a sounding from S -2.5 to S 49.5)
  kinds: [
    { a1: 0.2, a2: 0.55, k: 0.055, yap: -0.1, b: -0.22, b0: 18, b1: 32, b2: 9000, b3: 9001, zb: -6, show: (46 + 4) / 6 },
    { a1: 0.2, a2: 1.35, k: 0.08, yap: -0.1, b: 0.95, b0: 26, b1: 42, b2: 50, b3: 66, zb: -9, show: (54 + 4) / 6 },
  ],
  reach: 58 + 26 + 6, // (the furthest any part of it goes from where it was placed, in its own units: the line's end, its length, a side)
  blowhole: [0, 1.95, 9.4],
  // [z, half width, half height above]: what the foam is laid round
  body: [
    [15.6, 0.4, 0.35],
    [12.2, 3.0, 1.62],
    [6, 4.6, 1.92],
    [1, 5.6, 2.24],
    [-4, 5.4, 2.4],
    [-9, 4.0, 2.12],
    [-13, 2.4, 1.76],
    [-19, 0.62, 0.95],
    [-21.7, 0.2, 0.3],
    [-22.5, 5.0, 0.5],
    [-24.4, 3.0, 0.4],
  ],
};
const _wsm = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Where a whale is in its rounds: `lp` is its copy's phase (as the shader's `lifePhase`), `time` the shaders' clock. */
export function whaleState(lp, time) {
  const C = WHALE.cycle,
    T = (((time + (lp * 0.1234 - Math.floor(lp * 0.1234)) * C) % C) + C) % C;
  let e = 0;
  for (let i = 1; i < WHALE.ev.length; i++) if (T >= WHALE.ev[i][0]) e = i;
  const [t0, kind, dir, u, xo] = WHALE.ev[e],
    K = WHALE.kinds[kind],
    tau = T - t0,
    S = WHALE.S0 + WHALE.v * tau;
  return { e, kind, dir, u, xo, tau, S, K, vis: tau <= K.show, bb: K.b * _wsm(K.b0, K.b1, S) * (1 - _wsm(K.b2, K.b3, S)) };
}
function _wpath(s, K) {
  const { a1, a2, k } = K,
    y0 = K.yap - (1 - Math.cos(a1)) / k,
    za = Math.sin(a1) / k,
    L = (a1 + a2) / k;
  if (s < 0) return [s * Math.cos(a1) - za, y0 + s * Math.sin(a1)];
  if (s < L) {
    const th = a1 - k * s;
    return [(Math.sin(a1) - Math.sin(th)) / k - za, y0 + (Math.cos(th) - Math.cos(a1)) / k];
  }
  return [(Math.sin(a1) + Math.sin(a2)) / k + (s - L) * Math.cos(a2) - za, y0 + (Math.cos(a2) - Math.cos(a1)) / k - (s - L) * Math.sin(a2)];
}
function _wth(z, st) {
  const K = st.K,
    t = Math.min(K.a1, Math.max(-K.a2, K.a1 - K.k * Math.max(st.S - (WHALE.ZH - z), 0))),
    w = _wsm(K.zb, WHALE.ZE, z);
  return t - st.bb * w * Math.sqrt(w);
}
/** A point of the whale's own (straight) body, x y z, where the shader puts it this moment: in its copy's space. */
export function whalePoint(st, x, y, z, out = [0, 0, 0]) {
  const zc = Math.max(z, WHALE.ZE),
    d = (WHALE.ZH - zc) / WHALE.N;
  let [cz, cy] = _wpath(st.S, st.K);
  for (let i = 0; i < WHALE.N; i++) {
    const a = _wth(WHALE.ZH - (i + 0.5) * d, st);
    cz -= Math.cos(a) * d;
    cy -= Math.sin(a) * d;
  }
  const th = _wth(zc, st),
    c = Math.cos(th),
    s = Math.sin(th);
  cz += c * (z - zc) - s * y;
  cy += s * (z - zc) + c * y;
  out[0] = x * st.dir + st.xo;
  out[1] = cy;
  out[2] = cz * st.dir + st.u;
  return out;
}
/** The same in the vertex shader: every copy of `whaleback` swims (and is drawn as nothing while it is under, between rounds). */
{
  const f = (x) => (+x).toFixed(4),
    W = WHALE,
    [B, D] = W.kinds,
    v4 = (a, b, c, d) => `vec4(${f(a)}, ${f(b)}, ${f(c)}, ${f(d)})`,
    ev = W.ev
      .slice(1)
      .map(([t0, kind, dir, u, xo]) => `if (T >= ${f(t0)}) { t0 = ${f(t0)}; dv = ${f(kind)}; dir = ${f(dir)}; u = ${f(u)}; xo = ${f(xo)}; }`)
      .join(' ');
  const fn = `
    vec2 wPath(float s, vec4 P) {
      float y0 = P.w - (1.0 - cos(P.x)) / P.z, za = sin(P.x) / P.z, L = (P.x + P.y) / P.z;
      if (s < 0.0) return vec2(s * cos(P.x) - za, y0 + s * sin(P.x));
      if (s < L) { float th = P.x - P.z * s; return vec2((sin(P.x) - sin(th)) / P.z - za, y0 + (cos(th) - cos(P.x)) / P.z); }
      return vec2((sin(P.x) + sin(P.y)) / P.z + (s - L) * cos(P.y) - za, y0 + (cos(P.y) - cos(P.x)) / P.z - (s - L) * sin(P.y));
    }
    float wTh(float z, float S, vec4 P, float bb, float zb) {
      float t = clamp(P.x - P.z * max(S - (${f(W.ZH)} - z), 0.0), -P.y, P.x);
      float w = clamp((z - zb) / (${f(W.ZE)} - zb), 0.0, 1.0); w = w * w * (3.0 - 2.0 * w);
      return t - bb * w * sqrt(w);
    }
    bool wPose(vec3 p, out vec3 q, out float th, out float dir) {
      float lp = lifePhase(), T = mod(uLife + fract(lp * 0.1234) * ${f(W.cycle)}, ${f(W.cycle)});
      float t0 = ${f(W.ev[0][0])}, dv = ${f(W.ev[0][1])}, u = ${f(W.ev[0][3])}, xo = ${f(W.ev[0][4])};
      dir = ${f(W.ev[0][2])};
      ${ev}
      float tau = T - t0;
      vec4 P = mix(${v4(B.a1, B.a2, B.k, B.yap)}, ${v4(D.a1, D.a2, D.k, D.yap)}, dv);
      vec4 Q = mix(${v4(B.b0, B.b1, B.b2, B.b3)}, ${v4(D.b0, D.b1, D.b2, D.b3)}, dv);
      vec3 Z = mix(vec3(${f(B.b)}, ${f(B.zb)}, ${f(B.show)}), vec3(${f(D.b)}, ${f(D.zb)}, ${f(D.show)}), dv);
      th = 0.0;
      q = vec3(0.0, -80.0, 0.0);
      if (tau > Z.z) return false;
      float S = ${f(W.S0)} + ${f(W.v)} * tau;
      float bb = Z.x * smoothstep(Q.x, Q.y, S) * (1.0 - smoothstep(Q.z, Q.w, S));
      float zc = max(p.z, ${f(W.ZE)}), d = (${f(W.ZH)} - zc) / ${f(W.N)};
      vec2 c = wPath(S, P);
      for (int i = 0; i < ${W.N}; i++) { float a = wTh(${f(W.ZH)} - (float(i) + 0.5) * d, S, P, bb, Z.y); c -= vec2(cos(a), sin(a)) * d; }
      th = wTh(zc, S, P, bb, Z.y);
      vec2 t2 = vec2(cos(th), sin(th));
      c += t2 * (p.z - zc) + vec2(-t2.y, t2.x) * p.y;
      q = vec3(p.x * dir + xo, c.y, c.x * dir + u);
      return true;
    }`;
  LIFE.whale = {
    fn,
    n: `{ vec3 wq; float wth, wdr; if (wPose(position, wq, wth, wdr)) { float wc = cos(wth), ws = sin(wth); objectNormal = vec3(objectNormal.x * wdr, objectNormal.z * ws + objectNormal.y * wc, (objectNormal.z * wc - objectNormal.y * ws) * wdr); } }`,
    v: `{ vec3 wq; float wth, wdr; wPose(position, wq, wth, wdr); transformed = wq; }`,
  };
}

export class LeviathanScenery extends SceneryBase {
  constructor(gfx, track, sunDir, ctx) {
    super(gfx, track, sunDir, ctx);
    this.margin = 900;
    this.strictOcc = true;
    this.followArgs = [9, 3];
    {
      const h = featureOf(track, 'Tusk Twist');
      if (h) this.clearRows = (i) => i > h.u0 - 34 && i < h.u1 + 34;
    }
    this.fillers = FILLERS;
    this.seats = { quaystand: [8, 44, 1.2, 1.2, 0, -2.2], floestand: [4, 28, 1.1, 1.1, -1, -2] };
    this.landSurf = null; // (the land here is ice, and has its own look: render/Ice.js)
    this.hoverProp = 'floestand';
    // (every floe stand has a stack of ice under it, from the sea, or the ice on it, up into the slab)
    const stand = this._stand.bind(this);
    this._stand = (prop, x, y, z, ry) => {
      stand(prop, x, y, z, ry);
      if (prop !== 'floestand') return;
      const g = Math.max(0, this.groundAt(x, z, 0)) - 2;
      this.sc.add('floepillar', x, g, z, ry + 0.5, 1, null, y - 6 - g);
    };
    this.crowdColors = [0xd8392c, 0xf4b62a, 0x2a6ab8, 0xff7a2a, 0xf6f4f0, 0x2a9a9a, 0xff9ec4];
    this.crowdGain = 1.0;
    this.propLook = { roughness: 0.7, metalness: 0.04 };
  }
  makeProps() {
    return leviathanProps();
  }

  // ── sea ice ───────────────────────────────────────────────────────────
  // The road's piers over the ice: SceneryBase._pylonsSteps, but the column (`pier`, stretched) stops under the steel and the
  // steel (`pierhead`) is drawn its own size on it, the top of its girder where the plain pier's top was.
  *_piersSteps(step = 24, minGap = 9) {
    if (spent()) yield;
    const t = this.track,
      gapClear = !!(this.ctx.theme && this.ctx.theme.gapClear);
    for (let u = 0, k = 0; u < t.count; u += step, k++) {
      if (spent(SL[9])) yield;
      if (k % 12 === 11) yield;
      const f = this.frame(u);
      if (f.n.y < 0.75 || f.kc > 1e-3) continue;
      // (round 15: the landing of Breach II, s 1184-1240, hung 56 m over the open lead on nothing: the old pad of 14 samples kept
      //  every pier 28 m off a gap's edge, and the next step fell on the berg. Nothing stands IN a gap still, nor under its lip:
      //  a pier now stands from 10 m past the edge of the road)
      if (gapClear && this._inGap(u, 5)) continue;
      const top = f.p.y - 1.25 - Math.abs(f.r.y) * 6.6 - Math.abs(f.t.y) * 1.6,
        g = this.groundAt(f.p.x, f.p.z, 0),
        gap = top - g;
      if (gap < minGap || gap > 400) continue;
      if (this.occ.roadAbove(f.p.x, f.p.z, 8) < f.p.y - 9) continue; // another piece of road is underneath
      const ry = Math.atan2(f.t.x, f.t.z);
      // (round 13: the column ends 2.66 m under the girder's top, in the plinth; the girder as long as the deck is wide)
      this.sc.add('pier', f.p.x, g, f.p.z, ry, 1, null, gap - 2.66);
      this.sc.add('pierhead', f.p.x, top, f.p.z, ry, 1);
      this.sc.add('piergirder', f.p.x, top, f.p.z, ry, girderStretch(f.hw), null, 1, 0, 0, 1);
    }
  }
  *_land() {
    if (spent()) yield;
    const t = this.track,
      fol = this.occ.follow(9, 3),
      b = t.bounds;
    if (spent()) yield;
    const gaps = [];
    for (const n of ['Breach I', 'Breach II']) {
      if (spent(SL[0])) yield;
      const f = this.feature(n);
      for (let u = f.u0 - 4; u <= f.u1 + 4; u += 4) {
        if (spent(SL[6])) yield;
        gaps.push({ p: this.frame(u).p, u });
      }
    }
    if (spent()) yield;
    const lead = this._nearPath(gaps, 130);
    if (spent()) yield;
    const wf = this.feature('The Great Wave'),
      wave = [];
    if (spent()) yield;
    for (let u = wf.u0 - 20; u <= wf.u1 + 20; u += 5) {
      if (spent(SL[7])) yield;
      wave.push({ p: this.frame(u).p, u });
    }
    if (spent()) yield;
    const nearWave = this._nearPath(wave, 130);
    if (spent()) yield;
    yield;
    const height = (x, z) => {
      const wk = smoothstep(fol.W(x, z) / 0.4),
        H = fol.H(x, z),
        n = fbm3(x * 0.006, 1.7, z * 0.006, 3),
        rid = ridged3(x * 0.004, 1, z * 0.004, 3);
      // the pack: plates of ice with black water between, thinning out to open sea
      const LW = this.leadW ?? 0.012,
        plate = Math.abs(fbm3(x * 0.0023, 3.3, z * 0.0023, 3) - 0.5),
        open = smoothstep((fbm3(x * 0.0006, 8, z * 0.0006, 3) - (this.openAt ?? 0.52)) / 0.08);
      let h = plate < LW + open * 0.2 ? -8 : 2.4 + (n - 0.5) * 1.4 + rid * rid * 3.4 * smoothstep((plate - LW) / 0.03);
      // the shelf the road is on, and the Table: where the road is high, the ice is a berg, cragged at the edges
      const shelf = H - 3.2 + (n - 0.5) * 2.4 * (1 - wk) + smoothstep((H - 34) / 30) * (rid - 0.4) * 26 * (1 - wk * 0.8);
      h = lerp(h, Math.max(h, shelf), wk);
      const ld = lead(x, z);
      if (ld && ld.d < 76) h = lerp(-8, h, smoothstep((ld.d - 50) / 26)); // open water under the hops
      const nw = nearWave(x, z);
      if (nw && nw.d < 90) h = Math.min(h, lerp(0.9, h, smoothstep((nw.d - 44) / 46))); // the wave stands on thin ice
      return this.shape ? this.shape(x, z, h, H, n, rid) : h;
    };
    // All the ice here is the lake's ice (render/Ice.js): the sheet you drive over, the bergs and hummocks standing in it, the wave.
    if (spent()) yield;
    iceLook(this.terrainMat, { planar: true, glow: 0.05 });
    if (spent()) yield;
    this.terrainMat.roughness = 0.42;
    this.terrainMat.envMapIntensity = 1.2;
    // THE PALE STRIP (round 15; docs/archive 4bh 'NOT DONE': "a straight pale band beside the road at s 5000-6750"). Found on the card by
    // hiding things one at a time: it is the land's own faces where the shelf under the road falls to the floe (5 m over 24 m, in
    // 11 m cells): drawn flat-shaded, a cell tilted 15-20 degrees toward the low sun is half as bright again as the floe, so the
    // fall read as a pale ribbon 11 m wide, 25-50 m out, straight where the cells run straight. Turning the land's flat shading
    // off took it away; but the facets ARE the look where the ice is steep (the Table's crags, the Crevasse). So: the land's own
    // smooth normal where the facet is gentle (under about 22 degrees: the floe, the shelf and its fall), the facet's where it is
    // steep (over about 32), between them a blend. The heights, and so everything placed on them, are as they were.
    {
      const M = this.terrainMat,
        ice = M.onBeforeCompile,
        key = M.customProgramCacheKey;
      M.flatShading = false;
      if (M.defines) delete M.defines.LAND_FACET_MIX; // (this land has its own blend of smooth and facet, below: SceneryBase `landShade`)
      M.onBeforeCompile = (sh, r) => {
        ice(sh, r);
        // (round 17, the review WA2: "thin dark slanting lines at an even spacing down the canyon wall" at s 7744. Not shadows: the
        //  same with `#iceshadow=0`, on the card from one camera. The land's ice is mapped from above only (`planar`), so on a
        //  wall each crack where it meets the rim is drawn straight down the whole face, a streak every few metres with a notch at
        //  its top. Where a facet is steeper than about 45 degrees it is mapped from the side it faces instead (still two reads
        //  of the texture, one projection a facet: the seam falls on the facets' own edges).)
        sh.fragmentShader = sh.fragmentShader.replace(
          '#define ICET(s, o) texture2D(uFrost, vIceW.xz * s + o)',
          `vec3 iN0 = abs(normalize(cross(dFdx(vIceW), dFdy(vIceW))));
          vec2 iP = iN0.y > 0.7 ? vIceW.xz : (iN0.x > iN0.z ? vIceW.zy : vIceW.xy);
          #define ICET(s, o) texture2D(uFrost, iP * s + o)`,
        );
        sh.fragmentShader = sh.fragmentShader.replace(
          '#include <normal_fragment_begin>',
          `#include <normal_fragment_begin>
          { vec3 fN = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
            float up = dot(fN, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
            normal = normalize(mix(fN, normal, smoothstep(0.85, 0.93, up))); }`,
        );
      };
      M.customProgramCacheKey = () => key() + ':gentle';
    }
    this.sc.mats = {
      ice: iceLook(
        this.gfx.register(new MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 0, flatShading: true, envMapIntensity: 1.35 })),
        { s1: 0.05, s2: 0.19, alpha: 0.74 },
      ),
    };
    // THE FAR BERGS' HAZE (round 14; docs/archive 4bg 'NOT DONE': "far bergs pale through haze from the drone"). The air here is
    // thick (fog 0.0011: by three's law 99 % at 2 km), and the bergs stand 1.9-4.6 km out, so each was drawn in the fog's own
    // colour: a flat lilac slab with no lit face, no shaded face, no foot on the sea. The land's far ranges have the same
    // answer (SceneryBase `_rangeMat`): the haze rises toward a limit with distance instead of to a wall. Here 0.6 at 1.5 km to
    // 0.85 at 7 km: the sunlit wall, the shaded wall and the table read, and the sea (which keeps its own waves to the horizon)
    // is seen up to the berg's foot. Their own material, the props' with that one change; the same triangles.
    {
      const haze = this.gfx.register(new MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.04, ...this.propLook }));
      this._grain(haze, null, (sh) => {
        sh.fragmentShader = sh.fragmentShader.replace(
          '#include <fog_fragment>',
          `#ifdef USE_FOG
            float bergF = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
            bergF = min(bergF, mix(0.6, 0.85, smoothstep(1500.0, 7000.0, vFogDepth)));
            gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, bergF);
          #endif`,
        );
      });
      const key = haze.customProgramCacheKey;
      haze.customProgramCacheKey = () => key() + ':berghaze';
      this.sc.mats.berghaze = haze;
    }
    // WET (round 15: the blowhole, "still on the dark side": it should read as open dark water in the ice, slush on it, a wet rim
    // catching the light). The props' material is matte (0.7) and has no sky in it, so a dark disc of water drawn with it was a
    // dull hole under this low sun, and lightening its colour only made it slate. Water reads by what it gives back: glossy, so
    // the sun glints on it and on the wet rim, and the sky in it, little from above and most of it at the low angle the road
    // sees it at (a fresnel a little wider than water's own, toward the horizon's colour). Its body can then be dark, as open
    // water is. The blowhole's own batch (`mat: 'wet'`): no draw more.
    {
      const wet = this.gfx.register(new MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0 }));
      // (and on the open water itself, the disc at 4 cm in the prop's own space, a swell of low rings pushed out from the head
      //  with a cross-chop over them, as slope only: the sun and the sky break up on it as they do on water, not on a lid)
      this._grain(wet, null, (sh) => {
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec4 vWetL;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWetL = vec4(position, normal.y);');
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec4 vWetL;')
          .replace(
            '#include <normal_fragment_maps>',
            `#include <normal_fragment_maps>
            if (abs(vWetL.y - 0.04) < 0.012 && vWetL.w > 0.995) {
              vec2 wq = vWetL.xz - vec2(0.6, 0.2);
              float wr = length(wq), wa = atan(wq.y, wq.x);
              float wh = 0.028 * sin(wr * 5.2 - 1.3 * sin(wa * 3.0)) * smoothstep(6.6, 3.6, wr)
                       + 0.012 * sin(dot(vWetL.xz, vec2(3.1, 4.7))) + 0.009 * sin(dot(vWetL.xz, vec2(-5.3, 2.9)));
              vec3 wx = dFdx(-vViewPosition), wy = dFdy(-vViewPosition);
              vec3 w1 = cross(wy, normal), w2 = cross(normal, wx);
              float wd = dot(wx, w1) * faceDirection;
              normal = normalize(abs(wd) * normal - sign(wd) * (dFdx(wh) * w1 + dFdy(wh) * w2));
            }`,
          )
          .replace(
            '#include <fog_fragment>',
            `#ifdef USE_FOG
              { float wc = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), wf = 1.0 - wc;
                gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor * 0.92, 0.02 + 0.85 * wf * wf * wf); }
            #endif
            #include <fog_fragment>`,
          );
      });
      const key = wet.customProgramCacheKey;
      wet.customProgramCacheKey = () => key() + ':wet';
      this.sc.mats.wet = wet;
    }
    if (spent()) yield;
    this.land = yield* this._tilesSteps({
      x0: b.minX - 900,
      x1: b.maxX + 900,
      z0: b.minZ - 900,
      z1: b.maxZ + 900,
      size: 660,
      cell: 11,
      biome: 'floe',
      height,
      clearance: 2.4,
      maxH: 150,
      steep: true,
    });
    if (spent()) yield;
    yield;
    yield* this._piersSteps();
    if (spent()) yield;
    this.iceMat = iceLook(
      this.gfx.register(
        new MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.16,
          metalness: 0,
          flatShading: true,
          side: DoubleSide,
          emissive: 0x2a7f98,
          emissiveIntensity: 0.06,
        }),
      ),
      { s1: 0.03, s2: 0.11, alpha: 0.84 },
    );
    if (spent()) yield;
    this.splash = new Sparks(500);
    if (spent()) yield;
    this.group.add(this.splash.points);
    if (spent()) yield;
    yield;
  }
  /** Buoys along both edges of the road, red to port and green to starboard, wherever it crosses the flat ice. */
  _buoys(u0, u1, step = 12) {
    for (let u = u0, k = 0; u < u1; u += step, k++)
      for (const side of [1, -1]) {
        const f = this.frame(u);
        if (f.n.y < 0.9) continue;
        const d = f.hw + 3.4,
          x = f.p.x + f.r.x * side * d,
          z = f.p.z + f.r.z * side * d;
        if (this.occ.free(x, z, 1.6, f.p.y - 2, f.p.y + 6)) this.sc.add('buoy', x, f.p.y - 2.6, z, 0, 0.8, side > 0 ? 0x38ff8a : 0xff4a3a);
      }
  }

  // ── 5 · the Blue Room ─────────────────────────────────────────────────
  *_blue() {
    if (spent()) yield;

    this.sc.group('blue');
    if (spent()) yield;
    const f = this.feature('The Blue Room'),
      rng = makeRng(52),
      st = [];
    if (spent()) yield;
    for (let u = f.u0 - 46; u <= f.u1 + (this.tubeTail ?? 46); u += 4) {
      if (spent(SL[1])) yield;
      const fr = this.frame(u),
        c = fr.p.clone().addScaledVector(fr.n, 13),
        kc = fr.kc || 0;
      // (how far the road itself reaches from the tube's middle here: 13 m where it is a whole pipe, out to 18.4 m where it is
      //  still flat and 13 m either side. The ice's inside face follows it, a little outside it: see `hug` below)
      let need = 0;
      for (let q = -1; q <= 1; q += 0.25) {
        const a = q * fr.hw,
          e =
            kc < 1e-5
              ? fr.p.clone().addScaledVector(fr.r, a)
              : fr.p
                  .clone()
                  .addScaledVector(fr.r, Math.sin(a * kc) / kc)
                  .addScaledVector(fr.n, (1 - Math.cos(a * kc)) / kc);
        need = Math.max(need, e.distanceTo(c));
      }
      st.push({ p: c, a: fr.r, b: fr.n, u, need });
    }
    if (spent()) yield;
    yield;
    // the berg closes over the tube: a rind of ice outside, and inside it nothing is lit at all, so the blue is the ice's own
    const K = 14,
      ring =
        (shade, inset = 0) =>
        (i, s) => {
          const out = [],
            m = Math.min(1, Math.min(i, st.length - 1 - i) / 6);
          for (let k = 0; k < K; k++) {
            const a = (k / K) * 6.283,
              n = fbm3(Math.cos(a) * 1.7 + 4, s.u * 0.05, Math.sin(a) * 1.7, 3),
              R = (18.5 + n * 12) * (0.86 + 0.14 * m) + (1 - m) * 5 - inset;
            out.push([Math.cos(a) * R, Math.sin(a) * R, ...shade(n, a, s.u)]);
          }
          return out;
        };
    if (spent()) yield;
    const outer = new Mesh(
      this._loft(
        st,
        ring((n) => [0.62 + n * 0.3, 0.82 + n * 0.16, 0.9 + n * 0.1]),
        { closed: true },
      ),
      this.iceMat,
    );
    if (spent()) yield;
    outer.castShadow = true;
    outer.receiveShadow = true;
    outer.matrixAutoUpdate = false;
    yield;
    // THE INSIDE FACE (round 12, WAKE-G3: "one flat blue with thin pale rings", and the boost boards on the pipe's glass hung in
    // the air, the ice a good five to fifteen metres out behind them). It HUGS the road now: 0.5-1.6 m outside the pipe all
    // the way round where the road is a whole pipe (so the boards lie on the ice, as boards on a wall), opening out to clear
    // the road's edges where it unrolls, never outside the rind. Twice the corners round (28), and the colour of real
    // glacier ice seen from inside: deep blue, paler where it is thin, darker veins of old crevasses wound round it, layers
    // of bubbly white ice laid down year on year, and a few bright seams where the sun comes through.
    const KI = 28,
      // (the face at angle a round station s (m: how far into the tube, 0 at its mouths): its distance out, and its colour)
      face = (u, need, a, m) => {
        const n = fbm3(Math.cos(a) * 1.7 + 4, u * 0.05, Math.sin(a) * 1.7, 3),
          Ro = (18.5 + n * 12) * (0.86 + 0.14 * m) + (1 - m) * 5 - 0.9, // (where the old face was: the rind's own inside)
          f2 = fbm3(Math.cos(a) * 3.1, u * 0.13, Math.sin(a) * 3.1, 3),
          R = Math.min(Ro, need + 0.5 + f2 * 1.1),
          layer = 0.5 + 0.5 * Math.sin(u * 0.37 + n * 5), // (annual layers, across the tube)
          vein = Math.max(0, 1 - Math.abs(Math.sin(a * 3 + u * 0.045 + f2 * 2)) * 6), // (old crevasses wound round)
          seam = Math.max(0, f2 - 0.68) * 3.2,
          k2 = 0.35 + n * 0.75;
        let r = 0.03 * k2 + layer * 0.06,
          g = 0.32 * k2 + layer * 0.16,
          b = 0.66 * k2 + layer * 0.22;
        r = r * (1 - vein * 0.55) + seam * 0.5;
        g = g * (1 - vein * 0.45) + seam * 0.65;
        b = b * (1 - vein * 0.3) + seam * 0.7;
        return [R, r, g, b];
      },
      hug = (i, s) => {
        const out = [],
          m = Math.min(1, Math.min(i, st.length - 1 - i) / 6);
        for (let k = 0; k < KI; k++) {
          const a = (k / KI) * 6.283,
            [R, r, g, b] = face(s.u, s.need, a, m);
          // (ONE EVEN TINT. The face was painted to be looked AT: dark and pale patches of blue, veins, seams. Made clear, each
          //  patch is a blot of colour hanging in front of what is behind it: the owner, "cancerous blotches of blue". The
          //  clear face keeps a sixth of that variation.)
          out.push([Math.cos(a) * R, Math.sin(a) * R, 0.06 + (r - 0.06) * 0.16, 0.34 + (g - 0.34) * 0.16, 0.62 + (b - 0.62) * 0.16]);
        }
        return out;
      };
    // (THE INSIDE IS THE SAME CLEAR ICE AS THE OUTSIDE. This face was solid: from the seat the tube was a bright blue wall, and from
    //  outside the same berg a clear shell the tube showed through. The owner: "from the outside it is translucent and I can
    //  see in, but from the inside it is solid opaque", "there is no glass they are both ice, but for some reason solid
    //  opaque ice was used on the interior". It is a tint of the ice's colours now, a third solid, and the sea, the sky
    //  and the berg's own rind are seen through it.)
    const inner = new Mesh(
      this._loft(st, hug, { closed: true }),
      new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.34, depthWrite: false }),
    ); // (a loft along the road's own right and normal faces inwards)
    inner.renderOrder = 1;
    if (spent()) yield;
    inner.matrixAutoUpdate = false;
    this.group.add(outer, inner);
    // WHAT IS IN THE ICE (round 12: the Blue Room "still mostly blue" on the card). On the face, a few centimetres in from it so
    // they never fight it: BUBBLES frozen in, in clouds along the old layers, small and pale, drawn out the way the ice froze;
    // FRACTURES, planes of broken ice catching the light, bright down their middle and dark at their margins, wandering round
    // the tube and branching; and the LIGHT FROM OUTSIDE where the rind is thin overhead, soft bright patches that shade off
    // into the face's own colour. Unlit, as the face is (the light in here is the ice's own).
    {
      const P = [],
        C = [],
        I = [],
        V = new Vector3(),
        at = (fi, a, lift = 0.035) => {
          // the point on the face at station fi (fractional) and angle a, and the frame there: along the tube, round it, inward
          const i = Math.max(0, Math.min(st.length - 2, Math.floor(fi))),
            q = Math.max(0, Math.min(1, fi - i)),
            s0 = st[i],
            s1 = st[i + 1],
            u = s0.u + (s1.u - s0.u) * q,
            need = s0.need + (s1.need - s0.need) * q,
            m = Math.min(1, Math.min(fi, st.length - 1 - fi) / 6),
            [R, r, g, b] = face(u, need, a, m),
            A = s0.a.clone().lerp(s1.a, q),
            B = s0.b.clone().lerp(s1.b, q),
            rad = A.clone().multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a)).normalize(),
            T = s1.p.clone().sub(s0.p).normalize(),
            ar = new Vector3().crossVectors(T, rad).normalize(),
            p = s0.p
              .clone()
              .lerp(s1.p, q)
              .addScaledVector(A, Math.cos(a) * R)
              .addScaledVector(B, Math.sin(a) * R)
              .addScaledVector(rad, -lift);
          return { p, T, ar, col: [r, g, b], step: s0.p.distanceTo(s1.p) };
        },
        vtx = (p, c) => {
          P.push(p.x, p.y, p.z);
          C.push(c[0], c[1], c[2]);
          return P.length / 3 - 1;
        },
        // a fan in the face's plane: centre colour, then rings of (radius share, colour or null for the face's own)
        fan = (fi, a, r, sx, rings, n = 7) => {
          const o = at(fi, a),
            c0 = vtx(o.p, rings[0][1]);
          let prev = [c0];
          for (const [k, col] of rings.slice(1)) {
            const cur = [];
            for (let j = 0; j < n; j++) {
              const w = (j / n) * 6.2832,
                rr = r * k * (n > 8 ? 0.7 + 0.5 * fbm3(Math.cos(w) * 1.5 + fi, Math.sin(w) * 1.5, a, 2) : 1); // (a big patch is ragged, not a polygon)
              V.copy(o.p)
                .addScaledVector(o.T, Math.cos(w) * rr * sx)
                .addScaledVector(o.ar, Math.sin(w) * rr);
              cur.push(vtx(V, col || o.col));
            }
            for (let j = 0; j < n; j++) {
              const j1 = (j + 1) % n;
              if (prev.length === 1) I.push(prev[0], cur[j], cur[j1]);
              else I.push(prev[j], cur[j], cur[j1], prev[j], cur[j1], prev[j1]);
            }
            prev = cur;
          }
        };
      const r2 = makeRng(91),
        N = st.length;
      // bubbles: a hundred and thirty clouds of them, each fourteen, small and pale, drawn out along the tube
      for (let c = 0; c < 130; c++) {
        const fi = r2.range(3, N - 4),
          a = r2() * 6.283;
        for (let k = 0; k < 14; k++) {
          const r = 0.07 + r2() ** 2.2 * 0.5,
            hot = 0.75 + r2() * 0.2;
          fan(
            fi + r2.range(-0.5, 0.5),
            a + r2.range(-0.1, 0.1),
            r,
            1.6,
            [
              [0, [hot * 0.85, hot * 0.97, 1.0]],
              [1, [0.42, 0.66, 0.88]],
            ],
            6,
          );
        }
      }
      // light from outside: soft patches overhead, where the rind is thinnest
      for (let k = 0; k < 30; k++)
        fan(
          r2.range(4, N - 5),
          Math.PI / 2 + r2.range(-1.2, 1.2),
          r2.range(4, 9),
          1.5,
          [
            [0, [0.56, 0.8, 0.95]],
            [0.3, [0.4, 0.68, 0.9]],
            [0.65, [0.3, 0.55, 0.82]],
            [1, null],
          ],
          16,
        );
      // fractures: planes of broken ice wandering round the tube, bright down the middle, dark at the margins; some branch
      const crack = (fi, a, len, w, dir) => {
        let prev = null;
        for (let k = 0; k <= len; k++) {
          const o = at(fi, a, 0.04),
            ww = w * (1 - (k / len) * 0.7),
            L = vtx(V.copy(o.p).addScaledVector(o.T, -ww), [0.02, 0.09, 0.26]),
            M = vtx(o.p, [0.82, 0.95, 1.0]),
            Rr = vtx(V.copy(o.p).addScaledVector(o.T, ww), [0.02, 0.09, 0.26]);
          if (prev) I.push(prev[0], L, M, prev[0], M, prev[1], prev[1], M, Rr, prev[1], Rr, prev[2]);
          prev = [L, M, Rr];
          // (it runs round the tube mostly, wandering along it a little)
          dir += r2.range(-0.35, 0.35);
          a += (0.5 * Math.cos(dir)) / 14;
          fi += (0.5 * Math.sin(dir) * 0.35) / Math.max(1, o.step);
          if (fi < 2 || fi > N - 3) break;
          if (k > 6 && r2() < 0.04) crack(fi, a, Math.floor(len * 0.4), ww * 0.6, dir + r2.sign() * 1.1);
        }
      };
      for (let k = 0; k < 40; k++) crack(r2.range(3, N - 4), r2() * 6.283, 40 + Math.floor(r2() * 45), r2.range(0.16, 0.42), r2.range(-0.5, 0.5));
      // (round 13, WAK-R3: from the seat the road's own blue glass tints all of this, and pale things on pale ice did not carry
      //  through it: "give the ice more to see through the tint (dark trapped shapes, a frozen-in whale fall ...), soft-edged".
      //  Dark things do carry through a tint.) WHAT THE BERG CLOSED OVER: two leviathans that died in the Sound and sank into the
      //  ice as it grew, their bones dark in it: a spine laid along the tube low on one side, its vertebrae, the ribs curving up
      //  round the tube from it, the skull at its head with the long jaw; and further down, a smaller one, broken, high on the
      //  other side. Each bone a soft band: dark in its middle, the face's own colour at its edges (no hard rim).
      const BONE = [0.015, 0.045, 0.13],
        bone = (fi, a, len, w, da, dfi) => {
          // a band from (fi, a), `len` steps, each step turning `da` round the tube and `dfi` along it
          let prev = null;
          for (let k = 0; k <= len; k++) {
            const o = at(fi, a, 0.05),
              t = k / len,
              ww = w * (0.75 + 0.25 * Math.sin(t * 3.1416)),
              side = o.ar
                .clone()
                .multiplyScalar(Math.abs(da) > 1e-4 ? 0 : 1)
                .addScaledVector(o.T, Math.abs(da) > 1e-4 ? 1 : 0),
              // (five across: the face's colour at the edges, dark over the middle half: through the road's tinted glass a band
              //  dark only along its middle line read as a faint smudge on the card)
              L = vtx(V.copy(o.p).addScaledVector(side, -ww), o.col),
              L2 = vtx(V.copy(o.p).addScaledVector(side, -ww * 0.5), BONE),
              M = vtx(o.p, BONE),
              R2 = vtx(V.copy(o.p).addScaledVector(side, ww * 0.5), BONE),
              Rr = vtx(V.copy(o.p).addScaledVector(side, ww), o.col),
              cur = [L, L2, M, R2, Rr];
            if (prev) for (let e = 0; e < 4; e++) I.push(prev[e], cur[e], cur[e + 1], prev[e], cur[e + 1], prev[e + 1]);
            prev = cur;
            a += da;
            fi += dfi;
            if (fi < 2 || fi > N - 3) break;
          }
        },
        blot = (fi, a, r, sx) =>
          fan(fi, a, r, sx, [
            [0, BONE],
            [0.7, BONE],
            [1, null],
          ]),
        carcass = (f0, f1, a0, side, size, broken) => {
          // the spine, along the tube, with a vertebra every step or so
          const steps = Math.max(4, Math.round((f1 - f0) * 2));
          bone(f0, a0, steps, 1.0 * size, 0, (f1 - f0) / steps);
          for (let fi = f0 + 0.4; fi < f1; fi += 0.75) blot(fi, a0, 1.1 * size, 1.4);
          // the ribs, up round the tube from the spine, longest at the chest, raked back; some gone where it is broken
          for (let fi = f0 + (f1 - f0) * 0.12, j = 0; fi < f0 + (f1 - f0) * 0.62; fi += 0.95, j++) {
            if (broken && r2() < 0.35) continue;
            const t = (fi - f0) / ((f1 - f0) * 0.62),
              len = Math.round((10 + 9 * Math.sin(t * 3.1416)) * size);
            bone(fi, a0, len, 0.5 * size, side * 0.045, 0.012);
          }
          // the skull at its head: a broad dark mass and the long jaw reaching on along the tube
          blot(f0 - 0.6, a0, 2.6 * size, 1.9);
          bone(f0 - 0.9, a0 + side * 0.08, Math.round(10 * size), 0.38 * size, 0, -0.13);
          bone(f0 - 0.9, a0 - side * 0.08, Math.round(9 * size), 0.34 * size, 0, -0.13);
        };
      carcass(N * 0.3, N * 0.52, 2.65, -1, 1, false); // (on the upper left wall, its ribs reaching up over the road)
      carcass(N * 0.66, N * 0.8, 0.5, 1, 0.7, true); // (upper right)
      const geo = new BufferGeometry();
      geo.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
      geo.setAttribute('color', new BufferAttribute(new Float32Array(C), 3));
      geo.setIndex(I);
      geo.computeBoundingSphere();
      // (NOT DRAWN while the face is clear. These bubbles, fractures and patches of light were painted solid, each shading off
      //  into the solid face's colour at its edge; on a clear face each is a blot of blue hanging in the wall: the owner,
      //  "why does the inside of the wake tunnel have liek.. cancerous blotches of blue on it". To come back as things IN
      //  clear ice: fine bright cracks and bubbles that add light, no filled patches.)
      const inIce = new Mesh(geo, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, visible: false }));
      inIce.matrixAutoUpdate = false;
      this.group.add(inIce);
    }
    if (spent()) yield;
    yield;
    for (const u of [f.u0 - 60, f.u1 + 60]) {
      if (spent(SL[2])) yield;
      const fr = this.frame(u);
      for (let i = 0; i < 14; i++) {
        if (spent(SL[3])) yield;
        const a = rng() * 6.283,
          d = rng.range(26, 80),
          x = fr.p.x + Math.cos(a) * d,
          z = fr.p.z + Math.sin(a) * d,
          y = this.groundAt(x, z);
        if (this.occ.free(x, z, 8, y, y + 20)) this.sc.add('floeberg', x, y - 1, z, a, rng.range(0.8, 2));
      }
    }
    if (spent()) yield;
    this._hover(f.u1 + 90, 1, 30, 8);
    if (spent()) yield;
    yield;
  }
  // ── 8 · Tusk Twist ────────────────────────────────────────────────────
  *_tusk() {
    if (spent()) yield;

    this.sc.group('tusk');
    if (spent()) yield;
    const rng = makeRng(82),
      f = this.feature('Tusk Twist');
    if (spent()) yield;
    for (let u = f.u0 - 20; u < f.u1 + 20; u += 16) {
      if (spent(SL[8])) yield;
      for (const side of [1, -1]) {
        if (spent()) yield;
        const fr = this.frame(u),
          d = 30 + rng() * 16,
          x = fr.p.x + fr.r.x * side * d,
          z = fr.p.z + fr.r.z * side * d,
          y = this.groundAt(x, z);
        if (y > 0 && this.occ.free(x, z, 6, y, y + 60))
          this.sc.add('tusk', x, y - 2, z, rng() * 6.283, rng.range(0.8, 1.5), null, rng.range(0.8, 1.4), side * 0.12, 0);
      }
    }
    if (spent()) yield;
    this._hover(f.u0 - 30, 1, 34, 9);
    if (spent()) yield;
    this._hover(f.u1 + 30, -1, 34, 9);
    if (spent()) yield;
    yield;
  }
  *_horizon() {
    if (spent()) yield;
    const sc = this.sc.group('horizon'),
      rng = makeRng(102),
      b = this.track.bounds,
      cx = (b.minX + b.maxX) / 2,
      cz = (b.minZ + b.maxZ) / 2;
    if (spent()) yield;
    for (let i = 0; i < 26; i++) {
      if (spent(SL[4])) yield;
      // (round 13, WAKE-H3: evenly spaced, level and of one proportion they read as a row of grey rectangles on the haze: now
      //  in loose groups (a berg calves into several), each tilted a little as a berg floats when it has rolled, its top no
      //  longer level, and some short and tall rather than all long and flat)
      const a = (Math.floor(i / 3) / 9) * 6.283 + (i % 3) * rng.range(0.05, 0.16) + rng() * 0.25,
        // (round 13, WAKE-H3: 2.6-7 km put most of them in the thick of the haze, where only their tops came through; nearer,
        //  where the sea is still seen under them)
        r0 = rng.range(1900, 4600),
        k = rng.range(0.8, 3.2),
        // (round 13, the second pass: no taller than ninety metres over the sea, as tabular bergs are: k 3 with ky 3 stood five
        //  hundred metres up, and from the drone the tall ones read as pale slabs hung in the haze over the sea line; kept low
        //  they lie along it)
        ky = Math.min(rng() < 0.35 ? rng.range(1.8, 3.0) : rng.range(0.7, 1.8), 1.5 / k),
        tx = rng.range(-0.022, 0.022),
        tz = rng.range(-0.022, 0.022);
      // (never over the circuit's own ice or within a kilometre of any road: pushed out until it is open sea)
      let r = Math.max(r0, Math.hypot(b.maxX - b.minX, b.maxZ - b.minZ) * 0.5 + 200 * k);
      for (let tries = 0; tries < 12; tries++, r += 300) {
        const x = cx + Math.cos(a) * r,
          z = cz + Math.sin(a) * r;
        if (this.groundAt(x, z, -9) > -6 || this.roadNear(x, -1e9, 1e9, z, 900)) continue;
        sc.add('farberg', x, -6, z, a + rng.range(-0.6, 0.6), k, null, ky, tx, tz);
        break;
      }
    }
    if (spent()) yield;
    for (let i = 0; i < 60; i++) {
      if (spent(SL[5])) yield;
      const a = rng() * 6.283,
        r = rng.range(900, 3000),
        x = cx + Math.cos(a) * r,
        z = cz + Math.sin(a) * r;
      // (a whale swims a line of its own and back, a hundred metres and more at sea (`WHALE`): it is put only where all of that line
      //  is open water. Its size is drawn as before, whether or not it fits, so that nothing placed after it moves.)
      if (this.groundAt(x, z, -9) < -6 && this.occ.free(x, z, 20, -4, 10)) {
        const k = rng.range(0.7, 1.5);
        if (this._whaleFits(x, z, a, k, (px, pz) => this.groundAt(px, pz, -9) < -6 && this.occ.free(px, pz, 4, -4, 10) && !this.roadNear(px, -50, 80, pz, 12)))
          sc.add('whaleback', x, 0, z, a, k);
      }
    }
    if (spent()) yield;
    yield;
  }

  /**
   * Does a swimming whale (`whaleback`, `WHALE`) fit here, placed at x, z facing `a` at scale `k`? Every place any part of it comes up
   * along its line, both ways and to its side, must pass `ok(x, z)` (open water, no ice, road or pier).
   */
  _whaleFits(x, z, a, k, ok) {
    const sx = Math.sin(a),
      cz = Math.cos(a),
      L = WHALE.reach - 26; // (where its rounds come up: the line, and what shows of the body either side of each place)
    for (let u = -L; u <= L; u += 8)
      for (const w of [-8, 0, 8, 13]) {
        const px = x + (sx * u + cz * w) * k,
          pz = z + (cz * u - sx * w) * k;
        if (!ok(px, pz)) return false;
      }
    return true;
  }
  /**
   * The swimming whales' breath and the water they break (the circuit's own particles, the show's `fx`): the blow as the blowholes
   * clear, foam where the body cuts the surface, water pouring off the flukes as they stand up. Each whale's rounds are worked out
   * here from the same table as the shader's (`whaleState`), within 1400 m of the camera; nothing is kept per frame but a flag.
   * Also, once: each batch of them is told how far its copies swim from where they were placed, so it is not culled too soon.
   */
  _whaleTick(dt, time, camera) {
    if (!this._whales) {
      this._whales = [];
      const m = new Matrix4();
      for (const b of (this.sc && this.sc.built) || [])
        if (b.prop === 'whaleback') {
          const im = b.solid,
            A = im.instanceMatrix.array;
          let big = 0;
          for (let i = 0; i < im.count; i++) {
            m.fromArray(A, i * 16);
            const k = Math.hypot(A[i * 16], A[i * 16 + 1], A[i * 16 + 2]);
            big = Math.max(big, k);
            this._whales.push({ M: m.clone(), k, lp: A[i * 16 + 12] * 0.37 + A[i * 16 + 14] * 0.71 + A[i * 16 + 13] * 0.13, e: -1, blew: false, f: 0, d: 0 });
          }
          if (im.boundingSphere) im.boundingSphere.radius += WHALE.reach * big;
          if (im.boundingBox) im.boundingBox.expandByScalar(WHALE.reach * big);
        }
      // (when each kind of round blows: the moment the blowholes come clear of the water, found once from the table)
      this._whaleBlow = WHALE.kinds.map((K, kind) => {
        const ev = WHALE.ev.find((e) => e[1] === kind);
        for (let tau = 0; tau < K.show; tau += 0.02) {
          const st = whaleState(0, ev[0] + tau);
          if (whalePoint(st, ...WHALE.blowhole)[1] > 0) return tau;
        }
        return 0.5;
      });
    }
    const fx = this._show && this._show.fx;
    if (!fx || !(dt > 0) || !this._whales.length) return;
    const c = camera.position,
      p = [0, 0, 0],
      q = new Vector3(),
      r = (a, b) => a + Math.random() * (b - a),
      H = WHALE.body,
      at = (z) => {
        // (half width and height of the body at z, from the table)
        for (let i = 1; i < H.length; i++)
          if (z >= H[i][0]) {
            const t = (z - H[i][0]) / (H[i - 1][0] - H[i][0]);
            return [H[i][1] + (H[i - 1][1] - H[i][1]) * t, H[i][2] + (H[i - 1][2] - H[i][2]) * t];
          }
        return [H[H.length - 1][1], H[H.length - 1][2]];
      };
    for (const w of this._whales) {
      const e = w.M.elements;
      w.d = Math.hypot(e[12] - c.x, e[14] - c.z);
      if (w.d > 1400) continue;
      const st = whaleState(w.lp, time),
        k = w.k;
      if (st.e !== w.e) {
        w.e = st.e;
        w.blew = false;
      }
      if (!st.vis) continue;
      // the blow: a bushy column of breath, straight up from the blowholes, full height at once, then it drifts and thins
      if (!w.blew && st.tau >= this._whaleBlow[st.kind]) {
        w.blew = true;
        if (st.tau < this._whaleBlow[st.kind] + 0.5) {
          q.fromArray(whalePoint(st, ...WHALE.blowhole, p)).applyMatrix4(w.M);
          const s = Math.sqrt(k / 0.72),
            y = Math.max(q.y, 0.2);
          // (a column, not a plume: a dense white core of spray low down and a broader mist round and over it, puffs at every height
          //  at once; full height in a quarter of a second, as the reference's is, then it drifts down the wind and thins over two to
          //  three seconds. Tried on his card, 16 December: a mist alone read as a faint wisp against the ice.)
          for (let i = 0; i < 26; i++) {
            const h = r(0.05, 1);
            fx.emit(
              FOAM,
              PUFF,
              q.x + r(-0.4, 0.4) * k,
              y + r(0, 0.6) * k,
              q.z + r(-0.4, 0.4) * k,
              r(-0.6, 0.6),
              (5 + 14 * h) * s,
              r(-0.6, 0.6),
              r(1.3, 2.2),
              r(0.9, 1.4) * k,
              (1.6 + 2.6 * h) * k,
              0,
              2.6,
              0,
              i * 0.008,
            );
          }
          for (let i = 0; i < 34; i++) {
            const h = r(0.1, 1);
            fx.emit(
              MIST,
              PUFF,
              q.x + r(-0.6, 0.6) * k,
              y + r(0, 1) * k,
              q.z + r(-0.6, 0.6) * k,
              r(-1, 1) + 1.4 * h,
              (4 + 15 * h) * s,
              r(-1, 1) + 0.7 * h,
              r(2.4, 3.8),
              r(1.2, 1.8) * k,
              (3 + 3.5 * h + r(0, 1)) * k,
              0,
              2.2,
              0,
              0.05 + i * 0.006,
            );
          }
          for (let i = 0; i < 30; i++) fx.emit(DROP, STREAK, q.x, y, q.z, r(-3, 3), r(8, 15) * s, r(-3, 3), r(1.0, 1.8), 0.16, 0.06, 9.8, 0.4, 0.04, i * 0.01);
        }
      }
      if (w.d > 900) continue;
      // foam where the body cuts the water (more of it near the camera), and the spray thrown off what comes up through it
      w.f += dt * (w.d < 400 ? 45 : 12);
      while (w.f >= 1) {
        w.f -= 1;
        const z = r(-24.4, 15.6),
          [hw, hu] = at(z),
          top = whalePoint(st, 0, hu, z, p)[1],
          mid = whalePoint(st, 0, 0, z, p)[1];
        if (top < -0.3 || mid > 0.6) continue; // (under, or standing clear of the water)
        const side = Math.random() < 0.5 ? -1 : 1;
        q.fromArray(whalePoint(st, side * hw * r(0.6, 1.05), 0, z, p)).applyMatrix4(w.M);
        fx.emit(FOAM, PUFF, q.x, 0.25 * k, q.z, r(-1.5, 1.5), r(0.2, 1.2), r(-1.5, 1.5), r(1.4, 2.6), r(1.0, 1.6) * k, r(2.6, 4.2) * k, 1.5, 1.2);
      }
      // the flukes standing up: water runs off them and falls from the trailing edge, and they leave a burst of foam as they go
      if (st.kind === 1) {
        w.g = (w.g || 0) + dt * (w.d < 400 ? 60 : 20);
        while (w.g >= 1) {
          w.g -= 1;
          const t = r(-1, 1),
            at2 = Math.abs(t),
            z = -21.5 - at2 * 1.6 - at2 * at2 * 0.9 - 0.7 * 2.3 * (1 - at2 * 0.68);
          q.fromArray(whalePoint(st, t * 5.2, 0.3, z, p)).applyMatrix4(w.M);
          if (q.y < 0.5 * k) continue;
          fx.emit(DROP, STREAK, q.x, q.y, q.z, r(-0.6, 0.6), r(-1, 0.5), r(-0.6, 0.6), r(0.8, 1.4), 0.14 * Math.sqrt(k), 0.05, 9.8, 0.2, 0.05);
        }
      }
    }
  }

  tick(dt, time, camera) {
    this._whaleTick(dt, time, camera);
    if (!this.splash) return;
    // a vent near the driver lets go every so often
    this._ventT = (this._ventT || 1) - dt;
    if (this._ventT <= 0 && this.vents && this.vents.length) {
      this._ventT = 0.25 + Math.random() * 0.5;
      for (let k = 0; k < 8; k++) {
        const v = this.vents[(Math.random() * this.vents.length) | 0];
        if (camera.position.distanceToSquared(v) < 500 * 500) {
          this.splash.burst(40, v.x, v.y, v.z, 0, 44, 0, 5, 2.4, 2.4, 2.8, 1.8, 1.1, 26, 0.5);
          break;
        }
      }
    }
    this.splash.update(dt);
  }
}

/**
 * What a world grown from this one starts from (sky, ground, road paint, districts). This file is NOT a world itself: the circuit it was
 * written for is gone, and it lives on as the base of the world that imports it.
 */
// Boreas, the sea ice — high summer, when the sun never sets. Rose and apricot light, lilac ice, painted timber.
export const LEVIATHAN = {
  sky: 'midnightsun',
  ground: 'ocean',
  sea: { height: 0.85, white: 0.42 }, // (a cold sea, long and slow under the floes: render/Ocean.js)
  floor: 1.5,
  look: {
    asphalt: '#6f6a7e',
    wear: '40,30,52',
    kerb: ['#ffffff', '#e8483c'],
    edge: '#ffffff',
    dash: '#ffe7c0',
    centre: '#ffb347',
    shell: 0xf4e8ee,
    shellRough: 0.28,
    shellMetal: 0.15,
    cream: [0.96, 0.9, 0.93],
    dark: [0.16, 0.13, 0.22],
    accent: [0.91, 0.28, 0.24],
    belly: [0.44, 0.4, 0.54],
    glass: 0x9fe8ff,
    gate: 0x2c2a32,
    ice: 0xbfefff,
    glow: { base: [3.0, 1.0, 1.6], magnet: [3.3, 2.0, 0.5], launch: [0.4, 1.6, 3.4], pad: [3.3, 2.0, 0.5], white: [2.8, 2.4, 2.4] },
  },
  Scenery: LeviathanScenery,
  districts: [
    { id: 'port', name: 'Port Thaw', blurb: 'Painted sheds, drying racks, and every kite on Boreas.', anchor: null, lead: 0 },
    { id: 'slipway', name: 'The Slipway', blurb: 'Bare sea ice. The buoys are a suggestion.', anchor: 'The Slipway', lead: 60 },
    { id: 'geysers', name: 'Geyser Flats', blurb: 'The springs heave the ice into rollers. The bathers stay in.', anchor: 'Geyser Flats', lead: 70 },
    { id: 'table', name: 'The Table', blurb: 'A berg flat enough for a lighthouse. Up the ramp.', anchor: 'Berg Ramp', lead: 90 },
    { id: 'blue', name: 'The Blue Room', blurb: 'Down through the berg, in a tube of clear ice.', anchor: 'The Blue Room', lead: 130 },
    { id: 'breach', name: 'Breach Bay', blurb: 'Two hops over open water. You are not the only thing jumping.', anchor: 'Breach I', lead: 300 },
    { id: 'wave', name: 'The Great Wave', blurb: 'It froze as it broke. Ride the inside of the curl.', anchor: 'The Great Wave', lead: 60 },
    { id: 'tusk', name: 'The Tusks', blurb: 'Twice round, between spires of twisted ice.', anchor: 'Tusk Twist', lead: 90 },
    { id: 'stalwart', name: 'The Stalwart', blurb: 'Stuck in the harbour mouth since autumn. Up her stern, off her bow.', anchor: 'The Icebreaker', lead: 150 },
  ],
  labels: [
    'Sounding the ice',
    'Freezing the Sound',
    'Painting Port Thaw',
    'Sweeping the Slipway',
    'Warming the springs',
    'Towing in the Table',
    'Polishing the Blue Room',
    'Calling the whales',
    'Freezing the Great Wave',
    'Twisting the Tusks',
    'Running the Stalwart aground',
    'Scattering the pack',
    'Filling the stands',
    'Flying the kites',
  ],
  ui: ['#ff9ec4', '#ffd27a'],
  music: { root: -1, tempo: 0.97 },
};
