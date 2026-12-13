// THE CONVOY FREIGHTER (shows/convoy.js: six of them hold station over Solar Sweep on Starfall, then light their drives and jump).
// A working long-haul cargo ship, 98 m long in her own units (the show draws her at twice that), nose to +Z, and built for
// where she is seen from: the road, 40-55 m below and behind her. So what carries is her BELLY and her STERN.
//   · a spine: a box trunk with a cable tray and two pipe runs on its back, and under it a keel truss (two round chords on
//     hangers, braced with diagonals), the lamps that light the racks;
//   · the racks: a frame every 8.2 m (bottom beam, top beam, outer posts, posts into the trunk), and in them corrugated
//     containers two high and two across each side, each with its end frames, cross-members under it, doors and locking
//     bars on the ends that can be seen, held by clamp arms on the top beams; some slots empty, as a ship part-loaded is;
//   · forward a plated, eight-sided nose with its frames, attitude jets and a docking collar;
//   · aft the drive module: eight-sided, plated, banded, a radiator wing each side (ribs under it, a dull heat-glow in its
//     channels), the bridge on its back (lit windows all round, visor, mast with its red light, a dish and two whips), and
//     three engines: each a turned bell with a rolled lip on a gimbal collar, two rams to steer it, and in its throat the
//     heat: a lining that glows from a hot core deep in the throat to a dull rim at the mouth, all of it under the point
//     where the picture clips (the owner saw white-hot balls where flat discs of colour were). What comes OUT of an engine
//     is not modelled: it is the game's exhaust (render/Plume.js), hung on the ship by the show at `nozzles`.
// About 6k triangles, both layers together.
import {
  BufferAttribute,
  BufferGeometry,
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  Euler,
  LatheGeometry,
  Quaternion,
  RingGeometry,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three';
import { Geo } from '../Geo.js';

const HULL = 0x8d95a3, // painted hull plate
  PLATE = 0x7a8291, // a plate a shade off the hull's
  DARK = 0x353b47, // structure: trunk, frames, chords
  STEEL = 0x5b616c, // bare steel: bells, rams, collars
  SOOT = 0x22252b, // the bells' outsides near the mouth, the hatch
  // containers: colours a working fleet's boxes have, worn (none of them toy-bright)
  CARGO = [0x9a4636, 0x2f5a85, 0xb48a3a, 0x3f7a66, 0x8d949e, 0xb9bdc2, 0x6b4a7a];
const Y = new Vector3(0, 1, 0),
  Qt = new Quaternion(),
  Eu = new Euler();

/** A round bar from a to b (radius r, `seg` sides; its ends open: they are let into what they join): rams, diagonals, antennae. */
function bar(s, col, a, b, r, seg = 6) {
  const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    L = d.length();
  Qt.setFromUnitVectors(Y, d.normalize());
  Eu.setFromQuaternion(Qt, 'XYZ');
  s.add(new CylinderGeometry(r, r, L, seg, 1, true), col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Eu.x, Eu.y, Eu.z);
}
/** A box with only the faces that can be seen: `keep` = [+x, -x, +y, -y, +z, -z] (the rest lie against something). */
function boxF(w, h, d, keep) {
  const b = new BoxGeometry(w, h, d),
    ix = b.index.array,
    out = [];
  for (let f = 0; f < 6; f++) if (keep[f]) for (let i = 0; i < 6; i++) out.push(ix[f * 6 + i]);
  b.setIndex(out);
  return b;
}
/** Flat-shaded copy (an eight-sided hull must read as eight plates, not as a smooth can). */
function flat(g) {
  const n = g.index ? g.toNonIndexed() : g;
  n.computeVertexNormals();
  if (n !== g) g.dispose();
  return n;
}
/** A lathe along Z: profile [[r, z] …] in increasing z (faces out), `seg` sides, a flat face down. */
function zlathe(prof, seg = 8) {
  const g = new LatheGeometry(
    prof.map(([r, z]) => new Vector2(r, z)),
    seg,
    Math.PI / seg,
  );
  g.rotateX(Math.PI / 2);
  // (rotateX turns +y to +z: a profile running up y now runs forward along z)
  return flat(g);
}
/** A round lathe along Z (12 sides, smooth): profile [[r, z] …] in increasing z, its faces out. */
function rlathe(prof, seg = 12) {
  const g = new LatheGeometry(
    prof.map(([r, z]) => new Vector2(r, z)),
    seg,
  );
  g.rotateX(Math.PI / 2);
  return g;
}
/** Per-vertex colours on a geometry from a function of its vertex (Geo keeps them, times the colour it is added with). */
function paint(g, fn) {
  const p = g.attributes.position,
    c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const v = fn(p.getX(i), p.getY(i), p.getZ(i));
    c[i * 3] = v[0];
    c[i * 3 + 1] = v[1];
    c[i * 3 + 2] = v[2];
  }
  g.setAttribute('color', new BufferAttribute(c, 3));
  return g;
}
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** A corrugated sheet facing +X, `L` long (Z), `H` high (Y): `n` ribs, valleys `x0` and crests `x0 + d` proud of x = 0. */
function corrugated(L, H, n, x0 = 0.035, d = 0.1) {
  const pos = [],
    seg = n * 2;
  for (let i = 0; i < seg; i++) {
    const z0 = -L / 2 + (i / seg) * L,
      z1 = -L / 2 + ((i + 1) / seg) * L,
      a = i % 2 ? x0 + d : x0,
      b = i % 2 ? x0 : x0 + d;
    // two triangles, wound to face +X
    pos.push(a, -H / 2, z0, a, H / 2, z0, b, -H / 2, z1);
    pos.push(b, -H / 2, z1, a, H / 2, z0, b, H / 2, z1);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.computeVertexNormals();
  return g;
}

// the engines: where each sits on the stern, and the bell's numbers
export const BELLS = [
  [0, 2.6],
  [-3.3, -1.7],
  [3.3, -1.7],
];
const STERN = -44, // the drive module's stern face
  B_LEN = 6, // bell length, throat to mouth
  B_RT = 1.0, // throat radius
  B_RM = 2.3; // mouth radius
const bellR = (t) => B_RT + (B_RM - B_RT) * Math.pow(t, 0.62); // t: 0 at the throat, 1 at the mouth

/** Build her. Returns { solid, glow, nozzles: [{ p: Vector3, r }] } in her own units. */
export function convoyShip() {
  const s = new Geo(),
    g = new Geo();
  g.glow = true; // (lit panes vary one from the next: Geo `windowOf`)

  // ── THE SPINE ──────────────────────────────────────────────────────────────────────────────────────────────────────
  s.surf('metal');
  s.beam(4.4, 3.6, 58.6, 0, 0, 0.9, DARK); // the trunk, z -28.4 .. 30.2, into the drive module and the nose
  s.beam(1.6, 0.5, 52, 0, 2.02, 0, STEEL); // the cable tray on its back
  for (const k of [-1, 1]) {
    s.add(new CylinderGeometry(0.32, 0.32, 57.4, 6), STEEL, k * 1.45, 2.1, 0, Math.PI / 2, 0, 0); // pipe runs, lying on the trunk
    s.add(new CylinderGeometry(0.45, 0.45, 50.4, 6), DARK, k * 1.6, -4.2, 0, Math.PI / 2, 0, 0); // keel chords
  }
  // ── THE RACKS ──────────────────────────────────────────────────────────────────────────────────────────────────────
  const FR = [],
    BAY = 8.2;
  for (let i = 0; i <= 6; i++) FR.push(-24.6 + i * BAY);
  for (const z of FR) {
    s.beam(19.1, 0.7, 0.7, 0, -3.45, z, DARK); // bottom beam, under the lower containers
    s.beam(19.1, 0.7, 0.7, 0, 3.45, z, DARK); // top beam
    for (const k of [-1, 1]) {
      s.beam(0.7, 7.6, 0.7, k * 9.2, 0, z, DARK); // outer post
      s.beam(1.2, 1.5, 0.6, k * 1.5, -2.5, z, DARK); // posts from the beams into the trunk
      s.beam(1.2, 1.5, 0.6, k * 1.5, 2.5, z, DARK);
      // a clamp arm on the top beam over each outer stack: its body and the jaw that comes down on the container
      s.beam(1.4, 0.5, 1.6, k * 7.2, 4.0, z, STEEL);
      s.beam(0.9, 0.8, 0.3, k * 7.2, 3.4, z + (k > 0 ? 0.55 : -0.55), STEEL);
    }
  }
  // the keel truss: hangers from the bottom beams down to the chords, diagonals in each bay, lamps lighting the racks
  for (let i = 0; i < 6; i++) {
    const z0 = FR[i],
      z1 = FR[i + 1];
    for (const k of [-1, 1]) {
      bar(s, DARK, [k * 1.6, -4.1, z0 + 0.3], [k * 1.6, -1.85, (z0 + z1) / 2], 0.18, 4);
      bar(s, DARK, [k * 1.6, -1.85, (z0 + z1) / 2], [k * 1.6, -4.1, z1 - 0.3], 0.18, 4);
    }
    if (i % 2 === 0)
      for (const k of [-1, 1]) {
        s.beam(0.7, 0.4, 0.9, k * 2.5, -4.55, (z0 + z1) / 2, DARK); // lamp housing on its bracket under the chord
        s.beam(0.3, 0.3, 0.3, k * 2.0, -4.3, (z0 + z1) / 2, DARK);
        g.beam(0.5, 0.06, 0.7, k * 2.5, -4.78, (z0 + z1) / 2, [0.85, 0.72, 0.5]);
      }
  }
  // the containers: bay i (0 aft .. 5 forward), side k, column c (0 by the trunk, 1 outboard), tier j (0 lower, 1 upper)
  const CW = 3.0,
    CH = 2.95,
    CL = 7.6,
    has = (i, k, c, j) => i >= 0 && i < 6 && !(j === 1 && (i * 7 + (k > 0 ? 3 : 0) + c * 5) % 5 === 0) && !(j === 1 && c === 1 && i === 4 && k < 0);
  for (let i = 0; i < 6; i++)
    for (const k of [-1, 1])
      for (let c = 0; c < 2; c++)
        for (let j = 0; j < 2; j++) {
          if (!has(i, k, c, j)) continue;
          const z = (FR[i] + FR[i + 1]) / 2,
            x = k * (4.0 + c * 3.2),
            y = j ? 1.6 : -1.6,
            col = CARGO[(i * 3 + c * 2 + j * 5 + (k > 0 ? 1 : 0)) % CARGO.length],
            rim = [((col >> 16) & 255) / 400, ((col >> 8) & 255) / 400, (col & 255) / 400];
          // (each box keeps only the faces that can be seen: what lies against a neighbour, the trunk or the end frames is left out,
          //  unless the slot that would cover it is empty)
          const outX = k > 0 ? 0 : 1,
            open = c === 0 && !has(i, k, 1, j), // the outboard slot beside it empty
            showTop = j === 1 || !has(i, k, c, 1);
          const sx = [false, false];
          if (open) sx[outX] = true;
          if (c === 0) sx[1 - outX] = true; // (the side by the trunk: a slot between them that the eye can find from below)
          s.surf('paint');
          s.add(boxF(CW, CH, CL, [sx[0], sx[1], showTop, j === 0, false, false]), col, x, y, z);
          s.surf('metal');
          // end frames (corner posts, rails): the outboard side (or both, by an empty slot), top or bottom, the outer end
          const rx = [false, false];
          if (c === 1 || open) rx[outX] = true;
          if (c === 0) rx[1 - outX] = true;
          for (const e of [-1, 1]) s.add(boxF(CW + 0.08, CH + 0.08, 0.3, [rx[0], rx[1], showTop, j === 0, e > 0, e < 0]), rim, x, y, z + e * (CL / 2 - 0.1));

          // the corrugated side, where it can be seen (outboard), and under the lower tier its cross-members
          if (c === 1) s.add(corrugated(CL - 0.5, CH - 0.25, 8), col, x + k * (CW / 2), y, z, 0, k > 0 ? 0 : Math.PI, 0);
          if (j === 0) for (const q of [-1.6, 1.6]) s.add(boxF(CW - 0.1, 0.22, 0.32, [true, true, false, true, true, true]), rim, x, y - CH / 2 - 0.08, z + q);
          // the doors' seam and locking bars, on an aft end that faces open space (the last bay, or behind an empty slot): she
          // is seen from behind; her forward ends are never seen from the road
          if (!has(i - 1, k, c, j)) {
            const ze = z - (CL / 2 + 0.07);
            s.beam(0.07, CH - 0.3, 0.07, x, y, ze, rim);
            for (const q of [-0.7, 0.7]) s.beam(0.08, CH - 0.2, 0.08, x + q, y, ze - 0.03, STEEL);
          }
        }
  // ── THE NOSE ───────────────────────────────────────────────────────────────────────────────────────────────────────
  s.surf('metal');
  const NOSE = [
    [0, 28.5],
    [4.9, 28.5],
    [5.4, 31],
    [5.4, 40],
    [4.6, 44.5],
    [2.6, 47.5],
    [1.8, 48.4],
    [0, 48.4],
  ];
  s.add(zlathe(NOSE), HULL);
  const band = (r, z, w, col) => {
    const b = new CylinderGeometry(r, r, w, 8, 1, true, Math.PI / 8);
    b.rotateX(Math.PI / 2);
    s.add(flat(b), col, 0, 0, z);
  };
  band(5.52, 33.5, 0.5, DARK);
  band(5.52, 38, 0.5, DARK);
  // hull plates proud of the faces between the frames (their gaps are the seams), on the faces seen from below and the sides
  const plates = (r, z0, z1, faces) => {
    const ap = r * Math.cos(Math.PI / 8),
      w = 2 * r * Math.sin(Math.PI / 8) - 0.4;
    for (const f of faces) {
      const a = (f * Math.PI) / 4; // face f: 0 the bottom, 2 starboard, -2 port
      s.add(new BoxGeometry(w, 0.12, z1 - z0), PLATE, Math.sin(a) * (ap + 0.07), -Math.cos(a) * (ap + 0.07), (z0 + z1) / 2, 0, 0, a);
    }
  };
  plates(5.4, 34.2, 37.3, [-2, -1, 0, 1, 2]);
  plates(5.4, 31.4, 32.8, [-1, 0, 1]);
  // the docking collar on her nose, its dark hatch
  s.add(new CylinderGeometry(1.9, 2.1, 0.9, 10), STEEL, 0, 0, 48.6, Math.PI / 2, 0, 0);
  s.add(new CircleGeometry(1.4, 10), SOOT, 0, 0, 49.08);
  // attitude jets: a block on each upper and lower quarter of the nose, three nozzles out of it
  const rcs = (x, y, z, ax, ay) => {
    s.beam(1.1, 1.1, 1.4, x, y, z, STEEL);
    for (const [dx, dy, dz] of [
      [ax, 0, 0],
      [0, ay, 0],
      [0, 0, z > 0 ? 1 : -1],
    ]) {
      const n = new CylinderGeometry(0.16, 0.28, 0.45, 6, 1, true);
      Qt.setFromUnitVectors(Y, new Vector3(dx, dy, dz).normalize());
      Eu.setFromQuaternion(Qt, 'XYZ');
      s.add(n, SOOT, x + dx * 0.75, y + dy * 0.75, z + dz * 0.9, Eu.x, Eu.y, Eu.z);
    }
  };
  for (const k of [-1, 1]) for (const v of [-1, 1]) rcs(k * 3.6, v * 3.6, 42.2, k, v);

  // ── THE DRIVE MODULE ───────────────────────────────────────────────────────────────────────────────────────────────
  const DRV = [
    [0, STERN],
    [6.0, STERN],
    [6.6, -42.6],
    [6.6, -31.5],
    [4.2, -29],
    [3.0, -28.4],
    [3.0, -27.6],
    [0, -27.6],
  ];
  s.add(zlathe(DRV), HULL);
  band(6.72, -41, 0.6, DARK);
  band(6.72, -33, 0.6, DARK);
  plates(6.6, -40.3, -37.6, [-2, -1, 0, 1, 2]);
  plates(6.6, -36.4, -33.7, [-1, 0, 1]);
  for (const k of [-1, 1]) for (const v of [-1, 1]) rcs(k * 4.3, v * 4.3, -42.4, k, v);
  // the stern face round the engines: service plates and the feed lines from the module into each collar
  s.beam(2.6, 1.6, 0.14, 0, -1.2, STERN - 0.05, PLATE);
  for (const k of [-1, 1]) {
    s.beam(1.4, 2.2, 0.14, k * 3.9, 2.4, STERN - 0.05, PLATE);
    bar(s, DARK, [k * 1.4, 0.9, STERN + 0.1], [k * 1.4, 0.9, STERN - 0.6], 0.22, 6);
    bar(s, DARK, [k * 1.4, 0.9, STERN - 0.6], [k * 2.2, -0.6, STERN - 0.6], 0.22, 6);
  }
  s.beam(0.5, 2.8, 0.14, 0, -3.8, STERN - 0.05, PLATE);
  // radiator wings, one each side, hinged on a root block, angled down and out; ribs under them, a dull glow in the channels
  for (const k of [-1, 1]) {
    s.beam(1.4, 2.0, 5.0, k * 6.4, 0, -37, STEEL); // the hinge block, let into the hull's side
    const rz = -k * 0.32,
      c = Math.cos(rz),
      sn = Math.sin(rz),
      P = (lx, ly) => [k * 6.9 + lx * c - ly * sn, lx * sn + ly * c];
    for (let w = 0; w < 2; w++) {
      // two leaves, a slot between
      const lx = k * (2.0 + w * 4.4),
        [px, py] = P(lx, 0);
      s.add(new BoxGeometry(4.0, 0.3, 9.0), PLATE, px, py, -37, 0, 0, rz);
      for (const q of [-3.3, -1.1, 1.1, 3.3]) {
        const [rx, ry] = P(lx, -0.22);
        s.add(new BoxGeometry(4.0, 0.2, 0.3), DARK, rx, ry, -37 + q, 0, 0, rz);
        const [gx, gy] = P(lx, -0.19);
        if (q < 3) g.add(new BoxGeometry(3.6, 0.06, 0.5), [0.2, 0.065, 0.025], gx, gy, -37 + q + 1.1, 0, 0, rz);
      }
    }
    const [sx, sy] = P(k * 4.6, 0);
    s.add(new BoxGeometry(9.2, 0.45, 0.6), DARK, sx, sy, -32.3, 0, 0, rz); // the spar along the leading edge
    s.add(new BoxGeometry(9.2, 0.45, 0.6), DARK, sx, sy, -41.7, 0, 0, rz);
  }
  // ── THE BRIDGE ─────────────────────────────────────────────────────────────────────────────────────────────────────
  s.surf('metal');
  s.box(7, 4.2, 7, 0, 4.4, -34.5, HULL); // the block on her back (its foot let into the hull)
  s.box(7.3, 0.35, 7.3, 0, 8.6, -34.5, DARK); // the deck edge over it
  s.box(5.2, 1.7, 4.6, 0, 8.95, -34.2, HULL); // the wheelhouse
  s.box(5.3, 0.9, 4.7, 0, 9.3, -34.2, DARK); // its window band, standing 5 cm proud (the panes stand on it)
  s.box(6.0, 0.3, 5.4, 0, 10.65, -34.1, DARK); // the visor roof
  for (const q of [-1.7, 0, 1.7]) {
    g.beam(1.4, 0.7, 0.1, q, 9.75, -34.2 + 2.42, [0.95, 0.85, 0.65]); // forward
    g.beam(1.4, 0.7, 0.1, q, 9.75, -34.2 - 2.42, [0.95, 0.85, 0.65]); // aft
  }
  for (const q of [-1.4, 0, 1.4]) for (const k of [-1, 1]) g.beam(0.1, 0.7, 1.2, k * 2.72, 9.75, -34.2 + q, [0.95, 0.85, 0.65]);
  // portholes in the block below, two rows, both sides
  for (const k of [-1, 1])
    for (const q of [-2.2, 0, 2.2])
      for (const h of [6.6]) {
        s.beam(0.12, 0.9, 1.3, k * 3.56, h, -34.5 + q, DARK);
        g.beam(0.1, 0.65, 1.0, k * 3.64, h, -34.5 + q, [0.9, 0.8, 0.6]);
      }
  // the mast, its yard, the red light at its head; a dish on its pedestal; two whips
  s.surf('metal');
  bar(s, STEEL, [0.8, 10.8, -35.4], [0.8, 17.4, -35.4], 0.16, 6);
  bar(s, STEEL, [-0.6, 15.4, -35.4], [2.2, 15.4, -35.4], 0.08, 4);
  s.beam(0.5, 0.35, 0.5, 0.8, 17.5, -35.4, DARK);
  g.add(new SphereGeometry(0.32, 8, 5), [1.0, 0.12, 0.08], 0.8, 17.9, -35.4);
  bar(s, STEEL, [-1.6, 10.8, -32.6], [-1.6, 11.8, -32.6], 0.22, 6);
  {
    // (an open dish, seen from both sides: the inner face is a second copy a hair inside, its faces turned to look in)
    s.add(new SphereGeometry(1.5, 10, 4, 0, Math.PI * 2, 0, 0.9), 0xc8ccd2, -1.6, 13.25, -32.6, Math.PI - 0.5, 0, 0);
    s.add(inward(new SphereGeometry(1.45, 10, 4, 0, Math.PI * 2, 0, 0.9)), 0xb0b5bc, -1.6, 13.25, -32.6, Math.PI - 0.5, 0, 0);
    bar(s, STEEL, [-1.6, 11.7, -32.6], [-1.6, 12.2, -32.2], 0.12, 4);
  }
  bar(s, STEEL, [2.4, 10.8, -32.4], [2.4, 14.6, -32.4], 0.06, 4);
  bar(s, STEEL, [-2.4, 10.8, -36.2], [-2.4, 13.8, -36.2], 0.06, 4);

  // ── THE ENGINES ────────────────────────────────────────────────────────────────────────────────────────────────────
  const HOT = [0.62, 0.86, 1.0], // deep in the throat (under the clip: the picture's white is 1)
    MID = [0.07, 0.22, 0.34], // most of what is seen looking in from behind: a dull heat
    RIM = [0.015, 0.03, 0.045], // sooted at the mouth
    nozzles = [];
  const NB = 5;
  for (const [bx, by] of BELLS) {
    const z0 = STERN - 0.9; // the throat, behind the gimbal collar
    // the gimbal collar between hull and bell, and its ring: turned, with no face across the throat (a closed can here was a
    // dark disc in front of the heat), the collar's aft end an annulus that the bell's skin passes through
    s.add(
      rlathe([
        [1.12, STERN - 1.2],
        [1.45, STERN - 1.2],
        [1.35, STERN + 0.2],
      ]),
      STEEL,
      bx,
      by,
      0,
    );
    s.add(
      rlathe([
        [1.4, STERN - 1.13],
        [1.56, STERN - 1.13],
        [1.56, STERN - 0.78],
        [1.4, STERN - 0.78],
      ]),
      DARK,
      bx,
      by,
      0,
    );
    // the bell's outside: turned, sooted towards the mouth
    const prof = [];
    for (let i = 0; i <= NB; i++) {
      const t = 1 - i / NB;
      prof.push(new Vector2(bellR(t), -t * B_LEN));
    }
    const out = new LatheGeometry(prof, 12);
    out.rotateX(Math.PI / 2);
    paint(out, (x, y, z) => mix3([1, 1, 1], [0.45, 0.42, 0.4], Math.min(1, -z / B_LEN)));
    s.add(out, STEEL, bx, by, z0);
    // the rolled lip at the mouth (an annulus facing aft, from the lining out past the skin)
    const lip = new RingGeometry(bellR(1) * 0.93, bellR(1) * 1.07, 12);
    s.add(lip, SOOT, bx, by, z0 - B_LEN - 0.02, 0, Math.PI, 0);
    // two rams to steer it, from the stern face to the bell's waist
    const out0 = Math.atan2(by, bx);
    for (const a of [out0 - 0.9, out0 + 0.9]) {
      const ca = Math.cos(a),
        sa = Math.sin(a);
      bar(s, STEEL, [bx + ca * 2.05, by + sa * 2.05, STERN + 0.2], [bx + ca * 1.95, by + sa * 1.95, z0 - 2.4], 0.2, 6);
      bar(s, DARK, [bx + ca * 1.95, by + sa * 1.95, z0 - 2.2], [bx + ca * 1.85, by + sa * 1.85, z0 - 3.2], 0.11, 5);
    }
    // the heat: the lining (the back of the skin turned to face in), from a hot core in the throat to a dull rim
    const lin = new LatheGeometry(
      prof
        .slice()
        .reverse()
        .map((v) => new Vector2(v.x * 0.93, v.y)),
      12,
    );
    lin.rotateX(Math.PI / 2);
    paint(lin, (x, y, z) => {
      const t = Math.min(1, Math.max(0, -z / B_LEN));
      return t < 0.22 ? mix3(HOT, MID, Math.sqrt(t / 0.22)) : mix3(MID, RIM, Math.pow((t - 0.22) / 0.78, 0.6));
    });
    g.add(lin, [1, 1, 1], bx, by, z0);
    // the throat itself, closing the lining's narrow end: hottest at its middle
    const th = new CircleGeometry(B_RT * 0.95, 12);
    paint(th, (x, y) => mix3([0.85, 0.95, 1.0], HOT, Math.min(1, Math.hypot(x, y) / B_RT)));
    g.add(th, [1, 1, 1], bx, by, z0 + 0.02, 0, Math.PI, 0);
    nozzles.push({ p: new Vector3(bx, by, z0 - B_LEN + 0.3), r: B_RM * 0.58 }); // (the plume swells to 1.2 of this: still inside the lip)
  }
  // ── LIGHTS ─────────────────────────────────────────────────────────────────────────────────────────────────────────
  // running lights on the forward outer posts (red to port, green to starboard), white ones aft on the drive module's
  // flanks, an amber marker at the foot of every outer post (the racks' outline, for anything docking with her)
  for (const k of [-1, 1]) {
    s.beam(0.5, 0.7, 0.7, k * 9.75, 3.2, FR[6], DARK);
    g.beam(0.14, 0.45, 0.45, k * 10.04, 3.2, FR[6], k > 0 ? [0.15, 0.95, 0.35] : [1.0, 0.12, 0.08]);
    s.beam(0.5, 0.6, 0.6, k * 6.0, -1.6, -43.2, DARK);
    g.beam(0.14, 0.4, 0.4, k * 6.28, -1.6, -43.2, [0.95, 0.95, 0.9]);
    for (const z of FR) g.beam(0.12, 0.3, 0.3, k * 9.6, -3.4, z, [1.0, 0.55, 0.12]); // (every post: the racks' outline)
  }
  s.surf(null);
  return { solid: s.build(), glow: g.build(), nozzles };
}

/** Turn every triangle of an indexed geometry over, and its normals with it (its faces then look the other way). */
function inward(g) {
  const ix = g.index.array,
    n = g.attributes.normal.array;
  for (let i = 0; i < ix.length; i += 3) {
    const t = ix[i + 1];
    ix[i + 1] = ix[i + 2];
    ix[i + 2] = t;
  }
  for (let i = 0; i < n.length; i++) n[i] = -n[i];
  return g;
}
