// Procedural car: a lofted body, canopy, wheels and wing for the exterior, plus a
// separate cockpit (layer 1) that is rendered in its own pass for first-person driving.
import {
  AdditiveBlending,
  AddEquation,
  CustomBlending,
  OneFactor,
  Box3,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Euler,
  Frustum,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshDepthMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Quaternion,
  RGBADepthPacking,
  RingGeometry,
  ShaderMaterial,
  BackSide,
  FrontSide,
  InstancedBufferAttribute,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { addHook } from './Graphics.js';

export const PAINTS = [
  { name: 'Solar Flare', body: 0xff5a1f, accent: 0xffd166 },
  { name: 'Lagoon', body: 0x0fb5c9, accent: 0xfff1d0 },
  { name: 'Magenta Rush', body: 0xe0218a, accent: 0x7df9ff },
  { name: 'Citrine', body: 0xffc21a, accent: 0x2b2d42 },
  { name: 'Pearl', body: 0xf5efe6, accent: 0xff5a1f },
  { name: 'Ultraviolet', body: 0x6a35ff, accent: 0xffd166 },
  { name: 'Mint', body: 0x3ddc97, accent: 0x1b1b3a },
  { name: 'Crimson', body: 0xd7263d, accent: 0xf5efe6 },
];

/** Skin a list of cross-section rings (each an array of [x,y,z]) into a closed surface. */
function loft(rings, capEnds = true) {
  const n = rings[0].length,
    pos = [],
    idx = [];
  for (const r of rings) for (const p of r) pos.push(p[0], p[1], p[2]);
  for (let i = 0; i < rings.length - 1; i++)
    for (let k = 0; k < n; k++) {
      const a = i * n + k,
        b = i * n + ((k + 1) % n),
        c = a + n,
        d = b + n;
      idx.push(a, c, b, b, c, d);
    }
  if (capEnds) {
    for (const [ri, flip] of [
      [0, false],
      [rings.length - 1, true],
    ]) {
      const base = pos.length / 3,
        r = rings[ri];
      let cx = 0,
        cy = 0,
        cz = 0;
      for (const p of r) {
        cx += p[0];
        cy += p[1];
        cz += p[2];
      }
      pos.push(cx / n, cy / n, cz / n);
      for (let k = 0; k < n; k++) {
        const a = ri * n + k,
          b = ri * n + ((k + 1) % n);
        if (flip) idx.push(base, a, b);
        else idx.push(base, b, a);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Rounded-rectangle ring at z. hw half width, y0 floor, y1 roof, k corner roundness, taper narrows the top. */
function ring(z, hw, y0, y1, k = 0.5, taper = 0.8, seg = 5) {
  const pts = [];
  const h = y1 - y0;
  // go counter-clockwise seen from the front (-z looking back): right-bottom → right-top → left-top → left-bottom
  const quarter = (cx, cy, rx, ry, a0) => {
    for (let i = 0; i <= seg; i++) {
      const a = a0 + (i / seg) * Math.PI * 0.5;
      pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, z]);
    }
  };
  const rx = hw * k * 0.6,
    ryT = h * k * 0.75,
    ryB = h * 0.22;
  const tw = hw * taper;
  quarter(hw - rx, y0 + ryB, rx, ryB, -Math.PI / 2); // bottom right
  quarter(tw - rx, y1 - ryT, rx, ryT, 0); // top right
  quarter(-(tw - rx), y1 - ryT, rx, ryT, Math.PI / 2); // top left
  quarter(-(hw - rx), y0 + ryB, rx, ryB, Math.PI); // bottom left
  return pts;
}

// ── geometry kit ───────────────────────────────────────────────────────────
// A car used to be ~28 separate meshes. Everything that shares a material is now merged,
// so a car drawn by its own meshes costs 6 draw calls and one shadow caster instead of 28
// of each. (The rivals in a race are no longer drawn so: since round 17 all of them are six
// instanced draws together. See THE FLEET, below.)
const _q = new Quaternion(),
  _e = new Euler(),
  _m = new Matrix4(),
  _c = new Color(),
  _v = new Vector3(),
  _Y = new Vector3(0, 1, 0),
  _S1 = new Vector3(1, 1, 1);
/** Normalise a primitive for merging: no UVs, optional vertex colour, baked transform. */
function part(geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, color = null) {
  geo.deleteAttribute('uv');
  if (rx || ry || rz) geo.applyMatrix4(_m.makeRotationFromEuler(_e.set(rx, ry, rz)));
  geo.translate(x, y, z);
  if (color !== null) tint(geo, color);
  return geo;
}
function tint(geo, color) {
  const n = geo.attributes.position.count,
    a = new Float32Array(n * 3);
  if (Array.isArray(color)) for (let i = 0; i < n; i++) a.set(color, i * 3);
  else {
    _c.set(color);
    for (let i = 0; i < n; i++) {
      a[i * 3] = _c.r;
      a[i * 3 + 1] = _c.g;
      a[i * 3 + 2] = _c.b;
    }
  }
  geo.setAttribute('color', new BufferAttribute(a, 3));
  return geo;
}
/** Box stretched between two points (pillars, struts). */
function barGeo(a, b, w, d, color) {
  const dir = new Vector3().subVectors(b, a),
    len = dir.length();
  const g = new BoxGeometry(w, len, d);
  g.deleteAttribute('uv');
  g.applyQuaternion(_q.setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return tint(g, color);
}
const box = (w, h, d, x, y, z, color = null, rx = 0, ry = 0, rz = 0) => part(new BoxGeometry(w, h, d), x, y, z, rx, ry, rz, color);
/** Merge lists of geometries into one, with one material group per list. */
function groups(...lists) {
  return mergeGeometries(
    lists.map((l) => (l.length > 1 ? mergeGeometries(l) : l[0])),
    true,
  );
}

const INTERIOR = { trim: 0x4a4048, leather: 0x8a5a44, carbon: 0x3a3640, glass: 0xcfe8ff };

/**
 * Four cars, one from each world. They drive identically and fill the same box on the road; what differs is the
 * shape. Each design lists its parts by material — `paint` (body colour), `glass`, `accent`, `dark`, and `lamps`
 * (unlit, own colours) — where its wheels are, and where the boost flames come out.
 * Nothing stands in front of the driver's eye (0, 1.06, 0.3) in any of them.
 */
export const CARS = [
  { name: 'Sunchaser', world: 'Halcyon' },
  { name: 'Snowglobe', world: 'Boreas' },
  { name: 'Firebrand', world: 'Kessra' },
  { name: 'Wishbone', world: 'Maelor High Orbit' }, // ("like it could be Maelor High Orbit instead of just high orbit")
];
const cyl = (r1, r2, h, x, y, z, rx = 0, rz = 0, seg = 10) => part(new CylinderGeometry(r1, r2, h, seg), x, y, z, rx, 0, rz);
const ball = (r, x, y, z, color = null, sx = 1, sy = 1, sz = 1, ws = 10, hs = 8) => {
  const g = new SphereGeometry(r, ws, hs);
  g.scale(sx, sy, sz);
  return part(g, x, y, z, 0, 0, 0, color);
};
const hoop = (R, t, x, y, z, rx = 0, seg = 28) => part(new TorusGeometry(R, t, 6, seg), x, y, z, rx);
/** A lofted hull from stations [z, half width, floor, roof, roundness, taper], optionally set off to one side. */
const hull = (stations, dx = 0) => {
  const g = loft(stations.map((s) => ring(...s)));
  if (dx) g.translate(dx, 0, 0);
  return g;
};
/** Wheel arch: the top half of a drum over a wheel at (x, z). */
const arch = (x, z, r = 0.43, w = 0.36) => part(new CylinderGeometry(r, r, w, 14, 1, true, 0, Math.PI), x, 0.36, z, 0, 0, Math.PI / 2);
/** An open pipe along the car, radius r0 at its front end and r1 at the back. */
const tube = (r0, r1, len, x, y, z, seg = 24) => part(new CylinderGeometry(r1, r0, len, seg, 1, true), x, y, z, Math.PI / 2);
/** An axle across the car at z, reaching out to the wheels at ±x. */
const axle = (z, x = 0.98) => cyl(0.05, 0.05, x * 2, 0, 0.36, z, 0, Math.PI / 2, 8);
// ONE HEADLAMP COLOUR FOR EVERY CAR, a warm white (the owner, 15 December: "I think headlamps can all use the same color for each
// car"; they were warm white, ice blue, amber and violet white, one per design). The tail lights and light strips stay each car's.
const HEADLAMP = [3.2, 3.0, 2.6];
const lampHoop = (R, t, x, y, z, rx, color) => part(new TorusGeometry(R, t, 6, 28), x, y, z, rx, 0, 0, color);
/**
 * A pair of exhaust nozzles, z the middle of each. The same outer bell as always (0.2 m where it leaves the body, 0.16 m at
 * the lip), but OPEN: a lip ring, a bore lined on the inside (wound inwards, so it is seen from within) and, 7 cm deep, the
 * throat, which glows (the throat itself is in `throats`; the exhaust is drawn from it by the `flames` mesh, whose hull is `exhaustHull`).
 */
const NZ = { lip: 0.125, deep: 0.114, depth: 0.07 }; // (the throat stands 3.5 cm proud of the body's end at z 2.4: deeper, that end covered it; nearer, the two fought)
const bore = (rLip, rDeep, depth, x, y, zLip) => {
  const g = part(new CylinderGeometry(rLip, rDeep, depth, 20, 1, true), x, y, zLip - depth / 2, Math.PI / 2);
  const ix = g.index.array;
  for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]];
  const n = g.attributes.normal.array;
  for (let i = 0; i < n.length; i++) n[i] = -n[i];
  return g;
};
const nozzles = (x = 0.32, z = 2.38) =>
  [-x, x].flatMap((k) => [
    part(new CylinderGeometry(0.16, 0.2, 0.25, 20, 1, true), k, 0.42, z, Math.PI / 2),
    part(new RingGeometry(NZ.lip, 0.16, 20, 1), k, 0.42, z + 0.125),
    bore(NZ.lip, NZ.deep, NZ.depth, k, 0.42, z + 0.125),
  ]);
/** The glowing throats at the bottom of `nozzles` (faint when idle: hot metal; the boost lights them through the exhaust). */
const throats = (x = 0.32, z = 2.38) =>
  [-x, x].map((k) => {
    // a faint ember in the middle going dark at the wall (vertex colours: the circle's first vertex is its centre). Unlit and flat it
    // read by day as a hole through the car with the sky in it.
    const g = part(new CircleGeometry(NZ.deep + 0.006, 20), k, 0.42, z + 0.125 - NZ.depth, 0, 0, 0, [0.006, 0.008, 0.012]);
    g.attributes.color.setXYZ(0, 0.05, 0.1, 0.18);
    return g;
  });
/** Where the exhaust of `nozzles` starts: [x, y, z of the throat, bore radius, length at full boost]. */
// (the sixth and seventh: how far from the throat back to the nozzle's MOUTH, in metres, and the mouth's radius in bore radii:
//  the flame is drawn from the mouth on, see ExhaustMaterial)
// (about 1.4 m of flame out of the mouth at full boost: 2.6 m was, the owner, 15 December, "much too long")
const nozzleJets = (x = 0.32, z = 2.38, len = 1.5) => [-x, x].map((k) => [k, 0.42, z + 0.125 - NZ.depth + 0.008, NZ.lip, len, NZ.depth - 0.008, 1]);
const FOUR = {
  front: [
    [-0.98, -1.5],
    [0.98, -1.5],
  ],
  rear: [
    [-1.0, 1.45],
    [1.0, 1.45],
  ],
};
const DESIGNS = [
  // 0 · Halcyon — Sunchaser: the one you would draw if asked for a racing car. Low nose, cabin, arches over all four wheels, a wing.
  () => ({
    wheels: FOUR,
    paint: [
      hull([
        [-2.45, 0.5, 0.26, 0.42, 1, 0.8],
        [-2.15, 0.74, 0.2, 0.48, 1, 0.82],
        [-1.5, 0.8, 0.16, 0.56, 1, 0.8],
        [-0.7, 0.84, 0.15, 0.64, 1, 0.78],
        [0.3, 0.84, 0.15, 0.7, 1, 0.76],
        [1.2, 0.84, 0.16, 0.74, 1, 0.78],
        [2.0, 0.8, 0.2, 0.72, 1, 0.82],
        [2.4, 0.66, 0.3, 0.62, 1, 0.85],
      ]),
      ...[-1, 1].flatMap((k) => [
        arch(k * 0.98, -1.5),
        arch(k * 1.0, 1.45, 0.45),
        hull(
          [
            [-1.02, 0.15, 0.18, 0.46, 1, 0.8],
            [-0.4, 0.17, 0.16, 0.54, 1, 0.8],
            [0.4, 0.17, 0.16, 0.56, 1, 0.8],
            [0.98, 0.15, 0.18, 0.5, 1, 0.8],
          ],
          k * 0.99,
        ),
        box(0.05, 0.3, 0.5, k * 1.02, 1.0, 2.12),
      ]),
      box(2.04, 0.05, 0.44, 0, 1.13, 2.12, null, 0.1),
    ],
    glass: [
      hull([
        [-0.75, 0.46, 0.6, 0.68, 1, 0.8],
        [-0.35, 0.64, 0.64, 0.98, 1, 0.72],
        [0.3, 0.68, 0.68, 1.08, 1, 0.68],
        [1.0, 0.62, 0.7, 0.98, 1, 0.7],
        [1.7, 0.42, 0.7, 0.8, 1, 0.75],
      ]),
    ],
    accent: [box(1.5, 0.04, 0.26, 0, 0.21, -2.42), ...[-1, 1].map((k) => box(0.04, 0.07, 1.7, k * 1.16, 0.2, 0))],
    dark: [...[-1, 1].map((k) => box(0.06, 0.42, 0.2, k * 0.5, 0.9, 2.12)), box(1.2, 0.12, 0.3, 0, 0.26, 2.32), axle(-1.5), axle(1.45, 1.0), ...nozzles()],
    jets: nozzleJets(),
    lamps: [
      ...throats(),
      ...[-1, 1].map((k) => ball(0.1, k * 0.5, 0.42, -2.24, HEADLAMP, 1.5, 0.7, 1)),
      box(1.3, 0.08, 0.04, 0, 0.55, 2.43, [3.4, 0.25, 0.15]),
      ...[-1, 1].map((k) => box(0.04, 0.26, 0.4, k * 1.05, 1.0, 2.14, [3.4, 0.25, 0.15])),
    ],
  }),
  // 1 · Boreas — Snowglobe: the driver sits in a glass ball on a sled. Nothing around you but the view.
  () => ({
    wheels: FOUR,
    bubble: true,
    paint: [
      hull([
        [-2.4, 0.34, 0.22, 0.4, 1, 0.85],
        [-2.0, 0.5, 0.18, 0.46, 1, 0.85],
        [-1.2, 0.6, 0.16, 0.5, 1, 0.82],
        [0.2, 0.74, 0.16, 0.52, 1, 0.8],
        [1.4, 0.7, 0.16, 0.58, 1, 0.8],
        [2.1, 0.62, 0.2, 0.66, 1, 0.82],
        [2.4, 0.5, 0.28, 0.62, 1, 0.85],
      ]),
      part(new CylinderGeometry(0.72, 0.8, 0.26, 28, 1, true), 0, 0.6, 0.2),
    ], // the collar is open: from inside you look down into it
    glass: [part(new SphereGeometry(0.74, 28, 18), 0, 1.0, 0.2)],
    accent: [hoop(0.752, 0.03, 0, 1.0, 0.2)],
    dark: [axle(-1.5), axle(1.45, 1.0), ...nozzles()],
    jets: nozzleJets(),
    lamps: [
      ...throats(),
      box(0.5, 0.05, 0.04, 0, 0.33, -2.42, HEADLAMP),
      ...[-1, 1].map((k) => ball(0.07, k * 0.3, 0.4, -2.36, HEADLAMP)),
      box(0.9, 0.08, 0.04, 0, 0.62, 2.42, [0.4, 2.4, 3.2]),
      lampHoop(0.725, 0.035, 0, 0.74, 0.2, Math.PI / 2, [0.4, 2.4, 3.2]),
    ], // the collar under the ball is a ring of light
  }),
  // 2 · Kessra — Firebrand: a seat, a keel, and three rocket engines stacked in a triangle behind your head.
  () => {
    const E = [
      [-0.33, 0.64],
      [0.33, 0.64],
      [0, 1.08],
    ]; // the engines, seen from behind
    return {
      wheels: FOUR,
      jets: E.map(([x, y]) => [x, y, 1.938, 0.2, 2.0, 2.45 - 1.938, 0.225 / 0.2]), // (2.0: about 1.5 m out of the mouth, near the others) out of the glowing discs 0.5 m down each engine's pipe (its mouth at z 2.45, 0.225 m across inside)
      paint: [
        hull([
          [-2.45, 0.42, 0.24, 0.38, 1, 0.85],
          [-2.0, 0.66, 0.18, 0.46, 1, 0.85],
          [-1.2, 0.78, 0.16, 0.54, 1, 0.82],
          [-0.3, 0.82, 0.15, 0.62, 1, 0.8],
          [0.6, 0.8, 0.15, 0.66, 1, 0.8],
          [1.15, 0.7, 0.16, 0.62, 1, 0.8],
          [1.5, 0.34, 0.18, 0.44, 1, 0.85],
          [2.0, 0.26, 0.2, 0.4, 1, 0.85],
        ]),
        ...E.flatMap(([x, y]) => [tube(0.26, 0.24, 1.4, x, y, 1.75, 18), ball(0.26, x, y, 1.05, null, 1, 1, 1.5, 16, 10)]),
      ],
      glass: [
        hull([
          [-1.0, 0.4, 0.5, 0.58, 1, 0.8],
          [-0.6, 0.56, 0.56, 0.9, 1, 0.72],
          [0.0, 0.62, 0.6, 1.06, 1, 0.7],
          [0.5, 0.6, 0.62, 1.1, 1, 0.7],
          [1.0, 0.46, 0.62, 1.0, 1, 0.72],
        ]),
      ],
      accent: E.map(([x, y]) => hoop(0.245, 0.03, x, y, 2.45, 0, 20)),
      dark: [...E.map(([x, y]) => tube(0.225, 0.215, 0.7, x, y, 2.09, 16)), box(1.3, 0.05, 0.4, 0, 0.17, -2.4), axle(-1.5), axle(1.45, 1.0)],
      lamps: [
        ...E.flatMap(([x, y]) => [
          part(new CylinderGeometry(0.225, 0.225, 0.02, 18), x, y, 1.9, Math.PI / 2, 0, 0, [3.4, 0.8, 0.12]),
          part(new CylinderGeometry(0.12, 0.12, 0.02, 14), x, y, 1.92, Math.PI / 2, 0, 0, [4.0, 2.4, 0.9]),
        ]),
        ...[-1, 1].map((k) => box(0.3, 0.06, 0.05, k * 0.4, 0.33, -2.42, HEADLAMP)),
      ],
    };
  },
  // 3 · High Orbit — Wishbone: a U with a wheel at each tip and one at the back. You sit in the crook of it and watch the road go by between the arms.
  () => ({
    wheel: 'ring',
    wheels: {
      front: [
        [-1.05, -1.5],
        [1.05, -1.5],
      ],
      rear: [[0, 1.8, 1.8]],
    },
    jets: nozzleJets(0.66, 1.5),
    paint: [
      ...[-1, 1].map((k) =>
        hull(
          [
            [-2.45, 0.12, 0.3, 0.46, 1, 0.85],
            [-2.0, 0.2, 0.2, 0.56, 1, 0.85],
            [-1.2, 0.2, 0.18, 0.6, 1, 0.82],
            [-0.2, 0.22, 0.16, 0.62, 1, 0.8],
            [0.4, 0.24, 0.16, 0.64, 1, 0.8],
          ],
          k * 0.7,
        ),
      ),
      hull([
        [-0.6, 0.46, 0.22, 0.5, 1, 0.85],
        [-0.25, 0.94, 0.16, 0.62, 1, 0.8],
        [0.5, 1.0, 0.16, 0.7, 1, 0.8],
        [1.1, 0.98, 0.18, 0.7, 1, 0.8],
        [1.45, 0.9, 0.24, 0.64, 1, 0.85],
      ]),
    ],
    glass: [
      hull([
        [-0.5, 0.34, 0.5, 0.6, 1, 0.8],
        [-0.15, 0.52, 0.58, 0.92, 1, 0.72],
        [0.4, 0.56, 0.62, 1.06, 1, 0.7],
        [0.9, 0.5, 0.64, 0.98, 1, 0.72],
        [1.3, 0.34, 0.62, 0.76, 1, 0.78],
      ]),
    ],
    accent: [...[-1, 1].map((k) => box(0.07, 0.02, 1.7, k * 0.7, 0.612, -0.95))],
    dark: [
      ...[-1, 1].map((k) => box(0.07, 0.1, 0.66, k * 0.4, 0.4, 1.68, null, 0.12)),
      cyl(0.05, 0.05, 0.86, 0, 0.36, 1.8, 0, Math.PI / 2, 8),
      ...[-1, 1].map((k) => cyl(0.05, 0.05, 0.3, k * 0.95, 0.36, -1.5, 0, Math.PI / 2, 8)),
      ...nozzles(0.66, 1.5),
    ],
    lamps: [
      ...throats(0.66, 1.5),
      ...[-1, 1].flatMap((k) => [
        ball(0.09, k * 0.7, 0.4, -2.44, HEADLAMP),
        box(0.03, 0.04, 1.9, k * 0.485, 0.42, -1.2, [0.4, 3.0, 2.3]),
        box(0.44, 0.08, 0.04, k * 0.3, 0.58, 1.47, [3.2, 0.5, 2.6]),
      ]),
      box(0.8, 0.04, 0.03, 0, 0.38, -0.62, [0.4, 3.0, 2.3]),
    ],
  }),
];

/** Wheel hardware by style, modelled at the origin with the axle along X: { tyre, rim, glow(side) } as lists of geometries. */
function wheelParts(style) {
  const W = [1, 1, 1];
  const cylX = (r, w, seg) => part(new CylinderGeometry(r, r, w, seg), 0, 0, 0, 0, 0, Math.PI / 2, W);
  const ringX = (R, t, x = 0, seg = 20) => part(new TorusGeometry(R, t, 6, seg), x, 0, 0, 0, Math.PI / 2, 0, W);
  if (style === 'ring')
    // hubless: three thin hoops and a ring of light where the spokes should be
    return {
      tyre: [ringX(0.3, 0.07, 0, 22), ringX(0.29, 0.05, -0.11, 22), ringX(0.29, 0.05, 0.11, 22)],
      rim: [part(new SphereGeometry(0.06, 8, 6), 0, 0, 0, 0, 0, 0, W)],
      glow: () => [ringX(0.19, 0.035, 0)],
    };
  return {
    tyre: [cylX(0.36, 0.3, 20)],
    rim: [cylX(0.22, 0.31, 12)],
    glow: (side) => (side ? [ringX(0.27, 0.025, side * 0.16)] : [ringX(0.27, 0.025, -0.16), ringX(0.27, 0.025, 0.16)]),
  };
}
const flat = (g) => (g.index ? g.toNonIndexed() : g);
const bare = (list) =>
  list.map((g) => {
    const c = g.clone();
    c.deleteAttribute('uv');
    c.deleteAttribute('color');
    return flat(c);
  });
const lit = (list) =>
  list.map((g) => {
    const c = g.clone();
    c.deleteAttribute('uv');
    return flat(c);
  });
const interiors = {};
/**
 * What the driver sees of the cabin that is not the car's own bodywork: the binnacle, and that is all. There used to be
 * windscreen pillars, door tops and mirrors here, the same on every car; none of the cars has them on the outside, so
 * from the seat they were beams belonging to nothing. The view from the seat is now the car you chose, seen from inside.
 */
function interiorGeo(bubble) {
  const key = bubble ? 'bubble' : 'cabin';
  if (interiors[key]) return interiors[key];
  const I = INTERIOR;
  const interior = [box(0.4, 0.04, 0.12, 0, 0.705, -0.46, I.leather), box(0.33, 0.14, 0.02, 0, 0.773, -0.512, I.carbon, -0.28)];
  if (bubble) interior.push(box(0.1, 0.24, 0.1, 0, 0.58, -0.44, I.carbon)); // the dash stands on a stalk
  return (interiors[key] = mergeGeometries(interior));
}
const designs = [];
/** Everything one design needs: exterior meshes (with or without front wheels baked in), its wheels, and what shows from the driving seat. */
function designGeo(d) {
  d = ((d % DESIGNS.length) + DESIGNS.length) % DESIGNS.length;
  if (designs[d]) return designs[d];
  const D = DESIGNS[d](),
    WP = wheelParts(D.wheel || 'std'),
    W = D.wheels;
  const at = (list, [x, z, sx]) =>
    list.map((g) => {
      const c = g.clone();
      if (sx) c.scale(sx, 1, 1);
      return c.translate(x, 0.36, z);
    });
  const paint = mergeGeometries(bare(D.paint)),
    canopy = mergeGeometries(bare(D.glass));
  const trim = (wheels) =>
    groups(bare(D.glass), bare([...D.accent, ...wheels.flatMap((w) => at(WP.rim, w))]), bare([...D.dark, ...wheels.flatMap((w) => at(WP.tyre, w))]));
  const glow = (wheels) => groups(lit(D.lamps), lit(wheels.flatMap((w) => at(WP.glow(w[0] > 0 ? 1 : w[0] < 0 ? -1 : 0), w))));
  // a steerable front wheel at the origin: [tyre, rim, glow rings both sides]
  const frontWheel = groups(lit(WP.tyre), lit(WP.rim), lit(WP.glow(0)));
  const all = [...W.front, ...W.rear];
  // from the seat: the bodywork (and mirror housings, where there are doors to hang them on) and the dark hardware
  const cockpitPaint = mergeGeometries(bare([...D.paint]));
  const cockpitDark = mergeGeometries(bare([...D.dark, ...W.rear.flatMap((w) => at(WP.tyre, w))]));
  return (designs[d] = {
    paint,
    canopy,
    frontWheel,
    front: W.front,
    jets: D.jets,
    trimAll: trim(all),
    trimRear: trim(W.rear),
    glowAll: glow(all),
    glowRear: glow(W.rear),
    cockpitPaint,
    cockpitDark,
    interior: interiorGeo(D.bubble),
  });
}
/** The shape a design throws as a shadow. */
export function shadowGeo(d) {
  return designGeo(d).paint;
}

let shared = null;
/** Geometry every car shares whatever its bodywork: the exhaust's hull, beams and the steering yoke. */
function sharedGeo() {
  if (shared) return shared;
  const I = INTERIOR;
  const yoke = [box(0.28, 0.09, 0.03, 0, 0, 0, I.carbon), part(new CylinderGeometry(0.03, 0.03, 0.3, 8), 0, 0, -0.16, Math.PI / 2, 0, 0, I.trim)];
  for (const x of [-1, 1])
    yoke.push(
      box(0.045, 0.2, 0.045, x * 0.16, 0.02, 0, I.leather),
      box(0.085, 0.04, 0.04, x * 0.125, 0.11, 0, I.leather),
      box(0.085, 0.04, 0.04, x * 0.125, -0.07, 0, I.leather),
    );
  shared = { exhaust: exhaustHull(), beam: beamGeo(), yoke: mergeGeometries(yoke) };
  return shared;
}

// ── boost exhaust ─────────────────────────────────────────────────────────
// No cones (the owner's rule: "No fire, smoke or exhaust as polygons"; and of the fighters' modelled flame tongues, "low
// effort and unfinished, why is it just some polygon cones?"). The same idea as render/Plume.js:
// each jet is one closed hull a good deal wider than the gas, and only its BACK faces are drawn: every such fragment walks its
// ray through the jet in the jet's own frame (one bore radius wide, one jet long) and adds up a soft gaussian column with a
// narrower, paler core inside it. The hull itself is never seen: no rings, no facets, no edge from any side, astern included.
// It starts at the glowing throat down inside the nozzle (the nozzle's bore hides it there from the side), so from behind the
// throat flares up as the boost comes on. Its own material here (not Plume's) because a car's jet has to follow the boost: its
// brightness is the material's `opacity` and its tint the material's `color` (what the garage's burners set), its length the
// mesh's scale in z. One draw call a car, two or three jets in it.
const EX_LEN = 1.15,
  EX_K = 1.7;
const exProf = (v) => (0.9 + 0.3 * Math.sin(Math.min(1, v * 3.5) * Math.PI)) * Math.pow(Math.max(0, 1 - v), 0.55);
function exhaustHull() {
  const S = 10,
    R = 8,
    pos = [],
    idx = [];
  for (let j = 0; j <= R; j++) {
    const u = j / R,
      y = u ** 1.25 * EX_LEN,
      w = y / EX_LEN,
      r = EX_K * exProf(w) + 1.0 * w * w * (1 - w) + 0.15;
    for (let i = 0; i < S; i++) {
      const a = (i / S) * Math.PI * 2;
      pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
    }
  }
  for (let j = 0; j < R; j++)
    for (let i = 0; i < S; i++) {
      const a = j * S + i,
        b = j * S + ((i + 1) % S),
        c = a + S,
        d = b + S;
      idx.push(a, c, b, b, c, d);
    }
  const ctr = pos.length / 3;
  pos.push(0, 0, 0);
  for (let i = 0; i < S; i++) idx.push(ctr, i, (i + 1) % S); // the cap at the throat (faces into the engine)
  // the cap at the tail (faces astern): the hull is drawn from OUTSIDE, so it must be closed where a ray looking up the plume
  // from behind comes in
  const end = pos.length / 3;
  pos.push(0, EX_LEN, 0);
  for (let i = 0; i < S; i++) idx.push(end, R * S + ((i + 1) % S), R * S + i);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.setAttribute('seed', new InstancedBufferAttribute(new Float32Array([0.13, 0.61, 0.37]), 1)); // (each jet flickers on its own)
  return g;
}
const EX_VS = /* glsl */ `
  attribute float seed;
  uniform vec2 uMouth;
  varying vec3 vCam, vPos, vSc; varying float vS, vMouth;
  void main() {
    mat4 m = modelMatrix * instanceMatrix;
    // (the mouth is a fixed distance from the throat in METRES: the jet is stretched with the boost and flickers in the garage,
    //  and a mouth that stretched with it stood off the end of the pipe, a gap that came and went)
    float mouth = clamp(uMouth.x / max(length(m[1].xyz), 1e-4), 0.0, 0.8);
    vMouth = mouth;
    vCam = (inverse(m) * vec4(cameraPosition, 1.0)).xyz;
    // THE HULL BEGINS AT THE NOZZLE'S MOUTH, as wide as the mouth, and opens out over its first fifth: nothing of it stands
    // beside the pipe or round its rim, where it would be drawn over them (see the fragment shader)
    float w = position.y / ${EX_LEN.toFixed(2)};
    vec3 p = position;
    p.xz *= mix(uMouth.y / ${(EX_K * 0.9 + 0.15).toFixed(3)}, 1.0, smoothstep(0.0, 0.2, w));
    p.y = mouth + w * (${EX_LEN.toFixed(2)} - mouth);
    vPos = p;
    float rr = max(length(m[0].xyz), 1e-4);
    vSc = vec3(1.0, length(m[1].xyz) / rr, length(m[2].xyz) / rr);
    vS = seed;
    gl_Position = projectionMatrix * viewMatrix * m * vec4(p, 1.0);
  }`;
const EX_FS = /* glsl */ `
  uniform float uTime, uBoost, uDia;
  uniform vec2 uMouth;
  uniform vec3 uTint;
  varying vec3 vCam, vPos, vSc; varying float vS, vMouth;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
  float prof(float v) { return (0.9 + 0.3 * sin(min(1.0, v * 3.5) * 3.14159)) * exp(0.55 * log(max(1.0 - v, 1e-4))); }
  void main() {
    float t = uTime, s = vS;
    // THE HULL IS DRAWN FROM OUTSIDE: this is where the ray from the eye comes into it (t = 1), and the walk goes on to where it
    // leaves the column's bounds (t1), worked out here. (It was drawn from inside, walking from the eye to the far side. The
    // far side is behind the nozzle's own rim and the body round it, so wherever those stood in front of it the depth test
    // threw the whole ray away, the gas in front of them with it: the rim was drawn over the flame coming out of it. The
    // owner, 15 December: "it also doesn't really feel like it is coming out of the engines like it is rendering behind them
    // somehow", and of a still: "the black draw in front of the exhause .. so it is layered wrong".)
    vec3 d = vPos - vCam;
    float t0 = 1.0, t1 = 1e6, RB = ${(EX_K * 1.3 + 0.4).toFixed(3)};
    float qa = dot(d.xz, d.xz), qb = dot(vCam.xz, d.xz), qc = dot(vCam.xz, vCam.xz) - RB * RB, disc = qb * qb - qa * qc;
    if (qa > 1e-8 && disc > 0.0) t1 = min(t1, (-qb + sqrt(disc)) / qa);
    if (d.y > 1e-6) t1 = min(t1, (${EX_LEN.toFixed(2)} - vCam.y) / d.y);
    else if (d.y < -1e-6) t1 = min(t1, (vMouth - vCam.y) / d.y); // (out through the mouth: into the pipe)
    t1 = clamp(t1, 1.0, 1.0 + 8.0 * ${EX_LEN.toFixed(2)} / max(length(d), 1e-4));
    float beat = 1.0 + 0.06 * sin(t * 29.0 + s * 40.0) + 0.05 * sin(t * 61.0 + s * 17.0);
    float jit = hash(gl_FragCoord.xy);
    vec3 accO = vec3(0.0), accC = vec3(0.0), mid = vec3(0.0);
    float wsum = 0.0;
    vec3 hot = mix(uTint, vec3(1.0), 0.5);
    for (int i = 0; i < 9; i++) {
      vec3 q = vCam + d * mix(t0, t1, (float(i) + jit) / 9.0);
      // (the flame's own course, hot core to fading tip, is counted from the MOUTH: counted from the throat, a pipe as deep as the
      //  Firebrand's held its hot first part inside, and once the flames were shortened only a dim tail came out of it)
      float v = (q.y - vMouth) / max(1.0 - vMouth, 1e-3) / beat;
      if (v < 0.0 || v > 1.0) continue;
      // no gas outside the hull it is drawn in: faded out before its wall, so the wall is never an edge in the glow
      float hw = clamp((q.y - vMouth) / max(${EX_LEN.toFixed(2)} - vMouth, 1e-3), 0.0, 1.0), hsw = min(1.0, hw * 3.5);
      float hr = ((0.9 + 0.3 * sin(hsw * 3.14159)) * exp(0.55 * log(max(1.0 - hw, 1e-4))) * ${EX_K.toFixed(2)} + hw * hw * (1.0 - hw) + 0.15)
        * mix(uMouth.y / ${(EX_K * 0.9 + 0.15).toFixed(3)}, 1.0, smoothstep(0.0, 0.2, hw)) * 0.95;
      float lim = 1.0 - smoothstep(0.7 * hr, hr, length(q.xz));
      vec2 xz = q.xz - v * v * 0.3 * vec2(sin(t * 9.0 + s * 21.0 + v * 6.0), cos(t * 7.3 + s * 13.0 + v * 5.0));
      float rip = 1.0 + (0.06 + 0.1 * v) * sin(v * 22.0 - t * 38.0 + s * 9.0) + 0.05 * sin(v * 51.0 - t * 83.0 + s * 3.0);
      float rr = dot(xz, xz);
      float dc = clamp(0.5 + 0.5 * cos(v * uDia * 6.2832 - 0.6), 0.0, 1.0), dia = dc * dc * dc * dc * exp(-v * 4.0);
      float iv = 1.0 - v, along = iv * sqrt(iv);
      float so = 0.62 * prof(v) * rip + 1e-3, go = exp(-rr / (so * so)) * along * (0.75 + 0.8 * dia) * lim;
      accO += go * mix(uTint * 1.2, uTint * vec3(0.7, 0.75, 1.0) * 0.8, smoothstep(0.2, 1.0, v));
      mid += q * go; wsum += go;
      float vc = v / 0.55;
      if (vc < 1.0) {
        float sc = 0.24 * prof(vc) * rip + 1e-3, ivc = 1.0 - vc;
        accC += lim * exp(-rr / (sc * sc)) * ivc * sqrt(ivc) * (0.6 + 1.2 * dia) * mix(hot * 1.3, uTint * 1.4, smoothstep(0.1, 0.9, vc));
      }
    }
    float dl = length(d * (t1 - t0) * vSc) / 9.0;
    mid /= max(wsum, 1e-5);
    // (a ray that met no gas has mid = 0, and atan(0, 0) is undefined: not-a-number on some drivers, a black pixel)
    float an = atan(mid.z, abs(mid.x) + abs(mid.z) > 1e-6 ? mid.x : 1.0) * 0.9549, mv = mid.y / beat;
    float st = noise(vec2(an, mv * 3.0 - t * 6.0 + s * 7.0)) * 0.6 + noise(vec2(an * 2.0 + 3.0, mv * 9.0 - t * 15.0 + s)) * 0.4;
    vec3 sum = (accO * 2.4 * (0.45 + 0.9 * st) + accC * 5.5) * dl;
    // the throat: where the ray ends on the cap down in the nozzle, the metal there glows white-hot in the boost's colour
    vec3 pe = vCam + d * t1; // (where the ray leaves: on the mouth's plane if it looks into the pipe)
    if (pe.y < vMouth + 0.002) { float r2 = dot(pe.xz, pe.xz) / max(uMouth.y * uMouth.y, 1e-4); sum += mix(hot * 1.0, uTint * 0.35, smoothstep(0.0, 0.55, r2)) * exp(-r2 * 3.2); } // (graded: hot in the middle, dull at the wall, never a flat lit disc)
    float mx = max(sum.r, max(sum.g, sum.b));
    vec3 col = sum / (1.0 + mx / 2.2);
    vec3 c = clamp(col * uBoost * 1.35 * (0.88 + 0.12 * sin(t * 43.0 + s * 30.0)), 0.0, 8.0);
    // (alpha: as strong as the glow is, see ExhaustMaterial's blending)
    gl_FragColor = vec4(c, clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0));
  }`;
const _t0 = typeof performance !== 'undefined' ? performance.now() : 0;
/** A car's exhaust material. `opacity` is how hard it burns (0..1), `color` its tint; both are read live by the shader. */
class ExhaustMaterial extends ShaderMaterial {
  constructor() {
    // ADDED LIGHT, AND AS MUCH ALPHA AS THERE IS LIGHT. Plain AdditiveBlending added an alpha of 1 for every pixel of the box
    // the flame is walked in. In a race the picture is opaque and alpha means nothing; the car pictures on the main menu and in
    // the garage are drawn see-through (render/Trophy.js), and there the whole box became opaque black round the flame (the
    // owner, 15 December: "something broke the main menu car preview at the bottom, there is black outlines around the flame
    // behind the car", and "same issue inside garage"). Adding NO alpha is wrong too: a see-through picture's colour may not
    // exceed its alpha, and on his card the browser then dropped the glow wherever it lay over nothing but background, so only
    // the part over the car's own body showed. So the shader gives alpha the glow's own strength: the faint edges of the flame
    // barely cover what is behind them and the hot core does.
    super({
      vertexShader: EX_VS,
      fragmentShader: EX_FS,
      transparent: true,
      depthWrite: false,
      side: FrontSide,
      blending: CustomBlending,
      blendEquation: AddEquation,
      blendSrc: OneFactor,
      blendDst: OneFactor,
      blendSrcAlpha: OneFactor,
      blendDstAlpha: OneFactor,
      toneMapped: false,
    });
    this.color = new Color(0.42, 0.82, 1.45);
    this.opacity = 0;
    this.dia = 4.5; // (shock diamonds a bore width apart: set by the car's jets)
    this.mouth = new Vector2(0, 1); // (where the nozzle's mouth is on the jet, and how wide: set by the car's jets)
    this._bind();
  }
  _bind() {
    const m = this;
    // (getters: the live values are read whenever the uniforms are uploaded, so a clone or the garage's burners just work)
    this.uniforms = {
      uTime: { get value() { return ((performance.now() - _t0) * 0.001) % 600; } }, // prettier-ignore
      uBoost: { get value() { return m.opacity; } }, // prettier-ignore
      uTint: { get value() { return m.color; } }, // prettier-ignore
      uDia: { get value() { return m.dia; } }, // prettier-ignore
      uMouth: { get value() { return m.mouth; } }, // prettier-ignore
    };
  }
  copy(src) {
    super.copy(src);
    this.color = (this.color || new Color()).copy(src.color);
    this.opacity = src.opacity;
    this.dia = src.dia;
    this.mouth = (this.mouth || new Vector2()).copy(src.mouth);
    this._bind();
    return this;
  }
}

/**
 * Two headlamp beams in one mesh (the car faces -Z): a faint haze in front of each lamp, gone within 13 m. Kept thin, round
 * and dim on purpose: at 26 m long and three times as bright they read as solid cones and hid the car in front.
 */
function beamGeo() {
  const cones = [];
  for (const x of [-0.62, 0.62]) {
    const c = new ConeGeometry(1.5, 13, 18, 4, true);
    c.translate(0, -6.5, 0);
    c.rotateX(Math.PI / 2); // apex at the origin, opening towards -Z
    const col = new Float32Array(c.attributes.position.count * 3),
      pos = c.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const k = Math.pow(Math.max(0, 1 + pos.getZ(i) / 13), 2.6) * 0.11;
      col[i * 3] = k;
      col[i * 3 + 1] = k * 0.92;
      col[i * 3 + 2] = k * 0.74;
    }
    c.setAttribute('color', new BufferAttribute(col, 3));
    c.rotateX(-0.035);
    c.translate(x, 0.52, -2.05);
    cones.push(c);
  }
  return mergeGeometries(cones);
}

// THE CARS' OWN REFLECTIONS (17 December). three gives a lit material without an envMap of its own the SCENE's
// `environmentIntensity` as its reflection strength (the material's `envMapIntensity` is then not read at all), so when the
// lighting work of 16 December lowered the world's sky light on five circuits, every car's paint and glass went faint with it.
// The owner: "nope same reflection setting for the car, we don't fuck with it just because lighting conditions are different".
// The race's scene carries the cars' own strength as `userData.carEnv` (render/Graphics.js, from the sky preset's `carEnv` in
// render/Sky.js); each lit car draw puts it in the scene's place for that one draw and puts the world's back after it. A scene
// without it (the garage, the menus, the podium, lit by render/CarLight.js) is left exactly as it was. No draw is added.
let _envWas = null;
function carEnvBefore(r, scene) {
  const v = scene.userData.carEnv;
  if (v === undefined) return;
  _envWas = scene.environmentIntensity;
  scene.environmentIntensity = v;
}
function carEnvAfter(r, scene) {
  if (_envWas === null) return;
  scene.environmentIntensity = _envWas;
  _envWas = null;
}
/** Every lit mesh under `o` draws with the cars' reflection strength (above). */
function carSky(o) {
  o.traverse((m) => {
    if (!m.isMesh) return;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    if (!mats.some((x) => x && x.isMeshStandardMaterial)) return;
    m.onBeforeRender = carEnvBefore;
    m.onAfterRender = carEnvAfter;
  });
}

// materials every car can share
let sharedMats = null;
function sharedMaterials(ctx) {
  if (sharedMats) return sharedMats;
  sharedMats = {
    glass: ctx.register(new MeshPhysicalMaterial({ color: 0x0b1018, metalness: 0.9, roughness: 0.08, envMapIntensity: 1.6, side: DoubleSide })), // both faces, like the paint: lofted skins are wound either way
    dark: ctx.register(new MeshStandardMaterial({ color: 0x17151a, metalness: 0.3, roughness: 0.6 })),
    lamps: new MeshBasicMaterial({ vertexColors: true, userData: { glow: true } }),
    beam: new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }), // near faces only: both sides added up to twice the glare
    interior: ctx.register(new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.25 })),
  };
  return sharedMats;
}

// ── THE FLEET (r16 helper "draws"; r17 helper "fleet": instanced) ─────────────────────────────────────────────────────
// Every rival was six draws in the picture (the bodywork; glass, accent and dark hardware; lamps and light rings) and one in each
// shadow cascade: at a start line 42 + 21 draws for seven small things (Frostbite's start: 75 of its 290 draws with the player).
// So the rivals that stand in the race's scene are drawn as SIX INSTANCED MESHES for all of them, one a material, and their
// bodies as one instanced draw in each cascade. Each of the six holds the rival shape of EVERY design, one after another, each
// vertex marked with its design (`aShape`); each copy carries the design of its car (`iShape`), and the vertex shader sends
// every vertex of the other designs off the picture (a whole triangle at a time: all three of its corners are of one design).
// A design is a few thousand vertices: four designs for each of seven cars is a fraction of what one prop batch costs the
// card, and the draws are the card's own instancing (no texture reads, no multi-draw). Paint, accent and ring colours are each
// car's own (a colour per copy, multiplied by a white material: the same product the shader made before), and the batches'
// materials are the shared ones' settings. The matrices are written relative to an origin near the camera (snapped to 512 m),
// so a car 5 km from the world's centre is drawn with the precision it had as a mesh of its own. A car whose shadow cannot
// reach the picture is left out. The player's car is drawn by its own meshes (its shapes differ: the front wheels steer, and
// from the seat it is not drawn at all); the garage's cars are never in a fleet. The exhaust jets and headlamp beams are each
// car's own as before (the jets only while boosting; the beams only while the lamps are on, which is after dark and, by
// day, where the place is dark: Game.js switches them).
// `__review.feature('fleet', false)`: every car drawn by its own meshes again, to compare.
// WHY THE ROUND-16 FLEET (three BatchedMeshes) COST TIME (r17, found by counting the WebGL calls a frame, which other tabs
// cannot disturb, in one page at Solstice's start): (1) a fault in three r170: before each draw WebGLRenderer asks a BatchedMesh
// for `colorTexture`, which it does not have (it is `_colorsTexture`), so a batch WITHOUT colours (glass, dark, lamps) had its
// program looked up and every uniform sent again at EVERY draw (uniform calls 947 → 884 a frame with a getter); (2) three sorts
// and culls a batch's cars again for every camera, the picture's and each cascade's, and uploads the draw list (a texture)
// each time: 1.9 → 13.6 texture uploads a frame; (3) the shared glass / dark / lamp materials, drawn by a batch and by the
// seat's plain meshes, had their program switched twice a frame; (4) even with those three cured, a multi-draw cost as much
// script to issue as the plain draws it replaced (timed inside renderBufferDirect: the six batches 0.17 ms a frame, 7-55 µs a
// call, as three binds three textures and builds the draw list for each), and the owner's card runs WebGL through ANGLE on
// Direct3D 11, which has no multi-draw: one multi-draw is still one draw a car inside the driver. Instancing has none of that.
const FLEETS = new Map(); // (scene → fleet)
const subGeo = (geo, gi) => {
  // (one material group of a non-indexed geometry as a geometry of its own)
  const gr = geo.groups[gi],
    g = new BufferGeometry();
  for (const k in geo.attributes) {
    const a = geo.attributes[k];
    g.setAttribute(k, new BufferAttribute(a.array.slice(gr.start * a.itemSize, (gr.start + gr.count) * a.itemSize), a.itemSize));
  }
  return g;
};
/** The shader's part: every vertex not of this copy's design is sent off the picture (with the rest of its triangle). */
const shapeHook = (sh) => {
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nattribute float aShape;\nattribute float iShape;')
    .replace('#include <project_vertex>', '#include <project_vertex>\n  if (abs(aShape - iShape) > 0.5) gl_Position = vec4(4.0, 4.0, 4.0, 1.0);');
};
let fleetDepth = null;
const _o = new Matrix4(),
  _pv = new Matrix4(),
  _fr = new Frustum(),
  _cc = new Vector3(),
  _col = new Color(),
  CULL_R = 12, // (m: a car's half length and the reach of its shadow in a low sun)
  MAXC = 16;
class Fleet {
  constructor(scene, ctx) {
    this.scene = scene;
    this.cars = [];
    this.on = false;
    const own = (m) => {
      addHook(m, shapeHook);
      m.customProgramCacheKey = () => 'fleet' + (m.defines && m.defines.USE_CSM ? ':csm' : '');
      return m;
    };
    const bodyMat = own(
      ctx.register(
        new MeshPhysicalMaterial({
          color: 0xffffff,
          metalness: 0.55,
          roughness: 0.34,
          clearcoat: 1,
          clearcoatRoughness: 0.06,
          envMapIntensity: 1.25,
          side: DoubleSide,
        }),
      ),
    );
    const accentMat = own(ctx.register(new MeshStandardMaterial({ color: 0xffffff, metalness: 0.4, roughness: 0.4 })));
    const ringMat = own(new MeshBasicMaterial({ color: 0xffffff, vertexColors: true, toneMapped: false }));
    // (the batches' own glass, dark and lamp materials, the same settings as the shared ones)
    const glassMat = own(ctx.register(new MeshPhysicalMaterial({ color: 0x0b1018, metalness: 0.9, roughness: 0.08, envMapIntensity: 1.6, side: DoubleSide }))),
      darkMat = own(ctx.register(new MeshStandardMaterial({ color: 0x17151a, metalness: 0.3, roughness: 0.6 }))),
      lampMat = own(new MeshBasicMaterial({ vertexColors: true, userData: { glow: true } }));
    if (!fleetDepth) {
      fleetDepth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
      fleetDepth.onBeforeCompile = shapeHook;
      fleetDepth.customProgramCacheKey = () => 'fleetdepth';
      fleetDepth.userData.keep = true;
    }
    // per mesh: its material, the rival shape of each design, and whether each copy has its own colour
    const N = DESIGNS.length,
      defs = [
        ['body', bodyMat, (D) => D.paint, true],
        ['glass', glassMat, (D) => subGeo(D.trimAll, 0), false],
        ['accent', accentMat, (D) => subGeo(D.trimAll, 1), true],
        ['dark', darkMat, (D) => subGeo(D.trimAll, 2), false],
        ['lamps', lampMat, (D) => subGeo(D.glowAll, 0), false],
        ['ring', ringMat, (D) => subGeo(D.glowAll, 1), true],
      ];
    this.iShape = new InstancedBufferAttribute(new Float32Array(MAXC), 1);
    this.iMat = new InstancedBufferAttribute(new Float32Array(MAXC * 16), 16);
    this.b = {};
    for (const [name, mat, shape, coloured] of defs) {
      const list = [];
      for (let d = 0; d < N; d++) {
        const g = shape(designGeo(d)).clone(),
          n = g.attributes.position.count;
        g.setAttribute('aShape', new BufferAttribute(new Float32Array(n).fill(d), 1));
        list.push(g);
      }
      const geo = mergeGeometries(list);
      if (!geo) throw new Error('fleet: the designs of ' + name + ' do not merge');
      geo.setAttribute('iShape', this.iShape);
      const im = new InstancedMesh(geo, mat, MAXC);
      im.instanceMatrix = this.iMat;
      if (coloured) im.instanceColor = new InstancedBufferAttribute(new Float32Array(MAXC * 3).fill(1), 3);
      im.name = 'fleet:' + name;
      im.frustumCulled = false; // (each car is culled by itself, in `sync`)
      im.matrixAutoUpdate = false;
      im.count = 0;
      this.b[name] = im;
    }
    const B = this.b;
    B.body.castShadow = true;
    B.body.receiveShadow = true;
    B.body.customDepthMaterial = fleetDepth;
    B.glass.receiveShadow = B.accent.receiveShadow = B.dark.receiveShadow = true;
    this.all = Object.values(B);
    this.list = []; // (the cars drawn, in the order of their copies)
    this.listKey = '';
    this.ox = this.oy = this.oz = NaN;
    for (const m of this.all) {
      m.visible = false;
      carSky(m);
      scene.add(m);
    }
    (globalThis.__fleet = globalThis.__fleet || []).push(...this.all);
    const prev = scene.onBeforeRender;
    scene.onBeforeRender = function (renderer, sc, camera, rt) {
      prev.call(this, renderer, sc, camera, rt);
      fleetOf(sc)?.sync(camera);
    };
  }
  join(car) {
    car._fleet = this;
    this.cars.push(car);
  }
  design() {
    this.listKey = ''; // (the copies' designs are written again at the next picture)
  }
  paint() {
    this.listKey = '';
  }
  /** Before each picture: which cars are drawn, and each one's matrix (written only when something moved). */
  sync(cam) {
    const on = !globalThis.__perf?.noFleet;
    if (on !== this.on) {
      this.on = on;
      for (const c of this.cars) for (const m of c._parts) m.visible = !on;
      if (!on) for (const m of this.all) m.visible = false;
      this.listKey = '';
    }
    if (!on) return;
    const p = cam.matrixWorld.elements,
      ox = Math.round(p[12] / 512) * 512,
      oy = Math.round(p[13] / 512) * 512,
      oz = Math.round(p[14] / 512) * 512;
    if (ox !== this.ox || oy !== this.oy || oz !== this.oz) {
      this.ox = ox;
      this.oy = oy;
      this.oz = oz;
      for (const m of this.all) {
        m.matrix.makeTranslation(ox, oy, oz);
        m.matrixWorld.copy(m.matrix);
      }
    }
    // (a car out of the camera's view by more than its shadow's reach is left out: only the four side planes, so the depth
    //  convention of the projection does not matter)
    _pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    _fr.setFromProjectionMatrix(_pv);
    const L = this.list;
    L.length = 0;
    let key = '';
    for (const c of this.cars) {
      let vis = c.group.visible && c.exterior.visible && c.group.parent === this.scene;
      if (!vis) continue;
      const e = c._parts[0].matrixWorld.elements;
      _cc.set(e[12], e[13], e[14]);
      for (let k = 0; k < 4 && vis; k++) vis = _fr.planes[k].distanceToPoint(_cc) > -CULL_R;
      if (!vis || L.length >= MAXC) continue;
      L.push(c);
      key += c._fi + ',';
    }
    const n = L.length,
      B = this.b;
    for (const m of this.all) {
      m.count = n;
      m.visible = n > 0;
    }
    if (!n) return;
    if (key !== this.listKey) {
      // (who is drawn changed, or a car's design or paint: each copy's design and colours again)
      this.listKey = key;
      const D = DESIGNS.length;
      for (let k = 0; k < n; k++) {
        const c = L[k];
        this.iShape.array[k] = ((c.design % D) + D) % D;
        B.body.setColorAt(k, c.paintMat.color);
        B.accent.setColorAt(k, c.accentMat.color);
        B.ring.setColorAt(k, c.glowMat.color);
      }
      this.iShape.needsUpdate = true;
      B.body.instanceColor.needsUpdate = B.accent.instanceColor.needsUpdate = B.ring.instanceColor.needsUpdate = true;
    }
    const a = this.iMat.array;
    for (let k = 0; k < n; k++) {
      _o.copy(L[k]._parts[0].matrixWorld);
      _o.elements[12] -= ox;
      _o.elements[13] -= oy;
      _o.elements[14] -= oz;
      _o.toArray(a, k * 16);
    }
    this.iMat.needsUpdate = true;
  }
}
const fleetOf = (scene) => FLEETS.get(scene);
let _fid = 0;
/** A rival that has just been put straight into a Scene joins that scene's fleet (made with the first). */
function joinFleet(car, scene, ctx) {
  if (!scene || !scene.isScene || car._fleet || car.isPlayer) return;
  let F = FLEETS.get(scene);
  if (F === null) return;
  if (!F) {
    try {
      FLEETS.set(scene, (F = new Fleet(scene, ctx)));
    } catch (e) {
      console.warn('[cars] no fleet: ' + e.message);
      FLEETS.set(scene, null);
      return;
    }
  }
  car._fi = _fid++;
  F.join(car);
  for (const m of car._parts) m.visible = !F.on;
}

export class CarModel {
  /**
   * @param {{register: Function}} ctx
   * @param {boolean} isPlayer the player's car gets steerable front wheels and a cockpit
   */
  constructor(ctx, paintIndex = 0, isPlayer = false, design = 0) {
    const g = sharedGeo(),
      S = sharedMaterials(ctx),
      D = designGeo(design);
    this.isPlayer = isPlayer;
    this.design = design;
    const paint = PAINTS[paintIndex % PAINTS.length];
    this.group = new Group();
    this.group.userData.car = this; // (so any stage showing it knows it for a car: render/CarLight.js)
    this.exterior = new Group();
    this.group.add(this.exterior);

    // both faces: parts of the lofted skin are wound inwards, and single-sided they vanish from one side so you see straight through the car
    this.paintMat = ctx.register(
      new MeshPhysicalMaterial({
        color: paint.body,
        metalness: 0.55,
        roughness: 0.34,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
        envMapIntensity: 1.25,
        side: DoubleSide,
      }),
    );
    this.accentMat = ctx.register(new MeshStandardMaterial({ color: paint.accent, metalness: 0.4, roughness: 0.4 }));
    // (lit parts are tone mapped like the rest of the picture: the race and the garage tone-map the whole picture at the end, so
    //  the flag changes nothing there; the menus' stage and the garage's card pictures draw straight to a canvas, and there an
    //  untone-mapped lamp came out another colour, clipped: "the headlamps are dif colors in the button and agrage")
    this.glowMat = new MeshBasicMaterial({ color: new Color().set(paint.accent).multiplyScalar(2.2), vertexColors: true, userData: { glow: true } });

    const body = new Mesh(D.paint, this.paintMat);
    body.castShadow = true;
    body.receiveShadow = true;
    const trim = new Mesh(isPlayer ? D.trimRear : D.trimAll, [S.glass, this.accentMat, S.dark]);
    trim.receiveShadow = true;
    const glow = new Mesh(isPlayer ? D.glowRear : D.glowAll, [S.lamps, this.glowMat]);
    this.exterior.add(body, trim, glow);
    this._parts = [body, trim, glow];

    this.frontWheels = [];
    if (isPlayer) {
      this.tyreMat = ctx.register(new MeshStandardMaterial({ color: 0x17151a, metalness: 0.3, roughness: 0.6, vertexColors: true }));
      this.rimMat = ctx.register(new MeshStandardMaterial({ color: paint.accent, metalness: 0.4, roughness: 0.4, vertexColors: true }));
      // (both front wheels in one instanced mesh, three draws for six (r16); each copy's matrix is its place and steer)
      this.exterior.add(this._wheelPair(D));
    }
    // boost exhaust: a soft glowing volume out of each nozzle's throat (see ExhaustMaterial), all jets in one mesh
    this.flameMat = new ExhaustMaterial();
    this.flames = new InstancedMesh(g.exhaust, this.flameMat, 3);
    this.flames.frustumCulled = false; // (the jets move with the design; the car is culled as a whole well before this matters)
    this.flames.renderOrder = 6;
    this.flames.visible = false;
    this._warm = 3; // drawn (dark) for the first frames, so its shader is compiled with the car's and not on the first boost
    this._jets(D);
    this.exterior.add(this.flames);
    // (how far the bodywork reaches ahead of the car's middle, measured before the beams are hung on it: the headlamp's light
    //  is put just ahead of this, Game.js)
    this.front = -new Box3().setFromObject(this.exterior).min.z;
    // headlamp beams: a soft additive cone, off until the game switches the lamps on (`setNight` after dark; by day, Game.js where the place is dark)
    this.beams = new Mesh(g.beam, S.beam);
    this.beams.visible = false;
    this.beams.renderOrder = 3;
    this.exterior.add(this.beams);

    this.cockpit = null;
    if (isPlayer) this._buildCockpit(g, S, D);
    carSky(this.group);
    // (put straight into a Scene: drawn in that scene's fleet, see Fleet)
    this.group.addEventListener('added', () => joinFleet(this, this.group.parent, ctx));
  }

  /** Swap the bodywork for another world's car. */
  setDesign(d) {
    const D = designGeo(d),
      [body, trim, glow] = this._parts;
    this.design = d;
    body.geometry = D.paint;
    trim.geometry = this.isPlayer ? D.trimRear : D.trimAll;
    glow.geometry = this.isPlayer ? D.glowRear : D.glowAll;
    for (const w of this.frontWheels) {
      w.geometry = D.frontWheel;
      w.userData.front = D.front;
      this._steer(w, this._steerA || 0);
      w.computeBoundingSphere();
    } // (the pair outside, and the pair seen from the seat)
    this._jets(D);
    if (this._fleet) this._fleet.design(this);
    if (this._seat) {
      this._seat[0].geometry = D.cockpitPaint;
      this._seat[1].geometry = D.interior;
      this._seat[2].geometry = D.cockpitDark;
    }
  }
  /** Put the exhaust jets at this design's throats (all of a design's throats are in one plane across the car). */
  _jets(D) {
    const f = this.flames,
      J = D.jets;
    f.count = J.length;
    f.position.set(0, 0, J[0][2]);
    for (let i = 0; i < J.length; i++) {
      const [x, y, , r, len] = J[i];
      // the jet's own frame: x across (one bore radius), y back along the car (its length), z = x cross y
      _m.set(r, 0, 0, x, 0, 0, -r, y, 0, len, 0, 0, 0, 0, 0, 1);
      f.setMatrixAt(i, _m);
    }
    f.instanceMatrix.needsUpdate = true;
    // shock diamonds about a bore width apart; and the mouth (on the material that is drawn AND the car's own: the garage draws a
    // copy, and these were once set on the car's own only, so the garage's never had them)
    for (const mat of new Set([this.flameMat, f.material])) {
      mat.dia = J[0][4] / (2.2 * J[0][3]);
      mat.mouth.set(J[0][5] || 0, J[0][6] || 1); // (metres from the throat to the mouth; the mouth's radius in bore radii)
    }
  }
  /** Lights on / off. */
  setNight(on) {
    this.beams.visible = !!on;
  }

  setPaint(i) {
    const p = PAINTS[i % PAINTS.length];
    this.paintMat.color.set(p.body);
    this.accentMat.color.set(p.accent);
    if (this.rimMat) this.rimMat.color.set(p.accent);
    this.glowMat.color.set(p.accent).multiplyScalar(2.2);
    if (this._fleet) this._fleet.paint(this);
  }

  _buildCockpit(g, S, D) {
    const c = (this.cockpit = new Group());
    this.group.add(c);
    const add = (mesh, parent = c) => {
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    // the bodywork you can see from the seat; the cabin trim; the dark hardware; and the front wheels, which steer
    this._seat = [add(new Mesh(D.cockpitPaint, this.paintMat)), add(new Mesh(D.interior, S.interior)), add(new Mesh(D.cockpitDark, S.dark))];
    add(this._wheelPair(D));
    // instrument display
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 192;
    this.dashCtx = cv.getContext('2d');
    this._dashGpu = [cv, this.dashCtx];
    this.dashTex = new CanvasTexture(cv);
    // (ON unless turned off, round 18: asked, the owner said "just make a decision here": ~0.45 ms of picture time at Cinder's start
    //  for figures whose anti-aliased edges differ by at most 2 of 255. `__review.feature('dashSoft', false)` = the old way.)
    if (globalThis.__perf?.dashSoft !== false) this.dashSoft(true);
    this.dashTex.colorSpace = SRGBColorSpace;
    const screen = add(new Mesh(new BoxGeometry(0.3, 0.1125, 0.012), new MeshBasicMaterial({ map: this.dashTex, toneMapped: false })));
    screen.position.set(0, 0.775, -0.5);
    screen.rotation.x = -0.28;
    // steering yoke with shift lights (one instanced strip)
    const wheel = (this.wheel = new Group());
    wheel.position.set(0, 0.62, -0.2);
    wheel.rotation.x = -0.5;
    const yoke = (this.yoke = new Group());
    wheel.add(yoke);
    add(new Mesh(g.yoke, S.interior), yoke);
    const lights = (this.shiftLights = new InstancedMesh(new BoxGeometry(0.02, 0.012, 0.01), new MeshBasicMaterial({ toneMapped: false }), 7));
    for (let i = 0; i < 7; i++) {
      lights.setMatrixAt(i, _m.makeTranslation((i - 3) * 0.03, 0.03, 0.018));
      lights.setColorAt(i, _c.setRGB(0.06, 0.02, 0.02));
    }
    lights.frustumCulled = false;
    yoke.add(lights);
    c.add(wheel);
    c.traverse((o) => o.layers.set(1));
    this._dashTimer = 0;
    this._lit = -1;
  }

  /**
   * THE DASH DRAWN ON A CANVAS IN MAIN MEMORY (r17, helper "fleet"). ON unless turned off: the constructor calls
   * `dashSoft(true)` unless `__perf.dashSoft` is false before loading, and `__review.feature('dashSoft', false)` puts the old
   * way back in a running page (a switch kept for measuring). Sending the ordinary (accelerated) canvas to the card 20 times
   * a second cost about 0.45 ms of the card's picture pass a frame at Cinder's start (six alternations in one page: 3.22
   * against 2.77 ms; script +0.08 ms): Chrome has to hand the picture across between the two contexts. Drawn in main memory
   * it is a plain upload. It is not the same picture to the last bit: the figures' anti-aliased edges differ by at most 2 of
   * 255 on about 0.7 % of the bytes, and his rule for the cockpit is not one pixel changed, so it was first left OFF for him
   * to judge. Asked, he said "just make a decision here" (round 18), and the decision was ON.
   */
  dashSoft(on) {
    if (!this._dashGpu) return;
    if (on && !this._dashSoftC) {
      const cv = document.createElement('canvas');
      cv.width = 512;
      cv.height = 192;
      this._dashSoftC = [cv, cv.getContext('2d', { willReadFrequently: true })];
    }
    const [cv, ctx] = on ? this._dashSoftC : this._dashGpu;
    this.dashCtx = ctx;
    this.dashTex.image = cv;
    this._dashKey = null;
    this._dashTimer = 0;
  }

  /** Redraw the dash display (throttled). */
  updateDash(dt, speedDisplay, rpm, gear, boost, boosting, unit) {
    if (!this.cockpit) return;
    const lights = this.shiftLights,
      lit = Math.round(rpm * 7);
    if (lit !== this._lit) {
      this._lit = lit;
      for (let i = 0; i < 7; i++)
        lights.setColorAt(
          i,
          _c.setRGB(i < lit ? (i < 3 ? 0.1 : i < 5 ? 2.5 : 3.0) : 0.06, i < lit ? (i < 3 ? 2.6 : i < 5 ? 2.0 : 0.2) : 0.02, i < lit ? 0.2 : 0.02),
        );
      lights.instanceColor.needsUpdate = true;
    }
    this._dashTimer -= dt;
    if (this._dashTimer > 0) return;
    this._dashTimer = 1 / 20;
    // (r17: drawn and sent to the card only when something it SHOWS has changed: the lit segments, the figures, the unit, the
    //  gear, the boost line's colour and its length to a 255th of a pixel (finer than one shade of its edge pixel). A redraw and
    //  upload of the 512 x 192 canvas cost about 0.18 ms of the card a frame at 20 a second (helper "card"). The same picture.
    //  `__review.feature('dashSkip', false)`: redrawn every time, as before.)
    const segs = 30;
    let litN = 0;
    for (let i = 0; i < segs; i++) if (i / segs < rpm) litN++;
    const key = litN + '|' + Math.round(speedDisplay) + '|' + unit + '|' + gear + '|' + (boosting ? 1 : 0) + '|' + Math.round(480 * boost * 255);
    if (key === this._dashKey && !globalThis.__perf?.noDashSkip) return;
    this._dashKey = key;
    const x = this.dashCtx,
      W = 512,
      H = 192;
    x.fillStyle = '#07060a';
    x.fillRect(0, 0, W, H);
    // rev bar
    for (let i = 0; i < segs; i++) {
      const on = i / segs < rpm;
      x.fillStyle = on ? (i > 25 ? '#ff3b30' : i > 20 ? '#ffb020' : '#35e0ff') : '#1a1820';
      x.fillRect(16 + i * 16, 14, 12, 22 + i * 0.4);
    }
    x.fillStyle = '#fff5e6';
    x.textAlign = 'right';
    x.font = 'italic 800 104px "Segoe UI", "Helvetica Neue", Arial, sans-serif';
    x.fillText(String(Math.round(speedDisplay)), 330, 160);
    x.font = '700 26px "Segoe UI", Arial, sans-serif';
    x.fillStyle = '#ffb14a';
    x.textAlign = 'left';
    x.fillText(unit, 342, 158);
    x.font = 'italic 800 76px "Segoe UI", Arial, sans-serif';
    x.fillStyle = '#35e0ff';
    x.textAlign = 'center';
    x.fillText(String(gear), 450, 128);
    // boost bar
    x.fillStyle = '#1a1820';
    x.fillRect(16, 172, 480, 10);
    x.fillStyle = boosting ? '#ffffff' : '#ff4fa3';
    x.fillRect(16, 172, 480 * boost, 10);
    this.dashTex.needsUpdate = true;
  }

  /** Per-frame visual state. Wheels are rotationally symmetric, so only steering is animated. */
  animate(dt, speed, steer, boosting) {
    if (steer !== this._steerA) {
      this._steerA = steer;
      for (const w of this.frontWheels) this._steer(w, steer);
    }
    // the burn comes up fast and dies away a little slower (by the clock: the same at any frame rate); the jet grows with it
    const target = boosting ? 1 : 0,
      o = this.flameMat.opacity;
    this.flameMat.opacity = o + (target - o) * (1 - Math.exp(-dt * (target > o ? 14 : 7)));
    const on = this.flameMat.opacity > 0.01;
    this.flames.visible = on || this._warm > 0;
    if (this._warm > 0) this._warm--;
    this.flames.scale.z = 0.35 + 0.65 * this.flameMat.opacity;
    if (this.yoke) this.yoke.rotation.z = -steer * 1.35;
    void speed;
  }

  /** The two front wheels as one instanced mesh (tyre, rim, light ring: three draws). */
  _wheelPair(D) {
    const w = new InstancedMesh(D.frontWheel, [this.tyreMat, this.rimMat, this.glowMat], 2);
    w.userData.front = D.front;
    this._steer(w, 0);
    w.computeBoundingSphere();
    this.frontWheels.push(w);
    return w;
  }
  /** Each wheel at its place, turned by the steer (as `rotation.y = -steer * 0.38` on a mesh of its own was). */
  _steer(w, steer) {
    const F = w.userData.front;
    _q.setFromAxisAngle(_Y, -steer * 0.38);
    for (let i = 0; i < 2; i++) {
      _v.set(F[i][0], 0.36, F[i][1]);
      _m.compose(_v, _q, _S1);
      w.setMatrixAt(i, _m);
    }
    w.instanceMatrix.needsUpdate = true;
  }

  setView(firstPerson) {
    this.exterior.visible = !firstPerson;
    if (this.cockpit) this.cockpit.visible = firstPerson;
  }
}

/** Translucent stand-in used for the time-attack ghost. */
export function makeGhost() {
  const g = designGeo(0);
  const mat = new MeshBasicMaterial({
    color: new Color(0.3, 1.6, 2.2),
    transparent: true,
    opacity: 0.22,
    blending: AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const grp = new Group();
  grp.add(new Mesh(g.paint, mat), new Mesh(g.canopy, mat));
  grp.matrixAutoUpdate = false;
  return grp;
}

/** Invisible mesh that still casts the car's shadow while the exterior is hidden. */
export function makeShadowProxy(design = 0) {
  const m = new Mesh(shadowGeo(design), new MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  m.castShadow = true;
  return m;
}
