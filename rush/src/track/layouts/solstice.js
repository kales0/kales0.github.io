// SOLSTICE CIRCUIT — Halcyon's circuit in the Crossroads Cup (it replaced a narrower first draft of the same lap): a wider road with strips you have to aim for,
// a square to cross, a road over the Barrel and a way through the inside of the hairpin.
import { TrackBuilder, buildClosed } from '../TrackBuilder.js';
import { W, NARROW, pipePads, dress } from './kit.js';
import { DEG } from '../../core/math.js';
import { G_AIR } from '../constants.js';

// What the game needs to know about this circuit, all of it here: delete this file and the circuit is gone, copy it under a
// new name and there is another. `world` names the scenery and sky it is dressed in (a file in world/scenery, by its name in lower case); `theme` is anything
// this circuit changes or adds to that world. Bump `rev` when the road changes enough that old lap records mean nothing.
export const meta = {
  name: 'Solstice Circuit',
  place: 'Halcyon',
  blurb: 'A golden bay, a city crossed on the ceiling, a cannon, and more than one way round.',
  laps: 2,
  colors: ['#ffc247', '#3fd0ff'],
  world: 'solstice',
  theme: { gapClear: true, extras: { kit: 'solstice', show: 'serpent' } },
};
function layout(flex) {
  const b = new TrackBuilder({ step: 1, halfWidth: W });
  const jump = (h, v0, name, boom = false) => b.gap(h, { v0, g: G_AIR, name, boom });
  b.start(0, 275, 0, 0);
  b.straight(230, { name: 'grid' });
  b.straight(80);
  b.lanes(70, [-0.85, 0, 0.85], 18, 8);
  b.slope(130, -62, { magnet: true, feature: 'plunge', name: 'The Plunge' });
  b.straight(110, { magnet: true });
  b.lane(100, 44, -0.8);
  b.lane(100, 44, 0.8); // the fast lines are the edges; the middle of the trough has nothing
  b.slope(170, 62, { magnet: true, gates: true });
  b.straight(70, { hw: NARROW });
  b.loop(820, 38, { name: 'Solar Crown' });
  b.lane(560, 60, 0.75);
  b.lane(260, 50, -0.75);
  b.straight(60, { hw: W });
  b.turn(78, 250, { bank: 26, bumps: [2, 6], magnet: true });
  b.lanes(300, [-0.85, -0.85, -0.85], 34, 62); // round the outside: further, and faster
  b.straight(40);
  b.slope(60, 10, { hw: NARROW });
  b.corkscrew(460, 3, { name: 'Triple Helix' });
  b.slope(60, -10, { hw: W });
  b.turn(-28, 300, { bank: 18, sway: [1, 8], magnet: true });
  b.turn(118, 165, { bank: 34, bumps: [2, 5], magnet: true });
  b.lanes(290, [-0.85, 0, 0.85], 30, 80);
  b.straight(40 + flex.B, { flex: 'B' });
  b.straight(110, { launch: 112, gates: true });
  b.slope(70, 11, { launch: 112 });
  b.straight(24, { launch: 112 });
  jump(210, 112, 'Skipping Stone');
  b.straight(50, { hw: 22, wide: true, rail: false, noRespawn: true });
  b.slope(150, -b.pitchDeg(), { hw: W, wide: true, noRespawn: true });
  b.mark('cutA');
  b.straight(90);
  b.turn(-172, 92, { bank: 44, feature: 'hairpin', name: 'Amber Hairpin' });
  b.lanes(230, [0.85, 0.85], 34, 70);
  b.straight(84);
  b.mark('cutB');
  b.seg(150, { roll: 180, magnet: true, gates: true, feature: 'switch', name: 'Gravity Switch' });
  b.straight(130, { magnet: true });
  b.lanes(120, [0.85, 0, -0.85], 26, 16);
  b.seg(160, { yaw: 24, magnet: true, bumps: [2, 5], feature: 'ceiling', name: 'Upside-Down Mile' });
  b.straight(110, { magnet: true });
  b.lanes(100, [-0.85, 0, 0.85], 22, 12);
  b.seg(150, { roll: 180, magnet: true, gates: true, feature: 'switch', name: 'Gravity Switch' });
  b.straight(40);
  b.slope(70, -4.6);
  b.turn(-200, 160, { bank: 38, magnet: true, ease: 0.1, bankEase: 0.14, feature: 'spiral', name: 'The Maelstrom' });
  b.lane(380, 50, 0.85);
  b.lane(180, 40, 0.3);
  b.turn(-262, 104, { bank: 50, magnet: true, ease: 0.1, bankEase: 0.12 });
  b.lane(300, 50, 0.85);
  b.lane(120, 40, -0.6);
  b.slope(70, 4.6);
  b.straight(40 + flex.C, { flex: 'C' });
  b.straight(150, { launch: 128, gates: true, magnet: true, hw: 8 }); // the barrel: two cars wide
  b.slope(115, 34, { launch: 128, magnet: true });
  b.straight(30, { launch: 128, magnet: true });
  jump(380, 128, 'The Cannon', true);
  b.straight(140, { hw: 30, wide: true, rail: false, noRespawn: true });
  b.slope(200, -b.pitchDeg(), { hw: 38, wide: true });
  // THE LANTERN PARADE. The landing runs out on to the festival quay, a hundred metres wide and a third of a mile long, and
  // the parade has not stopped for the race: round the Great Fountain, then through the dragons and the lantern carp as
  // they cross. The arrows on the ground are the line; nothing makes you take it.
  b.seg(560, { snake: [1, 34, 0], hw: 46, feature: 'plaza', name: 'Lantern Parade' });
  for (const [back, fr] of [
    [540, -0.92],
    [510, 0.92],
    [470, -0.95],
    [440, 0.95],
    [90, -0.95],
    [60, 0.95],
    [30, -0.92],
  ])
    b.obstacle(back, fr, 3.4, { kind: 'stall' });
  b.obstacle(400, -0.12, 10, { kind: 'fountain' });
  b.obstacle(300, 0, 6.5, { kind: 'koi', amp: 0.62, period: 23, phase: 0.2 });
  b.obstacle(225, 0, 5, { kind: 'dragon', body: 3, amp: 0.8, period: 27 });
  b.obstacle(150, 0, 5, { kind: 'dragon', body: 3, amp: 0.8, period: 31, phase: 0.5 });
  b.obstacle(85, 0, 6.5, { kind: 'koi', amp: 0.7, period: 25, phase: 0.72 });
  b.guide([
    [590, 0],
    [500, 0.05],
    [400, 0.42],
    [300, 0.1],
    [225, -0.3],
    [150, 0.3],
    [85, -0.05],
    [0, 0],
  ]);
  b.lane(455, 30, 0.8);
  b.lane(350, 30, -0.75);
  b.lane(262, 30, 0.1);
  b.lane(188, 30, -0.8);
  b.lane(118, 30, 0.8);
  b.lane(36, 30, 0);
  b.straight(80, { hw: W });
  b.turn(-68, 220, { bank: 28, bumps: [1, 7], magnet: true, hw: NARROW });
  b.straight(60);
  b.lane(50, 30, 0.7);
  b.loop(340, -34, { name: 'Trinity I' });
  b.straight(30);
  b.loop(280, -34, { name: 'Trinity II' });
  b.straight(30);
  b.loop(220, -34, { name: 'Trinity III' });
  b.straight(30);
  b.seg(520, { yaw: -14, snake: [1, 20, 22], bumps: [2, 3], magnet: true, hw: W, feature: 'snake', name: 'Serpent Run' }); // one long S at these speeds, not three quick ones
  b.lanes(420, [0.8, -0.8], 44, 216);
  b.straight(80); // room to see the fork coming
  b.mark('barrelA');
  b.straight(170);
  b.toPipe(130, 13, 180);
  b.straight(600, { magnet: true, feature: 'pipe', name: 'The Barrel' });
  pipePads(b, 600, 13, [180, -112, 88, 150, -150, -78, 112, 180]); // walls and roof only
  b.toFlat(130);
  b.straight(150);
  b.mark('barrelB');
  b.toPipe(90, 12, 100);
  b.slope(50, -3.2, { magnet: true });
  b.turn(-42, 150, { magnet: true, feature: 'halfpipe', name: 'The Bobsled' });
  b.turn(78, 150, { magnet: true });
  b.turn(-88, 150, { magnet: true });
  b.turn(36, 150, { magnet: true });
  b.slope(50, 3.2, { magnet: true });
  b.toFlat(90);
  b.straight(24 + flex.D, { flex: 'D', gates: true });
  b.seg(220, { bumps: [2, 8], feature: 'rollers', name: 'The Rollers' }); // nothing overhead where the cars leave the ground
  b.seg(150, { bumps: [1, 6], magnet: true });
  b.turn(-104, 135, { bank: 40, bumps: [1, 5], magnet: true });
  b.lanes(200, [0.85, 0.85], 34, 60);
  // the long southern leg is a slalom between the harbour lights now, strips on alternate sides
  b.straight(40);
  b.seg(660, { snake: [1.5, 20, 22], magnet: true, feature: 'snake', name: 'Harbour Slalom' });
  b.lanes(580, [0.8, -0.8, 0.8], 44, 176);
  b.straight(50 + flex.E, { flex: 'E', gates: true });
  b.lanes(130, [0.8, -0.8, 0.8], 24, 22);
  b.turn(-58, 110, { bank: 40, magnet: true });
  b.straight(50, { hw: NARROW });
  b.seg(110, { roll: -90, magnet: true });
  b.straight(280, { magnet: true, gates: true, feature: 'wall', name: 'Cliffhanger' });
  b.lane(230, 40, -0.8);
  b.lane(110, 40, 0.8); // high on the wall, then low
  b.seg(110, { roll: 90, magnet: true });
  b.turn(-18, 260, { bank: 14, sway: [1, 10], magnet: true });
  b.corkscrew(200, 1, { name: 'Victory Roll' });
  b.straight(24 + flex.A, { flex: 'A', gates: true });
  if (flex.A > 150) b.lanes(flex.A - 6, [-0.8, 0, 0.8, 0, -0.8], 26, (flex.A - 140) / 5);
  b.straight(50, { hw: W });
  b.slope(120, 78, { magnet: true, feature: 'ladder', name: 'Sky Ladder' });
  b.straight(100 + flex.H, { magnet: true, flex: 'H' });
  b.lanes(90, [-0.8, 0.8], 30, 20);
  b.slope(120, -78, { magnet: true });
  b.straight(60);
  return b;
}
/** The roads that leave the circuit and come back. */
export function routes() {
  return [
    // Over the Barrel: the same half mile, in the open, on top of the pipe. No rails, four strips, a long way down.
    {
      name: 'Over the Barrel',
      label: 'Over the Barrel',
      from: 'barrelA',
      to: 'barrelB',
      side: 1,
      hw: 8,
      ai: 0.3,
      flex: ['F'],
      build(b, flex) {
        b.enter(36, 84);
        // up first, beside the pipe, and only then across on to the top of it: nothing of this road is ever in the other's way
        b.seg(96, { shift: 16, lift: 27, magnet: true }); // (and well out to the side while it does: the pipe's wall is still curling up)
        b.seg(170, { shift: -(W + 24), lift: 3.5, magnet: true }); // on top of the pipe and inside the brass rings
        b.straight(60, { magnet: true });
        b.straight(300 + flex.F, { flex: 'F', rail: false });
        b.lanes(330, [-0.4, 0.4, -0.4, 0.4], 40, 44, 2.2);
        b.straight(60, { magnet: true });
        b.seg(170, { shift: W + 24, lift: -3.5, magnet: true });
        b.seg(96, { shift: -16, lift: -27, magnet: true });
        b.exit(30, 44);
      },
    },
    // Lantern Cut: inside the hairpin, over the water, half as wide and with nothing to stop a car going in.
    {
      name: 'Lantern Cut',
      label: 'Lantern Cut',
      from: 'cutA',
      to: 'cutB',
      side: -1,
      hw: 6.5,
      secret: true,
      ai: 0.12,
      flex: ['P', 'M'],
      build(b, flex) {
        b.enter(36, 40);
        b.lane(30, 26, 0, 2);
        b.straight(4 + flex.P, { flex: 'P' });
        b.turn(-80, 58, { bank: 34, magnet: true, openL: true }); // a rail on the outside only
        b.straight(14 + flex.M, { flex: 'M', openL: true });
        b.lane(26, 22, -0.2, 2);
        b.turn(-92, 58, { bank: 34, magnet: true, openL: true });
        b.exit(40, 36);
        b.lane(70, 26, 0, 2);
      },
    },
  ];
}
export const FLEX = ['A', 'C', 'D', 'E'];
export function layoutOpen() {
  return layout({ A: 0, B: 0, C: 0, D: 0, E: 0, H: 0 });
}
export function build() {
  return buildClosed(layout, FLEX, 'H');
}
