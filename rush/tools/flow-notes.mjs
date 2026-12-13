// HOW A LAP FLOWS, as numbers, for a person to turn into notes: node tools/flow-notes.mjs <circuit …>   (no browser)
// The circuit is built here and driven by the test driver (the middle, with boost). Printed for each circuit:
//   · its shape in a line: length, lap time, how much of it is turning / climbing / in the air / named;
//   · QUIET STRETCHES: 350 m or more where the road hardly turns or tilts, nothing is named, and there is no gap, pad, side
//     road or surface change: where a driver has nothing to do;
//   · LONG ARCS: one bend held for more than 5.5 seconds (the same input for that long);
//   · HARD MOMENTS: landings harder than 25 m/s or more than 12 m off the middle; speed falling by a third in two seconds;
//   · the same kind of thing twice running (two named parts of one kind back to back);
//   · what there is of each kind (so that a circuit with one jump, or eleven, shows).
import { makeTrack } from '../src/track/tracks.js';
import { FLAG } from '../src/track/TrackBuilder.js';
import { Vehicle } from '../src/physics/Vehicle.js';
import { makeDriver } from '../src/game/Driver.js';
for (const id of process.argv.slice(2)) {
  const t = makeTrack(id),
    n = t.count,
    ds = t.ds,
    F = t.flags;
  // the lap, driven
  const car = new Vehicle(t),
    drive = makeDriver(t, { boost: true }),
    input = { steer: 0, throttle: 1, brake: 0, handbrake: false, boost: false },
    dt = 1 / 120,
    vAt = new Float32Array(n),
    airAt = new Uint8Array(n),
    lands = [],
    dips = [];
  car.reset(10, 0, 0);
  car.boost = 1;
  let time = 0,
    hist = [];
  while (car.u < n + 10 && time < 500) {
    drive(car, time, dt, input);
    if (car.boost < 0.05) car.boost = 1;
    car.step(dt, input);
    time += dt;
    const w = Math.floor(((car.u % n) + n) % n);
    vAt[w] = car.speed;
    if (!car.grounded) airAt[w] = 1;
    if (car.evLand) lands.push({ s: w * ds, air: car.evLandAir, hit: car.evLand, a: car.a });
    hist.push([time, car.speed, w]);
    while (hist.length && hist[0][0] < time - 2) hist.shift();
    if (hist.length > 200 && car.speed < hist[0][1] * 0.67 && hist[0][1] > 60 && !dips.some((d) => Math.abs(d.s - w * ds) < 300)) dips.push({ s: w * ds, from: hist[0][1], to: car.speed });
    if (car.isLost(t.bounds.minY - 170)) car.respawn();
  }
  for (let i = 1; i < n; i++) if (!vAt[i]) vAt[i] = vAt[i - 1];
  // per sample: is anything going on?
  const feat = (i) => t.features.find((f) => i >= f.u0 && i <= f.u1),
    route = (i) => t.routes.some((r) => i >= r.uA - 30 && i <= r.uB + 10),
    turn = (i) => Math.abs(t.kYaw[i]), // 1/m
    tilt = (i) => Math.abs(t.kPitch[i]),
    busy = (i) =>
      turn(i) > 1 / 900 ||
      tilt(i) > 1 / 700 ||
      !(F[i] & FLAG.SURFACE) ||
      F[i] & (FLAG.BOOST | FLAG.MAGNET | FLAG.GATES | FLAG.LAUNCH | FLAG.ICE | FLAG.WATER | FLAG.RIVER) ||
      airAt[i] ||
      route(i) ||
      Math.abs(t.halfWidth[i] - t.halfWidth[(i + 25) % n]) > 1.5;
  const m = (i) => Math.round(i * ds),
    name = (i) => (feat(i) ? feat(i).name : null),
    between = (i) => {
      let a = null,
        b = null;
      for (const f of t.features) {
        if (f.u1 < i && (!a || f.u1 > a.u1)) a = f;
        if (f.u0 > i && (!b || f.u0 < b.u0)) b = f;
      }
      return `${a ? 'after ' + a.name : 'from the line'}${b ? ', before ' + b.name : ''}`;
    };
  let turning = 0,
    climbing = 0,
    air = 0,
    named = 0;
  for (let i = 0; i < n; i++) {
    if (turn(i) > 1 / 900) turning++;
    if (tilt(i) > 1 / 700) climbing++;
    if (airAt[i]) air++;
    if (feat(i)) named++;
  }
  const pc = (x) => Math.round((100 * x) / n) + '%';
  console.log(
    `\n══ ${id}: ${(t.length / 1000).toFixed(2)} km, ${time.toFixed(0)} s a lap boosting (${(t.length / time).toFixed(0)} m/s), ${t.features.length} named parts, ${t.routes.length} side roads` +
      `\n   turning ${pc(turning)} · rising or falling ${pc(climbing)} · in the air ${pc(air)} · inside a named part ${pc(named)}`,
  );
  // quiet stretches
  const quiet = [];
  for (let i = 0; i < n; ) {
    if (busy(i) || feat(i)) {
      i++;
      continue;
    }
    let j = i;
    while (j < n && !busy(j) && !feat(j)) j++;
    if ((j - i) * ds >= 350) quiet.push([i, j]);
    i = j + 1;
  }
  // …and stretches that are named but where nothing is asked of the driver for a long time (a straight inside a "feature")
  const idle = [];
  for (let i = 0; i < n; ) {
    if (busy(i)) {
      i++;
      continue;
    }
    let j = i;
    while (j < n && !busy(j)) j++;
    if ((j - i) * ds >= 450 && !quiet.some(([a, b]) => a <= i && b >= j)) idle.push([i, j]);
    i = j + 1;
  }
  console.log(`   QUIET (nothing named, nothing to do), ${quiet.length}:` + (quiet.length ? '' : ' none'));
  for (const [a, b] of quiet) console.log(`     ${m(a)}–${m(b)} m (${m(b - a)} m, ${(((b - a) * ds) / Math.max(30, vAt[Math.floor((a + b) / 2)])).toFixed(1)} s): ${between(Math.floor((a + b) / 2))}`);
  console.log(`   STRAIGHT AND LEVEL FOR 450 m OR MORE (named or not), ${idle.length}:` + (idle.length ? '' : ' none'));
  for (const [a, b] of idle) console.log(`     ${m(a)}–${m(b)} m (${m(b - a)} m): ${name(Math.floor((a + b) / 2)) || between(Math.floor((a + b) / 2))}`);
  // long arcs
  const arcs = [];
  for (let i = 0; i < n; ) {
    const s = Math.sign(t.kYaw[i]);
    if (!s || turn(i) < 1 / 600) {
      i++;
      continue;
    }
    let j = i,
      secs = 0,
      deg = 0;
    while (j < n && Math.sign(t.kYaw[j]) === s && turn(j) > 1 / 600) {
      secs += ds / Math.max(30, vAt[j]);
      deg += (turn(j) * ds * 180) / Math.PI;
      j++;
    }
    if (secs > 5.5) arcs.push({ i, j, secs, deg, s });
    i = j + 1;
  }
  console.log(`   ONE BEND HELD OVER 5.5 s, ${arcs.length}:` + (arcs.length ? '' : ' none'));
  for (const a of arcs) console.log(`     ${m(a.i)}–${m(a.j)} m: ${a.secs.toFixed(1)} s ${a.s > 0 ? 'right' : 'left'}, ${Math.round(a.deg)}°: ${name(Math.floor((a.i + a.j) / 2)) || between(Math.floor((a.i + a.j) / 2))}`);
  const hard = lands.filter((l) => l.hit > 25 || Math.abs(l.a) > 12);
  console.log(`   LANDINGS: ${lands.length}, the longest flight ${Math.max(0, ...lands.map((l) => l.air)).toFixed(1)} s; hard or wide of the middle, ${hard.length}:` + (hard.length ? '' : ' none'));
  for (const l of hard) console.log(`     ${Math.round(l.s)} m: ${l.air.toFixed(1)} s in the air, hits at ${l.hit.toFixed(0)} m/s, ${l.a.toFixed(0)} m off the middle: ${name(Math.floor(l.s / ds)) || between(Math.floor(l.s / ds))}`);
  console.log(`   SPEED LOST (a third in two seconds), ${dips.length}:` + (dips.length ? '' : ' none'));
  for (const d of dips) console.log(`     ${Math.round(d.s)} m: ${d.from.toFixed(0)} → ${d.to.toFixed(0)} m/s: ${name(Math.floor(d.s / ds)) || between(Math.floor(d.s / ds))}`);
  // the order of things
  const order = [...t.features].sort((a, b) => a.u0 - b.u0),
    kinds = {};
  for (const f of order) kinds[f.kind || f.type || '?'] = (kinds[f.kind || f.type || '?'] || 0) + 1;
  console.log('   KINDS: ' + Object.entries(kinds).map(([k, c]) => `${k} ×${c}`).join(', '));
  const twice = [];
  for (let k = 1; k < order.length; k++) if ((order[k].kind || order[k].type) === (order[k - 1].kind || order[k - 1].type)) twice.push(`${order[k - 1].name} → ${order[k].name} (${order[k].kind || order[k].type})`);
  if (twice.length) console.log('   THE SAME KIND TWICE RUNNING: ' + twice.join('; '));
  console.log('   IN ORDER: ' + order.map((f) => `${f.name} ${m(f.u0)}–${m(f.u1)}`).join(' · '));
  // gaps between named parts
  const gaps = [];
  for (let k = 0; k < order.length; k++) {
    const a = order[k].u1,
      b = k + 1 < order.length ? order[k + 1].u0 : order[0].u0 + n;
    if ((b - a) * ds > 600) gaps.push(`${m(b - a)} m after ${order[k].name}`);
  }
  if (gaps.length) console.log('   MORE THAN 600 m BETWEEN NAMED PARTS: ' + gaps.join('; '));
}
