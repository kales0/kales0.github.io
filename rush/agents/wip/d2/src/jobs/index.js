// The jobs: what a worker thread can do for the game (see core/Jobs.js). Each is a plain function of plain data, registered under
// a name on the page and in the worker alike, so that whichever of them runs it the answer is the same.
import { defineJob } from '../core/Jobs.js';
import { paintRoadCanvases, paintRoadPlain } from '../render/RoadPaint.js';
import { cutAll } from '../world/ContactCut.js';
import { paintVeins } from '../world/VeinPaint.js';
import { Occupancy } from '../world/Occupancy.js';
import { makeTrack, TRACKS } from '../track/tracks.js';
import { dryTrack } from '../track/Carry.js';
import { declashAll } from '../world/Declash.js';
import { themeFor } from '../world/themes.js';
import { extraProps } from '../world/Extras.js';

// a road's three textures. On the page the canvases themselves are the result; from a worker they come back as bitmaps, turned
// upside down first, because the GPU is given a canvas flipped and a bitmap as it is, and the road must look the same either way
defineJob('roadPaint', ({ th }, inWorker) => {
  const made = paintRoadCanvases(th);
  if (!inWorker) return { result: made };
  const out = {}, transfer = [];
  for (const k of ['alb', 'rgh', 'nrm']) { const c = made[k], f = new OffscreenCanvas(c.width, c.height), g = f.getContext('2d'); g.translate(0, c.height); g.scale(1, -1); g.drawImage(c, 0, 0); out[k] = f.transferToImageBitmap(); transfer.push(out[k]); }
  return { result: out, transfer };
});

// the ground of an open area: the road's asphalt with nothing painted on it (render/RoadPaint.js `paintRoadPlain`). Bytes, handed over.
defineJob('roadPlain', ({ th }, inWorker) => { const d = paintRoadPlain(th); return inWorker ? { result: d, transfer: [d.buffer] } : { result: d }; });

// every prop standing in water, cut by the water's surface (world/ContactCut.js)
defineJob('contactCut', (payload) => { const r = cutAll(payload); return { result: r, transfer: [r.buffer] }; });

// where a circuit's road is, as the grid the scenery consults (world/Occupancy.js): a tenth of a second of marching along the road.
// The road itself is not sent: a circuit is built from its id, the same here as on the page.
const ROADS = {};
const roadOf = (id) => ROADS[id] || (ROADS[id] = makeTrack(id));
defineJob('occupancy', ({ id, cell, margin, strict, mask, follow }) => {
  if (!TRACKS[id]) throw new Error(`no circuit '${id}'`);
  const o = new Occupancy(roadOf(id), cell, margin, strict, mask ? (i) => mask[i] === 1 : null);
  if (follow) { o._folData = { [follow[0] + ':' + follow[1]]: o._followData(follow[0], follow[1]) }; }      // (the numbers only: see Occupancy.follow)
  return { result: { ...o } };
});

// the fire world's glowing veins (world/VeinPaint.js)
defineJob('veinPaint', ({ S }) => { const d = paintVeins(S); return { result: d, transfer: [d.buffer] }; });

// a circuit's road, laid out, sampled and given its routes (track/Carry.js says how it crosses). Copied, not handed over: this
// thread keeps its own for the job above.
defineJob('track', ({ id }) => {
  if (!TRACKS[id]) throw new Error(`no circuit '${id}'`);
  return { result: dryTrack(roadOf(id)) };
});

// which props have landed inside which (world/Declash.js)
defineJob('declash', ({ batches, shapes }) => {
  const r = declashAll(batches, shapes);
  return { result: r, transfer: r.dead.map((d) => d[1].buffer) };
});

// the shapes of the props a build is about to need (world/PropDef.js). The worker makes the circuit's prop table just as its
// scenery would, makes the ones named, and hands their numbers over; the table is made afresh each time, because it gives its
// buffers away. `names`: [[prop, how many of it the biggest batch has]].
/** A circuit's prop table, made as its scenery makes it but with no scenery: the definitions only. */
export function propTableFor(id) {
  if (!TRACKS[id]) throw new Error(`no circuit '${id}'`);
  const theme = themeFor(TRACKS[id]),
    S = Object.create(theme.Scenery.prototype);
  S.ctx = { theme };
  const K = S.makeProps();
  if (theme.extras) Object.assign(K, extraProps(theme.extras));
  return K;
}
defineJob('props', ({ id, names }) => {
  const K = propTableFor(id),
    out = {},
    transfer = [];
  for (const [name, count, farOnly] of names) if (K[name] && K[name].pack) out[name] = K[name].pack(count, transfer, farOnly);
  return { result: out, transfer };
});
