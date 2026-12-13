// THE LIFTER IN ITS CRADLE: the launch pads of Solstice's fort (the prop `rocket`).
//
// The owner, 12 December: "wanna redesign the rockets in the launch pads to be more alien? this is not earth .. kinda cool how
// it has 4 engines .. you may need to redo the launchpad so whatever you make fits well .. legally distinct but, just cooler..
// also you can review the battleships from our dreadnaught map too for some inspiration as this is all in the same universe ..
// but color is good for the soltace map". (It was an Earth rocket, a core and four strap-on boosters, beside a lattice gantry.)
//
// What it is now, all of it this game's own design:
//   THE SHIP stands on her tail. A blade of a hull, oval in section (the fleet's hulls are lofted, not turned), full at the
//   tail, pinched to an armoured collar at the waist where the cradle holds her, full again at the shoulder and drawn out to
//   a red prow with a steel sensor tip. Belts of red and navy, panel joints, rows of amber ports (the fleet's), a dark canopy
//   on one broad face, a conduit up the spine of the other, two swept keel fins and two canards on her narrow edges.
//   FOUR ENGINES on swept pylons round her tail, each a pod with an intake, a centre body, cooling vanes and a bell, each
//   standing over its own pit in the pad with a blast channel out through the wall.
//   THE CRADLE: three talons that rise from the terrace and curl in to grip the collar, each on a pivot with a ram to swing
//   it back, and a fourth, the horn, taller than the ship, that carries the crew bridge to the canopy, the hoses, and the
//   beacon. The horn stops short of the line the ship rises on.
//   THE PAD: a round dais in two steps with the pits and channels, a ring of lamps, a hold-down ring under the tail, two
//   propellant spheres piped to the horn, lamp posts, and a stair up from the ground.
// Origin on the ground at the middle of the pad; about 73 m to the beacon; everything within 17 m of the axis.
import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  ExtrudeGeometry,
  LatheGeometry,
  Quaternion,
  Shape,
  SphereGeometry,
  SplineCurve,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';

const C = {
  white: 0xfdf8ee,
  cream: 0xf3e3c8,
  red: 0xd8343a,
  navy: 0x29405e,
  steel: 0x8b97a3,
  dsteel: 0x444c58,
  black: 0x1c1a20,
  concrete: 0xa6a39c,
  dstone: 0x7d6a5d,
};
const L = { amber: [3.0, 1.1, 0.25], white: [2.6, 2.4, 2.0], red: [3.2, 0.3, 0.2], cyan: [0.3, 2.2, 2.8], green: [0.5, 3.0, 0.9], engine: [1.5, 0.75, 0.22] };
const UP = new Vector3(0, 1, 0);

// a solid turned round the axis: the outline [r, y] goes out from the axis at the bottom, up the outside and back to the axis at
// the top (anticlockwise seen with the axis on the left), or from one height to another for a band of a longer shape
const lathe = (prof, seg) => {
  const g = new LatheGeometry(
      prof.map(([r, y]) => new Vector2(Math.max(0.0001, r), y)),
      seg,
    ),
    p = g.attributes.position,
    ix = g.index.array,
    keep = [],
    onAxis = (k) => Math.hypot(p.getX(k), p.getZ(k)) < 0.001;
  // (where the outline closes on the axis every other triangle of that ring has no area: left out)
  for (let k = 0; k < ix.length; k += 3)
    if ((onAxis(ix[k]) ? 1 : 0) + (onAxis(ix[k + 1]) ? 1 : 0) + (onAxis(ix[k + 2]) ? 1 : 0) < 2) keep.push(ix[k], ix[k + 1], ix[k + 2]);
  if (keep.length < ix.length) g.setIndex(keep);
  return g;
};
// a round bar from one point to another (r at the first end, r2 at the second)
const bar = (a, b, r, seg = 6, r2 = r) => {
  const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    len = d.length(),
    g = new CylinderGeometry(r2, r, len, seg);
  g.applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.divideScalar(len)));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return g;
};
// a flat piece cut to an outline [x, y] and given a thickness (through z, half each side), its edges chamfered
const plate = (outline, thick, bevel = 0) => {
  const g = new ExtrudeGeometry(new Shape(outline.map(([x, y]) => new Vector2(x, y))), {
    depth: thick - 2 * bevel,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 1,
    steps: 1,
    curveSegments: 1,
  });
  g.translate(0, 0, -(thick - 2 * bevel) / 2);
  return g;
};
// a curved limb in the plane of [r, y]: the outline between two lines drawn `oA(t)` and `oB(t)` off a curve through `pts`
// (positive: on the right of the way it runs, which for a limb that rises is its back), from t0 to t1 of it, `thick` through
const limb = (pts, oA, oB, thick, n = 14, bevel = 0, t0 = 0, t1 = 1) => {
  const cv = new SplineCurve(pts.map((p) => new Vector2(p[0], p[1]))),
    A = [],
    B = [];
  for (let i = 0; i <= n; i++) {
    const t = t0 + ((t1 - t0) * i) / n,
      p = cv.getPoint(t),
      tg = cv.getTangent(t);
    A.push([p.x + tg.y * oA(t), p.y - tg.x * oA(t)]);
    B.push([p.x + tg.y * oB(t), p.y - tg.x * oB(t)]);
  }
  return plate([...A, ...B.reverse()], thick, bevel);
};
const at = (pts, t) => new SplineCurve(pts.map((p) => new Vector2(p[0], p[1]))).getPoint(t);
const lerp = (a, b, t) => a + (b - a) * t;
// where along a limb that rises it is at the height y
const tAtY = (pts, y) => {
  let lo = 0,
    hi = 1;
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2;
    if (at(pts, m).y < y) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
};

// THE HULL: her half-breadth (across, `RX`) and half-depth (through, `RZ`) at each height. She is a blade: full and oval at the
// tail, pinched at the collar, full at the shoulder, and then her depth runs out long before her breadth does, so the prow
// is a leaf: broad seen from one side, an edge seen from the other.
const HX = [
  [8.6, 1.3],
  [9.6, 2.2],
  [12, 3.0],
  [16, 3.5],
  [21, 3.7],
  [27, 3.55],
  [32, 3.0],
  [35.5, 2.5],
  [37.5, 2.5],
  [40.5, 3.05],
  [44, 3.3],
  [48, 3.2],
  [52.5, 2.9],
  [56, 2.5],
  [59, 2.0],
  [61.2, 1.3],
  [62.4, 0.6],
  [62.8, 0.0001],
];
const HZ = [
  [8.6, 1.0],
  [9.6, 1.7],
  [12, 2.3],
  [16, 2.7],
  [21, 2.85],
  [27, 2.7],
  [32, 2.3],
  [35.5, 1.95],
  [37.5, 1.95],
  [40.5, 2.3],
  [44, 2.4],
  [48, 2.2],
  [52.5, 1.55],
  [56, 0.95],
  [59, 0.52],
  [61.2, 0.3],
  [62.4, 0.15],
  [62.8, 0.0001],
];
const HULL = HX;
const tab = (T) => (y) => {
  if (y <= T[0][0]) return T[0][1];
  for (let i = 1; i < T.length; i++) if (y <= T[i][0]) return lerp(T[i - 1][1], T[i][1], (y - T[i - 1][0]) / (T[i][0] - T[i - 1][0]));
  return 0.0001;
};
const R = tab(HX),
  RZ = tab(HZ);
// …and how far her skin is from the axis at that height, looking along the bearing `a` (0 across, a quarter turn through)
const skin = (a, y) => (R(y) * RZ(y)) / Math.hypot(RZ(y) * Math.cos(a), R(y) * Math.sin(a));
// A SHELL LOFTED THROUGH OVALS, one at each height of `ys`, `rx(y)` across and `rz(y)` through; closed below (`c0`) and above
// (`c1`) if asked. Its normals are the surface's own (so a belt of another colour set on the next belt shades as one skin).
const loft = (ys, rx, rz, seg, c0 = false, c1 = false) => {
  const pos = [],
    nor = [],
    idx = [];
  for (const y of ys) {
    const x = rx(y),
      z = rz(y),
      dx = (rx(y + 0.05) - rx(y - 0.05)) / 0.1,
      dz = (rz(y + 0.05) - rz(y - 0.05)) / 0.1;
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * 6.2832,
        c = Math.cos(a),
        sn = Math.sin(a);
      pos.push(c * x, y, sn * z);
      const nx = z * c,
        ny = -dz * x * sn * sn - dx * z * c * c,
        nz = x * sn,
        l = Math.hypot(nx, ny, nz);
      if (l > 1e-5) nor.push(nx / l, ny / l, nz / l);
      else nor.push(0, 1, 0);
    }
  }
  for (let j = 0; j < ys.length - 1; j++)
    for (let i = 0; i < seg; i++) {
      const a = j * seg + i,
        b = j * seg + ((i + 1) % seg),
        c = a + seg,
        d = b + seg;
      idx.push(a, c, b, b, c, d);
    }
  const cap = (j, ny) => {
    const base = pos.length / 3;
    for (let i = 0; i < seg; i++) {
      pos.push(pos[(j * seg + i) * 3], ys[j], pos[(j * seg + i) * 3 + 2]);
      nor.push(0, ny, 0);
    }
    pos.push(0, ys[j], 0);
    nor.push(0, ny, 0);
    for (let i = 0; i < seg; i++) {
      const a = base + i,
        b = base + ((i + 1) % seg);
      if (ny < 0) idx.push(a, b, base + seg);
      else idx.push(b, a, base + seg);
    }
  };
  if (c0) cap(0, -1);
  if (c1) cap(ys.length - 1, 1);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
};
// the outline of the hull between two heights (every corner of it, and a point at least every `step`)
const span = (y0, y1, out = 0, step = 1.6) => {
  const ys = [y0, y1];
  for (const [y] of HULL) if (y > y0 + 0.05 && y < y1 - 0.05) ys.push(y);
  ys.sort((a, b) => a - b);
  const all = [];
  for (let i = 0; i < ys.length - 1; i++) {
    const n = Math.max(1, Math.ceil((ys[i + 1] - ys[i]) / step));
    for (let k = 0; k < n; k++) all.push(lerp(ys[i], ys[i + 1], k / n));
  }
  all.push(y1);
  return all.map((y) => [R(y) + out, y]);
};

export function launcher(s, g) {
  const far = !!s.far,
    SEG = far ? 12 : 22, // (round the hull)
    NS = far ? 8 : 14, // (round an engine)
    polar = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r],
    radial = (geo, col, a, x = 0, y = 0, z = 0) => s.add(geo, col, x, y, z, 0, -a, 0); // (a piece made in the plane of [r, y], turned to the bearing a)

  // ── THE PAD ───────────────────────────────────────────────────────────────
  const T = 3.4, // (the terrace)
    D = 5.0; // (the deck)
  s.surf('concrete');
  s.cyl(14.6, 15.3, T + 1.5, 0, -1.5, 0, C.concrete, far ? 12 : 24); // (it goes on down into the ground: nothing shows under it on a slope)
  s.cyl(14.75, 14.75, 0.35, 0, T - 0.4, 0, C.dstone, far ? 12 : 24); // (the kerb of the terrace)
  s.cyl(10.6, 10.9, D - T - 0.28, 0, T, 0, C.dstone, far ? 12 : 24);
  s.cyl(10.8, 10.8, 0.28, 0, D - 0.28, 0, C.concrete, far ? 12 : 24);
  // the four pits under the engines, their rims, and the channels that carry the blast out through the wall of the deck
  const ER = 7.3; // (how far out the engines stand)
  for (let i = 0; i < 4; i++) {
    const a = 0.7854 + i * 1.5708,
      [x, , z] = polar(a, ER, 0);
    s.surf('iron');
    s.cyl(2.45, 2.45, 0.06, x, D, z, C.black, far ? 8 : 16);
    s.add(new BoxGeometry(3.3, 0.05, 2.3), C.black, ...polar(a, ER + 2.0, D + 0.005), 0, -a, 0);
    s.add(new BoxGeometry(0.5, 1.15, 2.6), C.black, ...polar(a, 10.72, T + 0.15 + 0.575), 0, -a, 0); // (the mouth of the channel in the wall)
    s.surf('metal');
    s.add(new TorusGeometry(2.55, 0.17, far ? 4 : 6, far ? 10 : 20), C.dsteel, x, D + 0.06, z, Math.PI / 2);
    for (const k of [-1, 1]) {
      const [cx, , cz] = polar(a, ER + 2.1, 0),
        ox = -Math.sin(a) * k * 1.24,
        oz = Math.cos(a) * k * 1.24;
      s.add(new BoxGeometry(3.2, 0.22, 0.2), C.dsteel, cx + ox, D + 0.11, cz + oz, 0, -a, 0); // (the channel's kerbs)
    }
    s.add(new BoxGeometry(0.3, 0.3, 3.0), C.dsteel, ...polar(a, 10.86, T + 1.4), 0, -a, 0); // (the lintel over the mouth)
    g.add(new CylinderGeometry(0.85, 0.85, 0.04, far ? 6 : 12), [0.8, 0.3, 0.08], x, D + 0.08, z); // (the pit is never quite cold)
  }
  // a ring of lamps round the deck, and the hold-down ring the tail stands in
  const NL = far ? 12 : 24;
  for (let i = 0; i < NL; i++) {
    const a = ((i + 0.5) / NL) * 6.2832;
    if (Math.abs(((a / 1.5708) % 1) - 0.5) < 0.13) continue; // (not across a channel)
    g.add(new BoxGeometry(0.3, 0.1, 0.6), L.amber, ...polar(a, 10.25, D + 0.05), 0, -a, 0);
  }
  s.surf('metal');
  s.cyl(2.5, 3.0, 1.1, 0, D, 0, C.dsteel, far ? 8 : 16);
  s.cyl(1.5, 1.7, 2.6, 0, D + 1.1, 0, C.black, far ? 8 : 12); // (the duct under the tail)
  s.add(new TorusGeometry(2.45, 0.24, 6, far ? 10 : 20), C.steel, 0, 8.75, 0, Math.PI / 2);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.5708,
      r = skin(a, 9.3) + 0.42;
    s.add(bar(polar(a, 2.6, D + 0.9), polar(a, 2.45, 8.7), 0.3, 6), C.dsteel);
    s.add(new BoxGeometry(0.75, 0.9, 1.1), C.red, ...polar(a, r, 9.3), 0, -a, 0); // (the hold-down claw, on her skin)
    s.add(bar(polar(a, 2.45, 8.75), polar(a, r + 0.2, 9.3), 0.2, 5), C.steel);
  }

  // ── THE SHIP ──────────────────────────────────────────────────────────────
  const hull = (y0, y1, col, surf) => {
    s.surf(surf);
    s.add(
      loft(
        span(y0, y1, 0, far ? 3.2 : 1.6).map(([, y]) => y),
        R,
        RZ,
        SEG,
        y0 <= HULL[0][0],
      ),
      col,
    );
  };
  hull(8.6, 10.6, C.dsteel, 'metal'); // (the tail)
  hull(10.6, 19, C.white, 'paint');
  hull(19, 22.4, C.red, 'paint');
  hull(22.4, 35.2, C.white, 'paint');
  hull(35.2, 37.8, C.dsteel, 'metal'); // (the collar the cradle holds)
  hull(37.8, 43.3, C.white, 'paint');
  hull(43.3, 44.5, C.navy, 'paint');
  hull(44.5, 55.2, C.white, 'paint');
  hull(55.2, 59.6, C.red, 'paint');
  hull(59.6, 62.8, C.steel, 'metal'); // (the sensor tip)
  // joints between her plates, standing a finger proud; the collar's two flanges
  const joint = (y, h, col, out) => {
    s.add(
      loft(
        [y, y + h],
        (v) => R(v) + out,
        (v) => RZ(v) + out,
        SEG,
        true,
        true,
      ),
      col,
    );
  };
  s.surf('metal');
  if (!far) for (const y of [13.2, 16.2, 25.6, 29, 40.4, 47.4, 50.8, 53.4]) joint(y, 0.14, C.steel, 0.035);
  joint(35.0, 0.4, C.steel, 0.16);
  joint(37.6, 0.4, C.steel, 0.16);
  joint(10.4, 0.36, C.steel, 0.1);
  // rows of ports
  const ports = (y, n, col, skip = () => false) => {
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * 6.2832;
      if (skip(a)) continue;
      g.add(new BoxGeometry(0.16, 0.42, 0.26), col, ...polar(a, skin(a, y) - 0.02, y), 0, -a, 0);
    }
  };
  const NP = far ? 10 : 18;
  ports(41.0, NP, L.amber);
  if (!far) ports(42.0, NP, L.amber);
  ports(24.0, NP, L.amber);
  if (!far) ports(31.0, 12, L.amber);
  ports(57.6, far ? 6 : 10, L.cyan);
  // the canopy, on the broad face that looks at the horn (-z): dark glass in a frame, a brow over it, lit from inside
  const CA = -1.5708;
  s.surf('iron');
  s.add(new SphereGeometry(1, far ? 8 : 14, far ? 6 : 10), C.black, 0, 49.2, -(skin(CA, 49.2) - 0.18), 0, 0, 0, 1.25, 2.5, 0.62);
  s.surf('paint');
  s.add(
    plate(
      [
        [-1.55, 51.2],
        [1.55, 51.2],
        [1.0, 52.6],
        [-1.0, 52.6],
      ],
      0.5,
      0.08,
    ),
    C.white,
    0,
    0,
    -(skin(CA, 51.9) + 0.12),
  ); // (the brow)
  for (const y of [48.2, 49.4, 50.6])
    g.add(new BoxGeometry(1.0, 0.12, 0.08), L.cyan, 0, y, -(skin(CA, 49.2) - 0.18 + 0.62 * Math.sqrt(1 - ((y - 49.2) / 2.5) ** 2) + 0.01));
  // two seams of light down the canopy's face, in dashes
  if (!far)
    for (const k of [-1, 1])
      for (let y = 13.5; y < 34; y += 2.6) {
        const a = CA + k * 0.5;
        g.add(new BoxGeometry(0.1, 1.5, 0.14), L.cyan, ...polar(a, skin(a, y + 0.75) - 0.02, y + 0.75), 0, -a, 0);
      }
  // the conduit up her spine, on the other broad face, with its junction boxes
  {
    const ys = span(12, 53, 0, 3).map(([, y]) => y),
      out = ys.map((y) => [skin(1.5708, y) + 0.32, y]),
      inn = ys.map((y) => [skin(1.5708, y) - 0.15, y]).reverse();
    s.surf('metal');
    radial(plate([...out, ...inn], 0.7, 0.06), C.dsteel, 1.5708);
    if (!far)
      for (const y of [18, 28, 39, 49]) {
        s.add(new BoxGeometry(1.1, 0.9, 0.5), C.steel, 0, y, skin(1.5708, y) + 0.3);
        g.add(new BoxGeometry(0.3, 0.14, 0.06), L.red, 0, y, skin(1.5708, y) + 0.58);
      }
  }
  // two keel fins on her narrow edges, swept, red at the tip; and two canards under the prow
  for (const k of [1, -1]) {
    const a = k > 0 ? 0 : Math.PI;
    s.surf('paint');
    radial(
      plate(
        [
          [R(31) - 0.25, 31.5],
          [R(13) - 0.25, 12.6],
          [5.6, 10.6],
          [6.3, 13.0],
          [5.2, 20.5],
        ],
        0.5,
        0.1,
      ),
      C.white,
      a,
    );
    radial(
      plate(
        [
          [5.62, 10.5],
          [6.55, 10.1],
          [6.75, 13.3],
          [6.3, 13.05],
        ],
        0.56,
        0.1,
      ),
      C.red,
      a,
    );
    radial(
      plate(
        [
          [R(54) - 0.2, 54.2],
          [R(50.5) - 0.2, 50.4],
          [4.3, 49.4],
          [4.5, 50.8],
        ],
        0.32,
        0.07,
      ),
      C.white,
      a,
    );
    if (!far) g.add(new BoxGeometry(0.12, 0.5, 0.2), k > 0 ? L.green : L.red, ...polar(a, 6.72, 11.7), 0, -a, 0); // (her lights: one side, the other)
  }
  // thrusters under the prow, in fours
  if (!far) {
    s.surf('metal');
    for (let i = 0; i < 4; i++) {
      const a = 0.7854 + i * 1.5708;
      s.add(new BoxGeometry(0.5, 0.8, 0.8), C.dsteel, ...polar(a, skin(a, 54.2) + 0.1, 54.2), 0, -a, 0);
      s.add(new CylinderGeometry(0.14, 0.2, 0.34, 6), C.black, ...polar(a, skin(a, 54.2) + 0.48, 54.2), 0, -a, Math.PI / 2);
    }
  }
  // the ring round her shoulder, as the fleet's ships carry: a tube on four spokes, lamps round its rim
  {
    const RY = 45.3,
      RR = 4.7;
    s.surf('paint');
    s.add(new TorusGeometry(RR, 0.42, far ? 5 : 8, far ? 16 : 32), C.white, 0, RY, 0, Math.PI / 2);
    s.surf('metal');
    for (let i = 0; i < 4; i++) {
      const a = 0.7854 + i * 1.5708;
      s.add(bar(polar(a, skin(a, RY) - 0.15, RY), polar(a, RR - 0.2, RY), 0.24, far ? 4 : 6), C.steel);
      if (!far) s.add(bar(polar(a, skin(a, RY - 2.2) - 0.1, RY - 2.2), polar(a, RR - 0.35, RY - 0.2), 0.1, 4), C.dsteel); // (a stay under each spoke)
      s.add(new CylinderGeometry(0.5, 0.5, 1.0, far ? 6 : 8), C.dsteel, ...polar(a, RR, RY)); // (where a spoke meets the ring)
    }
    const NR = far ? 8 : 16;
    for (let i = 0; i < NR; i++) {
      const a = (i / NR) * 6.2832 + 0.196;
      if (Math.abs(Math.sin(2 * a)) > 0.93) continue; // (not on a spoke's block)
      g.add(new BoxGeometry(0.1, 0.22, 0.7), L.amber, ...polar(a, RR + 0.4, RY), 0, -a, 0);
    }
  }
  // two aerials off the tip
  s.surf('metal');
  for (const k of [-1, 1]) s.add(bar([k * 0.55, 62.2, 0], [k * 1.0, 65.6, 0], 0.06, 4, 0.03), C.steel);

  // ── THE FOUR ENGINES ──────────────────────────────────────────────────────
  const EY = D + 1.3; // (the mouth of the bell, over its pit)
  for (let i = 0; i < 4; i++) {
    const a = 0.7854 + i * 1.5708,
      [x, , z] = polar(a, ER, 0);
    // the bell: hollow, dark, a little light up in the throat
    s.surf('iron');
    s.add(
      lathe(
        [
          [0.0001, 1.0],
          [1.2, 0.16],
          [1.45, 0],
          [1.5, 0.14],
          [0.86, 2.3],
          [0.0001, 2.3],
        ],
        NS,
      ),
      C.black,
      x,
      EY,
      z,
    );
    g.add(new CylinderGeometry(0.62, 0.62, 0.06, far ? 6 : 10), L.engine, x, EY + 0.9, z);
    s.surf('metal');
    s.cyl(1.07, 1.17, 0.3, x, EY + 1.5, z, C.steel, NS); // (the band the bell is hung by)
    // the pod: an intake at the top with its centre body, the fat of it, drawn in to the bell
    s.surf('paint');
    s.add(
      lathe(
        [
          [0.0001, 2.1],
          [0.95, 2.1],
          [1.55, 2.8],
          [1.95, 4.4],
          [2.05, 6.2],
          [1.92, 8.0],
          [1.66, 9.3],
          [1.5, 9.62],
          [1.3, 9.5],
          [1.24, 8.7],
          [0.0001, 8.7],
        ],
        NS,
      ),
      C.white,
      x,
      EY,
      z,
    );
    s.add(
      lathe(
        [
          [1.9, 8.05],
          [1.97, 8.05],
          [1.72, 9.28],
          [1.64, 9.28],
        ],
        NS,
      ),
      C.red,
      x,
      EY,
      z,
    ); // (the red lip)
    s.surf('iron');
    s.cyl(1.22, 1.22, 0.3, x, EY + 8.72, z, C.black, NS); // (the dark of the intake)
    s.surf('metal');
    s.add(
      lathe(
        [
          [0.0001, 8.9],
          [0.62, 8.9],
          [0.5, 9.7],
          [0.0001, 10.5],
        ],
        far ? 6 : 10,
      ),
      C.steel,
      x,
      EY,
      z,
    ); // (the centre body)
    s.cyl(2.09, 2.09, 0.22, x, EY + 6.9, z, C.steel, NS);
    s.cyl(1.72, 1.6, 0.26, x, EY + 3.0, z, C.dsteel, NS);
    // cooling vanes round the hot end
    if (!far)
      for (let k = 0; k < 10; k++) {
        const b = (k / 10) * 6.2832 + 0.314;
        if (Math.cos(b - a - Math.PI) > 0.75) continue; // (not where the pylon comes in)
        s.add(new BoxGeometry(0.62, 2.0, 0.13), C.dsteel, x + Math.cos(b) * 2.0, EY + 4.5, z + Math.sin(b) * 2.0, 0, -b, 0);
      }
    g.add(new BoxGeometry(0.1, 0.9, 0.3), L.amber, ...polar(a, ER + 2.06, EY + 6.0), 0, -a, 0); // (a lamp on its outer side)
    // the pylon: a swept blade from her side down to the pod, a strut under it, the feed line along it
    const h1 = skin(a, 22) - 0.3,
      h2 = skin(a, 14) - 0.2;
    s.surf('paint');
    radial(
      plate(
        [
          [h1, 24.2],
          [h1, 19.4],
          [ER - 1.75, EY + 4.6],
          [ER - 1.5, EY + 7.6],
        ],
        0.8,
        0.14,
      ),
      C.white,
      a,
    );
    s.surf('metal');
    radial(
      plate(
        [
          [h2, 14.6],
          [h2, 13.0],
          [ER - 1.45, EY + 3.3],
          [ER - 1.55, EY + 4.4],
        ],
        0.5,
        0.1,
      ),
      C.dsteel,
      a,
    );
    if (!far) {
      const o = [-Math.sin(a) * 0.6, 0, Math.cos(a) * 0.6],
        p0 = polar(a, skin(a, 17.5) - 0.1, 17.5),
        p1 = polar(a, ER - 1.85, EY + 5.2);
      s.surf('iron');
      s.add(bar([p0[0] + o[0], p0[1], p0[2] + o[2]], [p1[0] + o[0], p1[1], p1[2] + o[2]], 0.2, 6), C.black);
      s.surf('metal');
      s.add(new SphereGeometry(0.7, 8, 6), C.steel, ...polar(a, skin(a, 21.8) + 0.05, 21.8), 0, -a, 0, 0.6, 2.2, 1); // (the fairing where the blade meets her)
    }
  }

  // ── THE CRADLE ────────────────────────────────────────────────────────────
  // three talons that hold her by the collar, and the horn
  const talon = (a, pts, hd, thick, grip) => {
    const n = far ? 8 : 16;
    s.surf('metal');
    radial(
      limb(pts, hd, (t) => -hd(t), thick, n, far ? 0 : 0.12),
      C.dsteel,
      a,
    );
    // its back is plated in white, in lengths
    s.surf('paint');
    const NPL = far ? 1 : 5;
    for (let k = 0; k < NPL; k++) {
      const t0 = 0.06 + (k / NPL) * 0.86,
        t1 = 0.06 + ((k + 1) / NPL) * 0.86 - (far ? 0 : 0.025);
      radial(
        limb(
          pts,
          (t) => hd(t) + 0.2,
          (t) => hd(t) - 0.05,
          thick * 0.78,
          far ? 6 : 4,
          0,
          t0,
          t1,
        ),
        C.white,
        a,
      );
    }
    // a line of light up its belly
    g.add(
      limb(
        pts,
        (t) => -hd(t) + 0.03,
        (t) => -hd(t) - 0.07,
        0.3,
        far ? 6 : 12,
        0,
        0.1,
        grip ? 0.9 : 0.96,
      ),
      L.amber,
      0,
      0,
      0,
      0,
      -a,
      0,
    );
    // the foot it turns on: a block on the terrace, a pin through it between two cheeks
    const f = pts[0];
    s.surf('metal');
    s.add(new BoxGeometry(hd(0) * 2 + 0.6, 1.0, thick + 1.4), C.dsteel, ...polar(a, f[0], T + 0.5), 0, -a, 0);
    for (const k of [-1, 1]) {
      const o = (thick / 2 + 0.3) * k;
      s.add(new BoxGeometry(hd(0) * 2 + 0.6, 2.4, 0.5), C.steel, Math.cos(a) * f[0] - Math.sin(a) * o, T + 1.9, Math.sin(a) * f[0] + Math.cos(a) * o, 0, -a, 0);
    }
    s.add(new CylinderGeometry(0.5, 0.5, thick + 1.5, far ? 6 : 10), C.steel, ...polar(a, f[0], T + 2.2), Math.PI / 2, -a, 0);
    // the ram that swings it back, from the deck's edge to its belly
    const tr = grip ? 0.34 : 0.2,
      q = at(pts, tr),
      r0 = polar(a, 9.6, D + 0.5),
      r1 = polar(a, q.x - hd(tr) * 0.85, q.y),
      rm = [lerp(r0[0], r1[0], 0.58), lerp(r0[1], r1[1], 0.58), lerp(r0[2], r1[2], 0.58)];
    s.add(bar(r0, rm, 0.36, far ? 5 : 8), C.dsteel);
    s.add(bar(rm, r1, 0.2, far ? 5 : 8), C.steel);
    s.add(new BoxGeometry(1.1, 0.5, 1.1), C.dsteel, ...polar(a, 9.6, D + 0.25), 0, -a, 0);
    if (grip) {
      // the hand on her collar: a pad on her skin and two fingers round it
      const e = pts[pts.length - 1],
        hr = skin(a, e[1]);
      s.surf('paint');
      s.add(new BoxGeometry(0.5, 1.9, 2.2), C.red, ...polar(a, hr + 0.36, e[1]), 0, -a, 0);
      s.surf('metal');
      s.add(new BoxGeometry(e[0] - hr - 0.3, 0.8, thick * 0.7), C.dsteel, ...polar(a, (e[0] + hr + 0.3) / 2, e[1]), 0, -a, 0);
      if (!far)
        for (const k of [-1, 1]) {
          const o = 1.25 * k;
          s.add(
            new BoxGeometry(1.0, 1.5, 0.34),
            C.steel,
            Math.cos(a) * (hr + 0.25) - Math.sin(a) * o,
            e[1],
            Math.sin(a) * (hr + 0.25) + Math.cos(a) * o,
            0,
            -a,
            0,
          );
        }
    }
  };
  const HA = -1.5708; // (the horn stands off the canopy's side)
  for (const a of [0, 1.5708, Math.PI]) {
    const tip = skin(a, 36.4) + 1.3;
    talon(
      a,
      [
        [12.3, T + 0.9],
        [12.7, 12],
        [11.7, 22],
        [9.3, 30],
        [6.3, 34.8],
        [tip, 36.4],
      ],
      (t) => lerp(1.25, 0.5, t),
      1.5,
      true,
    );
  }
  const HORN = [
    [12.6, T + 0.9],
    [13.4, 16],
    [13.1, 30],
    [11.9, 44],
    [10.0, 55],
    [7.9, 63],
    [6.8, 67],
  ];
  const hornD = (t) => lerp(1.6, 0.34, t ** 1.15);
  talon(HA, HORN, hornD, 1.9, false);
  // the beacon on the horn's tip, on its mast
  s.surf('metal');
  s.add(bar(polar(HA, 6.8, 66.8), polar(HA, 6.8, 72.2), 0.09, 5, 0.05), C.steel);
  g.add(new SphereGeometry(0.42, 8, 6), L.red, ...polar(HA, 6.8, 72.5));
  // the crew bridge from the horn to the canopy: a floor on a truss, glazed sides, a bellows where it meets her
  {
    const y = 48.4,
      tb = tAtY(HORN, y + 1.2), // (where on the horn that height is)
      q = at(HORN, tb),
      r1 = q.x - hornD(tb) + 0.2,
      r0 = skin(HA, y + 0.8) + 0.75,
      mid = (r0 + r1) / 2,
      len = r1 - r0;
    s.surf('metal');
    s.add(new BoxGeometry(len, 0.3, 1.9), C.dsteel, ...polar(HA, mid, y), 0, -HA, 0);
    s.surf('paint');
    s.add(new BoxGeometry(len - 0.4, 0.26, 2.0), C.cream, ...polar(HA, mid, y + 2.5), 0, -HA, 0);
    for (const k of [-1, 1]) {
      const o = 0.9 * k,
        px = (r) => [Math.cos(HA) * r - Math.sin(HA) * o, 0, Math.sin(HA) * r + Math.cos(HA) * o];
      s.surf('paint');
      s.add(new BoxGeometry(len - 0.4, 0.8, 0.14), C.cream, px(mid)[0], y + 0.55, px(mid)[2], 0, -HA, 0);
      g.add(new BoxGeometry(len - 0.9, 1.25, 0.08), [0.5, 0.75, 0.9], px(mid)[0], y + 1.62, px(mid)[2], 0, -HA, 0); // (the glass, lit from inside)
      s.surf('metal');
      const NB = far ? 2 : 5;
      for (let j = 0; j <= NB; j++) {
        const r = lerp(r0 + 0.25, r1 - 0.25, j / NB);
        s.add(new BoxGeometry(0.16, 2.4, 0.2), C.steel, px(r)[0], y + 1.3, px(r)[2], 0, -HA, 0);
      }
      if (!far) s.add(bar([px(r0 + 0.4)[0], y - 0.1, px(r0 + 0.4)[2]], [px(r1)[0], y - 2.6, px(r1)[2]], 0.1, 4), C.steel); // (the stay under it, back to the horn)
    }
    s.surf('iron');
    s.add(new BoxGeometry(0.8, 2.9, 2.3), C.black, ...polar(HA, r0 - 0.15, y + 1.3), 0, -HA, 0); // (the bellows)
  }
  // the hoses: from the horn across to her side, hanging in a curve, each to a plate on her skin
  if (!far) {
    for (const [y, off] of [
      [29.5, 0.75],
      [39.6, -0.75],
    ]) {
      const tb = tAtY(HORN, y + 2.4),
        q = at(HORN, tb),
        o = [-Math.sin(HA) * off, 0, Math.cos(HA) * off],
        p = (r, yy) => {
          const c = polar(HA, r, yy);
          return [c[0] + o[0], c[1], c[2] + o[2]];
        },
        r1 = q.x - hornD(tb),
        r0 = skin(HA, y) + 0.1,
        P = [0, 0.25, 0.5, 0.75, 1].map((t) => p(lerp(r0, r1, t), lerp(y, q.y, t) - Math.sin(t * Math.PI) * 2.2));
      s.surf('iron');
      for (let j = 0; j < P.length - 1; j++) s.add(bar(P[j], P[j + 1], 0.22, 6), C.black);
      for (let j = 1; j < P.length - 1; j++) s.add(new SphereGeometry(0.24, 6, 5), C.black, ...P[j]);
      s.surf('metal');
      s.add(new BoxGeometry(0.4, 1.0, 1.0), C.steel, ...p(r0 + 0.05, y), 0, -HA, 0);
      s.add(new BoxGeometry(0.5, 1.0, 1.0), C.steel, ...p(r1 - 0.1, q.y), 0, -HA, 0);
    }
  }

  // ── ON THE TERRACE ────────────────────────────────────────────────────────
  // two propellant spheres, one each side of the horn's foot, on ring stands, banded, frosted, piped to the horn
  for (const k of [-1, 1]) {
    const a = HA + k * 0.46,
      c = polar(a, 12.75, T + 2.25);
    s.surf('metal');
    s.cyl(1.05, 1.25, 0.75, c[0], T, c[2], C.dsteel, far ? 6 : 10);
    s.surf('paint');
    s.add(new SphereGeometry(1.6, far ? 8 : 14, far ? 6 : 10), C.white, ...c);
    s.surf('metal');
    s.add(new TorusGeometry(1.62, 0.07, 4, far ? 10 : 18), C.steel, c[0], c[1], c[2], Math.PI / 2);
    s.cyl(0.3, 0.3, 0.5, c[0], c[1] + 1.5, c[2], C.steel, 6);
    if (!far) {
      const top = [c[0], c[1] + 1.9, c[2]],
        h = polar(HA + k * 0.07, 12.7, T + 4.6);
      s.add(bar(top, [lerp(top[0], h[0], 0.5), top[1] + 0.5, lerp(top[2], h[2], 0.5)], 0.13, 5), C.steel);
      s.add(bar([lerp(top[0], h[0], 0.5), top[1] + 0.5, lerp(top[2], h[2], 0.5)], h, 0.13, 5), C.steel);
      g.add(new BoxGeometry(0.2, 0.2, 0.2), L.cyan, c[0], c[1] + 2.1, c[2]);
    }
  }
  // lamp posts on the terrace between the talons, looking in at her
  for (let i = 0; i < 4; i++) {
    const a = 0.7854 + i * 1.5708 + 0.52,
      p = polar(a, 13.9, T);
    s.surf('metal');
    s.add(bar(p, [p[0], T + 5.2, p[2]], 0.12, 5, 0.08), C.dsteel);
    s.add(new BoxGeometry(0.5, 0.7, 1.3), C.dsteel, ...polar(a, 13.75, T + 5.5), 0, -a, 0);
    g.add(new BoxGeometry(0.08, 0.5, 1.1), L.white, ...polar(a, 13.47, T + 5.5), 0, -a, 0);
  }
  // the stair up from the ground, with its rails, and a door in the wall of the deck at its head
  {
    const a = 0.7854 + 1.5708 - 0.42,
      NST = far ? 4 : 8,
      tread = 4.4 / NST,
      rise = (T + 0.05) / NST;
    s.surf('concrete');
    for (let k = 0; k < NST; k++) {
      const r = 14.7 + tread / 2 + (NST - 1 - k) * tread,
        h = (k + 1) * rise;
      s.add(new BoxGeometry(tread + 0.07, h + 1.5, 2.4), C.concrete, ...polar(a, r, (h - 1.5) / 2), 0, -a, 0);
    }
    if (!far) {
      s.surf('metal');
      for (const k of [-1, 1]) {
        const o = 1.1 * k,
          px = (r, y) => [Math.cos(a) * r - Math.sin(a) * o, y, Math.sin(a) * r + Math.cos(a) * o];
        s.add(bar(px(18.85, rise + 1.05), px(14.9, T + 1.05), 0.06, 4), C.steel);
        for (const [r, y] of [
          [18.85, rise],
          [16.9, 4 * rise + 0.25],
          [14.9, T],
        ])
          s.add(bar(px(r, y), px(r, y + 1.05), 0.06, 4), C.steel);
      }
    }
    s.surf('metal');
    s.add(new BoxGeometry(0.3, 1.45, 1.3), C.dsteel, ...polar(a, 10.86, T + 0.72), 0, -a, 0);
    g.add(new BoxGeometry(0.06, 0.16, 0.8), L.amber, ...polar(a, 11.04, T + 1.55), 0, -a, 0);
  }
  s.surf(null);
}
