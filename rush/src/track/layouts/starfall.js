// STARFALL STATION — high orbit's circuit in the Crossroads Cup. Ascension Twist is two roads wound round one axis, there is a girder
// straight through the Gravity Lattice, and the last straight is the freight deck with the loaders still working.
import { TrackBuilder, buildClosed, FLAG } from '../TrackBuilder.js';
import { laneTaper } from '../Routes.js';
import { W, NARROW, pipePads, dress } from './kit.js';
import { G_AIR } from '../constants.js';
import { DEG } from '../../core/math.js';

// What the game needs to know about this circuit, all of it here: delete this file and the circuit is gone, copy it under a
// new name and there is another. `world` names the scenery and sky it is dressed in (a file in world/scenery, by its name in lower case); `theme` is anything
// this circuit changes or adds to that world. Bump `rev` when the road changes enough that old lap records mean nothing.
export const meta = {
  name: 'Starfall Station',
  place: 'Maelor High Orbit',
  blurb: 'Two roads wound round one axis, and a girder through the lattice.',
  laps: 2,
  colors: ['#b78bff', '#3fffd0'],
  world: 'starfall',
  theme: { gapClear: true, extras: { kit: 'starfall', show: 'convoy', noPiers: true } },
};
function layout(flex) {
  const b = new TrackBuilder({ step: 1, halfWidth: W });
  b.start(0, 600, 0, 0);
  b.straight(200, { name: 'grid' });
  b.straight(60);
  b.lanes(52, [-0.85, 0.85], 20, 10);
  b.turn(-360, 150, { bank: 84, magnet: true, ease: 0.05, bankEase: 0.09, lift: 44, feature: 'wall', name: 'Docking Ring' });
  b.lane(780, 50, 0.85);
  b.lane(520, 50, -0.8, 2);
  b.lane(420, 50, 0.85);
  b.lane(110, 50, 0.85); // high on the ring is further and faster
  b.straight(40);
  b.toPipe(120, 13, 180);
  b.seg(600, { snake: [1, 34, 0], magnet: true, feature: 'pipe', name: 'Zero-G Tube' }); // one long S
  pipePads(b, 600, 13, [180, -100, 78, 140, -140, -78, 110]); // walls and roof only
  b.toFlat(120);
  b.turn(75, 170, { bank: 30, magnet: true });
  b.lanes(190, [-0.85, -0.85], 34, 70);
  b.straight(30 + flex.C, { flex: 'C' });
  dress(b, 30 + flex.C);
  for (let k = 0; k < 3; k++) {
    b.straight(k ? 70 : 100, { launch: 112, gates: !k });
    b.slope(60, 9, { launch: 112 });
    b.straight(20, { launch: 112 });
    b.gap(150, { v0: 112, g: G_AIR, name: ['Solar Skip I', 'Solar Skip II', 'Solar Skip III'][k] });
    b.straight(40, { hw: 20, wide: true, rail: false, noRespawn: true });
    b.slope(110, -b.pitchDeg(), { hw: W, wide: true, noRespawn: true });
  }
  b.turn(90, 150, { bank: 34, magnet: true });
  b.seg(140, { roll: 180, magnet: true, gates: true, feature: 'switch', name: 'Gravity Flip' });
  // Upside down, the road bows out and back round the lattice. One girder of the lattice is wide enough to drive on.
  b.mark('latA');
  b.straight(84, { magnet: true });
  b.turn(60, 140, { magnet: true, feature: 'ceiling', name: 'Gravity Lattice' });
  b.turn(-120, 140, { magnet: true });
  b.lane(250, 40, 0.85);
  b.lane(120, 40, 0.85);
  b.turn(60, 140, { magnet: true });
  b.straight(84, { magnet: true });
  b.mark('latB');
  b.seg(140, { roll: 180, magnet: true, gates: true, feature: 'switch', name: 'Gravity Flip' });
  // Solar Sweep: one long S along the panels before the road narrows for the Pretzel
  b.seg(380, { snake: [1, 18, 18], magnet: true, feature: 'snake', name: 'Solar Sweep' });
  b.lanes(320, [-0.8, 0.8], 44, 146);
  b.straight(50 + flex.D, { flex: 'D', hw: NARROW });
  dress(b, 50 + flex.D, { flip: true });
  b.loop(300, 34, { name: 'Pretzel I' });
  b.corkscrew(170, 1, { name: 'Pretzel Twist' });
  b.loop(300, -34, { name: 'Pretzel II' });
  b.straight(50, { hw: W });
  b.slope(100, -60, { magnet: true, feature: 'plunge', name: 'Re-entry', hw: 8.5 });
  b.straight(150, { magnet: true });
  b.lane(140, 50, -0.8);
  b.lane(140, 50, 0.8);
  b.slope(130, 60, { magnet: true });
  b.turn(105, 170, { bank: 56, magnet: true, feature: 'spiral', name: 'Slingshot', hw: W });
  b.lanes(250, [-0.85, -0.85], 40, 80);
  b.straight(40 + flex.B, { flex: 'B', gates: true });
  // Ascension Twist is two roads now, one each side of the same axis, winding round each other all the way up.
  b.straight(90); // room to see the fork coming
  b.mark('twinA');
  b.straight(180);
  b.slope(100, 21, { magnet: true });
  b.helix(500, 1, 15, 1, { name: 'Ascension Twist' });
  b.slope(100, -21, { magnet: true });
  b.straight(120);
  b.mark('twinB');
  b.turn(-28, 220, { bank: 14, magnet: true });
  b.seg(260, { bumps: [2, 8], feature: 'rollers', name: 'Asteroid Hop' });
  b.seg(130, { bumps: [1, 5], magnet: true });
  b.turn(28, 220, { bank: 14, magnet: true });
  b.seg(620, { snake: [1.5, 20, 22], bumps: [2, 3], magnet: true, feature: 'snake', name: 'Comet Run' }); // long sweeping esses
  b.lanes(550, [0.8, -0.8, 0.8], 44, 162);
  b.turn(90, 150, { bank: 34, magnet: true });
  b.flexLift(90, 'H', flex.H);
  // THE FREIGHT DECK, mid-shift. Eighty metres wide and it bends; the stacks stay where they are, the tugs go about their
  // business across it, and somebody has left a shuttle in the middle. The arrows are the line through.
  {
    b.straight(80, { hw: 40, magnet: true });
    b.seg(420, { snake: [1, 24, 0], magnet: true, feature: 'deck', name: 'Freight Deck' });
    b.straight(30 + flex.A, { flex: 'A', magnet: true });
    const SIDE = [0.6, -0.55, 0.32, -0.7, 0.72, -0.4, -0.66, 0.5],
      way = [];
    const end = 500 + Math.max(0, flex.A),
      park = Math.round(end / 140) * 70 + 130;
    for (let back = 130, k = 0; back < end; back += 70, k++) {
      if (back === park) {
        b.obstacle(back, -0.05, 9, { kind: 'shuttle' });
        way.push([back, k % 2 ? -0.5 : 0.5]);
        continue;
      }
      const fr = SIDE[k % 8];
      b.obstacle(back, fr, 5, { kind: 'crate' });
      way.push([back, fr > 0 ? fr - 0.62 : fr + 0.62]);
      if (k % 2) b.obstacle(back + 35, 0, 6, { kind: 'hauler', amp: 0.76, period: 24 + (k % 3) * 4, phase: (k * 0.41) % 1 });
      else b.lane(back + 48, 28, fr > 0 ? -0.82 : 0.82);
    }
    if (way.length > 1) b.guide([[end + 40, 0], ...way.reverse(), [70, 0]]);
  }
  b.straight(90, { hw: W });
  return b;
}
export function routes() {
  const ROAD = FLAG.SURFACE | FLAG.RAIL | FLAG.MAGNET;
  return [
    // The Twin: the other strand of the twist. Narrower, and it has the strips.
    {
      name: 'The Twin',
      label: 'The Twin',
      from: 'twinA',
      to: 'twinB',
      side: 1,
      exitSide: 1,
      hw: 8,
      enterTo: 0.15,
      mergeFrom: 0.895,
      ai: 0.4,
      offset(t, f) {
        const hw = laneTaper(t, 0.036, 0.045, 8),
          apart = Math.min(1, Math.max(0, (t - 0.155) / 0.1), Math.max(0, (0.89 - t) / 0.1)),
          k = apart * apart * (3 - 2 * apart);
        return { lat: f.halfWidth + hw + k * (30 - f.halfWidth - 8), lift: 0, hw, flags: ROAD };
      },
      pads: [
        [0.3, 40, -0.5],
        [0.5, 40, 0.5],
        [0.7, 40, -0.5],
      ],
    },
    // The Girder: straight through the lattice the road goes round. Six metres wide, upside down, nothing either side.
    {
      name: 'The Girder',
      label: 'The Girder',
      from: 'latA',
      to: 'latB',
      side: 1,
      hw: 6,
      secret: true,
      ai: 0.1,
      flex: ['F'],
      build(b, flex) {
        b.enter(34, 44, { magnet: true });
        b.straight(300 + flex.F, { flex: 'F', magnet: true, rail: false });
        b.lane(200, 30, 0, 2);
        b.exit(44, 34, { magnet: true });
      },
    },
  ];
}
export const FLEX = ['A', 'B', 'C', 'D'];
export function layoutOpen() {
  return layout({ A: 0, B: 0, C: 0, D: 0, H: 0 });
}
export function build() {
  return buildClosed(layout, FLEX, 'H');
}
