// A circuit's features with where each starts and ends (no browser: the layout is built here): node tools/feat.mjs <circuit …>
import { makeTrack } from '../src/track/tracks.js';
for (const id of process.argv.slice(2)) {
  const t = makeTrack(id);
  console.log(id, t.count, 'ds', t.ds);
  for (const f of t.features) {
    const i = Math.round((f.u0 + f.u1) / 2);
    console.log(
      '  ',
      f.name,
      '|',
      f.kind || f.feature || '',
      Math.round(f.u0),
      Math.round(f.u1),
      'y',
      Math.round(t.pos[i * 3 + 1]),
      'hw',
      t.halfWidth[i].toFixed(1),
      'kc',
      t.kc[i].toFixed(3),
    );
  }
}
