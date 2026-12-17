// HIGH ORBIT — Broadside Belt. The fleet anchorage, a few thousand kilometres round the orbit from Starfall Station: a
// carrier whose flight deck is the grid, a battleship at gunnery practice (the road runs down her spine and once round
// her hull), and Old Pockmark, an asteroid the miners have been through twice. Gunmetal, cream and signal red; amber light.
import { interceptor, interceptorPlumes } from '../Interceptor.js';
import { plumes } from '../../render/Plume.js';
import { registerPalette, SURF } from '../Surface.js';
import { spent, slots } from '../../core/Slice.js';
import {
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  LatheGeometry,
  Mesh,
  PlaneGeometry,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { SceneryBase, propKit } from '../SceneryBase.js';
import { Geo } from '../Geo.js';
import { Sparks } from '../../render/Particles.js';
import { makeRng, fbm3, ridged3, smoothstep, lerp } from '../../core/math.js';
import { makeIsland, BIOMES } from '../Terrain.js';
import { craterRock } from './Starfall.js';

const SL = slots(29); // (one count for each loop below that asks whether its time is up: core/Slice.js)

const P = {
  hull: 0x5c636c,
  dhull: 0x343a42,
  plate: 0x7c858f,
  red: 0xb8322a,
  cream: 0xe6e0d2,
  brass: 0xc9a040,
  black: 0x16181c,
  deck: 0x464a50,
  yellow: 0xf2c230,
  rock: 0x8a7c6c,
  drock: 0x4a4038,
  ochre: 0xb08a50,
  navy: 0x24344e,
  white: 0xf2f2ee,
};
// (What each colour is: gunmetal plate is plate; `black` is steel; `deck` is the flight deck's plate. `red`, `yellow`, `white`
//  and `cream` are paint on steel: signal bands, deck and hazard marks, missile bodies, fighters' and stands' livery, smooth
//  and seamless. `navy` is glass (canopies, windows): smooth. `brass` is brass. The rock is rock.)
registerPalette(P, { cream: 'paint', black: 'metal', yellow: 'paint', red: 'paint', white: 'paint', navy: 'paint', deck: 'metal', brass: 'metal' });
const G = {
  amber: [3.6, 1.9, 0.5],
  red: [3.4, 0.5, 0.3],
  white: [3.0, 3.0, 3.2],
  engine: [3.8, 2.4, 0.9],
  green: [0.5, 3.2, 1.0],
  ore: [3.4, 1.4, 0.3],
  blue: [0.6, 1.6, 3.4],
};
const L_AMBER = [2.2, 1.15, 0.3];
const FILLERS = new Set(['spacerock', 'fighter', 'ports', 'boulder', 'rig', 'beacon', 'roadpod']);
const UP = new Vector3(0, 1, 0),
  ZAX = new Vector3(0, 0, 1);

// A CONVEX SOLID from its corners (any eight or so points), every face turned outward from its middle: an armour plate cut to
// the face it lies on. `quads` are the faces, four corner indices each.
const solidOf = (V, quads) => {
  const c = [0, 0, 0],
    out = [];
  for (const v of V) for (let k = 0; k < 3; k++) c[k] += v[k] / V.length;
  const tri = (a, b, d) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
      nx = u[1] * w[2] - u[2] * w[1],
      ny = u[2] * w[0] - u[0] * w[2],
      nz = u[0] * w[1] - u[1] * w[0],
      m = [(a[0] + b[0] + d[0]) / 3 - c[0], (a[1] + b[1] + d[1]) / 3 - c[1], (a[2] + b[2] + d[2]) / 3 - c[2]];
    if (Math.abs(nx) + Math.abs(ny) + Math.abs(nz) < 1e-12) return;
    out.push(...a, ...(nx * m[0] + ny * m[1] + nz * m[2] < 0 ? [...d, ...b] : [...b, ...d]));
  };
  for (const [i, j, k, l] of quads) {
    tri(V[i], V[j], V[k]);
    tri(V[i], V[k], V[l]);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(out, 3));
  geo.computeVertexNormals();
  return geo;
};
const BOXQ = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [0, 1, 5, 4],
  [1, 2, 6, 5],
  [2, 3, 7, 6],
  [3, 0, 4, 7],
];
// ARMOUR PLATES ON A FACE: the face's four corners (in order round it), its outward normal; it is cut into nu by nv plates, each
// set in from its neighbours by `gap` (the seam between them, where the face under it shows dark), its back sunk 6 cm into the
// face and its front standing `t` proud of it
export const plates = (s, col, A, B, C, D, n, nu, nv, t = 0.22, gap = 0.08) => {
  const at = (u, v) => {
    const p = [0, 1, 2].map((k) => (1 - u) * (1 - v) * A[k] + u * (1 - v) * B[k] + u * v * C[k] + (1 - u) * v * D[k]);
    return p;
  };
  const lenU = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]),
    lenV = Math.hypot(D[0] - A[0], D[1] - A[1], D[2] - A[2]),
    gu = gap / lenU,
    gv = gap / lenV;
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const u0 = i / nu + gu,
        u1 = (i + 1) / nu - gu,
        v0 = j / nv + gv,
        v1 = (j + 1) / nv - gv,
        q = [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)],
        V = q
          .map((p) => [p[0] - n[0] * 0.06, p[1] - n[1] * 0.06, p[2] - n[2] * 0.06])
          .concat(q.map((p) => [p[0] + n[0] * t, p[1] + n[1] * t, p[2] + n[2] * t]));
      s.add(solidOf(V, BOXQ), col);
    }
};

function broadsideProps() {
  const [K, def] = propKit();
  // (a far version is built by the same builder as the near one, with a `far` flag; its glow layer is thrown away: the near
  //  one's glow is drawn with it, Scatter.js)
  const NOGLOW = () => {
    const q = new Geo();
    q.glow = true;
    return q;
  };
  // a square rod from one point to another: braces, stays, legs
  const rod = (s, col, a, b, th = 0.3) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      L = Math.hypot(dx, dy, dz);
    s.add(new BoxGeometry(th, L, th), col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(dz, dy), 0, -Math.asin(dx / L));
  };
  const lean =
    (geo, col, x, y, z, rx, rz, ry = 0, sx = 1, sy = 1, sz = 1) =>
    (s) =>
      s.add(geo, col, x, y, z, rx, ry, rz, sx, sy, sz);
  // a ROUND bar from a to b (radius r at a, rb at b), ending exactly at both
  const tube = (s, col, a, b, r, n = 6, rb = r, open = false) => {
    const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      L = d.length(),
      geo = new CylinderGeometry(rb, r, L, n, 1, open);
    geo.translate(0, L / 2, 0);
    geo.applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.normalize()));
    geo.translate(a[0], a[1], a[2]);
    s.add(geo, col, 0, 0, 0);
  };
  // a geometry turned inside out: what was its back is its face (the hollow of a dish, seen from in front)
  const inside = (geo) => {
    const ix = geo.index.array,
      nr = geo.attributes.normal.array;
    for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]];
    for (let i = 0; i < nr.length; i++) nr[i] = -nr[i];
    return geo;
  };
  // A FLAT PLATE (a wing, a fin, a vane) of any convex outline in the XZ plane, [x, z] or [x, z, thickness] per corner, with
  // real thickness and every face turned outward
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
    geo.setAttribute('position', new Float32BufferAttribute(out, 3));
    geo.computeVertexNormals();
    return geo;
  };
  // ── the parts the fleet is built of ──
  // A SOLID LOFTED THROUGH SECTIONS along Z (each a convex outline [x, y] at its z, all with the same number of corners;
  // the ends closed; every face turned outward, away from the middle of the solid)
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
    geo.setAttribute('position', new Float32BufferAttribute(out, 3));
    geo.computeVertexNormals();
    return geo;
  };
  const bar = (s, col, a, b, w, d = w) => {
    const v = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      L = v.length(),
      geo = new BoxGeometry(w, L, d);
    geo.translate(0, L / 2, 0);
    geo.applyQuaternion(new Quaternion().setFromUnitVectors(UP, v.normalize()));
    geo.translate(a[0], a[1], a[2]);
    s.add(geo, col, 0, 0, 0);
  };
  // a LAMP in a housing on a face that looks along +Y
  const lamp = (s, g, x, y, z, col, sz = 0.5) => {
    s.box(sz * 1.3, sz * 0.5, sz * 1.3, x, y - sz * 0.25, z, P.dhull);
    g.box(sz * 0.8, sz * 0.3, sz * 0.8, x, y + sz * 0.2, z, col);
  };
  // a GUN BARREL from its breech at a to its muzzle at b: the tube in two diameters, the jacket bands, the muzzle brake
  // with its ports, and the blast bag where it goes into the mantlet
  const barrel = (s, a, b, r, seg = 8, far = false) => {
    const m = [(a[0] * 3 + b[0] * 2) / 5, (a[1] * 3 + b[1] * 2) / 5, (a[2] * 3 + b[2] * 2) / 5],
      e = [a[0] + (b[0] - a[0]) * 0.93, a[1] + (b[1] - a[1]) * 0.93, a[2] + (b[2] - a[2]) * 0.93];
    tube(s, P.dhull, a, m, r * 1.25, seg, r * 1.15);
    tube(s, P.dhull, m, e, r * 1.0, seg, r * 0.95);
    tube(s, P.black, e, b, r * 1.3, seg, r * 1.3);
    if (far) return;
    for (const t of [0.12, 0.28, 0.5]) {
      const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
        q = [a[0] + (b[0] - a[0]) * (t + 0.02), a[1] + (b[1] - a[1]) * (t + 0.02), a[2] + (b[2] - a[2]) * (t + 0.02)];
      tube(s, P.plate, p, q, r * (t < 0.4 ? 1.36 : 1.12), seg);
    }
    tube(s, P.black, a, [a[0] + (b[0] - a[0]) * 0.06, a[1] + (b[1] - a[1]) * 0.06, a[2] + (b[2] - a[2]) * 0.06], r * 1.7, seg, r * 1.3);
  };
  // ── guns. Main turrets fire along +Z; casemates stand on the hull and fire along +Y ──
  // (The owner, 11 December: "basic polygonal shapes are not acceptable .. mechanical stuff need to LOOK functional, and have
  //  layers and depth". The gunhouse was one lofted solid with three tubes in its face.)
  const GH = [
    {
      pts: [
        [-6.5, 2.6],
        [6.5, 2.6],
        [6.5, 6.6],
        [5.4, 7.6],
        [-5.4, 7.6],
        [-6.5, 6.6],
      ],
      z: -11,
    },
    {
      pts: [
        [-8.2, 2.6],
        [8.2, 2.6],
        [8.2, 7.8],
        [7.0, 9.0],
        [-7.0, 9.0],
        [-8.2, 7.8],
      ],
      z: 2.5,
    },
    {
      pts: [
        [-7.4, 2.6],
        [7.4, 2.6],
        [7.4, 6.6],
        [6.6, 7.0],
        [-6.6, 7.0],
        [-7.4, 6.6],
      ],
      z: 9.6,
    },
  ];
  // the roof's height at z (on its middle, under its plates)
  const roofY = (z) => (z < 2.5 ? 7.6 + ((z + 11) / 13.5) * 1.4 : 9.0 - ((z - 2.5) / 7.1) * 2.0);
  // (FAR, from 350 m: the same builder. The gunhouse its faceted body, unplated; the barbette; mantlets, blast bags and barrels
  //  in fewer sides; the rangefinder and its hoods, the sight hoods, cupolas, vent and radiator block, the door. Left out: plates'
  //  seams, bolts, recoil cylinders, coils, hatches, rungs, lenses, the aerial.)
  // THE GUNHOUSE'S SIDES AND BARBETTE, close (r12, DRE-G2: "from the seat the deck buildings read as plain grey boxes with flat
  //  panelled walls and a few lit windows"; the road runs 30 m off the turrets, low, so what a driver sees is the side wall and
  //  the barbette under it). On each side wall: a BELT STRAKE along it, a hand proud of the plates; a VISOR over every port; a
  //  louvred VENT GRILLE aft with its frame; a CABLE CONDUIT along the foot of the wall on its clips; a GRAB RAIL on stanchions
  //  along the roof's edge forward. On the barbette's top (the deck is level with it: the rest of it is under the deck),
  //  where it shows past the gunhouse each side, the WALKWAY RAIL on its stanchions. (Near only: every
  //  part is inside the far version's outline.)
  const hw = (z) => (z < 2.5 ? 6.5 + ((z + 11) / 13.5) * 1.7 : 8.2 - ((z - 2.5) / 7.1) * 0.8);
  const wallTop = (z) => (z < 2.5 ? 6.6 + ((z + 11) / 13.5) * 1.2 : 7.8 - ((z - 2.5) / 7.1) * 1.2);
  const edge = (z) =>
    z < 2.5 ? [5.4 + ((z + 11) / 13.5) * 1.6, 7.6 + ((z + 11) / 13.5) * 1.4] : [7.0 - ((z - 2.5) / 7.1) * 0.4, 9.0 - ((z - 2.5) / 7.1) * 2.0];
  const gunhouseWork = (s, g) => {
    s.surf('metal');
    for (const k of [-1, 1]) {
      const W = (z, y, o) => [k * (hw(z) + o), y, z];
      // the belt strake, in two runs (the wall turns at z = 2.5)
      for (const [z0, z1] of [
        [-11.2, 2.5],
        [2.5, 9.7],
      ]) {
        bar(s, P.dhull, W(z0, 3.9, 0.3), W(z1, 3.9, 0.3), 0.36, 0.42);
        bar(s, P.plate, W(z0, 4.12, 0.48), W(z1, 4.12, 0.48), 0.1, 0.08);
      }
      // the visors over the ports
      for (const z of [-9.6, -5.1, -0.6, 1.1]) {
        const xs = 6.5 + ((z + 11) / 13.5) * 1.7 + 0.25,
          ys = 2.6 + (4 + ((z + 11) / 13.5) * 1.2) * 0.72;
        s.add(new BoxGeometry(0.62, 0.12, 1.3), P.dhull, k * (xs + 0.2), ys + 0.26, z, 0, -k * 0.125, 0);
        for (const e of [-1, 1]) s.add(new BoxGeometry(0.5, 0.42, 0.08), P.dhull, k * (xs + 0.16), ys + 0.02, z + e * 0.6, 0, -k * 0.125, 0);
      }
      // the vent grille aft, low: its frame and louvres
      {
        const z = -7.4,
          x = hw(z);
        s.add(new BoxGeometry(0.34, 1.1, 2.6), P.black, k * (x + 0.2), 4.8, z, 0, -k * 0.125, 0);
        for (let i = 0; i < 5; i++) s.add(new BoxGeometry(0.4, 0.08, 2.44), P.plate, k * (x + 0.3), 4.42 + i * 0.19, z, 0, -k * 0.125, k * 0.5);
      }
      // the conduit along the foot of the wall, on its clips
      for (const [z0, z1] of [
        [-10.9, 2.5],
        [2.5, 9.3],
      ]) {
        tube(s, P.black, W(z0, 3.05, 0.42), W(z1, 3.05, 0.42), 0.13, 6);
        for (let z = z0 + 1; z < z1; z += 2.2) bar(s, P.plate, W(z, 2.85, 0.22), W(z + 0.12, 2.85, 0.22), 0.4, 0.42);
      }
      // the grab rail along the roof's edge, forward of the rangefinder
      {
        const zs = [-4.2, -1.0, 2.5, 5.6, 8.6],
          top = zs.map((z) => {
            const [x, y] = edge(z);
            return [k * (x - 0.35), y + 0.15, z];
          });
        for (const p of top) bar(s, P.plate, [p[0], p[1] - 0.1, p[2]], [p[0], p[1] + 0.95, p[2]], 0.09, 0.09);
        for (let i = 1; i < top.length; i++) {
          const a = top[i - 1],
            b = top[i];
          tube(s, P.plate, [a[0], a[1] + 0.95, a[2]], [b[0], b[1] + 0.95, b[2]], 0.05, 4);
          tube(s, P.plate, [a[0], a[1] + 0.5, a[2]], [b[0], b[1] + 0.5, b[2]], 0.04, 4);
        }
      }
      // the walkway rail on the barbette's top, where it shows past the wall (an arc each side, 0.7 m off the wall)
      {
        const R0 = 8.9,
          a0 = Math.asin(1.6 / R0),
          n = 4;
        for (let i = 0; i <= n; i++) {
          const a = -a0 + (i / n) * 2 * a0,
            x = k * Math.cos(a) * R0,
            z = Math.sin(a) * R0;
          bar(s, P.plate, [x, 2.55, z], [x, 3.7, z], 0.09, 0.09);
        }
        for (const y of [3.0, 3.66]) s.add(new TorusGeometry(R0, 0.045, 3, 8, 2 * a0), P.plate, 0, y, 0, Math.PI / 2, 0, k > 0 ? -a0 : Math.PI - a0);
      }
    }
    // THE REAR FACE (what a driver comes up on: the turrets are trained out on the bow quarter): the strake carried round it, a
    // louvred vent and a stowage locker each side, a hazard band along its foot, the door's frame and handwheel, the
    // sill where the door opens onto the deck, and a work lamp over it
    for (const k of [-1, 1]) {
      for (const [a, b] of k > 0
        ? [
            [1.25, 2.3],
            [3.5, 6.7],
          ]
        : [[1.25, 6.7]]) {
        bar(s, P.dhull, [k * a, 3.9, -11.3], [k * b, 3.9, -11.3], 0.36, 0.42);
        bar(s, P.plate, [k * a, 4.12, -11.48], [k * b, 4.12, -11.48], 0.1, 0.08);
      }
      s.box(1.8, 1.0, 0.34, k * 4.6, 4.75, -11.2, P.black);
      for (let i = 0; i < 4; i++) s.add(new BoxGeometry(1.7, 0.08, 0.36), P.plate, k * 4.6, 4.92 + i * 0.22, -11.32, -0.5, 0, 0);
      s.box(1.7, 1.05, 0.6, k * 4.3, 2.72, -11.45, P.dhull);
      s.box(1.5, 0.08, 0.1, k * 4.3, 3.45, -11.78, P.plate);
      for (const e of [-0.6, 0.6]) s.box(0.1, 0.22, 0.12, k * 4.3 + e, 3.05, -11.78, P.black);
      s.surf('paint');
      for (let i = 0; i < 7; i++) s.box(0.7, 0.24, 0.08, k * (1.6 + i * 0.72), 2.66, -11.29, i % 2 ? P.black : P.yellow);
      s.surf('metal');
    }
    for (const e of [-1, 1]) s.box(0.22, 3.6, 0.2, e * 1.1, 2.6, -11.42, P.black);
    s.box(2.4, 0.22, 0.2, 0, 6.2, -11.42, P.black);
    s.add(new TorusGeometry(0.32, 0.05, 4, 10), P.plate, 0, 4.3, -11.6);
    s.box(2.6, 0.12, 0.9, 0, 2.56, -11.7, P.plate); // the sill on the deck (the deck is at 2.6: the barbette is under it)
    s.box(0.7, 0.3, 0.4, 0, 6.5, -11.4, P.dhull);
    g.box(0.5, 0.06, 0.3, 0, 6.47, -11.45, L_AMBER);
  };
  const turretB = (s, g, far) => {
    {
      // A MAIN TURRET of three guns, firing along +Z, as the fleet arms its ships: coil guns that throw bolts (the `bolt` beams).
      // THE BARBETTE, sunk into the deck to the roller ring, bolted round its top, the training skirt on it. THE GUNHOUSE: a
      // faceted body under ARMOUR IN PLATES, each a slab standing proud with a dark seam round it, the face plate the heaviest;
      // a bustle overhanging aft. Each gun through its own MANTLET (a rounded block that turns with it), the canvas blast bag
      // round the barrel where it leaves the mantlet, the two RECOIL CYLINDERS over the barrel to the yoke that rides on it, the
      // barrel in its jacket with its bands, the CHARGING COILS forward glowing faintly, the muzzle brake. On the roof: the
      // RANGEFINDER across the back on its two pedestals, its armoured hoods out past each side with their lenses; two SIGHT
      // hoods at the front corners, glazed; two cupolas with their periscopes; two round HATCHES on their hinges; the louvred
      // vent; the RADIATOR over the bustle, its fins hot along their tops; the aerial and its lamp. A row of amber ports down
      // each side; the rear door with the rungs up beside it; lamps red to port and green to starboard.
      s.surf('metal');
      // the barbette, its roller ring, the bolts round its top, the skirt the gunhouse turns on
      s.cyl(9.0, 9.8, 2.6, 0, 0, 0, P.dhull, far ? 10 : 16);
      if (!far) {
        s.add(new TorusGeometry(9.0, 0.35, 4, 20), P.plate, 0, 2.6, 0, Math.PI / 2, 0, 0);
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          s.add(new BoxGeometry(0.3, 0.22, 0.3), P.black, Math.cos(a) * 9.42, 2.52, Math.sin(a) * 9.42, 0, -a, 0);
        }
        s.cyl(8.4, 8.6, 0.4, 0, 2.45, 0, P.black, 16);
      }
      // the gunhouse: its body, then its plates
      s.add(loft(GH), far ? P.hull : P.dhull);
      if (!far) {
        const R = GH.map((r) => r.pts.map((q) => [q[0], q[1], r.z])),
          C0 = [0, 5.6, -0.5],
          nrm = (a, b, d) => {
            const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
              w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
              n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]],
              l = Math.hypot(...n),
              m = [a[0] - C0[0], a[1] - C0[1], a[2] - C0[2]],
              sg = n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0 ? -1 : 1;
            return n.map((v) => (v / l) * sg);
          };
        // [edge from corner k to k+1, plates along, plates across] for the rear length and the front length
        const LAY = [
          [
            [1, 5, 3],
            [2, 4, 1],
            [3, 4, 2],
            [4, 4, 1],
            [5, 5, 3],
          ],
          [
            [1, 3, 3],
            [2, 3, 1],
            [3, 3, 2],
            [4, 3, 1],
            [5, 3, 3],
          ],
        ];
        for (let i = 0; i < 2; i++)
          for (const [k, nu, nv] of LAY[i]) {
            const k2 = (k + 1) % 6,
              A = R[i][k],
              B = R[i + 1][k],
              Cc = R[i + 1][k2],
              D = R[i][k2];
            plates(s, k === 3 ? P.plate : P.hull, A, B, Cc, D, nrm(A, B, D), nu, nv);
          }
        // the rear plates either side of the door, and the face plate, heaviest of all, the mantlets in it
        const top = (x) => (Math.abs(x) <= 5.4 ? 7.6 : 7.6 - (Math.abs(x) - 5.4) / 1.1);
        for (const [x0, x1] of [
          [-6.5, -1.15],
          [1.15, 6.5],
        ])
          plates(s, P.hull, [x0, 2.6, -11], [x1, 2.6, -11], [x1, top(x1), -11], [x0, top(x0), -11], [0, 0, -1], 2, 3);
        plates(s, P.hull, [-7.4, 2.6, 9.6], [7.4, 2.6, 9.6], [7.4, 6.6, 9.6], [-7.4, 6.6, 9.6], [0, 0, 1], 1, 1, 0.45, 0.1);
      }
      // the guns: mantlet, blast bag, recoil cylinders and their yoke, the barrel, the charging coils
      for (const x of [-3.6, 0, 3.6]) {
        const a = [x, 4.4, 7.0],
          b = [x, 8.6, 31.8],
          L = Math.hypot(b[1] - a[1], b[2] - a[2]),
          d = [0, (b[1] - a[1]) / L, (b[2] - a[2]) / L],
          up = [0, d[2], -d[1]],
          at = (t, o = 0, sx = 0) => [a[0] + sx, a[1] + d[1] * t * L + up[1] * o, a[2] + d[2] * t * L + up[2] * o],
          tm = (10.05 - a[2]) / (d[2] * L); // (where the barrel's axis passes through the face plate)
        s.add(new CylinderGeometry(1.5, 1.5, 2.8, far ? 8 : 12), P.plate, x, at(tm)[1], 10.05, 0, 0, Math.PI / 2);
        if (!far) for (const k of [-1, 1]) s.add(new CylinderGeometry(1.55, 1.55, 0.14, 12), P.dhull, x + k * 1.42, at(tm)[1], 10.05, 0, 0, Math.PI / 2);
        s.surf('cloth');
        tube(s, P.cream, at(tm + 0.055), at(tm + 0.095), 1.35, far ? 6 : 8, 1.12);
        s.surf('metal');
        barrel(s, a, b, 0.82, far ? 6 : 9, far);
        if (far) continue;
        for (const k of [-1, 1]) {
          tube(s, P.plate, at(tm, 1.38, k * 0.62), at(tm + 0.25, 1.38, k * 0.62), 0.3, 6);
          tube(s, P.black, at(tm + 0.25, 1.38, k * 0.62), at(tm + 0.3, 1.38, k * 0.62), 0.2, 6);
        }
        {
          const y = at(tm + 0.3);
          s.add(new BoxGeometry(2.2, 1.2, 0.6), P.dhull, x, y[1] + up[1] * 0.85, y[2] + up[2] * 0.85, -Math.atan2(d[1], d[2]), 0, 0); // the yoke round the barrel
        }
        for (const t of [0.66, 0.76]) {
          const c = at(t);
          g.add(new TorusGeometry(0.85, 0.06, 3, 12), [0.9, 0.42, 0.1], x, c[1], c[2], -Math.atan2(d[1], d[2]), 0, 0);
        }
      }
      // the rangefinder on its pedestals, the hoods and their lenses
      tube(s, P.dhull, [-9.6, 9.05, -6], [9.6, 9.05, -6], 0.75, far ? 6 : 10);
      for (const k of [-1, 1]) {
        s.box(1.0, 1.25, 1.2, k * 3, roofY(-6) + 0.1, -6, P.plate);
        s.box(1.9, 2.1, 2.2, k * 10.0, 8.0, -6, P.dhull);
        s.box(2.0, 0.25, 2.3, k * 10.0, 10.1, -6, P.plate);
        if (far) continue;
        s.surf('paint');
        s.box(1.0, 0.7, 0.12, k * 10.0, 8.7, -4.85, P.navy);
        s.surf('metal');
        s.add(new TorusGeometry(0.8, 0.12, 3, 10), P.plate, k * 7.2, 9.05, -6, 0, Math.PI / 2, 0);
      }
      // the sight hoods at the front corners, glazed
      for (const k of [-1, 1]) {
        const z = 3.4,
          y = roofY(z) + 0.1;
        s.box(1.5, 1.2, 1.8, k * 5.0, y, z, P.dhull);
        s.box(1.7, 0.2, 2.0, k * 5.0, y + 1.2, z, P.plate);
        if (far) continue;
        s.surf('paint');
        s.box(1.1, 0.4, 0.1, k * 5.0, y + 0.55, z + 0.92, P.navy);
        s.surf('metal');
      }
      // the cupolas and their periscopes
      for (const x of [-4.2, 4.2]) {
        s.cyl(1.1, 1.2, 1.0, x, roofY(-0.5) - 0.1, -0.5, P.dhull, far ? 6 : 10);
        s.add(new SphereGeometry(1.05, far ? 6 : 10, far ? 2 : 3, 0, Math.PI * 2, 0, Math.PI / 2), P.plate, x, roofY(-0.5) + 0.9, -0.5);
        if (!far) s.box(0.6, 0.35, 0.3, x, roofY(-0.5) + 1.35, 0.4, P.black);
      }
      // the hatches, the vent, the radiator over the bustle
      if (!far)
        for (const x of [-2.2, 2.2]) {
          const y = roofY(-8);
          s.cyl(0.72, 0.72, 0.22, x, y + 0.16, -8, P.plate, 10);
          s.box(0.3, 0.26, 0.5, x, y + 0.14, -8.85, P.black);
          s.box(0.7, 0.1, 0.1, x, y + 0.36, -7.6, P.black);
        }
      {
        const y = roofY(-3);
        s.box(2.2, 0.6, 1.6, 0, y + 0.12, -3, P.dhull);
        if (!far) for (let i = 0; i < 4; i++) s.box(2.3, 0.08, 0.14, 0, y + 0.7, -3.6 + i * 0.4, P.plate);
      }
      {
        const y = roofY(-10.2);
        s.box(9.6, 0.3, 1.5, 0, y + 0.1, -10.0, P.black);
        for (let i = 0; i < 9; i++) s.box(0.16, 0.75, 1.4, -4.4 + i * 1.1, y + 0.38, -10.0, P.plate);
        g.box(9.0, 0.06, 0.12, 0, y + 1.12, -10.0, [1.5, 0.3, 0.12]);
      }
      // the amber ports down each side, the lamps, the door and its rungs, the aerial
      for (const k of [-1, 1])
        for (const z of [-9.6, -5.1, -0.6, 1.1]) {
          const xs = 6.5 + ((z + 11) / 13.5) * 1.7 + 0.25,
            ys = 2.6 + (4 + ((z + 11) / 13.5) * 1.2) * 0.72;
          g.add(new BoxGeometry(0.08, 0.3, 0.9), L_AMBER, k * xs, ys, z, 0, -k * 0.125, 0);
        }
      for (const k of [-1, 1]) {
        if (far) break;
        s.box(0.32, 0.6, 0.6, k * 7.7, 4.2, 8.4, P.black);
        g.box(0.12, 0.4, 0.4, k * 7.9, 4.3, 8.4, k > 0 ? G.green : G.red);
      }
      s.box(2.0, 3.4, 0.36, 0, 2.7, -11.32, P.dhull);
      if (far) {
        s.surf(null);
        return;
      }
      gunhouseWork(s, g);
      s.box(0.12, 0.6, 0.12, 0.7, 4.3, -11.56, P.black);
      // (r15: the rungs up the rear plates as a `ladder` decal on their face (7 bars of 12 triangles each were 84): seven rungs at 0.6 m)
      s.decal('ladder', 0.9, 4.2, 2.9, 5.15, -11.22, { n: [0, 0, -1], rep: [1, 7], col: P.plate });
      s.cyl(0.12, 0.14, 6, -4.6, roofY(-7) - 0.1, -7, P.black, 5);
      g.ball(0.3, -4.6, roofY(-7) + 6.2, -7, G.red, 1, 1, 1, 4);
      s.surf(null);
    }
  };
  def('turret', (s, g) => turretB(s, g, false), { cast: true, far: (s) => turretB(s, NOGLOW(), true), cell: 900 });
  // A SECONDARY GUN in its casemate on the hull (+Y outward; it fires out along +Y, Z along the ship). The barbette ring, bolted,
  // its roller ring; the gunhouse an eight-sided armoured cupola under its plates, the seams dark; on its crown the two guns,
  // each through its own mantlet, with the recoil cylinders beside it, its jacket and bands, the charging coils faint amber
  // near the muzzle and the brake; the sight hood beside them, glazed; a hatch on its back; the radiator grille, hot along
  // its top; two amber ports, and the lamp. (It was a half ball with two tubes standing out of it.)
  // (FAR, from 120 m: the same builder: the ring, the cupola unplated, the mantlets, the barrels in fewer sides, the hood.)
  const casemateB = (s, g, far) => {
    s.surf('metal');
    s.cyl(4.8, 5.6, 1.6, 0, 0, 0, P.dhull, far ? 8 : 12);
    if (!far) {
      s.add(new TorusGeometry(4.8, 0.25, 4, 14), P.plate, 0, 1.6, 0, Math.PI / 2, 0, 0);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        s.add(new BoxGeometry(0.26, 0.2, 0.26), P.black, Math.cos(a) * 5.2, 1.52, Math.sin(a) * 5.2, 0, -a, 0);
      }
    }
    // the cupola: lofted along Z through eight-sided sections, then stood up (its z becomes y)
    const oct = (r, h) => {
      const out = [];
      for (let i = 0; i < 8; i++) out.push([Math.cos((i + 0.5) * 0.7854) * r, Math.sin((i + 0.5) * 0.7854) * r]);
      return { pts: out, z: h };
    };
    const RINGS = [oct(4.3, 1.5), oct(4.1, 3.0), oct(3.1, 4.3)],
      stand = (geo) => geo.rotateX(-Math.PI / 2);
    s.add(stand(loft(RINGS)), far ? P.hull : P.dhull);
    if (!far)
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 2; j++) {
          // (a plate on each face of each tier: corners from the rings, turned as the cupola is: x, y, z -> x, z, -y)
          const A0 = RINGS[j],
            A1 = RINGS[j + 1],
            q = (R, k) => [R.pts[k % 8][0], R.z, -R.pts[k % 8][1]],
            a = q(A0, i),
            b = q(A0, i + 1),
            c = q(A1, i + 1),
            d = q(A1, i),
            mx = (a[0] + b[0] + c[0] + d[0]) / 4,
            my = (a[1] + b[1] + c[1] + d[1]) / 4 - 2.6,
            mz = (a[2] + b[2] + c[2] + d[2]) / 4,
            u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
            w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
            n0 = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]],
            l = Math.hypot(...n0),
            sg = n0[0] * mx + n0[1] * my + n0[2] * mz < 0 ? -1 : 1;
          plates(
            s,
            P.hull,
            a,
            b,
            c,
            d,
            n0.map((v) => (v / l) * sg),
            1,
            1,
            0.18,
            0.07,
          );
        }
    // the guns
    for (const x of [-1.2, 1.2]) {
      s.add(new CylinderGeometry(0.95, 0.95, 1.6, far ? 6 : 10), P.plate, x, 4.4, 0.3, 0, 0, Math.PI / 2);
      barrel(s, [x, 4.6, 0.3], [x, 16.4, 0.3], 0.5, far ? 5 : 8, far);
      if (far) continue;
      for (const k of [-1, 1]) {
        tube(s, P.plate, [x + k * 0.55, 4.6, 0.85], [x + k * 0.55, 8.2, 0.85], 0.17, 5);
        tube(s, P.black, [x + k * 0.55, 8.2, 0.85], [x + k * 0.55, 8.7, 0.85], 0.12, 5);
      }
      s.box(1.4, 0.4, 0.9, x, 8.5, 0.62, P.dhull);
      for (const y of [12.4, 13.4]) g.add(new TorusGeometry(0.52, 0.04, 3, 10), [0.9, 0.42, 0.1], x, y, 0.3, Math.PI / 2, 0, 0);
    }
    // the sight hood, the hatch, the radiator, the ports, the lamp
    s.box(1.3, 1.1, 1.3, 2.4, 4.1, -1.3, P.dhull);
    s.box(1.45, 0.16, 1.45, 2.4, 5.2, -1.3, P.plate);
    if (!far) {
      s.surf('paint');
      s.box(0.9, 0.36, 0.08, 2.4, 4.6, -0.62, P.navy);
      s.surf('metal');
      s.cyl(0.6, 0.6, 0.18, -1.6, 4.2, -1.9, P.plate, 8);
      s.box(0.26, 0.22, 0.4, -1.6, 4.25, -2.6, P.black);
      s.box(2.6, 0.24, 1.0, 0, 4.2, -2.4 + 0.1, P.black);
      for (let i = 0; i < 6; i++) s.box(0.12, 0.6, 0.9, -1.1 + i * 0.44, 4.36, -2.3, P.plate);
      g.box(2.4, 0.05, 0.1, 0, 4.94, -2.3, [1.4, 0.3, 0.12]);
      for (const a of [Math.PI / 2, -Math.PI / 2])
        // (on the face of a lower plate)
        g.add(new BoxGeometry(0.7, 0.26, 0.08), L_AMBER, Math.cos(a) * 4.03, 2.6, -Math.sin(a) * 4.03, 0, a + Math.PI / 2, 0);
    }
    g.box(0.4, 0.4, 0.4, 3.4, 2.4, 2.6, G.red);
    s.surf(null);
  };
  def('casemate', (s, g) => casemateB(s, g, false), { cast: true, far: (s) => casemateB(s, NOGLOW(), true), cell: 900 });
  // A ROW OF PORTS AND A HATCH, on the hull: +Y is outward, Z runs along the ship. An armour strip, its edges chamfered, bolted;
  // in it the ports, each an eight-sided armoured boss with its glass set in it and lit within; the hatch in its frame, the door
  // recessed in it with its hinges and handle, hazard bands either side and the lamp over it; a handrail along the row on its posts.
  // (FAR: the same builder: the strip, the bosses and their glass in five sides, the hatch frame and door. Left out: hinges,
  //  handle, hazard bands, lamp housing, rail.)
  const portsB = (s, g, far) => {
    s.surf('metal');
    s.add(
      loft(
        [-10.6, 10.6].map((z) => ({
          pts: [
            [-0.8, -0.24],
            [0.8, -0.24],
            [0.8, 0.0],
            [0.62, 0.16],
            [-0.62, 0.16],
            [-0.8, 0.0],
          ],
          z,
        })),
      ),
      P.dhull,
    );
    const n = far ? 5 : 6;
    for (let i = 0; i < 9; i++) {
      if (i % 4 === 3) continue;
      const z = -9.6 + i * 2.4;
      s.add(new CylinderGeometry(0.62, 0.74, 0.3, n), P.hull, 0, 0.22, z, 0, Math.PI / n, 0);
      g.add(new CircleGeometry(0.44, n), i % 5 ? G.amber : G.white, 0, 0.385, z, -Math.PI / 2, 0, Math.PI / n);
    }
    // the hatch: its frame, the door set back in it, its hinges and handle, the hazard bands, the lamp over it
    s.box(3.4, 0.42, 5, 3.6, -0.12, 4, P.dhull);
    s.box(2.8, 0.2, 4.2, 3.6, 0.2, 4, P.plate);
    if (!far) {
      // (r14, JOB 1: the hinges and the handle were two cylinders and two boxes, 72 triangles; now the `hatch` decal on the door's
      //  top: its seam, two hinges along the inboard edge, the pressed panel, the handle outboard with its shadow)
      s.decal('hatch', 2.8, 4.2, 3.6, 0.4, 4, { n: [0, 1, 0], up: [0, 0, -1], col: P.plate });
      s.surf('paint');
      for (const e of [-1, 1])
        for (let j = 0; j < 4; j++) {
          // (r14, JOB 1: the hazard band's stripes are paint: their top face at the height the 6 cm boxes' tops were, 2 triangles for 12)
          const q = new PlaneGeometry(0.28, 0.9);
          q.rotateX(-Math.PI / 2);
          s.add(q, j % 2 ? P.black : P.yellow, 3.6 - 1.2 + j * 0.8, 0.34, 4 + e * 2.35, 0, 0.6, 0);
        }
      s.surf('metal');
      s.box(0.6, 0.2, 0.5, 5.6, 0.0, 4, P.dhull);
      g.box(0.4, 0.08, 0.3, 5.6, 0.2, 4, G.red);
      for (const z of [-10, -5, 0, 5, 10]) s.box(0.14, 0.8, 0.14, -1.6, 0, z, P.plate);
      s.box(0.14, 0.14, 20.2, -1.6, 0.8, 0, P.plate);
    }
    s.surf(null);
  };
  def('ports', (s, g) => portsB(s, g, false), { far: (s) => portsB(s, NOGLOW(), true) });
  def(
    'radar',
    (s, g) => {
      // A SEARCH RADAR on its pedestal, turning. A flanged foot bolted down, the column, the bearing it turns on, a yoke,
      // and between the yoke's arms the hub on its trunnion; on the hub the dish, its hollow face turned up and out to
      // the feed held at its focus on three struts, its back stiffened with ribs and a ring, a rim round its edge, and a
      // red lamp on its top.
      s.surf('metal');
      s.cyl(1.35, 1.35, 0.25, 0, 0, 0, P.dhull, 12);
      for (let i = 0; i < 8; i++) s.cyl(0.09, 0.09, 0.14, Math.cos(i * 0.785) * 1.25, 0.25, Math.sin(i * 0.785) * 1.25, P.black, 5);
      s.cyl(0.9, 1.15, 0.9, 0, 0.25, 0, P.hull, 10);
      s.cyl(0.5, 0.8, 5.9, 0, 1.1, 0, P.dhull, 8);
      s.cyl(0.95, 0.95, 0.5, 0, 6.8, 0, P.hull, 10);
      s.box(1.2, 0.6, 0.3, 0, 3.2, 0.62, P.plate); // the junction box on the column
      s.box(3.4, 0.6, 1.3, 0, 7.2, 0, P.dhull);
      for (const k of [-1, 1]) s.box(0.5, 3.0, 1.1, k * 1.4, 7.6, 0, P.hull);
      const el = 0.35,
        A = [0, 9.6, 0],
        d = [0, Math.sin(el), Math.cos(el)];
      s.add(new CylinderGeometry(0.36, 0.36, 3.6, 8), P.black, A[0], A[1], A[2], 0, 0, Math.PI / 2);
      s.add(new BoxGeometry(2.2, 1.8, 1.8), P.dhull, A[0], A[1], A[2], -el, 0, 0);
      // the dish, built with its back to +y and its rim on y = 0, then turned to face along d
      const D = new Geo(),
        R = 5,
        H = 2;
      D.surf('metal');
      D.add(new SphereGeometry(R, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2), P.plate, 0, 0, 0, 0, 0, 0, 1, H / R, 1);
      D.surf('paint'); // (the reflector's face is painted: smooth)
      D.add(inside(new SphereGeometry(R - 0.06, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2)), P.cream, 0, 0, 0, 0, 0, 0, 1, (H - 0.12) / (R - 0.06), 1);
      D.surf('metal');
      D.add(new TorusGeometry(R, 0.2, 5, 24), P.dhull, 0, 0, 0, Math.PI / 2, 0, 0);
      const on = (rho, a, out = 0) => {
        // (a point on the back of the dish, carried `out` off it along its normal)
        const y = (H / R) * Math.sqrt(Math.max(0, R * R - rho * rho)),
          nx = rho / (R * R),
          ny = y / (H * H),
          l = Math.hypot(nx, ny);
        return [Math.cos(a) * (rho + (out * nx) / l), y + (out * ny) / l, Math.sin(a) * (rho + (out * nx) / l)];
      };
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.26,
          st = [0.9, 2.2, 3.2, 4.0, 4.5, 4.82, 5.0];
        for (let j = 0; j < st.length - 1; j++) rod(D, P.dhull, on(st[j], a, 0.12), on(st[j + 1], a, 0.12), 0.26);
      }
      D.add(new TorusGeometry(3.2, 0.13, 4, 12), P.dhull, 0, (H / R) * Math.sqrt(R * R - 3.2 * 3.2) + 0.1, 0, Math.PI / 2, 0, 0);
      D.cyl(1.0, 1.0, 0.5, 0, H - 0.1, 0, P.hull, 8);
      // the feed at the focus, on three struts from the rim
      const F = [0, -1.2, 0];
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094 + 1.571;
        rod(D, P.dhull, [Math.cos(a) * 4.85, -0.05, Math.sin(a) * 4.85], [Math.cos(a) * 0.3, F[1] - 0.1, Math.sin(a) * 0.3], 0.14);
      }
      D.cyl(0.5, 0.32, 0.9, F[0], F[1] - 0.6, F[2], P.black, 6);
      D.cyl(0.36, 0.36, 0.2, F[0], F[1] - 0.8, F[2], P.dhull, 6);
      const C = [A[0] + d[0] * (0.9 + H - 0.05), A[1] + d[1] * (0.9 + H - 0.05), A[2] + d[2] * (0.9 + H - 0.05)];
      s.add(D.build(), [1, 1, 1], C[0], C[1], C[2], -(Math.PI / 2 + el), 0, 0);
      // the lamp, at the top of the rim
      g.ball(0.26, 0, C[1] + R * Math.cos(el) + 0.25, C[2] - R * Math.sin(el), G.red, 1, 1, 1, 5);
      s.surf(null);
    },
    {
      anim: 'yaw:1.1',
      lod: false, // (no far version: no batch of it is ever heavy enough for the engine to draw one (Scatter.buildSteps), and a far one that is never drawn only drifts from the near one)
    },
  );
  def(
    'bridge',
    (s, g) => {
      // the admiral's tower
      s.box(22, 16, 30, 0, 0, 0, P.hull);
      s.box(16, 14, 20, 0, 16, 2, P.plate);
      s.box(20, 6, 14, 0, 30, 6, P.hull);
      s.box(12, 8, 10, 0, 36, 4, P.dhull);
      g.box(18, 2, 0.3, 0, 32, 13.06, G.amber);
      g.box(0.3, 2, 10, 10.06, 32, 6, G.amber);
      g.box(0.3, 2, 10, -10.06, 32, 6, G.amber);
      for (let y = 4; y < 28; y += 5) g.box(12, 0.9, 0.3, 0, y, y < 16 ? 15.06 : 12.06, G.amber);
      s.cyl(0.5, 0.9, 30, 0, 44, 2, P.dhull, 6);
      for (const y of [54, 62, 70]) s.beam(10 - (y - 54) * 0.3, 0.4, 0.4, 0, y, 2, P.dhull);
      g.ball(0.8, 0, 74.6, 2, G.red, 1, 1, 1, 6);
      s.cyl(4, 5, 16, 0, 16, -11, P.dhull, 9);
      s.cyl(4.4, 4.4, 2, 0, 32, -11, P.black, 9);
    },
    { cast: true },
  );
  def(
    'engine',
    (s, g) => {
      // one main drive: bell towards −Z, its throat alight. (Its fire was two glowing cones: no fire is drawn as cones. What
      // comes out of a drive is drawn by render/Plume.js, as Dreadnought's own engine says.)
      s.cyl(11, 15, 22, 0, 0, -11, P.dhull, 12, Math.PI / 2);
      s.torus(15, 1.4, 0, 0, -22, P.black, 0, 0, 6.283, 14);
      g.cyl(13, 13, 1, 0, 0, -21, G.engine, 12, Math.PI / 2);
    },
    { glowAnim: 'flicker' },
  );
  // ── the carrier: deck at y = 0, bow towards +Z, the start line at the origin ──
  def(
    'carrier',
    (s, g) => {
      s.box(80, 30, 700, 0, -30, 110, P.hull);
      s.box(84, 2.4, 704, 0, -2.4, 110, P.deck);
      s.box(60, 26, 660, 0, -52, 110, P.dhull);
      s.box(86, 5, 708, 0, -13, 110, P.red);
      {
        // her bow: turned an eighth about its own axis FIRST, so that its sides are square to the deck, then stretched, then laid
        // along the ship (it was turned and stretched in one call: stretched across its own diagonals, a skewed rhombus)
        const bow = new ConeGeometry(42, 90, 4);
        bow.rotateY(Math.PI / 4);
        bow.scale(1.34, 1, 0.5);
        bow.rotateX(Math.PI / 2);
        s.add(bow, P.hull, 0, -17, 505);
      }
      for (const k of [-1, 1]) {
        for (let z = -220; z < 450; z += 12) g.box(0.9, 0.2, 5, k * 13, 0.12, z, G.white);
        g.box(0.6, 0.2, 700, k * 40, 0.12, 110, G.amber);
        for (let z = -200; z < 440; z += 46) {
          g.box(0.2, 3, 16, k * 42.1, -9, z, G.amber);
          g.box(0.2, 1.6, 9, k * 43.1, -20, z + 20, G.white);
        }
      }
      for (let z = 300; z < 450; z += 7) g.box(12, 0.2, 1.2, 0, 0.1, z, z % 14 ? G.amber : G.red); // the catapult track
      s.box(18, 44, 60, 52, 0, -150, P.plate);
      s.box(22, 8, 40, 54, 44, -146, P.hull);
      g.box(0.3, 3, 34, 42.9, 46, -146, G.amber);
      g.box(20, 3, 0.3, 54, 46, -125.9, G.amber);
      for (let y = 8; y < 40; y += 8) g.box(0.3, 1.2, 50, 42.9, y, -150, G.amber);
      s.cyl(0.8, 1.4, 40, 56, 52, -160, P.dhull, 6);
      g.ball(1, 56, 92.6, -160, G.red, 1, 1, 1, 6);
      for (const x of [-22, 0, 22]) {
        s.cyl(9, 12, 18, x, -30, -249, P.dhull, 10, Math.PI / 2);
        g.cyl(10, 10, 1, x, -30, -258.6, G.engine, 10, Math.PI / 2);
      }
      s.cyl(7, 3, 8, 0, -4, -236, P.dhull, 10);
      g.cyl(5.4, 5.4, 1, 0, 4.2, -236, G.green, 10); // the tractor emitter
    },
    { cast: true },
  );
  const rod3 = (s, col, a, b, w) => {
    const v = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      L = v.length(),
      geo = new CylinderGeometry(w * 0.58, w * 0.58, L, 3, 1, true);
    geo.translate(0, L / 2, 0);
    geo.applyQuaternion(new Quaternion().setFromUnitVectors(UP, v.normalize()));
    geo.translate(a[0], a[1], a[2]);
    s.add(geo, col, 0, 0, 0);
  };
  // A CYLINDER ALONG Z, from z0 to z1 (radius r0 at z0, r1 at z1), closed
  const zc = (s, col, x, y, z0, z1, r0, r1, n) => {
    const geo = new CylinderGeometry(r1, r0, Math.abs(z1 - z0), n);
    geo.rotateX((Math.PI / 2) * Math.sign(z1 - z0));
    s.add(geo, col, x, y, (z0 + z1) / 2);
  };
  // A CLUSTER OF ATTITUDE JETS on a block: three nozzles out of its faces, along `out` (x), up and down
  const rcsQuad = (s, x, y, z, k) => {
    s.box(0.34, 0.34, 0.4, x, y - 0.17, z, P.dhull);
    s.add(new CylinderGeometry(0.05, 0.085, 0.16, 6), P.black, x + k * 0.24, y, z, 0, 0, (k * Math.PI) / 2);
    s.add(new CylinderGeometry(0.05, 0.085, 0.16, 6), P.black, x, y + 0.24, z);
    s.add(new CylinderGeometry(0.085, 0.05, 0.16, 6), P.black, x, y - 0.24, z);
  };
  // THE FLEET'S INTERCEPTOR (`fighter`, `fighterfly`): world/Interceptor.js in the fleet's colours, nose to +z as these were.
  // (The lifting body of round 8 is in attic/fighter-r8.js.)
  const fighterB = (s, g, far, gear = true) => interceptor(s, g, { far, gear, pal: 'fleet', flip: true });
  def('fighter', (s, g) => fighterB(s, g, false), { far: (s) => fighterB(s, NOGLOW(), true) });
  // HER STERN PLATE'S WORK (the flagship's: `_ship` closes her stern with a plate across her section and lays this on it; X across,
  // Y up, the plate at z = 0 looking to -Z, her axis at the origin). The plate was bare once it was closed (12 December). On it:
  // a rim of armour right round its edge; seams down its outer bays and across its top, clear of the six drive shrouds (at
  // (+-30, -14), (0, -6), (+-30, -48), (0, -40), 14.5 m out with their fins); her number in the fleet's figures each side over
  // the outer drives (seven, four: the carrier's figures, scenery/Dreadnought.js); a row of amber ports under her deck edge;
  // her stern lights, red to port and green to starboard, and the white light at the top; a hatch in each outer bay.
  const STERN_FIG = [
    [
      [0.3, 0, 0.3, 1],
      [0.05, 0.65, 0.55, 0.85],
      [0.05, 0.35, 0.55, 0.55],
      [0.05, 0.05, 0.55, 0.25],
    ],
    [
      [0.3, 0, 0.3, 1],
      [0.05, 0.85, 0.55, 0.65],
      [0.05, 0.55, 0.55, 0.35],
    ],
  ];
  def(
    'sternwork',
    (s, g) => {
      const hw = 54,
        top = 23.4,
        bot = -65,
        pe = 2 / 5.5,
        edge = (a) => {
          const c = Math.cos(a),
            n = Math.sin(a);
          return [Math.sign(c) * Math.pow(Math.abs(c), pe) * hw, n > 0 ? Math.pow(n, pe) * top : -Math.pow(-n, pe) * -bot];
        };
      s.surf('metal');
      // the rim: 48 lengths of armour following the edge of her section, a metre and a half in from it
      for (let k = 0; k < 48; k++) {
        const [x0, y0] = edge((k / 48) * Math.PI * 2),
          [x1, y1] = edge(((k + 1) / 48) * Math.PI * 2),
          mx = (x0 + x1) / 2,
          my = (y0 + y1) / 2,
          L = Math.hypot(x1 - x0, y1 - y0) + 0.6,
          inx = -mx / Math.hypot(mx, my - (top + bot) / 2 + 1e-6),
          iny = -(my - (top + bot) / 2) / Math.hypot(mx, my - (top + bot) / 2 + 1e-6);
        s.add(new BoxGeometry(L, 2.2, 1.2), P.plate, mx + inx * 1.3, my + iny * 1.3, -0.45, 0, 0, Math.atan2(y1 - y0, x1 - x0));
      }
      // seams: across her top over the drives, and down each outer bay
      s.box(96, 0.5, 0.5, 0, 16, -0.15, P.dhull);
      for (const k of [-1, 1]) {
        s.box(0.5, 70, 0.5, k * 47.2, -56, -0.15, P.dhull);
        // the hatch in the outer bay: frame, door, wheel, lamp
        s.box(4.2, 6.2, 0.5, k * 49.5, -26, -0.2, P.dhull);
        s.box(3.4, 5.4, 0.4, k * 49.5, -25.6, -0.45, P.hull);
        s.add(new TorusGeometry(0.7, 0.12, 4, 10), P.black, k * 49.5, -22.9, -0.7);
        g.box(0.6, 0.4, 0.3, k * 49.5, -19.3, -0.3, G.amber);
      }
      // her number, painted over the outer drives
      s.surf('paint');
      for (const k of [-1, 1])
        STERN_FIG.forEach((F, i) => {
          const h = 11,
            cx = k * (i ? 24.5 : 35.5),
            y0 = 3.6;
          for (const [a0, b0, a1, b1] of F) {
            const dx = -(a1 - a0) * h, // (seen from astern, looking forward along +Z, the figure's right is -X)
              dy = (b1 - b0) * h;
            s.add(
              new BoxGeometry(Math.hypot(dx, dy) + h * 0.11, h * 0.11, 0.3),
              P.cream,
              cx - ((a0 + a1) / 2 - 0.3) * h,
              y0 + ((b0 + b1) / 2) * h,
              -0.1,
              0,
              0,
              Math.atan2(dy, dx),
            );
          }
        });
      s.surf('metal');
      // the ports under her deck edge, her stern lights
      for (let x = -38; x <= 38; x += 4) {
        if (Math.abs(x) < 3) continue;
        s.box(1.6, 1.1, 0.4, x, 18.4, -0.15, P.black);
        g.box(1.1, 0.6, 0.3, x, 18.65, -0.3, x % 8 ? G.amber : [2.6, 2.4, 2.0]);
      }
      for (const k of [-1, 1]) {
        s.box(1.6, 1.6, 1.0, k * 49.5, 14, -0.4, P.dhull);
        g.ball(0.7, k * 49.5, 14.8, -1.0, k < 0 ? G.red : [0.4, 3.2, 0.9], 1, 1, 1, 6);
      }
      s.box(1.6, 1.6, 1.0, 0, 18.8, -0.4, P.dhull);
      g.ball(0.7, 0, 19.6, -1.0, [3.2, 3.2, 3.4], 1, 1, 1, 6);
      // (r11: between the drives the plate was still bare and flat from astern. Wherever a 4 m square of it is clear of every
      //  shroud (14.6 m round, and a margin), of the rim, the figures, the hatches and the ports, it carries a plate of armour
      //  laid on it, 3.6 m square, standing 0.33 proud, in two shades; one in five of them a louvred vent (three slats, their
      //  housing dark), and one in seven a small amber working lamp at its corner.)
      const drives = [
        [-30, -14],
        [30, -14],
        [0, -6],
        [-30, -48],
        [30, -48],
        [0, -40],
      ];
      const inside = (x, y) => {
        // (inside the section by m metres: the edge at that height)
        const yy = y > 0 ? y / top : y / -bot;
        if (Math.abs(yy) >= 1) return -1;
        const sn = Math.pow(Math.abs(yy), 1 / pe),
          c = Math.sqrt(Math.max(0, 1 - sn * sn));
        return Math.pow(c, pe) * hw - Math.abs(x);
      };
      for (let x = -52; x <= 52; x += 4)
        for (let y = -62; y <= 16; y += 4) {
          if (inside(x, y) < 6 || inside(x, y - 3) < 6 || inside(x, y + 3) < 6) continue;
          if (drives.some(([dx, dy]) => Math.hypot(x - dx, y - dy) < 17.6)) continue;
          if (y > 13 || (Math.abs(x) > 16 && Math.abs(x) < 45 && y > 0) || (Math.abs(x) > 44 && y > -32 && y < -16) || Math.abs(Math.abs(x) - 47.2) < 2.3)
            continue;
          const h = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
          s.box(3.6, 3.6, 0.36, x, y - 1.8, -0.15, h < 0.5 ? P.dhull : P.plate);
          if (h < 0.2) {
            s.box(3.0, 2.6, 0.3, x, y - 1.3, -0.45, P.black);
            for (const q of [-0.8, 0, 0.8]) s.add(new BoxGeometry(2.8, 0.18, 0.5), P.dhull, x, y + q, -0.72, -0.5, 0, 0);
          } else if (h > 0.86) {
            s.box(0.5, 0.5, 0.4, x + 1.3, y + 0.8, -0.45, P.black);
            g.box(0.3, 0.3, 0.2, x + 1.3, y + 0.9, -0.7, G.amber);
          }
        }
      s.surf(null);
    },
    { lod: false }, // (one of it)
  );
  def('fighterfly', (s, g) => fighterB(s, g, false, false), { lod: false }); // (on patrol: its gear up)
  def('frigate', (s, g) => {
    // another ship of the fleet, a long way off: bow to +Z
    s.add(new Geo().ball(1, 0, 0, 0, P.hull, 26, 22, 170, 10, P.dhull).build(), [1, 1, 1], 0, 0, 0);
    s.box(30, 26, 80, 0, 10, -30, P.plate);
    s.box(16, 20, 30, 0, 36, -40, P.hull);
    s.box(56, 6, 60, 0, -6, -110, P.dhull);
    for (const x of [-16, 16]) {
      s.cyl(9, 12, 24, x, 0, -172, P.dhull, 9, Math.PI / 2);
      g.cyl(10, 10, 1, x, 0, -184.4, G.engine, 9, Math.PI / 2);
    }
    for (let z = -90; z < 110; z += 14) for (const k of [-1, 1]) g.box(0.4, 1.6, 7, k * 25.6 * Math.sqrt(Math.max(0.05, 1 - (z / 170) ** 2)), 4, z, G.amber);
    s.box(60, 3, 300, 0, -3, 0, P.red);
    for (const z of [40, 90]) {
      s.cyl(7, 8, 4, 0, 20, z, P.dhull, 8);
      s.cyl(1, 1, 30, 0, 24, z + 16, P.black, 6, Math.PI / 2);
    }
  });
  // ── on and around the rock ──
  def('belly', (s) => {
    s.rock(1, 0, 0, 0, P.drock, 1, 1, 1, 6, 2, 0.3, P.rock);
  });
  // THE ROCKS: smooth-shaded, lumped, ridged and cratered, coloured by what lies on them (Starfall.js `craterRock`: one way of
  // making a rock of space for both orbits). Each is one builder, near and far the same numbers: 180 faces near, 80 far, swapped
  // at six times its size (it was 80 flat facets, everywhere, at every distance).
  const boulderB = (s, detail) => {
    s.surf('rock');
    s.add(craterRock(5, { seed: 13, detail, sx: 1.2, sy: 0.8, sz: 1, craters: 4, big: 0.9, col: P.drock, col2: P.rock, rough: 0.38 }), [1, 1, 1], 0, 2, 0);
    s.surf(null);
  };
  def('boulder', (s) => boulderB(s, 2), { far: (s) => boulderB(s, 1), cell: 900 }); // (big squares: a draw each) (no shadow: three hundred of them adrift, and their shadows fall into open space: 55 thousand triangles a frame drawn into the shadow maps for nothing, the frame check of 12 December)
  const spacerockB = (s, detail) => {
    s.surf('rock');
    s.add(craterRock(6, { seed: 22, detail, sx: 1.3, sy: 0.8, sz: 1, craters: 7, big: 1.15, col: P.drock, col2: P.ochre, rough: 0.4 }), [1, 1, 1]);
    s.surf(null);
  };
  def('spacerock', (s) => spacerockB(s, 2), { anim: 'spin', far: (s) => spacerockB(s, 1), cell: 900 });
  // A MINING RIG. A derrick of four legs on a steel pad, laced on every face, with a platform at every lift; a ladder
  // up its face between two stiles; the crown at its head with the sheave the cable runs over, a floodlamp looking
  // down and the red lamp on top; the drill string down through its foot into the rock from the rotary table. Beside
  // it the plant: the engine house with its door, its louvres, a lit window and its stack; the drum the cable winds
  // on, between its cheeks; the pipe across to the derrick; and the hopper on its legs where the ore glows, fed by a chute.
  // (FAR, from 220-290 m: one builder with the near one. The derrick keeps every lacing rod (three-sided) and all four
  //  platforms (it was four bare legs and two), the crown and its cheeks, the drill string; the house its pale footing, roof
  //  and door; the stack, drum and cheeks, the cable, the pipe, the hopper on its legs and the chute. Left out: ladder,
  //  sheave, floodlamp, louvres, stack cap, the drum's axle.)
  const rigB = (s, g, far) => {
    s.surf('metal');
    const legs = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
    const kk = (y) => 2.4 - (y / 30) * 1.98,
      at = (i, y) => [legs[i][0] * kk(y), y, legs[i][1] * kk(y)],
      thin = (col, a, b, th) => (far ? rod3(s, col, a, b, th * 1.3) : rod(s, col, a, b, th));
    s.box(6.4, 0.6, 6.4, 0, -0.4, 0, P.dhull);
    for (let i = 0; i < 4; i++) {
      rod(s, P.yellow, at(i, 0), at(i, 29.6), 0.5);
      for (let y = 0; y < 24; y += 6) thin(P.yellow, at(i, y + 0.3), at((i + 1) % 4, y + 6), 0.22);
    }
    for (let y = 6; y < 28; y += 6) s.box(5.2 - y * 0.132, 0.3, 5.2 - y * 0.132, 0, y, 0, P.dhull);
    // the ladder, on the face towards +z, its stiles carried through each platform's edge
    const lz = (y) => kk(y) + 0.16;
    if (!far) {
      for (const x of [-0.36, 0.36]) rod(s, P.plate, [x, 0.2, lz(0.2)], [x, 27.4, lz(27.4)], 0.1);
      for (let y = 1.4; y < 27; y += 2.8) s.box(0.72, 0.08, 0.08, 0, y, lz(y), P.plate);
    }
    // the crown
    s.box(2.6, 1.0, 2.6, 0, 29.3, 0, P.dhull);
    for (const k of [-1, 1]) s.box(0.2, 1.4, 1.4, k * 0.55, 30.3, 0, P.yellow);
    if (!far) {
      s.add(new CylinderGeometry(0.6, 0.6, 0.5, 7), P.black, 0, 31.0, 0, 0, 0, Math.PI / 2);
      s.box(0.9, 0.6, 0.7, 1.0, 29.0, 1.0, P.black);
    }
    g.box(0.7, 0.08, 0.5, 1.0, 28.95, 1.0, [3.2, 3.0, 2.6]);
    if (far) rod3(s, P.black, [-1.0, 30.3, -1.0], [-1.0, 31.5, -1.0], 0.12);
    else s.cyl(0.06, 0.06, 1.2, -1.0, 30.3, -1.0, P.black, 4);
    g.ball(0.18, -1.0, 31.6, -1.0, G.red, 1, 1, 1, 4);
    // the drill string and the rotary table
    if (far) s.add(new CylinderGeometry(0.4, 0.4, 34, 6, 1, true), P.black, 0, 13, 0);
    else s.cyl(0.4, 0.4, 34, 0, -4, 0, P.black, 6);
    s.cyl(0.9, 1.1, 0.6, 0, -0.1, 0, P.plate, 6);
    // the engine house
    s.box(10.6, 1.8, 8.6, 8, -1.6, 0, P.hull); // (its footing, carried down into the rock)
    s.box(10, 3, 8, 8, 0, 0, P.dhull);
    s.box(10.4, 0.4, 8.4, 8, 3, 0, P.plate);
    // (r15: the door and the vent on the house's face as decals (a 10 cm black plate and three slats were 48 triangles))
    s.decal('hatch', 1.4, 2.2, 6.0, 1.1, 4.0, { col: P.black });
    s.decal('louvre', 2.4, 1.2, 10.2, 1.6, 4.0, { rep: [2, 1], col: P.plate });
    g.box(2.2, 0.5, 0.06, 8.6, 2.0, -4.02, G.amber);
    s.cyl(0.5, 0.6, 4.4, 11.4, 3.4, -2.4, P.black, 6);
    if (!far) s.cyl(0.7, 0.7, 0.3, 11.4, 7.5, -2.4, P.dhull, 6);
    // the drum, between its cheeks, and the cable up to the crown
    s.add(new CylinderGeometry(1.5, 1.5, 3, far ? 6 : 8), P.plate, 5.2, 4.9, 1.6, Math.PI / 2, 0, 0);
    for (const z of [-0.1, 3.3]) s.box(0.4, 2.0, 3.2, 5.2, 3.4, z, P.dhull, Math.PI / 2);
    if (!far) s.add(new CylinderGeometry(0.3, 0.3, 4.0, 6), P.black, 5.2, 4.9, 1.6, Math.PI / 2, 0, 0);
    thin(P.black, [5.2, 6.35, 1.6], [0.3, 30.4, 0.3], 0.1);
    rod(s, P.plate, [3.2, 1.5, -2.6], [0.6, 1.1, -0.5], 0.5);
    // the hopper on its legs, the chute that feeds it, and the ore in it
    s.add(new CylinderGeometry(2.2, 0.9, 2.4, 4), P.dhull, 14.8, 1.8, 0, 0, Math.PI / 4, 0);
    for (const [x, z] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      thin(P.black, [14.8 + x * 1.4, 0, z * 1.4], [14.8 + x * 1.0, 2.0, z * 1.0], 0.2);
    g.add(new ConeGeometry(1.4, 0.5, 4), G.ore, 14.8, 3.25, 0, 0, Math.PI / 4, 0);
    rod(s, P.plate, [12.6, 2.4, 0], [14.2, 3.15, 0], 0.5); // the chute that feeds it, out of the house
    s.surf(null);
  };
  // THE BOREHOLE'S SUPPORT RINGS (r12, DRE-G10: "red-and-white striped flat panels float inside the tube, some tilted across the
  // view"). They are the layout's pads up the walls and roof of the pipe (layouts/kit.js `pipePads`), drawn on the pipe's glass,
  // which is all but unseen: and the bore round it is 19-33 m across, so they hung in the air. The miners lined their bore: a
  // steel ring every 8 m at the pipe's own radius, in twelve bolted segments, four stringers along to the next ring, and a work
  // lamp on every ring's flanks. The pads now lie on the lining. In the frame of the pipe: X and Y across it (Y the road's
  // normal), Z along it; the ring's inner face at 13.4 m, just outside the pipe's 13.
  def(
    'borering',
    (s, g) => {
      s.surf('metal');
      const Rm = 13.65;
      for (let k = 0; k < 12; k++) {
        const a = ((k + 0.5) / 12) * Math.PI * 2,
          L = 2 * Rm * Math.sin(Math.PI / 12) + 0.3;
        s.add(
          new BoxGeometry(L, 0.55, 0.45),
          k % 2 ? P.dhull : P.hull,
          Math.cos(a) * Rm * Math.cos(Math.PI / 12),
          Math.sin(a) * Rm * Math.cos(Math.PI / 12),
          0,
          0,
          0,
          a + Math.PI / 2,
        );
        s.add(
          new BoxGeometry(0.16, 0.2, 0.62),
          P.black,
          Math.cos(a - Math.PI / 12) * (Rm + 0.24),
          Math.sin(a - Math.PI / 12) * (Rm + 0.24),
          0,
          0,
          0,
          a - Math.PI / 12,
        ); // (the bolted joint)
      }
      // (the four stringers that run from ring to ring are laid by `_mine`, each from this ring's cleat to the next ring's, so
      //  they follow the bore round its bends: drawn straight from each ring they stood out loose where it curved, r13 DRE-R3;
      //  here only the cleat each one is bolted to)
      for (let k = 0; k < 4; k++) {
        const a = ((k + 0.5) / 4) * Math.PI * 2;
        s.add(new BoxGeometry(0.5, 0.42, 0.7), P.black, Math.cos(a) * 13.95, Math.sin(a) * 13.95, 0, 0, 0, a);
      }
      for (const a of [0.5, Math.PI - 0.5]) {
        s.add(new BoxGeometry(0.4, 0.16, 0.4), P.dhull, Math.cos(a) * 13.3, Math.sin(a) * 13.3, 0, 0, 0, a + Math.PI / 2);
        g.add(new BoxGeometry(0.3, 0.06, 0.3), L_AMBER, Math.cos(a) * 13.2, Math.sin(a) * 13.2, 0, 0, 0, a + Math.PI / 2);
      }
      s.surf(null);
    },
    { lod: false },
  );
  def('rig', (s, g) => rigB(s, g, false), { cast: true, glowAnim: 'flicker', far: (s) => rigB(s, NOGLOW(), true) });
  def(
    'drum',
    (s) => {
      s.cyl(2.2, 2.2, 5, 0, 0, 0, P.yellow, 8, 0, Math.PI / 2);
      for (let i = 0; i < 4; i++) s.beam(5.2, 0.5, 0.5, 0, 0, 0, P.black, i * 0.785);
    },
    { anim: 'wheel:0' },
  );
  // (THE REVIEW OF 11 DECEMBER: the beacon was a pole with a ball on it, the radar a bowl on a stick, the fighter an egg on a
  //  board, the rig four sticks.)
  // A MARKER BEACON set up on the rock (tinted: the lamp). It was a pole on a tripod. Now: a six-sided ballast plinth on the
  // rock, three splayed legs out from it to pads bolted down into the stone; the equipment cabinet on the plinth with its door,
  // louvres and a status lamp, the cable from it up the mast in its tray; the mast a three-legged lattice, a zigzag of bracing
  // up each face and a ring plate every few metres; half way up a red obstruction lamp and the solar panel on its arm, framed,
  // tilted to the sun; at the top the lamp deck, the lens in its cage of three bars under a hood, and the lightning rod and
  // the aerial above. Its far version is the same numbers without the bolts, louvres and bracing (a ring plate where a
  // band of bracing was), so the swap keeps the shape.
  const beaconB = (s, g, far) => {
    s.surf('metal');
    // the plinth and its feet
    s.cyl(1.1, 1.3, 0.55, 0, -0.08, 0, P.dhull, 6);
    if (!far) s.cyl(0.95, 1.05, 0.12, 0, 0.47, 0, P.plate, 6);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + 0.5,
        c = Math.cos(a),
        n = Math.sin(a);
      rod(s, P.dhull, [c * 0.9, 0.3, n * 0.9], [c * 2.0, 0.06, n * 2.0], 0.22);
      s.box(0.7, 0.12, 0.5, c * 2.05, -0.04, n * 2.05, P.plate, -a);
    }
    // the cabinet on the plinth
    s.box(0.95, 1.25, 0.62, 0, 0.59, 0.62, P.plate);
    if (!far) s.box(0.99, 0.08, 0.66, 0, 1.84, 0.62, P.dhull);
    // (r15: the cabinet's door and its handle were a 4 cm plate and a stub; now a `hatch` decal on the cabinet's face: seam, hinges,
    //  pressed panel, handle; kept in the far version too)
    s.decal('hatch', 0.7, 1.0, 0, 1.2, 0.93, { col: P.hull });
    g.box(0.08, 0.08, 0.03, -0.26, 1.55, 0.99, [0.6, 3.0, 0.9]);
    // the mast: three legs, a lattice
    const R = 0.36,
      top = 9.0,
      L = [0, 1, 2].map((i) => [Math.cos(i * 2.094 + 1.571) * R, Math.sin(i * 2.094 + 1.571) * R]);
    for (const [x, z] of L) s.cyl(0.075, 0.075, top - 0.5, x, 0.5, z, P.dhull, far ? 3 : 4);
    for (let y = 0.6; y <= top + 0.01; y += 2.8) s.cyl(R + 0.14, R + 0.14, 0.1, 0, y, 0, P.plate, far ? 3 : 4);
    if (!far)
      for (let y = 0.7; y < top - 0.9; y += 1.4)
        for (let i = 0; i < 3; i++) {
          const A = L[i],
            B = L[(i + 1) % 3],
            up = Math.round(y / 1.4) % 2;
          rod(s, P.plate, [A[0] * 0.98, y + (up ? 0 : 1.35), A[1] * 0.98], [B[0] * 0.98, y + (up ? 1.35 : 0), B[1] * 0.98], 0.05);
        }
    // the cable tray up one leg
    if (!far) s.box(0.12, top - 2.2, 0.06, L[0][0] * 1.32, 1.85 + (top - 2.2) / 2 - 0.0, L[0][1] * 1.32, P.black);
    // the obstruction lamp half way up, and the solar panel on its arm
    s.box(0.3, 0.2, 0.3, 0, 5.15, -R / 2 - 0.14, P.dhull); // (on the face between two legs, a centimetre into it)
    g.ball(0.13, 0, 5.36, -R / 2 - 0.14, G.red, 1, 1, 1, 5);
    rod(s, P.plate, [0.17, 6.4, 0], [1.25, 6.4, 0], 0.12);
    if (!far) rod(s, P.plate, [0.17, 5.7, 0], [1.05, 6.35, 0], 0.08);
    s.add(new BoxGeometry(0.12, 1.25, 1.75), P.dhull, 1.33, 6.4, 0, 0, 0, -0.6);
    if (!far) s.add(new BoxGeometry(0.06, 1.13, 1.63), P.navy, 1.33 + Math.cos(0.6) * 0.07, 6.4 + Math.sin(0.6) * 0.07, 0, 0, 0, -0.6);
    // the lamp deck, the lens in its cage under the hood, the rod and the aerial
    s.cyl(0.62, 0.62, 0.16, 0, top, 0, P.dhull, far ? 5 : 6);
    if (!far) s.cyl(0.32, 0.4, 0.22, 0, top + 0.16, 0, P.plate, 6);
    for (let i = 0; i < 3 && !far; i++) {
      const a = i * 2.094 + 0.3;
      s.cyl(0.04, 0.04, 1.0, Math.cos(a) * 0.42, top + 0.16, Math.sin(a) * 0.42, P.dhull, 3);
    }
    g.ball(0.33, 0, top + 0.72, 0, [3.2, 2.6, 2.2], 1, 1.25, 1, far ? 5 : 7);
    s.cyl(0.5, 0.6, 0.14, 0, top + 1.16, 0, P.dhull, far ? 5 : 6);
    if (!far) s.cyl(0.18, 0.5, 0.18, 0, top + 1.3, 0, P.plate, 6);
    s.cyl(0.03, 0.03, 1.0, 0, top + 1.48, 0, P.black, 4);
    if (!far) s.cyl(0.015, 0.015, 1.4, 0.38, top + 0.16, -0.2, P.black, 3);
    s.surf(null);
  };
  def('beacon', (s, g) => beaconB(s, g, false), { glowAnim: 'flicker', tintGlow: true, far: (s) => beaconB(s, NOGLOW(), true) });
  def(
    'roadpod',
    (s, g) => {
      // what holds the road up where nothing else does: slung under the deck, thrusters down
      s.box(15, 1.6, 4, 0, -3.4, 0, P.dhull);
      for (const k of [-1, 1]) {
        s.cyl(1.5, 2, 3, k * 5.6, -6.6, 0, P.hull, 8);
        g.cyl(1.5, 1.5, 0.4, k * 5.6, -6.9, 0, G.engine, 8);
        g.cone(1.3, 7, k * 5.6, -14, 0, G.engine, 6);
      }
    },
    { glowAnim: 'throb' },
  );
  // A MARKER LAMP ON THE CRATER RIM'S BEDS (r13, DRE-H2): the wall over the banked road faces away from the sun for most of the
  // ride, and from the seat, fifteen metres under it, the driver sees only the faces of the beds: a black sheet. The rim
  // crews have bolted lamps, one every sixteen metres, to the face of the lowest bed, over the road's high edge, looking down at the road: a back plate on the rock
  // with its four bolts, a bracket arm, the housing with its hood and an amber lens, the cable down the face. They draw the
  // beds' line through the dark. Its back is on the rock at z = 0; it looks along +Z (at the road).
  def(
    'rimlamp',
    (s, g) => {
      s.surf('metal');
      s.box(0.62, 0.62, 0.08, 0, -0.31, 0.02, P.dhull);
      for (const [x, y] of [
        [-0.24, -0.07],
        [0.24, -0.07],
        [-0.24, -0.55],
        [0.24, -0.55],
      ])
        s.cyl(0.03, 0.03, 0.06, x, y, 0.07, P.plate, 5, Math.PI / 2);
      s.box(0.12, 0.12, 0.3, 0, -0.37, 0.2, P.plate);
      s.box(0.5, 0.3, 0.32, 0, -0.42, 0.46, P.dhull);
      s.box(0.58, 0.05, 0.42, 0, -0.24, 0.5, P.black);
      s.surf('paint');
      s.box(0.52, 0.06, 0.34, 0, -0.6, 0.46, P.yellow);
      s.surf(null);
      s.cyl(0.025, 0.025, 1.2, 0.2, -1.6, 0.04, P.black, 4);
      g.box(0.38, 0.17, 0.04, 0, -0.4, 0.63, L_AMBER);
    },
    { cell: 300 }, // (small: its far version, the same builder with the small parts left out, carries the lens)
  );
  // A FIELD RING OF THE TRACTOR BEAM, round the road every few metres down the Tractor Beam (`_beam`). (r13, DRE-R5: they were
  // two plain lit tori, "wide plain green rings", hanging in space with nothing to say what made them.) Now each is SIX
  // EMITTER DRONES holding station round the line of flight, and the field between them: each drone a short armoured body
  // with its lens turned in to the road in a bezel, a painted band, radiator fins along the beam, a domed back with two
  // station-keeping thrusters burning outward (what holds it up) and an amber nav lamp; the field is six arcs of green light
  // sprung from lens to lens, and a ring of graduation marks just inside it. The field throbs. Radius about 16 m.
  const beamringB = (s, g, far) => {
    const R = 17.4,
      FIELD = [0.3, 1.75, 0.62],
      DRIVE = [0.55, 1.1, 2.2],
      sg = far ? 6 : 10;
    for (let k = 0; k < 6; k++) {
      const a = (k + 0.5) * 1.0472,
        q = new Geo();
      // (built pointing out along +Y from the ring, then turned onto its place)
      q.surf('metal');
      q.add(new CylinderGeometry(0.78, 0.92, 2.4, sg), P.dhull, 0, 0, 0);
      q.add(new SphereGeometry(0.78, sg, far ? 2 : 3, 0, Math.PI * 2, 0, Math.PI / 2), P.hull, 0, 1.18, 0);
      if (!far) {
        q.add(new TorusGeometry(0.74, 0.13, 4, 12), P.black, 0, -1.24, 0, Math.PI / 2, 0, 0);
        q.surf('paint');
        q.add(new TorusGeometry(0.89, 0.07, 3, 12), P.red, 0, 0.3, 0, Math.PI / 2, 0, 0);
        q.surf('metal');
        for (const x of [-1, 1]) {
          q.add(new BoxGeometry(0.14, 1.7, 2.3), P.plate, x * 0.98, -0.05, 0);
          for (const z of [-0.7, 0, 0.7]) q.add(new BoxGeometry(0.2, 1.5, 0.08), P.black, x * 1.0, -0.05, z);
        }
        for (const x of [-0.38, 0.38]) {
          q.add(new CylinderGeometry(0.15, 0.26, 0.42, 8, 1, true), P.black, x, 1.86, 0);
          q.add(new CylinderGeometry(0.17, 0.17, 0.16, 8), P.plate, x, 1.6, 0);
        }
        q.add(new CylinderGeometry(0.03, 0.03, 0.9, 4), P.black, 0.3, 2.05, 0.35);
      } else q.add(new BoxGeometry(0.14, 1.7, 2.3), P.plate, 0, -0.05, 0, 0, 0, 0, 14, 1, 1);
      s.add(q.build(), [1, 1, 1], Math.cos(a) * R, Math.sin(a) * R, 0, 0, 0, a - Math.PI / 2);
      if (!g.add || far) continue;
      const w = new Geo();
      w.add(
        new CircleGeometry(0.6, 12),
        FIELD.map((v) => v * 1.3),
        0,
        -1.29,
        0,
        Math.PI / 2,
        0,
        0,
      );
      for (const x of [-0.38, 0.38]) w.add(new CircleGeometry(0.15, 8), DRIVE, x, 1.98, 0, -Math.PI / 2, 0, 0);
      w.add(new SphereGeometry(0.1, 5, 3), L_AMBER, 0, 1.98, 0.42);
      g.add(w.build(false), [1, 1, 1], Math.cos(a) * R, Math.sin(a) * R, 0, 0, 0, a - Math.PI / 2);
    }
    if (far) return;
    // the field: an arc from each lens to the next, and the graduation marks inside it
    const gap = 0.045;
    for (let k = 0; k < 6; k++) g.add(new TorusGeometry(15.95, 0.26, 5, 14, 1.0472 - 2 * gap), FIELD, 0, 0, 0, 0, 0, (k + 0.5) * 1.0472 + gap);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * 6.2832;
      if (i % 4 === 2) continue; // (where the drones stand)
      g.add(
        new BoxGeometry(0.14, i % 4 ? 0.5 : 1.0, 0.14),
        FIELD.map((v) => v * 0.7),
        Math.cos(a) * 15.1,
        Math.sin(a) * 15.1,
        0,
        0,
        0,
        a - Math.PI / 2,
      );
    }
  };
  def('beamring', (s, g) => beamringB(s, g, false), {
    glowAnim: 'throb',
    air: 'emitter drones holding station on their thrusters round the beam; the field between them is light',
    far: (s) => beamringB(s, NOGLOW(), true),
  });
  // ── race day ──
  def(
    'deckstand',
    (s, g) => {
      // A STAND ON THE CARRIER'S DECK. Eight rows stepping up and back (where the crowd sits), each with its kick strip; a
      // raked frame of plate each side under them; the back wall up to the roof, its frames standing out; the roof
      // cantilevered from the back wall on four girders, its plate laid on them, a fascia along its front with the light
      // strip, lamps under it; a rail along the front of the first row on its posts.
      s.surf('metal');
      // (each row: its block, its kick strip, a painted seat-back along its rear, the lit nosing along its front edge, two aisles
      //  marked down through the rows; the crowd stands in the middle of each row: `seats.deckstand`)
      for (let i = 0; i < 8; i++) {
        const z = -i * 2.2,
          top = (i + 1) * 1.2;
        s.box(44, 1.2, 2.2, 0, i * 1.2, z, i % 2 ? P.deck : P.plate);
        s.box(44, 0.3, 0.12, 0, i * 1.2 + 0.1, z + 1.12, P.black);
        s.surf('paint');
        s.box(43.4, 0.5, 0.26, 0, top, z - 0.92, i % 2 ? P.red : P.cream);
        s.surf('metal');
        g.box(44, 0.07, 0.06, 0, top - 0.14, z + 1.13, [1.6, 0.85, 0.25]);
        for (const x of [-11, 11]) s.box(1.2, 0.04, 2.2, x, top, z, P.black);
      }
      for (const k of [-1, 1]) {
        const tri = loft([
          {
            pts: [
              [-1.1, 0],
              [17.7, 0],
              [17.7, 9.6],
              [-1.1, 1.2],
            ],
            z: k * 22 - 0.3,
          },
          {
            pts: [
              [-1.1, 0],
              [17.7, 0],
              [17.7, 9.6],
              [-1.1, 1.2],
            ],
            z: k * 22 + 0.3,
          },
        ]);
        tri.rotateY(Math.PI / 2);
        s.add(tri, P.dhull);
      }
      s.surf('hull'); // (r14: the back wall's plate in courses, seams and fasteners: the texture, not plates)
      s.box(44.6, 19.4, 1.4, 0, 0, -18.4, P.navy);
      s.surf('metal');
      for (const x of [-21.5, -7, 7, 21.5]) {
        s.box(1.0, 19.6, 1.0, x, 0, -19.4, P.dhull);
        bar(s, P.dhull, [x, 19.6, -19.6], [x, 18.0, 2.4], 0.9, 1.6);
        bar(s, P.plate, [x, 19.4, -19.0], [x, 12.0, -18.9], 0.3, 0.3);
      }
      // THE ROOF (r12, DRE-G8 from the owner's graphics card: "one flat plain slab with no structure"). Its plate is laid in
      // standing-seam sheets, a seam every 2.2 m from back to front; under it four purlins across the girders carry it; along
      // its front a deep fascia with the fleet's red band and the light strip, a gutter on top of it; on the roof two vent
      // housings, louvred, and a mast with its lamp. On the back wall, three stiffening rails across.
      const ry = (z) => 20.25 + ((z + 19.8) * -1.6) / 22.6; // (the middle of the roof plate at z)
      bar(s, P.cream, [0, 20.25, -19.8], [0, 18.65, 2.8], 46.6, 0.4);
      for (let x = -22; x <= 22.01; x += 2.2) bar(s, P.plate, [x, 20.25 + 0.26, -19.8], [x, 18.65 + 0.26, 2.8], 0.14, 0.18);
      for (const z of [-15, -10, -5, 0]) s.box(44.6, 0.5, 0.35, 0, ry(z) - 0.2 - 0.47, z, P.dhull);
      s.box(46.6, 1.7, 0.5, 0, 17.0, 2.6, P.dhull);
      s.surf('paint');
      s.box(46.2, 0.45, 0.06, 0, 17.95, 2.88, P.red);
      s.surf('metal');
      s.box(46.6, 0.35, 0.7, 0, 18.62, 2.55, P.black); // (the gutter, along the top of the fascia)
      g.box(44, 0.3, 0.3, 0, 17.35, 2.9, G.amber);
      for (const x of [-12, 12]) {
        const z = -13,
          y = ry(z) + 0.15;
        s.box(4, 1.3, 3, x, y, z, P.dhull);
        for (let k = 0; k < 4; k++) s.box(3.6, 0.12, 0.1, x, y + 0.25 + k * 0.26, z + 1.53, P.black);
        s.box(4.3, 0.2, 3.3, x, y + 1.3, z, P.plate);
      }
      s.cyl(0.12, 0.16, 5, 0, ry(-16) + 0.1, -16, P.dhull, 5);
      g.ball(0.3, 0, ry(-16) + 5.3, -16, G.red, 1, 1, 1, 6);
      for (const y of [5, 10, 15]) s.box(44.6, 0.35, 0.3, 0, y, -19.22, P.dhull);
      // THE BACK (r14, DRE-H12: "one flat dark panel wall with thin lit edges", seen from s 9960 and the drone). Its plate in
      // courses (the hull surface on the face), each bay between the columns braced with crossed angle bars in two tiers, a
      // service stair in its cage up the right-hand end to a door at the top row, two doors at deck level with a lamp over
      // each, and a cable tray along the bottom rail.
      const bays = [-21.5, -7, 7, 21.5];
      for (let i = 0; i < 3; i++)
        for (const [y0, y1] of [
          [0.4, 9.6],
          [10.2, 19.2],
        ]) {
          const xa = bays[i] + 0.6,
            xb = bays[i + 1] - 0.6;
          bar(s, P.dhull, [xa, y0, -19.5], [xb, y1, -19.5], 0.32, 0.22);
          bar(s, P.dhull, [xa, y1, -19.56], [xb, y0, -19.56], 0.32, 0.22);
        }
      // the stair: four flights against the wall from the deck to a landing at the top row's door, its stringers and rail
      for (let f = 0; f < 4; f++) {
        const y0 = f * 4.4,
          y1 = y0 + 4.4,
          up = f % 2 ? -1 : 1,
          xa = 16.5 - up * 3.2,
          xb = 16.5 + up * 3.2;
        bar(s, P.plate, [xa, y0 + 0.15, -20.6], [xb, y1 + 0.15, -20.6], 0.18, 1.6);
        bar(s, P.dhull, [xa, y0 + 1.15, -21.4], [xb, y1 + 1.15, -21.4], 0.08, 0.08);
        s.box(2.2, 0.2, 1.8, xb + up * 1.1, y1, -20.6, P.plate);
      }
      for (const x of [12.2, 20.8]) s.box(0.18, 18.6, 0.18, x, 0, -21.5, P.dhull);
      s.box(1.2, 1.6, 0.1, 16.5, 17.65, -19.15, P.black);
      g.box(0.4, 0.14, 0.14, 16.5, 19.0, -19.17, G.amber);
      for (const x of [-14, 2]) {
        s.box(1.6, 2.1, 0.1, x, 0, -19.15, P.black);
        s.box(2.2, 0.25, 0.25, x, 2.1, -19.22, P.dhull);
        g.box(0.5, 0.15, 0.15, x, 2.75, -19.17, G.amber);
      }
      s.box(44, 0.3, 0.4, 0, 3.4, -19.6, P.black);
      for (let x = -18; x <= 18; x += 9) {
        s.box(2.2, 0.4, 1.6, x, 17.7, -6, P.dhull);
        g.box(1.8, 0.2, 1.2, x, 17.6, -6, [2.6, 2.5, 2.2]);
      }
      for (let x = -21; x <= 21; x += 6) s.box(0.12, 1.0, 0.12, x, 0, 1.4, P.plate);
      s.box(44, 0.12, 0.12, 0, 1.0, 1.4, P.plate);
      g.box(44, 0.3, 0.3, 0, 0.2, 1.3, G.red);
      s.surf(null);
    },
    { cast: true, lod: false }, // (no far version: no batch of it is ever heavy enough for the engine to draw one (Scatter.buildSteps), and a far one that is never drawn only drifts from the near one)
  );
  def(
    'launch',
    (s, g) => {
      // the admiral's barge, with the weekend crowd aboard
      s.add(new Geo().ball(1, 0, 0, 0, P.cream, 16, 4, 7, 9, P.red).build(), [1, 1, 1], 0, -3.6, -1);
      s.box(30, 1, 12, 0, -1, 0, P.deck);
      for (let i = 0; i < 4; i++) s.box(28, 1.1, 2, 0, i * 1.1, -1 - i * 2, i % 2 ? P.plate : P.navy);
      for (const x of [-12, 12]) {
        s.cyl(2, 2.6, 4, x, -6, -6, P.dhull, 8);
        g.cyl(1.8, 1.8, 0.4, x, -6.4, -6, G.engine, 8);
        g.cone(1.5, 6, x, -12.4, -6, G.engine, 6);
      }
      g.box(26, 0.3, 0.3, 0, -0.9, 5.9, G.amber);
    },
    { cast: true, glowAnim: 'throb' },
  );
  def(
    'gantry',
    (s, g) => {
      // THE START GATE (stretched across the road's width where it stands). Two legs of box section, each on its plinth,
      // with angle strips at its corners and bands of plate up it; a girder across the top, its flanges standing out, and the
      // red beam over it; between leg and girder a knee plate each side; the board of light on the girder's face, both sides;
      // the five starting lamps in their hood under it; on each leg's head the lamp, red to port, green to starboard.
      s.surf('metal');
      for (const k of [-1, 1]) {
        const x = k * 12.8;
        s.box(5, 2, 5, x, 0, 0, P.dhull);
        s.box(3, 18, 3, x, 0, 0, P.hull);
        for (const [a, b] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ])
          s.box(0.5, 16, 0.5, x + a * 1.45, 2, b * 1.45, P.plate);
        for (const y of [5, 8]) s.box(3.4, 0.4, 3.4, x, y, 0, P.dhull);
        s.add(
          loft([
            {
              pts: [
                [x - k * 1.5, 7.6],
                [x - k * 1.5, 10.8],
                [x - k * 4.8, 10.8],
              ],
              z: -0.3,
            },
            {
              pts: [
                [x - k * 1.5, 7.6],
                [x - k * 1.5, 10.8],
                [x - k * 4.8, 10.8],
              ],
              z: 0.3,
            },
          ]),
          P.dhull,
        );
        s.box(3.6, 0.8, 3.6, x, 18, 0, P.dhull);
        s.cyl(0.5, 0.6, 0.6, x, 18.8, 0, P.black, 8);
        g.ball(0.6, x, 19.8, 0, k > 0 ? G.green : G.red, 1, 1, 1, 6);
        g.box(0.4, 12, 0.3, x - k * 1.7, 2.5, 1.7, G.amber);
      }
      s.box(26, 3.4, 1.6, 0, 10.8, 0, P.dhull);
      for (const y of [10.8, 13.9]) s.box(26, 0.3, 2.2, 0, y, 0, P.plate);
      s.box(28, 0.7, 2.4, 0, 14.4, 0, P.red);
      for (let i = 0; i < 12; i++)
        for (let j = 0; j < 2; j++) if ((i + j) % 2) for (const z of [0.86, -0.86]) g.box(2.1, 1.3, 0.1, -11.5 + i * 2.09, 11.3 + j * 1.45, z, [2.8, 2.6, 2.2]);
      s.box(9.6, 1.4, 1.6, 0, 9.3, 0, P.dhull);
      for (let i = -2; i <= 2; i++) {
        s.add(new CylinderGeometry(0.55, 0.55, 1.8, 8), P.plate, i * 1.8, 9.9, 0, Math.PI / 2, 0, 0);
        for (const z of [-0.91, 0.91]) g.add(new CircleGeometry(0.44, 8), G.red, i * 1.8, 9.9, z, 0, z < 0 ? Math.PI : 0, 0);
      }
      s.surf(null);
    },
    { cast: true },
  );
  def('bolt', (s, g) => {
    g.add(new BoxGeometry(1.5, 1.5, 90), [3.4, 1.9, 0.5], 0, 0, 45);
    g.add(new BoxGeometry(0.6, 0.6, 96), [3.4, 3.2, 2.6], 0, 0, 48);
  });
  return K;
}

export class BroadsideScenery extends SceneryBase {
  constructor(gfx, track, sunDir, ctx) {
    super(gfx, track, sunDir, ctx);
    this.margin = 700;
    this.strictOcc = true;
    this.followArgs = [9, 3];
    this.fillers = FILLERS;
    this.seats = { deckstand: [8, 44, 1.2, 1.2, 0, -2.2], launch: [4, 28, 1.1, 1.1, -1, -2] };
    this.hoverProp = 'launch';
    this.crowdColors = [0xf2f2ee, 0xb8322a, 0x24344e, 0xc9a040, 0xe6e0d2, 0xff5a4a, 0x7c858f];
    this.crowdGain = 1.0;
    // (painted hulls, not bare metal: bare metal shows mostly the sky it reflects and only a glint of the sun, and with the sky's
    //  glow cut (16 December) the fleet went dark in full sun. The owner, 17 December: "deadnaught map is not even a night map
    //  the sun is right there shining on it". Measured on his card: 0.35 here and 0.6 on the shell, the battleship's side dark
    //  grey with the sun behind the camera; lowered, it takes the sun. Shade stays black: no light is added.)
    this.propLook = { roughness: 0.55, metalness: 0.05 };
  }
  makeProps() {
    return broadsideProps();
  }
  steps() {
    return [this._carrier, this._ship, this._guns, this._rock, this._mine, this._belt, this._beam, this._fleet];
  }

  // ── the carrier ───────────────────────────────────────────────────────
  *_carrier() {
    if (spent()) yield;

    const sc = this.sc.group('carrier'),
      f = this._gantry(),
      T = new Vector3(f.t.x, 0, f.t.z).normalize(),
      X = new Vector3().crossVectors(UP, T);
    if (spent()) yield;
    sc.addBasis('carrier', f.p.x, f.p.y - 1.6, f.p.z, X, UP, T, 1, 1, 1);
    if (spent()) yield;
    this.carrier = { p: f.p.clone(), T, X };
    if (spent()) yield;
    yield;
    const stands = [];
    for (let u = 8; u < 150; u += 26) {
      if (spent(SL[19])) yield;
      for (const side of [1, -1]) {
        if (spent()) yield;
        if (side < 0 && u > 34 && u < 90) continue;
        const fr = this.frame(u),
          x = fr.p.x + fr.r.x * side * (fr.hw + 9),
          z = fr.p.z + fr.r.z * side * (fr.hw + 9);
        const ry = Math.atan2(-fr.r.x * side, -fr.r.z * side);
        this._stand('deckstand', x, fr.p.y - 1.5, z, ry);
        stands.push({ x, z, ry });
      }
    }
    // (what a stand covers, rows and back wall: 44 m along the deck edge and 20 m in from its front. A parked fighter is never put
    //  inside one: the air group stood in the crowd's seats, the stills of 12 December found. Ten metres kept round each.)
    const inStand = (x, z) =>
      stands.some((q) => {
        const dx = x - q.x,
          dz = z - q.z,
          a = dx * Math.cos(q.ry) - dz * Math.sin(q.ry),
          b = dx * Math.sin(q.ry) + dz * Math.cos(q.ry);
        return Math.abs(a) < 22 + 10 && b < 1.5 + 10 && b > -19 - 10;
      });
    // the air group, parked down the port side; and three of them up
    if (spent()) yield;
    // (fourteen metres apart down the line: she spans ten metres across her wing pods now, and at nine metres the parked ones
    //  stood wing through wing)
    for (let i = 0; i < 17; i++) {
      if (spent(SL[0])) yield;
      const z = -210 + i * 14,
        x = -31 + (i % 2) * 4;
      if (z > -8 && z < 170) continue;
      if (inStand(f.p.x + X.x * x + T.x * z, f.p.z + X.z * x + T.z * z)) continue;
      sc.add('fighter', f.p.x + X.x * x + T.x * z, f.p.y - 1.5, f.p.z + X.z * x + T.z * z, Math.atan2(T.x, T.z) + 0.6, 1);
    }
    if (spent()) yield;
    for (let i = 0; i < 7; i++) {
      if (spent(SL[1])) yield;
      const z = 190 + i * 14;
      if (inStand(f.p.x + X.x * 30 + T.x * z, f.p.z + X.z * 30 + T.z * z)) continue;
      sc.add('fighter', f.p.x + X.x * 30 + T.x * z, f.p.y - 1.5, f.p.z + X.z * 30 + T.z * z, Math.atan2(T.x, T.z) - 0.6, 1);
    }
    if (spent()) yield;
    this.deckLights = [];
    for (let z = -60; z < 440; z += 8) {
      if (spent(SL[21])) yield;
      for (const k of [-1, 1]) {
        if (spent(SL[20])) yield;
        this.deckLights.push(Object.assign(new Vector3(f.p.x + X.x * k * 11 + T.x * z, f.p.y + 0.4, f.p.z + X.z * k * 11 + T.z * z), { w: z / 8 }));
      }
    }
    if (spent()) yield;
    yield;
  }

  // ── the battleship ────────────────────────────────────────────────────
  *_ship() {
    if (spent()) yield;

    const sc = this.sc.group('ship'),
      kh = this.feature('Keelhaul'),
      gd = this.feature('Gun Deck'),
      bow = this.feature('Bow Gun'),
      loop = this.feature('Conning Loop');
    if (spent()) yield;
    const k0 = this.frame(kh.u0),
      T = new Vector3(k0.t.x, 0, k0.t.z).normalize(),
      X = new Vector3().crossVectors(UP, T),
      R = 23.4;
    if (spent()) yield;
    const O = k0.p.clone().addScaledVector(UP, -26),
      along = (p) => (p.x - O.x) * T.x + (p.z - O.z) * T.z;
    if (spent()) yield;
    const sGun = along(this.frame(gd.u0).p),
      sKeel1 = along(this.frame(kh.u1).p),
      sLip = along(this.frame(bow.u0).p),
      sStern = sGun - 44;
    if (spent()) yield;
    const S = (this.ship = { O, T, X, R, along, sStern, sLip, sGun, sKeel1 });
    if (spent()) yield;
    // (the battleship's hull stays dark metal, 0.55: the owner, 17 December, "the deadnaught itself can stay a bit darker, it looked
    //  cool like that". The fleet's props, the fighters and the track's shell are painted: `propLook`)
    this.hullMat = this.gfx.register(new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.55, flatShading: true }));
    if (spent()) yield;
    yield;
    // The hull, lofted stern to stem: a slab-sided block under the gun deck, round where the road goes round it, a broad
    // forecastle for the loop and the bow gun, then the stem. Every section keeps its top at deck height.
    const wide = (s) => Math.max(1 - smoothstep((s - -40) / 70), smoothstep((s - sKeel1 + 40) / 70)) * (1 - smoothstep((s - sLip - 10) / 90) * 0.75);
    if (spent()) yield;
    const st = [];
    for (let s = sStern; s <= sLip + 110; s += 12) {
      if (spent(SL[22])) yield;
      st.push({ p: O.clone().addScaledVector(T, s), a: X, b: UP, s });
    }
    if (spent()) yield;
    const KN = 24,
      hs = (i, k) => {
        const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
        return v - Math.floor(v);
      };
    if (spent()) yield;
    const shipProf = (i, q) => {
      const w = wide(q.s),
        hw = lerp(R, 54, w),
        p = lerp(2, 5.5, w),
        deep = lerp(R, 34, w) * (1 + smoothstep((sStern + 90 - q.s) / 90) * 0.3),
        nose = 1 - smoothstep((q.s - sLip - 20) / 90) * 0.94,
        out = [];
      for (let k = 0; k < KN; k++) {
        const a = (k / KN) * 6.283,
          c = Math.cos(a),
          sn = Math.sin(a),
          e = 2 / p,
          x = Math.sign(c) * Math.pow(Math.abs(c), e) * hw * nose,
          y = sn > 0 ? Math.pow(sn, e) * R : -Math.pow(-sn, e) * (2 * deep - R);
        const top = sn > 0.86,
          stripe = Math.abs(sn + 0.2) < 0.09,
          sh = 0.72 + 0.4 * hs(Math.floor(i / 2), Math.floor(k / 2)),
          col = top
            ? [0.12 * sh, 0.13 * sh, 0.145 * sh]
            : stripe
              ? [0.62, 0.05, 0.035]
              : sn < -0.5
                ? [0.07 * sh, 0.08 * sh, 0.095 * sh]
                : [0.2 * sh, 0.225 * sh, 0.25 * sh];
        out.push([x, R - (R - y) * (0.2 + 0.8 * nose), ...col]);
      }
      return out;
    };
    const geo = this._loft(st, shipProf, { closed: true });
    if (spent()) yield;
    // HER STERN AND HER STEM, closed. (The float audit of 12 December found four of her six drives touching nothing: the loft
    //  had no ends, so her stern was an open mouth a hundred metres across, the drives hung inside it, and from astern you saw
    //  into her hull. Each end is now a plate across her section, in the dark of her plating, turned outward; her drives come
    //  out through the stern plate, four metres of each inside her.)
    {
      const pos = [],
        col = [],
        idx = [];
      for (const [j, out] of [
        [0, -1],
        [st.length - 1, 1],
      ]) {
        const q = st[j],
          ring = shipProf(j, q),
          base = pos.length / 3;
        let cx = 0,
          cy = 0;
        for (const r of ring) {
          cx += r[0] / ring.length;
          cy += r[1] / ring.length;
        }
        pos.push(q.p.x + X.x * cx + UP.x * cy, q.p.y + X.y * cx + UP.y * cy, q.p.z + X.z * cx + UP.z * cy);
        col.push(0.08, 0.09, 0.1);
        for (const r of ring) {
          pos.push(q.p.x + X.x * r[0] + UP.x * r[1], q.p.y + X.y * r[0] + UP.y * r[1], q.p.z + X.z * r[0] + UP.z * r[1]);
          col.push(0.1, 0.11, 0.125);
        }
        // (wound so that the face looks out along -T at the stern and +T at the stem)
        for (let k = 0; k < ring.length; k++) {
          const a = base + 1 + k,
            b = base + 1 + ((k + 1) % ring.length),
            e1 = new Vector3(pos[a * 3] - pos[base * 3], pos[a * 3 + 1] - pos[base * 3 + 1], pos[a * 3 + 2] - pos[base * 3 + 2]),
            e2 = new Vector3(pos[b * 3] - pos[base * 3], pos[b * 3 + 1] - pos[base * 3 + 1], pos[b * 3 + 2] - pos[base * 3 + 2]),
            n = e1.cross(e2);
          if (n.dot(T) * out > 0) idx.push(base, a, b);
          else idx.push(base, b, a);
        }
      }
      const cap = new BufferGeometry();
      cap.setAttribute('position', new Float32BufferAttribute(pos, 3));
      cap.setAttribute('color', new Float32BufferAttribute(col, 3));
      cap.setIndex(idx);
      cap.computeVertexNormals();
      cap.computeBoundingSphere();
      const ends = new Mesh(cap, this.hullMat);
      ends.castShadow = true;
      ends.receiveShadow = true;
      ends.matrixAutoUpdate = false;
      this.group.add(ends);
    }
    if (spent()) yield;
    const hull = new Mesh(geo, this.hullMat);
    if (spent()) yield;
    hull.castShadow = true;
    hull.receiveShadow = true;
    hull.matrixAutoUpdate = false;
    this.group.add(hull);
    if (spent()) yield;
    yield;
    // her stern plate's work, laid on the plate that closes her stern (see `sternwork`)
    {
      const p = O.clone().addScaledVector(T, sStern);
      sc.addBasis('sternwork', p.x, p.y, p.z, X, UP, T, 1, 1, 1);
    }
    // drives (the top one's plume ran back under the road where it comes aboard over her stern, eight metres under it: it is set
    //  eight metres lower, its plume's top nineteen metres under the road, and the drives are full size, not 1.1, so that the
    //  shrouds of the cluster still clear each other: Dreadnought.js `engine`)
    for (const [x, y] of [
      [-30, -14],
      [30, -14],
      [0, -6],
      [-30, -48],
      [30, -48],
      [0, -40],
    ]) {
      // (the two lower outer drives were at -52: their shrouds, 13.4 m round, hung 1.5 to 2 m below her keel there, which is
      //  64.5 m down at 30 m out. Four metres higher they are inside her section and still clear of the middle one by 2 m: r11)
      if (spent(SL[2])) yield;
      const p = O.clone()
        .addScaledVector(T, sStern + 4)
        .addScaledVector(X, x)
        .addScaledVector(UP, y);
      sc.addBasis('engine', p.x, p.y, p.z, X, UP, T, 1, 1, 1);
    }
    // lit ports and gun positions all the way down her, wherever the road is not
    if (spent()) yield;
    const at = (p) => {
      const s = along(p),
        v = p.clone().sub(O).addScaledVector(T, -s);
      return { s, phi: Math.atan2(v.dot(X), v.dot(UP)) };
    };
    if (spent()) yield;
    this.guns = [];
    for (let u = kh.u0 + 10, n = 0; u < kh.u1 - 10; u += 11, n++) {
      if (spent(SL[3])) yield;
      const q = at(this.frame(u).p);
      for (const [da, kind] of [
        [1.571, 'c'],
        [-1.571, 'c'],
        [3.1416, n % 2 ? 'c' : 'p'],
        [2.356, 'p'],
        [-2.356, 'p'],
        [0.95, 'p'],
        [-0.95, 'p'],
      ]) {
        if (spent(SL[4])) yield;
        const a = q.phi + da,
          Rd = UP.clone().multiplyScalar(Math.cos(a)).addScaledVector(X, Math.sin(a)),
          p = O.clone()
            .addScaledVector(T, q.s)
            .addScaledVector(Rd, R - 0.3);
        if (kind === 'c' && n % 2 === 0) {
          sc.addBasis('casemate', p.x, p.y, p.z, new Vector3().crossVectors(Rd, T), Rd, T, 1, 1, 1);
          this.guns.push({ p: p.clone().addScaledVector(Rd, 17), d: Rd.clone(), period: 3.2 + (n % 3) * 0.7, t: 1 + n * 0.37 + da, size: 0.55, range: 900 });
        } else sc.addBasis('ports', p.x, p.y, p.z, new Vector3().crossVectors(Rd, T), Rd, T, 1, 1, 1);
      }
    }
    if (spent()) yield;
    yield;
    for (let s = sStern + 30; s < sLip - 20; s += 24) {
      if (spent(SL[5])) yield;
      if (s > -70 && s < sKeel1 + 60) continue;
      for (const k of [-1, 1]) {
        if (spent(SL[23])) yield;
        for (const y of [0, -22]) {
          const p = O.clone()
            .addScaledVector(T, s)
            .addScaledVector(X, k * 54)
            .addScaledVector(UP, y);
          sc.addBasis('ports', p.x, p.y, p.z, T.clone().multiplyScalar(-k), X.clone().multiplyScalar(k), UP, 1, 1, 1);
        }
      }
    }
    // the bridge, beside the loop, with everything on it that turns
    if (spent()) yield;
    {
      const lf = this.frame(loop.u0 + 6),
        side = 1,
        p = lf.p
          .clone()
          .addScaledVector(X, side * 30)
          .addScaledVector(UP, -1.6);
      sc.addBasis('bridge', p.x, p.y, p.z, X, UP, T, 1, 1, 1);
      // (the two radars stand on the bridge's radar deck, at y = 44, 22 m apart, so that their dishes (10.4 m from each axis) never meet whichever way each is turned
      //  and clear of the mast: see `bridge` in Dreadnought.js)
      for (const [x, z] of [
        [-5, -8],
        [5, 12],
      ]) {
        if (spent(SL[24])) yield;
        sc.add('radar', p.x + X.x * x + T.x * z, p.y + 44, p.z + X.z * x + T.z * z, 0, 1.4);
      }
      for (const [s, k] of [
        [sGun + 135, 1],
        [sGun + 160, -1],
      ]) {
        if (spent(SL[25])) yield;
        // (ON the hull, wherever that is at this station: it is a slab 54 m to a side under the gun deck and a round 23 m
        //  where the road goes round it, and a radar put 48 m out at deck height stood on nothing where the hull was the
        //  narrower: the Dreadnought had one in space beside her. The section is the one the hull is lofted from, below.)
        const w = wide(s),
          hw = lerp(R, 54, w) * (1 - smoothstep((s - sLip - 20) / 90) * 0.94),
          pw = lerp(2, 5.5, w),
          x = Math.min(48, hw * 0.78),
          y = R * Math.pow(1 - Math.pow(x / hw, pw), 1 / pw);
        sc.add('radar', O.x + T.x * s + X.x * k * x, O.y + y - 0.6, O.z + T.z * s + X.z * k * x, 0, 1.8);
      }
    }
    if (spent()) yield;
    this._hover(loop.u0 - 10, 1, 40, 14);
    if (spent()) yield;
    this._hover(loop.u1 + 20, -1, 30, 10);
    if (spent()) yield;
    this._hover(kh.u0 + 30, 1, 60, 24);
    if (spent()) yield;
    this._hover(kh.u1 - 30, -1, 60, 24);
    if (spent()) yield;
    yield;
  }
  // ── the main battery ──────────────────────────────────────────────────
  *_guns() {
    if (spent()) yield;

    const sc = this.sc.group('guns'),
      { O, T, X, R, sGun } = this.ship;
    // six triple turrets down each side of the gun deck, trained out on the bow quarter. They fire in a ripple, stern to stem.
    // (X here is the road's LEFT: the side that is 14 m further on is k < 0, to stand where Dreadnought Run's layout puts the things to hit)
    if (spent()) yield;
    for (let i = 0; i < 6; i++) {
      if (spent(SL[26])) yield;
      for (const k of [-1, 1]) {
        if (spent()) yield;
        const s = sGun + 8 + i * 48 + (k < 0 ? 14 : 0),
          p = O.clone()
            .addScaledVector(T, s)
            .addScaledVector(X, k * 30)
            .addScaledVector(UP, R - 0.4),
          yaw = Math.atan2(T.x, T.z) + k * 0.5,
          sc1 = 1.15;
        sc.add('turret', p.x, p.y, p.z, yaw, sc1);
        const d = new Vector3(Math.sin(yaw), 0.2, Math.cos(yaw)).normalize();
        for (const x of [-3.6, 0, 3.6]) {
          const side = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
          this.guns.push({
            p: p
              .clone()
              .addScaledVector(d, 33 * sc1)
              .addScaledVector(UP, 8)
              .addScaledVector(side, x * sc1),
            d,
            period: 4.6,
            t: 1.2 + i * 0.42 + (k > 0 ? 0.21 : 0) + (x + 3.6) * 0.02,
            size: 1.2,
            range: 1700,
          });
        }
      }
    }
    if (spent()) yield;
    yield;
    const gd = this.feature('Gun Deck');
    if (spent()) yield;
    this._hover(gd.u0 + 30, 1, 64, 30);
    if (spent()) yield;
    this._hover(gd.u1 - 30, -1, 64, 30);
    if (spent()) yield;
    this.flash = new Sparks(900);
    if (spent()) yield;
    this.group.add(this.flash.points);
    if (spent()) yield;
    this.bolts = [];
    const P0 = this.props.bolt;
    for (let i = 0; i < 40; i++) {
      if (spent(SL[6])) yield;
      const m = new Mesh(P0.glow, this.beamMat);
      m.visible = false;
      m.frustumCulled = false;
      this.group.add(m);
      this.bolts.push({ mesh: m, dir: ZAX, life: 0, speed: 0 });
    }
    if (spent()) yield;
    this._nextBolt = 0;
    yield;
  }

  // ── Old Pockmark ──────────────────────────────────────────────────────
  *_rock() {
    if (spent()) yield;
    // (r12, DRE-2, "big flat low-poly facets": the land was drawn flat-shaded, every 11 m triangle one flat tone, and the rock
    //  read as cut card. It has its normals worked out at every corner (Terrain.js `normalsSteps`): it is shaded smooth now,
    //  the relief carried by the light across each face and by the grain of the rock, at no cost in triangles.)
    this.terrainMat.flatShading = false;
    if (this.terrainMat.defines) delete this.terrainMat.defines.LAND_FACET_MIX; // (this land is smooth all over, by r12's choice: SceneryBase `landShade`)
    this.terrainMat.needsUpdate = true;

    const t = this.track,
      b = t.bounds,
      fol = this.occ.follow(9, 3),
      bow = this.feature('Bow Gun'),
      ev = this.feature('Escape Velocity'),
      rim = this.feature('Crater Rim'),
      rng = makeRng(45);
    if (spent()) yield;
    const line = [];
    for (let u = bow.u1 - 4; u <= ev.u0 + 4; u += 6) {
      if (spent(SL[7])) yield;
      const f = this.frame(u);
      line.push({ p: f.p, u });
    }
    if (spent()) yield;
    const near = this._nearPath(line, this.roundRock ? 500 : 380);
    if (spent()) yield;
    // THE ROADS THAT ARE NOT THE ROCK'S (r12, DRE-2: "a huge flat grey slab with saw-tooth edges right beside/over the road" at
    // s 1680-2040). `fol`, the land the road was built on, is blurred from EVERY road, and the battleship's (the Keelhaul once
    // round her hull, the Conning Loop, her bow) lie 300 m off the rock's own road and 140 m above it: the rock's flank was
    // pulled up toward them in one smooth tilted sheet, flattened against the ceiling under the Keelhaul and ended in the
    // grid's teeth. The rock follows only its own road now (where that road is plainly nearer than any of the ship's), and
    // the jump on and off it are counted as its own.
    const other = [];
    for (let u = 0; u < t.count; u += 6) {
      if (spent(SL[7])) yield;
      if (u > bow.u0 - 4 && u < ev.u1 + 300 / t.ds) continue; // (from the Bow Gun's lip to 300 m past Escape Velocity's landing)
      const f = this.frame(u);
      other.push({ p: f.p, u });
    }
    const nearOther = this._nearPath(other, 500),
      own = (x, z, d) => {
        const o = nearOther(x, z);
        return smoothstep(((o ? o.d : 1000) - d) / 150);
      };
    if (spent()) yield;
    let lowest = 1e9;
    for (const q of line) {
      if (spent(SL[27])) yield;
      lowest = Math.min(lowest, q.p.y);
    }
    if (spent()) yield;
    const SEA = (this.rockSea = lowest - 330),
      ROUND = !!this.roundRock;
    // A rock that is a rock all the way round (`roundRock`): no slab with a cliff for an edge. The top rolls over to a waist,
    // an underside rolls up to meet it, and both come to the waist upright, the way a rubble pile's flank does. The waist
    // follows the road down and wanders, so the whole thing is a lumpy, bent potato and not a plate.
    if (spent()) yield;
    const edgeAt = ROUND
      ? (x, z) => 310 + (fbm3(x * 0.002, 9, z * 0.002, 3) - 0.5) * 180 + (fbm3(x * 0.008, 5, z * 0.008, 3) - 0.5) * 60
      : (x, z) => 250 + (fbm3(x * 0.002, 9, z * 0.002, 3) - 0.5) * 150;
    // (the level of the ground: not the height of the nearest bit of road, which jumps where two stretches at different
    //  heights are equally near and leaves a cliff down the middle of the rock, but every stretch's height weighed by nearness)
    if (spent()) yield;
    const lv = { x: NaN, z: NaN, y: 0 },
      lev = (x, z) => {
        if (lv.x === x && lv.z === z) return lv.y;
        let a = 0,
          w = 0;
        for (let i = 0; i < line.length; i += 2) {
          const p = line[i].p,
            dx = p.x - x,
            dz = p.z - z,
            k = 1 / (dx * dx + dz * dz + 2500) ** 2;
          a += p.y * k;
          w += k;
        }
        lv.x = x;
        lv.z = z;
        return (lv.y = a / w);
      };
    if (spent()) yield;
    const waist = (x, z) => lev(x, z) - 150 - (fbm3(x * 0.0026, 3.3, z * 0.0026, 3) - 0.5) * 90;
    if (spent()) yield;
    const outside = (x, z) => {
      const nr = near(x, z);
      return !nr || nr.d >= edgeAt(x, z);
    };
    // a point just off the edge, slid in along the line to the nearest road until it is on the edge, at the waist there
    if (spent()) yield;
    const snapTo = (sign) => (x, z) => {
      let nr = near(x, z);
      for (let it = 0; nr && it < 4; it++) {
        const over = nr.d - edgeAt(x, z);
        if (Math.abs(over) < 0.15) break;
        const f = this.frame(nr.u).p,
          k = Math.min(1, over / Math.max(1, Math.hypot(f.x - x, f.z - z)));
        x += (f.x - x) * k;
        z += (f.z - z) * k;
        nr = near(x, z);
      }
      return [x, z, nr ? sign * waist(x, z) : sign * (SEA - 1)];
    };
    // the crater the road runs round the inside of
    if (spent()) yield;
    const ra = this.frame(rim.u0 + 30).p,
      rb = this.frame((rim.u0 + rim.u1) / 2).p,
      rc = this.frame(rim.u1 - 30).p,
      dd = 2 * (ra.x * (rb.z - rc.z) + rb.x * (rc.z - ra.z) + rc.x * (ra.z - rb.z)),
      a2 = ra.x * ra.x + ra.z * ra.z,
      b2 = rb.x * rb.x + rb.z * rb.z,
      c2 = rc.x * rc.x + rc.z * rc.z;
    if (spent()) yield;
    const C = new Vector3(
        (a2 * (rb.z - rc.z) + b2 * (rc.z - ra.z) + c2 * (ra.z - rb.z)) / dd,
        rb.y,
        (a2 * (rc.x - rb.x) + b2 * (ra.x - rc.x) + c2 * (rb.x - ra.x)) / dd,
      ),
      CR = Math.hypot(rb.x - C.x, rb.z - C.z);
    // and a few dozen it does not
    if (spent()) yield;
    const pits = [];
    for (let i = 0; i < 46; i++) {
      if (spent(SL[8])) yield;
      const q = line[(rng() * line.length) | 0],
        a = rng() * 6.283,
        d = rng.range(46, 250);
      pits.push([q.p.x + Math.cos(a) * d, q.p.z + Math.sin(a) * d, rng.range(16, 62)]);
    }
    if (spent()) yield;
    yield;
    const height = (x, z) => {
      const nr = near(x, z);
      if (!nr) return SEA - 1;
      const n = fbm3(x * 0.006, 4.4, z * 0.006, 4),
        rid = ridged3(x * 0.003, 1.9, z * 0.003, 3),
        edge = edgeAt(x, z),
        q = nr.d / edge;
      if (q >= 1) return ROUND ? waist(x, z) : SEA - 1;
      const wk = smoothstep(fol.W(x, z) / 0.35) * own(x, z, nr.d);
      // (r12, DRE-2: away from the road the top was one broad plain, and from the battleship's Keelhaul, 300 m off, the rock read
      //  as "a huge flat grey slab". Past 70 m from its road it heaves now: rubble ridges and mounds up to sixty metres, the
      //  lumps a pile of rubble has, fading out toward the road so that nothing near it changes.)
      const heave = smoothstep((nr.d - 70) / 150) * (ridged3(x * 0.0045, 6.1, z * 0.0045, 3) * 48 + (fbm3(x * 0.012, 2.2, z * 0.012, 3) - 0.5) * 26);
      let h = lerp((ROUND ? lev(x, z) : nr.y) - 14 + (n - 0.5) * 30 + rid * 26 + heave, fol.H(x, z) - 3 + (n - 0.5) * 6, wk);
      for (const p of pits) {
        const dx = x - p[0],
          dz = z - p[1];
        if (Math.abs(dx) > p[2] * 1.7 || Math.abs(dz) > p[2] * 1.7) continue;
        const k = Math.hypot(dx, dz) / p[2];
        h += k < 1 ? -p[2] * 0.5 * (1 - k * k) + p[2] * 0.12 * k * k : p[2] * 0.12 * Math.exp(-(((k - 1) / 0.3) ** 2));
      }
      {
        const d = Math.hypot(x - C.x, z - C.z);
        // (r12: the bowl and the rim met in a 26 m step at CR - 12, cut by the grid into saw teeth all round the crater where the
        //  road is not. Between them now the inner wall, at a steep 58 degrees, as far up as it is under the rim.)
        if (d < CR + 120)
          h =
            d < CR - 12
              ? Math.min(h, C.y - 14 - 70 * (1 - (d / (CR - 12)) ** 2))
              : Math.min(Math.max(h, C.y + 12 - Math.max(0, d - CR - 16) * 0.5 + (n - 0.5) * 10), C.y - 14 + (d - CR + 12) * 1.6);
      }
      if (this.shape) h = this.shape(x, z, h);
      if (ROUND) {
        const s = Math.max(0, (q - 0.4) / 0.6),
          w = waist(x, z);
        return Math.max(w, h + (w - h) * (1 - Math.pow(1 - Math.pow(s, 1.45), 0.69)));
      } // (not a quarter circle, which is a wall at the rim: the flank comes to the waist at a ridge, as a spun-up rubble pile's does)
      return h - 170 * smoothstep((q - 0.6) / 0.4) ** 2; // the edge rolls away underneath
    };
    if (spent()) yield;
    const PAD = ROUND ? 520 : 420;
    this.land = yield* this._tilesSteps({
      x0: b.minX - PAD,
      x1: b.maxX + PAD,
      z0: b.minZ - PAD,
      z1: b.maxZ + PAD,
      size: 620,
      cell: 11,
      biome: 'regolith',
      height,
      clearance: 2.4,
      maxH: 900,
      steep: true,
      sea: SEA,
      out: ROUND ? outside : undefined,
      snap: ROUND ? snapTo(1) : undefined,
    });
    if (spent()) yield;
    yield;
    if (ROUND) {
      // the underside, on the same grid as the top so that the two share every vertex along the waist: lobes, a few old
      // craters, nothing flat. It is made as ground the right way up and then turned over.
      const dents = [];
      for (let i = 0; i < 26; i++) {
        if (spent(SL[9])) yield;
        const q = line[(rng() * line.length) | 0],
          a = rng() * 6.283,
          d = rng.range(0, 190);
        dents.push([q.p.x + Math.cos(a) * d, q.p.z + Math.sin(a) * d, rng.range(30, 90)]);
      }
      const under = (x, z) => {
        const nr = near(x, z);
        if (!nr) return SEA - 1;
        const w = waist(x, z),
          q = nr.d / edgeAt(x, z);
        if (q >= 1) return w;
        let deep = 190 + fbm3(x * 0.0035, 7.7, z * 0.0035, 4) * 190 + ridged3(x * 0.009, 2.2, z * 0.009, 3) * 34;
        for (const p of dents) {
          const k = Math.hypot(x - p[0], z - p[1]) / p[2];
          if (k < 1.4) deep += k < 1 ? -p[2] * 0.42 * (1 - k * k) + p[2] * 0.1 * k * k : p[2] * 0.1 * Math.exp(-(((k - 1) / 0.3) ** 2));
        }
        return w - Math.max(20, deep) * Math.pow(1 - Math.pow(q, 1.5), 0.667);
      };
      const X0 = b.minX - PAD,
        X1 = b.maxX + PAD,
        Z0 = b.minZ - PAD,
        Z1 = b.maxZ + PAD,
        nx = Math.max(1, Math.round((X1 - X0) / 620)),
        nz = Math.max(1, Math.round((Z1 - Z0) / 620)),
        wx = (X1 - X0) / nx,
        wz = (Z1 - Z0) / nz,
        res = Math.max(8, Math.round(Math.max(wx, wz) / 11));
      for (let j = 0; j < nz; j++) {
        if (spent(SL[28])) yield;
        for (let i = 0; i < nx; i++) {
          if (spent()) yield;
          const isl = makeIsland(
            {
              cx: X0 + (i + 0.5) * wx,
              cz: Z0 + (j + 0.5) * wz,
              rx: wx / 2 / 1.12,
              rz: wz / 2 / 1.12,
              res,
              biome: 'regolith',
              height: (x, z) => -under(x, z),
              maxH: 900,
              cast: false,
              out: outside,
              snap: snapTo(-1),
            },
            this.terrainMat,
          );
          yield* isl.fill();
          if (isl.mesh.geometry.index.count) {
            isl.mesh.scale.y = -1;
            isl.mesh.updateMatrix();
            this.group.add(isl.mesh);
          } else isl.mesh.geometry.dispose();
        }
      }
    }
    // what is underneath it
    if (spent()) yield;
    const sc = this.sc.group('rock');
    if (spent()) yield;
    if (!ROUND)
      for (let i = 0; i < line.length; i += 22) {
        if (spent()) yield;
        const q = line[i];
        sc.add(
          'belly',
          q.p.x + rng.range(-40, 40),
          lowest - 196 - rng() * 30,
          q.p.z + rng.range(-40, 40),
          rng() * 6.283,
          rng.range(230, 290),
          null,
          rng.range(130, 170),
        );
      }
    if (spent()) yield;
    if (ROUND) yield* this._rimWall(rim, C);
    this.rockLine = line;
    this.pits = pits; // (Dreadnought.js `_face` lays a rim on each)
    this.crater = { C, CR };
    yield;
    yield* this._strewSteps(this.land, rng, this.strewN ?? 700, 'boulder', {
      min: SEA + 200,
      r: 5,
      slopeMax: ROUND ? 9 : 12,
      sc: [0.6, 3.4],
      where: ROUND ? (x, z) => !outside(x, z) : null,
    });
    if (spent()) yield;
    yield;
    // (`r` and `flat` take in the plant beside the derrick, out to 16 m: with `r: 8` the rock rose over the engine house)
    yield* this._strewSteps(this.land, rng, 150, 'rig', {
      min: SEA + 200,
      r: 13,
      flat: 6,
      height: 32,
      slopeMax: 5,
      sc: [0.9, 1.6],
      sky: 24, // (a derrick hoists its string up out of the hole: never under the road, at any height)
      where: ROUND ? (x, z) => !outside(x, z) : null,
    });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(this.land, rng, 240, 'beacon', {
      min: SEA + 200,
      r: 1,
      slopeMax: 8,
      sky: 12, // (a beacon is seen from open space: not put where the road roofs it over)
      tints: [0xffb347, 0xff5a4a, 0xffffff],
      where: ROUND ? (x, z) => !outside(x, z) : null,
    });
    if (spent()) yield;
    yield;
    for (const tt of [0.2, 0.5, 0.8]) {
      if (spent(SL[10])) yield;
      const fr = this.frame(rim.u0 + (rim.u1 - rim.u0) * tt),
        x = fr.p.x + fr.n.x * 60,
        z = fr.p.z + fr.n.z * 60;
      if (this.occ.free(x, z, 20, fr.p.y - 20, fr.p.y + 30)) this._stand('launch', x, fr.p.y + 6, z, Math.atan2(-fr.n.x, -fr.n.z));
    }
    if (spent()) yield;
    for (const n of ['Impact Basin', 'Regolith Rollers', 'Ejecta Field']) {
      if (spent(SL[11])) yield;
      const f = this.feature(n);
      this._hover(f.u0 + 20, 1, 30, 10);
      this._hover(f.u1 - 10, -1, 30, 10);
    }
    if (spent()) yield;
    yield;
  }
  // THE WALL UNDER THE WALL RIDE (r12, DRE-2: "the mine rock beside/over the road is big flat low-poly facets", s 4800-5160).
  // Round the crater's rim the road is banked sixty degrees, 18 m either side of its line: its low edge 15.6 m under its
  // middle, its high edge 15.6 m over. The ceiling every road puts on the land is the LOWEST road in each 16 m cell, so the
  // land under the whole width of the ride was pressed flat under its low edge: a level shelf in 11 m facets, the upper half
  // of the road standing up to thirty metres clear of it with nothing under it. The land cannot draw a sixty-degree wall
  // round a curve at 11 m a cell (it breaks into teeth), so the wall is its own mesh, a band of rock lofted along the road
  // every four metres: up under the low edge from the ledge the Sump runs on, a hand's breadth under the road right across,
  // a lip of rock over the high edge, a crest, and down over the shelf into the rim. Its depth is scaled by how far the road
  // is banked; where the bank comes off at either end it sinks into the ground. The land's own rock colours and material.
  *_rimWall(rim, C) {
    if (spent()) yield;
    const t = this.track,
      pal = BIOMES.regolith,
      st = [];
    for (let u = Math.floor(rim.u0); u <= rim.u1; u += 1) {
      if (spent(SL[10])) yield;
      const i = t._ix(u),
        k = i * 3,
        rx = t.rgt[k],
        ry = t.rgt[k + 1],
        rz = t.rgt[k + 2],
        rp = Math.hypot(rx, rz) || 1,
        up = ry < 0 ? -1 : 1; // (which way along the right vector is up the wall)
      st.push({
        p: new Vector3(t.pos[k], t.pos[k + 1], t.pos[k + 2]),
        a: new Vector3((up * rx) / rp, 0, (up * rz) / rp), // (level, out toward the high side) (r13: it was -up, out toward the LOW side: the whole wall stood mirrored, its band crossing the road at its middle and rising as a dark wall over the low edge, the reviewer's "near-black flat wall" in the right half of the frame at s 4860-5100: measured, at s 4940 the band ran from 32 m under the high edge to 30 m over the low one)
        b: UP,
        u,
        hw: t.halfWidth[i],
        rp,
        ry: Math.abs(ry),
        bank: Math.min(1, Math.abs(ry) / 0.87),
      });
    }
    if (st.length < 4) return;
    // (r13, DRE-H2, the reviewer from the seat at s 4680-5100: "a pale smooth sheet with long fold creases like draped cloth,
    //  then a near-black flat wall with one pale oval of light; no rock strata, rubble or edges"; from the drone "one smooth
    //  curl". The beds were wobbles of a metre in a smooth loft. Now the face over the high edge is FOUR BEDS of ejecta, each a
    //  near-vertical face of dark rock 1.2-2.4 m high, overhanging the one under it a little, with a LEDGE on top where the
    //  pale dust has settled, the corner between them a hard edge (each corner point is laid twice, so the faces do not share
    //  a normal and round off) and the joint under each overhang dark. The beds run on along the road and break off: where a
    //  bed's noise runs out its ledge closes up and the face above stands straight on the one below. The crest is broken, and
    //  boulders lie on the ledges and the crest (below).)
    const BEDS = 4;
    const prof = (i, s) => {
      const k = s.bank,
        e = s.hw * s.rp, // (the edges, out and up from the line)
        y = s.hw * s.ry,
        sink = 22 * (1 - smoothstep((k - 0.35) / 0.4)),
        n = (j) => fbm3(s.p.x * 0.05 + j * 1.7, j * 0.9, s.p.z * 0.05, 2) - 0.5,
        slow = (j) => fbm3(s.p.x * 0.03 + j * 4.1, j * 2.3, s.p.z * 0.03, 2) - 0.5,
        brk = (j) => fbm3(s.p.x * 0.11 + j * 5.3, j * 1.9, s.p.z * 0.11, 3) - 0.5,
        rockC = (g) => [0, 1, 2].map((q) => pal.rock[q] * g),
        dustC = (g) => [0, 1, 2].map((q) => lerp(pal.mid[q], pal.high[q], 0.6) * g),
        P = [
          [-e + 1.4, -y - 15, rockC(0.9)],
          [-e + 0.2, -y - 6, rockC(1.0)],
          [-e - 0.4, -y - 1.2, rockC(0.95)],
          [e + 0.5, y - 1.0, rockC(0.95)],
        ];
      let x = e + 1.2,
        h = y + 0.6 * k;
      P.push([x, h, rockC(0.9)]);
      for (let j = 0; j < BEDS; j++) {
        const hb = (1.6 + slow(j) * 1.6) * k + 0.3,
          over = Math.max(0, 0.35 + slow(j + 7) * 0.9),
          ledge = Math.max(0, 0.5 + brk(j) * 3.2) * (j === BEDS - 1 ? 0.5 : 1),
          shade = 0.82 + (j % 2) * 0.2 + n(j + 11) * 0.2;
        // the face: its foot (the joint, dark), its top overhanging; then the top laid again and the ledge back from it
        const xt = Math.max(e + 0.7, x - over);
        P.push([x, h, rockC(shade * 0.55)]);
        P.push([xt, h + hb, rockC(shade)]);
        P.push([xt, h + hb, dustC(0.92 + n(j + 3) * 0.2)]);
        x = xt + ledge + 0.05;
        h = h + hb + 0.02;
        P.push([x, h, dustC(0.86 + n(j + 5) * 0.2)]);
      }
      // the broken crest and the fall down over the shelf into the rim
      P.push(
        [x + 2.5 + n(1) * 2, h + (1.2 + n(2) * 1.6) * k, rockC(0.95)],
        [x + 7 + n(3) * 3, h + (1.8 + n(4) * 2.4) * k, dustC(0.95)],
        [x + 15 + n(5) * 4, h - (1.5 + n(6) * 2) * k, dustC(0.9)],
        [e + 32 + n(7) * 5, y - (3 + n(8) * 3) * k - 2, dustC(0.85)],
        [e + 46, y - 18 * k - 8, rockC(0.8)],
      );
      return P.map(([a2, b2, c]) => [a2, b2 - sink, c[0], c[1], c[2]]);
    };
    // (faces out and up: the loft's winding is profile-step x station-step, so the profile runs whichever way makes that so)
    const p0 = prof(0, st[0]),
      s0 = st[0],
      s1 = st[1],
      w = (s, q) => s.p.clone().addScaledVector(s.a, q[0]).addScaledVector(s.b, q[1]),
      L0 = p0.length,
      d1 = w(s0, p0[L0 - 2]).sub(w(s0, p0[L0 - 3])), // (two points of the fall beyond the crest: they always run outward)
      d2 = w(s1, p0[L0 - 3]).sub(w(s0, p0[L0 - 3])),
      flip = new Vector3().crossVectors(d1, d2).y < 0;
    const geo = yield* this._loftSteps(st, flip ? (i, s) => prof(i, s).reverse() : prof);
    if (spent()) yield;
    const m = new Mesh(geo, this.terrainMat);
    m.receiveShadow = true;
    m.castShadow = true;
    m.matrixAutoUpdate = false;
    m.userData.land = true;
    this.group.add(m);
    this.stats.rimWall = geo.index.count / 3;
    // fallen blocks on the ledges, and bigger ones on the crest: every few metres along, on a ledge wide enough to hold one,
    // set into the face behind it and a third sunk into the dust
    const rng = makeRng(77),
      bsc = this.sc.group('rimrock');
    for (let i = 2; i < st.length - 2; i += 2) {
      if (spent(SL[10])) yield;
      const S = st[i];
      if (S.bank < 0.5) continue;
      const skip = rng() < 0.6; // (fewer blocks than first laid: their far versions are drawn from the start line across the rock)
      const pr = prof(i, S),
        j = Math.floor(rng() * BEDS),
        q = 5 + j * 4,
        x0 = pr[q + 2][0],
        x1 = pr[q + 3][0],
        wl = x1 - x0;
      if (wl > 0.9 && !skip) {
        const sc = Math.min(0.32, 0.08 + wl * 0.09) * rng.range(0.7, 1.15),
          xm = x0 + Math.min(wl * 0.45, 5 * 1.2 * sc * 0.8),
          P = S.p
            .clone()
            .addScaledVector(S.a, xm)
            .addScaledVector(S.b, pr[q + 2][1] - 0.15);
        bsc.add('boulder', P.x, P.y, P.z, rng() * 6.283, sc, null, sc * rng.range(0.7, 1.0));
      }
      if (i % 8 === 0) {
        // marker lamps on the face of the lowest bed, just over the road's high edge, looking down at the road (on the beds
        // above they were hidden from the road by the lips of the beds under them)
        const q2 = 5,
          xm = (pr[q2][0] + pr[q2 + 1][0]) / 2,
          hm = (pr[q2][1] + pr[q2 + 1][1]) / 2 + 0.3,
          P = S.p
            .clone()
            .addScaledVector(S.a, xm - 0.03)
            .addScaledVector(S.b, hm);
        bsc.add('rimlamp', P.x, P.y, P.z, Math.atan2(-S.a.x, -S.a.z), 2.2);
      }
      if (rng() < 0.12) {
        const c = pr[5 + BEDS * 4],
          sc = rng.range(0.25, 0.6),
          P = S.p
            .clone()
            .addScaledVector(S.a, c[0] + rng.range(-1, 2))
            .addScaledVector(S.b, c[1] - 1.2 * sc);
        bsc.add('boulder', P.x, P.y, P.z, rng() * 6.283, sc, null, sc * rng.range(0.7, 1.0));
      }
    }
  }
  // ── the Borehole ──────────────────────────────────────────────────────
  *_mine() {
    if (spent()) yield;

    const sc = this.sc.group('mine'),
      f = this.feature('The Borehole'),
      rng = makeRng(55),
      st = [];
    if (spent()) yield;
    for (let u = f.u0 - 50; u <= f.u1 + 50; u += 4) {
      if (spent(SL[12])) yield;
      const fr = this.frame(u);
      st.push({ p: fr.p.clone().addScaledVector(fr.n, 13), a: fr.r, b: fr.n, u });
    }
    if (spent()) yield;
    const K = 14,
      ring =
        (shade, inset = 0) =>
        (i, s) => {
          const out = [],
            m = Math.min(1, Math.min(i, st.length - 1 - i) / 6);
          for (let k = 0; k < K; k++) {
            const a = (k / K) * 6.283,
              n = fbm3(Math.cos(a) * 1.9 + 2, s.u * 0.06, Math.sin(a) * 1.9, 3),
              R = (19 + n * 14) * (0.86 + 0.14 * m) + (1 - m) * 6 - inset;
            out.push([Math.cos(a) * R, Math.sin(a) * R, ...shade(n, a, s.u)]);
          }
          return out;
        };
    if (spent()) yield;
    this.rockMat = this.gfx.register(this.terrainMat.clone());
    if (spent()) yield;
    this.rockMat.side = DoubleSide; // a loft along the road's own right and normal faces inwards
    // (THE GRAIN OF ROCK. A clone keeps neither the land's define nor its hooks: the bore's outside was drawn plain, one smooth
    //  tone with no grain at all. The owner, 17 December, of it from outside: "is that rock missing a texture?" It is marked
    //  rock vertex by vertex, as a prop is, and given the props' grain: the land's own grain reads what only the land has.)
    const boreGeo = this._loft(
      st,
      ring((n) => [0.2 + n * 0.16, 0.17 + n * 0.14, 0.14 + n * 0.12]),
      { closed: true },
    );
    boreGeo.setAttribute('aSurf', new Float32BufferAttribute(new Float32Array(boreGeo.attributes.position.count).fill(SURF.rock), 1));
    // (TURNED TO FACE OUT. The loft faces inwards, and this is the bore's OUTSIDE (the inside is its own finer loft, below):
    //  the shadow's offset goes along the normal, so with the normals pointing in it was pushed into the rock, and the sunlit
    //  outside shadowed itself in triangles and fine stripes. The owner, 17 December: "this rock ... looks like ass, weird
    //  lines, triangles all over". Shown on his card: with the sun's shadows off both went; a larger offset made it worse.)
    {
      const nr = boreGeo.attributes.normal;
      if (nr) for (let i = 0; i < nr.array.length; i++) nr.array[i] = -nr.array[i];
      const ix = boreGeo.index;
      if (ix)
        for (let i = 0; i < ix.count; i += 3) {
          const a = ix.getX(i + 1);
          ix.setX(i + 1, ix.getX(i + 2));
          ix.setX(i + 2, a);
        }
      else {
        for (const key of Object.keys(boreGeo.attributes)) {
          const at = boreGeo.attributes[key],
            k = at.itemSize,
            A = at.array;
          for (let t = 0; t < at.count; t += 3)
            for (let j = 0; j < k; j++) {
              const q = A[(t + 1) * k + j];
              A[(t + 1) * k + j] = A[(t + 2) * k + j];
              A[(t + 2) * k + j] = q;
            }
        }
      }
    }
    if (this._grain) this._grain(this.rockMat, null);
    // (built round its own middle, not the world's: the grain is looked up from the position, and at 2.5 km from the origin a
    //  float has too few places for it, so it broke into blotchy rectangles)
    boreGeo.computeBoundingBox();
    const boreO = boreGeo.boundingBox.getCenter(new Vector3());
    boreGeo.translate(-boreO.x, -boreO.y, -boreO.z);
    boreGeo.computeBoundingSphere();
    const outer = new Mesh(boreGeo, this.rockMat);
    outer.position.copy(boreO);
    outer.updateMatrix();
    if (spent()) yield;
    outer.castShadow = true;
    outer.receiveShadow = true;
    outer.matrixAutoUpdate = false;
    yield;
    // inside, the only light is the seam the miners were following. (r13, DRE-H4, the reviewer from the seat at s 3540-4200:
    // "the bore wall is a few huge flat facets with flat orange light patches": fourteen sides every eight metres, one flat
    // colour a facet. The inside is now its own, finer loft: twenty-eight sides every six metres, its radius roughened at two
    // more scales (the slabs the cutters broke out, and the rubble of them), the seam a vein that pinches and swells with a
    // hot core and a dull fringe, the rock banded by its beds, the cutters' passes left as darker rings every few metres, and
    // since it is lit by nothing, its relief SHADED INTO ITS COLOURS: hollows dark, the knuckles between them catching the
    // seam's light.)
    const st2 = [];
    for (let u = f.u0 - 50; u <= f.u1 + 50; u += 3) {
      if (spent(SL[12])) yield;
      const fr = this.frame(u);
      st2.push({ p: fr.p.clone().addScaledVector(fr.n, 13), a: fr.r, b: fr.n, u });
    }
    const K2 = 28,
      innerRing = (i, s) => {
        const out = [],
          m = Math.min(1, Math.min(i * 0.75, (st2.length - 1 - i) * 0.75) / 6),
          rs = [];
        for (let k = 0; k < K2; k++) {
          const a = (k / K2) * 6.283,
            ca = Math.cos(a),
            sa = Math.sin(a),
            n = fbm3(ca * 1.9 + 2, s.u * 0.06, sa * 1.9, 3),
            n2 = fbm3(ca * 5.1 + 7, s.u * 0.21, sa * 5.1, 2) - 0.5,
            n3 = fbm3(ca * 13 + 3, s.u * 0.55, sa * 13, 1) - 0.5,
            R = Math.max(15.2, (19 + n * 14) * (0.86 + 0.14 * m) + (1 - m) * 6 - 0.9 - (Math.abs(n2) * 2.6 + Math.abs(n3) * 0.8) * (0.5 + 0.5 * m)); // (the slabs and rubble stand only inward, so the outer shell never shows through; never nearer the pipe than 15 m)
          rs.push([a, n, n2, n3, R]);
        }
        for (let k = 0; k < K2; k++) {
          const [a, n, n2, n3, R] = rs[k],
            Ra = (rs[(k + K2 - 1) % K2][4] + rs[(k + 1) % K2][4]) / 2,
            relief = Math.max(-1, Math.min(1, (Ra - R) * 0.6 + n2 * 0.8)), // (a knuckle stands in from its neighbours: lighter)
            vein = Math.sin(a * 1.5 + s.u * 0.035 + n * 3),
            wv = 0.12 + 0.1 * fbm3(s.u * 0.02, a, 1.3, 1), // (the vein pinches and swells)
            core = Math.max(0, 1 - Math.abs(vein) / (wv * 0.45)),
            fringe = Math.max(0, 1 - Math.abs(vein) / wv),
            bed = 0.75 + 0.5 * fbm3(Math.sin(a) * 3 + s.u * 0.004, 0.5, Math.cos(a) * 0.4, 1), // (beds across the bore)
            pass = 0.8 + 0.2 * Math.abs(Math.sin(s.u * 0.9)), // (the cutters' passes, a ring each)
            k0 = (0.028 + n * 0.04 + n3 * 0.02) * bed * pass * (0.75 + 0.5 * (relief + 0.5)),
            glow = core * 1.25 + fringe * fringe * 0.35,
            lit = fringe * 0.25 * (relief + 1); // (the knuckles near the vein catch its light)
          out.push([Math.cos(a) * R, Math.sin(a) * R, k0 + glow * 1.0 + lit * 0.5, k0 * 0.85 + glow * 0.42 + lit * 0.22, k0 * 0.7 + glow * 0.07 + lit * 0.05]);
        }
        return out;
      };
    const inner = new Mesh(this._loft(st2, innerRing, { closed: true }), new MeshBasicMaterial({ vertexColors: true }));
    if (spent()) yield;
    inner.matrixAutoUpdate = false;
    this.group.add(outer, inner);
    if (spent()) yield;
    // the lining the pads up its walls lie on (see `borering`), and its four stringers, ring to ring, in one mesh
    const SG = new Geo(),
      cleats = [];
    SG.surf('metal');
    for (let u = f.u0 + 2; u <= f.u1 - 2; u += 8 / this.track.ds) {
      if (spent(SL[12])) yield;
      const fr = this.frame(u),
        c = fr.p.clone().addScaledVector(fr.n, 13);
      sc.addBasis('borering', c.x, c.y, c.z, fr.r, fr.n, fr.t, 1, 1, 1);
      cleats.push(
        [0, 1, 2, 3].map((k) => {
          const a = ((k + 0.5) / 4) * Math.PI * 2;
          return c
            .clone()
            .addScaledVector(fr.r, Math.cos(a) * 13.95)
            .addScaledVector(fr.n, Math.sin(a) * 13.95);
        }),
      );
    }
    for (let i = 0; i + 1 < cleats.length; i++)
      for (let k = 0; k < 4; k++) {
        const A = cleats[i][k],
          B = cleats[i + 1][k],
          d = B.clone().sub(A),
          L = d.length(),
          geo = new CylinderGeometry(0.21, 0.21, L, 4, 1, true); // (a square bar, four sides: its ends are in the cleats)
        geo.applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.normalize()));
        geo.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
        SG.add(geo, P.dhull);
      }
    if (cleats.length > 1) {
      const sm = new Mesh(SG.build(), this.propMat);
      sm.matrixAutoUpdate = false;
      this.group.add(sm);
    }
    yield;
    for (const u of [f.u0 - 66, f.u1 + 66]) {
      if (spent(SL[13])) yield;
      const fr = this.frame(u);
      for (const side of [1, -1]) {
        if (spent(SL[14])) yield;
        // (the derrick hoists its string up out of the hole: no road over it at any height. Both stood under the road where it
        //  dives into the Borehole, the arc check of 12 December found; the place is tried further out until one is clear)
        for (const d of [26, 38, 50]) {
          const x = fr.p.x + fr.r.x * side * d,
            z = fr.p.z + fr.r.z * side * d,
            y = this.groundAt(x, z, -1e9);
          if (y > -1e8 && this.occ.free(x, z, 8, y, y + 32) && !this.occ.roadOver(x, z, 18, y)) {
            sc.add('rig', x, y, z, rng() * 6, 1.4);
            sc.add('drum', x + 12, y + 3.4, z, rng() * 6, 1.4);
            break;
          }
        }
      }
    }
    if (spent()) yield;
    yield;
  }
  // ── rock that has not landed yet ──────────────────────────────────────
  *_belt() {
    if (spent()) yield;
    this.sc.group('belt');
    if (spent()) yield;
    const rng = makeRng(65),
      t = this.track,
      bow = this.feature('Bow Gun'),
      ev = this.feature('Escape Velocity');
    if (spent()) yield;
    // (Rock still adrift is kept clear of what was set up on the rock that has landed: the bury audit found a marker beacon
    //  inside a floating rock. Each beacon, derrick, launch and boulder is a ball here, and a drifting rock may not come
    //  within two metres of one. The road's own occupancy knows nothing of them.)
    const fixed = [],
      BALL = { beacon: [5.7, 6.5], rig: [14, 17], launch: [0, 21], boulder: [1.9, 7] };
    for (const b of this.sc.batches.values()) {
      const R = BALL[b.prop];
      if (!R) continue;
      for (let i = 0; i < b.mats.length; i += 16) {
        const k = Math.hypot(b.mats[i + 4], b.mats[i + 5], b.mats[i + 6]);
        fixed.push(b.mats[i + 12], b.mats[i + 13] + R[0] * k, b.mats[i + 14], R[1] * k);
      }
    }
    const occ = this.occ,
      was = occ.free;
    occ.free = (x, z, r, y0, y1) => {
      const y = (y0 + y1) / 2;
      for (let i = 0; i < fixed.length; i += 4)
        if ((x - fixed[i]) ** 2 + (y - fixed[i + 1]) ** 2 + (z - fixed[i + 2]) ** 2 < (r + fixed[i + 3] + 2) ** 2) return false;
      return was.call(occ, x, z, r, y0, y1);
    };
    this._cloud('spacerock', bow.u0, ev.u1 + 200, 260, 90, 600, { rng, sc: [0.6, 5], r: 14 });
    if (spent()) yield;
    yield;
    this._cloud('spacerock', 0, t.count, 200, 260, 1500, { rng, sc: [2, 12], r: 30 });
    // (r11, the driver's eye: on the Dreadnought from s 9000 to 9600 nothing came within a few hundred metres of the road, half
    //  a kilometre of empty road in empty space. The belt's stragglers drift across it there too, 50 to 220 m off.)
    // (r13, DRE-G7 again: "at s 9200, 9300, 9450 no rock is near the road" from the seat, though sixty stood 58-170 m off it.
    //  `_cloud` puts a rock anywhere round the road, so half of them were BELOW the deck, under the driver's line of sight.
    //  The stragglers are now laid beside the road, from a little under the deck's level to about fifty degrees over it, on
    //  both sides, 36-150 m out, a few of them big, so the driver passes through the edge of the belt.)
    {
      const n = Math.round(110 * this.density),
        u0 = 8950 / (t.ds || 2),
        u1 = 9650 / (t.ds || 2);
      for (let i = 0; i < n; i++) {
        const f = this.frame(u0 + rng() * (u1 - u0)),
          side = i % 2 ? 1 : -1,
          a = rng.range(-0.2, 0.9),
          d = rng.range(36, 150),
          sc = rng() < 0.15 ? rng.range(2.6, 4.2) : rng.range(0.7, 2.2),
          cx = side * Math.cos(a) * d,
          cy = Math.sin(a) * d,
          x = f.p.x + f.r.x * cx + f.n.x * cy,
          y = f.p.y + f.r.y * cx + f.n.y * cy,
          z = f.p.z + f.r.z * cx + f.n.z * cy;
        if (!this.occ.free(x, z, 9 * sc, y - 9 * sc, y + 9 * sc)) continue;
        this.sc.add('spacerock', x, y, z, rng() * 6.283, sc, null, sc, rng.range(-1.2, 1.2), rng.range(-1.2, 1.2));
      }
    }
    occ.free = was;
    if (spent()) yield;
    yield;
    // pods under the road wherever nothing else is holding it up
    const { along, sStern, sLip } = this.ship,
      c = this.carrier;
    for (let u = 0; u < t.count; u += 18) {
      if (spent(SL[15])) yield;
      const f = this.frame(u);
      if (!(f.flags & 1) || f.n.y < 0.8 || f.kc > 1e-3) continue;
      // (none in a jump's gap or just before a landing's nose: one stood 3 m out in front of the Catapult's landing (s 608), and its square
      //  face took the headlamp: the hard white block seen from the seat at s 540, review item H7)
      if (this._inGap(u, 14)) continue;
      const s = along(f.p),
        offAxis = Math.abs((f.p.x - this.ship.O.x) * this.ship.X.x + (f.p.z - this.ship.O.z) * this.ship.X.z);
      if (s > sStern - 30 && s < sLip + 20 && offAxis < 70) continue;
      const cz = (f.p.x - c.p.x) * c.T.x + (f.p.z - c.p.z) * c.T.z,
        cx = Math.abs((f.p.x - c.p.x) * c.X.x + (f.p.z - c.p.z) * c.X.z);
      if (cz > -260 && cz < 470 && cx < 50) continue;
      if (this.groundAt(f.p.x, f.p.z, -1e9) > f.p.y - 60) continue;
      this.sc.addBasis('roadpod', f.p.x, f.p.y, f.p.z, f.r, f.n, f.t, 1, 1, 1);
    }
    if (spent()) yield;
    yield;
  }
  // ── the tractor beam ──────────────────────────────────────────────────
  *_beam() {
    if (spent()) yield;
    const sc = this.sc.group('beam'),
      f = this.feature('Tractor Beam');
    if (spent()) yield;
    for (let u = f.u0 - 30; u < f.u1 + 30; u += 20) {
      // (r13: every 40 m, was 26: each ring is now six drones and their field, four thousand triangles, and the start line must not pay for more)
      if (spent(SL[16])) yield;
      const fr = this.frame(u),
        T = fr.t;
      // (r13: each ring turns with the road through the corkscrew, so its drones keep their places round it: two beside it
      //  over the deck, two beside it under, one over the middle and one under; laid upright, a drone came down beside the
      //  banked deck. Its far edge stands 15 m out, past the road's edge, at every turn.)
      sc.addBasis('beamring', fr.p.x, fr.p.y, fr.p.z, fr.r, fr.n, T, 1, 1, 1);
    }
    if (spent()) yield;
    this._hover(f.u0 - 20, 1, 44, 12);
    if (spent()) yield;
    this._hover(f.u1 + 30, -1, 44, 12);
    if (spent()) yield;
    const ev = this.feature('Escape Velocity');
    if (spent()) yield;
    this._hover(ev.u1 + 40, 1, 34, 10);
    if (spent()) yield;
    const cat = this.feature('Catapult');
    if (spent()) yield;
    this._hover(cat.u1 + 50, -1, 34, 10);
    if (spent()) yield;
    this._hover(cat.u1 + 120, 1, 34, 10);
    if (spent()) yield;
    yield;
  }
  // ── everyone else ─────────────────────────────────────────────────────
  *_fleet() {
    if (spent()) yield;

    const sc = this.sc.group('fleet'),
      rng = makeRng(85),
      b = this.track.bounds,
      cx = (b.minX + b.maxX) / 2,
      cz = (b.minZ + b.maxZ) / 2,
      cy = (b.minY + b.maxY) / 2,
      head = Math.atan2(this.ship.T.x, this.ship.T.z);
    if (spent()) yield;
    // (r11, the driver's eye: put by the middle of a circuit kilometres across, one held station 200 m off the road at s 4100-4700,
    //  her four drives burning straight at it, and her plumes, 120 m a scale, swept across the road in front of the car. Each is
    //  now tried until her whole length and her plumes' length stand at least 350 m, and her scale's worth more, from any road.)
    const T = this.track,
      clearOf = (x, y, z, yaw, s) => {
        for (let k = 180; k >= -360; k -= 45) {
          const px = x + Math.sin(yaw) * k * s,
            pz = z + Math.cos(yaw) * k * s;
          for (let j = 0; j < T.count; j += 6) if (Math.hypot(T.pos[j * 3] - px, T.pos[j * 3 + 1] - y, T.pos[j * 3 + 2] - pz) < 350 + 60 * s) return false;
        }
        return true;
      };
    for (let i = 0; i < 16; i++) {
      if (spent(SL[17])) yield;
      let a, r, x, y0, z, s, yaw;
      for (let tries = 0; tries < 10; tries++) {
        a = (i / 16) * 6.283 + rng() * 0.3;
        r = rng.range(1900, 5200) + tries * 250;
        x = cx + Math.cos(a) * r;
        y0 = cy + rng.range(-700, 700);
        z = cz + Math.sin(a) * r;
        s = rng.range(0.8, 2.4);
        yaw = head + rng.range(-0.25, 0.25);
        if (clearOf(x, y0, z, yaw, s)) break;
      }
      // (clear of any rock under her: the bury audit found two of them in Old Pockmark, one wholly. Her length is sampled, and
      //  she is lifted to stand well over the highest of it)
      let y = y0;
      for (let k = -1; k <= 1; k += 0.25) {
        const hgt = this.groundAt(x + Math.sin(yaw) * 230 * s * k, z + Math.cos(yaw) * 230 * s * k, -1e9);
        if (hgt > y - 70 * s) y = hgt + 70 * s;
      }
      sc.add('frigate', x, y, z, yaw, s);
      // the ones abeam are shooting too: a long way off, so the flash arrives well before anything else
      if (i % 2 === 0)
        for (const zz of [40, 90]) {
          if (spent()) yield;
          const d = new Vector3(Math.cos(a + 1.3), 0.12, Math.sin(a + 1.3)).normalize();
          this.guns.push({
            p: new Vector3(x + Math.sin(yaw) * zz * s, y + 26 * s, z + Math.cos(yaw) * zz * s),
            d,
            period: 5.5 + (i % 3),
            t: 2 + i * 0.6 + zz * 0.01,
            size: 2.4 * s,
            range: 9000,
            far: true,
          });
        }
    }
    if (spent()) yield;
    yield;
  }

  *skyLife() {
    if (spent()) yield;
    this._weather({
      count: 900,
      box: 520,
      color: [2.6, 2.2, 1.6],
      size: 0.5,
      vel: [3, 0.4, -9],
      sway: 2,
      additive: true,
      twinkle: 0.85,
      seed: 5,
      skyMask: true,
    }); // (skyMask: none over the planet: Sky.js)
    if (spent()) yield;
    if (this.deckLights) this._chasers(this.deckLights, [0xffffff, 0xffb347], { size: 2.2, speed: 9, gap: 0.55 });
    // the combat air patrol: five fighters round and round the anchorage, each on her own oval and at her own height
    if (spent()) yield;
    const c = this.carrier,
      S = this.ship,
      mid = c.p.clone().lerp(S.O, 0.5);
    if (spent()) yield;
    for (let i = 0; i < 5; i++) {
      if (spent(SL[18])) yield;
      const A = 900 + i * 160,
        B = 380 + i * 90,
        sp = 0.21 - i * 0.02,
        ph = i * 1.3,
        y = mid.y + 120 + i * 50;
      const g = this._mover('fighterfly', (o, t) => {
        const a = t * sp + ph;
        o.position.set(
          mid.x + S.T.x * Math.cos(a) * A + S.X.x * Math.sin(a) * B,
          y + Math.sin(a * 2) * 40,
          mid.z + S.T.z * Math.cos(a) * A + S.X.z * Math.sin(a) * B,
        );
        const vx = -S.T.x * Math.sin(a) * A + S.X.x * Math.cos(a) * B,
          vz = -S.T.z * Math.sin(a) * A + S.X.z * Math.cos(a) * B;
        o.rotation.set(0, Math.atan2(vx, vz), -0.5);
      });
      g.scale.setScalar(2.2);
      // her drive, burning: the game's own exhaust, hung on her (one draw for her three plumes)
      if (!this._capTime) this.timeUniforms.push((this._capTime = { value: 0 }));
      g.add(plumes(interceptorPlumes('fleet', true), this._capTime));
    }
  }
  /** One gun goes off: a flash at the muzzle, a bolt that is a kilometre away before the sound arrives, and a note for the game to make that sound. */
  _fire(g, near, dist = 1e9) {
    const b = this.bolts[this._nextBolt++ % this.bolts.length],
      k = g.size,
      // (r11, the driver's eye: a far gun's flash is drawn big, 44 m a scale, to be seen kilometres off; fired 300 m from the
      //  car one sprite filled the screen, and the whole frame went grey (s 6480 and 7860). However near, it now spans at most
      //  about four degrees of the view.)
      cap = (q) => Math.min(q, dist * 0.07);
    b.mesh.visible = true;
    b.mesh.position.copy(g.p);
    b.mesh.quaternion.copy(this._q.setFromUnitVectors(ZAX, g.d));
    b.mesh.scale.set(k, k, k * (g.far ? 2 : 1));
    b.dir = g.d;
    b.speed = g.far ? 1500 : 1100;
    b.life = g.far ? 3 : 1.9;
    this.flash.burst(g.far ? 16 : 36, g.p.x, g.p.y, g.p.z, g.d.x * 80, g.d.y * 80, g.d.z * 80, 30 * k, 3.8, 2.1, 0.6, 0.42, cap((g.far ? 22 : 5) * k), 0, 2.6);
    this.flash.burst(6, g.p.x, g.p.y, g.p.z, g.d.x * 12, g.d.y * 12, g.d.z * 12, 5, 3.6, 3.3, 2.8, 0.11, cap((g.far ? 44 : 7) * k), 0, 0);
    if (near) this.booms.push({ x: g.p.x, y: g.p.y, z: g.p.z, size: Math.min(1.4, k) });
  }
  tick(dt, time, camera) {
    if (!this.flash) return;
    for (const g of this.guns) {
      if (g.hold) continue; // a set piece has these (world/shows/broadside.js): they fire when it says
      g.t -= dt;
      if (g.t > 0) continue;
      g.t += g.period;
      const d2 = camera.position.distanceToSquared(g.p);
      if (d2 > g.range * g.range) continue;
      this._fire(g, d2 < 1300 * 1300, Math.sqrt(d2));
    }
    for (const b of this.bolts) {
      if (b.life <= 0) continue;
      b.life -= dt;
      b.mesh.position.addScaledVector(b.dir, b.speed * dt);
      if (b.life <= 0) b.mesh.visible = false;
    }
    this.flash.update(dt);
  }
}
BroadsideScenery.prototype._q = new Quaternion();

/**
 * What a world grown from this one starts from (sky, ground, road paint, districts). This file is NOT a world itself: the circuit it was
 * written for is gone, and it lives on as the base of the world that imports it.
 */
// High orbit, the fleet anchorage. Gunmetal, cream and signal red under a red and gold sky.
export const BROADSIDE = {
  sky: 'armada',
  ground: 'none',
  floor: null,
  look: {
    asphalt: '#3f4248',
    wear: '14,16,22',
    kerb: ['#e8e2d4', '#b8322a'],
    edge: '#f0ead8',
    dash: '#ffcf70',
    centre: '#ff5a4a',
    shell: 0x767e88,
    shellRough: 0.4,
    shellMetal: 0.12,
    cream: [0.84, 0.82, 0.76],
    dark: [0.08, 0.09, 0.11],
    accent: [0.72, 0.18, 0.14],
    belly: [0.22, 0.24, 0.28],
    glass: 0xffd9a8,
    gate: 0x24282e,
    ice: 0xffffff,
    glow: { base: [3.4, 1.6, 0.3], magnet: [3.4, 0.5, 0.3], launch: [0.6, 1.6, 3.4], pad: [3.4, 0.5, 0.3], white: [2.9, 2.7, 2.2] },
  },
  Scenery: BroadsideScenery,
  districts: [
    { id: 'deck', name: 'The Flight Deck', blurb: 'The carrier lent us her deck. She wants it back by six.', anchor: null, lead: 0 },
    { id: 'cat', name: 'The Catapult', blurb: 'Nought to orbit in a hundred metres.', anchor: 'Catapult', lead: 190 },
    { id: 'guns', name: 'The Gun Deck', blurb: 'Down the spine of a battleship. She is firing. Do not flinch.', anchor: 'Gun Deck', lead: 70 },
    { id: 'keel', name: 'The Keelhaul', blurb: 'Once round the outside of the hull. Wave at the gunners.', anchor: 'Keelhaul', lead: 40 },
    { id: 'bridge', name: 'The Bridge', blurb: "A loop past the admiral's windows.", anchor: 'Conning Loop', lead: 80 },
    { id: 'bow', name: 'The Bow Gun', blurb: 'The main battery has one more shell. It is you.', anchor: 'Bow Gun', lead: 250 },
    { id: 'pock', name: 'Old Pockmark', blurb: 'Round the rim of one crater, into the bottom of another.', anchor: 'Crater Rim', lead: 110 },
    { id: 'mine', name: 'The Borehole', blurb: 'The miners went straight through. So do you.', anchor: 'The Borehole', lead: 150 },
    { id: 'ejecta', name: 'The Ejecta Field', blurb: 'Rollers, then boulders. The rock is not finished with you.', anchor: 'Regolith Rollers', lead: 110 },
    { id: 'escape', name: 'Escape Velocity', blurb: 'Off the rock, and a long way to anything.', anchor: 'Escape Velocity', lead: 290 },
    { id: 'beam', name: 'The Tractor Beam', blurb: 'The carrier reels you in, twice round.', anchor: 'Tractor Beam', lead: 130 },
  ],
  labels: [
    'Plotting the anchorage',
    'Clearing the flight deck',
    'Laying the keel',
    'Loading the main battery',
    'Towing in Old Pockmark',
    'Boring through',
    'Scattering the belt',
    'Charging the tractor beam',
    'Signalling the fleet',
    'Filling the galleries',
    'Launching the patrol',
  ],
  ui: ['#ff5a4a', '#ffc94a'],
  music: { root: 3, tempo: 1.04 },
};
