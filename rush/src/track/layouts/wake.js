// LEVIATHAN'S WAKE — the Frontier Cup's circuit on Boreas: the sea ice is breaking up, and what lives under it is coming
// through. (Leviathan Sound, of the Outlands Cup, is the first draft of this lap.)
import { TrackBuilder, buildClosed, FLAG } from '../TrackBuilder.js';
import { laneTaper } from '../Routes.js';
import { W, NARROW, pipePads, dress, chicane } from './kit.js';
import { G_AIR } from '../constants.js';
import { DEG } from '../../core/math.js';

// What the game needs to know about this circuit, all of it here: delete this file and the circuit is gone, copy it under a
// new name and there is another. `world` names the scenery and sky it is dressed in (a file in world/scenery, by its name in lower case); `theme` is anything
// this circuit changes or adds to that world. Bump `rev` when the road changes enough that old lap records mean nothing.
export const meta = {
  name: "Leviathan's Wake",
  place: 'Boreas',
  blurb: 'The ice is going out under the midnight sun, and the leviathans are coming up the Sound with it.',
  laps: 2,
  colors: ['#ff9ec4', '#ffd27a'],
  world: 'wake',
  rev: 5,
  theme: { gapClear: true, haze: { color: [0.8, 0.69, 0.82], density: 0.0011 }, extras: { kit: 'wake', show: 'breach' } }, // (haze: snow in the air, as on Frostbite Peaks; the far ice stands in it)
  // (the world this is dressed in was built round the old names of these parts of the road)
  anchors: { 'The Slipway': 'Thin Ice', 'Geyser Flats': 'The Blowholes', 'Lighthouse Loop': 'The Jawbone' },
};

function layout(flex) {
  const b = new TrackBuilder({ step: 1, halfWidth: W });
  b.start(0, 12, 0, 0);
  // THE LAP (Leviathan Sound's road is the first draft of the parts; this is another lap made of them, in another order,
  // with a different way on to the berg and a jump on top of it). North off the line and straight out over the bay; round
  // inside the wave; east across the pack and the blowholes; south down the thin ice, round the lead and through the
  // tusks; up a climbing bend on to the Table, west along it over the crevasse and round inside the old one; down through
  // the berg in the Blue Room; and home over the icebreaker.
  // 1 — the Boneyard: the grid is under the ribs of something that died here before there were people.
  b.straight(200, { name: 'grid' });
  b.straight(60);
  b.lanes(52, [-0.85, 0.85], 20, 10);
  b.turn(-30, 260, { bank: 10 });
  // 2 — Breach Bay, first thing: two hops over open water. You are not the only thing jumping.
  for (let k = 0; k < 2; k++) {
    b.straight(k ? 70 : 100, { launch: 110, gates: !k, hw: 8.5 });
    b.slope(60, 12, { launch: 110 });
    b.straight(20, { launch: 110 });
    b.gap(150, { v0: 110, g: G_AIR, name: ['Breach I', 'Breach II'][k] });
    b.straight(40, { hw: 16, wide: true, rail: false, noRespawn: true });
    b.slope(110, -b.pitchDeg(), { hw: W, wide: true, noRespawn: true });
  }
  b.seg(90, { lift: -10, magnet: true }); // (each hop comes down five metres higher than it went up: back down to the level of the floe)
  // 3 — The Great Wave: it froze as it broke. Ride the inside of the curl.
  // (a road this wide, stood on edge, reaches four metres further down than the wave was frozen for: so it climbs on to it, and comes down off it)
  // (and it is 44 m of wall, not 26: the wave is shaped for it, and the whole face of it is there to be driven on)
  // (You asked to be able to drive up the wall, and a road stood on edge is not that: every car is on the wall whether it likes it
  // or not. So the road here is a quarter of a pipe, 44 m across: its inside edge lies flat on the floe, and it curls up through
  // 80 degrees to the foot of the wave. Where you ride on it is yours to choose, and the strips are high up it.)
  b.seg(70, { magnet: true });
  {
    const K = (80 * DEG) / 44;
    b.turn(20, 190, { profile: 'linear', roll: 40, hw: 22, kc: K, lift: 7.5, magnet: true });
    b.turn(130, 190, { profile: 'linear', magnet: true, lift: 2, feature: 'wall', name: 'The Great Wave' });
    b.pad(-340, 50, -20, -13);
    b.pad(-200, 50, -9, -2);
    b.pad(-90, 50, -20, -13);
    b.turn(20, 190, { profile: 'linear', roll: -40, hw: W, kc: 0, lift: -7.5, magnet: true });
  }
  b.seg(70, { magnet: true });
  b.turn(-40, 220, { bank: 18, magnet: true });
  b.straight(30 + flex.B, { flex: 'B' });
  dress(b, 30 + flex.B);
  // 3½ — THE COLOSSUS. A viaduct on its own piers over thin ice: a climb of twenty-odd metres, three rollers, and a launch
  // a long way through the air (The Tusks) and down on to the pack. What is there to see is the leviathan lying through
  // those piers, mostly beside the road, awake and watching the cars come (world/Colossus.js, built by `_colossus` in
  // scenery/Wake.js). (THIS WAS FIRST WRITTEN AS A ROAD ON THE ANIMAL: an old bull asleep on the surface with the floe frozen
  // round it, the road going up its tail, along its back over the knuckles of its spine and off its brow between the tusks.
  // That is overturned: the road is not built on it, and the animal came afterwards and lay down through the piers. The
  // names of the road's parts below, and of the features, are from the first idea. The animal is built to the road, not
  // the road to the animal.)
  b.mark('growlA');
  b.straight(30);
  {
    const y0 = b.pos.y;
    b.slope(70, 10);
    b.straight(64);
    b.slope(70, -10); // the climb, up twenty-odd metres (it was 'the tail')
    b.seg(190, { bumps: [3, 2.2], feature: 'rollers', name: 'The Colossus' }); // three rollers (they were the knuckles of its spine)
    b.straight(50, { launch: 110, gates: true, hw: 8.5 }); // the launch (it was 'the brow')
    b.slope(56, 9, { launch: 110 });
    b.straight(18, { launch: 110 });
    b.gap(180, { v0: 110, g: G_AIR, name: 'The Tusks' });
    b.straight(40, { hw: 16, wide: true, rail: false, noRespawn: true });
    b.slope(110, -b.pitchDeg(), { hw: W, wide: true, noRespawn: true });
    b.seg(90, { lift: y0 - b.pos.y, magnet: true });
  }
  // 4 — THE PACK. The floe opens out, and it is not empty: the pressure ridges stand where the ice has been shoved up, and
  // the calves have found they can put a fin through it. They go where they like.
  b.straight(20);
  {
    b.straight(70, { hw: 40, ice: true });
    b.straight(420, { ice: true, feature: 'pack', name: 'The Pack' });
    const SIDE = [-0.62, 0.5, -0.3, 0.7, -0.66, 0.36, 0.6, -0.5],
      way = [];
    for (let back = 60, k = 0; back < 430; back += 62, k++) {
      const fr = SIDE[k % 8];
      b.obstacle(back, fr, 6, { kind: 'ridge' });
      way.push([back, fr > 0 ? fr - 0.6 : fr + 0.6]);
      if (k % 2 === 0) b.obstacle(back + 31, 0, 4.2, { kind: 'fin', amp: 0.74, period: 15 + (k % 3) * 4, phase: (k * 0.37) % 1, body: 2, rest: 0.1 });
      else b.lane(back + 42, 28, fr > 0 ? -0.8 : 0.8);
    }
    b.guide([[470, 0], ...way.reverse(), [0, 0]]);
    b.straight(70, { hw: W, ice: true });
  }
  // 5 — the Blowholes: they breathe through the ice here, and every breath heaves it into rollers. Dead straight, and nothing over it.
  b.straight(70);
  b.lane(64, 50, -0.8);
  b.seg(260, { bumps: [2, 8], feature: 'rollers', name: 'The Blowholes' });
  b.seg(130, { bumps: [1, 5], magnet: true });
  // (the bend south at the edge of the floe: on the very brink of it, inside the road, there is a tighter line with the strips on it: see routes)
  // (the lane for it opens 190 m before the bend, and takes 110 m to do it: at these speeds anything less is a swerve)
  b.straight(30);
  b.mark('brinkA');
  b.straight(190, { hw: 17 });
  b.turn(80, 190, { bank: 10, magnet: true, hw: 17 }); // (all but flat: the inside line is 30 m inside this one, and the sea is 12 m down)
  b.lane(170, 40, -0.75);
  b.lane(70, 40, -0.75);
  b.straight(70, { hw: 17 });
  b.mark('brinkB');
  // 6 — south: Thin Ice (esses on bare sea ice a hand thick), Floe Sweep (the road swings wide round a lead of open water;
  // the short way straight across it is bare ice), and the Tusks.
  b.straight(30 + flex.C, { flex: 'C', hw: W });
  dress(b, 30 + flex.C);
  b.seg(460, { snake: [1, 26, 16], ice: true, feature: 'ice', name: 'Thin Ice' }); // (the one set of esses on the lap: one long swing each way)
  b.straight(60);
  b.mark('leadA');
  b.straight(90);
  b.seg(380, { snake: [0.5, -60, -14], magnet: true, feature: 'snake', name: 'Floe Sweep' }); // (one long bulge to the left: the lead runs straight, on the right, and the two never touch)
  b.lanes(330, [0.8, -0.8], 44, 130);
  b.straight(110);
  b.mark('leadB');
  b.seg(50, { lift: 12, magnet: true });
  b.corkscrew(240, 2, { name: 'Tusk Twist' });
  b.seg(50, { lift: -12, magnet: true });
  // 7 — the Berg Ramp: a quarter of a mile of banked bend that starts on the floe and ends sixty-six metres up, on the Table.
  b.straight(60, { gates: true });
  b.turn(90, 210, { bank: 32, magnet: true, lift: 84, feature: 'ladder', name: 'Berg Ramp' });
  b.lane(240, 44, 0.8);
  b.lane(110, 44, 0.8);
  // 8 — the Table, west. Crevasse Field, where the berg is splitting; the Crevasse, where it has split…
  b.straight(40 + flex.D, { flex: 'D' });
  dress(b, 40 + flex.D, { flip: true });
  b.straight(260, { magnet: true, feature: 'snake', name: 'Crevasse Field' });
  b.lanes(220, [0.8, -0.8, 0.8], 34, 50);
  b.straight(90, { launch: 100, gates: true, hw: 8.5 });
  b.slope(40, 10, { launch: 100 });
  b.gap(130, { v0: 100, g: G_AIR, name: 'The Crevasse' });
  b.straight(40, { hw: 18, wide: true, rail: false, noRespawn: true, magnet: true });
  b.slope(110, -b.pitchDeg(), { hw: W, wide: true, noRespawn: true, magnet: true });
  // …and the Jawbone: the loop stands inside the whole of a leviathan the berg has carried for ten thousand years.
  // (narrow for the loop: the way in and the way out lie side by side at the bottom of it, 34 m apart, and two full-width roads do not fit)
  b.straight(70, { hw: NARROW });
  b.lane(60, 40, 0.7);
  b.loop(360, -34, { name: 'The Jawbone' });
  b.straight(40, { hw: W });
  // 9 — The Blue Room: down through the berg in a tube of clear ice, all the way to the sea.
  b.slope(60, -5.6);
  b.toPipe(110, 13, 180);
  b.seg(460, { yaw: 60, magnet: true, feature: 'pipe', name: 'The Blue Room' });
  for (let k = 0; k < 6; k++) {
    const a = (((k * 80) % 360) - 180) * DEG * 13;
    b.pad(-430 + k * 70, 34, a - 5, a + 5);
  }
  b.toFlat(110);
  b.slope(60, 5.6);
  // (the way round to her: straight out across the floe with her lying ahead, bow on and a little to the right, so the whole
  // length of her is there to look at; then out to the left and a long banked right-hander that swings the road round on to her bow)
  b.straight(90);
  b.turn(-32, 200, { bank: 12, magnet: true });
  b.turn(62, 240, { bank: 24, magnet: true });
  b.straight(45);
  b.pad(-44, 40, -4.5, 4.5);
  // 10 — home. The Stalwart has been stuck in the mouth of the Sound since autumn: in under her bow door, up to the deck and under her bridge, and out down the slipway in her stern.
  b.slope(60, 12, { magnet: true });
  b.slope(60, -12, { magnet: true });
  b.straight(80, { gates: true, feature: 'deck', name: 'The Icebreaker' }); // (no strip on her deck: you are meant to be looking up. It is on the way in)
  b.slope(60, -12, { magnet: true });
  b.slope(60, 12, { magnet: true });
  b.flexLift(170, 'H', flex.H, { magnet: true });
  b.straight(30 + flex.A, { flex: 'A' });
  dress(b, 30 + flex.A);
  return b;
}

export function routes() {
  const ROAD = FLAG.SURFACE | FLAG.RAIL | FLAG.MAGNET;
  return [
    // The Brink: the inside of the bend, on the edge of the floe. Tighter, and strips the whole way.
    {
      name: 'The Brink',
      label: 'The Brink',
      note: 'Tighter · boosted',
      from: 'brinkA',
      to: 'brinkB',
      side: 1,
      exitSide: 1,
      hw: 8,
      enterTo: 0.22,
      mergeFrom: 0.89,
      ai: 0.4,
      offset(t, f) {
        const hw = laneTaper(t, 0.21, 0.1, 8),
          apart = Math.min(1, Math.max(0, (t - 0.24) / 0.12), Math.max(0, (0.88 - t) / 0.1)),
          k = apart * apart * (3 - 2 * apart);
        return { lat: f.halfWidth + hw + k * 8, lift: 0, hw, flags: ROAD };
      },
      pads: [
        [0.4, 50, 0],
        [0.55, 50, 0],
        [0.7, 50, 0],
      ],
    },
    // Black Ice: where the road swings wide, a ribbon of bare ice goes straight across. Six and a half metres of it, and no rails.
    // (It was a lead of open water once: but the road stands twelve metres over the sea here, and water does not.)
    {
      name: 'Black Ice',
      label: 'Black Ice',
      from: 'leadA',
      to: 'leadB',
      side: 1,
      hw: 6.5,
      secret: true,
      ai: 0.1,
      flex: ['G'],
      build(b, flex) {
        b.enter(40, 50);
        b.straight(120 + flex.G, { flex: 'G', rail: false, ice: true });
        b.lane(100, 50, 0, 2);
        b.seg(140, { bumps: [1, 3], rail: false, ice: true });
        b.lane(60, 30, 0, 2);
        b.exit(50, 40);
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
