// The prop kit: every building, tree, ship and oddity on Halcyon, authored from
// primitives. Each prop is { solid, glow?, cast? } — `glow` is an unlit HDR layer
// (windows, lanterns, runes) drawn in a second instanced batch.
import { propKit } from './PropDef.js';
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  PlaneGeometry,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  LatheGeometry,
  OctahedronGeometry,
  MeshStandardMaterial,
  NoColorSpace,
  Quaternion,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { Geo, archGeo, hipGeo, rgb } from './Geo.js';
import { flameSpots } from './props/softflame.js';
import { skyWhale } from './props/skywhale.js';
import { fbm3, makeRng } from '../core/math.js';
import { registerPalette, DECAL } from './Surface.js';
import { launcher } from './Launcher.js';
import { interceptor } from './Interceptor.js';
import { liftCrystals } from './props/liftcrystal.js';
import { liftDrive } from './props/liftdrive.js';
import { hoverstand } from './props/hoverstand.js';
import { crownPylon, crownStay, staySock, stayLamp } from './props/crownpylon.js';

// palette (sRGB hex) — warm stone, terracotta, sea greens, festival brights
const P = {
  cream: 0xf3e3c8,
  sand: 0xdcc39a,
  stone: 0xb9a48c,
  dstone: 0x7d6a5d,
  terra: 0xc65a36,
  rust: 0xa3472a,
  wood: 0x6d4a33,
  dwood: 0x3f2c22,
  thatch: 0xc9a455,
  leaf: 0x4f8a3c,
  dleaf: 0x2f5d38,
  olive: 0x8a9440,
  autumn: 0xe08a2e,
  teal: 0x2aa6a0,
  navy: 0x29405e,
  steel: 0x8b97a3,
  dsteel: 0x444c58,
  white: 0xfdf8ee,
  red: 0xd8343a,
  pink: 0xff5fa8,
  gold: 0xf2b632,
  purple: 0x7b4bd6,
  violet: 0x4a2f7a,
  concrete: 0xa6a39c,
  black: 0x1c1a20,
  cyan: 0x39d3e6,
};
const G = {
  warm: [3.2, 1.6, 0.5],
  amber: [3.0, 1.1, 0.25],
  cyan: [0.3, 2.2, 2.8],
  pink: [3.2, 0.5, 1.6],
  white: [2.6, 2.4, 2.0],
  red: [3.2, 0.3, 0.2],
  green: [0.5, 3.0, 0.9],
  violet: [1.6, 0.6, 3.2],
};

registerPalette(P, { white: 'plaster', black: 'iron', terra: 'tile', navy: 'metal' });

export function buildProps() {
  const [K, def] = propKit({ far: false }); // (a prop's geometry is made the first time something asks for it: world/PropDef.js)
  // a square rod from one point to another: struts, stays, hydraulic rams
  const rod = (s, col, a, b, th = 0.2) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      L = Math.hypot(dx, dy, dz);
    s.add(new BoxGeometry(th, L, th), col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(dz, dy), 0, -Math.asin(dx / L));
  };
  // a round rod (cable, pipe, stay) from one point to another
  const pipe = (s, col, a, b, r = 0.1, seg = 5) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      L = Math.hypot(dx, dy, dz),
      g = new CylinderGeometry(r, r, L, seg);
    g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(dx / L, dy / L, dz / L)));
    s.add(g, col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  };
  // ── THE GUARD'S HARDWARE: this universe's own, not Earth's (the review of 12 December, the owner: "this is not earth", and
  // "this is all in the same universe" as the fleet). The fort's machines speak the fleet's language (scenery/Broadside.js,
  // Dreadnought.js): armour lofted through faceted sections, belts of colour round it, rows of amber ports, engines and
  // emitters that glow, banks of radiator vanes; in Halcyon's own colours, cream and white, red, steel and navy. ──
  // A SOLID LOFTED THROUGH SECTIONS along Z (each a convex outline [x, y] at its z, all with the same number of corners; the
  // ends closed; every face turned outward, away from the middle of the solid; lit flat, face by face, as armour plate is)
  const loft = (rings) => {
    const out = [],
      c = [0, 0, 0];
    let n = 0;
    for (const r of rings)
      for (const q of r.pts) {
        c[0] += q[0];
        c[1] += q[1];
        c[2] += r.z;
        n++;
      }
    for (let k = 0; k < 3; k++) c[k] /= n;
    const face = (a, b, d) => {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
        nx = u[1] * v[2] - u[2] * v[1],
        ny = u[2] * v[0] - u[0] * v[2],
        nz = u[0] * v[1] - u[1] * v[0],
        m = [(a[0] + b[0] + d[0]) / 3 - c[0], (a[1] + b[1] + d[1]) / 3 - c[1], (a[2] + b[2] + d[2]) / 3 - c[2]];
      if (Math.abs(nx) + Math.abs(ny) + Math.abs(nz) < 1e-9) return;
      out.push(...a, ...(nx * m[0] + ny * m[1] + nz * m[2] < 0 ? [...d, ...b] : [...b, ...d]));
    };
    const P3 = rings.map((r) => r.pts.map((q) => [q[0], q[1], r.z])),
      K = P3[0].length;
    for (let i = 1; i < P3.length; i++)
      for (let k = 0; k < K; k++) {
        const a = P3[i - 1][k],
          b = P3[i - 1][(k + 1) % K],
          d = P3[i][k],
          e = P3[i][(k + 1) % K];
        face(a, b, e);
        face(a, e, d);
      }
    for (const R of [P3[0], P3[P3.length - 1]]) for (let k = 1; k < K - 1; k++) face(R[0], R[k], R[k + 1]);
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(out), 3));
    geo.computeVertexNormals();
    return geo;
  };
  // A FLAT PLATE (a wing, a fin, a vane) of any convex outline in the XZ plane, [x, z] or [x, z, thickness] per corner, with real
  // thickness and every face turned outward
  const slab = (pts, t = 0.3) => {
    const T = pts.map((q) => [q[0], (q[2] ?? t) / 2, q[1]]),
      B = pts.map((q) => [q[0], -(q[2] ?? t) / 2, q[1]]),
      n = pts.length,
      c = [0, 0, 0],
      out = [];
    for (const v of T) for (let k = 0; k < 3; k++) c[k] += v[k] / n;
    c[1] = 0;
    const face = (a, b, d) => {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
        nx = u[1] * v[2] - u[2] * v[1],
        ny = u[2] * v[0] - u[0] * v[2],
        nz = u[0] * v[1] - u[1] * v[0],
        m = [(a[0] + b[0] + d[0]) / 3 - c[0], (a[1] + b[1] + d[1]) / 3 - c[1], (a[2] + b[2] + d[2]) / 3 - c[2]];
      out.push(...a, ...(nx * m[0] + ny * m[1] + nz * m[2] < 0 ? [...d, ...b] : [...b, ...d]));
    };
    for (let i = 1; i < n - 1; i++) {
      face(T[0], T[i], T[i + 1]);
      face(B[0], B[i], B[i + 1]);
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      face(T[i], T[j], B[j]);
      face(T[i], B[j], B[i]);
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(out), 3));
    geo.computeVertexNormals();
    return geo;
  };
  // an eight-sided section, w by h with its corners cut `ch`, about (x, y): the armoured box section everything here is lofted in
  const oct = (w, h, ch, y = 0, x = 0) => [
    [x - w / 2 + ch, y - h / 2],
    [x + w / 2 - ch, y - h / 2],
    [x + w / 2, y - h / 2 + ch],
    [x + w / 2, y + h / 2 - ch],
    [x + w / 2 - ch, y + h / 2],
    [x - w / 2 + ch, y + h / 2],
    [x - w / 2, y + h / 2 - ch],
    [x - w / 2, y - h / 2 + ch],
  ];
  // a round shape made faceted: every face lit flat (a drum of eight armour plates, not a smooth tin)
  const facet = (geo) => {
    const n = geo.index ? geo.toNonIndexed() : geo;
    if (n !== geo) geo.dispose();
    n.computeVertexNormals();
    return n;
  };
  // a box from point a to point b, w across and d deep (a rail, a strut, a collar along a gun)
  const bar = (s, col, a, b, w, d = w) => {
    const v = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      L = v.length(),
      geo = new BoxGeometry(w, L, d);
    geo.translate(0, L / 2, 0);
    geo.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), v.normalize()));
    geo.translate(a[0], a[1], a[2]);
    s.add(geo, col, 0, 0, 0);
  };
  // an upright plate standing out from the middle along the heading `th` (0: +z): its outline [[r, y], …] in the plane through the
  // axis, `t` thick (a buttress, a radiator vane round a drum)
  const radial = (s, col, th, prof, t) => {
    const geo = slab(prof, t).rotateX(-Math.PI / 2);
    s.add(geo, col, 0, 0, 0, 0, th - Math.PI / 2, 0);
  };
  // the light of an engine, an emitter, a port: warm, as Halcyon's lamps are
  const ENG = [3.0, 1.9, 0.85],
    PORT = G.amber;
  // A GUNHOUSE WITH TWIN RAIL GUNS (the fort's battery and the cutters' turrets): the house lofted in faceted armour, a red belt
  // round its widest, the glacis sloped back; two guns each of a pair of rails held by coil collars, out through a mantlet in the
  // glacis, the emitter between the rails at the muzzle aglow; radiator vanes on its back, a sight and a hatch on the roof. Its
  // foot at y = 0 on its ring, it fires along -z, elevated `el` from level; the guns `L` long. Into solid `t`, glow `tg`.
  const railTurret = (t, tg, el, L = 13, far = false) => {
    t.surf('metal');
    const back = [
        [-4.4, 0],
        [4.4, 0],
        [4.4, 2.6],
        [3.4, 3.6],
        [-3.4, 3.6],
        [-4.4, 2.6],
      ],
      mid = [
        [-5.4, 0],
        [5.4, 0],
        [5.4, 3.0],
        [4.2, 4.2],
        [-4.2, 4.2],
        [-5.4, 3.0],
      ],
      front = [
        [-4.6, 0],
        [4.6, 0],
        [4.6, 1.2],
        [3.8, 1.8],
        [-3.8, 1.8],
        [-4.6, 1.2],
      ],
      grow = (p, k) => p.map(([x, y]) => [x * k, y * (1 + (k - 1) * 1.4) - 0.04]);
    t.add(
      loft([
        { z: 5.0, pts: back },
        { z: 0.4, pts: mid },
        { z: -4.6, pts: front },
      ]),
      P.cream,
    );
    t.add(
      loft([
        { z: 0.05, pts: grow(mid, 1.018) },
        { z: 0.85, pts: grow(mid, 1.018) },
      ]),
      P.red,
    );
    const d = [0, Math.sin(el), -Math.cos(el)],
      at = (b, k) => [b[0] + d[0] * k, b[1] + d[1] * k, b[2] + d[2] * k];
    for (const x of [-1.8, 1.8]) {
      const b0 = [x, 1.9, -3.2];
      bar(t, P.navy, b0, at(b0, 2.6), 1.6, 1.4); // (the mantlet)
      for (const k of [-0.36, 0.36]) bar(t, P.steel, [x + k, b0[1], b0[2]], at([x + k, b0[1], b0[2]], L), 0.26, 0.5);
      if (!far) for (const q of [3.2, 5.6, 8.0, 10.4]) bar(t, P.dsteel, at(b0, q * (L / 13)), at(b0, q * (L / 13) + 0.4), 1.25, 0.95);
      bar(t, P.dsteel, at(b0, L - 0.5), at(b0, L), 1.1, 0.8);
      bar(tg, ENG, at(b0, L - 0.42), at(b0, L + 0.05), 0.34, 0.34);
    }
    // radiator vanes across its back, the sight with its lens, the hatch, the aerial
    for (let i = 0; i < (far ? 3 : 7); i++) t.box(0.1, 1.0, 2.2, -2.7 + i * (far ? 2.7 : 0.9), 3.3, 3.2, P.dsteel);
    t.box(1.3, 0.9, 1.3, -3.0, 3.75, 0.2, P.navy);
    tg.box(0.7, 0.4, 0.06, -3.0, 3.98, -0.47, [0.4, 1.6, 2.0]);
    t.cyl(0.85, 0.95, 0.3, 2.4, 3.95, 1.4, P.steel, 8);
    t.cyl(0.05, 0.05, 3.6, 3.4, 3.4, 3.2, P.dsteel, 4);
    tg.ball(0.16, 3.4, 7.05, 3.2, G.red, 1, 1, 1, 4);
    t.surf(null);
  };
  // A ROUND PART WITH ONLY THE ENDS THAT CAN BE SEEN (r14 JOB 1, hidden faces): a CylinderGeometry centred on its origin, its top
  // cap kept if `top`, its bottom if `bot`. For an end that sits on the ground or inside the part above or below it.
  const cylEnds = (r1, r2, h, seg, top, bot) => {
    const c = new CylinderGeometry(r1, r2, h, seg, 1, false),
      a = c.index.array,
      keep = [];
    for (const gr of c.groups)
      if (gr.materialIndex === 0 || (gr.materialIndex === 1 && top) || (gr.materialIndex === 2 && bot))
        for (let i = gr.start; i < gr.start + gr.count; i++) keep.push(a[i]);
    c.setIndex(keep);
    c.clearGroups();
    return c;
  };
  // A TUBE along a path of points: a limb, a branch, a tentacle, a hose. `rad(t)` its radius from 0 at the first point to 1 at the
  // last; closed at the ends `caps` says (1 the first, 2 the last, 3 both: an end buried in something else needs none). Smooth round the tube, its normals out from the line.
  // A BOX WITH THE FACES LEFT OUT THAT NOTHING SEES (r15, hidden faces): `drop` lists them, 0 +x, 1 -x, 2 +y, 3 -y, 4 +z, 5 -z
  // (a foot on the ground, a top under a roof). Centred, as BoxGeometry is.
  const boxOpen = (w, h, d, drop) => {
    const b = new BoxGeometry(w, h, d),
      ix = b.index.array,
      keep = [];
    for (let f = 0; f < 6; f++) if (!drop.includes(f)) for (let i = 0; i < 6; i++) keep.push(ix[f * 6 + i]);
    b.setIndex(keep);
    b.clearGroups();
    return b;
  };
  const tube = (s, col, pts, rad, sides = 6, col2 = null, caps = 3, colFn = null) => {
    const n = pts.length,
      P = pts.map((p) => new Vector3(p[0], p[1], p[2])),
      pos = [],
      nor = [],
      cols = [],
      idx = [],
      T = new Vector3(),
      B = new Vector3(),
      N = new Vector3(),
      ref = new Vector3(0.31, 0.15, 0.94).normalize();
    let prevN = null;
    for (let i = 0; i < n; i++) {
      T.copy(P[Math.min(n - 1, i + 1)])
        .sub(P[Math.max(0, i - 1)])
        .normalize();
      // (the frame is carried along from the last ring, so the tube does not twist)
      if (prevN) N.copy(prevN).addScaledVector(T, -prevN.dot(T)).normalize();
      else {
        N.crossVectors(T, Math.abs(T.y) > 0.9 ? ref : new Vector3(0, 1, 0)).normalize();
      }
      B.crossVectors(T, N);
      prevN = N.clone();
      const r = rad(i / (n - 1));
      for (let j = 0; j < sides; j++) {
        const a = (j / sides) * 6.2832,
          cx = Math.cos(a),
          sx = Math.sin(a);
        pos.push(P[i].x + (N.x * cx + B.x * sx) * r, P[i].y + (N.y * cx + B.y * sx) * r, P[i].z + (N.z * cx + B.z * sx) * r);
        nor.push(N.x * cx + B.x * sx, N.y * cx + B.y * sx, N.z * cx + B.z * sx);
        if (colFn) cols.push(...colFn(i / (n - 1), N.x * cx + B.x * sx, N.y * cx + B.y * sx, N.z * cx + B.z * sx));
      }
      if (i)
        for (let j = 0; j < sides; j++) {
          const a = (i - 1) * sides + j,
            b = (i - 1) * sides + ((j + 1) % sides),
            c = i * sides + j,
            d = i * sides + ((j + 1) % sides);
          idx.push(a, b, c, b, d, c);
        }
    }
    // the ends: a fan each, on its own vertices so it is lit flat
    for (const [i, k] of [
      [0, -1],
      [n - 1, 1],
    ]) {
      if (rad(i / (n - 1)) < 0.002 || !(caps & (k > 0 ? 2 : 1))) continue;
      T.copy(P[Math.min(n - 1, i + (k > 0 ? 0 : 1))])
        .sub(P[Math.max(0, i - (k > 0 ? 1 : 0))])
        .normalize()
        .multiplyScalar(k);
      const c0 = pos.length / 3;
      pos.push(P[i].x, P[i].y, P[i].z);
      nor.push(T.x, T.y, T.z);
      if (colFn) cols.push(cols[i * sides * 3], cols[i * sides * 3 + 1], cols[i * sides * 3 + 2]);
      for (let j = 0; j < sides; j++) {
        const o = (i * sides + j) * 3;
        pos.push(pos[o], pos[o + 1], pos[o + 2]);
        nor.push(T.x, T.y, T.z);
        if (colFn) cols.push(cols[o], cols[o + 1], cols[o + 2]);
      }
      for (let j = 0; j < sides; j++) {
        const a = c0 + 1 + j,
          b = c0 + 1 + ((j + 1) % sides);
        if (k > 0) idx.push(c0, a, b);
        else idx.push(c0, b, a);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
    if (colFn) g.setAttribute('color', new BufferAttribute(new Float32Array(cols), 3));
    g.setIndex(idx);
    s.add(g, col, 0, 0, 0, 0, 0, 0, 1, 1, 1, col2);
  };
  // A STRIP: a ribbon along a path of points, `w[i]` wide at each, lying across `side` (a direction); flat-lit, its face turned
  // towards `out` (a direction). For the far versions of things whose blades and ribs are a few pixels wide there: one face,
  // the one that can be seen (a sepal's outside, a leaf's top), where a tube has three or four.
  const strip = (s, col, col2, pts, w, side, out) => {
    const pos = [],
      nor = [];
    const L = pts.map((q, i) => [q[0] - side[0] * w[i] * 0.5, q[1] - side[1] * w[i] * 0.5, q[2] - side[2] * w[i] * 0.5]),
      R = pts.map((q, i) => [q[0] + side[0] * w[i] * 0.5, q[1] + side[1] * w[i] * 0.5, q[2] + side[2] * w[i] * 0.5]);
    const tri = (A, B, C) => {
      const ux = B[0] - A[0],
        uy = B[1] - A[1],
        uz = B[2] - A[2],
        vx = C[0] - A[0],
        vy = C[1] - A[1],
        vz = C[2] - A[2];
      let nx = uy * vz - uz * vy,
        ny = uz * vx - ux * vz,
        nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz);
      if (l < 1e-9) return;
      if (nx * out[0] + ny * out[1] + nz * out[2] < 0) {
        [B, C] = [C, B];
        nx = -nx;
        ny = -ny;
        nz = -nz;
      }
      for (const V of [A, B, C]) {
        pos.push(V[0], V[1], V[2]);
        nor.push(nx / l, ny / l, nz / l);
      }
    };
    for (let i = 0; i + 1 < pts.length; i++) {
      tri(L[i], R[i], R[i + 1]);
      tri(L[i], R[i + 1], L[i + 1]);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
    s.add(g, col, 0, 0, 0, 0, 0, 0, 1, 1, 1, col2);
  };
  // points along a quadratic curve from a through the pull of b to c
  const curve = (a, b, c, n = 4) => {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        u = 1 - t;
      out.push([0, 1, 2].map((k) => u * u * a[k] + 2 * u * t * b[k] + t * t * c[k]));
    }
    return out;
  };
  // A MASS OF LEAVES. Not a ball and not a faceted rock: an outline broken by tufts that stand out of it, and lit as a soft mass
  // (its normals run out from its middle, tipped up a little), so that light falls over it as it falls over a crown of leaves.
  // The leaf of the surface does the rest. `detail` 0: 20 triangles, 1: 80.
  const leaves = (s, col, x, y, z, r, sx = 1, sy = 1, sz = 1, seed = 0, detail = 1, col2 = null, tuft = 0.35) => {
    const g = detail < 0 ? new OctahedronGeometry(1, 0).rotateX(0.62).rotateZ(0.55) : new IcosahedronGeometry(1, detail), // (-1: eight faces, for the far crowns, turned so that no point stands straight up)
      p = g.attributes.position,
      nn = g.attributes.normal,
      A = rgb(col),
      B = rgb(col2 ?? col),
      cl = new Float32Array(p.count * 3);
    for (let k = 0; k < p.count; k++) {
      const px = p.getX(k),
        py = p.getY(k),
        pz = p.getZ(k);
      const f = fbm3(px * 1.9 + seed, py * 1.9 + seed * 1.3, pz * 1.9 - seed, 2) - 0.5,
        t = fbm3(px * 4.7 - seed * 2.1, py * 4.7 + seed, pz * 4.7 + seed * 0.7, 1),
        tu = Math.max(0, t - 0.5) * tuft * 3,
        d = 1 + f * 0.45 + tu - (py < -0.4 ? 0.12 : 0);
      p.setXYZ(k, px * d * r * sx, py * d * r * sy * (py < 0 ? 0.8 : 1), pz * d * r * sz);
      const ux = px / sx,
        uy = py / sy + 0.35,
        uz = pz / sz,
        l = Math.hypot(ux, uy, uz) || 1;
      nn.setXYZ(k, ux / l, uy / l, uz / l);
      // (the colour: darker underneath and in the hollows, the tufts that stand out catching the light, and a speckle of leaf)
      const h = Math.max(0, Math.min(1, 0.45 + 0.4 * py + f * 1.2 + tu * 1.6)),
        sp = 0.86 + 0.24 * fbm3(px * 9 + seed, py * 9, pz * 9 - seed, 1),
        lo = 0.55 + 0.45 * h;
      for (let c = 0; c < 3; c++) cl[k * 3 + c] = (B[c] + (A[c] - B[c]) * h) * lo * sp;
    }
    g.setAttribute('color', new BufferAttribute(cl, 3));
    s.surf('foliage');
    s.add(g, [1, 1, 1], x, y, z, 0, seed * 0.7, 0);
    s.surf(null);
  };
  // A CROWN OF LEAVES: `n` masses of leaf set over the skin of an ellipsoid (rx, ry, rz about cx, cy, cz), each grown into the
  // next, the outline broken where they meet, and a core under them so no light shows through; the ones underneath darker.
  // (Many small masses and not a few big ones: a big one is a few big faces, and each face takes the grain of the leaf its
  // own way, so it read as a rock.)
  const crown = (s, col, col2, cx, cy, cz, rx, ry, rz, n, pr, seed = 0, core = true) => {
    if (core) leaves(s, col2, cx, cy - ry * 0.05, cz, 1, rx * 0.86, ry * 0.8, rz * 0.86, seed, 0, col2, 0.1);
    for (let i = 0; i < n; i++) {
      const yy = 1 - ((i + 0.5) / n) * 1.6,
        rr = Math.sqrt(Math.max(0, 1 - yy * yy)),
        a = i * 2.39996 + seed,
        k = 0.8 + 0.4 * fbm3(i * 1.3, seed, 0.5, 1);
      leaves(
        s,
        yy > -0.2 ? col : col2,
        cx + Math.cos(a) * rr * rx * 0.82,
        cy + yy * ry * 0.82,
        cz + Math.sin(a) * rr * rz * 0.82,
        pr * k,
        1,
        0.85,
        1,
        seed + i * 3.7,
        0,
        col2,
        0.18,
      );
    }
  };
  // THE SAME CROWN FROM A WAY OFF. Not one smooth ball (the owner: the far versions "need to keep similar shapes so the swapping
  // of models is not super obvious"): the same masses of leaf as `crown`, from the same numbers, wrapped in one skin of 80
  // triangles that is pushed out, along each of its 42 directions, to the furthest of them it meets. The lumps of the outline
  // stay where they are, darker underneath, speckled the same way.
  const crownFar = (s, col, col2, cx, cy, cz, rx, ry, rz, n, pr, seed = 0) => {
    // (part 6 of the review: the far crown was one skin wrapped round the masses, and read as one lumpy blob where the near one
    //  is a heap of leaf masses. Now it IS the near crown: the same masses at the same places, the same sizes, colours, hollows,
    //  tufts and speckle from the same seeds (`crown`), each of eight faces instead of twenty (turned so no point stands up), a
    //  little bigger so that its outline is the twenty-faced one's. 8 x (n + 1) triangles: 112 for a tree, 72 for a bush.)
    const K = 1.08;
    leaves(s, col2, cx, cy - ry * 0.05, cz, K, rx * 0.86, ry * 0.8, rz * 0.86, seed, -1, col2, 0.1);
    for (let i = 0; i < n; i++) {
      const yy = 1 - ((i + 0.5) / n) * 1.6,
        rr = Math.sqrt(Math.max(0, 1 - yy * yy)),
        a = i * 2.39996 + seed,
        k = 0.8 + 0.4 * fbm3(i * 1.3, seed, 0.5, 1);
      leaves(
        s,
        yy > -0.2 ? col : col2,
        cx + Math.cos(a) * rr * rx * 0.82,
        cy + yy * ry * 0.82,
        cz + Math.sin(a) * rr * rz * 0.82,
        pr * k * K,
        1,
        0.85,
        1,
        seed + i * 3.7,
        -1,
        col2,
        0.18,
      );
    }
  };
  // THE FAR VERSION OF A BUILT THING, FROM THE NEAR ONE'S OWN NUMBERS: the same builder run again, with every part left out that
  // is too small or too thin to be seen from where the far version is drawn (about six times the prop's size away, between 120
  // and 350 m): shorter than `min` pixels there, or thinner than `thin` (half that, if it is long: a mast, a pile). Nothing is
  // drawn again by hand, so nothing can drift from the near one: every deck, storey, pile and turret stays where it is, in its
  // colour. Its light is the near version's own at every distance (world/Scatter.js). A builder may ask `s.far` to choose.
  // (r15: a part whose geometry carries `userData.keepFar` is kept whatever its size: paint laid on a deck, which is flat and cheap
  //  and is what tells a carrier's deck from a slab of grey from afar. r16: so is a part added inside `s.held(() => …)`, what
  //  something hangs from: a crane's lines, a balloon's string; left out, the load hung in the air in the far version.)
  const farFrom =
    (fn, { min = 3, thin = 0.8, long = 0.15 } = {}) =>
    (s) => {
      const t0 = new Geo();
      fn(t0, new Geo());
      let x0 = Infinity,
        y0 = Infinity,
        z0 = Infinity,
        x1 = -Infinity,
        y1 = -Infinity,
        z1 = -Infinity;
      for (let i = 0; i < t0.p.length; i += 3) {
        x0 = Math.min(x0, t0.p[i]);
        x1 = Math.max(x1, t0.p[i]);
        y0 = Math.min(y0, t0.p[i + 1]);
        y1 = Math.max(y1, t0.p[i + 1]);
        z0 = Math.min(z0, t0.p[i + 2]);
        z1 = Math.max(z1, t0.p[i + 2]);
      }
      const R = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2,
        // (where the engine swaps it: six times its radius and the distance of its middle from its origin: world/Scatter.js)
        at = Math.min(350, Math.max(120, 6 * (R + Math.hypot(x0 + x1, y0 + y1, z0 + z1) / 2))),
        px = 0.00139 * at, // (a pixel there, 1080 high, the camera's 74 degrees)
        add = Geo.prototype.add;
      s.far = true;
      s.add = function (geo, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, col2 = null) {
        // (how big the part is in its own frame, scaled: a thin stick turned on a slant is still thin; a ring is as thick as its tube)
        geo.computeBoundingBox();
        const b = geo.boundingBox,
          d = [(b.max.x - b.min.x) * Math.abs(sx), (b.max.y - b.min.y) * Math.abs(sy), (b.max.z - b.min.z) * Math.abs(sz)].sort((a, c) => c - a);
        if (geo.type === 'TorusGeometry') d[1] = Math.min(d[1], 2 * geo.parameters.tube * Math.max(Math.abs(sx), Math.abs(sy), Math.abs(sz)));
        if (!this.hold && !geo.userData.keepFar && (d[0] < min * px || d[1] < thin * px * 0.5 || (d[1] < thin * px && d[0] < long * R))) {
          geo.dispose();
          return this;
        }
        return add.call(this, geo, col, x, y, z, rx, ry, rz, sx, sy, sz, col2);
      };
      fn(s, new Geo());
    };
  // A SHIP'S HULL, bow to -z: rings across it from the stem to the transom, each a section that is fine at the bow and full
  // amidships, with flare at the bow and the deck rising to it (`sheer`); painted to the waterline in one colour (`top`) and
  // below it in another (`boot`); the deck its own colour, flat; a transom across the stern. `w(t)` the half beam at t (0 at the
  // stem, 1 at the stern), `deck` the deck height amidships, `keel` how deep it goes.
  const hullGeo = ({ len, w, deck, keel, sheer = 2, top, boot, deckCol, rings = 18, flare = 0.25 }) => {
    const T = rgb(top),
      Bt = rgb(boot),
      Dk = rgb(deckCol),
      sec = (t) => {
        const hw = w(t),
          hd = deck + sheer * Math.max(0, 1 - t * 3.2) ** 2 + sheer * 0.25 * Math.max(0, t - 0.8) * 5,
          fl = 1 + flare * Math.max(0, 1 - t * 2.5),
          k = Math.min(1, t * 6 + 0.15); // (fine at the stem: the bottom comes up to meet it)
        return [
          [hw * fl, hd, T],
          [hw, deck * 0.45, T],
          [hw * 0.97, 0.35, T],
          [hw * 0.95, 0.05, Bt],
          [hw * 0.72, keel * 0.6 * k, Bt],
          [hw * 0.25, keel * 0.95 * k, Bt],
          [0, keel * k, Bt],
        ];
      };
    const pos = [],
      nor = [],
      col = [],
      push = (A, B, C, ca, cb, cc, flat) => {
        const ux = B[0] - A[0],
          uy = B[1] - A[1],
          uz = B[2] - A[2],
          vx = C[0] - A[0],
          vy = C[1] - A[1],
          vz = C[2] - A[2];
        let nx = uy * vz - uz * vy,
          ny = uz * vx - ux * vz,
          nz = ux * vy - uy * vx;
        const l = Math.hypot(nx, ny, nz) || 1;
        for (const [V, c] of [
          [A, ca],
          [B, cb],
          [C, cc],
        ]) {
          pos.push(V[0], V[1], V[2]);
          nor.push(nx / l, ny / l, nz / l);
          col.push(c[0], c[1], c[2]);
        }
        void flat;
      };
    const R = [];
    for (let i = 0; i <= rings; i++) {
      const t = i / rings,
        z = -len / 2 + t * len;
      R.push(sec(t).map(([x, y, c]) => [x, y, z, c]));
    }
    for (let i = 0; i < rings; i++)
      for (const sd of [-1, 1])
        for (let j = 0; j < 6; j++) {
          const a = R[i][j],
            b = R[i][j + 1],
            c = R[i + 1][j + 1],
            d = R[i + 1][j],
            A = [a[0] * sd, a[1], a[2]],
            B = [b[0] * sd, b[1], b[2]],
            C = [c[0] * sd, c[1], c[2]],
            D = [d[0] * sd, d[1], d[2]];
          if (sd < 0) {
            push(A, B, C, a[3], b[3], c[3]);
            push(A, C, D, a[3], c[3], d[3]);
          } else {
            push(A, C, B, a[3], c[3], b[3]);
            push(A, D, C, a[3], d[3], c[3]);
          }
        }
    // the deck
    for (let i = 0; i < rings; i++) {
      const a = R[i][0],
        b = R[i + 1][0];
      push([-a[0], a[1], a[2]], [-b[0], b[1], b[2]], [b[0], b[1], b[2]], Dk, Dk, Dk);
      push([-a[0], a[1], a[2]], [b[0], b[1], b[2]], [a[0], a[1], a[2]], Dk, Dk, Dk);
    }
    // the transom
    const E = R[rings];
    for (let j = 0; j < 6; j++) {
      const a = E[j],
        b = E[j + 1];
      push([-a[0], a[1], a[2]], [b[0], b[1], b[2]], [a[0], a[1], a[2]], a[3], b[3], a[3]);
      push([-a[0], a[1], a[2]], [-b[0], b[1], b[2]], [b[0], b[1], b[2]], a[3], b[3], b[3]);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
    return { geo: g, deckAt: (t) => sec(t)[0][1] };
  };
  // A LATHE with its outline roughened: a trunk, a cap, a stem. `prof` is [[r, y], …] from the foot up; `rough` how far each
  // point is pushed in or out, by noise round it and up it; `flute` ridges that run up it (a cypress, a stalk), turning by `twist`.
  const lathe = (prof, seg, { rough = 0, flute = 0, nf = 5, twist = 0, seed = 0 } = {}) => {
    const g = new LatheGeometry(
        prof.map(([r, y]) => new Vector2(Math.max(0.0001, r), y)),
        seg,
      ),
      p = g.attributes.position;
    if (rough || flute) {
      for (let k = 0; k < p.count; k++) {
        const x = p.getX(k),
          y = p.getY(k),
          z = p.getZ(k),
          r = Math.hypot(x, z);
        if (r < 0.001) continue;
        const a = Math.atan2(z, x),
          d = 1 + (fbm3(Math.cos(a) * 1.3 + seed, y * 0.35, Math.sin(a) * 1.3, 2) - 0.5) * 2 * rough + flute * Math.sin(a * nf + y * twist + seed);
        p.setXYZ(k, x * d, y, z * d);
      }
    }
    g.computeVertexNormals();
    // (the seam: the lathe's first and last columns are the same points; give them the same normal)
    // (where the outline closes on the axis, every other triangle of the last ring is a sliver with no area: left out)
    const ix = g.index.array,
      keep = [],
      onAxis = (k) => Math.hypot(p.getX(k), p.getZ(k)) < 0.001;
    for (let k = 0; k < ix.length; k += 3)
      if ((onAxis(ix[k]) ? 1 : 0) + (onAxis(ix[k + 1]) ? 1 : 0) + (onAxis(ix[k + 2]) ? 1 : 0) < 2) keep.push(ix[k], ix[k + 1], ix[k + 2]);
    if (keep.length < ix.length) g.setIndex(keep);
    return g;
  };
  // A COLUMN OF ROCK IN BEDS: a sea stack, a pinnacle, the underside of a floating island. Rings of `sides` points, two to each
  // bed of rock, so that each bed can stand out from the one above or be cut back under it (a ledge, an overhang, the notch the
  // waves cut at its foot); every face flat and given the colour of its bed. `rAt(t)` the radius from the foot (t = 0) to the
  // top; `drift` how far the beds wander off the line. A cap on top (and under, `under`). Colours are multipliers: tint it.
  const pillarGeo = ({
    h,
    rAt,
    sides = 10,
    bed = 4,
    seed = 1,
    rough = 0.12,
    drift = 0.6,
    ledge = 0.08,
    under = false,
    pal = null,
    band = null,
    ringsOut = null,
  }) => {
    const pl = pal || [
        [1, 0.95, 0.88],
        [0.84, 0.76, 0.68],
        [0.95, 0.88, 0.78],
        [0.7, 0.62, 0.56],
        [0.9, 0.84, 0.76],
      ],
      beds = Math.max(2, Math.round(h / bed)),
      rings = [],
      ys = [];
    let ox = 0,
      oz = 0;
    for (let b = 0; b < beds; b++) {
      const y0 = (b / beds) * h + (b ? (fbm3(b * 0.7, seed, 0.3, 1) - 0.5) * bed * 0.4 : 0),
        y1 = ((b + 1) / beds) * h + (b < beds - 1 ? (fbm3((b + 1) * 0.7, seed, 0.3, 1) - 0.5) * bed * 0.4 : 0),
        out = 1 + (fbm3(b * 1.37 + seed, 2.1, seed * 0.3, 1) - 0.5) * 2 * ledge;
      ox += (fbm3(b * 0.5, seed * 1.9, 1.7, 1) - 0.5) * drift;
      oz += (fbm3(b * 0.5, seed * 2.3, 4.1, 1) - 0.5) * drift;
      for (const [y, k] of [
        [y0, 1],
        [y1, 0.96],
      ]) {
        const r = rAt(y / h) * out * k,
          ring = [];
        for (let j = 0; j < sides; j++) {
          const a = (j / sides) * 6.2832 + seed,
            jit = 1 + (fbm3(Math.cos(a) * 1.5 + seed, y * 0.08, Math.sin(a) * 1.5 + b * 0.31, 2) - 0.5) * 2 * rough;
          ring.push([ox + Math.cos(a) * r * jit, y, oz + Math.sin(a) * r * jit]);
        }
        rings.push(ring);
        ys.push(b);
      }
    }
    const pos = [],
      nor = [],
      col = [],
      tri = (A, B, C, c) => {
        const ux = B[0] - A[0],
          uy = B[1] - A[1],
          uz = B[2] - A[2],
          vx = C[0] - A[0],
          vy = C[1] - A[1],
          vz = C[2] - A[2];
        let nx = uy * vz - uz * vy,
          ny = uz * vx - ux * vz,
          nz = ux * vy - uy * vx;
        const l = Math.hypot(nx, ny, nz) || 1;
        nx /= l;
        ny /= l;
        nz /= l;
        const k = 0.9 + 0.1 * ny;
        for (const V of [A, B, C]) {
          pos.push(V[0], V[1], V[2]);
          nor.push(nx, ny, nz);
          col.push(c[0] * k, c[1] * k, c[2] * k);
        }
      };
    for (let i = 0; i < rings.length - 1; i++) {
      const R0 = rings[i],
        R1 = rings[i + 1],
        c0 = pl[(ys[i] * 3 + (i % 2)) % pl.length],
        c = (band && band(R0[0][1], c0)) || c0;
      for (let j = 0; j < sides; j++) {
        const A = R0[j],
          B = R0[(j + 1) % sides],
          C = R1[(j + 1) % sides],
          D = R1[j];
        tri(A, D, C, c);
        tri(A, C, B, c);
      }
    }
    const cap = (R, up) => {
      let cx = 0,
        cz = 0;
      for (const q of R) {
        cx += q[0] / sides;
        cz += q[2] / sides;
      }
      const T = [cx, R[0][1] + (up ? 0.06 : -0.3) * rAt(up ? 1 : 0), cz];
      for (let j = 0; j < sides; j++) up ? tri(T, R[(j + 1) % sides], R[j], pl[0]) : tri(T, R[j], R[(j + 1) % sides], pl[3]);
    };
    cap(rings[rings.length - 1], true);
    if (under) cap(rings[0], false);
    if (ringsOut) for (const R of rings) ringsOut.push(R.map((q) => q.slice()));
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
    return g;
  };

  // ── nature ──────────────────────────────────────────────────────────
  // (THE REVIEW OF 11 DECEMBER: the owner asked for every prop to be judged "a rough prototype or properly detailed and built".
  //  These were the first things made for the game and the most often seen on Solstice: a cypress that was one cone, a tree
  //  that was two balls on a stick, a bush that was one ball, a house that was a box under a pyramid, a stall that was a box
  //  under a board, a container that was a box, a lamp that was a pole. Each keeps its size and where its foot is.)
  // (THE FAR VERSIONS OF THE PLANTS are the same plants: one builder with a `far` flag, the same numbers, fewer sides round each
  //  limb and only what is too fine to see left out. The owner: "they need to keep similar shapes so the swapping of models is
  //  not super obvious".)
  // LEAF CARDS ON A CROWN'S EDGE (r15, H15: the trees "read as blobs and cones because their outlines are smooth"). Cut-out cards
  // of leaf (`leafcard`, 1.2 m clumps) stood in the crown with their outer half out of it: a ragged edge of sprays where the
  // outline was one smooth line. Each card holds the line from the crown's middle out (`a` round, `r` out, at height `y`,
  // leaning out by `tilt`), so it is seen face-on exactly where it breaks the outline; a decal each way (decals are one-sided),
  // 4 triangles a card, both lit as the crown is lit (normals out from its middle and up, not flat across the card: one side of a
  // card was black against the sun). They sway with the tree (the sway is by height).
  // (r16, "edge-on leaf cards show as a thin streak now and then": a card holds the line from the crown's middle out, so it is
  //  face-on at the outline but EDGE-ON wherever the eye looks along that line: the cards on the crown's near side, seen from
  //  straight out, were each a hairline of cut-out texels across the crown, flickering as the tree swayed. `cross`: each card
  //  crossed by a second at right angles (facing out along the line), so at any angle one of the two is at least 45 degrees off
  //  edge-on and the thin one is lost behind it. 4 more triangles a card.)
  const leafCards = (s, col, cx, cz, cards, cross = false) => {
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
        s.decal('leafcard', w, h, cx + dx * r, y, cz + dz * r, { n, up, col, rep: [ra, rb], lift: 0 });
        const N = s.n;
        for (let v = N.length - 12; v < N.length; v += 3) {
          N[v] = (dx * 0.75) / L;
          N[v + 1] = 0.66 / L;
          N[v + 2] = (dz * 0.75) / L;
        }
      }
    }
  };
  const cypress = (s, far) => {
    // AN ITALIAN CYPRESS. (It was three cylinders and a cone.) A trunk that flares into its roots; the column of leaf, a flame
    // of fluted sprays that twist as they rise, darker at the foot and in the grooves; sprays standing proud of it, the more
    // the lower; the leader at the top. The trunk shows under the skirt of the column. (Far: the same column, flutes and
    // twist; the trunk with fewer sides; the two biggest sprays.)
    s.add(
      lathe(
        [
          [0.48, -0.2],
          [0.34, 0.2],
          [0.24, 0.7],
          [0.2, 1.6],
        ],
        far ? 4 : 6,
        { rough: 0.18, seed: 2 },
      ),
      P.dwood,
    );
    const prof = [
      [0.0001, 0.85],
      [0.75, 1.05],
      [1.22, 1.9],
      [1.42, 3.4],
      [1.38, 5.2],
      [1.18, 7.0],
      [0.9, 8.6],
      [0.56, 10.1],
      [0.2, 11.6],
      [0.0001, 12.4],
    ];
    s.surf('foliage');
    // (far, r14: the column through seven of its ten rings, the same nine sides, flutes and twist: every ring it keeps is one of
    //  the near column's, and the three it drops lie within 8 cm of the line between their neighbours. 108 triangles for 162;
    //  1100 of the 1300 cypresses are drawn far from the start line.)
    const colProf = far ? [prof[0], prof[1], prof[2], prof[3], prof[5], prof[7], prof[9]] : prof;
    s.add(lathe(colProf, 9, { rough: 0.2, flute: 0.15, nf: 5, twist: 0.55, seed: 3 }), P.dleaf, 0, 0, 0, 0, 0, 0, 1, 1, 1, P.leaf);
    s.surf(null);
    const rAt = (y) => {
      for (let i = 1; i < prof.length; i++)
        if (prof[i][1] >= y) return prof[i - 1][0] + ((prof[i][0] - prof[i - 1][0]) * (y - prof[i - 1][1])) / (prof[i][1] - prof[i - 1][1]);
      return 0;
    };
    for (let i = 0; i < (far ? 2 : 6); i++) {
      const y = 2.0 + i * 1.5,
        a = i * 2.4 + 0.3,
        r = rAt(y),
        k = 0.62 - i * 0.04;
      leaves(s, i % 2 ? P.leaf : P.dleaf, Math.cos(a) * r * 0.88, y, Math.sin(a) * r * 0.88, k, 0.9, 1.5, 0.9, 7 + i, 0, P.dleaf, 0.3);
    }
    // (r15: the column's flanks broken by leaf cards, smaller as the flame narrows. Near: sixteen in a spiral up it, 64 triangles.
    //  Far: two strips crossed at its widest, 8 triangles.)
    if (far)
      leafCards(s, P.leaf, 0, 0, [
        [0.4, 0, 3.4, 4.1, 1.35, 0, 3, 1],
        [1.97, 0, 3.4, 4.1, 1.35, 0, 3, 1],
      ]);
    else {
      const C = [];
      for (let i = 0; i < 16; i++) {
        const y = 1.7 + i * 0.62,
          w = Math.max(0.6, 1.45 - i * 0.055);
        C.push([i * 2.4 + 0.9, rAt(y) + 0.22, y, w, w, 0.12]);
      }
      leafCards(s, P.leaf, 0, 0, C, true);
    }
  };
  // (r16: the crossed cards made the near tree and cypress heavier, and the squares a batch is cut into are made coarser by the
  //  near shape's triangles, so both were cut finer: 7 + 5 more far draws at the start line. They start from squares of 640 m.)
  def('cypress', (s) => cypress(s, false), { far: (s) => cypress(s, true), cell: 640 });
  const tree = (s, far) => {
    // A BROAD-LEAVED TREE. (It was five rough balls on a stick.) A trunk that flares into roots and leans; four limbs that
    // fork from it and climb into the crown, a twig off each; and the crown, of many masses of leaf grown into each other,
    // darker underneath, the limbs showing where it is thin. Pale: each one planted is given its own colour. (Far: the same
    // trunk, roots and limbs with fewer sides, no twigs; the crown's masses wrapped in one skin: `crownFar`.)
    const W = P.dwood;
    tube(s, W, curve([0, -0.3, 0], [0.02, 1.4, 0], [0.16, 2.6, 0.06], 3), (t) => 0.27 + 0.2 * (1 - t) ** 3, far ? 4 : 6, null, 2);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.09 + 0.4;
      tube(
        s,
        W,
        [
          [Math.cos(a) * 0.08, 0.55, Math.sin(a) * 0.08],
          [Math.cos(a) * 0.62, 0.05, Math.sin(a) * 0.62],
          [Math.cos(a) * 0.95, -0.15, Math.sin(a) * 0.95],
        ],
        (t) => 0.17 - t * 0.11,
        3,
        null,
        0,
      );
    }
    for (let i = 0; i < 4; i++) {
      const a = i * 1.571 + 0.35,
        R = 1.45 + (i % 2) * 0.35,
        top = 4.3 + (i % 2) * 0.6,
        e = [0.16 + Math.cos(a) * R, top, 0.06 + Math.sin(a) * R];
      tube(
        s,
        W,
        curve([0.16, 2.35, 0.06], [0.16 + Math.cos(a) * R * 0.25, 3.3, 0.06 + Math.sin(a) * R * 0.25], e, 2),
        (t) => 0.16 - t * 0.09,
        far ? 3 : 4,
        null,
        0,
      );
      if (far) continue;
      const m = [0.16 + Math.cos(a) * R * 0.45, 3.5, 0.06 + Math.sin(a) * R * 0.45];
      tube(s, W, [m, [m[0] + Math.cos(a + 1.2) * 0.8, 4.6, m[2] + Math.sin(a + 1.2) * 0.8]], (t) => 0.07 - t * 0.04, 3, null, 0);
    }
    const CL = [];
    for (let i = 0; i < 4; i++) {
      const a = i * 1.571 + 0.35,
        R = 1.45 + (i % 2) * 0.35;
      CL.push([0.16 + Math.cos(a) * R * 1.08, 4.45 + (i % 2) * 0.6, 0.06 + Math.sin(a) * R * 1.08, 1.0 + (i % 2) * 0.1]);
    }
    for (const a of [1.13, 4.27]) CL.push([0.15 + Math.cos(a) * 1.05, 5.95, 0.05 + Math.sin(a) * 1.05, 0.95]);
    CL.push([0.15, 6.55, 0.05, 0.92]);
    if (far) {
      // THE FAR CROWN IN THE NEAR ONE'S CLUSTERS (round 17, the review SO4: the far crown, fourteen eight-faced lumps wrapped round
      // one heap with two long strips through it, read as "a heap of square cards" with a boxy outline where the near crown is
      // seven sprays of leaf with the sky between them). Now each of the near crown's seven clusters, where it is: one eight-faced
      // mass of its size (the lower half of it the darker under-leaf) and one crossed cut-out card fanned out of it, face-on where
      // it breaks the outline, a little larger than a near card so its ragged edge is the cluster's edge. 7 x 8 + 7 x 8 = 112
      // triangles where the heap and its strips were 120: the same outline, open between the clusters, no more triangles.
      const fc = [];
      CL.forEach(([x, y, z, q], c) => {
        const seed = 11 + c * 5.3;
        leaves(s, P.white, x, y - 0.05 * q, z, 1.05 * q, 1, 0.85, 1, seed, -1, P.cream, 0.18);
        const dx = x - 0.15,
          dz = z - 0.05,
          d = Math.hypot(dx, dz),
          a0 = d > 0.2 ? Math.atan2(dz, dx) : c * 1.1;
        fc.push([a0 + 0.13 * c, d + q * 0.55, y + 0.1 * q, 2.15 * q, 2.0 * q, 0.35]);
      });
      leafCards(s, P.white, 0.15, 0.05, fc, true);
      return;
    }
    // THE NEAR CROWN IN CLUSTERS (r16, H15 again: from the seat the crowns still read as faceted lumps, "blobs"). It was one heap of
    // thirteen masses over a solid core, a single rounded mass with leaf cards round its waist. Now the leaf hangs where the wood
    // goes: a cluster at the end of each of the four limbs (two low, two higher), two on the shoulders between them and one on top,
    // each of three masses (the lowest the darker under-leaf) and three cut-out cards fanned out of it, and NO core: between the
    // clusters the crown is open, the limbs show and the sky comes through, so it reads as sprays of leaf at different depths.
    // The same height, spread and colours as before (the far version is unchanged). 21 masses and 21 cards: 504 triangles
    // where the heap and its cards were 368.
    const cards = [];
    CL.forEach(([x, y, z, q], c) => {
      const seed = 11 + c * 5.3;
      for (let m = 0; m < 3; m++) {
        const a = m * 2.39996 + seed,
          lo = m === 0,
          k = 0.85 + 0.3 * fbm3(c * 1.7 + m, seed, 0.5, 1);
        leaves(
          s,
          lo ? P.cream : P.white,
          x + Math.cos(a) * q * (lo ? 0.2 : 0.42),
          y + (lo ? -0.28 : 0.12 + 0.1 * m) * q,
          z + Math.sin(a) * q * (lo ? 0.2 : 0.42),
          (lo ? 0.72 : 0.6) * q * k,
          1,
          0.8,
          1,
          seed + m * 3.7,
          0,
          P.cream,
          0.22,
        );
      }
      // (its cards fanned out from the trunk's line through it: each seen face-on where it breaks the cluster's outline)
      const dx = x - 0.15,
        dz = z - 0.05,
        d = Math.hypot(dx, dz),
        a0 = d > 0.2 ? Math.atan2(dz, dx) : c * 1.1;
      for (let m = 0; m < 3; m++) {
        const a = a0 + (m - 1) * (d > 0.2 ? 0.55 : 2.09) + 0.13 * c;
        cards.push([a, d * Math.cos(a - a0) + q * 0.62, y + (m === 1 ? 0.25 : -0.12) * q, 1.45 * q, 1.4 * q, m === 1 ? 0.5 : 0.2]);
      }
    });
    leafCards(s, P.white, 0.15, 0.05, cards, true);
  };
  def('tree', (s) => tree(s, false), { far: (s) => tree(s, true), cell: 640 });
  const palm = (s, far) => {
    // A COCONUT PALM. (It was a stick with six green boards on it.) A trunk that leans and straightens in three lengths,
    // a crown of nine fronds that rise from it and then hang, each in two pieces, and the nuts under the crown. (Far: the
    // same trunk and the same nine fronds, each piece without the end it shows nobody; the nuts left out.)
    let x = 0,
      y = 0;
    for (let i = 0; i < 3; i++) {
      const lean = 0.2 - i * 0.07,
        h = 2.5;
      s.add(
        new CylinderGeometry(0.2 - i * 0.02, 0.3 - i * 0.04, h + 0.1, 5, 1, true),
        i % 2 ? P.dwood : P.wood,
        x + Math.sin(lean) * h * 0.5,
        y + Math.cos(lean) * h * 0.5,
        0,
        0,
        0,
        -lean,
      );
      x += Math.sin(lean) * h;
      y += Math.cos(lean) * h;
    }
    for (let i = 0; i < 9; i++) {
      const a = i * 0.698 + 0.2,
        c = Math.cos(a),
        n = Math.sin(a),
        up = 0.5 + (i % 3) * 0.16,
        L = 2.3;
      // (the inner piece rises out from the crown; the outer one hangs from its end)
      const ex = x + c * Math.cos(up) * L,
        ey = y + Math.sin(up) * L,
        ez = n * Math.cos(up) * L;
      // (each piece is a four-sided cone squashed flat the way a frond lies: wide across, thin up and down. The inner
      //  one has its point at the trunk and the outer one its point at the tip, so the frond is widest where it bends.
      //  Far, the flat end where the two meet is left open: it is inside the frond.)
      const f1 = new ConeGeometry(0.5, L, 4, 1, far);
      f1.scale(0.12, 1, 1);
      f1.rotateZ(Math.PI / 2 + up);
      f1.rotateY(-a);
      s.add(f1, i % 2 ? P.leaf : P.dleaf, (x + ex) / 2, (y + ey) / 2, ez / 2);
      const f2 = new ConeGeometry(0.5, 2.6, 4, 1, far),
        dn = 0.55 + (i % 2) * 0.2;
      f2.scale(0.12, 1, 1);
      f2.rotateZ(-(Math.PI / 2 + dn));
      f2.rotateY(-a);
      s.add(f2, i % 2 ? P.leaf : P.dleaf, ex + c * Math.cos(dn) * 1.3, ey - Math.sin(dn) * 1.3, ez + n * Math.cos(dn) * 1.3, 0, 0, 0, 1, 1, 1, P.olive);
    }
    if (!far)
      for (let i = 0; i < 3; i++) s.add(new ConeGeometry(0.2, 0.36, 4), P.dwood, x + Math.cos(i * 2.1) * 0.3, y - 0.3, Math.sin(i * 2.1) * 0.3, Math.PI, 0, 0);
  };
  def('palm', (s) => palm(s, false), { far: (s) => palm(s, true) });
  const bush = (s, far) => {
    // A SHRUB. (It was three rough mounds.) Masses of leaf grown into a mound, wider than it is high, the bare stems it grows
    // from showing under its skirt. Pale: tinted where planted. (Far: the same masses in one skin, `crownFar`; no stems.)
    if (!far)
      for (let i = 0; i < 4; i++) {
        const a = i * 1.7 + 0.3;
        tube(
          s,
          P.dwood,
          [
            [Math.cos(a) * 0.1, -0.1, Math.sin(a) * 0.1],
            [Math.cos(a) * 0.6, 0.5, Math.sin(a) * 0.6],
          ],
          (t) => 0.06 - t * 0.03,
          3,
          null,
          0,
        );
      }
    (far ? crownFar : crown)(s, P.white, P.cream, 0, 0.72, 0, 1.3, 0.78, 1.15, 8, 0.58, 21);
  };
  def('bush', (s) => bush(s, false), { far: (s) => bush(s, true) });
  def(
    'rock',
    (s) => {
      // (three stones that lie together, the big one bedded in the ground: it was one)
      s.rock(3, 0, 1.2, 0, P.stone, 1, 0.75, 1, 3, 1, 0.4, P.sand);
      s.rock(1.5, 2.9, 0.5, 1.2, P.dstone, 1.1, 0.7, 0.9, 11, 0, 0.4, P.stone);
      s.rock(1.0, -2.2, 0.3, 2.3, P.stone, 1, 0.6, 1.2, 17, 0, 0.4, P.sand);
    },
    { cast: true },
  );
  def(
    'boulder',
    (s) => {
      s.rock(8, 0, 3, 0, P.dstone, 1.1, 0.8, 0.9, 11, 2, 0.45, P.stone);
    },
    { cast: true },
  );
  // (r13: the Cliffhanger ridge's talus. The blocks that have fallen off a wall of red sandstone are red sandstone: the grey
  //  `rock`/`boulder` lay on its scree like stones brought from somewhere else. A big block split along its bed, with the
  //  pale band of the bed it came from across it, and the smaller pieces of it beside; and a little heap of rubble.)
  def(
    'taluslump',
    (s) => {
      s.surf('rock');
      s.rock(7, 0, 2.6, 0, 0xa85a3a, 1.2, 0.62, 0.9, 23, 2, 0.4, 0xd9a676);
      s.rock(3.2, 7.4, 0.8, 2.6, 0x9e5034, 1, 0.7, 1.15, 29, 1, 0.45, 0xc0714a);
      s.rock(1.6, -6.6, 0.3, -3.2, 0xc0714a, 1.1, 0.6, 0.9, 31, 0, 0.45, 0xb5623c);
    },
    { cast: true },
  );
  def(
    'talusrubble',
    (s) => {
      s.surf('rock');
      s.rock(2.2, 0, 0.7, 0, 0xb5623c, 1.1, 0.7, 1, 37, 1, 0.45, 0xd9a676);
      s.rock(1.3, 2.4, 0.3, 1.1, 0x9e5034, 1, 0.65, 1.2, 41, 0, 0.45, 0xc0714a);
      s.rock(0.9, -1.9, 0.2, 1.8, 0xc8835a, 1.2, 0.6, 0.9, 43, 0, 0.45, 0xb5623c);
      s.rock(0.7, 0.6, 0.15, -2.2, 0xa95a3a, 1, 0.6, 1, 47, 0, 0.45, 0xc0714a);
    },
    { cast: true },
  );
  def(
    'spire',
    (s) => {
      // A PINNACLE OF ROCK. (It was two rough balls stretched tall.) A needle of sandstone in beds that step in and out as it
      // narrows to its head, a lesser one grown against its foot, and the rubble that has come off them at their feet.
      const pal = [
        [0.95, 0.84, 0.7],
        [0.82, 0.66, 0.52],
        [1.0, 0.9, 0.76],
        [0.72, 0.56, 0.46],
        [0.9, 0.76, 0.62],
      ];
      s.surf('rock');
      s.add(
        pillarGeo({ h: 64, rAt: (t) => 10.5 - 6 * t - 3.6 * t ** 3 + (t < 0.06 ? 2 : 0), sides: 9, bed: 4.4, seed: 7, drift: 0.8, ledge: 0.1, pal }),
        [1, 1, 1],
        0,
        -6,
        0,
      );
      s.add(pillarGeo({ h: 30, rAt: (t) => 5.6 - 3.6 * t - 1.2 * t ** 3, sides: 7, bed: 3.8, seed: 13, drift: 0.6, ledge: 0.1, pal }), [1, 1, 1], 7.5, -4, 3.5);
      for (const [x, z, r, sd] of [
        [10, -6, 2.6, 3],
        [-9, 7, 3.0, 4],
        [-4, -11, 2.0, 6],
      ])
        s.rock(r, x, 0.2, z, [0.82, 0.68, 0.56], 1.2, 0.7, 1, sd, 0, 0.4, [0.95, 0.84, 0.7]);
      s.surf(null);
    },
    { cast: true },
  );
  // THE FAR VERSIONS OF THE ROCKS ARE THE SAME ROCKS (the owner, of the floating islands: "they go from say 3 or 4 rings to
  // suddenly 8, it is super obvious the model swaps"). Each is one builder with a `far` flag: the far pass makes the same beds
  // at the same heights with the same overhangs, from the same seed, in the same colours, with fewer sides round them (10 to
  // 8: the outline is the same), and leaves out only what is too fine to see from where it is drawn (roots, the scrub's
  // smaller tufts).
  const seastack = (s, far) => {
    // A SEA STACK. (It was a rough ball stretched tall with a green ball on its head.) A column of sandstone in beds, each bed
    // standing out or cut back from the next; the notch the sea has cut round its foot, dark and wet up to the tide line;
    // fallen blocks in the water at its foot; and on its head a mat of scrub that hangs over the edge.
    const H = 36,
      rAt = (t) => (t < 0.08 ? 14.8 : t < 0.2 ? 12.2 + (t - 0.08) * 3 : 14.4 - (t - 0.2) * 3.8);
    s.surf('rock');
    s.add(
      pillarGeo({
        h: H,
        rAt,
        sides: far ? 7 : 11,
        bed: 3.4,
        seed: 4,
        rough: 0.1,
        drift: 0.9,
        ledge: 0.06,
        pal: [
          [0.93, 0.8, 0.64],
          [0.8, 0.64, 0.5],
          [0.98, 0.88, 0.72],
          [0.7, 0.55, 0.44],
          [0.88, 0.74, 0.58],
        ],
        band: (y) => (y < 5.5 ? [0.36, 0.34, 0.3] : y < 7.5 ? [0.55, 0.5, 0.42] : null),
      }),
      [1, 1, 1],
      0,
      -1,
      0,
    );
    for (const [x, z, r, sd] of [
      [15, 6, 3.2, 3],
      [-12, 11, 2.4, 5],
      [4, -16, 2.8, 8],
    ])
      s.rock(r, x, 1.2, z, 0x6a6058, 1.2, 0.7, 1, sd, 0, 0.4, 0xa89482);
    s.surf(null);
    // the scrub on its head, and hanging over its edge (far: the mat a little coarser, the same six tufts)
    leaves(s, P.dleaf, 0, H - 0.6, 0, 11.6, 1, 0.18, 1, 3, far ? 0 : 1, P.olive, 0.25);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + 0.4,
        r = 10.3;
      leaves(s, i % 2 ? P.leaf : P.dleaf, Math.cos(a) * r, H - 1.6 - (i % 2) * 0.8, Math.sin(a) * r, 2.2, 1.2, 0.8, 1.2, 40 + i, 0, P.dleaf, 0.4);
    }
  };
  def('seastack', (s) => seastack(s, false), {
    far: (s) => seastack(s, true),
    cast: true,
    cell: 2000 /* r15: big squares: they were a few copies a square, each square its own draws; each copy still swaps far at its own distance */,
  });
  // (r12) THE STACKS ON THE HORIZON. From the road (the GPU review, SOL-G3) the forty-six stacks out on the open sea read as
  // "plain grey cylinders with flat tops, the same shape again and again": they were all `seastack`, nearly as wide at the top
  // as at the foot, scaled up to 400 m. Three more shapes of the same sandstone, so the skyline is not one drum repeated: a
  // SPIRE (tapering, leaning, a pinnacle on its head), a TWIN (one foot, split into two columns of unequal height) and a CRAG
  // (broad, stepped back at a shoulder halfway up). Same beds, notch and tide line as `seastack`; one builder, the far pass
  // with fewer sides round (10 to 8: the outline holds) and no scrub tufts.
  const SANDSTONE = [
    [0.93, 0.8, 0.64],
    [0.8, 0.64, 0.5],
    [0.98, 0.88, 0.72],
    [0.7, 0.55, 0.44],
    [0.88, 0.74, 0.58],
  ];
  const tide = (y0) => (y) => (y + y0 < 4.5 ? [0.36, 0.34, 0.3] : y + y0 < 6.5 ? [0.55, 0.5, 0.42] : null);
  const seacrag = (s, far, kind) => {
    const sides = far ? 8 : 10,
      // (a column; returns the middle of its head [x, y, z] and the head's least radius, from its own top ring: the beds drift)
      col = (h, rAt, seed, drift, ledge, y0, x = 0, z = 0) => {
        const R = [];
        s.add(pillarGeo({ h, rAt, sides, bed: 3.6, seed, rough: 0.11, drift, ledge, pal: SANDSTONE, band: tide(y0), ringsOut: R }), [1, 1, 1], x, y0, z);
        const T = R[R.length - 1],
          c = [0, 0, 0];
        for (const q of T) for (let k = 0; k < 3; k++) c[k] += q[k] / T.length;
        const r = Math.min(...T.map((q) => Math.hypot(q[0] - c[0], q[2] - c[2])));
        return [c[0] + x, c[1] + y0, c[2] + z, r];
      };
    s.surf('rock');
    let top; // [x, y, z, r] of the head, for its scrub
    if (kind === 'spire') {
      // tapering from 13 m to 4, leaning as it rises (the beds drift), a pinnacle of the same rock on its head
      const h = col(40, (t) => (t < 0.07 ? 13.2 : 12 - 8 * t ** 0.85), 31, 2.4, 0.08, -1);
      s.rock(h[3] * 0.8, h[0], h[1] + 1.2, h[2], [0.9, 0.76, 0.6], 0.9, 1.5, 0.9, 11, far ? 0 : 1, 0.3, [0.98, 0.88, 0.72]);
      top = null;
    } else if (kind === 'twin') {
      // one foot, split at fourteen metres into two columns, the taller leaning off the shorter
      col(15, (t) => 15.5 - 2.5 * t, 37, 0.6, 0.06, -1);
      const a = col(28, (t) => 8.4 - 3.6 * t ** 1.2, 41, 1.6, 0.09, 13.4, -5.2, 2),
        b = col(18, (t) => 6.6 - 2.8 * t, 43, 1.0, 0.09, 13.4, 6.4, -3.2);
      leaves(s, P.dleaf, b[0], b[1] + 0.1, b[2], b[3] * 0.95, 1, 0.2, 1, 9, far ? 0 : 1, P.olive, 0.25);
      top = [a[0], a[1] + 0.1, a[2], a[3] * 0.95];
    } else {
      // broad and low, stepped back at a shoulder: a ledge round it at half height and a narrower head over it
      col(17, (t) => 18 - 4 * t, 47, 0.7, 0.12, -1);
      const h = col(15, (t) => 11 - 3.4 * t ** 1.1, 53, 1.3, 0.1, 15.6, 2.4, -1.6);
      top = [h[0], h[1] + 0.1, h[2], h[3] * 0.95];
      leaves(s, P.dleaf, -9.5, 16.2, 6, 4.2, 1.1, 0.22, 0.8, 7, far ? 0 : 1, P.olive, 0.25);
    }
    // fallen blocks at its foot, as the stack's own
    for (const [x, z, r, sd] of [
      [16, 5, 3.0, 3],
      [-13, 10, 2.2, 5],
      [3, -17, 2.6, 8],
    ])
      s.rock(r, x, 1.2, z, 0x6a6058, 1.2, 0.7, 1, sd + kind.length, 0, 0.4, 0xa89482);
    s.surf(null);
    if (top) {
      // (r15, review S2: the far mat, twenty faces where the near has eighty, sank into the far column's coarser head and the
      //  taller peak of `seatwin` went white from afar: the far one keeps the near one's eighty faces, a little higher and wider)
      leaves(s, P.dleaf, top[0], top[1] + (far ? 0.3 : 0), top[2], top[3] * (far ? 1.05 : 1), 1, 0.2, 1, 3, 1, P.olive, 0.25);
      if (!far)
        for (let i = 0; i < 4; i++) {
          const a = i * 1.57 + 0.5;
          leaves(
            s,
            i % 2 ? P.leaf : P.dleaf,
            top[0] + Math.cos(a) * top[3] * 0.85,
            top[1] - 0.9,
            top[2] + Math.sin(a) * top[3] * 0.85,
            1.6,
            1.2,
            0.8,
            1.2,
            50 + i,
            0,
            P.dleaf,
            0.4,
          );
        }
    }
  };
  for (const kind of ['spire', 'twin', 'crag']) def('sea' + kind, (s) => seacrag(s, false, kind), { far: (s) => seacrag(s, true, kind), cast: true });
  const floatrock = (s, g, far) => {
    // A FLOATING ISLAND. (It was a rough ball with the turf hidden inside it.) The turf on top, its lip rolled over the edge;
    // under it the rock in beds coming to a point, roots hanging from the lip; the lift crystals that hold it up, each out of a
    // socket in the rock with smaller ones broken out round it and seams of light up the lowest bed, pulsing (`throb`)
    // (r12: props/liftcrystal.js; they were sleeves buried in the rock, NEXT: "thrusters" below the bar); boulders and scrub on
    // the top, and the stones that have come away from it hanging in the field below. (Far: the same beds, the same turf,
    // boulders, sockets and fallen stones; the roots left out. The crystals' light is drawn from the near version at every distance.)
    s.surf('rock');
    const rings = [];
    s.add(
      pillarGeo({
        h: 36,
        rAt: (t) => 2.4 + 17.6 * t ** 0.62,
        // (ten sides far too: the lift crystals' light and its seams are drawn from the near version at every distance and must lie
        //  on the same rock; 7 sides far moved every face in by up to half a metre)
        sides: 10,
        ringsOut: rings,
        bed: 4.5,
        seed: 21,
        drift: 1.2,
        ledge: 0.07,
        under: true,
        // (r11, from the road: seen from under, the beds read as one flat pale grey all the way down. The rock darkens and
        //  cools towards the point, wet and out of the sun, and the lowest beds take the crystals' cold light; the same
        //  numbers far and near, so the swap keeps every band)
        band: (y, c) => {
          const t = Math.min(1, Math.max(0, y / 36)),
            k = 0.52 + 0.48 * t ** 0.55,
            cool = Math.max(0, 1 - t / 0.3);
          return [c[0] * k * (1 - 0.18 * cool), c[1] * k + 0.05 * cool, c[2] * k + 0.16 * cool];
        },
      }),
      [0.86, 0.78, 0.74],
      0,
      -34.2,
      0,
    );
    s.surf(null);
    s.surf('foliage');
    s.add(
      lathe(
        [
          [19.3, 1.0],
          [20.4, 1.7],
          [20.2, 2.6],
          [14, 3.1],
          [6, 3.4],
          [0.0001, 3.5],
        ],
        far ? 9 : 12,
        { rough: 0.05, seed: 4 },
      ),
      P.leaf,
      0,
      0,
      0,
      0,
      0,
      0,
      1,
      1,
      1,
      P.olive,
    );
    s.surf(null);
    if (!far)
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257 + 0.2,
          r = 19.2,
          x = Math.cos(a) * r,
          z = Math.sin(a) * r,
          L = 5 + (i % 3) * 2.5;
        tube(
          s,
          P.dwood,
          [
            [x, 1.4, z],
            [x * 1.03, -L * 0.45, z * 1.03],
            [x * 0.98 + 0.4, -L, z * 0.98],
          ],
          (t) => 0.28 - t * 0.22,
          3,
          null,
          0,
        );
      }
    s.rock(2.6, -8, 3.6, 5, P.dstone, 1.2, 0.7, 1, 3, 0, 0.4, P.stone);
    s.rock(1.6, 9, 3.4, -6, P.stone, 1, 0.8, 1, 5, 0, 0.4);
    leaves(s, P.dleaf, 11, 4, 7, 2.2, 1.2, 0.8, 1.2, 9, 0, P.leaf);
    leaves(s, P.leaf, -12, 3.9, -6, 1.8, 1.2, 0.8, 1.2, 10, 0, P.dleaf);
    // the lift crystals in their sockets, with the seams of light up the lowest bed (src/world/props/liftcrystal.js)
    s.surf('rock');
    liftCrystals(s, g, far, rings, -34.2, { sheath: 0x2a1d3f, lip: 0x4a3a5c, rock: P.dstone });
    s.surf(null);
    // dripstone under the beds near the point: the rock's own, hanging
    if (!far)
      for (let i = 0; i < 6; i++) {
        // (each from a point 1.6 m inside the underside's own radius at its height, so it comes out of the rock)
        const a = i * 1.05 + 0.3,
          y = -24 + (i % 3) * 5.5,
          r = 2.4 + 17.6 * ((y + 34.2) / 36) ** 0.62 - 1.6,
          H = 3.2 + (i % 3);
        s.surf('rock').add(new ConeGeometry(0.7 + (i % 2) * 0.4, H, 5), P.dstone, Math.cos(a) * r, y - H / 2, Math.sin(a) * r, Math.PI, 0, 0);
      }
    s.surf(null);
    // (r13 round 2, SOL-R5, seen from below: three loose stones hung 10-18 m under the crystals' points, touching nothing and
    //  never moving: left out)
  };
  def('floatrock', (s, g) => floatrock(s, g, false), {
    far: (s) => floatrock(s, null, true),
    cast: true,
    glowAnim: 'throb',
    // (lit from beneath by its own crystals after dark: scenery/Solstice.js `begin`)
    mat: 'crystallit',
    air: 'the crystals in its underside hold it up',
    cell: 2000, // (r15: big squares: a few rocks a square was a few draws a square)
  });
  def(
    'arch',
    (s) => {
      // a sandstone arch: banded, ledged, one leg heavier, fallen blocks at its feet
      s.surf('rock');
      s.add(
        archGeo({
          seed: 5,
          inner: 20.8,
          thick: 7,
          deep: 4.4,
          legs: 16,
          rings: 64,
          sides: 10,
          strata: 2.3,
          ledge: 1.5,
          pal: [
            [1, 0.93, 0.85],
            [0.96, 0.74, 0.62],
            [1, 0.88, 0.76],
            [0.66, 0.44, 0.37],
            [0.92, 0.68, 0.56],
            [1, 0.9, 0.8],
            [0.8, 0.54, 0.45],
          ],
        }),
        [1, 1, 1],
      );
      for (const [x, y, z, r, sd] of [
        [34, -1, 5, 4.2, 3],
        [38, -3, -4, 3, 4],
        [-33, -1, -5, 4.8, 5],
        [-39, -2, 4, 3.4, 6],
        [-30, -3, 7, 2.4, 7],
      ])
        s.rock(r, x, y, z, [1, 0.86, 0.72], 1.1, 0.8, 1, sd, 1, 0.4, [0.8, 0.56, 0.46]);
      s.surf(null);
    },
    { cast: true },
  );
  // the Armillary: a great brass ring set with lamps, and the paper lanterns let go around it
  const sunring = (s, g, far) => {
    // THE ARMILLARY RING. (It was a fat torus with balls of light and a thin red torus.) A band of cast brass, square in section
    // with a raised rib round its outer face and a gilded bead on its inner edge, the hours marked on its faces; and round its
    // rim sixteen lanterns on brackets, each a cage of brass with the light inside and a cap. (The middle is left open: the
    // road goes through it.) (Far: the same band from the same profile, 24 sides round, and the sixteen lanterns as
    // blocks with their caps; the hour marks and the bead left out.)
    s.surf('metal');
    const band = lathe(
      [
        [24.6, -1.4],
        [27.2, -1.4],
        [27.2, -0.55],
        [27.65, -0.4],
        [27.65, 0.4],
        [27.2, 0.55],
        [27.2, 1.4],
        [24.6, 1.4],
        [24.6, -1.4],
      ],
      far ? 24 : 32,
    );
    band.rotateX(Math.PI / 2);
    s.add(band, P.gold);
    if (!far) s.add(new TorusGeometry(24.55, 0.32, 3, 32), 0xf6d77a);
    for (let i = 0; i < (far ? 0 : 12); i++) {
      const a = (i / 12) * 6.283 + 0.13;
      for (const z of [1.42]) s.box(0.35, 1.6, 0.06, Math.cos(a) * 25.9, Math.sin(a) * 25.9 - 0.8, z, 0x8a6a2a, 0, 0, a - Math.PI / 2);
    }
    // (the pivots: rings are set in pairs that share their X axis, one inside the other (Solstice `_armillary`): a boss stands out
    // from each face of the band at +-X, a fat one outward and a slimmer one inward, so a pair is pinned together there; the
    // lanterns are set half a step off the pivots so that the other ring's band clears them)
    for (const sx of [1, -1]) {
      s.add(new CylinderGeometry(0.9, 0.9, 0.75, 10), P.gold, sx * 27.95, 0, 0, 0, 0, Math.PI / 2);
      s.add(new CylinderGeometry(0.62, 0.62, 0.8, 10), P.gold, sx * 24.25, 0, 0, 0, 0, Math.PI / 2);
    }
    for (let i = 0; i < 16; i++) {
      const a = ((i + 0.5) / 16) * 6.283,
        c = Math.cos(a),
        n = Math.sin(a),
        L = new Geo();
      // (each lantern is made standing on the rim at +y, and turned round to its place)
      // (far: the lantern's block and cage as one box of the colour they read as, and its cap: the same bumps round the rim)
      if (far) L.box(1.1, 2.4, 1.1, 0, 27.5, 0, 0x8a7040);
      else {
        L.box(0.6, 1.0, 0.6, 0, 27.5, 0, P.dsteel);
        L.cyl(0.75, 0.75, 0.18, 0, 28.5, 0, P.gold, 6);
      }
      for (let k = 0; k < (far ? 0 : 3); k++) L.box(0.09, 1.3, 0.09, Math.cos(k * 2.094) * 0.68, 28.65, Math.sin(k * 2.094) * 0.68, P.gold);
      L.add(new ConeGeometry(0.85, 0.6, far ? 4 : 6), P.gold, 0, far ? 30.1 : 30.25, 0);
      if (!far) L.cyl(0.08, 0.08, 0.4, 0, 30.5, 0, P.gold, 4);
      s.add(L.build(), [1, 1, 1], 0, 0, 0, 0, 0, a - Math.PI / 2);
      if (g) g.add(new SphereGeometry(0.55, 5, 3), G.warm, c * 29.3, n * 29.3, 0);
    }
    s.surf(null);
  };
  def('sunring', (s, g) => sunring(s, g, false), { cast: true, far: (s) => sunring(s, null, true) });
  // (the sky lantern's paper and its lit mouth, near and far: the flame stands inside the bag, above the mouth that hides it)
  const LANTERN = [
    [0.82, 0],
    [1.04, 0.7],
    [1.13, 1.5],
    [1.0, 2.15],
    [0.55, 2.5],
    [0.0001, 2.58],
  ];
  const lanternGlow = (g) => {
    g.add(lathe(LANTERN, 8), [3.6, 1.85, 0.6], 0, 0, 0, 0, 0, 0, 1, 1, 1, [1.5, 0.55, 0.14]);
    g.add(new CircleGeometry(0.8, 7).rotateX(Math.PI / 2), [3.0, 1.2, 0.35], 0, 0.055, 0);
  };
  flameSpots('skylantern', [{ p: [0, 0.02, 0], h: 0.5, r: 0.14, kind: 'oil', lean: [0.1, 0], bright: 1.6 }]); // (it bobs: its flame with it)
  def(
    'skylantern',
    (s, g) => {
      // A PAPER SKY LANTERN, risen. (It was a lit cylinder with a lid.) A bag of paper lit from inside, closed at the top and
      // bulging a little, on four bamboo ribs; a bamboo hoop at its mouth, the mouth itself glowing from the burner held on two
      // wires across it, and the flame. (There are hundreds: it is kept light.)
      // (the paper is lit from the flame at its mouth: brightest low down, dimming to a warm glow at the crown, where the
      //  paper is folded over: the bag reads round, not as a flat shape of light; eight gores)
      const prof = LANTERN;
      lanternGlow(g);
      s.surf('wood');
      for (let i = 0; i < 4; i++) {
        // (on a seam of the gores, where the paper's corners are: the rib lies on it, not in the air off a flat gore)
        const a = (i / 4) * 6.283;
        tube(
          s,
          0x8a6a3a,
          prof.slice(0, 4).map(([r, y]) => [Math.cos(a) * (r + 0.02), y, Math.sin(a) * (r + 0.02)]),
          () => 0.03,
          3,
          null,
          0,
        );
      }
      s.add(new TorusGeometry(0.84, 0.05, 3, 8), 0x8a6a3a, 0, 0, 0, Math.PI / 2, 0, 0);
      s.surf('metal');
      for (const r of [0, Math.PI / 2]) s.box(1.66, 0.025, 0.025, 0, -0.02, 0, P.dsteel, r);
      s.add(cylEnds(0.18, 0.15, 0.16, 5, false, true), P.dsteel, 0, -0.06, 0);
      s.surf(null);
      // (and the flame on the burner: soft fire, `flameSpots('skylantern')` below; the scenery draws it: props/softflame.js)
    },
    {
      air: 'a paper lantern: the flame in it lifts it',
      // (in big squares: with a far version the batch is cut into 500 m squares, each its own draws (+16 at the start line))
      cell: 2000,
      // (r14: a far version, from the same numbers. Past 120 m a lantern is its light (the glow, which is the near one's at every
      //  distance: world/Scatter.js); the 3 cm ribs and wires are under a pixel there. Kept: the hoop round the mouth, which rims
      //  the lit mouth seen from below, in fewer sides, and the burner in it.)
      // (its glow: the paper and the mouth as near; the flame, 3.5 cm of which shows below the mouth, left out)
      far: (s, g) => {
        lanternGlow(g);
        s.surf('wood');
        s.add(new TorusGeometry(0.84, 0.05, 3, 7), 0x8a6a3a, 0, 0, 0, Math.PI / 2, 0, 0);
        s.surf('metal');
        s.add(cylEnds(0.18, 0.15, 0.16, 5, false, true), P.dsteel, 0, -0.06, 0);
        s.surf(null);
      },
    },
  );
  const mushroom = (s, g, far) => {
    // A GIANT MUSHROOM. (It was a cylinder, a half ball and a plate.) A stem that swells into a bulb at its foot, with the torn
    // ring of its veil hanging from it; a cap with a rolled rim, gills under it radiating from the stem with light coming
    // through between them; glowing spots on its crown; and a young one at its foot. (Far: the same stem, veil, cap and young one from the
    // same profiles, a few sides fewer round each and their straight runs in one length; the gills left out.)
    s.surf('plaster');
    s.add(
      lathe(
        [
          [0.0001, -0.8],
          [2.3, -0.6],
          [2.5, 0.4],
          [1.7, 1.8],
          [1.25, 4.2],
          [1.1, 9],
          [1.18, 12],
          [1.45, 13.8],
          [2.4, 14.55],
        ].filter((q, i) => i !== 0 && (!far || i !== 5)), // (far: the straight of the stem in one length; r15: its foot, in the ground, open near too)
        far ? 5 : 10,
        { rough: 0.06, flute: 0.035, nf: 10, twist: 0.08, seed: 2 },
      ),
      P.cream,
      0,
      0,
      0,
      0,
      0,
      0,
      1,
      1,
      1,
      0xf6c6d8,
    );
    // the veil: a ring of skin, closed, so it is solid from below as from above
    s.add(
      lathe(
        [
          [1.12, 11.75],
          [1.95, 11.35],
          [2.4, 10.3],
          [2.22, 10.22],
          [1.75, 10.95],
          [1.12, 11.25],
        ].filter((q, i) => !far || i % 3 !== 1),
        far ? 4 : 9,
        { rough: 0.12, seed: 5 },
      ),
      0xf6d8e2,
    );
    // the cap: from the gills at the stem, out under the rim, round it and over the crown
    const top = [[8.3, 14.35], ...(far ? [] : [[8.15, 15.0]]), [7.3, 16.6], [5.7, 18.3], [3.1, 19.55], [0.0001, 19.95]];
    s.add(
      lathe([[2.2, 14.55], ...(far ? [] : [[5.5, 14.3]]), [7.65, 13.95], ...top], far ? 7 : 14, { rough: 0.05, flute: 0.025, nf: 9, seed: 8 }),
      P.pink,
      0,
      0,
      0,
      0,
      0,
      0,
      1,
      1,
      1,
      P.purple,
    );
    // gills (far: under the cap, not seen)
    for (let i = 0; i < (far ? 0 : 12); i++) {
      const a = (i / 12) * 6.283 + 0.13,
        b = boxOpen(5.0, 0.42, 0.07, [2]); // (r15: its top is in the cap)
      b.rotateZ(-0.11);
      b.translate(4.8, 14.12, 0);
      b.rotateY(-a);
      s.add(b, 0xe8a8c4);
    }
    s.surf(null);
    // the light between the gills: an annulus facing down, just above their lower edges, so the gills stand dark against it
    // (far: in the far cap's 7 sides, corner under corner: 14 of them poked out past the far cap's flats)
    g.add(
      lathe(
        [
          [2.4, 14.3],
          [7.5, 13.75],
        ],
        far ? 7 : 14,
      ),
      [0.5, 1.6, 2.0],
    );
    // spots: on the crown, where it is
    const hAt = (r) => {
      for (let i = 1; i < top.length; i++) if (top[i][0] <= r) return top[i][1] + ((top[i - 1][1] - top[i][1]) * (r - top[i][0])) / (top[i - 1][0] - top[i][0]);
      return top[top.length - 1][1];
    };
    for (let i = 0; i < 6; i++) {
      const a = i * 1.07 + 0.4,
        r = 2.4 + (i % 3) * 1.6;
      g.add(new SphereGeometry(0.75 - (i % 3) * 0.12, 5, 3), G.cyan, Math.cos(a) * r, hAt(r) - 0.12, Math.sin(a) * r, 0, 0, 0, 1, 0.4, 1);
    }
    // the young one
    s.surf('plaster');
    s.add(
      lathe(
        [
          [0.0001, -0.3],
          [0.62, -0.2],
          [0.42, 1.0],
          [0.38, 2.2],
          [0.5, 2.5],
        ].filter((q, i) => (far ? i === 1 || i === 4 : i !== 0)), // (r15: its foot, in the ground, open)
        far ? 4 : 6,
      ),
      P.cream,
      3.4,
      0,
      1.6,
    );
    s.add(
      lathe(
        [
          [0.5, 2.5],
          [1.5, 2.3],
          [1.6, 2.6],
          [1.0, 3.3],
          [0.0001, 3.55],
        ].filter((q, i) => !far || i % 2 === 0),
        far ? 5 : 8,
      ),
      P.pink,
      3.4,
      0,
      1.6,
      0,
      0,
      0,
      1,
      1,
      1,
      P.purple,
    );
    s.surf(null);
  };
  def('mushroom', (s, g) => mushroom(s, g, false), {
    cast: true,
    far: (s, g) => mushroom(s, g, true),
    cell: 2000 /* r16: bigger squares, fewer draws; each copy still swaps far at its own distance */,
  });
  const coral = (s, g, far) => {
    // A TREE OF CORAL, growing on land. (It was seven pipes stuck end to end in two colours.) Branches that curve and climb
    // and thin as they fork, grown out of each other with no seams, on a crusted foot; a polyp of light at the end of every
    // tip. Tinted where it grows. (Far: the same branches from the same seed.)
    const r = makeRng(9),
      cols = [P.pink, 0xf27a8e, P.terra],
      up = new Vector3(0, 1, 0);
    s.surf('plaster');
    const branch = (p, dir, len, rad, depth) => {
      const d = dir.clone().normalize(),
        mid = p
          .clone()
          .addScaledVector(d, len * 0.5)
          .addScaledVector(up, len * 0.12),
        end = p
          .clone()
          .addScaledVector(d, len)
          .addScaledVector(up, len * 0.3),
        tip = depth === 0,
        r1 = tip ? rad * 0.55 : rad * 0.7;
      // (far: the tips straight, three-sided; the limbs four-sided and open at the end, where the next grow out of them)
      tube(
        s,
        cols[depth],
        far && depth < 2 ? [p.toArray(), end.toArray()] : [p.toArray(), mid.toArray(), end.toArray()],
        (t) => rad + (r1 - rad) * t + 0.08 * rad * Math.sin(t * 9 + depth),
        far ? (depth === 2 ? 4 : 3) : tip ? 4 : 5,
        cols[Math.max(0, depth - 1)],
        tip || far ? 0 : 2,
      );
      if (tip) {
        g.add(new SphereGeometry(rad * 1.3, 4, 3), G.amber, end.x, end.y + rad * 0.3, end.z, 0, 0, 0, 1, 1.3, 1);
        return;
      }
      const kids = 3,
        a0 = r() * 6.283;
      for (let k = 0; k < kids; k++) {
        const a = a0 + (k / kids) * 6.283,
          nd = end
            .clone()
            .sub(p)
            .normalize()
            .multiplyScalar(0.8)
            .add(new Vector3(Math.cos(a) * 0.75, 0.15, Math.sin(a) * 0.75));
        branch(end, nd, len * r.range(0.62, 0.78), r1 * 0.92, depth - 1);
      }
    };
    branch(new Vector3(0, -0.4, 0), new Vector3(0.12, 1, 0.05), 5.4, 1.05, 2);
    s.surf(null);
    s.rock(1.5, 0, 0.1, 0, P.dstone, 1.3, 0.5, 1.2, 4, 0, 0.4, P.stone);
  };
  def('coral', (s, g) => coral(s, g, false), {
    far: (s) => coral(s, new Geo(), true),
    cell: 2000 /* r16: bigger squares, fewer draws; each copy still swaps far at its own distance */,
  });
  const pod = (s, g, far) => {
    // A LANTERN POD of the alien shore. (It was a stick, a cone and a ball.) A stalk that bends as it rises, three strap leaves
    // that arch out of its foot and lie on the ground, a collar at its head and five sepals that cup the glowing bulb and curl
    // over it, so the light shows between them; and a young bud on a stalk of its own. (Far, where they are a few pixels
    // across: the same stalk with three sides; each leaf and each sepal on the same line as the near one, as one blade of
    // the face that can be seen; the collar, hidden in the sepals' feet, left out.)
    tube(s, P.dleaf, curve([0, -0.3, 0], [0.55, 3.4, 0.15], [0.05, 6.5, 0], far ? 2 : 4), (t) => 0.36 - t * 0.15, far ? 3 : 6, P.olive, 0);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.09 + 0.6,
        c = Math.cos(a),
        n = Math.sin(a);
      if (far) {
        // (far: each leaf one blade, its top face, from the stalk up over its bend to its tip on the ground, as wide as the
        //  near one where its two halves meet)
        s.surf('foliage');
        strip(
          s,
          P.leaf,
          P.dleaf,
          [
            [c * 0.15, 0.9, n * 0.15],
            [c * 1.5, 1.35, n * 1.5],
            [c * 3.0, 0.05, n * 3.0],
          ],
          [0.05, 1.0, 0.05],
          [-n, 0, c],
          [0, 1, 0],
        );
        s.surf(null);
        continue;
      }
      for (const [r0, y0, r1, y1, w] of [
        [0.15, 0.9, 1.5, 1.35, 0.5],
        [1.5, 1.35, 3.0, 0.05, 0.42],
      ]) {
        const L = Math.hypot(r1 - r0, y1 - y0),
          f = new ConeGeometry(w, L, 4);
        f.scale(1, 1, 0.16);
        if (r0 < 1) f.rotateX(Math.PI); // (wide where the two halves of the leaf meet)
        f.rotateZ(-Math.atan2(r1 - r0, y1 - y0));
        f.rotateY(-a);
        s.surf('foliage')
          .add(f, P.leaf, c * (r0 + r1) * 0.5, (y0 + y1) * 0.5, n * (r0 + r1) * 0.5, 0, 0, 0, 1, 1, 1, P.dleaf)
          .surf(null);
      }
    }
    if (!far) s.cyl(0.62, 0.38, 0.7, 0.05, 6.3, 0, P.olive, 7); // (far: hidden in the feet of the sepals)
    for (let i = 0; i < 5; i++) {
      const a = i * 1.2566,
        c = Math.cos(a),
        n = Math.sin(a);
      // (far: each sepal its outer face only, where the near one's outer face is, over the bulb, which hides the inner face)
      if (far)
        strip(
          s,
          P.dleaf,
          P.leaf,
          [
            [0.05 + c * 0.69, 6.8, n * 0.69],
            [0.05 + c * 1.62, 7.3, n * 1.62],
            [0.05 + c * 1.71, 8.6, n * 1.71],
            [0.05 + c * 0.79, 9.9, n * 0.79],
          ],
          [0.48, 0.35, 0.21, 0.08],
          [-n, 0, c],
          [c, 0.3, n],
        );
      else
        tube(
          s,
          P.dleaf,
          [
            [0.05 + c * 0.45, 6.8, n * 0.45],
            [0.05 + c * 1.45, 7.3, n * 1.45],
            [0.05 + c * 1.6, 8.6, n * 1.6],
            [0.05 + c * 0.75, 9.9, n * 0.75],
          ],
          (t) => 0.24 - t * 0.2,
          4,
          P.leaf,
          2,
        );
    }
    // (r14, the GPU review SOL-H12: "the green glowing shrubs are plain glowing spheres/blobs". The bulb was one ball of even
    //  light. Now it is lit as a lantern fruit is: five lobes between the sepals, a darker vein down each sepal's line where the
    //  skin is thick, brightest low in its belly round the light, dimming up under the curled sepals and down at its stalk.
    //  Ten sides so the veins fall under the sepals (every other column); far: the same in fewer rings.)
    {
      const B = new SphereGeometry(1.38, 10, far ? 4 : 6),
        bp = B.attributes.position,
        bc = [];
      for (let k = 0; k < bp.count; k++) {
        const x = bp.getX(k),
          y = bp.getY(k) / 1.38,
          z = bp.getZ(k),
          a = Math.atan2(z, x),
          vein = Math.hypot(x, z) > 0.05 ? 0.5 + 0.5 * Math.cos(5 * a) : 0.5, // (1 on a sepal's line)
          v = (1 - 0.42 * vein) * (y > -0.2 ? 1 - 0.55 * (y + 0.2) : 1 - 0.6 * (-0.2 - y));
        bc.push(v, v * (0.92 + 0.08 * vein), v);
      }
      B.setAttribute('color', new BufferAttribute(new Float32Array(bc), 3));
      g.add(B, G.green, 0.05, 8.15, 0, 0, 0, 0, 1, 1.22, 1);
    }
    s.add(new ConeGeometry(0.3, 0.5, far ? 4 : 5, 1, far), P.olive, 0.05, 9.95, 0);
    tube(
      s,
      P.dleaf,
      far
        ? [
            [0.2, 2.5, 0.05],
            [1.5, 4.3, 0.6],
          ]
        : curve([0.2, 2.5, 0.05], [1.4, 3.4, 0.5], [1.5, 4.3, 0.6], 2),
      (t) => 0.2 - t * 0.07, // (r15, review S5: the bud's stalk was a hair under a flat chip of light; a stalk now)
      far ? 3 : 4,
      null,
      0,
    );
    // the bud: a cup of three sepals round its foot, the light swelling out of it, a sepal tip over its top (it was a five-sided
    // ball, which read as a flat hexagon from the front)
    s.add(new ConeGeometry(0.5, 0.55, far ? 4 : 6, 1, true), P.olive, 1.5, 4.5, 0.6, Math.PI, 0, 0, 1, 1, 1, P.dleaf);
    if (!far)
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094 + 0.3;
        tube(
          s,
          P.dleaf,
          [
            [1.5 + Math.cos(a) * 0.38, 4.5, 0.6 + Math.sin(a) * 0.38],
            [1.5 + Math.cos(a) * 0.5, 4.95, 0.6 + Math.sin(a) * 0.5],
            [1.5 + Math.cos(a) * 0.22, 5.3, 0.6 + Math.sin(a) * 0.22],
          ],
          (q) => 0.1 - q * 0.08,
          3,
          P.leaf,
          0,
        );
      }
    g.add(new SphereGeometry(0.42, far ? 6 : 8, far ? 4 : 5), G.green, 1.5, 4.85, 0.6, 0, 0, 0, 1, 1.3, 1);
  };
  def('pod', (s, g) => pod(s, g, false), {
    far: (s, g) => pod(s, g, true),
    cell: 2000 /* r16: bigger squares, fewer draws; each copy still swaps far at its own distance */,
  });
  const tentacle = (s, g, far) => {
    // A TENTACLE out of the ground, curling over. (It was nine cylinders stacked at angles, each a different purple.) One
    // limb that thickens at its root and runs to a curled tip, darker over its back, pale underneath, with a double row
    // of suckers down the inside of the curl; the ground it burst out of, broken up round its root; a light at its tip.
    // (Far: the same limb on the same path, every point of the curl; four sides round it, a few pixels across there; no
    // suckers, the pale of its belly stays; the three biggest of the broken stones.)
    const pts = [],
      ins = [];
    let x = 0,
      y = -1.2,
      a = 0;
    pts.push([x, y, 0]);
    ins.push([-1, 0]);
    for (let i = 0; i < 18; i++) {
      const len = 2.5 - i * 0.075;
      x -= Math.sin(a) * len;
      y += Math.cos(a) * len;
      a += 0.055 + i * 0.0105 + (i > 13 ? 0.12 : 0);
      pts.push([x, y, 0]);
      ins.push([-Math.cos(a), -Math.sin(a)]);
    }
    // (far: every other point of the straighter part, every point of the curl at the tip)
    if (far)
      for (let i = 15; i > 0; i -= 2) {
        pts.splice(i, 1);
        ins.splice(i, 1);
      }
    const n = pts.length,
      rad = (t) => 1.75 * (1 - t) ** 0.85 + 0.12 + (t < 0.06 ? (0.06 - t) * 9 : 0),
      back = rgb(P.violet),
      belly = rgb(0xd9a6e8);
    s.surf('paint');
    tube(s, [1, 1, 1], pts, rad, far ? 4 : 8, null, 2, (t, nx, ny) => {
      const k = Math.round(t * (n - 1)),
        d = nx * ins[k][0] + ny * ins[k][1],
        m = Math.max(0, Math.min(1, d * 1.4 + 0.3));
      return [back[0] + (belly[0] - back[0]) * m, back[1] + (belly[1] - back[1]) * m, back[2] + (belly[2] - back[2]) * m];
    });
    // the suckers, in pairs along the inside of the curl (far: too small to see; the pale of the belly stays)
    for (let i = 2; i < (far ? 0 : n - 3); i += 1) {
      const t = i / (n - 1),
        [px, py] = pts[i],
        [ix, iy] = ins[i],
        r = rad(t);
      for (const k of [-1, 1]) {
        const sr = r * 0.32,
          c = new CylinderGeometry(sr, sr * 1.2, r * 0.3, 5);
        c.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(ix, iy, 0)));
        s.add(c, 0xf2d0f0, px + ix * r * 0.92, py + iy * r * 0.92, k * r * 0.42);
      }
      i++;
    }
    s.surf(null);
    for (let i = 0; i < 5; i++) {
      if (far && (i === 2 || i === 4)) continue; // (far: the three biggest of the broken stones)
      const b = i * 1.257 + 0.3;
      s.rock(0.9 + (i % 2) * 0.4, Math.cos(b) * 2.4, 0.05, Math.sin(b) * 2.4, P.dstone, 1.3, 0.55, 1, 31 + i, 0, 0.45, P.stone);
    }
    g.ball(0.42, pts[n - 1][0], pts[n - 1][1], 0, G.pink, 1, 1, 1, 5);
  };
  def('tentacle', (s, g) => tentacle(s, g, false), { far: (s) => tentacle(s, new Geo(), true), cast: true, cell: 2000 /* r15: fewer squares, fewer draws */ });
  def('jelly', (s, g) => {
    // A SKY JELLY, drifting. (It was a half ball and six sticks.) A bell with a scalloped hem, its underside lit dimmer so the
    // hollow of it shows from below, the bright organs inside, four frilled arms that twist down from its middle, and a ring
    // of fine trailing threads from its hem. (r18 animals: the bell is a smooth dome now, and the arms and threads have rings
    // all along them, so that the pulse (LIFE.skyjelly, scenery/SolsticeLife.js) can draw the hem in and send its wave down
    // them as a curve; they were three points each and bent only at those.)
    const bell = [];
    for (let k = 0; k <= 9; k++) {
      const a = (k / 9) * 1.62; // (from the crown, over the shoulder, to the hem turned a little in)
      bell.push([Math.max(0.0001, Math.sin(a) * 3.05), 2.3 * Math.cos(Math.min(a, 1.5708)) - Math.max(0, a - 1.5708) * 3.4]);
    }
    g.add(lathe(bell, 16, { flute: 0.05, nf: 16 }), G.violet);
    const inner = lathe(
      bell.map(([r, y]) => [r * 0.94, y - 0.22]),
      16,
    );
    inner.scale(-1, 1, 1); // (turned inside out: seen from under the bell)
    g.add(inner, [0.6, 0.25, 1.3]);
    for (let i = 0; i < 4; i++) g.add(new SphereGeometry(0.45, 6, 4), G.pink, Math.cos(i * 1.571) * 0.8, 1.2, Math.sin(i * 1.571) * 0.8, 0, 0, 0, 1, 0.6, 1);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.571 + 0.785,
        pts = [];
      for (let k = 0; k <= 10; k++) pts.push([Math.cos(a + k * 0.36) * (0.3 + k * 0.05), 1.0 - k * 0.68, Math.sin(a + k * 0.36) * (0.3 + k * 0.05)]);
      tube(g, [1.4, 0.5, 2.2], pts, (t) => 0.26 - t * 0.2, 3, null, 2);
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 6.283,
        r = 2.85,
        L = 7.5 + (i % 3),
        pts = [];
      // (each hangs in a gentle curve of its own, falling a little inward)
      for (let k = 0; k <= 8; k++) {
        const t = k / 8,
          rr = r - 0.5 * t + Math.sin(t * 3.1 + i) * 0.12,
          aa = a + 0.4 * t * t;
        pts.push([Math.cos(aa) * rr, -0.2 - t * L, Math.sin(aa) * rr]);
      }
      tube(g, [0.3, 1.6, 2.2], pts, (t) => 0.07 - t * 0.05, 3, null, 0);
    }
    void s;
  });
  def(
    'monolith',
    (s, g) => {
      // NOT OF THIS ISLAND: a slab of black glass forty-six metres tall that hangs over the far shore and turns. (It was a
      // box with six bars on it, standing on nothing and still.) Pointed at both ends, rows of marks cut through it that
      // show on both faces, a seam of light down one edge, shards of itself in orbit round it, and the light it stands on.
      // (r14, issues SOLSTICE-H18 "plain dark obelisk; tiny specks float beside it": the body is lofted with its long edges
      //  chamfered, so each edge catches the light as a line, and runs to its two points in the same section; the shards were
      //  three-sided cones with a cyan cube hung two metres under each (the specks): each is now a long splinter of the same
      //  glass with the light running in a seam down its face.)
      const sec = (k) => oct(7 * k, 3.2 * k, 0.45 * k);
      s.surf('paint');
      s.add(
        loft([
          { z: 0, pts: sec(0.03) },
          { z: 6, pts: sec(1) },
          { z: 40, pts: sec(1) },
          { z: 46, pts: sec(0.03) },
        ]).rotateX(-Math.PI / 2),
        P.black,
      );
      // a lip of dark steel round each end of the body, where the points begin
      for (const y of [5.9, 39.8])
        s.add(
          loft([
            { z: y, pts: sec(1.03) },
            { z: y + 0.3, pts: sec(1.03) },
          ]).rotateX(-Math.PI / 2),
          P.dsteel,
        );
      for (let i = 0; i < 6; i++) g.box(3.6 - (i % 2) * 1.4, 0.5, 3.4, i % 2 ? 0.8 : -0.6, 10 + i * 5, 0, G.cyan);
      g.box(0.16, 30, 3.3, 3.0, 8, 0, G.cyan);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257 + 0.4,
          r = 7.5 + (i % 2) * 2.6,
          y = 5 + i * 7.5,
          k = 0.9 + (i % 3) * 0.35,
          sh = new Geo(),
          sg = new Geo();
        sg.glow = true;
        sh.surf('paint').add(new OctahedronGeometry(1, 0), 0x262a33, 0, 0, 0, 0, 0, 0, 1.1 * k, 3.6 * k, 0.6 * k);
        // (the seam: down one face from near its top point, across its waist and on towards its foot, a hair proud of it)
        const on = (u) => (u <= 1 ? [0.55 * u, 3.6 * (1 - u), 0.3 * u] : [0.55 * (2 - u), -3.6 * (u - 1), 0.3 * (2 - u)]).map((v) => v * k * 1.02);
        bar(sg, G.cyan, on(0.25), on(1), 0.1, 0.1);
        bar(sg, G.cyan, on(1), on(1.7), 0.1, 0.1);
        s.add(sh.build(), [1, 1, 1], Math.cos(a) * r, y, Math.sin(a) * r, i * 0.5, a, 0.6);
        g.add(sg.build(false), [1, 1, 1], Math.cos(a) * r, y, Math.sin(a) * r, i * 0.5, a, 0.6);
        // (r15, review S5 "four shards hang free beside the shaft": each is HELD, on a tether of its own light from an emitter let
        //  into the slab's face (a ring of dark steel round a lit eye, where the tether leaves it), and it turns with the slab)
        const fx = Math.cos(a),
          fz = Math.sin(a),
          ks = y < 6 ? 0.03 + (0.97 * y) / 6 : 1, // (the body's section there: its foot tapers over its lowest 6 m)
          tb = (0.96 * ks) / Math.max(Math.abs(fx) / 3.5, Math.abs(fz) / 1.6), // (out from the axis to its face, that way)
          ex = fx * tb,
          ez = fz * tb;
        const ox = Math.cos(a) * r,
          oz = Math.sin(a) * r,
          L = Math.hypot(ox - ex, oz - ez),
          ux = (ox - ex) / L,
          uz = (oz - ez) / L;
        bar(g, G.cyan, [ex + ux * 0.3, y, ez + uz * 0.3], [ox - ux * 0.9 * k, y, oz - uz * 0.9 * k], 0.13, 0.13);
        s.add(new TorusGeometry(0.42, 0.11, 4, 8).rotateY(Math.PI / 2), P.dsteel, ex, y, ez, 0, -Math.atan2(uz, ux), 0);
        g.add(new CircleGeometry(0.34, 8).rotateY(Math.PI / 2), G.cyan, ex + ux * 0.04, y, ez + uz * 0.04, 0, -Math.atan2(uz, ux), 0);
      }
      s.surf(null);
      // (r15, review S5 "a cyan spike hangs under its foot": the light it stands on was a cone of the kit's glow, which is opaque, so
      //  it read as a solid spike. Now three rings of light under its point, wider as they go down: the field it rides on.)
      for (const [y, r] of [
        [-1.2, 1.1],
        [-3.0, 1.8],
        [-5.2, 2.6],
      ])
        g.add(new TorusGeometry(r, 0.07, 4, 16).rotateX(Math.PI / 2), G.cyan, 0, y, 0);
    },
    { cast: true, anim: 'yaw:0.1', air: 'not of this world: it turns on a beam of its own light, with its shards in orbit' },
  );

  // ── buildings ───────────────────────────────────────────────────────
  def(
    'house',
    (s, g) => {
      // a house somebody lives in: a plinth, walls, a tiled hip roof with eaves and a ridge, a chimney, a door under a porch
      // roof with a step, shuttered windows that are lit, a window in each end and a water butt at the back corner
      // (the plinth goes 1.2 m down: on a hillside the house stands on its lowest corner and the footing shows down the slope)
      s.box(7.3, 1.6, 6.3, 0, -1.2, 0, P.concrete);
      s.box(7, 4.2, 6, 0, 0.4, 0, P.cream);
      s.box(7.7, 0.22, 6.7, 0, 4.55, 0, P.dwood); // (the eaves)
      s.add(hipGeo(8.0, 7.0, 3, 1.6), P.terra, 0, 4.75, 0);
      s.box(1.9, 0.2, 0.34, 0, 7.66, 0, P.dwood);
      s.surf('masonry').box(0.85, 2.4, 0.85, 2.0, 5.3, -1.1, P.terra).surf(null);
      s.box(1.05, 0.2, 1.05, 2.0, 7.7, -1.1, P.dwood);
      // the door, its frame, its step, the little roof over it
      s.surf('wood').box(1.3, 2.3, 0.14, 0, 0.4, 3.02, P.teal).surf(null);
      s.box(1.6, 0.16, 0.2, 0, 2.7, 3.04, P.dwood);
      for (const k of [-1, 1]) s.box(0.14, 2.3, 0.2, k * 0.73, 0.4, 3.04, P.dwood);
      s.box(1.9, 0.2, 0.9, 0, 0.2, 3.45, P.concrete);
      s.add(new BoxGeometry(2.3, 0.12, 1.2), P.terra, 0, 3.1, 3.5, 0.32, 0, 0);
      g.ball(0.1, 0.42, 1.5, 3.12, G.warm, 1, 1, 1, 4);
      // windows: lit, a sill, shutters standing open
      for (const k of [-1, 1]) {
        // (r14 decals: the pane, its mullion and transom were a glow box and two strips: a framed window and its lit panes now)
        s.decal('window', 1.1, 1.3, k * 2.25, 2.4, 3.0, { col: P.dwood });
        g.decal('windowlit', 1.1, 1.3, k * 2.25, 2.4, 3.0, { col: G.warm, lift: 0.03 });
        s.box(1.35, 0.12, 0.22, k * 2.25, 1.63, 3.06, P.concrete);
        for (const j of [-1, 1])
          s.surf('wood')
            .box(0.5, 1.34, 0.07, k * 2.25 + j * 0.82, 1.73, 3.05, P.teal)
            .surf(null);
        s.decal('window', 0.9, 1.1, k * 3.5, 2.45, 0.4, { n: [k, 0, 0], col: P.dwood }); // (one in each end)
        g.decal('windowlit', 0.9, 1.1, k * 3.5, 2.45, 0.4, { n: [k, 0, 0], col: G.warm, lift: 0.03 });
        s.box(0.12, 0.1, 1.1, k * 3.55, 1.8, 0.4, P.concrete);
      }
      s.surf('wood').cyl(0.45, 0.4, 1.1, -3.0, 0.4, -3.3, P.dwood, 7).surf(null);
      s.cyl(0.06, 0.06, 3.2, -3.3, 1.5, -2.9, P.dsteel, 4); // (and the pipe down to it)
    },
    {
      cell: 1000, // (squares as big as `spreadCut` made them before it had a far version: more squares were more draws than the far saved)
      // (FAR, r14: the same plinth, walls, eaves, roof, ridge and chimney at the same sizes and colours, the door and the porch roof
      //  as their colour steps; the frames, sills, shutters, step and butt left out. The lit windows are the glow, drawn as near.
      //  The automatic far version kept more than 70 % and was thrown away, so all 256 were drawn whole from everywhere.)
      far: (s) => {
        s.box(7.3, 1.6, 6.3, 0, -1.2, 0, P.concrete);
        s.box(7, 4.2, 6, 0, 0.4, 0, P.cream);
        s.box(7.7, 0.22, 6.7, 0, 4.55, 0, P.dwood);
        s.add(hipGeo(8.0, 7.0, 3, 1.6), P.terra, 0, 4.75, 0);
        s.box(1.9, 0.2, 0.34, 0, 7.66, 0, P.dwood);
        s.surf('masonry').box(0.85, 2.4, 0.85, 2.0, 5.3, -1.1, P.terra).surf(null);
        s.surf('wood').box(1.3, 2.3, 0.14, 0, 0.4, 3.02, P.teal).surf(null);
        s.add(new BoxGeometry(2.3, 0.12, 1.2), P.terra, 0, 3.1, 3.5, 0.32, 0, 0);
        for (const k of [-1, 1]) {
          s.decal('window', 1.1, 1.3, k * 2.25, 2.4, 3.0, { col: P.dwood });
          s.decal('window', 0.9, 1.1, k * 3.5, 2.45, 0.4, { n: [k, 0, 0], col: P.dwood });
        }
      },
    },
  );
  def('barn', (s) => {
    // A BARN AND ITS SILO. (It was a red box under a pyramid, beside a tube.) A stone footing, boarded walls, a pitched
    // roof with the ridge along its length, the big doors with their white braces, the loft door and the hoist beam over
    // it, a lean-to down one side, and a banded silo with a domed cap and a ladder.
    s.box(11.4, 2.0, 16.4, 0, -1.2, 0, P.stone); // (its footing goes down into a slope)
    s.surf('wood').box(11, 6, 16, 0, 0.6, 0, P.rust).surf(null);
    for (const k of [-1, 1]) {
      s.add(new BoxGeometry(7.1, 0.3, 17), P.dwood, k * 2.9, 8.6, 0, 0, 0, -k * 0.62);
      s.surf('wood')
        .add(new ConeGeometry(5.5, 4, 4), P.rust, 0, 8.6, k * 7.9, 0, 0, 0, 1, 1, 0.02)
        .surf(null);
    }
    s.box(0.5, 0.4, 17.2, 0, 10.45, 0, P.dwood);
    s.box(4.6, 4.6, 0.2, 0, 0.6, 8.06, P.dwood);
    s.surf('wood');
    for (const k of [-1, 1]) {
      rod(s, P.white, [k * 0.15, 0.8, 8.2], [k * 2.2, 5, 8.2], 0.2);
      rod(s, P.white, [k * 2.2, 0.8, 8.2], [k * 0.15, 5, 8.2], 0.2);
      s.box(0.2, 4.6, 0.12, k * 2.3, 0.6, 8.2, P.white);
    }
    s.surf('wood').box(4.8, 0.2, 0.12, 0, 5.2, 8.2, P.white).surf(null);
    s.surf(null);
    s.box(1.6, 1.6, 0.16, 0, 6.6, 8.08, P.dwood);
    s.box(0.25, 0.25, 2, 0, 9.4, 8.6, P.dwood);
    s.surf('wood').box(4, 3.4, 12, -7.4, 0.6, -1, P.rust).surf(null);
    s.add(new BoxGeometry(4.5, 0.25, 12.6), P.dwood, -7.5, 4.5, -1, 0, 0, 0.3);
    s.surf('metal').cyl(2.2, 2.2, 11, 8.5, 0, -4, P.cream, 10).surf(null);
    for (const y of [2.4, 5.2, 8]) s.add(new CylinderGeometry(2.26, 2.26, 0.22, 10, 1, true), P.dsteel, 8.5, y, -4);
    s.dome(2.2, 8.5, 11, -4, P.steel);
    for (const z of [-0.25, 0.25]) s.box(0.07, 11, 0.07, 10.75, 0, -4 + z, P.dsteel);
  });
  def(
    'windmill',
    (s, g) => {
      // A TOWER MILL. (It was a cone on a cone with four boards.) A stone foot, a tapered tower with a door and three lit
      // windows, a gallery round it on brackets, a cap with a finial, the windshaft, and four sails: each a stock and a
      // lattice frame to one side of it. WHAT TURNS: whatever lies in the slab of space z = SZ ± 0.2 turns about the hub
      // (0, 14.5): the `turn` animation in SceneryBase.js, which scenery/Solstice.js gives this prop. So the sails are made
      // in that slab and NOTHING ELSE may reach into it. (The sails were at z = 2.6, inside the gallery, whose rail is 4.2
      // out: they swept through it; and the ends of the gallery's brackets lay in the slab and were carried round with the
      // sails. The owner: "the windmills had malformed geometry in motion .. things with animations need to be checked in
      // motions". The sails now turn in front of the gallery, on a longer windshaft with a brace under it.)
      const SZ = 4.75;
      s.cyl(3.5, 3.8, 1.6, 0, 0, 0, P.stone, 8);
      s.cyl(2.0, 3.4, 13.4, 0, 1.6, 0, P.cream, 8);
      s.box(1.5, 2.6, 0.3, 0, 0.2, 3.5, P.dwood);
      for (const [y, a] of [
        [5, 0.4],
        [8.6, -0.5],
        [11.6, 0.3],
      ]) {
        const r = 3.4 - ((y - 1.6) / 13.4) * 1.4 + 0.02;
        g.box(0.7, 1, 0.2, Math.sin(a) * r, y, Math.cos(a) * r, G.warm, a);
      }
      s.cyl(4.3, 4.3, 0.2, 0, 6.4, 0, P.wood, 8);
      for (let i = 0; i < 8; i++) {
        const a = i * 0.785 + 0.39;
        s.box(0.1, 1, 0.1, Math.cos(a) * 4.15, 6.6, Math.sin(a) * 4.15, P.dwood);
        rod(s, P.dwood, [Math.cos(a) * 2.9, 5.2, Math.sin(a) * 2.9], [Math.cos(a) * 4.1, 6.4, Math.sin(a) * 4.1], 0.12);
      }
      s.add(new Geo().torus(4.15, 0.06, 0, 0, 0, P.dwood, Math.PI / 2, 0, 6.283, 8).build(), [1, 1, 1], 0, 7.6, 0);
      s.cyl(2.3, 2.3, 0.5, 0, 15, 0, P.dwood, 8);
      s.cone(2.6, 3.2, 0, 15.3, 0, P.terra, 8);
      s.cyl(0.08, 0.08, 1.2, 0, 18.4, 0, P.dsteel, 4);
      s.beam(0.5, 0.5, 4.1, 0, 14.5, 2.45, P.dwood);
      rod(s, P.dwood, [0, 13.3, 2.2], [0, 14.3, 4.2], 0.2);
      for (let i = 0; i < 4; i++) {
        const a = i * 1.5708 + 0.4,
          ux = Math.sin(a),
          uy = Math.cos(a),
          vx = Math.cos(a),
          vy = -Math.sin(a);
        // (the stock, the two rails of the frame and its bars are each a different thickness: no two of their faces lie in one plane)
        s.beam(0.34, 12.6, 0.16, ux * 6.3, 14.5 + uy * 6.3, SZ, P.dwood, 0, 0, -a);
        s.surf('wood');
        for (const off of [0.3, 1.75]) s.beam(0.1, 9, 0.12, ux * 7.4 + vx * off, 14.5 + uy * 7.4 + vy * off, SZ, P.white, 0, 0, -a);
        for (let k = 0; k < 6; k++) s.beam(1.55, 0.1, 0.08, ux * (3.1 + k * 1.72) + vx * 1.02, 14.5 + uy * (3.1 + k * 1.72) + vy * 1.02, SZ, P.white, 0, 0, -a);
        s.surf(null);
      }
    },
    { cast: true },
  );
  // HARBOUR FITTINGS shared by the stilt village and the piers: a barrel with its hoops, a crate with its battens and lid, a coil of
  // rope laid flat, a lifebuoy (red and white quarters) on a hook, and the weed-and-barnacle band at the tide line of a pile
  // (a sleeve a few centimetres proud of the pile, so the two never lie in one surface).
  const barrel = (s, x, y, z, h = 0.9, r = 0.3) => {
    s.surf('wood').cyl(r * 0.88, r * 0.88, h, x, y, z, P.wood, 8);
    s.add(new CylinderGeometry(r, r, h * 0.64, 8), 0x7a5438, x, y + h / 2, z);
    s.surf('iron');
    for (const k of [0.1, 0.9]) s.add(new CylinderGeometry(r * 0.92, r * 0.92, 0.05, 8), P.black, x, y + h * k, z);
    for (const k of [0.3, 0.7]) s.add(new CylinderGeometry(r + 0.025, r + 0.025, 0.05, 8), P.black, x, y + h * k, z);
    s.surf(null);
  };
  const crate = (s, x, y, z, w = 0.8, ry = 0) => {
    s.surf('wood');
    s.box(w, w * 0.8, w, x, y, z, 0x8a6a48, ry);
    const c = Math.cos(ry),
      n = Math.sin(ry);
    // (battens round its four faces at the corners, and a lid board standing proud)
    s.box(w + 0.05, 0.08, w + 0.05, x, y + w * 0.36, z, P.wood, ry);
    for (const k of [-1, 1])
      for (const q of [-1, 1]) s.box(0.07, w * 0.8, 0.07, x + (k * c + q * n) * (w / 2 - 0.01), y, z + (q * c - k * n) * (w / 2 - 0.01), P.dwood, ry);
    s.box(w * 0.9, 0.04, w * 0.9, x, y + w * 0.8, z, P.wood, ry);
    s.surf(null);
  };
  const coil = (s, x, y, z, r = 0.32) => {
    s.surf('cloth');
    s.add(new TorusGeometry(r, 0.055, 4, 10), 0xcbb48a, x, y + 0.055, z, Math.PI / 2, 0, 0);
    s.add(new TorusGeometry(r * 0.66, 0.055, 4, 9), 0xb9a276, x, y + 0.15, z, Math.PI / 2, 0, 0.3);
    s.surf(null);
  };
  const lifebuoy = (s, x, y, z, ry = 0) => {
    s.surf('cloth');
    for (let q = 0; q < 4; q++) s.add(new TorusGeometry(0.34, 0.085, 4, 4, Math.PI / 2), q % 2 ? P.white : P.red, x, y, z, 0, ry, (q * Math.PI) / 2 + 0.785);
    s.surf(null);
  };
  const weed = (s, x, z, r) => {
    // (one sleeve: green weed below, pale barnacle crust above it, the colour running up it)
    s.surf('rock')
      .cyl(r + 0.03, r + 0.05, 0.95, x, -0.3, z, 0x2c4430, 6, 0, 0, 0x9a9684)
      .surf(null);
  };
  const hutsNear = (s, g) => {
    // A STILT VILLAGE ON ITS DECK. (Its roofs were pyramids turned on rectangular huts; then plain boxes of planks under thatch.)
    // Piles braced in X under a deck of narrow boards (the gaps between them show the bearers), weed and barnacles at the
    // tide line; two huts of weatherboard on sills, corner posts, a door in its frame with a step, windows framed and barred
    // with their shutters swung open, a hipped roof of thatch on its wall plate with a ridge and a stove pipe through it; a
    // lantern by each door. On the deck: a rack of nets drying, barrels, crates, coils of rope, a lifebuoy; a walkway out on
    // its own piles with a rail, a ladder down to the water, and the dinghy tied up at its foot.
    s.surf('wood');
    for (const [x, z] of [
      [-9, -5],
      [9, -5],
      [-9, 5],
      [9, 5],
      [0, -5],
      [0, 5],
    ]) {
      s.cyl(0.32, 0.38, 5.2, x, -1.6, z, P.dwood, 6);
      weed(s, x, z, 0.36);
      s.surf('wood');
    }
    for (const x of [-9, 0, 9]) {
      rod(s, P.dwood, [x, -0.5, -5], [x, 3.2, 5], 0.16);
      rod(s, P.dwood, [x + 0.18, -0.5, 5], [x + 0.18, 3.2, -5], 0.16);
      s.box(0.5, 0.4, 14, x, 3.0, 0, P.dwood);
    }
    // (fourteen boards, a few centimetres apart)
    for (let i = 0; i < 14; i++) s.box(22 - (i % 3) * 0.3, 0.2, 0.92, (i % 3) * 0.15, 3.4, -6.5 + i * 1.0, i % 2 ? P.wood : i % 3 ? 0x7a5438 : 0x6a4a34);
    for (const [x, z, w, d] of [
      [-5.5, -1, 7, 6],
      [5, 1.5, 6, 6],
    ]) {
      const F = z + d / 2; // (the front wall's face)
      s.box(w + 0.4, 0.3, d + 0.4, x, 3.6, z, P.dwood);
      s.box(w, 3.6, d, x, 3.9, z, P.sand);
      // weatherboard (r14: the laps were six thin bands round the walls; now the boards drawn on each wall, 18 cm, running level:
      //  the cell's boards run along its `across`)
      for (const [nx, nz, len, cx, cz] of [
        [0, 1, w, x, z + d / 2],
        [0, -1, w, x, z - d / 2],
        [1, 0, d, x + w / 2, z],
        [-1, 0, d, x - w / 2, z],
      ])
        s.decal('planks', len, 3.6, cx, 5.7, cz, { n: [nx, 0, nz], rep: [Math.max(1, Math.round(len / 0.9)), 4], col: P.sand });
      for (const kx of [-1, 1]) for (const kz of [-1, 1]) s.box(0.3, 3.6, 0.3, x + (kx * w) / 2, 3.9, z + (kz * d) / 2, P.dwood);
      s.box(w + 0.2, 0.25, d + 0.2, x, 7.4, z, P.dwood);
      // the door: its frame, the door set back in it, a handle, and a step up to it
      for (const k of [-1, 1]) s.box(0.16, 2.5, 0.14, x + 1.4 + k * 0.63, 3.9, F + 0.07, P.dwood);
      s.box(1.42, 0.16, 0.14, x + 1.4, 6.24, F + 0.07, P.dwood);
      s.box(1.1, 2.2, 0.06, x + 1.4, 3.9, F + 0.03, 0x5a3d2c);
      for (const y of [4.4, 5.9]) s.box(1.0, 0.1, 0.04, x + 1.4, y, F + 0.08, P.dwood);
      s.surf('iron')
        .box(0.06, 0.18, 0.06, x + 1.85, 5.0, F + 0.11, P.black)
        .surf('wood');
      s.box(1.5, 0.12, 0.6, x + 1.4, 3.6, F + 0.35, P.dwood);
      // the windows: frame, a cross bar, the sill, the shutters swung back against the wall either side
      const win = (cx, cy, cz, ax) => {
        // (ax: the way the wall faces, +z or -x)
        const o = (u, v, t) => (ax === 'z' ? [cx + u, cy + v, cz + t] : [cx - t, cy + v, cz + u]),
          bx = (u, v, t, a, b, c, col) => {
            const p = o(u, v, t);
            if (ax === 'z') s.box(a, b, c, p[0], p[1], p[2], col);
            else s.box(c, b, a, p[0], p[1], p[2], col);
          };
        bx(0, -0.6, 0.06, 1.25, 1.25, 0.12, P.dwood);
        bx(0, -0.68, 0.14, 1.5, 0.08, 0.26, P.dwood);
        bx(0, -0.5, 0.15, 0.07, 1.0, 0.04, P.dwood);
        bx(0, -0.02, 0.15, 1.0, 0.07, 0.04, P.dwood);
        for (const k of [-1, 1]) bx(k * 1.0, -0.62, 0.1, 0.55, 1.2, 0.06, k > 0 ? P.teal : 0x2a8a86);
        const p = o(0, 0, 0.12);
        if (ax === 'z') g.box(1.0, 1.0, 0.04, p[0], p[1] - 0.5, p[2] + 0.005, G.warm);
        else g.box(0.04, 1.0, 1.0, p[0] - 0.005, p[1] - 0.5, p[2], G.warm);
      };
      win(x - 1.4, 5.6, F, 'z');
      win(x - w / 2, 5.6, z, 'x');
      s.surf('thatch');
      s.add(hipGeo(w + 1.6, d + 1.6, 2.8, Math.max(0.6, w - d + 1.2)), P.thatch, x, 7.6, z);
      s.box(Math.max(0.6, w - d + 1.2) + 0.4, 0.3, 0.4, x, 10.3, z, 0x9a7a3a);
      // the stove pipe up through the thatch, with its cap
      s.surf('iron');
      s.cyl(0.14, 0.14, 2.6, x + w / 4, 8.3, z - d / 5, P.black, 6);
      s.add(new ConeGeometry(0.3, 0.22, 6), P.black, x + w / 4, 11.1, z - d / 5);
      for (let k = 0; k < 3; k++) s.box(0.03, 0.2, 0.03, x + w / 4 + Math.cos(k * 2.09) * 0.2, 10.82, z - d / 5 + Math.sin(k * 2.09) * 0.2, P.black);
      s.surf('metal');
      s.box(0.5, 0.06, 0.06, x + 2.3, 6.4, F + 0.25, P.black);
      s.cyl(0.18, 0.2, 0.12, x + 2.5, 6.0, F + 0.5, P.black, 6);
      s.cyl(0.015, 0.015, 0.35, x + 2.5, 6.08, F + 0.5, P.black, 3);
      s.surf('wood');
      g.ball(0.2, x + 2.5, 5.75, F + 0.5, G.amber, 1, 1.3, 1, 5);
    }
    // on the deck: the net rack (two posts, a pole, the net hung over it to dry), barrels, crates, rope, a lifebuoy
    for (const z of [-2.6, 2.6]) s.box(0.16, 2.4, 0.16, -10.3, 3.6, z, P.dwood);
    s.cyl(0.07, 0.07, 5.6, -10.3, 6.0, 0, P.dwood, 5, Math.PI / 2, 0);
    s.surf('cloth');
    for (const k of [-1, 1]) s.add(new BoxGeometry(0.06, 1.7, 5.0), 0x5a6a52, -10.3 + k * 0.12, 5.15, 0, 0, 0, k * 0.09);
    s.add(new BoxGeometry(0.4, 0.12, 5.0), 0x4e5c48, -10.3, 6.05, 0);
    s.surf(null);
    barrel(s, -1.3, 3.6, -5.9);
    barrel(s, -0.6, 3.6, -6.3, 0.8, 0.27);
    crate(s, 9.6, 3.6, -5.6, 0.85, 0.2);
    crate(s, 9.7, 4.31, -5.5, 0.7, -0.3);
    crate(s, 10.4, 3.6, -4.6, 0.7, 0.5);
    coil(s, 11.3, 3.6, 1.2);
    coil(s, -2.2, 3.6, 6.3, 0.26);
    s.surf('wood').box(0.12, 1.6, 0.12, 9.0, 3.6, 2.3, P.dwood).surf(null);
    lifebuoy(s, 9.0, 4.7, 2.42);
    // the walkway out, on its own piles, with its rail and the ladder at its end
    s.surf('wood');
    for (const x of [13, 18, 22.5]) {
      for (const z of [-1.3, 1.3]) {
        s.cyl(0.24, 0.28, 5, x, -1.6, z, P.dwood, 5);
        weed(s, x, z, 0.26);
        s.surf('wood');
      }
      s.box(0.35, 0.3, 3, x, 3.1, 0, P.dwood);
    }
    for (let i = 0; i < 4; i++) s.box(14, 0.18, 0.7, 16, 3.4, -1.12 + i * 0.75, i % 2 ? P.wood : 0x7a5438);
    for (const z of [-1.4, 1.4]) {
      s.box(14, 0.1, 0.1, 16, 4.45, z, P.wood);
      s.box(14, 0.08, 0.08, 16, 4.0, z * 1.01, P.wood);
      for (let x = 9.5; x <= 22.5; x += 2.6) s.box(0.1, 1.0, 0.1, x, 3.55, z, P.dwood);
    }
    for (const k of [-1, 1]) s.box(0.1, 4.6, 0.1, 23.1, -1.0, k * 0.3, P.dwood);
    for (let y = -0.6; y < 3.4; y += 0.5) s.box(0.08, 0.06, 0.6, 23.1, y, 0, P.dwood);
    // the dinghy tied at the foot of the ladder, its painter up to the last pile
    if (!s.far) {
      const D = hullGeo({
        len: 4.2,
        w: (t) => 0.2 + 0.75 * Math.sin(Math.min(1, t / 0.45) * 1.5708) ** 0.8 - Math.max(0, t - 0.9) * 1.2,
        deck: 0.5,
        keel: -0.25,
        sheer: 0.25,
        top: P.teal,
        boot: 0x2e2a2a,
        deckCol: 0x8a6a48,
        rings: 7,
        flare: 0.2,
      });
      s.add(D.geo, [1, 1, 1], 24.6, -0.15, 1.6, 0, 0.12, 0);
      s.box(1.4, 0.06, 0.3, 24.6, 0.2, 1.7, P.wood, 0.12);
      s.surf('cloth');
      pipe(s, 0xcbb48a, [24.4, 0.45, -0.4], [22.75, 2.4, -1.1], 0.03, 3);
    }
    s.surf(null);
  };
  // (far: the same builder, what cannot be seen from there left out: `farFrom`)
  def('huts', hutsNear, { far: farFrom(hutsNear), cell: 2000 /* r15: fewer squares, fewer draws */ });
  const pierNear = (s, g) => {
    // A TIMBER PIER. (It was a plank on ten posts with four lamps; then the same in more pieces.) Piles driven in pairs, weed and
    // barnacles at the tide line, braced in X between each pair, a cap across their heads, two stringers and the deck boards,
    // a kerb each side; rubbing fenders down the outer face of the piles, with old tyres hung on them where boats lie; a rail
    // on posts; bollards at the end with rope round one, cleats along the kerbs, a ladder down to the water; lamps on posts
    // with their lanterns on brackets; a lifebuoy on its post, a bench, and fish boxes, barrels and a crate at the end.
    s.surf('wood');
    for (let x = -18; x <= 18; x += 9) {
      for (const z of [-2, 2]) {
        s.cyl(0.36, 0.42, 5.2, x, -1.8, z, P.dwood, 6);
        weed(s, x, z, 0.39);
        s.surf('wood');
        // (the fender: a timber down the outer face of the pile, standing proud of it and of the kerb)
        s.box(0.24, 4.6, 0.2, x, -1.0, Math.sign(z) * 2.48, 0x5a4030);
      }
      s.box(0.5, 0.45, 5.2, x, 2.9, 0, P.dwood);
      rod(s, P.dwood, [x, -0.8, -2], [x, 2.7, 2], 0.16);
      rod(s, P.dwood, [x + 0.18, -0.8, 2], [x + 0.18, 2.7, -2], 0.16);
    }
    for (const z of [-1.3, 1.3]) s.box(40, 0.35, 0.4, 0, 3.0, z, P.dwood);
    for (let i = 0; i < 6; i++) s.box(40 - (i % 2) * 0.4, 0.16, 0.78, (i % 2) * 0.2, 3.35, -2.1 + i * 0.84, i % 2 ? P.wood : i % 3 ? 0x7a5438 : 0x6a4a34);
    // (the deck boards are laid in lengths: the butt joints, a dark seam across, every few metres, alternate boards)
    for (let x = -16; x <= 16; x += 4) s.box(0.06, 0.02, 2.5, x + ((x / 4) % 2 ? 1 : 0), 3.505, x % 8 ? -0.9 : 0.9, 0x2a1e18);
    for (const z of [-2.4, 2.4]) {
      s.box(40, 0.22, 0.22, 0, 3.5, z, P.dwood);
      s.box(40, 0.12, 0.12, 0, 4.55, z, P.wood);
      s.box(40, 0.08, 0.08, 0, 4.05, z * 1.005, P.wood);
      for (let x = -19.5; x <= 19.5; x += 7.8) s.box(0.14, 1.0, 0.14, x, 3.6, z, P.dwood);
    }
    s.surf('iron');
    for (const z of [-1.6, 1.6]) {
      s.cyl(0.24, 0.3, 0.55, 19.2, 3.5, z, P.black, 6);
      s.cyl(0.32, 0.32, 0.1, 19.2, 4.05, z, P.black, 6);
    }
    // cleats on the kerbs, between the rail posts
    for (const x of [-12, 0, 12])
      for (const z of [-2.4, 2.4]) {
        s.box(0.5, 0.08, 0.1, x, 3.86, z, P.black);
        s.box(0.1, 0.14, 0.1, x, 3.72, z, P.black);
      }
    for (const k of [-1, 1]) s.box(0.07, 4.8, 0.07, 20.1, -1.2, k * 0.3, P.black);
    for (let y = -1; y < 3.6; y += 0.5) s.box(0.07, 0.05, 0.6, 20.1, y, 0, P.black);
    // tyres hung on the fenders where the boats come alongside
    s.surf('paint');
    for (const x of [-9, 9]) for (const z of [-2.7, 2.7]) s.add(new TorusGeometry(0.38, 0.13, 4, 8), 0x1e1d1f, x, 1.3, z, 0, 0, 0);
    s.surf(null);
    coil(s, 18.6, 3.51, 1.6, 0.26);
    s.surf('cloth').add(new TorusGeometry(0.3, 0.05, 3, 8), 0xcbb48a, 19.2, 3.85, 1.6, Math.PI / 2, 0, 0);
    // the lifebuoy on its post, a bench, the fish boxes, barrels and a crate at the end
    s.surf('wood').box(0.14, 1.7, 0.14, 4.0, 3.51, -2.15, P.dwood);
    lifebuoy(s, 4.0, 4.65, -2.0);
    s.surf('wood');
    s.box(2.2, 0.08, 0.5, -6, 4.0, 1.7, P.wood);
    s.box(2.2, 0.4, 0.06, -6, 4.2, 1.97, P.wood);
    for (const x of [-6.9, -5.1]) {
      s.box(0.08, 0.5, 0.5, x, 3.51, 1.72, P.dwood);
      s.box(0.08, 1.12, 0.08, x, 3.51, 2.02, P.dwood);
    }
    for (let k = 0; k < 3; k++)
      s.box(0.9, 0.32, 0.6, 15.6 + (k % 2) * 0.1, 3.51 + Math.floor(k / 2) * 0.32, -1.4 + (k % 2) * 0.62, k === 1 ? P.teal : 0x2a8a86);
    s.surf(null);
    barrel(s, 16.9, 3.51, 1.3);
    barrel(s, 16.3, 3.51, 1.75, 0.8, 0.27);
    crate(s, 14.6, 3.51, 1.5, 0.8, 0.3);
    for (let x = -15; x <= 15; x += 10) {
      s.surf('wood').cyl(0.1, 0.13, 4.2, x, 3.5, 2.45, P.dwood, 5).surf(null);
      s.surf('metal');
      s.box(0.08, 0.08, 0.7, x, 7.5, 2.1, P.black);
      s.cyl(0.02, 0.02, 0.3, x, 7.2, 1.85, P.black, 3);
      s.add(new ConeGeometry(0.34, 0.28, 6), P.black, x, 7.15, 1.85);
      for (let k = 0; k < 3; k++) s.box(0.04, 0.5, 0.04, x + Math.cos(k * 2.09) * 0.2, 6.48, 1.85 + Math.sin(k * 2.09) * 0.2, P.black);
      s.add(new ConeGeometry(0.22, 0.14, 6), P.black, x, 6.42, 1.85, Math.PI, 0, 0);
      s.surf(null);
      g.ball(0.18, x, 6.75, 1.85, G.amber, 1, 1.3, 1, 5);
    }
  };
  // (far: the same builder, what cannot be seen from there left out: `farFrom`)
  def('pier', pierNear, { far: farFrom(pierNear) });
  // A FISHING BOAT UNDER SAIL. (It was a half cylinder with a cone for a bow, then the same with a deck.) A planked hull
  // lofted through its stations with a sheer that rises to the bow and a dark boot below the waterline, the deck laid in it;
  // a wheelhouse aft with lit windows, an overhanging roof, a lifebuoy on its front and the running lights on its sides, the
  // exhaust stack behind; the mast stepped forward of it with its stays, the mainsail on its boom over the wheelhouse roof
  // and the jib to the stem head; fish boxes and a heap of net on the foredeck, fenders over the side, a lamp at the masthead.
  // Bow to -z; the water at y = 0 (it rides the swell: `bob`, and goes well under the water).
  const boatB = (s, g) => {
    const W = (t) => 0.25 + 2.0 * Math.sin(Math.min(1, t / 0.42) * 1.5708) ** 0.8 - Math.max(0, t - 0.85) * 1.6,
      H = hullGeo({
        len: 10,
        w: W,
        deck: 1.0,
        keel: -0.95,
        sheer: 0.55,
        top: P.white,
        boot: 0x2e2a2a,
        deckCol: 0x8a6a48,
        rings: s.far ? 6 : 10,
        flare: 0.2,
      });
    s.surf('wood');
    s.add(H.geo, [1, 1, 1]);
    const dk = (z) => H.deckAt((z + 5) / 10),
      D = dk(2.6);
    // the wheelhouse, its roof, its windows and lights, the lifebuoy, the stack
    s.surf('wood');
    s.box(2.6, 1.9, 2.4, 0, D - 0.05, 2.6, P.cream);
    s.box(3.0, 0.16, 2.9, 0, D + 1.85, 2.55, P.dwood);
    s.surf(null);
    g.box(2.2, 0.62, 0.06, 0, D + 1.0, 1.37, G.warm);
    for (const k of [-1, 1]) {
      g.box(0.06, 0.62, 1.4, k * 1.33, D + 1.0, 2.7, G.warm);
      g.box(0.08, 0.16, 0.16, k * 1.34, D + 1.55, 1.75, k > 0 ? G.green : G.red);
    }
    if (!s.far)
      s.surf('cloth')
        .add(new TorusGeometry(0.34, 0.08, 3, 8), P.red, 0.8, D + 0.65, 1.34)
        .surf(null);
    s.surf('metal').cyl(0.12, 0.12, 1.3, 0.8, D + 1.95, 3.5, P.black, 5);
    // the mast and its stays
    s.surf('wood').cyl(0.11, 0.15, 9.6, 0, dk(-1) - 0.05, -1, P.dwood, 5);
    s.add(new CylinderGeometry(0.07, 0.07, 3.9, 4), P.dwood, 0, D + 2.55, 0.95, Math.PI / 2, 0, 0);
    s.surf('metal');
    pipe(s, P.black, [0, D + 8.4, -1.05], [0, dk(-4.8) + 0.05, -4.85], 0.025, 3);
    pipe(s, P.black, [0, D + 8.4, -0.95], [0, dk(4.6) + 0.05, 4.6], 0.025, 3);
    // the sails: the main on the mast and the boom (over the wheelhouse roof), the jib on the forestay
    s.surf('cloth');
    const sail = (pts) => slab(pts, 0.05).rotateZ(Math.PI / 2);
    s.add(
      sail([
        [D + 2.6, -0.86],
        [D + 9.2, -0.86],
        [D + 2.6, 2.85],
      ]),
      P.white,
    );
    s.add(
      sail([
        [D + 8.0, -1.2],
        [dk(-4.6) + 0.45, -4.6],
        [D + 1.4, -1.55],
      ]),
      P.cream,
    );
    // on the foredeck: fish boxes, a heap of net; fenders over the side; the masthead lamp
    s.surf('wood');
    s.box(1.0, 0.45, 0.7, -0.7, dk(-2.4) - 0.05, -2.4, P.teal);
    s.box(1.0, 0.45, 0.7, -0.7, dk(-2.4) + 0.4, -2.4, P.teal);
    s.box(1.0, 0.45, 0.7, 0.65, dk(-2.6) - 0.05, -2.6, P.wood);
    s.surf('cloth').ball(0.8, 0.5, dk(-3.6) + 0.05, -3.6, 0x3d5a62, 1, 0.38, 1.1, 6);
    if (!s.far)
      for (const k of [-1, 1])
        for (const z of [-0.8, 1.6]) {
          const x = W((z + 5) / 10) * 1.02;
          s.add(new CylinderGeometry(0.16, 0.16, 0.6, 5), P.navy, k * (x + 0.14), dk(z) - 0.55, z);
        }
    s.surf(null);
    g.box(0.24, 0.3, 0.24, 0, D + 9.75, -1, G.amber);
  };
  def('boat', boatB, {
    far: farFrom(boatB),
    cell: 2000 /* r15: big squares: they were a few copies a square, each square its own draws; each copy still swaps far at its own distance */,
  });
  const junkNear = (s, g) => {
    // A FESTIVAL JUNK. (It was a squashed cylinder, two boxes and two red boards.) A wooden hull with its bow and its high
    // stern, eyes painted on its bows, a rail along the gunwales; the stern castle with its gallery and tiled roof and lit
    // windows, the rudder hung behind; two masts and a mizzen, each with its battened lugsail of red cloth on its yard, the
    // battens across it; and paper lanterns hung along a line from mast to mast. Bow to -z, the water at y = 0.
    const H = hullGeo({
      len: 30,
      w: (t) => 0.6 + 4.2 * Math.sin(Math.min(1, t / 0.45) * 1.5708) ** 0.7 - Math.max(0, t - 0.75) * 4,
      deck: 3.6,
      keel: -1.6,
      sheer: 1.6,
      top: 0x6a3a26,
      boot: 0x2e2420,
      deckCol: 0x8a6a48,
      rings: 12,
      flare: 0.15,
    });
    s.surf('wood');
    s.add(H.geo, [1, 1, 1]);
    const dk = (z) => H.deckAt((z + 15) / 30);
    for (const k of [-1, 1]) {
      s.box(0.15, 0.7, 26, k * 4.65, 3.6, 0, P.dwood);
      s.surf('paint');
      s.cyl(0.55, 0.55, 0.1, k * 2.6, dk(-12) - 1.2, -12, P.white, 8, 0, Math.PI / 2);
      s.cyl(0.28, 0.28, 0.12, k * 2.64, dk(-12) - 1.2, -12, P.black, 6, 0, Math.PI / 2);
      s.surf('wood');
    }
    // the stern castle
    s.box(8, 3.4, 8, 0, 3.6, 10, P.wood);
    s.box(8.8, 0.3, 8.8, 0, 7.0, 10, P.dwood);
    // (r14: the windows were boxes of light 7 cm proud; now framed windows laid on the castle's walls, lit behind)
    const jwin = (x, z, n) => {
      s.decal('window', 1.1, 1.0, x, 5.5, z, { n, col: P.dwood });
      g.decal('windowlit', 1.1, 1.0, x, 5.5, z, { n, col: G.warm, lift: 0.03, window: false });
    };
    for (const k of [-1, 1]) for (let z = 7; z <= 13; z += 2) jwin(k * 4, z, [k, 0, 0]);
    for (let x = -3; x <= 3; x += 2) jwin(x, 14, [0, 0, 1]);
    s.surf('tile');
    s.add(hipGeo(9.6, 9.6, 2.2, 3), P.terra, 0, 7.3, 10);
    s.surf('wood');
    s.box(0.5, 4.6, 2.6, 0, 0.3, 15.4, P.dwood); // (the rudder)
    s.box(6, 1.8, 5, 0, 3.6, -11, P.wood);
    s.box(6.4, 0.25, 5.4, 0, 5.4, -11, P.dwood);
    // masts, yards, sails (r13, issues/solstice-r13.md SOL-R2: "junk sails are flat red boards (give them battens, panels, seams,
    // slight billow, lit lanterns)"). Each sail is cloth now: a lugsail on one side of its mast, its yard peaked up aft,
    // seven bamboo battens across it, the cloth between each pair of battens bellied out to leeward and the whole sail cambered,
    // the panels in two reds a shade apart with a darker hem; a sheet from each batten's after end down to a block on the rail
    // (the junk's fan of sheetlets); the yard and the boom proud of the cloth. Both faces drawn (the cloth 5 cm thick).
    const junkSail = (sd, yb, yt, zf, w) => {
      const x0 = sd * 0.55;
      const NB = 6,
        NU = 4,
        NV = 2,
        peak = w * 0.1,
        top = (u) => yt + peak * u,
        at = (u, v) => {
          // u along the chord (luff 0, leech 1), v up the sail (boom 0, yard 1)
          const y = yb + (top(u) - yb) * v,
            z = zf + w * u,
            vb = v * NB - Math.floor(Math.min(v * NB, NB - 1e-6)),
            belly = Math.sin(Math.PI * u) * (0.36 * Math.sin(Math.PI * vb) + w * 0.035);
          return [x0 + sd * belly, y, z];
        };
      const pos = [],
        col = [];
      // (linear colours: the hull's red P.red and a shade under it, the hem darker)
      const A = [0.69, 0.035, 0.045],
        B = [0.52, 0.03, 0.04],
        HEM = [0.26, 0.015, 0.02];
      for (let face = 0; face < 2; face++) {
        // (face 0 is wound to look along -x, face 1 along +x, whichever side the sail is on)
        const off = face ? 0.025 : -0.025;
        for (let b = 0; b < NB; b++)
          for (let j = 0; j < NV; j++)
            for (let i = 0; i < NU; i++) {
              const u0 = i / NU,
                u1 = (i + 1) / NU,
                v0 = (b + j / NV) / NB,
                v1 = (b + (j + 1) / NV) / NB,
                q = [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)].map((p) => [p[0] + off, p[1], p[2]]),
                c = b === 0 ? HEM : b % 2 ? A : B;
              const tri = face ? [q[0], q[2], q[1], q[0], q[3], q[2]] : [q[0], q[1], q[2], q[0], q[2], q[3]];
              for (const p of tri) {
                pos.push(...p);
                col.push(...c);
              }
            }
      }
      const geo = new BufferGeometry();
      geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
      geo.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
      geo.computeVertexNormals();
      s.surf('cloth').add(geo, [1, 1, 1]);
      // the battens (bamboo, through the cloth where it lies flat), the yard and the boom heavier
      s.surf('wood');
      // (each in three straight lengths along the sail's camber: the line where the cloth lies on it)
      for (let b = 0; b <= NB; b++) {
        const v = b / NB,
          r = b === 0 || b === NB ? 0.13 : 0.08,
          us = [-0.03, 0.33, 0.67, 1.04];
        for (let k = 0; k < 3; k++) pipe(s, b === 0 || b === NB ? P.dwood : 0xb08a52, at(us[k], v), at(us[k + 1], v), r, 5);
      }
      // the sheetlets: from each batten's after end to a block on the rail
      s.surf('paint');
      const blk = zf + w > 12 ? [sd * 4.1, 7.45, 13.6] : [sd * 4.65, 4.45, zf + w * 1.05];
      for (let b = 1; b < NB; b++) {
        const e = at(1, b / NB);
        pipe(s, 0x3a2f24, [x0, e[1], e[2]], blk, 0.025, 3);
      }
      s.box(0.3, 0.3, 0.3, blk[0], blk[1] - 0.15, blk[2], P.dwood);
      s.surf('wood');
    };
    // (the main and the mizzen on the +x side of their masts, the middle sail on the -x side: the main's leech and the middle
    //  sail's luff overlap along the deck)
    for (const [z, h, w, sd] of [
      [-5, 26, 11, 1],
      [3, 20, 9, -1],
      [12.5, 13, 5, 1],
    ]) {
      const y0 = z > 10 ? 7.3 : 3.6;
      s.cyl(0.26, 0.4, h, 0, y0, z, P.dwood, 6);
      const sh = h * 0.68,
        yb = y0 + h - 1 - sh;
      // (the sail spans what the board did: chord w from z + 0.1 w - w / 2, from yb up to the yard)
      junkSail(sd, yb, yb + sh, z + w * 0.1 - w / 2, w);
      g.box(0.2, 0.2, 0.2, 0, y0 + h + 0.2, z, G.red);
    }
    // lanterns on a line from the main mast head to the mizzen's (they hung on nothing: the line is drawn now, each lantern on
    // a short cord from it)
    const lan = [];
    for (let i = 0; i < 5; i++) {
      const z = -3 + i * 1.6,
        y = 22 - i * 1.4 - Math.sin((i / 4) * 3.14) * 1.2;
      lan.push([z, y]);
      s.surf('cloth')
        .cyl(0.5, 0.5, 0.16, 0, y + 0.55, z, P.black, 6)
        .surf(null);
      g.ball(0.55, 0, y, z, G.amber, 1, 1.25, 1, 6);
    }
    s.surf('paint');
    {
      const pts = [[-5, 28.8], ...lan.map(([z, y]) => [z, y + 1.25]), [3, 22.8]];
      for (let i = 0; i + 1 < pts.length; i++) pipe(s, 0x2a2420, [0, pts[i][1], pts[i][0]], [0, pts[i + 1][1], pts[i + 1][0]], 0.03, 3);
      for (const [z, y] of lan) pipe(s, 0x2a2420, [0, y + 0.6, z], [0, y + 1.27, z], 0.02, 3);
    }
    s.surf(null);
  };
  // (far: the same builder, what cannot be seen from there left out: `farFrom`)
  // (no shadow: a junk lies out on open water, which takes no shadow (render/Ocean.js), clear of everything else by 22 m:
  //  its shadow pass was 41 thousand triangles of the Solstice frame shading nothing anyone could see)
  def('junk', junkNear, {
    far: farFrom(junkNear),
    cell: 2000 /* r15: big squares: they were a few copies a square, each square its own draws; each copy still swaps far at its own distance */,
  });
  def(
    'lighthouse',
    (s, g) => {
      // A LIGHTHOUSE. (It was five cylinders of red and white with a cone on top.) A stone plinth with its steps; a tapered
      // tower in bands of red and white, its door and the windows up its stair; a corbelled gallery with its rail; the lantern
      // room, glazed between iron mullions, the light inside; the domed cap with its vent and lightning rod.
      s.surf('masonry');
      s.cyl(5.6, 6, 1.6, 0, 0, 0, P.stone, 12);
      s.box(2.6, 0.5, 1.6, 0, 0, 6.2, P.stone);
      s.box(2.6, 0.5, 1.0, 0, 0.5, 6.0, P.stone);
      s.surf('plaster');
      for (let i = 0; i < 5; i++) {
        const y0 = 1.6 + i * 7.6,
          r0 = 4.6 - i * 0.48,
          r1 = 4.6 - (i + 1) * 0.48;
        s.cyl(r1, r0, 7.6, 0, y0, 0, i % 2 ? P.red : P.white, 12);
      }
      s.surf('wood');
      s.box(1.3, 2.4, 0.3, 0, 1.6, 4.55, P.dwood);
      s.surf('masonry');
      s.box(1.7, 0.3, 0.5, 0, 4.0, 4.6, P.stone);
      s.surf(null);
      for (let i = 0; i < 5; i++) {
        const y = 8 + i * 6.4,
          a = i * 1.9 + 0.4,
          r = 4.6 - ((y - 1.6) / 7.6) * 0.48 + 0.03;
        g.box(0.6, 1.0, 0.1, Math.sin(a) * r, y, Math.cos(a) * r, G.warm, a);
      }
      // the gallery
      s.surf('masonry');
      s.cyl(3.9, 2.3, 1.2, 0, 39.6, 0, P.stone, 12);
      s.cyl(4.0, 4.0, 0.3, 0, 40.8, 0, P.stone, 12);
      s.surf('metal');
      for (let i = 0; i < 16; i++) s.box(0.07, 1.0, 0.07, Math.cos(i * 0.3927) * 3.85, 41.1, Math.sin(i * 0.3927) * 3.85, P.black);
      s.add(new TorusGeometry(3.85, 0.06, 3, 16), P.black, 0, 42.1, 0, Math.PI / 2, 0, 0);
      // the lantern room
      s.cyl(2.6, 2.6, 0.6, 0, 41.1, 0, P.red, 10);
      g.cyl(2.2, 2.2, 3.2, 0, 41.7, 0, [2.4, 2.3, 1.9], 10);
      for (let i = 0; i < 10; i++) s.box(0.12, 3.2, 0.12, Math.cos(i * 0.628) * 2.25, 41.7, Math.sin(i * 0.628) * 2.25, P.black);
      s.cyl(2.5, 2.5, 0.25, 0, 44.9, 0, P.black, 10);
      s.dome(2.5, 0, 45.1, 0, P.red, 0.8, 10);
      s.ball(0.45, 0, 47.2, 0, P.black, 1, 1, 1, 6);
      s.cyl(0.05, 0.05, 2.4, 0, 47.5, 0, P.black, 4);
      s.surf(null);
    },
    { cast: true },
  );
  // (THE REVIEW OF 11 DECEMBER, second pass: the rest of the first props made, each one two to five boxes. Each keeps its
  //  size and where its foot is.)
  // A LOW-RISE CITY BLOCK. (It was a box of windows with a smaller box on it.) At the street, shops in a stone base: glazed
  // fronts lit from inside between mullions over stall risers, a fascia band over them with lit lettering, striped awnings off
  // arms, recessed doors. Above, three floors: the wall carried on piers that stand proud between the windows, a stone sill course
  // and a lintel band at every floor so each window sits back in its bay, balconies with rails on the street front, air units on
  // brackets at the back; a bracketed cornice; the penthouse set back behind a coped parapet. On the roof the lift head with its
  // door, a water tank on legs with its ladder, a rack of solar panels, condensers and an aerial with its lamp. Footprint as
  // before (26.5 by 22.5), its foot at y = 0, street fronts at +z and -z.
  const blockB = (s, g) => {
    const WIN = [1.05, 0.66, 0.3],
      SHOP = [1.3, 1.0, 0.6];
    s.surf('masonry').box(26.5, 3.6, 22.5, 0, 0, 0, P.stone);
    s.box(26.9, 0.4, 22.9, 0, 0, 0, P.dstone);
    s.surf('plaster').box(26, 14.0, 22, 0, 3.6, 0, P.cream);
    // the shop fronts: glass between mullions over risers, the fascia and its letters, the doors
    for (const k of [-1, 1]) {
      const z = k * 11.25;
      for (const x0 of [-7, 6]) {
        const x = k * x0;
        g.box(7, 2.0, 0.1, x, 0.9, z + k * 0.04, SHOP);
        s.surf('metal');
        s.box(7.3, 0.9, 0.2, x, 0.02, z + k * 0.08, P.dsteel);
        s.box(0.12, 2.1, 0.16, x, 0.9, z + k * 0.12, P.dsteel);
        s.box(7.3, 0.12, 0.16, x, 2.9, z + k * 0.12, P.dsteel);
        s.box(7.6, 0.55, 0.3, x, 3.05, z + k * 0.15, P.navy);
        g.box(4.2, 0.3, 0.06, x, 3.18, z + k * 0.32, k > 0 ? G.amber : G.white);
        s.surf(null);
      }
      s.surf('metal')
        .box(1.8, 2.7, 0.3, k * -0.6, 0.02, z - k * 0.05, P.dwood)
        .surf(null);
      g.box(0.6, 0.25, 0.06, k * -0.6, 2.85, z + k * 0.12, PORT);
    }
    for (const [x, c] of [
      [-7, P.terra],
      [6, P.teal],
    ])
      for (const k of [-1, 1]) {
        s.surf('cloth')
          .add(new BoxGeometry(8, 0.1, 2.4), k > 0 ? c : P.red, k * x, 3.55, k * 12.35, k * 0.35, 0, 0)
          .surf('metal');
        s.surf(null);
      }
    // the floors: sill course and lintel band round the block, the piers between the bays, the windows sitting back
    s.surf('masonry');
    for (let f = 0; f < 3; f++) {
      const y = 5.2 + f * 4.2;
      s.box(26.36, 0.2, 22.36, 0, y - 0.25, 0, P.sand);
      s.box(26.2, 0.32, 22.2, 0, y + 1.95, 0, P.sand);
      // (r14 decals: each window a framed 'window' on the wall and its lit panes over it, 4 triangles for a 12-triangle glow box
      //  that had no frame; the helper "decal" proved this on this prop)
      for (const k of [-1, 1]) {
        for (let i = -3; i <= 3; i++) {
          s.decal('window', 1.9, 1.7, i * 3.5, y + 0.85, k * 11, { n: [0, 0, k], col: 0xd9d4c8 });
          g.decal('windowlit', 1.9, 1.7, i * 3.5, y + 0.85, k * 11, { n: [0, 0, k], col: WIN, lift: 0.03 });
        }
        for (let i = -2; i <= 2; i++) {
          s.decal('window', 1.9, 1.7, k * 13, y + 0.85, i * 3.9, { n: [k, 0, 0], col: 0xd9d4c8 });
          g.decal('windowlit', 1.9, 1.7, k * 13, y + 0.85, i * 3.9, { n: [k, 0, 0], col: WIN, lift: 0.03 });
        }
      }
    }
    s.surf('plaster');
    if (!s.far)
      for (let i = -3; i <= 4; i++)
        for (const k of [-1, 1]) if (i === -3 || i === 4 || i % 2 === 0) s.box(0.7, 13.6, 0.36, -12.25 + (i + 3) * 3.5, 3.7, k * 11.1, P.cream);
    if (!s.far) for (let i = -2; i <= 3; i += 5) for (const k of [-1, 1]) s.box(0.36, 13.6, 0.7, k * 13.1, 3.7, -9.75 + (i + 2) * 3.9, P.cream);
    // balconies on the +z front, the middle three bays, the upper two floors
    s.surf('metal');
    for (let i = -1; i <= 1 && !s.far; i++) {
      const y = 5.2 + 2 * 4.2 - 0.45,
        x = i * 3.5;
      s.surf('concrete').box(2.8, 0.18, 1.2, x, y, 11.75, P.stone).surf('metal');
      s.box(2.8, 0.06, 0.06, x, y + 1.05, 12.32, P.dsteel);
      s.box(2.7, 0.75, 0.03, x, y + 0.25, 12.3, P.navy);
      s.box(0.06, 0.87, 0.06, x - 1.37, y + 0.18, 12.32, P.dsteel);
      s.box(0.06, 0.87, 0.06, x + 1.37, y + 0.18, 12.32, P.dsteel);
    }
    // air units on brackets at the back (-z)
    for (const [x, f] of [
      [-8.75, 0],
      [8.75, 2],
    ]) {
      if (s.far) break;
      const y = 5.2 + f * 4.2 - 0.9;
      s.box(1.0, 0.65, 0.55, x, y, -11.55, P.steel);
      s.decal('fan', 0.5, 0.5, x, y + 0.33, -11.825, { n: [0, 0, -1], col: P.steel, lift: 0.01 });
      s.box(0.9, 0.06, 0.5, x, y - 0.06, -11.5, P.dsteel);
    }
    // the cornice on its brackets, the penthouse behind its coped parapet
    s.surf('masonry');
    s.box(27, 0.6, 23, 0, 17.6, 0, P.sand);
    s.box(27.4, 0.18, 23.4, 0, 18.2, 0, P.sand);
    s.box(26.6, 1.0, 0.3, 0, 18.38, 11.15, P.cream).box(26.6, 1.0, 0.3, 0, 18.38, -11.15, P.cream);
    s.box(0.3, 1.0, 22.0, 13.15, 18.38, 0, P.cream).box(0.3, 1.0, 22.0, -13.15, 18.38, 0, P.cream);
    s.box(26.8, 0.12, 0.5, 0, 19.38, 11.15, P.sand).box(26.8, 0.12, 0.5, 0, 19.38, -11.15, P.sand);
    s.box(0.5, 0.12, 22.2, 13.15, 19.38, 0, P.sand).box(0.5, 0.12, 22.2, -13.15, 19.38, 0, P.sand);
    s.surf('plaster').box(20, 4.6, 16, 0, 18.38, 0, P.sand);
    for (let i = -3; i <= 3; i++) {
      s.decal('window', 1.6, 1.5, i * 2.6, 20.75, 8, { col: 0xd9d4c8 });
      g.decal('windowlit', 1.6, 1.5, i * 2.6, 20.75, 8, { col: WIN, lift: 0.03 });
    }
    for (let i = -2; i <= 2; i++) {
      s.decal('window', 1.6, 1.5, 10, 20.75, i * 2.8, { n: [1, 0, 0], col: 0xd9d4c8 });
      g.decal('windowlit', 1.6, 1.5, 10, 20.75, i * 2.8, { n: [1, 0, 0], col: WIN, lift: 0.03 });
    }
    s.surf('concrete').box(20.6, 0.4, 16.6, 0, 22.98, 0, P.stone);
    // on the roof
    s.box(4.4, 3.2, 4.4, 6, 23.38, 3, P.dsteel);
    s.decal('hatch', 1.0, 2.1, 6, 24.43, 5.2, { col: P.navy });
    g.box(0.4, 0.15, 0.06, 6, 25.65, 5.26, PORT);
    s.surf('wood').cyl(1.6, 1.6, 2.4, -6, 25.4, -4, P.wood, 8);
    s.surf('metal');
    s.cone(1.75, 0.9, -6, 27.8, -4, P.dsteel, 8);
    for (const [x, z] of [
      [-7.1, -5.1],
      [-4.9, -5.1],
      [-7.1, -2.9],
      [-4.9, -2.9],
    ])
      s.box(0.18, 2.05, 0.18, x, 23.38, z, P.dsteel);
    s.box(2.4, 0.15, 2.4, -6, 25.25, -4, P.dsteel);
    for (const k of [-1, 1]) s.box(0.05, 4.3, 0.05, -6 + k * 0.22, 23.38, -2.3, P.dsteel);
    for (let y = 24.2; y < 27.6; y += 1.0) s.box(0.5, 0.04, 0.05, -6, y, -2.3, P.dsteel);
    s.box(4.4, 0.05, 1.7, -3.9, 24.3, 5.0, P.navy, 0, -0.5);
    for (const x of [-5.9, -1.9]) s.box(0.06, 0.9, 0.06, x, 23.38, 5.6, P.dsteel);
    for (const x of [1.0, 2.8]) {
      s.box(1.4, 1.0, 1.0, x, 23.38, -5.5, P.steel);
      s.decal('fan', 0.8, 0.8, x, 24.38, -5.5, { n: [0, 1, 0], col: P.dsteel });
    }
    s.cyl(0.06, 0.1, 6, 8, 23.38, -5.5, P.dsteel, 5);
    s.box(1.2, 0.04, 0.04, 8, 27.5, -5.5, P.dsteel);
    s.surf(null);
    g.box(0.3, 0.3, 0.3, 8, 29.4, -5.5, G.red);
  };
  def('block', blockB, { cast: true, far: farFrom(blockB) });
  // THE ROOF OF A TOWER, made for a roof 30 m square (y = 0 is the top of the parapet) and drawn the size of the tower it is put on,
  // its height the tower's own scale (scenery/Solstice.js). (It was boxes scaled a hundred times: "towercap: plant rooms,
  // radiators, aerials, landing pads with lights, water tanks: no bare boxes".) The roof in membrane on a curb inside the
  // parapet; a plant room with louvred walls, its door and lamp, exhaust fans on its roof; a bank of dry coolers, each with its
  // fans in their shrouds, on a steel frame; a water tank on legs with its ladder; the lift overrun with its door; a landing pad
  // raised on a steel deck in the free corner with its painted ring, its edge lights and the stair up to it; an aerial mast
  // with its crossarms, a dish and the obstruction lamp. (A strip across the middle, z -4.5..3.5, is left clear: a tall tower
  // may carry a billboard there.)
  const towercapB = (s, g, pad = true) => {
    s.surf('concrete').box(28.6, 0.16, 28.6, 0, -0.1, 0, P.dsteel);
    s.surf('metal');
    // the plant room
    s.box(10, 4.2, 7, -7.5, 0, -8.5, P.concrete);
    s.box(10.5, 0.3, 7.5, -7.5, 4.2, -8.5, P.dsteel);
    s.decal('louvre', 8.4, 2.8, -7.5, 2.2, -5.0, { n: [0, 0, -1], rep: [3, 1], col: P.steel }); // (r14: six slat boxes -> one decal)
    s.box(1.2, 2.3, 0.12, -11, 0, -4.98, P.navy);
    g.box(0.4, 0.15, 0.06, -11, 2.5, -4.9, PORT);
    for (const x of [-10, -5]) {
      s.cyl(0.9, 0.9, 0.9, x, 4.5, -8.5, P.steel, s.far ? 5 : 7);
      s.cone(1.05, 0.5, x, 5.4, -8.5, P.dsteel, s.far ? 5 : 7);
    }
    // the dry coolers on their frame, fans up
    s.box(12, 0.4, 4.4, 5.5, 1.4, -10, P.dsteel);
    for (const x of [0.5, 10.5]) for (const z of [-11.9, -8.1]) s.box(0.3, 1.4, 0.3, x, 0, z, P.dsteel);
    for (let i = 0; i < 3; i++) {
      const x = 1.5 + i * 4;
      s.box(3.8, 1.6, 4.0, x, 1.8, -10, P.steel);
      if (s.far) continue;
      s.add(new CylinderGeometry(1.5, 1.5, 0.45, 8, 1, true), P.dsteel, x, 3.62, -10);
      s.decal('fan', 2.8, 2.8, x, 3.4, -10, { n: [0, 1, 0], col: P.steel }); // (r14: the fan in its shroud, for a disc and a blade box)
    }
    // the water tank on legs, its ladder
    s.surf('wood').cyl(2.0, 2.0, 3.0, 9, 3.2, 5.5, P.wood, s.far ? 6 : 9);
    s.surf('metal');
    if (!s.far) s.add(new TorusGeometry(2.03, 0.06, 3, 9), P.dsteel, 9, 4.7, 5.5, Math.PI / 2, 0, 0);
    s.cone(2.15, 1.0, 9, 6.2, 5.5, P.dsteel, s.far ? 6 : 9);
    for (const [x, z] of [
      [7.6, 4.1],
      [10.4, 4.1],
      [7.6, 6.9],
      [10.4, 6.9],
    ])
      s.box(0.22, 3.2, 0.22, x, 0, z, P.dsteel);
    s.box(3.2, 0.16, 3.2, 9, 3.04, 5.5, P.dsteel);
    for (const k of [-1, 1]) s.box(0.05, 6.2, 0.05, 6.9, 0, 5.5 + k * 0.25, P.dsteel);
    if (!s.far) for (let y = 0.5; y < 6; y += 0.6) s.box(0.05, 0.04, 0.5, 6.9, y, 5.5, P.dsteel);
    // the lift overrun
    s.box(4, 3.2, 4.4, 1.5, 0, 5.8, P.concrete);
    s.box(4.3, 0.2, 4.7, 1.5, 3.2, 5.8, P.dsteel);
    s.box(1.1, 2.2, 0.1, 1.5, 0, 8.03, P.navy);
    // the landing pad on its deck, in the free corner (-x, +z) (not where a road passes over the roof: `towercapb`, below)
    if (pad) {
      const cx = -8.4,
        cz = 9.0,
        R = 5.2;
      for (const [x, z] of [
        [-3.6, -3.6],
        [3.6, -3.6],
        [-3.6, 3.6],
        [3.6, 3.6],
      ])
        s.box(0.4, 1.5, 0.4, cx + x, 0, cz + z, P.dsteel);
      s.add(
        slab(
          Array.from({ length: 8 }, (_, i) => [cx + Math.cos((i + 0.5) * 0.785) * R, cz + Math.sin((i + 0.5) * 0.785) * R]),
          0.3,
        ),
        P.dsteel,
        0,
        1.65,
        0,
      );
      // (r14 decals v2: the painted ring was eight white boxes and the H three gold ones: the 'helipad' ring and the 'helih' H)
      s.decal('helipad', 7, 7, cx, 1.8, cz, { n: [0, 1, 0], col: P.white });
      s.decal('helih', 3, 3, cx, 1.8, cz, { n: [0, 1, 0], col: P.gold, lift: 0.03 });
      s.surf('metal');
      for (let i = 0; i < 8; i++) {
        const a = (i + 0.5) * 0.785;
        g.box(0.25, 0.12, 0.25, cx + Math.cos(a) * (R - 0.4), 1.8, cz + Math.sin(a) * (R - 0.4), i % 2 ? G.green : G.white);
      }
      if (!s.far) for (let k = 0; k < 4; k++) s.box(0.9, 0.12, 0.4, cx + 5.5, 0.3 + k * 0.38, cz - 1.2 + k * 0.45, P.steel);
    }
    // the aerial mast, its crossarms, a dish, its lamp
    s.cyl(0.12, 0.2, 12, 10, 0, 11, P.dsteel, 5);
    for (const y of [7.5, 10]) s.box(2.4, 0.08, 0.08, 10, y, 11, P.dsteel);
    if (!s.far) s.add(new CylinderGeometry(0.9, 0.2, 0.4, 8, 1, true), P.white, 10.5, 5.5, 11, 0, 0, -1.2);
    g.ball(0.25, 10, 12.2, 11, G.red, 1, 1, 1, 5);
    s.surf(null);
  };
  def('towercap', towercapB, { far: farFrom(towercapB), cell: 2000 /* r16: bigger squares, fewer draws; each copy still swaps far at its own distance */ });
  // (the same roof without its landing pad, for a tower with the road passing over it: nothing could lift off from there. Its
  //  corner holds a second bank of dry coolers instead)
  const towercapNoPad = (s, g) => {
    towercapB(s, g, false);
    s.surf('metal');
    s.box(9, 0.4, 4.4, -8.5, 1.4, 9, P.dsteel);
    for (const x of [-12.5, -4.5]) for (const z of [7.1, 10.9]) s.box(0.3, 1.4, 0.3, x, 0, z, P.dsteel);
    for (let i = 0; i < 2; i++) s.box(3.8, 1.6, 4.0, -10.5 + i * 4, 1.8, 9, P.steel);
    s.surf(null);
  };
  def('towercapb', towercapNoPad, { far: farFrom(towercapNoPad) });
  def('neon', (s, g) => {
    // A BLADE SIGN, hung out from a tower's wall (the wall is just behind x = 0). (It was two lit slabs in the air, standing into
    // the wall.) A steel case on two brackets bolted to the wall, its faces dark, with the letters in neon on both faces and a
    // tube of light round each edge; and a lit star on a stalk over the top.
    s.surf('metal');
    s.box(1.0, 6.4, 0.34, 0.6, -0.2, 0, P.dsteel);
    s.box(1.08, 0.1, 0.4, 0.6, -0.3, 0, P.steel);
    s.box(1.08, 0.1, 0.4, 0.6, 6.2, 0, P.steel);
    for (const y of [0.3, 5.6]) {
      s.box(0.42, 0.14, 0.14, -0.06, y, 0, P.steel);
      s.box(0.05, 0.4, 0.4, -0.25, y - 0.13, 0, P.steel);
      rod(s, P.steel, [-0.2, y - 0.6, 0], [0.1, y, 0], 0.05);
    }
    s.cyl(0.04, 0.05, 1.4, 0.6, 6.3, 0, P.steel, 4);
    s.surf(null);
    for (const z of [-0.185, 0.185]) {
      for (let i = 0; i < 6; i++) g.box(0.5, 0.5, 0.04, 0.6 + (i % 2 ? 0.04 : -0.04), 0.35 + i * 0.95, z, i % 3 === 1 ? G.cyan : G.pink);
      g.box(0.06, 6.0, 0.04, 0.16, 0, z, G.cyan);
      g.box(0.06, 6.0, 0.04, 1.04, 0, z, G.cyan);
      g.box(0.94, 0.06, 0.04, 0.6, 0.0, z, G.cyan);
      g.box(0.94, 0.06, 0.04, 0.6, 5.94, z, G.cyan);
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 6.283;
      g.add(new BoxGeometry(0.12, 0.55, 0.08), G.pink, 0.6 + Math.sin(a) * 0.26, 7.95 + Math.cos(a) * 0.26, 0, 0, 0, -a);
    }
    g.ball(0.16, 0.6, 7.95, 0, G.white, 1, 1, 1, 5);
  });
  // A BRIDGE BETWEEN TWO TOWERS, sixty metres long along x and drawn as long as the gap it spans (scenery/Solstice.js puts
  // each one between two towers that stand there). (It was a box in a box, then a box with a truss under it.) A glazed gallery
  // on a deep floor beam: the beam lofted in chamfered plate with an amber light strip along each edge; the glazing lit from
  // inside between mullions every three metres, a dark spandrel at its foot and a handrail line across it; the roof lofted
  // over it with eaves, a ridge of solar plate, red aviation lamps along it; under the floor a truss of two planes, chords,
  // posts and diagonals, braced across underneath. Its collars (`skycollar`, not stretched) are set at each wall.
  const skybridgeB = (s, g) => {
    s.surf('metal');
    s.add(
      loft([
        { z: -30, pts: oct(5.6, 0.9, 0.25, -0.45) },
        { z: 30, pts: oct(5.6, 0.9, 0.25, -0.45) },
      ]).rotateY(Math.PI / 2),
      P.navy,
    );
    for (const k of [-1, 1]) {
      g.box(60, 0.12, 0.06, 0, -0.42, k * 2.83, G.amber);
      s.box(60, 0.5, 0.12, 0, 0, k * 2.4, P.dsteel); // (the spandrel at the foot of the glass)
      s.box(60, 0.08, 0.1, 0, 1.0, k * 2.47, P.dsteel); // (the handrail line)
    }
    g.box(59.8, 2.4, 4.7, 0, 0.5, 0, [1.15, 0.9, 0.58]);
    for (let i = 0; i <= 20; i++) for (const k of [-1, 1]) s.box(0.22, 2.9, 0.22, -30 + i * 3, 0, k * 2.4, P.dsteel);
    s.add(
      loft([
        {
          z: -30,
          pts: [
            [-2.95, 2.9],
            [2.95, 2.9],
            [2.95, 3.15],
            [2.1, 3.75],
            [-2.1, 3.75],
            [-2.95, 3.15],
          ],
        },
        {
          z: 30,
          pts: [
            [-2.95, 2.9],
            [2.95, 2.9],
            [2.95, 3.15],
            [2.1, 3.75],
            [-2.1, 3.75],
            [-2.95, 3.15],
          ],
        },
      ]).rotateY(Math.PI / 2),
      P.steel,
    );
    s.box(60, 0.06, 2.6, 0, 3.75, 0, P.navy);
    for (let x = -24; x <= 24; x += 12) g.box(0.3, 0.3, 0.3, x, 3.81, 0, G.red);
    // the truss under the floor: two planes, braced across
    for (const k of [-1, 1]) {
      s.box(60, 0.32, 0.32, 0, -3.0, k * 2.2, P.dsteel);
      for (let i = 0; i <= 6; i++) s.box(0.26, 2.1, 0.26, -30 + i * 10, -2.75, k * 2.2, P.dsteel);
      for (let i = 0; i < 6; i++) bar(s, P.steel, [-30 + i * 10, i % 2 ? -0.9 : -2.84, k * 2.2], [-20 + i * 10, i % 2 ? -2.84 : -0.9, k * 2.2], 0.2);
    }
    for (let i = 0; i < 6; i++) bar(s, P.steel, [-30 + i * 10, -2.95, -2.2], [-20 + i * 10, -2.95, 2.2], 0.16);
    s.surf(null);
  };
  def('skybridge', skybridgeB, { far: farFrom(skybridgeB), cell: 2000 /* r16: bigger squares, fewer draws; each copy still swaps far at its own distance */ });
  // the COLLAR of a sky bridge where it enters a tower's wall (+x into the wall): an armoured portal in chamfered plate round the
  // end of the gallery, a red belt round it, a lamp over the door, the bearing it sits on.
  const skycollarB = (s, g) => {
    s.surf('metal');
    s.add(
      loft([
        { z: -1.6, pts: oct(6.2, 5.6, 0.8, 0.95) },
        { z: -1.1, pts: oct(6.6, 6.0, 0.9, 0.95) },
        { z: 0.8, pts: oct(6.6, 6.0, 0.9, 0.95) },
      ]).rotateY(Math.PI / 2),
      P.cream,
    );
    s.surf('paint').add(
      loft([
        { z: -0.75, pts: oct(6.72, 6.12, 0.92, 0.95) },
        { z: -0.35, pts: oct(6.72, 6.12, 0.92, 0.95) },
      ]).rotateY(Math.PI / 2),
      P.red,
    );
    s.surf('metal');
    s.box(1.6, 1.0, 4.4, -0.2, -3.0, 0, P.dsteel);
    g.box(0.06, 0.16, 1.4, -1.63, 3.3, 0, PORT);
    s.surf(null);
  };
  def('skycollar', skycollarB, { far: farFrom(skycollarB) });
  def(
    'grandstand',
    (s, g) => {
      // A GRANDSTAND. (It was eight slabs, a wall and a board on four poles.) Eight tiers of concrete with a seat back along the
      // rear of each (the crowd sits on the tiers where it always did), a parapet with a rail along the front, stepped screens
      // closing the ends and a stair down each; the concourse at the top against the back wall; and the roof: four columns
      // carrying cantilevered beams with tie rods back to their heads, the sheeting on the beams, a fascia, the lamps under it,
      // and the commentary box on the concourse, glazed and lit.
      s.surf('concrete');
      for (let i = 0; i < 8; i++) s.box(44, 1.2, 2.2, 0, i * 1.2, -i * 2.2, P.concrete);
      s.box(44, 0.4, 2.6, 0, 9.4, -17.4, P.concrete);
      s.box(44.6, 1.6, 0.3, 0, 0, 1.25, P.concrete);
      for (const k of [-1, 1]) {
        for (let i = 0; i < 8; i++) s.box(0.3, 2.2, 2.2, k * 22.15, i * 1.2, -i * 2.2, P.concrete);
        s.box(0.3, 2.4, 2.6, k * 22.15, 9.4, -17.4, P.concrete);
        for (let i = 0; i < 8; i++) s.box(1.3, 0.3, 2.2, k * 23.0, i * 1.2 + 0.9, -i * 2.2, P.concrete);
        s.box(1.3, 10.2, 0.3, k * 23.0, 0, -18.0, P.concrete);
      }
      s.surf('paint');
      for (let i = 0; i < 8; i++) s.box(43.4, 0.45, 0.1, 0, i * 1.2 + 1.2, -i * 2.2 - 0.98, i % 2 ? P.teal : P.red);
      s.surf('metal');
      s.box(44.6, 0.08, 0.08, 0, 2.2, 1.25, P.steel);
      for (let x = -22; x <= 22; x += 5.5) s.box(0.07, 0.6, 0.07, x, 1.6, 1.25, P.steel);
      s.box(44, 11, 1, 0, 0, -18.7, P.dsteel);
      // (r13 review: the back of the stand was one flat plate 44 m by 11. Pilasters up it with a band across, as the hoverstands have)
      for (let x = -20; x <= 20.1; x += 5) s.box(0.8, 11, 0.45, x, 0, -19.4, P.steel);
      s.box(44.4, 0.45, 0.4, 0, 5.2, -19.38, P.steel);
      // the roof
      for (const x of [-21, -7, 7, 21]) {
        s.cyl(0.4, 0.45, 18, x, 0, -18, P.dsteel, 8);
        rod(s, P.dsteel, [x, 15.6, -18.4], [x, 14.6, 0.6], 0.55);
        pipe(s, P.steel, [x, 17.8, -18], [x, 15.0, -6], 0.08, 4);
      }
      s.add(new BoxGeometry(46, 0.3, 20), P.steel, 0, 15.6, -8.9, -0.053, 0, 0);
      s.box(46, 1.1, 0.3, 0, 14.0, 1.15, P.dsteel);
      for (let x = -20; x <= 20; x += 8) {
        s.box(2.6, 0.3, 0.7, x, 14.25, -1.2, P.dsteel);
        g.box(2.4, 0.25, 0.5, x, 14.05, -1.2, G.white);
      }
      // the commentary box
      s.box(10, 3.4, 2.6, 0, 9.8, -17.0, P.cream);
      s.box(10.4, 0.25, 3.0, 0, 13.2, -17.0, P.dsteel);
      for (let i = 0; i < 5; i++) g.box(1.7, 1.4, 0.1, -3.8 + i * 1.9, 11.3, -15.67, [1.2, 1.25, 1.3]);
      s.surf(null);
    },
    { cast: true },
  );
  // A FLOATING GRANDSTAND (r13, SOL-G12: it read as "a thin flat panel with an orange outline" from the road): a ship's hull under
  // stepped tiers, a roof on masts, four lift pods at its corners (src/world/props/hoverstand.js).
  // (no shadow: they hang over open water, which takes none (render/Ocean.js), and over the road at a height where the cascades
  //  spend most on them; with 32 put up, their shadow passes were most of their cost at the start line. A far version: the same
  //  builder with its small parts left out (frames, aisles, pilasters, ties, seams, lamps), outline and bands kept)
  def('hoverstand', (s, g) => hoverstand(s, g, false, { P, G, loft, bar, pipe }), {
    glowAnim: 'throb',
    air: 'four lift pods underneath',
    far: (s) => hoverstand(s, null, true, { P, G, loft, bar, pipe }),
    // (cut into squares of 250 m: in squares of 500 the far version never took over round the start, where most of them are)
    cell: 250,
  });
  def(
    'tent',
    (s, g) => {
      // THE BIG TOP. (Its roof was twelve narrow pyramids leaning together.) A round wall in red and white stripes; a conical
      // roof in gores of red and white that sags between its quarter poles, a scalloped valance round its eave, the king pole
      // through its crown with the flag on it; guy ropes from the eave out to their stakes; the entrance under its canopy, lit
      // from inside; and a string of lamps round the eave.
      s.surf('cloth');
      for (let i = 0; i < 16; i++) {
        const p0 = (i / 16) * 6.283,
          dp = 6.283 / 16;
        s.add(new LatheGeometry([new Vector2(12.6, 0), new Vector2(12.5, 7.2)], 2, p0, dp), i % 2 ? P.red : P.white);
        s.add(
          new LatheGeometry(
            [
              [12.9, 7.0],
              [9.5, 12.4],
              [5.2, 17.6],
              [1.2, 21.6],
              [0.5, 22.2],
            ].map(([r, y]) => new Vector2(r, y)),
            2,
            p0,
            dp,
          ),
          i % 2 ? P.white : P.red,
        );
        s.add(
          new ConeGeometry(0.75, 0.9, 3),
          i % 2 ? P.red : P.gold,
          Math.sin(p0 + dp / 2) * 12.95,
          6.5,
          Math.cos(p0 + dp / 2) * 12.95,
          Math.PI,
          p0,
          0,
          1,
          1,
          0.15,
        );
      }
      s.surf('wood');
      s.cyl(0.25, 0.3, 7.2, 0, 21.4, 0, P.dwood, 6);
      s.surf('cloth');
      s.box(3, 1.6, 0.06, 1.6, 26.6, 0, P.pink);
      s.surf('metal');
      s.ball(0.32, 0, 28.7, 0, P.gold, 1, 1, 1, 6);
      // the guy ropes and their stakes
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 6.283 + 0.26,
          c = Math.sin(a),
          n = Math.cos(a);
        pipe(s, 0xd8c8a0, [c * 12.9, 7.0, n * 12.9], [c * 16.5, 0.1, n * 16.5], 0.04, 3);
        s.box(0.16, 0.5, 0.16, c * 16.6, -0.2, n * 16.6, P.dwood);
      }
      // the entrance
      s.surf('cloth');
      s.add(new BoxGeometry(5, 0.12, 4), P.red, 0, 5.6, 14.2, -0.2, 0, 0);
      s.surf('wood');
      for (const k of [-1, 1]) s.cyl(0.1, 0.1, 5.3, k * 2.3, 0, 16, P.dwood, 5);
      s.surf(null);
      g.box(3.4, 4.2, 0.1, 0, 0.2, 12.62, [1.6, 1.2, 0.6]);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 6.283;
        g.add(new SphereGeometry(0.32, 5, 3), G.warm, Math.sin(a) * 13.1, 7.15, Math.cos(a) * 13.1);
      }
    },
    { cast: true },
  );
  def(
    'stall',
    (s, g) => {
      // a market stall: a counter with a kick board, four posts, an awning in stripes with a scalloped edge, the sign under
      // it lit, crates of what is sold and a stack of them beside, a lamp on a hook
      s.surf('wood');
      // (r15, hidden faces: what stands on the ground has no underside, the counter no top under its board)
      s.add(boxOpen(4.6, 1.0, 1.5, [2, 3]), P.cream, 0, 0.5, 1.2);
      s.box(4.9, 0.14, 1.8, 0, 1.0, 1.2, P.dwood);
      s.add(boxOpen(4.6, 2.6, 0.2, [3]), P.cream, 0, 1.3, -1.9); // (the back board)
      s.surf(null);
      for (const [x, z] of [
        [-2.4, 1.95],
        [2.4, 1.95],
        [-2.4, -1.9],
        [2.4, -1.9],
      ])
        s.add(boxOpen(0.16, z > 0 ? 3.35 : 4.25, 0.16, [3]), P.dwood, x, (z > 0 ? 3.35 : 4.25) / 2, z);
      s.surf('cloth');
      for (let i = 0; i < 6; i++) s.add(new BoxGeometry(1.06, 0.1, 5.3), i % 2 ? P.white : P.teal, -2.67 + i * 1.068, 3.85, 0.1, 0.2, 0, 0);
      for (let i = 0; i < 6; i++) s.add(new ConeGeometry(0.5, 0.42, 3), i % 2 ? P.white : P.teal, -2.67 + i * 1.068, 3.1, 2.72, Math.PI, 0, 0, 1, 1, 0.2);
      s.surf(null);
      g.box(3.4, 0.42, 0.08, 0, 2.5, 1.98, G.pink);
      s.box(3.7, 0.6, 0.1, 0, 2.41, 1.94, P.dwood);
      // the goods
      for (let i = 0; i < 3; i++) {
        s.add(boxOpen(1.1, 0.3, 0.9, [3]), P.wood, -1.5 + i * 1.5, 1.29, 1.15);
        for (let j = 0; j < 3; j++) s.ball(0.2, -1.8 + i * 1.5 + j * 0.3, 1.55, 1.15 + (j % 2 ? 0.15 : -0.15), [P.red, P.gold, P.leaf][i], 1, 1, 1, 5);
      }
      s.add(boxOpen(1.0, 0.7, 0.8, [3]), P.wood, 1.6, 0.35, -0.9);
      s.add(boxOpen(0.9, 0.6, 0.7, [3]), P.dwood, 1.55, 1.0, -0.95);
      s.cyl(0.02, 0.02, 0.7, -2.0, 2.75, 1.9, P.black, 3);
      g.ball(0.2, -2.0, 2.65, 1.9, G.warm, 1, 1.2, 1, 5);
    },
    { lod: true },
  );
  const balloonbunchNear = (s, g) => {
    // A BUNCH OF BALLOONS on a weight. (It was five balls on a stick.) Each balloon the shape a balloon is, round above and
    // drawn in to its knot, on its own string; the strings gathered at a ribbon and down to a weight on the ground.
    const cols = [P.red, P.gold, P.cyan, P.pink, P.purple],
      knot = [0, 4.4, 0];
    s.surf('paint');
    for (let i = 0; i < 5; i++) {
      const a = i * 1.3,
        x = Math.sin(a) * 1.25,
        y = 6.4 + (i % 2) * 0.9,
        z = Math.cos(a) * 1.25;
      s.add(
        lathe(
          [
            [0.0001, -1.0],
            [0.55, -0.62],
            [0.9, 0.05],
            [0.72, 0.68],
            [0.0001, 0.98],
          ],
          7,
        ),
        cols[i],
        x,
        y,
        z,
        (x / 6) * 0.6,
        0,
        -(x / 6) * 0.6,
      );
      s.cone(0.09, 0.16, x * 0.98, y - 1.14, z * 0.98, cols[i], 4);
      s.surf('cloth');
      s.held(() => tube(s, P.white, [knot, [x * 0.5, (knot[1] + y - 1.1) / 2, z * 0.5 + 0.1], [x * 0.98, y - 1.12, z * 0.98]], () => 0.012, 3, null, 0));
      s.surf('paint');
    }
    s.surf('cloth');
    // (r16: the strings, the ribbon and the weight are held: the far bunch floated free where the near one is tied down)
    s.held(() => {
      s.cyl(0.012, 0.012, 4.4, 0, 0, 0, P.white, 3);
      s.cyl(0.06, 0.06, 0.12, 0, 4.36, 0, P.red, 5);
      s.surf('metal');
      s.cyl(0.14, 0.17, 0.22, 0, 0, 0, P.dsteel, 6);
    });
    s.surf(null);
    void g;
  };
  // (far: the same balloons where they are, and their strings and weight (held); the knots are too fine to see from there: `farFrom`)
  def('balloonbunch', balloonbunchNear, { far: farFrom(balloonbunchNear) });
  def(
    'coaster',
    (s, g) => {
      // A LOOPING COASTER. (It was a red ring, five white sticks and a red bar.) Two rails and the spine beneath them, round the
      // loop and on along the straight, joined by ties; the loop held on a fan of steel columns from footings, the straight on
      // trestles; a train of three cars at the foot of the loop; lamps round the loop.
      const R = 21,
        C = 22.5;
      s.surf('metal');
      for (const z of [-0.75, 0.75]) s.add(new TorusGeometry(R, 0.28, 4, 40), P.red, 0, C, z);
      s.add(new TorusGeometry(R - 0.9, 0.5, 4, 40), P.white, 0, C, 0);
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * 6.283;
        s.box(0.25, 0.25, 1.9, Math.cos(a) * (R - 0.3), C + Math.sin(a) * (R - 0.3), 0, P.dsteel, 0, 0, a);
      }
      // the straight, in and out
      for (const z of [-0.75, 0.75]) s.box(70, 0.5, 0.5, 0, 1.3, z + 3, P.red);
      s.box(70, 0.8, 0.8, 0, 0.4, 3, P.white);
      for (let x = -34; x <= 34; x += 2.5) s.box(0.25, 0.25, 1.9, x, 1.1, 3, P.dsteel);
      for (let x = -32; x <= 32; x += 8) {
        if (Math.abs(x) < 4) continue;
        s.box(0.4, 0.8, 0.4, x, -0.4, 3, P.white);
        s.surf('concrete').box(1.4, 0.4, 1.4, x, -0.6, 3, P.concrete).surf('metal');
      }
      // columns under the loop, from footings, up to its lower half
      for (const a of [-0.35, -0.75, -1.2, -1.95, -2.4, -2.8]) {
        const x = Math.cos(a) * (R + 0.4),
          y = C + Math.sin(a) * (R + 0.4);
        s.cyl(0.32, 0.4, Math.max(0.5, y + 0.4), x * 1.02, -0.4, 0, P.white, 6);
        s.surf('concrete')
          .box(1.6, 0.5, 1.6, x * 1.02, -0.5, 0, P.concrete)
          .surf('metal');
      }
      for (const k of [-1, 1]) rod(s, P.white, [k * 15, 0, 0], [k * 6, C - R + 3, 0], 0.3);
      // the train
      for (let i = 0; i < 3; i++) {
        const x = -4.2 + i * 2.9;
        s.box(2.6, 1.0, 1.9, x, 1.75, 3, i === 0 ? P.gold : P.cyan);
        s.box(2.2, 0.5, 0.15, x, 2.75, 3.85, P.dsteel);
        s.box(0.15, 0.9, 1.7, x - 0.9, 2.6, 3, P.black);
      }
      s.surf(null);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 6.283 + 0.26;
        g.box(0.3, 0.3, 0.3, Math.cos(a) * (R + 0.4), C + Math.sin(a) * (R + 0.4), 0, G.warm);
      }
    },
    { cast: true },
  );
  // A FLAG ON ITS STAFF (r14; issues SOLSTICE-H20: "flat white rectangle on a bare pole"). The staff tapers off a collar on its
  // foot to a gilt ball on its truck, the halyard down its side to a cleat; the cloth hangs from a sleeve round the staff, in two
  // fields (the colour each is given (Solstice.js `tints`), and a darker band along its foot), bound at its fly. (The far
  // version: the same staff and fields with fewer folds, no collar, cleat or halyard.) (`flutter` keeps still what is within
  // 0.15 m of x = 0: the staff, the sleeve and the halyard.)
  const flagB = (s, far) => {
    s.surf('metal');
    if (!far) s.cyl(0.26, 0.3, 0.7, 0, 0, 0, P.dsteel, 6);
    s.cyl(far ? 0.13 : 0.15, 0.09, 13, 0, 0, 0, P.dsteel, far ? 4 : 6);
    s.ball(0.2, 0, 13.12, 0, P.gold, 1, 1, 1, far ? 4 : 6);
    if (!far) {
      s.box(0.03, 12.2, 0.03, 0.02, 0.9, 0.12, P.white); // (the halyard)
      s.box(0.06, 0.06, 0.26, 0, 1.6, 0.14, P.steel); // (its cleat)
    }
    s.surf('cloth');
    const seg = far ? 4 : 8;
    s.add(new BoxGeometry(0.2, 2.62, 0.2), P.white, 0.02, 11.3, 0); // (the sleeve)
    s.add(new BoxGeometry(4.3, 1.75, 0.08, seg, 1, 1), P.white, 2.27, 11.725, 0);
    s.add(new BoxGeometry(4.3, 0.85, 0.08, seg, 1, 1), 0x8e8e8e, 2.27, 10.425, 0);
    if (!far) s.add(new BoxGeometry(0.12, 2.6, 0.1, 1, 2, 1), 0xb8b8b8, 4.36, 11.3, 0); // (the binding at the fly)
    s.surf(null);
  };
  def('flag', (s) => flagB(s, false), { far: (s) => flagB(s, true), cell: 1000 });
  const floodlightB = (s, g) => {
    // A LIGHTING PYLON OF THE GUARD. (It was an Earth stadium mast.) A six-sided armoured mast tapering up off a navy sleeve on
    // its plinth, red belts at a third and two thirds of its height, a ladder up its back in its spine; at the top a platform,
    // and on it the head: three emitter banks in a shallow arc, tipped down at what they light, each a navy frame round a field
    // of lit emitters with radiator vanes behind; the red lamp over all. Faces +z.
    s.surf('concrete').add(facet(new CylinderGeometry(1.6, 1.9, 0.7, 8)), P.concrete, 0, 0.35, 0);
    s.surf('metal');
    s.add(facet(new CylinderGeometry(0.85, 0.9, 2.4, 6)), P.navy, 0, 1.9, 0);
    s.add(facet(new CylinderGeometry(0.36, 0.76, 24.4, 6)), P.cream, 0, 12.9, 0);
    for (const y of [8.6, 16.8]) {
      const r = 0.76 - (0.4 * (y - 0.7)) / 24.4;
      s.add(facet(new CylinderGeometry(r + 0.06, r + 0.06, 0.5, 6)), P.red, 0, y, 0);
    }
    // (up its back, where a corner of the mast looks along -z: the spine on the corner, the ladder off it on brackets)
    const rc = (y) => 0.76 - (0.4 * (y - 0.7)) / 24.4;
    bar(s, P.navy, [0, 3.1, -rc(3.1) + 0.02], [0, 24.9, -rc(24.9) + 0.02], 0.36, 0.2);
    for (const x of [-0.25, 0.25]) bar(s, P.steel, [x, 3.1, -rc(3.1) - 0.32], [x, 25.0, -rc(25.0) - 0.32], 0.05);
    for (let y = 3.5; y < 24.8; y += 1.5) s.box(0.5, 0.04, 0.04, 0, y, -rc(y) - 0.32, P.steel);
    for (let y = 4.0; y < 24.8; y += 2.4) s.box(0.12, 0.05, 0.32, 0, y, -rc(y) - 0.17, P.dsteel);
    s.add(facet(new CylinderGeometry(1.7, 1.7, 0.25, 6)), P.dsteel, 0, 25.22, 0);
    for (let i = 0; i < 6; i++) s.box(0.06, 0.9, 0.06, Math.sin((i * Math.PI) / 3) * 1.6, 25.34, Math.cos((i * Math.PI) / 3) * 1.6, P.steel);
    s.box(0.6, 1.4, 0.6, 0, 25.34, -0.5, P.dsteel);
    for (let b = -1; b <= 1; b++) {
      const bank = new Geo().surf('metal'),
        bg = new Geo();
      bg.glow = true;
      bank.add(
        loft([
          { z: -0.2, pts: oct(2.3, 3.3, 0.3) },
          { z: 0.2, pts: oct(2.3, 3.3, 0.3) },
        ]),
        P.navy,
      );
      bank.box(2.0, 3.0, 0.1, 0, -1.5, 0.22, P.dsteel);
      for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) bg.box(0.56, 0.56, 0.06, -0.42 + i * 0.84, -0.95 + j * 0.95, 0.3, G.white);
      for (let i = 0; i < 4; i++) bank.box(0.06, 2.8, 0.5, -0.75 + i * 0.5, -1.4, -0.42, P.dsteel);
      const a = b * 0.58,
        x = Math.sin(a) * 4.0,
        z = Math.cos(a) * 4.0 - 3.5;
      s.surf(null).add(bank.build(), [1, 1, 1], x, 27.4, z, 0.3, a, 0);
      g.add(bg.build(false), [1, 1, 1], x, 27.4, z, 0.3, a, 0);
      s.surf('metal');
      bar(s, P.dsteel, [0, 26.2, -0.2], [x * 0.8, 27.0, z - 0.2], 0.24);
    }
    s.cyl(0.05, 0.05, 2.6, 0, 26.7, -0.5, P.dsteel, 4);
    g.ball(0.2, 0, 29.4, -0.5, G.red, 1, 1, 1, 5);
    s.surf(null);
  };
  def('floodlight', floodlightB, { cast: true, far: farFrom(floodlightB) });
  def('billboard', (s, g) => {
    // a hoarding on two braced legs: the board in a frame, a gangway along its foot for the men who paste it, lamps on
    // arms over the top, and an advertisement that is more than one colour
    for (const x of [-6, 6]) {
      s.box(0.5, 12.2, 0.5, x, 0, 0, P.dsteel);
      s.box(0.4, 12, 0.4, x, 0, -2.4, P.dsteel);
      rod(s, P.steel, [x, 0.4, -2.4], [x, 6, 0], 0.22);
      rod(s, P.steel, [x, 6, -2.4], [x, 11.6, 0], 0.22);
      s.box(0.3, 0.3, 2.6, x, 11.7, -1.2, P.dsteel);
    }
    s.surf('metal').box(18.6, 8.6, 0.5, 0, 11.7, 0, P.black).surf(null);
    s.box(18.2, 0.16, 1.3, 0, 11.3, 0.9, P.steel);
    s.box(18.2, 0.08, 0.08, 0, 12.4, 1.5, P.dsteel);
    for (const x of [-9, -4.5, 0, 4.5, 9]) s.box(0.08, 1.1, 0.08, x, 11.4, 1.5, P.dsteel);
    // (r13 review: the advertisement was four flat rectangles of light, pink, yellow, white and cyan. Now a poster, in three layers
    //  of light 4 cm apart: a sky going from violet to amber, the sea under it; a sun going down with bars across it; a racing
    //  car on the right; the headline and the strap line in letters; a round badge; and a frame round it standing proud.)
    {
      const bg = new PlaneGeometry(17.4, 7.4, 1, 6),
        pa = bg.attributes.position,
        cc = [];
      for (let i = 0; i < pa.count; i++) {
        const t = (pa.getY(i) + 3.7) / 7.4;
        cc.push(1.9 - 0.9 * t, 0.55 + 0.25 * (1 - Math.abs(t - 0.45) * 2), 0.45 + 1.1 * t);
      }
      bg.setAttribute('color', new BufferAttribute(new Float32Array(cc), 3));
      g.add(bg, [1, 1, 1], 0, 16.0, 0.3);
    }
    g.box(17.4, 1.5, 0.04, 0, 12.3, 0.32, [0.25, 0.3, 0.75]);
    g.add(new CircleGeometry(2.1, 20), [2.6, 1.7, 0.45], -4.6, 15.3, 0.34);
    for (let i = 0; i < 4; i++) g.box(4.6, 0.12 + i * 0.05, 0.04, -4.6, 13.75 + i * 0.42, 0.38, [0.9, 0.3, 0.55]);
    // the car: body, nose, cockpit, wing, wheels
    g.box(5.6, 0.6, 0.04, 4.2, 13.3, 0.38, [2.4, 0.35, 0.3]);
    g.box(2.0, 0.35, 0.04, 7.6, 13.3, 0.38, [2.4, 0.35, 0.3]);
    g.box(1.4, 0.5, 0.04, 3.4, 13.9, 0.38, [0.2, 0.25, 0.35]);
    g.box(0.25, 1.0, 0.04, 1.6, 13.6, 0.38, [2.0, 0.3, 0.25]);
    g.box(1.6, 0.25, 0.04, 1.6, 14.5, 0.38, [2.0, 0.3, 0.25]);
    for (const x of [2.4, 6.6]) g.add(new CircleGeometry(0.55, 10), [0.12, 0.1, 0.14], x, 13.25, 0.42);
    // the headline and the strap line, in letters of uneven widths; the badge
    {
      let x = -1.6;
      for (const w of [0.7, 0.55, 0.8, 0.6, 0.7, 0.3, 0.9, 0.6, 0.75, 0.55]) {
        if (w > 0.35) g.box(w, 1.0, 0.04, x + w / 2, 17.8, 0.38, [2.6, 2.5, 2.2]);
        x += w + 0.18;
      }
      x = -1.6;
      for (let i = 0; i < 16; i++) {
        const w = 0.25 + ((i * 7) % 5) * 0.06;
        g.box(w, 0.36, 0.04, x + w / 2, 16.9, 0.38, [1.8, 1.6, 1.2]);
        x += w + 0.1;
      }
    }
    g.add(new CircleGeometry(0.9, 14), [0.3, 2.0, 2.6], -7.4, 18.4, 0.34);
    g.add(new CircleGeometry(0.62, 14), [0.15, 0.2, 0.4], -7.4, 18.4, 0.38);
    // the frame round the poster, and the board's studs and rails behind
    s.surf('metal');
    for (const y of [12.1, 19.75]) s.box(18.0, 0.25, 0.3, 0, y, 0.32, P.dsteel);
    for (const x of [-8.85, 8.85]) s.box(0.3, 7.9, 0.3, x, 12.1, 0.32, P.dsteel);
    for (const x of [-8, -4, 0, 4, 8]) s.box(0.22, 8.6, 0.24, x, 11.7, -0.36, P.dsteel);
    for (const y of [13.4, 18.2]) s.box(18.4, 0.24, 0.22, 0, y, -0.5, P.steel);
    s.surf(null);
    for (const x of [-6, 0, 6]) {
      rod(s, P.dsteel, [x, 20.3, 0], [x, 21, 1.9], 0.14);
      s.box(0.9, 0.3, 0.5, x, 20.75, 1.75, P.dsteel);
    }
  });
  def(
    'pitbox',
    (s, g) => {
      // THE PIT BUILDING: seven garages between piers, their shutters rolled part way up on the light inside, a board over
      // each; a fascia in the circuit's colour; a terrace behind a rail on the roof; the race control suite on top, glass
      // on three sides under a roof that overhangs; stairs at one end; a mast with its dishes.
      s.box(60, 9, 14, 0, 0, 0, P.cream);
      s.surf('metal').box(60.6, 1.3, 14.6, 0, 7.7, 0, P.terra).surf(null);
      s.surf('concrete').box(62, 0.5, 16, 0, 9, 0, P.stone).surf(null);
      for (let i = 0; i <= 7; i++)
        s.surf('concrete')
          .box(1.3, 7.7, 0.7, -30.1 + i * 8.6, 0, 7.1, P.stone)
          .surf(null);
      for (let i = 0; i < 7; i++) {
        const x = -25.8 + i * 8.6;
        g.box(7.3, 2.6, 0.2, x, 0.3, 7.02, [1.6, 1.2, 0.7]);
        s.box(7.3, 3.6, 0.3, x, 2.9, 7.1, P.steel);
        for (let k = 0; k < 3; k++) s.box(7.3, 0.12, 0.36, x, 3.6 + k * 0.9, 7.1, P.dsteel);
        s.surf('paint').box(3, 0.9, 0.2, x, 6.6, 7.4, P.black).surf(null);
        g.box(1.2, 0.5, 0.1, x, 6.8, 7.52, i % 2 ? G.cyan : G.amber);
      }
      for (let i = 0; i <= 12; i++) s.box(0.1, 1.1, 0.1, -30.5 + i * 5.08, 9.5, 7.7, P.dsteel);
      s.box(61, 0.1, 0.1, 0, 10.6, 7.7, P.dsteel);
      s.box(20, 0.6, 10, -14, 9.5, 0, P.steel);
      s.box(19.4, 5.4, 9.4, -14, 10.1, 0, P.dsteel);
      g.box(19.5, 3, 8.6, -14, 11.6, 0.5, G.cyan);
      for (const x of [-23.7, -18.9, -14, -9.1, -4.3]) s.box(0.3, 3.2, 9.7, x, 11.5, 0, P.steel);
      s.surf('metal').box(22, 0.5, 12, -14, 15.5, 0.6, P.terra).surf(null);
      for (let k = 0; k < 9; k++) s.box(2.6, 0.3, 1.05, 31.4, k * 1.0, 6.4 - k * 1.05, P.dsteel);
      s.box(0.1, 9.6, 0.1, 32.6, 0, -3.4, P.dsteel);
      s.box(0.3, 9, 0.3, 14, 9.5, -4, P.dsteel);
      for (const [y, r] of [
        [15, 1.4],
        [17, 1.0],
      ])
        s.surf('metal')
          .add(new ConeGeometry(r, 0.7, 8), P.white, 14, y, -3.4, Math.PI / 2, 0, 0)
          .surf(null);
      g.box(0.3, 0.3, 0.3, 14, 18.5, -4, G.red);
      // THE BACK (r13, issues/solstice-r13.md SOL-R2: "`pitbox` back wall is flat"): the paddock side, seen from the start
      // straight's far stands. Piers matching the front's, a concrete skirting, and to each bay a steel door in its frame under a
      // canopy with a lamp, a ribbon window lit from the workshop with its sill and mullions, and on every other bay a cooling
      // unit; downpipes from the roof at alternate piers.
      s.surf('concrete');
      s.box(60.2, 0.5, 0.3, 0, 0, -7.1, P.stone);
      for (let i = 0; i <= 7; i++) s.box(1.0, 7.7, 0.5, -30.1 + i * 8.6, 0, -7.15, P.stone);
      for (let i = 0; i < 7; i++) {
        const x = -25.8 + i * 8.6;
        s.surf('metal');
        s.box(1.7, 2.55, 0.08, x - 2.2, 0.5, -7.02, P.dsteel);
        s.surf('paint').box(1.4, 2.3, 0.12, x - 2.2, 0.5, -7.04, 0x3a4048);
        s.surf('metal').box(2.0, 0.12, 1.0, x - 2.2, 3.15, -7.45, P.dsteel);
        g.box(0.3, 0.08, 0.3, x - 2.2, 3.08, -7.6, G.warm);
        g.box(4.2, 0.9, 0.05, x + 1.4, 5.0, -7.01, [1.2, 1.0, 0.7]);
        for (let k = -1; k <= 1; k++) s.box(0.08, 0.9, 0.08, x + 1.4 + k * 1.05, 5.0, -7.05, P.dsteel);
        s.surf('concrete').box(4.5, 0.12, 0.28, x + 1.4, 4.88, -7.12, P.stone);
        if (i % 2 === 0) {
          s.surf('metal').box(1.2, 1.0, 0.7, x + 2.8, 0.5, -7.38, 0x9aa0a6);
          s.box(0.9, 0.7, 0.03, x + 2.8, 0.62, -7.745, P.dsteel);
        }
      }
      s.surf('metal');
      for (let i = 0; i <= 7; i += 2) s.cyl(0.11, 0.11, 9.2, -30.1 + i * 8.6 + 0.75, 0, -7.1, P.dsteel, 6);
      s.surf(null);
    },
    { cast: true },
  );
  def(
    'ctower',
    (s, g) => {
      // THE CONTROL TOWER. (It was a tapered cylinder with a lit band and a lid.) A podium with its entrance; a fluted concrete
      // shaft with the lift's lit slot up one side and the stair windows up the other; the cab: a gallery on brackets with its
      // rail, the glazing leaning out between mullions, lit, a roof that overhangs it, the plant on the roof and the mast with
      // its radar and its lamp.
      s.surf('concrete');
      s.cyl(7, 7.4, 4, 0, 0, 0, P.concrete, 14);
      s.cyl(7.5, 7.5, 0.4, 0, 4, 0, P.stone, 14);
      s.add(
        lathe(
          [
            [4.4, 0],
            [3.6, 22],
            [3.0, 44],
          ],
          14,
          { flute: 0.04, nf: 14 },
        ),
        P.cream,
        0,
        0,
        0,
        0,
        0,
        0,
        1,
        1,
        1,
        P.sand,
      );
      s.surf('metal');
      s.box(3.6, 3, 0.4, 0, 0, 7.15, P.dsteel);
      s.box(4.4, 0.25, 1.6, 0, 3.0, 7.6, P.dsteel);
      s.surf(null);
      g.box(3.0, 2.6, 0.1, 0, 0.1, 7.38, [1.4, 1.2, 0.8]);
      for (let y = 6; y < 42; y += 2.2) g.box(0.9, 1.4, 0.1, 0, y, 4.42 - (y / 44) * 1.4 + 0.02, [1.0, 0.95, 0.8]);
      for (let y = 8; y < 42; y += 5) g.box(0.8, 1.0, 0.1, 0, y, -(4.42 - (y / 44) * 1.4) - 0.02, G.warm);
      // the cab
      s.surf('concrete');
      s.add(
        lathe(
          [
            [3.0, 42],
            [6.6, 44.6],
            [7.9, 45.2],
          ],
          14,
        ),
        P.concrete,
      );
      s.cyl(8.4, 8.4, 0.5, 0, 45.0, 0, P.concrete, 16);
      s.surf('metal');
      for (let i = 0; i < 16; i++) s.box(0.07, 1.1, 0.07, Math.cos(i * 0.3927) * 8.25, 45.5, Math.sin(i * 0.3927) * 8.25, P.steel);
      s.add(new TorusGeometry(8.25, 0.06, 3, 16), P.steel, 0, 46.6, 0, Math.PI / 2, 0, 0);
      g.add(new CylinderGeometry(7.6, 6.6, 3.2, 12, 1, true), [0.6, 1.3, 1.5], 0, 47.1, 0);
      s.cyl(6.8, 6.8, 0.3, 0, 45.5, 0, P.dsteel, 12);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 6.283 + 0.26;
        rod(s, P.dsteel, [Math.cos(a) * 6.7, 45.5, Math.sin(a) * 6.7], [Math.cos(a) * 7.65, 48.7, Math.sin(a) * 7.65], 0.18);
      }
      s.cyl(8.4, 8.0, 0.9, 0, 48.7, 0, P.dsteel, 16);
      s.cyl(5.5, 6, 0.6, 0, 49.6, 0, P.steel, 12);
      s.box(2.6, 1.4, 2.0, -2.5, 50.2, 1.2, P.steel);
      s.cyl(0.2, 0.3, 14, 0, 50.2, 0, P.steel, 5);
      s.box(4.2, 0.6, 0.5, 0, 57, 0, P.white);
      s.box(0.5, 0.5, 0.5, 0, 56.5, 0, P.dsteel);
      s.surf(null);
      g.ball(0.6, 0, 64.5, 0, G.red, 1, 1, 1, 6);
      g.ball(0.3, 0, 52, 0.35, G.red, 1, 1, 1, 4);
    },
    { cast: true },
  );
  def(
    'mast',
    (s, g) => {
      // A MOORING MAST. (It was a pole with five bars; then a lattice with a drum and a cone on top.) A lattice tower of three
      // legs braced in X, narrowing as it rises, on a concrete footing with a winch house at its foot and the power run up one
      // leg in a conduit; a ladder in a cage of hoops up one face to two rest platforms, each with a grating, a toe board, rail
      // posts and a rail; at the top the machinery house, eight-sided, with a band of lit windows round it under its eaves and
      // a gallery round its foot; over it the swivel and the mooring cone the ships nose into, ringed with its lamps; guy wires
      // from two heights down to their anchors (each with its eye and turnbuckle); the red lamps of an obstruction up it, and
      // the beacon at the head.
      s.surf('concrete');
      s.cyl(4.2, 4.6, 1.2, 0, 0, 0, P.concrete, 9);
      // the winch house at the foot, its door, its vent, and the conduit from it up the leg
      s.box(4.4, 3.2, 3.4, 6.6, 0, 0.6, P.cream);
      s.box(4.8, 0.25, 3.8, 6.6, 3.2, 0.6, P.dsteel);
      s.surf('metal');
      s.box(1.2, 2.2, 0.08, 7.4, 0, 2.33, P.dsteel);
      s.box(1.0, 0.6, 0.08, 5.6, 1.7, 2.33, P.steel);
      s.cyl(0.25, 0.25, 0.9, 7.8, 3.45, -0.2, P.steel, 6);
      s.cyl(0.36, 0.36, 0.12, 7.8, 4.35, -0.2, P.dsteel, 6);
      g.box(0.8, 0.4, 0.06, 5.6, 1.8, 2.38, G.warm);
      s.surf('metal');
      const leg = (i, y) => {
          const r = 3.4 - (y / 56) * 2.2,
            a = i * 2.094;
          return [Math.cos(a) * r, y, Math.sin(a) * r];
        },
        step = 5.6,
        out = (p, d) => {
          const l = Math.hypot(p[0], p[2]) || 1;
          return [p[0] + (p[0] / l) * d, p[1], p[2] + (p[2] / l) * d];
        };
      for (let i = 0; i < 3; i++) rod(s, P.dsteel, leg(i, 1.2), leg(i, 56), 0.4);
      for (let y = 1.2; y < 55; y += step)
        for (let i = 0; i < 3; i++) {
          rod(s, P.steel, leg(i, y), leg((i + 1) % 3, y + step), 0.14);
          // (the other diagonal of the X a hand's breadth further out, so the two do not lie in one plane where they cross)
          rod(s, P.steel, out(leg((i + 1) % 3, y), 0.16), out(leg(i, y + step), 0.16), 0.14);
          rod(s, P.steel, out(leg(i, y + step), -0.2), out(leg((i + 1) % 3, y + step), -0.2), 0.16); // (and the ring a little in)
        }
      // the conduit from the winch house up leg 0, standing off it on its brackets
      pipe(s, P.dsteel, [4.45, 2.6, 0], [3.62, 1.3, 0], 0.12, 5);
      pipe(s, P.dsteel, [3.64, 1.2, 0], [1.49, 56, 0], 0.1, 5);
      // the ladder up the face between legs 1 and 2 (the face looking to -x): two rails, rungs, a hoop of the cage every few metres
      {
        const lx = (y) => -(3.4 - (y / 56) * 2.2) * 0.5 - 0.3;
        for (const k of [-0.25, 0.25]) pipe(s, P.steel, [lx(1.2), 1.2, k], [lx(56), 56, k], 0.035, 3);
        for (let y = 2; y < 55.5; y += 1.4) s.box(0.04, 0.04, 0.5, lx(y), y, 0, P.steel);
        // (at each ring of the bracing: a stand-off from each rail back to the ring, and a hoop of the cage from the ring round the
        //  outside of the ladder and back)
        for (let y = 1.2 + step; y < 55; y += step) {
          for (const k of [-0.25, 0.25]) s.box(0.42, 0.05, 0.05, lx(y) + 0.19, y - 0.025, k, P.steel);
          const h = new TorusGeometry(0.7, 0.03, 3, 8, Math.PI);
          h.rotateX(Math.PI / 2);
          h.rotateY(-Math.PI / 2);
          s.add(h, P.steel, lx(y) + 0.4, y + 0.02, 0);
        }
      }
      for (const y of [18, 36]) {
        const R = 3.6 - (y / 56) * 2.2 + 0.9;
        s.cyl(R, R, 0.2, 0, y, 0, P.dsteel, 9);
        s.add(
          lathe(
            [
              [R - 0.05, 0],
              [R + 0.02, 0],
              [R + 0.02, 0.18],
              [R - 0.05, 0.18],
              [R - 0.05, 0],
            ],
            9,
          ),
          P.steel,
          0,
          y + 0.19,
          0,
        );
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * 6.283 + 0.35;
          s.box(0.07, 1.1, 0.07, Math.cos(a) * (R - 0.08), y + 0.2, Math.sin(a) * (R - 0.08), P.steel);
        }
        s.add(new TorusGeometry(R - 0.08, 0.05, 3, 9), P.steel, 0, y + 1.3, 0, Math.PI / 2, 0, 0);
        s.add(new TorusGeometry(R - 0.08, 0.035, 3, 9), P.steel, 0, y + 0.75, 0, Math.PI / 2, 0, 0);
      }
      // the machinery house: a gallery round its foot, eight sides, a band of windows under the eaves, its roof
      s.cyl(2.9, 2.9, 0.22, 0, 55.8, 0, P.dsteel, 8);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.283 + 0.39;
        s.box(0.06, 1.0, 0.06, Math.cos(a) * 2.8, 56.02, Math.sin(a) * 2.8, P.steel);
      }
      s.add(new TorusGeometry(2.8, 0.045, 3, 8), P.steel, 0, 57.05, 0, Math.PI / 2, 0, 0.39);
      s.cyl(1.8, 1.8, 3, 0, 56, 0, P.cream, 8);
      s.cyl(1.83, 1.83, 0.3, 0, 56, 0, P.dsteel, 8);
      g.add(new CylinderGeometry(1.82, 1.82, 0.7, 8, 1, true), [3.0, 2.2, 1.2], 0, 58.0, 0);
      s.cyl(2.25, 1.85, 0.4, 0, 59, 0, P.dsteel, 8);
      s.surf(null);
      // the swivel and the mooring cone, ringed with its lamps
      s.surf('metal');
      s.cyl(0.7, 0.7, 0.5, 0, 59.4, 0, P.steel, 8);
      s.cone(1.0, 2.2, 0, 59.6, 0, P.gold, 8);
      s.add(new TorusGeometry(1.0, 0.07, 3, 10), P.dsteel, 0, 59.65, 0, Math.PI / 2, 0, 0);
      for (let i = 0; i < 6; i++) g.ball(0.11, Math.cos(i * 1.047) * 1.0, 59.8, Math.sin(i * 1.047) * 1.0, G.warm, 1, 1, 1, 4);
      s.surf(null);
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094 + 1.047,
          ax = Math.cos(a) * 36,
          az = Math.sin(a) * 36;
        for (const y of [30, 54]) pipe(s, P.black, [Math.cos(a) * (3.4 - (y / 56) * 2.2), y, Math.sin(a) * (3.4 - (y / 56) * 2.2)], [ax, 0.8, az], 0.05, 3);
        s.surf('concrete').box(2.2, 1.2, 2.2, ax, -0.4, az, P.concrete).surf(null);
        // (the anchor's eye, and the turnbuckle a little way up each wire)
        s.surf('metal').add(new TorusGeometry(0.22, 0.06, 3, 6), P.dsteel, ax, 0.95, az, 0, -a, 0);
        for (const y of [30, 54]) {
          const k = 2.2 / Math.hypot(36 - (3.4 - (y / 56) * 2.2), y - 0.8),
            r0 = 3.4 - (y / 56) * 2.2,
            px = ax + (Math.cos(a) * r0 - ax) * k,
            pz = az + (Math.sin(a) * r0 - az) * k,
            py = 0.8 + (y - 0.8) * k;
          pipe(s, P.dsteel, [px, py, pz], [ax + (Math.cos(a) * r0 - ax) * k * 0.5, 0.8 + (y - 0.8) * k * 0.5, az + (Math.sin(a) * r0 - az) * k * 0.5], 0.09, 5);
        }
        s.surf(null);
      }
      for (const y of [18, 36, 56]) g.ball(0.35, 0, y + 1.6, -1.4 * (1 - y / 70) - 0.6, G.red, 1, 1, 1, 4);
      g.ball(0.8, 0, 62.2, 0, G.red, 1, 1, 1, 6);
      s.surf('metal').cyl(0.08, 0.08, 0.6, 0, 61.6, 0, P.dsteel, 4).surf(null);
    },
    { cast: true },
  );
  def(
    'airship',
    (s, g) => {
      // AN AIRSHIP. (It was a stretched ball, a box and four boards.) The envelope, laced in gores along its frames, a mooring
      // cone at its nose; four tail fins in a cross, each with its rudder or elevator hinged behind; the gondola slung under it on
      // a fairing, glazed all round and lit, its nose rounded; two engine cars on outriggers with their propellers; and the
      // lamps: red to port, green to starboard, white at the tail. Nose to -z.
      const env = lathe(
        [
          [0.0001, -37.5],
          [4.5, -35.5],
          [8.2, -30],
          [10.6, -21],
          [11.1, -10],
          [11, 2],
          [10.1, 14],
          [7.6, 25],
          [4.4, 33],
          [1.2, 37.8],
          [0.0001, 38.4],
        ],
        16,
        { flute: 0.012, nf: 16 },
      );
      env.rotateX(Math.PI / 2);
      s.surf('cloth');
      s.add(env, P.cream);
      s.surf('metal');
      s.cone(0.9, 1.4, 0, -0.4, -38, P.gold, 8);
      for (const z of [-16, 16]) s.add(new TorusGeometry(z < 0 ? 10.95 : 10.4, 0.18, 3, 20), P.gold, 0, 0, z);
      // fins and their control surfaces
      // (r14, issues SOLSTICE-H21 "box-plate fins": each fin is now an aerofoil in plan and section: its root runs down the
      //  envelope as the envelope narrows, its leading edge swept, thick along its middle and thin at both edges; the rudder
      //  or elevator behind it the same, a gap of a hand between; a cap on its tip. Outlines are [distance from the axis, z,
      //  thickness].)
      const finO = [
          [5.6, 29.0, 0.8],
          [7.5, 23.5, 0.22],
          [13.6, 30.0, 0.14],
          [13.6, 31.8, 0.42],
          [13.6, 33.6, 0.12],
          [3.5, 34.2, 0.24],
        ],
        ctlO = [
          [3.1, 35.2, 0.36],
          [3.6, 34.35, 0.16],
          [13.6, 33.75, 0.1],
          [13.5, 35.0, 0.26],
          [13.3, 36.4, 0.06],
          [2.1, 36.2, 0.1],
        ];
      for (let i = 0; i < 4; i++) {
        const r = i * 1.5708,
          f = slab(finO).rotateZ(Math.PI / 2),
          c = slab(ctlO).rotateZ(Math.PI / 2),
          cap = new BoxGeometry(0.3, 0.22, 3.7).translate(0, 13.65, 31.75);
        f.rotateZ(-r);
        c.rotateZ(-r);
        cap.rotateZ(-r);
        s.surf('cloth').add(f, P.terra).add(c, 0x8a3a22).surf(null);
        s.surf('metal').add(cap, P.gold).surf(null);
      }
      // the gondola
      s.surf('metal');
      s.box(3.2, 1.6, 16, 0, -11.4, 0, P.cream);
      s.box(5.2, 3.6, 13, 0, -15, 0.5, P.wood);
      s.add(new SphereGeometry(2.6, 8, 5, 0, 6.283, 0, Math.PI / 2), P.wood, 0, -13.2, -6, -Math.PI / 2, 0, 0, 1, 1.38, 1);
      s.box(5.6, 0.3, 13.4, 0, -11.6, 0.5, P.dwood);
      s.box(5.0, 0.5, 12.6, 0, -15.3, 0.5, P.dwood);
      for (const k of [-1, 1]) for (let z = -4.5; z <= 5.5; z += 1.7) g.box(0.1, 1.1, 1.3, k * 2.62, -13.2, z, G.warm);
      // engine cars on outriggers
      for (const k of [-1, 1]) {
        rod(s, P.dsteel, [k * 2.6, -12, 6], [k * 7.5, -10.5, 7], 0.25);
        rod(s, P.dsteel, [k * 6, -6.8, 6], [k * 7.5, -10.2, 7], 0.2);
        s.add(new CylinderGeometry(1.1, 0.9, 4, 8), P.steel, k * 7.5, -10.5, 7, Math.PI / 2, 0, 0);
        s.cone(0.6, 0.8, k * 7.5, -10.5 - 0.4, 4.6, P.dsteel, 6);
        s.add(new CylinderGeometry(2.2, 2.2, 0.06, 12), P.black, k * 7.5, -10.5, 9.15, Math.PI / 2, 0, 0);
        for (const r of [0, 1.571]) s.add(new BoxGeometry(0.3, 4.2, 0.12), P.dwood, k * 7.5, -10.5, 9.2, 0, 0, r);
        g.ball(0.2, k * 11.1, 0, -6, k > 0 ? G.green : G.red, 1, 1, 1, 4);
      }
      s.surf(null);
      g.ball(0.25, 0, 0, 38.6, G.white, 1, 1, 1, 4);
    },
    { cast: true, anim: 'bob', air: 'an airship: lighter than the air' },
  );
  // A HOT-AIR BALLOON (r14; it was ten stretched balls round a cone, a box under it and a cone of light for a flame: "the balloon
  // skirt"). The envelope is one teardrop in twelve gores, each gore bellied out between its load tapes (the seams), the gores
  // two tones and a darker band round the waist; the crown closes on its vent ring; at the mouth a SKIRT of cloth (a scoop that
  // flares down from the mouth, open, its inside darker), the burner frame in the mouth on its four flying wires down to the
  // basket's corners, the basket in wicker with a padded rim and its frame. At night the mouth is lit from inside (the burner's
  // pilot): a disc in the throat, seen from below, not a flame. The colours are multipliers: each balloon is tinted (Solstice.js).
  const balloonProf = [
    [2.2, -8.6],
    [3.4, -6.6],
    [5.3, -3.6],
    [7.1, -0.3],
    [8.2, 3.2],
    [8.3, 5.8],
    [7.6, 8.2],
    [6.0, 9.9],
    [3.8, 11.0],
    [1.3, 11.5],
  ];
  const goreGeo = (prof, a0, da, belly) => {
    // (one gore between angles a0 and a0 + da: three columns, the middle two pushed out by `belly` of the radius)
    const C = 3,
      pos = [],
      idx = [];
    for (let r = 0; r < prof.length; r++)
      for (let c = 0; c <= C; c++) {
        const a = a0 + (da * c) / C,
          k = c === 0 || c === C ? 1 : 1 + belly * Math.min(1, prof[r][0] / 3),
          rr = prof[r][0] * k;
        pos.push(Math.sin(a) * rr, prof[r][1], Math.cos(a) * rr);
      }
    for (let r = 0; r < prof.length - 1; r++)
      for (let c = 0; c < C; c++) {
        const i0 = r * (C + 1) + c,
          i1 = i0 + C + 1;
        idx.push(i0, i0 + 1, i1, i0 + 1, i1 + 1, i1);
      }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  const openTube = (r0, r1, h, seg, inside) => {
    // (an open cylinder, faces out or, `inside`, faces in)
    const g = new CylinderGeometry(r1, r0, h, seg, 1, true).translate(0, h / 2, 0);
    if (inside) {
      const ix = g.index.array;
      for (let k = 0; k < ix.length; k += 3) {
        const q2 = ix[k + 1];
        ix[k + 1] = ix[k + 2];
        ix[k + 2] = q2;
      }
      const n = g.attributes.normal;
      for (let k = 0; k < n.count; k++) n.setXYZ(k, -n.getX(k), -n.getY(k), -n.getZ(k));
    }
    return g;
  };
  def('balloon', (s, g) => {
    const N = 12,
      da = 6.2832 / N,
      lo = balloonProf.slice(0, 4), // (mouth to the waist band)
      band = balloonProf.slice(3, 5), // (the band round the waist)
      hi = balloonProf.slice(4); // (the band to the crown)
    for (let i = 0; i < N; i++) {
      const a0 = i * da,
        tone = i % 2 ? P.white : P.cream;
      s.add(goreGeo(lo, a0, da, 0.035), tone);
      s.add(goreGeo(band, a0, da, 0.035), 0x8a8a8a);
      s.add(goreGeo(hi, a0, da, 0.035), tone);
      // (the load tape down each seam, a hair proud, dark)
      bar(s, 0x5a5048, [Math.sin(a0) * 2.25, -8.6, Math.cos(a0) * 2.25], [Math.sin(a0) * 7.2, -0.3, Math.cos(a0) * 7.2], 0.07, 0.07);
    }
    // the crown: the vent ring and its cap
    s.cyl(1.32, 1.32, 0.18, 0, 11.42, 0, 0x6a6058, N);
    s.add(new CircleGeometry(1.3, N).rotateX(-Math.PI / 2), P.white, 0, 11.62, 0);
    // the skirt: a scoop of cloth flaring down from the mouth, darker within; its hem
    s.add(openTube(2.75, 2.2, 2.4, N, false), 0x9a9a9a, 0, -11.0, 0);
    s.add(openTube(2.72, 2.17, 2.4, N, true), 0x4a4a4a, 0, -11.0, 0);
    s.cyl(2.8, 2.8, 0.12, 0, -11.06, 0, 0x5a5048, N);
    // the burner frame in the mouth, its four flying wires to the basket
    s.cyl(0.55, 0.7, 0.7, 0, -12.6, 0, P.dsteel, 8);
    s.box(1.9, 0.08, 0.08, 0, -12.3, 0, P.steel).box(0.08, 0.08, 1.9, 0, -12.3, 0, P.steel);
    for (const [x, z] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      bar(s, 0x3a3632, [x * 1.95, -10.95, z * 1.95], [x * 0.95, -12.3, z * 0.95], 0.035, 0.035); // (flying wire)
      bar(s, P.dsteel, [x * 0.95, -12.3, z * 0.95], [x * 1.0, -17.4, z * 1.0], 0.05, 0.05); // (the basket's frame rod)
    }
    // the basket: wicker, a little narrower at its foot, a padded rim
    s.surf('thatch');
    s.add(new CylinderGeometry(1.45, 1.3, 1.6, 4, 1).rotateY(Math.PI / 4).translate(0, 0.8, 0), P.wood, 0, -19.0, 0);
    s.surf('cloth');
    s.add(new TorusGeometry(1.45, 0.11, 4, 4).rotateX(Math.PI / 2).rotateY(Math.PI / 4), 0x4a3a2a, 0, -17.4, 0);
    s.surf(null);
    // (r15, review S5 "the basket is a plain brown cube": courses of binding round the weave, leather-bound corners, sandbags
    //  hung from the rim on two sides, and the pilot at the rim)
    // (the weave: three courses of the darker binding round it, as the rim is: the sides between are the wicker surface)
    for (const y of [-18.85, -18.35, -17.85]) {
      const r = 1.3 + ((y + 19.0) / 1.6) * 0.15 + 0.035;
      s.add(new TorusGeometry(r, 0.045, 3, 4).rotateX(Math.PI / 2).rotateY(Math.PI / 4), 0x4a3a2a, 0, y, 0);
    }
    for (const [x, z] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ])
      bar(s, 0x3e3024, [x * 0.92, -19.0, z * 0.92], [x * 1.03, -17.45, z * 1.03], 0.13, 0.13);
    s.surf('cloth');
    for (const [x, z] of [
      [1.1, -0.45],
      [1.1, 0.45],
      [-0.45, -1.1],
      [0.45, -1.1],
    ]) {
      bar(s, 0x5a5048, [x * 0.97, -17.4, z * 0.97], [x, -17.85, z], 0.025, 0.025);
      s.ball(0.17, x, -18.02, z, 0xc2ad84, 1, 1.35, 1, 6);
    }
    s.box(0.42, 0.5, 0.28, -0.3, -17.55, 0.35, 0x3a4a6a); // (the pilot: shoulders over the rim)
    s.surf(null);
    s.ball(0.15, -0.3, -16.88, 0.35, 0xd8a888, 1, 1.1, 1, 6);
    // the pilot's light in the throat, seen from below (a disc, not a flame)
    g.add(new CircleGeometry(1.9, N).rotateX(Math.PI / 2), [1.6, 0.9, 0.35], 0, -8.7, 0);
    g.ball(0.18, 0, -12.95, 0, G.amber, 1, 1, 1, 5);
  });

  // ── industry & military ─────────────────────────────────────────────
  def(
    'derrick',
    (s, g) => {
      // A DRILLING DERRICK. (It was four leaning posts, rings and a box.) The substructure and the drill floor with its rail; four
      // legs that lean in to the crown, girts at every level and braces in X between them, the monkey board part way up; the
      // crown block at the top, the travelling block hung from it on its lines and the kelly below it; the doghouse with its
      // lit window and its stair; the drawworks, the mud tanks and the pipe rack; a beacon at the top.
      const RU = P.rust;
      s.surf('iron');
      s.box(10, 4, 10, 0, 0, 0, P.dsteel);
      s.box(11, 0.4, 11, 0, 4, 0, P.steel);
      for (const k of [-1, 1]) {
        s.box(11, 0.07, 0.07, 0, 5.4, k * 5.45, P.steel);
        s.box(0.07, 0.07, 11, k * 5.45, 5.4, 0, P.steel);
      }
      const at = (kx, kz, y) => {
        const h = (y - 4.4) / 30,
          w = 4.2 - h * 3.2;
        return [kx * w, y, kz * w];
      };
      const C = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ];
      for (const [kx, kz] of C) rod(s, RU, at(kx, kz, 4.4), at(kx, kz, 34.4), 0.45);
      for (let y = 4.4; y < 34; y += 5) {
        for (let k = 0; k < 4; k++) {
          const [ax, az] = C[k],
            [bx, bz] = C[(k + 1) % 4];
          rod(s, RU, at(ax, az, y + 5), at(bx, bz, y + 5), 0.25);
          rod(s, RU, at(ax, az, y), at(bx, bz, y + 5), 0.16);
          rod(s, RU, at(bx, bz, y), at(ax, az, y + 5), 0.16);
        }
      }
      s.box(4.4, 0.25, 2.2, 0, 24, -2.2, P.steel);
      // the crown block, the travelling block and the kelly
      s.box(2.6, 1.6, 2.6, 0, 34.4, 0, P.dsteel);
      s.add(new CylinderGeometry(0.9, 0.9, 0.5, 10), P.steel, 0, 35.2, 1.4, Math.PI / 2, 0, 0);
      for (const x of [-0.35, 0.35]) s.box(0.05, 15, 0.05, x, 19.6, 0, P.black);
      s.box(1.2, 1.8, 0.9, 0, 17.8, 0, P.gold);
      s.cyl(0.2, 0.2, 9, 0, 8.8, 0, P.steel, 6);
      s.cyl(0.6, 0.6, 0.5, 0, 4.4, 0, P.dsteel, 8);
      // the doghouse, the drawworks, tanks and pipe
      s.surf('metal');
      s.box(4, 3, 3.4, -6.8, 4.4, 2.5, P.cream);
      s.box(4.3, 0.2, 3.7, -6.8, 7.4, 2.5, P.dsteel);
      s.box(0.9, 2.1, 0.1, -6.0, 4.4, 4.22, P.dsteel);
      s.box(3, 2, 2.4, 3.5, 4.4, -3.5, P.navy);
      s.add(new CylinderGeometry(0.8, 0.8, 2.6, 10), P.dsteel, 3.5, 5.6, -2.2, 0, 0, Math.PI / 2);
      s.box(10, 3, 7, 11, 0, 0, P.steel);
      for (let i = 0; i < 3; i++) s.box(3, 0.4, 7.2, 7.6 + i * 3.4, 3, 0, P.dsteel);
      s.surf('iron');
      for (let i = 0; i < 6; i++) s.add(new CylinderGeometry(0.2, 0.2, 9, 6), RU, -3 + i * 0.45, 0.25 + (i % 2) * 0.35, -7.5, 0, 0, Math.PI / 2);
      for (let k = 0; k < 6; k++) s.box(1.8, 0.2, 1.0, -6.8, 0.2 + k * 0.7, 4.8 + k * 0.0, P.steel);
      s.surf(null);
      g.box(1.2, 1.0, 0.1, -7.8, 5.6, 4.22, G.warm);
      g.ball(0.6, 0, 36.6, 0, G.red, 1, 1, 1, 6);
      g.box(0.3, 0.3, 0.3, 4.2, 24.6, -3.2, G.amber);
    },
    { cast: true },
  );
  const tankB = (s, g, far = false) => {
    // A FUEL STORE OF THE GUARD. (It was an Earth oil tank: a tin on a pad with a ladder.) An armoured drum of eight plates in its
    // cradle of eight buttresses on an eight-sided pad; a navy belt low on it and a red one round its middle with an amber port in
    // every plate; a faceted cap with radiator vanes standing round its hub, the vent on top lit; a ladder up one plate in its
    // cage; the feed main out of its foot to a valve block with its red wheel.
    s.surf('concrete').add(facet(new CylinderGeometry(10.0, 10.4, 1.1, 8)), P.concrete, 0, 0.55, 0);
    s.surf('metal');
    s.add(facet(new CylinderGeometry(6.6, 6.9, 9.4, 8)), P.cream, 0, 5.8, 0);
    s.add(facet(new CylinderGeometry(6.98, 6.98, 0.6, 8)), P.navy, 0, 2.1, 0);
    s.add(facet(new CylinderGeometry(6.82, 6.82, 1.1, 8)), P.red, 0, 6.6, 0);
    for (let k = 0; k < 8; k++) {
      const th = (k * Math.PI) / 4,
        tc = th + Math.PI / 8;
      // (a buttress at every corner of the drum; an amber port in the red belt on every plate; a vane on the cap over every plate)
      radial(
        s,
        P.steel,
        th,
        [
          [6.0, 1.05],
          [8.6, 1.05],
          [8.6, 2.1],
          [6.9, 5.4],
          [6.2, 5.4],
        ],
        0.8,
      );
      g.add(new BoxGeometry(0.62, 0.34, 0.08), PORT, Math.sin(tc) * 6.36, 6.6, Math.cos(tc) * 6.36, 0, tc, 0);
      radial(
        s,
        P.dsteel,
        tc,
        [
          [2.5, 12.2],
          [4.6, 11.75],
          [4.6, 12.5],
          [2.5, 13.5],
        ],
        0.1,
      );
    }
    s.add(facet(new SphereGeometry(6.6, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2)), P.cream, 0, 10.48, 0, 0, 0, 0, 1, 0.32, 1);
    s.cyl(1.3, 1.5, 0.7, 0, 12.4, 0, P.steel, 8);
    s.cyl(0.4, 0.4, 0.8, 0, 13.0, 0, P.dsteel, 6);
    g.cyl(0.32, 0.32, 0.12, 0, 13.82, 0, PORT, 6);
    // the ladder up one plate, off it on brackets, its cage of three hoops; and the feed main out of the foot of the plate opposite
    // to its valve block with the red wheel (built square to a plate's face along +z and turned to that plate: not at a corner,
    // where the buttresses stand)
    // (r13: the far version stops here: it was the near one over again, triangle for triangle, as nothing in it is small enough for
    //  `farFrom` to leave out (the ladder and the feed are each one geometry the size of the drum). The drum, its belts, the
    //  buttresses, the cap and its vanes are the outline and stay; the ladder and the valve block are a few pixels from there.)
    if (far) {
      s.surf(null);
      return;
    }
    const ap = (y) => (6.9 - (0.3 * (y - 1.1)) / 9.4) * Math.cos(Math.PI / 8),
      lad = new Geo().surf('metal');
    for (const x of [-0.3, 0.3]) bar(lad, P.steel, [x, 1.1, ap(1.1) + 0.32], [x, 10.8, ap(10.8) + 0.32], 0.07);
    for (let y = 1.6; y < 10.6; y += 0.55) lad.box(0.6, 0.05, 0.05, 0, y, ap(y) + 0.32, P.steel);
    // (brackets under each rail, between rungs: at 3/6/9 a bracket shared its underside with the rung at 6.0 and the two
    // fought; the cage hoops end inside the rails, they stood 13 cm off them)
    for (const y of [3.05, 6.1, 9.05]) for (const x of [-0.3, 0.3]) lad.box(0.1, 0.06, 0.42, x, y, ap(y) + 0.14, P.dsteel);
    for (const y of [7.4, 8.8, 10.2]) lad.add(new TorusGeometry(0.35, 0.04, 3, 8, Math.PI), P.steel, 0, y, ap(y) + 0.32, Math.PI / 2, 0, 0);
    s.surf(null).add(lad.build(), [1, 1, 1], 0, 0, 0, 0, Math.PI / 8, 0);
    const feed = new Geo().surf('metal');
    feed.add(new CylinderGeometry(0.42, 0.42, 2.3, 8), P.steel, 0, 1.8, ap(1.8) + 0.95, Math.PI / 2, 0, 0);
    feed.box(1.3, 1.3, 1.3, 0, 1.1, ap(1.8) + 2.15, P.navy);
    feed.add(new TorusGeometry(0.45, 0.07, 4, 10), P.red, 0, 2.75, ap(1.8) + 2.15, Math.PI / 2, 0, 0);
    feed.cyl(0.06, 0.06, 0.4, 0, 2.4, ap(1.8) + 2.15, P.dsteel, 4);
    s.add(feed.build(), [1, 1, 1], 0, 0, 0, 0, Math.PI + Math.PI / 8, 0);
    s.surf(null);
  };
  def('tank', tankB, { far: (s) => tankB(s, new Geo(), true) });
  def('pipes', (s) => {
    // a pipe run: three lines on a rack of five trestles with concrete feet, flanged where the lengths join, a valve with
    // its wheel on the middle line and an expansion loop in the outer one
    for (const z of [-1.2, 0, 1.2]) {
      const col = z ? P.rust : P.steel;
      s.add(new CylinderGeometry(0.6, 0.6, 40, 8, 1, true), col, 0, 2.4, z, 0, 0, Math.PI / 2);
      for (const x of [-12, 4, 12]) s.add(new CylinderGeometry(0.8, 0.8, 0.3, 8), P.dsteel, x, 2.4, z, 0, 0, Math.PI / 2);
      // (blind flanges close the ends of the run: the lines were open tubes, seen into from either end)
      for (const x of [-20.05, 20.05]) s.add(new CylinderGeometry(0.82, 0.82, 0.34, 8), P.dsteel, x, 2.4, z, 0, 0, Math.PI / 2);
    }
    for (let x = -16; x <= 16; x += 8) {
      for (const z of [-2.1, 2.1]) {
        s.box(0.3, 3.6, 0.3, x, 0, z, P.dsteel);
        s.box(0.9, 0.4, 0.9, x, 0, z, P.concrete);
      }
      s.box(0.4, 0.4, 4.6, x, 1.4, 0, P.dsteel);
      s.box(0.3, 0.3, 4.6, x, 3.4, 0, P.dsteel);
    }
    s.cyl(0.5, 0.5, 1.3, -4, 2.6, 0, P.red, 6);
    s.add(new Geo().torus(0.7, 0.09, 0, 0, 0, P.red, Math.PI / 2, 0, 6.283, 8).build(), [1, 1, 1], -4, 4.1, 0);
    for (const x of [-1.6, 1.6]) s.add(new CylinderGeometry(0.6, 0.6, 2.6, 8, 1, true), P.rust, x + 8, 3.7, 1.2);
    s.add(new CylinderGeometry(0.6, 0.6, 4.4, 8), P.rust, 8, 5, 1.2, 0, 0, Math.PI / 2);
  });
  const craneB = (s, g) => {
    // A LIFTING TOWER OF THE GUARD. (It was an Earth tower crane, yellow.) Its mast a lattice of white steel on an armoured
    // footing, a red belt every third bay; the slewing ring with its lit band; the cab, armoured, its glazing and a row of amber
    // ports; the jib a laced truss out to 39 m with its trolley, the counter-jib with its navy weights and their red belt; the
    // head and its stays. Below the trolley (30, 46) a cargo pod hangs from the lifting frame on its lines, the frame's grip
    // lit, and swings (`dangle:46_30`: everything under that point and within three metres of the line from it; nothing else of
    // the crane is in that space).
    s.surf('concrete').add(
      loft([
        { z: -2.6, pts: oct(5.2, 1.4, 0.5, 0.6) },
        { z: 2.6, pts: oct(5.2, 1.4, 0.5, 0.6) },
      ]),
      P.concrete,
    );
    s.surf('metal');
    for (const [x, z] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ])
      s.box(0.3, 43.8, 0.3, x, 1.2, z, P.white);
    for (let i = 0; i < 9; i++) {
      const y0 = 1.2 + i * 4.87,
        k = i % 2 ? 1 : -1;
      bar(s, P.white, [-k, y0, 1], [k, y0 + 4.87, 1], 0.16);
      bar(s, P.white, [1, y0, -k], [1, y0 + 4.87, k], 0.16);
      if (i % 2 === 0) {
        bar(s, P.white, [k, y0, -1], [-k, y0 + 4.87, -1], 0.16);
        bar(s, P.white, [-1, y0, k], [-1, y0 + 4.87, -k], 0.16);
      }
      if (i % 3 === 2) s.box(2.36, 0.5, 2.36, 0, y0 + 4.4, 0, P.red);
    }
    s.cyl(1.9, 1.9, 0.9, 0, 45, 0, P.navy, 12);
    g.add(new TorusGeometry(1.92, 0.07, 3, 16), G.amber, 0, 45.45, 0, Math.PI / 2, 0, 0);
    s.add(
      loft([
        { z: 0.85, pts: oct(2.6, 2.6, 0.5, 44.65, 1.9) },
        { z: 3.05, pts: oct(2.4, 2.4, 0.5, 44.65, 1.9) },
      ]),
      P.cream,
    );
    g.box(2.2, 0.9, 0.08, 1.9, 44.65, 3.07, [1.2, 1.5, 1.6]);
    for (let i = 0; i < 3; i++) g.box(0.08, 0.14, 0.4, 3.22, 44.0, 1.4 + i * 0.6, PORT);
    // the jib: two chords below and one above, laced; from -13 (the counter-jib) out to 39
    for (const z of [-0.9, 0.9]) s.box(52, 0.3, 0.3, 13, 46, z, P.white);
    s.box(38, 0.3, 0.3, 20, 48.2, 0, P.white);
    for (let i = 0; i < 9; i++) {
      const x0 = 1 + i * 4.2;
      for (const z of [-0.9, 0.9]) {
        bar(s, P.white, [x0, 46.15, z], [x0 + 2.1, 48.35, 0], 0.14);
        bar(s, P.white, [x0 + 2.1, 48.35, 0], [x0 + 4.2, 46.15, z], 0.14);
      }
    }
    // the counter-jib's weights: armoured blocks, a red belt round them, and its machinery house
    s.add(
      loft([
        { z: -1.3, pts: oct(6, 3.2, 0.6, 47.9, -9.5) },
        { z: 1.3, pts: oct(6, 3.2, 0.6, 47.9, -9.5) },
      ]),
      P.navy,
    );
    s.add(
      loft([
        { z: -1.36, pts: oct(6.1, 0.6, 0.15, 48.4, -9.5) },
        { z: 1.36, pts: oct(6.1, 0.6, 0.15, 48.4, -9.5) },
      ]),
      P.red,
    );
    s.add(
      loft([
        { z: -1.2, pts: oct(2.6, 2.6, 0.4, 47.6, -5.2) },
        { z: 1.2, pts: oct(2.6, 2.6, 0.4, 47.6, -5.2) },
      ]),
      P.steel,
    );
    for (let i = 0; i < 4; i++) s.box(0.06, 1.6, 0.8, -6.1 + i * 0.6, 48.9, 0, P.dsteel);
    // the head and its stays
    // (the two legs of the A-frame meet in a cast apex block, each ending against it a hand apart: run to one point, their
    //  inner faces lay in one plane near the top and fought)
    for (const z of [-0.9, 0.9]) bar(s, P.white, [-1, 46, z], [-0.04, 53.7, z * 0.2], 0.26);
    s.box(0.7, 0.9, 0.9, 0, 53.4, 0, P.dsteel);
    bar(s, P.white, [1.2, 46, 0], [0, 54, 0], 0.26);
    bar(s, P.dsteel, [0, 54, 0], [38.6, 48.4, 0], 0.12);
    bar(s, P.dsteel, [0, 54, 0], [-12, 46.4, 0], 0.12);
    g.ball(0.45, 0, 54.5, 0, G.red, 1, 1, 1, 5);
    g.box(0.3, 0.3, 0.3, 38.8, 48.6, 0, G.red);
    // the trolley; then all of it below (30, 46) hangs from there: the lines, the lifting frame, its lit grip, the cargo pod
    s.box(2.2, 0.5, 2.2, 30, 46, 0, P.dsteel);
    // (r16: the lines and the slings are held: the far version had lost them and the pod hung from nothing)
    s.held(() => {
      for (const x of [29.8, 30.2]) s.box(0.1, 19, 0.1, x, 26.9, 0, P.black);
    });
    s.add(
      loft([
        { z: -0.4, pts: oct(1.6, 1.1, 0.3, 26.45, 30) },
        { z: 0.4, pts: oct(1.6, 1.1, 0.3, 26.45, 30) },
      ]),
      P.red,
    );
    s.held(() => {
      for (const k of [-1, 1]) {
        bar(s, P.black, [30, 25.9, 0], [30 + k * 1.4, 24.1, 1.2], 0.07);
        bar(s, P.black, [30, 25.9, 0], [30 + k * 1.4, 24.1, -1.2], 0.07);
      }
    });
    s.box(3.4, 0.3, 2.8, 30, 23.8, 0, P.navy);
    g.box(3.0, 0.08, 2.4, 30, 23.72, 0, PORT);
    s.add(
      loft([
        { z: -1.2, pts: oct(3.0, 2.6, 0.35, 22.42, 30) },
        { z: 1.2, pts: oct(3.0, 2.6, 0.35, 22.42, 30) },
      ]),
      P.cream,
    );
    s.add(
      loft([
        { z: -1.26, pts: oct(3.06, 0.4, 0.1, 22.42, 30) },
        { z: 1.26, pts: oct(3.06, 0.4, 0.1, 22.42, 30) },
      ]),
      P.red,
    );
    s.surf(null);
  };
  def('crane', craneB, { cast: true, anim: 'dangle:46_30', far: farFrom(craneB) });
  const excavatorB = (s, g) => {
    // A DIGGER AT WORK. (It was boxes: two tracks, a house, a beam for the boom and one for the stick, three cones for teeth.)
    // UNDERCARRIAGE: each track a loop with rounded ends, grousers across its top run, the drive sprocket behind and the idler in
    // front, rollers along its frame; the car body between them and the slewing ring on it. UPPER: the house lofted in one
    // side profile with its edges bevelled, the counterweight curving round the back in dark iron, louvres over the engine,
    // the exhaust with its rain cap, hand rails along the top, a step up to the cab; the cab a frame of pillars round tinted
    // glass, a roof with its guard, work lamps and an amber beacon. FRONT: a bent boom of plate on its foot pins, lifted by two
    // rams (barrel and bright rod); the stick hung from its tip and worked by a ram along the boom's back; the bucket on the
    // end, worked through its links by a third ram: side plates, a curved back, the cutting lip and five teeth, down in the
    // dirt; hoses down the boom. (Same footprint as before: the bucket at about x 16.)
    const XS = (pts, t, z, col) => s.add(slab(pts, t).rotateX(-Math.PI / 2), col, 0, 0, z);
    const ram = (a, b, rb, rr) => {
      const m = [a[0] + (b[0] - a[0]) * 0.58, a[1] + (b[1] - a[1]) * 0.58, a[2] + (b[2] - a[2]) * 0.58];
      s.surf('paint');
      pipe(s, P.gold, a, m, rb, 7);
      s.surf('metal');
      pipe(s, 0xd9dde2, [m[0] - (b[0] - a[0]) * 0.04, m[1] - (b[1] - a[1]) * 0.04, m[2] - (b[2] - a[2]) * 0.04], b, rr, 6);
      s.surf(null);
    };
    // undercarriage
    const loop = [];
    for (let i = 0; i <= 8; i++) {
      const a = -Math.PI / 2 + (i / 8) * Math.PI;
      loop.push([3.9 + Math.cos(a) * 0.78, 0.78 + Math.sin(a) * 0.78]);
    }
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI / 2 + (i / 8) * Math.PI;
      loop.push([-3.9 + Math.cos(a) * 0.78, 0.78 + Math.sin(a) * 0.78]);
    }
    s.surf('iron');
    for (const z of [-3.1, 3.1]) {
      XS(loop, 0.95, z, 0x2a2a2e);
      for (let x = -3.5; x <= 3.6; x += 1.0) s.box(0.16, 0.08, 1.0, x, 1.53, z, 0x3a3a40);
      // (the frame inside the loop, with the sprocket, the idler and the rollers on its outer face)
      s.box(7.0, 0.7, 0.12, 0, 0.45, z + Math.sign(z) * 0.5, P.dsteel);
      for (const x of [-3.9, 3.9])
        s.add(
          new CylinderGeometry(x < 0 ? 0.62 : 0.5, x < 0 ? 0.62 : 0.5, 0.14, x < 0 ? 10 : 8),
          P.dsteel,
          x,
          0.78,
          z + Math.sign(z) * 0.52,
          Math.PI / 2,
          0,
          0,
        );
      for (let x = -2.4; x <= 2.5; x += 1.2) s.add(new CylinderGeometry(0.24, 0.24, 0.12, 6), P.steel, x, 0.42, z + Math.sign(z) * 0.6, Math.PI / 2, 0, 0);
    }
    s.box(3.2, 0.7, 5.3, 0, 0.75, 0, P.dsteel);
    s.cyl(1.9, 2.0, 0.3, 0, 1.45, 0, P.dsteel, 12);
    s.cyl(1.7, 1.7, 0.2, 0, 1.75, 0, P.black, 12);
    // the house: its side profile lofted across, bevelled at both sides; the counterweight its own piece behind
    const prof = (k) =>
      [
        [3.4, 1.95],
        [3.4, 3.7],
        [2.9, 4.25],
        [-2.9, 4.35],
        [-2.9, 1.95],
      ].map(([x, y]) => [x * k + (1 - k) * 0.2, y * k + (1 - k) * 3.1]);
    const cw = (k) =>
      [
        [-2.9, 1.95],
        [-2.9, 4.35],
        [-4.2, 4.1],
        [-4.95, 3.3],
        [-4.8, 2.3],
        [-4.3, 1.95],
      ].map(([x, y]) => [x * k + (1 - k) * -3.8, y * k + (1 - k) * 3.1]);
    s.surf('paint');
    s.add(
      loft([
        { z: -2.8, pts: prof(0.96) },
        { z: -2.66, pts: prof(1) },
        { z: 2.66, pts: prof(1) },
        { z: 2.8, pts: prof(0.96) },
      ]),
      P.gold,
    );
    s.surf('iron');
    s.add(
      loft([
        { z: -2.8, pts: cw(0.95) },
        { z: -2.64, pts: cw(1) },
        { z: 2.64, pts: cw(1) },
        { z: 2.8, pts: cw(0.95) },
      ]),
      0x34343a,
    );
    // louvres over the engine, each side
    for (const k of [-1, 1]) for (let i = 0; i < 6; i++) s.box(0.12, 1.0, 0.06, -2.6 + i * 0.36, 2.7, k * 2.83, P.black);
    s.surf('metal');
    s.cyl(0.13, 0.13, 1.5, -1.6, 4.2, -1.7, P.dsteel, 6);
    s.box(0.38, 0.05, 0.32, -1.6, 5.72, -1.7, P.dsteel, 0, 0, 0.35);
    for (const z of [-2.55, 2.55]) {
      for (const x of [-2.4, -0.4, 1.6]) s.box(0.06, 0.9, 0.06, x, 4.3, z, P.gold);
      s.box(4.1, 0.07, 0.07, -0.4, 5.2, z, P.gold);
    }
    s.box(0.7, 0.08, 0.5, 3.0, 2.5, 2.9, P.dsteel);
    s.box(0.7, 0.08, 0.5, 3.0, 3.1, 2.9, P.dsteel);
    // the cab: a skirt, tinted glass, pillars at its corners, the roof with its guard, the wiper, lamps and beacon
    const cx = 2.25,
      cz = 1.55;
    s.surf('paint').box(2.3, 1.05, 2.1, cx, 3.75, cz, P.gold);
    s.surf('metal').box(2.16, 1.9, 1.96, cx, 4.8, cz, 0x1f2a3a);
    s.surf('paint');
    for (const kx of [-1, 1]) for (const kz of [-1, 1]) s.box(0.14, 1.9, 0.14, cx + kx * 1.08, 4.8, cz + kz * 0.98, P.gold);
    s.box(0.14, 1.9, 0.1, cx + 0.2, 4.8, cz + 1.0, P.gold);
    s.box(2.5, 0.16, 2.3, cx, 6.7, cz, P.gold);
    s.surf('metal');
    for (const z of [-0.7, 0, 0.7]) s.box(2.3, 0.07, 0.07, cx, 6.98, cz + z, P.black);
    for (const kx of [-1, 1]) s.box(0.07, 0.12, 2.0, cx + kx * 1.1, 6.86, cz, P.black);
    s.box(0.04, 0.9, 0.04, cx + 1.1, 5.0, cz - 0.2, P.black, 0, 0, 0.5);
    s.box(0.3, 0.2, 0.16, cx + 1.0, 6.86, cz - 0.7, P.dsteel);
    s.box(0.3, 0.2, 0.16, cx + 1.0, 6.86, cz + 0.7, P.dsteel);
    s.cyl(0.12, 0.12, 0.2, cx - 0.8, 6.86, cz + 0.8, P.dsteel, 6);
    s.surf(null);
    g.box(0.06, 0.14, 0.12, cx + 1.16, 6.89, cz - 0.7, G.white);
    g.box(0.06, 0.14, 0.12, cx + 1.16, 6.89, cz + 0.7, G.white);
    g.ball(0.11, cx - 0.8, 7.12, cz + 0.8, G.amber, 1, 1.2, 1, 5);
    // the boom: two lengths of plate box bent at the knee, on its foot pins between two lugs on the house
    const B0 = [2.9, 3.4, 0],
      BK = [7.0, 10.3, 0],
      BT = [11.0, 11.9, 0];
    s.surf('paint');
    for (const z of [-0.7, 0.7]) s.box(1.2, 1.4, 0.22, 2.9, 2.7, z, P.gold);
    bar(s, P.gold, B0, BK, 1.25, 1.0);
    bar(s, P.gold, BK, BT, 1.05, 0.95);
    s.add(new SphereGeometry(0.68, 8, 5), P.gold, ...BK, 0, 0, 0, 1, 1, 0.72);
    s.surf('metal');
    for (const p of [B0, BT]) s.add(new CylinderGeometry(0.22, 0.22, 1.5, 8), P.steel, ...p, Math.PI / 2, 0, 0);
    // two rams lift it, from the front of the house to under its knee
    for (const z of [-0.78, 0.78]) ram([3.3, 2.5, z], [5.5, 7.9, z], 0.24, 0.12);
    s.surf('metal').add(new CylinderGeometry(0.14, 0.14, 1.9, 6), P.steel, 5.5, 7.9, 0, Math.PI / 2, 0, 0);
    // the stick: hung from the boom's tip, its tail above, the bucket's pin at its foot
    const ST = [10.2, 13.3, 0],
      SE = [15.5, 2.6, 0];
    s.surf('paint');
    bar(s, P.gold, ST, SE, 0.85, 0.8);
    s.surf('metal');
    s.add(new CylinderGeometry(0.2, 0.2, 1.2, 8), P.steel, ...SE, Math.PI / 2, 0, 0);
    // its ram along the boom's back, from the knee to the stick's tail
    ram([6.6, 10.2, 0], [10.25, 13.35, 0], 0.22, 0.11);
    // the bucket ram down the stick to the links, the links to the bucket
    const LK = [15.0, 3.9, 0];
    ram([11.3, 11.4, 0], LK, 0.2, 0.1);
    s.surf('metal');
    for (const z of [-0.5, 0.5]) {
      bar(s, P.dsteel, [LK[0], LK[1], z], [15.35, 3.5, z], 0.18, 0.12);
      bar(s, P.dsteel, [LK[0], LK[1], z], [16.4, 2.8, z], 0.18, 0.12);
    }
    // the bucket: two side plates, a curved back, the cutting lip and its teeth (the mouth turned down and in, its teeth in the ground: digging)
    const bk = [
      [15.3, 2.9],
      [16.6, 3.0],
      [17.5, 2.0],
      [17.4, 0.6],
      [16.5, -0.1],
      [15.3, 1.0],
    ];
    s.surf('iron');
    for (const z of [-0.95, 0.95]) XS(bk, 0.1, z, P.dsteel);
    for (let i = 0; i < 4; i++) {
      const a = bk[i],
        b = bk[i + 1];
      bar(s, 0x3a3a40, [a[0] - 0.03, a[1], 0], [b[0] - 0.03, b[1], 0], 0.12, 1.84);
    }
    bar(s, P.steel, [16.5, -0.1, 0], [16.1, 0.27, 0], 0.1, 1.96);
    for (let i = 0; i < 5; i++) {
      const t = new ConeGeometry(0.11, 0.55, 4);
      t.rotateZ(2.25);
      s.add(t, P.steel, 16.3, -0.25, -0.8 + i * 0.4, 0, 0, 0, 1, 1, 1.6);
    }
    s.surf(null);
    // hoses down the boom's top to the stick
    s.surf('cloth');
    for (const z of [-0.3, 0.3])
      tube(
        s,
        P.black,
        [
          [4.0, 5.85, z],
          [7.0, 10.95, z],
          [10.4, 12.2, z],
          [11.4, 12.05, z],
        ],
        () => 0.06,
        4,
        null,
        0,
      );
    s.surf(null);
  };
  def('excavator', excavatorB, { far: farFrom(excavatorB) });
  def(
    'cablecar',
    (s, g) => {
      // A PYLON OF THE CABLEWAY AND A CAR ON IT. (The car was a red box beside a pole, joined to nothing.) A tapered tower
      // with a ladder, a crossarm with a pair of sheaves at each end and a gangway under it, and the car hung from its grip
      // by a hanger: a skirt, a band of lit window all round, a roof. The car swings on its hanger (`dangle`).
      s.box(2.6, 0.8, 2.6, 0, 0, 0, P.concrete);
      s.cyl(0.55, 1.05, 28.4, 0, 0.8, 0, P.dsteel, 6);
      s.box(0.5, 27, 0.06, 0, 1.4, 1.0, P.steel);
      s.box(9, 0.9, 1.1, 0, 28.8, 0, P.dsteel);
      s.box(7.4, 0.14, 1.8, 0, 27.6, 0, P.steel);
      for (const k of [-1, 1]) {
        for (const z of [-0.6, 0.6]) s.add(new CylinderGeometry(0.7, 0.7, 0.22, 10), P.steel, k * 3.6, 29.9, z, Math.PI / 2, 0, 0);
        s.box(0.3, 1.2, 1.5, k * 3.6, 29.3, 0, P.dsteel);
        s.box(0.08, 1, 0.08, k * 3.6, 27.74, 0.85, P.steel);
        s.box(0.08, 1, 0.08, k * 3.6, 27.74, -0.85, P.steel);
      }
      // the car: everything from here down hangs from (3.5, 29)
      s.box(0.5, 0.5, 0.8, 3.5, 28.4, 0, P.dsteel);
      rod(s, P.dsteel, [3.5, 28.5, 0], [3.5, 25.7, 0], 0.22);
      s.surf('metal').box(4.3, 0.3, 3.3, 3.5, 25.4, 0, P.cream).surf(null);
      s.box(4, 1.2, 3, 3.5, 24.2, 0, P.red);
      g.box(4.04, 1.2, 3.04, 3.5, 23, 0, G.warm);
      for (const [x, z] of [
        [1.52, 1.52],
        [5.48, 1.52],
        [1.52, -1.52],
        [5.48, -1.52],
        [3.5, 1.52],
        [3.5, -1.52],
      ])
        s.box(0.16, 1.2, 0.16, x, 23, z, P.red);
      s.box(4, 1.3, 3, 3.5, 21.7, 0, P.red);
      s.box(3.6, 0.25, 2.6, 3.5, 21.45, 0, P.dsteel);
    },
    { anim: 'dangle:29_3.5' },
  );
  def(
    'container',
    (s, g) => {
      // A CARGO POD. (It was an Earth shipping container.) Lofted in an armoured eight-sided section, pale (each is given its own
      // colour where it is stacked), with ribs round it every two metres, a casting at each of its eight corners, at +x its doors
      // with their locking bars and a status lamp. 12 by 2.4 by 2.6, its foot on y = 0.
      s.surf('metal');
      const body = (x0, x1, w, h, ch) => {
        const t = loft([
          { z: x0, pts: oct(w, h, ch, 1.3) },
          { z: x1, pts: oct(w, h, ch, 1.3) },
        ]);
        t.rotateY(Math.PI / 2);
        return t;
      };
      s.add(body(-5.95, 5.95, 2.36, 2.6, 0.32), P.white);
      for (let i = 0; i < 3; i++) s.add(body(-3.0 + i * 3.0 - 0.11, -3.0 + i * 3.0 + 0.11, 2.44, 2.68, 0.34), P.cream);
      for (const x of [-5.85, 5.85]) for (const z of [-1.06, 1.06]) s.box(0.3, 0.26, 0.3, x, 2.34, z, P.dsteel);
      s.box(0.06, 2.0, 2.0, 5.97, 0.3, 0, P.steel);
      for (const z of [-0.5, 0.5]) {
        s.box(0.06, 2.2, 0.06, 6.03, 0.2, z, P.dsteel);
        s.box(0.08, 0.1, 0.36, 6.04, 1.2, z, P.dsteel);
      }
      s.box(0.05, 2.0, 0.04, 6.01, 0.3, 0, P.dsteel);
      g.box(0.06, 0.14, 0.14, 6.02, 2.38, 0.85, PORT);
      // (the sides: a plate let into each bay between the ribs, a few centimetres proud and a shade darker, so the pod reads in
      //  panels and two tones whatever its livery; the stencilled code on the end bays; a red belt round the door end)
      for (const k of [-1, 1]) {
        // (r14 decals: the bay plates were boxes 2 cm proud (they flickered far off: docs/shared/rendering-and-shaders.md, 'Why far things flicker') and the code a black
        //  box: a pressed 'panel' in each bay and a 'stencil4' code now, on the side itself)
        for (const x of [-4.5, -1.5, 1.5, 4.5]) s.decal('panel', 2.5, 1.6, x, 1.3, k * 1.18, { n: [0, 0, k], col: 0xc4ccd4 });
        s.decal('stencil4', 1.1, 0.275, 4.5 * k, 1.96, k * 1.18, { n: [0, 0, k], col: 0x30343a, lift: 0.03 });
      }
      s.surf('paint');
      s.add(body(5.35, 5.6, 2.42, 2.66, 0.33), P.red);
      s.surf(null);
    },
    { lod: true },
  );
  // ── THE CARRIER, BUILT IN BAYS. (The review of 12 December: it was one section two boxes deep, drawn stretched to the length
  // of the deck, so nothing on it could run across it, its ends were cut off square, and the grain of its plate ran two hundred
  // metres long.) A deck is now laid as a row of BAYS, each 26 m long at the real width, end to end, closed by a bow and a stern
  // (scenery/Solstice.js, `_carrier`). A bay: the flight deck in non-slip plate on its edge beams, the hull under the overhang on
  // knees, a red belt at the waterline and navy under it, a row of amber ports down each side and a rubbing strake, the catwalk
  // round the deck edge with its rails, edge lights let into the coaming, tie-down pads in rows, the deck-edge line and a painted
  // parking ring with its lead-in line where an interceptor stands; outboard, a sponson with a point-defence mount (-x), and a
  // raft rack and a whip aerial (+x). `kind`: 'pair' (a ring each side), 'lift' (+x: a deck-edge lift, the hangar door behind it,
  // its guide trunks), 'plain' (+x: no ring: where the island stands), 'bare' (no ring either side: under a wide road). Deck top at y = 0, +z forward, waterline about y = -5.2.
  const CV = { deck: 0x4b5058, hull: 0x9aa3ad, line: 0xf3e3c8, mark: 0xf2b632, dark: 0x2a2d33, glass: 0x1f2a3a };
  const BAY = 26;
  const sideSlab = (pts, t) => slab(pts, t).rotateX(-Math.PI / 2); // (an outline [x, y] in the XY plane, t thick along z)
  // PAINT ON A DECK (r14, hidden faces): a marking 3 cm thick was a box of twelve triangles, ten of them its underside, in the deck,
  // and four sides a hair high; now its top face only, at the height the box's top was. `ry` turns it as the box was turned.
  // (r15: kept in the far version, `farFrom`: the parking rings and lines are what a driver reads the deck by from afar)
  const deckPaint = (s, w, d, x, y, z, col, ry = 0) => {
    const q = new PlaneGeometry(w, d).rotateX(-Math.PI / 2);
    q.userData.keepFar = true;
    return s.add(q, col, x, y, z, 0, ry, 0);
  };
  const carrierBay = (s, g, kind) => {
    const h = BAY / 2,
      LIFT = 8.2; // (the lift's half length)
    // the deck, and the hull under it
    s.surf('concrete');
    if (kind === 'lift') {
      s.box(63.5, 1.0, BAY, -3.25, -1.0, 0, CV.deck);
      for (const z of [-(h + LIFT) / 2, (h + LIFT) / 2]) s.box(6.5, 1.0, h - LIFT, 31.75, -1.0, z, CV.deck);
    } else s.box(70, 1.0, BAY, 0, -1.0, 0, CV.deck);
    s.surf('metal');
    s.box(57, 5.2, BAY, 0, -6.2, 0, CV.hull);
    s.box(54, 4.8, BAY, 0, -11, 0, P.navy);
    s.surf('paint').box(57.12, 1.3, BAY, 0, -6.0, 0, P.red);
    for (const k of [-1, 1]) {
      const lift = kind === 'lift' && k > 0,
        ring = (k < 0 && kind !== 'bare') || kind === 'pair',
        // (where the edge runs: all along, or either side of the lift)
        spans = lift
          ? [
              [-h, -LIFT],
              [LIFT, h],
            ]
          : [[-h, h]],
        open = (z) => !lift || Math.abs(z) > LIFT + 0.4;
      s.surf('metal');
      for (const [z0, z1] of spans) {
        const zc = (z0 + z1) / 2,
          L = z1 - z0;
        s.box(0.5, 0.7, L, k * 34.7, -1.7, zc, CV.dark); // (the edge beam)
        s.box(0.35, 0.22, L, k * 34.82, -0.02, zc, CV.dark); // (the coaming)
        s.box(0.14, 0.2, L, k * 28.57, -4.1, zc, CV.dark); // (the rubbing strake)
        s.surf('paint');
        deckPaint(s, 0.45, L, k * 31, 0.03, zc, CV.line);
        s.surf('metal');
      }
      // knees under the overhang, and the catwalk on its brackets (broken where the sponson stands, on -x)
      for (const z of [-9.75, -3.25, 3.25, 9.75]) {
        if (!open(z)) continue;
        s.add(
          sideSlab(
            [
              [k * 28.4, -1.0],
              [k * 34.95, -1.0],
              [k * 34.95, -1.4],
              [k * 28.4, -4.4],
            ],
            0.35,
          ),
          CV.hull,
          0,
          0,
          z,
        );
        bar(s, CV.dark, [k * 34.9, -2.4, z], [k * 36.75, -1.66, z], 0.16);
      }
      const walk =
        k < 0
          ? [
              [-h, -2.7],
              [2.7, h],
            ]
          : spans;
      for (const [z0, z1] of walk) {
        const zc = (z0 + z1) / 2,
          L = z1 - z0;
        s.box(1.8, 0.12, L, k * 35.95, -1.62, zc, P.steel);
        s.box(0.06, 0.06, L, k * 36.8, -0.46, zc, P.steel);
        s.box(0.05, 0.05, L, k * 36.8, -0.98, zc, P.steel);
        for (let z = z0 + 0.15; z <= z1 - 0.1; z += 2.6) s.cyl(0.035, 0.035, 1.13, k * 36.8, -1.52, z, P.steel, 4);
      }
      // edge lights let into the coaming; the deck's tie-down pads; the parking ring and its lead-in
      for (const z of [-9.75, -3.25, 3.25, 9.75]) if (open(z)) g.box(0.04, 0.09, 0.5, k * 34.59, 0.04, z, G.amber);
      s.surf('paint');
      for (let i = 0; i < 8; i++) {
        const z = -11.4 + i * 3.25;
        for (const x of [19.4, 33.7]) {
          if (ring && Math.hypot(x - 27, z) < 7.2) continue;
          if (lift && x > 30 && !open(z)) continue;
          deckPaint(s, 0.36, 0.36, k * x, 0.03, z, CV.dark);
        }
      }
      if (ring) {
        const R = 6.5;
        for (let i = 0; i < 16; i++) {
          const a = ((i + 0.5) / 16) * 6.2832;
          deckPaint(s, 0.3, 2.62, k * 27 + Math.cos(a) * R, 0.03, Math.sin(a) * R, CV.mark, -a);
        }
        deckPaint(s, 5.8, 0.3, k * 17.3, 0.03, 0, CV.mark);
        deckPaint(s, 2.4, 0.3, k * 27, 0.03, 0, CV.mark);
        deckPaint(s, 0.3, 2.4, k * 27, 0.06, 0, CV.mark);
      }
      s.surf('metal');
      // (r13: the hull's sides were two flat boxes, grey over navy, from the deck edge to the keel. Plated now: four plates a
      //  side on each tier, a shade apart and 4 cm proud, a butt seam standing between each, and a strake along each tier)
      // (r15: kept in the far version too: the plates' two shades are the side's big steps of colour; the straps go by size)
      for (let i = 0; i < 4; i++) {
        const z = -h + 3.25 + i * 6.5;
        if (!open(z - 2.6) || !open(z + 2.6)) continue;
        s.box(0.08, 3.3, 6.3, k * 28.51, -4.55, z, i % 2 ? 0x868f9a : 0xadb6c0);
        s.box(0.08, 4.4, 6.3, k * 27.02, -10.7, z, i % 2 ? 0x1f3254 : 0x34507a);
        s.box(0.12, 3.3, 0.24, k * 28.58, -4.55, z + 3.25, CV.dark);
        s.box(0.12, 4.4, 0.24, k * 27.09, -10.7, z + 3.25, 0x16223a);
      }
      if (!s.far)
        for (const [x, y] of [
          [28.56, -2.3],
          [28.6, -4.55],
          [27.06, -8.5],
          [27.1, -10.7],
        ])
          s.box(0.12, 0.16, BAY, k * x, y, 0, CV.dark);
      // the ports down the side
      for (let i = 0; i < 10; i++) {
        const z = -11.7 + i * 2.6;
        if (open(z)) g.box(0.06, 0.5, 0.9, k * 28.53, -3.25, z, PORT);
      }
    }
    if (kind === 'bare') {
      // (r12) THE SKY-CARRIER'S KEEL (bare bays are only laid under the landing of The Cannon, in the air): a keel and two bilge
      // keels, frames across the bottom, and a pair of lift drives on it (props/liftdrive.js): it was one flat dark plane with
      // nothing under it to hold the ship up
      s.surf('metal');
      s.box(2.6, 1.1, BAY, 0, -12.05, 0, CV.dark);
      for (const k of [-1, 1]) s.box(0.6, 0.8, BAY, k * 22, -11.75, 0, CV.dark);
      for (const z of [-9.75, 9.75]) s.box(51.6, 0.5, 0.45, 0, -11.45, z, CV.dark);
      for (const z of [-3.25, 3.25])
        for (const [x0, x1] of [
          [-25.8, -19.4],
          [-8.6, 8.6],
          [19.4, 25.8],
        ])
          s.box(x1 - x0, 0.5, 0.45, (x0 + x1) / 2, -11.45, z, CV.dark);
      for (const k of [-1, 1]) liftDrive(s, g, k * 14, 0, -11, { far: !!s.far, light: [0.6, 2.0, 3.8] });
    }
    // -x: a sponson outboard with its point-defence mount, a rail round it, a strut down to the hull
    {
      const x = -37.1;
      s.box(4.4, 1.2, 5.2, x, -2.8, 0, CV.hull);
      s.box(4.5, 0.12, 5.3, x, -1.62, 0, P.steel);
      for (const z of [-2, 2]) bar(s, CV.dark, [x - 1.6, -2.8, z], [-28.6, -5.6, z], 0.36);
      s.box(0.06, 0.06, 5.3, x - 2.2, -0.46, 0, P.steel);
      for (const z of [-2.6, 0, 2.6]) s.cyl(0.035, 0.035, 1.13, x - 2.2, -1.52, z, P.steel, 4);
      s.add(facet(new CylinderGeometry(0.85, 1.0, 0.7, 8)), CV.dark, x, -1.16, 0);
      s.surf('paint').ball(0.95, x, -0.3, 0, P.white, 1, 0.85, 1, 10).surf('metal');
      s.box(1.0, 0.5, 0.8, x - 0.5, -0.75, 0, P.navy);
      for (const z of [-0.22, 0.22]) s.add(new CylinderGeometry(0.09, 0.11, 2.6, 6), CV.dark, x - 2.2, -0.15, z, 0, 0, Math.PI / 2 - 0.35);
      g.box(0.12, 0.12, 0.12, x + 0.6, 0.62, 0, G.red);
    }
    // +x: a raft rack on a small platform (not where the lift is), and a whip aerial off the catwalk
    if (kind !== 'lift') {
      s.box(2.6, 0.9, 4.6, 36.2, -2.55, 0, CV.hull);
      s.box(0.2, 1.2, 4.6, 37.4, -1.65, 0, CV.dark);
      s.surf('paint');
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 2; j++) s.add(new CylinderGeometry(0.34, 0.34, 1.3, 8), P.white, 35.6 + j * 0.85, -1.27, -1.5 + i * 1.5, Math.PI / 2, 0, 0);
      s.surf('metal');
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) s.box(0.7, 0.06, 0.12, 35.6 + j * 0.85, -1.68, -1.5 + i * 1.5 + 0.45, CV.dark);
      s.box(0.3, 0.4, 0.3, 36.8, -1.56, -8, CV.dark);
      pipe(s, CV.dark, [36.8, -1.2, -8], [40.0, 8.4, -8], 0.06, 5);
    } else {
      // the deck-edge lift: its platform at deck height, its guide trunks on the hull, the hangar's door open behind it
      s.surf('concrete').box(15.2, 0.9, 16.3, 36.3, -0.9, 0, CV.deck);
      s.surf('metal');
      for (const z of [-6, -2, 2, 6]) s.box(15, 0.5, 0.4, 36.3, -1.4, z, CV.dark);
      s.box(0.5, 0.6, 16, 43.65, -1.5, 0, CV.dark);
      for (const z of [-8.65, 8.65]) s.box(1.2, 6.4, 1.0, 29.1, -6.2, z, CV.dark);
      s.box(0.08, 3.4, 14.6, 28.54, -4.5, 0, CV.dark);
      for (let i = 0; i < 6; i++) s.box(0.1, 3.4, 0.14, 28.6, -4.5, -6.25 + i * 2.5, CV.hull);
      g.box(0.05, 0.14, 13.6, 28.62, -1.42, 0, [1.2, 1.15, 1.0]);
      s.surf('paint');
      deckPaint(s, 0.3, 16, 43.5, 0.03, 0, CV.mark);
      for (const z of [-7.75, 7.75]) deckPaint(s, 14.6, 0.3, 36.15, 0.03, z, CV.mark);
      s.surf('metal');
      for (const z of [-7.8, 7.8]) g.box(0.3, 0.08, 0.3, 43.6, 0.03, z, G.amber);
    }
    s.surf(null);
  };
  // the bow: the deck in a broad rounded spoon, the hull lofted fine to its stem with a flare, the belt and the ports run on, the
  // hawse pipes, the anchors, the jackstaff and the running lights. From z = 0 (where the last bay ends) forward to z = 38.5.
  // (`hw(z, y)`: the half breadth of the hull at z and height y, through its stations)
  const BOW = [
      [0, 28.5, 28.0, -11],
      [12, 27.8, 25.0, -10.8],
      [22, 24, 17, -10],
      [29, 18.5, 10, -8.6],
      [34, 11.5, 4, -6.8],
      [37.5, 3.5, 0.8, -5.2],
    ],
    STERN = [
      [0, 28.5, 28.0, -11],
      [-6, 28.2, 25.5, -9.5],
      [-11.5, 27.5, 22, -6.8],
    ];
  const station = ([z, ht, hb, yb], grow = 0, y0 = null, y1 = null) => {
    const hm = hb + 0.7 * (ht - hb),
      at = (y) => (y < -4.5 ? hb + ((hm - hb) * (y - yb)) / (-4.5 - yb) : hm + ((ht - hm) * (y + 4.5)) / 3.55) + grow;
    if (y0 === null)
      return {
        z,
        pts: [
          [-hb, yb],
          [hb, yb],
          [hm, -4.5],
          [ht, -0.95],
          [-ht, -0.95],
          [-hm, -4.5],
        ],
      };
    const a = Math.max(y0, yb + 0.05);
    return {
      z,
      pts: [
        [-at(a), a],
        [at(a), a],
        [at(y1), y1],
        [-at(y1), y1],
      ],
    };
  };
  const hwAt = (ST, z, y) => {
    for (let i = 1; i < ST.length; i++) {
      const A = ST[i - 1],
        B = ST[i];
      if ((z - A[0]) * (z - B[0]) <= 0) {
        const t = (z - A[0]) / (B[0] - A[0] || 1),
          q = A.map((v, j) => v + (B[j] - v) * t),
          pts = station(q).pts;
        return y < -4.5 ? pts[1][0] + ((pts[2][0] - pts[1][0]) * (y - q[3])) / (-4.5 - q[3]) : pts[2][0] + ((pts[3][0] - pts[2][0]) * (y + 4.5)) / 3.55;
      }
    }
    return 0;
  };
  const carrierEnd = (s, g, bow) => {
    const ST = bow ? BOW : STERN,
      d = bow ? 1 : -1;
    s.surf('concrete');
    const out = bow
      ? [
          [-35, 0],
          [35, 0],
          [34.2, 12],
          [29, 24],
          [18, 34],
          [0, 38.5],
          [-18, 34],
          [-29, 24],
          [-34.2, 12],
        ]
      : [
          [-35, 0],
          [35, 0],
          [34.5, -9],
          [31, -13],
          [-31, -13],
          [-34.5, -9],
        ];
    s.add(slab(out, 1.0), CV.deck, 0, -0.5, 0);
    s.surf('metal');
    s.add(loft(ST.map((q) => station(q))), CV.hull);
    s.surf('paint').add(loft(ST.map((q) => station(q, 0.06, -6.0, -4.7))), P.red);
    // the deck-edge line run on, and lights round the edge
    deckPaint(s, 0.45, 11, -31, 0.03, d * 5.5, CV.line);
    deckPaint(s, 0.45, 11, 31, 0.03, d * 5.5, CV.line);
    s.surf('metal');
    for (let i = 1; i < out.length; i++) {
      const [x0, z0] = out[i],
        [x1, z1] = out[(i + 1) % out.length];
      if (Math.abs(z0) < 0.1 && Math.abs(z1) < 0.1) continue;
      const mx = (x0 + x1) / 2,
        mz = (z0 + z1) / 2,
        k = 1 - 0.5 / Math.hypot(mx, mz - d * 6);
      g.box(0.4, 0.05, 0.4, mx * k, 0, d * 6 + (mz - d * 6) * k, G.amber);
    }
    // the ports along the side
    for (let z = 2.6; z < (bow ? 27 : 10); z += 2.6) {
      const zz = d * z;
      for (const k of [-1, 1]) {
        const x = hwAt(ST, zz, -3.0) + 0.03,
          slope = (hwAt(ST, zz + 1, -3.0) - hwAt(ST, zz - 1, -3.0)) / 2;
        g.box(0.06, 0.5, 0.9, k * x, -3.25, zz, PORT, k * Math.atan(slope));
      }
    }
    // (r13 round 2, GPU review 2: the stern's side "still reads as one flat grey wall with a single red stripe": plated as the
    //  bays are, the upper tier in plates two shades apart following the side round, a dark strap between each)
    for (const k of [-1, 1])
      for (let i = 0, z = d * 2.4; Math.abs(z) < (bow ? 24 : 10); i++, z += d * 4.4) {
        const x = hwAt(ST, z, -4.55),
          slope = (hwAt(ST, z + 1, -4.55) - hwAt(ST, z - 1, -4.55)) / 2,
          a = k * Math.atan(slope),
          nx = Math.cos(Math.atan(slope));
        s.add(new BoxGeometry(0.08, 3.1, 4.25), i % 2 ? 0x868f9a : 0xadb6c0, k * (x + 0.03 * nx), -4.55, z, 0, a, 0);
        s.add(new BoxGeometry(0.12, 3.1, 0.24), CV.dark, k * (x + 0.06 * nx), -4.55, z + d * 2.2, 0, a, 0);
      }
    if (bow) {
      // hawse pipes and anchors, each side
      for (const k of [-1, 1]) {
        const z = 29.5,
          x = hwAt(ST, z, -2.6),
          sl = (hwAt(ST, z + 1, -2.6) - hwAt(ST, z - 1, -2.6)) / 2,
          a = Math.atan(sl); // (the side's angle in plan)
        const nx = Math.cos(a),
          nz = -Math.sin(a); // (its outward normal, for k = 1)
        s.add(new CylinderGeometry(0.75, 0.75, 0.6, 10), CV.dark, k * (x + nx * 0.05), -2.6, z + nz * 0.05, 0, k * a, k * (Math.PI / 2));
        const xa = hwAt(ST, z, -3.7),
          xc = hwAt(ST, z, -4.85);
        s.add(new BoxGeometry(0.5, 2.4, 1.3), CV.dark, k * (xa + nx * 0.22), -3.7, z + nz * 0.22, 0, k * a, 0);
        s.add(new BoxGeometry(0.5, 0.45, 2.6), CV.dark, k * (xc + nx * 0.22), -4.85, z + nz * 0.22, 0, k * a, 0);
      }
      // the jackstaff and the running lights
      s.cyl(0.08, 0.1, 5, 0, 0, 36.8, CV.dark, 5);
      s.surf('cloth')
        .add(new BoxGeometry(0.05, 1.2, 1.8), P.red, 0, 4.3, 37.75)
        .surf('metal');
      g.box(0.25, 0.25, 0.25, 33.6, 0.05, 12.6, G.green);
      g.box(0.25, 0.25, 0.25, -33.6, 0.05, 12.6, G.red);
      // knees under the spoon's overhang
      for (const z of [6, 14, 22]) {
        const xh = hwAt(ST, z, -1.0) - 0.4,
          xd = z < 12 ? 35 - (0.8 * z) / 12 : 34.2 - (5.2 * (z - 12)) / 12;
        for (const k of [-1, 1])
          s.add(
            sideSlab(
              [
                [k * xh, -1.0],
                [k * (xd - 0.4), -1.0],
                [k * (xd - 0.4), -1.4],
                [k * xh, -4.4],
              ],
              0.35,
            ),
            CV.hull,
            0,
            0,
            z,
          );
      }
    } else {
      // the transom: its ports, its stern lights, the gallery across it on brackets with its rail
      for (let i = 0; i < 11; i++) g.box(0.9, 0.5, 0.06, -20 + i * 4, -3.25, -11.53, PORT);
      // (r12: the transom was one flat plate under its ports. Frames up it between the ports, standing 22 cm proud, so each port
      //  sits in its own bay; a boot stringer across it at the waterline; and the deck's edge carried over it as a coaming)
      s.surf('metal');
      for (let i = 0; i < 10; i++) {
        const x = -18 + i * 4;
        s.box(0.3, 5.4, 0.27, x, -6.6, -11.585, CV.dark);
      }
      s.box(42, 0.32, 0.2, 0, -5.36, -11.55, CV.dark);
      s.box(54.4, 0.24, 0.3, 0, -1.2, -11.6, CV.dark);
      g.box(0.8, 0.4, 0.08, 0, -1.9, -11.55, G.white);
      for (const x of [-25, 25]) g.box(0.4, 0.4, 0.08, x, -1.9, -11.55, G.white);
      s.box(30, 0.14, 1.8, 0, -2.3, -12.4, P.steel);
      s.box(30, 0.06, 0.06, 0, -1.2, -13.26, P.steel);
      s.box(30, 0.05, 0.05, 0, -1.7, -13.26, P.steel);
      for (let x = -15; x <= 15.01; x += 2.5) s.cyl(0.035, 0.035, 1.1, x, -2.16, -13.26, P.steel, 4);
      for (const x of [-13, -6.5, 0, 6.5, 13]) bar(s, CV.dark, [x, -3.4, -11.5], [x, -2.32, -13.2], 0.14);
      // (r13: the stern's underside, the bottom rising from the bays' keel line to the transom, was one flat plane: seen from
      //  below and behind, as the car flies at the sky-carrier. The keel carried up it to the transom, two bilge keels, frames
      //  across it, and a pair of rudders on their stocks under the transom.)
      {
        const yb = (z) => (z > -6 ? -11 + (-z * 1.5) / 6 : -9.5 + ((-6 - z) * 2.7) / 5.5),
          hbz = (z) => (z > -6 ? 28 + (z * 2.5) / 6 : 25.5 + ((z + 6) * 3.5) / 5.5);
        bar(s, CV.dark, [0, yb(0.2) - 0.45, 0.2], [0, yb(-6) - 0.45, -6], 2.6, 1.1);
        bar(s, CV.dark, [0, yb(-6) - 0.45, -6], [0, yb(-11.3) - 0.45, -11.3], 2.6, 1.1);
        for (const k of [-1, 1]) {
          bar(s, CV.dark, [k * 22, yb(0.2) - 0.3, 0.2], [k * 21, yb(-6) - 0.3, -6], 0.6, 0.8);
          bar(s, CV.dark, [k * 21, yb(-6) - 0.3, -6], [k * 19, yb(-10) - 0.3, -10], 0.6, 0.8);
        }
        for (const z of [-2.6, -5.2, -7.8, -10.2]) {
          const w = hbz(z) - 1.2;
          for (const [x0, x1] of [
            [-w, -1.4],
            [1.4, w],
          ])
            s.box(x1 - x0, 0.5, 0.45, (x0 + x1) / 2, yb(z) - 0.27, z, CV.dark);
        }
        // (each rudder's top runs into the sloping bottom along its whole length: 1.5 m in at its fore end, 0.17 m at its aft)
        for (const k of [-1, 1]) {
          const x = k * 10;
          s.add(new BoxGeometry(0.55, 4.4, 2.8), CV.dark, x, -9.4, -9.0);
          s.add(new BoxGeometry(0.62, 0.3, 3.0), CV.hull, x, -11.6, -9.0);
        }
      }
      for (const z of [-3.5, -8])
        for (const k of [-1, 1]) {
          const xh = hwAt(ST, z, -1.0) - 0.4;
          s.add(
            sideSlab(
              [
                [k * xh, -1.0],
                [k * 34.4, -1.0],
                [k * 34.4, -1.4],
                [k * xh, -4.4],
              ],
              0.35,
            ),
            CV.hull,
            0,
            0,
            z,
          );
        }
    }
    s.surf(null);
  };
  const carrierPair = (s, g) => carrierBay(s, g, 'pair'),
    carrierLift = (s, g) => carrierBay(s, g, 'lift'),
    carrierPlain = (s, g) => carrierBay(s, g, 'plain'),
    carrierBare = (s, g) => carrierBay(s, g, 'bare'),
    carrierBow = (s, g) => carrierEnd(s, g, true),
    carrierStern = (s, g) => carrierEnd(s, g, false);
  // (r13 round 2, GPU review 2: "the side of each bay and of the stern still reads as one flat grey wall with a single red stripe"
  //  at nightfall: the plating was a shade apart and the hull took no light after dark. The hulls are `floodlit` now, as the deck
  //  and what stands on it are (scenery/Solstice.js `begin`: lit from the deck edge, more on the sides than the deck), and the
  //  plates are two shades well apart with dark butt straps and a landing seam along each tier.)
  // (r14: `lod: false` on the carriers: their hand-made far versions were never drawn before light batches got far versions
  //  (Scatter, round 14), and seen on the card they lose a landing ring of the deck paint. Until one is made that keeps it, near only.)
  // (r15: far versions again, from the near builder (`farFrom`), keeping every stroke of deck paint (`deckPaint`: `keepFar`))
  def('carrier', carrierPair, { mat: 'floodlit', far: farFrom(carrierPair) });
  def('carrierlift', carrierLift, { mat: 'floodlit', far: farFrom(carrierLift) });
  def('carrierplain', carrierPlain, { mat: 'floodlit', far: farFrom(carrierPlain) });
  def('carrierbare', carrierBare, { mat: 'floodlit', far: farFrom(carrierBare) });
  def('carrierbow', carrierBow, { mat: 'floodlit', far: farFrom(carrierBow) });
  def('carrierstern', carrierStern, { mat: 'floodlit', far: farFrom(carrierStern) });
  // A CARRIER'S ISLAND. (It was boxes stepped up the deck with a pole and a dome.) The fleet's language: three tiers lofted in
  // chamfered armour, each set in from the one under it, a red belt round the lowest; bands of windows lit down both sides; the
  // bridge forward on top with its glazing raked out and lit, wings out each side on brackets; flight control on the deck side,
  // glazed and leaning out over the deck; the funnel aft, lofted, banded, its uptakes capped; a tripod mast with its yards, an
  // array, the radome, lamps; flat search arrays let into the faces of the top tier; doors at the foot with lamps over them,
  // rails round every roof and a ladder up the after face. Its foot at y = 0 on the deck, its length along z, bridge at +z;
  // +x is the side towards the middle of the deck.
  const islandB = (s, g) => {
    const tier = (y0, y1, w, z0, z1, ch, col) =>
      loft([
        { z: z0, pts: oct(w - 1.2, y1 - y0, ch + 0.5, (y0 + y1) / 2) },
        { z: z0 + 0.8, pts: oct(w, y1 - y0, ch, (y0 + y1) / 2) },
        { z: z1 - 0.8, pts: oct(w, y1 - y0, ch, (y0 + y1) / 2) },
        { z: z1, pts: oct(w - 1.2, y1 - y0, ch + 0.5, (y0 + y1) / 2) },
      ]);
    s.surf('metal');
    s.add(tier(-0.1, 8.2, 12, -17, 17, 0.9), CV.hull);
    const band = (y0, y1, w, z0, z1) =>
      loft([
        {
          z: z0,
          pts: [
            [-(w - 1.2) / 2, y0],
            [(w - 1.2) / 2, y0],
            [(w - 1.2) / 2, y1],
            [-(w - 1.2) / 2, y1],
          ],
        },
        {
          z: z0 + 0.8,
          pts: [
            [-w / 2, y0],
            [w / 2, y0],
            [w / 2, y1],
            [-w / 2, y1],
          ],
        },
        {
          z: z1 - 0.8,
          pts: [
            [-w / 2, y0],
            [w / 2, y0],
            [w / 2, y1],
            [-w / 2, y1],
          ],
        },
        {
          z: z1,
          pts: [
            [-(w - 1.2) / 2, y0],
            [(w - 1.2) / 2, y0],
            [(w - 1.2) / 2, y1],
            [-(w - 1.2) / 2, y1],
          ],
        },
      ]);
    s.surf('paint')
      .add(band(5.8, 6.5, 12.12, -17.05, 17.05), P.red)
      .surf('metal');
    s.add(tier(8.2, 14.2, 10.8, -15, 12, 0.8), CV.hull);
    s.add(tier(14.2, 18.6, 9.4, -12, 9, 0.7), CV.hull);
    s.add(tier(18.6, 21.6, 10.2, 1.5, 11, 0.6), P.navy);
    // window bands down both sides of the tiers: a dark band, the windows lit in it
    for (const [y, z0, z1, x] of [
      [3.4, -14.5, 14.5, 6.0],
      [10.4, -12.5, 9.5, 5.4],
      [15.6, -10, 0, 4.7],
    ])
      for (const k of [-1, 1]) {
        // (flight control stands on the deck side of the top tier, over z -8..0: no windows behind it)
        if (k > 0 && y > 15) {
          s.box(0.06, 1.4, 1.8, k * (x + 0.02), y - 0.2, -10, CV.dark);
          g.box(0.06, 0.9, 1.5, k * (x + 0.07), y, -10, [1.15, 1.1, 0.95]);
          continue;
        }
        s.box(0.06, 1.4, z1 - z0 + 1.8, k * (x + 0.02), y - 0.2, (z0 + z1) / 2, CV.dark);
        for (let z = z0; z <= z1 + 0.01; z += 2.5) g.box(0.06, 0.9, 1.5, k * (x + 0.07), y, z, [1.15, 1.1, 0.95]);
      }
    // the bridge glazing, raked out, and its wings on brackets
    s.add(new BoxGeometry(10.0, 2.8, 0.3), CV.glass, 0, 20.1, 11.25, 0.32, 0, 0);
    for (let i = 0; i < 6; i++) g.box(1.4, 1.5, 0.08, -3.9 + i * 1.56, 19.45, 11.48, [1.2, 1.3, 1.35], 0, 0.32);
    for (let i = 0; i < 7; i++) s.add(new BoxGeometry(0.12, 2.9, 0.36), CV.dark, -4.68 + i * 1.56, 20.1, 11.3, 0.32, 0, 0);
    s.box(17, 0.3, 2.6, 0, 18.25, 9.6, P.navy);
    for (const k of [-1, 1]) {
      bar(s, CV.dark, [k * 4.6, 15.6, 9.6], [k * 8.2, 18.3, 9.6], 0.25);
      s.box(0.05, 1.0, 2.6, k * 8.47, 18.55, 9.6, P.steel);
      s.box(1.6, 1.2, 1.8, k * 7.4, 18.55, 9.4, P.navy);
      g.box(0.08, 0.5, 1.2, k * 8.22, 19.0, 9.4, [1.2, 1.3, 1.35]);
      g.box(0.3, 0.3, 0.3, k * 8.2, 19.95, 9.4, k > 0 ? G.green : G.red);
    }
    s.box(10.8, 0.35, 10, 0, 21.6, 6.25, CV.dark);
    // flight control, leaning out over the deck (+x) from the second tier
    s.add(
      loft([
        {
          z: -8,
          pts: [
            [4.5, 14.2],
            [7.2, 14.6],
            [7.6, 17.4],
            [4.5, 17.4],
          ],
        },
        {
          z: 0,
          pts: [
            [4.5, 14.2],
            [7.2, 14.6],
            [7.6, 17.4],
            [4.5, 17.4],
          ],
        },
      ]),
      CV.hull,
    );
    s.add(new BoxGeometry(0.2, 1.8, 7.4), CV.glass, 7.5, 16.0, -4, 0, 0, -0.14);
    for (let i = 0; i < 5; i++) g.box(0.08, 1.2, 1.3, 7.62, 15.4, -6.6 + i * 1.3, [1.2, 1.3, 1.35], 0, 0, -0.14);
    // the funnel, aft: lofted, banded, its uptakes capped, a grille in its side
    s.add(
      loft([
        { z: -11.5, pts: oct(5.2, 10, 1.2, 23.6) },
        { z: -6.5, pts: oct(5.6, 10, 1.3, 23.6) },
        { z: -4.0, pts: oct(4.8, 9.2, 1.1, 23.2) },
      ]),
      CV.hull,
    );
    const rect = (w, y0, y1) => [
      [-w / 2, y0],
      [w / 2, y0],
      [w / 2, y1],
      [-w / 2, y1],
    ];
    s.surf('paint').add(
      loft([
        { z: -11.56, pts: rect(5.34, 25.9, 26.8) },
        { z: -6.5, pts: rect(5.74, 25.9, 26.8) },
        { z: -4.06, pts: rect(4.94, 25.5, 26.4) },
      ]),
      P.red,
    );
    s.surf('metal');
    s.box(5.0, 0.3, 6.6, 0, 28.6, -7.9, CV.dark);
    for (const [x, z] of [
      [-1.2, -9.5],
      [1.2, -9.5],
      [0, -6.4],
    ])
      s.cyl(0.6, 0.6, 1.4, x, 28.9, z, P.black, 8);
    for (let i = 0; i < 6; i++) {
      const z = -10.6 + i * 0.7;
      s.box(0.08, 3.0, 0.16, 2.6 + 0.04 * (z + 11.5) + 0.03, 20.5, z, CV.dark);
    }
    // the tripod mast, its yards, its array, its lamps
    const top = [0, 34.5, 0];
    for (const [x, y, z] of [
      [-2.2, 18.6, -2.6],
      [2.2, 18.6, -2.6],
      [0, 21.95, 4.0],
    ])
      pipe(s, CV.dark, [x, y, z], top, 0.24, 6);
    s.cyl(0.18, 0.24, 7, 0, 34.5, 0, CV.dark, 6);
    s.box(8, 0.3, 0.3, 0, 36.5, 0, CV.dark);
    s.box(4.4, 0.25, 0.25, 0, 39.2, 0, CV.dark);
    for (const k of [-1, 1]) s.box(0.05, 2.0, 0.05, k * 3.8, 36.8, 0, CV.dark);
    s.box(4.6, 1.8, 0.3, 0, 31.4, 0.5, P.white);
    s.box(3.0, 0.3, 3.0, 0, 30.9, 0, CV.dark);
    g.ball(0.35, 0, 41.6, 0, G.red, 1, 1, 1, 5);
    for (const k of [-1, 1]) g.box(0.25, 0.25, 0.25, k * 4.0, 36.8, 0, G.white);
    // the radome on its platform, between funnel and mast
    s.box(5, 0.3, 5, 0, 18.6, -0.8, CV.dark);
    s.surf('paint');
    s.cyl(2.0, 2.0, 0.8, 0, 18.9, -0.8, P.white, 10);
    s.dome(2.0, 0, 19.7, -0.8, P.white, 1.1, 10);
    s.surf('metal');
    // flat search arrays in the faces of the top tier, fore and to each side
    for (const k of [-1, 1]) {
      s.add(new BoxGeometry(0.16, 2.8, 2.8), P.navy, k * 4.73, 16.4, 3.0, 0, 0, 0);
      s.add(new BoxGeometry(0.08, 2.4, 2.4), CV.dark, k * 4.84, 16.4, 3.0, 0, 0, 0);
    }
    // doors at the foot, deck side, each under a lamp; deck floodlights on the face looking down at the deck
    for (const z of [-9, 4]) {
      s.box(0.12, 2.3, 1.4, 6.03, 0, z, CV.dark);
      s.box(0.5, 0.12, 1.8, 6.2, 2.45, z, P.navy);
      g.box(0.1, 0.12, 0.5, 6.06, 2.62, z, PORT);
    }
    for (const z of [-12, -2, 8]) {
      s.box(0.5, 0.4, 0.9, 5.65, 13.3, z, CV.dark);
      g.box(0.08, 0.3, 0.7, 5.94, 13.35, z, G.white);
    }
    // rails across the ends of the roofs where a tier steps back, the ladder up the after face
    for (const [y, w, z] of [
      [8.2, 9.6, 15.9],
      [8.2, 9.6, -16.0],
      [14.2, 8.6, -14.1],
    ]) {
      s.box(w, 0.05, 0.05, 0, y + 1.0, z, P.steel);
      s.box(w, 0.04, 0.04, 0, y + 0.5, z, P.steel);
      for (let x = -w / 2; x <= w / 2 + 0.01; x += w / 4) s.cyl(0.03, 0.03, 1.02, x, y, z, P.steel, 4);
    }
    for (const k of [-1, 1]) s.box(0.06, 8.2, 0.06, k * 0.3, 0, -17.1, CV.dark);
    for (let y = 0.4; y < 8.2; y += 0.5) s.box(0.66, 0.05, 0.06, 0, y, -17.1, CV.dark);
    s.surf(null);
  };
  def('island', islandB, { cast: true, far: farFrom(islandB) });
  // A SPACE INTERCEPTOR OF THE GUARD (the owner: "the fighter jets could be spacey"; an original design, after no craft of any film,
  // show or game). It flies in vacuum as well as air: a lifting body, flat-bellied and chined, its belly a heat shield of dark tile;
  // a sealed canopy, faceted; short stout wings with a little droop, red at the tips, a reaction-control pod at each tip and a pair
  // at the nose, each with its little nozzles up, down and out; one main drive, a rocket bell aglow at its throat, with a smaller
  // bell either side; two short fins canted out; a red belt round it; a row of radiator vanes along its back; a hardpoint under
  // each wing with its store; three stout legs on broad pads. Nose to -z, the pads on y = 0. Self-contained apart from the kit's
  // `loft`, `slab` and `bar` (the fleet's own, the same in scenery/Broadside.js): its colours are here.
  // THE INTERCEPTOR (`jet`): world/Interceptor.js, in Solstice's colours. (The dart of round 7 is in attic/jet-dart-r7.js: the
  // owner wanted a broader, lower, greyer craft, "similar not a copy" of the kind he showed.)
  const jetB = (s, g) => interceptor(s, g, { far: !!s.far, pal: 'solstice' });
  def('jet', jetB, { mat: 'floodlit', far: farFrom(jetB) });
  // (in flight: gear up, doors shut, drives alight. Not placed yet: the owner, "I intend to have these flying around later")
  def('jetfly', (s, g) => interceptor(s, g, { far: false, gear: false, pal: 'solstice' }), { lod: false });
  // A CUTTER OF THE GUARD'S SEA SQUADRON. (It was an Earth destroyer: a grey hull, a deckhouse, a lattice mast, gun turrets.) The
  // fleet's own language on the water: a hull lofted in faceted armour through eight stations, flaring and rising to its bow,
  // cream above, a red belt along the waterline and navy below it; a row of amber ports down each side; the citadel amidships
  // in three armoured tiers to the bridge, its glazing lit; a six-sided mast with its search array and lamps; two banks of
  // radiator vanes aft of it; two rail-gun houses forward (the second raised on its barbette) and one aft; the hydrojets in its
  // transom, aglow. Bow to -z, the waterline at y = 0.
  const warshipNear = (s, g) => {
    const far = !!s.far,
      ST = [
        [-60, 0.35, 8.2],
        [-50, 4.2, 7.6],
        [-34, 6.9, 6.8],
        [-12, 7.8, 6.2],
        [20, 7.8, 6.0],
        [44, 7.2, 6.1],
        [56, 6.4, 6.3],
        [60, 6.0, 6.4],
      ],
      at = (z) => {
        for (let i = 1; i < ST.length; i++)
          if (z <= ST[i][0]) {
            const t = (z - ST[i - 1][0]) / (ST[i][0] - ST[i - 1][0]);
            return [ST[i - 1][1] + (ST[i][1] - ST[i - 1][1]) * t, ST[i - 1][2] + (ST[i][2] - ST[i - 1][2]) * t];
          }
        return [ST[ST.length - 1][1], ST[ST.length - 1][2]];
      },
      keel = -3.4,
      boot = (z, hb) => ({
        z,
        pts: [
          [-0.35 * hb, keel],
          [0.35 * hb, keel],
          [0.9 * hb, -1.2],
          [0.97 * hb, 0.3],
          [-0.97 * hb, 0.3],
          [-0.9 * hb, -1.2],
        ],
      }),
      belt = (z, hb) => ({
        z,
        pts: [
          [-0.97 * hb, 0.3],
          [0.97 * hb, 0.3],
          [hb, 1.5],
          [-hb, 1.5],
        ],
      }),
      top = (z, hb, dk) => ({
        z,
        pts: [
          [-hb, 1.5],
          [hb, 1.5],
          [1.05 * hb, dk - 0.8],
          [0.9 * hb, dk],
          [-0.9 * hb, dk],
          [-1.05 * hb, dk - 0.8],
        ],
      });
    s.surf('metal');
    s.add(loft(ST.map(([z, hb]) => boot(z, hb))), P.navy);
    s.add(loft(ST.map(([z, hb]) => belt(z, hb))), P.red);
    s.add(loft(ST.map(([z, hb, dk]) => top(z, hb, dk))), P.cream);
    // the ports down each side, on the flat of the hull between the belt and the flare
    if (!far)
      for (const k of [-1, 1])
        for (let z = -38; z <= 46; z += 4) {
          if (z > -6 && z < 10) continue;
          const [hb, dk] = at(z),
            y = 3.2,
            x = hb * (1 + (0.05 * (y - 1.5)) / (dk - 2.3)) + 0.03;
          g.box(0.08, 0.5, 0.8, k * x, y - 0.25, z, PORT);
        }
    const dk = (z) => at(z)[1];
    // the citadel: three armoured tiers, the bridge on top, its glazing lit, its wings
    s.add(
      loft([
        { z: -14, pts: oct(12.4, 5.6, 1.0, 6.0 + 2.6) },
        { z: 16, pts: oct(12.4, 5.6, 1.0, 6.0 + 2.6) },
      ]),
      P.cream,
    );
    s.add(
      loft([
        { z: -14.06, pts: oct(12.5, 0.7, 0.2, 9.2) },
        { z: 16.06, pts: oct(12.5, 0.7, 0.2, 9.2) },
      ]),
      P.red,
    );
    s.add(
      loft([
        { z: -10, pts: oct(9.8, 4.4, 0.9, 13.2) },
        { z: 8, pts: oct(9.4, 4.4, 0.9, 13.2) },
      ]),
      P.cream,
    );
    s.add(
      loft([
        { z: -9.5, pts: oct(10.6, 3.2, 0.8, 16.6) },
        { z: -2.5, pts: oct(10.0, 3.2, 0.8, 16.6) },
      ]),
      P.steel,
    );
    g.box(9.4, 0.9, 0.08, 0, 16.3, -9.56, [1.2, 1.3, 1.35]);
    for (const k of [-1, 1]) {
      g.box(0.08, 0.9, 5.2, k * 5.2, 16.3, -6.0, [1.2, 1.3, 1.35]);
      s.box(4.0, 0.4, 2.6, k * 6.6, 16.0, -8.0, P.steel);
      g.box(0.3, 0.3, 0.3, k * 8.4, 16.4, -8.0, k > 0 ? G.green : G.red);
      if (!far) for (let z = -12; z <= 14; z += 2.6) g.box(0.08, 0.4, 0.9, k * 6.23, 7.6, z, PORT);
      if (!far) for (let z = -8; z <= 6; z += 2.4) g.box(0.08, 0.4, 0.9, k * (4.91 - (0.2 * (z + 10)) / 18), 12.6, z, PORT);
    }
    // the mast: six-sided, a platform, the search array, lamps
    s.add(facet(new CylinderGeometry(0.7, 1.2, 14, 6)), P.cream, 0, 19.6 + 5.6, -6.0);
    s.add(facet(new CylinderGeometry(1.0, 1.0, 0.5, 6)), P.red, 0, 24.0, -6.0);
    s.add(facet(new CylinderGeometry(2.2, 2.2, 0.3, 6)), P.dsteel, 0, 29.0, -6.0);
    s.box(4.8, 2.6, 0.5, 0, 29.3, -6.6, P.navy);
    if (!far) for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) g.box(0.5, 0.5, 0.06, -1.65 + i * 1.1, 29.9 + j * 1.0, -6.88, [0.35, 1.25, 1.6]);
    s.cyl(0.08, 0.12, 5, 0, 31.9, -6.0, P.dsteel, 4);
    g.ball(0.3, 0, 37.0, -6.0, G.white, 1, 1, 1, 4);
    g.ball(0.25, 0, 29.6, -4.2, G.red, 1, 1, 1, 4);
    // the radiator banks aft of the citadel
    for (const k of [-1, 1]) {
      s.box(3.0, 0.4, 9, k * 3.2, dk(24), 24, P.navy);
      for (let i = 0; i < (far ? 4 : 10); i++) s.box(2.6, 2.6, 0.12, k * 3.2, dk(24) + 0.3, 20.0 + i * (far ? 2.6 : 0.9), P.dsteel);
    }
    // the rail-gun houses: two forward (the second raised on its barbette), one aft facing aft
    const house = (z, y, back) => {
      const t = new Geo(),
        tg = new Geo();
      tg.glow = true;
      t.surf('metal').cyl(4.6, 4.8, 0.6, 0, -0.6, 0, P.dsteel, far ? 8 : 14);
      railTurret(t, tg, 0.22, 12, far);
      s.surf(null).add(t.build(), [1, 1, 1], 0, y, z, 0, back ? Math.PI : 0, 0, 0.8, 0.8, 0.8);
      g.add(tg.build(false), [1, 1, 1], 0, y, z, 0, back ? Math.PI : 0, 0, 0.8, 0.8, 0.8);
      s.surf('metal');
    };
    s.add(facet(new CylinderGeometry(4.4, 4.8, 3.0, 8)), P.cream, 0, dk(-24) + 1.4, -24);
    house(-24, dk(-24) + 3.4, false);
    house(-39, dk(-39) + 0.4, false);
    house(44, dk(44) + 0.4, true);
    // the hydrojets in the transom, aglow
    for (const x of [-3.2, 3.2]) {
      s.add(new CylinderGeometry(1.3, 1.5, 1.2, far ? 8 : 12), P.dsteel, x, 0.2, 60.4, Math.PI / 2, 0, 0);
      g.add(new CylinderGeometry(1.0, 1.0, 0.1, far ? 8 : 12), ENG, x, 0.2, 61.02, Math.PI / 2, 0, 0);
    }
    // the bow: its light on a staff, the anchor in its hawse
    s.cyl(0.1, 0.1, 3.6, 0, dk(-56) - 0.2, -56, P.dsteel, 4);
    g.box(0.25, 0.25, 0.25, 0, dk(-56) + 3.45, -56, G.white);
    for (const k of [-1, 1]) s.box(0.3, 1.0, 1.0, k * at(-52)[0] * 1.02, 3.4, -52, P.black);
    s.surf(null);
  };
  // (far: the same builder, what cannot be seen from there left out: `farFrom`)
  // (no shadow, as the junk: out on open water, which takes none)
  def('warship', warshipNear, { far: farFrom(warshipNear, { min: 6, thin: 1.6 }) });
  const turretB = (s, g) => {
    // A BATTERY OF THE GUARD: twin rail guns in an armoured gunhouse (`railTurret`) on a barbette, laid up at the sky. (It was an
    // Earth gun turret on a concrete drum.) The barbette eight armour plates on a navy plinth, a red belt round it, a door in it
    // with its lamp, the ring the house turns on with its bolts.
    s.surf('metal');
    s.add(facet(new CylinderGeometry(8.8, 9.2, 1.0, 8)), P.navy, 0, 0.5, 0);
    s.add(facet(new CylinderGeometry(7.0, 8.0, 3.6, 8)), P.cream, 0, 2.8, 0);
    s.add(facet(new CylinderGeometry(7.72, 7.72, 0.7, 8)), P.red, 0, 2.5, 0);
    s.cyl(7.2, 7.2, 0.6, 0, 4.6, 0, P.dsteel, 16);
    for (let i = 0; i < 16; i++) s.cyl(0.12, 0.12, 0.14, Math.cos(i * 0.3927) * 6.95, 5.2, Math.sin(i * 0.3927) * 6.95, P.black, 4);
    const ap = (y) => (8.0 - (1.0 * (y - 1.0)) / 3.6) * Math.cos(Math.PI / 8),
      dr = new Geo().surf('metal'),
      dg = new Geo();
    dg.glow = true;
    dr.add(new BoxGeometry(1.8, 2.5, 0.3), P.dsteel, 0, 2.25, ap(2.25) + 0.05, -0.27, 0, 0);
    dr.add(new BoxGeometry(1.3, 2.2, 0.1), P.steel, 0, 2.25, ap(2.25) + 0.22, -0.27, 0, 0);
    dg.box(0.3, 0.2, 0.1, 0, 3.75, ap(3.85) + 0.12, PORT);
    s.surf(null).add(dr.build(), [1, 1, 1], 0, 0, 0, 0, Math.PI / 8, 0);
    g.add(dg.build(false), [1, 1, 1], 0, 0, 0, 0, Math.PI / 8, 0);
    const t = new Geo(),
      tg = new Geo();
    tg.glow = true;
    railTurret(t, tg, 0.95, 13, s.far);
    s.add(t.build(), [1, 1, 1], 0, 5.2, 0);
    g.add(tg.build(false), [1, 1, 1], 0, 5.2, 0);
  };
  def('turret', turretB, { cast: true, far: farFrom(turretB) });
  const searchlightB = (s, g) => {
    // A SKY PROJECTOR OF THE GUARD, sweeping. (It was an Earth searchlight on a yoke, and its yoke's arms reached above the
    // height the lamp leans about, so the tops of them leaned with the lamp and tore off.) It leans about one point, y = 3
    // (`sweep:3`), and is made for it: everything below is the pedestal (a pad, a six-sided armoured column with a red belt, a
    // neck), everything above is the lamp, and between them is a ball, whose upper half turns in its lower: always whole.
    // The lamp: a neck widening into the barrel, the barrel in armour with radiator vanes round it and a red belt, the black
    // bezel and the lens lit; the beam goes with it (scenery/Solstice.js turns it by the same law).
    s.surf('concrete').add(facet(new CylinderGeometry(2.5, 2.7, 0.4, 8)), P.concrete, 0, 0.2, 0);
    s.surf('metal');
    s.add(facet(new CylinderGeometry(0.95, 1.6, 2.0, 6)), P.navy, 0, 1.4, 0);
    s.add(facet(new CylinderGeometry(1.3, 1.43, 0.4, 6)), P.red, 0, 1.3, 0);
    s.cyl(0.42, 0.7, 0.62, 0, 2.38, 0, P.dsteel, 8);
    pipe(s, P.dsteel, [1.4, 0.4, 0], [0.85, 2.1, 0], 0.1, 5);
    s.ball(0.62, 0, 3.0, 0, P.steel, 1, 1, 1, 12);
    s.cyl(1.3, 0.5, 0.62, 0, 3.32, 0, P.dsteel, 10);
    s.add(facet(new CylinderGeometry(1.36, 1.36, 2.0, 10)), P.cream, 0, 4.94, 0);
    s.add(facet(new CylinderGeometry(1.42, 1.42, 0.36, 10)), P.red, 0, 4.4, 0);
    for (let k = 0; k < 8; k++)
      radial(
        s,
        P.dsteel,
        (k * Math.PI) / 4,
        [
          [1.2, 4.75],
          [1.75, 4.75],
          [1.75, 5.7],
          [1.2, 5.85],
        ],
        0.07,
      );
    s.cyl(1.48, 1.44, 0.3, 0, 5.94, 0, P.black, 10);
    g.cyl(1.22, 1.22, 0.1, 0, 6.18, 0, [1.6, 1.8, 2.2], 10);
    g.add(new CylinderGeometry(9, 1.3, 234, 10, 1, true), [0.03, 0.04, 0.055], 0, 6.24 + 117, 0);
    s.surf(null);
  };
  def('searchlight', searchlightB, { anim: 'sweep:3', far: farFrom(searchlightB) });
  const radarB = (s, g) => {
    // THE PYLON OF A SEARCH ARRAY (what turns, the array on its yoke, is `radarhead`, set on it where it stands: scenery/
    // Solstice.js). (It was an Earth radar, and all of it turned, tower, door and ladder, on the dish's 'yaw'.) A six-sided
    // armoured pylon tapering up on its navy plinth, a red belt high on it, a door in its foot under a lamp, slit ports up one
    // face, a ladder up the back in its spine; a six-sided platform at the top with a rail round it.
    s.surf('metal');
    s.add(facet(new CylinderGeometry(3.5, 3.7, 0.6, 6)), P.navy, 0, 0.3, 0);
    s.add(facet(new CylinderGeometry(2.1, 3.0, 10.8, 6)), P.cream, 0, 6.0, 0);
    s.add(facet(new CylinderGeometry(2.46, 2.5, 0.8, 6)), P.red, 0, 8.0, 0);
    const ap = (y) => (3.0 - (0.9 * (y - 0.6)) / 10.8) * Math.cos(Math.PI / 6),
      face = (th, fn) => {
        const t = new Geo().surf('metal'),
          tg = new Geo();
        tg.glow = true;
        fn(t, tg);
        s.surf(null).add(t.build(), [1, 1, 1], 0, 0, 0, 0, th, 0);
        if (!tg.empty) g.add(tg.build(false), [1, 1, 1], 0, 0, 0, 0, th, 0);
        s.surf('metal');
      };
    // (each fitting built square to the face that looks along +z, and turned to its face)
    face(Math.PI / 6, (t, tg) => {
      t.box(1.5, 2.6, 0.3, 0, 0.6, ap(1.9) + 0.02, P.dsteel);
      t.box(1.1, 2.3, 0.1, 0, 0.62, ap(1.9) + 0.18, P.steel);
      t.box(2.0, 0.16, 0.8, 0, 3.3, ap(3.3) + 0.3, P.navy);
      tg.box(0.3, 0.2, 0.1, 0, 3.08, ap(3.1) + 0.2, PORT);
    });
    face(Math.PI / 6 + (2 * Math.PI) / 3, (t, tg) => {
      for (const y of [4.6, 6.4, 9.6]) tg.box(0.24, 1.0, 0.06, 0, y, ap(y + 0.5) + 0.02, PORT);
    });
    face(Math.PI / 6 + Math.PI, (t) => {
      bar(t, P.navy, [0, 0.6, ap(0.6) + 0.05], [0, 11.2, ap(11.2) + 0.05], 0.9, 0.3);
      for (const x of [-0.3, 0.3]) bar(t, P.steel, [x, 0.6, ap(0.6) + 0.38], [x, 11.4, ap(11.4) + 0.38], 0.07);
      for (let y = 1.1; y < 11.2; y += 0.6) t.box(0.6, 0.05, 0.05, 0, y, ap(y) + 0.38, P.steel);
    });
    s.add(facet(new CylinderGeometry(3.9, 3.9, 0.3, 6)), P.dsteel, 0, 11.55, 0);
    for (let i = 0; i < 6; i++) s.box(0.08, 1.1, 0.08, Math.sin((i * Math.PI) / 3) * 3.72, 11.7, Math.cos((i * Math.PI) / 3) * 3.72, P.steel);
    for (const y of [12.25, 12.78]) s.add(new TorusGeometry(3.72, 0.05, 3, 6), P.steel, 0, y, 0, Math.PI / 2, 0, Math.PI / 6);
    g.ball(0.2, 0, 11.95, 0, G.red, 1, 1, 1, 4);
    s.surf(null);
  };
  def('radar', radarB, { cast: true, far: farFrom(radarB) });
  const radarheadB = (s, g) => {
    // THE SEARCH ARRAY ITSELF, turning on its pylon (`radar`) at 0.35 of a radian a second. (It was an Earth dish.) A turntable
    // drum with its drive motors; a yoke of two armoured arms; on the trunnions between them the array: a broad armoured panel
    // tipped back to look up over the horizon, its face a field of emitter tiles faintly lit, a navy frame round it, a bank of
    // radiator vanes and the counterweight behind, a conduit from it down into the drum, and the red lamp on its top edge.
    // Everything here is clear of the pylon's rail as it turns (the array's lowest edge is over the rail's top).
    s.surf('metal');
    s.cyl(1.9, 2.1, 0.6, 0, 11.7, 0, P.dsteel, 12);
    s.cyl(1.6, 1.7, 0.5, 0, 12.3, 0, P.steel, 12);
    for (const k of [-1, 1]) s.box(0.7, 0.6, 0.9, k * 2.05, 11.7, 0.6, P.navy);
    s.cyl(0.9, 1.1, 0.7, 0, 12.8, 0, P.dsteel, 8);
    s.box(9.8, 0.6, 1.3, 0, 13.4, 0, P.navy);
    for (const k of [-1, 1]) {
      s.box(0.6, 4.2, 1.2, k * 4.6, 13.4, 0, P.cream);
      s.add(new CylinderGeometry(0.42, 0.42, 0.4, 10), P.dsteel, k * 5.1, 17.0, 0.0, 0, 0, Math.PI / 2);
    }
    s.add(new CylinderGeometry(0.26, 0.26, 9.6, 8), P.steel, 0, 17.0, 0, 0, 0, Math.PI / 2);
    const pan = new Geo().surf('metal'),
      pg = new Geo();
    pg.glow = true;
    pan.box(8.6, 6.0, 0.6, 0, -3.0, 0, P.cream);
    pan.add(
      loft([
        { z: 0.28, pts: oct(8.9, 6.3, 0.4) },
        { z: 0.36, pts: oct(8.9, 6.3, 0.4) },
      ]),
      P.navy,
    );
    pan.box(8.0, 5.4, 0.12, 0, -2.7, 0.36, P.dsteel);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) pg.box(0.52, 0.52, 0.06, -3.33 + i * 0.95, -2.26 + j * 1.0, 0.45, [0.22, 0.78, 1.0]);
    for (let i = 0; i < 7; i++) pan.box(0.08, 4.8, 0.9, -3.0 + i * 1.0, -2.4, -0.7, P.dsteel);
    pan.box(3.0, 1.4, 1.4, 0, -1.6, -1.5, P.navy);
    pan.box(1.2, 0.8, 1.0, 0, 3.0, -0.2, P.dsteel);
    pg.ball(0.16, 0, 3.95, 0, G.red, 1, 1, 1, 4);
    // (the panel built about its trunnion line at its own origin, tipped back and set on the trunnions)
    s.surf(null).add(pan.build(), [1, 1, 1], 0, 17.0, 0, -0.5, 0, 0);
    g.add(pg.build(false), [1, 1, 1], 0, 17.0, 0, -0.5, 0, 0);
    s.surf('metal');
    pipe(s, P.dsteel, [0, 13.3, 1.1], [0, 16.44, 0.28], 0.16, 5);
    s.surf(null);
  };
  def('radarhead', radarheadB, { cast: true, anim: 'yaw:0.35', far: farFrom(radarheadB) });
  const radomeB = (s, g) => {
    // A SENSOR DOME OF THE GUARD. (It was an Earth radome on a box.) The dome faceted, eighty plates, white, seated in a navy
    // collar on an armoured drum of eight plates on its plinth; a red belt round the drum with a band of navy over it; an amber
    // port in every plate but the one with the door; the door in its frame under a canopy and a lamp; radiator vanes up two of
    // the plates; a band round the dome where its plates step, and the red lamp on its crown.
    s.surf('metal');
    s.add(facet(new CylinderGeometry(7.2, 7.4, 0.5, 8)), P.navy, 0, 0.25, 0);
    s.add(facet(new CylinderGeometry(6.5, 6.8, 4.4, 8)), P.cream, 0, 2.7, 0);
    s.add(facet(new CylinderGeometry(6.66, 6.66, 0.6, 8)), P.red, 0, 3.9, 0);
    s.add(facet(new CylinderGeometry(6.0, 6.3, 0.9, 16)), P.navy, 0, 5.35, 0);
    const ap = (y) => (6.8 - (0.3 * (y - 0.5)) / 4.4) * Math.cos(Math.PI / 8);
    for (let k = 0; k < 8; k++) {
      const tc = (k * Math.PI) / 4 + Math.PI / 8,
        t = new Geo().surf('metal'),
        tg = new Geo();
      tg.glow = true;
      if (k === 0) {
        t.box(2.0, 2.9, 0.3, 0, 0.5, ap(1.9) + 0.04, P.dsteel);
        t.box(1.5, 2.5, 0.1, 0, 0.52, ap(1.9) + 0.22, P.steel);
        t.box(2.8, 0.16, 1.2, 0, 3.5, ap(3.5) + 0.55, P.navy);
        for (const x of [-1.2, 1.2]) bar(t, P.dsteel, [x, 3.5, ap(3.5) + 1.1], [x, 4.3, ap(4.3) + 0.02], 0.07);
        t.box(2.6, 0.44, 0.5, 0, 0.3, ap(0.6) + 0.25, P.concrete);
        tg.box(0.3, 0.18, 0.1, 0, 3.26, ap(3.3) + 0.2, PORT);
      } else tg.box(1.0, 0.5, 0.06, 0, 2.0, ap(2.2) + 0.03, PORT);
      if (k === 3 || k === 6) for (let i = 0; i < 5; i++) t.box(0.08, 2.6, 0.7, -1.2 + i * 0.6, 0.8, ap(2.1) + 0.3, P.dsteel);
      s.surf(null).add(t.build(), [1, 1, 1], 0, 0, 0, 0, tc, 0);
      if (!tg.empty) g.add(tg.build(false), [1, 1, 1], 0, 0, 0, 0, tc, 0);
      s.surf('metal');
    }
    s.surf('paint').add(facet(new IcosahedronGeometry(6.0, 1)), P.white, 0, 5.2, 0);
    s.surf('metal').add(new TorusGeometry(6.0, 0.12, 4, 20), P.navy, 0, 5.9, 0, Math.PI / 2, 0, 0);
    g.ball(0.18, 0, 11.32, 0, G.red, 1, 1, 1, 5);
    s.surf(null);
  };
  def('radome', radomeB, { cast: true, far: farFrom(radomeB) });
  const hangarB = (s, g) => {
    // A HANGAR OF THE GUARD. (It was an Earth arch of corrugated steel.) The shell lofted in six faceted plates, cream, held
    // by navy armour frames every eight metres; a row of amber ports down each side; radiator vanes in two rows along the
    // ridge; at the front a door of two armoured leaves run open on their track, the shop's light between them, a navy header
    // over them with red and white on it and lamps at its ends; a control blister on the roof over the door. 28 by 44, door
    // at +z.
    s.surf('metal');
    const hs = (z, k = 0, y0 = 0) => ({
      z,
      pts: [
        [-14 - k, y0],
        [14 + k, y0],
        [13 + k, 4.5 + k * 0.3],
        [9.5 + k * 0.6, 8.2 + k],
        [-9.5 - k * 0.6, 8.2 + k],
        [-13 - k, 4.5 + k * 0.3],
      ],
    });
    s.add(loft([hs(-22), hs(22)]), P.cream);
    for (let z = -20; z <= 20; z += 8) s.add(loft([hs(z - 0.45, 0.26, -0.06), hs(z + 0.45, 0.26, -0.06)]), P.navy);
    for (const k of [-1, 1])
      for (let z = -16; z <= 16; z += 8)
        for (const dz of [-1.4, 0, 1.4]) g.add(new BoxGeometry(0.08, 0.36, 0.7), PORT, k * 13.36, 3.0, z + dz, 0, 0, k * 0.219);
    for (const x of [-4.5, 4.5]) for (let i = 0; i < 10; i++) s.box(0.12, 1.3, 2.2, x, 8.1, -18 + i * 4, P.dsteel);
    // the door end
    s.surf('paint').box(20.6, 6.9, 0.14, 0, 0, 22.06, P.black).surf('metal');
    g.box(7, 6.2, 0.06, 0, 0.1, 22.16, [1.6, 1.2, 0.6]);
    for (const k of [-1, 1]) {
      s.box(6.8, 6.6, 0.4, k * 7.4, 0, 22.36, P.steel);
      s.box(6.8, 0.5, 0.06, k * 7.4, 5.4, 22.59, P.red);
      s.box(0.3, 6.6, 0.5, k * 4.15, 0, 22.4, P.dsteel);
      g.box(0.5, 0.5, 0.2, k * 11.2, 6.3, 22.5, PORT);
    }
    s.box(22.4, 0.7, 1.0, 0, 6.9, 22.3, P.navy);
    s.box(22.4, 0.24, 0.06, 0, 7.13, 22.83, P.white);
    s.box(23, 0.3, 1.2, 0, 0, 22.6, P.dsteel); // (the track the leaves run on)
    // the control blister over the door, its glazing lit
    s.add(
      loft([
        { z: 17.5, pts: oct(5, 2.0, 0.6, 9.0) },
        { z: 21.2, pts: oct(5, 2.0, 0.6, 9.0) },
      ]),
      P.cream,
    );
    g.box(4.2, 0.6, 0.08, 0, 8.9, 21.25, [1.2, 1.25, 1.3]);
    s.cyl(0.05, 0.05, 3, 1.8, 10, 18.4, P.dsteel, 4);
    g.ball(0.16, 1.8, 13.1, 18.4, G.red, 1, 1, 1, 4);
    // the back wall's own door and the plates round it
    s.box(3.2, 4.2, 0.2, 0, 0, -22.1, P.navy);
    g.box(0.4, 0.3, 0.1, 0, 4.4, -22.15, PORT);
    s.surf(null);
  };
  def('hangar', hangarB, { cast: true, far: farFrom(hangarB) });
  // THE LIFTER ON ITS CRADLE (the fort's launch pads): world/Launcher.js. (It was an Earth rocket beside an Earth gantry. The
  // owner, 12 December: "wanna redesign the rockets in the launch pads to be more alien? this is not earth".)
  def('rocket', launcher, { cast: true, mat: 'floodlit', far: farFrom(launcher, { min: 4, thin: 1.2 }) }); // (`floodlit`: scenery/Solstice.js `begin`)
  const bunkerB = (s, g) => {
    // A BLOCKHOUSE OF THE GUARD. (It was an Earth pillbox with sandbags.) A long armoured block lofted in one section, its sides
    // battered and its top edges cut back, under an armoured roof slab that overhangs it; across its front (+z) a recess with a
    // row of amber ports behind it and a red belt along its foot; a door in a heavy frame at its east end (+x) with its lamp; a
    // bank of radiator vanes and a sensor blister on the roof, and the aerial with its red lamp.
    const sec = (z) => ({
      z,
      pts: [
        [-10, -0.1],
        [10, -0.1],
        [10, 0.8],
        [9.0, 4.6],
        [8.2, 5.25],
        [-8.2, 5.25],
        [-9.0, 4.6],
        [-10, 0.8],
      ],
    });
    s.surf('concrete').add(loft([sec(-6), sec(6)]), P.concrete);
    s.surf('metal');
    s.add(
      loft([
        { z: -6.8, pts: oct(21.4, 1.3, 0.38, 5.82) },
        { z: 6.8, pts: oct(21.4, 1.3, 0.38, 5.82) },
      ]),
      P.steel,
    );
    s.add(
      loft([
        { z: -6.86, pts: oct(21.5, 0.5, 0.15, 5.9) },
        { z: 6.86, pts: oct(21.5, 0.5, 0.15, 5.9) },
      ]),
      P.navy,
    );
    // the front: the recess, the ports in it with their dividers, the red belt
    s.surf('paint').box(13.2, 1.5, 0.14, 0, 2.2, 6.06, P.black).surf('metal');
    for (let i = 0; i < 9; i++) {
      g.box(1.15, 0.5, 0.06, -5.6 + i * 1.4, 2.7, 6.16, PORT);
      s.box(0.22, 1.5, 0.2, -6.3 + i * 1.4, 2.2, 6.12, P.dsteel);
    }
    s.box(0.22, 1.5, 0.2, 6.3, 2.2, 6.12, P.dsteel);
    s.box(13.6, 0.24, 0.5, 0, 3.7, 6.2, P.steel);
    s.box(20.3, 0.5, 0.06, 0, 0.6, 6.03, P.red);
    // the door at +x: its frame, its leaf, its lamp
    s.box(0.6, 3.7, 3.0, 10.05, 0, 0, P.dsteel);
    s.box(0.1, 3.1, 2.2, 10.4, 0.1, 0, P.steel);
    s.box(0.12, 0.08, 1.6, 10.48, 1.5, 0, P.dsteel);
    g.box(0.2, 0.3, 0.6, 10.2, 3.7, 0, PORT);
    // the roof: radiator vanes, the sensor blister, the aerial
    for (let i = 0; i < 9; i++) s.box(0.1, 1.1, 3.4, -7.6 + i * 0.55, 6.3, -2.4, P.dsteel);
    s.box(5.2, 0.2, 3.6, -5.4, 6.38, -2.4, P.navy);
    s.cyl(1.5, 1.6, 0.4, 4.2, 6.35, 1.4, P.navy, 10);
    s.surf('paint').dome(1.4, 4.2, 6.7, 1.4, P.white, 0.8, 10).surf('metal');
    s.cyl(0.06, 0.06, 4.6, 7.4, 6.4, -4.2, P.dsteel, 4);
    g.ball(0.16, 7.4, 11.1, -4.2, G.red, 1, 1, 1, 4);
    s.surf(null);
  };
  def('bunker', bunkerB, { far: farFrom(bunkerB) });
  // A CHANNEL BUOY (the review of 11 December: there were two props called 'buoy', and the second, the hovering one that
  // holds up a string of pennants, was the one drawn everywhere: forty of those sat in the sea with their jets under water.
  // That one is `hoverbuoy` now.) A red drum riding low with a white band, a cage of four legs up to a lamp, a radar
  // reflector in the cage, a topmark. It rides the swell (`bob`, in scenery/Solstice.js).
  // A HARBOUR BUOY. (It was three discs and a frame of four sticks.) A float turned like a spinning top, red, with a white band
  // and a rubbing fender of black rubber round its widest; a deck with its rail; a lattice tower of four legs on it, braced, the
  // red day-mark plates in it, a radar reflector of three crossed plates, a solar panel turned to the sun, and at the top the
  // lantern: its lens lit green under a cap with a bird spike. A mooring eye and its chain under it. It rides the swell (`bob`):
  // its float goes down well under the water so that no gap ever opens at the waterline. The water at y = 0.
  const buoyB = (s, g) => {
    s.surf('metal');
    s.add(
      new LatheGeometry(
        [
          [0.01, -1.6],
          [0.5, -1.55],
          [1.05, -1.1],
          [1.5, -0.35],
          [1.62, 0.05],
          [1.55, 0.3],
          [1.3, 0.42],
          [0.01, 0.44],
        ].map(([x, y]) => new Vector2(x, y)),
        10,
      ),
      P.red,
    );
    s.surf('paint').add(new CylinderGeometry(1.565, 1.6, 0.36, 10, 1, true), P.white, 0, -0.1, 0);
    s.surf('iron').add(new TorusGeometry(1.62, 0.13, 4, 12), P.black, 0, 0.12, 0, Math.PI / 2, 0, 0);
    s.surf('metal');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.2832;
      s.cyl(0.025, 0.025, 0.6, Math.cos(a) * 1.18, 0.42, Math.sin(a) * 1.18, P.steel, 3);
    }
    s.add(new TorusGeometry(1.18, 0.03, 3, 12), P.steel, 0, 1.0, 0, Math.PI / 2, 0, 0);
    // the tower: four legs leaning in, braced, the day-marks
    const leg = (i, y) => {
      const a = i * 1.5708 + 0.785,
        r = 0.72 - (y - 0.44) * 0.11;
      return [Math.cos(a) * r, y, Math.sin(a) * r];
    };
    for (let i = 0; i < 4; i++) {
      bar(s, P.dsteel, leg(i, 0.42), leg(i, 3.7), 0.09);
      for (const [y0, y1] of [
        [0.6, 1.9],
        [1.9, 3.3],
      ])
        bar(s, P.steel, leg(i, y0), leg((i + 1) % 4, y1), 0.04);
    }
    for (const a of [0.785, 2.356]) s.add(new BoxGeometry(1.0, 1.05, 0.05), P.red, 0, 2.15, 0, 0, a, 0);
    // the radar reflector: three plates crossed
    s.add(new BoxGeometry(0.6, 0.6, 0.03), P.steel, 0, 3.15, 0, 0, 0.785, 0);
    s.add(new BoxGeometry(0.6, 0.6, 0.03), P.steel, 0, 3.15, 0, 0, -0.785, 0);
    s.add(new BoxGeometry(0.6, 0.03, 0.6), P.steel, 0, 3.15, 0, 0, 0.785, 0);
    // the solar panel on its arm, and the lantern
    s.box(0.7, 0.04, 0.5, 0.5, 3.42, 0, P.navy, 0, 0, -0.5);
    s.box(0.5, 0.05, 0.05, 0.2, 3.3, 0, P.dsteel);
    s.cyl(0.36, 0.36, 0.1, 0, 3.66, 0, P.dsteel, 8);
    s.cyl(0.24, 0.3, 0.12, 0, 4.22, 0, P.dsteel, 8);
    s.cyl(0.02, 0.02, 0.3, 0, 4.34, 0, P.black, 3);
    for (let i = 0; i < 4; i++) s.cyl(0.02, 0.02, 0.46, Math.cos(i * 1.5708) * 0.25, 3.76, Math.sin(i * 1.5708) * 0.25, P.dsteel, 3);
    // the mooring eye and the chain going down
    s.add(new TorusGeometry(0.16, 0.05, 3, 6), P.black, 0, -1.72, 0, 0, 0, 0);
    for (let i = 0; i < 2; i++) s.add(new TorusGeometry(0.12, 0.035, 3, 5), P.black, 0, -1.95 - i * 0.2, 0, 0, i % 2 ? 1.5708 : 0, 0);
    s.surf(null);
    g.cyl(0.22, 0.22, 0.44, 0, 3.77, 0, G.green, 8);
  };
  def('buoy', buoyB, {
    far: farFrom(buoyB),
    cell: 2000 /* r15: big squares: they were a few copies a square, each square its own draws; each copy still swaps far at its own distance */,
  });
  // what a lamp out in the water stands on (the harbour's ring of lamps stood on nothing, 3.4 m over the sea: the review of 11
  // December): three piles driven in leaning together, tarred black where the tide reaches and green with weed at the water,
  // lashed with rope in two places, iron straps under a cap of two timbers crossed with its bolt heads, a plate on top for the
  // lamp's foot. (It was three sticks and two discs.)
  const lamppileB = (s) => {
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + 0.3,
        top = [Math.cos(a) * 0.26, 3.05, Math.sin(a) * 0.26],
        foot = [Math.cos(a) * 0.86, -3.6, Math.sin(a) * 0.86],
        at = (y) => [
          foot[0] + ((top[0] - foot[0]) * (y - foot[1])) / (top[1] - foot[1]),
          y,
          foot[2] + ((top[2] - foot[2]) * (y - foot[1])) / (top[1] - foot[1]),
        ];
      s.surf('wood');
      pipe(s, P.dwood, foot, top, 0.19, 6);
      s.surf('iron');
      pipe(s, P.black, at(-1.2), at(0.05), 0.205, 6);
      s.surf('foliage');
      pipe(s, 0x3d5a32, at(0.05), at(0.75), 0.208, 6);
      s.surf(null);
    }
    s.surf('cloth');
    for (const y of [1.5, 2.65]) {
      const r = 0.26 + ((3.05 - y) / 6.65) * 0.6 + 0.21;
      s.add(new TorusGeometry(r, 0.06, 4, 10), 0xb89a6a, 0, y, 0, Math.PI / 2, 0, 0);
      s.add(new TorusGeometry(r, 0.06, 4, 10), 0xb89a6a, 0, y + 0.14, 0, Math.PI / 2, 0, 0);
    }
    s.surf('wood');
    s.box(1.4, 0.24, 0.32, 0, 2.95, 0, P.wood);
    s.box(0.32, 0.24, 1.4, 0, 3.17, 0, P.wood, 0.3);
    s.surf('iron');
    for (const [x, z] of [
      [-0.55, 0],
      [0.55, 0],
    ])
      s.box(0.06, 0.4, 0.36, x, 2.85, z, P.black);
    for (const k of [-1, 1]) s.cyl(0.05, 0.05, 0.06, k * 0.6, 3.19, 0, P.black, 6);
    s.cyl(0.42, 0.42, 0.04, 0, 3.4, 0, P.dsteel, 8);
    s.surf(null);
  };
  def('lamppile', lamppileB, { far: farFrom(lamppileB) });
  const lampNear = (s, g) => {
    // A STREET LAMP. (It was a post, an arm and a lantern of four bars.) A stepped plinth with a moulded base that swells up
    // into the post, the post itself tapering in two lengths with a collar and a ring of bands where they meet; the arm comes
    // over on a curve with a scroll under it; the lantern hangs from a hook: six-sided, a domed cap with its vents and a
    // finial, a ring round its top, six bars down the corners and the glass between them lit warm (brighter low down, nearer
    // the mantle), a pan under it with its drip finial.
    // (r14: the ends nobody sees left off: the plinth's underside on the ground, both ends of each length of post (in the base,
    //  the collar, the finial), the top of the lantern's ring under its cap, both ends of the glass (the ring above, the pan below))
    s.surf('concrete');
    s.add(cylEnds(0.34, 0.38, 0.22, 6, true, false), P.concrete, 0, 0.11, 0);
    s.surf('iron');
    s.add(
      lathe(
        [
          [0.27, 0.22],
          [0.27, 0.42],
          [0.19, 0.6],
          [0.12, 1.25],
        ],
        6,
      ),
      P.dsteel,
    );
    s.add(cylEnds(0.1, 0.12, 3.2, 6, false, false), P.dsteel, 0, 2.8, 0);
    s.cyl(0.155, 0.155, 0.14, 0, 4.3, 0, P.steel, 6);
    s.add(cylEnds(0.075, 0.1, 2.6, 6, false, false), P.dsteel, 0, 5.7, 0);
    s.add(new ConeGeometry(0.1, 0.22, 6), P.steel, 0, 7.06, 0);
    // the arm on its curve, and the scroll under it
    tube(s, P.dsteel, curve([0, 6.8, 0], [0.55, 7.5, 0], [1.1, 7.42, 0], 5), (t) => 0.06 - t * 0.015, 4, null, 0);
    s.add(new TorusGeometry(0.26, 0.025, 3, 7, 4.2), P.dsteel, 0.34, 6.86, 0, 0, 0, 1.2);
    s.cyl(0.02, 0.02, 0.22, 1.1, 7.25, 0, P.black, 3);
    // the lantern
    const L = 1.1;
    s.add(
      lathe(
        [
          [0.36, 0],
          [0.2, 0.2],
          [0.0001, 0.3],
        ],
        6,
      ),
      P.dsteel,
      L,
      6.95,
      0,
    );
    s.add(new ConeGeometry(0.05, 0.12, 4), P.steel, L, 7.3, 0);
    s.add(cylEnds(0.35, 0.35, 0.06, 6, false, true), P.steel, L, 6.93, 0);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.283;
      s.box(0.03, 0.5, 0.03, L + Math.cos(a) * 0.29, 6.4, Math.sin(a) * 0.29, P.dsteel);
    }
    s.add(new ConeGeometry(0.3, 0.2, 6), P.dsteel, L, 6.31, 0, Math.PI, 0, 0);
    s.add(new ConeGeometry(0.035, 0.1, 4), P.steel, L, 6.17, 0, Math.PI, 0, 0);
    s.surf(null);
    g.add(new CylinderGeometry(0.265, 0.25, 0.5, 6, 1, true), [3.4, 1.9, 0.7], L, 6.65, 0, 0, 0, 0, 1, 1, 1, [2.2, 1.0, 0.3]);
  };
  // (far: the same builder, the parts too thin to see from there left out: `farFrom`. The automatic one halved the sides of
  //  every round part and dropped the arm's bracket, and the lamp changed shape where it swapped: review part 6)
  def('lamp', lampNear, { far: farFrom(lampNear), cell: 1000 /* r15: squares of 1000 m, fewer draws */ });
  // THE BOBSLED RUN'S FLOODLIGHTS (r13, the GPU review SOL-G5: at nightfall the canyon trench, s 10680-11700, "has pitch-black
  // walls and the road shows only as thin cyan edge lines"). Masts stand on the canyon floor outside the run's lip, an arm out over
  // the run, a pair of floodlights at its end turned down into it, as a real bob run is lit; their light lies on the run and the
  // canyon walls round them (scenery/Solstice.js `_canyonLight`). `runlamp` is the head (the top of the mast, the arm and its
  // brace, the floodlights in their yokes, the cable, the junction box), origin at the mast's top, the arm out along +z;
  // `runmast` the pole, one metre high, scaled to stand on the ground (nothing across it); `runfoot` its footing.
  def(
    'runlamp',
    (s, g) => {
      s.surf('metal');
      s.cyl(0.2, 0.2, 1.4, 0, -1.3, 0, P.dsteel, 8);
      s.cyl(0.3, 0.3, 0.14, 0, 0.1, 0, P.dsteel, 8);
      // the arm (a box girder) out over the run, and its brace back to the mast
      bar(s, P.dsteel, [0, 0.0, 0.1], [0, -0.35, 3.3], 0.26, 0.34);
      bar(s, P.steel, [0, -1.2, 0.12], [0, -0.3, 2.3], 0.12, 0.12);
      for (const k of [-1, 1]) bar(s, P.steel, [k * 0.13, -0.08, 0.6], [k * 0.13, -0.3, 2.9], 0.04, 0.04);
      // the yoke across the arm's end, and the two lamps in it, turned down at the run
      s.box(1.9, 0.12, 0.2, 0, -0.5, 3.25, P.dsteel);
      // (each part placed in the housing's own frame, tipped 55 degrees down about x: `at` gives where a point of that frame lies)
      const th = 0.96,
        at = (x, y, z) => [x, -1.0 + y * Math.cos(th) - z * Math.sin(th), 3.3 + y * Math.sin(th) + z * Math.cos(th)];
      for (const x of [-0.7, 0.7]) {
        for (const k of [-1, 1]) s.box(0.06, 0.5, 0.12, x + k * 0.46, -0.92, 3.25, P.dsteel);
        s.add(new BoxGeometry(0.86, 0.62, 0.42), P.dsteel, ...at(x, 0, 0), th, 0, 0);
        s.add(new BoxGeometry(0.92, 0.05, 0.3), P.steel, ...at(x, 0.33, 0.12), th, 0, 0);
        for (let f = -1; f <= 1; f++) s.add(new BoxGeometry(0.04, 0.5, 0.12), P.black, ...at(x + f * 0.22, 0, -0.25), th, 0, 0);
        g.add(new BoxGeometry(0.72, 0.5, 0.04), [3.2, 2.3, 1.3], ...at(x, 0, 0.22), th, 0, 0);
      }
      // the cable along the arm, the junction box on the mast
      s.surf('paint');
      pipe(s, P.black, [0.2, -0.2, 0.15], [0.2, -0.45, 3.1], 0.035, 3);
      s.box(0.36, 0.5, 0.22, 0, -1.25, -0.3, 0x5c636d);
      s.surf(null);
    },
    { lights: true },
  );
  // THE SKY LADDER FACE'S FLOODLIGHTS (r13, SOLSTICE-H5: at nightfall the plateau's north face, the wall the road climbs, was "a
  // near-black flat face filling the frame"). A bank of four floodlights on the talus at the foot of the face, turned up at it as
  // a landmark is lit: a cast plinth sunk in the scree, a steel frame on it, the lamps in their yokes tipped back 50 degrees,
  // their glass lit, louvres across it, a hood over each, the cable to a junction box. Origin on the ground, the lamps' front
  // to +z. Their light on the face: scenery/Solstice.js `_faceLight`.
  def(
    'cliffwash',
    (s, g) => {
      s.surf('concrete');
      s.box(4.2, 1.1, 2.0, 0, -0.5, 0, P.concrete);
      s.box(4.5, 0.12, 2.3, 0, 0.55, 0, 0x8c8a84);
      s.surf('metal');
      // the frame: two posts and a rail they carry
      for (const x of [-1.9, 1.9]) s.box(0.16, 1.0, 0.16, x, 0.6, -0.2, P.dsteel);
      s.box(4.0, 0.16, 0.2, 0, 1.55, -0.2, P.dsteel);
      // the lamps (each in its own frame tipped back about x: `at` gives where a point of that frame lies)
      const th = -0.87,
        at = (x, y, z) => [x, 1.1 + y * Math.cos(th) - z * Math.sin(th), 0.2 + y * Math.sin(th) + z * Math.cos(th)];
      for (const x of [-1.35, -0.45, 0.45, 1.35]) {
        for (const k of [-1, 1]) s.box(0.05, 0.62, 0.12, x + k * 0.4, 1.15, 0.0, P.dsteel);
        s.add(new BoxGeometry(0.74, 0.62, 0.42), P.dsteel, ...at(x, 0, 0), th, 0, 0);
        s.add(new BoxGeometry(0.8, 0.05, 0.3), P.steel, ...at(x, 0.34, 0.1), th, 0, 0);
        for (let f = -1; f <= 1; f++) s.add(new BoxGeometry(0.035, 0.52, 0.06), P.black, ...at(x + f * 0.19, 0, 0.26), th, 0, 0);
        g.add(new BoxGeometry(0.62, 0.5, 0.04), [3.2, 2.4, 1.4], ...at(x, 0, 0.22), th, 0, 0);
        // (the lamp's back: cooling fins)
        for (let f = -2; f <= 2; f++) s.add(new BoxGeometry(0.03, 0.5, 0.1), P.steel, ...at(x + f * 0.13, 0, -0.26), th, 0, 0);
      }
      // the cable down the post to the box on the plinth
      s.surf('paint');
      pipe(s, P.black, [2.0, 1.5, -0.32], [2.0, 0.62, -0.32], 0.04, 4);
      s.box(0.5, 0.6, 0.3, 1.6, 0.6, -0.85, 0x5c636d);
      s.surf(null);
    },
    { lights: true, cast: true },
  );
  def('runmast', (s) => {
    s.surf('metal');
    s.cyl(0.2, 0.26, 1, 0, 0, 0, P.dsteel, 8);
    s.surf('paint').box(0.08, 1, 0.08, 0, 0, -0.24, P.black);
    s.surf(null);
  });
  def('runfoot', (s) => {
    s.surf('concrete');
    s.box(1.3, 1.1, 1.3, 0, -0.8, 0, P.concrete);
    s.surf('metal');
    s.box(0.8, 0.06, 0.8, 0, 0.28, 0, P.dsteel);
    for (const x of [-0.3, 0.3]) for (const z of [-0.3, 0.3]) s.cyl(0.05, 0.05, 0.12, x, 0.32, z, P.black, 6);
    s.surf(null);
  });
  // THE SOLAR CROWN'S STAYS (r13, SOL-R1: from the top of the loop, s 1100-1300, "beyond the channel walls there is mostly sky", and
  // the loop stood on its foot alone): an A-frame pylon each side, a fan of lit stays to the loop's lips (props/crownpylon.js;
  // placed by scenery/Solstice.js `_crownStays`). No shadows (they stand over open water, which takes none).
  def('crownpylon', (s, g) => crownPylon(s, g, false, { P, G, bar, pipe }), { far: (s) => crownPylon(s, null, true, { P, G, bar, pipe }) });
  def('crownstay', (s) => crownStay(s, { P }), { reach: 1400 });
  def('staysock', (s) => staySock(s, { P }));
  def('staylamp', (s, g) => stayLamp(s, g, { P, G }));
  // THE SKY LADDER'S RUNGS (r13, SOL-R1: s 14580-14700, where the road leaves the sea bridge and curls up the mesa's face, "beyond
  // the channel walls there is mostly sky"). The bridge's gates are carried on up the climb as the ladder's rungs: a steel post
  // standing off each lip (`rungpost`, one metre long up its y, scaled to its length: nothing across it), a box girder across
  // the road (`rungbeam`, one metre wide along x, scaled to the span: everything runs the full width), a banner hung from it and
  // a lamp strip under it, a footing plate at each lip (`rungfoot`). Placed by scenery/Solstice.js `_ladderRungs`.
  def('rungpost', (s, g) => {
    s.surf('metal');
    s.box(0.5, 1, 0.7, 0, 0, 0, P.dsteel);
    for (const z of [-0.39, 0.39]) s.box(0.62, 1, 0.08, 0, 0, z, P.steel);
    s.surf('paint').box(0.1, 1, 0.28, 0.29, 0, 0, P.gold);
    s.surf(null);
    g.box(0.05, 1, 0.12, -0.27, 0, 0, G.warm);
  });
  def('rungbeam', (s, g) => {
    s.surf('metal');
    s.add(new BoxGeometry(1, 0.9, 0.8), P.dsteel, 0, 0, 0);
    for (const y of [-0.5, 0.5]) s.add(new BoxGeometry(1, 0.12, 1.0), P.steel, 0, y, 0);
    s.surf('paint').add(new BoxGeometry(1, 0.3, 0.06), P.gold, 0, 0.1, 0.43);
    s.add(new BoxGeometry(1, 0.3, 0.06), P.gold, 0, 0.1, -0.43);
    // the banner, sewn to the girder's lower flange, a weighted batten along its foot
    s.surf('cloth').add(new BoxGeometry(0.86, 1.3, 0.05), P.red, 0, -1.25, 0);
    s.add(new BoxGeometry(0.86, 0.14, 0.07), P.gold, 0, -1.95, 0);
    s.surf(null);
    g.add(new BoxGeometry(0.9, 0.05, 0.22), G.warm, 0, -0.585, 0.25);
    g.add(new BoxGeometry(0.9, 0.05, 0.22), G.warm, 0, -0.585, -0.25);
  });
  // (a knee brace in each top corner: origin at the corner of post and girder, the post down -y, the girder in along -x)
  def('rungknee', (s) => {
    s.surf('metal');
    bar(s, P.dsteel, [0.05, -2.1, 0], [-2.1, 0.05, 0], 0.22, 0.34);
    for (const [x, y] of [
      [0.05, -2.1],
      [-2.1, 0.05],
    ])
      s.add(new BoxGeometry(0.5, 0.5, 0.06), P.steel, x * 0.94, y * 0.94, 0.2);
    s.surf(null);
  });
  def('rungfoot', (s) => {
    s.surf('metal');
    s.box(1.3, 0.12, 1.5, 0, -0.06, 0, P.dsteel);
    for (const z of [-0.5, 0.5]) s.add(new BoxGeometry(0.08, 0.7, 0.4), P.steel, 0.36, 0.3, z, 0, 0, 0);
    for (const x of [-0.45, 0.45]) for (const z of [-0.6, 0.6]) s.cyl(0.05, 0.05, 0.12, x, 0.05, z, P.black, 6);
    s.surf(null);
  });
  def(
    'hoverbuoy',
    (s, g) => {
      // holds up one end of a string of pennants
      // (r14, issues SOLSTICE-H19 "a lumpy orange blob on a dark stub with a flat cyan ring": a machined float now: a turned
      //  housing, its dome in the gold livery, a steel belt round its widest part with a lit groove in it, the lifter's skirt
      //  below in dark steel with four fins, the emitter let into its foot behind a lip; on top the mast in its collar, the eye
      //  the string is made fast to, the lamp.)
      s.surf('paint');
      s.add(
        lathe(
          [
            [0.62, 0.1],
            [0.57, 0.24],
            [0.45, 0.37],
            [0.26, 0.46],
            [0.0001, 0.49],
          ],
          12,
        ),
        P.gold,
      );
      s.surf('metal');
      s.add(
        lathe(
          [
            [0.3, -0.7],
            [0.44, -0.56],
            [0.6, -0.3],
            [0.66, -0.12],
            [0.67, 0.02],
            [0.62, 0.1],
          ],
          12,
        ),
        P.dsteel,
      );
      for (let i = 0; i < 4; i++)
        radial(
          s,
          P.steel,
          (i / 4) * 6.2832 + 0.785,
          [
            [0.36, -0.69],
            [0.54, -0.69],
            [0.66, -0.36],
            [0.58, -0.3],
          ],
          0.035,
        );
      s.cyl(0.32, 0.32, 0.06, 0, -0.74, 0, P.steel, 12); // (the lip round the emitter)
      s.cyl(0.07, 0.09, 0.14, 0, 0.46, 0, P.steel, 6); // (the mast's collar)
      s.cyl(0.035, 0.035, 0.86, 0, 0.5, 0, P.black, 4);
      s.add(new TorusGeometry(0.07, 0.018, 3, 6), P.steel, 0, 0.66, 0); // (the eye)
      s.surf(null);
      g.ball(0.12, 0, 1.4, 0, G.warm, 1, 1, 1, 5);
      g.cyl(0.25, 0.25, 0.03, 0, -0.76, 0, G.cyan, 12);
      g.add(new CylinderGeometry(0.672, 0.672, 0.035, 16, 1, true), G.cyan, 0, -0.05, 0); // (the lit groove round the belt)
    },
    { glowAnim: 'throb', air: 'a lifter under it, its emitter lit' },
  );
  const buntingB = (s, far) => {
    // A STRING OF PENNANTS (one unit long: scaled in X to the span where it is hung, so every part of it is made with its
    // thickness in Y and Z only, never in X, or the stretch would smear it). (The pennants were three-sided spikes hung on a
    // curve while the cord ran straight, so they hung up to a metre and a half clear of it in the middle, and stood above
    // it at the ends.) The cord sags between the two hover-buoys that hold its ends (at y = -0.8, the wire of `string:0.8`);
    // each pennant is a flag of cloth 5 cm thick sewn over the cord along its top (its top edge follows the sag), alternate
    // colours, each with a printed border of a second colour, every third one a swallow-tail.
    // (REWORKED, r11: from the driver's seat, 9.5 m overhead, they read as plain flat triangles of one colour. Now each has
    //  a pale border inset round its face (both faces), a darker sleeve where it is sewn over the cord, swallow-tails among
    //  them, and lengths that vary a little. The cord is three-sided: 3.5 cm across nobody sees its corners.)
    const SPAN = 30, // (the usual span in metres: the border is drawn about 10 cm wide at it)
      sag = (t) => -0.8 - 1.1 * (1 - 4 * t * t),
      N = far ? 8 : 16;
    const cord = new BufferGeometry(),
      pts = [],
      r = 0.035;
    const ring = (t, rr) => {
      const y = sag(t);
      return [
        [t, y - rr, -rr],
        [t, y - rr, rr],
        [t, y + rr * 1.2, 0],
      ];
    };
    const tubeAlong = (t0, t1, n, rr, out) => {
      for (let i = 0; i < n; i++) {
        const A = ring(t0 + ((t1 - t0) * i) / n, rr),
          B = ring(t0 + ((t1 - t0) * (i + 1)) / n, rr);
        for (let k = 0; k < 3; k++) {
          const j = (k + 1) % 3;
          out.push(...A[k], ...B[k], ...B[j], ...A[k], ...B[j], ...A[j]);
        }
      }
    };
    tubeAlong(-0.5, 0.5, N, r, pts);
    cord.setAttribute('position', new BufferAttribute(new Float32Array(pts), 3));
    cord.computeVertexNormals();
    s.surf('cloth');
    s.add(cord, 0x2a2420);
    const cols = [P.red, P.gold, P.cyan, P.pink, P.white, P.purple],
      trim = [P.white, P.red, P.white, P.white, P.cyan, P.gold],
      n = 14,
      w = 0.024,
      tk = 0.025;
    const geoOf = (P3) => {
      const pg = new BufferGeometry();
      pg.setAttribute('position', new BufferAttribute(new Float32Array(P3), 3));
      pg.computeVertexNormals();
      return pg;
    };
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n - 0.5,
        h = 1.15 - (i % 4 === 1 ? 0.18 : 0) - (i % 5 === 3 ? 0.1 : 0),
        swallow = i % 3 === 2,
        yl = sag(t - w) - 0.03,
        yr = sag(t + w) - 0.03;
      // the outline, in metres across (x * SPAN) so the border's inset is even; a swallow-tail has its notch
      const O = swallow
        ? [
            [(t - w) * SPAN, yl],
            [(t + w) * SPAN, yr],
            [(t + w * 0.18) * SPAN, (yl + yr) / 2 - h],
            [t * SPAN, (yl + yr) / 2 - h * 0.62],
            [(t - w * 0.18) * SPAN, (yl + yr) / 2 - h],
          ]
        : [
            [(t - w) * SPAN, yl],
            [(t + w) * SPAN, yr],
            [t * SPAN, (yl + yr) / 2 - h],
          ];
      let cx = 0,
        cy = 0;
      for (const q of O) {
        cx += q[0] / O.length;
        cy += q[1] / O.length;
      }
      // (far: the field fills the outline, no border, no sleeve: the same pennants, the same outline, in their colours)
      const I = far ? O : O.map(([x, y]) => [cx + (x - cx) * 0.7, cy + (y - cy) * 0.7 + 0.03]);
      const U = ([x, y], z) => [x / SPAN, y, z];
      const face = [],
        border = [],
        edge = [];
      const F = (arr, a, b, c) => arr.push(...a, ...b, ...c);
      for (const [z, flip] of [
        [tk, false],
        [-tk, true],
      ]) {
        // the inner field (a triangle; a swallow-tail's notched pentagon in three)
        const fan =
          I.length === 3
            ? [[0, 1, 2]]
            : [
                [0, 1, 3],
                [1, 2, 3],
                [0, 3, 4],
              ];
        for (const [p0, p1, p2] of fan) {
          const a = U(I[p0], z),
            b = U(I[p1], z),
            c = U(I[p2], z);
          flip ? F(face, a, b, c) : F(face, a, c, b);
        }
        // the border ring between the outline and the field
        for (let k = 0; k < (far ? 0 : O.length); k++) {
          const o0 = U(O[k], z),
            o1 = U(O[(k + 1) % O.length], z),
            i0 = U(I[k], z),
            i1 = U(I[(k + 1) % O.length], z);
          if (flip) {
            F(border, o0, o1, i1);
            F(border, o0, i1, i0);
          } else {
            F(border, o0, i1, o1);
            F(border, o0, i0, i1);
          }
        }
      }
      // the cut edges (it is cloth with a body, not a sheet)
      for (let k = 0; k < O.length; k++) {
        const a = O[k],
          b = O[(k + 1) % O.length];
        F(edge, U(a, tk), U(b, tk), U(b, -tk));
        F(edge, U(a, tk), U(b, -tk), U(a, -tk));
      }
      s.add(geoOf(face), cols[i % 6]);
      s.add(geoOf(border.concat(edge)), trim[i % 6]);
      // the sleeve it is sewn over the cord by, a little fatter than the cord, darker
      const sl = [];
      tubeAlong(t - w, t + w, 1, 0.058, sl);
      if (!far) s.add(geoOf(sl), 0x3a2a26);
    }
    s.surf(null);
  };
  def('bunting', (s) => buntingB(s, false), { far: (s) => buntingB(s, true) });
  // the sky whale (r18 animals: it was a ball and four boxes, rigid): a humpback with joints the shader bends (props/skywhale.js)
  def('whale', (s, g) => skyWhale(s, g, P), { lod: false });
  def('liner', (s) => {
    // high-altitude airliner
    s.add(new Geo().cyl(3, 3, 60, 0, 0, 0, P.white, 10).build(), [1, 1, 1], 0, 0, 0, Math.PI / 2, 0, 0);
    s.add(new Geo().cone(3, 9, 0, 0, 0, P.white, 10).build(), [1, 1, 1], 0, 0, -34.5, -Math.PI / 2, 0, 0);
    s.add(new BoxGeometry(62, 0.8, 11), P.cream, 0, -1, 2, 0, 0, 0);
    s.add(new BoxGeometry(22, 0.6, 6), P.cream, 0, 0.5, 27, 0, 0, 0);
    s.add(new BoxGeometry(0.8, 10, 8), P.terra, 0, 5, 27, 0.3, 0, 0);
  });
  def(
    'gantry',
    (s, g) => {
      // THE START / FINISH GANTRY (r13 review: it was two square posts on gold blocks and a black box with the checks on it). Two
      // lattice towers, four posts each braced at every stage with diagonals on their faces, on concrete plinths with a gold
      // cap; across them the timing board, a dark housing in a frame with the checks lit on both faces; a box truss along its
      // top; under it the catwalk on its brackets with a rail, and five start-light pods hung from it facing the grid; a ladder
      // up one tower. (Scaled across the road by the road's width: nothing round is drawn across it.)
      s.surf('concrete');
      for (const x of [-12, 12]) {
        s.box(3, 0.9, 3, x, 0, 0, P.concrete);
        s.surf('paint').box(3.1, 0.26, 3.1, x, 0.9, 0, P.gold);
        s.surf('metal');
        // the tower: four posts, stages every 2.4 m, a diagonal on each face of each stage
        for (const px of [-0.65, 0.65]) for (const pz of [-0.65, 0.65]) s.box(0.28, 13.4, 0.28, x + px, 1.0, pz, P.dsteel);
        for (let y = 1.4; y < 14; y += 2.4) {
          for (const pz of [-0.65, 0.65]) s.box(1.3, 0.16, 0.16, x, y, pz, P.steel);
          for (const px of [-0.65, 0.65]) s.box(0.16, 0.16, 1.3, x + px, y, 0, P.steel);
          if (y + 2.4 < 14.2) {
            for (const pz of [-0.65, 0.65]) bar(s, P.steel, [x - 0.62, y + 0.08, pz], [x + 0.62, y + 2.32, pz], 0.1, 0.1);
            for (const px of [-0.65, 0.65]) bar(s, P.steel, [x + px, y + 0.08, -0.62], [x + px, y + 2.32, 0.62], 0.1, 0.1);
          }
        }
        s.surf('concrete');
      }
      s.surf('metal');
      // the ladder up the outside of the -x tower
      for (const z of [-0.25, 0.25]) s.box(0.06, 12.4, 0.06, -12.95, 1.2, z, P.steel);
      for (let y = 1.6; y < 13.4; y += 0.4) s.box(0.05, 0.05, 0.5, -12.95, y, 0, P.steel);
      for (const y of [3, 6, 9, 12]) for (const z of [-0.25, 0.25]) s.box(0.2, 0.06, 0.06, -12.85, y, z, P.dsteel);
      // the timing board: housing, frame, the checks lit on both faces
      s.box(25.2, 3.4, 1.8, 0, 10.8, 0, P.black);
      for (const z of [-0.95, 0.95]) {
        s.box(25.6, 0.22, 0.2, 0, 10.7, z, P.dsteel);
        s.box(25.6, 0.22, 0.2, 0, 14.12, z, P.dsteel);
        for (const x of [-12.7, 12.7]) s.box(0.22, 3.64, 0.2, x, 10.7, z, P.dsteel);
      }
      // the box truss on top
      for (const y of [14.18, 15.7]) for (const z of [-0.7, 0.7]) s.box(25.6, 0.18, 0.18, 0, y, z, P.steel);
      for (let x = -12.6; x <= 12.61; x += 2.1) {
        for (const z of [-0.7, 0.7]) s.box(0.14, 1.52, 0.14, x, 14.18, z, P.steel);
        if (x < 12.5) for (const z of [-0.7, 0.7]) bar(s, P.steel, [x + 0.05, 14.4, z], [x + 2.05, 15.75, z], 0.08, 0.08);
      }
      // the catwalk under it on brackets, its rail, and the start lights hung from it facing back down the grid (-z)
      s.box(24.4, 0.1, 1.2, 0, 10.3, -1.5, P.steel);
      for (let x = -11.5; x <= 11.6; x += 4.6) bar(s, P.dsteel, [x, 10.38, -2.04], [x, 11.6, -0.88], 0.1, 0.1);
      s.box(24.4, 0.06, 0.06, 0, 11.4, -2.08, P.steel);
      for (let x = -12; x <= 12.1; x += 2.4) s.box(0.05, 1.0, 0.05, x, 10.4, -2.08, P.steel);
      for (let i = 0; i < 5; i++) {
        const x = -4.8 + i * 2.4;
        s.box(0.1, 0.5, 0.1, x, 9.8, -1.5, P.dsteel);
        s.box(1.0, 1.9, 0.5, x, 7.9, -1.5, P.black);
        for (const y of [8.35, 9.25]) s.add(new CylinderGeometry(0.3, 0.3, 0.08, 10), 0x5a1414, x, y, -1.78, Math.PI / 2, 0, 0);
      }
      s.surf(null);
      for (let i = 0; i < 12; i++)
        for (let j = 0; j < 2; j++)
          if ((i + j) % 2) for (const z of [-0.93, 0.93]) g.box(2.0, 1.45, 0.06, -11.5 + i * 2.09, 11.15 + j * 1.55, z, [1.8, 1.7, 1.5]);
    },
    { cast: true },
  );
  return K;
}

/** Window-grid texture pair for towers: albedo + emissive (lit rooms). */
export function makeTowerMaterial(register, rngSeed = 3) {
  // THE WINDOWS (r13, the GPU review SOL-G7: "the city towers read as boxes with a uniform grid of lit windows that repeats; from
  // the road and blurred they look the same tower after tower"). It was one 8 x 16 sheet of windows, a quarter of them lit at
  // random, laid the same on every face of every tower. Now a sheet of 16 x 32 (a whole tower front before it repeats), lit as
  // people light a building: whole floors dark, some floors of offices lit end to end, the rest in clusters of rooms, warm,
  // cool white or the blue of a screen, with blinds part drawn; a darker pier every two bays. Each tower takes its own place on
  // the sheet (scenery/Solstice.js `_buildTowers`: shifted by whole bays and floors by where it stands), so no two match.
  // Bay (0, bottom row) is plain wall, for every part that has no windows; bay (15, bottom row) is a lit strip, for the
  // crown's band of light.
  const S = 512,
    r = makeRng(rngSeed);
  const a = document.createElement('canvas'),
    e = document.createElement('canvas');
  a.width = a.height = e.width = e.height = S;
  const ac = a.getContext('2d'),
    ec = e.getContext('2d');
  ac.fillStyle = '#cdbfae';
  ac.fillRect(0, 0, S, S);
  ec.fillStyle = '#000';
  ec.fillRect(0, 0, S, S);
  const cols = 16,
    rows = 32,
    cw = S / cols,
    rh = S / rows;
  for (let y = 0; y < rows; y++) {
    const mode = r(),
      dark = mode < 0.16,
      office = !dark && mode < 0.27,
      p = dark ? 0.03 : office ? 0.85 : 0.2 + r() * 0.18,
      tone = r();
    let run = 0,
      lit = false;
    for (let x = 0; x < cols; x++) {
      // (rooms run two or three bays: a lit room lights its neighbours)
      if (run-- <= 0) {
        lit = r() < p;
        run = 1 + Math.floor(r() * 2.2);
      }
      const k = r(),
        col = office ? (tone < 0.6 ? '#fff0d0' : '#e8f4ff') : k < 0.68 ? '#ffb45a' : k < 0.88 ? '#ffe6b8' : '#7fb8ff',
        gl = 0.55 + r() * 0.45,
        blind = lit && r() < 0.4 ? 0.25 + r() * 0.45 : 0;
      ac.fillStyle = lit ? '#ffe2a8' : r() < 0.5 ? '#3b5674' : '#2c4058';
      ac.fillRect(x * cw + 3, y * rh + 3, cw - 6, rh - 5);
      if (lit) {
        ec.globalAlpha = gl;
        ec.fillStyle = col;
        ec.fillRect(x * cw + 3, y * rh + 3 + (rh - 5) * blind, cw - 6, (rh - 5) * (1 - blind));
        ec.globalAlpha = 1;
        if (blind) {
          ac.fillStyle = '#b8a890';
          ac.fillRect(x * cw + 3, y * rh + 3, cw - 6, (rh - 5) * blind);
        }
      }
      // the pier between every two bays
      if (x % 2 === 1) {
        ac.fillStyle = '#8f8476';
        ac.fillRect((x + 1) * cw - 2, y * rh, 4, rh);
      }
    }
  }
  // the plain wall bay and the lit strip (canvas y is upside down: the bottom row is the last)
  ac.fillStyle = '#cdbfae';
  ac.fillRect(0, S - rh, cw, rh);
  ec.fillStyle = '#000';
  ec.fillRect(0, S - rh, cw, rh);
  ac.fillStyle = '#fff4e0';
  ac.fillRect(S - cw, S - rh, cw, rh);
  ec.fillStyle = '#ffd9a0';
  ec.fillRect(S - cw, S - rh, cw, rh);
  const mk = (cv, srgb) => {
    const t = new CanvasTexture(cv);
    t.wrapS = t.wrapT = RepeatWrapping;
    t.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
    t.anisotropy = 4;
    return t;
  };
  const map = mk(a, true),
    em = mk(e, true);
  return register(new MeshStandardMaterial({ map, emissiveMap: em, emissive: new Color(1, 1, 1), emissiveIntensity: 1.25, roughness: 0.3, metalness: 0.35 }));
}

/** Tower geometries with window-scaled UVs. Unit proportions; instance uniformly. */
export function makeTowerGeos() {
  // A TOWER OF THE CITY. (Each was one box with windows painted on it.) The shaft with its windows; a podium a little wider
  // at the street; a pier up each corner that stands proud of the glass; a dark band of plant floor near the top, set
  // back; a crown above it with no windows in it; and a parapet. Everything but the shaft is given the one spot of the
  // window texture that is wall (0.03, 0.03), as the roof always was. The whole is as tall as it was: what stands on the
  // roof stands where it did.
  const out = [];
  for (const [w, h, d] of [
    [30, 150, 30],
    [38, 240, 34],
    [26, 90, 40],
    [44, 330, 44],
    [24, 190, 24],
  ]) {
    const P3 = [],
      N3 = [],
      UV = [],
      IX = [];
    const part = (bw, bh, bd, x, y0, z, windows) => {
      const g = new BoxGeometry(bw, bh, bd),
        p = g.attributes.position,
        nor = g.attributes.normal,
        uv = g.attributes.uv,
        base = P3.length / 3;
      for (let i = 0; i < p.count; i++) {
        P3.push(p.getX(i) + x, p.getY(i) + y0 + bh / 2, p.getZ(i) + z);
        N3.push(nor.getX(i), nor.getY(i), nor.getZ(i));
        const side = Math.abs(nor.getX(i)) > 0.5 ? bd : bw,
          top = Math.abs(nor.getY(i)) > 0.5;
        // (the window texture is laid from the foot of the tower, so that the floors of every part line up)
        // (a part with no windows takes the plain wall bay, or the lit strip; its u is given one turn below zero, which wraps to the
        //  same place on the sheet and tells the shader not to shift it with the tower's own place on the sheet)
        if (top || windows !== true) UV.push(windows === 'lit' && !top ? -1 + 15.5 / 16 : -1 + 0.5 / 16, 0.5 / 32);
        else UV.push((uv.getX(i) * side) / 56, (y0 + uv.getY(i) * bh) / 112);
      }
      for (let i = 0; i < g.index.count; i++) IX.push(base + g.index.getX(i));
      g.dispose();
    };
    const top = h * 0.93,
      band = Math.min(6, h * 0.03);
    part(w, top - band, d, 0, 0, 0, true); // the shaft
    part(w + 2.4, 9, d + 2.4, 0, 0, 0, false); // the podium
    part(w + 3, 0.8, d + 3, 0, 9, 0, false);
    for (const kx of [-1, 1]) for (const kz of [-1, 1]) part(2.2, top - band, 2.2, (kx * (w - 1.4)) / 2, 0, (kz * (d - 1.4)) / 2, false); // the corner piers
    part(w - 3, band, d - 3, 0, top - band, 0, false); // the plant floor, set back
    part(w, h - top - 1.2, d, 0, top, 0, false); // the crown
    part(w + 0.8, 1.2, d + 0.8, 0, h - 1.2, 0, false); // the parapet
    part(w + 0.3, 0.7, d + 0.3, 0, h - 3.6, 0, 'lit'); // the crown's band of light, under the parapet
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(P3), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(N3), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(UV), 2));
    g.setIndex(IX);
    g.computeBoundingSphere();
    g.computeBoundingBox();
    out.push({ geo: g, w, h, d });
  }
  return out;
}
export { P as PALETTE_HEX };
