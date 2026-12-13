// What is in the game: every cup and its circuits, the circuits in no cup, and anything that does not add up.
//   node tools/circuits.mjs
import { writeLayoutIndex } from './registry.mjs';
writeLayoutIndex();
const { TRACKS, TRACK_ORDER, CUPS } = await import('../src/track/tracks.js');
const { CUP_LIST } = await import('../src/track/cups.js');
const row = (id) => {
  const t = TRACKS[id];
  return `    ${id.padEnd(12)} ${t.name.padEnd(20)} world ${t.world.padEnd(10)} rev ${t.rev}${t.theme && t.theme.extras ? '  show ' + (t.theme.extras.show || '-') : ''}`;
};
for (const c of CUPS) {
  console.log(`${c.name}  (id ${c.id}, trophy ${c.trophy}, ${c.tracks.length} races)`);
  for (const t of c.tracks) console.log(row(t));
}
const loose = TRACK_ORDER.filter((t) => !CUPS.some((c) => c.tracks.includes(t)));
if (loose.length) {
  console.log('In no cup (Select Course only)');
  for (const t of loose) console.log(row(t));
}
const twice = TRACK_ORDER.filter((t) => CUPS.filter((c) => c.tracks.includes(t)).length > 1);
if (twice.length) console.log('In more than one cup: ' + twice.join(', '));
for (const c of CUP_LIST) for (const t of c.tracks) if (!TRACKS[t]) console.log(`!! ${c.name} names '${t}', and there is no such circuit`);
