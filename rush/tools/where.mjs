// Which line of the source is a report about? node tools/where.mjs <build> <line>:<col> [<line>:<col> …]
// <build> is the name the game shows beside the report (Game._fault); the positions are the ones in its stack ("…:3:451234").
// With no positions: lists the builds whose maps are kept (tools/build.mjs keeps the last dozen under maps/).
import { readFileSync, readdirSync, existsSync } from 'node:fs';
const [, , build, ...at] = process.argv;
if (!build || !existsSync('maps/' + build + '.json')) {
  console.log('maps kept: ' + (existsSync('maps') ? readdirSync('maps').map((f) => f.replace('.json', '')).join(', ') : 'none'));
  process.exit(build ? 1 : 0);
}
const { line0, col0, map } = JSON.parse(readFileSync('maps/' + build + '.json', 'utf8'));
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
// the map, decoded: for every line of the script, its segments [column, source, line, column]
const lines = [];
{
  let src = 0,
    sl = 0,
    sc = 0;
  for (const row of map.mappings.split(';')) {
    const segs = [];
    let col = 0;
    for (const seg of row.split(',')) {
      if (!seg) continue;
      const v = [];
      let n = 0,
        shift = 0;
      for (const ch of seg) {
        const d = B64.indexOf(ch);
        n |= (d & 31) << shift;
        if (d & 32) shift += 5;
        else {
          v.push(n & 1 ? -(n >>> 1) : n >>> 1);
          n = 0;
          shift = 0;
        }
      }
      col += v[0];
      if (v.length >= 4) {
        src += v[1];
        sl += v[2];
        sc += v[3];
        segs.push([col, src, sl, sc]);
      }
    }
    lines.push(segs);
  }
}
for (const a of at) {
  const m = /(\d+):(\d+)\)?$/.exec(a);
  if (!m) continue;
  // the page's line and column → the script's
  const L = +m[1] - line0,
    C = +m[2] - 1 - (L === 0 ? col0 : 0),
    segs = lines[L] || [];
  let best = null;
  for (const s of segs) if (s[0] <= C) best = s;
  if (!best) {
    console.log(`${a}: not in the script`);
    continue;
  }
  const file = map.sources[best[1]].replace(/^(\.\.\/)+/, ''),
    text = existsSync(file) ? (readFileSync(file, 'utf8').split('\n')[best[2]] || '').trim().slice(0, 150) : '';
  console.log(`${a}  →  ${file}:${best[2] + 1}:${best[3] + 1}\n    ${text}`);
}
