// THE WHALERS' GEAR ON THE ICE (Wake; new in round 12). The builders here, `sledge`, `harpoonRack`, `tryWorks` and `whaleTent`,
// were each a prop of their own at first (eight draws a camp); they are now put together into ONE prop a camp, `whalecamp`,
// and one for the gear by the grid, `quaygear` (props/floemarks.js `whaleCamp` and `quayGear`, defined in scenery/Wake.js).
//
// Why: NEXT.md's list of props below the bar names "Wake: quay furniture, whalers' gear" (issues/wake.md WAK-10), and the
// floe beside the road reads empty for most of the lap (WAK-3..9). The owner's bar: "truly high quality detailed models ..
// basic polygonal shapes are not acceptable, things need smaller details .. mechanical stuff need to LOOK functional, and
// have layers and depth, we want subtle lighting integrated into designs when suitable"; and "always think of what the prop
// represents, what it is thematically, and if it's position makes sense".
// The story: nobody has built a harbour on the Sound, but whalers have always come out on the ice after the leviathans (they
// made the jaw gate over the grid). They work from camps on the floe near the leads: a tent, a try-works to boil down what they
// take, the freight sledges they hauled it all out on, and racks of harpoons and lances. scenery/Wake.js `_verge` sets the camps out.
//
// Each builder is (s, g, far): `far` leaves out lines, lashings, hoops and the small things, and turns round things with fewer
// sides (never fewer than six where the outline shows), keeping every part that makes the outline at the same place.
import { BoxGeometry, CylinderGeometry, ConeGeometry, LatheGeometry, TorusGeometry, ExtrudeGeometry, Shape, Vector2 } from 'three';
import { registerPalette } from '../Surface.js';
import { sweepGeo } from '../scenery/Monsoon.js';
import { flameSpots } from './softflame.js';

export const W = {
  wood: 0x8a6446, // weathered timber brought out on the sledges
  dwood: 0x5b3f2d,
  iron: 0x34312f,
  rust: 0x6e3c27,
  rope: 0xc4a874,
  bone: 0xe6dcc6,
  brick: 0x86503c, // firebrick of the try-works
  snow: 0xfff4f6,
};
registerPalette(W);
const CANVAS = 0xd8cdb4,
  DCANVAS = 0xa79a80,
  SOOT = 0x2a2522,
  OIL = 0x1c1712;
const FIRE = [3.6, 1.5, 0.4],
  EMBER = [3.0, 0.8, 0.18],
  LAMP = [3.4, 1.9, 0.75];

// a cask: staves bulging between two heads, `r` at the bilge, `h` long, standing on its origin; iron hoops (near only)
export function cask(s, far, x, y, z, rx, ry, rz, r = 0.32, h = 0.85) {
  const pts = [];
  const n = far ? 4 : 6;
  pts.push(new Vector2(0.0001, 0));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push(new Vector2(r * (0.84 + 0.16 * Math.sin(t * Math.PI)), t * h));
  }
  pts.push(new Vector2(0.0001, h));
  const g = new LatheGeometry(pts, far ? 7 : 10);
  g.translate(0, -h / 2, 0);
  s.surf('wood').add(g, W.wood, x, y, z, rx, ry, rz);
  s.surf(null);
  if (far) return;
  for (const t of [0.1, 0.32, 0.68, 0.9]) {
    const rr = r * (0.84 + 0.16 * Math.sin(t * Math.PI)) + 0.006,
      hoop = new CylinderGeometry(rr, rr, 0.035, 10, 1, true);
    hoop.translate(0, (t - 0.5) * h, 0);
    s.add(hoop, W.iron, x, y, z, rx, ry, rz);
  }
}
// a coil of line lying flat: three turns stacked
export function coil(s, x, y, z, R = 0.3) {
  s.surf('cloth');
  for (let i = 0; i < 3; i++) s.add(new TorusGeometry(R - i * 0.035, 0.028, 4, 12), W.rope, x, y + 0.028 + i * 0.05, z, Math.PI / 2, 0, 0);
  s.surf(null);
}
// a harpoon or a lance lying from a to b (unit along its own length): ash shaft, iron shank, a barbed head
export function harpoon(s, far, x, y, z, ry, rz, len = 2.6, lance = false) {
  s.surf('wood').add(new CylinderGeometry(0.028, 0.032, len * 0.72, far ? 6 : 7), W.wood, x, y, z, 0, ry, rz + Math.PI / 2);
  s.surf(null);
  if (far) return;
  // (shank and head along the same line: offset along the shaft's own direction, which after rz+pi/2 then ry is X turned)
  const c = Math.cos(ry),
    sn = Math.sin(ry),
    cz = Math.cos(rz),
    szz = Math.sin(rz),
    along = (d) => [x - c * cz * d, y - szz * d, z + sn * cz * d]; // (the shaft's own +Y, turned as it is)
  const [ax, ay, az] = along(len * 0.36 + len * 0.1);
  s.add(new CylinderGeometry(0.014, 0.018, len * 0.2, 6), W.iron, ax, ay, az, 0, ry, rz + Math.PI / 2);
  const [hx, hy, hz] = along(len * 0.36 + len * 0.2 + 0.12);
  // the head: a flat barbed blade (a four-sided point squashed flat is a blade), turned to lie along the shaft
  s.add(new ConeGeometry(lance ? 0.05 : 0.08, lance ? 0.3 : 0.24, 4), W.iron, hx, hy, hz, 0, ry, rz + Math.PI / 2, 1, 1, 0.22);
}

// THE SLEDGE: a long freight sledge, 5.2 m, front at +Z. Two runners curling up at the bow, shod with iron; stanchions up to a
// slatted bed with side rails; a bow bar; loaded with casks, a canvas-covered bale lashed down, a coil of line, two harpoons.
export function sledge(s, g, far) {
  for (const k of [-1, 1]) {
    const path = [],
      N = far ? 7 : 12;
    for (let i = 0; i <= N; i++) {
      const t = i / N,
        z = -2.5 + t * 5.0,
        up = Math.max(0, (z - 1.6) / 0.9);
      path.push([k * 0.62, 0.09 + up * up * 0.55, z - up * up * 0.12]);
    }
    s.surf('wood').add(
      sweepGeo(path, (t, j, n) => [Math.cos((j / n) * 6.2832 + 0.785) * 0.113, Math.sin((j / n) * 6.2832 + 0.785) * 0.064], 4, { up: [1, 0, 0] }), // (0.16 deep, 0.09 wide)
      W.dwood,
    );
    s.surf(null);
    if (!far) s.add(new BoxGeometry(0.075, 0.025, 4.2), W.iron, k * 0.62, 0.012, -0.4); // (the iron shoe under it, the runner's foot on the snow)
    // stanchions
    for (let i = 0; i < 5; i++) s.surf('wood').box(0.07, 0.3, 0.07, k * 0.62, 0.16, -2.2 + i * 0.95, W.wood);
    s.surf(null);
    // side rail
    s.surf('wood').add(new BoxGeometry(0.07, 0.08, 4.4), W.wood, k * 0.66, 0.5, -0.25);
    s.surf(null);
  }
  // the bed: slats across the stanchions
  s.surf('wood');
  for (let i = 0; i < (far ? 5 : 10); i++) s.add(new BoxGeometry(1.42, 0.045, far ? 0.4 : 0.17), W.wood, 0, 0.47, -2.3 + i * (far ? 1.0 : 0.47));
  // the bow bar between the curls
  s.add(new CylinderGeometry(0.04, 0.04, 1.3, 6), W.dwood, 0, 0.62, 2.35, 0, 0, Math.PI / 2);
  s.surf(null);
  // the load
  cask(s, far, -0.32, 0.49 + 0.42, -1.6, 0, 0, 0);
  cask(s, far, 0.33, 0.49 + 0.42, -1.6, 0, 0.6, 0);
  cask(s, far, 0, 0.49 + 0.29, -0.75, 0, Math.PI / 2, Math.PI / 2, 0.3, 0.8); // (lying across the bed on its bilge)
  // the bale under canvas, lashed down
  s.surf('cloth').add(new BoxGeometry(1.25, 0.62, 1.5, 3, 2, 3), CANVAS, 0, 0.8, 0.55);
  s.surf(null);
  if (far) return;
  s.surf('cloth');
  for (const z of [0.05, 0.55, 1.05]) s.add(new BoxGeometry(1.33, 0.025, 0.04), W.rope, 0, 1.12, z);
  for (const z of [0.05, 0.55, 1.05]) for (const k of [-1, 1]) s.add(new BoxGeometry(0.025, 0.62, 0.04), W.rope, k * 0.645, 0.81, z);
  s.surf(null);
  coil(s, 0.2, 0.495, 1.7, 0.28);
  harpoon(s, far, 0.42, 1.14, 0.35, Math.PI / 2, 0);
  harpoon(s, far, -0.4, 1.14, 0.45, Math.PI / 2, 0, 2.4, true);
  // the hauling line run out ahead over the snow
  s.surf('cloth').add(new CylinderGeometry(0.018, 0.018, 2.25, 5), W.rope, 0, 0.32, 3.43, Math.PI / 2 + 0.26, 0, 0); // (from the bow bar down to the snow)
  s.surf(null);
}

// THE HARPOON RACK: two trestles of jawbone (the old bone the Sound is full of) lashed at the crossing, a timber pole across
// them, harpoons and lances leaning on it, a flensing spade; two line tubs at its foot and a lantern hung from the pole's end.
export function harpoonRack(s, g, far) {
  for (const x of [-1.5, 1.5]) {
    for (const k of [-1, 1]) {
      // a leg of bone, a little curved (a jaw), leaning in to cross above the pole
      const path = [];
      for (let i = 0; i <= (far ? 3 : 6); i++) {
        const t = i / (far ? 3 : 6);
        path.push([x + Math.sin(t * 1.2) * 0.04 * k, -0.25 + t * 2.75, k * (0.75 - t * 0.9)]);
      }
      s.add(
        sweepGeo(path, (t, j, n) => [Math.cos((j / n) * 6.2832) * (0.07 - t * 0.025), Math.sin((j / n) * 6.2832) * (0.09 - t * 0.03)], 6),
        W.bone,
      );
    }
    if (!far) {
      s.surf('cloth');
      for (const d of [-0.05, 0, 0.05]) s.add(new TorusGeometry(0.1, 0.016, 4, 8), W.rope, x + d, 2.1, -0.06, 0, Math.PI / 2, 0);
      s.surf(null);
    }
  }
  // the pole, resting in the crotches
  s.surf('wood').add(new CylinderGeometry(0.06, 0.065, 4.1, far ? 6 : 8), W.dwood, 0, 2.12, -0.06, 0, 0, Math.PI / 2);
  s.surf(null);
  // what leans on it: shafts from the snow in front up against the pole (heads up)
  for (let i = 0; i < 7; i++) {
    const x = -1.2 + i * 0.4,
      lean = 0.28 + (i % 3) * 0.04,
      len = 2.9 + (i % 2) * 0.35,
      tipY = len * Math.cos(lean) - 0.05,
      zTop = 0.03 - Math.tan(lean) * (tipY - 2.12), // (so that it lies against the front of the pole)
      spade = i === 6;
    s.surf('wood').add(new CylinderGeometry(0.026, 0.03, len, 5), W.wood, x, len * 0.5 * Math.cos(lean) - 0.05, zTop + Math.sin(lean) * len * 0.5, -lean, 0, 0);
    s.surf(null);
    if (far && !spade) continue;
    const at = (d) => [tipY + d * Math.cos(lean), zTop - d * Math.sin(lean)];
    if (spade) {
      // the flensing spade: a broad blade on a socket
      const [y1, z1] = at(0.06),
        [y2, z2] = at(0.26);
      s.add(new CylinderGeometry(0.028, 0.034, 0.14, 6), W.iron, x, y1, z1, -lean, 0, 0);
      s.add(new BoxGeometry(0.26, 0.3, 0.025), W.iron, x, y2, z2, -lean, 0, 0);
      continue;
    }
    const [sy, sz] = at(0.2),
      [hy, hz] = at(0.52);
    s.add(new CylinderGeometry(0.012, 0.016, 0.45, 6), W.iron, x, sy, sz, -lean, 0, 0);
    s.add(new ConeGeometry(i % 3 ? 0.075 : 0.05, i % 3 ? 0.24 : 0.34, 4), W.iron, x, hy, hz, -lean, 0, 0, 1, 1, 0.24);
  }
  // the line tubs: tubs of coiled line ready to go, at the foot of the rack
  for (const x of [-0.7, 0.55]) {
    s.surf('wood').cyl(0.36, 0.32, 0.55, x, 0, 1.55, W.wood, far ? 7 : 12);
    s.surf(null);
    if (!far) {
      s.add(new CylinderGeometry(0.36, 0.36, 0.04, 12), W.iron, x, 0.44, 1.55);
      s.add(new CylinderGeometry(0.335, 0.335, 0.04, 12), W.iron, x, 0.1, 1.55);
      s.surf('cloth').add(new TorusGeometry(0.24, 0.05, 4, 12), W.rope, x, 0.5, 1.55, Math.PI / 2, 0, 0); // (the line coiled in it: its top turn)
      s.surf(null);
    }
  }
  // the lantern hung from the pole's end: a hook, an iron cage, warm light inside
  if (!far) {
    s.add(new CylinderGeometry(0.008, 0.008, 0.3, 4), W.iron, -2.0, 1.95, -0.06);
    s.cyl(0.11, 0.11, 0.03, -2.0, 1.5, -0.06, W.iron, 8);
    s.add(new ConeGeometry(0.12, 0.12, 8), W.iron, -2.0, 1.86, -0.06);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * 6.2832 + 0.4;
      s.add(new BoxGeometry(0.018, 0.28, 0.018), W.iron, -2.0 + Math.cos(a) * 0.1, 1.67, -0.06 + Math.sin(a) * 0.1);
    }
    g.ball(0.075, -2.0, 1.66, -0.06, LAMP, 1, 1.3, 1, 8);
  }
}

// THE TRY-WORKS: where the catch is boiled down. A hearth of firebrick on a timber skid (so its heat does not sink it through
// the floe), two iron try-pots set into its top with their rims proud of it, two fire mouths in its front with fire in them,
// an iron stack at the back, a cooling tank, a skimmer and a ladle hung on the side, a heap of scrap fuel in front.
// THE TRY-WORKS' FIRES (r16: soft fire; they were twisted lathes of glow), one in each fire mouth, in the try-works' own metres;
// and where the props that carry a try-works put it (props/floemarks.js `part`: whaleCamp at (6.5, 0.02, 2.5) turned -0.5,
// quayGear at (0, 0.05, 0)), so the scenery finds every one
const TRY_FIRE = [-0.6, 0.6].map((x) => ({ p: [x, 0.58, 0.99], h: 0.44, r: 0.24, kind: 'wood', lean: [0, 0.12] }));
const tryAt = (dx, dy, dz, ry) =>
  TRY_FIRE.map((f) => ({
    ...f,
    p: [dx + f.p[0] * Math.cos(ry) + f.p[2] * Math.sin(ry), dy + f.p[1], dz - f.p[0] * Math.sin(ry) + f.p[2] * Math.cos(ry)],
    lean: [f.lean[1] * Math.sin(ry), f.lean[1] * Math.cos(ry)],
  }));
flameSpots('whalecamp', tryAt(6.5, 0.02, 2.5, -0.5));
flameSpots('quaygear', tryAt(0, 0.05, 0, 0));
export function tryWorks(s, g, far) {
  // the skid: three runners and a deck of planks
  s.surf('wood');
  for (const x of [-1.3, 0, 1.3]) s.add(new BoxGeometry(0.22, 0.24, 3.4), W.dwood, x, 0.12, 0);
  for (let i = 0; i < (far ? 4 : 8); i++)
    s.add(new BoxGeometry(3.0, 0.07, far ? 0.82 : 0.41), W.wood, 0, 0.275, -1.48 + i * (far ? 0.82 : 0.41) + (far ? 0.2 : 0.1));
  s.surf(null);
  // the hearth: a block of brick with a stepped plinth and a coping
  s.box(2.7, 0.2, 2.5, 0, 0.31, -0.2, W.brick);
  s.box(2.5, 1.0, 2.3, 0, 0.5, -0.2, W.brick);
  s.surf('masonry').box(2.62, 0.12, 2.42, 0, 1.5, -0.2, 0x7a4636);
  s.surf(null);
  // the fire mouths: dark arches in the front with fire in them
  for (const x of [-0.6, 0.6]) {
    const sh = new Shape();
    sh.moveTo(-0.28, 0);
    sh.lineTo(0.28, 0);
    sh.lineTo(0.28, 0.3);
    sh.absarc(0, 0.3, 0.28, 0, Math.PI, false);
    sh.lineTo(-0.28, 0);
    const ex = new ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false, curveSegments: far ? 3 : 6 });
    s.surf('iron').add(ex, SOOT, x, 0.55, 0.92);
    s.surf(null);
    // (the fire itself, a little inside the mouth: soft fire, `TRY_FIRE` below, drawn by the scenery: props/softflame.js)
    if (!far) s.add(new BoxGeometry(0.62, 0.05, 0.12), W.iron, x, 0.53, 1.02); // (the iron sill under each mouth)
  }
  // the pots: turned iron bowls sunk in the coping, rims proud of it, dark oil in them
  for (const x of [-0.62, 0.62]) {
    const prof = [
      [0.0001, 1.12],
      [0.3, 1.14],
      [0.52, 1.24],
      [0.62, 1.4],
      [0.66, 1.6],
      [0.7, 1.66],
      [0.64, 1.66],
      [0.6, 1.5],
      [0.0001, 1.5],
    ].map(([r, y]) => new Vector2(r, y));
    s.surf('iron').add(new LatheGeometry(prof, far ? 8 : 12), W.iron, x, 0, -0.35);
    s.surf(null);
    s.add(new CylinderGeometry(0.59, 0.59, 0.03, far ? 8 : 16), OIL, x, 1.56, -0.35); // (the oil, 6 cm over the pot's floor)
  }
  // the stack at the back, with a cap on stays
  s.surf('iron').cyl(0.22, 0.25, 2.6, 0, 1.6, -1.12, W.rust, far ? 6 : 10);
  s.cyl(0.32, 0.32, 0.05, 0, 4.25, -1.12, W.iron, far ? 6 : 10);
  s.surf(null);
  if (!far) {
    for (const a of [0, 2.1, 4.2]) s.add(new BoxGeometry(0.02, 0.2, 0.02), W.iron, Math.cos(a) * 0.2, 4.16, -1.12 + Math.sin(a) * 0.2);
    s.cyl(0.27, 0.27, 0.08, 0, 1.6, -1.12, W.iron, 10); // (a collar where the stack goes into the hearth)
  }
  // the cooling tank beside the skid, on the snow: an open box of planks, iron straps across it, oil inside
  s.surf('wood');
  s.box(1.0, 0.06, 1.6, 2.05, 0, -0.3, W.dwood);
  for (const k of [-1, 1]) {
    s.box(0.06, 0.8, 1.6, 2.05 + k * 0.47, 0, -0.3, W.dwood);
    s.box(0.88, 0.8, 0.06, 2.05, 0, -0.3 + k * 0.77, W.dwood);
  }
  s.surf(null);
  s.box(0.88, 0.04, 1.48, 2.05, 0.6, -0.3, OIL);
  if (!far) {
    for (const z of [-0.85, 0.25]) s.add(new BoxGeometry(1.06, 0.05, 0.06), W.iron, 2.05, 0.83, z);
    // a skimmer and a ladle hung on the hearth's side
    s.add(new CylinderGeometry(0.02, 0.02, 1.6, 6), W.dwood, -1.32, 1.05, 0.3, 0.3, 0, 0.12);
    s.add(new CylinderGeometry(0.16, 0.12, 0.05, 10), W.iron, -1.38, 0.33, 0.06, 0.3, 0, 0.12);
    s.add(new CylinderGeometry(0.02, 0.02, 1.5, 6), W.dwood, -1.32, 1.05, -0.5, -0.25, 0, 0.12);
    s.add(new CylinderGeometry(0.13, 0.09, 0.14, 10), W.iron, -1.36, 0.38, -0.32, -0.25, 0, 0.12);
    // the scrap: dark lumps heaped by the fire mouths for fuel
    for (let i = 0; i < 5; i++) s.rock(0.22 + (i % 2) * 0.08, -0.9 + i * 0.42, 0.42, 1.45 + (i % 2) * 0.15, 0x3a2c22, 1.3, 0.6, 1, 60 + i, 0, 0.3);
  }
}

// THE TENT: a ridge tent of tarred canvas, 4.4 m long, door at +Z: a pentagon of wall and pitched roof on a ridge pole held by
// two poles at the ends, its skirts held down by blocks of snow, guy lines to pegs, the door flap tied back and lamplight inside.
export function whaleTent(s, g, far) {
  const L = 4.4,
    sh = new Shape();
  sh.moveTo(-1.5, 0);
  sh.lineTo(1.5, 0);
  sh.lineTo(1.55, 0.6);
  sh.lineTo(0, 2.3);
  sh.lineTo(-1.55, 0.6);
  sh.lineTo(-1.5, 0);
  const body = new ExtrudeGeometry(sh, { depth: L, bevelEnabled: false });
  body.translate(0, 0, -L / 2);
  s.surf('cloth').add(body, CANVAS);
  // a darker band of weathering along the skirts, standing proud of the canvas
  if (!far) for (const k of [-1, 1]) s.add(new BoxGeometry(0.05, 0.3, L + 0.02), DCANVAS, k * 1.535, 0.2, 0, 0, 0, -k * 0.083);
  // the door: a dark opening on the front gable, its flap tied back to one side, warm light within
  s.add(new BoxGeometry(0.9, 1.5, 0.04), 0x2b2620, 0, 0.75, L / 2 + 0.04);
  s.add(new BoxGeometry(0.5, 1.6, 0.06), DCANVAS, 0.72, 0.8, L / 2 + 0.07, 0, 0.5, -0.1);
  s.surf(null);
  if (g) g.box(0.7, 1.15, 0.05, 0, 0.1, L / 2 + 0.075, LAMP);
  // the poles: ridge pole proud of both gables, end poles
  s.surf('wood').add(new CylinderGeometry(0.045, 0.045, L + 0.5, far ? 6 : 7), W.dwood, 0, 2.33, 0, Math.PI / 2, 0, 0);
  for (const z of [-L / 2 - 0.08, L / 2 + 0.1]) s.add(new CylinderGeometry(0.04, 0.045, 2.35, far ? 6 : 7), W.dwood, 0, 1.17, z);
  s.surf(null);
  // the skirts held down with blocks of snow
  for (const k of [-1, 1])
    for (let i = 0; i < (far ? 4 : 7); i++) {
      const z = -L / 2 + 0.3 + i * ((L - 0.6) / ((far ? 4 : 7) - 1));
      s.add(new BoxGeometry(0.5, 0.32, 0.55), W.snow, k * 1.72, 0.14, z, 0, 0.12 * Math.sin(i * 2.3), k * 0.1);
    }
  if (far) return;
  // guy lines from the ridge ends to pegs in the snow, and from the eaves
  s.surf('cloth');
  for (const z of [-1, 1]) {
    const zt = z * (L / 2 + 0.2),
      zp = z * (L / 2 + 1.8),
      len = Math.hypot(1.6, 2.3);
    s.add(new CylinderGeometry(0.012, 0.012, len, 4), W.rope, 0, 1.17, (zt + zp) / 2, -z * Math.atan2(1.6, 2.3), 0, 0);
  }
  for (const k of [-1, 1])
    for (const z of [-1.2, 1.2]) {
      const len = Math.hypot(1.1, 0.62);
      s.add(new CylinderGeometry(0.01, 0.01, len, 4), W.rope, k * 2.1, 0.31, z, 0, 0, k * Math.atan2(1.1, 0.62));
    }
  s.surf(null);
  for (const z of [-1, 1]) s.add(new CylinderGeometry(0.03, 0.02, 0.35, 5), W.dwood, 0, 0.1, z * (L / 2 + 1.8));
  for (const k of [-1, 1]) for (const z of [-1.2, 1.2]) s.add(new CylinderGeometry(0.03, 0.02, 0.3, 5), W.dwood, k * 2.65, 0.08, z);
  // a pair of casks and a coil by the door
  cask(s, false, 1.25, 0.43, L / 2 + 0.7, 0, 0.3, 0);
  coil(s, -1.1, 0, L / 2 + 0.8, 0.3);
}
