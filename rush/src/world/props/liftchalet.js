// THE CHAIRLIFT'S STATIONS (prop `liftchalet`, placed by `_lift` in scenery/Frostbite.js at both ends of the line).
//
// The owner, 14 December, of the lower station (a bull wheel on a mast over a horseshoe platform on stilts, on the sea ice):
// "chairlift to nothing, add a nice chalet that it connect to / that line terminates in". The upper station was the same
// platform on stilts. Each end of the line now runs into one of these: a station built as the resort's chalets are, at the
// size a lift's hall needs. A stone ground storey on a plinth; over it the hall, timber walls with corner posts and a band at
// each floor, lit windows with red shutters and sills with snow on them; a deep roof of boards on purlins whose ends stand out
// past the gables, snow on both slopes, a roll of it along the ridge and a cornice over each eave; a chimney.
// The line comes in through the gable at the line's end, an open portal under a lit sign. Inside, under the roof: the bull
// wheel on its steel mast, the boarding deck (a horseshoe round the wheel at the cars' floor, with its yellow edge and the warm
// strip under its lip, the cars running in a shallow pit inside it), a frame at the portal carrying the sheaves that bring the
// cable in level, collar ties and lamps. A door from the deck to a landing on the +x side and a timber stair down to the snow
// in two flights; the front door at the back, up two steps under a hood.
// Origin: the end tower's foot on the ground; the line runs away along -z; the cars come round the wheel on the +z side.
// The wheel's arm top is `LIFTCHALET.wheel` over the foot (not the 30.4 m of a line tower): the line's last point outside is
// `LIFTCHALET.mouth` metres out, at the wheel's height, so the cable runs in level through the portal.
// Lettering is a decal (stencil4), windows are decals with their frames and sills built proud of the wall.
import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, LatheGeometry, PlaneGeometry, Shape, Vector2 } from 'three';

export const LIFTCHALET = { wheel: 16.4, mouth: 12, r: 19 };

const HW = LIFTCHALET.wheel,
  M = LIFTCHALET.mouth,
  DECK = HW - 10.1, // (the cars' keel is 10 m under the wheel's arm: 11.3 under the cable's top)
  STONE = 5.0, // (the top of the stone storey, which is the floor of the cars' pit too)
  X = 12.4, // (half the width, to the outer face of the walls)
  Z0 = -13.2, // (the gable the line comes in by, its outer face)
  Z1 = 12.2, // (the back gable, its outer face)
  T = 0.4, // (the walls)
  EAVE = 15.2,
  RIDGE = 24.6,
  OV = 1.6, // (the roof over the side walls)
  OVG = 1.8, // (and over the gables)
  TH = 0.45, // (the roof's boards)
  R0 = 7.05, // (the deck's edge round the wheel: the cars pass 2 cm inside it, as at the old platform)
  R1 = 10.6,
  PX = 7.2, // (the portal's half width: the cars pass within 6.8 of the line)
  PTOP = 18.9, // (the portal's lintel, under it: the cable's top is at 17.7 at the sheaves and the grips' at 17.9; going out of the lower station, climbing, 18.3)
  ZC = (Z0 + Z1) / 2,
  ZL = Z1 - Z0,
  SLOPE = Math.atan2(RIDGE - EAVE, X);
// (the underside of the roof where it passes over x: on the walls' planes it is their tops)
const roofY = (x) => EAVE + (RIDGE - EAVE) * (1 - Math.abs(x) / X);

// a flat piece of wall cut to an outline in x, y, `t` thick, its middle at z
const piece = (pts, t) => {
  const sh = new Shape(pts.map(([x, y]) => new Vector2(x, y)));
  return new ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }).translate(0, 0, -t / 2);
};
// a slab cut to an outline in plan (x, z), from y = 0 down to -h (laid with a quarter turn about x)
const plan = (pts, h) => {
  const sh = new Shape(pts.map(([x, z]) => new Vector2(x, z)));
  return new ExtrudeGeometry(sh, { depth: h, bevelEnabled: false });
};
// the half ring round the +z side of the wheel, r0 to r1, from y0 to y1
const arc = (r0, r1, y0, y1, seg = 12) =>
  new LatheGeometry(
    [
      [r0, y0],
      [r0, y1],
      [r1, y1],
      [r1, y0],
      [r0, y0],
    ].map(([a, b]) => new Vector2(a, b)),
    seg,
    -Math.PI / 2,
    Math.PI,
  );

export function liftChalet(s, g, far, P, G, rod) {
  const Xi = X - T,
    Z0i = Z0 + T,
    Z1i = Z1 - T,
    halfDisc = (r, from, to, n = 12) => {
      const o = [];
      for (let i = 0; i <= n; i++) {
        const a = from + ((to - from) * i) / n;
        o.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      return o;
    };

  // ── THE STONE STOREY: the plinth, 25 cm proud, most of it in the ground (the upper station stands on a slope of a metre or
  //    two), and the storey over it, solid: its top is the floor of the cars' pit
  s.box(2 * X + 0.5, 3.4, ZL + 0.5, 0, -2.5, ZC, P.stone);
  s.box(2 * X, STONE - 0.9, ZL, 0, 0.9, ZC, P.stone);

  // ── THE HALL'S WALLS (the gables run the full width; the side walls stand between them, so no two faces lie in one plane)
  s.surf('wood');
  for (const k of [-1, 1]) s.box(T, EAVE - STONE, ZL - 2 * T, k * (X - T / 2), STONE, ZC, P.timber);
  // the back gable: the wall to the eaves and the triangle over it
  s.box(2 * X, EAVE - STONE, T, 0, STONE, Z1 - T / 2, P.timber);
  s.add(
    piece(
      [
        [-X, EAVE],
        [X, EAVE],
        [0, RIDGE],
      ],
      T,
    ),
    P.timber,
    0,
    0,
    Z1 - T / 2,
  );
  // the gable the line comes in by: under the portal only to the deck; either side of it to the roof; over it, the apex
  s.box(2 * PX, DECK - STONE, T, 0, STONE, Z0 + T / 2, P.timber);
  for (const k of [-1, 1])
    s.add(
      piece(
        [
          [PX, STONE],
          [X, STONE],
          [X, EAVE],
          [PX, roofY(PX)],
        ].map(([x, y]) => [k * x, y]),
        T,
      ),
      P.timber,
      0,
      0,
      Z0 + T / 2,
    );
  s.add(
    piece(
      [
        [-PX, PTOP],
        [PX, PTOP],
        [PX, roofY(PX)],
        [0, RIDGE],
        [-PX, roofY(PX)],
      ],
      T,
    ),
    P.timber,
    0,
    0,
    Z0 + T / 2,
  );
  // the corner posts, a hand's breadth proud, and a band at the floor of the hall and at the deck
  for (const x of [-1, 1]) for (const z of [Z0, Z1]) s.box(0.52, EAVE - STONE, 0.52, x * (X - 0.2), STONE, z + (z > 0 ? -0.2 : 0.2), P.dtimber);
  for (const y of [STONE - 0.05, DECK - 0.3]) {
    for (const k of [-1, 1]) s.box(0.12, 0.34, ZL - 0.4, k * (X + 0.04), y, ZC, P.dtimber);
    s.box(2 * X - 0.4, 0.34, 0.12, 0, y, Z1 + 0.04, P.dtimber);
    for (const k of [-1, 1]) s.box(X - PX - 0.4, 0.34, 0.12, (k * (X + PX)) / 2, y, Z0 - 0.04, P.dtimber);
  }
  s.surf(null);

  // ── THE ROOF: boards on purlins, snow on them
  {
    const sa = Math.sin(SLOPE),
      ca = Math.cos(SLOPE),
      Ls = (X + OV) / ca + 0.5,
      Zr = ZL + 2 * OVG;
    for (const k of [-1, 1]) {
      // (each slope's boards run 0.5 past the ridge, so the two meet over it without a notch)
      const xm = (k * (X + OV)) / 2 - k * 0.2 * ca,
        ym = roofY(xm);
      s.surf('wood');
      s.add(new BoxGeometry(Ls, TH, Zr), P.dtimber, xm + k * sa * (TH / 2), ym + ca * (TH / 2), ZC, 0, 0, -k * SLOPE);
      s.surf('snow');
      s.add(new BoxGeometry(Ls - 0.5, 0.5, Zr - 0.3), P.snow, xm + k * sa * (TH + 0.25), ym + ca * (TH + 0.25), ZC, 0, 0, -k * SLOPE);
      // the cornice: the snow rounded over the eave
      const xe = k * (X + OV - 0.15);
      s.add(new CylinderGeometry(0.5, 0.5, Zr - 0.3, 7, 1), P.snow, xe, roofY(xe) + (TH + 0.3) / ca - 0.25, ZC, Math.PI / 2, 0, 0, 1, 1, 0.75, P.shade);
      s.surf(null);
      // the bargeboards along the roof's edge at both gables
      if (!far)
        for (const z of [Z0 - OVG - 0.07, Z1 + OVG + 0.07])
          s.add(new BoxGeometry(Ls - 0.4, 0.62, 0.12), P.timber, xm + k * sa * 0.05, ym - ca * 0.05, z, 0, 0, -k * SLOPE);
    }
    s.surf('snow');
    s.add(new CylinderGeometry(0.8, 0.8, Zr - 0.2, 8, 1), P.snow, 0, RIDGE + (TH + 0.5) / ca - 0.3, ZC, Math.PI / 2, 0, 0, 1, 1, 0.6, P.shade);
    s.surf('wood');
    // the purlins, the ridge beam and the wall plates, out past both gables: the chalets' sign
    for (const x of [0, -4.2, 4.2, -8.4, 8.4]) s.box(0.38, 0.48, Zr - 0.3, x, roofY(x) - 0.47, ZC, P.dtimber);
    if (!far) {
      // brackets under the eaves, from the wall up to the boards
      for (const k of [-1, 1])
        for (const z of [Z0 + 0.6, -6.5, 0, 6.5, Z1 - 0.6]) rod(s, P.dtimber, [k * X, EAVE - 1.9, z], [k * (X + 1.25), roofY(X + 1.25) - 0.05, z], 0.22);
      // inside: collar ties over the cars (their grips pass at 17.9 within 5.8 of the line) and the posts' heads under them
      for (const z of [-9.5, -4.6, 4.6, 9.2]) s.box(12.7, 0.45, 0.3, 0, 19.4, z, P.dtimber);
    }
    s.surf(null);
    // the chimney astride the ridge (its foot in the boards on both slopes and over the ridge beam: nothing of it hangs
    // into the hall), its cap and the snow on it
    s.box(1.3, 3.0, 1.3, 0, RIDGE - 0.08, 6.5, P.stone);
    s.box(1.6, 0.22, 1.6, 0, RIDGE + 2.92, 6.5, P.dstone);
    s.surf('snow');
    s.box(1.5, 0.3, 1.5, 0, RIDGE + 3.14, 6.5, P.snow);
    s.surf(null);
  }

  // ── INSIDE: the deck, the pit, the wheel's mast, the frame that takes the cable in
  // the deck: a slab with the horseshoe of the cars' pit cut out of it, from the pit's floor up to the cars' floor; boarded
  s.surf('wood');
  s.add(
    plan([[-Xi, Z0i], [-R0, Z0i], ...halfDisc(R0, Math.PI, 0), [R0, Z0i], [Xi, Z0i], [Xi, Z1i], [-Xi, Z1i]], DECK - STONE),
    P.dtimber,
    0,
    DECK,
    0,
    Math.PI / 2,
    0,
    0,
  );
  // the pit's floor, a hand above the stone
  s.surf('concrete');
  s.add(plan([[-R0, Z0i], [R0, Z0i], ...halfDisc(R0, 0, Math.PI)], 0.1), P.stone, 0, STONE + 0.1, 0, Math.PI / 2, 0, 0);
  s.surf('paint');
  // the boarding edge, yellow, 4 cm proud, and the strip of warm light under its lip
  s.add(arc(R0, R0 + 0.35, DECK, DECK + 0.04), P.mustard);
  for (const k of [-1, 1]) s.box(0.35, 0.04, -Z0i, k * (R0 + 0.175), DECK, Z0i / 2, P.mustard);
  g.add(arc(R0 - 0.04, R0 + 0.02, DECK - 0.17, DECK - 0.07), G.warm);
  for (const k of [-1, 1]) g.add(new BoxGeometry(0.06, 0.1, -Z0i), G.warm, k * (R0 - 0.01), DECK - 0.12, Z0i / 2);
  s.surf('metal');
  // the wheel's mast, from the pit's floor to the arm the wheel stands on, and its head
  s.cyl(0.62, 0.72, HW - 0.3 - STONE - 0.1, 0, STONE + 0.1, 0, P.navy, 10);
  s.box(1.9, 0.3, 1.9, 0, HW - 0.3, 0, P.navy);
  // the frame at the portal: two posts, the beam across the line, the pins' lugs at the sheaves (the line's point at z -M)
  for (const k of [-1, 1]) s.box(0.42, HW - 0.8 - STONE - 0.1, 0.42, k * 1.4, STONE + 0.1, -M, P.navy);
  // (the beam ends inboard of the cable, at the trains' inner plates, and each train's pin comes in to one lug on its end:
  //  nothing of the frame outboard of the cable, where the cars' hangers pass)
  s.beam(9.3, 0.8, 0.7, 0, HW - 0.4, -M, P.steel);
  for (const k of [-1, 1]) s.box(0.1, 0.58, 0.4, k * 4.6, HW, -M, P.navy);
  s.surf(null);
  // lamps: hung over the deck on both sides, and on the side walls
  // (hung from the outer purlins over the deck, where people stand: 3.4 m and more outside the cable)
  for (const k of [-1, 1])
    for (const z of [-8, -1, 6]) {
      if (!far) rod(s, P.black, [k * 8.4, roofY(8.4) - 0.47, z], [k * 8.4, 16.9, z], 0.05);
      g.box(0.6, 0.28, 0.6, k * 8.4, 16.62, z, G.warm);
    }
  for (const k of [-1, 1]) for (const z of [-7.5, 0, 7.5]) g.box(0.16, 0.36, 0.5, k * (Xi - 0.08), 10.6, z, G.warm);

  // ── THE PORTAL the line comes in by: posts, a lintel, a lamp on each post, the station's name lit over it
  s.surf('wood');
  for (const k of [-1, 1]) s.box(0.55, PTOP - DECK + 0.6, 0.55, k * (PX + 0.12), DECK, Z0 + 0.12, P.dtimber);
  s.box(2 * PX + 1.0, 0.6, 0.55, 0, PTOP, Z0 + 0.12, P.dtimber);
  s.box(6.2, 1.5, 0.16, 0, 19.55, Z0 - 0.08, P.dtimber);
  s.surf(null);
  g.decal('stencil4', 5.2, 1.3, 0, 20.3, Z0 - 0.16, { n: [0, 0, -1], col: [3.2, 2.3, 1.1] });
  for (const k of [-1, 1]) g.box(0.26, 0.34, 0.26, k * (PX + 0.12), 15.2, Z0 - 0.25, G.warm);

  // ── WINDOWS: the glass and its frame a decal on the wall, the light behind it a glow decal; a sill with snow on it and a head,
  //    built proud of the wall; red shutters folded back, as on every chalet here
  const win = (n, u, y, w, h, shut = true, sill = true) => {
    // n: [nx, nz], the wall's outward normal; u: along the wall (x on a gable, z on a side)
    const [nx, nz] = n,
      d = nx ? Math.abs(X) : nz > 0 ? Z1 : -Z0,
      at = (o, off) => (nx ? [nx * (d + off), nz * 0, u + o] : [u + o, 0, nz * (d + off)]),
      [cx, , cz] = at(0, 0),
      N = [nx, 0, nz];
    s.decal('window', w, h, cx, y, cz, { n: N, col: P.dtimber });
    g.decal('windowlit', w, h, cx, y, cz, { n: N, col: G.warm, lift: 0.03 });
    const bx = (wu, hh, dd, o, yy, off, col) => {
      const [px, , pz] = at(o, off);
      s.box(nx ? dd : wu, hh, nx ? wu : dd, px, yy, pz, col);
    };
    if (!far) {
      if (sill) {
        bx(w + 0.36, 0.12, 0.34, 0, y - h / 2 - 0.12, 0.13, P.dtimber);
        s.surf('snow');
        bx(w + 0.26, 0.07, 0.26, 0, y - h / 2, 0.15, P.snow);
        s.surf(null);
      }
      bx(w + 0.24, 0.16, 0.18, 0, y + h / 2, 0.05, P.dtimber);
    }
    if (shut) {
      s.surf('wood');
      for (const k of [-1, 1]) {
        if (far) {
          // (the far one: the shutter's face alone, on the wall)
          const [px, , pz] = at(k * (w * 0.75 + 0.1), 0.05);
          s.add(new PlaneGeometry(w / 2 + 0.06, h + 0.1), P.red, px, y, pz, 0, Math.atan2(nx, nz), 0);
        } else bx(w / 2 + 0.06, h + 0.1, 0.1, k * (w * 0.75 + 0.1), y - h / 2 - 0.05, 0.03, P.red);
      }
      s.surf(null);
    }
  };
  // the stone storey: small windows, deep in the wall (the frame proud of it), shuttered
  for (const k of [-1, 1]) for (const z of [-9.5, -4.8, 4.8, 9.5]) win([k, 0], z, 2.9, 1.1, 1.3);
  for (const x of [-8.6, -4.6, 4.6, 8.6]) win([0, 1], x, 2.9, 1.1, 1.3);
  for (const x of [-9.8, -4.2, 4.2, 9.8]) win([0, -1], x, 2.9, 1.1, 1.3);
  // the hall: a row at the deck to look out of, a row of small ones over it, the gables' windows
  for (const k of [-1, 1])
    for (const z of [-6, -2, 2, 6, 10]) {
      win([k, 0], z, 8.4, 1.4, 2.0);
      win([k, 0], z, 12.4, 0.9, 1.1);
    }
  win([-1, 0], -10, 8.4, 1.4, 2.0);
  win([-1, 0], -10, 12.4, 0.9, 1.1);
  win([1, 0], -10, 12.4, 0.9, 1.1);
  for (const x of [-9.8, 9.8]) {
    win([0, -1], x, 8.4, 1.4, 2.0);
    win([0, -1], x, 12.4, 0.9, 1.1);
  }
  for (const x of [-8.6, -4.6, 4.6, 8.6]) win([0, 1], x, 12.4, 0.9, 1.1);
  for (const x of [-8.6, -3, 3, 8.6]) win([0, 1], x, 8.4, 1.4, 2.0, true, Math.abs(x) > 6);
  win([0, 1], 0, 18.4, 1.5, 1.9);
  win([0, -1], 0, 22.6, 0.9, 1.0, false);
  // and from inside the hall, the glass of the windows it looks out of (the walls are 40 cm: the inner face is another face)
  if (!far) {
    for (const k of [-1, 1]) for (const z of [-6, -2, 2, 6, 10]) s.decal('window', 1.4, 2.0, k * Xi, 8.4, z, { n: [-k, 0, 0], col: P.dtimber });
    for (const x of [-9.8, 9.8]) s.decal('window', 1.4, 2.0, x, 8.4, Z0i, { n: [0, 0, 1], col: P.dtimber });
    for (const x of [-8.6, -3, 3, 8.6]) s.decal('window', 1.4, 2.0, x, 8.4, Z1i, { n: [0, 0, -1], col: P.dtimber });
  }

  // ── THE BACK: the balcony at the hall's floor across the gable, and the front door under it up two steps
  {
    const bw = 11,
      bd = 1.6,
      zb = Z1 + bd / 2;
    s.surf('wood');
    s.box(bw, 0.22, bd, 0, DECK - 0.22, zb, P.timber);
    s.surf('snow');
    s.box(bw - 0.2, 0.08, bd - 0.25, 0, DECK, zb - 0.05, P.snow);
    s.surf('wood');
    if (!far) {
      for (const x of [-4.5, -1.5, 1.5, 4.5]) rod(s, P.dtimber, [x, DECK - 2.0, Z1 + 0.02], [x, DECK - 0.22, Z1 + bd - 0.2], 0.2);
      s.box(bw, 0.12, 0.12, 0, DECK + 1.0, Z1 + bd - 0.06, P.dtimber);
      s.box(bw, 0.08, 0.08, 0, DECK + 0.5, Z1 + bd - 0.06, P.dtimber);
      for (let i = 0; i <= 10; i++) s.box(0.1, 1.0, 0.1, -bw / 2 + 0.05 + (i * (bw - 0.1)) / 10, DECK, Z1 + bd - 0.06, P.dtimber);
      for (const k of [-1, 1]) s.box(0.12, 0.12, bd, k * (bw / 2 - 0.06), DECK + 1.0, zb, P.dtimber);
      // a door out onto it from the hall
      s.box(1.3, 2.3, 0.1, 0, DECK, Z1 + 0.03, P.red);
    }
    s.surf(null);
    // the front door under the balcony: stone surround, red door, two steps, a lamp
    s.box(1.8, 2.6, 0.12, 0, 0.9, Z1 + 0.03, P.red);
    s.box(2.5, 0.4, 0.3, 0, 3.5, Z1 + 0.12, P.dstone);
    for (const k of [-1, 1]) s.box(0.36, 2.6, 0.26, k * 1.08, 0.9, Z1 + 0.1, P.dstone);
    s.box(3.2, 1.2, 1.0, 0, -0.3, Z1 + 0.75, P.stone);
    s.box(3.2, 0.75, 0.8, 0, -0.3, Z1 + 1.65, P.stone);
    g.box(0.24, 0.32, 0.24, 1.6, 3.0, Z1 + 0.14, G.warm);
  }

  // ── THE STAIR DOWN from the deck, outside the +x wall: a door onto a landing under a hood, two flights with a landing
  //    between, on posts; treads, stringers, a hand rail on the open side
  {
    const SX0 = X + 0.3,
      SX1 = X + 1.95,
      xc = (SX0 + SX1) / 2,
      xo = SX1 - 0.1,
      zA = -10.5,
      zB = -7.4,
      run = 4.6,
      mid = DECK / 2,
      zC = zB + run,
      zD = zC + 1.4,
      zE = zD + run,
      NS = 17;
    s.surf('wood');
    // the door from the deck and its frame
    s.box(0.12, 2.3, 1.3, X + 0.02, DECK, (zA + zB) / 2, P.red);
    s.box(0.18, 0.16, 1.6, X + 0.05, DECK + 2.3, (zA + zB) / 2, P.dtimber);
    // the landings
    s.box(SX1 - X, 0.24, zB - zA, (X + SX1) / 2, DECK - 0.24, (zA + zB) / 2, P.timber);
    s.box(SX1 - X, 0.24, zD - zC, (X + SX1) / 2, mid - 0.24, (zC + zD) / 2, P.timber);
    // the posts: the top landing's go on up to carry its hood
    for (const z of [zA + 0.1, zB - 0.1]) s.box(0.22, DECK + 3.45, 0.22, xo, -0.4, z, P.dtimber);
    for (const z of [zC + 0.1, zD - 0.1]) s.box(0.22, mid + 1.45, 0.22, xo, -0.4, z, P.dtimber);
    s.box(0.24, 1.5, 0.24, xo, -0.4, zE - 0.1, P.dtimber);
    // the flights
    for (const [za, ya] of [
      [zB, DECK],
      [zD, mid],
    ]) {
      const r = mid / NS,
        dz = run / NS;
      if (!far) for (let i = 1; i < NS; i++) s.box(SX1 - SX0 - 0.1, 0.06, dz + 0.04, xc, ya - i * r - 0.06, za + (i - 0.5) * dz, P.timber);
      else s.add(new BoxGeometry(SX1 - SX0, 0.1, Math.hypot(run, mid)), P.timber, xc, ya - mid / 2, za + run / 2, Math.atan2(mid, run), 0, 0);
      for (const x of [SX0 + 0.07, SX1 - 0.07]) rod(s, P.dtimber, [x, ya - 0.2, za], [x, ya - mid - 0.2, za + run], 0.16);
      if (!far) {
        rod(s, P.dtimber, [xo, ya + 1.0, za], [xo, ya - mid + 1.0, za + run], 0.1);
        rod(s, P.dtimber, [xo, ya + 0.5, za], [xo, ya - mid + 0.5, za + run], 0.07);
      }
    }
    if (!far) {
      // the rails round the landings' open sides
      for (const [z0, z1, y] of [
        [zA, zB, DECK],
        [zC, zD, mid],
      ]) {
        s.box(0.1, 0.1, z1 - z0, xo, y + 0.95, (z0 + z1) / 2, P.dtimber);
        s.box(0.07, 0.07, z1 - z0, xo, y + 0.5, (z0 + z1) / 2, P.dtimber);
      }
      s.box(SX1 - X, 0.1, 0.1, (X + SX1) / 2, DECK + 0.95, zA + 0.05, P.dtimber);
    }
    // the hood over the top landing and the door, snow on it
    const hl = Math.hypot(SX1 + 0.4 - X, 0.8),
      ha = Math.atan2(0.8, SX1 + 0.4 - X);
    s.add(new BoxGeometry(hl, 0.16, zB - zA + 0.8), P.dtimber, (X + SX1 + 0.4) / 2, DECK + 3.0, (zA + zB) / 2, 0, 0, -ha);
    s.surf('snow');
    s.add(new BoxGeometry(hl - 0.15, 0.22, zB - zA + 0.6), P.snow, (X + SX1 + 0.4) / 2 - 0.03, DECK + 3.18, (zA + zB) / 2, 0, 0, -ha);
    s.surf(null);
    g.box(0.24, 0.3, 0.24, X + 0.14, DECK + 2.45, zA + 0.4, G.warm);
    s.surf('concrete');
    s.box(2.1, 0.35, 1.4, xc, -0.25, zE + 0.5, P.stone); // (the pad at the foot)
    s.surf(null);
  }

  // ── the snow drifted against the walls and round the plinth
  s.surf('snow');
  // (half buried, banked against the wall up to the plinth's top: a mound, not a disc lying on the snow)
  for (const [x, z, sx, sz] of [
    [-X - 0.2, -4, 0.9, 2.4],
    [-X - 0.2, 7.5, 0.8, 1.8],
    [X + 0.2, 8.5, 0.8, 1.6],
    [-7, Z0 - 0.2, 2.0, 0.8],
    [8.5, Z1 + 0.2, 1.6, 0.8],
  ])
    s.ball(1.8, x, -0.35, z, P.snow, sx, 0.72, sz, 8, P.shade);
  s.surf(null);
}
