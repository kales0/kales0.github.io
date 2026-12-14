// WHAT STANDS UP OUT OF THE FLOE (Wake: props `whalecamp`, `campflag`, `lookout`, `hulk`, `quaygear`; new in round 12, second pass).
//
// Why: the first pass laid pressure ridges, hummocks and whalers' camps along the bare stretches (issues/wake.md WAK-3..9), and
// its own verdict from the driver's seat was that the floe still reads empty: the road runs on a bank some nine metres over the
// floe, and from the seat the bank's edge hides everything low within a hundred metres of it (a thing forty metres out must stand
// seven metres or more to show at all). The coordinator: "What a driver at speed can see is what counts: put things that stand
// ABOVE the bank's sight line ... each with a reason to be there". The owner's bar: "basic polygonal shapes are not acceptable,
// things need smaller details .. mechanical stuff need to LOOK functional"; "always think of what the prop represents".
// What a whaling ground on the ice has that stands tall:
//  - THE CAMP'S MAST (in `whalecamp`): a spar stepped in a cairn of ice blocks behind the tent, guyed three ways, a lookout's cask
//    at its head and cleats up it to climb by; lines of signal pennants run down from its head to pegs in the snow, and a row of
//    whale-oil lamps on rib-bone posts lines the way out of the camp toward the road. Its flag (`campflag`) flies in the wind.
//  - LOOKOUT TOWERS (`lookout`): a four-legged timber trestle eleven metres high, braced, a ladder up one face, a railed platform
//    with a canvas windbreak and a canopy, a lantern and a spyglass: where the whalers watch the leads for a leviathan's blow.
//  - A HULK (`hulk`): a whaler that wintered too long and was crushed in the pack: her ribs standing out of the ice, the lower
//    strakes still on, her stem and sternpost up, the foremast stump standing with its crosstree, the mainmast fallen across her,
//    the floe heaved up in slabs against her side and the snow drifted into her.
//  - `quaygear`: the gear drawn up on the quay by the grid (first pass, WAK-10) as ONE prop, so it costs one draw and not five.
//
// Each builder is (s, g, far). `far` keeps every part that makes the outline at the same place (legs, braces, deck, canopy;
// ribs, strakes, posts, masts) and leaves out lines, rungs, rails and small fittings.
import { CylinderGeometry, BoxGeometry, ConeGeometry, TorusGeometry, LatheGeometry, ExtrudeGeometry, Shape, Vector2, Vector3, Quaternion } from 'three';
import { Geo } from '../Geo.js';
import { surface } from '../Surface.js';
import { makeRng } from '../../core/math.js';
import { sweepGeo } from '../scenery/Monsoon.js';
import { W, cask, coil, sledge, harpoonRack, tryWorks, whaleTent } from './whalers.js';
import { iceSlab } from './pressridge.js';

const OAK = 0x6a5c4f, // the hulk's timbers: oak gone grey with the salt and the years
  TOAK = 0x3d3430, // the same where the tar is still on it
  PINE = 0x7d6248, // the tower's timbers, brought out on the sledges
  SNOW = 0xfff4f6,
  ICE = 0xd8f0f6,
  CANVAS = 0xd8cdb4,
  DCANVAS = 0xa79a80,
  // the whalers' signal colours: a red, an ochre, a faded blue and a white (pennants bought cheap and flown till they are rags)
  PENN = [0xa8352a, 0xd49a2e, 0x3f5f86, 0xe9e2d2, 0x7a2a22];
surface(OAK, 'wood');
surface(TOAK, 'wood');
surface(PINE, 'wood');
const LAMP = [3.4, 1.9, 0.75];

const _q = new Quaternion(),
  _Y = new Vector3(0, 1, 0),
  _d = new Vector3();
/** A round timber or a line from a to b: radius ra at a, rb at b. */
export function rod(s, col, a, b, ra, seg = 6, rb = ra) {
  _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = _d.length();
  if (len < 1e-4) return;
  const geo = new CylinderGeometry(rb, ra, len, seg);
  _q.setFromUnitVectors(_Y, _d.normalize());
  geo.applyQuaternion(_q);
  geo.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  s.add(geo, col);
}
/** A squared timber from a to b, w across and h deep (its depth kept as near upright as its run allows). */
function timber(s, col, a, b, w, h) {
  _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = _d.length();
  if (len < 1e-4) return;
  const geo = new BoxGeometry(w, len, h);
  _q.setFromUnitVectors(_Y, _d.normalize());
  geo.applyQuaternion(_q);
  geo.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  s.add(geo, col);
}
/** A line slung between two points, sagging `sag` at its middle, as `n` straight lengths. Returns the points along it. */
function slung(a, b, sag, n) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]);
  }
  return pts;
}
/** A builder's parts nested in another prop, turned `ry` and put at (x, y, z): its own colours and surfaces kept. */
function part(s, g, fn, x, y, z, ry, rz = 0) {
  const a = new Geo(),
    b = g ? new Geo() : null;
  if (b) b.glow = true;
  fn(a, b);
  s.surf(null);
  if (a.p.length) s.add(a.build(), 0xffffff, x, y, z, 0, ry, rz);
  if (b && b.p.length) g.add(b.build(false), 0xffffff, x, y, z, 0, ry, rz);
}
/** A peg in the snow with a block of snow packed over its foot (where a line is made fast). */
function peg(s, x, y, z) {
  s.surf('wood');
  s.add(new CylinderGeometry(0.035, 0.025, 0.5, 5), W.dwood, x, y + 0.15, z, 0.15, 0, 0.1);
  s.surf(null);
  s.add(new BoxGeometry(0.42, 0.22, 0.36), SNOW, x, y + 0.06, z, 0, x * 0.7, 0.05);
}
/** A triangular pennant hanging from a line at p (a cloth wedge, a few centimetres thick: never paper thin). */
function pennant(s, p, yaw, col, k) {
  const sh = new Shape();
  sh.moveTo(-0.26, 0);
  sh.lineTo(0.26, 0);
  sh.lineTo(0.03 * k, -0.78 - 0.1 * k);
  sh.lineTo(-0.26, 0);
  const geo = new ExtrudeGeometry(sh, { depth: 0.035, bevelEnabled: false });
  geo.translate(0, 0, -0.0175);
  s.add(geo, col, p[0], p[1] + 0.01, p[2], 0.12 * k, yaw, 0.06 * k);
}
/** A line of pennants from a to b: the line itself as thin lengths, a pennant every 0.9 m, colours in turn. */
function dressLine(s, a, b, sag, far, seed) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    n = Math.max(2, Math.round(len / 0.9)),
    pts = slung(a, b, sag, n),
    yaw = Math.atan2(b[0] - a[0], b[2] - a[2]) + Math.PI / 2;
  s.surf('cloth');
  if (!far) for (let i = 0; i < n; i++) rod(s, W.rope, pts[i], pts[i + 1], 0.016, 4);
  else for (let i = 0; i < n; i += 3) rod(s, W.rope, pts[i], pts[Math.min(n, i + 3)], 0.03, 3); // (far: the line in lengths of three, a little thicker, so its pennants still hang from something)
  for (let i = 1; i < n - 1; i++) if ((!far || i % 2) && pts[i][1] > 1.2) pennant(s, pts[i], yaw, PENN[(i + seed) % PENN.length], ((i * 7 + seed) % 3) - 1);
  s.surf(null);
}

// ── the camp's mast ─────────────────────────────────────────────────────────────────────────────────────────────────────────
// stepped at (x, z) on the snow: a cairn of ice blocks round its heel, a spar of 16 m tapering, cleats up it, a lookout's cask
// lashed at its head, three guys. Returns the masthead (where the dressing lines and the flag's staff go).
const MAST_H = 16;
function campMast(s, g, far, x, z) {
  // the cairn: blocks of floe cut square and piled round the heel, the snow packed between them
  const r = makeRng(31);
  for (let i = 0; i < (far ? 5 : 8); i++) {
    const a = (i / (far ? 5 : 8)) * 6.2832 + r() * 0.4,
      d = 0.75 + r() * 0.15,
      w = 0.6 + r() * 0.25;
    s.add(new BoxGeometry(w, 0.42, 0.5), ICE, x + Math.cos(a) * d, 0.17, z + Math.sin(a) * d, r.range(-0.12, 0.12), -a, r.range(-0.1, 0.1));
    if (i % 2 === 0) s.add(new BoxGeometry(w * 0.8, 0.36, 0.44), ICE, x + Math.cos(a + 0.4) * d * 0.75, 0.52, z + Math.sin(a + 0.4) * d * 0.75, 0, -a - 0.4, 0);
  }
  if (far) s.rock(0.9, x, 0.05, z, SNOW, 1.2, 0.55, 1.2, 3, 0, 0.25, ICE);
  else s.rock(0.9, x, 0.05, z, SNOW, 1.2, 0.55, 1.2, 3, 1, 0.25, ICE);
  // the spar
  s.surf('wood');
  rod(s, W.dwood, [x, -0.3, z], [x, MAST_H, z], 0.17, far ? 7 : 9, 0.1);
  s.surf(null);
  if (!far) {
    // iron bands where it was fished (a mast made of two), and cleats to climb by
    for (const y of [5.4, 6.2]) s.add(new CylinderGeometry(0.152, 0.152, 0.07, 9, 1, true), W.iron, x, y, z);
    for (let i = 0; i < 29; i++) {
      const y = 1.4 + i * 0.42,
        a = (i % 2 ? 1 : -1) * 0.5 + 0.0,
        rr = 0.17 - (0.07 * (y + 0.3)) / (MAST_H + 0.3);
      s.add(new BoxGeometry(0.22, 0.05, 0.07), W.wood, x + Math.sin(a) * rr, y, z + Math.cos(a) * rr, 0, a, 0);
    }
  }
  // the lookout's cask at its head, on a little platform of two cross-trees
  const yc = MAST_H - 2.6;
  s.surf('wood');
  s.add(new BoxGeometry(1.6, 0.12, 0.16), W.dwood, x, yc - 0.12, z);
  s.add(new BoxGeometry(0.16, 0.12, 1.6), W.dwood, x, yc - 0.12, z);
  s.surf(null);
  const prof = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    prof.push(new Vector2(0.55 * (0.88 + 0.12 * Math.sin(t * Math.PI)), t * 1.25));
  }
  // (an open cask: the lathe's inside is its own wall seen from within, and a floor closes it)
  const ck = new LatheGeometry(prof, far ? 8 : 12);
  s.surf('wood').add(ck, W.wood, x, yc, z);
  s.add(new CylinderGeometry(0.47, 0.47, 0.06, far ? 8 : 12), W.dwood, x, yc + 0.08, z);
  s.surf(null);
  const inner = new LatheGeometry(prof.map((p) => new Vector2(p.x - 0.045, p.y)).reverse(), far ? 8 : 12); // (its inner face, looking in)
  if (!far) {
    s.surf('wood').add(inner, W.dwood, x, yc, z);
    s.surf(null);
    s.add(new TorusGeometry(0.5, 0.025, 4, 12), W.iron, x, yc + 0.18, z, Math.PI / 2, 0, 0);
    s.add(new TorusGeometry(0.5, 0.025, 4, 12), W.iron, x, yc + 1.08, z, Math.PI / 2, 0, 0);
    s.add(new TorusGeometry(0.484 - 0.022, 0.032, 4, 12), W.dwood, x, yc + 1.25, z, Math.PI / 2, 0, 0); // (the rim, over the gap between its two faces)
  }
  // the guys: from under the cross-trees to pegs three ways
  if (!far)
    for (const a of [-0.5, -1.9, 2.9]) {
      const px = x + Math.cos(a) * 6.5,
        pz = z + Math.sin(a) * 6.5;
      s.surf('cloth');
      rod(s, W.rope, [x, yc - 0.3, z], [px, 0.1, pz], 0.018, 4);
      s.surf(null);
      peg(s, px, 0, pz);
    }
  return [x, MAST_H - 0.4, z];
}

// a lamp on a post of rib bone, its crook over the way: the lantern hangs from the crook on a short chain, toward `toward` (x sign)
function ribLamp(s, g, far, x, z, k) {
  const path = [];
  for (let i = 0; i <= (far ? 4 : 7); i++) {
    const t = i / (far ? 4 : 7),
      y = -0.3 + t * 4.6,
      bend = Math.max(0, (t - 0.55) / 0.45);
    path.push([x - k * bend * bend * 0.9, y - bend * bend * 0.25, z]);
  }
  s.add(
    sweepGeo(path, (t, j, n) => [Math.cos((j / n) * 6.2832) * (0.13 - t * 0.05), Math.sin((j / n) * 6.2832) * (0.1 - t * 0.035)], far ? 5 : 7),
    W.bone,
  );
  s.rock(0.35, x, 0, z, SNOW, 1.3, 0.5, 1.3, 11 + x, 0, 0.3, ICE); // (its foot packed round with snow)
  const lx = x - k * 0.9,
    ly = 4.0 - 0.25 - 0.75;
  if (!far) {
    s.surf('iron');
    s.add(new CylinderGeometry(0.008, 0.008, 0.36, 4), W.iron, lx, ly + 0.55, z);
    s.add(new ConeGeometry(0.14, 0.13, 8), W.iron, lx, ly + 0.32, z);
    s.cyl(0.11, 0.12, 0.04, lx, ly - 0.2, z, W.iron, 8);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * 6.2832 + 0.4;
      s.add(new BoxGeometry(0.018, 0.4, 0.018), W.iron, lx + Math.cos(a) * 0.11, ly + 0.04, z + Math.sin(a) * 0.11);
    }
    s.surf(null);
  } else s.cyl(0.12, 0.12, 0.5, lx, ly - 0.2, z, W.iron, 6);
  if (g) g.ball(0.085, lx, ly + 0.03, z, LAMP, 1, 1.3, 1, 8);
}

// ── the camp ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Origin at the tent on the floe; +Z toward the road. The tent, the try-works, two sledges, the rack, the mast behind the tent and
// its dressing lines, and four lamps on rib posts along the way out toward the road. (One prop, so a camp costs one draw and not
// eight: the first pass drew each piece as a prop of its own.)
export const CAMP_MAST = [-2.5, -7.5];
export function whaleCamp(s, g, far) {
  part(s, g, (a, b) => whaleTent(a, b, far), 0, 0, 0, 0);
  part(s, g, (a, b) => tryWorks(a, b, far), 6.5, 0.02, 2.5, -0.5);
  part(s, g, (a, b) => sledge(a, b, far), -5.2, 0, 2.2, 0.25);
  part(s, g, (a, b) => sledge(a, b, far), -6.8, 0, -3.0, 0.4);
  part(s, g, (a, b) => harpoonRack(a, b, far), 2.5, 0, -5.8, 0.15);
  const top = campMast(s, g, far, CAMP_MAST[0], CAMP_MAST[1]);
  // the dressing lines: masthead to three pegs, the pennants on them
  for (const [i, p] of [
    [0, [-14, 0.15, 2]],
    [1, [12, 0.15, -1]],
    [2, [-0.6, 0.15, 13.5]],
  ]) {
    dressLine(s, top, p, 0.6, far, i * 2);
    if (!far) peg(s, p[0], 0, p[2]);
  }
  for (const z of [8, 14.5]) for (const k of [-1, 1]) ribLamp(s, g, far, k * 3.6, z, k);
  if (!far) {
    // a few casks stood about, a coil, the chopping block
    cask(s, false, -3.3, 0.43, -4.6, 0, 0.4, 0);
    cask(s, false, -2.6, 0.43, -5.4, 0, 1.1, 0);
    coil(s, 4.2, 0, 4.6, 0.32);
    s.surf('wood').cyl(0.32, 0.36, 0.55, 8.6, 0, -1.2, W.dwood, 9);
    s.surf(null);
  }
}

// the camp's flag, on a staff from the masthead: `flutter` moves what is more than 0.15 m off the line x = 0, so the staff is on
// that line and nothing else of the camp is in this prop. Placed at the mast's foot, turned to the wind.
export function campFlag(s) {
  s.surf('wood');
  s.cyl(0.075, 0.09, 4.6, 0, MAST_H - 0.9, 0, W.dwood, 6); // (the staff, its heel lashed to the masthead: 0.9 m of overlap)
  s.surf(null);
  s.ball(0.12, 0, MAST_H + 3.72, 0, W.wood, 1, 1, 1, 6); // (the truck)
  s.surf('cloth');
  // the whalers' house flag: red, with an ochre fly cut in a swallowtail's two tongues (one cloth: its pieces are cut as it is)
  s.add(new BoxGeometry(2.2, 1.6, 0.06, 6, 1, 1), PENN[0], 1.27, MAST_H + 2.7, 0);
  s.add(new BoxGeometry(1.0, 0.62, 0.06, 3, 1, 1), PENN[1], 2.86, MAST_H + 3.19, 0);
  s.add(new BoxGeometry(1.0, 0.62, 0.06, 3, 1, 1), PENN[1], 2.86, MAST_H + 2.21, 0);
  s.add(new BoxGeometry(2.2, 0.22, 0.075, 6, 1, 1), PENN[3], 1.27, MAST_H + 2.7, 0); // (a white stripe across, proud of it)
  s.surf(null);
}

// ── the ice marks ──
// A spar stood in a heap of snow with a long pennant at its head: the whalers mark the sound ice beside the road with them, out
// to the camps, as ice roads are still marked. Nine metres: forty metres out from the road's bank its pennant flies over the
// bank's edge, seen from the seat. (`flutter` moves what is more than 0.15 m off the line x = 0: the heap is narrow across that
// line, as Frostbite's gate flags' are, and long along it.)
export function iceMark(s, far) {
  s.ball(0.6, 0, 0.0, 0, SNOW, 0.24, 0.5, 1.6, far ? 5 : 7, ICE);
  s.surf('wood');
  s.cyl(0.055, 0.085, 9.2, 0, -0.3, 0, W.dwood, far ? 5 : 6);
  s.surf(null);
  s.ball(0.09, 0, 8.95, 0, W.wood, 1, 1, 1, 5);
  s.surf('cloth');
  // a long pennant, tapering to its tail, in three lengths cut as it folds; a white band at its hoist
  s.add(new BoxGeometry(1.0, 0.8, 0.05, 3, 1, 1), PENN[0], 0.66, 8.25, 0);
  s.add(new BoxGeometry(1.0, 0.56, 0.05, 3, 1, 1), PENN[0], 1.65, 8.33, 0);
  s.add(new BoxGeometry(1.0, 0.32, 0.05, 3, 1, 1), PENN[0], 2.64, 8.41, 0);
  s.add(new BoxGeometry(0.3, 0.8, 0.065, 1, 1, 1), PENN[3], 0.31, 8.25, 0);
  s.surf(null);
}

// ── the lookout tower ───────────────────────────────────────────────────────────────────────────────────────────────────────
// Origin on the floe at its middle; the ladder on the +Z face (toward the road). Four legs splayed from 4.6 m square at the foot
// to 2.7 m under the deck, eleven metres; girts and crossed braces in three bays; a railed deck 3.8 m square; a canvas
// windbreak on three sides; a canopy on four posts; a lantern under it, a spyglass on the rail; guys to pegs.
export function lookout(s, g, far) {
  const H = 11,
    B = 2.3,
    T = 1.35,
    at = (kx, kz, y, o = 0) => {
      const t = (y + 0.5) / (H + 0.7),
        r = B + (T - B) * t + o;
      return [kx * r, y, kz * r];
    },
    C = [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ];
  s.surf('wood');
  for (const [kx, kz] of C) {
    rod(s, PINE, at(kx, kz, -0.5), at(kx, kz, H + 0.12), 0.17, far ? 6 : 8, 0.14);
    // a sleeper under each foot, the snow banked over it
    s.add(new BoxGeometry(1.1, 0.22, 0.4), W.dwood, kx * B, 0.02, kz * B, 0, kx * kz * 0.785, 0);
  }
  // girts at four heights, and crossed braces between them on all four faces (one of each pair outside the other)
  const lv = [0.5, 4.0, 7.5, H - 0.1];
  for (let f = 0; f < 4; f++) {
    const [ax, az] = C[f],
      [bx, bz] = C[(f + 1) % 4];
    for (const y of lv) timber(s, W.dwood, at(ax, az, y, 0.06), at(bx, bz, y, 0.06), 0.12, 0.2);
    for (let i = 0; i < 3; i++) {
      timber(s, PINE, at(ax, az, lv[i] + 0.15, 0.13), at(bx, bz, lv[i + 1] - 0.15, 0.13), 0.1, 0.16);
      timber(s, PINE, at(bx, bz, lv[i] + 0.15, 0.22), at(ax, az, lv[i + 1] - 0.15, 0.22), 0.1, 0.16);
    }
  }
  // the ladder up the +Z face, a little proud of it, through a hatch in the deck
  const zf = (y) => at(1, 1, y)[2] + 0.42;
  for (const x of [-0.32, 0.32]) timber(s, W.wood, [x, -0.2, zf(-0.2)], [x, H + 1.1, zf(H + 1.1)], 0.07, 0.11);
  if (!far) for (let y = 0.3; y < H; y += 0.34) s.add(new CylinderGeometry(0.025, 0.025, 0.64, 5), W.wood, 0, y, zf(y), 0, 0, Math.PI / 2);
  // the deck on its joists
  const D = H + 0.2;
  for (const x of [-1.1, 0, 1.1]) s.add(new BoxGeometry(0.16, 0.22, 3.6), W.dwood, x, D - 0.11, 0);
  // (round 15, decals: the deck was eleven boards of their own (132 triangles); it is two slabs, either side of the hatch over
  //  the ladder, with the boards, their gaps and nails a `planks` decal on top (the cell's five boards made 34.5 cm wide, as the
  //  boards were). From below, the slab's underside on its joists, as before but for the hairline gaps.)
  if (far) for (let i = 0; i < 4; i++) s.add(new BoxGeometry(3.8, 0.07, 0.93), W.wood, 0, D + 0.035, -1.9 + 0.475 + i * 0.95);
  else
    for (const [z0, z1] of [
      [-1.9, 1.205],
      [1.55, 1.895],
    ]) {
      const zc = (z0 + z1) / 2,
        dz = z1 - z0;
      s.add(new BoxGeometry(3.8, 0.07, dz), W.wood, 0, D + 0.035, zc);
      s.decal('planks', dz, 3.8, 0, D + 0.07, zc, { n: [0, 1, 0], up: [1, 0, 0], rep: [dz / 1.725, 3.8 / 1.725], col: W.wood });
    }
  // the rail: posts at the corners and between, a top rail and a mid rail (a gap over the ladder)
  const R = 1.85;
  for (const [kx, kz] of C) s.add(new BoxGeometry(0.1, 1.15, 0.1), W.dwood, kx * R, D + 0.6, kz * R);
  if (!far)
    for (const y of [D + 0.55, D + 1.1])
      for (let f = 0; f < 4; f++) {
        const [ax, az] = C[f],
          [bx, bz] = C[(f + 1) % 4];
        if (az > 0 && bz > 0) {
          timber(s, W.wood, [ax * R, y, R], [0.45, y, R], 0.06, 0.08);
          timber(s, W.wood, [-0.45, y, R], [bx * R, y, R], 0.06, 0.08);
        } else timber(s, W.wood, [ax * R, y, az * R], [bx * R, y, bz * R], 0.06, 0.08);
      }
  s.surf(null);
  // the windbreak: canvas lashed inside the rail on the three sides away from the ladder
  s.surf('cloth');
  s.add(new BoxGeometry(3.6, 1.05, 0.05), DCANVAS, 0, D + 0.6, -R + 0.08);
  for (const k of [-1, 1]) s.add(new BoxGeometry(0.05, 1.05, 3.6), DCANVAS, k * (R - 0.08), D + 0.6, 0);
  s.surf(null);
  // the canopy: four posts, a ridge, two slopes of canvas
  s.surf('wood');
  for (const [kx, kz] of C) s.add(new BoxGeometry(0.09, 2.38, 0.09), W.dwood, kx * (R - 0.2), D + 1.19, kz * (R - 0.2));
  rod(s, W.dwood, [0, D + 2.75, -R], [0, D + 2.75, R], 0.06, far ? 5 : 6);
  s.surf(null);
  s.surf('cloth');
  for (const k of [-1, 1]) {
    const rr = Math.hypot(R + 0.15, 0.5),
      a = Math.atan2(0.5, R + 0.15);
    s.add(new BoxGeometry(rr, 0.05, 4.0), CANVAS, (k * (R + 0.15)) / 2, D + 2.52, 0, 0, 0, k * -a);
  }
  s.surf(null);
  if (!far) {
    // the lantern under the ridge at the front, and the spyglass on the rail
    s.add(new CylinderGeometry(0.008, 0.008, 0.3, 4), W.iron, 0, D + 2.55, 1.2);
    s.add(new ConeGeometry(0.14, 0.13, 8), W.iron, 0, D + 2.33, 1.2);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * 6.2832 + 0.4;
      s.add(new BoxGeometry(0.018, 0.38, 0.018), W.iron, Math.cos(a) * 0.11, D + 2.08, 1.2 + Math.sin(a) * 0.11);
    }
    s.cyl(0.11, 0.12, 0.04, 0, D + 1.86, 1.2, W.iron, 8);
    if (g) g.ball(0.085, 0, D + 2.07, 1.2, LAMP, 1, 1.3, 1, 8);
    s.surf('metal');
    s.add(new CylinderGeometry(0.035, 0.05, 1.05, 8), 0x9a7a3a, -1.2, D + 1.2, -R + 0.25, 0, 0.3, Math.PI / 2 - 0.06);
    s.surf(null);
    // the guys from the deck's corners
    s.surf('cloth');
    for (const [kx, kz] of C) {
      const p = [kx * 5.2, 0.1, kz * 5.2];
      rod(s, W.rope, [kx * T * 1.02, D - 0.3, kz * T * 1.02], p, 0.018, 4);
    }
    s.surf(null);
    for (const [kx, kz] of C) peg(s, kx * 5.2, 0, kz * 5.2);
  }
  // snow banked round the feet
  for (const [kx, kz] of C) s.rock(0.7, kx * B, -0.1, kz * B, SNOW, 1.3, 0.45, 1.3, 5 + kx * 2 + kz, far ? 0 : 1, 0.3, ICE);
}

// ── the hulk ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// A whaler crushed in the pack. Origin on the floe at her midships, her bow +Z, 30 m long. Her frames as she was built (a
// half-breadth that narrows to stem and stern, the side rising and tumbling home), some standing their full height and some
// broken short; the keel; the stem and sternpost; three strakes of planking still on her starboard side and a run on the port;
// the deck beams left at three frames; the foremast stump with its crosstree, the mainmast fallen across her onto the ice; the
// floe heaved in slabs against her port side; snow drifted into her.
export function hulk(s, g, far) {
  const r = makeRng(5),
    L = 15,
    beam = (z) => 3.7 * Math.pow(Math.max(0, 1 - (z / (L + 0.8)) ** 2), 0.5),
    // the shape of a frame: how far out at height y, as a share of the half-breadth (bilge, side, tumblehome)
    // (the turn of the bilge slow, the side swelling to its widest at four metres, then tumbling home: a frame reads as a curve)
    f = (y) =>
      y < 0.2 ? 0.25 : y < 2.2 ? 0.25 + 0.65 * Math.sin(((y - 0.2) / 2.0) * 1.5708) : y < 4 ? 0.9 + 0.1 * ((y - 2.2) / 1.8) : 1 - 0.035 * Math.pow(y - 4, 1.2),
    sheer = (z) => 6.2 + 1.6 * (z / L) ** 2;
  // her timbers, all heeled over to starboard as the ice left her (it came in from the port side): one part, turned as she lies
  part(
    s,
    null,
    (s) => {
      s.surf('wood');
      // the keel, sunk in the floe
      s.add(new BoxGeometry(0.5, 0.7, 2 * L - 1.2), TOAK, 0, -0.05, 0);
      // the stem, curving up and forward; the sternpost, raked
      const stem = [];
      for (let i = 0; i <= (far ? 4 : 8); i++) {
        const t = i / (far ? 4 : 8);
        stem.push([0, -0.2 + t * 8.9, L - 1.2 + Math.sin(t * 1.4) * 2.4]);
      }
      s.add(
        sweepGeo(stem, (t, j) => [[-0.2, 0.2, 0.2, -0.2][j], [-0.3, -0.3, 0.3, 0.3][j]], 4),
        TOAK,
      );
      timber(s, TOAK, [0, -0.2, -L + 0.8], [0, 7.6, -L - 0.7], 0.42, 0.5);
      // the frames
      const N = 13;
      for (let i = 0; i < N; i++) {
        const z = -L + 2.0 + (i * (2 * L - 4.2)) / (N - 1),
          b = beam(z);
        for (const k of [1, -1]) {
          // broken short where the ice took her: more on the port side, where it came in
          const broken = r() < (k < 0 ? 0.45 : 0.22),
            top = broken ? r.range(2.2, 4.8) : sheer(z) * r.range(0.96, 1.02),
            path = [];
          for (let j = 0; j <= (far ? 4 : 7); j++) {
            const y = 0.05 + (j / (far ? 4 : 7)) * (top - 0.05);
            path.push([k * (b * f(y) + 0.18), y, z + (k < 0 && broken ? (y / top) * 0.3 : 0)]);
          }
          path[0][0] = k * 0.2;
          s.add(
            sweepGeo(path, (t, j) => [[-0.17, 0.17, 0.17, -0.17][j], [-0.16, -0.16, 0.2, 0.2][j]], 4),
            OAK,
          );
          // (where it broke: a ragged end, a splinter standing up beside it)
          if (broken && !far) timber(s, OAK, [k * (b * f(top) + 0.18), top - 0.3, z + 0.06], [k * (b * f(top) + 0.14), top + 0.45, z + 0.1], 0.07, 0.09);
        }
        // the deck beams, left at three frames, a knee under each end
        if (i === 3 || i === 7 || i === 10) {
          const y = 4.9,
            x = b * f(y);
          s.add(new BoxGeometry(2 * x + 0.3, 0.3, 0.32), TOAK, 0, y, z);
          if (!far) for (const k of [1, -1]) timber(s, TOAK, [k * (x - 0.05), y - 1.1, z], [k * (x - 0.8), y - 0.1, z], 0.26, 0.22);
        }
      }
      // the planking: strakes along her sides at their heights, following her lines (starboard three, port one short run)
      // (round 13, issues/wake-gpu2.md: "No planking at all, so it reads as a bare rib cage, not a crushed hull": seven thin
      //  strakes did not read at thirty metres. Now her starboard side, which the ice did not reach, keeps its skin from the
      //  keel to the turn of the bilge and above, strake on strake, shorter toward the ends as they sprang off, with the hole
      //  where she was stove in; on the port side, where the ice came in, only the garboards and a short run are left)
      const runs = [];
      for (let j = 0; j < 7; j++) {
        const y = 0.35 + j * 0.55,
          z0 = -L + 1.4 + j * 0.45 + (j % 2) * 0.6,
          z1 = L - 2.0 - j * 1.1 - (j % 3) * 0.5;
        if (j >= 2 && j <= 4) runs.push([1, y, z0, -3.2 + j * 0.4], [1, y, 1.2 + j * 0.3, z1]);
        else runs.push([1, y, z0, z1]);
      }
      runs.push([1, 5.6, -4.5, -0.5], [-1, 0.35, -L + 1.8, 2.0], [-1, 0.9, -L + 2.2, -1.5], [-1, 1.45, -9, -4.2]);
      for (const [k, y, z0, z1] of runs) {
        const path = [];
        for (let z = z0; z <= z1 + 0.01; z += far ? 3.5 : 1.75) path.push([k * (beam(z) * f(y) + 0.41), y, z]);
        if (path.length > 1)
          s.add(
            sweepGeo(path, (t, j) => [[-0.06, 0.06, 0.06, -0.06][j], [-0.27, -0.27, 0.27, 0.27][j]], 4, { up: [0, 1, 0] }),
            TOAK,
          );
      }
      // the foremast stump, its heel on the keel, standing with its crosstree; the mainmast fallen across her onto the ice
      rod(s, TOAK, [0, 0, 7.5], [0.25, 12.2, 7.9], 0.3, far ? 7 : 9, 0.22);
      timber(s, TOAK, [-2.2, 10.4, 7.8], [2.6, 10.4, 7.8], 0.18, 0.22);
      if (!far) {
        for (const k of [-1, 1]) timber(s, TOAK, [k * 0.25 + 0.15, 9.6, 7.8], [k * 1.6 + 0.15, 10.25, 7.8], 0.1, 0.12);
        // a shroud or two still hanging from it, slack
        s.surf('cloth');
        const sh = slung([2.4, 10.3, 7.8], [3.9, 1.0, 6.2], 0.6, 5);
        for (let i = 0; i < 5; i++) rod(s, W.rope, sh[i], sh[i + 1], 0.03, 4);
        s.surf('wood');
      }
      rod(s, TOAK, [0.3, 0.2, -2.5], [0.1, 3.4, -1.6], 0.34, far ? 7 : 9, 0.32); // (and the stump of it still stepped)
      s.surf(null);
    },
    0,
    0,
    0,
    0,
    -0.08,
  );
  // the mainmast, broken off at its stump and fallen out over her port side, where her frames are gone, onto the ice
  s.surf('wood');
  rod(s, TOAK, [-0.45, 3.0, -1.3], [-9.5, 0.25, 4.6], 0.32, far ? 7 : 9, 0.24);
  s.surf(null);
  // the floe heaved up against her port side in slabs, and broken plates round her
  for (let i = 0; i < 7; i++) {
    const z = -L + 3 + i * 3.8 + r.range(-0.8, 0.8),
      x = -(beam(z) + 1.8 + r.range(0, 1.5)),
      w = r.range(2.4, 3.6),
      d = r.range(2.6, 4.2);
    iceSlab(s, r, x, d * 0.32, z, -Math.PI / 2 + r.range(-0.4, 0.4), r.range(0.55, 0.95), r.range(-0.2, 0.2), w, d, r.range(0.35, 0.6), 60 + i, far);
  }
  // snow drifted into her and against her starboard side
  for (const [x, z, sx, sz, sd] of [
    [0, -6, 2.8, 4.5, 3],
    [0.4, 3, 2.4, 4.2, 7],
    [3.9, -2, 1.4, 6.5, 9],
    [3.4, 8, 1.2, 3.6, 12],
  ])
    s.rock(1, x, 0.1, z, SNOW, sx, x === 0 || x === 0.4 ? 1.3 : 1.1, sz, sd, far ? 0 : 1, 0.25, ICE);
}

// ── the quay gear by the grid ───────────────────────────────────────────────────────────────────────────────────────────────
// (first pass, WAK-10: three props drawn up on the quay; now one) Origin at the try-works; +Z toward the road, +X along it toward
// the line (+X is forward along the road). The sledge lies along the road; the rack and the try-works face it. Offsets as the first pass placed them.
export function quayGear(s, g, far, dx1, dz1, dx2, dz2) {
  part(s, g, (a, b) => tryWorks(a, b, far), 0, 0.05, 0, 0);
  part(s, g, (a, b) => sledge(a, b, far), dx1, 0, dz1, -Math.PI / 2 + 0.1); // (lying along the road, bow toward the line)
  part(s, g, (a, b) => harpoonRack(a, b, far), dx2, 0, dz2, 0);
}
