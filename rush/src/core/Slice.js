// TIME SLICES. Everything that builds a circuit is a generator, and wherever it could run long it asks "is my time up?" and, if so,
// yields; whoever is driving it (the menu's background preparation, a preview, a loading screen) carries on next frame. This is the
// one clock they all ask. A slice is SLICE milliseconds from when the driver took the build up again (`began`).
//
//   if (spent()) yield;         between two statements: looks at the clock every time.
//   if (spent(SL[7])) yield;    first thing in a loop. Looking at the clock costs about as much as fifty additions, and in a loop
//                               over every vertex of a road that was a third of all the time it took. So each loop that asks has a
//                               count of its own (`const SL = slots(n)` at the top of its file, one for each): it times its turns
//                               and looks at the clock about every tenth of a millisecond: every turn if a turn is slow, every
//                               32nd if it is quick. The count is the loop's for good, not for one pass through it, so a short
//                               loop gone through ten thousand times learns its pace once and keeps it.
//
// tools/auto-yield.mjs puts these in; nobody writes them by hand. No result depends on them: a yield only hands the thread back.
export const SLICE = 1.5;
let until = 0;
/** The driver has just taken a build up again: its slice starts now. */
export function began() {
  until = performance.now() + SLICE;
}
/** `n` loop counts: each is [turns until it next looks at the clock, its stride, when it last looked]. */
export const slots = (n) => Array.from({ length: n }, () => [1, 1, 0]);
/**
 * Is the slice used up? With no argument it looks at the clock; with a loop's own count it looks only when about a tenth of a
 * millisecond has gone by since that loop last looked, going by how long its turns have been taking (time spent outside the loop
 * between two looks counts too, which only makes it look sooner).
 * (When the answer is yes a new slice is counted from here, for a driver that does not say `began`.)
 */
export function spent(s) {
  if (s !== undefined) {
    if (--s[0] > 0) return false;
    const now = performance.now(),
      per = (now - s[2]) / s[1];
    s[2] = now;
    s[0] = s[1] = per > 0.05 ? 1 : per < 0.003125 ? 32 : (0.1 / per) | 0;
    if (now < until) return false;
    until = now + SLICE;
    return true;
  }
  const now = performance.now();
  if (now < until) return false;
  until = now + SLICE;
  return true;
}
