import { FEATURE_AKA, featureOf } from '../track/Track.js';
// The lap as a journey: each stretch of the circuit belongs to a district of Halcyon,
// an ocean moon under the ringed giant Solis. Scenery, HUD call-outs and the loading
// screen all read from this table.
export const LORE = {
  world: 'Halcyon',
  event: 'Solstice Grand Prix',
  series: 'Four worlds. One cup.',
  strap: 'Halcyon · Boreas · Kessra · Maelor', // (the loading screen and the menu: "loading screen can just be maelor", "and menu")
  tagline: 'Once a year four worlds set everything else aside and settle it on the road.',
};

export const SOLSTICE_DISTRICTS = [
  { id: 'skyport', name: 'Skyport Aurelia', blurb: 'Mesa-top harbour of airships. Lights out, and away.', anchor: null, lead: 0 },
  { id: 'bay', name: 'Lantern Bay', blurb: 'Fishing fleets, stilt markets and ten thousand paper lanterns.', anchor: 'The Plunge', lead: 20 },
  { id: 'hills', name: 'Terrace Hills', blurb: 'Tea terraces and windmills, corkscrewed at 400 km/h.', anchor: 'Triple Helix', lead: 330 },
  { id: 'city', name: 'Meridian City', blurb: 'The capital — seen, briefly, from the ceiling.', anchor: 'Amber Hairpin', lead: 60 },
  { id: 'maelstrom', name: 'The Maelstrom', blurb: 'A whirlpool the size of a town. Do not look down.', anchor: 'The Maelstrom', lead: 60 },
  { id: 'fort', name: 'Fort Halberd', blurb: 'The navy lends its biggest gun. You are the shell.', anchor: 'The Cannon', lead: 420 },
  { id: 'xeno', name: 'Xeno Gardens', blurb: 'Nobody planted these. Nobody dares weed them.', anchor: 'Trinity I', lead: 260 },
  { id: 'armillary', name: 'The Armillary', blurb: 'The great brass rings they count the solstice by. Any wall is road.', anchor: 'The Barrel', lead: 180 },
  { id: 'canyon', name: 'Rust Canyon', blurb: 'Old mining cuts, now the fastest bobsled run on the moon.', anchor: 'The Bobsled', lead: 190 },
  { id: 'carnival', name: 'Carnival Point', blurb: 'Ferris wheels, fireworks and the last flat-out straight.', anchor: 'The Rollers', lead: 70 },
  { id: 'cliffs', name: 'Aurelia Cliffs', blurb: 'Sideways along the mesa wall, then straight up it.', anchor: 'Cliffhanger', lead: 150 },
];

export function buildDistricts(track, defs = SOLSTICE_DISTRICTS) {
  const out = [];
  for (const d of defs) {
    let u0 = 0;
    if (d.anchor) {
      const f = featureOf(track, d.anchor);
      if (!f) continue;
      u0 = f.u0 - d.lead / track.ds;
    }
    out.push({ ...d, u0 });
  }
  out.sort((a, b) => a.u0 - b.u0);
  for (let i = 0; i < out.length; i++) out[i].u1 = i + 1 < out.length ? out[i + 1].u0 : track.count;
  return out;
}

export function districtAt(districts, u) {
  for (let i = districts.length - 1; i >= 0; i--) if (u >= districts[i].u0) return districts[i];
  return districts[0];
}
