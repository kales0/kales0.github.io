// A still of a PLACE given in the world's own coordinates (as the audits print them): node tools/look-at.mjs <track> "x,y,z[,dist]" … [quality]
// The camera stands `dist` (30 m) off to one side and a little above, looking at the place. → dist/tour.png (through tools/free-shot.mjs)
import { makeTrack } from '../src/track/tracks.js';
import { execFileSync } from 'node:child_process';
const [, , id, ...rest] = process.argv;
const q = /^(low|medium|high|ultra)$/.test(rest[rest.length - 1]) ? rest.pop() : 'high';
const t = makeTrack(id),
  views = rest.map((v) => {
    const [x, y, z, d = 30] = v.split(',').map(Number);
    let best = 1e18,
      j = 0;
    for (let i = 0; i < t.count; i++) {
      const e = (x - t.pos[i * 3]) ** 2 + (y - t.pos[i * 3 + 1]) ** 2 + (z - t.pos[i * 3 + 2]) ** 2;
      if (e < best) {
        best = e;
        j = i;
      }
    }
    const px = t.pos[j * 3],
      py = t.pos[j * 3 + 1],
      pz = t.pos[j * 3 + 2],
      f = (n) => n.toFixed(1);
    // (towards the road from the thing, so that the road is behind the camera and the thing in front of it)
    const k = Math.hypot(px - x, pz - z) || 1,
      cx = x + ((px - x) / k) * d,
      cz = z + ((pz - z) / k) * d;
    return `${j}:${f(cx - px)},${f(y + d * 0.35 - py)},${f(cz - pz)}:${f(x - px)},${f(y - py)},${f(z - pz)}`;
  });
console.log(execFileSync('node', ['tools/free-shot.mjs', id, ...views, q], { encoding: 'utf8' }).trim().split('\n').pop());
