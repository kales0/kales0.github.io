// OBSIDIAN DEEPS — the Frontier Cup's circuit on Kessra. Off the mesa and down into the slot canyon where the town hides from
// the sun, and then the canyon itself for most of the lap: it bends the whole way, it splits in three and comes back
// together over a lake of fire, it opens out where the market is, and the only way out of it is up.
import { TrackBuilder, buildClosed, FLAG } from '../TrackBuilder.js';
import { W, NARROW, dress } from './kit.js';
import { smoothstep } from '../../core/math.js';
import { G_AIR } from '../constants.js';

// What the game needs to know about this circuit, all of it here: delete this file and the circuit is gone, copy it under a
// new name and there is another. `world` names the scenery and sky it is dressed in (a file in world/scenery, by its name in lower case); `theme` is anything
// this circuit changes or adds to that world. Bump `rev` when the road changes enough that old lap records mean nothing.
export const meta = {
  name: 'Obsidian Deeps',
  place: 'Kessra',
  blurb: 'Off the mesa and down into the cool of the canyon, where the town is.',
  laps: 2,
  colors: ['#b26bff', '#ffb347'],
  world: 'deeps',
  rev: 3,
  theme: {
    gapClear: true,
    farRoad: 1500,
    // SMOKE IN THE AIR (the owner: "could we add some smokey fog at the far distance, just subtle kinda not solid .. I don't need to
    // see perfectly clear to the end of this stretch and it would help make some of the distance popin less obvious"). A
    // tenth of a thing's colour is gone at 600 m, a quarter at a kilometre, half at a kilometre and a half: never a wall.
    haze: { color: [0.36, 0.17, 0.26], density: 0.00055 },
    extras: {
      kit: 'deeps',
      show: 'deeps',
      noSpouts: true,
      pier: { shaft: 'viapier', head: 'viahead' },
      noGap: ['The Cauldron', 'High Road Leap', 'The Great Wheel', 'The Blowhole'],
    },
  },
};

// THE BAZAAR. The canyon opens out to a hundred and sixty metres and the market fills it wall to wall. It is laid out by its
// STREETS, not by its buildings: six of them, each a line that wanders (`STREETS`: where its middle is, metres across the road, at
// places along it), and everything that is not street is built on. So the streets bend, fork and run together the way streets do,
// no two blocks are the same shape, and there is no straight way through at street level at all.
// The one straight line is over the top. One terrace runs dead straight down the market (`roofLat`), its roof is a road (the
// Rooftops, a route), and the way on to it is its own end: the last house of it is a lean-to whose roof comes down to the street.
// Where a street crosses under it the terrace stops and the roof goes over on an arch; where other houses stand against it they
// stand higher than it and are its walls; where a street runs along it there is nothing at its edge but the drop.
// Everything is in the road's own coordinates (metres along from where the road is widest, metres across from its middle). The
// walls a car is stopped by and the buildings the scenery draws are both made from `chains`: what is drawn is what is hit.
const ease = (P) => (s) => {
  if (s <= P[0][0]) return P[0][1];
  for (let i = 1; i < P.length; i++)
    if (s <= P[i][0]) {
      const t = (s - P[i - 1][0]) / (P[i][0] - P[i - 1][0]);
      return P[i - 1][1] + ((P[i][1] - P[i - 1][1]) * (1 - Math.cos(Math.PI * t))) / 2;
    }
  return P[P.length - 1][1];
};
export const BAZAAR = (() => {
  const Z = {
    hw: 80, // half the width of the canyon floor through the market
    len: 760, // how far the full width runs
    taper: 160, // widening in, and narrowing out
    deck: 6.6, // the roofs are this far above the street
    roofHw: 4.3, // half the width of the roof walk
    roofLat: -30, // where the straight terrace stands across the road: well to the left of the line cars come in on
    ramp: [78, 100], // the way up: from, to (metres along). Twenty-two metres to climb 6.6: a roof's pitch, not a road's
    roofEnd: 690, // the roofs stop here…
    down: 30, // …and the last roof goes back down to the street (a car at speed leaves the top of it and flies)
    street: 8.5, // half the width of a street
    step: 4, // the chains are sampled this often
    // WHERE THE HAULIERS PARK (the owner, of the two empty corners of the square before the first buildings: "wanna park some
    // alien trucks and things in these spaces"): two strips against the kerbs, from 74 m before the market to 12 m before
    // it, twenty metres deep. Each is a wall as far as a car is concerned (it cannot be driven through); the scenery stands
    // the trucks on it (scenery/Deeps.js `_marketFloor`, WHAT IS PARKED AT THE DOOR).
    // ONE SMALL SHOP IN THE ROAD (the owner, marking the place: "can you add 1 small shop here .. so it obscures the view of roof
    // a little"; and of the first one, a red box with a dome forty metres along and beside the line to the ramp: "it is in the
    // wrong spot .. and looks nothing like the other buildings in the market"). WHERE HE MARKED: a fifth of the way from the nose
    // of the middle terrace to the foot of the ramp, in the middle of the wide road, which is between a car coming in and the
    // ramp. And it is A BUILDING OF THE MARKET now: a chain like every other (below), eight metres of wall with a drum at each
    // end, so it has the same skin, fronts, pilasters, cornice, doors and roof as its neighbours, and is a wall to a car as
    // they are. The line straight on to the ramp passes a car's width and a half to its left; the street to its right is
    // seven metres clear.
    kiosk: { s0: 12, s1: 20, a: -24.5, r: 2.9 },
    lots: [
      { s0: -74, s1: -12, a: -58, r: 10 },
      { s0: -74, s1: -12, a: 58, r: 10 },
    ],
  };
  // beside the terrace: a street whose edge is the terrace's wall
  const L = Z.roofLat - Z.roofHw - Z.street - 0.2,
    R = Z.roofLat + Z.roofHw + Z.street + 0.2;
  // (every change of line is long enough for its width that nothing is tighter than a 130 m radius: 2·L²/(π²·D))
  const STREETS = {
    // left of the terrace, along it; under it to the right; along it again; out
    A: [
      -150,
      900,
      [
        [-150, -4],
        [70, L],
        [230, L],
        [390, -4],
        [540, R],
        [640, R],
        [900, -5],
      ],
    ],
    // right of the terrace, along it; away to the right and back; out down the middle
    B: [
      -150,
      900,
      [
        [-150, 0],
        [70, R],
        [230, R],
        [400, 24],
        [560, 0],
        [900, 0],
      ],
    ],
    // the far right, wandering
    C: [
      -150,
      900,
      [
        [-150, 4],
        [120, 50],
        [300, 62],
        [480, 44],
        [640, 56],
        [900, 6],
      ],
    ],
    // between B and C, and into B
    D: [
      -150,
      400,
      [
        [-150, 2],
        [120, 18],
        [260, 30],
        [400, 24],
      ],
    ],
    // out of C, down the middle of the last block
    E: [
      440,
      900,
      [
        [440, 46],
        [600, 26],
        [900, 4],
      ],
    ],
    // out of A where A goes under: the far left, back to the terrace, under it in its turn, out
    F: [
      230,
      900,
      [
        [230, L],
        [400, -62],
        [540, L],
        [700, -4],
        [900, -3],
      ],
    ],
  };
  Z.streets = Object.fromEntries(Object.entries(STREETS).map(([k, [a, b, P]]) => [k, { from: a, to: b, at: ease(P) }]));
  const band = [Z.roofLat - Z.roofHw, Z.roofLat + Z.roofHw];
  /** Is (s, lat) street? */
  Z.free = (s, lat) => {
    if (Math.abs(lat) > Z.hw) return false;
    if (s > Z.kiosk.s0 - Z.kiosk.r && s < Z.kiosk.s1 + Z.kiosk.r && Math.abs(lat - Z.kiosk.a) < Z.kiosk.r) return false; // (the shop in the road)
    for (const k in Z.streets) {
      const q = Z.streets[k];
      if (s >= q.from && s <= q.to && Math.abs(lat - q.at(s)) < Z.street) return true;
    }
    // the way on to the ramp, and off the far one: nothing stands in front of them
    if ((s < Z.ramp[1] || s > Z.roofEnd) && lat > band[0] - 0.9 && lat < band[1] + 0.9) return true;
    return false;
  };
  // What is built on, at each place along: the stretches across the road that are not street. The terrace's own strip is cut out of
  // whatever it stands in, so that it is a building of its own (lower, and with a roof to drive on) and its neighbours are others.
  const rows = [];
  for (let s = 0; s <= Z.len; s += Z.step) {
    const iv = [];
    let lo = null;
    for (let lat = -Z.hw; lat <= Z.hw + 0.01; lat += 0.5) {
      const built = !Z.free(s, lat) && lat < Z.hw;
      if (built && lo === null) lo = lat;
      if (!built && lo !== null) {
        iv.push([lo, lat - 0.5]);
        lo = null;
      }
    }
    const out = [];
    for (const [a, b] of iv) {
      if (s >= Z.ramp[1] && s <= Z.roofEnd && a < band[1] && b > band[0]) {
        // (seven metres at the least: a strip of building three metres thick where a street closes on the terrace was a blade of
        //  wall standing in the mouth of the way under the roofs. The owner: "if you take left path through market (not roof)
        //  there is geometry blocking the exit at end".)
        if (band[0] - a >= 7) out.push([a, band[0], 'side']);
        out.push([Math.max(a, band[0]), Math.min(b, band[1]), 'roof']);
        if (b - band[1] >= 7) out.push([band[1], b, 'side']);
      } else if (b - a >= 5) out.push([a, b, 'block']);
    }
    rows.push(out);
  }
  // …joined up along the road into chains: a chain runs for as long as its stretch goes on being the same stretch
  const chains = [],
    live = [];
  rows.forEach((row, k) => {
    const s = k * Z.step,
      used = new Set();
    for (const [a, b, kind] of row) {
      const hit = live.filter((c) => !used.has(c) && c.kind === kind && c.hi > a + 0.5 && c.lo < b - 0.5);
      let c = hit.length === 1 && row.filter(([a2, b2, k2]) => k2 === kind && hit[0].hi > a2 + 0.5 && hit[0].lo < b2 - 0.5).length === 1 ? hit[0] : null;
      if (!c) {
        c = { kind, s0: s, a: [], r: [] };
        chains.push(c);
        live.push(c);
      }
      used.add(c);
      c.lo = a;
      c.hi = b;
      c.s1 = s;
      c.a.push((a + b) / 2);
      c.r.push((b - a) / 2);
    }
    for (let i = live.length - 1; i >= 0; i--) if (!used.has(live[i])) live.splice(i, 1);
  });
  const chain = (c) => ({
    kind: c.kind,
    s0: c.s0,
    s1: c.s1,
    a: c.a,
    r: c.r,
    /** where its middle is, and half how thick it is, at s */
    cen(s) {
      const f = Math.max(0, Math.min(this.a.length - 1.001, (s - this.s0) / Z.step)),
        i = Math.floor(f);
      return this.a[i] + (this.a[i + 1] - this.a[i]) * (f - i);
    },
    half(s) {
      const f = Math.max(0, Math.min(this.r.length - 1.001, (s - this.s0) / Z.step)),
        i = Math.floor(f);
      return this.r[i] + (this.r[i + 1] - this.r[i]) * (f - i);
    },
  });
  Z.chains = chains.filter((c) => c.s1 - c.s0 >= (c.kind === 'roof' ? 8 : 16)).map(chain);
  // …and the shop in the road, which is too short to have been found as one: LAST, so that every other building keeps the
  // height and colours it had
  {
    const k = Z.kiosk,
      n = Math.round((k.s1 - k.s0) / Z.step) + 1;
    Z.chains.push(chain({ kind: 'block', s0: k.s0, s1: k.s1, a: Array(n).fill(k.a), r: Array(n).fill(k.r) }));
  }
  /** Is there a building against the terrace's wall at s, on that side (so that the roof has a wall there, and not a drop)? */
  Z.walled = (s, side) => Z.chains.some((c) => c.kind === 'side' && s >= c.s0 && s <= c.s1 && (side < 0 ? c.cen(s) < Z.roofLat : c.cen(s) > Z.roofLat));
  return Z;
})();

// THE THREE DECKS beyond The Great Wheel: half the width of each, the width of the ramp that serves all three, how far apart they stand
// in height, and how far this road runs at deck width after its landing.
const DECK = { hw: 7, ramp: 21, from: 0.3, left: 112 };

const LINE = 180; // metres from the start line to the edge of The Drop

// NO STRIP ON TOP OF ANOTHER (the owner, with a picture of two laid over each other after the Cauldron: "some spots on the map
// have boosts overlapping"). Strips are given by how far back from here they start, by whoever is writing that stretch, and
// two stretches can ask for the same road. On this circuit and its routes a strip that would lie on one already there (or
// within eight metres of its ends, in the same lane) is not laid.
const apart = (b) => {
  const lane = b.lane.bind(b);
  b.lane = (...a) => {
    lane(...a);
    const p = b.pads[b.pads.length - 1];
    if (b.pads.some((q) => q !== p && p.i0 < q.i1 + 8 && q.i0 < p.i1 + 8 && p.a0 < q.a1 && q.a0 < p.a1)) b.pads.pop();
    return b;
  };
  return b;
};
function layout(flex) {
  const b = apart(new TrackBuilder({ step: 1, halfWidth: W }));
  // THE LINE IS AT THE EDGE (the owner: "maybe the race could start closer to the drop, I'd like to cross the starting line and
  // drop down to the canyon almost immediately"). The lap is the same road in the same place: it only begins 574 m further round
  // than it did (the pose below is where that was), so what was its first half kilometre, the run along the rim and Rimrock
  // Sweep, is now its last, and the grid stands on the straight that leads to the edge.
  b.start(108.86344, 250, -547.41773, 30);
  // THE LAP, clockwise. Off the line and over the edge; then everything is in the canyon until the Updraft.
  // 1 — the grid on the rim, a hundred and eighty metres from the edge.
  b.straight(LINE, { name: 'grid', hw: W });
  // 2 — The Drop: over the edge, sixty degrees, two hundred metres down into the shade, between the Kings.
  b.slope(120, -60, { magnet: true, feature: 'plunge', name: 'The Drop', hw: 8.5 });
  b.straight(130, { magnet: true });
  b.slope(120, 60, { magnet: true, hw: NARROW });
  b.straight(150, { hw: W, feature: 'kings', name: "Kings' Gate" });
  b.lanes(120, [0.7, -0.7], 30, 30);
  // 3 — The Coils: a slot. The walls come in to the kerb and stand two hundred metres over it, the road is two thirds the width of
  // any other on this lap, and it never runs straight: ten bends one out of the other (thirteen, until three of them were made
  // THE LONG WALL, below), most of them a second and a half, banked like a bobsleigh run (fifty to seventy degrees: the owner
  // found thirty "slight", and wanted them "closer to sideways"), with the fire in a gutter either side and coming up out of
  // it. (The owner: "claustraphopic.. the walls looming over.. narrow track, bends in the track, fast moving"; the seven long
  // bends with straights between that were here first were none of those.) Nothing tighter than R150.
  const CO = { hw: 8, magnet: true },
    COILS = [],
    coil = (ang, R, bank, ease, extra) => {
      const i0 = b.points.length;
      b.turn(ang, R, { bank, bankEase: ease, ...CO, ...extra });
      COILS.push({ i0, i1: b.points.length, s: Math.sign(ang), B: (bank * Math.PI) / 180, e: ease });
    };
  b.straight(40, CO);
  coil(-80, 160, 68, 0.3, { feature: 'coil', name: 'Spitfire Coils' });
  b.lane(134, 36, -0.6);
  coil(50, 150, 60, 0.34);
  coil(-55, 150, 60, 0.34);
  coil(80, 160, 68, 0.3);
  b.lane(134, 36, 0.6);
  b.mark('ribA');
  coil(-100, 160, 68, 0.3);
  b.mark('ribB');
  b.lane(167, 36, -0.6);
  // THE LONG WALL (the owner, of a right bend of 90 degrees, a kink of 35 to the left and a right bend of 80 that stood here:
  // "can we get rid of the bend in the middle .. and just keep riding the wall there continuous, then continue the bends .. so
  // the car will stay banked to the right for longer, riding the left wall"; and "add some more boosts to this part"). ONE bend
  // to the right now: 135 degrees, 616 m, one curve and one bank from end to end (its curvature eases in and out over a
  // tenth of it, not the usual fifth, so nine tenths of the way round is at the full turn). The radius and the 18 m of
  // straight after it were solved (with the builder itself) so that it ENDS WHERE THE THREE DID, to the millimetre and on
  // the same heading: nothing beyond it has moved. Four strips along it, across the road in turn, and one in each of the two
  // bends after it.
  coil(135, 261.371, 68, 0.1, { ease: 0.1 });
  b.lane(540, 36, 0.6);
  b.lane(400, 36, -0.5);
  b.lane(255, 36, 0.2);
  b.lane(110, 36, -0.6);
  b.straight(18.083, CO);
  coil(-35, 150, 50, 0.42);
  coil(60, 160, 60, 0.34);
  b.lane(95, 36, 0.6);
  coil(-45, 150, 50, 0.42);
  b.lane(70, 36, -0.5);
  coil(40, 150, 50, 0.42);
  // ONE ROLL FROM BANK TO BANK (the owner: "it feels like I bank one way .. then level off straight, then bank another .. make
  // the transition from 1 bank to another much more gradual over the distance so there is no level off point .. keep the same
  // track distances and curves"). Each bend eased its bank out to level by its end and the next eased its own in from level,
  // and an ease is slowest at its ends: so the road sat near level either side of every join. The road is where it was; only
  // its roll is rewritten, over the same stretch the two eases took: one continuous roll from this bend's bank to the next's,
  // quickest as it goes through level, which it does once and does not stay at.
  {
    const P = b.points,
      fwd = (i) =>
        P[Math.min(P.length - 1, i + 1)].p
          .clone()
          .sub(P[Math.max(0, i - 1)].p)
          .normalize(),
      // (which way round a roll goes about the way ahead: taking the first bend's bank off, in its middle, must stand the road up)
      c0 = COILS[0],
      m = (c0.i0 + c0.i1) >> 1,
      K = P[m].u.clone().applyAxisAngle(fwd(m), -c0.s * c0.B).y > P[m].u.clone().applyAxisAngle(fwd(m), c0.s * c0.B).y ? 1 : -1;
    for (let k = 0; k + 1 < COILS.length; k++) {
      const A = COILS[k],
        N = COILS[k + 1],
        L1 = (A.i1 - A.i0) * A.e,
        L2 = (N.i1 - N.i0) * N.e,
        j = A.i1,
        jn = N.i0; // (the next bend begins where this one ends, but for the 18 m after the Long Wall, where the road was level)
      for (let i = Math.ceil(j - L1); i < jn + L2; i++) {
        const was = i < j ? A.s * A.B * smoothstep((j - i) / L1) : i < jn ? 0 : N.s * N.B * smoothstep((i - jn) / L2),
          w = smoothstep((i - (j - L1)) / (L1 + L2 + jn - j));
        P[i].u.applyAxisAngle(fwd(i), K * (A.s * A.B * (1 - w) + N.s * N.B * w - was)).normalize();
      }
    }
  }
  // …and out of the last of them THE BLOWHOLE: a strip, a ramp, and a hundred and twenty metres of air over the place where the
  // river comes up through the floor of the slot. It goes off as you leave the ramp (shows/deeps.js). (There were three more bends
  // here; the owner: "1 or 2 too many bends at the end, can we remove the last bit, add a boost and a jump over a explosion of
  // fire and rocks". The lengths below were chosen so that the lap beyond is where it was: see the note on the sequence above.)
  const y0 = b.pos.y;
  // (THE JUMP, LONGER: the owner, "the gap jumped here always felt a bit too short, could the jump start a little earlier ..
  //  and it could end a bit later .. so more air". It was 120 m off a ramp of 10 degrees at 110 m/s: 1.1 s in the air. It is
  //  200 m off a ramp of 14 degrees at 116: 1.8 s, twenty metres up at the top of it. The ramp's lip is 38 m nearer the last
  //  bend than it was and the landing 42 m further on; the road beyond stands 30 m further along this heading, and the lap
  //  closes on its flex as before.)
  b.straight(20, CO);
  b.lane(46, 42, 0);
  b.straight(42, { launch: 116, hw: 9 });
  b.slope(50, 14, { launch: 116 });
  b.straight(14, { launch: 116 });
  b.gap(200, { v0: 116, g: G_AIR, name: 'The Blowhole' });
  b.straight(30, { hw: 12, wide: true, rail: false, noRespawn: true });
  b.slope(84, -b.pitchDeg(), { hw: 10, wide: true, noRespawn: true });
  b.mark('coilEnd');
  const dy = b.pos.y - y0; // (what the jump gained: given back over the Weave, so that everything beyond stands at the height it did)
  // 4 — THE TRIDENT. The canyon braids: three slots leave here, wander their own ways, meet again at the Cauldron (a lake of
  // fire where they all run together) and part again beyond it. None was cut for a road, and no two are the same length.
  //   The Gorge (this road, the middle way): bears off left over the Cinder Steps, comes round on to the lake and jumps it.
  //   The Cut (right): the old dry channel, all but straight, out across the lake on a causeway under everybody. Shortest. Narrow.
  //   The High Road (left): round the outside of everything, up on to the rim, and back across over the top. Longest. Strips all the way.
  b.turn(-22, 230, { bank: 12, magnet: true, feature: 'weave', name: 'The Weave', lift: -dy * 0.4 });
  b.turn(44, 230, { bank: 18, magnet: true, lift: -dy * 0.6 });
  b.lane(120, 40, 0.6);
  b.turn(-22, 230, { bank: 12, magnet: true });
  b.straight(80 + flex.C, { flex: 'C' });
  dress(b, 80 + flex.C);
  b.mark('triA');
  b.straight(170);
  b.lanes(160, [0.55, 0.1], 34, 50); // (right and middle: a car boosted down the left here leaves the Cinder Steps too fast to hold the bend after them: sim-test. The owner, of the three roads side by side here: "this split is missing boosts for the start of the middle and right tracks")
  b.turn(-32, 250, { bank: 18, magnet: true, feature: 'gorge', name: 'The Gorge' });
  b.straight(30);
  b.seg(170, { bumps: [2, 5], feature: 'rollers', name: 'Cinder Steps' });
  b.straight(130, { magnet: true }); // (room to come down in before the road turns: a car on boost leaves the second step a long way up)
  b.turn(64, 230, { bank: 30, magnet: true });
  b.lane(200, 40, 0.7);
  b.straight(40, { magnet: true });
  b.straight(90, { launch: 110, hw: 9 });
  b.slope(50, 11, { launch: 110 });
  b.straight(20, { launch: 110 });
  b.gap(170, { v0: 110, g: G_AIR, name: 'The Cauldron' });
  b.straight(40, { hw: 16, wide: true, rail: false, noRespawn: true });
  b.slope(120, -b.pitchDeg(), { hw: W, wide: true, noRespawn: true });
  b.straight(60);
  b.turn(-32, 250, { bank: 18, magnet: true });
  // (the owner, of the three ways after they have crossed: "it slows down the action too much, could we have a lot more boost
  //  pads on the routes after the jump so it is quicker")
  b.lane(170, 60, 0);
  b.straight(260);
  b.lanes(250, [0, 0.6, -0.5], 30, 50);
  b.mark('triB');
  b.straight(40);
  // 5 — The Firefall: a long right-hander under the lip of the wall, with the fall coming down outside you the whole way round.
  b.turn(105, 200, { bank: 26, magnet: true, feature: 'gallery', name: 'The Firefall' });
  b.lane(300, 44, 0.75);
  // (THE WAY IN TO THE MARKET OPENS FROM HERE. It was a road of ordinary width until 160 m before the market and then opened
  //  all at once; the owner, drawing a funnel over a picture of it from the Firefall on: "could we widen the road here sooner so
  //  they have more time to plan a path". `bazaar` makes it one even widening from this point to the market's own width, 375 m.)
  const funnel = b.points.length - 1;
  b.straight(70);
  b.turn(-25, 240, { bank: 5, magnet: true });
  // 6 — THE BAZAAR.
  b.straight(40 + flex.D, { flex: 'D' });
  dress(b, 40 + flex.D);
  bazaar(b, funnel);
  // 7 — Smelter's Elbow (the furnace is tapped down the wall dead ahead of the way in), and the Kiln Rollers.
  b.straight(110, { hw: 17 });
  b.turn(90, 165, { bank: 34, magnet: true, feature: 'hairpin', name: "Smelter's Elbow", hw: 17 });
  b.lane(240, 40, 0.75);
  b.lane(100, 40, 0.75);
  b.straight(70 + flex.F, { flex: 'F', hw: W });
  dress(b, 70 + flex.F);
  b.seg(240, { bumps: [2, 8], feature: 'rollers', name: 'Kiln Rollers' });
  b.seg(110, { bumps: [1, 5], magnet: true });
  b.turn(-20, 260, { bank: 10, magnet: true });
  // 8 — BROKEN SPAN, and THE BRAIDS. The old bridge carried three roads over the fire, one above another, and what is left of it
  // on the far side is three landings side by side: the high one on the left, the low one on the right, this road between them.
  // The ramp is as wide as all three, and where you leave it is where you come down. From there the three go their own ways
  // through the broken country beyond (each of them further than it looks: see `braids`) and do not meet again for a kilometre and a half.
  // (The owner, of a 160 m flight on to roads level with the ramp, and of two and a half kilometres of wide road after it: "it is
  //  too short a jump not enough air time and I just barely get to see the ground before hitting it .. would like to see it
  //  coming more"; "driving parts after landing are a bit too big with no interesting driving .. can be a bit smaller"; "the last
  //  1/3 of the map is kinda boring .. could we shorten that by reshaping the map, and add some impressive stuff?")
  // THE JUMP: the ramp is twenty metres higher and steeper, the flight is 270 m and two and a half seconds, and it comes DOWN:
  // the landings are twenty-odd metres below the lip, so from the top of the flight all three are laid out below and ahead.
  // (the climb is done before the launch straight, and gently: a lift that ends in a crest throws a car off it)
  b.straight(100, { lift: 20, magnet: true });
  b.straight(160, { hw: DECK.ramp, lift: 32, magnet: true });
  b.straight(100, { launch: 110, hw: DECK.ramp });
  b.slope(70, 13, { launch: 110 });
  b.straight(20, { launch: 110 });
  {
    const lip = b.points.length - 1;
    b.gap(270, { v0: 110, g: G_AIR, name: 'The Great Wheel' });
    const land = b.points.length - 1;
    // (in the air the road narrows to its own landing: a car outside that is over one of the others, and theirs from then on)
    for (let i = lip + 1; i <= land; i++) b.points[i].hw = DECK.ramp + (DECK.hw - DECK.ramp) * smoothstep(((i - lip) / (land - lip) - 0.06) / 0.2);
    b.halfWidth = DECK.hw;
    b.marks.deckA = lip + Math.round((land - lip) * DECK.from);
    b.marks.deckL = land;
    DECK.left = (land - lip) * (1 - DECK.from); // (metres of flight left at deckA, near enough: the step is a metre)
  }
  b.straight(40, { wide: true, rail: false, noRespawn: true });
  b.slope(120, -b.pitchDeg(), { wide: true, noRespawn: true });
  // THE BRAIDS, short: a left and a hard right, narrow and banked over, the high road inside the first and outside the second,
  // the low road the other way about; and the three are one road again six hundred metres from where they came down.
  b.straight(60, { magnet: true, hw: 8 });
  b.turn(-50, 190, { bank: 32, magnet: true, feature: 'braid', name: 'The Sidewinder' });
  b.straight(50, { magnet: true });
  b.turn(100, 170, { bank: 40, magnet: true });
  b.lane(200, 40, 0.6);
  b.straight(270, { magnet: true });
  b.mark('deckB');
  // 9 — THE CINDERBACK: everybody's road, straight, with the lake open on both sides of it; what lives in the lake stands up out
  // of it beside the road and puts its head over it (scenery `_titan`, show). Then two more bends banked over, and the way out.
  b.straight(300 + flex.E, { flex: 'E', magnet: true, feature: 'wyrm', name: 'The Cinderback' });
  b.turn(-60, 170, { bank: 40, magnet: true });
  b.straight(50, { magnet: true });
  b.turn(50, 200, { bank: 32, magnet: true });
  b.lane(160, 40, 0.5);
  b.straight(100, { hw: W });
  // 10 — The Updraft: the only way out is up. Sixty-eight degrees of ramp, and the mesa is where you come down.
  b.straight(60);
  b.straight(120, { launch: 105, magnet: true, hw: 8.5 });
  b.slope(120, 68, { launch: 105, magnet: true });
  b.straight(20, { launch: 105, magnet: true });
  b.gap(160, { v0: 105, g: G_AIR, name: 'The Updraft', boom: true });
  b.straight(60, { hw: 22, wide: true, rail: false, noRespawn: true, magnet: true });
  b.slope(210, -b.pitchDeg(), { hw: W, wide: true, noRespawn: true, magnet: true });
  b.flexLift(170, 'H', flex.H, { magnet: true });
  // 11 — and home: the mesa is where you come down, and one long right-hander round the rim brings you on to the line. (The
  // lap used to go on south from the canyon, come up at the far corner of the mesa and run back along two sides of it: 1.1 km
  // more, all of it after the last thing worth seeing. The Wyrm's Reach now points at the line.)
  b.straight(20 + flex.A, { flex: 'A' });
  dress(b, 20 + flex.A);
  b.turn(120, 230, { bank: 22, magnet: true, feature: 'hairpin', name: 'Homeward Bend', hw: 16 });
  b.lane(300, 50, 0.6);
  b.straight(310 + flex.B - LINE, { flex: 'B', hw: W });
  dress(b, 310 + flex.B - LINE);
  return b;
}

/** The market: the road at its widest, one long S, the terraces standing in it. */
function bazaar(b, funnel = -1) {
  const Z = BAZAAR;
  b.straight(Z.taper, { hw: Z.hw, magnet: true });
  if (funnel >= 0) {
    // (one widening from `funnel` to here, not the last 160 m of it)
    const i1 = b.points.length - 1,
      w0 = b.points[funnel].hw;
    for (let i = funnel; i <= i1; i++) b.points[i].hw = w0 + (Z.hw - w0) * smoothstep((i - funnel) / (i1 - funnel));
  }
  // (one long S, in arcs a car can hold flat out: eighteen degrees one way, thirty-six back, eighteen again)
  const R = Z.len / (72 * (Math.PI / 180)),
    i0 = b.points.length - 1;
  b.turn(18, R, { magnet: true });
  b.turn(-36, R, { magnet: true });
  b.turn(18, R, { magnet: true });
  b.features.push({ type: 'bazaar', name: 'The Bazaar', i0, i1: b.points.length - 1 });
  const back = (s) => Z.len - s; // metres along the market → metres back from here
  // every building is a wall with a shape (TrackBuilder.wall, `shape`): where its middle is and how thick it is, every four metres
  for (const c of Z.chains) if (c.s1 > c.s0) b.wall(back(c.s0), c.s1 - c.s0, c.a[0], c.r[0], { kind: c.kind, shape: { a: c.a, r: c.r } });
  for (const l of Z.lots) b.wall(back(l.s0), l.s1 - l.s0, l.a, l.r, { kind: 'lot' });
  // the flanks of the two ramps, wherever they are too tall to drive on to from the side
  for (const k of [-1, 1]) {
    b.wall(back(Z.ramp[0] + 5), Z.ramp[1] - Z.ramp[0] - 5, Z.roofLat + k * (Z.roofHw + 0.4), 0.4, { kind: 'flank' });
    b.wall(back(Z.roofEnd), Z.down - 7, Z.roofLat + k * (Z.roofHw + 0.4), 0.4, { kind: 'flank' });
  }
  // the lines rivals take: a street each (AI.js). The middle one is B's; the others are A's and C's.
  const line = (k) => {
    const P = [];
    for (let s = -140; s <= Z.len - 10; s += 30) {
      const hw = s < 0 ? Z.hw + ((W - Z.hw) * -s) / Z.taper : s > Z.len ? Z.hw + ((W - Z.hw) * (s - Z.len)) / Z.taper : Z.hw;
      P.push([back(s), Math.max(-1, Math.min(1, Z.streets[k].at(s) / Math.max(4, hw - 4)))]);
    }
    return P;
  };
  b.guide(line('B'));
  b.guideAlt(line('A'), line('C'));
  // (no strips at street level: the only ones in the market are on the roofs)
  // the roofs: from the foot of the ramp up to the foot of the ramp down
  b.marks.roofA = b._back(back(Z.ramp[0]));
  b.marks.roofB = b._back(back(Z.roofEnd + Z.down));
  b.straight(Z.taper, { hw: W, magnet: true });
}

/**
 * THE BRAIDS: the high road and the low road beyond The Great Wheel. Each begins in the air beside this road's own flight (the road
 * narrows there: see `deckA`), comes down the same way this road does, only sooner and higher or later and lower, and then is a
 * road of its own for a kilometre and a half.
 *   The Whorl (left, high): once round to the left, climbing, back over its own landing and over everybody else's, and then straight
 *     across the top of the Sidewinder. Much the furthest; strips all the way.
 *   The Undertow (right, low): inside the Sidewinder the whole way round. The shortest.
 */
function braids() {
  const land = (b, o = {}) => {
    b.straight(40, { wide: true, rail: false, noRespawn: true, magnet: true });
    b.slope(120, -b.pitchDeg(), { wide: true, magnet: true, noRespawn: true, ...o });
  };
  return [
    {
      name: 'The Whorl',
      label: 'The Whorl',
      note: 'High · once round · strips all the way',
      from: 'deckA',
      to: 'deckB',
      air: true,
      side: -1,
      exitSide: -1,
      hw: DECK.hw,
      ai: 0.2,
      flex: ['M', 'N', 'Q', 'H'],
      build(b, flex) {
        apart(b);
        b.fly(DECK.left - 30);
        land(b);
        b.straight(40, { magnet: true });
        // inside the first bend and outside the second, a few metres over the others
        b.turn(-50, 150, { bank: 36, magnet: true, lift: 4 });
        b.lane(120, 34, -0.4);
        b.straight(50 + flex.M, { flex: 'M', magnet: true });
        b.turn(100, 215, { bank: 30, magnet: true, lift: -4 });
        b.lane(300, 34, 0.5);
        b.straight(70 + flex.N, { flex: 'N', magnet: true });
        b.flexLift(50, 'H', flex.H, { magnet: true });
        b.straight(70 + flex.Q, { flex: 'Q' });
        b.exit(14, 130); // (it comes in beside the circuit and is gone into it over a hundred and thirty metres: it ran alongside for sixty and was then taken away in forty, and the owner: "the roads here do an abrupt taper, could we not just make these more naturally come together")
      },
    },
    {
      name: 'The Undertow',
      label: 'The Undertow',
      note: 'Low · the short way · narrow',
      from: 'deckA',
      to: 'deckB',
      air: true,
      side: 1,
      exitSide: 1,
      hw: 6.5,
      ai: 0.2,
      flex: ['M', 'N', 'Q', 'H'],
      build(b, flex) {
        apart(b);
        b.fly(DECK.left + 20);
        land(b);
        b.straight(40, { magnet: true });
        // outside the first bend and hard inside the second, the lowest of the three (it comes down nearest the lake, and climbs)
        b.turn(-50, 235, { bank: 26, magnet: true, lift: 5 });
        b.straight(50 + flex.M, { flex: 'M', magnet: true });
        b.turn(100, 128, { bank: 42, magnet: true });
        b.lane(200, 34, 0.5);
        b.straight(70 + flex.N, { flex: 'N', magnet: true, lift: 2 });
        b.flexLift(50, 'H', flex.H, { magnet: true });
        b.straight(70 + flex.Q, { flex: 'Q' });
        b.exit(14, 130); // (it comes in beside the circuit and is gone into it over a hundred and thirty metres: it ran alongside for sixty and was then taken away in forty, and the owner: "the roads here do an abrupt taper, could we not just make these more naturally come together")
      },
    },
  ];
}

export function routes(track) {
  const Z = BAZAAR;
  return [
    // THE HIGH ROAD: round the outside of the Gorge, up the wall on to the rim, over the Gorge road on a span and off the end of it:
    // across the lake above everything. Three hundred metres further than the Gorge, and a strip on every straight.
    {
      name: 'The High Road',
      label: 'The High Road',
      note: 'Longest · strips all the way',
      from: 'triA',
      to: 'triB',
      side: -1,
      exitSide: 1,
      hw: 9,
      ai: 0.24,
      flex: ['M', 'N', 'Q', 'H'],
      build(b, flex) {
        apart(b);
        b.enter(40, 100);
        b.turn(-42, 200, { bank: 22, magnet: true, lift: 3 });
        b.straight(300, { lift: 30, magnet: true });
        b.lanes(270, [0.5, -0.5, 0.5], 34, 56);
        b.turn(95, 190, { bank: 34, magnet: true, lift: 8 });
        b.lane(180, 40, 0.6);
        b.straight(44, { launch: 110, magnet: true });
        b.slope(30, 6, { launch: 110 });
        b.straight(12, { launch: 110 });
        b.gap(190, { v0: 110, g: G_AIR, name: 'High Road Leap' });
        b.straight(34, { hw: 12, wide: true, rail: false, noRespawn: true, magnet: true });
        b.slope(84, -b.pitchDeg(), { hw: 9, wide: true, magnet: true, noRespawn: true });
        b.straight(110 + flex.M, { flex: 'M', magnet: true, lift: -3 });
        b.lane(95, 50, 0.4);
        b.lane(80, 40, 0);
        b.turn(-66, 175, { bank: 30, magnet: true, lift: -5 });
        b.lane(120, 40, -0.6);
        b.straight(180 + flex.N, { flex: 'N', magnet: true, lift: -4 });
        b.lanes(170, [0.5, -0.5], 30, 50);
        b.lanes(160, [0.5, -0.5], 34, 50);
        b.flexLift(60, 'H', flex.H, { magnet: true });
        b.turn(13, 240, { bank: 8, magnet: true });
        b.straight(40 + flex.Q, { flex: 'Q' });
        b.exit(14, 130); // (it comes in beside the circuit and is gone into it over a hundred and thirty metres: it ran alongside for sixty and was then taken away in forty, and the owner: "the roads here do an abrupt taper, could we not just make these more naturally come together")
      },
    },
    // THE CUT: the dry channel the Gorge left behind. It goes all but straight where the Gorge goes round, down on to the lake and
    // across it on a causeway a few metres over the fire, under the Gorge road's jump and under the High Road's. A hundred metres
    // shorter, half the width, and from the shore on there is nothing along its edges.
    {
      name: 'The Cut',
      label: 'The Cut',
      note: 'Shortest · narrow · no rails on the lake',
      from: 'triA',
      to: 'triB',
      side: 1,
      exitSide: -1,
      hw: 7,
      ai: 0.2,
      flex: ['P', 'N', 'Q', 'H'],
      build(b, flex) {
        apart(b);
        b.enter(40, 100);
        b.straight(70, { magnet: true }); // (straight on while the Gorge road is still straight beside it: it bears off only once that has begun to turn away)
        b.turn(-8, 320, { magnet: true });
        b.straight(180, { magnet: true, lift: -4 });
        b.lanes(170, [0.3, -0.3], 30, 50); // (…and the right)
        b.turn(8, 420, { magnet: true });
        b.straight(200, { magnet: true, lift: -5 });
        b.lane(150, 34, 0);
        b.turn(-6, 420, { magnet: true });
        // down on to the lake, and the causeway
        b.straight(110, { magnet: true, lift: -10 });
        b.straight(80 + flex.P, { flex: 'P', magnet: true, rail: false, feature: 'causeway', name: 'The Causeway' });
        b.straight(60, { magnet: true, lift: 4 });
        b.turn(26, 210, { bank: 16, magnet: true, lift: 2 });
        b.straight(400 + flex.N, { flex: 'N', magnet: true, lift: 2 });
        b.lanes(330, [0, 0.3, -0.3, 0.3], 30, 50, 2);
        b.lane(160, 34, 0);
        b.flexLift(60, 'H', flex.H, { magnet: true });
        b.turn(-20, 230, { bank: 12, magnet: true });
        b.straight(6 + flex.Q, { flex: 'Q' });
        b.exit(14, 130); // (it comes in beside the circuit and is gone into it over a hundred and thirty metres: it ran alongside for sixty and was then taken away in forty, and the owner: "the roads here do an abrupt taper, could we not just make these more naturally come together")
      },
    },
    ...braids(),
    // THE ROOFTOPS: up the roof of the lean-to at the end of the straight terrace, and along the roofs. The only straight line through
    // the market and the only strips in it. Where a house stands against the terrace it is a wall (a rail, to a car); where a street
    // runs along it, or under it, there is nothing at the edge at all.
    {
      name: 'The Rooftops',
      label: 'The Rooftops',
      note: 'Fastest · the only straight way through',
      hidden: true, // (not drawn as a road: it is roofs, and the scenery tiles them. See `hidden` in TrackMesh.)
      from: 'roofA',
      to: 'roofB',
      hw: Z.roofHw,
      ai: 0.22,
      kind: 'roof',
      // (the ramp is in the road: a car that drives on to its foot is on the roofs; see Vehicle._locate and `ramp` in Routes.js)
      ramp: [0.5, 8],
      offset(t) {
        const L = Z.roofEnd + Z.down - Z.ramp[0],
          s = Z.ramp[0] + t * L, // metres along the market
          up = Math.min(1, Math.max(0, (s - Z.ramp[0]) / (Z.ramp[1] - Z.ramp[0]))),
          dn = Math.min(1, Math.max(0, (Z.roofEnd + Z.down - s) / Z.down)),
          e = up * up * (3 - 2 * up) * (dn * dn * (3 - 2 * dn)),
          top = s >= Z.ramp[1] && s <= Z.roofEnd;
        // (held down on the way up and along the top; over the last of it nothing holds a car to the roof, and one going fast enough flies)
        return {
          lat: Z.roofLat,
          lift: Z.deck * e,
          hw: Z.roofHw,
          flags:
            FLAG.SURFACE |
            FLAG.RAIL |
            (s < Z.roofEnd - 6 ? FLAG.MAGNET : 0) |
            (top && Z.walled(s, -1) ? 0 : FLAG.OPEN_L) |
            (top && Z.walled(s, 1) ? 0 : FLAG.OPEN_R),
        };
      },
      pads: [
        [0.2, 34, 0],
        [0.4, 34, 0],
        [0.6, 34, 0],
        [0.8, 30, 0],
      ],
    },
  ];
}
export const FLEX = ['A', 'B', 'C', 'D', 'E', 'F'];
export function layoutOpen() {
  return layout({ A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, H: 0 });
}
export function build() {
  return buildClosed(layout, FLEX, 'H');
}
