// THE BRIDGES OF ROCK IN THE COILS (the Deeps' prop `rockarch`): a bridge of the canyon's own rock that the fire left standing
// when it cut the slot, wall to wall over the road. Fire is still finding its way through it, and drips.
//
// What it replaced (round 12): a half torus of five sides round, black (obsidian), with a few rocks at its feet; the fire in it
// was four thin glowing sticks hung under it and a glowing bar across its crown. From the driver's seat (the owner's GPU review,
// DEEPS-G3) the rock overhead read as "pure black shapes with no form".
//
// What it is now: the WALL'S OWN BASALT (the same colours the canyon's stone is drawn in, not black glass), so it reads as the
// wall reaching across. A bridge of rock as erosion leaves one: thick and deep at its feet, thinned and pinched at the crown, its
// section ragged (nine sides pushed in and out, the deck rougher on top than the soffit), slabby with the beds of the rock running
// through it in bands of paler and darker stone; blocks half come away along its edges; its feet buried in rubble and the walls.
// The fire: a crack along its soffit, glowing deep in it and wider where the rock is thinnest; and lava drips, tapered beads
// hanging from the crack, each ending in a drop (glow, coloured by `sweep`). `underlit` (Deeps.js) then warms what looks down.
// Frame as before: across the road in X, feet 22 m either side of the origin and in the walls, the soffit 18 m over the road at
// the middle; scaled k, k', 1..1.5 by the scenery.
import { fbm3 } from '../../core/math.js';
import { sweep } from './sweep.js';

const BAS = [
    [0.105, 0.075, 0.12],
    [0.13, 0.085, 0.115],
    [0.085, 0.065, 0.1],
  ], // (the canyon's basalt, Deeps.js BASALT, as linear colours)
  FIRE = [3.5, 0.72, 0.07],
  mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export function rockarch(s, g) {
  const far = !!s.far,
    N = far ? 22 : 46, // (GPU review 2, DEEPS-H16: "a smooth even sausage": near, twice the rings, for the finer breaks below)
    SEG = 9, // (the same sides near and far: the ragged outline is made by them)
    R0 = 22,
    pts = [],
    th = [];
  // the arc: a half circle 22 m out, the middle of the rock 18 + its half-thickness at the crown
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1),
      a = Math.PI * (0.02 + 0.96 * t);
    th.push(t);
    pts.push([Math.cos(a) * R0, Math.sin(a) * R0 - 0.2 + Math.sin(t * 9.4) * 0.4, Math.sin(t * 5.3 + 1) * 0.6]);
  }
  // the section: thick at the feet, pinched at the crown; ragged; the deck rougher than the soffit
  const sec = (i, a) => {
    const t = th[i],
      foot = Math.pow(Math.abs(t - 0.5) * 2, 2.2), // (0 at the crown, 1 at the feet)
      depth = 4.2 + 3.4 * foot, // (along the road)
      thick = 2.6 + 3.2 * foot, // (up and down)
      n =
        fbm3(Math.cos(a) * 1.3 + t * 7, Math.sin(a) * 1.3, t * 3.1, 3) -
        0.5 +
        // (near: the rock broken finer along its length, in steps where the beds part, so its outline is ragged, not swollen)
        (far ? 0 : (fbm3(Math.cos(a) * 2.8 + t * 19, Math.sin(a) * 2.8, t * 11, 2) - 0.5) * 0.55 + Math.round(Math.sin(t * 31 + a * 2) * 1.4) * 0.05),
      top = Math.max(0, -Math.sin(a)), // (sweep's ring: N is along Z (`up`), B in the arc's plane)
      // (r17, the review of round 16, W4: "a smooth red tube studded with spheres; cartoon". The rock is BEDDED: layers about
      //  a metre and a half thick, each standing out or set back from the next where weather has eaten the softer ones, so the
      //  outline steps in ledges, up the legs above all; the height of this point in the rock picks its bed)
      al = Math.PI * (0.02 + 0.96 * t),
      yv = pts[i][1] - Math.sin(al) * Math.sin(a) * thick,
      bed = Math.floor(yv / 1.55 + Math.sin(pts[i][0] * 0.09) * 0.6),
      ledge = ((((bed * 0.618) % 1) + 1) % 1) - 0.5; // (far too: the far version keeps the stepped outline)
    return [depth * (1 + n * 0.45 + ledge * 0.16), thick * (1 + n * 0.5 + top * 0.08 + ledge * 0.2)];
  };
  s.surf('rock');
  const body = sweep(pts, SEG, sec, [0, 0, 1], (i, a, p, nrm) => {
      // beds of paler and darker stone run through it (by height in the rock), with a wash of the darker in the hollows
      const bed = Math.sin(p[1] * 1.15 + Math.sin(p[0] * 0.21) * 1.6),
        c = mix(BAS[2], BAS[1], 0.5 + 0.5 * bed);
      // (r17: the beds' colours sharper, a pale band at each parting where the ledges are)
      const part = Math.abs(((p[1] / 1.55) % 1) + 1) % 1 < 0.12 ? 0.35 : 0;
      return mix(mix(c, BAS[0], 0.3 * (fbm3(p[0] * 0.3, p[1] * 0.3, p[2] * 0.3, 2) - 0.2)), [0.2, 0.15, 0.19], part);
    }),
    // (r17: broken faces, flat as every rock in the game is, not a smooth skin: each face its own plane)
    flatBody = body.toNonIndexed();
  flatBody.computeVertexNormals();
  body.dispose();
  s.add(flatBody, [1, 1, 1]);
  // its feet: rubble and the root of it in the walls; blocks half come away along its edges
  for (const k of [-1, 1]) {
    s.rock(6.2, k * 22.6, 1.6, 0.4, BAS[1], 1.1, 0.9, 1.15, 70 + k, far ? 0 : 1, 0.45, BAS[0]);
    s.rock(4.4, k * 19.8, 9.0, -1.2, BAS[2], 1, 1.15, 1.2, 73 + k, far ? 0 : 1, 0.45, BAS[1]);
    s.rock(3.2, k * 25.5, 6.5, 2.4, BAS[0], 1, 1, 1, 76 + k, far ? 0 : 1, 0.45);
    if (!far) {
      s.rock(1.6, k * 13.5, 16.9, 4.1, BAS[1], 1.3, 0.8, 1, 79 + k, 1, 0.4);
      s.rock(1.2, k * 8.2, 19.6, -3.9, BAS[2], 1.2, 0.8, 1.1, 82 + k, 1, 0.4);
      // (r17: TALUS, what has fallen off it, heaped at each foot against the wall and spilling a little out: angular blocks
      //  and slabs of the same beds, big ones first, small ones lying on and between them; none nearer the road than 19 m)
      for (let j = 0; j < 9; j++) {
        const r = j < 3 ? 1.5 - j * 0.2 : 0.45 + ((j * 7) % 5) * 0.14,
          x = k * (19.2 + ((j * 5) % 7) * 0.9 + r * 0.5),
          z = (((j * 11) % 9) - 4) * 1.15,
          y = Math.max(0, 1.4 - Math.abs(Math.abs(x) - 24) * 0.25) + r * 0.25;
        s.rock(r, x, y, z, BAS[(j + 1) % 3], 1.3 + (j % 2) * 0.4, 0.55 + (j % 3) * 0.12, 1.1, 110 + j * 3 + k, 0, 0.3, BAS[j % 3]);
      }
    }
  }
  // blocks coming away along its edges and lying on its deck: broken off the bed above, half sunk in the rock they lie on
  if (!far)
    for (let k = 0; k < 16; k++) {
      const i = 3 + Math.floor(((k * 37) % 41) * ((N - 7) / 41)),
        t = th[i],
        a = Math.PI * (0.02 + 0.96 * t),
        [dep, thk] = sec(i, 0.5 * Math.PI),
        side = k % 6 === 0 ? 0 : k % 2 ? 1 : -1, // (r17: fewer on its back: a row of them there read as studs)
        r = 0.7 + ((k * 7) % 5) * 0.36,
        o = side === 0 ? thk * 0.85 : thk * 0.45,
        z = pts[i][2] + side * dep * 0.82;
      // (r17: they were round knobs (`rock` in its finest, roughest form, 80 faces); now blocks broken along the beds: the
      //  coarse form, twenty faces, flat and long, lying the way the beds lie, half sunk in what they lie on)
      s.rock(r, pts[i][0] + Math.cos(a) * o * 0.86, pts[i][1] + Math.sin(a) * o * 0.86, z, BAS[k % 3], 1.6, 0.5, 1.15, 90 + k, 0, 0.28, BAS[(k + 1) % 3]);
    }
  s.surf(null);
  // the fire: a crack along the soffit, glowing deep in it, wider where the rock is thinnest; and the drips
  const crack = [];
  for (let i = 6; i < N - 6; i++) {
    const t = th[i],
      // (the soffit is the ring's far side from the arc's middle: its radius there, less what a flat between two of the ring's
      //  points cuts off, less a little: the crack's crest a hand's breadth under the face, its body in the rock)
      thick = sec(i, 1.5 * Math.PI)[1] * Math.cos(Math.PI / SEG) - 0.12,
      a = Math.PI * (0.02 + 0.96 * t);
    crack.push([pts[i][0] - Math.cos(a) * thick, pts[i][1] - Math.sin(a) * thick, pts[i][2] + Math.sin(t * 23) * 0.5]);
  }
  g.add(
    sweep(
      crack,
      4,
      (i) => {
        const t = i / (crack.length - 1);
        return [0.16 + 0.22 * Math.sin(Math.PI * t), 0.3];
      },
      [0, 0, 1],
      (i) => {
        const t = i / (crack.length - 1),
          k = 0.4 + 0.6 * Math.sin(Math.PI * t);
        return [FIRE[0] * k, FIRE[1] * k, FIRE[2] * k];
      },
    ),
    [1, 1, 1],
  );
  if (!far)
    for (const [j, L] of [
      [3, 2.2],
      [8, 4.6],
      [12, 1.4],
      [Math.min(crack.length - 2, 15), 3.4],
    ]) {
      const [x, y, z] = crack[j],
        dp = [];
      for (let q = 0; q <= 5; q++) dp.push([x + Math.sin(q * 1.3) * 0.05, y + 0.3 - (q / 5) * L, z]);
      g.add(
        sweep(
          dp,
          5,
          (q) => {
            const r = 0.24 * (1 - q / 6) + 0.05 + (q === 5 ? 0.1 : 0);
            return [r, r];
          },
          [0, 0, 1],
          (q) => {
            const k = 1 - (q / 5) * 0.55;
            return [FIRE[0] * k, FIRE[1] * k, FIRE[2] * k];
          },
        ),
        [1, 1, 1],
      );
    }
}
