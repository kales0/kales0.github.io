// Headless lap simulation: an autopilot drives the real physics around the circuit.
// Catches broken jumps, magnet zones that drop the car, and bad closures before anyone
// has to find them at 400 km/h. No browser: the circuit is built and driven here, without the shows (tools/lap-test.mjs runs those).
//   node tools/sim-test.mjs <id, default solstice>   the middle, the middle boosting, each lane, weaving, half throttle, then one lap by every
//   route; each prints PASS or FAIL, with the seconds by each route against the circuit; exit code 1 if any failed
import { TRACKS, makeTrack } from '../src/track/tracks.js';
const ID = process.argv[2] || 'solstice';
import { Track, FLAG } from '../src/track/Track.js';
import { Vehicle } from '../src/physics/Vehicle.js';

const track = makeTrack(ID);
const FLOOR = { frostbite: 0.6, cinder: 2, narrows: 2, deeps: 2, monsoon: 1.5, leviathan: 1.5, solstice: 4 }[TRACKS[ID].world] ?? track.bounds.minY - 170; // as themes.js sets it in the game (Solstice keeps its original 4 m test margin)
console.log(`── ${ID}: ${(track.length / 1000).toFixed(2)} km`);
import { makeDriver } from '../src/game/Driver.js';
function run({ lateral = 0, boost = false, throttle = 1, label, wobble = 0, route = null }) {
  const car = new Vehicle(track);
  car.reset(10, lateral, 0);
  car.boost = 1;
  const dt = 1 / 120,
    input = { steer: 0, throttle, brake: 0, handbrake: false, boost: false };
  let t = 0,
    respawns = 0,
    maxAir = 0,
    maxV = 0,
    lands = [],
    log = [];
  const n = track.count;
  // (the driving itself is src/game/Driver.js: the same driver the game is given for tools/lap-test.mjs, where the same laps are
  //  driven with the shows, the sound and everything else running)
  const drive = makeDriver(track, { lateral, boost, throttle, wobble, route, brake: !process.env.NOBRAKE }),
    D = drive.state,
    split = {};
  while (car.u < n + 10 && t < 400) {
    const w = ((car.u % n) + n) % n;
    for (const r of track.routes) {
      if (split[r.name] === undefined && w >= r.uA && w < r.uA + 40) split[r.name] = -t;
      else if (split[r.name] < 0 && w >= r.uB) split[r.name] += t;
    }
    if (process.env.ZONE && route && Math.round(t * 120) % 24 === 0) {
      const [z0, z1] = process.env.ZONE.split(',').map(Number);
      if (w * track.ds > z0 && w * track.ds < z1)
        console.log(
          '     s',
          (w * track.ds).toFixed(0),
          car.path === track ? 'main' : car.path.name,
          'a',
          car.a.toFixed(1),
          'hs',
          car.hs.toFixed(1),
          'v',
          car.speed.toFixed(0),
          'hw',
          track.halfWidth[Math.floor(w)].toFixed(0),
          'touch',
          car._touching,
          'y',
          car.py.toFixed(1),
        );
    }
    drive(car, t, dt, input);
    if (process.env.TRACE && route && car.path === route && Math.round(t * 120) % 30 === 0)
      console.log(
        '     on',
        car.path.name,
        'pu',
        car.pu.toFixed(0),
        '/',
        car.path.count,
        'a',
        car.a.toFixed(1),
        'v',
        car.speed.toFixed(0),
        'lim',
        D.lim.toFixed(0),
      );
    if (boost && car.boost < 0.05) car.boost = 1;
    car.step(dt, input);
    t += dt;
    maxV = Math.max(maxV, car.speed);
    if (car.evLand) lands.push(`${car.evLandAir.toFixed(2)}s@s=${((car.u % n) * track.ds).toFixed(0)} impact ${car.evLand.toFixed(0)} a=${car.a.toFixed(1)}`);
    maxAir = Math.max(maxAir, car.airTime);
    if (car.isLost(FLOOR)) {
      log.push(
        `LOST at s=${((car.u % n) * track.ds).toFixed(0)} y=${car.py.toFixed(0)} hs=${car.hs.toFixed(1)} a=${car.a.toFixed(1)} v=${car.speed.toFixed(0)} air=${car.airTime.toFixed(1)}`,
      );
      car.respawn();
      respawns++;
      if (respawns > 12) break;
    }
  }
  const ok = car.u >= n + 10 && (!route || (D.entered && D.back));
  if (route) label += ` — ${D.entered ? (D.back ? `took it (${D.onRoute.toFixed(1)} s on it)` : 'NEVER CAME BACK') : 'NEVER GOT ON'}`;
  console.log(
    `${ok && !respawns ? 'PASS' : 'FAIL'} ${label}: lap ${t.toFixed(1)}s, vmax ${maxV.toFixed(0)}, avg ${(track.length / t).toFixed(0)} m/s, respawns ${respawns}, max air ${maxAir.toFixed(2)}s`,
  );
  for (const l of log) console.log('   ' + l);
  console.log('   landings: ' + lands.join(' | '));
  return { ok: ok && !respawns, split };
}
let ok = true;
const base = run({ label: 'centre line' });
ok &= base.ok;
ok &= run({ label: 'centre + boost', boost: true }).ok;
ok &= run({ label: 'left lane', lateral: -5 }).ok;
ok &= run({ label: 'right lane + boost', lateral: 5, boost: true }).ok;
ok &= run({ label: 'weaving', wobble: 6 }).ok;
ok &= run({ label: 'half throttle', throttle: 0.5 }).ok;
for (const r of track.routes) {
  const g = run({ label: `route ${r.name}`, route: r });
  ok &= g.ok;
  console.log(`   ${r.name}: ${g.split[r.name]?.toFixed(2)} s by the route, ${base.split[r.name]?.toFixed(2)} s by the circuit`);
}
process.exit(ok ? 0 : 1);
