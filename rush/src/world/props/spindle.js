// THE SPINDLE: the tower of the Starfall circuit's sixth sector, beside the two Pretzel loops (the prop `spindle`).
//
// The fault list of r12 (STA-4), from the driver's seat: "Spindle tower reads plain at distance (white can with orange bands) -
// check close." What it was: nine copies of the free-flying `module` (a can 44 m long with cones, docks and a radiator) stood
// on end 46 m apart, each scaled 1.6 down to 1.12 and turned half a radian from the last. Scaled, each can was 70-90 m long on
// a 46 m pitch: every can ran 25-50 m into the next, their cones and docks buried in each other's hulls and the radiators and
// masts of one stabbing through its neighbour; from far off the overlapping hulls ran together into one white column with the
// gold blanket bands on it, from close a pile of cans driven into one another.
// The owner's bar, for all of it: "high quality truly high quality detailed models that are still game efficient .. basic
// polygonal shapes are not acceptable, things need smaller details .. no mistakes like faces the wrong way and seeing xray
// through objects, or parts floating / disconnected .. mechanicaly stuff need to LOOK functional, and have layers and depth,
// we want subtle lighting integrated into designs when suitable".
//
// What it is now: ONE STRUCTURE, a station tower of nine pressure cans threaded on a common spine, fat in the middle and slim at
// the ends (the spindle its name says), the same height, the same radii and the same room as the stack it replaces.
//   EACH CAN: a dark pressure core under three runs of white plate, the joints between the runs left as dark seams; four frame
//   hoops; a shoulder at each end drawn in to the docking collar; four thruster blocks on each shoulder with their nozzles.
//   Each can has a job, and shows it: HABITATS carry two rows of lit windows round their middle run (teal and warm, some
//   dark); PLANT cans wear the gold thermal blanket and two radiator wings on struts, each wing a panel with its coolant
//   header and ribs on both faces; the MIDDLE can is the dock, four ports round it with collars, hatches and lamps.
//   BETWEEN CANS: the spine shows, four chords and their cross-bracing round a crew tunnel, between two collars, each collar
//   with a ring of running lights (teal and violet by turns down the tower).
//   THE TOP: a cap, the mast with its two yards, a relay dish and the red beacon. THE FOOT: the drive block holding the tower
//   on station, six bells with their throats alight (what keeps it where it is: it floats, and says why).
// Origin at the middle of the middle can; y from about -234 to +240; nothing further than about 27 m from the axis.
// Placed once (scenery/Starfall.js `_spindle`). FAR (r14, `far`): the same tower, every can, frame, plate run, shoulder,
// thruster block, window, wing and rib; left out only what is under a pixel or two from 1400 m: the thrusters' nozzles and
// side jets, the hoods behind the running lights and the frames behind the small ports (their lit panes are the glow's,
// drawn as near). Starfall draws it in place of the near one beyond 1400 m (its own tick: one placed thing is never a batch
// the engine gives a far version).
import { BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, TorusGeometry } from 'three';

// (the same colours as scenery/Starfall.js's palette P and glow G, so the surfaces registered for them there apply)
const HULL = 0xe8ecf4,
  PANEL = 0xa9afc4,
  GREY = 0x6d7390,
  DARK = 0x23243a,
  BLACK = 0x12121e,
  FOIL = 0xd9a520;
const TEAL = [0.3, 3.0, 2.3],
  VIOLET = [1.7, 0.7, 3.6],
  WARM = [3.0, 2.0, 1.0],
  RED = [3.2, 0.3, 0.4],
  GOLD = [3.4, 2.3, 0.4];

/** The storeys, bottom to top: [centre y, radius, job]. Pitch 46 m, radius 8 x (1.6 - |i| x 0.12), as the stack it replaces. */
export const SPINDLE_STOREYS = [];
for (let i = -4; i <= 4; i++) {
  const job = i === 0 ? 'dock' : Math.abs(i) === 2 ? 'plant' : 'hab';
  SPINDLE_STOREYS.push([i * 46, 8 * (1.6 - Math.abs(i) * 0.12), job, i]);
}
const HALF = 16, // half the length of a can's straight run
  SH = 3.5, // a shoulder's length
  RN = 5.4; // the collar's radius, where a shoulder ends

export function spindle(s, g, far = false) {
  // a box whose depth runs out from the axis at angle a (round Y), its centre r out, at height y
  const radial = (G, w, h, d, r, a, y, col) => G.add(new BoxGeometry(w, h, d), col, Math.cos(a) * r, y, Math.sin(a) * r, 0, Math.PI / 2 - a, 0);
  // a cylinder along the radius at angle a, from r0 to r1, at height y
  const spoke = (G, rad, r0, r1, a, y, col, seg = 8) =>
    G.add(new CylinderGeometry(rad, rad, r1 - r0, seg), col, (Math.cos(a) * (r0 + r1)) / 2, y, (Math.sin(a) * (r0 + r1)) / 2, 0, -a, -Math.PI / 2);
  const ring = (G, r, h, y, col, seg = 20) => G.add(new CylinderGeometry(r, r, h, seg), col, 0, y, 0);

  for (const [yc, R, job, i] of SPINDLE_STOREYS) {
    const turn = i * 0.5; // (each can's fittings turned half a radian from the last, as the stack was)
    s.surf('metal');
    // the pressure core (dark: what shows of it are the seams between the runs of plate)
    ring(s, R, HALF * 2, yc, DARK, 20);
    // three runs of plate between the four frames, standing 8 cm proud of the core, 0.3 m short of each frame
    const F = [-HALF, -HALF / 3, HALF / 3, HALF];
    for (let k = 0; k < 3; k++) {
      const y0 = yc + F[k] + 0.75,
        y1 = yc + F[k + 1] - 0.75;
      if (job === 'plant' && k === 1) {
        s.surf('cloth'); // (the gold thermal blanket over the plant can's middle run: quilted film, not plate)
        ring(s, R + 0.12, y1 - y0, (y0 + y1) / 2, FOIL, 20);
        s.surf('metal');
      } else ring(s, R + 0.08, y1 - y0, (y0 + y1) / 2, k === 1 ? HULL : PANEL, 20);
    }
    // the frame hoops, 0.4 m proud of the core (0.28 over the plate), and the two at the ends carry the shoulders
    for (const f of F) ring(s, R + 0.4, 0.9, yc + f, GREY, 20);
    // the shoulders, drawn in to the collars
    for (const e of [-1, 1]) {
      const y = yc + e * (HALF + SH / 2);
      s.add(new CylinderGeometry(e > 0 ? RN : R, e > 0 ? R : RN, SH, 20), PANEL, 0, y, 0);
      // four thruster blocks on the shoulder, each with two nozzles looking along the tower and one out
      for (let q = 0; q < 4; q++) {
        const a = turn + 0.785 + q * 1.5708,
          r = (R + RN) / 2 + 0.6;
        radial(s, 1.5, 1.2, 1.5, r, a, y, GREY);
        if (far) continue;
        for (const t of [-0.35, 0.35]) {
          const ca = Math.cos(a),
            sa = Math.sin(a),
            x = ca * r - sa * t,
            z = sa * r + ca * t;
          s.add(new CylinderGeometry(0.16, 0.26, 0.45, 6), BLACK, x, y + e * 0.8, z, e > 0 ? 0 : Math.PI, 0, 0);
        }
        spoke(s, 0.2, r + 0.7, r + 1.1, a, y, BLACK, 6);
      }
    }

    // ── its lights (r12, after the owner's "subtle lighting integrated into designs": seen from the road the cans' shadow sides
    //    were dark slabs with a dotted line of windows). Running lights on the two end frames, eight round each, teal and warm
    //    by turns, each in a dark hood standing on the frame; and a row of small lit ports round each end run of plate, a dark
    //    frame and its pane, one in four dark. (The planet's light on the shadow side is `spindleWash`, drawn apart.)
    for (const e of [-1, 1])
      for (let q = 0; q < 8; q++) {
        const a = turn + (q / 8) * 6.2832 + 0.2;
        if (!far) radial(s, 0.9, 0.7, 0.3, R + 0.4 + 0.12, a, yc + e * HALF, DARK);
        radial(g, 0.6, 0.4, 0.12, R + 0.4 + 0.3, a, yc + e * HALF, q % 2 ? WARM : TEAL);
      }
    for (const k of [0, 2]) {
      const yy = yc + (F[k] + F[k + 1]) / 2 + (k ? 2.2 : -2.2);
      for (let w = 0; w < 16; w++) {
        const a = turn + (w / 16) * 6.2832 + 0.1,
          h = (w * 5 + i * 7 + k) % 8;
        if (!far) radial(s, 0.9, 0.9, 0.24, R + 0.08 + 0.1, a, yy, DARK);
        if (h < 2) continue;
        radial(g, 0.6, 0.6, 0.06, R + 0.08 + 0.25, a, yy, h < 5 ? WARM : TEAL);
      }
    }

    // ── each can's job
    if (job === 'hab') {
      // two rows of windows round the middle run, each a dark frame with its pane; one in five dark (nobody home)
      for (const yy of [yc - 2.6, yc + 2.6])
        for (let w = 0; w < 14; w++) {
          const a = turn + (w / 14) * 6.2832 + (yy > yc ? 0.22 : 0),
            h = (w * 7 + i * 3 + (yy > yc ? 5 : 0)) % 10;
          radial(s, 1.5, 1.9, 0.36, R + 0.08 + 0.12, a, yy, DARK);
          if (h < 2) radial(s, 1.1, 1.45, 0.06, R + 0.08 + 0.33, a, yy, BLACK);
          else radial(g, 1.1, 1.45, 0.06, R + 0.08 + 0.33, a, yy, h < 6 ? WARM : TEAL);
        }
      // a hatch and its lamp on the lower run
      radial(s, 2.0, 2.6, 0.3, R + 0.08 + 0.1, turn + 1.2, yc - 9, GREY);
      radial(s, 1.5, 2.1, 0.12, R + 0.08 + 0.3, turn + 1.2, yc - 9, DARK);
      radial(g, 0.4, 0.3, 0.1, R + 0.08 + 0.3, turn + 1.2, yc - 7.7, GOLD);
    } else if (job === 'plant') {
      // two radiator wings, opposite, each on two struts: a panel in the plane of the axis, its coolant header along the inner
      // edge, ribs across both faces, a dark edge frame; a lamp at its outer corners
      for (const e of [0, Math.PI]) {
        const a = turn + e + 0.6,
          r0 = R + 3.2,
          r1 = R + 15.2,
          ca = Math.cos(a),
          sa = Math.sin(a);
        for (const yy of [yc - 7, yc + 7]) spoke(s, 0.35, R + 0.1, r0 + 0.2, a, yy, GREY, 8);
        s.surf('paint');
        radial(s, 0.35, 24, r1 - r0, (r0 + r1) / 2, a, yc, HULL);
        s.surf('metal');
        s.add(new CylinderGeometry(0.42, 0.42, 24.6, 8), GREY, ca * r0, yc, sa * r0);
        for (const yy of [yc - 12.2, yc + 12.2]) radial(s, 0.5, 0.4, r1 - r0, (r0 + r1) / 2, a, yy, DARK);
        radial(s, 0.5, 24.8, 0.4, r1, a, yc, DARK);
        for (let k = -5; k <= 5; k++) radial(s, 0.6, 0.22, r1 - r0 - 1.2, (r0 + r1) / 2 + 0.2, a, yc + k * 2.05, PANEL);
        for (const yy of [yc - 12.6, yc + 12.6]) radial(g, 0.4, 0.3, 0.4, r1, a, yy, RED);
      }
    } else {
      // THE DOCK: four ports round the middle run, each a trunk with its collar, the hatch in it and a lamp over it; between them
      // the berth markers, lit
      for (let q = 0; q < 4; q++) {
        const a = turn + q * 1.5708;
        spoke(s, 2.2, R, R + 4.2, a, yc, PANEL, 14);
        spoke(s, 2.75, R + 3.6, R + 4.5, a, yc, GREY, 14);
        spoke(s, 1.7, R + 4.4, R + 4.75, a, yc, DARK, 12);
        radial(g, 0.6, 0.35, 0.4, R + 4.05, a, yc + 2.95, GOLD);
        radial(g, 0.25, 3.2, 0.06, R + 0.08 + 0.05 + 0.03, a + 0.785, yc, q % 2 ? TEAL : VIOLET);
      }
    }

    // ── the neck over this can (not over the top one): the spine between two collars
    if (i < 4) {
      const y0 = yc + HALF + SH,
        y1 = yc + 46 - HALF - SH,
        ym = (y0 + y1) / 2,
        L = y1 - y0,
        c = 3.0,
        col = i % 2 ? VIOLET : TEAL;
      ring(s, 2.6, L + 0.2, ym, GREY, 14); // (the crew tunnel, a little into both collars)
      for (const [y, e] of [
        [y0, 1],
        [y1, -1],
      ]) {
        ring(s, RN + 0.5, 1.0, y + e * 0.5, GREY, 20);
        g.add(new TorusGeometry(RN + 0.5, 0.11, 4, 20), col, 0, y + e * 0.5, 0, Math.PI / 2, 0, 0);
      }
      // four chords and the bracing across each face, from collar to collar
      for (const [x, z] of [
        [c, c],
        [-c, c],
        [-c, -c],
        [c, -c],
      ])
        s.add(new BoxGeometry(0.5, L + 0.4, 0.5), DARK, x, ym, z);
      const tilt = Math.atan2(2 * c, L);
      for (const k of [-1, 1]) {
        s.add(new BoxGeometry(0.3, Math.hypot(L, 2 * c), 0.3), GREY, k * c, ym, 0, k * tilt, 0, 0);
        s.add(new BoxGeometry(0.3, Math.hypot(L, 2 * c), 0.3), GREY, 0, ym, k * c, 0, 0, k * tilt);
      }
    }
  }

  // ── THE TOP: a cap off the top shoulder, the mast, two yards with their aerials, the relay dish on its arm, the beacon
  const top = SPINDLE_STOREYS[8][0] + HALF + SH;
  s.surf('metal');
  s.add(new CylinderGeometry(2.2, RN, 4, 16), GREY, 0, top + 2, 0);
  s.add(new CylinderGeometry(0.35, 0.6, 30, 8), GREY, 0, top + 4 + 15, 0);
  for (const [y, w, a] of [
    [top + 16, 12, 0.3],
    [top + 26, 8, 1.87],
  ]) {
    s.add(new BoxGeometry(w, 0.4, 0.4), DARK, 0, y, 0, 0, -a, 0);
    for (const k of [-1, 1]) {
      s.add(new CylinderGeometry(0.06, 0.08, 3, 4), GREY, Math.cos(a) * k * (w / 2 - 0.3), y + 1.6, Math.sin(a) * k * (w / 2 - 0.3));
      g.ball(0.18, Math.cos(a) * k * (w / 2 - 0.3), y + 3.2, Math.sin(a) * k * (w / 2 - 0.3), RED, 1, 1, 1, 5);
    }
  }
  spoke(s, 0.25, 0.4, 5, 2.6, top + 10, GREY, 6);
  s.add(new CylinderGeometry(3.2, 0.5, 1.4, 14), HULL, Math.cos(2.6) * 5.6, top + 10, Math.sin(2.6) * 5.6, 0, -2.6, -Math.PI / 2);
  s.add(new CylinderGeometry(0.12, 0.12, 2.2, 5), DARK, Math.cos(2.6) * 6.9, top + 10, Math.sin(2.6) * 6.9, 0, -2.6, -Math.PI / 2);
  g.ball(0.55, 0, top + 34.6, 0, RED, 1, 1, 1, 6);

  // ── THE FOOT: the drive block under the bottom shoulder, six bells round it and one in the middle, their throats alight
  const foot = SPINDLE_STOREYS[0][0] - HALF - SH;
  s.add(new CylinderGeometry(RN, 4.6, 5, 16), GREY, 0, foot - 2.5, 0);
  ring(s, 5.0, 0.8, foot - 4.4, DARK, 16);
  for (let q = 0; q <= 6; q++) {
    const a = q * 1.0472 + 0.3,
      r = q === 6 ? 0 : 3.2,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    s.add(new CylinderGeometry(0.55, 1.05, 2.6, 10), DARK, x, foot - 5 - 1.3 + 0.05, z);
    g.add(new CylinderGeometry(0.85, 0.85, 0.06, 10), [0.7, 1.6, 3.4], x, foot - 5 - 2.6 + 0.02, z);
  }
  s.surf(null);
}

/**
 * THE PLANET'S LIGHT ON THE SPINDLE'S SHADOW SIDE (r12, the first helper's own doubt: "the Spindle's cans are dark on their shadow
 * side"). A sheet a little off each can's plate, round the whole can, coloured by how far each part of it looks away from the
 * sun: nothing on the sunlit side, a cool blue-teal fill on the far side, a little stronger low down where the planet is.
 * Drawn ADDITIVELY (the scenery's beam material), so where it is black it adds nothing: the plate under it keeps its own
 * shading and texture and only gains light. `sun` the scenery's sun direction (world, unit); the tower is placed unturned.
 */
export function spindleWash(sun) {
  const sx = sun.x,
    sz = sun.z,
    sl = Math.hypot(sx, sz) || 1,
    N = 36,
    M = 6,
    P = [],
    C = [],
    I = [];
  for (const [yc, R] of SPINDLE_STOREYS) {
    const r = R + 0.24, // (over the plate, which stands 8 cm off the core; under the frames, which stand 40)
      base = P.length / 3;
    for (let j = 0; j <= M; j++) {
      const t = j / M,
        y = yc - HALF + 0.9 + t * (2 * HALF - 1.8);
      for (let n = 0; n <= N; n++) {
        const a = (n / N) * Math.PI * 2,
          nx = Math.cos(a),
          nz = Math.sin(a),
          away = Math.max(0, -(nx * sx + nz * sz) / sl), // (1 straight away from the sun)
          w = Math.pow(away, 1.3) * (0.75 + 0.25 * (1 - t));
        P.push(nx * r, y, nz * r);
        C.push(0.07 * w, 0.12 * w, 0.17 * w);
      }
    }
    for (let j = 0; j < M; j++)
      for (let n = 0; n < N; n++) {
        const a = base + j * (N + 1) + n,
          b = a + N + 1;
        I.push(a, b, a + 1, a + 1, b, b + 1); // (faces outward)
      }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
  geo.setAttribute('color', new BufferAttribute(new Float32Array(C), 3));
  geo.setIndex(I);
  geo.computeBoundingSphere();
  return geo;
}
