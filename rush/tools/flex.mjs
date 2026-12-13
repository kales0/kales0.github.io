// The solved flex straights of a circuit (how much slack each has), and its length: node tools/flex.mjs <id> [<id>…]
import { writeLayoutIndex } from './registry.mjs';
writeLayoutIndex();
const { TRACKS, makeTrack } = await import('../src/track/tracks.js');
for (const id of process.argv.slice(2)) {
  try {
    const b = TRACKS[id].layout.build(),
      t = makeTrack(id);
    console.log(
      id.padEnd(12),
      'lap',
      ((t.count * t.ds) / 1000).toFixed(2) + ' km',
      'flex',
      JSON.stringify(Object.fromEntries(Object.entries(b.flex || {}).map(([k, v]) => [k, Math.round(v)]))),
      'routes',
      (t.routes || []).map((r) => r.name + ' ' + Math.round(r.count * r.ds) + 'm' + (r.residual > 1 ? ' RESIDUAL ' + r.residual.toFixed(1) : '')).join(', '),
    );
  } catch (e) {
    console.log(id, 'FAILED:', e.message.slice(0, 300));
  }
}
