// Shared pieces for the Crossroads circuits: the wider road, and a few shapes that turn up on all four.
export const W = 13; // half-width of the ordinary road (the first cup's is 9)
export const NARROW = 10.5; // where the road has to fit through something: loops, twists, walls
/** An S out to one side and back on to the same line: the road carries on 4·R·sin(θ) further along. */
export function chicane(b, theta, R, side = 1, o = {}) {
  b.turn(side * theta, R, { bank: 26, magnet: true, ...o });
  b.turn(-2 * side * theta, R, { bank: 30, magnet: true, ...o });
  b.turn(side * theta, R, { bank: 26, magnet: true, ...o });
  return b;
}

/**
 * Strips in a full pipe go on the walls and the roof, never the floor: a car has to ride up for them.
 * `angles` are degrees round from the floor (±180 is the roof); they are laid evenly along the last `len` metres.
 */
export function pipePads(b, len, r, angles, padLen = 34) {
  const step = (len - padLen - 30) / Math.max(1, angles.length - 1);
  angles.forEach((deg, k) => {
    const a = ((deg * Math.PI) / 180) * r;
    b.pad(-(len - 30) + k * step, padLen, a - 5, a + 5);
  });
  return b;
}
/** A long straight is not left bare: a run of strips stepping across it (only if it is long enough to be worth it). */
export function dress(b, len, o = {}) {
  if (len < 170) return b;
  const n = Math.max(2, Math.min(6, Math.floor(len / 85))),
    gap = (len - 60) / n - 30,
    P = [0.8, 0, -0.8, 0, 0.8, 0];
  return b.lanes(
    len - 30,
    P.slice(0, n).map((f) => f * (o.flip ? -1 : 1)),
    30,
    gap,
  );
}
