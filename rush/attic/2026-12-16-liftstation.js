// SHELVED 16 December 2026 (helper f1-frost): the chairlift's old end stations, `liftstation` and `liftframe`, from
// scenery/Frostbite.js. Each end of the line was a horseshoe platform 20 m up on steel stilts round the end tower, with a
// stair tower down; the owner, 14 December: "chairlift to nothing, add a nice chalet that it connect to / that line terminates in".
// Replaced by props/liftchalet.js. Kept here as it stood, not runnable on its own (it used Frostbite.js's P, G and rod).
  // A STATION OF THE LIFT, round each end tower. (The cars went round the bull wheel twenty metres up with nowhere to get on or
  // off: the top tower stood in the snow right behind a chalet.) Origin: the end tower's foot; the line runs away along -z, the
  // cars come round the wheel on the +z side, their doors outward. A platform at the cars' floor (the keel is 20.4 over the foot)
  // all round the outside of the cars' path: a half ring round the far side of the wheel and a straight deck along each side of
  // the line, on a ring girder and steel columns braced down to footings; a yellow boarding edge with an amber light strip under
  // its lip; a rail round the outside; a canopy on posts over the deck with snow on it and a warm strip of light under its inner
  // edge; a booth for the attendant with lit windows; and a stair tower down to the snow on the +x side, flights turning at
  // landings, inside a braced frame. (The cars' rocking dies away as they come in: see the mover.)
  const ST = { r0: 7.05, r1: 10.6, top: 20.3, slab: 0.42, z1: -12, roof: 24.3, rr: 11.1 };
  const stationArc = (s, r0, r1, y0, y1, col, seg = 14) =>
    s.add(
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
      ),
      col,
    );
  // (in two props: `liftstation`, the deck, canopy and booth, which cast shadows; `liftframe`, the columns, the bracing, the rails
  //  and the stair tower, a great many thin members, which do not: their shadows cost more than everything else on the lift)
  function liftStation(s, g, part) {
    const { r0, r1, top, slab, z1, roof, rr } = ST,
      yb = top - slab,
      far = false,
      S0 = s,
      G0 = g,
      sink = new Geo(),
      pick = (p) => (p === part ? [S0, G0] : [sink, sink]);
    [s, g] = pick('deck');
    // the deck: the half ring and the two straight runs (each 5 cm into the ring, so no seam opens at z 0)
    s.surf('metal');
    stationArc(s, r0, r1, yb, top, P.dstone, 10);
    for (const k of [-1, 1]) s.box(r1 - r0, slab, -z1 + 0.05, (k * (r0 + r1)) / 2, yb, z1 / 2 + 0.025, P.dstone);
    // the girders under it: one under each edge, deeper at the outside
    stationArc(s, r1 - 0.45, r1, yb - 0.75, yb, P.navy, 10);
    if (!far) stationArc(s, r0, r0 + 0.3, yb - 0.45, yb, P.navy, 10);
    for (const k of [-1, 1]) {
      s.box(0.45, 0.75, -z1, k * (r1 - 0.225), yb - 0.75, z1 / 2, P.navy);
      if (!far) s.box(0.3, 0.45, -z1, k * (r0 + 0.15), yb - 0.45, z1 / 2, P.navy);
    }
    [s, g] = pick('frame');
    // the columns: round the ring at the girder, and two along each straight run; each on a footing, braced to the next
    const cols = [];
    for (let i = 0; i <= 4; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 4;
      cols.push([Math.sin(a) * (r1 - 0.25), Math.cos(a) * (r1 - 0.25)]);
    }
    for (const k of [-1, 1]) for (const z of [-5.5, z1 + 0.4]) cols.push([k * (r1 - 0.25), z]);
    for (const [x, z] of cols) {
      s.cyl(0.26, 0.3, yb - 0.75 + 2.5, x, -2.5, z, P.steel, far ? 6 : 8);
      if (!far) {
        s.cyl(0.42, 0.42, 0.3, x, yb - 1.05, z, P.navy, 8); // (the cap plate under the girder)
        s.cyl(0.4, 0.44, 0.5, x, 0.35, z, P.navy, 8); // (the base flange)
      }
      s.surf('concrete');
      s.box(1.5, 1.6, 1.5, x, -1.2, z, P.stone); // (the footing, most of it in the ground)
      s.surf('metal');
    }
    [s, g] = pick('frame');
    // bracing: an X between each pair of neighbouring columns round the ring, in two tiers, and a ring of struts at mid height
    const ring = cols.slice(0, 5);
    if (!far)
      for (let i = 0; i + 1 < ring.length; i++) {
        const [ax, az] = ring[i],
          [bx, bz] = ring[i + 1];
        for (const [y0, y1] of [
          [1.2, 9.8],
          [10.2, 18.6],
        ]) {
          rod(s, P.navy, [ax, y0, az], [bx, y1, bz], 0.14);
          rod(s, P.navy, [ax, y1, az], [bx, y0, bz], 0.14);
        }
        rod(s, P.steel, [ax, 10, az], [bx, 10, bz], 0.2);
      }
    for (const k of [-1, 1]) {
      const x = k * (r1 - 0.25);
      if (!far)
        for (const [y0, y1] of [
          [1.2, 9.8],
          [10.2, 18.6],
        ]) {
          rod(s, P.navy, [x, y0, -5.5], [x, y1, z1 + 0.4], 0.14);
          rod(s, P.navy, [x, y1, -5.5], [x, y0, z1 + 0.4], 0.14);
        }
      rod(s, P.steel, [x, 10, -5.5], [x, 10, z1 + 0.4], 0.2);
    }
    [s, g] = pick('deck');
    // the boarding edge: a yellow nosing standing 4 cm proud along the inner edge, and under its lip a strip of amber light
    s.surf('paint');
    stationArc(s, r0, r0 + 0.35, top, top + 0.04, P.mustard, 10);
    for (const k of [-1, 1]) s.box(0.35, 0.04, -z1 + 0.05, k * (r0 + 0.175), top, z1 / 2 + 0.025, P.mustard);
    s.surf('metal');
    {
      stationArc(g, r0 - 0.04, r0 + 0.02, top - 0.17, top - 0.07, G.warm, 10);
      for (const k of [-1, 1]) g.add(new BoxGeometry(0.06, 0.1, -z1), G.warm, k * (r0 - 0.01), top - 0.12, z1 / 2);
    }
    [s, g] = pick('frame');
    // the rail round the outside: posts, a top rail and a mid rail, the arcs as part tori; open where the stair lands (+x, z -7.1 .. -5.3)
    const railR = r1 - 0.12;
    s.surf('metal');
    for (const y of [1.05, 0.55]) {
      s.add(new TorusGeometry(railR, y > 1 ? 0.045 : 0.03, 4, far ? 10 : 14, Math.PI), P.steel, 0, top + y, 0, Math.PI / 2, 0, 0);
      s.box(0.09, 0.09, -z1, -railR, top + y - 0.045, z1 / 2, P.steel);
      for (const [za, zb] of [
        [z1, -7.15],
        [-5.25, 0],
      ])
        s.box(0.09, 0.09, zb - za, railR, top + y - 0.045, (za + zb) / 2, P.steel);
    }
    if (!far) {
      for (let i = 0; i <= 8; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 8;
        s.box(0.07, 1.08, 0.07, Math.sin(a) * railR, top, Math.cos(a) * railR, P.steel);
      }
      for (const k of [-1, 1]) for (const z of [-2.5, -5.2, -7.1, -9.6, z1 + 0.05]) s.box(0.07, 1.08, 0.07, k * railR, top, z, P.steel);
      // (the end of the straight runs, at the line's side: a rail across, so nobody walks off the end)
      for (const k of [-1, 1]) s.box(r1 - r0 - 0.4, 0.09, 0.09, (k * (r0 + r1)) / 2 + k * 0.2, top + 1.0, z1 + 0.05, P.steel);
    }
    [s, g] = pick('deck');
    // the canopy: posts up from the rail line, a roof of panels over the deck, snow on it, a warm strip along its inner edge
    const pr = r1 - 0.35;
    const posts = [];
    for (let i = 0; i <= 4; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 4;
      posts.push([Math.sin(a) * pr, Math.cos(a) * pr]);
    }
    for (const k of [-1, 1]) for (const z of [-4.2, -8.0, z1 + 0.3]) posts.push([k * pr, z]);
    for (const [x, z] of posts) s.cyl(0.13, 0.13, roof - top, x, top, z, P.navy, far ? 5 : 7);
    stationArc(s, r0 - 0.05, rr, roof, roof + 0.3, P.navy, 10);
    for (const k of [-1, 1]) s.box(rr - r0 + 0.05, 0.3, -z1 + 0.05, (k * (r0 - 0.05 + rr)) / 2, roof, z1 / 2 + 0.025, P.navy);
    if (!far) {
      // (the roof's ribs, under it, over each post)
      for (const [x, z] of posts.slice(0, 5)) {
        const a = Math.atan2(x, z),
          L = rr - r0;
        s.add(new BoxGeometry(0.16, 0.26, L), P.steel, Math.sin(a) * (r0 + L / 2), roof - 0.13, Math.cos(a) * (r0 + L / 2), 0, a, 0);
      }
      for (const k of [-1, 1]) for (const z of [-4.2, -8.0, z1 + 0.3]) s.box(rr - r0, 0.26, 0.16, (k * (r0 + rr)) / 2, roof - 0.26, z, P.steel);
    }
    s.surf('snow');
    stationArc(s, r0 + 0.1, rr - 0.1, roof + 0.3, roof + 0.52, P.snow, 10);
    for (const k of [-1, 1]) s.box(rr - r0 - 0.2, 0.22, -z1 - 0.15, (k * (r0 + rr)) / 2, roof + 0.3, z1 / 2 + 0.1, P.snow);
    s.surf('metal');
    {
      stationArc(g, r0 + 0.05, r0 + 0.2, roof - 0.06, roof, G.warm, 10);
      for (const k of [-1, 1]) g.add(new BoxGeometry(0.08, 0.06, -z1), G.warm, k * (r0 + 0.12), roof - 0.04, z1 / 2);
    }
    [s, g] = pick('deck');
    // the attendant's booth, on the -x run at the line's end: walls, a roof with snow on it, lit windows in proud frames, a door
    {
      const bx = -(r0 + r1) / 2 - 0.15,
        bz = z1 + 2.1,
        W = 2.6,
        D = 3.2,
        H = 2.5;
      s.surf('plaster');
      s.box(W, H, D, bx, top, bz, P.red);
      s.surf('metal');
      s.box(W + 0.3, 0.18, D + 0.3, bx, top + H, bz, P.navy);
      s.surf('snow');
      s.box(W + 0.1, 0.16, D + 0.1, bx, top + H + 0.18, bz, P.snow);
      s.surf('metal');
      // (windows on the three sides that look at the cars: frames 5 cm proud, the lit glass 3 cm proud inside them)
      for (const [nx, nz, w] of [[1, 0, 2.2]]) {
        const cx = bx + nx * (W / 2),
          cz = bz + nz * (D / 2),
          wx = nz ? w : 0.05,
          wz = nx ? w : 0.05;
        s.box(wx + 0.16 * nz + 0.1 * nx, 0.1, wz + 0.16 * nx + 0.1 * nz, cx + nx * 0.05, top + 1.0, cz + nz * 0.05, P.navy);
        s.box(wx + 0.16 * nz + 0.1 * nx, 0.1, wz + 0.16 * nx + 0.1 * nz, cx + nx * 0.05, top + 2.0, cz + nz * 0.05, P.navy);
        g.add(new BoxGeometry(nz ? w : 0.04, 0.9, nx ? w : 0.04), G.warm, cx + nx * 0.03, top + 1.55, cz + nz * 0.03);
        if (!far) s.add(new BoxGeometry(nz ? 0.08 : 0.1, 0.9, nx ? 0.08 : 0.1), P.navy, cx + nx * 0.05, top + 1.55, cz + nz * 0.05); // (the mullion)
      }
      // (the door, on the end towards the wheel, stood proud of the wall, a lamp over it)
      if (!far) {
        s.box(1.0, 2.1, 0.08, bx - 0.4, top, bz + D / 2 + 0.04, P.navy);
        s.box(0.12, 0.06, 0.06, bx - 0.1, top + 1.0, bz + D / 2 + 0.1, P.steel);
        g.add(new BoxGeometry(0.3, 0.12, 0.12), G.warm, bx - 0.4, top + 2.3, bz + D / 2 + 0.08);
      }
    }
    [s, g] = pick('frame');
    // THE STAIR TOWER: down to the snow on the +x side, x 10.6 .. 14.8, z -12.4 .. -5.3: seven flights of fourteen steps, turning
    // at a landing at each end, in a frame of four corner posts braced on its outer faces
    const X0 = r1,
      X1 = 14.8,
      ZA = -11.05,
      ZB = -7.15,
      ZL0 = -12.45,
      ZL1 = -5.3,
      NF = 7,
      R = top / NF,
      NS = 14,
      xm = (X0 + X1) / 2;
    s.surf('metal');
    for (const [x, z] of [
      [X0 + 0.12, ZL0 + 0.12],
      [X1 - 0.12, ZL0 + 0.12],
      [X0 + 0.12, ZL1 - 0.12],
      [X1 - 0.12, ZL1 - 0.12],
    ]) {
      s.box(0.24, top + 1.1 + 2.5, 0.24, x, -2.5, z, P.navy);
      s.surf('concrete');
      s.box(1.0, 1.4, 1.0, x, -1.1, z, P.stone);
      s.surf('metal');
    }
    s.surf('concrete');
    s.box(X1 - X0 + 1.2, 0.8, 2.6, xm, -0.65, ZL0 + 0.65, P.stone); // (the pad at the foot)
    s.surf('metal');
    for (let i = 0; i < NF; i++) {
      const y0 = i * R,
        up = i % 2 === 0, // (even flights climb +z on the deck side, odd ones come back -z on the outer side)
        xa = up ? X0 + 0.2 : xm + 0.1,
        xb = up ? xm - 0.1 : X1 - 0.2,
        za = up ? ZA : ZB,
        zb = up ? ZB : ZA,
        run = zb - za;
      // the landing it arrives at (the last is the deck's own level and meets the deck at x 10.6)
      const zl = up ? [ZB, ZL1] : [ZL0, ZA];
      s.box(X1 - X0, 0.18, zl[1] - zl[0], xm, y0 + R - 0.18, (zl[0] + zl[1]) / 2, P.dstone);
      if (!far) s.box(X1 - X0, 0.2, 0.12, xm, y0 + R - 0.38, up ? zl[1] - 0.06 : zl[0] + 0.06, P.navy);
      // the stringers, one each side of the flight
      for (const x of [xa + 0.06, xb - 0.06]) rod(s, P.navy, [x, y0 - 0.05, za], [x, y0 + R - 0.15, zb], far ? 0.1 : 0.12);
      // the treads
      if (!far)
        for (let k = 1; k < NS; k++) {
          const t = k / NS;
          s.box(xb - xa - 0.24, 0.05, Math.abs(run) / NS + 0.03, (xa + xb) / 2, y0 + R * t - 0.05, za + run * (t - 0.5 / NS), P.dstone);
        }
      else rod(s, P.dstone, [(xa + xb) / 2, y0 - 0.1, za], [(xa + xb) / 2, y0 + R - 0.2, zb], 0.1);
      // the hand rail on the open side of the flight, on two posts
      if (!far) {
        const xr = up ? xb - 0.06 : xa + 0.06; // (on the side of the well between the flights)
        rod(s, P.steel, [xr, y0 + 1.0, za + run * 0.08], [xr, y0 + R + 0.95, zb], 0.05);
        for (const t of [0.15, 0.85]) s.box(0.05, 0.95, 0.05, xr, y0 + R * t, za + run * t, P.steel);
      }
      // the frame's bracing on its outer face (x 14.8) and its two ends, a storey a flight
      if (!far) {
        rod(s, P.navy, [X1 - 0.12, y0 + 0.2, ZL0 + 0.12], [X1 - 0.12, y0 + R - 0.2, ZL1 - 0.12], 0.1);
        rod(s, P.navy, [X1 - 0.12, y0 + R - 0.2, ZL0 + 0.12], [X1 - 0.12, y0 + 0.2, ZL1 - 0.12], 0.1);
        rod(s, P.navy, [X0 + 0.12, y0 + 0.2, ZL0 + 0.12], [X0 + 0.12, y0 + R - 0.2, ZL1 - 0.12], 0.1);
        rod(s, P.navy, [X0 + 0.12, y0 + R - 0.2, ZL0 + 0.12], [X0 + 0.12, y0 + 0.2, ZL1 - 0.12], 0.1);
        for (const z of [ZL0 + 0.12, ZL1 - 0.12])
          rod(s, P.navy, [X0 + 0.12, i % 2 ? y0 + 0.2 : y0 + R - 0.2, z], [X1 - 0.12, i % 2 ? y0 + R - 0.2 : y0 + 0.2, z], 0.1);
      }
    }
    // a guard rail round the top landing's outer sides and a lamp on the stair's corner post
    s.box(0.07, 0.07, ZL1 - ZB, X1 - 0.12, top + 1.0, (ZB + ZL1) / 2, P.steel);
    s.box(X1 - X0, 0.07, 0.07, xm, top + 1.0, ZL1 - 0.12, P.steel);
    s.surf(null);
    [s, g] = pick('deck'); // (the lamp with the other lights, so the frame has no lit part and no draw of its own for one)
    g.box(0.24, 0.3, 0.24, X1 - 0.12, top + 1.4, ZL1 - 0.12, G.warm);
  }
  def('liftstation', (s, g) => liftStation(s, g, 'deck'), { cast: true, lod: false });
  def('liftframe', (s, g) => liftStation(s, g, 'frame'), { lod: false });
