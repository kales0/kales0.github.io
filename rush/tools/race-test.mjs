// Headless full race: autopilot player vs the AI field. Checks balance and race flow. No browser: the race is run here.
//   node tools/race-test.mjs <id, default solstice>   four two-lap races against seven rivals (difficulty 0 and 1 with boost, 1 without, 2 with):
//   where the player finished, the laps, the standings and which routes were taken
import { TRACKS, makeTrack } from '../src/track/tracks.js';
const ID = process.argv[2] || 'solstice';
import { Track } from '../src/track/Track.js';
import { Race } from '../src/game/Race.js';
const track = makeTrack(ID);
console.log(`── ${ID}: ${(track.length / 1000).toFixed(2)} km`);
for (const [diff, useBoost] of [
  [0, true],
  [1, true],
  [1, false],
  [2, true],
]) {
  const race = new Race(track);
  race.floor = { frostbite: 0.6, cinder: 2, narrows: 2, solstice: 1.5, monsoon: 1.5, leviathan: 1.5 }[TRACKS[ID].world] ?? track.bounds.minY - 170; // as themes.js sets it in the game
  race.reset('race', 2, diff, 7);
  const input = { steer: 0, throttle: 1, brake: 0, handbrake: false, boost: false };
  const dt = 1 / 120;
  let t = 0,
    stunts = 0,
    lost = 0,
    log = [];
  const taken = {};
  while (t < 600 && !(race.state === 'finished')) {
    const p = race.player;
    const side = p.tx * (p.fy * p.nz - p.fz * p.ny) + p.ty * (p.fz * p.nx - p.fx * p.nz) + p.tz * (p.fx * p.ny - p.fy * p.nx);
    input.steer = Math.max(-1, Math.min(1, -p.a * 0.06 + side * 2.2));
    input.boost = useBoost && p.boost > 0.25;
    race.step(dt, input);
    t += dt;
    for (const c of race.rivals) {
      const on = c.path !== track ? c.path.name : null;
      if (on && on !== c._on) taken[on] = (taken[on] || 0) + 1;
      c._on = on;
    }
    {
      const on = p.path !== track ? p.path.name : null;
      if (on && on !== p._on) taken['you: ' + on] = (taken['you: ' + on] || 0) + 1;
      p._on = on;
    }
    for (const e of race.events) {
      if (e.type === 'stunt') stunts++;
      if (e.type === 'lost') lost++;
      if (e.type === 'lap') log.push(`lap ${e.lap - 1}: ${e.time.toFixed(1)}s P${race.position}`);
    }
    race.events.length = 0;
  }
  if (track.routes.length)
    console.log(
      '   routes taken: ' +
        (Object.entries(taken)
          .map(([k, v]) => `${k} ×${v}`)
          .join(', ') || 'none'),
    );
  const st = race.standings();
  console.log(
    `diff ${diff} boost ${useBoost}: finished P${race.position} in ${race.finishTime.toFixed(1)}s, best lap ${race.bestLap.toFixed(1)}, score ${race.stunts.score}, stunts ${stunts}, lost ${lost} | ${log.join(' | ')}`,
  );
  console.log(
    '   ' +
      st.map((s, i) => `${i + 1}.${s.name}${s.finished ? ' ' + s.time.toFixed(1) : ' (+' + ((s.est || 0) - race.finishTime).toFixed(1) + ')'}`).join('  '),
  );
}
