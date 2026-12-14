// THE SPOIL LINE on Old Pockmark (Dreadnought.js `_spoilLine`): the belt conveyor that carries what the auger cuts out across
// the rock, beside the road from the end of The Auger, over the Regolith Rollers and the Ejecta Field, to the head house where
// it drops the ore on its heap. (r12, DRE-G6, from the owner's graphics card: "s 6300-7500: for 1.2 km every frame shows the
// same picture: an asteroid cloud ahead, one white point light right, low beige rock left. Nothing near the road." The owner:
// "always think of what the prop represents, what it is thematically, and if it's position makes sense".) A mine moves its
// spoil: this is the thing that does it, and it runs where the auger's cut leads.
//
// `conveyorSpan(s, g, far)`: ONE SPAN, 16 m, in its own frame: X across, Y up, Z along it, the belt's face at y = 0 from z = 0 to
// z = 16. Its cap beam is at z = 0, on a trestle built to the rock by the scenery (`conveyorTrestle`: legs, braces, diagonals,
// footings, as tall as each station asks, over a crater too). Between: the two
// channel stringers, the troughing idlers (a flat roller and two winged ones on a frame) every 3.2 m, the troughed belt in
// three strips with the return belt under it, the ore heaped along the belt with a few hot glints in it, and on its +X side the
// walkway: its grating, toe board, yellow stanchions and rails, and a work lamp. The scenery lays the spans end to end with a
// basis whose Z is the whole step to the next station, so the legs stay plumb and the belt follows the ground.
//
// `conveyorEnd(s, g, far, head)`: the house at either end, facing +Z (the line comes in from -Z): the platform (on two trestles
// the scenery builds to the rock), the plated drive house with its roof, the motor and its finned casing, the drum; at the HEAD the
// chute down to the heap; at the TAIL the hopper the ore is tipped into. `spoilHeap(s, g)`: the heap under the head chute.
import { BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Quaternion, Vector3 } from 'three';

const STEEL = 0x7c858f,
  DARK = 0x343a42,
  HULL = 0x5c636c,
  BLACK = 0x16181c,
  YELLOW = 0xf2c230,
  ORE = 0x5d4c3e,
  SPOIL = 0x75665a,
  HOT = [3.4, 1.4, 0.3],
  AMBER = [3.6, 1.9, 0.5];
const UP = new Vector3(0, 1, 0);

const hash = (a, b) => {
  const h = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return h - Math.floor(h);
};
const bar = (s, col, a, b, w, d = w) => {
  const v = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    L = v.length(),
    geo = new BoxGeometry(w, L, d);
  geo.translate(0, L / 2, 0);
  geo.applyQuaternion(new Quaternion().setFromUnitVectors(UP, v.normalize()));
  geo.translate(a[0], a[1], a[2]);
  s.add(geo, col);
};
const tube = (s, col, a, b, r, n = 4) => {
  const v = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    L = v.length(),
    geo = new CylinderGeometry(r, r, L, n);
  geo.translate(0, L / 2, 0);
  geo.applyQuaternion(new Quaternion().setFromUnitVectors(UP, v.normalize()));
  geo.translate(a[0], a[1], a[2]);
  s.add(geo, col);
};
// a solid lofted through sections along Z (each a convex outline [x, y] with the same count), ends closed, faces outward: each
// face is judged against the middle of the two sections it joins (a long ridge and a steep chute alike)
const lofted = (rings) => {
  const out = [],
    P = rings.map((r) => r.pts.map((q) => [q[0], q[1], r.z])),
    K = P[0].length,
    mid = (R) => R.reduce((a, q) => [a[0] + q[0] / R.length, a[1] + q[1] / R.length, a[2] + q[2] / R.length], [0, 0, 0]);
  const face = (a, b, d, c) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
      nn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
      m = [(a[0] + b[0] + d[0]) / 3 - c[0], (a[1] + b[1] + d[1]) / 3 - c[1], (a[2] + b[2] + d[2]) / 3 - c[2]];
    if (Math.abs(nn[0]) + Math.abs(nn[1]) + Math.abs(nn[2]) < 1e-12) return;
    out.push(...a, ...(nn[0] * m[0] + nn[1] * m[1] + nn[2] * m[2] < 0 ? [...d, ...b] : [...b, ...d]));
  };
  for (let i = 1; i < P.length; i++) {
    const c = mid(P[i - 1].concat(P[i]));
    for (let k = 0; k < K; k++) {
      const a = P[i - 1][k],
        b = P[i - 1][(k + 1) % K],
        d = P[i][k],
        e = P[i][(k + 1) % K];
      face(a, b, e, c);
      face(a, e, d, c);
    }
  }
  for (const [R, Q] of [
    [P[0], P[1]],
    [P[P.length - 1], P[P.length - 2]],
  ]) {
    const c = mid(R),
      q = mid(Q),
      cc = [c[0] - (q[0] - c[0]), c[1] - (q[1] - c[1]), c[2] - (q[2] - c[2])];
    // (an end cap: outward is away from the next section; judged from a point mirrored past it)
    const cap = [2 * c[0] - cc[0], 2 * c[1] - cc[1], 2 * c[2] - cc[2]];
    for (let k = 1; k < K - 1; k++) face(R[0], R[k], R[k + 1], cap);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(out, 3));
  geo.computeVertexNormals();
  return geo;
};

// A TRESTLE, built to the rock: `depth` metres from the belt down to the rock under it. Two legs splayed 1 in 10 from under the
// cap beam, a brace across every 4 m with crossed diagonals between, and a footing block at each foot, half in the rock. In its
// own frame (X across); the scenery merges them all into one mesh, each exactly as tall as its place asks.
export function conveyorTrestle(s, depth, w = 1.45, z = 0) {
  const top = -1.25,
    bot = -depth,
    lx = (y) => w + (top - y) * 0.1;
  s.surf('metal');
  for (const k of [-1, 1]) bar(s, STEEL, [k * w, top, z], [k * lx(bot - 0.4), bot - 0.4, z], 0.36);
  const ys = [];
  for (let y = top - 3.6; y > bot + 1.2; y -= 4) ys.push(y);
  for (const y of ys) s.add(new BoxGeometry(lx(y) * 2 + 0.1, 0.22, 0.22), STEEL, 0, y, z);
  for (let i = 0; i < ys.length; i++) {
    const y0 = i ? ys[i - 1] : top - 0.15,
      y1 = ys[i],
      e = i % 2 ? 1 : -1;
    bar(s, STEEL, [e * lx(y0) * 0.97, y0, z], [-e * lx(y1) * 0.97, y1, z], 0.14);
  }
  s.surf('concrete');
  for (const k of [-1, 1]) s.add(new BoxGeometry(1.3, 0.8, 1.3), 0x8d8a84, k * lx(bot), bot, z);
  s.surf(null);
}

export function conveyorSpan(s, g, far) {
  s.surf('metal');
  // the cap beam over the trestle (the trestle under it is built to the rock by the scenery: `conveyorTrestle`)
  s.add(new BoxGeometry(4.1, 0.4, 0.6), DARK, 0.35, -1.12, 0);
  // the stringers, the return belt between them
  for (const k of [-1, 1]) s.add(new BoxGeometry(0.22, 0.6, 16), DARK, k * 1.2, -0.62, 8);
  s.surf('cloth');
  s.add(new BoxGeometry(1.5, 0.05, 16), BLACK, 0, -0.74, 8);
  // the troughed belt
  s.add(new BoxGeometry(0.7, 0.06, 16), BLACK, 0, 0, 8);
  for (const k of [-1, 1]) s.add(new BoxGeometry(0.55, 0.06, 16), BLACK, k * 0.597, 0.12, 8, 0, 0, k * 0.45);
  s.surf('metal');
  // the idlers
  if (!far)
    for (let z = 1.6; z < 16; z += 3.2) {
      s.add(new BoxGeometry(2.3, 0.12, 0.16), DARK, 0, -0.3, z);
      s.add(new CylinderGeometry(0.1, 0.1, 0.66, 6), STEEL, 0, -0.13, z, 0, 0, Math.PI / 2);
      for (const k of [-1, 1]) {
        s.add(new CylinderGeometry(0.1, 0.1, 0.5, 6), STEEL, k * 0.62, -0.01, z, 0, 0, Math.PI / 2 + k * 0.45);
        s.add(new BoxGeometry(0.1, 0.5, 0.12), DARK, k * 0.98, -0.12, z);
      }
    }
  // the ore along the belt: a ridge of broken rock, uneven, with a few hot glints in it
  s.surf('rock');
  {
    const rings = [];
    for (let i = 0; i <= 8; i++) {
      const z = (i / 8) * 16,
        h = 0.2 + 0.2 * hash(i, 3.1),
        w = 0.22 + 0.1 * hash(i, 7.7);
      rings.push({
        z,
        pts: [
          [-0.52, 0.06],
          [0.52, 0.06],
          [w, h + 0.06],
          [-w * 0.8, h * 0.9 + 0.06],
        ],
      });
    }
    s.add(lofted(rings), ORE);
  }
  s.surf('metal');
  for (let i = 0; i < 3; i++)
    g.box(0.12, 0.06, 0.12, (hash(i, 1.3) - 0.5) * 0.3, 0.22 + 0.1 * hash(i, 2.2), 2 + i * 5.1 + hash(i, 4.4) * 2, [HOT[0] * 0.5, HOT[1] * 0.5, HOT[2] * 0.5]);
  // the walkway on the +X side
  s.add(new BoxGeometry(0.95, 0.06, 16), STEEL, 1.88, -0.95, 8);
  if (far) {
    s.surf(null);
    return;
  }
  s.add(new BoxGeometry(0.05, 0.16, 16), DARK, 2.34, -0.84, 8);
  s.surf('paint');
  for (const z of [0.3, 5.6, 10.9]) bar(s, YELLOW, [2.33, -0.95, z], [2.33, 0.15, z], 0.07);
  for (const y of [0.15, -0.4]) tube(s, YELLOW, [2.33, y, 0], [2.33, y, 16], y > 0 ? 0.04 : 0.03);
  s.surf('metal');
  // its work lamp, on the first stanchion, lighting the belt
  s.add(new BoxGeometry(0.28, 0.18, 0.28), DARK, 2.25, 0.24, 0.3);
  g.box(0.2, 0.05, 0.2, 2.25, 0.105, 0.3, AMBER);
  s.surf(null);
}

export function conveyorEnd(s, g, far, head) {
  s.surf('metal');
  // the platform (its two trestles, at z = 0.6 and 6.4, are built to the rock by the scenery)
  s.add(new BoxGeometry(6.6, 0.3, 7.6), DARK, 0, -1.3, 3.5);
  // the drive house over the drum: plated walls, a roof with its overhang, a door, a window lit
  // (r14: the walls' plating is the hull surface's courses and fasteners on the house's own faces: eighteen raised plates were
  //  216 triangles of the same thing; corner posts and a sill band give the house its frame)
  s.surf('hull');
  s.add(new BoxGeometry(3.8, 3.2, 4.6), HULL, 0, 0.45, 3.6);
  s.surf('metal');
  if (!far) {
    for (const x of [-1.95, 1.95]) for (const z of [1.25, 5.95]) s.add(new BoxGeometry(0.2, 3.2, 0.2), DARK, x, 0.45, z);
    s.add(new BoxGeometry(4.0, 0.25, 4.8), DARK, 0, -1.02, 3.6);
    // the platform's handrail along its open side and its far end (posts, top and knee rails), a roof ventilator on its curb
    for (const z of [0.1, 2.0, 3.9, 5.6, 7.15]) s.add(new BoxGeometry(0.07, 1.05, 0.07), STEEL, 3.2, -0.62, z);
    for (const y of [-0.12, -0.62]) s.add(new BoxGeometry(0.06, 0.06, 7.1), STEEL, 3.2, y, 3.62);
    for (const x of [-2.6, -0.9, 0.9, 2.6]) s.add(new BoxGeometry(0.07, 1.05, 0.07), STEEL, x, -0.62, 7.15);
    for (const y of [-0.12, -0.62]) s.add(new BoxGeometry(6.4, 0.06, 0.06), STEEL, 0, y, 7.15);
    s.add(new BoxGeometry(6.6, 0.12, 0.06), YELLOW, 0, -1.09, 7.31); // (the toe board's hazard edge)
    s.add(new CylinderGeometry(0.34, 0.38, 0.55, 8), DARK, -0.8, 2.95, 4.6);
    s.add(new CylinderGeometry(0.5, 0.42, 0.12, 8), STEEL, -0.8, 3.27, 4.6);
  }
  s.add(new BoxGeometry(4.4, 0.3, 5.3), DARK, 0, 2.2, 3.6);
  s.add(new BoxGeometry(3.6, 0.35, 4.4), DARK, 0, 2.5, 3.6);
  s.add(new BoxGeometry(0.16, 2.0, 1.0), DARK, 2.0, -0.15, 2.4);
  g.box(0.08, 0.6, 1.2, 2.06, 0.6, 4.6, [1.9, 1.35, 0.6]);
  s.add(new BoxGeometry(0.12, 0.12, 1.4), DARK, 2.06, 1.0, 4.6);
  // the motor and its finned casing on the platform beside the house, and the drum's axle coming through
  s.add(new CylinderGeometry(0.7, 0.7, 1.8, 10), DARK, -2.7, -0.45, 4.6, 0, 0, Math.PI / 2);
  if (!far) for (let i = 0; i < 6; i++) s.add(new BoxGeometry(0.06, 1.6, 1.6), STEEL, -3.35 + i * 0.25, -0.45, 4.6);
  s.add(new CylinderGeometry(0.22, 0.22, 1.2, 8), STEEL, -1.9, -0.45, 4.6, 0, 0, Math.PI / 2);
  // the belt going in under the house's open end
  s.surf('cloth');
  s.add(new BoxGeometry(1.5, 0.06, 1.5), BLACK, 0, 0, 0.75);
  s.surf('metal');
  if (head) {
    // the chute out of the house's far end, down to the heap
    s.add(
      lofted([
        {
          z: 5.6,
          pts: [
            [-0.9, -1.0],
            [0.9, -1.0],
            [0.9, 0.6],
            [-0.9, 0.6],
          ],
        },
        {
          z: 9.6,
          pts: [
            [-0.8, -5.6],
            [0.8, -5.6],
            [0.8, -4.2],
            [-0.8, -4.2],
          ],
        },
      ]),
      DARK,
    );
    if (!far) bar(s, STEEL, [0, -1.45, 6.8], [0, -3.6, 7.9], 0.24); // (its hanger off the platform)
    g.box(0.5, 0.08, 0.5, 0, -5.66, 9.6, [HOT[0] * 0.5, HOT[1] * 0.5, HOT[2] * 0.5]);
  } else {
    // the hopper the ore is tipped into, over the belt's tail, on its frame
    s.add(new CylinderGeometry(2.6, 0.9, 2.8, 4, 1, false, Math.PI / 4), DARK, 0, 3.6, -2.2);
    s.add(new BoxGeometry(1.0, 2.0, 1.0), DARK, 0, 1.2, -2.2); // (its spout, down to the belt)
    s.add(new BoxGeometry(3.9, 0.3, 3.9), STEEL, 0, 5.05, -2.2);
    s.surf('rock');
    s.add(new CylinderGeometry(1.6, 2.4, 0.5, 4, 1, false, Math.PI / 4), ORE, 0, 5.0, -2.2);
    s.surf('metal');
    for (const x of [-2.0, 2.0]) for (const z of [-4.2, -0.2]) bar(s, STEEL, [x, -1.15, z], [x, 5.0, z], 0.26);
    s.add(new BoxGeometry(6.6, 0.3, 4.6), DARK, 0, -1.3, -2.0);
  }
  // lamps on the house's corners
  for (const x of [-2.0, 2.0]) {
    s.add(new BoxGeometry(0.3, 0.2, 0.3), DARK, x, 2.0, 6.0);
    g.box(0.22, 0.06, 0.22, x, 1.86, 6.0, AMBER);
  }
  s.surf(null);
}

// THE HEAP under the head chute: broken spoil settled at its angle of repose (a low cone, its slope lumpy, its crest where the
// chute drops onto it), with lumps of ore and spoil rolled down round its foot. (It was a rounded rock: a boulder, not a heap.)
// THE HEAP (r13, DRE-H11, the reviewer: "a low faceted cone with five round blobs round its foot; flat facets read low-poly").
// Now a tipped heap as spoil lies: a cone at the angle of repose built as a fine radial mesh, smooth, its flanks cut by the
// gullies where loose spoil has run down, slumped in lobes, a dished top where the chute drops its load; dark and fresh at
// the top (with a few hot glints of ore), paler and weathered towards the foot, its toe running out in an apron; and the
// blocks that rolled down lying round the toe, more and bigger on the side the chute throws to. Radius 6.6, 4.6 high.
export function spoilHeap(s, g) {
  s.surf('rock');
  const R = 6.6,
    H = 4.6,
    NR = 11,
    NA = 30,
    pos = [],
    col = [],
    idx = [],
    fresh = [0.3, 0.25, 0.21],
    old = [0.5, 0.44, 0.38],
    hgt = (r, a) => {
      const q = r / R,
        lobe = 0.18 * Math.sin(a * 3 + 1.1) + 0.1 * Math.sin(a * 5 + 2.3), // (slumped lobes)
        gully = Math.pow(Math.abs(Math.sin(a * 7.5 + Math.sin(a * 2) * 0.8)), 6) * 0.35 * Math.sin(Math.PI * Math.min(1, q)), // (run-down gullies)
        qq = q / (1 + lobe * 0.25);
      let h = qq < 1 ? H * (1 - Math.pow(qq, 1.15)) : H * 0.06 * Math.max(0, 1 - (qq - 1) / 0.2);
      if (q < 0.14) h -= 0.35 * (1 - q / 0.14); // (the dish under the chute)
      return h - gully + 0.08 * (hash(Math.round(r * 7), Math.round(a * 30)) - 0.5) * (1 - q * 0.5);
    };
  for (let i = 0; i <= NR; i++) {
    const r = (i / NR) * R * 1.2;
    for (let j = 0; j < NA; j++) {
      const a = (j / NA) * Math.PI * 2,
        y = Math.max(-0.15, hgt(r, a)),
        t = Math.min(1, r / (R * 1.05)),
        w = 0.88 + 0.24 * hash(i, j);
      pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
      col.push(...[0, 1, 2].map((c) => (fresh[c] + (old[c] - fresh[c]) * t * t) * w));
    }
  }
  for (let i = 0; i < NR; i++)
    for (let j = 0; j < NA; j++) {
      const A = i * NA + j,
        B = i * NA + ((j + 1) % NA),
        C = A + NA,
        D = B + NA;
      idx.push(A, B, C, B, D, C); // (faces up and out)
    }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  s.add(geo, [1, 1, 1], 0, -0.1, 0);
  // the blocks that rolled down, round the toe and a few on the flanks
  for (let i = 0; i < 16; i++) {
    const a = i * 0.83 + 0.3 + hash(i, 9) * 0.4,
      flank = i % 5 === 4,
      r = flank ? R * (0.45 + hash(i, 3) * 0.3) : R * (0.95 + hash(i, 5) * 0.3),
      sz = flank ? 0.25 + hash(i, 2) * 0.2 : 0.3 + hash(i, 2) * 0.55 * (Math.cos(a) > 0 ? 1.3 : 0.8),
      y = Math.max(0, hgt(r, a)) - sz * 0.35;
    s.rock(sz, Math.cos(a) * r, y, Math.sin(a) * r, i % 3 ? SPOIL : ORE, 1, 0.7, 1, 20 + i, 1, 0.4);
  }
  // a few glints of ore near the top, where the load lands fresh
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.2,
      r = R * (0.12 + hash(i, 7) * 0.3);
    g.box(0.12, 0.05, 0.1, Math.cos(a) * r, hgt(r, a) - 0.01, Math.sin(a) * r, HOT);
  }
  s.surf(null);
}
