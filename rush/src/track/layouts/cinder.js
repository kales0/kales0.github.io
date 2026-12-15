// CINDER CROWN — Kessra's circuit in the Crossroads Cup. A cutback between the switchbacks, a high and a low line round the caldera,
// a ramp at the lip of the Magma Dive, and the cavern opened out wall to wall.
import { TrackBuilder, buildClosed } from '../TrackBuilder.js';
import { W, NARROW, pipePads, dress } from './kit.js';
import { G_AIR } from '../constants.js';
import { DEG } from '../../core/math.js';

// What the game needs to know about this circuit, all of it here: delete this file and the circuit is gone, copy it under a
// new name and there is another. `world` names the scenery and sky it is dressed in (a file in world/scenery, by its name in lower case); `theme` is anything
// this circuit changes or adds to that world. Bump `rev` when the road changes enough that old lap records mean nothing.
export const meta = {
  name: 'Cinder Crown',
  place: 'Kessra',
  blurb: 'A cutback, a high line and a low one, and a ramp nobody mentions.',
  laps: 2,
  colors: ['#ff6a1f', '#ffd23f'],
  world: 'cinder',
  theme: { gapClear: true, extras: { kit: 'cinder', show: 'dragon' } },
};
function layout(flex) {
  const b = new TrackBuilder({ step: 1, halfWidth: W });
  b.start(0, 150, 0, 0);
  b.straight(200, { name: 'grid' });
  b.straight(60);
  b.lanes(52, [-0.85, 0.85], 20, 10);
  b.slope(50, 8);
  // Brimstone Reach: a clear run to get the field sorted out. Nothing stands in the road this early in a race.
  b.straight(60, { hw: 20 });
  b.straight(180, { feature: 'reach', name: 'Brimstone Reach' });
  b.lanes(150, [-0.6, 0.6], 26, 40);
  b.straight(60, { hw: W });
  // The Switchbacks, or the Cutback: straight up the slope between them, no rails, half the distance.
  b.straight(60, { hw: W }); // room to see the fork coming (the twist before it is straight too)
  b.mark('cutA');
  b.straight(170);
  b.turn(170, 72, { bank: 42, magnet: true, feature: 'hairpin', name: 'Ember Switchbacks' });
  b.lanes(170, [-0.85, -0.85], 30, 60);
  b.straight(110);
  b.lanes(100, [0.8, 0, -0.8], 22, 12);
  b.turn(-170, 72, { bank: 42, magnet: true });
  b.lanes(170, [0.85, 0.85], 30, 60);
  b.slope(50, -8);
  b.straight(84);
  b.mark('cutB');
  // Caldera Ring: wide enough now for a high line and a low one. High is further and has the long strips.
  b.turn(270, 210, { bank: 62, magnet: true, ease: 0.08, bankEase: 0.1, hw: 17, feature: 'wall', name: 'Caldera Ring' });
  b.lane(820, 60, -0.88);
  b.lane(520, 60, -0.88);
  b.lane(220, 60, -0.88);
  b.lane(670, 24, 0.85, 2);
  b.lane(370, 24, 0.85, 2);
  b.turn(90, 100, { bank: 40, magnet: true, hw: W });
  b.mark('leapA');
  b.straight(130);
  b.slope(110, -55, { magnet: true, feature: 'plunge', name: 'Magma Dive' });
  b.straight(110, { magnet: true });
  b.lane(100, 44, -0.8);
  b.lane(100, 44, 0.8);
  b.slope(140, 51, { magnet: true });
  b.straight(100, { magnet: true });
  b.mark('leapB');
  b.toPipe(120, 13, 180);
  b.seg(480, { yaw: -30, magnet: true, feature: 'pipe', name: 'Hellmouth' });
  pipePads(b, 480, 13, [180, -105, 80, 145, -145, -78]); // walls and roof only
  b.toFlat(120);
  b.slope(60, 4);
  b.turn(-90, 150, { bank: 26 });
  b.straight(40 + flex.B, { flex: 'B' });
  dress(b, 40 + flex.B);
  b.straight(120, { launch: 100, hw: 8.5, gates: true, magnet: true });
  b.slope(120, 65, { launch: 100, magnet: true });
  b.straight(20, { launch: 100, magnet: true });
  b.gap(220, { v0: 100, g: G_AIR, name: 'Eruption', boom: true });
  b.straight(60, { hw: 26, wide: true, rail: false, noRespawn: true, magnet: true });
  b.slope(210, -b.pitchDeg(), { hw: W, wide: true, noRespawn: true, magnet: true });
  b.straight(50);
  b.turn(-60, 170, { bank: 22 });
  // GLOWSTONE DEEP is where the magma crabs live. The cavern is eighty metres across and bends; the crabs cross it, slowly,
  // and they are the only thing in the road. The studs are the line.
  {
    const c0 = b.points.length - 1;
    b.straight(90, { hw: 40 });
    b.seg(460, { snake: [1, 26, 0] });
    b.straight(30 + flex.D, { flex: 'D' });
    b.straight(90, { hw: NARROW });
    b.features.push({ type: 'cave', name: 'Glowstone Deep', i0: c0, i1: b.points.length - 1 });
    // what lives here, end to end however long it comes out: crabs crossing every hundred metres or so, and nothing else in the road
    const way = [],
      end = 560 + Math.max(0, flex.D);
    for (let back = 130, k = 0; back < end; back += 70, k++) {
      way.push([back, k % 2 ? 0.3 : -0.3]);
      // no two alike: they start from opposite sides, keep different time, and each sits still at the wall for its own share of it
      if (k % 3 !== 1)
        b.obstacle(back, 0, 6, {
          kind: 'crab',
          amp: 0.76,
          period: 20 + ((k * 7) % 5) * 4,
          phase: (k % 2 ? 0.5 : 0) + ((k * 0.13) % 0.3),
          rest: [0.3, 0.55, 0.2, 0.65, 0.42][k % 5],
        });
      else b.lane(back + 14, 28, k % 2 ? -0.7 : 0.7);
    }
    if (way.length > 1) b.guide([[end + 40, 0], ...way.reverse(), [70, 0]]);
  }
  b.seg(100, { roll: 90, magnet: true });
  b.straight(260, { magnet: true, gates: true, feature: 'wall', name: 'Cinder Wall' });
  b.lane(210, 40, -0.8);
  b.lane(100, 40, 0.8);
  b.seg(100, { roll: -90, magnet: true });
  b.seg(260, { bumps: [2, 9], feature: 'rollers', name: "Dragon's Spine" });
  b.seg(130, { bumps: [1, 6], magnet: true });
  b.straight(60, {});
  b.loop(400, -34, { name: 'Firefall Loop' });
  b.straight(40);
  b.turn(-40, 200, { bank: 16, hw: W });
  b.seg(660, { snake: [1.5, 20, 24], magnet: true, feature: 'snake', name: 'Ash Slalom' }); // long sweeping esses
  b.lanes(580, [0.8, -0.8, 0.8], 44, 176);
  b.turn(-110, 150, { bank: 34, magnet: true });
  // Brimstone Vents: the flank is venting. Four fumaroles in the road, and a strip in the lee of each
  b.straight(60, { hw: 22 });
  b.straight(180 + flex.E, { flex: 'E', feature: 'vents', name: 'Brimstone Vents' });
  b.obstacle(190, -0.55, 4.5, { kind: 'vent' });
  b.obstacle(135, 0.5, 4.5, { kind: 'vent' });
  b.obstacle(80, -0.15, 4.5, { kind: 'vent' });
  b.obstacle(28, 0.62, 4.5, { kind: 'vent' });
  b.lane(160, 26, 0.55);
  b.lane(104, 26, -0.6);
  b.lane(50, 26, 0.75);
  b.straight(60, { hw: W });
  b.straight(100, { launch: 110, gates: true });
  b.slope(60, 10, { launch: 110 });
  b.straight(20, { launch: 110 });
  b.gap(150, { v0: 110, g: G_AIR, name: 'Lava Hop' });
  b.straight(40, { hw: 20, wide: true, rail: false, noRespawn: true });
  b.slope(120, -b.pitchDeg(), { hw: W, wide: true, noRespawn: true });
  b.turn(-30, 220, { bank: 12 });
  b.flexLift(170, 'H', flex.H, { magnet: true });
  b.straight(30 + flex.A, { flex: 'A' });
  dress(b, 30 + flex.A, { flip: true });
  return b;
}
export function routes() {
  return [
    // The Cutback: where the road doubles back twice to gain height, an old cinder track goes more or less straight up between
    // the hairpins. Half the distance, and loose underfoot: slow, unless you have boost to spend on it.
    {
      name: 'The Cutback',
      label: 'The Cutback',
      note: 'Loose cinders · boost through',
      from: 'cutA',
      to: 'cutB',
      side: 1,
      exitSide: -1,
      hw: 7.5,
      ai: 0.15,
      rough: 0.7,
      flex: ['P', 'M', 'H'],
      build(b, flex) {
        b.enter(34, 100);
        b.seg(30, { lift: 6, magnet: true });
        b.straight(2 + flex.P, { flex: 'P' });
        // it climbs hard as it turns, so it is well over the middle leg of the switchbacks by the time it crosses it
        b.turn(128, 46, { bank: 36, magnet: true, lift: 28 });
        b.flexLift(40, 'H', flex.H, { magnet: true });
        b.straight(30 + flex.M, { flex: 'M' });
        b.slope(30, -8); // level before the last turn, so it comes alongside at the road's own height
        b.turn(-128, 46, { bank: 36, magnet: true });
        b.exit(8, 26);
      },
    },
    // Leap of Faith: everyone else rides the Magma Dive down. At the lip, hard against the right-hand rail, there is a ramp
    // that does the same two hundred metres without touching anything.
    {
      name: 'Leap of Faith',
      label: 'Leap of Faith',
      from: 'leapA',
      to: 'leapB',
      side: 1,
      hw: 10,
      secret: true,
      ai: 0.08,
      flex: ['P', 'H'],
      build(b, flex) {
        b.enter(44, 36);
        b.straight(4 + flex.P, { flex: 'P', launch: 110 });
        b.slope(30, -20, { launch: 110 });
        b.gap(196, { v0: 110, g: 26, name: 'Leap of Faith' });
        b.straight(30, { hw: 13, wide: true, rail: false, noRespawn: true, magnet: true });
        b.slope(84, -4 - b.pitchDeg(), { hw: 10, magnet: true, noRespawn: true });
        b.flexLift(50, 'H', flex.H, { magnet: true });
        b.exit(12, 32, { magnet: true });
      },
    },
  ];
}
export const FLEX = ['A', 'B', 'D', 'E'];
export function layoutOpen() {
  return layout({ A: 0, B: 0, D: 0, E: 0, H: 0 });
}
export function build() {
  return buildClosed(layout, FLEX, 'H');
}
