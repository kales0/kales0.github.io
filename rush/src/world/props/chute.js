// WHAT HANGS OVER THE AVALANCHE CHUTE (props `chutemast`, `snowshed`, `chutedeck`, placed by `_chute` in scenery/Frostbite.js).
//
// The fault (GPU review of 13 December, FROST-G1, "the worst item on the list"): from the driver's seat the chute was 2.3 km of
// bare half-pipe wall and sky. The pipe (radius 12, its walls curling 100 degrees up to a lip 14.1 m over the floor and 11.8 m
// out) is a raised trough whose floor is 7.5 m over the snow all the way down, falling 1 in 7.2; everything that dressed it
// stood outside and below its lips, where nobody in the pipe can see it. Seven arches of ice now cross it; what was left bare
// between them was the strip of sky over the lips. These three things stand on the snow beside the trough and rise over the
// lips, so that from the floor they are seen against that strip, each for a reason a downhill course would have:
//   `chutemast`: the floodlight gantry of a night course. A lattice mast each side on a concrete footing, a cross-arm and a
//     service platform at its head with two floodlights aimed down into the pipe and a red warning lamp on top; guy wires out
//     to anchors; between the heads a messenger cable carrying a line of lamps, a line of red and blue pennants under it and,
//     in the middle, the course's banner.
//   `snowshed`: one bent of an avalanche gallery (placed every 4.5 m for 40-odd m): the timber roof built over a mountain road
//     where the slides come down. Two plumb posts on concrete sills, a tie beam over the pipe, a king-post truss, knee braces,
//     the wall plates and girts along the sides, purlins, the boarding and the snow lying on it, a lantern on a chain under the
//     tie beam. Its bay of roof is laid to the run's fall (1 in 7.2), so a row of bents makes one sloping roof.
//   `chutedeck`: a spectators' platform on one side, its deck cantilevered out over the lip on steel beams and struts, a
//     timber railing with a club banner along its front and a floodlight; the crowd stands on it (seats: CHUTEDECK_SEATS).
// Origin: the pipe's floor at its middle; x across, y up, z down the run. The snow beside the trough is at y = -7.5 (from -7
// to -8 all the way down): feet go to -9, into it. Built for the near view with a `far` flag that keeps every member that
// shapes the outline (masts, beams, cables, roof, deck) and leaves out bolts, girts' second rows, droppers and the like.
import { BufferAttribute, BufferGeometry, BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry } from 'three';

export const PIPE = { R: 12, lipX: 11.8, lipY: 14.1, ground: -7.5, fall: 0.1383 };

const C = {
  galv: 0x47505c, // (steel painted dark grey: masts, cross-arms; pale galvanising vanished into the bright snow-sky over the lips)
  dsteel: 0x3a4250,
  iron: 0x22262e,
  conc: 0x8c9096,
  timber: 0x7a5236, // (spruce, weathered)
  dtimber: 0x4e3222,
  board: 0x5c3c28,
  snow: 0xf4f9ff,
  shade: 0xc9def0,
  red: 0xb8323a,
  blue: 0x2f6fb8,
  white: 0xe8ecf0,
  cable: 0x1e2128,
  lamp: 0x2a2e36,
};
const GW = [3.4, 2.4, 1.3], // (warm lamps)
  GF = [3.0, 3.1, 3.2], // (floodlight faces)
  GR = [3.4, 0.25, 0.15]; // (warning lamp)

// A BOX WITH ONLY THE FACES THAT CAN BE SEEN (round 14, the owner: "decals and textures to keep our models' performance good").
// `keep` names the faces drawn: X/x the +x/-x faces, Y/y, Z/z likewise. A face left out is one buried in what the part
// is fixed to (the end of a brace in a leg, the back of a batten on its wall, the top of a cage bar under its cap): it
// could never be seen, from any camera, and costs two triangles a face. Never leave out a face that ends in the air.
export function openBox(w, h, d, keep) {
  const g = new BoxGeometry(w, h, d),
    ix = g.index.array,
    out = [];
  'XxYyZz'.split('').forEach((f, i) => {
    if (keep.includes(f)) for (let k = i * 6; k < i * 6 + 6; k++) out.push(ix[k]);
  });
  g.setIndex(out);
  return g;
}
// a square member from a to b (braces, stays, rails); `buried`: both its ends are inside what it joins, so they are not drawn
function rod(s, col, a, b, th = 0.3, tz = th, buried = false) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    dz = b[2] - a[2],
    L = Math.hypot(dx, dy, dz);
  s.add(
    buried ? openBox(th, L, tz, 'XxZz') : new BoxGeometry(th, L, tz),
    col,
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2,
    (a[2] + b[2]) / 2,
    Math.atan2(dz, dy),
    0,
    -Math.asin(dx / L),
  );
}
// a round member from a to b (cables, pipes); `open`: no end caps (a cable's segments meet end to end, its ends are in a fitting)
function pipe(s, col, a, b, r, seg = 5, open = false) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    dz = b[2] - a[2],
    L = Math.hypot(dx, dy, dz);
  s.add(new CylinderGeometry(r, r, L, seg, 1, open), col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(dz, dy), 0, -Math.asin(dx / L));
}
// a hanging cable between two points, sagging `sag` at its middle: its points (n segments) and, drawn, the cable
function sagLine(a, b, sag, n) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]);
  }
  return pts;
}
function cable(s, pts, r = 0.035) {
  for (let i = 0; i < pts.length - 1; i++) pipe(s, C.cable, pts[i], pts[i + 1], r, 4, true);
}
// a flat triangle of cloth with thickness (two faces back to back and its edges): a pennant
function pennant(s, col, a, b, c, th = 0.03) {
  const n = [
      (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]),
      (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
      (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
    ],
    L = Math.hypot(...n),
    o = n.map((v) => (v / L) * th * 0.5),
    P = (p, k) => [p[0] + o[0] * k, p[1] + o[1] * k, p[2] + o[2] * k],
    A = P(a, 1),
    B = P(b, 1),
    Cc = P(c, 1),
    A2 = P(a, -1),
    B2 = P(b, -1),
    C2 = P(c, -1),
    tris = [A, B, Cc, A2, C2, B2, A, A2, B2, A, B2, B, B, B2, C2, B, C2, Cc, Cc, C2, A2, Cc, A2, A],
    g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(tris.flat()), 3));
  g.computeVertexNormals();
  s.add(g, col);
}

// ── the floodlight gantry ──────────────────────────────────────────────
export function chuteMast(s, g, far) {
  const X = 15.6, // (the masts' middle, 3.8 m outside the lip)
    TOP = 27.5,
    FOOT = -6.6; // (the footing's top, a metre over the snow)
  for (const k of [-1, 1]) {
    const x0 = k * X;
    // the footing: a concrete block sunk in the snow, the snow drifted against it on the uphill side
    s.surf('concrete');
    s.box(2.6, 2.6, 2.6, x0, -9.2, 0, C.conc);
    s.box(1.7, 0.08, 1.7, x0, FOOT, 0, C.dsteel); // (the base plate)
    s.surf('snow');
    s.add(new SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), C.snow, x0, -7.7, -0.9, 0, 0, 0, 2.3, 1.15, 1.8);
    s.surf('metal');
    // four legs, 1.2 m apart at the foot closing to 0.7 at the head; girts every 2.6 m and a brace across each face of each panel
    const w = (y) => 0.6 - ((y - FOOT) / (TOP - FOOT)) * 0.25,
      corner = (y, cx, cz) => [x0 + cx * w(y), y, cz * w(y)];
    for (const [cx, cz] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      rod(s, C.galv, corner(FOOT, cx, cz), corner(TOP, cx, cz), 0.16);
    const step = far ? 5.2 : 2.6;
    for (let y = FOOT + 0.4, i = 0; y < TOP - 0.5; y += step, i++) {
      const y2 = Math.min(TOP - 0.3, y + step);
      const faces = [
        [
          [-1, -1],
          [1, -1],
        ],
        [
          [1, -1],
          [1, 1],
        ],
        [
          [1, 1],
          [-1, 1],
        ],
        [
          [-1, 1],
          [-1, -1],
        ],
      ];
      for (const [p, q] of faces) {
        // (the girt sits just inside the legs, the brace just outside the girt: no two in one plane)
        const inA = corner(y, p[0] * 0.97, p[1] * 0.97),
          inB = corner(y, q[0] * 0.97, q[1] * 0.97);
        rod(s, C.galv, inA, inB, 0.08, 0.08, true); // (girts and braces end inside the legs: their end faces are not drawn)
        if (!far) {
          const o = i % 2 ? [p, q] : [q, p];
          rod(s, C.galv, corner(y, o[0][0] * 1.04, o[0][1] * 1.04), corner(y2, o[1][0] * 1.04, o[1][1] * 1.04), 0.06, 0.06, true);
        }
      }
    }
    // the head: a cross-arm reaching in over the lip with a grated platform and its rail, two floodlights aimed down the pipe's
    // walls and floor, and the red lamp on top
    const ya = TOP - 1.2,
      xin = k * 12.6;
    rod(s, C.galv, [x0 - k * 0.5, ya, -0.45], [xin, ya, -0.45], 0.18);
    rod(s, C.galv, [x0 - k * 0.5, ya, 0.45], [xin, ya, 0.45], 0.18);
    rod(s, C.galv, [x0 - k * 0.4, ya - 3.0, 0], [x0 - k * 2.4, ya - 0.09, 0], 0.14); // (the stay under the arm)
    s.surf('iron');
    s.box(Math.abs(x0 - xin) + 0.4, 0.06, 1.2, (x0 + xin) / 2 - k * 0.2, ya + 0.09, 0, C.iron); // (the grating)
    if (!far) {
      for (const z of [-0.6, 0.6]) {
        for (let x = 0; x <= 3; x++) rod(s, C.iron, [xin + k * x, ya + 0.15, z], [xin + k * x, ya + 1.15, z], 0.05);
        rod(s, C.iron, [xin, ya + 1.15, z], [x0 - k * 0.4, ya + 1.15, z], 0.05);
        rod(s, C.iron, [xin, ya + 0.65, z], [x0 - k * 0.4, ya + 0.65, z], 0.04);
      }
      rod(s, C.iron, [xin, ya + 1.15, -0.6], [xin, ya + 1.15, 0.6], 0.05);
    }
    for (const z of [-0.45, 0.45]) {
      // a floodlight: yoke, a deep housing turned down and in, the lit glass in its front (stood 3 cm proud of the housing's face)
      const lx = xin + k * 0.35,
        ly = ya - 0.55,
        tilt = -k * 0.85; // (turned about z: its face looks in and down)
      s.surf('iron');
      rod(s, C.iron, [lx, ya, z], [lx, ly + 0.3, z], 0.06);
      s.add(new BoxGeometry(0.7, 0.5, 0.62), C.lamp, lx, ly, z, 0, 0, tilt);
      s.add(new BoxGeometry(0.82, 0.06, 0.7), C.lamp, lx + Math.cos(tilt) * 0 - Math.sin(tilt) * 0.28, ly + Math.cos(tilt) * 0.28, z, 0, 0, tilt); // (the hood)
      g.add(new BoxGeometry(0.56, 0.04, 0.5), GF, lx + Math.sin(tilt) * 0.27, ly - Math.cos(tilt) * 0.27, z, 0, 0, tilt);
    }
    s.surf('metal');
    s.cyl(0.05, 0.05, 1.0, x0, TOP, 0, C.galv, 5);
    s.surf('iron');
    s.cyl(0.14, 0.14, 0.1, x0, TOP + 1.0, 0, C.iron, 6);
    g.add(new SphereGeometry(0.13, 6, 4), GR, x0, TOP + 1.2, 0);
    // guy wires out to anchors in the snow, two each side, splayed
    if (!far)
      for (const z of [-7, 7])
        cable(
          s,
          [
            [x0, TOP - 2.5, 0],
            [x0 + k * 8.5, PIPE.ground - 0.3, z],
          ],
          0.025,
        );
  }
  // across the pipe: the messenger cable between the heads, the lamps on droppers, the pennants under it, the banner
  const A = [-X + 0.35, TOP - 2.0, 0],
    B = [X - 0.35, TOP - 2.0, 0],
    line = sagLine(A, B, 2.2, far ? 10 : 18);
  cable(s, line, 0.04);
  const at = (t, pts) => {
    const f = t * (pts.length - 1),
      i = Math.min(pts.length - 2, Math.floor(f)),
      u = f - i;
    return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u, pts[i][2] + (pts[i + 1][2] - pts[i][2]) * u];
  };
  // the lamps: eleven, each in a little iron cap on a short dropper
  for (let i = 1; i <= 11; i++) {
    const p = at(i / 12, line);
    if (Math.abs(p[0]) < 5.6) continue; // (the banner hangs here)
    s.surf('iron');
    if (!far) rod(s, C.iron, [p[0], p[1], p[2]], [p[0], p[1] - 0.45, p[2]], 0.03);
    s.add(new ConeGeometry(0.2, 0.16, 6), C.iron, p[0], p[1] - 0.5, p[2]);
    g.add(new SphereGeometry(0.16, 6, 4), GW, p[0], p[1] - 0.68, p[2]);
  }
  // the pennant line, a metre and a half under, sagging more
  const pl = sagLine([-X + 0.35, TOP - 4.0, 0.15], [X - 0.35, TOP - 4.0, 0.15], 3.0, far ? 10 : 18);
  cable(s, pl, 0.025);
  s.surf('cloth');
  const NP = far ? 10 : 20;
  for (let i = 0; i < NP; i++) {
    const a = at((i + 0.15) / NP, pl),
      b = at((i + 0.85) / NP, pl),
      m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.95, 0.15 + (i % 2 ? 0.08 : -0.08)];
    pennant(s, i % 2 ? C.blue : C.red, [a[0], a[1] - 0.02, a[2]], [b[0], b[1] - 0.02, b[2]], m);
  }
  // the banner: a strip of red cloth, white bands at its ends, on its rod hung from the cable by four ties
  {
    const y0 = at(0.5, line)[1] - 0.55,
      W = 10.4,
      H = 1.5;
    s.surf('metal');
    pipe(s, C.dsteel, [-W / 2 - 0.2, y0, 0], [W / 2 + 0.2, y0, 0], 0.05, 5);
    s.surf('iron');
    if (!far)
      for (const x of [-4.8, -1.6, 1.6, 4.8]) {
        const p = at(0.5 + x / (2 * X - 0.7), line);
        rod(s, C.iron, [x, p[1], 0], [x, y0, 0], 0.03);
      }
    s.surf('cloth');
    s.box(W - 1.6, H, 0.07, 0, y0 - H - 0.04, 0, C.red);
    for (const k of [-1, 1]) s.box(0.8, H, 0.07, k * (W / 2 - 0.4), y0 - H - 0.04, 0, C.white);
    // (its bands of colour: two thin white stripes stood a little proud on both faces, not in them)
    for (const z of [-0.05, 0.05]) for (const yy of [0.07, H - 0.17]) s.box(W - 1.7, 0.1, 0.03, 0, y0 - H - 0.04 + yy, z, C.white);
    // (round 14, the review: "the banner is a plain flat panel". The course's name across it between the bands, white
    //  stencilled figures on both faces, 8 triangles. Round 17: two `stencil4` repeats of 2.4 x 0.6 m read as a speckle from
    //  the seat ("too small to read as lettering"): the bands moved out to the hem, the figures fill the cloth between them, two
    //  repeats of 4.0 x 1.0 m (figures 0.8 m tall, from 0.48), still the fleet's invented alphabet, upright on both faces)
    for (const k of [-1, 1]) s.decal('stencil4', 8.0, 1.0, 0, y0 - H - 0.04 + H / 2, k * 0.035, { n: [0, 0, k], rep: [2, 1], col: C.white });
  }
}

// ── one bent of the avalanche gallery, with its bay of roof ────────────
export const SHED = { bay: 4.5, X: 16.2, eave: 19.6, ridge: 23.4 };
export function snowShed(s, g, far) {
  const { X, eave, ridge } = SHED,
    L = 5.0, // (each bay's roof a little longer than the bents are apart, so a curving row closes on its outer side)
    th = Math.atan(PIPE.fall),
    pitch = Math.atan2(ridge - eave, X + 0.9),
    yAt = (z) => -z * PIPE.fall; // (the run falls along +z: what runs along the bay follows it)
  for (const k of [-1, 1]) {
    const x0 = k * X;
    // the sill and the post, plumb
    s.surf('concrete');
    s.box(1.4, 2.8, 1.4, x0, -9.4, 0, C.conc);
    s.surf('snow');
    s.add(new SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), C.snow, x0, -7.7, 0, 0, 0, 0, 1.6, 0.8, 1.6);
    s.surf('iron');
    s.box(0.7, 0.08, 0.7, x0, -6.6, 0, C.iron); // (the shoe)
    s.surf('wood');
    s.box(0.52, eave - -6.52, 0.52, x0, -6.52, 0, C.timber);
    // the wall plate and two girts along the side, the length of the bay, laid to the fall
    for (const [y, h, d] of far
      ? [[eave + 0.01, 0.42, 0.56]]
      : [
          [eave + 0.01, 0.42, 0.56],
          [11.5, 0.3, 0.34],
          [3.0, 0.3, 0.34],
        ]) {
      const xx = y > eave ? x0 : x0 + k * 0.43;
      s.add(new BoxGeometry(d, h, L), y > eave ? C.dtimber : C.timber, xx, y + h / 2, 0, th, 0, 0);
    }
    // knee braces from the post to the tie beam, and a cross brace in the side down the bay (each bent carries the one ahead of it)
    rod(s, C.dtimber, [x0 - k * 0.2, eave - 4.2, 0], [x0 - k * 3.6, eave - 0.2, 0], 0.32);
    // (round 13: it ran from this post to the next bent's girt, so the last bent of a gallery had a brace ending in the air. Now
    //  each post carries a pair rising to half way along the bay each way, onto the upper girt, which runs 2.5 m each side:
    //  together the row reads as a chain of chevrons, and the end bents' braces land on the ends of their own girts)
    if (!far)
      for (const dz of [-1, 1])
        rod(s, C.timber, [x0 + k * 0.46, 3.45, dz * 0.25], [x0 + k * 0.46, yAt(dz * (SHED.bay / 2 - 0.15)) + 11.5, dz * (SHED.bay / 2 - 0.15)], 0.22);
  }
  // the tie beam over the pipe, the king post, the rafters and the struts
  s.surf('wood');
  s.box(2 * X + 1.4, 0.72, 0.5, 0, eave - 0.32, 0, C.dtimber);
  s.box(0.46, ridge - eave - 0.1, 0.46, 0, eave + 0.38, 0, C.timber);
  for (const k of [-1, 1]) {
    rod(s, C.dtimber, [k * (X + 0.9), eave + 0.25, 0], [0, ridge + 0.1, 0], 0.5, 0.44);
    rod(s, C.timber, [k * 0.3, eave + 0.6, 0], [k * 8.6, eave + 0.3 + (ridge - eave) * 0.48, 0], 0.26);
  }
  // purlins along the bay on the rafters, the boarding on them, the snow on that and its cornice at the eaves
  const NPur = far ? 2 : 4;
  for (const k of [-1, 1]) {
    for (let i = 0; i <= NPur; i++) {
      const t = (i + 0.3) / (NPur + 0.6),
        x = k * (X + 0.9) * (1 - t),
        y = eave + 0.25 + (ridge - eave - 0.15) * t + 0.42;
      s.add(new BoxGeometry(0.3, 0.32, L), C.timber, x, y, 0, th, 0, 0);
    }
    const rl = Math.hypot(X + 1.3, ridge - eave),
      cx = (k * (X + 1.3)) / 2,
      cy = (eave + ridge) / 2 + 0.85;
    s.surf('wood');
    s.add(new BoxGeometry(rl, 0.14, L), C.board, cx, cy, 0, th, 0, -k * pitch);
    s.surf('snow');
    s.add(new BoxGeometry(rl + 0.3, 0.5, L + 0.02), C.snow, cx + k * 0.05, cy + 0.31, 0, th, 0, -k * pitch);
    s.add(new CylinderGeometry(0.42, 0.42, L + 0.02, 7, 1), C.snow, k * (X + 1.35), eave + 0.85, yAt(0), Math.PI / 2 + th, 0, 0, 1, 1, 1, C.shade);
    // (round 14, the review from the drone: "one flat blue-grey slab with faint seams, no snow load". The snow lies as the wind
    //  leaves it on a long gallery: a drift along each slope where the wind's eddy drops it, the left one high on its slope and
    //  the right one low, so the two sides differ; a low, flattened roll, sunk half into the lying snow, the length of the bay)
    {
      const tp = Math.tan(pitch),
        top = (x) => cy + 0.31 + 0.25 / Math.cos(pitch) - (Math.abs(x) - Math.abs(cx)) * tp, // (the lying snow's top at x)
        tt = k < 0 ? 0.38 : 0.7,
        dx = k * (X + 1.3) * (1 - tt);
      // (a half roll along z, its flat side down in the snow: the upper half of a cylinder laid along z, closed at its ends)
      const roll = (r, seg) => new CylinderGeometry(r, r, L + 0.02, seg, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2);
      s.add(roll(0.9, 7), C.snow, dx, top(dx) - 0.06, yAt(0), th, 0, -k * pitch, 1.6, 0.36, 1);
      if (k > 0) {
        // the snow heaped along the ridge, a roll over the top of both slopes
        s.add(roll(0.62, 8), C.snow, 0, top(0) - 0.1, yAt(0), th, 0, 0, 2.0, 0.34, 1);
      }
    }
  }
  // the lantern under the tie beam, on its chain
  if (!far) {
    s.surf('iron');
    rod(s, C.iron, [0, eave - 0.32, 0], [0, eave - 1.6, 0], 0.04);
    s.add(new ConeGeometry(0.36, 0.3, 4), C.iron, 0, eave - 1.72, 0, 0, Math.PI / 4, 0);
    for (const [dx, dz] of [
      [-0.2, -0.2],
      [0.2, -0.2],
      [-0.2, 0.2],
      [0.2, 0.2],
    ])
      s.box(0.04, 0.62, 0.04, dx, eave - 2.5, dz, C.iron);
    s.box(0.5, 0.06, 0.5, 0, eave - 2.56, 0, C.iron);
  }
  g.box(0.3, 0.56, 0.3, 0, eave - 2.48, 0, GW);
}

// ── the spectators' platform, cantilevered over the lip (built for the +x side) ──
// (the crowd's places on the deck, in this frame: rows across the deck, two metres apart: [x, y, z] each)
export const CHUTEDECK_SEATS = (() => {
  const out = [];
  for (let x = 12.1; x <= 18.6; x += 0.95) for (let z = -5.2; z <= 5.2; z += 0.9) out.push([x + ((z * 7) % 0.3), 16.25, z]);
  return out;
})();
export function chuteDeck(s, g, far) {
  const Y = 16.0, // (the deck's top)
    x0 = 11.4,
    x1 = 20.0,
    Z = 6.2;
  // two rows of steel columns on footings, out on the snow
  for (const x of [16.2, 19.6])
    for (const z of [-5.4, 0, 5.4]) {
      if (far && z === 0) continue;
      s.surf('concrete');
      s.box(1.2, 2.4, 1.2, x, -9.0, z, C.conc);
      s.surf('metal');
      s.box(0.4, Y - 0.6 - -6.6, 0.4, x, -6.6, z, C.dsteel);
    }
  // bracing between the columns
  if (!far)
    for (const z of [-5.4, 5.4]) {
      rod(s, C.dsteel, [16.2, -5.5, z], [19.6, 7.0, z], 0.16);
      rod(s, C.dsteel, [19.6, -5.5, z], [16.2, 7.0, z], 0.16, 0.12);
    }
  for (const x of [16.2, 19.6]) rod(s, C.dsteel, [x, 2.0, -5.4], [x, 12.0, 5.4], 0.16);
  // the cantilever beams, struts up from the columns to the overhanging end, the edge beam
  for (const z of [-5.4, 0, 5.4]) {
    s.box(x1 - x0 + 0.4, 0.6, 0.32, (x0 + x1) / 2, Y - 0.82, z, C.dsteel);
    rod(s, C.dsteel, [16.2, Y - 6.5, z], [12.7, Y - 0.82, z], 0.24);
  }
  s.box(0.3, 0.6, 2 * Z, x0 - 0.05, Y - 0.82, 0, C.dsteel);
  s.box(0.3, 0.6, 2 * Z, x1 + 0.05, Y - 0.82, 0, C.dsteel);
  // the deck of planks (a slab with the plank joints as dark grooves on top), its snow swept to the back
  s.surf('wood');
  s.box(x1 - x0 + 0.6, 0.22, 2 * Z + 0.2, (x0 + x1) / 2, Y - 0.22, 0, C.board);
  if (!far) for (let z = -Z + 0.5; z < Z; z += 0.5) s.box(x1 - x0 + 0.6, 0.012, 0.035, (x0 + x1) / 2, Y - 0.006, z, C.dtimber);
  s.surf('snow');
  s.add(new CylinderGeometry(0.4, 0.4, 2 * Z, 6, 1), C.snow, x1 - 0.4, Y - 0.1, 0, Math.PI / 2, 0, 0, 1.3, 1, 0.8);
  // the railing round three sides: posts, top and mid rails; the banner on its front
  s.surf('wood');
  const posts = [];
  for (let z = -Z; z <= Z + 0.01; z += 1.55) posts.push([x0 + 0.1, z]);
  for (let x = x0 + 1.5; x <= x1; x += 1.6) {
    posts.push([x, -Z + 0.1]);
    posts.push([x, Z - 0.1]);
  }
  for (const [x, z] of posts) s.box(0.14, 1.15, 0.14, x, Y, z, C.timber);
  for (const y of far ? [1.1] : [1.1, 0.55]) {
    s.box(0.12, 0.1, 2 * Z + 0.1, x0 + 0.1, Y + y, 0, C.dtimber);
    for (const z of [-Z + 0.1, Z - 0.1]) s.box(x1 - x0, 0.1, 0.12, (x0 + x1) / 2 + 0.05, Y + y, z, C.dtimber);
  }
  s.surf('cloth');
  // (the banner hangs on the face of the edge beam, under the deck, so that it hides nobody standing at the rail)
  s.box(0.06, 0.66, 2 * Z - 1.2, x0 - 0.24, Y - 0.86, 0, C.blue);
  for (const z of [-3, 0, 3]) s.box(0.04, 0.66, 0.5, x0 - 0.29, Y - 0.86, z, C.white); // (white panels on its face, a hair proud)
  // a floodlight on a short pole at the back corner, aimed down into the pipe
  s.surf('metal');
  s.cyl(0.08, 0.08, 4.2, x1 - 0.3, Y, Z - 0.3, C.galv, 6);
  s.surf('iron');
  s.add(new BoxGeometry(0.7, 0.5, 0.6), C.lamp, x1 - 0.6, Y + 4.2, Z - 0.3, 0, 0, 0.8);
  g.add(new BoxGeometry(0.04, 0.42, 0.5), GF, x1 - 0.6 - 0.37 * Math.cos(0.8), Y + 4.2 - 0.37 * Math.sin(0.8), Z - 0.3, 0, 0, 0.8);
}

// ── the snow fence along both lips ─────────────────────────────────────
// (The pipe's walls are what the driver sees most of, and their lips are the nearest thing against the sky: a fence along each
//  lip is seen from 15 to 40 m ahead, where the snow in the air still lets it through. A real one: the timber slats of a snow
//  fence, to keep the wind's snow out of the pipe, on dark steel posts that are clamped by two arms to the outside of the wall
//  and rise 2.4 m over the lip; the snow caught along its top rail; on the middle post each side a lamp in its cage, so a
//  line of lamps runs down both lips. Ten metres a piece, both lips in one, posts plumb and the slats laid to the run's fall.)
export const LIPFENCE = { len: 10 };
export function lipFence(s, g, far) {
  const L = LIPFENCE.len,
    th = Math.atan(PIPE.fall),
    yz = (z) => -z * PIPE.fall;
  for (const k of [-1, 1]) {
    const xp = k * 12.25;
    for (let i = 0; i < 4; i++) {
      const z = -L / 2 + (i * L) / 4,
        y0 = yz(z);
      s.surf('metal');
      // the post, its cap. (Round 14: it was an I of three boxes, 36 triangles. Every metre of it below the snow on its top rail
      //  is behind the slats from inside the pipe and behind the wall from the snow: only the drone sees it, at 70 m, where a
      //  14 cm I and a 14 cm post are one line. One box, its top under the cap not drawn.)
      s.add(openBox(0.14, 7.6, 0.24, 'XxyZz'), C.galv, xp, y0 + 9.0 + 3.8, z);
      s.box(0.2, 0.05, 0.26, xp, y0 + 16.6, z, C.galv);
      // the two arms that brace it against the wall's outside (their clamp plates, outside the wall where only the drone looks,
      // are gone: 24 triangles a post)
      if (!far)
        for (const y of [9.6, 13.0]) {
          // (the wall's face at that height: the pipe's circle, radius 12)
          const xw = 12 * Math.sin(Math.acos(1 - y / 12));
          rod(s, C.galv, [xp - k * 0.05, y0 + y, z], [k * (xw + 0.01), y0 + y, z], 0.1); // (its end a centimetre off the wall's face, where the plate's back was)
        }
    }
    // the slats: six boards with a hand's gap between, on the inner face of the posts, laid to the fall
    s.surf('wood');
    const NS = far ? 3 : 6;
    for (let j = 0; j < NS; j++) {
      const h = far ? 0.5 : 0.24,
        y = 14.55 + (j * 1.85) / (NS - 1 || 1);
      s.add(new BoxGeometry(0.05, h, L + 0.02), j % 2 ? C.timber : C.board, k * 12.13, y, 0, th, 0, 0);
    }
    // the snow along the top
    s.surf('snow');
    s.add(new CylinderGeometry(0.16, 0.2, L + 0.02, 6, 1), C.snow, k * 12.18, 16.55, 0, Math.PI / 2 + th, 0, 0, 1.3, 1, 0.8);
    // the lamp on the middle post: a bracket reaching in over the lip, the cage and its light
    const z = 0,
      y0 = yz(z);
    s.surf('iron');
    rod(s, C.iron, [xp, y0 + 16.2, z], [k * 11.55, y0 + 16.2, z], 0.07);
    s.add(new ConeGeometry(0.24, 0.2, 4), C.iron, k * 11.5, y0 + 16.05, z, 0, Math.PI / 4, 0);
    if (!far)
      for (const [dx, dz] of [
        [-0.13, -0.13],
        [0.13, -0.13],
        [-0.13, 0.13],
        [0.13, 0.13],
      ])
        s.add(openBox(0.03, 0.4, 0.03, 'XxyZz'), C.iron, k * 11.5 + dx, y0 + 15.75, z + dz); // (its top under the cap)
    g.box(0.2, 0.36, 0.2, k * 11.5, y0 + 15.57, z, GW);
  }
}
