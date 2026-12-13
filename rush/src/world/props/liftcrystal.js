// THE LIFT CRYSTALS OF A FLOATING ISLAND (Solstice `floatrock`, Props.js). What holds the island up, so it must read as that from
// the road, near and far. Replaces five six-sided violet sleeves buried inside the rock with a few prisms of light poking a metre
// or two out of the point (NEXT.md: the floating islands' "thrusters" are below the bar). The owner's bar: "basic polygonal
// shapes are not acceptable, things need smaller details … we want subtle lighting integrated into designs when suitable".
//
// Now: a SOCKET where each crystal leaves the rock (a dark glassy collar standing out of the rock face, a bevelled lip and an
// inner wall, its throat full of light), the crystal itself (a faceted prism and its termination, the light deepest where it
// leaves the rock and brightest at the point), a ring of smaller crystals broken out of the rock round it and splinters of the
// rock they broke, and SEAMS OF LIGHT running up the rock from each socket along the creases of the lowest bed. One at the point
// (the largest) and four round the lowest bed.
//
// Every place is taken from the island's own rings (`rings`: pillarGeo's ring points, the island's lowest two first), so the
// sockets sit on the faces and the seams lie on them (3 cm proud, on each face's own plane), whatever the seed did to the rock.
// The far version (`far`) is built from the same rings: the same collars and lips (no inner wall, no splinters); the crystals and
// the seams are glow, drawn from the near version at every distance, so they need rock under them that is the same rock near
// and far: the island keeps its ten sides far too.
import { BufferAttribute, BufferGeometry, ConeGeometry, CylinderGeometry, Quaternion, Vector3 } from 'three';
import { rgb } from '../Geo.js';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  addv = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm = (a) => mul(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1)),
  lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  triN = (A, B, C) => norm(cross(sub(B, A), sub(C, A)));

/** Triangles → a flat-shaded geometry; each triangle turned to face `out(tri)` (a direction), so none is lit from behind. */
function flatGeo(tris) {
  const pos = [],
    nor = [],
    col = [];
  for (const [A, B, C, out, cA, cB, cC] of tris) {
    let n = triN(A, B, C),
      P = [A, B, C],
      Q = [cA, cB || cA, cC || cA];
    if (dot(n, out) < 0) {
      P = [A, C, B];
      Q = [Q[0], Q[2], Q[1]];
      n = mul(n, -1);
    }
    for (let k = 0; k < 3; k++) {
      pos.push(...P[k]);
      nor.push(...n);
      col.push(...Q[k]);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  return g;
}

/** A frame round the axis `d`: two directions square to it. */
function frame(d) {
  const ref = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0],
    e1 = norm(cross(d, ref));
  return [e1, cross(d, e1)];
}

const WHITE = [1, 1, 1];

/**
 * The lift crystals. `s` solid, `g` glow (null for the far version), `rings` the island's ring points (lowest first), `y0` where
 * the rings' y = 0 is in the prop, `col` { sheath, lip, rock }.
 */
export function liftCrystals(s, g, far, rings, y0, col) {
  const R0 = rings[0].map((p) => [p[0], p[1] + y0, p[2]]),
    R1 = rings[1].map((p) => [p[0], p[1] + y0, p[2]]),
    R2 = rings[2] ? rings[2].map((p) => [p[0], p[1] + y0, p[2]]) : null,
    n = R0.length,
    at = (R, j) => R[((j % n) + n) % n];

  // ---- a socket: collar, lip, inner wall (solid), its throat of light (glow); `S` where the axis meets the rock, `d` out along the
  //      axis, `rc` the collar's radius, `bury` how far the collar runs back into the rock, `out` how far it stands out along `d`
  const socket = (S, d, rc, bury, out) => {
    const [e1, e2] = frame(d),
      ring = (t, r) => {
        const pts = [];
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          pts.push(addv(addv(S, mul(d, t)), addv(mul(e1, Math.cos(a) * r), mul(e2, Math.sin(a) * r))));
        }
        return pts;
      },
      band = (Ra, Rb, outFn, c) => {
        const tris = [];
        for (let k = 0; k < 6; k++) {
          const a = Ra[k],
            b = Ra[(k + 1) % 6],
            c2 = Rb[(k + 1) % 6],
            dd = Rb[k],
            o = outFn(lerp(lerp(a, b, 0.5), lerp(dd, c2, 0.5), 0.5));
          tris.push([a, b, c2, o, c], [a, c2, dd, o, c]);
        }
        return tris;
      },
      radialOut = (p) => {
        const v = sub(p, S);
        return norm(sub(v, mul(d, dot(v, d))));
      },
      lipIn = rc * 0.8,
      body0 = ring(-bury, rc * 1.08),
      body1 = ring(out, rc),
      lip1 = ring(out + 0.14, lipIn),
      wall1 = ring(out + 0.02, lipIn);
    const sol = [
      ...band(body0, body1, radialOut, rgb(col.sheath)),
      // (the lip faces out along the axis and away from it: its normal leans out of the collar)
      ...band(body1, lip1, (p) => norm(addv(radialOut(p), mul(d, 0.8))), rgb(col.lip)),
    ];
    if (!far)
      sol.push(
        // (the inner wall of the throat, facing in, so the open end of the collar is never seen through)
        ...band(lip1, wall1, (p) => mul(radialOut(p), -1), rgb(col.sheath)),
      );
    s.add(flatGeo(sol.map((t) => [t[0], t[1], t[2], t[3], t[4]])), WHITE);
    if (g) {
      // the throat: light from deep in the socket, from the inner wall to inside the crystal
      const T0 = ring(out + 0.02, lipIn),
        T1 = ring(out + 0.02, rc * 0.45),
        tris = [];
      for (let k = 0; k < 6; k++)
        tris.push(
          [T0[k], T0[(k + 1) % 6], T1[(k + 1) % 6], d, [0.35, 1.5, 2.1], [0.35, 1.5, 2.1], [1.0, 2.6, 3.2]],
          [T0[k], T1[(k + 1) % 6], T1[k], d, [0.35, 1.5, 2.1], [1.0, 2.6, 3.2], [1.0, 2.6, 3.2]],
        );
      g.add(flatGeo(tris), WHITE);
    }
  };

  // ---- a crystal: a six-sided prism narrowing a little to its termination, open where it is in the rock or under its point
  //      (nothing unseen is drawn); `from` its root, `dir` out, `len`, `wd` its width at the root
  const crystal = (from, dir, len, wd, bright = 1) => {
    if (!g) return;
    const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(...dir)),
      b = new CylinderGeometry(wd * 0.82, wd, len * 0.78, 6, 1, true).toNonIndexed(),
      t = new ConeGeometry(wd * 0.82, len * 0.22, 6, 1, true).toNonIndexed();
    b.computeVertexNormals();
    t.computeVertexNormals();
    b.applyQuaternion(q);
    t.applyQuaternion(q);
    const P0 = (k) => addv(from, mul(dir, k)),
      k = bright;
    g.add(b, [0.25 * k, 1.5 * k, 2.0 * k], ...P0(len * 0.39), 0, 0, 0, 1, 1, 1, [0.12 * k, 0.8 * k, 1.15 * k]);
    g.add(t, [1.3 * k, 3.2 * k, 3.8 * k], ...P0(len * 0.78 + len * 0.11), 0, 0, 0, 1, 1, 1, [0.4 * k, 2.2 * k, 2.9 * k]);
  };

  // ---- a seam of light lying along an edge P→Q of the rock, on the two faces that meet at it (each face given by its third
  //      corner), `w0`/`w1` its half-width at P and Q, its light `c0` at P fading to `c1` at Q
  const seam = (P, Q, X1, X2, w0, w1, c0, c1, segs = 3) => {
    if (!g) return;
    const tris = [],
      e = norm(sub(Q, P));
    for (const X of [X1, X2]) {
      if (!X) continue;
      const nF = (() => {
          const n0 = norm(cross(sub(Q, P), sub(X, P)));
          // (outward: away from the island's axis)
          const mid = lerp(lerp(P, Q, 0.5), X, 0.33);
          return dot(n0, [mid[0], 0, mid[2]]) + n0[1] * -0.2 >= 0 ? n0 : mul(n0, -1);
        })(),
        v = sub(X, P),
        inward = norm(sub(v, mul(e, dot(v, e)))),
        lift = mul(nF, 0.03);
      for (let i = 0; i < segs; i++) {
        const ta = i / segs,
          tb = (i + 1) / segs,
          A = addv(lerp(P, Q, ta), lift),
          B = addv(lerp(P, Q, tb), lift),
          wa = w0 + (w1 - w0) * ta,
          wb = w0 + (w1 - w0) * tb,
          ca = lerp(c0, c1, ta),
          cb = lerp(c0, c1, tb),
          A2 = addv(A, mul(inward, wa)),
          B2 = addv(B, mul(inward, wb));
        tris.push([A, B, B2, nF, ca, cb, cb], [A, B2, A2, nF, ca, cb, ca]);
      }
    }
    g.add(flatGeo(tris), WHITE);
  };

  // ---- a splinter of the rock the crystals broke: a long faceted stone half sunk in the face
  const splinter = (S, N, seed) => {
    if (far) return;
    s.rock(0.42 + (seed % 3) * 0.08, ...addv(S, mul(N, -0.12)), col.rock, 1.4, 0.8, 1, 31 + seed, 0, 0.3);
  };

  const HOT = [0.4, 1.7, 2.4],
    MID = [0.2, 0.95, 1.4],
    COLD = [0.06, 0.32, 0.5];

  // ---- the four round the lowest bed, each in the middle of one face of it, on the crease between that face's two triangles
  for (const j of [1, 4, 6, 9].map((v) => Math.round((v * n) / 10))) {
    const A = at(R0, j),
      B = at(R0, j + 1),
      C = at(R1, j + 1),
      D = at(R1, j),
      S = lerp(A, C, 0.42),
      N = norm(addv(triN(A, D, C), triN(A, C, B))),
      N2 = dot(N, [S[0], 0, S[2]]) >= 0 ? N : mul(N, -1),
      d = norm(addv(mul(N2, 0.5), [0, -0.85, 0])),
      rc = 1.15;
    socket(S, d, rc, 1.5, 0.95);
    crystal(addv(S, mul(d, 0.55)), d, 7.2 + (j % 2) * 1.6, 0.78);
    // the small ones broken out round it, and splinters between them: across the face (u) and up and down it (v)
    const u = norm(sub(B, A)),
      v = norm(cross(N2, u));
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + 0.4,
        dirIn = addv(mul(u, Math.cos(a)), mul(v, Math.sin(a))),
        P = addv(S, mul(dirIn, rc + 0.55));
      if (k % 2 === 0) {
        const dd = norm(addv(d, mul(dirIn, 0.55)));
        crystal(addv(P, mul(N2, -0.5)), dd, 2.6 + k * 0.35, 0.3, 0.85);
      } else splinter(P, N2, j * 5 + k);
    }
    // seams: down the diagonal crease from the socket to the bed's foot and up it to the next bed, and up the crease beside it
    const off = rc * 1.25,
      L = Math.hypot(...sub(C, A)),
      tS = 0.42,
      Pup = lerp(A, C, tS + off / L),
      Pdn = lerp(A, C, tS - off / L);
    // (r13: they were 7-26 cm wide on a bed four metres high crowded with sockets, and fell to nearly black at their ends: from the
    //  road, and even 60 m off, none could be seen. They are 50-60 cm across now (each half on one face) and run on as VEINS
    //  up the island: from the top of the lowest bed over the ledge, up the crease of the next face along, over the next ledge
    //  and up the bed above, narrowing and cooling as they go: so the light reads as working up into the rock from the crystals.)
    if (tS + off / L < 0.95) seam(Pup, C, D, B, 0.3, 0.24, HOT, MID, 3);
    if (tS - off / L > 0.05) seam(Pdn, A, D, B, 0.24, 0.12, HOT, MID, 2);
    seam(lerp(B, C, 0.25), C, A, at(R1, j + 2), 0.16, 0.08, mul(HOT, 0.7), COLD, 3);
    // the vein on up: band i joins rings i and i+1 (even i a bed's face, odd i the ledge between two beds)
    let c0 = MID,
      w = 0.24;
    for (let i = 1, col = j + 1; i <= 4 && rings[i + 1]; i++) {
      const Ra = rings[i].map((p) => [p[0], p[1] + y0, p[2]]),
        Rb = rings[i + 1].map((p) => [p[0], p[1] + y0, p[2]]),
        c1 = i < 4 ? lerp(MID, COLD, i / 4) : COLD,
        w1 = Math.max(0.07, w - 0.05);
      // (a ledge: up the edge between two faces; a bed: up the diagonal crease of the face, so it moves one face round)
      if (i % 2) seam(at(Ra, col), at(Rb, col), at(Ra, col - 1), at(Rb, col + 1), w, w1, c0, c1, 1);
      else {
        seam(at(Ra, col), at(Rb, col + 1), at(Rb, col), at(Ra, col + 1), w, w1, c0, c1, 3);
        col++;
      }
      c0 = c1;
      w = w1;
    }
  }

  // ---- the great one at the point: its socket square to the cap, down
  let cx = 0,
    cz = 0;
  for (const p of R0) {
    cx += p[0] / n;
    cz += p[2] / n;
  }
  const r0 = Math.min(...R0.map((p) => Math.hypot(p[0] - cx, p[2] - cz))),
    Y = R0[0][1],
    down = [0, -1, 0],
    rc = Math.min(1.6, r0 * 0.66),
    capDrop = 0.3 * r0; // (pillarGeo's under cap: its point this far below the ring)
  socket([cx, Y, cz], down, rc, 1.2, capDrop * (1 - rc / r0) + 0.75);
  crystal([cx, Y - capDrop * (1 - rc / r0) - 0.3, cz], down, 12.5, 1.35, 1.1);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + 0.3,
      o = [Math.cos(a), 0, Math.sin(a)],
      rr = Math.min(rc + 0.4 + (k % 2) * 0.25, r0 * 0.95),
      yS = Y - capDrop * Math.max(0, 1 - rr / r0);
    // (the small ones rooted 0.6 m up inside the rock, so they come out of the cap; splinters half in it)
    if (k % 2 === 0) crystal([cx + o[0] * rr, yS + 0.6, cz + o[2] * rr], norm(addv(down, mul(o, 0.5 + (k % 3) * 0.1))), 4.2 + k * 0.5, 0.48, 0.9);
    else splinter([cx + o[0] * rr, yS, cz + o[2] * rr], norm(addv(o, [0, -1.2, 0])), 40 + k);
  }
}
