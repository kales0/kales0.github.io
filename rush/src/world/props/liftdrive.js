// A LIFT DRIVE UNDER THE SKY-CARRIER (Solstice `carrierbare`, Props.js `carrierBay`: the bays of the carrier that hangs in the sky
// at the end of The Cannon and catches the landing; scenery/Solstice.js `_fort`). The car flies at that ship from behind and below,
// and what it saw was a sea hull's flat bottom, fifty metres of one dark plane, with nothing under it to hold it up (the fault
// list: "the carrier stern's flat parts" below the bar; the float rule: a thing in the air shows why). The owner's bar: "mechanical
// stuff need to LOOK functional, and have layers and depth, we want subtle lighting integrated into designs".
//
// A ducted lift fan in its nacelle, hung under the hull: the cowl lathed in one closed section (its top sunk into the hull, its
// outer wall swelling to a rolled lip, the duct inside), three stator vanes across the duct on a hub with its spinner, and the fan's
// light deep in the duct, cold blue, the colour of the fleet's drives on this world. Every face of the section is turned by the
// section's own outward side, so nothing is lit from behind and the duct can be looked up into without seeing through it.
// Built in the bay's own frame (deck at y = 0); `x`, `z` its centre under the hull, `yHull` the hull's bottom; `k` its size (1: the
// carrier's, 5 m across the lip; r13 the floating stands' smaller pods).
import { BufferAttribute, BufferGeometry, CircleGeometry, ConeGeometry, CylinderGeometry, BoxGeometry } from 'three';
import { rgb } from '../Geo.js';

// the cowl's section [r, y below the hull]: top (in the hull) down the outside, round the lip, up the inside to the fan
const COWL = [
  [4.55, 0.25],
  [4.85, -0.55],
  [4.95, -1.6],
  [4.7, -2.45],
  [4.25, -2.8],
  [3.75, -2.7],
  [3.55, -2.3],
  [3.48, -1.25],
];

export function liftDrive(
  s,
  g,
  x,
  z,
  yHull,
  { far = false, cowl = 0x30353d, lip = 0x5c636d, vane = 0x23272d, light = [0.45, 1.5, 3.0], k: K = 1, seg: SEG = 0 } = {},
) {
  const seg = SEG || (far ? 12 : 16),
    pos = [],
    nor = [],
    col = [],
    C = rgb(cowl),
    L = rgb(lip);
  for (let i = 0; i < COWL.length - 1; i++) {
    const [r0, y0] = COWL[i],
      [r1, y1] = COWL[i + 1],
      // (the section's outward side: the segment turned a quarter clockwise, in (r, y))
      nr = -(y1 - y0),
      ny = r1 - r0,
      c = i >= 2 && i <= 4 ? L : C;
    for (let k = 0; k < seg; k++) {
      const a0 = (k / seg) * Math.PI * 2,
        a1 = ((k + 1) / seg) * Math.PI * 2,
        P = (r, y, a) => [x + r * K * Math.cos(a), yHull + y * K, z + r * K * Math.sin(a)],
        A = P(r0, y0, a0),
        B = P(r0, y0, a1),
        Cc = P(r1, y1, a1),
        D = P(r1, y1, a0),
        am = (a0 + a1) / 2,
        out = [nr * Math.cos(am), ny, nr * Math.sin(am)];
      for (const T of [
        [A, B, Cc],
        [A, Cc, D],
      ]) {
        const u = [T[1][0] - T[0][0], T[1][1] - T[0][1], T[1][2] - T[0][2]],
          v = [T[2][0] - T[0][0], T[2][1] - T[0][1], T[2][2] - T[0][2]],
          n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
          flip = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0,
          Q = flip ? [T[0], T[2], T[1]] : T,
          l = Math.hypot(n[0], n[1], n[2]) || 1,
          N = flip ? n.map((q) => -q / l) : n.map((q) => q / l);
        for (const p of Q) {
          pos.push(...p);
          nor.push(...N);
          col.push(...c);
        }
      }
    }
  }
  const cg = new BufferGeometry();
  cg.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  cg.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  cg.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  s.add(cg, [1, 1, 1]);
  const rIn = COWL[COWL.length - 1][0] * K,
    yFan = yHull + COWL[COWL.length - 1][1] * K;
  // the hub and its spinner, and the stator vanes from the hub into the duct's wall, each a little lower than the last (they cross
  // only in the hub, so no two of their faces lie together)
  // (r14: the hub's ends and the spinner's base are not drawn: the hub's top is above the fan's light, its foot and the spinner's
  //  base lie face to face)
  s.add(new CylinderGeometry(0.85, 0.95, 1.1, far ? 8 : 10, 1, true), vane, x, yFan - 0.5 * K, z, 0, 0, 0, K, K, K);
  s.add(new ConeGeometry(0.95, 0.9, far ? 8 : 10, 1, true), lip, x, yFan - 1.5 * K, z, Math.PI, 0, 0, K, K, K);
  if (!far)
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI) / 3 + 0.3;
      s.add(new BoxGeometry(2 * rIn + 0.1 * K, 0.55 * K, 0.22 * K), vane, x, yFan - (0.55 + k * 0.04) * K, z, 0, a, 0);
    }
  // the fan's light, across the duct just above the vanes, facing down
  if (g) g.add(new CircleGeometry(rIn + 0.04, seg), light, x, yFan + 0.02, z, Math.PI / 2, 0, 0);
}
