// The road's height (and half-width) either side of the middle of a named part: node tools/prof.mjs <track> <name> [reach in samples]
import { makeTrack } from '../src/track/tracks.js';
const [, , id, name, reach = '130'] = process.argv,
  t = makeTrack(id);
const f = t.features.find((x) => x.name === name),
  m = Math.round((f.u0 + f.u1) / 2),
  y0 = t.pos[m * 3 + 1],
  out = [];
for (let d = -reach; d <= +reach; d += 10) {
  const i = (((m + d) % t.count) + t.count) % t.count;
  out.push(`${(d * t.ds) | 0}:${(t.pos[i * 3 + 1] - y0).toFixed(1)}/${t.halfWidth[i].toFixed(0)}`);
}
console.log('mid sample', m, 'y', y0.toFixed(1), '\n' + out.join(' '));
