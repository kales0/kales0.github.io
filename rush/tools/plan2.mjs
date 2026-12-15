// A circuit and its routes in plan, with the height written along them, and every place two roads cross with how far apart they are there:
// node tools/plan2.mjs <id, default deeps> [u0,u1 to zoom on]  → dist/plan2.png (drawn by tools/plan2.py) and the crossings on the console. No browser.
import { writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { writeLayoutIndex } from './registry.mjs';
writeLayoutIndex();
const { TRACKS, makeTrack } = await import('../src/track/tracks.js');
const id = process.argv[2] || 'deeps';
const b = TRACKS[id].layout.build(),
  t = makeTrack(id);
const road = (r) => ({
  name: r.name || 'circuit',
  open: !!r.open,
  n: r.count,
  pos: Array.from(r.pos).map((v) => +v.toFixed(1)),
  hw: Array.from(r.halfWidth).map((v) => +v.toFixed(1)),
  flags: Array.from(r.flags),
});
const roads = [road(t), ...t.routes.map(road)];
console.log(
  `lap ${(t.length / 1000).toFixed(2)} km  flex ${Object.entries(b.flex)
    .map(([k, v]) => k + '=' + v.toFixed(0))
    .join(' ')}  closure ${b.closureError.toExponential(1)} heading ${b.headingError.toFixed(3)}`,
);
for (const r of t.routes)
  console.log(
    `route ${r.name}: ${r.length.toFixed(0)} m against ${((r.uB - r.uA) * t.ds).toFixed(0)} m; flex ${
      Object.entries(r.flex)
        .map(([k, v]) => k + '=' + v.toFixed(0))
        .join(' ') || '-'
    }; left over ${r.residual.toFixed(1)} m, heading ${r.headingError.toFixed(1)}°`,
  );
for (const f of t.features)
  console.log(
    `  ${f.type.padEnd(9)} ${f.name.padEnd(18)} u ${f.u0.toFixed(0)}..${f.u1.toFixed(0)}  y ${t.pos[Math.floor(f.u0) * 3 + 1].toFixed(0)} → ${t.pos[Math.floor(f.u1) * 3 + 1].toFixed(0)}`,
  );
// crossings: two roads over the same ground. For each pair, the places where their surfaces overlap in plan, grouped, with the least height between them.
const all = [t, ...t.routes];
for (let A = 0; A < all.length; A++)
  for (let B = A; B < all.length; B++) {
    const a = all[A],
      c = all[B];
    let run = null;
    const out = [];
    for (let i = 0; i < a.count; i += 2) {
      let best = null;
      for (let j = 0; j < c.count; j += 2) {
        if (A === B) {
          let d = Math.abs(i - j);
          if (!a.open) d = Math.min(d, a.count - d);
          if (d < 120) continue;
        }
        const dx = a.pos[i * 3] - c.pos[j * 3],
          dz = a.pos[i * 3 + 2] - c.pos[j * 3 + 2],
          d = Math.hypot(dx, dz),
          lim = a.halfWidth[i] + c.halfWidth[j] + 1;
        if (d < lim) {
          const dy = a.pos[i * 3 + 1] - c.pos[j * 3 + 1];
          if (!best || Math.abs(dy) < Math.abs(best.dy)) best = { i, j, dy, d };
        }
      }
      if (best) {
        if (run && i - run.i1 <= 6) {
          run.i1 = i;
          if (Math.abs(best.dy) < Math.abs(run.dy)) Object.assign(run, { dy: best.dy, at: best });
        } else out.push((run = { i0: i, i1: i, dy: best.dy, at: best }));
      }
    }
    for (const r of out) {
      if (A !== B && Math.abs(r.dy) < 1.2 && (r.i1 - r.i0) * a.ds > 20) continue; // (lanes alongside)
      const air = (x, k) => !(x.flags[k] & 1);
      console.log(
        `  ${(a.name || 'circuit').padEnd(14)} × ${(c.name || 'circuit').padEnd(14)} u ${r.i0}..${r.i1} (other ${r.at.j})  least height apart ${r.dy.toFixed(1)} m${air(a, r.at.i) ? ' [first in the air]' : ''}${air(c, r.at.j) ? ' [second in the air]' : ''}${Math.abs(r.dy) < 9 ? '   << CLOSE' : ''}`,
      );
    }
  }
writeFileSync('/tmp/plan2.json', JSON.stringify({ roads, features: t.features, marks: t.marks, obstacles: t.obstacles }));
execSync('python3 tools/plan2.py /tmp/plan2.json dist/plan2.png ' + (process.argv[3] || ''), { stdio: 'inherit' });
