// THE HOODOOS OF THE MESA (the Deeps' prop `hoodoo`): a stack of soft rock left standing by the wind under a cap of hard rock.
//
// What it replaced (round 12): seven squashed lumps of rock piled one on another, two colours turn about. From the driver's seat
// (the owner's GPU review, DEEPS-G19, s 11520-11820): "Stacked-rock hoodoos are piles of plain discs."
//
// What it is now: ONE column of rock, as a hoodoo is: a body of soft beds that the wind has cut, full at the foot and drawn in to
// a neck under the cap. Its outline follows the old stack's (the same radii at the same heights: 5.4 m at the foot, 2 m at the
// neck, the cap 3.6 m wide at 16.6 m, twenty metres in all), so it stands where it stood. On it:
//   the BEDS: every metre and a half or two a harder bed stands a little proud as a ledge, paler, and the soft rock between is
//   cut back and darker (the bands are in the shape and in the colour);
//   FLUTES: shallow gullies run down it where the rain that falls once a lifetime has run, wandering round it with height;
//   STAINS: dark streaks hang down from under each ledge (desert varnish);
//   the CAP: a slab of the dark hard rock, wider than the neck it sits on, overhanging;
//   at its foot, TALUS: the blocks that fell from it.
// Origin at the foot, Y up. The far version (Narrows.js `farFrom`, s.far) keeps every bed and ledge at its height and the same
// outline; it has fewer sides round (14 → 10) and only the rings that make the ledges.
import { fbm3 } from '../../core/math.js';
import { sweep } from './sweep.js';

const HARD = [0.5, 0.33, 0.33], // (the paler, harder beds: a dusty rose)
  SOFT = [0.25, 0.13, 0.22], // (the soft rock between: the canyon's dark purple-red)
  OCHRE = [0.45, 0.27, 0.2], // (iron in some beds)
  VARN = [0.1, 0.06, 0.1],
  mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// the old stack's outline: radius at height
const PROF = [
  [0, 5.6],
  [1.2, 5.2],
  [3.4, 4.5],
  [6.8, 3.5],
  [10.6, 2.6],
  [13.2, 2.05],
  [15.4, 1.9],
  [16.6, 2.1],
];
const R0 = (y) => {
  for (let i = 1; i < PROF.length; i++)
    if (y <= PROF[i][0]) {
      const [y0, r0] = PROF[i - 1],
        [y1, r1] = PROF[i],
        t = (y - y0) / (y1 - y0);
      // (and swelling and drawn in again up its height, where a run of harder beds holds out over a softer run: the old stack's
      //  lumps, in one body)
      return (r0 + (r1 - r0) * (t * t * (3 - 2 * t))) * (1 + 0.13 * Math.sin(y * 0.62 + 0.9) * Math.min(1, y / 2));
    }
  return PROF[PROF.length - 1][1];
};
// the hard beds: their middle heights and thickness (fixed, so near and far agree)
const BEDS = [
  [1.6, 0.5],
  [2.5, 0.2],
  [4.3, 0.35],
  [5.6, 0.6],
  [7.9, 0.25],
  [9.1, 0.45],
  [9.8, 0.18],
  [11.6, 0.4],
  [13.5, 0.3],
  [14.4, 0.15],
];
const bedAt = (y) => {
  let h = 0;
  for (const [c, w] of BEDS) h = Math.max(h, 1 - Math.min(1, Math.abs(y - c) / w));
  return h; // (1 in the middle of a hard bed, 0 in soft rock)
};

export function hoodoo(s) {
  const far = !!s.far,
    SEG = far ? 10 : 14,
    // the rings: near, every 0.7 m with the beds' edges added; far, only the beds' edges and the ends
    ys = new Set([0, -0.8, 16.9]);
  if (!far) for (let y = 0; y <= 16.6; y += 0.7) ys.add(+y.toFixed(2));
  for (const [c, w] of BEDS) for (const d of [-w, 0, w]) ys.add(+(c + d).toFixed(2)); // (each bed's foot, crest and top)
  const Y = [...ys].sort((a, b) => a - b),
    // (it leans, and wanders: the column is not on one plumb line)
    pts = Y.map((y) => [0.55 * Math.sin(y * 0.19 + 0.6) + 0.02 * y, y, 0.4 * Math.sin(y * 0.13 - 1.1)]),
    rad = (y, a) => {
      const ca = Math.cos(a),
        sa = Math.sin(a),
        n = fbm3(ca * 1.5 + 3, y * 0.13, sa * 1.5 - 2, 4) - 0.5, // (its plan is not round: lumps and buttresses that run up it)
        flute = Math.sin(a * 7 + y * 0.23 + Math.sin(y * 0.4) * 0.8), // (gullies, wandering round with height)
        // (a bed is not a ring: it stands out further on one side than another, and here and there is broken back)
        bed = bedAt(y + 0.25 * Math.sin(a + y)) * Math.max(0, Math.min(1, 0.6 + 1.6 * (fbm3(ca * 2.2, y * 0.5, sa * 2.2 + 5, 2) - 0.5)));
      return R0(Math.max(0, y)) * (1 + n * 0.5 - Math.max(0, flute) ** 3 * 0.09 * (1 - bed) + bed * 0.06 - (1 - bed) * 0.02) + (y < 0 ? 0.3 : 0);
    };
  s.surf('rock');
  s.add(
    sweep(
      pts,
      SEG,
      (i, a) => {
        const r = rad(Y[i], a);
        return [r, r];
      },
      [0, 0, 1],
      (i, a, p, nrm) => {
        const y = Y[i],
          bed = bedAt(y);
        let c = mix(SOFT, HARD, bed * 0.85 + 0.3 * (fbm3(Math.cos(a) * 3, y * 0.6, Math.sin(a) * 3, 2) - 0.45));
        if (Math.sin(y * 1.7 + 0.4) > 0.55) c = mix(c, OCHRE, 0.45 * bed); // (iron-stained beds, every few)
        // varnish: streaks hung down from under the ledges, where water ran off them
        const streak = Math.max(0, Math.sin(a * 11 + 1.7) * Math.sin(a * 5 - 0.6)),
          under = BEDS.reduce((m, [cc, w]) => (y < cc - w && y > cc - w - 1.6 ? Math.max(m, 1 - (cc - w - y) / 1.6) : m), 0);
        c = mix(c, VARN, Math.min(0.7, streak * under * 0.9));
        // lighter on what faces the sky, darker down at the foot where the ash lies against it
        c = mix(c, HARD, Math.max(0, nrm[1]) * 0.35);
        if (y < 1) c = mix(c, VARN, (1 - y) * 0.5);
        return c;
      },
    ),
    [1, 1, 1],
  );
  // the cap: a slab of the hard dark rock, wider than the neck, set down over the neck's top (which ends inside it)
  s.rock(3.7, 0.25, 17.6, -0.1, [0.17, 0.1, 0.22], 1.05, 0.42, 0.95, 46, far ? 0 : 1, 0.32, [0.26, 0.15, 0.27]);
  s.rock(2.2, -0.5, 18.9, 0.4, [0.2, 0.115, 0.26], 1, 0.55, 1.1, 47, far ? 0 : 1, 0.3);
  // talus: blocks fallen from the beds, lying against the foot
  for (const [a, d, r, k] of [
    [0.4, 5.6, 1.3, 50],
    [2.3, 5.9, 0.9, 51],
    [3.6, 5.3, 1.6, 52],
    [5.1, 6.1, 0.8, 53],
  ])
    s.rock(r, Math.cos(a) * d, r * 0.35, Math.sin(a) * d, [0.24, 0.13, 0.24], 1.2, 0.7, 1, k, far ? 0 : 1, 0.4, [0.36, 0.2, 0.3]);
  s.surf(null);
}
