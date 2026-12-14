// TREE PARTS FOR JADE RAPIDS (r17, helper "rapids"): the pieces the rebuilt kapok and coconut palm are made of. Written here
// because the ones in world/Props.js (`leaves`, `leafCards`, `tube`) are private to that file; these follow them.
//
// - `bough`: a tapering limb along a path (no ends: it grows out of the trunk and into its leaf).
// - `leafMass`: a mass of leaves, not a ball: an outline broken by tufts, lit as a soft mass (normals out from its middle,
//   tipped up), darker underneath and in its hollows, a speckle of leaf; the `foliage` surface does the rest.
// - `leafCards`: cut-out cards of leaf (`leafcard`) stood in a mass with their outer half out of it, crossed so that one of the
//   pair is never edge-on (Props.js r15/r16).
// - `cardStrip`: a cut-out cell laid along a BENT strip (an arching frond), both faces, the cell running root to tip along it.
//   Each vertex carries `aDecal` itself, so the strip is drawn in the prop's own batch like any decal.
import { BufferAttribute, BufferGeometry, IcosahedronGeometry, OctahedronGeometry, Vector3 } from 'three';
import { fbm3 } from '../../core/math.js';
import { rgb } from '../Geo.js';
import { DECAL } from '../Surface.js';

/** A tube along `pts` ([x, y, z] each), radius r(t), `n` sides, open at both ends. Smooth normals. */
export function boughGeo(pts, r, n = 5) {
  const m = pts.length,
    P = pts.map((p) => new Vector3(p[0], p[1], p[2])),
    pos = [],
    nor = [],
    idx = [],
    T = new Vector3(),
    N = new Vector3(),
    B = new Vector3();
  let prev = null;
  for (let i = 0; i < m; i++) {
    T.copy(P[Math.min(m - 1, i + 1)])
      .sub(P[Math.max(0, i - 1)])
      .normalize();
    if (prev) N.copy(prev).addScaledVector(T, -prev.dot(T)).normalize();
    else N.crossVectors(T, Math.abs(T.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0)).normalize();
    B.crossVectors(T, N);
    prev = N.clone();
    const R = r(i / (m - 1));
    for (let j = 0; j < n; j++) {
      const a = (j / n) * 6.2832,
        cx = Math.cos(a),
        sx = Math.sin(a),
        ox = N.x * cx + B.x * sx,
        oy = N.y * cx + B.y * sx,
        oz = N.z * cx + B.z * sx;
      pos.push(P[i].x + ox * R, P[i].y + oy * R, P[i].z + oz * R);
      nor.push(ox, oy, oz);
    }
  }
  for (let i = 0; i + 1 < m; i++)
    for (let j = 0; j < n; j++) {
      const a = i * n + j,
        b = i * n + ((j + 1) % n);
      idx.push(a, a + n, b, b, a + n, b + n);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  g.setIndex(idx);
  return g;
}
export function bough(s, col, pts, r, n = 5, col2 = null) {
  s.add(boughGeo(pts, r, n), col, 0, 0, 0, 0, 0, 0, 1, 1, 1, col2);
}
/** A quadratic curve a → b → c in `n` lengths. */
export function curve(a, b, c, n = 3) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      u = 1 - t;
    out.push([0, 1, 2].map((k) => u * u * a[k] + 2 * u * t * b[k] + t * t * c[k]));
  }
  return out;
}

/** A mass of leaves at x, y, z, radius r scaled sx, sy, sz; `col` its lit top, `col2` its shaded underside. detail 1: 80
 *  triangles, 0: 20, -1: 8 (far). `flatBelow` squashes the underside (a kapok's crown is flat under, domed over). */
export function leafMass(s, col, col2, x, y, z, r, sx = 1, sy = 1, sz = 1, seed = 0, detail = 1, tuft = 0.35, flatBelow = 0.8) {
  const g = detail < 0 ? new OctahedronGeometry(1, 0).rotateX(0.62).rotateZ(0.55) : new IcosahedronGeometry(1, detail),
    p = g.attributes.position,
    nn = g.attributes.normal,
    A = rgb(col),
    B = rgb(col2),
    cl = new Float32Array(p.count * 3);
  for (let k = 0; k < p.count; k++) {
    const px = p.getX(k),
      py = p.getY(k),
      pz = p.getZ(k);
    const f = fbm3(px * 1.9 + seed, py * 1.9 + seed * 1.3, pz * 1.9 - seed, 2) - 0.5,
      t = fbm3(px * 4.7 - seed * 2.1, py * 4.7 + seed, pz * 4.7 + seed * 0.7, 1),
      tu = Math.max(0, t - 0.5) * tuft * 3,
      d = 1 + f * 0.5 + tu - (py < -0.4 ? 0.12 : 0);
    p.setXYZ(k, px * d * r * sx, py * d * r * sy * (py < 0 ? flatBelow : 1), pz * d * r * sz);
    const ux = px / sx,
      uy = py / sy + 0.35,
      uz = pz / sz,
      l = Math.hypot(ux, uy, uz) || 1;
    nn.setXYZ(k, ux / l, uy / l, uz / l);
    const h = Math.max(0, Math.min(1, 0.42 + 0.45 * py + f * 1.3 + tu * 1.6)),
      sp = 0.84 + 0.28 * fbm3(px * 9 + seed, py * 9, pz * 9 - seed, 1),
      lo = 0.5 + 0.5 * h;
    for (let c = 0; c < 3; c++) cl[k * 3 + c] = (B[c] + (A[c] - B[c]) * h) * lo * sp;
  }
  g.setAttribute('color', new BufferAttribute(cl, 3));
  s.surf('foliage');
  s.add(g, [1, 1, 1], x, y, z, 0, seed * 0.7, 0);
  s.surf(null);
}

/** Leaf cards round a mass: [a, r, y, w, h, tilt, repU, repV] each, from the centre cx, cz (see Props.js `leafCards`). */
export function leafCards(s, col, cx, cz, cards, cross = true, cell = 'leafcard') {
  for (const [a, r, y, w, h, tilt = 0, ra = 1, rb = 1] of cards) {
    const dx = Math.cos(a),
      dz = Math.sin(a),
      up = [dx * Math.sin(tilt), Math.cos(tilt), dz * Math.sin(tilt)],
      L = Math.hypot(dx * 0.75, 0.66, dz * 0.75);
    const faces = cross
      ? [
          [-dz, 0, dx],
          [dz, 0, -dx],
          [dx * Math.cos(tilt), -Math.sin(tilt), dz * Math.cos(tilt)],
          [-dx * Math.cos(tilt), Math.sin(tilt), -dz * Math.cos(tilt)],
        ]
      : [
          [-dz, 0, dx],
          [dz, 0, -dx],
        ];
    for (const n of faces) {
      s.decal(cell, w, h, cx + dx * r, y, cz + dz * r, { n, up, col, rep: [ra, rb], lift: 0 });
      const N = s.n;
      for (let v = N.length - 12; v < N.length; v += 3) {
        N[v] = (dx * 0.75) / L;
        N[v + 1] = 0.66 / L;
        N[v + 2] = (dz * 0.75) / L;
      }
    }
  }
}

/**
 * A cut-out cell laid along a bent strip, both faces. `Q`: the spine ([x, y, z] each, root to tip); `side`: a unit vector
 * across the strip (it is kept square to the spine); `w(t)`: the half width at t; `bend`: how far the two edges droop below
 * the spine, as a share of the half width (a frond's leaflets hang either side of its rib: a shallow roof, never flat);
 * `cell` the decal cell; `col` its tint; `nUp`: the normal given to both faces (a plant is lit as a soft mass, not as a card).
 * The cell runs u along the spine (0 at the root, `rep` at the tip) and v across (0 one edge, 1 the other). 4 triangles a
 * length per face, 8 both.
 */
export function cardStrip(s, Q, side, w, cell, col, { bend = 0.25, nUp = null, rep = 1 } = {}) {
  const L = typeof cell === 'number' ? cell : DECAL[cell];
  if (L === undefined) throw new Error(`[cardStrip] no decal cell '${cell}'`);
  const m = Q.length,
    pos = [],
    nor = [],
    dec = [],
    idx = [],
    S = new Vector3(side[0], side[1], side[2]),
    T = new Vector3(),
    U = new Vector3(),
    D = new Vector3();
  for (let i = 0; i < m; i++) {
    const t = i / (m - 1),
      P = new Vector3(Q[i][0], Q[i][1], Q[i][2]);
    T.set(
      Q[Math.min(m - 1, i + 1)][0] - Q[Math.max(0, i - 1)][0],
      Q[Math.min(m - 1, i + 1)][1] - Q[Math.max(0, i - 1)][1],
      Q[Math.min(m - 1, i + 1)][2] - Q[Math.max(0, i - 1)][2],
    ).normalize();
    const X = S.clone().addScaledVector(T, -S.dot(T)).normalize();
    U.crossVectors(T, X).normalize(); // (the strip's own up: T x X, so the top face's winding below faces it)
    if (U.y < 0) {
      X.negate();
      U.negate();
    }
    const hw = w(t);
    // (three points across: edge, rib, edge; the edges drop by `bend` of the half width)
    for (const k of [-1, 0, 1]) {
      D.copy(P)
        .addScaledVector(X, k * hw)
        .addScaledVector(U, k ? -bend * hw : 0);
      pos.push(D.x, D.y, D.z);
      const n = nUp ? nUp : [U.x, U.y, U.z];
      nor.push(n[0], n[1], n[2]);
      dec.push(t * rep, (k + 1) / 2, L, 0);
    }
  }
  const nv = pos.length / 3;
  // the underside: the same points, normals turned, a hair below so the two never fight
  for (let v = 0; v < nv; v++) {
    pos.push(pos[v * 3], pos[v * 3 + 1] - 0.004, pos[v * 3 + 2]);
    const n = nUp ? [nUp[0], nUp[1], nUp[2]] : [-nor[v * 3], -nor[v * 3 + 1], -nor[v * 3 + 2]];
    nor.push(n[0], n[1], n[2]);
    dec.push(dec[v * 4], 1 - dec[v * 4 + 1], L, 0);
  }
  for (let i = 0; i + 1 < m; i++)
    for (let k = 0; k < 2; k++) {
      const a = i * 3 + k,
        b = a + 1,
        c = a + 3,
        d = a + 4;
      // top face: wound so it faces up (U)
      idx.push(a, c, b, b, c, d);
      idx.push(nv + a, nv + b, nv + c, nv + b, nv + d, nv + c);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('aDecal', new BufferAttribute(new Float32Array(dec), 4));
  g.setIndex(idx);
  s.add(g, col);
}

/**
 * A PALM FROND OF LEAFLETS (r17 W3): the frond's rib on the old frond's curve (out from `o` along `dir`, length L, rising by
 * `rise` and hanging by `droop`), and `n` leaflets each side, each one narrow blade from the rib out to a point, angled toward
 * the tip and hanging more the further out it is: one triangle a leaflet a face, the gaps between them open, so the frond's
 * edge is feathered and the sky shows through it. Both faces (never seen through from below), lit as a soft mass (the normals
 * half way to straight up, so a frond does not go black edge-on to the sun). Colour per vertex: `cRoot` at the rib, `cTip` at
 * the leaflet's point, each leaflet a shade of its own. `fold` (0..1): the leaflets folded down against each other (a dead
 * frond hanging under the crown). 4n triangles.
 */
export function palmFrond(s, o, dir, L, W, rise, droop, n, cRoot, cTip, { fold = 0, seed = 0, tipLen = 1, out = 1, foot = 0.8 } = {}) {
  const pos = [],
    nor = [],
    col = [],
    A = rgb(cRoot),
    B = rgb(cTip),
    at = (t) => [o[0] + dir[0] * L * t * out, o[1] + L * (rise * Math.sin(t * 2.4) - droop * t * t), o[2] + dir[2] * L * t * out],
    side = [-dir[2], 0, dir[0]];
  const push = (p, nn, c) => {
    pos.push(p[0], p[1], p[2]);
    nor.push(nn[0], nn[1], nn[2]);
    col.push(c[0], c[1], c[2]);
  };
  for (let i = 0; i < n; i++) {
    const t0 = 0.08 + (0.9 * i) / n,
      t1 = t0 + (0.9 / n) * foot, // (the leaflet's foot covers `foot` of its share of the rib: a gap at the rib too)
      tm = (t0 + t1) / 2,
      P0 = at(t0),
      P1 = at(t1),
      Pm = at(tm),
      T = [P1[0] - P0[0], P1[1] - P0[1], P1[2] - P0[2]],
      tl = Math.hypot(T[0], T[1], T[2]) || 1,
      len = W * Math.sin(Math.min(1, tm * 1.15) * 2.9) * tipLen + 0.12, // (longest at the middle, short at root and tip)
      hang = 0.25 + tm * 0.9 + fold * 1.6;
    for (const sd of [-1, 1]) {
      const k = 0.88 + 0.24 * Math.abs(Math.sin(i * 12.9898 + sd * 4.1 + seed * 7.3)),
        fw = 0.62 * (1 - fold * 0.7), // (out to the side; folded: close to the rib)
        dx = (T[0] / tl) * 0.55 + side[0] * sd * fw,
        dz = (T[2] / tl) * 0.55 + side[2] * sd * fw,
        dy = (T[1] / tl) * 0.55 - hang * 0.5,
        dl = Math.hypot(dx, dy, dz),
        tip = [Pm[0] + (dx / dl) * len, Pm[1] + (dy / dl) * len, Pm[2] + (dz / dl) * len],
        // the face's normal, half way to up
        ux = P1[0] - P0[0],
        uy = P1[1] - P0[1],
        uz = P1[2] - P0[2],
        vx = tip[0] - P0[0],
        vy = tip[1] - P0[1],
        vz = tip[2] - P0[2];
      let nx = uy * vz - uz * vy,
        ny = uz * vx - ux * vz,
        nz = ux * vy - uy * vx;
      if (ny < 0) {
        nx = -nx;
        ny = -ny;
        nz = -nz;
      }
      const nl = Math.hypot(nx, ny, nz) || 1,
        N = [nx / nl, ny / nl + 1.2, nz / nl],
        ml = Math.hypot(N[0], N[1], N[2]),
        Nn = [N[0] / ml, N[1] / ml, N[2] / ml],
        cr = [A[0] * k, A[1] * k, A[2] * k],
        ct = [B[0] * k, B[1] * k, B[2] * k];
      // both faces: one wound each way
      push(P0, Nn, cr);
      push(tip, Nn, ct);
      push(P1, Nn, cr);
      push(P0, Nn, cr);
      push(P1, Nn, cr);
      push(tip, Nn, ct);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  s.surf('foliage');
  s.add(g, [1, 1, 1]);
  s.surf(null);
}
