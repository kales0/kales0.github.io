// A ROAD AS PLAIN DATA, AND BACK. Laying a circuit out, sampling it and hanging its routes on it is a few hundredths of a second of
// arithmetic: too long to do between two frames of a menu, and it needs nothing from the page. So it is done on a worker thread
// (jobs/index.js, 'track'), and the finished road comes across as what a thread can be sent: numbers, arrays, strings and Maps.
// The only things a road has that are none of those are a few small functions, and every one of them is made from numbers the
// road carries: `_ix` from `open` and `count` (Track.indexer), a route's toMain/fromMain from its `map` (Routes.linkRoute).
// `dryTrack` leaves those out; `reviveTrack` puts the same ones back, and the result is the road `makeTrack` would have returned.
import { Track, indexer } from './Track.js';
import { linkRoute } from './Routes.js';

const dry = (t) => {
  const o = {};
  for (const k of Object.keys(t)) if (typeof t[k] !== 'function' && k !== 'main' && k !== 'routes') o[k] = t[k];
  return o;
};
/** The road and its routes with nothing a thread cannot be sent. One object graph: anything two of them share, they still share. */
export function dryTrack(t) {
  const o = dry(t);
  o.routes = t.routes.map(dry);
  return o;
}
// (properties go on in the order `new Track` gives them, `_ix` straight after `open`, so that every road has one hidden shape
//  whichever way it was made: the physics reads these objects thousands of times a second)
const wet = (o, main) => {
  const t = Object.create(Track.prototype);
  for (const k of Object.keys(o)) {
    if (k === 'routes') continue;
    t[k] = o[k];
    if (k === 'open') {
      t._ix = null;
    }
    if (k === 'ds') t.routes = [];
    if (k === 'kind' && main) t.main = main;
  }
  t._ix = indexer(t.open, t.count);
  return t;
};
/** A road from `dryTrack`'s data. */
export function reviveTrack(o) {
  const t = wet(o);
  t.routes = o.routes.map((r) => {
    return linkRoute(wet(r, t));
  });
  return t;
}
