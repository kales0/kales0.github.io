// JADE RAPIDS — the Frontier Cup's circuit on Halcyon: up the Jade River, in it. (Monsoon Falls, of the Outlands Cup, is the
// first draft of this lap.)
import { TrackBuilder, buildClosed, FLAG } from '../TrackBuilder.js';
import { laneTaper } from '../Routes.js';
import { W, NARROW, pipePads, dress, chicane } from './kit.js';
import { G_AIR } from '../constants.js';

// What the game needs to know about this circuit, all of it here: delete this file and the circuit is gone, copy it under a
// new name and there is another. `world` names the scenery and sky it is dressed in (a file in world/scenery, by its name in lower case); `theme` is anything
// this circuit changes or adds to that world. Bump `rev` when the road changes enough that old lap records mean nothing.
export const meta = {
  name: 'Jade Rapids',
  place: 'Halcyon',
  blurb: 'Up the Jade River, in the river, and straight up the falls at the end of it.',
  laps: 2,
  colors: ['#3fe0b0', '#ff7f6a'],
  world: 'rapids',
  rev: 2,
  theme: { gapClear: true, extras: { kit: 'rapids', show: 'spouts' } },
};

function layout(flex) {
  const b = new TrackBuilder({ step: 1, halfWidth: W });
  // The road is the river. Everything is river water unless it is said to be dry (the loop, the twist through the mangroves,
  // the wall behind the falls, and anything in the air): see FLAG.RIVER.
  let dry = false;
  {
    const seg = b.seg.bind(b);
    b.seg = (len, o = {}) => seg(len, { river: !dry, ...o });
  }
  b.start(0, 24, 0, 0);
  // Water lies level: no bend that is in the river is banked (the bank of the river is what turns a car), so the bends are
  // wide ones. What is banked, rolled or stood on end is out of the water and says so (`dry`).
  // THE LAP, anticlockwise (Monsoon Falls goes the other way round, and in another order). North off the line and straight
  // into the market; a hairpin left and south down the gorge: along the wall behind the Veil, round the loop and through the
  // roots; west to the foot of the falls and up them; along the top in the flume, round the tarn, and back to the edge; off
  // it; and home north up the rapids and over the stones.
  // 1 — Driftwood Landing, and the FLOATING MARKET straight off the line. The river opens into a lagoon eighty metres across
  // and the market is on it: sampans moored wherever they stopped, and the old river turtles, which have right of way.
  b.straight(200, { name: 'grid' });
  b.straight(60);
  b.lanes(52, [-0.85, 0.85], 20, 10);
  b.turn(-25, 300, { hw: 26 });
  {
    b.straight(80, { hw: 40, magnet: true });
    b.straight(400, { magnet: true, feature: 'lagoon', name: 'Floating Market' }); // (straight across the lagoon: the boats are the steering)
    b.straight(60, { magnet: true, hw: W });
    const SIDE = [0.62, -0.5, 0.3, -0.7, 0.7, -0.36, -0.64, 0.5],
      way = [];
    for (let back = 110, k = 0; back < 470; back += 60, k++) {
      const fr = SIDE[k % 8];
      b.obstacle(back, fr, 5.5, { kind: 'sampan' });
      way.push([back, fr > 0 ? fr - 0.6 : fr + 0.6]);
      if (k % 2) b.obstacle(back + 30, 0, 5, { kind: 'turtle', amp: 0.7, period: 30 + (k % 3) * 5, phase: (k * 0.37) % 1, body: 2, rest: 0.2 });
      else b.lane(back + 40, 28, fr > 0 ? -0.8 : 0.8);
    }
    b.guide([[520, 0], ...way.reverse(), [40, 0]]);
  }
  // 2 — Heron Bend: the river doubles back on itself, hard left, and the bank is steep.
  b.turn(-155, 150, { magnet: true, feature: 'hairpin', name: 'Heron Bend', hw: 18 });
  b.lane(290, 40, 0.8);
  b.lane(100, 40, 0.8);
  // 3 — the Gorge, south: three things one after another with no room to think between them. First the VEIL WALL: out of the
  // river and sideways along the cliff, behind the falling water.
  b.straight(40 + flex.G, { flex: 'G', hw: W });
  dress(b, 40 + flex.G);
  // (the Weir: the river comes down six metres over an old stone dam, towards you. You go up it, the way the salmon do)
  b.straight(90, { launch: 100, gates: true, hw: 8.5 });
  b.slope(40, 12, { launch: 100 });
  dry = true;
  b.gap(120, { v0: 100, g: G_AIR, name: 'The Weir' });
  dry = false;
  b.straight(40, { hw: 20, wide: true, rail: false, noRespawn: true, magnet: true });
  b.slope(110, -b.pitchDeg(), { hw: W, wide: true, noRespawn: true, magnet: true });
  b.straight(40);
  dry = true;
  // (up out of the water first, and only then over on to the wall: rolled at river level, the low kerb goes under)
  b.seg(60, { lift: 14, magnet: true, hw: NARROW });
  b.seg(90, { roll: -90, magnet: true });
  b.straight(320, { magnet: true, feature: 'wall', name: 'Veil Wall' });
  b.lane(250, 44, 0.6);
  b.lane(110, 44, -0.6);
  b.seg(90, { roll: 90, magnet: true });
  b.seg(60, { lift: -14, magnet: true });
  dry = false;
  // …then the Lotus Loop, the moment the road is level again…
  b.straight(200, { hw: W });
  b.lanes(170, [-0.8, 0.8], 40, 50);
  b.straight(70, { hw: NARROW });
  dry = true;
  b.loop(380, -30, { name: 'Lotus Loop' });
  // …and out of the bottom of the loop straight up into the Mangrove Twist: twice round, through the roots.
  b.seg(70, { lift: 12, magnet: true, hw: NARROW });
  b.slope(30, 5);
  b.corkscrew(280, 2, { name: 'Mangrove Twist' });
  b.slope(30, -5);
  b.seg(60, { lift: -12, magnet: true });
  dry = false;
  // 4 — Oxbow: a long right-hander climbing out of the gorge to the foot of the falls.
  b.straight(60, { hw: 17 });
  b.turn(90, 190, { magnet: true, feature: 'hairpin', name: 'Oxbow', hw: 17 });
  b.lane(220, 40, -0.8);
  b.lane(80, 40, -0.8);
  // 5 — Skyfall: up the face of the falls, in the falls. Vertical means vertical, and a waterfall is not a wide place.
  b.straight(40 + flex.C, { flex: 'C', gates: true, hw: W });
  dress(b, 40 + flex.C, { flip: true });
  b.slope(110, 90, { magnet: true, feature: 'ladder', name: 'Skyfall', hw: 8.5 });
  b.straight(150, { magnet: true });
  b.lane(140, 50, 0.6);
  b.lane(70, 40, -0.6);
  b.slope(110, -90, { magnet: true });
  // 6 — the top of the world. The Log Flume first: the upper river in a pipe, three bends, strips on the walls. (It is open above 100° either side: a strip any higher is in the sky.)
  b.straight(60, { hw: W });
  b.toPipe(90, 13, 100);
  b.slope(50, -8, { magnet: true });
  // (the one set of esses on the lap, and they are long ones)
  b.turn(24, 240, { magnet: true, feature: 'halfpipe', name: 'Log Flume' });
  b.turn(-48, 240, { magnet: true });
  b.turn(24, 240, { magnet: true });
  pipePads(b, 380, 13, [68, -70, 30, -60]);
  b.slope(50, 8, { magnet: true });
  b.toFlat(90);
  // …then Cloud Tarn: half way round the lake on its banked shore, a hundred and eighty degrees of it (the shallows round the
  // outside are further and faster)…
  b.straight(40, { hw: 18 });
  b.mark('tarnA');
  b.straight(60, { hw: 18 });
  b.turn(-180, 160, { magnet: true, feature: 'spiral', name: 'Cloud Tarn', hw: 18 });
  b.lane(380, 44, 0.8);
  b.lane(250, 44, 0.8);
  b.lane(110, 44, 0.8);
  b.straight(80, { hw: 18 });
  b.mark('tarnB');
  // …and the upper river running out to the edge.
  b.straight(410, { hw: W });
  dress(b, 410);
  // 7 — The Leap: off the lip of the falls, three seconds down to the plunge pool.
  b.straight(100, { launch: 105, gates: true, hw: 8.5 });
  b.slope(40, 6, { launch: 105 });
  b.straight(20, { launch: 105 });
  dry = true;
  b.gap(350, { v0: 105, g: G_AIR, name: 'The Leap' });
  dry = false;
  b.straight(60, { hw: 24, wide: true, rail: false, noRespawn: true, magnet: true });
  b.slope(210, -b.pitchDeg(), { hw: W, wide: true, noRespawn: true, magnet: true });
  b.straight(30 + flex.D, { flex: 'D' });
  dress(b, 30 + flex.D);
  b.turn(-90, 190, { magnet: true, lift: -6, hw: 17 });
  b.lane(200, 40, 0.8);
  b.lane(70, 40, 0.8);
  // 8 — home, north: the Rapids (the river goes round to the left; the old mill race goes straight on, on the right)…
  b.straight(60, { hw: W }); // (back to width before the mouth of the sluice, so nobody in the right-hand lane is left standing in it)
  b.mark('sluA');
  b.straight(70);
  b.seg(380, { snake: [0.5, -56, 0], bumps: [3, 3], lift: -8, magnet: true, feature: 'snake', name: 'The Rapids' });
  b.lanes(330, [0.8, -0.8], 44, 130);
  b.straight(80);
  b.mark('sluB');
  // …and the Stepping Stones. Nothing is ever hung over the stones.
  b.straight(40 + flex.E, { flex: 'E' });
  dress(b, 40 + flex.E);
  b.seg(260, { bumps: [2, 8], lift: -8, feature: 'rollers', name: 'Stepping Stones' });
  b.seg(130, { bumps: [1, 5], magnet: true });
  b.flexLift(170, 'H', flex.H, { magnet: true });
  b.straight(30 + flex.A, { flex: 'A' });
  dress(b, 30 + flex.A);
  return b;
}
export function routes() {
  const WATER = FLAG.SURFACE | FLAG.RAIL | FLAG.MAGNET | FLAG.RIVER;
  return [
    // The Shallows: the inside of the tarn, hub deep over white sand, where the lake comes up to the road. Shorter, and tighter,
    // and lily pads the whole way (an outside line round a flat bend is only ever further).
    {
      name: 'The Shallows',
      label: 'The Shallows',
      note: 'Tighter · boosted',
      from: 'tarnA',
      to: 'tarnB',
      side: -1,
      exitSide: -1,
      hw: 8,
      enterTo: 0.1,
      mergeFrom: 0.9,
      ai: 0.4,
      offset(t, f) {
        const hw = laneTaper(t, 0.05, 0.06, 8),
          apart = Math.min(1, Math.max(0, (t - 0.12) / 0.1), Math.max(0, (0.88 - t) / 0.1)),
          k = apart * apart * (3 - 2 * apart);
        return { lat: -(f.halfWidth + hw + k * 8), lift: 0, hw, flags: WATER };
      },
      pads: [
        [0.22, 50, 0],
        [0.42, 50, 0],
        [0.62, 50, 0],
      ],
    },
    // The Sluice: the old mill race, straight up through the rapids where the river goes round. Narrow, no banks, and it kicks.
    {
      name: 'The Sluice',
      label: 'The Sluice',
      from: 'sluA',
      to: 'sluB',
      side: 1,
      hw: 6.5,
      secret: true,
      ai: 0.1,
      flex: ['F'],
      build(b, flex) {
        b.enter(40, 50, { river: true });
        b.straight(120 + flex.F, { flex: 'F', magnet: true, rail: false, river: true });
        b.lane(100, 50, 0, 2);
        b.seg(160, { bumps: [1, 2.2], lift: -8, magnet: true, rail: false, river: true }); // (it kicks, but not so hard that a boosted car leaves it: at full boost a 4 m kick here put it over the edge)
        b.lane(70, 30, 0, 2);
        b.exit(50, 40, { river: true });
      },
    },
  ];
}
export const FLEX = ['A', 'C', 'D', 'E', 'G'];
export function layoutOpen() {
  return layout({ A: 0, C: 0, D: 0, E: 0, G: 0, H: 0 });
}
export function build() {
  return buildClosed(layout, FLEX, 'H');
}
