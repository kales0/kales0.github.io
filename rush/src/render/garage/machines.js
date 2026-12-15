// THE BAY'S MACHINES: each builder puts one fitting into a frame whose origin is on the floor, local +x along the wall,
// local +z out into the room. `K` carries the kit: K.rects (the label atlas), K.scr (the screens), K.bone (a moving part),
// K.led (a status light), K.band (a breathing band of light). Used by render/garage/props.js.
import { CatmullRomCurve3, ExtrudeGeometry, Shape, Path, TubeGeometry, Vector3 } from 'three';

// painted colours (sRGB) and bare metals
export const P = {
  gun: 0x6a6f77,
  dark: 0x41454b,
  graph: 0x2d3035,
  light: 0xa3a8ae,
  white: 0xc8ccd0,
  amber: 0xd2861c,
  red: 0x9e1f17,
  blue: 0x2b5c8a,
  yellow: 0xd9a400,
  teal: 0x2f7d7a,
};
export const M = { gun: 0x52565c, alu: 0xb8bcc2, steel: 0x80848b, chrome: 0xe2e4e8, brass: 0xa88648, black: 0x1c1d20, copper: 0xb0704a };
export const G = {
  amber: [3.2, 1.5, 0.3],
  cyan: [0.5, 2.4, 3.2],
  red: [3.2, 0.35, 0.25],
  white: [3.0, 2.85, 2.6],
  green: [0.5, 2.8, 0.9],
  dim: [0.12, 0.12, 0.12],
};
const v3 = (a) => new Vector3(...a);

// ── hoses ──

/**
 * A hose along `pts` (world points, or local to frame f), radius r: ribbed in its geometry on high when it is thick,
 * otherwise by the rubber's ribbed normal map. `o.ends`: a coupling with a ring of light at each end ('both', 'a', 'b', none).
 */
export function hose(f, pts, r, o = {}) {
  const curve = new CatmullRomCurve3(pts.map(v3), false, 'centripetal');
  const len = curve.getLength();
  const lv = f.lv,
    ribbed = lv === 2 && r >= 0.06 && !o.smooth,
    pitch = o.pitch || r * 1.6;
  const segs = Math.max(8, Math.round(len / (ribbed ? pitch / 3 : (o.seg ?? 0.08) * (lv === 2 ? 1 : 2)))),
    rad = lv === 2 ? 10 : lv === 1 ? 8 : 6;
  const g = new TubeGeometry(curve, segs, r, rad, false);
  if (ribbed) {
    const P = g.attributes.position.array,
      N = g.attributes.normal.array;
    const T = curve.computeFrenetFrames(segs, false).tangents;
    for (let i = 0; i <= segs; i++) {
      const s = (i / segs) * len,
        ph = (s / pitch) * Math.PI * 2;
      const dr = r * 0.09 * Math.cos(ph),
        slope = -r * 0.09 * Math.sin(ph) * ((Math.PI * 2) / pitch);
      for (let j = 0; j <= rad; j++) {
        const k = (i * (rad + 1) + j) * 3;
        P[k] += N[k] * dr;
        P[k + 1] += N[k + 1] * dr;
        P[k + 2] += N[k + 2] * dr;
        const t = T[i],
          nx = N[k] - t.x * slope * 0.5,
          ny = N[k + 1] - t.y * slope * 0.5,
          nz = N[k + 2] - t.z * slope * 0.5,
          l = Math.hypot(nx, ny, nz) || 1;
        N[k] = nx / l;
        N[k + 1] = ny / l;
        N[k + 2] = nz / l;
      }
    }
  }
  f.geo(o.key || 'rubber', g, 0, 0, 0, { uv: [len / 0.03, 1], c: o.c ?? 0xffffff, ...o.part });
  const ends = o.ends ?? 'both';
  const end = (p, d) => {
    const q = f.child(...p);
    const ry = Math.atan2(d.x, d.z),
      rx = -Math.asin(Math.max(-1, Math.min(1, d.y)));
    const c = q.child(0, 0, 0, ry, rx);
    c.cyl('metal', r * 1.35, r * 2.2, 0, 0, -r * 0.9, { ax: 'z', c: M.steel, n: 14, ...o.part });
    c.cyl('metal', r * 1.55, r * 0.9, 0, 0, -r * 2.2, { ax: 'z', c: M.chrome, n: 6, ...o.part });
    c.tor(o.glow || 'gl', r * 1.38, r * 0.16, 0, 0, -r * 0.2, { c: [2.4, 2.4, 2.4], n: 20, rn: 4, ...o.part });
  };
  if (ends === 'both' || ends === 'a') end(pts[0], curve.getTangent(0).negate());
  if (ends === 'both' || ends === 'b') end(pts[pts.length - 1], curve.getTangent(1));
  return curve;
}

/** A sagging hose or cable between a and b (local points): `sag` metres at the middle. */
export function hang(f, a, b, sag, r, o = {}) {
  const pts = [];
  for (let k = 0; k <= 8; k++) {
    const t = k / 8;
    pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]);
  }
  return hose(f, pts, r, { smooth: r < 0.035, ...o });
}

// ── small parts ──

function gauge(f, K, x, y, z, R = 0.12, o = {}) {
  f.cyl('metal', R * 1.15, 0.05, x, y, z + 0.025, { ax: 'z', c: M.chrome, n: 24 });
  f.plate('atlas', K.rects.gauge, R * 2, R * 2, x, y, z + 0.052);
  const nd = K.bone(f, x, y, z + 0.058);
  nd.f.box('dark', 0.008, R * 0.85, 0.004, 0, R * 0.32, 0, { r: 0, c: 0xb01010 });
  nd.f.cyl('metal', 0.012, 0.008, 0, 0, 0.002, { ax: 'z', c: M.black, n: 8 });
  K.needle(nd.bone, o.base ?? 0, o.amp ?? 0.5, o.rate ?? 0.07);
}

function fan(f, K, x, y, z, R, o = {}) {
  // a round duct, its guard of wire rings and bars, and the rotor turning behind it
  f.cyl('dark', R + 0.02, 0.16, x, y, z - 0.06, { ax: 'z', n: 28, open: true });
  f.cyl('dark', R + 0.02, 0.01, x, y, z - 0.13, { ax: 'z', n: 28 });
  f.tor('metal', R + 0.03, 0.018, x, y, z + 0.02, { c: M.gun, n: 32 });
  for (const k of [0.35, 0.65, 0.92]) f.tor('metal', R * k, 0.004, x, y, z + 0.03, { c: M.steel, n: 24, rn: 3, lod: 1 });
  for (const a of [0, Math.PI / 2]) f.box('metal', R * 2, 0.008, 0.008, x, y, z + 0.03, { rz: a, r: 0, c: M.steel, lod: 1 });
  const rot = K.bone(f, x, y, z - 0.05);
  rot.f.cyl('metal', R * 0.22, 0.06, 0, 0, 0, { ax: 'z', c: M.gun, n: 16 });
  for (let k = 0; k < 7; k++)
    rot.f.child(0, 0, 0, 0, 0, (k / 7) * Math.PI * 2).box('metal', R * 0.2, R * 0.74, 0.012, 0, R * 0.55, 0, { ry: 0.5, r: 0, c: M.steel });
  K.spin(rot.bone, o.rate ?? 1.2);
}

function bolts4(f, w, h, x, y, z, inset = 0.04) {
  f.bolts(
    'metal',
    [
      [x - w / 2 + inset, y - h / 2 + inset],
      [x + w / 2 - inset, y - h / 2 + inset],
      [x - w / 2 + inset, y + h / 2 - inset],
      [x + w / 2 - inset, y + h / 2 - inset],
    ],
    z,
    0.014,
    { c: M.steel },
  );
}

function screen(f, K, slot, w, h, x, y, z, o = {}) {
  f.box('dark', w + 0.06, h + 0.06, 0.05, x, y, z - 0.025, { c: 0x111215, r: 0.012, ...o.part });
  f.plate('scr', K.scr.rect(slot), w, h, x, y, z + 0.002, o.part);
  f.box('metal', w + 0.07, 0.012, 0.014, x, y - h / 2 - 0.035, z + 0.003, { r: 0, c: M.gun, lod: 2 });
}

// ── the fittings ──

/** A tall charging / fuel unit: cabinet, display, gauges, holstered nozzle (its hose given back), fan, pump, beacon. */
export function charger(f, K, o = {}) {
  const W = 2.3,
    D = 0.86,
    acc = o.accent ?? P.amber;
  f.box('paint', W + 0.1, 0.14, D + 0.12, 0, 0.07, D / 2 + 0.06, { c: P.graph, r: 0.02 });
  f.plate('atlas', K.rects.hazard, W, 0.1, 0, 0.07, D + 0.121);
  f.box('paint', W, 3.0, D, 0, 1.64, D / 2, { c: P.gun, r: 0.05 });
  f.box('paint', W + 0.12, 0.26, D + 0.1, 0, 3.27, D / 2 + 0.02, { c: P.dark, r: 0.05 });
  f.box('paint', 0.5, 3.0, 0.06, -W / 2 + 0.25, 1.64, D + 0.03, { c: acc, r: 0.02 }); // the accent door
  const z = D + 0.0;
  // display and gauges
  screen(f, K, o.slot || 'charge', 0.98, 0.56, -0.05, 2.55, z + 0.06);
  gauge(f, K, 0.78, 2.72, z, 0.12, { base: -0.4, amp: 0.25, rate: 0.05 });
  gauge(f, K, 0.78, 2.36, z, 0.12, { base: 0.6, amp: 0.4, rate: 0.031 });
  f.plate('atlas', K.rects[o.label || 'h2'], 0.74, 0.28, -0.05, 2.08, z + 0.004);
  f.plate('atlas', K.rects.hv, 0.36, 0.135, 0.78, 2.08, z + 0.004, { lod: 1 });
  // the world's light down the cabinet's edges, a thin band under the hood
  for (const sx of [-1, 1]) f.box('gl', 0.035, 2.5, 0.02, sx * (W / 2 - 0.03), 1.75, z + 0.005, { r: 0, c: [1.6, 1.6, 1.6] });
  f.box('gs', W - 0.2, 0.03, 0.02, 0, 3.13, D + 0.07, { r: 0, c: [1.8, 1.8, 1.8] });
  // the nozzle bay: a recess, the holster, the gun, its hose leaving at the bottom
  f.box('dark', 0.74, 0.92, 0.04, -0.05, 1.45, z + 0.01, { r: 0.02 });
  f.box('metal', 0.2, 0.14, 0.16, -0.05, 1.68, z + 0.09, { c: M.gun });
  f.box('paint', 0.11, 0.34, 0.12, -0.05, 1.5, z + 0.12, { c: acc, rx: 0.25 });
  f.cyl('metal', 0.035, 0.3, -0.05, 1.78, z + 0.2, { c: M.chrome, rx: -0.5, n: 12 });
  f.tor('gl', 0.042, 0.008, -0.05, 1.9, z + 0.27, { ax: 'y', rx: -0.5, c: [2.5, 2.5, 2.5], n: 16, rn: 4 });
  // keypad and stop button
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 3; c++) f.box('metal', 0.07, 0.05, 0.025, 0.66 + c * 0.09, 1.86 - r * 0.07, z + 0.012, { c: M.black, r: 0.008, lod: 1 });
  f.cyl('paint', 0.075, 0.03, 0.78, 1.45, z + 0.015, { ax: 'z', c: P.yellow, n: 20 });
  f.cyl('paint', 0.05, 0.05, 0.78, 1.45, z + 0.04, { ax: 'z', c: P.red, n: 20 });
  // the fan low on the right, the grille low on the left
  fan(f, K, 0.6, 0.62, z + 0.01, 0.26, { rate: o.fanRate ?? 0.9 });
  f.plate('atlas', K.rects.vent, 0.9, 0.5, -0.5, 0.6, z + 0.004);
  // a dosing pump on the accent door: body, crosshead, rod that strokes
  f.cyl('metal', 0.07, 0.42, -W / 2 + 0.25, 0.95, z + 0.13, { c: M.alu, n: 18 });
  f.cyl('metal', 0.085, 0.05, -W / 2 + 0.25, 0.72, z + 0.13, { c: M.gun, n: 18 });
  f.cyl('metal', 0.085, 0.05, -W / 2 + 0.25, 1.18, z + 0.13, { c: M.gun, n: 18 });
  f.box('metal', 0.1, 0.06, 0.1, -W / 2 + 0.25, 1.7, z + 0.13, { c: M.gun });
  const pump = K.bone(f, -W / 2 + 0.25, 1.2, z + 0.13);
  pump.f.cyl('metal', 0.022, 0.5, 0, 0.25, 0, { c: M.chrome, n: 10 });
  pump.f.box('metal', 0.12, 0.05, 0.08, 0, 0.5, 0, { c: M.steel });
  K.stroke(pump.bone, 0.12, o.pumpRate ?? 0.18);
  f.box('metal', 0.02, 0.62, 0.02, -W / 2 + 0.33, 1.45, z + 0.13, { r: 0, c: M.steel, lod: 1 });
  // seams and bolts
  for (const y of [1.0, 3.06]) f.seam(W - 0.04, 0.008, 0, y, z);
  f.seam(0.008, 2.9, -W / 2 + 0.5, 1.64, z);
  bolts4(f, W - 0.6, 2.8, 0.25, 1.64, z + 0.06);
  f.plate('atlas', K.rects.serial, 0.24, 0.08, 0.7, 1.05, z + 0.004, { lod: 2 });
  // beacon on the hood, status lights by the display
  f.cyl('metal', 0.09, 0.08, 0.8, 3.44, 0.45, { c: M.gun, n: 16 });
  f.cyl('gf', 0.07, 0.12, 0.8, 3.54, 0.45, { c: [2.6, 1.2, 0.25], n: 16 });
  f.cyl('metal', 0.075, 0.02, 0.8, 3.61, 0.45, { c: M.gun, n: 16 });
  K.led(f, 0.8, 3.54, 0.45, { c: G.amber, mode: 'blink', rate: 0.33, s: 0.075, h: 0.13, up: true });
  [G.green, G.green, G.amber, G.dim].forEach((c, i) =>
    K.led(f, -0.48 + i * 0.1, 2.2, z + 0.01, { c, mode: i === 2 ? 'blink' : i === 3 ? 'off' : 'on', rate: 0.5 + i * 0.1, phase: i * 0.3 }),
  );
  // conduits from the hood up into a junction box on the wall
  for (const dx of [0.55, 0.72]) f.cyl('metal', 0.035, 1.6, dx, 4.2, 0.18, { c: M.steel, n: 10 });
  f.box('paint', 0.62, 0.66, 0.26, 0.63, 5.2, 0.15, { c: P.dark, r: 0.03 });
  f.plate('atlas', K.rects.warn, 0.14, 0.12, 0.63, 5.32, 0.282, { lod: 1 });
  K.led(f, 0.5, 5.02, 0.29, { c: G.green, mode: 'on' });
  K.led(f, 0.6, 5.02, 0.29, { c: G.red, mode: 'blink', rate: 0.2, phase: 0.6 });
  bolts4(f, 0.62, 0.66, 0.63, 5.2, 0.28);
  // where the nozzle's hose leaves the cabinet (local), for the floor hose
  return { port: [-0.05, 1.26, z + 0.1] };
}

/** A rack of energy cells: steel frame, three shelves, cells standing with bands of light, a status light each. */
export function cellRack(f, K, o = {}) {
  const W = 2.6,
    D = 0.68,
    shelves = [0.16, 0.98, 1.8];
  for (const x of [-W / 2, W / 2]) for (const z of [0.07, D - 0.04]) f.box('metal', 0.07, 2.62, 0.07, x, 1.31, z, { c: M.gun, r: 0.01 });
  for (const y of shelves) {
    f.box('paint', W, 0.05, D, 0, y, D / 2, { c: P.dark, r: 0.01 });
    f.box('paint', W, 0.08, 0.03, 0, y + 0.015, D + 0.005, { c: P.yellow, r: 0.008 });
    f.box('metal', W, 0.02, 0.02, 0, y + 0.58, D - 0.02, { r: 0, c: M.steel, lod: 1 }); // the retaining bar
  }
  f.box('paint', W + 0.1, 0.08, D + 0.06, 0, 2.62, D / 2, { c: P.dark });
  f.box('metal', W - 0.1, 2.4, 0.03, 0, 1.3, 0.03, { c: M.gun, r: 0 }); // the back plate with the bus bars
  for (const y of shelves) f.box('metal', W - 0.2, 0.05, 0.03, 0, y + 0.45, 0.06, { r: 0, c: M.copper });
  f.plate('atlas', K.rects.cells, 0.6, 0.22, -0.7, 2.47, D + 0.035);
  f.plate('atlas', K.rects.noflame, 0.52, 0.2, 0.55, 2.47, D + 0.035, { lod: 1 });
  let k = 0;
  shelves.forEach((y, si) => {
    for (let i = 0; i < 5; i++, k++) {
      const x = -1.0 + i * 0.5;
      const lit = (k * 7) % 9 !== 3; // (a few slots stand empty)
      K.led(f, x, y + 0.02, D + 0.025, {
        c: lit ? (k % 6 === 4 ? G.amber : G.green) : G.dim,
        mode: !lit ? 'off' : k % 6 === 4 ? 'blink' : k % 5 === 1 ? 'breathe' : 'on',
        rate: 0.25 + (k % 4) * 0.07,
        phase: k * 0.37,
        s: 0.02,
      });
      if (!lit) continue;
      const c = si === 1 ? P.white : k % 3 ? P.light : P.white;
      f.lathe(
        'paint',
        [
          [0, 0],
          [0.15, 0],
          [0.16, 0.03],
          [0.16, 0.6],
          [0.13, 0.66],
          [0.06, 0.68],
          [0, 0.68],
        ],
        x,
        y + 0.025,
        D / 2,
        { c, n: 22 },
      );
      f.cyl('metal', 0.035, 0.07, x, y + 0.73, D / 2, { c: M.chrome, n: 10 });
      f.cyl('metal', 0.05, 0.025, x, y + 0.7, D / 2, { c: M.gun, n: 10 });
      f.plate('atlas', K.rects['num' + (k % 6)], 0.09, 0.06, x, y + 0.2, D / 2 + 0.162, { lod: 2 });
      for (const yy of [0.34, 0.5]) K.band(f, x, y + 0.025 + yy, D / 2, 0.163, 0.018, { rate: 0.12 + (k % 5) * 0.03, phase: k * 0.9 + yy });
    }
  });
}

/** A pegboard tool wall over a workbench: board, shelf with bins, a light bar, tools hanging, bench with drawers and a vise. */
export function toolWall(f, K, o = {}) {
  const W = 2.8;
  // the board
  f.box('paint', W + 0.08, 1.9, 0.05, 0, 2.1, 0.06, { c: P.graph, r: 0.01 });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) f.plate('atlas', K.rects.pegboard, W / 4, 0.9, -W / 2 + W / 8 + (i * W) / 4, 1.65 + j * 0.9, 0.088);
  f.plate('atlas', K.rects.tools, 0.8, 0.2, 0, 3.17, 0.095);
  // shelf, bins, the light bar under it
  f.box('paint', W + 0.1, 0.05, 0.4, 0, 3.32, 0.25, { c: P.dark });
  for (let i = 0; i < 7; i++) {
    const x = -W / 2 + 0.24 + i * 0.39,
      c = i % 3 === 1 ? P.blue : P.amber;
    f.box('paint', 0.32, 0.2, 0.3, x, 3.45, 0.25, { c, r: 0.015, lod: 1 });
    f.plate('atlas', K.rects['num' + (i % 6)], 0.12, 0.08, x, 3.45, 0.401, { lod: 2 });
  }
  f.box('metal', W, 0.04, 0.06, 0, 3.27, 0.36, { c: M.gun, r: 0.01 });
  f.box('gl', W - 0.1, 0.012, 0.03, 0, 3.248, 0.36, { r: 0, c: [2.4, 2.4, 2.4] });
  // tools: spanners in a row, screwdrivers, a hammer, a torque wrench, pliers, coiled cable, an impact gun
  const T = f.child(0, 0, 0.1);
  for (let i = 0; i < 8; i++) {
    const L = 0.16 + i * 0.022,
      x = -1.25 + i * 0.075;
    spanner(T, x, 2.75, L, 0);
  }
  for (let i = 0; i < 6; i++) {
    const x = -0.55 + i * 0.07,
      c = [P.red, P.amber, P.blue, P.red, P.yellow, P.teal][i];
    T.cyl('paint', 0.016, 0.11, x, 2.86, 0.03, { c, n: 8, lod: 1 });
    T.cyl('metal', 0.004, 0.14, x, 2.73, 0.03, { c: M.chrome, n: 5, lod: 1 });
  }
  T.cyl('paint', 0.016, 0.3, 0.05, 2.62, 0.03, { c: P.dark, n: 8 }); // hammer handle
  T.box('metal', 0.14, 0.045, 0.045, 0.05, 2.8, 0.03, { c: M.steel, r: 0.008 });
  T.cyl('metal', 0.012, 0.6, 0.3, 2.55, 0.03, { c: M.chrome, n: 8 }); // torque wrench
  T.cyl('paint', 0.02, 0.16, 0.3, 2.2, 0.03, { c: P.dark, n: 10 });
  T.cyl('metal', 0.03, 0.05, 0.3, 2.86, 0.03, { c: M.chrome, n: 10, ax: 'z' });
  for (const s of [-1, 1]) T.box('paint', 0.02, 0.18, 0.015, 0.48 + s * 0.02, 2.66, 0.03, { rz: s * 0.12, c: P.red, r: 0.005, lod: 1 }); // pliers
  T.tor('rubber', 0.13, 0.014, 0.78, 2.55, 0.03, { c: 0xffffff, n: 24 }); // a coiled lead
  T.tor('rubber', 0.11, 0.014, 0.78, 2.53, 0.045, { c: 0xffffff, n: 24, lod: 1 });
  T.tor('paint', 0.035, 0.006, 0.78, 2.69, 0.03, { c: P.amber, n: 12, lod: 1 });
  // impact gun on its hook
  T.box('paint', 0.22, 0.1, 0.08, 1.1, 2.35, 0.05, { c: P.amber, r: 0.03 });
  T.box('paint', 0.07, 0.18, 0.07, 1.04, 2.22, 0.05, { c: P.graph, r: 0.02, rz: 0.2 });
  T.cyl('metal', 0.025, 0.08, 1.24, 2.35, 0.05, { ax: 'x', c: M.chrome, n: 10 });
  // socket rail
  T.box('metal', 0.6, 0.025, 0.02, 0.95, 2.95, 0.02, { c: M.alu, r: 0 });
  for (let i = 0; i < 9; i++) T.cyl('metal', 0.012 + i * 0.002, 0.05, 0.7 + i * 0.062, 2.92, 0.04, { c: M.chrome, n: 8, lod: 1 });
  // the bench
  f.box('paint', W, 0.06, 0.8, 0, 0.92, 0.42, { c: P.dark, r: 0.015 });
  f.box('metal', W, 0.02, 0.02, 0, 0.94, 0.83, { c: M.alu, r: 0 });
  f.box('paint', 0.9, 0.86, 0.72, -W / 2 + 0.5, 0.45, 0.4, { c: o.accent ?? P.amber, r: 0.025 });
  for (let i = 0; i < 4; i++) {
    f.seam(0.86, 0.006, -W / 2 + 0.5, 0.2 + i * 0.2, 0.76);
    f.cyl('metal', 0.008, 0.4, -W / 2 + 0.5, 0.27 + i * 0.2, 0.78, { ax: 'x', c: M.alu, n: 6, lod: 1 });
  }
  for (const x of [0.4, W / 2 - 0.06]) for (const z of [0.08, 0.76]) f.box('metal', 0.05, 0.9, 0.05, x, 0.45, z, { c: M.gun, r: 0.008 });
  f.box('metal', W / 2 - 0.1, 0.03, 0.7, 0.8, 0.18, 0.42, { c: M.gun, r: 0.005, lod: 1 });
  // a vise, a parts tray, a diagnostic box with its lead, a tablet screen
  const v = f.child(0.95, 0.95, 0.62);
  v.box('metal', 0.18, 0.1, 0.22, 0, 0.05, 0, { c: M.gun });
  v.box('metal', 0.2, 0.08, 0.06, 0, 0.14, 0.08, { c: M.gun });
  v.box('metal', 0.2, 0.08, 0.06, 0, 0.14, -0.05, { c: M.gun });
  v.cyl('metal', 0.012, 0.3, 0, 0.12, 0.2, { ax: 'z', c: M.chrome, n: 8 });
  f.box('metal', 0.36, 0.04, 0.24, 0.35, 0.97, 0.5, { c: M.alu, r: 0.01, lod: 1 });
  for (let i = 0; i < 5; i++) f.cyl('metal', 0.012, 0.03, 0.25 + i * 0.05, 1.0, 0.48 + (i % 2) * 0.05, { c: M.brass, n: 6, lod: 2 });
  f.box('paint', 0.34, 0.2, 0.24, -0.3, 1.05, 0.4, { c: P.graph, r: 0.02 });
  screen(f, K, o.slot || 'wave', 0.24, 0.12, -0.3, 1.06, 0.53);
  K.led(f, -0.42, 1.12, 0.522, { c: G.green, mode: 'breathe', rate: 0.2 });
  hang(f, [-0.15, 1.0, 0.45], [0.1, 0.97, 0.7], 0.0, 0.01, { ends: 'none', part: { lod: 1 } });
}

function spanner(T, x, y, L, z) {
  const w = 0.012 + L * 0.06,
    hr = w * 1.4;
  const s = new Shape();
  s.moveTo(-w / 2, -L / 2);
  s.lineTo(w / 2, -L / 2);
  s.lineTo(w / 2, L / 2);
  s.lineTo(-w / 2, L / 2);
  s.lineTo(-w / 2, -L / 2);
  const g = new ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: false });
  T.geo('metal', g, x, y, z, { c: M.chrome, lod: 1 });
  for (const sy of [-1, 1]) {
    const h = new Shape();
    h.absarc(0, 0, hr, 0, Math.PI * 2, false);
    const hole = new Path();
    for (let k = 0; k <= 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      (k ? hole.lineTo : hole.moveTo).call(hole, Math.cos(a) * hr * 0.55, Math.sin(a) * hr * 0.55);
    }
    h.holes.push(hole);
    T.geo('metal', new ExtrudeGeometry(h, { depth: 0.008, bevelEnabled: false, curveSegments: 8 }), x, y + (sy * L) / 2, z, { c: M.chrome, lod: 1 });
  }
}

/** A cargo case: bevelled body with ribs, corner caps, latches, handles, a label; `glow` puts a lit strip along it. */
export function crate(f, K, w, h, d, x, y, z, ry, o = {}) {
  const c = f.child(x, y, z, ry);
  c.box('paint', w, h, d, 0, h / 2, 0, { c: o.c ?? P.dark, r: 0.04 });
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) c.box('metal', 0.1, h + 0.01, 0.1, (sx * (w - 0.08)) / 2, h / 2, (sz * (d - 0.08)) / 2, { c: M.gun, r: 0.025 });
  const nr = Math.max(1, Math.floor(w / 0.35));
  for (let i = 1; i < nr; i++)
    for (const sz of [-1, 1]) c.box('paint', 0.04, h - 0.16, 0.025, -w / 2 + (i * w) / nr, h / 2, sz * (d / 2 + 0.008), { c: o.c2 ?? P.gun, r: 0.008, lod: 1 });
  for (const sx of [-1, 1]) {
    c.box('metal', 0.07, 0.05, 0.03, sx * w * 0.3, h - 0.08, d / 2 + 0.02, { c: M.alu, lod: 1 });
    c.box('dark', 0.22, 0.06, 0.03, sx * (w / 2 + 0.005), h * 0.6, 0, { ry: Math.PI / 2, r: 0.01, lod: 1 });
  }
  c.seam(w - 0.2, 0.008, 0, h - 0.14, d / 2 + 0.003);
  if (o.label) c.plate('atlas', K.rects[o.label], Math.min(0.5, w * 0.4), Math.min(0.5, w * 0.4) * (o.labelAspect ?? 0.375), 0, h * 0.45, d / 2 + 0.03);
  if (o.glow) c.box(o.glow, w - 0.3, 0.025, 0.02, 0, h * 0.2, d / 2 + 0.03, { r: 0, c: [1.6, 1.6, 1.6] });
  if (o.led) K.led(c, w / 2 - 0.15, h - 0.08, d / 2 + 0.03, o.led);
}

/** A barrel: rolled steel with two hoops, a bung. */
export function drum(f, x, z, o = {}) {
  const c = f.child(x, 0, z);
  c.lathe(
    'paint',
    [
      [0, 0],
      [0.28, 0],
      [0.29, 0.02],
      [0.29, 0.86],
      [0.27, 0.88],
      [0, 0.88],
    ],
    0,
    0,
    0,
    { c: o.c ?? P.blue, n: 24 },
  );
  for (const y of [0.29, 0.58]) c.tor('paint', 0.292, 0.012, 0, y, 0, { ax: 'y', c: o.c ?? P.blue, n: 24, rn: 4 });
  c.cyl('metal', 0.04, 0.02, 0.15, 0.89, 0, { c: M.steel, n: 8 });
}

/** A control desk facing the room: a pedestal, a sloped top with three screens, keys and lights. */
export function console_(f, K, o = {}) {
  const W = o.w ?? 2.4;
  f.box('paint', W - 0.3, 0.7, 0.5, 0, 0.38, -0.1, { c: P.graph, r: 0.04 });
  f.box('paint', W, 0.08, 0.75, 0, 0.06, 0, { c: P.dark, r: 0.02 });
  f.box('gs', W - 0.4, 0.02, 0.02, 0, 0.12, 0.38, { r: 0, c: [1.5, 1.5, 1.5] });
  const top = f.child(0, 0.82, 0.05, 0, -0.32);
  top.box('paint', W, 0.08, 0.72, 0, 0, 0, { c: P.gun, r: 0.03 });
  top.box('metal', W + 0.02, 0.03, 0.04, 0, 0.01, 0.37, { c: M.alu, r: 0.01 });
  // keys and lit buttons on the near half
  for (let i = 0; i < 10; i++) top.box('metal', 0.05, 0.02, 0.04, -0.55 + i * 0.06, 0.05, 0.2, { c: M.black, r: 0.006, lod: 1 });
  for (let i = 0; i < 6; i++)
    K.led(top, 0.35 + i * 0.07, 0.05, 0.22, {
      c: [G.green, G.amber, G.cyan, G.green, G.dim, G.red][i],
      mode: ['on', 'blink', 'on', 'breathe', 'off', 'blink'][i],
      rate: 0.15 + i * 0.05,
      phase: i * 0.4,
      s: 0.02,
      up: true,
    });
  // the screens stand on the far edge, tilted back
  const S = f.child(0, 1.02, -0.18, 0, -0.18);
  const sl = o.slots || ['tele', 'wire', 'graph'];
  const sw = (W - 0.3) / 3;
  sl.forEach((s, i) => screen(S, K, s, sw - 0.1, (sw - 0.1) * 0.6, -sw + i * sw, 0.22, 0.02));
  S.box('paint', W - 0.2, 0.05, 0.08, 0, -0.02, -0.02, { c: P.dark, r: 0.015 });
  f.plate('atlas', K.rects.serial, 0.26, 0.085, W / 2 - 0.4, 0.5, 0.152, { lod: 2 });
  fan(f, K, -W / 2 + 0.45, 0.42, 0.152, 0.12, { rate: 1.6 });
}

/** A rolling tool chest: drawers with handles, casters, a push bar, a tray of tools and a tablet on top. */
export function toolCart(f, K, o = {}) {
  const W = 0.9,
    D = 0.55,
    H = 0.92;
  f.box('paint', W, H - 0.12, D, 0, 0.12 + (H - 0.12) / 2, 0, { c: o.c ?? P.red, r: 0.03 });
  for (let i = 0; i < 5; i++) {
    const y = 0.22 + i * 0.15;
    f.seam(W - 0.06, 0.008, 0, y + 0.07, D / 2);
    f.box('metal', W - 0.2, 0.016, 0.03, 0, y + 0.02, D / 2 + 0.02, { c: M.alu, r: 0.006 });
  }
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      f.box('metal', 0.07, 0.04, 0.07, sx * (W / 2 - 0.07), 0.12, sz * (D / 2 - 0.07), { c: M.gun });
      f.cyl('rubber', 0.045, 0.035, sx * (W / 2 - 0.07), 0.045, sz * (D / 2 - 0.07) + 0.02, { ax: 'x', n: 14 });
    }
  f.box('metal', 0.04, 0.04, 0.04, -W / 2 - 0.08, H - 0.05, -D / 2 + 0.08, { c: M.gun, lod: 1 });
  f.box('metal', 0.04, 0.04, 0.04, -W / 2 - 0.08, H - 0.05, D / 2 - 0.08, { c: M.gun, lod: 1 });
  f.cyl('metal', 0.018, D - 0.1, -W / 2 - 0.1, H - 0.05, 0, { ax: 'z', c: M.chrome, n: 10 });
  // the tray, its lip, the tools in it
  f.box('metal', W, 0.025, D, 0, H + 0.012, 0, { c: M.black, r: 0.005 });
  for (const sz of [-1, 1]) f.box('paint', W, 0.05, 0.02, 0, H + 0.04, sz * (D / 2 - 0.01), { c: o.c ?? P.red, r: 0.005 });
  const T = f.child(0, H + 0.03, 0, 0, -Math.PI / 2);
  for (let i = 0; i < 4; i++) spanner(T, -0.3 + i * 0.06, 0.02, 0.18 + i * 0.02, 0);
  f.box('paint', 0.3, 0.07, 0.16, 0.2, H + 0.06, 0.12, { c: P.graph, r: 0.01, lod: 1 });
  f.cyl('paint', 0.016, 0.12, 0.2, H + 0.05, -0.15, { ax: 'x', c: P.amber, n: 8, lod: 1 });
  f.cyl('metal', 0.004, 0.14, 0.07, H + 0.05, -0.15, { ax: 'x', c: M.chrome, n: 5, lod: 1 });
  // the tablet, leaning on a little stand, glowing
  const tb = f.child(-0.1, H + 0.03, -0.05, 0.25, -0.9);
  tb.box('paint', 0.3, 0.02, 0.2, 0, 0.11, 0, { c: P.graph, r: 0.008, rx: Math.PI / 2 });
  tb.plate('scr', K.scr.rect(o.slot || 'diag'), 0.27, 0.17, 0, 0.11, 0.0115);
  f.plate('atlas', K.rects.num3, 0.12, 0.08, W / 2 - 0.12, H - 0.08, D / 2 + 0.003, { lod: 1 });
}

/** A stack of spare tyres, the top one on its rim. */
export function tyres(f, x, z, n = 4) {
  const c = f.child(x, 0, z);
  const prof = [
    [0.2, -0.13],
    [0.3, -0.14],
    [0.355, -0.11],
    [0.37, -0.05],
    [0.37, 0.05],
    [0.355, 0.11],
    [0.3, 0.14],
    [0.2, 0.13],
    [0.2, -0.13],
  ];
  for (let i = 0; i < n; i++) {
    const y = 0.14 + i * 0.282;
    c.lathe('rubber', prof, (i % 2) * 0.015, y, ((i * 7) % 3) * 0.01 - 0.01, { n: 26, uv: [40, 1], ry: i * 0.7 });
    if (i === n - 1) {
      c.lathe(
        'metal',
        [
          [0.0, -0.1],
          [0.2, -0.1],
          [0.205, -0.12],
          [0.215, 0.12],
          [0.2, 0.12],
          [0.06, 0.05],
          [0.0, 0.05],
        ],
        (i % 2) * 0.015,
        y,
        0,
        { c: M.gun, n: 24 },
      );
      for (let k = 0; k < 5; k++) c.box('metal', 0.03, 0.02, 0.17, (i % 2) * 0.015, y + 0.07, 0, { ry: (k / 5) * 6.283, c: M.alu, r: 0, lod: 1, sz: 1 });
    }
  }
}

/** A trolley jack and an axle stand. */
export function jack(f, K, x, z, ry) {
  const c = f.child(x, 0, z, ry);
  c.box('paint', 0.28, 0.12, 0.8, 0, 0.12, 0, { c: P.red, r: 0.03 });
  for (const sx of [-1, 1]) {
    c.cyl('rubber', 0.06, 0.05, sx * 0.16, 0.06, -0.3, { ax: 'x', n: 14 });
    c.cyl('rubber', 0.05, 0.04, sx * 0.12, 0.05, 0.3, { ax: 'x', n: 14 });
  }
  c.box('paint', 0.12, 0.06, 0.42, 0, 0.24, -0.12, { c: P.red, rx: 0.35, r: 0.015 });
  c.cyl('metal', 0.08, 0.03, 0, 0.35, -0.3, { c: M.steel, n: 16 });
  c.cyl('metal', 0.025, 0.12, 0, 0.27, 0.05, { c: M.chrome, n: 10 });
  c.cyl('metal', 0.018, 1.0, 0, 0.42, 0.75, { rx: 1.05, c: M.steel, n: 8 });
  c.cyl('paint', 0.026, 0.14, 0, 0.66, 1.18, { rx: 1.05, c: P.dark, n: 8 });
  // the stand
  const s = f.child(x + 0.6, 0, z - 0.2, ry);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * 6.283;
    s.cyl('paint', 0.018, 0.5, Math.sin(a) * 0.12, 0.23, Math.cos(a) * 0.12, { ry: a, rx: 0.5, c: P.yellow, n: 6 });
  }
  s.cyl('metal', 0.03, 0.5, 0, 0.45, 0, { c: M.chrome, n: 10 });
  s.cyl('paint', 0.06, 0.03, 0, 0.71, 0, { c: P.yellow, n: 12 });
  s.cyl('paint', 0.03, 0.04, 0, 0.2, 0, { c: P.yellow, n: 10 });
}

/** A run of service pipes up the wall: three pipes with flanges and coloured bands, a valve wheel, a gauge, clamps. */
export function pipes(f, K, o = {}) {
  const xs = [-0.2, 0.02, 0.22],
    rs = [0.07, 0.05, 0.085],
    bands = [P.blue, P.yellow, P.teal];
  xs.forEach((x, i) => {
    f.cyl('metal', rs[i], 9.6, x, 4.8, 0.14, { c: M.gun, n: 14 });
    for (let y = 1.0; y < 9; y += 2.1) f.cyl('metal', rs[i] + 0.03, 0.05, x, y + i * 0.3, 0.14, { c: M.steel, n: 14 });
    for (const y of [0.9, 2.6]) f.cyl('paint', rs[i] + 0.004, 0.12, x, y + i * 0.05, 0.14, { c: bands[i], n: 14, lod: 1 });
  });
  for (let y = 0.5; y < 9; y += 1.8) f.box('metal', 0.62, 0.06, 0.24, 0, y, 0.12, { c: M.steel, r: 0.01, lod: 1 });
  // the valve
  f.cyl('metal', 0.1, 0.22, 0.22, 1.45, 0.14, { c: M.gun, n: 14, ax: 'z' });
  f.cyl('metal', 0.02, 0.14, 0.22, 1.45, 0.3, { c: M.chrome, ax: 'z', n: 8 });
  f.tor('paint', 0.11, 0.012, 0.22, 1.45, 0.37, { c: P.red, n: 24, rn: 5 });
  for (let k = 0; k < 3; k++) f.box('paint', 0.22, 0.014, 0.014, 0.22, 1.45, 0.37, { rz: (k / 3) * Math.PI, c: P.red, r: 0 });
  gauge(f, K, -0.2, 1.95, 0.22, 0.08, { base: 0.2, amp: 0.3, rate: 0.04 });
  f.cyl('metal', 0.015, 0.1, -0.2, 1.95, 0.16, { ax: 'z', c: M.brass, n: 8 });
  f.plate('atlas', K.rects[o.label || 'o2'], 0.12, 0.12, 0.02, 1.4, 0.21);
  K.led(f, 0.02, 2.25, 0.2, { c: o.ledC || G.green, mode: o.ledMode || 'on', rate: 0.3 });
}

/** A low marker lamp on the floor: a wedge housing and a lens of light facing out along local +z. */
export function floorLamp(f, x, z, ry, key = 'gl') {
  const c = f.child(x, 0, z, ry);
  c.box('metal', 0.36, 0.09, 0.2, 0, 0.045, 0, { c: M.gun, r: 0.02 });
  c.box(key, 0.26, 0.035, 0.01, 0, 0.05, 0.102, { r: 0, c: [2.6, 2.6, 2.6] });
  c.bolts(
    'metal',
    [
      [-0.15, 0.06],
      [0.15, 0.06],
    ],
    0.1,
    0.01,
    { c: M.steel },
  );
}

/** A work light on a tripod, its panel aimed at `aim` (local yaw, pitch). */
export function workLight(f, x, z, ry, pitch = 0.25) {
  const c = f.child(x, 0, z, ry);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * 6.283 + 0.5;
    c.cyl('metal', 0.014, 1.1, Math.sin(a) * 0.28, 0.5, Math.cos(a) * 0.28, { ry: a, rx: 0.5, c: M.gun, n: 6 });
  }
  c.cyl('metal', 0.022, 1.2, 0, 1.4, 0, { c: M.alu, n: 8 });
  c.cyl('metal', 0.035, 0.12, 0, 0.95, 0, { c: M.black, n: 8 });
  const h = c.child(0, 2.0, 0, 0, pitch);
  h.box('paint', 0.5, 0.34, 0.08, 0, 0, 0, { c: P.dark, r: 0.02 });
  h.box('gf', 0.44, 0.28, 0.01, 0, 0, 0.042, { r: 0, c: [2.2, 2.1, 1.9] });
  for (let k = 0; k < 5; k++) h.box('metal', 0.012, 0.3, 0.02, -0.2 + k * 0.1, 0, -0.05, { c: M.gun, r: 0, lod: 1 });
  h.box('metal', 0.06, 0.06, 0.06, 0, -0.2, 0, { c: M.gun });
}

/**
 * Service runs along the wall's arc (frame: the room's own, origin at the centre), from angle a0 to a1: pipes at radius r,
 * a cable tray above them with its cables, brackets back to the wall at every rib (`ribs`: their angles), coloured bands.
 */
export function wallRuns(f, a0, a1, ribs, o = {}) {
  const arc = (r, y) => {
    const n = Math.max(4, Math.ceil(Math.abs(a1 - a0) / 0.04));
    return Array.from({ length: n + 1 }, (_, i) => {
      const a = a0 + ((a1 - a0) * i) / n;
      return [r * Math.sin(a), y, -r * Math.cos(a)];
    });
  };
  const pipesR = [
    [15.98, 5.3, 0.09, M.gun],
    [16.0, 5.58, 0.065, M.steel],
    [15.96, 5.82, 0.075, M.gun],
  ];
  for (const [r, y, rr, c] of pipesR) hose(f, arc(r, y), rr, { key: 'metal', c, smooth: true, ends: 'none', seg: 0.35 });
  // the cable tray: a channel on brackets, cables lying in it
  const tray = arc(15.92, 6.3);
  hose(f, tray, 0.11, { key: 'dark', smooth: true, ends: 'none', seg: 0.35, part: { lod: 1 } });
  for (const dy of [0.05, 0.08]) hose(f, arc(15.92 + (dy - 0.06), 6.3 + dy), 0.03, { smooth: true, ends: 'none', seg: 0.35, part: { lod: 1 } });
  for (const a of ribs) {
    const b = f.child(16.05 * Math.sin(a), 0, -16.05 * Math.cos(a), -a);
    b.box('metal', 0.08, 1.3, 0.5, 0, 5.7, 0.1, { c: M.steel, r: 0 });
    for (const [, y] of pipesR) b.box('metal', 0.1, 0.04, 0.36, 0, y - 0.1, 0.05, { c: M.gun, r: 0, lod: 1 });
  }
  // coloured bands and flanges along the pipes
  for (let a = a0 + 0.06 * Math.sign(a1 - a0); Math.abs(a - a0) < Math.abs(a1 - a0) - 0.05; a += 0.17 * Math.sign(a1 - a0)) {
    const b = f.child(0, 0, 0, -a);
    pipesR.forEach(([r, y, rr], i) => {
      b.cyl('paint', rr + 0.006, 0.14, 0, y, -r, { ax: 'x', c: [P.blue, P.yellow, P.teal][i], n: 10, lod: 1, open: true });
      b.cyl('metal', rr + 0.025, 0.04, 0.35, y, -r, { ax: 'x', c: M.steel, n: 10, lod: 2 });
    });
  }
}

/** A thruster on a wheeled cradle: chamber, gimbal ring, two turbopumps with their lines, the bell open towards local +z,
 *  a glow of the world's light deep in its throat. */
export function engine(f, K) {
  const y = 1.0;
  for (const sx of [-1, 1]) {
    f.box('metal', 0.08, 0.08, 2.2, sx * 0.45, 0.16, 0, { c: M.gun, r: 0.01 });
    for (const sz of [-0.8, 0.8]) f.cyl('rubber', 0.07, 0.06, sx * 0.45, 0.07, sz, { ax: 'x', n: 14 });
  }
  for (const z of [-0.55, 0.35]) {
    for (const sx of [-1, 1]) f.box('paint', 0.08, 0.95, 0.12, sx * 0.4, 0.6, z, { rz: sx * 0.35, c: P.yellow, r: 0.015 });
    f.box('paint', 0.9, 0.08, 0.14, 0, 0.2, z, { c: P.yellow, r: 0.015 });
  }
  const e = f.child(0, y, 0);
  e.lathe(
    'metal',
    [
      [0, -1.0],
      [0.26, -1.0],
      [0.3, -0.95],
      [0.3, -0.35],
      [0.22, -0.22],
      [0.17, -0.12],
      [0.2, 0.0],
      [0.3, 0.25],
      [0.42, 0.55],
      [0.54, 0.95],
      [0.56, 1.0],
    ],
    0,
    0,
    0,
    { ax: 'z', c: M.gun, n: 32 },
  );
  e.lathe(
    'metal',
    [
      [0.545, 0.99],
      [0.525, 0.95],
      [0.41, 0.55],
      [0.29, 0.25],
      [0.19, 0.0],
      [0.16, -0.1],
      [0, -0.1],
    ],
    0,
    0,
    0,
    { ax: 'z', c: 0x6a5a6a, n: 32 },
  );
  e.cyl('gl', 0.15, 0.02, 0, 0, -0.08, { ax: 'z', c: [2.6, 2.6, 2.6], n: 20 });
  e.tor('gs', 0.5, 0.012, 0, 0, 0.82, { c: [1.6, 1.6, 1.6], n: 40, rn: 4 });
  e.tor('metal', 0.57, 0.02, 0, 0, 1.0, { c: M.chrome, n: 40, rn: 6 });
  e.tor('metal', 0.42, 0.04, 0, 0, -0.5, { c: M.steel, n: 32, rn: 6 }); // the gimbal ring
  for (const sx of [-1, 1]) e.box('metal', 0.06, 0.06, 0.2, sx * 0.42, 0, -0.5, { c: M.steel, r: 0.01 });
  for (const z of [-0.85, -0.6, -0.4]) e.tor('metal', 0.305, 0.012, 0, 0, z, { c: M.copper, n: 28, rn: 4, lod: 1 });
  for (const sx of [-1, 1]) {
    e.cyl('metal', 0.12, 0.42, sx * 0.48, 0.18, -0.75, { ax: 'z', c: M.alu, n: 16 });
    e.cyl('metal', 0.13, 0.04, sx * 0.48, 0.18, -0.55, { ax: 'z', c: M.gun, n: 16 });
    hose(
      e,
      [
        [sx * 0.48, 0.18, -0.52],
        [sx * 0.4, 0.3, -0.3],
        [sx * 0.2, 0.28, -0.25],
      ],
      0.03,
      { key: 'metal', c: M.copper, smooth: true, ends: 'none' },
    );
  }
  e.plate('atlas', K.rects.serial, 0.3, 0.1, 0, 0.31, -0.7, { rx: -Math.PI / 2 + 0.0, lod: 1 });
  f.plate('atlas', K.rects.hv, 0.32, 0.12, 0, 0.21, 0.43);
  K.led(f, 0.25, 0.21, 0.43, { c: G.amber, mode: 'blink', rate: 0.17 });
}

/** A catwalk along the wall's arc from angle a0 to a1 at height y: deck plates on brackets at every rib (`ribs`), grating on
 *  top, posts and two rails, a kick plate, lights under it, and a ladder down at the a0 end. Frame: the room's own. */
export function catwalk(f, K, a0, a1, ribs, y = 3.9) {
  const r0 = 15.25,
    r1 = 16.24,
    sg = Math.sign(a1 - a0),
    n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 0.05));
  const rm = (r0 + r1) / 2;
  for (let i = 0; i < n; i++) {
    const a = a0 + ((a1 - a0) * (i + 0.5)) / n,
      len = 2 * rm * Math.sin(Math.abs(a1 - a0) / n / 2) + 0.02;
    const b = f.child(rm * Math.sin(a), y, -rm * Math.cos(a), -a);
    b.box('metal', len, 0.06, r1 - r0, 0, -0.03, 0, { c: M.gun, r: 0 });
    b.plate('atlas', K.rects.grate, r1 - r0 - 0.06, len - 0.03, 0, 0.002, 0, { rx: -Math.PI / 2, rz: Math.PI / 2 });
    // the kick plate and the edge beam
    const e = f.child(r0 * Math.sin(a), y, -r0 * Math.cos(a), -a);
    e.box('paint', len, 0.12, 0.03, 0, 0.06, 0, { c: P.yellow, r: 0 });
    e.box('metal', len, 0.2, 0.08, 0, -0.1, 0.0, { c: M.gun, r: 0 });
    e.box('gs', len - 0.05, 0.02, 0.02, 0, -0.205, 0.03, { r: 0, c: [1.3, 1.3, 1.3] });
    // posts
    e.cyl('metal', 0.022, 1.0, -len / 2, 0.5, 0.02, { c: M.alu, n: 6 });
  }
  const arc = (r, yy) => {
    const m = Math.max(4, Math.ceil(Math.abs(a1 - a0) / 0.04));
    return Array.from({ length: m + 1 }, (_, i) => {
      const a = a0 + ((a1 - a0) * i) / m;
      return [r * Math.sin(a), yy, -r * Math.cos(a)];
    });
  };
  hose(f, arc(r0 + 0.02, y + 1.0), 0.026, { key: 'metal', c: M.alu, smooth: true, ends: 'none', seg: 0.35 });
  hose(f, arc(r0 + 0.02, y + 0.55), 0.018, { key: 'metal', c: M.alu, smooth: true, ends: 'none', seg: 0.35 });
  // knee braces from the ribs
  for (const a of ribs) {
    if (sg * (a - a0) < 0 || sg * (a - a1) > 0) continue;
    const b = f.child(16.25 * Math.sin(a), y, -16.25 * Math.cos(a), -a);
    b.box('metal', 0.1, 0.12, 1.0, 0, -0.12, 0.5, { c: M.gun, r: 0.01 });
    b.box('metal', 0.08, 1.25, 0.08, 0, -0.62, 0.42, { rx: -0.72, c: M.gun, r: 0.01 });
  }
  // the ladder at the near end
  const la = a0 - sg * 0.012,
    L = f.child((r0 - 0.25) * Math.sin(la), 0, -(r0 - 0.25) * Math.cos(la), -la);
  for (const sx of [-0.22, 0.22]) L.box('metal', 0.05, y + 1.0, 0.05, sx, (y + 1.0) / 2, 0.0, { c: M.alu, r: 0.01 });
  for (let yy = 0.3; yy < y; yy += 0.3) L.cyl('metal', 0.016, 0.44, 0, yy, 0.0, { ax: 'x', c: M.steel, n: 6 });
  for (const yy of [1.2, 2.2, 3.2]) L.tor('metal', 0.36, 0.014, 0, yy, 0.3, { ax: 'y', arc: Math.PI, rz: 0, ry: Math.PI, c: M.alu, n: 16, rn: 4, lod: 1 });
  K.led(L, 0.0, y + 1.1, 0.0, { c: G.amber, mode: 'breathe', rate: 0.1, s: 0.03, up: true });
}
