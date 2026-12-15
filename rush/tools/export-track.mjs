// Dumps the sampled circuit plus validation data for plotting. No browser: the layout is built here.
//   node tools/export-track.mjs <id, default solstice>   → dist/track.json; prints the length, the solved flex, the closure, the feature table,
//   each route's length and fit, whether the road clears itself (CLEARANCE FAIL if not) and the tightest bend
import { writeFileSync } from 'node:fs';
import { TRACKS } from '../src/track/tracks.js';
import { buildRoutes } from '../src/track/Routes.js';
const ID = process.argv[2] || 'solstice';
const buildSolstice = () => TRACKS[ID].layout.build();
import { Track, FLAG } from '../src/track/Track.js';

const b = buildSolstice();
const t = new Track(b);
if (TRACKS[ID].layout.routes) buildRoutes(t, TRACKS[ID].layout.routes(t));
const out = {
  n: t.count,
  ds: t.ds,
  length: t.length,
  pos: Array.from(t.pos),
  nrm: Array.from(t.nrm),
  flags: Array.from(t.flags),
  hw: Array.from(t.halfWidth),
  features: t.features,
  flex: b.flex,
};
writeFileSync('dist/track.json', JSON.stringify(out));

console.log(`length ${t.length.toFixed(0)} m, samples ${t.count}, ds ${t.ds.toFixed(3)}`);
console.log(
  'flex',
  Object.entries(b.flex)
    .map(([k, v]) => `${k}=${v.toFixed(1)}`)
    .join(' ') + (Object.entries(b.flex).some(([k, v]) => k !== 'H' && v < -0.5) ? '   NEGATIVE FLEX: a straight is being shortened' : ''),
);
console.log(`closure ${b.closureError.toExponential(2)} m, heading err ${b.headingError.toFixed(4)}°, bank err ${b.bankError.toExponential(2)}`);
console.log('bounds', JSON.stringify(Object.fromEntries(Object.entries(t.bounds).map(([k, v]) => [k, Math.round(v)]))));
for (const f of t.features) {
  let lo = Infinity,
    hi = -Infinity;
  for (let i = Math.floor(f.u0); i <= f.u1; i++) {
    const y = t.pos[(i % t.count) * 3 + 1];
    lo = Math.min(lo, y);
    hi = Math.max(hi, y);
  }
  console.log(`  ${f.type.padEnd(10)} ${f.name.padEnd(18)} s=${(f.u0 * t.ds).toFixed(0)}..${(f.u1 * t.ds).toFixed(0)}  y ${lo.toFixed(0)}..${hi.toFixed(0)}`);
}

for (const r of t.routes) {
  const main = (r.uB - r.uA) * t.ds,
    bad = r.residual > 6 || r.headingError > 2.5 || Object.values(r.flex).some((v) => v < -1);
  console.log(
    `  route ${r.name.padEnd(18)} s=${(r.uA * t.ds).toFixed(0)}..${(r.uB * t.ds).toFixed(0)}  ${r.length.toFixed(0)} m against ${main.toFixed(0)} m by the circuit (${(r.length - main).toFixed(0)}), flex ${
      Object.entries(r.flex)
        .map(([k, v]) => k + '=' + v.toFixed(1))
        .join(' ') || '-'
    }, left over ${r.residual.toFixed(2)} m, heading ${r.headingError.toFixed(2)}°${bad ? '   CHECK THIS ROUTE' : ''}`,
  );
}
console.log(
  `  ${t.obstacles.length} obstacles, ${t.holes.length} holes, ${t.pads.length} strips, widths ${Math.min(...t.halfWidth).toFixed(1)}..${Math.max(...t.halfWidth).toFixed(1)} m`,
);

// Clearance: road that is far apart along the lap must not intersect. Checked in the
// local frame of each sample (lateral / vertical / along) so stacked roads are judged fairly.
let hits = 0,
  worst = null;
const fails = new Set();
const P = t.pos,
  n = t.count,
  T = t.tan,
  N = t.nrm,
  R = t.rgt;
for (let i = 0; i < n; i++) {
  const hwI = t.kc[i] > 1e-4 ? Math.min(t.halfWidth[i], 1 / t.kc[i]) : t.halfWidth[i];
  const top = t.kc[i] > 1e-4 ? Math.min(2 / t.kc[i], t.halfWidth[i]) + 3 : 7;
  for (let j = 0; j < n; j++) {
    let ring = Math.abs(i - j);
    ring = Math.min(ring, n - ring);
    if (ring * t.ds < 160) continue;
    const dx = P[j * 3] - P[i * 3],
      dy = P[j * 3 + 1] - P[i * 3 + 1],
      dz = P[j * 3 + 2] - P[i * 3 + 2];
    if (dx * dx + dy * dy + dz * dz > 3600) continue;
    const alo = dx * T[i * 3] + dy * T[i * 3 + 1] + dz * T[i * 3 + 2];
    if (Math.abs(alo) > 2.5) continue;
    const lat = dx * R[i * 3] + dy * R[i * 3 + 1] + dz * R[i * 3 + 2];
    const ver = dx * N[i * 3] + dy * N[i * 3 + 1] + dz * N[i * 3 + 2];
    const hwJ = t.kc[j] > 1e-4 ? Math.min(t.halfWidth[j], 1 / t.kc[j]) : t.halfWidth[j];
    if (Math.abs(lat) < hwI + hwJ + 1.5 && ver > -4 && ver < top) {
      hits++;
      fails.add(Math.round((i * t.ds) / 100) * 100);
      if (!worst || Math.abs(lat) < Math.abs(worst.lat))
        worst = { si: Math.round(i * t.ds), sj: Math.round(j * t.ds), lat: +lat.toFixed(1), ver: +ver.toFixed(1) };
    }
  }
}
console.log(hits ? `CLEARANCE FAIL: ${hits} sample pairs near s=${[...fails].join(',')} e.g. ${JSON.stringify(worst)}` : 'clearance OK');
// Max curvature report
let mk = 0,
  mi = 0;
for (let i = 0; i < n; i++)
  if (Math.abs(t.kYaw[i]) > mk) {
    mk = Math.abs(t.kYaw[i]);
    mi = i;
  }
console.log(`tightest yaw radius ${(1 / mk).toFixed(0)} m at s=${(mi * t.ds).toFixed(0)}`);
