// A point on a road's cross-section. On its own so that anything can use it without the road's drawing code (the worker threads do).
/** Position (and optionally normal) of a point on the cross-section of sample i. */
export function sectionPoint(track, i, a, o, out, nOut) {
  const c = i * 3,
    P = track.pos,
    R = track.rgt,
    N = track.nrm;
  const kc = track.kc[i];
  if (kc > 1e-4) {
    const rc = 1 / kc,
      ph = a * kc,
      s = Math.sin(ph),
      co = Math.cos(ph);
    const k1 = (rc - o) * s,
      k2 = rc - (rc - o) * co;
    out.set(P[c] + R[c] * k1 + N[c] * k2, P[c + 1] + R[c + 1] * k1 + N[c + 1] * k2, P[c + 2] + R[c + 2] * k1 + N[c + 2] * k2);
    if (nOut) nOut.set(-R[c] * s + N[c] * co, -R[c + 1] * s + N[c + 1] * co, -R[c + 2] * s + N[c + 2] * co);
  } else {
    out.set(P[c] + R[c] * a + N[c] * o, P[c + 1] + R[c + 1] * a + N[c + 1] * o, P[c + 2] + R[c + 2] * a + N[c + 2] * o);
    if (nOut) nOut.set(N[c], N[c + 1], N[c + 2]);
  }
  return out;
}
