// THE PLANTS A DRIVER PASSES CLOSE (r13, RAP-R2). The helpers' own verdict after round 12: "the plants are low-poly close to the
// road (a 276-triangle fern, a 652-triangle palm): rebuild the near versions of the ones a driver passes within 15 m (fronds with a
// midrib and leaflets, bark rings, a crown that is not a ball), keep far versions cheap". The owner: "basic polygonal shapes are not
// acceptable, things need smaller details ... photo realism not arcade".
//
// These are the CLOSE versions: `fernnear` and `palmnear` in scenery/Monsoon.js. Rapids.js `_closeup` moves every fern and palm
// that stands within 15 m of the road's edge into them (32 ferns, a palm); everything further off stays the old `fern`/`palm`,
// whose near versions are these props' far versions. So they are built on the SAME numbers as the old ones (the same eight or nine
// fronds, the same directions, reach, rise and droop, the same trunk curve), and the swap at 120 m changes the surface, not the
// outline.
//
// A frond here: a rachis (a tapering three-sided rib) along the old frond's curve, and pairs of leaflets along it, each a narrow
// creased blade (a ridge on top, flat underneath: closed, never seen through, never paper thin), angled forward to the tip and
// hanging more the further out they are, shortest at the root and the tip. Each leaflet's own shade (vertex colour), paler at its
// tip; on the older fronds some tips browned.
import { BufferGeometry, BufferAttribute, Vector3 } from 'three';
import { makeRng } from '../../core/math.js';

const _T = new Vector3(),
  _S = new Vector3(),
  _N = new Vector3(),
  _w = new Vector3(),
  _u = new Vector3(),
  UP = new Vector3(0, 1, 0);

/** A list of triangles, each with its own corners (flat shading: a blade's top and underside meet at a sharp edge), with colours. */
class Tris {
  constructor() {
    this.p = [];
    this.c = [];
  }
  tri(A, B, C, ca, cb = ca, cc = ca) {
    this.p.push(A.x, A.y, A.z, B.x, B.y, B.z, C.x, C.y, C.z);
    this.c.push(...ca, ...cb, ...cc);
  }
  geo() {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.c), 3));
    g.computeVertexNormals();
    return g;
  }
}

const shade = (k, r = 1, g = 1, b = 1) => [k * r, k * g, k * b];

/** A tube of `n` sides along points `Q` (Vector3), radius r(t); its colour factor col(t). Ends closed. */
function tube(T, Q, r, n, col) {
  const m = Q.length,
    rings = [];
  let V = new Vector3(0, 1, 0);
  for (let i = 0; i < m; i++) {
    const t = i / (m - 1),
      tg = Q[Math.min(m - 1, i + 1)]
        .clone()
        .sub(Q[Math.max(0, i - 1)])
        .normalize();
    if (Math.abs(V.dot(tg)) > 0.95) V = new Vector3(1, 0, 0);
    V.addScaledVector(tg, -V.dot(tg)).normalize();
    const U = new Vector3().crossVectors(V, tg).normalize(),
      R = r(t),
      ring = [];
    for (let j = 0; j < n; j++) {
      const a = (j / n) * 6.2832;
      ring.push(
        Q[i]
          .clone()
          .addScaledVector(U, Math.cos(a) * R)
          .addScaledVector(V, Math.sin(a) * R),
      );
    }
    rings.push(ring);
  }
  for (let i = 0; i + 1 < m; i++) {
    const c0 = col(i / (m - 1)),
      c1 = col((i + 1) / (m - 1));
    for (let j = 0; j < n; j++) {
      const a = rings[i][j],
        b = rings[i][(j + 1) % n],
        c = rings[i + 1][j],
        d = rings[i + 1][(j + 1) % n];
      T.tri(a, b, c, c0, c0, c1);
      T.tri(b, d, c, c0, c1, c1);
    }
  }
  // the ends: a point a little beyond each, so no hole is ever seen down the tube
  const e0 = Q[0].clone().addScaledVector(Q[0].clone().sub(Q[1]).normalize(), r(0) * 0.5),
    e1 = Q[m - 1].clone().addScaledVector(
      Q[m - 1]
        .clone()
        .sub(Q[m - 2])
        .normalize(),
      r(1) * 0.5 + 0.01,
    );
  for (let j = 0; j < n; j++) {
    T.tri(rings[0][(j + 1) % n], rings[0][j], e0, col(0));
    T.tri(rings[m - 1][j], rings[m - 1][(j + 1) % n], e1, col(1));
  }
}

/**
 * One leaflet: from `B` along unit `a` for `len`, half width `hw`, blade up `u` (unit, across a and w). A ridge along the middle on
 * top, flat underneath, its widest a third of the way out; it bends down along its length by `bend` (fraction of len).
 * Six triangles.
 */
function leaflet(T, B, a, u, len, hw, bend, cBase, cTip) {
  _w.crossVectors(a, u).normalize();
  const mid = B.clone()
      .addScaledVector(a, len * 0.38)
      .addScaledVector(u, -bend * len * 0.25),
    E = B.clone()
      .addScaledVector(a, len)
      .addScaledVector(u, -bend * len),
    L = mid
      .clone()
      .addScaledVector(_w, hw)
      .addScaledVector(u, -hw * 0.25),
    R = mid
      .clone()
      .addScaledVector(_w, -hw)
      .addScaledVector(u, -hw * 0.25),
    C = mid.clone().addScaledVector(u, Math.max(0.012, hw * 0.22)),
    cm = [(cBase[0] + cTip[0]) / 2, (cBase[1] + cTip[1]) / 2, (cBase[2] + cTip[2]) / 2];
  // top: the two halves of the blade either side of the ridge
  T.tri(B, L, C, cBase, cm, cm);
  T.tri(C, L, E, cm, cm, cTip);
  T.tri(B, C, R, cBase, cm, cm);
  T.tri(R, C, E, cm, cm, cTip);
  // underneath: flat, a shade darker
  const d = (c) => [c[0] * 0.8, c[1] * 0.85, c[2] * 0.75];
  T.tri(B, E, L, d(cBase), d(cTip), d(cm));
  T.tri(B, R, E, d(cBase), d(cm), d(cTip));
}

/**
 * A FROND on the same curve as Monsoon.js `frond`: from `o` along `dir` (unit, level) to reach L, rising `rise` and drooping
 * `droop`; leaflets out to W at the widest (the old blade's half width), `pairs` pairs. `hang`: how much the leaflets hang
 * (a coconut's 0.9, a fern's 0.25). `fw`: how far forward they point (rad). `tone`: the frond's own shade; `brown`: share of
 * leaflet tips browned. Returns the rachis points.
 */
export function frondNear(
  T,
  o,
  dir,
  L,
  W,
  rise,
  droop,
  { pairs = 14, hang = 0.3, fw = 0.55, lw = 0.16, tone = 1, brown = 0, rib = 0.05, seed = 1, curl = 0, ribN = 9 } = {},
) {
  const rng = makeRng(seed),
    at = (t) => new Vector3(o[0] + dir[0] * L * t, o[1] + L * (rise * Math.sin(t * 2.4) - droop * t * t), o[2] + dir[2] * L * t),
    N = ribN,
    Q = [];
  for (let i = 0; i <= N; i++) Q.push(at(i / N));
  // the rachis: thick at its foot, a thread at the tip; paler underneath the green
  tube(
    T,
    Q,
    (t) => rib * (1 - t * 0.8) + 0.008,
    3,
    (t) => shade(tone * (0.95 + 0.1 * t), 1.05, 1.0, 0.75),
  );
  for (let k = 0; k < pairs; k++) {
    const t = 0.1 + (0.88 * (k + 0.5)) / pairs,
      P0 = at(t),
      P1 = at(Math.min(1, t + 0.01));
    _T.copy(P1).sub(P0).normalize();
    _S.crossVectors(_T, UP).normalize();
    _N.crossVectors(_S, _T).normalize();
    const env = Math.min(1, t * 3.2) * (1 - t * t * 0.8),
      len = Math.max(0.12, W * 1.05 * env),
      hw = Math.max(0.03, len * lw),
      hg = hang * (0.5 + t);
    for (const side of [1, -1]) {
      const a = new Vector3()
        .addScaledVector(_S, side * Math.cos(fw))
        .addScaledVector(_T, Math.sin(fw))
        .addScaledVector(_N, -hg * 0.6)
        .normalize();
      _u.crossVectors(_T, a).multiplyScalar(side).normalize(); // (the blade's top faces the frond's top)
      if (_u.dot(_N) < 0) _u.negate();
      const j = rng.range(0.9, 1.1) * tone,
        br = rng() < brown * (0.4 + t),
        cB = shade(j * 0.85, 1, 1, 1),
        cT = br ? [1.55 * j, 1.0 * j, 0.42 * j] : shade(j * 1.18, 1.08, 1.06, 0.9);
      leaflet(T, P0.clone().addScaledVector(_S, side * rib * 0.6), a, _u, len, hw, hg * 0.35 + rng() * 0.05, cB, cT);
    }
  }
  return Q;
}

/**
 * THE FERN, close: the old fern's eight fronds (same directions, reach, rise and droop), each a rachis with fourteen pairs of
 * leaflets; two young fronds still unrolling (fiddleheads) in the middle; one old frond lying browned on the ground; the root
 * crown a dark fibrous knob. About 1 400 triangles.
 */
export function fernNear(s, P) {
  s.rock(0.45, 0, 0.1, 0, P.dteak, 1, 0.6, 1, 3, 0, 0.3, P.moss);
  const T = new Tris();
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785 + (i % 2) * 0.3,
      d = [Math.cos(a), 0, Math.sin(a)],
      inner = i % 3 === 0;
    frondNear(T, [d[0] * 0.15, 0.25, d[2] * 0.15], d, inner ? 2.8 : 3.8, 0.95, inner ? 0.75 : 0.42, inner ? 0.3 : 0.42, {
      pairs: inner ? 12 : 15,
      hang: inner ? 0.15 : 0.3,
      fw: 0.62,
      lw: 0.2,
      tone: i % 2 ? 1.1 : 0.92,
      brown: inner ? 0 : 0.12,
      rib: 0.035,
      seed: 31 + i,
    });
  }
  // an old frond lying on the ground, gone brown
  frondNear(T, [0.1, 0.12, -0.1], [Math.cos(2.0), 0, Math.sin(2.0)], 3.3, 0.8, 0.05, 0.08, {
    pairs: 11,
    hang: 0.1,
    fw: 0.5,
    lw: 0.16,
    tone: 1,
    brown: 1,
    rib: 0.03,
    seed: 77,
  });
  s.surf('foliage');
  s.add(T.geo(), P.leaf);
  // the fiddleheads: young fronds rising out of the crown, their tops still rolled into a crook
  const F = new Tris();
  for (const [ang, h] of [
    [0.4, 1.0],
    [3.3, 0.8],
  ]) {
    const Q = [],
      cx = Math.cos(ang) * 0.12,
      cz = Math.sin(ang) * 0.12;
    for (let i = 0; i <= 6; i++) Q.push(new Vector3(cx + Math.cos(ang) * 0.05 * i, 0.25 + (h * i) / 6, cz + Math.sin(ang) * 0.05 * i));
    const top = Q[6];
    for (let i = 1; i <= 9; i++) {
      const th = (i / 9) * 5.2,
        rr = 0.16 * (1 - i / 12);
      Q.push(
        new Vector3(
          top.x + Math.cos(ang) * Math.sin(th) * rr,
          top.y + (1 - Math.cos(th)) * rr * 0.9 - (i > 6 ? 0.04 : 0),
          top.z + Math.sin(ang) * Math.sin(th) * rr,
        ),
      );
    }
    tube(
      F,
      Q,
      (t) => 0.045 * (1 - t * 0.45),
      4,
      (t) => shade(0.8 + t * 0.2, 0.95, 1.0, 0.7),
    );
  }
  s.add(F.geo(), P.lime);
  s.surf(null);
}

/**
 * THE FERN, from 120 m (r15: its far version was the old 276-triangle fern, "a cruder plant in a lighter green", which is why the
 * close ferns were kept near at any distance). The same eight fronds on the same numbers, each the same rachis (in four lengths)
 * with leaflets of the same shades, but six or seven pairs of them, each twice as wide as the near one's: the same green,
 * the same spread and arch, a third of the triangles. The browned frond on the ground and the fiddleheads are left out.
 */
export function fernFar(s, P) {
  s.rock(0.45, 0, 0.1, 0, P.dteak, 1, 0.6, 1, 3, 0, 0.3, P.moss);
  const T = new Tris();
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785 + (i % 2) * 0.3,
      d = [Math.cos(a), 0, Math.sin(a)],
      inner = i % 3 === 0;
    frondNear(T, [d[0] * 0.15, 0.25, d[2] * 0.15], d, inner ? 2.8 : 3.8, 0.95, inner ? 0.75 : 0.42, inner ? 0.3 : 0.42, {
      pairs: inner ? 6 : 7,
      hang: inner ? 0.15 : 0.3,
      fw: 0.62,
      lw: 0.4,
      tone: i % 2 ? 1.1 : 0.92,
      brown: inner ? 0 : 0.12,
      rib: 0.035,
      seed: 31 + i,
      ribN: 4,
    });
  }
  s.surf('foliage');
  s.add(T.geo(), P.leaf);
  s.surf(null);
}

/**
 * THE COCONUT PALM, from 120 m (r15, as the fern above: it was the old palm, lighter and cruder). The same trunk curve and flare in
 * twelve rings of seven sides, in the near one's bark at the shade of its rings; the crown shaft and the nine boots; a few
 * coconuts; the same nine fronds with nine pairs of leaflets each (wider) and the two dead ones hanging. A quarter of the triangles.
 */
export function palmFar(s, P, palmPath) {
  const T = new Tris(),
    path = palmPath(12).map((p) => new Vector3(p[0], p[1] - 0.3, p[2]));
  tube(
    T,
    path,
    (t) => 0.42 - t * 0.15 + Math.max(0, 0.12 - t) * 3.2,
    7,
    (t) => shade(0.9 * (0.88 + 0.22 * t), 1, 0.98, 0.94),
  );
  s.surf('plaster');
  s.add(T.geo(), PALMBARK2);
  const top = new Vector3(4.4, 14.0, 0);
  const C = new Tris();
  tube(
    C,
    [new Vector3(top.x - 0.05, top.y - 1.4, 0), new Vector3(top.x, top.y - 0.6, 0), new Vector3(top.x, top.y + 0.3, 0)],
    (t) => 0.36 - t * 0.08,
    6,
    (t) => shade(0.9 + 0.2 * t),
  );
  s.surf('foliage');
  s.add(C.geo(), 0x6b7a3a);
  const B = new Tris();
  for (let i = 0; i < 9; i++) {
    const a = i * 0.698 + 0.3,
      ca = Math.cos(a),
      sa = Math.sin(a),
      y = top.y - 1.2 + (i % 3) * 0.3,
      p0 = new Vector3(top.x + ca * 0.32, y, sa * 0.32),
      p1 = new Vector3(top.x + ca * 0.55, y + 0.75, sa * 0.55),
      sd = new Vector3(-sa, 0, ca),
      o = new Vector3(ca, 0.1, sa).normalize(),
      cb = shade(0.85 + (i % 2) * 0.25, 1.05, 0.95, 0.8),
      A1 = p0.clone().addScaledVector(sd, 0.26),
      A2 = p0.clone().addScaledVector(sd, -0.26),
      A3 = p1.clone().addScaledVector(sd, 0.1),
      A4 = p1.clone().addScaledVector(sd, -0.1),
      Ai = p0.clone().addScaledVector(o, -0.1),
      Ao = p1.clone().addScaledVector(o, 0.08);
    B.tri(A1, A3, Ao, cb);
    B.tri(A1, Ao, A2, cb);
    B.tri(A2, Ao, A4, cb);
    B.tri(A3, A4, Ao, cb);
    B.tri(A1, A2, Ai, cb);
    B.tri(A3, A1, Ai, cb);
    B.tri(A2, A4, Ai, cb);
    B.tri(A4, A3, Ai, cb);
  }
  s.add(B.geo(), 0x5a4a30);
  s.surf('paint');
  for (let i = 0; i < 12; i += 3) {
    const a = i * 0.52 + 0.15,
      r = 0.38 + (i % 3) * 0.08,
      y = top.y - 0.35 - (i % 4) * 0.16;
    s.add(sphereLite(0.24), i % 2 ? 0x6a7a2a : 0x7a6a2a, top.x + Math.cos(a) * r, y, Math.sin(a) * r, 0, a, 0.3, 1, 1.15, 1);
  }
  const Fr = new Tris();
  for (let i = 0; i < 9; i++) {
    const a = i * 0.698 + (i % 2) * 0.2,
      d = [Math.cos(a), 0, Math.sin(a)];
    frondNear(Fr, [top.x + d[0] * 0.3, top.y + 0.35, d[2] * 0.3], d, 6.8 - (i % 3) * 0.6, 1.25, 0.32 + (i % 3) * 0.14, 0.42 + (i % 2) * 0.12, {
      pairs: 9,
      hang: 0.8,
      fw: 0.42,
      lw: 0.3,
      tone: i % 3 ? 1.05 : 0.85,
      brown: i % 3 === 2 ? 0.15 : 0.04,
      rib: 0.07,
      seed: 50 + i,
      ribN: 5,
    });
  }
  for (const [a, L] of [
    [2.6, 4.2],
    [4.3, 3.6],
  ]) {
    const d = [Math.cos(a), 0, Math.sin(a)];
    frondNear(Fr, [top.x + d[0] * 0.35, top.y - 0.9, d[2] * 0.35], d, L, 0.9, -0.15, 1.6, {
      pairs: 5,
      hang: 1.1,
      fw: 0.3,
      lw: 0.16,
      tone: 0.8,
      brown: 1,
      rib: 0.06,
      seed: 90 + L,
      ribN: 4,
    });
  }
  s.surf('foliage');
  s.add(Fr.geo(), P.leaf);
  s.surf(null);
}

const PALMBARK = 0x54473a,
  PALMBARK2 = 0x7d7262;

/**
 * THE COCONUT PALM, close: the old palm's trunk curve and its nine fronds' directions, reach, rise and droop. The trunk ringed
 * with the scars of fallen fronds every 30 cm (each a lip of bark proud of the grooves either side, a darker line in the
 * groove), greyer and smoother low down; the green crown shaft; the boots of nine old frond bases clasping it; a hand of a dozen
 * coconuts in two shades; nine fronds each a rachis with twenty-six pairs of long hanging leaflets; two dead fronds hanging
 * brown against the trunk. About 5 000 triangles (one stands within 15 m of the road).
 */
export function palmNear(s, P, palmPath) {
  const T = new Tris(),
    path = palmPath(48).map((p) => new Vector3(p[0], p[1] - 0.3, p[2]));
  // the trunk: rings of scars. Radius as the old palm's (`ring` in Monsoon.js), a lip at every ring
  tube(
    T,
    path,
    (t) => {
      const base = 0.42 - t * 0.15 + Math.max(0, 0.12 - t) * 3.2,
        k = (t * 48) % 1;
      return base * (k < 0.25 ? 1.05 : k < 0.5 ? 0.97 : 1.0);
    },
    10,
    (t) => {
      const k = (t * 48) % 1,
        groove = k > 0.25 && k < 0.5;
      return shade((groove ? 0.62 : 1.0) * (0.88 + 0.22 * t), 1, 0.98, 0.94);
    },
  );
  s.surf('plaster');
  s.add(T.geo(), PALMBARK2);
  const top = new Vector3(4.4, 14.0, 0);
  // the crown shaft and the boots of old fronds round it
  const C = new Tris();
  tube(
    C,
    [new Vector3(top.x - 0.05, top.y - 1.4, 0), new Vector3(top.x, top.y - 0.6, 0), new Vector3(top.x, top.y + 0.3, 0)],
    (t) => 0.36 - t * 0.08,
    9,
    (t) => shade(0.9 + 0.2 * t),
  );
  s.surf('foliage');
  s.add(C.geo(), 0x6b7a3a);
  const B = new Tris();
  for (let i = 0; i < 9; i++) {
    const a = i * 0.698 + 0.3,
      ca = Math.cos(a),
      sa = Math.sin(a),
      y = top.y - 1.2 + (i % 3) * 0.3;
    // a boot: a wedge of old frond base, wide where it clasps, narrowing up and out
    const p0 = new Vector3(top.x + ca * 0.32, y, sa * 0.32),
      p1 = new Vector3(top.x + ca * 0.55, y + 0.75, sa * 0.55),
      sd = new Vector3(-sa, 0, ca),
      o = new Vector3(ca, 0.1, sa).normalize(),
      cb = shade(0.85 + (i % 2) * 0.25, 1.05, 0.95, 0.8);
    const A1 = p0.clone().addScaledVector(sd, 0.26),
      A2 = p0.clone().addScaledVector(sd, -0.26),
      A3 = p1.clone().addScaledVector(sd, 0.1),
      A4 = p1.clone().addScaledVector(sd, -0.1),
      Ai = p0.clone().addScaledVector(o, -0.1),
      Ao = p1.clone().addScaledVector(o, 0.08);
    B.tri(A1, A3, Ao, cb);
    B.tri(A1, Ao, A2, cb);
    B.tri(A2, Ao, A4, cb);
    B.tri(A3, A4, Ao, cb);
    B.tri(A1, A2, Ai, cb);
    B.tri(A3, A1, Ai, cb);
    B.tri(A2, A4, Ai, cb);
    B.tri(A4, A3, Ai, cb);
  }
  s.add(B.geo(), 0x5a4a30);
  s.surf('paint');
  // a hand of coconuts under the crown, on their stalk
  const rng = makeRng(5);
  for (let i = 0; i < 12; i++) {
    const a = i * 0.52 + rng() * 0.3,
      r = 0.38 + (i % 3) * 0.08,
      y = top.y - 0.35 - (i % 4) * 0.16;
    s.add(sphereLite(0.2), i % 3 ? 0x6a7a2a : 0x7a6a2a, top.x + Math.cos(a) * r, y, Math.sin(a) * r, 0, a, 0.3, 1, 1.15, 1);
  }
  // the fronds
  const Fr = new Tris();
  for (let i = 0; i < 9; i++) {
    const a = i * 0.698 + (i % 2) * 0.2,
      d = [Math.cos(a), 0, Math.sin(a)];
    frondNear(Fr, [top.x + d[0] * 0.3, top.y + 0.35, d[2] * 0.3], d, 6.8 - (i % 3) * 0.6, 1.25, 0.32 + (i % 3) * 0.14, 0.42 + (i % 2) * 0.12, {
      pairs: 26,
      hang: 0.8,
      fw: 0.42,
      lw: 0.12,
      tone: i % 3 ? 1.05 : 0.85,
      brown: i % 3 === 2 ? 0.15 : 0.04,
      rib: 0.07,
      seed: 50 + i,
    });
  }
  // two dead fronds hanging down against the trunk
  for (const [a, L] of [
    [2.6, 4.2],
    [4.3, 3.6],
  ]) {
    const d = [Math.cos(a), 0, Math.sin(a)];
    frondNear(Fr, [top.x + d[0] * 0.35, top.y - 0.9, d[2] * 0.35], d, L, 0.9, -0.15, 1.6, {
      pairs: 12,
      hang: 1.1,
      fw: 0.3,
      lw: 0.07,
      tone: 0.8,
      brown: 1,
      rib: 0.06,
      seed: 90 + L,
    });
  }
  s.surf('foliage');
  s.add(Fr.geo(), P.leaf);
  s.surf(null);
}

/** A low sphere (8 x 5) for a coconut. */
function sphereLite(r) {
  const T = new Tris(),
    n = 8,
    m = 5,
    pt = (i, j) => {
      const th = (j / m) * Math.PI,
        ph = (i / n) * 6.2832;
      return new Vector3(Math.sin(th) * Math.cos(ph) * r, Math.cos(th) * r, Math.sin(th) * Math.sin(ph) * r);
    };
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const a = pt(i, j),
        b = pt(i + 1, j),
        c = pt(i, j + 1),
        d = pt(i + 1, j + 1);
      if (j > 0) T.tri(a, b, c, [1, 1, 1]);
      if (j < m - 1) T.tri(b, d, c, [1, 1, 1]);
    }
  const g = T.geo();
  return g;
}

/**
 * A TUFT OF GRASS for the turf near the road (r13, the last helper's own verdict on the turf skin: "smooth with nothing on it close
 * up"). Eight blades from one root, each a narrow blade folded along its middle (a V: never a flat card, never seen through edge
 * on), leaning out and bending over by its own amount, dark at the root and paler to the tip; two of them dry and straw coloured.
 * 128 triangles; drawn only within 140 m (Monsoon.js `tuft`).
 */
export function tuft(s, P) {
  const T = new Tris(),
    rng = makeRng(17);
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785 + rng() * 0.4,
      r0 = rng() * 0.12,
      h = rng.range(0.45, 0.95),
      lean = rng.range(0.15, 0.55),
      w = rng.range(0.025, 0.045),
      dry = i % 4 === 3,
      ca = Math.cos(a),
      sa = Math.sin(a),
      side = new Vector3(-sa, 0, ca),
      pts = [];
    for (let k = 0; k <= 2; k++) {
      const t = k / 2;
      pts.push(new Vector3(ca * (r0 + lean * h * t * t), h * (t - lean * 0.35 * t * t * t), sa * (r0 + lean * h * t * t)));
    }
    for (let k = 0; k < 2; k++) {
      const t0 = k / 2,
        t1 = (k + 1) / 2,
        w0 = w * (1 - t0 * 0.7),
        w1 = k === 1 ? 0.002 : w * (1 - t1 * 0.7),
        c0 = dry ? [1.6, 1.25, 0.55].map((v) => v * (0.7 + 0.3 * t0)) : shade(0.6 + 0.6 * t0, 1, 1.05, 0.85),
        c1 = dry ? [1.6, 1.25, 0.55].map((v) => v * (0.7 + 0.3 * t1)) : shade(0.6 + 0.6 * t1, 1, 1.05, 0.85),
        A = pts[k],
        B = pts[k + 1],
        fold = new Vector3(ca, 0.3, sa).multiplyScalar(-0.012), // (the fold of the V, a little back from its edges)
        Al = A.clone().addScaledVector(side, w0),
        Ar = A.clone().addScaledVector(side, -w0),
        Bl = B.clone().addScaledVector(side, w1),
        Br = B.clone().addScaledVector(side, -w1),
        Am = A.clone().add(fold),
        Bm = B.clone().add(fold);
      // front (outward) faces of the two halves, and the backs: a blade has two sides
      T.tri(Al, Am, Bl, c0, c0, c1);
      T.tri(Am, Bm, Bl, c0, c1, c1);
      T.tri(Am, Ar, Bm, c0, c0, c1);
      T.tri(Ar, Br, Bm, c0, c1, c1);
      T.tri(Al, Bl, Am, c0, c1, c0);
      T.tri(Am, Bl, Bm, c0, c1, c1);
      T.tri(Am, Bm, Ar, c0, c1, c0);
      T.tri(Ar, Bm, Br, c0, c1, c1);
    }
  }
  s.surf('foliage');
  s.add(T.geo(), P.moss);
  s.surf(null);
}

/**
 * THE TUFT AS CARDS (r14, JOB 1: "decals and textures to keep our models performance good"). The same clump, a metre across and
 * 0.9 m tall, drawn as three upright cards crossed through the root at sixty degrees, each a `grasstuft` decal on both sides (the
 * decal is one-sided): 12 triangles for the blade model's 128. A tuft is never nearer than about thirty metres from the seat
 * (hillskin lays them from the cleared edge out), where it is twenty pixels high. Its foot is a few centimetres in the ground.
 */
export function tuftCards(s, P) {
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 3 + 0.2,
      nx = Math.sin(a),
      nz = Math.cos(a);
    for (const k of [-1, 1]) s.decal('grasstuft', 1.0, 0.9, 0, 0.42, 0, { n: [k * nx, 0, k * nz], col: P.moss, lift: 0.01 });
  }
}
