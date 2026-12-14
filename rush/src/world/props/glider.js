// THE GLIDERS CIRCLING IN THE UPDRAFT (props `glider` and `gliderwing`, flown by `_flyer` in scenery/Narrows.js, nine of them
// over The Updraft).
//
// The fault (deeps G21 / the round-12 helpers' R5, traced by the coordinator's helpers by hiding parts of the scene): the
// "orange squares in the air after the big ramp" (s 11080-11300) were these: a 5 m box of a body with a ball on it, and each
// wing a flat orange board 8 m by 4.4 with a teal square at its end. Seen from the ramp's flight against the sky they read as
// orange rectangles.
//
// What they are now: sailplanes, built light, as people who fly on the hot air of a fire planet would build them. A slim pod of
// a fuselage tapering into a tail boom, a canopy over the pilot (helmet, shoulders), a fin with its rudder and a tailplane; the
// wing (one per side, `gliderwing`, authored for the right and mirrored by the flyer, hinged at the root) long, narrow and
// tapered, an airfoil in section with a little sweep and dihedral, its fabric pale with the ribs showing through it as darker
// lines, a coloured leading edge and tip, an aileron line, a strut from the fuselage's belly to a third of the span and a
// wire to the tip from the kingpost; a small lamp at each wing tip and a red one on the fin. They bank as they circle
// (Narrows.js gives the roll), and the flyer flexes the wings a little.
// Frame: the body along Z, its nose at +Z, the wing root (the hinge) at x = 0.2, y = 0.2; the wing reaches out along +X.
import {
  BufferGeometry,
  Float32BufferAttribute,
  BoxGeometry,
  CylinderGeometry,
  SphereGeometry,
  LatheGeometry,
  Vector2,
  Matrix4,
  Vector3,
  Quaternion,
  Euler,
} from 'three';

const FAB = [0.86, 0.78, 0.62], // (doped fabric, pale)
  RIB = [0.5, 0.36, 0.26],
  EDGE = [0.85, 0.32, 0.12], // (the leading edge and tips: the town's orange)
  TIP = [0.12, 0.6, 0.58], // (teal, as before)
  BODY = [0.78, 0.72, 0.64],
  DARK = [0.12, 0.1, 0.12],
  GLASS = [0.08, 0.1, 0.14];

function rod(s, col, a, b, r, seg = 5) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    dz = b[2] - a[2],
    l = Math.hypot(dx, dy, dz);
  const g = new CylinderGeometry(r, r, l, seg, 1, true);
  g.rotateX(Math.acos(Math.max(-1, Math.min(1, dy / l))));
  g.rotateY(Math.atan2(dx, dz));
  s.add(g, col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
}

/** A lofted airfoil from x0 to x1: chord, leading edge z, height y and thickness as functions of the span fraction. */
function airfoil(x0, x1, n, at) {
  const sec = [
    [0, 0],
    [0.08, 0.045],
    [0.3, 0.07],
    [0.65, 0.04],
    [1, 0],
    [0.65, -0.012],
    [0.3, -0.02],
    [0.08, -0.018],
  ];
  const P = [],
    I = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      x = x0 + (x1 - x0) * t,
      { c, z, y } = at(t);
    for (const [u, v] of sec) P.push(x, y + v * c, z - u * c);
  }
  const m = sec.length;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const a = i * m + j,
        b = i * m + ((j + 1) % m),
        c = a + m,
        d = b + m;
      I.push(a, b, c, b, d, c);
    }
  // the root and the tip closed
  for (const i of [0, n]) for (let j = 1; j < m - 1; j++) i ? I.push(i * m, i * m + j + 1, i * m + j) : I.push(0, j, j + 1);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(P, 3));
  g.setIndex(I);
  const ng = g.toNonIndexed();
  ng.computeVertexNormals();
  return ng;
}

const SPAN = 9.4,
  wingAt = (t) => ({ c: 1.75 - 1.05 * t, z: 0.75 - t * 0.55, y: 0.2 + t * 0.55 });

export function glider(s, g) {
  // the pod: a lathe round Z, fat at the cockpit, drawn out into the boom
  const prof = [
    [0.02, 0],
    [0.28, 0.25],
    [0.42, 0.7],
    [0.46, 1.3],
    [0.42, 2.0],
    [0.3, 2.7],
    [0.17, 3.5],
    [0.12, 4.6],
    [0.1, 5.8],
    [0.02, 6.0],
  ].map(([r, z]) => new Vector2(r, z));
  const pod = new LatheGeometry(prof, 10);
  pod.rotateX(-Math.PI / 2); // (its axis along -Z from the nose)
  s.surf('paint');
  s.add(pod, BODY, 0, 0, 2.6);
  // the canopy over the cockpit, and the pilot under it
  s.add(new SphereGeometry(0.4, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), GLASS, 0, 0.18, 1.35, 0, 0, 0, 0.85, 0.85, 2.2);
  s.add(new SphereGeometry(0.17, 8, 6), [0.25, 0.2, 0.22], 0, 0.42, 1.15); // (the helmet)
  s.add(new BoxGeometry(0.42, 0.22, 0.3), [0.55, 0.3, 0.2], 0, 0.22, 1.05); // (the shoulders)
  // the kingpost over the wing root and the belly strut fittings
  s.add(new BoxGeometry(0.08, 0.5, 0.12), DARK, 0, 0.55, 0.45);
  s.add(new BoxGeometry(0.5, 0.08, 0.2), DARK, 0, -0.38, 0.6);
  // the fin with its rudder (a line where it hinges), the tailplane
  s.add(new BoxGeometry(0.05, 1.3, 0.9), BODY, 0, 0.7, -3.0, -0.35, 0, 0);
  s.add(new BoxGeometry(0.06, 1.1, 0.35), EDGE, 0, 0.62, -3.45, -0.3, 0, 0);
  s.add(new BoxGeometry(2.6, 0.05, 0.62), BODY, 0, 0.05, -3.15);
  s.add(new BoxGeometry(2.62, 0.06, 0.18), EDGE, 0, 0.05, -3.5);
  // a skid under it
  s.add(new BoxGeometry(0.1, 0.08, 1.4), DARK, 0, -0.44, 1.5);
  s.surf(null);
  g.add(new SphereGeometry(0.07, 6, 4), [3.6, 0.3, 0.12], 0, 1.35, -3.25); // (the red lamp on the fin)
}

export function gliderwing(s, g) {
  // the wing: its fabric, pale, an airfoil lofted root to tip
  s.surf('cloth');
  s.add(airfoil(0, SPAN, 8, wingAt), FAB);
  // the ribs showing through it, top and bottom: darker lines across the chord, a hair proud
  for (let i = 1; i < 16; i++) {
    const t = i / 16,
      { c, z, y } = wingAt(t);
    s.add(new BoxGeometry(0.035, 0.02, c * 0.86), RIB, t * SPAN, y + c * 0.05, z - c * 0.47);
    s.add(new BoxGeometry(0.035, 0.015, c * 0.8), RIB, t * SPAN, y - c * 0.025, z - c * 0.46);
  }
  // the leading edge in colour, the tip in teal, the aileron's hinge line
  for (let i = 0; i < 8; i++) {
    const t0 = i / 8,
      t1 = (i + 1) / 8,
      a = wingAt(t0),
      b = wingAt(t1);
    rod(s, EDGE, [t0 * SPAN, a.y + a.c * 0.02, a.z - a.c * 0.05], [t1 * SPAN, b.y + b.c * 0.02, b.z - b.c * 0.05], 0.05 + 0.03 * (1 - t0));
    if (i >= 4) rod(s, RIB, [t0 * SPAN, a.y + a.c * 0.03, a.z - a.c * 0.7], [t1 * SPAN, b.y + b.c * 0.03, b.z - b.c * 0.7], 0.022);
  }
  const tp = wingAt(1);
  s.add(new BoxGeometry(0.5, 0.1, tp.c * 1.02), TIP, SPAN - 0.2, tp.y + 0.01, tp.z - tp.c * 0.5);
  // the strut from the belly to a third of the span, and the wire from the kingpost to the tip (both on the wing: they flex with it)
  const st = wingAt(0.34);
  s.surf('metal');
  rod(s, DARK, [0.05, -0.58, 0.4], [0.34 * SPAN, st.y - 0.02, st.z - st.c * 0.35], 0.045);
  rod(s, DARK, [0.0, 0.55, 0.25], [0.8 * SPAN, wingAt(0.8).y + 0.05, wingAt(0.8).z - wingAt(0.8).c * 0.4], 0.012, 4);
  s.surf(null);
  g.add(new SphereGeometry(0.09, 6, 4), [3.6, 2.6, 1.4], SPAN + 0.02, tp.y, tp.z - tp.c * 0.3); // (the tip lamp)
}

/**
 * (round 15, FEWER DRAWS: the nine gliders were each a body and two wings, each with its glow: six draws a glider, 54 a frame
 *  wherever the Updraft is in view, the town included.) THE WHOLE GLIDER IN ONE: the body and both wings, each wing where its
 *  hinge holds it (x = +-0.2, y = 0.2; the left one the right one mirrored), so that all nine are one instanced batch (Narrows.js
 *  `_gliderFleet`): two draws for the lot. The wings' flex (two degrees either way, a glider 300 m up) is the one thing left out.
 */
export function gliderset(s, g) {
  glider(s, g);
  for (const k of [1, -1]) {
    // (each wing part as the flyer had it: in the wing's own frame, then hinged and mirrored)
    const side = (G) => ({
      surf: (n) => (G.surf(n), side(G)),
      add: (geo, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, col2 = null) => {
        geo.applyMatrix4(new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), new Vector3(sx, sy, sz)));
        G.add(geo, col, 0.2 * k, 0.2, 0, 0, 0, 0, k, 1, 1, col2);
        return side(G);
      },
    });
    gliderwing(side(s), side(g));
  }
}
