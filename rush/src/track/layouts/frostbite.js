// FROSTBITE PEAKS — Boreas's circuit in the Crossroads Cup. The lake is the whole lake now, with holes in it and a road underneath;
// there is a low road under the chairlift and a slot through the seracs.
import { TrackBuilder, buildClosed, FLAG } from '../TrackBuilder.js';
import { laneTaper } from '../Routes.js';
import { W, NARROW, chicane, pipePads, dress } from './kit.js';
import { G_AIR } from '../constants.js';

// What the game needs to know about this circuit, all of it here: delete this file and the circuit is gone, copy it under a
// new name and there is another. `world` names the scenery and sky it is dressed in (a file in world/scenery, by its name in lower case); `theme` is anything
// this circuit changes or adds to that world. Bump `rev` when the road changes enough that old lap records mean nothing.
export const meta = {
  name: 'Frostbite Peaks',
  place: 'Boreas',
  blurb: 'The lake is the whole lake. Mind the holes; or do not.',
  laps: 2,
  colors: ['#7fe3ff', '#b78bff'],
  world: 'frostbite',
  // (haze: snow in the air all over this one, so the far shore and the mountains stand in it; the avalanche adds its own on top)
  theme: { gapClear: true, haze: { color: [0.74, 0.82, 0.91], density: 0.0013 }, extras: { kit: 'frostbite', show: 'avalanche' } },
};
function layout(flex) {
  const b = new TrackBuilder({ step: 1, halfWidth: W });
  b.start(0, 187, 0, 0);
  b.straight(200, { name: 'grid' });
  b.straight(60);
  b.lanes(52, [0.85, -0.85], 20, 10);
  b.slope(80, 7);
  b.turn(430, 120, { bank: 32, magnet: true, ease: 0.06, bankEase: 0.08, feature: 'spiral', name: 'Summit Spiral' });
  b.lane(720, 50, -0.85);
  b.lane(490, 50, -0.85);
  b.lane(260, 50, -0.85);
  b.lane(110, 40, 0.6); // the long way round the outside is the fast way
  b.slope(80, -7);
  b.straight(40 + flex.C, { flex: 'C', gates: true });
  b.slope(50, 6);
  // The Aurora Tube: a pipe of clear ice with the lights overhead. Any of it is road; the strips are up the walls and on the roof.
  b.toPipe(90, 13, 180);
  b.straight(150, { magnet: true, feature: 'pipe', name: 'Aurora Tube' });
  pipePads(b, 150, 13, [-85, 180, 85], 30); // walls and roof only
  b.toFlat(80);
  b.slope(50, -6);
  b.straight(40, { hw: 18 });
  b.turn(100, 115, { bank: 10, ice: true, feature: 'ice', name: 'Blackice Bend' });
  b.lane(150, 30, -0.8);
  b.lane(60, 30, 0.7);
  b.straight(40, { hw: W });
  b.toPipe(90, 12, 100);
  b.slope(70, -7.85, { magnet: true });
  b.turn(-50, 170, { magnet: true, feature: 'halfpipe', name: 'Avalanche Chute' });
  b.turn(100, 170, { magnet: true });
  b.pad(-150, 40, 8, 16);
  b.turn(-100, 170, { magnet: true });
  b.pad(-150, 40, -16, -8);
  b.turn(100, 170, { magnet: true });
  b.turn(-100, 170, { magnet: true });
  b.pad(-150, 40, 8, 16);
  b.turn(100, 170, { magnet: true });
  b.pad(-150, 40, -16, -8);
  b.turn(-100, 170, { magnet: true });
  b.pad(-150, 40, 8, 16);
  b.turn(50, 170, { magnet: true });
  b.slope(70, 7.85, { magnet: true });
  b.toFlat(90);
  // Where the road swings out round the seracs there is a slot straight through them, if you know where to look.
  // Serac Sweep: one long S between the ice stands before the road straightens for the Slot
  b.seg(380, { snake: [1, 18, 18], magnet: true, feature: 'snake', name: 'Serac Sweep' });
  b.lanes(320, [0.8, -0.8], 44, 146);
  b.straight(20 + flex.S, { flex: 'S', gates: true });
  dress(b, 20 + flex.S);
  b.mark('slotA');
  b.straight(120);
  chicane(b, 38, 100, 1, { bank: 40 });
  b.lane(200, 30, -0.8);
  b.lane(60, 30, 0.8);
  b.straight(140);
  b.mark('slotB');
  b.straight(110, { launch: 115, gates: true });
  b.slope(70, 10, { launch: 115 });
  b.straight(24, { launch: 115 });
  b.gap(180, { v0: 115, g: G_AIR, name: 'Crevasse Leap' });
  b.straight(50, { hw: 22, wide: true, rail: false, noRespawn: true });
  b.slope(150, -b.pitchDeg(), { hw: W, wide: true, noRespawn: true });
  b.slope(90, -4);
  b.turn(110, 160, { bank: 22, magnet: true, bumps: [1, 4] });
  b.lanes(250, [-0.85, -0.85], 34, 80);
  b.slope(90, 4);
  // Mirror Lake: the whole lake, not a lane across it. The anglers have cut holes; the curlers have not stopped for the race.
  b.straight(20 + flex.W, { flex: 'W', ice: true, hw: 44 });
  b.mark('lakeA');
  // MIRROR LAKE, all of it: ninety metres of ice from shore to shore. The line across it goes hard right and then half back
  // again, and where it first bends the ice has gone through: carry straight on from the shore without thinking and that is
  // where you are going. One hole, a big one, the shape the herd left it. What is under it is another road.
  // The straights are black ice. The two bends are where the mag-line runs under it, so the bends can be driven: the ice
  // will not carry a car round a right angle at this speed, and nobody brakes here.
  {
    const OUT = LAKE_OUT,
      l0 = b.points.length - 1;
    b.straight(110, { ice: true });
    b.turn(90, 185, { bank: 0, magnet: true });
    b.straight(70, { ice: true });
    b.turn(-45, 185, { bank: 0, magnet: true });
    b.straight(90, { ice: true });
    b.features.push({ type: 'ice', name: 'Mirror Lake', i0: l0, i1: b.points.length - 1 });
    // (back from the far shore, how far out from the line as a fraction of the room there is, radius)
    for (const [back, fr, r] of [
      [509, 0.742, 12],
      [526, 0.412, 9],
      [493, 0.97, 9],
      [495, 0.543, 8],
      [523, 0.75, 7],
    ])
      b.hole(back, fr * OUT, r, 'Under the Ice');
    b.holes.forEach((h) => {
      h.open = true;
    }); // a real opening in a sheet you can see through, not a mark on the road
    for (const [back, fr] of [
      [690, -0.9],
      [420, -0.94],
      [270, 0.92],
      [120, -0.9],
      [30, 0.86],
    ])
      b.obstacle(back, fr * OUT, 5, { kind: 'serac' });
    // the herd, crossing the far half: one behind another, the same slow walk, a calf in the middle of it
    b.obstacle(290, 0, 6, { kind: 'mammoth', amp: 0.74, period: 30 });
    b.obstacle(215, 0, 6, { kind: 'mammoth', amp: 0.74, period: 30, phase: 0.11 });
    b.obstacle(150, 0, 3.8, { kind: 'mammoth', amp: 0.74, period: 30, phase: 0.2 });
    b.obstacle(70, 0, 6, { kind: 'mammoth', amp: 0.66, period: 36, phase: 0.62 });
    b.guide([
      [730, 0],
      [620, -0.1 * OUT],
      [500, -0.46 * OUT],
      [380, -0.36 * OUT],
      [300, -0.1 * OUT],
      [235, 0.06 * OUT],
      [165, 0.38 * OUT],
      [90, 0.26 * OUT],
      [0, 0],
    ]);
    b.lane(690, 40, 0.04 * OUT);
    b.lane(400, 36, -0.34 * OUT);
    b.lane(120, 36, 0.34 * OUT);
  }
  b.straight(120, { ice: true, hw: W });
  b.turn(5, 220, { bank: 2 });
  b.mark('lakeB');
  b.straight(60, { hw: NARROW });
  b.loop(360, 34, { name: 'Glacier Loop' });
  b.straight(40);
  b.turn(30, 220, { bank: 8, hw: W });
  // The Chairlift, or under it: the Low Road stays on the valley floor past three strips and then goes straight up the headwall.
  b.straight(90); // room to see the fork coming
  b.mark('liftA');
  b.straight(170);
  b.slope(100, 30, { magnet: true, feature: 'ladder', name: 'Chairlift Climb', hw: 8 }); // a lift track, not a road: it narrows to two cars
  b.straight(264, { magnet: true, gates: true });
  b.lane(200, 40, 0.8);
  b.slope(100, -30, { magnet: true, hw: W });
  b.straight(124);
  b.mark('liftB');
  b.turn(-38, 190, { bank: 14 });
  b.straight(44); // settle before the rollers
  b.seg(280, { bumps: [2, 8], feature: 'rollers', name: 'Powder Rollers' });
  b.seg(130, { bumps: [1, 5], magnet: true });
  b.turn(38, 190, { bank: 14, magnet: true });
  b.seg(660, { snake: [1.5, 20, 22], magnet: true, feature: 'snake', name: 'Timber Slalom' }); // long sweeping esses
  b.lanes(580, [0.8, -0.8, 0.8], 44, 176);
  b.flexLift(80, 'H', flex.H);
  b.straight(30 + flex.A, { flex: 'A' });
  return b;
}
const LAKE_OUT = -1; // which side of the line is the outside of the lake's first bend
export function routes() {
  return [
    // Under the Ice: what is below the hole. An ICE CAVE (the owner, of the old flooded road seven metres down: "it it not nearly
    // deep enough", "it looks weirdly artifical down there, I want it to feel like we fell into a ice cave"). The road is not
    // drawn as a road (`hidden`): world/scenery/IceCave.js draws the cave round it, and the floor where this says the floor is.
    // In the order a car meets it (t, the share of the way from lakeA to lakeB; 845 m in all, so 0.01 is 8.5 m):
    //  · the hole (t 0.21-0.25) drops twenty-two metres (8 → -14) into a basin, a frozen pool, ninety metres across and as
    //    wide as anyone falls: a car leaves the hole going straight on while the lake bends right, so it comes down well out on
    //    the outside of the bend, the faster the further (at 112 m/s up to ninety metres out from the lake's middle line).
    //    Nothing is there before t 0.17: the cave's back wall (no road there either);
    //  · a funnel down a slope of ice (t 0.38-0.53) to the bottom, thirty-two metres under the lake (-24);
    //  · out under the lake's edge and up a tunnel (t 0.58-0.85), into a cut open to the sky, and up beside the circuit on the
    //    far shore, a lane alongside from 0.86 as before.
    {
      name: 'Under the Ice',
      label: 'Under the Ice',
      note: 'An ice cave · a little slower',
      from: 'lakeA',
      to: 'lakeB',
      exitSide: -1,
      hw: 10,
      under: true,
      hidden: true,
      mergeFrom: 0.86,
      offset(t, f) {
        const s = (a, b) => {
          const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
          return k * k * (3 - 2 * k);
        };
        const y = -14 - 10 * s(0.38, 0.53) + 32 * s(0.58, 0.85), // (the lake is at 8)
          fun = s(0.38, 0.56),
          out = s(0.56, 0.68),
          hw = t > 0.9 ? laneTaper(t, 1, 0.1, 9) : 46 + (13 - 46) * fun + (9 - 13) * out,
          lat = (-48 + 6 * fun) * (1 - out) - (f.halfWidth + hw) * out;
        return { lat, lift: y - 8, hw, flags: t < 0.165 ? 0 : FLAG.SURFACE | FLAG.RAIL };
      },
    },
    // The Low Road: level, three strips, and then the headwall at sixty degrees.
    {
      name: 'The Low Road',
      label: 'The Low Road',
      from: 'liftA',
      to: 'liftB',
      side: -1,
      hw: 8,
      ai: 0.35,
      flex: ['F', 'G'],
      build(b, flex) {
        b.enter(36, 128);
        b.straight(150 + flex.F, { flex: 'F' });
        b.lanes(140, [0.6, -0.6, 0.6], 28, 22, 2.2);
        b.slope(70, 60, { magnet: true });
        b.straight(110 + flex.G, { flex: 'G', magnet: true });
        b.slope(70, -60, { magnet: true });
        b.exit(70, 44);
      },
    },
    // The Slot: straight on where everyone else swings right. No rails, and barely wider than the car's shadow.
    {
      name: 'The Slot',
      label: 'The Slot',
      from: 'slotA',
      to: 'slotB',
      side: -1,
      hw: 6.5,
      secret: true,
      ai: 0.1,
      flex: ['F'],
      build(b, flex) {
        b.enter(40, 46);
        b.straight(20 + flex.F, { flex: 'F', rail: false });
        b.lane(26, 22, 0, 2);
        b.straight(40, { rail: false });
        b.exit(46, 40);
      },
    },
  ];
}
export const FLEX = ['A', 'C', 'S', 'W'];
export function layoutOpen() {
  return layout({ A: 0, C: 0, S: 0, W: 0, H: 0 });
}
export function build() {
  return buildClosed(layout, FLEX, 'H');
}
