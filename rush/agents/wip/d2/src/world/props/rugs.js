// THE MARKET'S RUGS (scenery/Deeps.js `_marketFloor` lays them). The owner asked for "rugs, carpets, and other colourful things
// to fill it out more, nothing we would drive through, just stuff in the ground", and then, of what he was given: "the rugs
// are weirdly neon and untextured next to the builds and other things now". They were flat polygons of one colour each, in
// layers a centimetre apart, drawn UNLIT: every one of them as bright as a lamp at dusk, beside walls and awnings that are lit.
//
// Now a rug is woven cloth lit by the street's own light:
//   - ITS PATTERN IS A PICTURE (`rugAtlas`), made knot by knot as a rug is (a grid of knots, each one dye or another, two
//     texels to the knot, so a slanting edge is stepped as it is in a real rug and never a clean vector line). The picture
//     holds no colour, only WHICH DYE each knot is (red, green and blue channels: the first, second and third dye; none of
//     them: undyed wool), so that any design can be woven in any colourway: `RUG_DYES`, wool colours taken from the market's
//     own cloth and paint and from this world (madder and soot, the geodes' violet and teal, sulphur, copper and its
//     green, rose plaster, the lava's reds). Its fourth channel is where there is cloth at all: the fringe at each end is
//     cut out of it thread by thread, and a round rug out of its square.
//   - A DESIGN IS A HALF: the picture is one side of the rug from its edge to its middle (rugs are the same on both sides) and
//     the laying mirrors it. A long rug is an end, its medallion as many times over as its length wants, and the other end.
//   - THE WEAVE up close is drawn from the knots themselves (each knot a small dome, each row moved half a knot), and fades
//     out before a knot is smaller than a pixel. From far off a rug is its mean colour and its plain outline: nothing in it
//     can shimmer, at three hundred metres or nine hundred.
//   - WORN AND DUSTY: bands of slightly different dye along it (wool dyed in lots: every hand-made rug has them), threadbare
//     patches down to the pale warp, faded with age, and the canyon's grey dust lying on it, thickest at its edges. None
//     of that is in the picture (it would be mirrored with it): it is laid over each rug from a small sheet of noise.
//   - LIT AS THE STREET IS: the scene's light and shadows, and the lamplight the town's walls are given (scenery/Deeps.js
//     `lamplit`: the same line, the same numbers).
// One mesh, one material, ONE LAYER five centimetres over the road (the old ones were up to four layers a centimetre apart,
// which is what fought at a distance), with the same depth offset as before. Nothing a car can feel.
import {
  ClampToEdgeWrapping,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshStandardMaterial,
  NoColorSpace,
  RGBAFormat,
  RepeatWrapping,
  UnsignedByteType,
} from 'three';
import { makeRng } from '../../core/math.js';
import { DECAL_U } from '../../render/DecalTex.js';

const S = 1024, // the picture, texels square
  KNOT = 2, // texels to the knot
  W = 112, // knots from a rug's edge to its middle
  CAP = 88, // knots of an end: fringe, end border, and a little ground to join on to
  FRINGE = 28, // …of which the fringe
  UNIT = 224, // knots of one medallion's length (as long as the rug is wide)
  RAD = 104, // knots from a round rug's middle to the tips of its fringe
  RFRINGE = 10,
  GUT = 16; // texels of each cell's own edge repeated round it, so that a neighbour is not seen at its rim from some way off

/** sRGB hex → linear [r, g, b]. */
const lin = (hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255].map((v) => Math.pow(v / 255, 2.2));
/**
 * The colourways: ground, border, figure, and the undyed wool. The market's own cloth and paint (scenery/Deeps.js `BRIGHT`,
 * `CLOTHS`: "as loud as the rock is dark"), a shade deeper as dyed wool is. EACH IS ONE HUE AND ITS NEIGHBOURS (a red rug: red,
 * maroon, gold), light against dark: from down the street a rug's knots run together into the mean of its wools, and a rug
 * of red, teal, gold and cream in equal parts comes to the colour of sand (seen on the owner's card: every rug past thirty
 * metres was a pale tan patch). These come to a red, a violet, a blue.
 */
export const RUG_DYES = [
  [0xc8324a, 0x6a1a30, 0xe8a838, 0xf0e2d0], // ember: madder red, maroon, gold
  [0x7a52e0, 0x3a2a8a, 0xe0407a, 0xf0e2d0], // geode: violet, indigo, pink
  [0xd8a830, 0xa83a28, 0x4a2a20, 0xf4e6c8], // sulphur: mustard, rust, umber
  [0x22a8a0, 0x1a5a78, 0xe0b040, 0xf0e2d0], // verdigris: copper green, deep teal, brass
  [0xd9788a, 0x7a2440, 0x5a2a5e, 0xf4e6c8], // rose plaster, maroon, plum
  [0x3068c0, 0x2a2a78, 0x40b0d8, 0xf0e2d0], // dusk: blue, indigo, pale blue
  [0x8a6ab0, 0x3a2e48, 0xd9788a, 0xf4e6c8], // ash: lilac, soot, pink
  [0xd04828, 0x3a2c3a, 0xf8a830, 0xf0e2d0], // lava: red, basalt, the glow
].map((p) => p.map(lin));

// ── the designs, knot by knot ───────────────────────────────────────────────
// Each returns the dye of a knot: 0 undyed wool, 1 ground, 2 border, 3 figure. `dx`: knots from the rug's middle line; `t`: knots
// along from the middle of a medallion (the same either way); `x`: knots in from the rug's edge.
const hash = (a, b) => {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const tri = (v, period, amp) => {
  const p = ((v % period) + period) % period;
  return (Math.abs(p - period / 2) / (period / 2)) * amp;
};
const FW = W - 32, // knots of field from the middle line to the inner side of the border
  UH = UNIT / 2; // knots from the middle of a medallion to its end
/** The side of every long rug, the same on all of them but for its figure: binding, a pale line, the border band, two more lines. */
const side = (x, y, fig) => {
  if (x < 3) return 2; // the binding
  if (x < 5) return 0;
  if (x < 25) return fig(x - 5, y); // the border band, 20 knots
  if (x < 27) return 0;
  if (x < 30) return 3;
  if (x < 32) return 0;
  return -1; // (the field)
};
// border figures (u 0..19 across the band, y along, any whole number)
const flame = (u, y) => {
  // a running zigzag, a flame's edge, with a spark in each bay
  const d = u - 4 - tri(y, 24, 11),
    m = ((y % 24) + 24) % 24;
  if (d >= 0 && d < 3) return 3;
  if (d >= 3 && d < 4) return 0;
  return (u > 14 && u < 18 && m > 10 && m < 14) || (u < 4 && u > 0 && (m < 2 || m > 21)) ? 1 : 2;
};
const crystals = (u, y) => {
  // a row of crystals standing on the inner line, points outward: stepped triangles, every other one the ground's wool
  const m = ((y % 16) + 16) % 16,
    h = 15 - Math.abs(m - 7.5) * 2.2;
  if (19 - u < h - 1.5) return Math.floor(y / 16) & 1 ? 1 : 3;
  return 19 - u < h ? 0 : 2;
};
const scales = (u, y) => {
  // scales lapped like a wyrm's hide: arcs, each row moved half a scale
  const row = Math.floor(u / 7),
    yy = y + (row & 1) * 6,
    m = ((yy % 12) + 12) % 12,
    r = Math.hypot(m - 5.5, (u % 7) - 6.5);
  return r > 5.3 && r < 6.5 ? 0 : r <= 5.3 && u % 7 < 2 ? 3 : 2;
};
const embers = (u, y) => {
  // lozenges end to end
  const m = ((y % 20) + 20) % 20,
    d = Math.abs(u - 9.5) * 1.2 + Math.abs(m - 9.5);
  if (d < 3) return 1;
  if (d < 7.5) return 3;
  if (d < 8.7) return 0;
  return 2;
};
const FIELDS = [
  // 0 THE EYE: one great stepped lozenge, ring inside ring, a cross at its heart, quarter lozenges in the corners that meet
  // their neighbours', and small crosses scattered over the ground
  {
    border: flame,
    field: (dx, t) => {
      const m = Math.floor(dx * 1.35) + t;
      if (m < 6) return dx < 2 || t < 2 ? 0 : 3;
      if (m < 9) return 0;
      if (m < 26) return 3;
      if (m < 28) return 0;
      if (m < 48) return ((dx + t) >> 2) & 1 ? 2 : 1;
      if (m < 50) return 0;
      if (m < 74) return 2;
      if (m < 76) return 0;
      if (m < 84) return 3;
      if (m < 86) return 0;
      const c = Math.floor((FW - 1 - dx) * 1.35) + (UH - 1 - t);
      if (c < 22) return 3;
      if (c < 24) return 0;
      if (c < 31) return 2;
      if (c < 33) return 0;
      const gx = ((dx + 9) % 18) - 9,
        gy = ((t + 9) % 18) - 9;
      return m > 92 && c > 39 && hash(Math.floor((dx + 9) / 18), Math.floor((t + 9) / 18)) < 0.45 && Math.abs(gx) + Math.abs(gy) < 3 && (gx === 0 || gy === 0)
        ? 3
        : 1;
    },
  },
  // 1 THE GEODE: a six-sided stone cut open, band inside band as a geode is, a star of crystals at its middle; small six-sided
  // stones over the ground
  {
    border: crystals,
    field: (dx, t) => {
      const h = Math.max(dx * 1.2, dx * 0.6 + t * 0.92);
      if (h < 5) return 0;
      if (h < 20) return (Math.atan2(t, dx) * 3.82) % 2 < 1 ? 3 : 2;
      if (h < 22) return 0;
      if (h < 36) return 3;
      if (h < 38) return 0;
      if (h < 54) return 2;
      if (h < 56) return 0;
      if (h < 70) return Math.floor(h - 56) % 6 < 3 ? 1 : 3;
      if (h < 72) return 0;
      if (h < 77) return 2;
      const gx = ((dx + 11) % 22) - 11,
        gy = ((t + 12 + (Math.floor((dx + 11) / 22) & 1) * 12) % 24) - 12,
        g = Math.max(Math.abs(gx) * 1.15, Math.abs(gx) * 0.58 + Math.abs(gy));
      if (h < 84 || t > UH - 6) return 1; // (clear of the stone, and no half stones at the rug's ends)
      return g < 2.2 ? 3 : g < 3.6 ? 0 : 1;
    },
  },
  // 2 THE WYRM: the lake's creature, two bodies winding down the rug toward each other and apart, scaled, with an egg in
  // each bay between them (the Cinderback's eggs are the canyon's own)
  {
    border: scales,
    field: (dx, t) => {
      const w = dx - 24 - tri(t + 28, 56, 30),
        a = Math.abs(w);
      if (a < 1.5) return 0;
      if (a < 8) return (t + (w > 0 ? 3 : 0)) % 6 < 3 === w > 0 ? 3 : 2;
      if (a < 9.5) return 0;
      const m = t % 56,
        e = Math.hypot(dx * 1.1, (m - 28) * 0.8);
      if (e < 5) return 3;
      if (e < 7.2) return 0;
      const o = Math.hypot((dx - 68) * 1.2, Math.min(m, 56 - m));
      if (o < 5) return 2;
      if (o < 7) return 0;
      return 1;
    },
  },
  // 3 BANDS: a striped weave, broad bands of the three dyes with pale lines between, a zigzag down one and lozenges down another
  {
    border: embers,
    field: (dx, m) => {
      // (m: knots from the middle of a medallion, the same either way: one full set of bands each way)
      if (m < 10) return Math.abs(((dx + 6) % 12) - 6) * 1.3 + m < 8 ? 3 : 1;
      if (m < 12) return 0;
      if (m < 30) {
        const z = tri(dx, 16, 9) + 14;
        return m >= z && m < z + 3 ? 0 : 2;
      }
      if (m < 32) return 0;
      if (m < 40) return 3;
      if (m < 42) return 0;
      if (m < 68) {
        const d = Math.abs(((dx + 10) % 20) - 10) * 1.2 + Math.abs(m - 55);
        return d < 4 ? 0 : d < 9 ? 3 : d < 11 ? 2 : 1;
      }
      if (m < 70) return 0;
      if (m < 78) return 2;
      if (m < 80) return 0;
      if (m < 98) return ((dx >> 2) + (m >> 2)) & 1 ? 3 : 2;
      if (m < 100) return 0;
      return 1;
    },
  },
];
/** A round rug's cloth: `r` knots from its middle (its rim and fringe are not knots: see the material), `th` the angle. */
const BODY = RAD - RFRINGE;
const ROUNDS = [
  // THE SUN IN THE LAKE: a many-pointed star, rings of fire round it, a sawtooth border
  (r, th) => {
    if (r > BODY - 3) return 2;
    if (r > BODY - 5) return 0;
    if (r > BODY - 21) return BODY - 5 - r < 14 * (1 - Math.abs((((th * 28) / 6.2832) % 1) - 0.5) * 2) ? 3 : 2;
    if (r > BODY - 23) return 0;
    const star = 20 + 16 * Math.abs((((th * 8) / 6.2832) % 1) - 0.5) * 2;
    if (r < 6) return 0;
    if (r < star) return 3;
    if (r < star + 2) return 0;
    if (r < 50) return 2;
    if (r < 52) return 0;
    return Math.floor(r - 52) % 9 < 2 && r < 68 ? 3 : 1;
  },
  // THE WHORL: wedges turning as they go out, ring inside ring
  (r, th) => {
    if (r > BODY - 3) return 3;
    if (r > BODY - 5) return 0;
    if (r > BODY - 16) return ((th * 40) / 6.2832) % 2 < 1 === Math.floor(BODY - 5 - r) % 6 < 3 ? 2 : 1;
    if (r > BODY - 18) return 0;
    if (r < 5) return 3;
    if (r < 7) return 0;
    const k = ((th * 6) / 6.2832 + r * 0.02) % 1;
    if (r < 34) return k < 0.5 ? 3 : 2;
    if (r < 36) return 0;
    if (r < 60) return k < 0.06 || (k > 0.5 && k < 0.56) ? 0 : k < 0.5 ? 1 : 2;
    if (r < 62) return 0;
    return Math.floor(r - 62) % 7 < 2 ? 3 : 1;
  },
];

let ATLAS = null;
/**
 * The picture and where each design lies in it: `long[i]` = { u0 (the rug's edge), u1 (its middle), cap: [v fringe tip, v inner],
 * unit: [v, v], mean: [share of each dye, undyed first] }, `round[i]` = { u0, v0 (the tips of the fringe), u1, v1 (the middle), mean }.
 * Also `knots`: knots to one whole of the picture, and how long an end, its fringe and a medallion are in rug widths.
 */
export function rugAtlas() {
  if (ATLAS) return ATLAS;
  const data = new Uint8Array(S * S * 4),
    CH = [
      [0, 0, 0],
      [255, 0, 0],
      [0, 255, 0],
      [0, 0, 255],
    ];
  // one cell of knots laid into the picture at (X, Y), two texels to the knot, its edge texels repeated GUT texels beyond it.
  // `knot(x, y)` → [dye, is there cloth, does it count toward the rug's colour from far off]. Returns each dye's share.
  const lay = (X, Y, w, h, knot) => {
    const mean = [0, 0, 0, 0];
    let n = 0;
    const cell = new Uint8Array(w * h * 2);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const [dye, on, counts] = knot(x, y);
        cell[(y * w + x) * 2] = dye;
        cell[(y * w + x) * 2 + 1] = on ? 1 : 0;
        if (counts) {
          mean[dye]++;
          n++;
        }
      }
    for (let ty = -GUT; ty < h * KNOT + GUT; ty++)
      for (let tx = -GUT; tx < w * KNOT + GUT; tx++) {
        const kx = Math.min(w - 1, Math.max(0, Math.floor(tx / KNOT))),
          ky = Math.min(h - 1, Math.max(0, Math.floor(ty / KNOT))),
          px = X + tx,
          py = Y + ty;
        if (px < 0 || py < 0 || px >= S || py >= S) continue;
        const o = (py * S + px) * 4,
          c = CH[cell[(ky * w + kx) * 2]];
        data[o] = c[0];
        data[o + 1] = c[1];
        data[o + 2] = c[2];
        data[o + 3] = cell[(ky * w + kx) * 2 + 1] * 255;
      }
    return mean.map((v) => v / Math.max(1, n));
  };
  const long = FIELDS.map((D, i) => {
    const X = i * 256 + GUT,
      Yc = GUT,
      Yu = Yc + CAP * KNOT + 2 * GUT;
    // an end: the fringe (threads of the undyed warp, two knots in five, none quite the same length), the binding, the end
    // border (the side's own, turned), then ground with the sides running on, to meet the first medallion
    const cap = lay(X, Yc, W, CAP, (x, y) => {
      if (y < FRINGE) return [0, y >= FRINGE - 2 || ((x % 5 === 1 || x % 5 === 2) && y > 4 * hash(Math.floor(x / 5), i)), false];
      const e = y - FRINGE,
        s = side(x, y - CAP, D.border);
      if (e < 32 && x >= 3) {
        const q = side(e, W - 1 - x, D.border); // (the same band, lying across)
        if (q >= 0) return [q, true, true];
      }
      return [s >= 0 ? s : 1, true, true];
    });
    const unit = lay(X, Yu, W, UNIT, (x, y) => {
      const s = side(x, y, D.border);
      return [s >= 0 ? s : D.field(W - 1 - x, y < UH ? UH - 1 - y : y - UH), true, true];
    });
    // (its colour from far off: its two ends and a medallion and a half, which is near enough for any of them)
    const share = (2 * (CAP - FRINGE)) / (2 * (CAP - FRINGE) + 1.5 * UNIT);
    return {
      u0: X / S,
      u1: (X + W * KNOT) / S,
      cap: [Yc / S, (Yc + CAP * KNOT) / S],
      unit: [Yu / S, (Yu + UNIT * KNOT) / S],
      mean: cap.map((c, k) => c * share + unit[k] * (1 - share)),
    };
  });
  // the round ones: a quarter each, their middles toward each other, below the long ones where the picture is otherwise empty
  const round = ROUNDS.map((f, i) => {
    const X = i ? 768 + GUT : 768 - GUT - RAD * KNOT,
      Y = long[0].unit[1] * S + 3 * GUT,
      mean = lay(X, Y, RAD, RAD, (x, y) => {
        const dx = (i ? x : RAD - 1 - x) + 0.5,
          dy = y + 0.5,
          r = Math.hypot(dx, dy);
        return r < BODY ? [f(r, Math.atan2(dy, dx)), true, true] : [0, true, false];
      });
    return i
      ? { u0: (X + RAD * KNOT) / S, u1: X / S, v0: (Y + RAD * KNOT) / S, v1: Y / S, mean }
      : { u0: X / S, u1: (X + RAD * KNOT) / S, v0: (Y + RAD * KNOT) / S, v1: Y / S, mean };
  });
  const tex = new DataTexture(data, S, S, RGBAFormat, UnsignedByteType);
  tex.wrapS = tex.wrapT = ClampToEdgeWrapping;
  tex.magFilter = LinearFilter;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.colorSpace = NoColorSpace; // (shares of dyes, not colours)
  tex.needsUpdate = true;
  return (ATLAS = { tex, long, round, knots: S / KNOT, cap: CAP / W, fringe: FRINGE / W, unit: UNIT / W, rfringe: RFRINGE / RAD });
}

let NOISE = null;
/** A sheet of soft noise that repeats, 256 square: four different fields (wear, dust, the fibre, the dye lots). */
function rugNoise() {
  if (NOISE) return NOISE;
  const N = 256,
    d = new Uint8Array(N * N * 4),
    rng = makeRng(9117);
  for (let c = 0; c < 4; c++) {
    const f = new Float32Array(N * N);
    // (sums of lattice noise at a few sizes; the lattice wraps, so the sheet does)
    for (const [cells, amp] of c === 2
      ? [
          [64, 0.5],
          [128, 0.5],
        ]
      : [
          [4, 0.5],
          [8, 0.27],
          [16, 0.15],
          [32, 0.08],
        ]) {
      const g = new Float32Array(cells * cells);
      for (let i = 0; i < g.length; i++) g[i] = rng();
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          const fx = (x / N) * cells,
            fy = (y / N) * cells,
            x0 = Math.floor(fx),
            y0 = Math.floor(fy),
            tx = fx - x0,
            ty = fy - y0,
            sx = tx * tx * (3 - 2 * tx),
            sy = ty * ty * (3 - 2 * ty),
            a = g[(y0 % cells) * cells + (x0 % cells)],
            b = g[(y0 % cells) * cells + ((x0 + 1) % cells)],
            e = g[((y0 + 1) % cells) * cells + (x0 % cells)],
            h = g[((y0 + 1) % cells) * cells + ((x0 + 1) % cells)];
          f[y * N + x] += amp * (a + (b - a) * sx + (e - a + (a - b - e + h) * sx) * sy);
        }
    }
    for (let i = 0; i < N * N; i++) d[i * 4 + c] = Math.max(0, Math.min(255, f[i] * 255));
  }
  NOISE = new DataTexture(d, N, N, RGBAFormat, UnsignedByteType);
  NOISE.wrapS = NOISE.wrapT = RepeatWrapping;
  NOISE.magFilter = LinearFilter;
  NOISE.minFilter = LinearMipmapLinearFilter;
  NOISE.generateMipmaps = true;
  NOISE.anisotropy = 4;
  NOISE.colorSpace = NoColorSpace;
  NOISE.needsUpdate = true;
  return NOISE;
}

/**
 * The cloth's material. Its geometry carries, for every corner: `aRugUv` (where in the picture), `aRug` (metres along and across
 * from the rug's middle, and two numbers of its own for where in the noise it lies), `aShape` (half its length without the
 * fringe, or its radius without; 0 a long rug, 1 a round one; how old and worn it is, 0 to 1; metres from the shop's wall to
 * its middle), its four wools `aDyeA`, `aDyeB`,
 * `aDyeC`, `aDyeD` and `aFar`, its colour from far off (all linear). `gfx.register` gives it the scene's shadows; the hook
 * is put back after every change of quality, as the town's own material is (`installs`: the scenery's list of such).
 */
export function rugMaterial(gfx, installs) {
  const A = rugAtlas(),
    noise = rugNoise();
  const mat = gfx.register(
    new MeshStandardMaterial({ roughness: 0.95, metalness: 0, alphaToCoverage: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
  );
  const ours = (sh) => {
    sh.uniforms.uRug = { value: A.tex };
    sh.uniforms.uRugNoise = { value: noise };
    sh.uniforms.uDecalMS = DECAL_U.uDecalMS; // (is the picture multisampled: the cut edge is then smoothed over the samples, as a decal's is)
    sh.vertexShader = sh.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec2 aRugUv; attribute vec4 aRug; attribute vec4 aShape; attribute vec3 aDyeA; attribute vec3 aDyeB; attribute vec3 aDyeC; attribute vec3 aDyeD; attribute vec3 aFar;
        varying vec2 vRugUv; varying vec4 vRug; varying vec4 vShape; varying vec3 vDyeA; varying vec3 vDyeB; varying vec3 vDyeC; varying vec3 vDyeD; varying vec3 vFar;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vRugUv = aRugUv; vRug = aRug; vShape = aShape; vDyeA = aDyeA; vDyeB = aDyeB; vDyeC = aDyeC; vDyeD = aDyeD; vFar = aFar;`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uRug; uniform sampler2D uRugNoise; uniform float uDecalMS;
        varying vec2 vRugUv; varying vec4 vRug; varying vec4 vShape; varying vec3 vDyeA; varying vec3 vDyeB; varying vec3 vDyeC; varying vec3 vDyeD; varying vec3 vFar;
        vec2 gRugSlope;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          // how many knots to the pixel: the weave shows while a knot is more than a pixel or two, the pattern while its
          // figures are, and beyond that the rug is its mean colour inside its plain outline
          vec2 kn = vRugUv * ${A.knots.toFixed(1)}, kx = dFdx(kn), ky = dFdy(kn);
          float perPx = sqrt(max(max(dot(kx, kx), dot(ky, ky)), 1e-12));
          float weave = 1.0 - smoothstep(0.22, 0.6, perPx);
          float farK = smoothstep(7.0, 15.0, perPx);
          vec4 m = texture2D(uRug, vRugUv);
          vec3 cloth = vDyeA * m.r + vDyeB * m.g + vDyeC * m.b + vDyeD * max(1.0 - m.r - m.g - m.b, 0.0);
          // WHERE THERE IS CLOTH. A long rug: the picture's own cut (its fringe, thread by thread) near to, and its plain
          // shape without the fringe from far off. A round one: a circle and the threads standing out from it all round, drawn
          // from the rug's own shape (knots in a square grid make a stepped rim and stepped threads on a round thing).
          float along = abs(vRug.x), rr = length(vRug.xy), isRound = step(0.5, vShape.y);
          float edge = isRound > 0.5 ? vShape.x - rr : vShape.x - along;
          float plainA = clamp(edge / max(fwidth(edge), 1e-4) + 0.5, 0.0, 1.0);
          float cut = clamp((m.a - 0.5) / max(fwidth(m.a), 1e-3) + 0.5, 0.0, 1.0);
          // (all of it worked out for every rug, round or not, and then chosen: a slope asked for inside a branch is not
          //  defined, and Firefox's compiler is the one that holds us to that)
          float ang = atan(vRug.y, vRug.x + (abs(vRug.x) + abs(vRug.y) < 1e-6 ? 1e-6 : 0.0));
          float count = floor(6.2832 * max(vShape.x, 0.1) / 0.062);   // a thread every six centimetres round the rim
          float tc = ang * count / 6.2832, tf = fract(tc) - 0.5, id = floor(tc);
          // (how much of a thread's pitch a pixel covers, from the rug's own metres: the angle itself jumps where it wraps)
          float tw = count / 6.2832 * max(length(dFdx(vRug.xy)), length(dFdy(vRug.xy))) / max(rr, 1e-3);
          float len = (0.1 + 0.02 * fract(sin(id * 12.9898) * 43758.5453)) * vShape.x / 0.9;
          float thread = clamp((0.21 - abs(tf)) / max(tw, 1e-4) + 0.5, 0.0, 1.0)   // (two fifths of the pitch is thread)
            * clamp((len + edge) / max(fwidth(edge), 1e-4) + 0.5, 0.0, 1.0);
          // (finer than a pixel or two the threads are a thin even veil, and from further off they are not drawn)
          thread = mix(thread, 0.42 * step(-len, edge), smoothstep(0.35, 0.8, tw));
          cut = mix(cut, max(plainA, thread), isRound);
          // across a thread of the fringe, -1..1, and along it. (A long rug's thread is knots 1 and 2 of every five, counted in
          // from its edge: its middle is at 2. Its half width is what vShape.w says less the 0.9 m it lies from the wall.)
          float hw = max(vShape.w - 0.9, 0.1);
          float strand = mix(fract((hw - abs(vRug.y)) / hw * ${(W / 5).toFixed(1)}) * 5.0 - 2.0, tf / 0.21, isRound), twist = -edge;
          float cover = mix(cut, plainA, farK);
          #ifdef ALPHA_TO_COVERAGE
            if (uDecalMS > 0.5) {
              if (cover < 0.02) discard;
              diffuseColor.a *= cover;
            } else if (cover < 0.5) discard;
          #else
            if (cover < 0.5) discard;
          #endif
          // the noise sheet, in the rug's own metres, each rug somewhere else in it
          vec2 q = vRug.xy + vRug.zw * 37.0;
          vec4 n1 = texture2D(uRugNoise, q * 0.21);
          vec4 n2 = texture2D(uRugNoise, q * 1.9 + 0.37);
          float age = vShape.z;
          // the dye lots: bands across the rug, each a little lighter or darker (only the dyed wool: the pale wool is as it grew)
          float lot = texture2D(uRugNoise, vec2(vRug.w * 3.0, vRug.x * 0.11 + vRug.z)).a;
          float dyed = clamp(m.r + m.g + m.b, 0.0, 1.0);
          cloth *= 1.0 + (lot - 0.5) * 0.34 * dyed;
          cloth = mix(cloth, vFar, farK);
          // threadbare: where it has been walked on most, down toward the pale warp, and its colours gone flatter
          float bare = smoothstep(0.52, 0.78, n1.r + 0.22 * n2.r - 0.1 + 0.14 * age) * (0.3 + 0.45 * age);
          cloth = mix(cloth, vDyeD * 0.62 + dot(cloth, vec3(0.3333)) * 0.2, bare * (1.0 - 0.6 * farK));
          // the fibre, and each knot a small dome, each row moved half a knot
          vec2 kc = vec2(kn.x + 0.5 * floor(mod(kn.y, 2.0)), kn.y), f = fract(kc) - 0.5;
          float dome = (1.0 - 4.0 * f.x * f.x) * (1.0 - 4.0 * f.y * f.y);
          // (the fringe is not knots: each thread is a cord of two strands twisted together, round across, the twist running along it)
          float inFringe = 1.0 - clamp(edge / max(fwidth(edge), 1e-4) + 0.5, 0.0, 1.0);
          float cord = clamp(1.0 - strand * strand, 0.0, 1.0) * (0.72 + 0.28 * cos(twist * 260.0 + strand * 2.6));
          dome = mix(dome, cord * 0.9, inFringe);
          if (inFringe > 0.5) cloth = mix(cloth, vDyeD, 1.0 - farK);
          cloth *= 1.0 + ((dome - 0.444) * 0.5 * weave + (n2.b - 0.5) * 0.22 * (1.0 - farK));
          // (the slope of the knots, in metres a metre, for the light: a knot is some three millimetres proud)
          float hgt = dome * 0.003 * weave;
          gRugSlope = vec2(dFdx(hgt), dFdy(hgt)) / max(vec2(length(dFdx(vViewPosition)), length(dFdy(vViewPosition))), vec2(1e-5));
          gRugSlope = clamp(gRugSlope, -1.2, 1.2);
          // the canyon's dust: grey, lying thickest toward the rug's edges and in patches
          float rim = vShape.y > 0.5 ? smoothstep(0.55, 1.0, rr / max(vShape.x, 0.1)) : smoothstep(0.6, 1.0, along / max(vShape.x, 0.1));
          float dust = clamp(0.03 + 0.2 * n1.g + 0.16 * rim + 0.1 * age, 0.0, 0.6);
          cloth = mix(cloth, vec3(0.2, 0.165, 0.17), dust);
          diffuseColor.rgb = cloth;
        }`,
      )
      // WOOL HAS NO SHEEN. A lit material mirrors more and more of the sky the flatter it is looked along, however rough it is:
      // right for the road beside it, but a rug thirty metres down the street was the dusk sky's pale pink with its colours
      // gone (seen on the owner's card). Wool is fibres standing every way: what little it mirrors it mirrors the same from
      // any angle.
      .replace(
        '#include <lights_physical_fragment>',
        `#include <lights_physical_fragment>
        material.specularColor = vec3(0.025);
        material.specularF90 = 0.06;`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          // (the light bent by the slope: three.js's own way for a height map, as the props' grain does it)
          vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition);
          float lx = length(dpx), ly = length(dpy);
          if (lx > 1e-7 && ly > 1e-7) {
            vec3 sx = dpx / lx, sy = dpy / ly;
            vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
            float det = dot(sx, r1) * faceDirection;
            vec3 bent = abs(det) * normal - sign(det) * (gRugSlope.x * r1 + gRugSlope.y * r2);
            float bl = length(bent);
            if (bl > 1e-6) normal = bent / bl;
          }
        }`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        // THE STREET'S LAMPLIGHT. The town's walls are given theirs as a part of every colour, the more the paler it is
        // (scenery/Deeps.js 'lamplit': the same line, the same numbers), which lights pale plaster and leaves a dark wall dark.
        // A rug lies at the foot of a lit shop front, under its lamps and its window: it is given that too, as light falling
        // on it (so a dark wool is lit as much as a pale one, and the pattern keeps its contrast), strongest by the wall and
        // gone four or five metres out into the street. (vShape.w: metres from the shop's wall to the rug's middle.)
        totalEmissiveRadiance += diffuseColor.rgb * diffuseColor.rgb * vec3(0.34, 0.3, 0.26);
        {
          float off = max(vRug.y + vShape.w, 0.0);
          totalEmissiveRadiance += diffuseColor.rgb * vec3(0.5, 0.4, 0.28) / (1.0 + off * off * 0.22);
        }`,
      );
  };
  // (the shadow system puts its own hook on lit materials and takes it off again at every change of quality: ours runs theirs
  //  first and is put back whenever it has been replaced, as the town's material does)
  const install = () => {
    const d = Object.getOwnPropertyDescriptor(mat, 'onBeforeCompile');
    if (d && d.get) return;
    let inner = d ? d.value : null;
    Object.defineProperty(mat, 'onBeforeCompile', {
      configurable: true,
      get: () => (sh, r) => {
        if (inner) inner(sh, r);
        ours(sh);
      },
      set: (f) => {
        inner = f;
      },
    });
    mat.needsUpdate = true;
  };
  install();
  installs.push(install);
  mat.customProgramCacheKey = () => 'rugcloth' + (mat.defines && mat.defines.USE_CSM ? ':csm' : '');
  return mat;
}
