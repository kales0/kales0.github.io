// DREADNOUGHT RUN — the Frontier Cup's circuit in high orbit. Off the carrier's catapult, across the gun deck of a battleship
// between its turrets as they fire, once round the outside of its hull, out of the bow gun on to an asteroid, and back.
// (Broadside Belt, of the Outlands Cup, is the first draft of this lap: narrower, and the guns kept their own time.)
import { TrackBuilder, buildClosed, FLAG } from '../TrackBuilder.js';
import { laneTaper } from '../Routes.js';
import { W, NARROW, pipePads, dress } from './kit.js';
import { G_AIR } from '../constants.js';

// What the game needs to know about this circuit, all of it here: delete this file and the circuit is gone, copy it under a
// new name and there is another. `world` names the scenery and sky it is dressed in (a file in world/scenery, by its name in lower case); `theme` is anything
// this circuit changes or adds to that world. Bump `rev` when the road changes enough that old lap records mean nothing.
export const meta = {
  name: 'Dreadnought Run',
  place: 'Maelor High Orbit',
  blurb: "Across a battleship's gun deck while it fires, round its hull, and out of the bow gun.",
  laps: 2,
  colors: ['#ff5a4a', '#ffc94a'],
  world: 'dreadnought',
  rev: 3,
  theme: { gapClear: true, extras: { kit: 'dreadnought', show: 'broadside', noPiers: true, noSpouts: true } },
};

function layout(flex) {
  const b = new TrackBuilder({ step: 1, halfWidth: W });
  b.start(0, 600, 0, 0);
  // THE LAP, clockwise. Off the carrier's bow by catapult; east the whole length of the battleship (along her gun deck while
  // she fires, once round her hull, through the loop on her conning tower, and off her bow gun on to Old Pockmark). On the
  // rock: through the Borehole, round the wall of the crater, and off its rim down into the Impact Basin; then west,
  // round the mining auger, over the rollers and the ejecta, and off the rock at escape velocity; in on the tractor beam;
  // and the long way round on to the stern of the carrier.
  // 1 — the carrier: the grid is her flight deck, and the way off it is the catapult.
  b.straight(200, { name: 'grid' });
  b.straight(60);
  b.lanes(52, [-0.85, 0.85], 20, 10);
  b.straight(100, { launch: 112, gates: true, hw: 8.5 });
  b.slope(60, 9, { launch: 112 });
  b.straight(20, { launch: 112 });
  b.gap(170, { v0: 112, g: G_AIR, name: 'Catapult', boom: true });
  b.straight(40, { hw: 20, wide: true, rail: false, noRespawn: true });
  b.slope(110, -b.pitchDeg(), { hw: W, wide: true, noRespawn: true });
  b.turn(90, 190, { bank: 32, magnet: true });
  b.lanes(190, [-0.85, -0.85], 34, 60);
  // 2 — THE GUN DECK. Eighty metres of armour plate, and it is in use: the turrets (six a side, the ones that fire) stand in it
  // and are things to hit. Nothing else is on it: this deck is for driving down between guns that are firing.
  b.straight(30 + flex.B, { flex: 'B' });
  dress(b, 30 + flex.B);
  b.straight(70, { hw: 40, magnet: true });
  b.straight(300, { magnet: true, feature: 'deck', name: 'Gun Deck' });
  {
    const way = [];
    for (let i = 0; i < 6; i++) for (const k of [-1, 1]) b.obstacle(300 - (8 + i * 48 + (k > 0 ? 14 : 0)), k * 1.056, 11, { kind: 'turret' });
    for (let i = 0; i < 5; i++) {
      const back = 300 - (36 + i * 48),
        side = i % 2 ? 1 : -1;
      b.lane(back + 14, 26, -side * 0.52);
      way.push([back, i % 2 === 0 ? side * 0.3 : -side * 0.26]);
    }
    b.guide([[330, 0], ...way, [0, 0]]);
  }
  b.straight(70, { hw: W, magnet: true });
  // 3 — Keelhaul (once round her hull), the Conning Loop, and the Bow Gun: fired off the end of her, across to the rock.
  b.orbit(820, 1, 26, { name: 'Keelhaul' });
  b.pad(-640, 50, 3, 10);
  b.pad(-260, 50, -10, -3);
  b.straight(80, { hw: NARROW });
  b.lane(70, 40, 0.7);
  b.loop(360, 30, { name: 'Conning Loop' });
  b.straight(60, { hw: W });
  b.straight(120, { launch: 110, gates: true, magnet: true, hw: 8.5 });
  b.slope(80, 30, { launch: 110, magnet: true });
  b.straight(20, { launch: 110, magnet: true });
  b.gap(260, { v0: 110, g: G_AIR, name: 'Bow Gun', boom: true });
  b.straight(50, { hw: 22, wide: true, rail: false, noRespawn: true, magnet: true });
  b.slope(160, -b.pitchDeg(), { hw: W, wide: true, noRespawn: true, magnet: true });
  // 4 — Old Pockmark. You come down at the mouth of the Borehole, which the miners left: strips on the walls and the roof…
  b.straight(50, { magnet: true });
  b.toPipe(120, 13, 180);
  b.seg(440, { snake: [1, 30, 0], magnet: true, feature: 'pipe', name: 'The Borehole' });
  pipePads(b, 440, 13, [180, -100, 78, 140, -140, -78]);
  b.toFlat(120);
  // …and out of it on to the Crater Rim: half way round the inside of the crater wall, sixty degrees over (down in the bottom of
  // the bowl, inside the road, there is a tighter line with the strips on it: see routes).
  // (a fork is seen coming: two hundred metres of level road out of the pipe before the Sump leaves, and as much again
  //  before the road tips over into the crater. It used to leave sixty metres out of the pipe, on the lip of the drop.)
  b.straight(200, { hw: 18, magnet: true });
  b.mark('rimA');
  b.straight(200, { hw: 18, magnet: true });
  b.turn(180, 160, { bank: 60, magnet: true, ease: 0.08, bankEase: 0.1, feature: 'wall', name: 'Crater Rim', hw: 18 });
  b.lane(420, 44, -0.7);
  b.lane(170, 44, -0.7);
  b.straight(110, { hw: 18, magnet: true });
  b.mark('rimB');
  // …and off the rim straight down into the Impact Basin: fifty degrees, down the wall of the crater and up the far side.
  b.straight(40, { hw: W, magnet: true });
  b.slope(100, -50, { magnet: true, feature: 'plunge', name: 'Impact Basin', hw: 8.5 });
  b.straight(150, { magnet: true });
  b.lane(140, 50, -0.8);
  b.lane(140, 50, 0.8);
  b.slope(100, 50, { magnet: true, hw: W });
  // 5 — west. The Auger: the miners' drill, still turning, and the road goes once round it.
  b.straight(70, { hw: NARROW, gates: true });
  b.helix(380, 1, 32, 1, { name: 'The Auger' });
  b.pad(-300, 50, -5, 5);
  b.pad(-120, 50, -5, 5);
  b.straight(70, { hw: W });
  b.lane(60, 40, -0.8);
  b.seg(260, { bumps: [2, 8], feature: 'rollers', name: 'Regolith Rollers' });
  b.seg(130, { bumps: [1, 5], magnet: true });
  b.straight(110);
  b.mark('ejA');
  b.straight(120);
  b.seg(420, { snake: [0.5, -64, -14], magnet: true, feature: 'snake', name: 'Ejecta Field' }); // (one long bulge to the left: the furrow runs straight, on the right, and the two never touch)
  b.lanes(360, [0.8, -0.8], 44, 150);
  b.straight(140);
  b.mark('ejB');
  // 6 — off the rock at Escape Velocity, and in on the Tractor Beam, which turns you over twice on the way.
  b.straight(30 + flex.D, { flex: 'D' });
  dress(b, 30 + flex.D, { flip: true });
  b.straight(100, { launch: 112, gates: true, hw: 8.5 });
  b.slope(60, 12, { launch: 112 });
  b.straight(20, { launch: 112 });
  b.gap(200, { v0: 112, g: G_AIR, name: 'Escape Velocity' });
  b.straight(40, { hw: 20, wide: true, rail: false, noRespawn: true });
  b.slope(120, -b.pitchDeg(), { hw: W, wide: true, noRespawn: true });
  b.turn(-70, 180, { bank: 30, magnet: true });
  b.lanes(170, [0.85, 0.85], 34, 60);
  b.straight(30 + flex.C, { flex: 'C' });
  dress(b, 30 + flex.C);
  b.straight(40, { gates: true, hw: NARROW });
  b.slope(100, 18, { magnet: true });
  b.corkscrew(420, 2, { name: 'Tractor Beam' });
  b.slope(100, -18, { magnet: true });
  // 7 — the Recovery Turn: all the way round astern of her, and then dead level up the wake and over the round-down on to the
  // deck. (Whatever height the lap has left to find, it finds before the turn: nothing about a carrier landing is uphill.)
  b.flexLift(170, 'H', flex.H, { magnet: true });
  b.straight(50, { hw: 17 });
  b.turn(160, 150, { bank: 44, magnet: true, feature: 'hairpin', name: 'Recovery Turn', hw: 15 });
  b.lane(330, 40, -0.75);
  b.lane(200, 40, -0.75);
  b.lane(80, 40, -0.75);
  // (in over her stern six metres up, clear of the tractor emitter that stands on the centre line there, and down on to the deck)
  b.straight(150, { hw: W, gates: true });
  b.lanes(120, [0.6, -0.6], 30, 30);
  b.seg(100, { lift: -6, magnet: true });
  b.straight(30 + flex.A, { flex: 'A' });
  dress(b, 30 + flex.A);
  return b;
}
export function routes() {
  const ROAD = FLAG.SURFACE | FLAG.RAIL | FLAG.MAGNET;
  return [
    // The Sump: the bottom of the crater bowl, inside the road and below it. Tighter, and strips the whole way.
    {
      name: 'The Sump',
      label: 'The Sump',
      note: 'Tighter · boosted',
      from: 'rimA',
      to: 'rimB',
      side: 1,
      exitSide: 1,
      hw: 8,
      enterTo: 0.1,
      mergeFrom: 0.9,
      ai: 0.4,
      offset(t, f) {
        const hw = laneTaper(t, 0.04, 0.05, 8),
          apart = Math.min(1, Math.max(0, (t - 0.11) / 0.1), Math.max(0, (0.89 - t) / 0.1)),
          k = apart * apart * (3 - 2 * apart);
        return { lat: f.halfWidth + hw + k * 5, lift: 0, hw, flags: ROAD };
      },
      pads: [
        [0.24, 50, 0],
        [0.44, 50, 0],
        [0.64, 50, 0],
      ],
    },
    // The Furrow: straight through the Ejecta Field where the road goes round. Six and a half metres, no rails, and it is not smooth.
    {
      name: 'The Furrow',
      label: 'The Furrow',
      from: 'ejA',
      to: 'ejB',
      side: 1,
      hw: 6.5,
      secret: true,
      ai: 0.1,
      flex: ['F'],
      build(b, flex) {
        b.enter(40, 50, { magnet: true });
        b.straight(120 + flex.F, { flex: 'F', magnet: true, rail: false });
        b.lane(100, 50, 0, 2);
        b.seg(140, { bumps: [1, 4], magnet: true, rail: false });
        b.straight(90, { rail: false, magnet: true }); // (so the kick is over well before the road comes back alongside)
        b.lane(60, 30, 0, 2);
        b.exit(50, 40, { magnet: true });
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
