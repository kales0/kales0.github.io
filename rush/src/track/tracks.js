// The circuits and the cups, gathered from where they are written down:
//   a circuit is ONE file in track/layouts (its road, its routes and its `meta`), found by the build without being listed anywhere;
//   the cups are track/cups.js.
// Nothing else in the game names a circuit or a cup. To add, move or remove one, see "Circuits and cups" in HANDOFF.md.
import { Track } from './Track.js';
import { buildRoutes } from './Routes.js';
import { reviveTrack } from './Carry.js';
import { awaitJob } from '../core/Jobs.js';
import { LAYOUTS } from './layouts/index.js';
import { CUP_LIST } from './cups.js';

const warn = (m) => {
  if (typeof console !== 'undefined') console.warn('[circuits] ' + m);
};

export const TRACKS = {};
for (const [id, L] of Object.entries(LAYOUTS)) {
  if (!L.meta || typeof L.build !== 'function') {
    warn(`layouts/${id}.js has no meta or no build(): left out`);
    continue;
  }
  TRACKS[id] = { laps: 2, colors: ['#ffc247', '#ff4fa3'], place: '', blurb: '', world: id, rev: 1, ...L.meta, id, layout: L };
}
/** The circuit `id`, sampled and ready to drive, with any routes it has. */
export function makeTrack(id) {
  const L = TRACKS[id].layout,
    t = new Track(L.build());
  t.id = id;
  t.aka = TRACKS[id].anchors || {};
  if (L.routes) buildRoutes(t, L.routes(t));
  return t;
}

/**
 * Grand Prix cups: a name, some circuits, two colours and a trophy design. The cup screen always draws a full grid; squares
 * without a cup are simply left dark.
 */
export const CUPS = [];
/** Every circuit: cup by cup in running order, then the ones in no cup. */
export const TRACK_ORDER = [];
function settle() {
  CUPS.length = 0;
  TRACK_ORDER.length = 0;
  for (const c of CUP_LIST) {
    const tracks = c.tracks.filter((t) => TRACKS[t] || (warn(`${c.name}: there is no circuit '${t}', round dropped`), false));
    if (tracks.length) CUPS.push({ trophy: 'chalice', colors: ['#ffc247', '#ff4fa3'], ...c, tracks });
    else warn(`${c.name} has no circuits left: not shown`);
  }
  for (const c of CUPS) for (const t of c.tracks) if (!TRACK_ORDER.includes(t)) TRACK_ORDER.push(t);
  for (const t of Object.keys(TRACKS).sort()) if (!TRACK_ORDER.includes(t)) TRACK_ORDER.push(t);
}
settle();
/**
 * The same road for a build behind something on screen (a generator): it is made on a worker thread and comes back as data
 * (track/Carry.js), so the page gives up no more than the moment it takes to receive it. Yields 'wait' until it has.
 */
export function* makeTrackSteps(id) {
  return reviveTrack(yield* awaitJob('track', { id }));
}
/** Take a circuit out at run time (its world is missing, say): everything that listed it is put right. */
export function retireCircuit(id, why) {
  if (!TRACKS[id]) return;
  warn(`'${id}' left out: ${why}`);
  delete TRACKS[id];
  settle();
}

export const CUP_GRID = 6;
export const CUP_POINTS = [15, 12, 10, 8, 6, 4, 2, 1];
