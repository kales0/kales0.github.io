// How well a circuit closes: node tools/closure.mjs <track…>
import { TRACKS } from '../src/track/tracks.js';
for (const id of process.argv.slice(2)) {
  const m = TRACKS && (TRACKS[id] || (TRACKS.find && TRACKS.find((t) => t.id === id)));
  const mod = await import(`../src/track/layouts/${id}.js`);
  const b = mod.build();
  console.log(
    id,
    'closure',
    (b.closureError ?? NaN).toFixed ? b.closureError.toFixed(3) : b.closureError,
    'heading',
    b.headingError,
    'bank',
    b.bankError,
    JSON.stringify(b.flex),
  );
  void m;
}
