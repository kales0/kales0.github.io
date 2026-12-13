// Stills from absolute cameras: node tools/cam.mjs <track> "cx,cy,cz:tx,ty,tz" … [q]  → dist/tour.png (wraps free-shot.mjs)
import { makeTrack } from '../src/track/tracks.js';
import { execFileSync } from 'node:child_process';
const [, , id, ...rest] = process.argv;
const q = /^(low|medium|high|ultra)$/.test(rest[rest.length - 1]) ? rest.pop() : 'high';
const t = makeTrack(id),
  p = [t.pos[0], t.pos[1], t.pos[2]],
  f = (n) => n.toFixed(2);
const views = rest.map((v) => {
  const [c, l] = v.split(':').map((s) => s.split(',').map(Number));
  return `0:${f(c[0] - p[0])},${f(c[1] - p[1])},${f(c[2] - p[2])}:${f(l[0] - p[0])},${f(l[1] - p[1])},${f(l[2] - p[2])}`;
});
console.log(execFileSync('node', ['tools/free-shot.mjs', id, ...views, q], { encoding: 'utf8', env: process.env }).trim().split('\n').pop());
