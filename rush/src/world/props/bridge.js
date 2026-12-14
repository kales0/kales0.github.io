// THE ADMIRAL'S TOWER on the flagship's hull beside the Conning Loop (Dreadnought.js `bridge`; Broadside.js stands it at the
// loop and puts the two radars on its radar deck at (-5, 44, -8) and (5, 44, 12), and nothing else of it may change that).
// (r12, DRE-G3, from the owner's graphics card: "the bridge tower is stacked plain boxes with a dome/mast on top. On its props
// sheet it is 5 stacked boxes with window dots. Reads as a prototype at speed." The owner's bar: "windows with depth,
// antennae, railings, plating seams, lit bridge deck, structure that looks functional"; "mechanicaly stuff need to LOOK
// functional, and have layers and depth, we want subtle lighting integrated into designs".)
//
// What it is now, from the foot up (X across the ship, the road loops past at -X; Y up; Z forward):
//  - THE BASE TIER (0-16 m) and THE OFFICE TIER (16-30 m): chamfered armoured blocks, every face and chamfer under armour
//    plates with dark seams. Their windows are SET IN: the plating stops round each band of windows, so the glass lies a hand
//    behind the plates; each band has its dark recess, its mullions standing out between the panes, a sill under it and a deep
//    hood with a drip lip over it. The panes are lit unevenly (some rooms bright, some dim, some dark).
//  - THE STAIR up the base tier's road side: four flights in two lanes with their landings, stringers, treads, handrails and
//    the brackets that hold them to the wall, from the door at its foot to the walkway on the base tier's roof.
//  - THE WALKWAY round the base tier's roof, railed, with four floodlights on posts lighting the tower.
//  - THE FLAG BRIDGE (30-36.5 m): glass right round, raked outward, in its frames, the deck behind it lit from the deckhead
//    (brighter at the top of each pane), a plated bulkhead under the glass, a visor roof over it with lamps under its eaves,
//    corner posts; its wings out each side on their braces, railed, with a point-defence mount and a navigation lamp on each.
//  - THE CHART TIER (36.5-43 m), plated, one band of set-in windows; over it the RADAR DECK on six brackets, railed, a
//    lamp at each corner, a radome on its pedestal, two whip aerials.
//  - THE MAST: three legs of lattice to 74 m, its yards and lamps, two aerial wires down to the deck (laid clear of where the
//    dishes sweep: 10.4 m round each radar's axis above 50 m).
//  - ON HER AFTER FACE the two ribbed radiators on their trunk; pipes with their clamps up the base tier; hatches; a ladder.
import { BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Quaternion, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { Geo } from '../Geo.js';
import { plates } from '../scenery/Broadside.js';

const C = { hull: 0x5c636c, dhull: 0x343a42, plate: 0x7c858f, red: 0xb8322a, cream: 0xe6e0d2, black: 0x16181c, yellow: 0xf2c230 };
const LAMP = { red: [3.4, 0.5, 0.3], green: [0.5, 3.2, 1.0], white: [3.0, 2.9, 2.6], amber: [3.6, 1.9, 0.5] };
const UP = new Vector3(0, 1, 0);

const hash = (a, b) => {
  const h = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return h - Math.floor(h);
};
const along = (geo, a, b) => {
  const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    L = d.length();
  geo.translate(0, L / 2, 0);
  geo.applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.normalize()));
  geo.translate(a[0], a[1], a[2]);
  return geo;
};
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
const bar = (s, col, a, b, w, d = w) => s.add(along(new BoxGeometry(w, dist(a, b), d), a, b), col);
const tube = (s, col, a, b, r, n = 6, rb = r) => s.add(along(new CylinderGeometry(rb, r, dist(a, b), n), a, b), col);

// A CHAMFERED PRISM along Z: section [x, y] corners (convex), from z0 to z1, ends closed, faces outward.
const prism = (sec, z0, z1) => {
  const out = [],
    c = [0, 0, (z0 + z1) / 2];
  for (const q of sec) {
    c[0] += q[0] / sec.length;
    c[1] += q[1] / sec.length;
  }
  const face = (a, b, d) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
      n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
      m = [(a[0] + b[0] + d[0]) / 3 - c[0], (a[1] + b[1] + d[1]) / 3 - c[1], (a[2] + b[2] + d[2]) / 3 - c[2]];
    if (Math.abs(n[0]) + Math.abs(n[1]) + Math.abs(n[2]) < 1e-9) return;
    out.push(...a, ...(n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0 ? [...d, ...b] : [...b, ...d]));
  };
  const A = sec.map((q) => [q[0], q[1], z0]),
    B = sec.map((q) => [q[0], q[1], z1]),
    K = sec.length;
  for (let k = 0; k < K; k++) {
    const k2 = (k + 1) % K;
    face(A[k], A[k2], B[k2]);
    face(A[k], B[k2], B[k]);
  }
  for (const R of [A, B]) for (let k = 1; k < K - 1; k++) face(R[0], R[k], R[k + 1]);
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(out, 3));
  geo.computeVertexNormals();
  return geo;
};

// A FACE of a block: origin o (at y = 0), u its horizontal direction along the face, n its outward normal (both on an axis)
const faceOf = (o, u, n, len) => ({ o, u, n, len, P: (uu, y, off = 0) => [o[0] + u[0] * uu + n[0] * off, y, o[2] + u[2] * uu + n[2] * off] });
// a box laid on a face: from u0 to u1 along it, y0 to y1, o0 to o1 out from it
const fbox = (s, F, u0, u1, y0, y1, o0, o1, col) => {
  const c = F.P((u0 + u1) / 2, (y0 + y1) / 2, (o0 + o1) / 2),
    alongX = Math.abs(F.u[0]) > 0.5;
  s.add(new BoxGeometry(alongX ? u1 - u0 : o1 - o0, y1 - y0, alongX ? o1 - o0 : u1 - u0), col, c[0], c[1], c[2]);
};
const platesOn = (s, F, u0, u1, y0, y1, col, pu = 4.5, pv = 4.2) => {
  if (u1 - u0 < 0.5 || y1 - y0 < 0.4) return;
  // (r14, JOB 1: the plates were raised boxes, 12 triangles each and 751 of them on the tower; now the `panel` decal tiled over
  //  the wall's own face, one quad a run: the same courses, seams and screws, the windows' hoods, sills and mullions still built)
  const c = F.P((u0 + u1) / 2, (y0 + y1) / 2, 0);
  s.decal('panel', u1 - u0, y1 - y0, c[0], c[1], c[2], {
    n: F.n,
    rep: [Math.max(1, Math.round((u1 - u0) / pu)), Math.max(1, Math.round((y1 - y0) / pv))],
    col,
  });
};
// A BAND OF WINDOWS SET INTO A FACE, from ua to ub, glass from yb to yb + 1.5 (the plating is kept off yb - 0.3 .. yb + 1.8)
const windows = (s, g, F, yb, ua, ub, seed) => {
  fbox(s, F, ua, ub, yb - 0.3, yb + 1.8, -0.06, 0.05, C.black); // the recess
  const n = Math.max(1, Math.floor((ub - ua) / 2.1)),
    p = (ub - ua) / n;
  for (let i = 0; i < n; i++) {
    const h = hash(seed + i * 3.1, yb),
      f = h < 0.18 ? 0.08 : h < 0.4 ? 0.35 : 0.6 + 0.4 * hash(seed, i),
      u = ua + (i + 0.5) * p;
    fbox(g, F, u - p / 2 + 0.14, u + p / 2 - 0.14, yb, yb + 1.5, 0.07, 0.1, [1.9 * f, 1.35 * f, 0.62 * f]);
  }
  for (let i = 0; i <= n; i++) fbox(s, F, ua + i * p - 0.13, ua + i * p + 0.13, yb - 0.08, yb + 1.6, 0, 0.3, C.dhull); // mullions
  fbox(s, F, ua - 0.1, ub + 0.1, yb - 0.3, yb - 0.08, 0, 0.5, C.plate); // sill
  fbox(s, F, ua - 0.25, ub + 0.25, yb + 1.58, yb + 1.8, 0, 0.95, C.dhull); // hood
  fbox(s, F, ua - 0.25, ub + 0.25, yb + 1.36, yb + 1.62, 0.8, 0.95, C.dhull); // its drip lip
};
// A PLATED WALL with its window bands: rows [{ yb, ua, ub }]
const wall = (s, g, F, y0, yt, rows, col, seed) => {
  const r = rows.slice().sort((a, b) => a.yb - b.yb);
  let y = y0;
  for (const w of r) {
    platesOn(s, F, 0, F.len, y, w.yb - 0.3, col);
    platesOn(s, F, 0, w.ua - 0.25, w.yb - 0.3, w.yb + 1.8, col, 4.5, 3);
    platesOn(s, F, w.ub + 0.25, F.len, w.yb - 0.3, w.yb + 1.8, col, 4.5, 3);
    windows(s, g, F, w.yb, w.ua, w.ub, seed + w.yb);
    y = w.yb + 1.8;
  }
  platesOn(s, F, 0, F.len, y, yt, col);
};
// A TIER: the chamfered block, its four walls (rows by face: px, nx, pz, nz) and its two long chamfers plated
const tier = (s, g, x0, x1, y0, y1, z0, z1, ch, col, rows, seed) => {
  s.add(
    prism(
      [
        [x0, y0],
        [x1, y0],
        [x1, y1 - ch],
        [x1 - ch, y1],
        [x0 + ch, y1],
        [x0, y1 - ch],
      ],
      z0,
      z1,
    ),
    col,
  );
  const yt = y1 - ch,
    F = {
      px: faceOf([x1, 0, z0], [0, 0, 1], [1, 0, 0], z1 - z0),
      nx: faceOf([x0, 0, z1], [0, 0, -1], [-1, 0, 0], z1 - z0),
      pz: faceOf([x1, 0, z1], [-1, 0, 0], [0, 0, 1], x1 - x0),
      nz: faceOf([x0, 0, z0], [1, 0, 0], [0, 0, -1], x1 - x0),
    };
  for (const k of ['px', 'nx', 'pz', 'nz']) wall(s, g, F[k], y0, yt, rows[k] || [], col, seed + k.length * 7 + (k[1] === 'x' ? 1 : 2));
  const r2 = Math.SQRT1_2;
  for (const k of [-1, 1]) {
    const xe = k > 0 ? x1 : x0;
    s.decal('panel', z1 - z0, ch * Math.SQRT2, xe - (k * ch) / 2, (yt + y1) / 2, (z0 + z1) / 2, {
      n: [k * r2, r2, 0],
      up: [-k * r2, r2, 0],
      rep: [Math.max(1, Math.round((z1 - z0) / 4.5)), 1],
      col,
    });
  }
  // a frame standing out up each corner
  for (const z of [z0 + 0.35, z1 - 0.35]) for (const x of [x0 - 0.15, x1 + 0.15]) s.box(0.5, yt - y0, 0.7, x, y0, z, C.dhull);
  return F;
};
// A RAIL along a run of points (x, z) at deck height y: stanchions at each point, a top rail and a knee rail
const rail = (s, pts, y, h = 1.1) => {
  for (const [x, z] of pts) bar(s, C.plate, [x, y - 0.05, z], [x, y + h, z], 0.09);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1],
      b = pts[i];
    for (const yy of [y + h, y + h * 0.5]) tube(s, C.plate, [a[0], yy, a[1]], [b[0], yy, b[1]], yy > y + h * 0.7 ? 0.055 : 0.04, 4);
  }
};
const run = (a, b, step = 2.4) => {
  const n = Math.max(1, Math.round(dist([a[0], 0, a[1]], [b[0], 0, b[1]]) / step)),
    out = [];
  for (let i = 0; i <= n; i++) out.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
  return out;
};
// A FLIGHT OF STAIRS in a lane at x, from (z0, y0) to (z1, y1), 1.2 m wide: two stringers, the treads, a handrail on side `hk`
const flight = (s, x, z0, y0, z1, y1, hk) => {
  for (const e of [-0.6, 0.6]) bar(s, C.dhull, [x + e, y0 - 0.15, z0], [x + e, y1 - 0.15, z1], 0.12, 0.32);
  const n = Math.round((y1 - y0) / 0.3);
  for (let i = 1; i < n; i++) {
    const t = i / n;
    s.add(new BoxGeometry(1.16, 0.06, 0.34), C.plate, x, y0 + (y1 - y0) * t - 0.03, z0 + (z1 - z0) * t);
  }
  const hx = x + hk * 0.6;
  for (const t of [0.05, 0.5, 0.95])
    bar(s, C.plate, [hx, y0 + (y1 - y0) * t - 0.1, z0 + (z1 - z0) * t], [hx, y0 + (y1 - y0) * t + 1.0, z0 + (z1 - z0) * t], 0.08);
  tube(s, C.plate, [hx, y0 + 0.05 * (y1 - y0) + 1.0, z0 + (z1 - z0) * 0.05], [hx, y0 + 0.95 * (y1 - y0) + 1.0, z0 + (z1 - z0) * 0.95], 0.05, 4);
};
// A LANDING: its grating plate from (xa, za) to (xb, zb) at deck height y, its edge, two brackets back to the wall at x = xw
const landing = (s, xa, xb, za, zb, y, xw) => {
  s.add(new BoxGeometry(Math.abs(xb - xa), 0.16, Math.abs(zb - za)), C.dhull, (xa + xb) / 2, y - 0.08, (za + zb) / 2);
  for (const z of [Math.min(za, zb) + 0.3, Math.max(za, zb) - 0.3])
    bar(s, C.dhull, [xw - 0.1 * Math.sign(xa), y - 2.6, z], [Math.min(xa, xb) + 0.2, y - 0.16, z], 0.18);
};
// A POINT-DEFENCE MOUNT standing on a face that looks along +Y, firing along +Z (turned by ry)
const pdGun = (s, x, y, z, ry, k) => {
  const q = new Geo();
  q.surf('metal');
  q.cyl(2.2, 2.5, 1.4, 0, 0, 0, C.dhull, 10);
  q.add(new SphereGeometry(1.7, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), C.hull, 0, 1.4, 0);
  q.box(1.6, 1.0, 1.4, 0, 1.6, 0.9, C.plate);
  for (const x2 of [-0.36, 0.36]) q.add(new CylinderGeometry(0.16, 0.2, 4.2, 6), C.black, x2, 2.1, 3.4, Math.PI / 2, 0, 0);
  s.add(q.build(), [1, 1, 1], x, y, z, 0, ry, 0, k, k, k);
};
const lamp = (s, g, x, y, z, col, sz = 0.45) => {
  s.box(sz * 1.3, sz * 0.5, sz * 1.3, x, y - sz * 0.25, z, C.dhull);
  g.box(sz * 0.8, sz * 0.3, sz * 0.8, x, y + sz * 0.2, z, col);
};

export function bridgeParts(s, g) {
  s.surf('metal');
  // ── the base tier: windows on every face but where the stair climbs the road side (its aft 12 m)
  tier(
    s,
    g,
    -11,
    11,
    0,
    16,
    -15,
    15,
    1.6,
    C.hull,
    {
      px: [
        { yb: 4.6, ua: 3, ub: 27 },
        { yb: 10.6, ua: 3, ub: 27 },
      ],
      nx: [
        { yb: 4.6, ua: 2, ub: 14.4 },
        { yb: 10.6, ua: 2, ub: 14.4 },
      ],
      pz: [
        { yb: 4.6, ua: 3, ub: 19 },
        { yb: 10.6, ua: 3, ub: 19 },
      ],
      nz: [{ yb: 10.6, ua: 8.5, ub: 19 }],
    },
    11,
  );
  // ── the office tier
  tier(
    s,
    g,
    -8,
    8,
    16,
    30,
    -8,
    12,
    1.4,
    C.plate,
    {
      px: [
        { yb: 19.4, ua: 2, ub: 18 },
        { yb: 23.6, ua: 2, ub: 18 },
      ],
      nx: [
        { yb: 19.4, ua: 2, ub: 18 },
        { yb: 23.6, ua: 2, ub: 18 },
      ],
      pz: [
        { yb: 19.4, ua: 2.5, ub: 13.5 },
        { yb: 23.6, ua: 2.5, ub: 13.5 },
      ],
    },
    29,
  );
  // ── the walkway round the base tier's roof, railed (open where the stair comes up and where the radiators stand), and its
  //    floodlights
  rail(s, run([-9.1, -2.6], [-9.1, 14.7]).concat(run([-9.1, 14.7], [9.1, 14.7]).slice(1)), 16);
  rail(s, run([9.1, 14.7], [9.1, -14.7]).concat(run([9.1, -14.7], [5.4, -14.7]).slice(1)), 16);
  rail(s, run([-5.4, -14.7], [-9.1, -14.7]), 16);
  for (const [x, z, k] of [
    [-8.4, 13.9, -1],
    [8.4, 13.9, -1],
    [8.4, -13.9, 1],
    [-8.4, -13.9, 1],
  ]) {
    s.cyl(0.1, 0.12, 1.4, x, 16, z, C.dhull, 5);
    s.box(0.75, 0.5, 0.45, x, 17.3, z, C.dhull);
    g.box(0.6, 0.36, 0.04, x, 17.37, z + k * 0.245, LAMP.white);
  }
  // ── the stair up the road side: two lanes (A next to the wall, B outside it), four flights, four landings
  {
    const A = -11.95,
      B = -13.35,
      zf = -4.5,
      za = -12.5;
    flight(s, A, zf, 0, za, 4, -1);
    landing(s, -11.25, -14.05, za, za - 2, 4, -11);
    flight(s, B, za, 4, zf, 8, -1);
    landing(s, -11.25, -14.05, zf, zf + 1.7, 8, -11);
    flight(s, A, zf, 8, za, 12, -1);
    landing(s, -11.25, -14.05, za, za - 2, 12, -11);
    flight(s, B, za, 12, zf, 16, -1);
    // the top landing, bridging the chamfer to the walkway
    s.add(new BoxGeometry(4.9, 0.2, 1.7), C.dhull, -11.6, 15.9, zf + 0.85);
    bar(s, C.dhull, [-11.1, 13.2, zf + 0.85], [-12.6, 15.8, zf + 0.85], 0.2);
    for (const [y, zz] of [
      [4, za - 2],
      [8, zf + 1.7],
      [12, za - 2],
    ])
      rail(
        s,
        [
          [-14.0, zz < za ? za : zf],
          [-14.0, zz],
          [-11.4, zz],
        ],
        y,
        1.0,
      );
    rail(
      s,
      [
        [-14.0, zf],
        [-14.0, zf + 1.7],
        [-11.4, zf + 1.7],
      ],
      16,
      1.0,
    );
    // the door at the stair's foot
    s.box(2.0, 3.0, 0.3, -11.15, 0, -2.6, C.dhull, Math.PI / 2);
    s.box(1.5, 2.5, 0.2, -11.3, 0.2, -2.6, C.plate, Math.PI / 2);
    lamp(s, g, -11.5, 3.35, -2.6, LAMP.amber, 0.35);
  }
  // the hatch and the ladder on the far side
  s.box(0.3, 3.2, 2.2, 11.3, 0.2, -2, C.dhull);
  s.box(0.2, 2.6, 1.6, 11.45, 0.5, -2, C.plate);
  for (let y = 1; y < 15; y += 0.6) s.box(0.5, 0.08, 0.08, 11.6, y, 13.6, C.plate);
  for (const z of [13.2, 14.0]) s.box(0.08, 14.4, 0.08, 11.85, 0.6, z, C.plate);
  // pipes with their clamps up the base tier's after face
  for (const x of [-8.2, -7.4, -6.6]) {
    tube(s, x === -7.4 ? C.red : C.dhull, [x, 0.2, -15.65], [x, 15.6, -15.65], 0.22, 6);
    for (let y = 1.5; y < 15; y += 3.2) s.box(0.62, 0.22, 0.6, x, y, -15.5, C.black);
  }
  // ── the flag bridge
  s.box(20.8, 1.0, 19.8, 0, 29.9, 3.5, C.dhull); // its deck
  s.add(
    prism(
      [
        [-10, 30.9],
        [10, 30.9],
        [10, 36],
        [-10, 36],
      ],
      -6,
      13,
    ),
    C.black,
  );
  {
    const FB = [
        faceOf([10, 0, -6], [0, 0, 1], [1, 0, 0], 19),
        faceOf([-10, 0, 13], [0, 0, -1], [-1, 0, 0], 19),
        faceOf([10, 0, 13], [-1, 0, 0], [0, 0, 1], 20),
        faceOf([-10, 0, -6], [1, 0, 0], [0, 0, -1], 20),
      ],
      rk = 0.75,
      a = Math.atan2(rk, 3.2),
      Lg = Math.hypot(rk, 3.2);
    for (const F of FB) {
      platesOn(s, F, 0, F.len, 30.9, 32.15, C.hull, 3.2, 2); // the bulkhead under the glass
      const n = Math.round((F.len - 1.2) / 1.75),
        p = (F.len - 1.2) / n,
        alongX = Math.abs(F.u[0]) > 0.5;
      for (let i = 0; i < n; i++) {
        const u = 0.6 + (i + 0.5) * p,
          c = F.P(u, 33.8, 0.1 + rk / 2 + 0.05);
        // the glass, raked outward, lit from the deckhead (a pane's top brighter than its foot)
        g.add(
          new BoxGeometry(alongX ? p - 0.16 : 0.05, Lg, alongX ? 0.05 : p - 0.16),
          [0.28, 0.24, 0.19],
          c[0],
          c[1],
          c[2],
          alongX ? F.n[2] * a : 0,
          0,
          alongX ? 0 : -F.n[0] * a,
          1,
          1,
          1,
          [1.55, 1.35, 1.0],
        );
      }
      for (let i = 0; i <= n; i++) {
        const u = 0.6 + i * p;
        bar(s, C.dhull, F.P(u, 32.1, 0.12), F.P(u, 35.5, 0.12 + rk + 0.05), 0.22);
      }
      bar(s, C.dhull, F.P(0.4, 32.2, 0.18), F.P(F.len - 0.4, 32.2, 0.18), 0.24, 0.24); // the sill rail
      bar(s, C.dhull, F.P(0.4, 35.42, 0.15 + rk), F.P(F.len - 0.4, 35.42, 0.15 + rk), 0.24, 0.24); // the head rail
    }
    for (const x of [-10.35, 10.35]) for (const z of [-6.35, 13.35]) s.box(1.0, 4.6, 1.0, x, 31.0, z, C.dhull); // corner posts
    // the visor roof, its eave, the lamps under it
    s.box(23.2, 0.9, 22.2, 0, 35.6, 3.5, C.hull);
    s.box(23.4, 0.3, 22.4, 0, 36.5, 3.5, C.dhull);
    for (const k of [-1, 1]) {
      for (let z = -4.5; z <= 12; z += 3.3) g.box(0.36, 0.08, 0.36, k * 11.15, 35.54, z, [2.4, 2.1, 1.6]);
      for (let x = -9; x <= 9; x += 3.6) g.box(0.36, 0.08, 0.36, x, 35.54, k > 0 ? 14.1 : -7.1, [2.4, 2.1, 1.6]);
    }
    // the wings: platform, braces, rail, gun, navigation lamp
    for (const k of [-1, 1]) {
      s.box(5.6, 0.7, 7, k * 13.0, 30.2, 6, C.dhull);
      for (let x = 11; x < 15.6; x += 1.15) s.box(0.06, 0.06, 6.8, k * x, 30.9, 6, C.plate); // the grating's bars
      for (const z of [3.3, 8.7]) bar(s, C.dhull, [k * 8.1, 26.3, z], [k * 15.3, 30.25, z], 0.5, 0.7);
      rail(
        s,
        [
          [k * 10.7, 2.7],
          [k * 15.6, 2.7],
          [k * 15.6, 6],
          [k * 15.6, 9.3],
          [k * 10.7, 9.3],
        ],
        30.9,
        0.95,
      );
      pdGun(s, k * 13.0, 30.9, 6, k > 0 ? Math.PI / 2 : -Math.PI / 2, 0.55);
      lamp(s, g, k * 15.6, 31.95, 9.3, k > 0 ? LAMP.red : LAMP.green, 0.4);
    }
  }
  // ── the chart tier, and the radar deck over it
  tier(
    s,
    g,
    -7,
    7,
    36.6,
    43,
    -4,
    10,
    1.0,
    C.plate,
    {
      px: [{ yb: 38.6, ua: 1.5, ub: 12.5 }],
      nx: [{ yb: 38.6, ua: 1.5, ub: 12.5 }],
      pz: [{ yb: 38.6, ua: 2, ub: 12 }],
    },
    47,
  );
  s.box(18, 1.2, 25, -0.5, 42.8, 2, C.dhull);
  // its edge channel, standing out round the plate
  bar(s, C.plate, [-9.6, 43.05, -10.6], [8.6, 43.05, -10.6], 0.3, 0.3);
  bar(s, C.plate, [-9.6, 43.05, 14.6], [8.6, 43.05, 14.6], 0.3, 0.3);
  bar(s, C.plate, [-9.6, 43.05, -10.6], [-9.6, 43.05, 14.6], 0.3, 0.3);
  bar(s, C.plate, [8.6, 43.05, -10.6], [8.6, 43.05, 14.6], 0.3, 0.3);
  // its brackets from the chart tier's corners
  for (const [x, z] of [
    [-9.5, -10.5],
    [8.5, -10.5],
    [-9.5, 14.5],
    [8.5, 14.5],
  ])
    bar(s, C.dhull, [Math.sign(x) * 7, 37.6, Math.min(Math.max(z, -4), 10)], [x * 0.92, 42.9, z * 0.92], 0.5, 0.5);
  // its rail (clear of both radars' feet, 1.9 m round their axes), a red lamp on each corner post
  const RX0 = -8.75,
    RX1 = 7.75,
    RZ0 = -10.1,
    RZ1 = 14.2;
  rail(
    s,
    run([RX0, RZ0], [RX0, RZ1], 3).concat(
      run([RX0, RZ1], [RX1, RZ1], 3).slice(1),
      run([RX1, RZ1], [RX1, RZ0], 3).slice(1),
      run([RX1, RZ0], [RX0, RZ0], 3).slice(1),
    ),
    44,
    1.1,
  );
  for (const x of [RX0, RX1]) for (const z of [RZ0, RZ1]) lamp(s, g, x, 45.22, z, LAMP.red, 0.4);
  // the radome on its pedestal, and two whip aerials (short: the dishes sweep above 50 m)
  s.cyl(0.7, 0.9, 2.2, 6, 44, -8, C.dhull, 8);
  s.cyl(1.7, 1.7, 0.3, 6, 46.1, -8, C.plate, 12);
  s.surf('paint');
  s.add(new SphereGeometry(1.75, 14, 8), C.cream, 6, 47.9, -8);
  s.surf('metal');
  for (const [x, z] of [
    [6.8, 3],
    [-7.8, -2],
  ]) {
    s.cyl(0.2, 0.2, 0.5, x, 44, z, C.black, 6);
    s.cyl(0.03, 0.07, 4.6, x, 44.5, z, C.plate, 4);
  }
  // ── the mast: three legs of lattice, yards and lamps, two aerial wires to the deck
  {
    const M = [-7, 44, 6],
      top = 74;
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + 0.3,
        b = [M[0] + Math.cos(a) * 1.8, M[1], M[2] + Math.sin(a) * 1.8],
        t = [M[0] + Math.cos(a) * 0.5, top, M[2] + Math.sin(a) * 0.5];
      tube(s, C.dhull, b, t, 0.22, 5, 0.16);
      for (let y = M[1] + 5; y < top - 2; y += 6) {
        const f = (y - M[1]) / (top - M[1]),
          r = 1.8 - 1.3 * f,
          a2 = a + 2.094,
          f2 = (y + 6 - M[1]) / (top - M[1]),
          r2 = 1.8 - 1.3 * f2;
        bar(s, C.plate, [M[0] + Math.cos(a) * r, y, M[2] + Math.sin(a) * r], [M[0] + Math.cos(a2) * r, y, M[2] + Math.sin(a2) * r], 0.14, 0.14);
        if (y + 6 < top - 2)
          bar(s, C.plate, [M[0] + Math.cos(a) * r, y, M[2] + Math.sin(a) * r], [M[0] + Math.cos(a2) * r2, y + 6, M[2] + Math.sin(a2) * r2], 0.1, 0.1);
      }
    }
    for (const [y, w] of [
      [56, 8],
      [64, 6],
      [70, 4],
    ]) {
      s.box(0.3, 0.3, w, M[0], y, M[2], C.dhull);
      for (const e of [-1, 1]) g.box(0.3, 0.3, 0.3, M[0], y - 0.45, M[2] + (e * w) / 2, e > 0 ? LAMP.green : LAMP.red);
    }
    s.cyl(0.08, 0.08, 4, M[0], top, M[2], C.dhull, 4);
    g.ball(0.7, M[0], top + 4.4, M[2], LAMP.red, 1, 1, 1, 6);
    for (const [a, b] of [
      [
        [M[0], 64.2, M[2] + 3],
        [-9.0, 44.3, 14.0],
      ],
      [
        [M[0], 56.2, M[2] - 4],
        [-9.0, 44.3, 4.0],
      ],
    ]) {
      bar(s, C.black, a, b, 0.05);
      s.cyl(0.12, 0.12, 0.4, b[0], b[1] - 0.2, b[2], C.cream, 5);
    }
  }
  // ── the radiators on her after face, ribbed, hot along their outer edge, on their trunk
  s.box(6, 6, 4.4, 0, 16, -10.2, C.dhull);
  for (const k of [-1, 1]) {
    s.add(new BoxGeometry(0.5, 15, 11), C.dhull, k * 7, 23, -13.5, 0, 0, -k * 0.5);
    for (let z = -18.2; z <= -8.8; z += 1.55) s.add(new BoxGeometry(0.8, 15.2, 0.25), C.plate, k * 7, 23, z, 0, 0, -k * 0.5);
    g.add(new BoxGeometry(0.4, 13, 0.4), LAMP.red, k * 7, 23.2, -19.1, 0, 0, -k * 0.5);
    bar(s, C.dhull, [k * 3, 19, -12], [k * 5.2, 21.5, -13.5], 0.8, 0.8);
  }
  s.surf(null);
}
